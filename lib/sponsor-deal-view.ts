import 'server-only';
/**
 * THE BUSINESS'S SPONSORSHIP PAGE — THE ONE DOOR AND WHAT THE PAGE MAY SHOW (Board Ready Stage 6 Part 2; round 1 tab 4;
 * /legal review §2). A business opens its deal's link without an account. `dealFromLinkToken` is the ONLY place a deal
 * token is read (lib/sponsor-deal-link.ts says so; a guard test holds it): the signature, then the deal's CURRENT
 * `link_version`, so "Send the link again" stops the old link. `buildSponsorPageView` reads ONE deal of ONE club and
 * hands the page only what the business may see — its package, its own details and answers, how to pay, its invoice —
 * never another deal, another business, or anything about the club's other sponsors.
 *
 *   · a link we did not sign, or for another club's address → notFound (no club, no deal named);
 *   · a replaced link, or a withdrawn offer → closed, which says only "This offer was withdrawn. Contact {club}." with the
 *     club's contact (round 1 tab 4) — no business details;
 *   · an earlier year's open offer whose place has gone back → closed, "This offer has ended." (owner 2026-11-25);
 *   · an open offer with any place whose division, team, tournament or event has been deleted (`placesExist`, the club's
 *     own only) → closed and PAUSED (P4 A; owner 2026-12-04, a one-place deal too): "{club} is changing this offer. Open
 *     this link again later, or contact {club}." It opens again by itself once the club changes the deal;
 *   · offered / form received → the form; invoiced / paid → the thank-you view: the invoice, how to pay, its PDF, and once
 *     money arrives the payments received — paid in full, the receipt (Part 3a; the paid invoice IS the receipt, ask 10).
 */
import { supabaseAdmin } from './supabase-admin';
import { getOrganizationBySlug } from './db';
import { publicClubRefusal } from './public-club-access';
import { getOrgPrivacyPolicyHref } from './privacy-policy';
import { clubPublicContact } from './club-email-context';
import { CLUB_FORM_BUCKET, signupFormView, sponsorshipFormId } from './club-form-server';
import { dealLinkFormState, type DealLinkAnswer } from './club-form-deal';
import { dealPlacesFound, readPackage, readSettings } from './club-sponsorships-server';
import { markDealOpened, newerLinkEmailed, readDeal } from './club-sponsorship-deals-server';
import { dealBullets, dealHeadPlace, linkTakesForm, linkTakesLogo, type DealInvoice, type DealPlace } from './club-sponsorship-deals';
import { clubCanEmailInvoice, invoiceStanding, owingAgain, refundCounts, refundNoteCancelled, refundedAway, type OwingAgain } from './club-sponsor-invoice';
import { sponsorCardFacts, unrecordedCardPayment } from './sponsor-card-server';
import { cardLabel } from './online-payment-words';
import { tournamentToday } from './timezone';
import { payLinkSecret, readSponsorDealToken } from './sponsor-deal-link';
import { offerLapsedNow } from './club-sponsorship-offer-lapsed';
import type { SignupFormView } from './club-form-signup';
import { targetKey } from './club-sponsorships';
import type { Organization } from './types';

// ── The one door ───────────────────────────────────────────────────────────────────────────────────

export type LinkDoor =
  | { kind: 'open'; orgId: string; dealId: string }
  /** Signed by us, but replaced since ("Send the link again"): the page says so (owner call (f), 2026-11-22). */
  | { kind: 'replaced'; orgId: string; dealId: string; linkUnsentAt: string | null }
  | null;

/** The deal a token opens, at its current version — or what is left of it. Never read a deal token anywhere else. */
export async function dealFromLinkToken(token: string): Promise<LinkDoor> {
  const secret = payLinkSecret();
  if (!secret || typeof token !== 'string') return null;
  const read = readSponsorDealToken(token, secret);
  if (!read) return null;
  const { data, error } = await supabaseAdmin.from('club_sponsor_deals').select('org_id, link_version, link_unsent_at').eq('id', read.dealId).maybeSingle();
  if (error) throw error;
  const row = data as { org_id: string; link_version: number; link_unsent_at: string | null } | null;
  if (!row) return null;
  return row.link_version === read.version ? { kind: 'open', orgId: row.org_id, dealId: read.dealId } : { kind: 'replaced', orgId: row.org_id, dealId: read.dealId, linkUnsentAt: row.link_unsent_at };
}

