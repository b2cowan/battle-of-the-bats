import { NextResponse } from 'next/server';
import { onlinePaymentsOn } from '@/lib/online-payments-switch';
import { withObservability } from '@/lib/observability';
import { isUuid } from '@/lib/utils';
import { refused, requireSponsorships } from '@/lib/club-sponsorships-auth';
import { dealPlacesFound, readPlaceTargets, readSettings, targetsFound } from '@/lib/club-sponsorships-server';
import {
  changeDealPlace, changeDealTerms, readDeal, readDealBusiness, readDealOffers, readDealProvince, readDeals, readOfferBars,
  reviseDealInvoice,
} from '@/lib/club-sponsorship-deals-server';
import { emailDealInvoice } from '@/lib/sponsor-invoice-email';
import { readDealAnswers } from '@/lib/club-form-staff';
import { dealLinkUrl, offerContactOf } from '@/lib/club-sponsorship-deal-actions';
import {
  bandOf, canRevise, dealFigures, dealHolds, emailBarFor, findPlaces, holdingDeals, linkTakesForm, offerLapsed, parsePlacesInput, type DealPlace,
} from '@/lib/club-sponsorship-deals';
import { loadFiscalSetting } from '@/lib/club-fiscal-year-server';
import { fiscalYearOf } from '@/lib/club-fiscal-year';
import { offerAgainFill } from '@/lib/club-sponsorship-offer-again-server';
import { offerLapsedNow } from '@/lib/club-sponsorship-offer-lapsed';
import { againPlan } from '@/lib/club-sponsorship-offer-send';
import { parsePrice, targetKey } from '@/lib/club-sponsorships';
import { DEAL_WORDS } from '@/lib/club-sponsorship-deal-words';
import { SPONSORSHIPS_WORDS } from '@/lib/club-sponsorships-words';
import { gstHstRateOn } from '@/lib/gst-hst-rates';
import { isCalendarDate, tournamentToday } from '@/lib/timezone';
import { closeSponsorCheckout, unrecordedCardPayment } from '@/lib/sponsor-card-server';

/**
 * ONE DEAL (Board Ready Stage 6, Part 2; round 1 tab 5). GET reads the deal's page whole: the deal as offered, the business
 * as its link sent it, its answers (`readDealAnswers`, the Stage 4 staff reader — this route is its one caller, behind
 * Sponsorships), the offer emails sent, whether its address may still be emailed, the copyable link at its current version.
 * PATCH changes where it shows (`places` [{ kind, targetId }], P2 A: the whole list, in order) and its last day (any state but
 * withdrawn: "A deal's place changes on the deal", ask 1; never its money), or
 * its amount and tax switch: while the offer is open, the offer's; once invoiced (and nothing paid), the REVISED invoice
 * (Part 3a) — the number kept, the figures worked out again at the rate of the business's invoice province today, the
 * revision's day stamped, and the revised invoice emailed. Money on the invoice refuses it (void the payment first).
 * GET also carries the deal's payments (Record a payment's money band, the void).
 */
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ dealId: string }> };
const notFound = () => NextResponse.json({ error: SPONSORSHIPS_WORDS.say.notFound, code: 'not_found' }, { status: 404 });

