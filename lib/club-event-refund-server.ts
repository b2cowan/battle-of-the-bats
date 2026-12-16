import 'server-only';
/**
 * MONEY GOING BACK ON A CLUB EVENT — the server's door (Board Ready Stage 5 Part 4 Session 4A; rulings 8 and 9, 4A-1 to 4A-13;
 * mig 584). Cancel and Put it back, Refund and take off the list, Mark refunded, Stripe's answers (the press, the webhook and
 * the daily sweep), a refund the club made in its own Stripe account, and a payment taken back. Every word is
 * lib/club-event-refund-words.ts.
 *
 *   · Our fee is never returned on a club refund (/accounting 4A §8), nor since Stage 0 S0-6 on the late-payment one: the guard
 *     test holds it.
 *   · Stage 0 (B7, B8, S0-4): a press that would send money to a card or bank account is refused while the switch is off or the
 *     bank disputes the payment (`onlineRefundRefusal`); the runner itself (`makeClubRefund`) leaves a refund pending and unasked
 *     in either case, and the daily sweep asks once both clear.
 *   · Nothing about a person reaches Stripe (/legal MUST 12): a refund's metadata is our ids only.
 *   · A family's email is picked by what the refund DID, after it was tried (/legal MUST 1).
 */
import type Stripe from 'stripe';
import { supabaseAdmin } from './supabase-admin';
import { fetchAll, fetchAllIn } from './supabase-paging';
import { listRefunds, refundToCard, retrieveRefund } from './stripe-connect';
import { escapeHtml } from './email';
import { warmEmailButton, warmEmailHeading, warmEmailParagraph, warmEmailSmall } from './email-envelope-warm';
import { formatGstNumber } from './club-sponsorships';
import { formatRecordDay, formatShortWeekdayDate, orgDayKey, tournamentToday } from './timezone';
import { notify } from './notify';
import { isUuid } from './utils';
import { emailWhen, type ClubEvent } from './club-events';
import { readClubEvent } from './club-events-server';
import { sendEventNotices, signupStanding } from './club-event-signup-server';
import { REFUND_WORDS as RW, WITHDRAW_WORDS as WD, peopleCount, questionsLine, type Rail } from './club-event-refund-words';
import { MOVE_WORDS as MV } from './club-event-move-words';
import { TEAM_BILL_WORDS } from './club-event-team-bill-words';
import { tellTeamsCancelled, type CancelledTeam } from './club-event-team-notice-server';
import { clearSettled } from './needs-attention';
import { onlinePaymentsOn } from './online-payments-switch';
import { disputedPayments } from './refund-guard';
import type { RefundListRow } from './club-event-refund';
import {
  chargeOf, contactOf, orgOf, refundLatePayment, sendEventMail, settleEventRefundEvent, signupHref, stripeRefused,
  type EventMailKey, type MailOrg,
} from './club-event-card-server';
import { eventMoneyPeople, eventNoticeHref } from './money-notice-people';

type Org = MailOrg;
export type Actor = { id: string | null; name: string };
/** `emailed: false` is only ever said when a family email was owed and didn't go (Mark refunded's credit note; the club is told). */
export type RefundAct = { ok: true; status?: string; emailed?: boolean } | { ok: false; status: number; error: string };

const S = RW.club.say;

// ─── Reading ─────────────────────────────────────────────────────────────────────────────────────────────────────────

type RefundRow = {
  id: string; org_id: string; payment_id: string; online_payment_id: string | null; reason: 'late_payment' | 'cancel' | 'take_off' | 'stripe_dashboard' | 'withdraw';
  rail: Rail | null; amount_cents: number; status: string; stripe_refund_id: string | null; whole: boolean; fee_back_cents: number;
  failure_reason: string | null; emailed_at: string | null; failure_told_at: string | null; owners_told_at: string | null; created_at: string;
};
type PaymentRecord = {
  id: string; org_id: string; event_id: string | null; signup_id: string | null; ref: string; event_name: string; event_starts_on: string;
  contact_name: string | null; contact_email: string | null; total_cents: number; tax_class: string; paid_on: string | null;
  rail: Rail | null; fee_payer: string | null; fee_cents: number; seller_name: string; paid_method: string | null;
  adult_count: number; child_count: number;
  /** A team's bill (mig 628): the team pays, so the team is the payer's name. */
  team_name: string | null;
  /** Part 4 (mig 641): a team bill the event's cancel ended (ended_by 'club'). */
  ended_at: string | null; ended_by: string | null;
};
const RECORD = 'id, org_id, event_id, signup_id, ref, event_name, event_starts_on, contact_name, contact_email, total_cents, tax_class, paid_on, rail, fee_payer, fee_cents, seller_name, paid_method, adult_count, child_count, team_name, ended_at, ended_by';

async function refundOf(id: string): Promise<RefundRow | null> {
  const { data, error } = await supabaseAdmin.from('club_event_refunds').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return data as RefundRow | null;
}
async function recordOf(id: string): Promise<PaymentRecord | null> {
  const { data, error } = await supabaseAdmin.from('club_event_payments').select(RECORD).eq('id', id).maybeSingle();
  if (error) throw error;
  return data as PaymentRecord | null;
}
const today = () => formatShortWeekdayDate(tournamentToday());

/** Several refunds / records / live credit notes at once (the cancel reads one of each per sign-up). */
async function refundsByIds(ids: readonly string[]): Promise<Map<string, RefundRow>> {
  const rows = await fetchAllIn<RefundRow>(ids, (chunk, a, b) => supabaseAdmin.from('club_event_refunds').select('*').in('id', chunk).order('id').range(a, b));
  return new Map(rows.map(r => [r.id, r]));
}
async function recordsByIds(ids: readonly string[]): Promise<Map<string, PaymentRecord>> {
  const rows = await fetchAllIn<PaymentRecord>(ids, (chunk, a, b) => supabaseAdmin.from('club_event_payments').select(RECORD).in('id', chunk).order('id').range(a, b));
  return new Map(rows.map(r => [r.id, r]));
}
async function liveNotesByRefund(refundIds: readonly string[]): Promise<Map<string, Note>> {
  const rows = await fetchAllIn<Note & { refund_id: string }>(refundIds, (chunk, a, b) => supabaseAdmin.from('club_event_credit_notes').select('*')
    .in('refund_id', chunk).is('cancelled_at', null).order('id').range(a, b));
  return new Map(rows.map(n => [n.refund_id, n]));
}

/** Refund by hand on this event (ruling 4A-10): what the club sends back itself, and the refunds Stripe hasn't finished (shown
 *  as on their way, never with Mark refunded: ruling 4A-1). The payer's name is the record's (ruling 1). */
export async function readRefundList(orgId: string, eventId: string): Promise<RefundListRow[]> {
  // Paged and chunked: a large event's list must never break Who's coming's one read (/review 2026-12-01).
  const records = await fetchAll<PaymentRecord>((a, b) => supabaseAdmin.from('club_event_payments').select(RECORD)
    .eq('org_id', orgId).eq('event_id', eventId).order('id').range(a, b));
  const byId = new Map(records.map(r => [r.id, r]));
  if (!byId.size) return [];
  const data = await fetchAllIn<RefundRow>([...byId.keys()], (chunk, a, b) => supabaseAdmin.from('club_event_refunds').select('*')
    .in('payment_id', chunk).in('reason', ['cancel', 'take_off', 'withdraw', 'team_take_off']).in('status', ['by_hand', 'pending']).order('created_at').range(a, b));
  // Part 3 (mig 638): a team's refund names how many came off, from the request it answered (a Remove a name took one off).
  const teamRefunds = data.filter(r => (r.reason as string) === 'team_take_off').map(r => r.id);
  const asks = await fetchAllIn<{ refund_id: string; off_adults: number | null; off_children: number | null }>(teamRefunds, (chunk, a, b) =>
    supabaseAdmin.from('club_event_team_requests').select('refund_id, off_adults, off_children').in('refund_id', chunk).order('id').range(a, b));
  const offOf = new Map(asks.map(q => [q.refund_id, (q.off_adults ?? 0) + (q.off_children ?? 0)]));
  // The club's own Remove a name answers no request: its count is on the credit note (taxable) or the lower version (exempt) the
  // same lowering wrote, in the same transaction as the refund, so with the same created_at.
  const byClub = data.filter(r => (r.reason as string) === 'team_take_off' && !offOf.has(r.id));
  if (byClub.length) {
    const bills = [...new Set(byClub.map(r => r.payment_id))];
    type Lowered = { payment_id: string; created_at: string; off_adults?: number; off_children?: number; team_off_adults?: number; team_off_children?: number };
    const [notes, versions] = await Promise.all([
      fetchAllIn<Lowered>(bills, (chunk, a, b) => supabaseAdmin.from('club_event_credit_notes')
        .select('payment_id, created_at, team_off_adults, team_off_children').in('payment_id', chunk).is('refund_id', null).order('id').range(a, b)),
      fetchAllIn<Lowered>(bills, (chunk, a, b) => supabaseAdmin.from('club_event_team_bill_versions')
        .select('payment_id, created_at, off_adults, off_children').in('payment_id', chunk).eq('change', 'lower').order('id').range(a, b)),
    ]);
    const byMoment = new Map([...notes, ...versions].map(l => [`${l.payment_id}|${new Date(l.created_at).getTime()}`,
      (l.team_off_adults ?? l.off_adults ?? 0) + (l.team_off_children ?? l.off_children ?? 0)]));
    for (const r of byClub) {
      const n = byMoment.get(`${r.payment_id}|${new Date(r.created_at).getTime()}`);
      if (n != null) offOf.set(r.id, n);
    }
  }
  // Stage 1 Session B (O0-1): a refund never asked of Stripe while the payer's bank disputes the payment waits for the dispute. A
  // screen: a failed read says no dispute (the row reads "on its way", as before) rather than hiding the card.
  const unasked = data.filter(r => r.status === 'pending' && !r.stripe_refund_id && r.online_payment_id).map(r => r.online_payment_id!);
  const disputed = await disputedPayments(unasked).catch(e => {
    console.error('[club-event-refund] the dispute read failed:', e instanceof Error ? e.message : String(e));
    return new Set<string>();
  });
  return data.map(r => {
    const m = byId.get(r.payment_id)!;
    // Part 4 (mig 641): a team's give-back the event's cancel made (at the cancel, or at a Confirm received after it) says so.
    const byCancel = (r.reason as string) === 'team_take_off' && !!m.team_name && m.ended_by === 'club' && !!m.ended_at
      && Date.parse(r.created_at) >= Date.parse(m.ended_at);
    return {
      refundId: r.id, signupId: m.signup_id, ref: m.ref, name: m.team_name ?? m.contact_name ?? '', amountCents: r.amount_cents,
      status: r.status as 'by_hand' | 'pending', rail: r.rail, paidMethod: m.paid_method, failureReason: r.failure_reason, paidOn: m.paid_on,
      // A team's credit note was issued when the bill was lowered, so Mark refunded emails none (taxable: false here).
      taxable: m.tax_class === 'taxable' && (r.reason as string) !== 'team_take_off', part: !r.whole,
      teamOff: (r.reason as string) === 'team_take_off' && !byCancel ? offOf.get(r.id) ?? 0 : null,
      teamCancel: byCancel,
      waitsForDispute: r.status === 'pending' && !r.stripe_refund_id && !!r.online_payment_id && disputed.has(r.online_payment_id),
    };
  });
}

