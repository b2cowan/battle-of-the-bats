import 'server-only';
import { NextResponse } from 'next/server';
import { closedYearFromError, isClosedYearError } from './club-fiscal-year-server';
import { moveRefused } from './club-money-route';
import { supabaseAdmin } from './supabase-admin';
import type { EntryAdjustment, PaymentLabel, PaymentMethod, TeamOnlinePayment, TeamPayment, TeamRefund, UnrecordedTeamPayment } from './team-payments';
import { resolvePersonNamer } from './db';
import { overLeft } from './online-payment-landing';
import { teamUnrecordedWhy } from './online-payment-words';
import { TEAM_RECORD_WORDS } from './registration-words';
import { TOURNAMENT_REFUND_WORDS as HR } from './hand-refund-words';
import { formatPaymentMoney } from './team-payments';
import { formatStoredDate } from './timezone';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * A TEAM'S PAYMENTS — THE ONE WRITE (mig 345; TEAM_PAYMENTS_LIST_PLAN.md, ruled 2026-10-21).
 *
 * Every door that records, changes or removes tournament entry-fee money (the Teams record, Mark paid, the bulk actions,
 * check-in, a spreadsheet import, one transfer for several teams) lands in one of these functions, which call one database
 * function each. That function writes the payment row, the ledger line (on a plan with Accounting, dated the day the money
 * arrived), and the team's cached paid figures in ONE transaction. Nothing else writes `teams.total_paid` / `deposit_paid`:
 * `tests/unit/team-payments-guard.test.ts` fails the build if app code does.
 *
 * Callers do their own authorization (the route's job); these trust their arguments' ids.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

/** What the database says after a payment moves. `becamePaid` / `becameUnpaid` drive the emails and bells. */
export interface PaymentOutcome {
  paymentId: string | null;
  /** The team's sum received, after the write. */
  total: number;
  status: 'paid' | 'pending';
  feeTotal: number | null;
  becamePaid: boolean;
  becameUnpaid: boolean;
  /** pay-the-rest only: false when nothing was due. */
  recorded: boolean;
  /** pay-the-rest only: the team has no fee schedule, so only its status can be marked. */
  noFee: boolean;
}

/** A payment sentence the database raises on purpose (shown to the organizer as written). */
const KNOWN_REFUSALS = [
  'Enter an amount above $0.',
  'Choose the date the payment arrived.',
  'A payment can’t be dated in the future.',
  'Our team has no entry fee',
  'That payment is no longer recorded.',
  'Team not found',
  'Invalid payment method',
  'Choose at least two different teams and an amount for each',
  'Every payment amount must be positive',
  'A selected team is not in this tournament',
  'This tournament does not record fees in Accounting',
  // Club Tier Stage 12a: the database's backstop on an online row (mig 358's trigger).
  'An online payment is changed by refunding it to the card.',
  'An online payment is recorded by the payment itself.',
];

function outcomeOf(data: unknown): PaymentOutcome {
  const d = (data ?? {}) as Record<string, unknown>;
  return {
    paymentId: typeof d.paymentId === 'string' ? d.paymentId : null,
    total: Number(d.total ?? 0),
    status: d.status === 'paid' ? 'paid' : 'pending',
    feeTotal: d.feeTotal == null ? null : Number(d.feeTotal),
    becamePaid: d.becamePaid === true,
    becameUnpaid: d.becameUnpaid === true,
    recorded: d.recorded === true || (d.recorded === undefined && typeof d.paymentId === 'string'),
    noFee: d.noFee === true,
  };
}

/** A refusal written here, not by the database: its sentence is said as written (it names the team). */
export interface PaymentRefusal { message: string; refusal: true }

/**
 * Online payments Stage 0, B2: a hand payment is refused while one of these teams has a bank debit clearing — the debit
 * lands by itself when it clears, so a hand record now would count the money twice. Asked INSIDE every hand writer here
 * (record, Mark paid, a shared transfer), so no door can skip it; the database's own writer is not asked, because the
 * clearing debit's own landing goes through it. The first such team's refusal, or null. `tournamentId` scopes the read when
 * the ids came from the request unchecked (a shared transfer), so a refusal never names another club's team (/review).
 */
export async function clearingRefusal(teamIds: readonly string[], tournamentId?: string): Promise<PaymentRefusal | null> {
  if (!teamIds.length) return null;
  let q = supabaseAdmin.from('online_payments').select('team_id, teams(name)').in('team_id', [...teamIds]).eq('status', 'clearing');
  if (tournamentId) q = q.eq('tournament_id', tournamentId);
  const { data, error } = await q.limit(1).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const name = (data as { teams?: { name?: string } | null }).teams?.name ?? 'this team';
  return { message: TEAM_RECORD_WORDS.clearingMarkPaid(name), refusal: true };
}

/**
 * Online payments Stage 4 C4 (mig 647): the hand refund's refusals, raised as `hand_refund_<kind>[: <figure>]` so the words
 * live here, in one place, with the figure the database checked against. Null for any other error.
 */
export function handRefundRefusal(message: string): string | null {
  const m = /hand_refund_(\w+)(?::\s*(\S+))?/.exec(message);
  if (!m) return null;
  const fig = m[2] ?? '';
  switch (m[1]) {
    case 'amount': return HR.amountError;
    case 'date': return HR.dateMissing;
    case 'future': return HR.dateFuture;
    case 'before': return HR.dateBeforePayment(formatStoredDate(fig));
    case 'over': return HR.overError(formatPaymentMoney(Number(fig)));
    case 'below': return HR.changeBelowRefunded(formatPaymentMoney(Number(fig)));
    case 'after': return HR.changeAfterRefund(formatStoredDate(fig));
    default: return null;
  }
}

/** A database error → the response a route sends: the fiscal year's words, a known sentence, or a plain failure. */
export async function paymentErrorResponse(error: { message?: string; refusal?: true } | null | undefined, orgId: string, days: Array<string | null> = []): Promise<Response> {
  if (error?.refusal && error.message) return NextResponse.json({ error: error.message, code: 'clearing' }, { status: 409 });
  if (error && isClosedYearError(error)) return moveRefused(await closedYearFromError(orgId, days));
  const message = error?.message ?? '';
  const handRefund = handRefundRefusal(message);
  if (handRefund) return NextResponse.json({ error: handRefund }, { status: 409 });
  if (KNOWN_REFUSALS.some(k => message.includes(k))) {
    return NextResponse.json({ error: KNOWN_REFUSALS.find(k => message.includes(k)) }, { status: 409 });
  }
  return NextResponse.json({ error: 'Couldn’t save the payment. Try again.' }, { status: 500 });
}

export async function recordTeamPayment(a: {
  teamId: string; amount: number; paidOn: string; label?: PaymentLabel | null; method?: PaymentMethod | null; actorId: string | null;
}): Promise<{ outcome: PaymentOutcome } | { error: { message: string } | PaymentRefusal }> {
  const clearing = await clearingRefusal([a.teamId]);
  if (clearing) return { error: clearing };
  const { data, error } = await supabaseAdmin.rpc('tournament_team_payment_record', {
    p_team: a.teamId, p_amount: Math.round(a.amount * 100) / 100, p_paid_on: a.paidOn,
    p_label: a.label ?? 'Payment', p_method: a.method ?? null, p_actor: a.actorId,
  });
  if (error) return { error };
  return { outcome: outcomeOf(data) };
}

/** Mark paid (scope 'all', the rest of the fee) or Deposit paid (scope 'deposit'): what is still due, dated today, one step. */
export async function payTeamDue(a: {
  teamId: string; actorId: string | null; scope: 'all' | 'deposit'; label?: PaymentLabel | null;
}): Promise<{ outcome: PaymentOutcome } | { error: { message: string } | PaymentRefusal }> {
  const clearing = await clearingRefusal([a.teamId]);
  if (clearing) return { error: clearing };
  const { data, error } = await supabaseAdmin.rpc('tournament_team_payment_pay_due', {
    p_team: a.teamId, p_actor: a.actorId, p_scope: a.scope, p_label: a.label ?? null,
  });
  if (error) return { error };
  return { outcome: outcomeOf(data) };
}

/** One transfer shared by several teams (mig 345's `club_tournament_shared_payment`): all or nothing, refused whole while
 *  any of the teams has a bank debit clearing (B2), naming that team. */
export async function recordSharedPayment(a: {
  tournamentId: string; allocations: Array<{ teamId: string; amount: number }>; actorId: string; day: string;
  method: string | null; reference: string | null;
}): Promise<{ receiptId: unknown } | { error: { message: string } | PaymentRefusal }> {
  const clearing = await clearingRefusal(a.allocations.map(x => x.teamId), a.tournamentId);
  if (clearing) return { error: clearing };
  const { data, error } = await supabaseAdmin.rpc('club_tournament_shared_payment', {
    p_tournament: a.tournamentId,
    p_team_ids: a.allocations.map(x => x.teamId),
    p_amounts: a.allocations.map(x => Math.round(Number(x.amount) * 100) / 100),
    p_actor: a.actorId, p_day: a.day, p_method: a.method, p_reference: a.reference,
  });
  if (error) return { error };
  return { receiptId: data };
}

export async function changeTeamPayment(a: {
  paymentId: string; amount: number; paidOn: string; method?: PaymentMethod | null; actorId: string | null;
}): Promise<{ outcome: PaymentOutcome } | { error: { message: string } }> {
  const { data, error } = await supabaseAdmin.rpc('tournament_team_payment_change', {
    p_payment: a.paymentId, p_amount: Math.round(a.amount * 100) / 100, p_paid_on: a.paidOn, p_method: a.method ?? null, p_actor: a.actorId,
  });
  if (error) return { error };
  return { outcome: outcomeOf(data) };
}

/** A tournament team's hand refund (Online payments Stage 4 C4, mig 647): of a hand-typed payment only, up to what is left of
 *  it, on a day from the payment's to today. Writes one "Refunds" line when the payment's receipt is in the book; a day in a
 *  closed fiscal year stays on the refund and the line goes on today (`sent_on`). The team then owes its fee less what it kept. */
export async function refundTeamPaymentByHand(a: {
  paymentId: string; amount: number; sentOn: string; method: string; actorId: string | null;
}): Promise<{ outcome: PaymentOutcome; bookedOn: string | null } | { error: { message: string } }> {
  const { data, error } = await supabaseAdmin.rpc('tournament_team_payment_hand_refund', {
    p_payment: a.paymentId, p_amount: Math.round(a.amount * 100) / 100, p_sent_on: a.sentOn, p_method: a.method, p_actor: a.actorId,
  });
  if (error) return { error };
  const bookedOn = (data as { bookedOn?: string | null } | null)?.bookedOn ?? null;
  return { outcome: outcomeOf(data), bookedOn };
}

export async function removeTeamPayment(a: {
  paymentId: string; actorId: string | null;
}): Promise<{ outcome: PaymentOutcome } | { error: { message: string } }> {
  const { data, error } = await supabaseAdmin.rpc('tournament_team_payment_remove', { p_payment: a.paymentId, p_actor: a.actorId });
  if (error) return { error };
  return { outcome: outcomeOf(data) };
}

interface PaymentRow {
  id: string; team_id: string; amount: number | string; paid_on: string | null; label: PaymentLabel; method: PaymentMethod | null;
  entry_id: string | null; refunded_amount?: number | string | null;
}

const toPayment = (r: PaymentRow): TeamPayment => ({
  id: r.id, amount: Number(r.amount), paidOn: r.paid_on, label: r.label, method: r.method, inLedger: r.entry_id != null,
  // Stage 4 C4: a posted hand payment can carry hand refunds (it stays posted when wholly refunded); the paid sum nets them.
  refundedAmount: Number(r.refunded_amount ?? 0),
});

/** A team's posted payments, oldest first. Throws on a read failure (a route turns it into a 500). */
export async function listTeamPayments(teamId: string): Promise<TeamPayment[]> {
  const { data, error } = await supabaseAdmin
    .from('tournament_team_payments')
    .select('id, team_id, amount, paid_on, label, method, entry_id, refunded_amount')
    .eq('team_id', teamId).eq('status', 'posted')
    .order('paid_on', { ascending: true, nullsFirst: true }).order('ordinal', { ascending: true });
  if (error) throw error;
  return ((data ?? []) as PaymentRow[]).map(toPayment);
}

/** Every posted payment of a tournament, by team (the export's last-payment date). Read by the event, in pages of 1,000, so a
 *  large event neither builds a huge team-id filter nor loses rows to the API's row cap. */
export async function listPaymentsByTournament(tournamentId: string): Promise<Map<string, TeamPayment[]>> {
  const out = new Map<string, TeamPayment[]>();
  const PAGE = 1000;
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabaseAdmin
      .from('tournament_team_payments')
      .select('id, team_id, amount, paid_on, label, method, entry_id, refunded_amount')
      .eq('tournament_id', tournamentId).eq('status', 'posted')
      .order('ordinal', { ascending: true }).range(from, from + PAGE - 1);
    if (error) throw error;
    for (const r of (data ?? []) as PaymentRow[]) {
      const list = out.get(r.team_id) ?? [];
      list.push(toPayment(r));
      out.set(r.team_id, list);
    }
    if (!data || data.length < PAGE) break;
  }
  return out;
}

