import 'server-only';
/**
 * A PAID CLUB EVENT PAID AT THE PRESS — the server's door (Board Ready Stage 5 Part 4 Session 3; Session 1 rulings 1, 3, 7, 11
 * and 13; owner rulings 2026-12-01; mig 581). It decides whether a club takes cards for its events, opens the one Stripe page a
 * sign-up pays on, and sends what the family and the events group (owners included, Stage 1 N1) are told once Stripe has answered. The landing itself lives in
 * lib/online-payment-landing.ts (`landEvent`), which calls the email and refund steps here; nothing here imports it.
 *
 *   · ruling 3 — a club whose payouts are connected offers ONLY paying at sign-up; one that isn't offers only Hold my spots.
 *     A connected club whose card payments are paused, or that hasn't agreed to terms naming event tickets (ruling 11), takes
 *     no paid sign-up at all — never Hold my spots instead (/legal item 7).
 *   · /legal must-have 4 — the spots are held BEFORE the page opens (the database's place, 36 minutes); the page closes at 32.
 *   · /legal must-have 5 — Stripe gets the event and the counts, ids in the metadata, the contact's email for its own page
 *     (/legal item 6: the shipped flows' rule), never an attendee's name, a meal or an allergy.
 *   · ruling 7 / 13 — a payment that arrives after its spots are gone is refunded in full by FieldLogicHQ, our application fee
 *     returned, the payer and the events group told only once Stripe has accepted the refund (/legal MUST 5).
 */
import { randomUUID } from 'crypto';
import { cache } from 'react';
import type Stripe from 'stripe';
import { supabaseAdmin } from './supabase-admin';
import { captureError } from './observability/capture';
import { effectiveOrgFactsForId } from './entitlement-grants';
import { onlinePaymentsOn } from './online-payments-switch';
import { factsFromRow, takesBankDebit, PAYOUTS_ACCOUNT_COLUMNS, type PayoutsAccountRow } from './online-payment-account';
import { clubCanTakePayments } from './club-takes-payments';
import { closeOpenPage, markPageExpired } from './stripe-page-close';
import { canOpen, toDollars, type OnlineFeePayer } from './online-payment-fee';
import { createCheckout, expireCheckout, listRefunds, readApplicationFeeReturn, refundToCard, retrieveChargeWithFee } from './stripe-connect';
import { stripeFeeCents } from './online-payment-stripe-fees';
import { disputedPayments } from './refund-guard';
import { EVENT_SIGNUP_WORDS as SW } from './club-event-signup';
import { eventCharge, eventTermsAgreed, lateBecauseCancelled, stripeLine, type PayRail } from './club-event-card';
import { eventSignupPath, eventSignupToken } from './club-event-signup-link';
import { PAID_WORDS as PW, keptFixedRefundLine } from './club-event-paid-words';
import { readClubMailingAddress } from './club-event-money-server';
import { readClubEvent } from './club-events-server';
import { emailWhen } from './club-events';
import { escapeHtml } from './email';
import { sendTransactionalEmail } from './platform-email-templates';
import { readClubEmailOrg, systemMailFace } from './club-email-context';
import { warmEmailButton, warmEmailDocument, warmEmailHeading, warmEmailParagraph, warmEmailSmall } from './email-envelope-warm';
import { accountNoticeFootnoteHtml } from './family-mail-footer';
import { formatGstNumber } from './club-sponsorships';
import { canonicalAppOrigin } from './app-origin';
import { formatRecordDay, tournamentToday } from './timezone';
import { endSentence } from './utils';
import { moveWhen } from './club-event-move';
import { notify } from './notify';
import { eventMoneyPeople, eventNoticeHref } from './money-notice-people';
import { cardLabel } from './online-payment-words';
import { getClubSiteContent } from './club-page-meta';

const OW = PW.online;

// ─── Does this club take cards for its events? ──────────────────────────────────────────────────────────────────────

export type EventCardClub =
  /** Not connected: the family holds its spots and pays the club directly (Session 2). */
  | { kind: 'records' }
  | { kind: 'card'; ready: true; stripeAccountId: string; livemode: boolean; feePayer: OnlineFeePayer; bank: boolean }
  /** Connected, but no paid sign-up can open: card payments paused, or the terms naming event tickets not agreed. */
  | { kind: 'card'; ready: false; why: 'paused' | 'terms'; feePayer: OnlineFeePayer; bank: boolean };

/** Read once per request (the club home asks every priced event's box). The plan is read here, so every caller passes the id. */
export const readEventCardClub = cache(async (orgId: string): Promise<EventCardClub> => {
  if (!onlinePaymentsOn()) return { kind: 'records' };
  // The plan through the one door (lib/entitlement-grants.ts), so free time and its grants read as every other gate reads them.
  const [door, { data, error }] = await Promise.all([
    effectiveOrgFactsForId(orgId),
    supabaseAdmin.from('org_payment_accounts').select(`${PAYOUTS_ACCOUNT_COLUMNS}, terms_version`).eq('org_id', orgId).maybeSingle(),
  ]);
  if (error) throw error;
  const row = data as (PayoutsAccountRow & { terms_version: string | null }) | null;
  if (!door || !row || row.disconnected_at) return { kind: 'records' };
  const facts = factsFromRow(row)!;
  // The one gate (Stage 5, C1), with the terms naming event tickets. A plan without online payments holds spots, and so does a
  // cancel (Stage 5: the events path never read one; publicClubRefusal already refuses a cancelled club's events pages, so no
  // family sees the change).
  const why = clubCanTakePayments(door, facts, { termsAgreed: eventTermsAgreed(row.terms_version) });
  if (why === 'switch_off' || why === 'plan' || why === 'cancelled') return { kind: 'records' };
  const bank = takesBankDebit(facts);
  if (why === 'not_taking_payments') return { kind: 'card', ready: false, why: 'paused', feePayer: facts.feePayer, bank };
  if (why === 'terms') return { kind: 'card', ready: false, why: 'terms', feePayer: facts.feePayer, bank };
  return { kind: 'card', ready: true, stripeAccountId: row.stripe_account_id, livemode: !!row.livemode, feePayer: facts.feePayer, bank };
});

// ─── The record, as this module reads it ────────────────────────────────────────────────────────────────────────────