// ─── Stripe: make a club refund, and take its answer ──────────────────────────────────────────────────────────────────

const refusalCode = (e: unknown): string => {
  const x = e as { code?: string; decline_code?: string; raw?: { code?: string } } | null;
  return (x?.decline_code ?? x?.code ?? x?.raw?.code ?? 'declined').slice(0, 60);
};

type Answer = { status: string; from: string; already?: boolean; undone?: boolean; ended?: boolean; creditNoteId?: string | null; twice?: boolean };

async function answer(refundId: string, stripeId: string | null, status: 'pending' | 'succeeded' | 'failed', reason: string | null, day?: string): Promise<Answer> {
  const { data, error } = await supabaseAdmin.rpc('club_event_refund_answer', {
    p_refund: refundId, p_stripe_refund: stripeId, p_status: status, p_reason: reason, p_day: day ?? tournamentToday(),
  });
  if (error) throw error;
  return data as Answer;
}
const stripeStatus = (r: Stripe.Refund): 'pending' | 'succeeded' | 'failed' =>
  (r.status === 'succeeded' ? 'succeeded' : r.status === 'failed' || r.status === 'canceled' ? 'failed' : 'pending');
const stripeDay = (r: Stripe.Refund) => orgDayKey(new Date((r.created ?? Date.now() / 1000) * 1000).toISOString());

/** Stripe's answer for a refund Stripe made (the press, the sweep, the webhook): taken, then the one case nothing books told. */
async function answerMade(refundId: string, refund: Stripe.Refund): Promise<Answer> {
  const a = await answer(refundId, refund.id, stripeStatus(refund), refund.failure_reason ?? null, stripeDay(refund));
  if (a.status === 'void' && stripeStatus(refund) !== 'failed') await tellVoidRefundMade(refundId, refund);
  return a;
}

/**
 * Stage 1 Session B2 (owner ruling 2026-12-12, item 5): Stripe made this refund in the moment it stopped being owed: a lost dispute
 * (or a cleared debit taken back, mig 634) or the event put back on (club_event_put_back) voided the row while it was being asked.
 * The answer ignores a void row, so nothing books it. The row keeps Stripe's id as its record (claimed once, so the webhook's
 * second delivery says nothing more), and the events group is told; the books don't change (the club decides). Never throws.
 */
async function tellVoidRefundMade(refundId: string, refund: Stripe.Refund): Promise<void> {
  try {
    const { data: claimed, error } = await supabaseAdmin.from('club_event_refunds').update({ stripe_refund_id: refund.id })
      .eq('id', refundId).eq('status', 'void').is('stripe_refund_id', null).select('payment_id, online_payment_id, voided_at');
    if (error) throw error;
    const row = claimed?.[0] as { payment_id: string; online_payment_id: string | null; voided_at: string | null } | undefined;
    if (!row) return;
    const paymentId = row.payment_id;
    const m = await recordOf(paymentId);
    const org = m ? await orgOf(m.org_id) : null;
    if (!m || !org) return;
    // /legal B2 NOTE 2: the cause by the void's own moment, never by what the payment reads now (a win clears the record's
    // reversal; a put-back may come before a loss). A loss voids in the reversal's transaction: voided_at = online_payments.reversed_at.
    const { data: op } = row.online_payment_id
      ? await supabaseAdmin.from('online_payments').select('reversed_at').eq('id', row.online_payment_id).maybeSingle() : { data: null };
    const reversedAt = (op?.reversed_at as string | null | undefined) ?? null;
    const why = reversedAt && row.voided_at && new Date(reversedAt).getTime() === new Date(row.voided_at).getTime() ? 'taken_back' : 'put_back';
    await notifyEventPeople(org, m, RW.notice.voidMadeTitle(m.event_name), RW.notice.voidMadeBody(refund.amount ?? 0, why), `void-made:${refund.id}`);
  } catch (e) {
    console.error('[club-event-refund] a refund Stripe made after it was voided was not told:', refundId, e instanceof Error ? e.message : String(e));
  }
}

/**
 * Ask Stripe for a club refund that is pending with no Stripe id yet (idempotent on the row: the key is the row's id; one
 * already made for it is adopted). Our fee is never returned. A refusal Stripe gives moves it to Refund by hand. Throws on a
 * passing failure so the sweep tries again. Answers what Stripe said.
 *
 * While the switch is off (S0-4) or a dispute is open on the payment (B7), nothing is asked: the refund stays pending, and the
 * daily sweep asks once both clear (null, as for any refund this does not ask).
 */
export async function makeClubRefund(refundId: string): Promise<Answer | null> {
  const r = await refundOf(refundId);
  if (!r || r.status !== 'pending' || r.stripe_refund_id || !r.online_payment_id || r.reason === 'late_payment' || r.reason === 'stripe_dashboard') return null;
  if (!onlinePaymentsOn() || (await disputedPayments([r.online_payment_id])).size) return null;
  const { data: op } = await supabaseAdmin.from('online_payments').select('stripe_account_id, stripe_payment_intent_id')
    .eq('id', r.online_payment_id).maybeSingle();
  if (!op?.stripe_payment_intent_id) return null;
  const m = await recordOf(r.payment_id);
  let refund: Stripe.Refund;
  // A read that fails throws (the sweep asks again later): a swallowed one, past Stripe's 24-hour idempotency key, could make a
  // second refund (/review 2026-12-01).
  const made = (await listRefunds(op.stripe_account_id as string, op.stripe_payment_intent_id as string))
    .find(x => x.metadata?.club_event_refund_id === r.id);
  try {
    refund = made ?? await refundToCard({
      accountId: op.stripe_account_id as string, paymentIntentId: op.stripe_payment_intent_id as string,
      amountCents: r.amount_cents, refundId: r.id,
      // Ids only (/legal MUST 12): never a name, an email or anything typed.
      metadata: { club_event_refund_id: r.id, club_event_payment_id: r.payment_id, club_event_id: m?.event_id ?? '', reason: r.reason },
    });
  } catch (e) {
    if (!stripeRefused(e)) throw e;
    return answer(r.id, null, 'failed', refusalCode(e));
  }
  return answerMade(r.id, refund);
}

/**
 * Before a press that may send money to a card or bank account (take off, a withdrawal's yes, cancel): the refusal, or null.
 * Asked of the records' online payments that a press would refund now (paid or part refunded): the switch must be on (B8), and no
 * dispute may be open on any of them (B7). A debit still clearing is refunded only when it clears, through the runner, which waits
 * on the switch itself (/review). A record paid to the club directly asks nothing. A failed read throws (closed).
 *
 * Stage 1 Session B (O0-1, ruled 2026-12-11): Cancel no longer refuses over a dispute. It ends the event, refunds everyone else, and
 * that one refund waits (makeClubRefund asks nothing while the dispute is open; a win sends it, a loss voids it, mig 634). Take off
 * and a withdrawal's yes still refuse: the club can wait for the dispute there without holding up anyone else.
 */
async function onlineRefundRefusal(scope: { paymentIds: string[] } | { orgId: string; eventId: string }, cancel = false):
  Promise<{ ok: false; status: number; error: string } | null> {
  let q = supabaseAdmin.from('club_event_payments').select('online_payment_id').not('online_payment_id', 'is', null);
  q = 'paymentIds' in scope ? q.in('id', scope.paymentIds) : q.eq('org_id', scope.orgId).eq('event_id', scope.eventId);
  const { data, error } = await q;
  if (error) throw error;
  const ids = [...new Set(((data ?? []) as { online_payment_id: string }[]).map(x => x.online_payment_id))];
  if (!ids.length) return null;
  const { data: holding, error: hErr } = await supabaseAdmin.from('online_payments').select('id').in('id', ids)
    .in('status', ['paid', 'partly_refunded']);
  if (hErr) throw hErr;
  if (!(holding ?? []).length) return null;
  if (!onlinePaymentsOn()) return { ok: false, status: 409, error: cancel ? S.switchOffCancel : S.switchOff };
  if (!cancel && (await disputedPayments(ids)).size) return { ok: false, status: 409, error: S.disputed };
  return null;
}

/** A bank debit the club's cancel was waiting on has cleared (the landing opened its refund): ask Stripe now (ruling 4A-4). */
export async function startWaitingRefund(refundId: string): Promise<void> {
  const a = await makeClubRefund(refundId);
  if (a) await afterAnswer(refundId, a, false);
}

/**
 * Stage 1 Session B (O0-1): a dispute on this payment no longer blocks refunds (won, or closed as an inquiry): the club refunds that
 * waited for it are asked of Stripe now, and the family told as the sweep would ("If you win, the refund goes out by itself"). A
 * refund the loss voided and the win opened again (mig 634) goes the same way. makeClubRefund asks nothing while a dispute is still
 * open, so a call too early is harmless; the daily sweep is the net. Never throws.
 */