/** Does this tournament's fee money post to a book (a club plan or the accounting add-on, and not a "free" event)? */
export async function paymentsPostToBook(tournamentId: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin.rpc('tournament_fee_book_on', { p_tournament: tournamentId });
  if (error) throw error;
  return data === true;
}

/**
 * A team's payments as its RECORD shows them (Club Tier Stage 12a): the posted ones, plus online payments refunded in full
 * (they stay on the record to read "Refunded to card", never counted in what was paid), each online row with its receipt,
 * card and latest refund. `listTeamPayments` stays the posted-only reading every other caller sums.
 */
export async function listTeamPaymentsForRecord(teamId: string): Promise<TeamPayment[]> {
  const { data, error } = await supabaseAdmin
    .from('tournament_team_payments')
    .select('id, team_id, amount, paid_on, label, method, entry_id, status, online_payment_id, refunded_amount')
    .eq('team_id', teamId)
    .or('status.eq.posted,and(status.in.(refunded,reversed),online_payment_id.not.is.null)')
    .order('paid_on', { ascending: true, nullsFirst: true }).order('ordinal', { ascending: true });
  if (error) throw error;
  const rows = (data ?? []) as (PaymentRow & { status: 'posted' | 'refunded' | 'reversed'; online_payment_id: string | null; refunded_amount: number | null })[];
  const onlineIds = rows.map(r => r.online_payment_id).filter((id): id is string => !!id);
  let orgId: string | null = null;
  if (onlineIds.length) {
    const orgOf = await supabaseAdmin.from('teams').select('tournaments(org_id)').eq('id', teamId).maybeSingle();
    orgId = ((orgOf.data as { tournaments?: { org_id?: string } | null } | null)?.tournaments?.org_id) ?? null;
  }
  const handIds = rows.filter(r => !r.online_payment_id && Number(r.refunded_amount ?? 0) > 0).map(r => r.id);
  const [online, handRefunds] = await Promise.all([readTeamOnlinePayments(onlineIds, orgId), readHandRefunds(handIds)]);
  return rows.map(r => ({
    ...toPayment(r),
    status: r.status,
    online: r.online_payment_id ? online.get(r.online_payment_id) ?? null : null,
    refundedAmount: Number(r.refunded_amount ?? 0),
    ...(handRefunds.has(r.id) ? { handRefunds: handRefunds.get(r.id) } : {}),
  }));
}