export const GET = withObservability(async (req: Request, { params }: Params) => {
  const gate = await requireSponsorships(req);
  if ('failure' in gate) return gate.failure;
  const { org } = gate.ctx;
  const { dealId } = await params;
  if (!isUuid(dealId)) return notFound();
  const deal = await readDeal(org.id, dealId);
  if (!deal) return notFound();
  const today = tournamentToday(new Date());
  const [business, offers, answers, bars, settings, targets, all, fiscal, found] = await Promise.all([
    readDealBusiness(org.id, dealId), readDealOffers(org.id, dealId), readDealAnswers(org.id, dealId), readOfferBars(org.id),
    readSettings(org.id), readPlaceTargets(org.id), readDeals(org.id), loadFiscalSetting(org.id), dealPlacesFound(org.id, deal.places),
  ]);
  // The places gone, and which of them still exist but are shown to club staff only (owner 2026-12-05): the same answer the link
  // pauses on, with the reason, so the deal page names it truthfully ("deleted" would be false for these).
  const goneEvents = deal.places.filter(p => p.kind === 'event' && p.targetId && !found.has(targetKey('event', p.targetId)));
  const existing = goneEvents.length ? await targetsFound(org.id, goneEvents) : new Set<string>();
  const address = deal.offeredTo ?? business?.email ?? null;
  const offerAgain = await offerAgainFill(org, deal, { today, fiscal, deals: all, targets, bars, registered: settings.registered });
  const { linkVersion, payments, refunds, ...shown } = deal;
  // An earlier year's open offer whose place has gone back: its link is dead, so the page offers none of the link's presses.
  const lapsed = offerLapsed(deal, today, fiscalYearOf(today, fiscal));
  const rate = settings.registered ? gstHstRateOn(business?.address?.province ?? null, today) : null;
  // Would "Send the link again" email it? The button and its confirm say so only then (B-2).
  const againEmails = deal.state !== 'withdrawn' && !lapsed
    && (await againPlan({ orgId: org.id, settings, deal, offers, businessEmail: business?.email ?? null, today })).emails;
  return NextResponse.json({
    deal: { ...shown, band: bandOf(deal) },
    business,
    offers,
    payments,
    refunds,
    // Part 3b: whether refunds to the card can be asked now (the launch switch: the Refund button is absent, not broken, while it is off).
    cardRefundsOn: onlinePaymentsOn(),
    // A card payment Stripe took that never landed on this deal: the callout says so instead of "didn't finish".
    unrecordedCard: deal.state === 'withdrawn' ? null : await unrecordedCardPayment(org.id, dealId).catch(() => null),
    answers,
    address,
    bar: emailBarFor(address, bars.stops, bars.family, bars.everywhere),
    link: deal.state === 'withdrawn' || lapsed ? null : dealLinkUrl(org.slug, deal.id, linkVersion),
    lapsed,
    againEmails,
    registered: settings.registered,
    hasMailingAddress: !!settings.mailingAddress,
    hasContact: !!(await offerContactOf(org.id, settings)),
    rate,
    targets,
    // The deal's places deleted since ("division:<id>"): the SAME answer the business's link pauses on (`placesExist`), so the
    // deal page's callout, its Shows on lines and Change this deal never disagree with the link (P4 A).
    gone: deal.places.filter(p => p.kind !== 'club' && !(p.targetId && found.has(targetKey(p.kind, p.targetId)))).map(p => targetKey(p.kind, p.targetId ?? '')),
    staffOnly: goneEvents.filter(p => existing.has(targetKey('event', p.targetId!))).map(p => targetKey('event', p.targetId!)),
    // Change place's "Taken: …" counts what holds a place today (Part 4a ruling 1A), as the Offer window does.
    holds: dealHolds(holdingDeals(all, today, fiscalYearOf(today, fiscal)).filter(d => d.id !== deal.id)),
    offerAgain,
    today,
  });
}, { route: '/api/admin/sponsorships/deals/[dealId]' });