/** The club a door's deal belongs to, when its plan still carries Sponsorships (`publicClubRefusal`, page 'sponsorship'). */
export async function clubForDoor(orgId: string): Promise<Organization | null> {
  const { data, error } = await supabaseAdmin.from('organizations').select('slug').eq('id', orgId).maybeSingle();
  if (error) throw error;
  const slug = (data as { slug: string } | null)?.slug;
  const org = slug ? await getOrganizationBySlug(slug) : null;
  return org && !publicClubRefusal(org, 'sponsorship') ? org : null;
}

// ── What the page shows ────────────────────────────────────────────────────────────────────────────

export interface SponsorClubFace {
  name: string;
  /** The contact for sponsors (Invoice details), else the club's public contact. */
  contactEmail: string | null;
  privacyUrl: string | null;
}

export interface SponsorDealFace {
  packageName: string;
  /** The heading's place after the package: a one-place deal's (`dealHeadPlace`); several places name none (P5 A). */
  placeName: string | null;
  /** "Offered to {name}". */
  offeredTo: string;
  amount: number;
  /** The tax switch as it applies: the club is registered AND the deal's switch is on. */
  taxed: boolean;
  endsOn: string | null;
  bullets: string[];
  hasDocument: boolean;
  documentSize: number | null;
}

export interface SponsorBusinessPrefill {
  name: string; contactName: string; email: string; phone: string; website: string;
  street: string; city: string; province: string; postal: string;
}

export type SponsorPageView =
  | { state: 'notFound' }
  /** `newerEmail`: a replaced link whose newer one was emailed. */
  /** `paused`: an open offer holds a deleted place until the club changes the deal (P4 A). */
  | { state: 'closed'; club: SponsorClubFace; replaced?: true; newerEmail?: boolean; ended?: true; paused?: true }
  | {
    state: 'form' | 'done';
    token: string;
    today: string;
    club: SponsorClubFace;
    deal: SponsorDealFace;
    business: SponsorBusinessPrefill;
    /** The logo as it is: the sponsor's public one, or a one-hour link to the one sent and not showing yet. */
    logoUrl: string | null;
    /** The form (null when the club asks nothing more than the fixed fields). */
    form: SignupFormView | null;
    saved: { answers: DealLinkAnswer[]; tickedVersions: string[] };
    /** Sent before (a business back on its link sees its details and Change, Stage 4 ruling 20). */
    sentBefore: boolean;
    /** `emailed`: its email went (the page says "also sent to" only then). */
    invoice: (DealInvoice & { email: string | null; emailed: boolean }) | null;
    howToPay: { etransferTo: string | null; chequesPayableTo: string | null; mailingAddress: string | null };
    /** The club can email the invoice (its mailing address and a contact for sponsors): when not, the page never promises an
     *  email (owner call 4 at walk §562) — the invoice appears on the page. */
    clubCanEmail: boolean;
    /** The page offers the logo box (`linkTakesLogo`): on the receipt page only to a business that never sent one. */
    takesLogo: boolean;
    paid: boolean;
    /** The deal was refunded in full and ended (`refundedAway`): the page keeps its receipt, refund and credit note, but says the
     *  sponsorship ended instead of "Thank you" and "Paid, thank you" (/ux 390, decision 3, owner 2026-11-24). */
    refundedAway: boolean;
    /** A refund made in Stripe gave some or all of the processing fee back (mig 542): the page then doesn't say it was kept. */
    feeRefunded: boolean;
    /** A card payment was taken for this deal and could not be recorded on it: the page says so and takes no second payment. */
    received: boolean;
    /** What is still owing on the invoice (Part 3a); less than the total means a payment has arrived. */
    owing: number;
    /** The invoice owes money again, after a refund or a reversed card payment (owner 2026-11-27); null otherwise. */
    owingAgain: OwingAgain | null;
    paidOn: string | null;
    /** Part 3b: the card button is there only while the club takes card (absent, not broken). `sponsorPays`: the Payouts card's
     *  "Processing fee on sponsorships" says the sponsor pays it — only ever before an invoice (owner call (3)). */
    card: { sponsorPays: boolean; refundPolicy: string | null } | null;
    /** The card a paid invoice was paid with, and when ("Visa •••• 4242 · Mar 3, 2027, 2:14 p.m."). */
    paidCard: { label: string; at: string } | null;
    /** Its refunds to the card (a failed one gave nothing back and isn't listed), each with its credit note when it has one. */
    refunds: { id: string; amount: number; on: string | null; pending: boolean; creditNumber: string | null }[];
    /** A credit note the business was sent for a refund that then did not reach the card: kept, and shown as cancelled (its number is never reused). */
    cancelledNotes: { id: string; creditNumber: string }[];
  };

const clubFace = async (org: Organization, contact: string | null): Promise<SponsorClubFace> => ({
  name: org.name,
  contactEmail: contact ?? (await clubPublicContact(org.id)),
  privacyUrl: getOrgPrivacyPolicyHref(org),
});