/** Stage 4 C4: each hand payment's live hand refunds, newest first (the row's "Refunded …" caption and the Remove ask). */
async function readHandRefunds(paymentIds: string[]): Promise<Map<string, NonNullable<TeamPayment['handRefunds']>>> {
  const out = new Map<string, NonNullable<TeamPayment['handRefunds']>>();
  if (!paymentIds.length) return out;
  const { data, error } = await supabaseAdmin.from('tournament_team_payment_refunds')
    .select('payment_id, amount, sent_on, created_at').in('payment_id', paymentIds).is('removed_at', null)
    .order('sent_on', { ascending: false }).order('created_at', { ascending: false });
  if (error) throw error;
  for (const r of (data ?? []) as Array<{ payment_id: string; amount: number | string; sent_on: string }>) {
    out.set(r.payment_id, [...(out.get(r.payment_id) ?? []), { amount: Number(r.amount), sentOn: r.sent_on }]);
  }
  return out;
}

/**
 * O0-4 (Online payments Stage 1, R1): a team's online payments that couldn't go on its record — Stripe took them and the
 * landing refused (`landed_at` null, status paid) — plus those since refunded, which stay as history. Read by the team, or
 * one payment by its id within a tournament (R4: a deleted team's payment, whose team is gone). Never counted in what was
 * paid. Each is read exactly as a recorded row's online payment (`readTeamOnlinePayments`).
 */