type OnlineRecord = {
  id: string; org_id: string; event_id: string | null; signup_id: string | null; ref: string; event_name: string; event_starts_on: string;
  contact_name: string | null; contact_email: string | null; price_kind: 'one' | 'adult_child'; adult_count: number; child_count: number;
  adult_cents: number; child_cents: number; total_cents: number; tax_cents: number; tax_name: 'GST' | 'HST' | null; tax_rate_bp: number | null;
  tax_number: string | null; seller_name: string; refund_policy: string; refund_fixed_line: string | null; state: string;
  rail: PayRail | null; fee_payer: OnlineFeePayer | null; fee_cents: number; fee_tax_cents: number; paid_on: string | null;
  online_payment_id: string | null; copy_emailed_at: string | null; cleared_emailed_at: string | null;
  /** Gap 3: when the hold began, when it first stood paid or clearing, and whether a Move ever marked it (null: none did). */
  created_at: string; paid_at: string | null; moved_at: string | null;
  /** Mig 648: a Move promised it a full refund on request (ticked, or its stored line was the old one). */
  move_promised_at: string | null;
};
const RECORD_COLUMNS = 'id, org_id, event_id, signup_id, ref, event_name, event_starts_on, contact_name, contact_email, price_kind, adult_count, child_count, adult_cents, child_cents, total_cents, tax_cents, tax_name, tax_rate_bp, tax_number, seller_name, refund_policy, refund_fixed_line, state, rail, fee_payer, fee_cents, fee_tax_cents, paid_on, online_payment_id, copy_emailed_at, cleared_emailed_at, created_at, paid_at, moved_at, move_promised_at';

async function readRecord(id: string): Promise<OnlineRecord | null> {
  const { data, error } = await supabaseAdmin.from('club_event_payments').select(RECORD_COLUMNS).eq('id', id).maybeSingle();
  if (error) throw error;
  return data as OnlineRecord | null;
}

/** What the family was charged: the total, plus the processing fee when the family paid it. */
export const chargeOf = (m: { total_cents: number; fee_cents: number; fee_payer: string | null }) => m.total_cents + (m.fee_payer === 'family' ? m.fee_cents : 0);

// ─── Opening the page ───────────────────────────────────────────────────────────────────────────────────────────────

export type OpenedPage = { ok: true; url: string } | { ok: false; error: string };

/**
 * The one Stripe page for a sign-up the database just held (club_event_signup_place with its rail). Asked of Stripe first and
 * recorded after (the shipped order); any failure closes what opened and makes no sign-up (club_event_online_unpaid).
 */
export async function openEventPage(p: {
  org: { id: string; name: string; slug: string }; eventSlug: string; signupId: string; token: string; origin: string;
}): Promise<OpenedPage> {
  const { data } = await supabaseAdmin.from('club_event_payments').select(RECORD_COLUMNS).eq('signup_id', p.signupId).maybeSingle();
  const m = data as OnlineRecord | null;
  if (!m?.rail || !m.fee_payer) return { ok: false, error: OW.check.couldntOpen };
  const unpaid = () => supabaseAdmin.rpc('club_event_online_unpaid', { p_org: p.org.id, p_payment: m.id });
  const club = await readEventCardClub(p.org.id);
  if (club.kind !== 'card' || !club.ready) { await unpaid(); return { ok: false, error: SW.box.notOpen }; }
  const c = eventCharge(m.total_cents, m.tax_cents, m.tax_rate_bp, m.fee_payer, m.rail);
  // The fee the database froze is the one the button showed (both worked by the same rule); a page never opens at another.
  if (c.feeCents !== m.fee_cents || c.chargeCents !== chargeOf(m) || !canOpen({ feeCents: c.feeCents, totalCents: c.chargeCents, applicationFeeCents: c.applicationFeeCents })) {
    await unpaid();
    return { ok: false, error: OW.check.couldntOpen };
  }
  const id = randomUUID();
  const line = stripeLine(m.event_name, m.adult_count, m.child_count, m.price_kind === 'one');
  const back = `${p.origin}${eventSignupPath(p.org.slug, p.eventSlug, p.token)}`;
  let session: Stripe.Checkout.Session;
  try {
    session = await createCheckout({
      accountId: club.stripeAccountId,
      currency: 'cad',
      rail: m.rail,
      lines: [
        { name: line, amountCents: m.total_cents },
        ...(m.fee_payer === 'family' ? [{ name: 'Processing fee', amountCents: m.fee_cents }] : []),
      ],
      applicationFeeCents: c.applicationFeeCents,
      payerEmail: m.contact_email,
      successUrl: `${back}?paid={CHECKOUT_SESSION_ID}`,
      cancelUrl: `${back}?left=1`,
      description: line,
      // Ids and the rail only (/accounting Q7, /legal must-have 5).
      metadata: { online_payment_id: id, club_event_payment_id: m.id, org_id: p.org.id, flow: 'event', rail: m.rail },
      idempotencyKey: `checkout:${id}`,
      // 32 minutes: Stripe's floor is 30 (a minute's margin on its clock); the spots are held 36 (the webhook's slack).
      expiresAt: Math.floor(Date.now() / 1000) + 32 * 60,
    });
  } catch {
    await unpaid();
    return { ok: false, error: OW.check.couldntOpen };
  }
  const { error } = await supabaseAdmin.rpc('club_event_online_open', {
    p_id: id, p_org: p.org.id, p_payment: m.id, p_stripe_account: club.stripeAccountId, p_description: line,
    p_payer_email: m.contact_email, p_application_fee: toDollars(c.applicationFeeCents), p_fee_pct: c.pctBps / 100,
    p_fee_flat: toDollars(c.flatCents), p_livemode: club.livemode, p_session: session.id,
  });
  if (error || !session.url) {
    await expireCheckout(club.stripeAccountId, session.id).catch(() => null);
    await unpaid();
    return { ok: false, error: OW.check.couldntOpen };
  }
  return { ok: true, url: session.url };
}

/**
 * The family pressed Back on Stripe's page (`?left=1`): the page is closed first (one that completed meanwhile is the
 * landing's to answer, and keeps its spots), then no sign-up is made. Idempotent; answers whether the spots went back now.
 */