export async function sendWaitingRefunds(onlinePaymentId: string): Promise<void> {
  try {
    const { data, error } = await supabaseAdmin.from('club_event_refunds').select('id').eq('online_payment_id', onlinePaymentId)
      .eq('status', 'pending').is('stripe_refund_id', null).in('reason', ['cancel', 'take_off', 'withdraw']).order('created_at');
    if (error) throw error;
    for (const { id } of (data ?? []) as { id: string }[]) {
      const a = await makeClubRefund(id);
      // As the sweep does: the held family was told it waits, so a refusal (by hand) still owes them its email (/review 2026-12-12).
      if (a) { await afterAnswer(id, a, false); await emailIfOwed(id); }
    }
  } catch (e) {
    console.error('[club-event-refund] a refund that waited for a dispute was not asked (the sweep asks again):', e instanceof Error ? e.message : String(e));
  }
}

/** Stage 1 Session B (O0-1): did this payment's loss void a club refund that was waiting (mig 634: voided when it was reversed)? */
export async function refundVoidedByLoss(onlinePaymentId: string): Promise<boolean> {
  const { data: m } = await supabaseAdmin.from('club_event_payments').select('id, reversed_at').eq('online_payment_id', onlinePaymentId).maybeSingle();
  if (!m?.reversed_at) return false;
  const { count } = await supabaseAdmin.from('club_event_refunds').select('id', { count: 'exact', head: true })
    .eq('payment_id', m.id as string).in('reason', ['cancel', 'take_off']).eq('status', 'void').gte('voided_at', m.reversed_at as string);
  return (count ?? 0) > 0;
}

/**
 * Stage 1 Session B2 (owner rulings 2026-12-12, items 2 and 3): a dispute won after it was lost puts the payment back, and mig 635
 * refunds by itself a cancel or take-off the loss voided, and a sign-up Cancel ended after the loss. Two cases it leaves to the club,
 * told to the events group once (the caller runs this only on the call that put the lines back), opening the sign-up:
 *   · the club took the sign-up off after the loss (taken off strictly after it: a take-off whose refund the loss voided reads the
 *     loss's own moment, and mig 635 refunds that one);
 *   · the loss voided a withdrawal's refund (voided in the reversal's transaction, so at the loss's moment). Never reopened by itself:
 *     club_event_refund_open would refund everything left, not the withdrawal's part.
 * Neither is said while a cancel or take-off refund of the payment is live: that refund already covers the money. Never throws.
 */
export async function tellWonUnrefunded(org: Org, onlinePaymentId: string, lostAt: string | null): Promise<void> {
  if (!lostAt) return;
  try {
    const { data: rec, error } = await supabaseAdmin.from('club_event_payments').select('id').eq('online_payment_id', onlinePaymentId).maybeSingle();
    if (error) throw error;
    const m = rec ? await recordOf(rec.id as string) : null;
    if (!m) return;
    const { data: refunds, error: rErr } = await supabaseAdmin.from('club_event_refunds').select('reason, status, amount_cents, voided_at, stripe_refund_id')
      .eq('payment_id', m.id).in('reason', ['cancel', 'take_off', 'withdraw']);
    if (rErr) throw rErr;
    const rows = (refunds ?? []) as { reason: string; status: string; amount_cents: number; voided_at: string | null; stripe_refund_id: string | null }[];
    if (rows.some(r => r.reason !== 'withdraw' && r.status !== 'void')) return;
    const lost = new Date(lostAt).getTime();
    const title = RW.notice.wonTitle(m.team_name ?? m.contact_name, m.event_name);
    // /accounting B2 SHOULD 1: Stripe made a refund in the loss's moment (its id on the void row, tellVoidRefundMade). Mig 635 opens
    // nothing more, and the payer, paid back by the bank's loss and by that refund, is now paid once: the club books it itself.
    const made = rows.filter(r => r.reason !== 'withdraw' && r.status === 'void' && r.stripe_refund_id && r.voided_at
      && new Date(r.voided_at).getTime() >= lost).reduce((sum, r) => sum + r.amount_cents, 0);
    if (made > 0) { await notifyEventPeople(org, m, title, RW.notice.wonMadeBody(made), `won-made:${onlinePaymentId}`); return; }
    const withdrawn = rows.filter(r => r.reason === 'withdraw' && r.status === 'void' && r.voided_at && new Date(r.voided_at).getTime() >= lost)
      .reduce((sum, r) => sum + r.amount_cents, 0);
    if (withdrawn > 0) await notifyEventPeople(org, m, title, RW.notice.wonWithdrawnBody(withdrawn), `won-withdrawn:${onlinePaymentId}`);
    if (m.signup_id) {
      const s = await signupStanding(m.signup_id);
      if (s?.state === 'taken_off' && s.endedAt && new Date(s.endedAt).getTime() > lost) {
        await notifyEventPeople(org, m, title, RW.notice.wonTakenOffBody(), `won-taken-off:${onlinePaymentId}`);
      }
    }
  } catch (e) {
    console.error('[club-event-refund] what a won dispute left to the club was not told:', onlinePaymentId, e instanceof Error ? e.message : String(e));
  }
}

/**
 * A refund event on an event payment that is a CLUB refund (lib/online-payment-landing.ts, after the late-payment one declined
 * it): ours (matched by Stripe's id or our own id on its metadata) takes Stripe's answer; anything else is a refund the club made
 * in its own Stripe account, booked (ruling 4A-3). Answers whether it handled it.
 */
export async function applyClubRefundEvent(refund: Stripe.Refund): Promise<boolean> {
  const ours = refund.metadata?.club_event_refund_id;
  // Stage 5 follow-up call 7 (owner 2026-12-16): a read that failed is not "none of ours". Thrown, the Connect webhook answers 500
  // and Stripe sends the refund again; read as none, the club's own refund was taken for one made in its Stripe dashboard.
  const byStripe = await supabaseAdmin.from('club_event_refunds').select('id, reason').eq('stripe_refund_id', refund.id).maybeSingle();
  if (byStripe.error) throw new Error(`Event refund will retry: ${byStripe.error.message}`);
  let data = byStripe.data;
  if (!data && typeof ours === 'string' && /^[0-9a-f-]{36}$/i.test(ours)) {
    const byOurs = await supabaseAdmin.from('club_event_refunds').select('id, reason').eq('id', ours).maybeSingle();
    if (byOurs.error) throw new Error(`Event refund will retry: ${byOurs.error.message}`);
    data = byOurs.data;
  }
  if (data && data.reason !== 'late_payment') {
    const a = await answerMade(data.id as string, refund);
    await afterAnswer(data.id as string, a, false);
    return true;
  }
  if (data) return false; // the late-payment refund's own door answers it
  const pi = typeof refund.payment_intent === 'string' ? refund.payment_intent : refund.payment_intent?.id;
  if (!pi) return false;
  const { data: op } = await supabaseAdmin.from('online_payments').select('id, org_id, flow').eq('stripe_payment_intent_id', pi).maybeSingle();
  if (!op || op.flow !== 'event') return false;
  const { data: made, error } = await supabaseAdmin.rpc('club_event_refund_from_stripe', {
    p_online_payment: op.id, p_stripe_refund: refund.id, p_amount_cents: refund.amount, p_status: stripeStatus(refund),
  });
  if (error) throw error;
  const res = made as { refundId?: string; whole?: boolean; known?: boolean; booked?: boolean; why?: string };
  if (res.refundId) {
    const a = await answer(res.refundId, refund.id, stripeStatus(refund), refund.failure_reason ?? null, stripeDay(refund));
    // The family hears it the first time Stripe tells us of it, pending included (a bank refund always starts pending; /legal N2);
    // the club's notice says it was booked, so it waits for the money to leave.
    if (a.status !== 'void') await tellFromStripe(res.refundId, a.status === 'succeeded');
    if (a.status !== 'succeeded') await afterAnswer(res.refundId, a, false);
  } else if (res.booked === false && res.why !== 'failed') {
    const org = await orgOf(op.org_id as string);
    if (org) await notifyEventPeople(org, null, RW.notice.fromStripeUnbookedTitle, RW.notice.fromStripeUnbooked(refund.amount ?? 0, res.why ?? 'not_paid'), `refund:${refund.id}`);
  }
  return true;
}

/** What follows Stripe's answer, once (each step claims its own stamp): the family told a refund didn't reach it, the events group told,
 *  the credit note sent once the money left. `atPress`: the club is looking at the window, so no notice is raised for it. */
async function afterAnswer(refundId: string, a: Answer, atPress: boolean): Promise<void> {
  // Session B2 (/accounting B2 SHOULD 2): a void refund is owed to no one, so nothing follows its answer (a refund Stripe made
  // after the void is told by tellVoidRefundMade, never as "couldn't be sent" to the family).
  if (a.status === 'void') return;
  const r = await refundOf(refundId);
  if (!r) return;
  const m = await recordOf(r.payment_id);
  const org = m ? await orgOf(m.org_id) : null;
  if (!m || !org) return;
  if (a.twice) {
    await notifyEventPeople(org, m, RW.notice.twiceTitle(m.contact_name ?? '', m.event_name), RW.notice.twiceBody(r.amount_cents), `twice:${r.id}`);
    return;
  }
  if (a.status === 'by_hand' && a.from !== 'by_hand' && !a.already) {
    // Told "refunded" already: one email saying it didn't reach them (/legal MUST 7); the events group always hears it (pinned, Stage 1 D3).
    if (r.emailed_at && r.rail && m.contact_email && !r.failure_told_at) {
      const { data: claimed } = await supabaseAdmin.from('club_event_refunds').update({ failure_told_at: new Date().toISOString() })
        .eq('id', r.id).is('failure_told_at', null).select('id');
      if (claimed?.length) {
        const contact = await contactOf(org.id);
        const D = RW.email.didntReach;
        const sent = await sendOne('club_event_refund_didnt_reach', org, m.contact_email, D.subject(m.event_name), [
          warmEmailHeading(escapeHtml(D.heading(r.rail))),
          warmEmailParagraph(escapeHtml(D.body(org.name, m.event_name, r.amount_cents, r.rail, r.failure_reason, contact))),
        ], m.event_name);
        // A send that didn't go releases its claim, so the next answer or the sweep tries again (/legal S2).
        if (!sent) await supabaseAdmin.from('club_event_refunds').update({ failure_told_at: null }).eq('id', r.id);
      }
    }
    if (!atPress && r.rail) {
      await notifyEventPeople(org, m, RW.notice.failedTitle(m.contact_name ?? '', m.event_name, r.rail),
        RW.notice.failedBody(r.amount_cents, !r.emailed_at), `failed:${r.id}`, { refundId: r.id });
    }
    return;
  }
  if (a.status === 'succeeded' && r.emailed_at) await sendCreditNoteOnce(r.id);
  // A refund the club made in Stripe whose money has now left: the club's notice, once (it says it was booked).
  if (a.status === 'succeeded' && r.reason === 'stripe_dashboard' && !r.owners_told_at) await tellFromStripe(r.id, true);
  // A cancel or take-off refund the family hasn't been told of (Stripe answered only through the sweep or a webhook): told now.
  if (a.status !== 'succeeded' || !r.emailed_at) await emailIfOwed(r.id);
}