/**
 * Does every one of the deal's places still exist, as THIS club's? (mig 599: a deal may hold several; P4 A: the link takes no
 * answers while one has gone.) Asked through `dealPlacesFound` (an event shown to club staff only counts as gone, owner 2026-12-05), which reads each kind scoped to the club — before Session B a
 * division, team or tournament was looked up by id alone, so another club's id would have counted as found.
 */
export async function placesExist(orgId: string, places: readonly Pick<DealPlace, 'kind' | 'targetId'>[]): Promise<boolean> {
  if (places.every(p => p.kind === 'club')) return true;
  const found = await dealPlacesFound(orgId, places);
  return places.every(p => p.kind === 'club' || (!!p.targetId && found.has(targetKey(p.kind, p.targetId))));
}

export async function buildSponsorPageView(orgSlug: string, token: string, opts: { markOpened?: boolean } = {}): Promise<SponsorPageView> {
  const door = await dealFromLinkToken(token);
  if (!door) return { state: 'notFound' };
  const org = await getOrganizationBySlug(orgSlug);
  if (!org || org.id !== door.orgId || publicClubRefusal(org, 'sponsorship')) return { state: 'notFound' };
  const settings = await readSettings(org.id);
  const club = await clubFace(org, settings.contactEmail);
  if (door.kind === 'replaced') {
    // A failed read says the line that is true either way.
    const newerEmail = await newerLinkEmailed(org.id, door.dealId, door.linkUnsentAt).catch(() => false);
    return { state: 'closed', club, replaced: true, newerEmail };
  }

  const deal = await readDeal(org.id, door.dealId);
  // A deal refunded away (Part 3b) still shows its invoice and refund to the business that paid it, with no way to pay.
  if (!deal || (deal.state === 'withdrawn' && !refundedAway(deal))) return { state: 'closed', club };
  const open = linkTakesForm(deal);
  // Asked beside the lapsed check (its verdict still comes after it); a failure is still thrown at the await below, and the
  // catch only keeps an early "ended" return from leaving it unhandled.
  const placesOk = open ? placesExist(org.id, deal.places) : Promise.resolve(true);
  placesOk.catch(() => undefined);
  // Money already taken by card and not yet recorded keeps the page open: it says the payment was received, whatever the year.
  const lapsed = await offerLapsedNow(org.id, deal);
  if (lapsed && !(await unrecordedCardPayment(org.id, deal.id).catch(() => null))) return { state: 'closed', club, ended: true };
  // Only an offer the club can change pauses: an earlier year's can't be (Change this deal refuses it), so it has ended, or —
  // kept open for a card payment not yet recorded — it says that payment was received (/review 2026-12-04).
  if (!lapsed && !(await placesOk)) return { state: 'closed', club, paused: true };

  const [pkg, formId, biz] = await Promise.all([
    readPackage(org.id, deal.packageId),
    sponsorshipFormId(org.id),
    supabaseAdmin.from('club_sponsor_deals')
      .select('business_name, contact_name, contact_email, phone, website, invoice_street, invoice_city, invoice_province, invoice_postal, logo_path, logo_sent_at, offered_to, club_sponsors(name, logo_url, contact_name, contact_email, phone, link, invoice_street, invoice_city, invoice_province, invoice_postal)')
      .eq('org_id', org.id).eq('id', deal.id).single(),
  ]);
  if (biz.error) throw biz.error;
  type S = { name: string; logo_url: string | null; contact_name: string | null; contact_email: string | null; phone: string | null; link: string | null; invoice_street: string | null; invoice_city: string | null; invoice_province: string | null; invoice_postal: string | null };
  const b = biz.data as unknown as {
    business_name: string | null; contact_name: string | null; contact_email: string | null; phone: string | null; website: string | null;
    invoice_street: string | null; invoice_city: string | null; invoice_province: string | null; invoice_postal: string | null;
    logo_path: string | null; logo_sent_at: string | null; offered_to: string | null; club_sponsors: S | S[] | null;
  };
  const s = (Array.isArray(b.club_sponsors) ? b.club_sponsors[0] : b.club_sponsors) ?? null;
  const pick = (a: string | null | undefined, c: string | null | undefined) => (a ?? c ?? '') || '';
  const business: SponsorBusinessPrefill = {
    name: pick(b.business_name, s?.name), contactName: pick(b.contact_name, s?.contact_name),
    email: pick(b.contact_email, s?.contact_email ?? b.offered_to), phone: pick(b.phone, s?.phone), website: pick(b.website, s?.link),
    street: pick(b.invoice_street, s?.invoice_street), city: pick(b.invoice_city, s?.invoice_city),
    province: pick(b.invoice_province, s?.invoice_province), postal: pick(b.invoice_postal, s?.invoice_postal),
  };
  let logoUrl = s?.logo_url ?? null;
  if (b.logo_path) logoUrl = (await supabaseAdmin.storage.from(CLUB_FORM_BUCKET).createSignedUrl(b.logo_path, 3600)).data?.signedUrl ?? logoUrl;

  const [form, saved] = await Promise.all([
    open && formId ? signupFormView(formId) : Promise.resolve(null),
    open && formId ? dealLinkFormState(formId, deal.id) : Promise.resolve({ answers: [], tickedVersions: [] }),
  ]);
  if (open && opts.markOpened && !deal.openedAt) await markDealOpened(deal.id).catch(() => undefined);

  const placeName = dealHeadPlace(deal);
  const bullets = dealBullets(deal);
  const standing = deal.invoice ? invoiceStanding(deal.invoice.total, deal.payments) : null;
  const ended = deal.state === 'withdrawn';
  // The card button: the club takes card now, and the deal can still take money (an open offer, or an invoice still owing).
  const facts = !ended && (open || (deal.state === 'invoiced' && (standing?.owing ?? 0) > 0)) ? await sponsorCardFacts(org).catch(() => null) : null;
  const received = !ended && deal.state !== 'paid' && !!(await unrecordedCardPayment(org.id, deal.id).catch(() => null));
  // The card named on the receipt: one still holding money; on a deal a refund ended, the one it refunded.
  const lastCard = [...deal.payments].reverse().find(x => !x.voided && (ended || !x.returned) && x.card)?.card ?? null;
  return {
    state: open ? 'form' : 'done',
    token,
    // The day the figures are read on: the route issues the invoice on this same day and refuses a total that differs, and the
    // club's own Send invoice and the card landing (club_sponsor_card_*) issue on Toronto's: they move together (plan, 2D).
    today: tournamentToday(), // tz-default: the invoice's issue day, shared with the club's Send invoice (Stage 4) and club_sponsor_card_* (Stage 3b)
    club,
    deal: {
      packageName: deal.packageName, placeName, offeredTo: business.name || deal.businessName,
      amount: deal.amount, taxed: settings.registered && deal.chargeTax, endsOn: deal.endsOn, bullets,
      hasDocument: !!pkg?.documentPath, documentSize: pkg?.document?.size ?? null,
    },
    business,
    logoUrl,
    form: form && (form.questions.length || form.documents.length) ? form : null,
    saved,
    sentBefore: !!deal.formAt,
    invoice: deal.invoice ? { ...deal.invoice, email: b.contact_email, emailed: !!deal.invoiceEmailedAt } : null,
    howToPay: { etransferTo: settings.etransferTo, chequesPayableTo: settings.chequesPayableTo ?? org.name, mailingAddress: settings.mailingAddress },
    // club.contactEmail is the sender's reply-to (settings' contact, else the club's public one: offerContactOf).
    clubCanEmail: clubCanEmailInvoice(settings.mailingAddress, club.contactEmail),
    takesLogo: linkTakesLogo(deal, !!b.logo_sent_at, tournamentToday()), // tz-default: "while the deal runs", which the deal's sponsor places also judge on Toronto's day (club-sponsorships-server)
    received,
    paid: deal.state === 'paid' || (ended && refundedAway(deal)),
    refundedAway: ended && refundedAway(deal),
    feeRefunded: deal.refunds.some(r => r.status === 'succeeded' && r.feePart > 0),
    owing: ended ? 0 : standing?.owing ?? 0,
    owingAgain: deal.state === 'invoiced' && deal.invoice ? owingAgain(deal.invoice, deal.payments, deal.refunds, standing?.owing ?? 0, !!deal.revisedOn) : null,
    paidOn: deal.paidOn ?? standing?.paidOn ?? null,
    card: facts && !received ? { sponsorPays: open && facts.feePayer === 'sponsor', refundPolicy: facts.refundPolicy } : null,
    paidCard: lastCard ? { label: cardLabel(lastCard.brand, lastCard.last4), at: lastCard.paidAt ?? '' } : null,
    refunds: deal.refunds.filter(refundCounts).map(r => ({ id: r.id, amount: r.amount, on: r.refundedOn, pending: r.status === 'pending', creditNumber: r.status === 'succeeded' ? r.creditNumber : null })),
    cancelledNotes: deal.refunds.filter(r => refundNoteCancelled(r) && !!r.creditNumber).map(r => ({ id: r.id, creditNumber: r.creditNumber! })),
  };
}