export async function leaveEventPage(orgId: string, signupId: string): Promise<boolean> {
  const { data } = await supabaseAdmin.from('club_event_payments').select('id, state, rail, online_payment_id').eq('org_id', orgId).eq('signup_id', signupId).maybeSingle();
  if (!data?.rail || data.state !== 'held') return false;
  if (data.online_payment_id) {
    const { data: op } = await supabaseAdmin.from('online_payments').select('stripe_account_id, stripe_checkout_session_id, status')
      .eq('id', data.online_payment_id as string).maybeSingle();
    if (op?.status === 'open' && op.stripe_checkout_session_id) {
      // The one close (Stage 5, C4). Only a page Stripe says is closed gives the spots back: club_event_online_unpaid reads only
      // 'held', which a page paid a moment ago still is until its landing, so it must not run then. Paid meanwhile: its
      // landing answers it. Still open, or Stripe unread: the page's own end (32 minutes) does.
      if (await closeOpenPage(op.stripe_account_id as string, op.stripe_checkout_session_id as string) !== 'closed') return false;
      await markPageExpired(data.online_payment_id as string);
    } else if (op && op.status !== 'expired') return false;
  }
  const { data: gone, error } = await supabaseAdmin.rpc('club_event_online_unpaid', { p_org: orgId, p_payment: data.id as string });
  if (error) throw error;
  return gone === true;
}

/** Stripe closed the page unpaid (`checkout.session.expired`): no sign-up is made, now rather than at the hold's end. */
export async function eventPageExpired(onlinePaymentId: string): Promise<void> {
  const { data } = await supabaseAdmin.from('online_payments').select('org_id, club_event_payment_id').eq('id', onlinePaymentId).maybeSingle();
  if (!data?.club_event_payment_id) return;
  await supabaseAdmin.rpc('club_event_online_unpaid', { p_org: data.org_id as string, p_payment: data.club_event_payment_id as string });
}

// ─── What the family is told ────────────────────────────────────────────────────────────────────────────────────────

export type MailOrg = { id: string; name: string; slug: string };

/** The club as these emails and notices name it. Shared with lib/club-event-refund-server.ts. */
export async function orgOf(orgId: string): Promise<MailOrg | null> {
  const { data } = await supabaseAdmin.from('organizations').select('id, name, slug').eq('id', orgId).maybeSingle();
  return (data as MailOrg | null) ?? null;
}

/** The club's contact email for "Questions?" lines, or null (never throws). */
export const contactOf = async (orgId: string): Promise<string | null> => (await getClubSiteContent(orgId).catch(() => null))?.contactEmail ?? null;

/** The lines as counts (never names), the held email's own words. */
function countLines(m: OnlineRecord): string[] {
  const HE = PW.heldEmail;
  return m.price_kind === 'one'
    ? [HE.line(m.adult_count + m.child_count, 'person', m.adult_cents)]
    : [m.adult_count ? HE.line(m.adult_count, 'adult', m.adult_cents) : '', m.child_count ? HE.line(m.child_count, 'child', m.child_cents) : ''].filter(Boolean);
}

/** The signed Your sign-up link for this record's sign-up, or null when the sign-up is gone. */
export async function signupHref(org: MailOrg, m: Pick<OnlineRecord, 'signup_id' | 'event_id'>): Promise<string | null> {
  if (!m.signup_id || !m.event_id) return null;
  const [{ data }, { data: address }] = await Promise.all([
    supabaseAdmin.from('club_event_signups').select('link_version').eq('id', m.signup_id).maybeSingle(),
    supabaseAdmin.from('club_event_addresses').select('slug').eq('org_id', org.id).eq('event_id', m.event_id).maybeSingle(),
  ]);
  if (!data || !address?.slug) return null;
  const token = eventSignupToken(m.signup_id, Number(data.link_version ?? 0));
  return token ? `${canonicalAppOrigin().replace(/\/$/, '')}${eventSignupPath(org.slug, address.slug as string, token)}` : null;
}

export type EventMailKey = 'club_event_signed_up_paid' | 'club_event_signed_up_clearing' | 'club_event_payment_cleared' | 'club_event_bank_payment_failed'
  | 'club_event_late_payment_refunded' | 'club_event_taken_off' | 'club_event_refund_didnt_reach' | 'club_event_refunded_in_stripe'
  | 'club_event_payment_taken_back' | 'club_event_credit_note'
  // Session 4B (mig 589): the club's answer to Ask to withdraw, and Mark refunded's email on a taxable sign-up (ruling 5).
  | 'club_event_withdraw_answer' | 'club_event_refund_recorded'
  // Session 4B: the club resends a receipt version (its words as the email, every credit note whole; no link).
  | 'club_event_receipt';

/** One built email to a family: the club's face, its footnote, the shipped door. Also lib/club-event-refund-server.ts's. */
export async function sendEventMail(key: EventMailKey,
  org: MailOrg, to: string, subject: string, body: string[], because: string, eventName: string): Promise<boolean> {
  const face = await readClubEmailOrg(org.id).then(systemMailFace);
  const html = warmEmailDocument([
    ...body,
    accountNoticeFootnoteHtml({ clubName: org.name, reason: because, replyLine: face?.replyLine ?? null }),
  ].join('\n'), face?.club ?? null);
  const sent = await sendTransactionalEmail({
    key, orgId: org.id, to, vars: { eventName }, defaultSubject: subject, defaultHtml: html,
    family: face ? { face, reason: because } : undefined, builtInOnly: true,
  });
  return !!sent && sent.status !== 'provider_error';
}

/**
 * Gap 3 (owner 2026-12-03; /legal + /accounting): the day, time and place a family read BEFORE the club moved the event while it was
 * on Stripe's page ("It was …"), or null when no move came between its hold and its payment. The test is the moves between the record's
 * `created_at` and `paid_at` — never "moved_at is set when the email goes" (a send retried after a later move would say "Before you
 * paid" falsely). Several moves in that window: the first one's "from" is what the family read.
 */