// ─── The credit note (ruling 4A-2; /accounting §3) ────────────────────────────────────────────────────────────────────

type Note = {
  id: string; number: string; issued_on: string; seller_name: string; tax_number: string; payer_name: string | null; ref: string;
  event_name: string; event_starts_on: string; paid_on: string | null; amount_cents: number; tax_cents: number; fee_cents: number;
  fee_tax_cents: number; tax_name: string; tax_rate_bp: number; stands_paid_cents: number; emailed_at: string | null;
  /** Mig 592 (/accounting 4B SHOULD 3): issued after a move changed the day — the day paid for. */
  event_moved_from?: string | null;
};
async function liveNote(refundId: string): Promise<Note | null> {
  const { data } = await supabaseAdmin.from('club_event_credit_notes').select('*').eq('refund_id', refundId).is('cancelled_at', null).maybeSingle();
  return (data as Note | null) ?? null;
}

/** The note's prescribed contents, whole, as paragraphs (SOR/91-44 s.3: "credit note", the seller and its number, the payer, the
 *  day, the tax and its rate, the amount; and what it applies to, what stands paid). Never an attendee. */
export function creditNoteHtml(n: Note): string {
  const C = RW.email.creditNote;
  const rate = (n.tax_rate_bp / 100).toFixed(n.tax_rate_bp % 100 ? 2 : 0);
  return [
    warmEmailParagraph(`<strong>${escapeHtml(C.heading(n.number))}</strong><br>${[
      C.seller(n.seller_name, formatGstNumber(n.tax_number)),
      ...(n.payer_name ? [C.to(n.payer_name)] : []),
      C.issued(formatShortWeekdayDate(n.issued_on)),
      C.credited(n.amount_cents, n.tax_cents, n.tax_name, rate),
      ...(n.fee_cents > 0 ? [C.fee(n.fee_cents, n.fee_tax_cents, n.tax_name)] : []),
      C.appliesTo(n.ref, n.event_name, C.eventDay(formatShortWeekdayDate(n.event_starts_on), n.event_moved_from ? formatShortWeekdayDate(n.event_moved_from) : null),
        n.paid_on ? formatShortWeekdayDate(n.paid_on) : null),
      C.stands(n.stands_paid_cents),
    ].map(escapeHtml).join('<br>')}`),
    warmEmailSmall(escapeHtml(C.keep)),
  ].join('\n');
}

/** The note in its own email: for a refund that was on its way when the family was told (the notice said it follows). Once. */
async function sendCreditNoteOnce(refundId: string): Promise<void> {
  const n = await liveNote(refundId);
  if (!n || n.emailed_at) return;
  const r = await refundOf(refundId);
  const m = r ? await recordOf(r.payment_id) : null;
  const org = m ? await orgOf(m.org_id) : null;
  if (!m?.contact_email || !org) return;
  const { data: claimed } = await supabaseAdmin.from('club_event_credit_notes').update({ emailed_at: new Date().toISOString() })
    .eq('id', n.id).is('emailed_at', null).select('id');
  if (!claimed?.length) return;
  const sent = await sendOne('club_event_credit_note', org, m.contact_email, RW.email.creditNote.subject(n.number, m.event_name), [creditNoteHtml(n)], m.event_name);
  if (!sent) await supabaseAdmin.from('club_event_credit_notes').update({ emailed_at: null }).eq('id', n.id);
}

/** The block a refund email carries: the whole note once the money left, or the line that it follows (a taxable sign-up).
 *  `known` is the refund's live note when the caller already read it (null: it has none); left out, it is read here. */
async function noteBlock(r: RefundRow, m: PaymentRecord, known?: Note | null): Promise<{ html?: string; noteId?: string }> {
  if (m.tax_class !== 'taxable') return {};
  const n = known === undefined ? await liveNote(r.id) : known;
  if (n) return { html: creditNoteHtml(n), noteId: n.id };
  return { html: warmEmailSmall(escapeHtml(RW.email.creditNote.follows)) };
}
async function stampNote(noteId: string | undefined): Promise<void> {
  if (noteId) await supabaseAdmin.from('club_event_credit_notes').update({ emailed_at: new Date().toISOString() }).eq('id', noteId).is('emailed_at', null);
}

// ─── Emails and notices ───────────────────────────────────────────────────────────────────────────────────────────────

/** A refund's email through the shared event door; a send that threw reads as "didn't send" (the callers release their claim). */
const sendOne = (key: EventMailKey, org: Org, to: string, subject: string, body: string[], eventName: string): Promise<boolean> =>
  sendEventMail(key, org, to, subject, body, RW.email.because, eventName).catch(e => {
    console.error('[club-event-refund] an email did not send:', e instanceof Error ? e.message : String(e));
    return false;
  });

/** The owners and whoever opens Events (event money follows Events, ruling 2; Stage 1 N1: the events group, `eventMoneyPeople`)
 *  — never an attendee, never a last four. Once per key. It opens the sign-up it is about (D5), else the event. A refund that
 *  didn't reach the family is pinned (the shared `card_refund_failed`, Stage 1 D3: its resolver reads `clubEventRefundId`); the rest say
 *  what happened (`event_refund`). */
async function notifyEventPeople(org: Org, m: { event_id: string | null; signup_id?: string | null } | null, title: string, body: string, key: string,
  pinned?: { refundId: string }): Promise<void> {
  const userIds = await eventMoneyPeople(org.id);
  if (!userIds.length) return;
  await notify({
    orgId: org.id, userIds, eventType: pinned ? 'card_refund_failed' : 'event_refund', title, body,
    link: eventNoticeHref(org.slug, m?.event_id ?? null, m?.signup_id ?? null),
    metadata: { clubEventRefundKey: key, ...(pinned ? { clubEventRefundId: pinned.refundId } : {}) },
  }).catch(e => console.error('[club-event-refund] a notice did not go:', e instanceof Error ? e.message : String(e)));
}

async function claimEmailed(refundId: string): Promise<boolean> {
  const { data } = await supabaseAdmin.from('club_event_refunds').update({ emailed_at: new Date().toISOString() })
    .eq('id', refundId).is('emailed_at', null).select('id');
  return !!data?.length;
}

/** A refund the club made in Stripe: the family emailed once (its note in it, or the line that it follows), and — once the money
 *  has left and it is booked (`booked`) — the club told once (ruling 4A-3; /legal N2). */
async function tellFromStripe(refundId: string, booked: boolean): Promise<void> {
  const r = await refundOf(refundId);
  const m = r ? await recordOf(r.payment_id) : null;
  const org = m ? await orgOf(m.org_id) : null;
  if (!r || !m || !org || !r.rail) return;
  // /legal 4B Session 1 close: the events group is told "the family was emailed" only when it was (a claim another send already took
  // counts: that send told them).
  let emailed = !!m.contact_email && !!r.emailed_at;
  if (m.contact_email && await claimEmailed(r.id)) {
    const F = RW.email.fromStripe;
    const charge = chargeOf(m);
    // 4B ruling 7: a part refund made in Stripe carries its credit note too (written when the money left).
    const block = await noteBlock(r, m);
    const ok = await sendOne('club_event_refunded_in_stripe', org, m.contact_email, F.subject(org.name, m.event_name), [
      warmEmailParagraph(escapeHtml(`${r.whole ? F.whole(org.name, m.event_name, r.amount_cents, r.rail) : F.part(org.name, m.event_name, r.amount_cents, charge, r.rail)} ${questionsLine(await contactOf(org.id), org.name)}`)),
      ...(block.html ? [block.html] : []),
    ], m.event_name);
    emailed = ok;
    if (ok) await stampNote(block.noteId);
    else await supabaseAdmin.from('club_event_refunds').update({ emailed_at: null }).eq('id', r.id);
  }
  if (!booked) return;
  const { data: claimed } = await supabaseAdmin.from('club_event_refunds').update({ owners_told_at: new Date().toISOString() })
    .eq('id', r.id).is('owners_told_at', null).select('id');
  if (!claimed?.length) return;
  const note = !!(await liveNote(r.id));
  await notifyEventPeople(org, m, RW.notice.fromStripeTitle(m.event_name),
    RW.notice.fromStripeBody(r.amount_cents, m.contact_name ?? '', formatRecordDay(tournamentToday()), note, r.whole, emailed), `stripe:${r.id}`);
}

// ─── Refund and take off the list (ruling 8; 4A-5, 4A-6, 4A-12) ───────────────────────────────────────────────────────