export const PATCH = withObservability(async (req: Request, { params }: Params) => {
  const gate = await requireSponsorships(req);
  if ('failure' in gate) return gate.failure;
  const { org } = gate.ctx;
  const { dealId } = await params;
  if (!isUuid(dealId)) return notFound();
  const deal = await readDeal(org.id, dealId);
  if (!deal || deal.state === 'withdrawn') return notFound();
  // A lapsed offer isn't revived by editing it: its place may already be sold. The club offers a new deal.
  if (await offerLapsedNow(org.id, deal)) return refused(DEAL_WORDS.deal.errLapsed, 409, 'lapsed');
  const b = (await req.json().catch(() => null) ?? {}) as Record<string, unknown>;

  // Everything is checked before anything is written, so a refused change never half-applies.
  let place: { places: DealPlace[]; endsOn: string | null } | null = null;
  if ('places' in b || 'endsOn' in b) {
    const endsRaw = 'endsOn' in b ? (typeof b.endsOn === 'string' ? b.endsOn.trim() : '') : deal.endsOn ?? '';
    if (endsRaw && !isCalendarDate(endsRaw)) return refused(DEAL_WORDS.offer.errLastDay);
    let places = deal.places;
    if ('places' in b) {
      // P2 A: places added or taken off for this business. Each the club's own; a new one live, one already on the deal may
      // stay though its season or tournament has finished (`findPlaces`), and a deleted one can't stay (P4 A).
      const picks = parsePlacesInput(b.places, DEAL_WORDS.offer.errTarget);
      if (!picks.ok) return NextResponse.json({ error: picks.error, field: picks.field ?? null }, { status: 400 });
      const placed = findPlaces(await readPlaceTargets(org.id), picks.value, deal.places);
      if (!placed.ok) return NextResponse.json({ error: DEAL_WORDS.offer.errTarget, field: `place.${placed.index}` }, { status: 400 });
      places = placed.places;
    }
    place = { places, endsOn: endsRaw || null };
  }

  let terms: { amount: number; chargeTax: boolean; registered: boolean } | null = null;
  if ('amount' in b || 'chargeTax' in b) {
    const amount = 'amount' in b ? parsePrice(b.amount) : deal.amount;
    if (amount == null) return refused(DEAL_WORDS.offer.errAmount);
    const settings = await readSettings(org.id);
    // "Changed" is what the coach asked for against what the deal says — not against the registration mask, so a deal
    // invoiced with tax is not silently re-issued untaxed because the club's registration was switched off since.
    const asked = 'chargeTax' in b ? b.chargeTax === true : deal.chargeTax;
    const chargeTax = settings.registered && asked;
    const changed = Math.round(amount * 100) !== Math.round(deal.amount * 100) || asked !== deal.chargeTax;
    if (changed) {
      if (!linkTakesForm(deal) && !canRevise(deal)) return refused(DEAL_WORDS.deal.errPaidChange, 409, 'has_payment');
      terms = { amount, chargeTax, registered: settings.registered };
    }
  }

  // A card page open on the deal shows the OLD figures, and a card payment lands at the figures its page showed: change the
  // terms under it and the edit is silently reverted (or the payment fails to record). Close it first, as Send the invoice does.
  if (terms) {
    const closed = await closeSponsorCheckout(dealId);
    if (closed !== 'closed') return refused(DEAL_WORDS.card.errCardPaying, 409, closed === 'paid' ? 'card_paid' : 'card_open');
  }

  let revised: 'emailed' | 'not_emailed' | null = null;
  if (terms && linkTakesForm(deal)) {
    if (!(await changeDealTerms(org.id, dealId, terms))) return refused(DEAL_WORDS.deal.errPaidChange, 409, 'has_payment');
  } else if (terms) {
    // The revised invoice: its figures at the rate of the invoice province on the revision's day, the number kept.
    const today = tournamentToday();
    const province = await readDealProvince(org.id, dealId);
    // No address, no tax (owner 2026-11-23): the rate is the address's province, and an untaxed deal's business may have
    // left it blank. Charging "tax" at no rate would invoice a total with nothing on it.
    if (terms.chargeTax && !province) return refused(DEAL_WORDS.deal.taxNeedsAddress, 409, 'no_address');
    const fig = dealFigures({ ...terms, province, on: today });
    const r = await reviseDealInvoice(org.id, dealId, {
      amount: terms.amount, chargeTax: terms.chargeTax, taxKind: fig.rate?.kind ?? null, taxRate: fig.rate?.rate ?? null,
      tax: fig.rate ? fig.tax : null, total: fig.total, on: today,
    });
    if (!r.ok) {
      return r.why === 'has_payment' ? refused(DEAL_WORDS.deal.errPaidChange, 409, 'has_payment') : refused(DEAL_WORDS.deal.errNotOwing, 409, 'not_owing');
    }
    revised = (await emailDealInvoice(org.id, org.slug, dealId, 'revised')) ? 'emailed' : 'not_emailed';
  }
  // Withdrawn in another tab since the read above: nothing was changed, so it is said as the read would have said it.
  if (place && !(await changeDealPlace(org.id, dealId, place))) return notFound();
  return NextResponse.json({ ok: true, revised });
}, { route: '/api/admin/sponsorships/deals/[dealId]' });