async function movedWhilePaying(m: Pick<OnlineRecord, 'event_id' | 'created_at' | 'paid_at' | 'moved_at'>): Promise<string | null> {
  // No Move ever marked this record (the Move marks a held card or bank record, and a paid one), so none came between hold and payment.
  if (!m.event_id || !m.paid_at || !m.moved_at) return null;
  const { data, error } = await supabaseAdmin.from('club_event_moves')
    .select('from_starts_on, from_ends_on, from_all_day, from_start_time, from_location')
    .eq('event_id', m.event_id).gt('moved_at', m.created_at).lte('moved_at', m.paid_at).order('moved_at').limit(1);
  if (error) throw error;
  const first = (data?.[0] ?? null) as { from_starts_on: string; from_ends_on: string | null; from_all_day: boolean; from_start_time: string | null; from_location: string } | null;
  if (!first) return null;
  const when = moveWhen({ startsOn: first.from_starts_on, endsOn: first.from_ends_on ?? first.from_starts_on, allDay: first.from_all_day, startTime: first.from_start_time?.slice(0, 5) ?? null });
  return `${when}, at ${first.from_location}`;
}

/**
 * THE FAMILY'S COPY, sent once and only when true (/legal MUST 4): "Signed up and paid" once the card payment is recorded paid,
 * "Signed up, payment clearing" at the bank press. It stands alone (ruling 27): the event, the lines as counts, the fee, the
 * total and the tax in it, the pay line, who signed up, the refund words with the fixed line, the keep line, the seller.
 * Claimed first; a send that didn't go releases the claim, so the next landing or replay tries again (/legal SHOULD 2).
 */
export async function sendEventCopyOnce(paymentId: string, card?: { brand: string | null; last4: string | null }, bankLast4?: string | null): Promise<boolean> {
  const m = await readRecord(paymentId);
  if (!m?.rail || !m.contact_email || m.copy_emailed_at || !(m.state === 'paid' || m.state === 'clearing')) return false;
  if (m.rail === 'card' && m.state !== 'paid') return false;
  const { data: claimed } = await supabaseAdmin.from('club_event_payments').update({ copy_emailed_at: new Date().toISOString() })
    .eq('id', m.id).is('copy_emailed_at', null).select('id');
  if (!claimed?.length) return false;
  let sent = false;
  try {
    const org = await orgOf(m.org_id);
    const event = org && m.event_id ? await readClubEvent(org.id, m.event_id) : null;
    if (org && event) {
      const address = await readClubMailingAddress(org.id);
      const href = await signupHref(org, m);
      const charge = chargeOf(m);
      const where = [event.location, event.locationAddress].filter(Boolean).join(', ');
      const E = OW.paidEmail;
      const clearing = m.state === 'clearing';
      // A family that was on Stripe's page at a move is not in the move email: its copy says what changed and that it may withdraw.
      const was = await movedWhilePaying(m);
      const today = formatRecordDay(tournamentToday());
      const paidDay = formatRecordDay(m.paid_on ?? tournamentToday());
      const payLine = clearing
        ? OW.bankEmail.payLine(charge, bankLast4 ?? null, today)
        // A debit that settled before its "completed" arrived is paid by bank debit, never "by card" (/legal after-build MUST 3).
        : m.rail === 'bank_debit' ? E.paidByBank(paidDay, bankLast4 ?? null)
          : E.paidBy(paidDay, card?.brand || card?.last4 ? cardLabel(card.brand, card.last4) : 'card');
      sent = await sendEventMail(clearing ? 'club_event_signed_up_clearing' : 'club_event_signed_up_paid', org, m.contact_email,
        clearing ? OW.bankEmail.subject(event.name) : E.subject(event.name), [
          warmEmailHeading(escapeHtml(clearing ? OW.bankEmail.heading : E.heading)),
          warmEmailParagraph(`<strong>${escapeHtml(PW.heldEmail.keep)}</strong>`),
          warmEmailParagraph(escapeHtml(endSentence(`${event.name}, ${emailWhen(event)}${where ? `, ${where}` : ''}`))),
          ...(was ? [warmEmailParagraph(escapeHtml(E.moved(m.seller_name, event.name, was, `${moveWhen(event)}, at ${event.location}`, clearing, !!m.move_promised_at)))] : []),
          warmEmailParagraph([
            ...countLines(m).map(escapeHtml),
            ...(m.fee_payer === 'family' ? [escapeHtml(E.fee(m.fee_cents))] : []),
            `<strong>${escapeHtml(E.total(charge, m.tax_cents + m.fee_tax_cents, m.tax_name))}</strong>`,
            escapeHtml(OW.check.cad),
          ].join('<br>')),
          warmEmailParagraph(escapeHtml(payLine) + (m.contact_name ? `<br>${escapeHtml(E.signedUpBy(m.contact_name))}` : '')),
          warmEmailParagraph(`<strong>${escapeHtml(PW.heldEmail.policy)}</strong> ${escapeHtml(m.refund_policy)} ${escapeHtml(keptFixedRefundLine(m.refund_fixed_line, m.seller_name))}`),
          ...(href ? [warmEmailButton('Your sign-up', href)] : []),
          warmEmailSmall(escapeHtml(E.linkNote)),
          warmEmailSmall(escapeHtml(PW.form.keepLine(m.seller_name))),
          warmEmailSmall(escapeHtml([PW.heldEmail.foot(m.ref, m.seller_name, address), m.tax_number ? PW.heldEmail.gstNumber(formatGstNumber(m.tax_number)) : ''].filter(Boolean).join(' '))),
        ], E.because, event.name);
    }
  } catch (e) {
    console.error('[club-event-card] the family’s copy did not send:', e instanceof Error ? e.message : String(e));
  }
  if (!sent) await supabaseAdmin.from('club_event_payments').update({ copy_emailed_at: null }).eq('id', m.id);
  return sent;
}