const refusal = (error: { code?: string; message?: string }): RefundAct => {
  switch (error.code) {
    case 'ES003': return { ok: false, status: 404, error: S.gone };
    case 'ES030': return { ok: false, status: 409, error: S.clearing };
    case 'ES040': return { ok: false, status: 409, error: S.nothing };
    case 'ES041': return { ok: false, status: 409, error: S.notByHand };
    case 'ES042': return { ok: false, status: 409, error: S.inStripe };
    case 'ES037': return { ok: false, status: 400, error: S.refused };
    case 'ES043': return { ok: false, status: 409, error: S.already };
    case 'ES044': return { ok: false, status: 409, error: S.notCancelled };
    case 'ES045': return { ok: false, status: 409, error: S.begun };
    // Session 4B (mig 589)
    case 'ES046': return { ok: false, status: 409, error: WD.club.say.noMoved };
    case 'ES048': return { ok: false, status: 409, error: WD.club.say.answered };
    case 'ES049': return { ok: false, status: 409, error: WD.club.say.underWay };
    case 'ES050': return { ok: false, status: 409, error: WD.club.say.paymentGone };
    // Part 4 Session 5 (mig 594): the figures moved between the window's check and the answer's own locks.
    case 'ES053': return { ok: false, status: 409, error: WD.club.say.figuresChanged };
    // 2b (mig 633): a team's bill is never refunded, taken off or cancelled by these paths (part 4 builds a team's refund).
    case 'ES068': return { ok: false, status: 409, error: TEAM_BILL_WORDS.refundBilled };
    default: throw error;
  }
};

/** The family's one take-off email, by what the refund did (/legal b, MUST 1), its credit note in it once the money left. */
async function tellTakenOff(org: Org, r: RefundRow, m: PaymentRecord): Promise<void> {
  if (!m.contact_email || !(await claimEmailed(r.id))) return;
  const T = RW.email.takenOff;
  const contact = await contactOf(org.id);
  const accepted = !!r.rail && (r.status === 'pending' || r.status === 'succeeded');
  const body = accepted ? `${T.refunded(org.name, m.event_name, r.amount_cents, r.rail!)} ${questionsLine(contact, org.name)}`
    : r.rail ? T.refused(org.name, m.event_name, r.amount_cents, r.rail, contact)
      : T.direct(org.name, m.event_name, r.amount_cents, contact);
  const block = accepted ? await noteBlock(r, m) : {};
  const ok = await sendOne('club_event_taken_off', org, m.contact_email, accepted ? T.refundedSubject(m.event_name) : T.subject(m.event_name), [
    warmEmailHeading(escapeHtml(T.heading)),
    warmEmailParagraph(escapeHtml(body)),
    ...(block.html ? [block.html] : []),
  ], m.event_name);
  if (ok) await stampNote(block.noteId);
  else await supabaseAdmin.from('club_event_refunds').update({ emailed_at: null }).eq('id', r.id);
}

export async function refundAndTakeOff(org: Org, eventId: string, signupId: string, actor: Actor): Promise<RefundAct> {
  const { data: rec } = await supabaseAdmin.from('club_event_payments').select('id, team_name').eq('org_id', org.id).eq('event_id', eventId).eq('signup_id', signupId).maybeSingle();
  if (!rec) return { ok: false, status: 404, error: S.nothing };
  // 2b (/accounting carry-over): a team's bill is refused here in plain words; the database refuses it too (ES068).
  if (rec.team_name) return { ok: false, status: 409, error: TEAM_BILL_WORDS.refundBilled };
  const held = await onlineRefundRefusal({ paymentIds: [rec.id as string] });
  if (held) return held;
  const { data, error } = await supabaseAdmin.rpc('club_event_refund_take_off', { p_org: org.id, p_signup: signupId, p_actor: actor.id, p_actor_name: actor.name });
  if (error) return refusal(error);
  const opened = data as { refundId: string | null; status: string };
  if (!opened.refundId) {
    // Session 4B (/accounting MUST 5): everything already went back; off the list, no money moving, one email.
    const m0 = await recordOf(rec.id as string);
    if (m0?.contact_email) {
      const T = RW.email.takenOff;
      await sendOne('club_event_taken_off', org, m0.contact_email, T.subject(m0.event_name), [
        warmEmailHeading(escapeHtml(T.heading)),
        warmEmailParagraph(escapeHtml(`${T.nothing(org.name, m0.event_name)} ${questionsLine(await contactOf(org.id), org.name)}`)),
      ], m0.event_name);
    }
    return { ok: true, status: 'nothing' };
  }
  let a: Answer | null = null;
  if (opened.status === 'pending') {
    // Stripe asked now; a connection that broke leaves it pending for the sweep (the names stay until Stripe answers).
    a = await makeClubRefund(opened.refundId).catch(e => {
      console.error('[club-event-refund] Stripe did not answer the take-off refund:', e instanceof Error ? e.message : String(e));
      return null;
    });
  }
  const r = await refundOf(opened.refundId);
  const m = r ? await recordOf(r.payment_id) : null;
  if (r && m && (r.status !== 'pending' || r.stripe_refund_id)) await tellTakenOff(org, r, m);
  return { ok: true, status: a?.status ?? r?.status };
}

/** A sign-up whose payment was taken back, taken off with nothing to refund (ruling 4A-9): the family's one email (4A-11). */
export async function afterTakenBackOff(org: Org, signupId: string): Promise<void> {
  const { data } = await supabaseAdmin.from('club_event_payments').select(`${RECORD}, reversed_at, received_again_at, online_payment_id`)
    .eq('org_id', org.id).eq('signup_id', signupId).maybeSingle();
  const m = data as (PaymentRecord & { reversed_at: string | null; received_again_at: string | null }) | null;
  if (!m?.reversed_at || m.received_again_at || !m.contact_email || !m.rail) return;
  const charge = chargeOf(m);
  const T = RW.email.takenOff;
  await sendOne('club_event_taken_off', org, m.contact_email, T.subject(m.event_name), [
    warmEmailHeading(escapeHtml(T.heading)),
    warmEmailParagraph(escapeHtml(`${T.takenBack(org.name, m.event_name, charge, formatRecordDay(m.reversed_at), m.rail)} ${questionsLine(await contactOf(org.id), org.name)}`)),
  ], m.event_name);
}

// ─── Mark refunded (ruling 9; 4A-1, 4A-7: no family email) ────────────────────────────────────────────────────────────

const DAY = /^\d{4}-\d{2}-\d{2}$/;
export async function markRefunded(orgId: string, eventId: string, refundId: string, body: { on?: unknown; method?: unknown }, actor: Actor): Promise<RefundAct> {
  const r = await refundOf(refundId);
  const m = r ? await recordOf(r.payment_id) : null;
  if (!r || !m || m.org_id !== orgId || m.event_id !== eventId) return { ok: false, status: 404, error: S.notByHand };
  const on = typeof body.on === 'string' && DAY.test(body.on) ? body.on : null;
  const method = typeof body.method === 'string' && ['etransfer', 'cash', 'cheque', 'other'].includes(body.method) ? body.method : null;
  if (!on || !method || on > tournamentToday()) return { ok: false, status: 400, error: S.refused };
  const { error } = await supabaseAdmin.rpc('club_event_refund_marked', {
    p_org: orgId, p_refund: refundId, p_on: on, p_method: method, p_actor: actor.id, p_actor_name: actor.name,
  });
  if (error) {
    if ((error.message ?? '').startsWith('year_closed:')) return { ok: false, status: 409, error: S.refused };
    return refusal(error);
  }
  const emailed = await tellRecorded(refundId, on, method as 'etransfer' | 'cash' | 'cheque' | 'other');
  // Said only when an email was owed and didn't go (/legal 4B Session 1 close): the window then names where the note can be resent.
  return emailed ? { ok: true } : { ok: true, emailed: false };
}

/**
 * 4B ruling 5 (amends 4A-7 for this one case): Mark refunded on a TAXABLE sign-up sends the family one email — what the club
 * recorded, and the credit note it wrote. No email on a sign-up with no tax (the window says so, /legal M8). Once: the note's own
 * stamp is the claim.
 */
async function tellRecorded(refundId: string, on: string, method: 'etransfer' | 'cash' | 'cheque' | 'other'): Promise<boolean> {
  const r = await refundOf(refundId);
  const m = r ? await recordOf(r.payment_id) : null;
  const org = m ? await orgOf(m.org_id) : null;
  // Returns false only when a credit note was owed to the family and could not be sent (the caller tells the club); true when it
  // went, was already sent, or no email is owed (no tax on the sign-up).
  if (!r || !m || !org || m.tax_class !== 'taxable') return true;
  // Part 3 (mig 638): a team's give-back carries no note of its own; the credit note went with the club's yes (tellTeamAnswer).
  if ((r.reason as string) === 'team_take_off') return true;
  if (!m.contact_email) return false;
  const n = await liveNote(r.id);
  if (!n || n.emailed_at) return true;
  const { data: claimed } = await supabaseAdmin.from('club_event_credit_notes').update({ emailed_at: new Date().toISOString() })
    .eq('id', n.id).is('emailed_at', null).select('id');
  if (!claimed?.length) return true;
  const R = WD.recorded;
  const sent = await sendOne('club_event_refund_recorded', org, m.contact_email, R.subject(org.name, m.event_name), [
    warmEmailHeading(escapeHtml(R.heading(org.name))),
    warmEmailParagraph(escapeHtml(R.body(org.name, r.amount_cents, formatRecordDay(on), method, await contactOf(org.id)))),
    creditNoteHtml(n),
  ], m.event_name);
  if (!sent) await supabaseAdmin.from('club_event_credit_notes').update({ emailed_at: null }).eq('id', n.id);
  return sent;
}

// ─── Cancel and Put it back (ruling 9; 4A-1, 4A-4, 4A-8) ──────────────────────────────────────────────────────────────

/** Does this event carry money (any payment record)? Then Cancel and Put it back go through the money's door. */
export async function eventHasMoney(orgId: string, eventId: string): Promise<boolean> {
  const { count, error } = await supabaseAdmin.from('club_event_payments').select('id', { count: 'exact', head: true })
    .eq('org_id', orgId).eq('event_id', eventId);
  if (error) throw error;
  return (count ?? 0) > 0;
}

export type CancelResult = {
  event: ClubEvent;
  refunded: { n: number; cents: number }; couldnt: { n: number; cents: number }; onItsWay: number;
  direct: { n: number; cents: number }; clearing: { n: number; cents: number }; held: number;
  /** Stage 1 Session B (O0-1): refunds held while the payer's bank disputes the payment. */
  waitsForDispute: { n: number; cents: number };
  notices: { sent: number; failed: number } | null; noticesFailed: boolean;
  /** Part 4 (mig 641): the team lists the cancel ended, and how many teams were told. */
  teams: { n: number; paid: { n: number; cents: number }; sent: { n: number; cents: number }; told: number; failed: string[] };
};