export async function listUnrecordedTeamPayments(
  scope: { teamId: string } | { tournamentId: string; onlinePaymentId: string },
): Promise<UnrecordedTeamPayment[]> {
  let q = supabaseAdmin.from('online_payments').select('id, org_id, team_id, paid_on, land_error, status, description')
    .is('landed_at', null).in('status', ['paid', 'partly_refunded', 'refunded']).not('paid_at', 'is', null);
  q = 'teamId' in scope ? q.eq('team_id', scope.teamId) : q.eq('tournament_id', scope.tournamentId).eq('id', scope.onlinePaymentId);
  const { data, error } = await q.order('paid_at', { ascending: true });
  if (error) throw error;
  const rows = (data ?? []) as Array<{ id: string; org_id: string; team_id: string | null; paid_on: string | null; land_error: string | null; status: string; description: string }>;
  if (!rows.length) return [];
  const online = await readTeamOnlinePayments(rows.map(r => r.id), rows[0].org_id);
  return rows.flatMap(r => {
    const o = online.get(r.id);
    if (!o) return [];
    return [{
      online: o, why: teamUnrecordedWhy(r.land_error), paidOn: r.paid_on, teamGone: !r.team_id, description: r.description,
      amountDiffers: (r.land_error ?? '').startsWith('Stripe took'),
      refunded: r.status !== 'paid' || o.refund === 'pending' || o.refund === 'succeeded',
    }];
  });
}