/** "Payment cleared: {event}" — the one line when a bank debit lands (owner ruling 2026-12-01 ask 2). Once. */
export async function sendEventClearedOnce(paymentId: string): Promise<void> {
  const m = await readRecord(paymentId);
  if (m?.rail !== 'bank_debit' || m.state !== 'paid' || !m.contact_email || m.cleared_emailed_at) return;
  const { data: claimed } = await supabaseAdmin.from('club_event_payments').update({ cleared_emailed_at: new Date().toISOString() })
    .eq('id', m.id).is('cleared_emailed_at', null).select('id');
  if (!claimed?.length) return;
  let sent = false;
  try {
    const org = await orgOf(m.org_id);
    if (org) {
      sent = await sendEventMail('club_event_payment_cleared', org, m.contact_email, OW.bankEmail.clearedSubject(m.event_name), [
        warmEmailParagraph(escapeHtml(OW.bankEmail.cleared(chargeOf(m), org.name, m.event_name, formatRecordDay(m.paid_on ?? tournamentToday())))),
      ], OW.paidEmail.because, m.event_name);
    }
  } catch (e) {
    console.error('[club-event-card] the cleared email did not send:', e instanceof Error ? e.message : String(e));
  }
  if (!sent) await supabaseAdmin.from('club_event_payments').update({ cleared_emailed_at: null }).eq('id', m.id);
}

/** How long the daily job keeps offering a family's copy that didn't send (/legal Session 3 SHOULD 3), and how long it waits
 *  first so it never races the landing's own send. */
export const COPY_RETRY_DAYS = 15;
const COPY_RETRY_WAIT_MS = 60 * 60 * 1000;

/**
 * THE FAMILY'S COPY THAT DIDN'T SEND, offered again (Session 4A; Session 3's "Left, said out loud"). The webhook answers Stripe
 * 200 even when the send failed (its claim is released), so nothing else would try again. Daily: a card or bank payment that
 * landed or started clearing between an hour and 15 days ago whose copy (or, for a debit that cleared, its "Payment cleared"
 * line) is still owed. Each send is the shipped once-only door, so a double run sends nothing twice. Counts only.
 */
export async function retryEventCopies(now = new Date()): Promise<{ looked: number; sent: number }> {
  const since = new Date(now.getTime() - COPY_RETRY_DAYS * 24 * 60 * 60 * 1000).toISOString();
  const before = now.getTime() - COPY_RETRY_WAIT_MS;
  const { data, error } = await supabaseAdmin.from('online_payments')
    .select('club_event_payment_id, rail, card_brand, card_last4, bank_last4, landed_at, clearing_at')
    .eq('flow', 'event').in('status', ['paid', 'clearing']).or(`landed_at.gte.${since},clearing_at.gte.${since}`).limit(200);
  if (error) throw error;
  type Row = { club_event_payment_id: string | null; rail: PayRail; card_brand: string | null; card_last4: string | null; bank_last4: string | null; landed_at: string | null; clearing_at: string | null };
  const due = ((data ?? []) as Row[]).filter(r => {
    const at = r.landed_at ?? r.clearing_at;
    return !!r.club_event_payment_id && !!at && Date.parse(at) <= before;
  });
  if (!due.length) return { looked: 0, sent: 0 };
  const { data: owed, error: owedError } = await supabaseAdmin.from('club_event_payments').select('id, state, rail, copy_emailed_at, cleared_emailed_at')
    .in('id', due.map(r => r.club_event_payment_id as string)).not('contact_email', 'is', null)
    .or('copy_emailed_at.is.null,and(rail.eq.bank_debit,state.eq.paid,cleared_emailed_at.is.null)');
  if (owedError) throw owedError;
  const byId = new Map(due.map(r => [r.club_event_payment_id as string, r]));
  // Never "Signed up and paid" to a family whose money has gone back or is going back (Session 4A /review): skip any record a
  // refund has begun on, or whose payment was taken back.
  const ids = ((owed ?? []) as { id: string }[]).map(m => m.id);
  const { data: refunding } = ids.length
    ? await supabaseAdmin.from('club_event_refunds').select('payment_id').in('payment_id', ids).neq('status', 'void')
    : { data: [] };
  const { data: takenBack } = ids.length
    ? await supabaseAdmin.from('club_event_payments').select('id').in('id', ids).not('reversed_at', 'is', null)
    : { data: [] };
  const leave = new Set([...(refunding ?? []).map(r => r.payment_id as string), ...(takenBack ?? []).map(r => r.id as string)]);
  let sent = 0;
  for (const m of (owed ?? []) as Array<{ id: string; state: string; rail: PayRail | null; copy_emailed_at: string | null; cleared_emailed_at: string | null }>) {
    if (leave.has(m.id)) continue;
    const op = byId.get(m.id)!;
    try {
      if (!m.copy_emailed_at && await sendEventCopyOnce(m.id, op.rail === 'card' ? { brand: op.card_brand, last4: op.card_last4 } : undefined, op.bank_last4)) sent++;
      if (m.rail === 'bank_debit' && m.state === 'paid' && !m.cleared_emailed_at) await sendEventClearedOnce(m.id);
    } catch (e) {
      console.error('[club-event-card] a copy retry failed:', e instanceof Error ? e.message : String(e));
    }
  }
  return { looked: (owed ?? []).length, sent };
}

/** A bank debit that didn't go through (/legal 3, MUST 1): exactly one email, never "Pay now", "receipt" or "owes again". The
 *  database stamped the record's release email as sent (its own goes instead), so this is the one. Answers whether it went, for
 *  the events group's notice (Stage 1 /legal SHOULD 2: "The family was emailed" only when it was). */
export async function sendEventDebitFailed(onlinePaymentId: string): Promise<'sent' | 'failed' | 'no-address'> {
  try {
    const { data: op } = await supabaseAdmin.from('online_payments').select('club_event_payment_id, returned_at, return_reason, total_amount')
      .eq('id', onlinePaymentId).maybeSingle();
    const m = op?.club_event_payment_id ? await readRecord(op.club_event_payment_id as string) : null;
    if (!m) return 'failed';
    if (!m.contact_email) return 'no-address';
    const org = await orgOf(m.org_id);
    if (!org) return 'failed';
    const contact = await contactOf(org.id);
    const reason = (op?.return_reason as string | null) ?? null;
    const F = OW.failedEmail;
    return (await sendEventMail('club_event_bank_payment_failed', org, m.contact_email, F.subject(m.event_name), [
      warmEmailParagraph(escapeHtml(F.body(Math.round(Number(op?.total_amount ?? 0) * 100), m.event_name,
        formatRecordDay((op?.returned_at as string | null) ?? new Date().toISOString()), debitReasonWords(reason), org.name))),
      warmEmailParagraph(escapeHtml(F.questions(contact, org.name))),
    ], F.because, m.event_name)) ? 'sent' : 'failed';
  } catch (e) {
    console.error('[club-event-card] the debit-failed email did not send:', e instanceof Error ? e.message : String(e));
    return 'failed';
  }
}