type Outcome = { signupId: string; paymentId: string; kind: 'online' | 'by_hand' | 'clearing' | 'held' | 'taken_back' | 'refunded_before'; refundId: string | null; amountCents: number };

export async function cancelPaidEvent(org: Org, event: ClubEvent, actor: Actor): Promise<CancelResult | RefundAct> {
  const held = await onlineRefundRefusal({ orgId: org.id, eventId: event.id }, true);
  if (held) return held;
  const { data, error } = await supabaseAdmin.rpc('club_event_paid_cancel', { p_org: org.id, p_event: event.id, p_actor: actor.id, p_actor_name: actor.name });
  if (error) return refusal(error);
  const outcomes = ((data as { signups: Outcome[] }).signups ?? []);
  // Part 4 (mig 641): every team list sent ended with the cancel, its bill credited (club_event_team_cancel).
  const teamOutcomes = ((data as { teams?: CancelledTeam[] }).teams ?? []);
  // Card and bank: asked of Stripe now, one by one (a broken connection leaves it pending for the sweep, the sign-up standing).
  for (const o of outcomes) {
    if (o.kind === 'online' && o.refundId) {
      await makeClubRefund(o.refundId).catch(e => console.error('[club-event-refund] a cancel refund was not asked:', e instanceof Error ? e.message : String(e)));
    }
  }
  const after = (await readClubEvent(org.id, event.id)) ?? event;
  const result: CancelResult = {
    event: after, refunded: { n: 0, cents: 0 }, couldnt: { n: 0, cents: 0 }, onItsWay: 0, direct: { n: 0, cents: 0 },
    clearing: { n: 0, cents: 0 }, held: 0, waitsForDispute: { n: 0, cents: 0 }, notices: null, noticesFailed: false,
    teams: {
      n: teamOutcomes.length,
      paid: { n: teamOutcomes.filter(t => t.backCents > 0).length, cents: teamOutcomes.reduce((a, t) => a + t.backCents, 0) },
      sent: { n: teamOutcomes.filter(t => t.waitingCents > 0).length, cents: teamOutcomes.reduce((a, t) => a + t.waitingCents, 0) },
      told: 0, failed: [],
    },
  };
  // Each team hears it once (email and bell, its credit note whole). Best-effort: the cancel has landed.
  if (teamOutcomes.length) {
    const told = await tellTeamsCancelled(org, after, teamOutcomes, actor.id)
      .catch(e => { console.error('[club-event-refund] the team cancel notices failed', e instanceof Error ? e.message : String(e)); return null; });
    result.teams.told = told?.told ?? 0;
    result.teams.failed = told?.failed ?? teamOutcomes.map(t => t.teamName);
  }
  // One read of each (after the presses, so Stripe's answers are in) rather than one per sign-up.
  const refundIds = outcomes.flatMap(o => o.refundId ?? []);
  const [contact, refunds, records, liveNotes] = await Promise.all([
    contactOf(org.id), refundsByIds(refundIds), recordsByIds(outcomes.map(o => o.paymentId)), liveNotesByRefund(refundIds),
  ]);
  // O0-1: the refunds Stripe was not asked because the payer's bank disputes the payment. A failed read leaves them as "on their way,
  // Stripe hasn't answered" (the sweep tells the family once Stripe answers), never as refunded.
  const unasked = [...refunds.values()].filter(r => r.status === 'pending' && !r.stripe_refund_id && r.online_payment_id).map(r => r.online_payment_id!);
  const disputed = await disputedPayments(unasked).catch(e => {
    console.error('[club-event-refund] the dispute read after Cancel failed (no family is told "refunded" early):', e instanceof Error ? e.message : String(e));
    return new Set<string>();
  });
  const heldForDispute = new Set<string>();
  const C = RW.email.cancelled;
  const when = emailWhen(event);
  const bodies = new Map<string, { body: string; extraHtml?: string }>();
  const notes = new Map<string, string>();
  const unanswered = new Set<string>();
  for (const o of outcomes) {
    const r = o.refundId ? refunds.get(o.refundId) ?? null : null;
    const m = records.get(o.paymentId);
    if (!m) continue;
    if (o.kind === 'held') { result.held++; bodies.set(o.signupId, { body: C.held(org.name, event.name, when, contact) }); continue; }
    const q = questionsLine(contact, org.name);
    if (o.kind === 'taken_back') { bodies.set(o.signupId, { body: `${C.takenBack(org.name, event.name, when, m.rail ?? 'card')} ${q}` }); continue; }
    if (o.kind === 'refunded_before') { bodies.set(o.signupId, { body: `${C.refundedBefore(org.name, event.name, when)} ${q}` }); continue; }
    if (!r) continue;
    if (r.status === 'waiting') {
      result.clearing.n++; result.clearing.cents += r.amount_cents;
      bodies.set(o.signupId, { body: `${C.clearing(org.name, event.name, when, r.amount_cents)} ${q}` });
    } else if (r.status === 'by_hand' && r.rail) {
      result.couldnt.n++; result.couldnt.cents += r.amount_cents;
      bodies.set(o.signupId, { body: C.refused(org.name, event.name, when, r.amount_cents, r.rail, contact) });
    } else if (r.status === 'by_hand') {
      result.direct.n++; result.direct.cents += r.amount_cents;
      bodies.set(o.signupId, { body: C.direct(org.name, event.name, when, r.amount_cents, contact) });
    } else if (r.rail && (r.status === 'succeeded' || r.stripe_refund_id)) {
      if (r.status === 'succeeded') { result.refunded.n++; result.refunded.cents += r.amount_cents; } else result.onItsWay++;
      const block = await noteBlock(r, m, liveNotes.get(r.id) ?? null);
      bodies.set(o.signupId, { body: `${C.refunded(org.name, event.name, when, r.amount_cents, r.rail)} ${q}`, extraHtml: block.html });
      if (block.noteId) notes.set(o.signupId, block.noteId);
    } else if (r.rail && r.status === 'pending' && r.online_payment_id && disputed.has(r.online_payment_id)) {
      // O0-1 (H1): the event's cancelled email, saying the refund waits for the dispute. Its refund's email stays unclaimed, so a win
      // that sends the refund tells the family "refunded" then (emailIfOwed); a loss voids it and sends nothing more.
      result.waitsForDispute.n++; result.waitsForDispute.cents += r.amount_cents;
      heldForDispute.add(o.signupId);
      bodies.set(o.signupId, { body: `${C.waitsForDispute(org.name, event.name, when, r.amount_cents, r.rail)} ${q}` });
    } else {
      // Stripe hasn't answered yet (the sweep asks again): left out of this send and told by that answer (emailIfOwed), never
      // "refunded" — or the free notice's "nothing you need to do" — now (/legal after-build N1).
      result.onItsWay++;
      unanswered.add(o.signupId);
    }
  }
  // Each refund's email is claimed BEFORE the send, so a Stripe answer landing meanwhile (emailIfOwed) never sends a second one.
  const refundOfSignup = new Map(outcomes.flatMap(o => (o.refundId && bodies.has(o.signupId) && !heldForDispute.has(o.signupId) ? [[o.signupId, o.refundId] as const] : [])));
  for (const [signupId, refundId] of refundOfSignup) {
    if (!(await claimEmailed(refundId))) { bodies.delete(signupId); unanswered.add(signupId); refundOfSignup.delete(signupId); }
  }
  const sent = await sendEventNotices(org, after, 'cancelled', tournamentToday(), bodies, { skip: unanswered })
    .catch(e => { console.error('[club-event-refund] cancel notices failed', e instanceof Error ? e.message : String(e)); result.noticesFailed = true; return null; });
  const went = new Set(sent?.sentTo ?? []);
  if (sent) result.notices = sent.sent + sent.failed > 0 ? { sent: sent.sent, failed: sent.failed } : null;
  for (const [signupId, refundId] of refundOfSignup) {
    // A send that didn't go releases its claim: the daily sweep's emailIfOwed tells that family.
    if (went.has(signupId)) await stampNote(notes.get(signupId));
    else await supabaseAdmin.from('club_event_refunds').update({ emailed_at: null }).eq('id', refundId);
  }
  return result;
}

export async function putPaidEventBack(org: Org, event: ClubEvent): Promise<{ event: ClubEvent; notices: { sent: number; failed: number } | null; noticesFailed: boolean } | RefundAct> {
  const { data, error } = await supabaseAdmin.rpc('club_event_put_back', { p_org: org.id, p_event: event.id });
  if (error) return refusal(error);
  const standing = ((data as { signups: { signupId: string; paid: boolean }[] }).signups ?? []);
  const after = (await readClubEvent(org.id, event.id)) ?? event;
  const contact = await contactOf(org.id);
  const bodies = new Map(standing.filter(s => s.paid).map(s => [s.signupId, { body: RW.email.backOn.paid(org.name, event.name, emailWhen(event), contact) }]));
  let noticesFailed = false;
  const sent = await sendEventNotices(org, after, 'back_on', tournamentToday(), bodies)
    .catch(e => { console.error('[club-event-refund] back-on notices failed', e instanceof Error ? e.message : String(e)); noticesFailed = true; return null; });
  return { event: after, notices: sent && sent.sent + sent.failed > 0 ? { sent: sent.sent, failed: sent.failed } : null, noticesFailed };
}

// ─── A payment taken back (a bank debit after it cleared, a lost card dispute: ruling 4A-9) ────────────────────────────