/** Each online payment as a team's record reads it: its receipt, card, figures, every refund and what is still extra. */
async function readTeamOnlinePayments(onlineIds: string[], orgId: string | null): Promise<Map<string, TeamOnlinePayment>> {
  const online = new Map<string, TeamOnlinePayment>();
  if (onlineIds.length) {
    const [{ data: ops, error: opError }, { data: refunds, error: refundError }] = await Promise.all([
      supabaseAdmin.from('online_payments')
        .select('id, receipt_no, card_brand, card_last4, base_amount, fee_amount, total_amount, fee_payer, payer_email, paid_at, livemode, scope, rail, bank_last4, clearing_at, reversed_at, return_reason, over_amount, over_whole, over_kept_reason')
        .in('id', onlineIds),
      supabaseAdmin.from('online_payment_refunds')
        .select('id, online_payment_id, status, succeeded_at, created_at, amount, fee_refunded, origin, part_refund, partial_reason, failed_at, failure_reason, stripe_refund_id, created_by, resolved_by, booked_at, family_emailed_at, family_email_failed_at')
        .in('online_payment_id', onlineIds)
        .order('created_at', { ascending: false }),
    ]);
    if (opError) throw opError;
    if (refundError) throw refundError;
    // 12c: each refund as the record reads it; one refused before Stripe took it changed nothing and is on no screen.
    const nameOf = orgId
      ? await resolvePersonNamer(orgId, (refunds ?? []).flatMap(r => [r.created_by as string | null, r.resolved_by as string | null]))
      : () => null;
    const byPayment = new Map<string, TeamRefund[]>();
    const usedCents = new Map<string, number>();
    for (const r of (refunds ?? []) as Array<Record<string, unknown>>) {
      const pid = r.online_payment_id as string;
      const live = r.status === 'pending' || r.status === 'succeeded' || !!r.booked_at;
      if (live) usedCents.set(pid, (usedCents.get(pid) ?? 0) + Math.round((Number(r.amount) - Number(r.fee_refunded)) * 100));
      if (!live && !(r.status === 'failed' && r.stripe_refund_id)) continue;
      const sentAnotherWay = r.status === 'succeeded' && !!r.failure_reason;
      byPayment.set(pid, [...(byPayment.get(pid) ?? []), {
        id: r.id as string, amountCents: Math.round(Number(r.amount) * 100), feeBackCents: Math.round(Number(r.fee_refunded) * 100),
        state: sentAnotherWay ? 'anotherWay' : r.status === 'failed' ? 'failed' : r.status === 'pending' ? 'pending' : 'refunded',
        part: !!r.part_refund, stripe: r.origin === 'stripe_dashboard', reason: (r.partial_reason as string | null) ?? null,
        createdAt: r.created_at as string, succeededAt: (r.succeeded_at as string | null) ?? null, failedAt: (r.failed_at as string | null) ?? null,
        reference: (r.stripe_refund_id as string | null) ?? null, by: nameOf(r.created_by as string | null), resolvedBy: nameOf(r.resolved_by as string | null),
        emailedAt: (r.family_emailed_at as string | null) ?? null, emailFailedAt: (r.family_email_failed_at as string | null) ?? null,
      }]);
    }
    const latest = new Map<string, { status: string; succeeded_at: string | null }>();
    // A part refund Stripe refused before taking it changed nothing and is on no screen (see above): it is not "the latest
    // refund" either, or the row would show "didn't reach the card" and offer to record a refund that never began.
    for (const r of refunds ?? []) {
      if (r.status === 'failed' && r.part_refund && !r.booked_at) continue;
      if (!latest.has(r.online_payment_id as string)) latest.set(r.online_payment_id as string, r as never);
    }
    const cents = (v: unknown) => Math.round(Number(v) * 100);
    for (const p of ops ?? []) {
      const r = latest.get(p.id as string);
      online.set(p.id as string, {
        id: p.id as string,
        receiptNo: (p.receipt_no as number | null) ?? null,
        brand: (p.card_brand as string | null) ?? null,
        last4: (p.card_last4 as string | null) ?? null,
        baseCents: cents(p.base_amount),
        feeCents: cents(p.fee_amount),
        totalCents: cents(p.total_amount),
        feePaidByPayer: p.fee_payer === 'family',
        payerEmail: (p.payer_email as string | null) ?? null,
        paidAt: (p.paid_at as string | null) ?? null,
        test: !p.livemode,
        refund: !r ? 'none' : r.status === 'succeeded' ? 'succeeded' : r.status === 'pending' ? 'pending' : r.status === 'failed' ? 'failed' : 'none',
        refundedOn: r?.succeeded_at ?? null,
        scope: (p.scope as 'deposit' | 'balance' | 'full') ?? 'full',
        rail: p.rail === 'bank_debit' ? 'bank_debit' : 'card',
        bankLast4: (p.bank_last4 as string | null) ?? null,
        startedAt: (p.clearing_at as string | null) ?? null,
        reversedAt: (p.reversed_at as string | null) ?? null,
        returnReason: (p.return_reason as string | null) ?? null,
        leftCents: cents(p.base_amount) - (usedCents.get(p.id as string) ?? 0),
        refunds: byPayment.get(p.id as string) ?? [],
        // 12d-1: what was extra; what still stands is read live below.
        over: p.over_amount == null ? null : {
          extraCents: cents(p.over_amount), whole: p.over_whole === true, leftCents: 0, keptReason: (p.over_kept_reason as string | null) ?? null,
        },
      });
    }
  }
  // 12d-1 (ask 10): what of each payment's extra still stands, read live (`online_payment_over_left`, the landing's).
  const overIds = [...online.values()].filter(o => o.over).map(o => o.id);
  if (overIds.length) {
    const left = await overLeft(overIds).catch(e => {
      console.error('[team-payments] couldn’t read what is still extra:', e instanceof Error ? e.message : String(e));
      return new Map<string, number>();
    });
    for (const o of online.values()) if (o.over) o.over.leftCents = left.get(o.id) ?? 0;
  }
  return online;
}

/** 12c words §1.3: a team's entry lowered by part refunds — each lowering, oldest first. */
export async function listEntryAdjustments(teamId: string): Promise<EntryAdjustment[]> {
  const { data, error } = await supabaseAdmin.from('tournament_team_entry_adjustments')
    .select('amount, reason, origin, created_at').eq('team_id', teamId).order('created_at', { ascending: true });
  if (error) throw error;
  return ((data ?? []) as Array<{ amount: number; reason: string | null; origin: string; created_at: string }>).map(a => ({
    amountCents: Math.round(Number(a.amount) * 100), reason: a.reason, stripe: a.origin === 'stripe_dashboard', at: a.created_at,
  }));
}