/** The bank's reason as the family's email and the club's notice say it (null: no reason, no clause). */
export const debitReasonWords = (r: string | null): string | null =>
  (r === 'insufficient_funds' ? 'there wasn’t enough money in the account'
    : r === 'account_closed' ? 'the account is closed'
    : r === 'invalid_account' ? 'the bank couldn’t find the account'
    : r === 'not_authorized' ? 'the account holder didn’t authorize it' : null);

// ─── The late payment: refunded in full by FieldLogicHQ (ruling 7; our fee kept since Stage 0 S0-6) ─────────────────

type RefundRow = {
  id: string; org_id: string; payment_id: string; online_payment_id: string; amount_cents: number; status: string;
  stripe_refund_id: string | null; fee_returned_cents: number | null; payer_emailed_at: string | null; owners_told_at: string | null;
};

/** An answer Stripe GAVE (a refusal), as opposed to a lost connection that may still have made the refund. */
export const stripeRefused = (e: unknown): boolean =>
  ['StripeInvalidRequestError', 'StripeCardError', 'StripePermissionError'].includes((e as { type?: string } | null)?.type ?? '');
/** The short reason a refusal is kept under (a club event's refund and a camp's). */
export const refusalCode = (e: unknown): string => {
  const x = e as { code?: string; decline_code?: string; raw?: { code?: string } } | null;
  return (x?.decline_code ?? x?.code ?? x?.raw?.code ?? 'declined').slice(0, 60);
};

/**
 * Make the late payment's refund (idempotent on its row: Stripe's idempotency key is the row's id). Throws on a passing
 * failure so Stripe's event is redelivered and this runs again (/legal MUST 5: "retry"); a refusal Stripe gave is recorded
 * failed and the events group told to refund it by hand (pinned, Stage 1 D3). `payerEmail` is Stripe's page's address (the record forgot its contact).
 *
 * Online payments, one standard, Stage 0: while the switch is off (S0-4) or a dispute is open on the payment (B7) it waits,
 * still pending and unasked, and the daily sweep asks once both clear. Our application fee is no longer returned (S0-6, owner
 * 2026-12-11): the club's balance carries the whole fee, as on every other path, and its one cost line says so (mig 631).
 */
export async function refundLatePayment(refundId: string, payerEmail: string | null): Promise<void> {
  const { data } = await supabaseAdmin.from('club_event_refunds').select('*').eq('id', refundId).maybeSingle();
  const r = data as RefundRow | null;
  if (!r || r.status === 'failed') return;
  const { data: op } = await supabaseAdmin.from('online_payments')
    .select('id, stripe_account_id, stripe_payment_intent_id, stripe_charge_id, application_fee_amount, fee_amount, rail, payer_email')
    .eq('id', r.online_payment_id).maybeSingle();
  if (!op?.stripe_payment_intent_id) return;
  const to = payerEmail ?? (op.payer_email as string | null);
  if (r.status === 'pending' && !r.stripe_refund_id) {
    if (!onlinePaymentsOn() || (await disputedPayments([r.online_payment_id])).size) return;
    let refund: Stripe.Refund;
    // A refund already made for this row (a crash after Stripe's answer, retried past its 24-hour idempotency key) is adopted,
    // never refused as "already refunded" (/review 2026-12-01 finding 6).
    const made = (await listRefunds(op.stripe_account_id as string, op.stripe_payment_intent_id as string).catch(() => []))
      .find(x => x.metadata?.club_event_refund_id === r.id);
    try {
      refund = made ?? await refundToCard({
        accountId: op.stripe_account_id as string, paymentIntentId: op.stripe_payment_intent_id as string,
        amountCents: r.amount_cents, refundId: r.id,
        metadata: { club_event_refund_id: r.id, online_payment_id: r.online_payment_id, reason: 'late_payment' },
      });
    } catch (e) {
      if (!stripeRefused(e)) throw e;
      await settle(r.id, null, 'failed', 'Stripe refused the refund', null);
      await tellRefundFailedOnce(r.id, to);
      return;
    }
    // Our returned fee is written only once Stripe has made the refund (settleFromStripe), never at its create (/accounting Session 3
    // SHOULD 1, carried into Session 4A §8): a refund that stays pending or fails returned nothing.
    await supabaseAdmin.from('club_event_refunds').update({ stripe_refund_id: refund.id }).eq('id', r.id);
    await settleFromStripe(r.id, refund, op);
  }
  await tellPayerOnce(r.id, to);
  await tellOwnersOnce(r.id, true);
}

/**
 * What Stripe says came back of OUR application fee on a succeeded late refund. Looks twice (the fee's return may not show for a
 * few seconds after the refund). Never throws and never invents a figure: no figure means no credit record, a note on the refund,
 * and a line on the owner's fee-record page (/accounting F3).
 */
export type FeeReturnRead =
  { cents: number | null; refundId: string | null; returnedAt?: string | null; note: string | null; why?: 'none_returned' | 'unreadable' | 'no_charge' | 'no_fee_on_charge' };

export async function readFeeReturn(op: { stripe_account_id: unknown; stripe_charge_id: unknown; application_fee_amount: unknown },
  opts: { wait?: boolean } = {}): Promise<FeeReturnRead> {
  // A payment that took no application fee has nothing to return (the record never wrote one): 0 is the true answer, and no credit is made.
  if (!(Number(op.application_fee_amount ?? 0) > 0)) return { cents: 0, refundId: null, note: null };
  if (!op.stripe_charge_id) return { cents: null, refundId: null, note: 'The charge was not recorded, so Stripe was not asked about our fee', why: 'no_charge' };
  const read = () => readApplicationFeeReturn(op.stripe_account_id as string, op.stripe_charge_id as string);
  try {
    let back = await read();
    // The fee's return may not show for a few seconds after the refund; a read by hand (the owner already returned it) looks once.
    if (back && back.returnedCents <= 0 && opts.wait !== false) { await new Promise(r => setTimeout(r, 4000)); back = (await read()) ?? back; }
    if (!back) return { cents: null, refundId: null, note: 'The charge carries no application fee', why: 'no_fee_on_charge' };
    if (back.returnedCents <= 0) return { cents: null, refundId: null, note: 'Stripe shows none of our fee returned on this refund', why: 'none_returned' };
    const stored = Math.round(Number(op.application_fee_amount ?? 0) * 100);
    return { cents: back.returnedCents, refundId: back.refundId, returnedAt: back.returnedAt, note: back.returnedCents !== stored ? `Stripe returned ${back.returnedCents} of ${stored} cents` : null };
  } catch (error) {
    void captureError(error, { route: 'club-event-card' });
    return { cents: null, refundId: null, note: 'Stripe could not be read about our fee', why: 'unreadable' };
  }
}