/** The family's one email (a bank debit only: no family is emailed about a card dispute, /legal j) and the club's notice. */
export async function tellTakenBack(onlinePaymentId: string): Promise<void> {
  const { data: op } = await supabaseAdmin.from('online_payments').select('club_event_payment_id, rail, reversed_at, receipt_no').eq('id', onlinePaymentId).maybeSingle();
  const m = op?.club_event_payment_id ? await recordOf(op.club_event_payment_id as string) : null;
  const org = m ? await orgOf(m.org_id) : null;
  if (!m || !org || op?.rail !== 'bank_debit') return;
  const charge = chargeOf(m);
  const on = formatRecordDay((op.reversed_at as string | null) ?? new Date().toISOString());
  // Stage 1 Session B (/legal SHOULD 4): the club had cancelled and its refund waited, so it was voided with the reversal (mig 634)
  // and the sign-up ended. "It stays as it is" would be untrue then.
  const waited = await refundVoidedByLoss(onlinePaymentId).catch(() => false);
  if (m.contact_email) {
    const contact = await contactOf(org.id);
    const T = RW.email.takenBack;
    await sendOne('club_event_payment_taken_back', org, m.contact_email, T.subject(m.event_name), [
      warmEmailParagraph(escapeHtml(waited ? T.cancelled(org.name, m.event_name, charge, on, contact) : T.body(org.name, m.event_name, charge, on, contact))),
    ], m.event_name);
  }
  await notifyEventPeople(org, m, RW.notice.takenBackTitle(m.contact_name ?? '', m.event_name),
    waited ? RW.notice.takenBackCancelledBody(charge, on) : RW.notice.takenBackBody(charge, on), `takenback:${onlinePaymentId}`);
}

// ─── The daily sweep (Session 3's "Left, said out loud"; /accounting MUST 8; /legal h) ────────────────────────────────

/**
 * Club refunds Stripe was never asked (a press whose connection broke) are asked; ones Stripe hasn't finished a day on are read
 * from Stripe and answered (the club nudged once, ruling 4A-1: never moved by hand while on its way); and FieldLogicHQ's late
 * refund still not finished a day on tells the events group to look (/legal h). Counts only.
 */
export async function sweepClubRefunds(now = new Date()): Promise<{ asked: number; read: number; nudged: number }> {
  const dayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
  const tenMin = new Date(now.getTime() - 10 * 60 * 1000).toISOString();
  const { data, error } = await supabaseAdmin.from('club_event_refunds').select('*').eq('status', 'pending').lt('created_at', tenMin).order('created_at').limit(100);
  if (error) throw error;
  let asked = 0, read = 0, nudged = 0;
  for (const r of (data ?? []) as (RefundRow & { slow_told_at: string | null })[]) {
    try {
      // Never asked (a crash before Stripe answered): ask now — ours through the late-payment door, the club's through its own.
      if (!r.stripe_refund_id) {
        if (r.reason === 'late_payment') { await refundLatePayment(r.id, null); asked++; continue; }
        const a = await makeClubRefund(r.id);
        if (a) { asked++; await afterAnswer(r.id, a, false); await emailIfOwed(r.id); }
        continue;
      }
      if (r.created_at > dayAgo || !r.online_payment_id) continue;
      // A day on: read Stripe's own answer (a webhook event that never came must not leave a family unrefunded).
      const { data: op } = await supabaseAdmin.from('online_payments').select('stripe_account_id').eq('id', r.online_payment_id).maybeSingle();
      if (!op) continue;
      const s = await retrieveRefund(op.stripe_account_id as string, r.stripe_refund_id);
      read++;
      if (r.reason === 'late_payment') await settleEventRefundEvent(s);
      else await afterAnswer(r.id, await answer(r.id, s.id, stripeStatus(s), s.failure_reason ?? null, stripeDay(s)), false);
      if (stripeStatus(s) !== 'pending' || r.slow_told_at) continue;
      // Still not finished: the club hears it once (never moved to Refund by hand while it is on its way, ruling 4A-1).
      const { data: claimed } = await supabaseAdmin.from('club_event_refunds').update({ slow_told_at: new Date().toISOString() })
        .eq('id', r.id).is('slow_told_at', null).select('id');
      if (!claimed?.length) continue;
      const m = await recordOf(r.payment_id);
      const org = m ? await orgOf(m.org_id) : null;
      if (!m || !org) continue;
      if (r.reason === 'late_payment') {
        await notifyEventPeople(org, m, RW.notice.lateSlowTitle(m.event_name),
          RW.notice.lateSlowBody(r.amount_cents, m.adult_count + m.child_count, formatRecordDay(r.created_at)), `lateslow:${r.id}`);
      } else {
        await notifyEventPeople(org, m, RW.notice.slowTitle(m.contact_name ?? '', m.event_name), RW.notice.slowBody(r.amount_cents), `slow:${r.id}`);
      }
      nudged++;
    } catch (e) {
      console.error('[club-event-refund] the sweep could not settle a refund:', e instanceof Error ? e.message : String(e));
    }
  }
  return { asked, read, nudged };
}

/** A take-off or a cancel whose Stripe answer came only later (the sweep, a webhook): its family email, once, by what the refund
 *  did — the cancel's through the same notice as the rest of its sign-ups, to this one alone (/legal after-build N1). */
async function emailIfOwed(refundId: string): Promise<void> {
  const r = await refundOf(refundId);
  if (!r || r.status === 'void' || r.emailed_at || (r.reason !== 'take_off' && r.reason !== 'cancel' && r.reason !== 'withdraw')) return;
  if (r.status === 'pending' && !r.stripe_refund_id) return; // still unanswered
  const m = await recordOf(r.payment_id);
  const org = m ? await orgOf(m.org_id) : null;
  if (!m || !org) return;
  // Session 4B: a refund that answered a family's request is told in the request's words.
  const asked = r.reason === 'cancel' ? null : await requestOfRefund(r.id);
  if (asked) { await tellAnswer(org, m, asked, r); return; }
  if (r.reason === 'take_off') { await tellTakenOff(org, r, m); return; }
  const event = m.event_id ? await readClubEvent(org.id, m.event_id) : null;
  if (!event || !m.signup_id) return;
  const contact = await contactOf(org.id);
  const C = RW.email.cancelled;
  const when = emailWhen(event);
  const accepted = !!r.rail && (r.status === 'pending' || r.status === 'succeeded');
  const block = accepted ? await noteBlock(r, m) : {};
  // Session B2 (owner ruling 2026-12-12 item 8): a won dispute sends a cancel refund even after the event was put back on (the
  // sign-up stayed off the list). Its family is still owed the email and its credit note, in words that don't say "cancelled".
  const putBack = !event.cancelledAt;
  const body = putBack
    ? {
      subject: C.putBackSubject(event.name), heading: C.putBackHeading(event.name),
      ...(accepted ? { body: `${C.refundedPutBack(org.name, event.name, when, r.amount_cents, r.rail!)} ${questionsLine(contact, org.name)}`, extraHtml: block.html }
        : r.rail ? { body: C.refusedPutBack(org.name, event.name, when, r.amount_cents, r.rail, contact) }
          : { body: C.directPutBack(org.name, event.name, when, r.amount_cents, contact) }),
    }
    : accepted ? { body: `${C.refunded(org.name, event.name, when, r.amount_cents, r.rail!)} ${questionsLine(contact, org.name)}`, extraHtml: block.html }
      : r.rail ? { body: C.refused(org.name, event.name, when, r.amount_cents, r.rail, contact) }
        : { body: C.direct(org.name, event.name, when, r.amount_cents, contact) };
  if (!(await claimEmailed(r.id))) return;
  const sent = await sendEventNotices(org, event, 'cancelled', tournamentToday(), new Map([[m.signup_id, body]]), { only: new Set([m.signup_id]) })
    .catch(() => null);
  if (sent?.sentTo?.length) await stampNote(block.noteId);
  else await supabaseAdmin.from('club_event_refunds').update({ emailed_at: null }).eq('id', r.id);
}

// ─── Ask to withdraw (Session 4B, mig 589; Part 4 ruling 6; 4B rulings 3 and 8; /legal 4B M4, M6, S2, S4) ─────────────────

type RequestRow = {
  id: string; org_id: string; payment_id: string; signup_id: string | null; kind: 'ordinary' | 'moved';
  state: 'open' | 'approved' | 'declined' | 'closed'; everyone: boolean; adult_count: number; child_count: number;
  fee_ticked: boolean | null; refund_id: string | null; asked_at: string;
};
const REQUEST = 'id, org_id, payment_id, signup_id, kind, state, everyone, adult_count, child_count, fee_ticked, refund_id, asked_at';

async function requestOfRefund(refundId: string): Promise<RequestRow | null> {
  const { data } = await supabaseAdmin.from('club_event_withdraw_requests').select(REQUEST).eq('refund_id', refundId).maybeSingle();
  return (data as RequestRow | null) ?? null;
}
/** A request of this club's this event, or null. */
async function requestOf(orgId: string, eventId: string, requestId: string): Promise<RequestRow | null> {
  if (!isUuid(requestId)) return null;
  const { data } = await supabaseAdmin.from('club_event_withdraw_requests').select(REQUEST).eq('id', requestId).eq('org_id', orgId).maybeSingle();
  const q = (data as RequestRow | null) ?? null;
  if (!q) return null;
  const m = await recordOf(q.payment_id);
  return m && m.event_id === eventId ? q : null;
}

const askRefusal = (error: { code?: string }): RefundAct => {
  const M = WD.mine.say;
  switch (error.code) {
    case 'ES003': return { ok: false, status: 404, error: M.gone };
    case 'ES004': return { ok: false, status: 409, error: M.started };
    case 'ES046': return { ok: false, status: 409, error: M.refused };
    case 'ES047': return { ok: false, status: 409, error: M.open };
    default: throw error;
  }
};

/**
 * The family's Ask to withdraw, through its link (the caller opened it): the request, and the club's notice in Needs attention —
 * the contact's name and a count, never an attendee (/legal M4). The family is not emailed when it asks (tab 6).
 */
export async function askToWithdraw(org: Org, event: { id: string; name: string }, signup: { id: string; version: number },
  people: unknown): Promise<RefundAct> {
  const ids = Array.isArray(people) ? [...new Set(people.filter(isUuid))] : [];
  if (!ids.length || ids.length > 50) return { ok: false, status: 400, error: WD.mine.pick };
  const { data, error } = await supabaseAdmin.rpc('club_event_withdraw_ask', { p_org: org.id, p_signup: signup.id, p_version: signup.version, p_people: ids });
  if (error) return askRefusal(error);
  const requestId = data as string;
  const [{ data: s }, { data: q }, userIds] = await Promise.all([
    // The payer on the record (ruling 1), never a read of the sign-up's contact (the taken-off readers guard).
    supabaseAdmin.from('club_event_payments').select('contact_name, move_promised_at').eq('org_id', org.id).eq('signup_id', signup.id).maybeSingle(),
    supabaseAdmin.from('club_event_withdraw_requests').select('kind').eq('id', requestId).maybeSingle(),
    eventMoneyPeople(org.id),
  ]);
  if (userIds.length) {
    const contact = ((s?.contact_name as string | null) ?? '').trim() || 'The contact';
    // Session 2 (/legal 4B M3): after a move that promised a refund the desk line says the club refunds, even once the event has
    // started. Mig 648: after an unticked move it says the event moved and the club decides (/legal S4).
    const moved = (q?.kind as string | undefined) === 'moved';
    const body = moved && s?.move_promised_at ? MV.notice.movedBody(contact, peopleCount(ids.length), today())
      : moved ? MV.notice.movedBodyPolicy(contact, peopleCount(ids.length), today())
        : WD.notice.body(contact, ids.length, today());
    // A notice that didn't go never fails the ask (house league's rule); the request shows on Who's coming either way.
    await notify({
      orgId: org.id, userIds, eventType: 'event_withdraw_request',
      title: WD.notice.title(event.name), body,
      // The events group, owners included (N1), and it opens the sign-up (D5), where Answer the request is.
      link: eventNoticeHref(org.slug, event.id, signup.id), metadata: { requestId },
    }).catch(e => console.error('[club-event-refund] the request notice did not go:', e instanceof Error ? e.message : String(e)));
  }
  return { ok: true };
}

/** What a yes would refund, worked by the database the way the yes works it (the answer window's figures, with and without the
 *  fee share): ticket prices, the fee share, the tax inside each, and what the club already refunded in Stripe. */
export type WithdrawQuote = { ticketsCents: number; feeCents: number; ticketsTaxCents: number; feeTaxCents: number; feeShareCents: number; alreadyCents: number };
export async function readWithdrawQuote(orgId: string, eventId: string, requestId: string): Promise<{ without: WithdrawQuote; with: WithdrawQuote } | null> {
  if (!(await requestOf(orgId, eventId, requestId))) return null;
  const one = async (fee: boolean): Promise<WithdrawQuote> => {
    const { data, error } = await supabaseAdmin.rpc('club_event_withdraw_quote', { p_request: requestId, p_fee: fee });
    if (error) throw error;
    const r = (Array.isArray(data) ? data[0] : data) as { tickets: number; fee: number; tickets_tax: number; fee_tax: number; fee_share: number; already: number };
    return { ticketsCents: r.tickets, feeCents: r.fee, ticketsTaxCents: r.tickets_tax, feeTaxCents: r.fee_tax, feeShareCents: r.fee_share, alreadyCents: r.already };
  };
  const [without, withFee] = await Promise.all([one(false), one(true)]);
  return { without, with: withFee };
}

/**
 * The club's answer (whoever opens Events). Yes: the database takes the ticked people off (their answers deleted at once) and opens
 * the refund by its rail; card and bank are asked of Stripe now; a whole request is Refund and take off the list (ruling 8). No:
 * the door stays closed for the people it named. The family gets one email, picked by what the refund DID (/legal M6); a refund
 * Stripe hasn't answered yet is told by that answer (the sweep's emailIfOwed). The club's notice clears.
 */
export async function answerWithdraw(org: Org, eventId: string, requestId: string, body: { yes?: unknown; fee?: unknown; expectCents?: unknown }, actor: Actor):
  Promise<{ ok: true; status?: string; amountCents: number } | { ok: false; status: number; error: string }> {
  const q = await requestOf(org.id, eventId, requestId);
  if (!q) return { ok: false, status: 404, error: WD.club.say.answered };
  const yes = body.yes === true;
  // /accounting 4B SHOULD A: a yes is sent with the amount the window showed. If the figures moved since (the club moved the event while
  // the window was open, an earlier refund landed), nothing is sent: the club opens the window again and reads the new figures.
  if (yes) {
    if (typeof body.expectCents !== 'number' || !Number.isInteger(body.expectCents)) return { ok: false, status: 409, error: WD.club.say.figuresChanged };
    const { data: qd, error: qe } = await supabaseAdmin.rpc('club_event_withdraw_quote', { p_request: requestId, p_fee: body.fee === true });
    if (qe) throw qe;
    const now = (Array.isArray(qd) ? qd[0] : qd) as { tickets: number; fee: number } | null;
    if (!now || now.tickets + now.fee !== body.expectCents) return { ok: false, status: 409, error: WD.club.say.figuresChanged };
    const held = await onlineRefundRefusal({ paymentIds: [q.payment_id] });
    if (held) return held;
  }
  const { data, error } = await supabaseAdmin.rpc('club_event_withdraw_answer', {
    p_org: org.id, p_request: requestId, p_yes: yes, p_fee: body.fee === true, p_actor: actor.id, p_actor_name: actor.name,
    // The amount the club read, worked again by the database under its locks (mig 594); the check above stays as the fast path.
    ...(yes ? { p_expect: body.expectCents as number } : {}),
  });
  if (error) {
    const r = refusal(error);
    return r.ok ? { ok: false, status: 409, error: WD.club.say.answered } : r;
  }
  const res = data as { answer: 'yes' | 'no'; everyone: boolean; refundId: string | null; status: string | null; amountCents: number };
  let status = res.status ?? undefined;
  if (yes && res.refundId && res.status === 'pending') {
    // Stripe asked now; a connection that broke leaves it pending for the sweep, which tells the family by Stripe's answer.
    const a = await makeClubRefund(res.refundId).catch(e => {
      console.error('[club-event-refund] Stripe did not answer the withdrawal refund:', e instanceof Error ? e.message : String(e));
      return null;
    });
    if (a) status = a.status;
  }
  const [m, after, r] = await Promise.all([
    recordOf(q.payment_id),
    supabaseAdmin.from('club_event_withdraw_requests').select(REQUEST).eq('id', requestId).maybeSingle().then(x => x.data as RequestRow | null),
    res.refundId ? refundOf(res.refundId) : Promise.resolve(null),
  ]);
  if (m && after && (!r || r.status !== 'pending' || r.stripe_refund_id)) await tellAnswer(org, m, after, r);
  await clearSettled({ orgIds: [org.id], kinds: ['event_withdraw_request'] })
    .catch(e => console.error('[club-event-refund] the request notice did not clear:', e instanceof Error ? e.message : String(e)));
  return { ok: true, status, amountCents: res.amountCents ?? 0 };
}

/** The family's one email answering its request (tab 6 group 2, /legal M4 and M6): no attendee named anywhere in it; the credit note
 *  whole once the money left, or the line that it follows (a taxable sign-up); Your sign-up's button unless the sign-up came off. */
async function tellAnswer(org: Org, m: PaymentRecord, q: RequestRow, r: RefundRow | null): Promise<void> {
  if (!m.contact_email) return;
  if (r && !(await claimEmailed(r.id))) return;
  const E = WD.email;
  const contact = await contactOf(org.id);
  const n = q.adult_count + q.child_count;
  const parts: string[] = [];
  let heading: string = E.yesHeading;
  let block: { html?: string; noteId?: string } = {};
  if (q.state === 'declined') {
    heading = E.noHeading;
    const { data: pol } = await supabaseAdmin.from('club_event_payments').select('refund_policy').eq('id', m.id).maybeSingle();
    parts.push(E.no(org.name, m.event_name, n));
    if (pol?.refund_policy) parts.push(E.policy(pol.refund_policy as string));
    parts.push(questionsLine(contact, org.name));
  } else {
    const accepted = !!r?.rail && (r.status === 'pending' || r.status === 'succeeded');
    const fee = r?.fee_back_cents ?? 0;
    // /legal 4B S3: the processing fee the family paid and this refund left out (a yes with the fee unticked), read from what is left of it.
    let feeKept = 0;
    if (accepted && !q.everyone && fee === 0 && m.fee_payer === 'family' && m.fee_cents > 0) {
      const { data: before } = await supabaseAdmin.from('club_event_refunds').select('fee_back_cents')
        .eq('payment_id', m.id).neq('reason', 'late_payment').not('status', 'in', '(void,failed)');
      feeKept = Math.max(0, m.fee_cents - ((before ?? []) as { fee_back_cents: number }[]).reduce((t, x) => t + (x.fee_back_cents ?? 0), 0));
    }
    if (q.everyone) heading = E.everyoneHeading;
    if (!r) parts.push(q.everyone ? E.everyoneNothing(org.name, m.event_name, contact) : E.yesNothing(org.name, m.event_name, n, contact));
    else if (accepted) {
      parts.push(q.everyone ? E.everyone(org.name, m.event_name, r.amount_cents, r.rail!, contact, fee)
        : E.yes(org.name, m.event_name, n, r.amount_cents, r.rail!, fee, contact, feeKept));
      block = await noteBlock(r, m);
    } else if (r.rail) parts.push(q.everyone ? E.everyoneRefused(org.name, m.event_name, r.amount_cents, r.rail, contact) : E.yesRefused(org.name, m.event_name, n, r.amount_cents, r.rail, contact));
    else parts.push(q.everyone ? E.everyoneDirect(org.name, m.event_name, r.amount_cents, contact) : E.yesDirect(org.name, m.event_name, n, r.amount_cents, contact));
  }
  // A sign-up the yes ended has no page left to open (drawn: no button).
  const href = q.everyone && q.state === 'approved' ? null : await signupHref(org, m).catch(() => null);
  const ok = await sendOne('club_event_withdraw_answer', org, m.contact_email, E.subject(m.event_name), [
    warmEmailHeading(escapeHtml(heading)),
    ...parts.map(p => warmEmailParagraph(escapeHtml(p))),
    ...(block.html ? [block.html] : []),
    ...(href ? [warmEmailButton(E.button, href), warmEmailSmall(escapeHtml(E.small))] : []),
  ], m.event_name);
  if (ok) await stampNote(block.noteId);
  else if (r) await supabaseAdmin.from('club_event_refunds').update({ emailed_at: null }).eq('id', r.id);
}