/** Stripe's answer on a late refund (its create, or a later refund event). Stripe's kept fee is the club's cost on success. */
async function settleFromStripe(refundId: string, refund: Stripe.Refund,
  op: { stripe_account_id: unknown; stripe_charge_id: unknown; fee_amount: unknown; application_fee_amount: unknown }): Promise<void> {
  const status = refund.status === 'succeeded' ? 'succeeded' : refund.status === 'failed' || refund.status === 'canceled' ? 'failed' : 'pending';
  let kept: number | null = null;
  if (status === 'succeeded') {
    // Stripe's own fee on the charge, read from its balance transaction; else the standard part we stored (fee − ours).
    const charge = op.stripe_charge_id ? await retrieveChargeWithFee(op.stripe_account_id as string, op.stripe_charge_id as string).catch(() => null) : null;
    kept = stripeFeeCents(charge?.balance_transaction as Stripe.BalanceTransaction | null)
      ?? Math.round((Number(op.fee_amount ?? 0) - Number(op.application_fee_amount ?? 0)) * 100);
  }
  // Our fee's return is read from Stripe BEFORE the refund is marked done (/review: after the mark nothing ever looks at a succeeded
  // row again, so a process that stopped in this window lost the credit for good; before it, the row is still pending and the sweep
  // retries). Only what STRIPE says came back is recorded, never the stored figure (/accounting M7).
  // Stage 0 S0-6: the refund no longer asks for our fee back, so "none returned" (or a charge carrying no fee) is the expected answer:
  // 0, no note. The second look stays (/review): a refund asked before the change, settling later, may show its return a few seconds on.
  const feeReturn = status === 'succeeded' ? await readFeeReturn(op) : null;
  if (feeReturn?.why === 'none_returned' || feeReturn?.why === 'no_fee_on_charge') { feeReturn.cents = 0; feeReturn.note = null; }
  // What of our fee the club's balance carried: all of it unless Stripe says some came back. An unreadable answer books it all (we
  // no longer ask for it back), and its note stays on the owner's fee-record page.
  const ours = Math.round(Number(op.application_fee_amount ?? 0) * 100);
  const ourKept = status === 'succeeded' ? Math.max(0, ours - (feeReturn?.cents ?? 0)) : 0;
  await settle(refundId, refund.id, status, status === 'failed' ? 'Stripe could not complete the refund' : null, kept, ourKept);
  // The credit record (mig 604) is written by the database when fee_returned_cents is first set above 0, with Stripe's fee-refund id
  // copied from the same update; 0 writes none.
  if (feeReturn) {
    await supabaseAdmin.from('club_event_refunds')
      .update(feeReturn.cents != null
        ? { fee_returned_cents: feeReturn.cents, ...(feeReturn.refundId ? { stripe_fee_refund_id: feeReturn.refundId } : {}),
            ...(feeReturn.returnedAt ? { fee_returned_at: feeReturn.returnedAt } : {}), fee_return_error: feeReturn.note }
        : { fee_return_error: feeReturn.note })
      .eq('id', refundId).is('fee_returned_cents', null);
  }
  if (status === 'failed') {
    const { data: op2 } = await supabaseAdmin.from('club_event_refunds').select('online_payment_id').eq('id', refundId).maybeSingle();
    const { data: pay } = op2 ? await supabaseAdmin.from('online_payments').select('payer_email').eq('id', op2.online_payment_id as string).maybeSingle() : { data: null };
    await tellRefundFailedOnce(refundId, (pay?.payer_email as string | null) ?? null);
  }
}

/**
 * A late refund Stripe refused, or one that failed after it was accepted (/legal after-build MUST 4): its OWN claim, so an
 * earlier "refunded" notice never silences it. The events group is asked to refund it by hand (pinned, Stage 1 D3); the payer is
 * told to expect it from the club, never that it was refunded. Once.
 */
async function tellRefundFailedOnce(refundId: string, to: string | null): Promise<void> {
  const { data: claimed } = await supabaseAdmin.from('club_event_refunds').update({ failure_told_at: new Date().toISOString() })
    .eq('id', refundId).is('failure_told_at', null).select('id');
  if (!claimed?.length) return;
  const f = await refundFacts(refundId);
  if (!f) return;
  await notifyEventGroup(f, false, false);
  if (to) {
    const contact = await contactOf(f.org.id);
    const L = OW.lateEmail;
    await sendEventMail('club_event_late_payment_refunded', f.org, to, L.failedSubject(f.m.event_name), [
      warmEmailParagraph(escapeHtml(f.cancelled ? L.cancelledFailedBody(f.m.event_name, f.r.amount_cents, f.org.name)
        : L.failedBody(f.m.event_name, f.r.amount_cents, f.org.name))),
      warmEmailParagraph(escapeHtml(OW.failedEmail.questions(contact, f.org.name))),
    ], L.because, f.m.event_name).catch(() => false);
  }
}

async function settle(refundId: string, stripeRefundId: string | null, status: 'pending' | 'succeeded' | 'failed', reason: string | null,
  kept: number | null, ourKept = 0): Promise<void> {
  const { error } = await supabaseAdmin.rpc('club_event_late_refund_settle', {
    p_refund: refundId, p_stripe_refund: stripeRefundId, p_status: status, p_reason: reason, p_stripe_kept_cents: kept, p_our_kept_cents: ourKept,
  });
  if (error) throw error;
}

/** A refund event on a flow = event payment (lib/online-payment-landing.ts `applyRefundEvent`): our own late refund settles;
 *  anything else is a club's refund made in Stripe, Session 4's to book — it never falls to the team or league writer. */
export async function settleEventRefundEvent(refund: Stripe.Refund): Promise<boolean> {
  // Only the late-payment refund is this door's (Session 4A: the club's own refunds share the table and the metadata key, and
  // answer through lib/club-event-refund-server.ts).
  // Stage 5 follow-up call 7 (owner 2026-12-16): a read that failed is not "not this door's". Thrown, the Connect webhook answers
  // 500 and Stripe sends the refund again; read as none, it fell to the club's refund door.
  const byStripe = await supabaseAdmin.from('club_event_refunds').select('id, online_payment_id, status').eq('stripe_refund_id', refund.id)
    .eq('reason', 'late_payment').maybeSingle();
  if (byStripe.error) throw new Error(`Event refund will retry: ${byStripe.error.message}`);
  let data = byStripe.data;
  // An event that beat the create's answer (/review 2026-12-01 finding 5): matched by our own id on the refund, then keeps Stripe's.
  const ours = refund.metadata?.club_event_refund_id;
  if (!data && typeof ours === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(ours)) {
    const byOurs = await supabaseAdmin.from('club_event_refunds').select('id, online_payment_id, status').eq('id', ours).eq('reason', 'late_payment').maybeSingle();
    if (byOurs.error) throw new Error(`Event refund will retry: ${byOurs.error.message}`);
    data = byOurs.data;
    if (data) await supabaseAdmin.from('club_event_refunds').update({ stripe_refund_id: refund.id }).eq('id', data.id as string).is('stripe_refund_id', null);
  }
  if (!data) return false;
  if (data.status === 'succeeded') return true;
  const { data: op } = await supabaseAdmin.from('online_payments').select('stripe_account_id, stripe_charge_id, fee_amount, application_fee_amount')
    .eq('id', data.online_payment_id as string).maybeSingle();
  if (op) await settleFromStripe(data.id as string, refund, op);
  return true;
}

async function refundFacts(refundId: string) {
  const { data: r } = await supabaseAdmin.from('club_event_refunds').select('*').eq('id', refundId).maybeSingle();
  if (!r) return null;
  const m = await readRecord(r.payment_id as string);
  const { data: op } = await supabaseAdmin.from('online_payments').select('rail, land_error').eq('id', r.online_payment_id as string).maybeSingle();
  const org = m ? await orgOf(m.org_id) : null;
  return m && org ? {
    r: r as RefundRow & { failure_reason: string | null }, m, org, rail: ((op?.rail as PayRail | null) ?? 'card'),
    // The event was cancelled while the family paid: the same refund, its own words (Session 4A /legal review i).
    cancelled: lateBecauseCancelled(op?.land_error as string | null),
  } : null;
}

/** "Your payment for {event} was refunded" — once Stripe accepted the refund (pending or succeeded), never before. */
async function tellPayerOnce(refundId: string, to: string | null): Promise<void> {
  if (!to) return;
  const f = await refundFacts(refundId);
  if (!f || f.r.status === 'failed' || !f.r.stripe_refund_id || f.r.payer_emailed_at) return;
  const { data: claimed } = await supabaseAdmin.from('club_event_refunds').update({ payer_emailed_at: new Date().toISOString() })
    .eq('id', refundId).is('payer_emailed_at', null).select('id');
  if (!claimed?.length) return;
  const contact = await contactOf(f.org.id);
  const L = OW.lateEmail;
  const sent = await sendEventMail('club_event_late_payment_refunded', f.org, to, L.subject(f.m.event_name), [
    warmEmailParagraph(escapeHtml(f.cancelled ? L.cancelledBody(f.org.name, f.m.event_name, f.r.amount_cents, f.rail)
      : L.body(f.m.event_name, f.r.amount_cents, f.rail))),
    warmEmailParagraph(escapeHtml(OW.failedEmail.questions(contact, f.org.name))),
  ], L.because, f.m.event_name).catch(() => false);
  if (!sent) await supabaseAdmin.from('club_event_refunds').update({ payer_emailed_at: null }).eq('id', refundId);
}

/** The events group's notice (/legal 4; N1), once per refund Stripe accepted: no payer's name or email. */
async function tellOwnersOnce(refundId: string, feeBack: boolean): Promise<void> {
  const f = await refundFacts(refundId);
  if (!f || f.r.owners_told_at || f.r.status === 'failed') return;
  const { data: claimed } = await supabaseAdmin.from('club_event_refunds').update({ owners_told_at: new Date().toISOString() })
    .eq('id', refundId).is('owners_told_at', null).select('id');
  if (!claimed?.length) return;
  await notifyEventGroup(f, true, feeBack);
}

async function notifyEventGroup(f: NonNullable<Awaited<ReturnType<typeof refundFacts>>>, accepted: boolean, feeBack: boolean): Promise<void> {
  const refundId = f.r.id;
  const userIds = await eventMoneyPeople(f.org.id);
  if (!userIds.length) return;
  const n = f.m.adult_count + f.m.child_count;
  const N = OW.lateNotice;
  await notify({
    // Stage 1 (D3, N1): a refund that didn't go is pinned until it is settled (the shared `card_refund_failed`, its resolver reading `clubEventRefundId`); a refund Stripe accepted
    // is the quiet notice it always was.
    orgId: f.org.id, userIds, eventType: accepted ? 'event_late_refund' : 'card_refund_failed',
    title: accepted ? (f.cancelled ? N.cancelledTitle(f.m.event_name) : N.title(f.m.event_name)) : N.failedTitle(f.m.event_name),
    body: accepted
      ? (f.cancelled ? N.cancelledBody(f.r.amount_cents, n, f.org.name, f.m.event_name, f.rail, feeBack && (f.r.fee_returned_cents ?? 0) > 0)
        : N.body(f.r.amount_cents, n, f.org.name, f.rail, feeBack && (f.r.fee_returned_cents ?? 0) > 0))
      : N.failedBody(f.r.amount_cents, n, 'Stripe refused it'),
    // The payment arrived after its spots were gone, so there is no sign-up to open: the event (D5).
    link: eventNoticeHref(f.org.slug, f.m.event_id),
    metadata: { clubEventRefundId: refundId },
  });
}
