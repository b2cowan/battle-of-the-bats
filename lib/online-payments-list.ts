import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { fetchAll, fetchAllIn } from './supabase-paging';
import { addCalendarDays, orgDayKey, zonedWallClockToUtc } from './timezone';
import { OPEN_DISPUTE_STATUSES, isInquiry } from './online-payment-dispute';
import { memberDisplayName } from './member-names';
import { NAMEABLE_COLS, namePayments, type NameableRow, type PaymentNames } from './online-payment-names';
import { paymentEntryIds } from './online-payouts';
import { isMoneyIn, type BookLineFacts } from './club-money-figures';
import {
  LISTED_STATES, PROGRAM_OF, paymentStatusKey, refundedOf, type OnlinePaymentRow,
} from './online-payments-list-shape';

/**
 * THE PAYMENTS LIST'S READ (Online payments, one standard, Stage 4 Session B, B2; drawing tab 2, ruled 2026-12-14). One read
 * over `online_payments` for a club: all four programs, the payments paid (or, a debit still clearing, started) on the club
 * days asked. Our own rows only — never Stripe (the payout dates are the export's and the window's, read by
 * `readPayouts`). Named by the Payouts list's rule (`namePayments`), statused by the Stage 2 words (`paymentStatusKey`).
 * Platform staff read across clubs in lib/platform-online-payments.ts; this one is a club's, behind Accounting's gate.
 * Throws on a failed read.
 */

const COLS = `id, rail, status, base_amount, fee_amount, fee_payer, receipt_no, paid_at, clearing_at, created_at, landed_at, land_error, ${NAMEABLE_COLS}`;

type PayRow = NameableRow & {
  rail: 'card' | 'bank_debit'; status: string; base_amount: number | string; fee_amount: number | string; fee_payer: 'club' | 'family';
  receipt_no: number | null; paid_at: string | null; clearing_at: string | null; created_at: string; landed_at: string | null; land_error: string | null;
};

/** One refund of any program, as the list and the window read it. */
export interface RefundFact {
  paymentId: string;
  /** The payment's own money given back (a fee given back left out). */
  base: number;
  /** The payer's fee given back with it (never its tax). */
  feeBack: number;
  status: 'pending' | 'succeeded' | 'failed' | 'canceled';
  at: string;
  /** Who pressed it (a member's id), or their name as stored; both null for a refund made in Stripe's dashboard. */
  by: string | null;
  byName: string | null;
  rail: 'card' | 'bank_debit' | null;
  /** FieldLogicHQ refunded it by itself: an event payment that arrived after its spots were gone (`late_payment`, mig 581). */
  auto: boolean;
}

/** A bank debit clears in days: a debit opened this long before the first day can still be paid inside the dates. */
const LOOKBACK_DAYS = 14;

/** The moment a payment is listed by: paid, else (a debit still clearing) started, else opened. */
const round2 = (n: number) => Math.round(n * 100) / 100;

const paidOrStarted = (p: { paid_at: string | null; clearing_at: string | null; created_at: string }) => p.paid_at ?? p.clearing_at ?? p.created_at;

/** An event refund's own states (mig 584, and a camp refund part's, mig 668): it can wait (a dispute or a clearing debit), be put back, or move to by hand. */
type EventRefundStatus = RefundFact['status'] | 'waiting' | 'void' | 'by_hand';
/** Read as the other programs' states: waiting is on its way, put back is called off, by hand is a refund Stripe didn't make. */
const EVENT_STATUS: Record<EventRefundStatus, RefundFact['status']> = {
  pending: 'pending', succeeded: 'succeeded', failed: 'failed', canceled: 'canceled', waiting: 'pending', void: 'canceled', by_hand: 'failed',
};

/** Every refund of these payments, all four tables (tournament and house league; events; sponsorships; camps). */
async function refundsOf(orgId: string, ids: readonly string[]): Promise<RefundFact[]> {
  const [opr, ev, sp, camp] = await Promise.all([
    fetchAllIn<{ online_payment_id: string; amount: number | string; fee_refunded: number | string; status: RefundFact['status']; created_at: string; succeeded_at: string | null; created_by: string | null; origin: string | null }>(ids, (c, a, b) =>
      supabaseAdmin.from('online_payment_refunds').select('online_payment_id, amount, fee_refunded, status, created_at, succeeded_at, created_by, origin')
        .eq('org_id', orgId).in('online_payment_id', c).order('id').range(a, b)),
    fetchAllIn<{ online_payment_id: string; amount_cents: number; fee_back_cents: number | null; status: EventRefundStatus; created_at: string; succeeded_at: string | null; started_by: string | null; rail: 'card' | 'bank_debit' | null; reason: string | null }>(ids, (c, a, b) =>
      supabaseAdmin.from('club_event_refunds').select('online_payment_id, amount_cents, fee_back_cents, status, created_at, succeeded_at, started_by, rail, reason')
        .eq('org_id', orgId).in('online_payment_id', c).order('id').range(a, b)),
    fetchAllIn<{ online_payment_id: string; amount: number | string; fee_part: number | string | null; fee_tax_part: number | string | null; status: RefundFact['status']; created_at: string; succeeded_at: string | null; created_by_name: string | null; origin: string | null }>(ids, (c, a, b) =>
      supabaseAdmin.from('club_sponsor_deal_refunds').select('online_payment_id, amount, fee_part, fee_tax_part, status, created_at, succeeded_at, created_by_name, origin')
        .eq('org_id', orgId).in('online_payment_id', c).order('id').range(a, b)),
    // A camp refund is one act with a part per payment (mig 669): only a part that goes back the way it came carries an online
    // payment; one the club sends itself (by_hand) has none and so is no part of any online payment's list.
    fetchAllIn<{ online_payment_id: string; amount_cents: number; fee_cents: number; status: EventRefundStatus; created_at: string; settled_at: string | null; method: string | null; club_camp_refunds: { by_user: string | null; by_name: string | null; reason: string } | { by_user: string | null; by_name: string | null; reason: string }[] | null }>(ids, (c, a, b) =>
      supabaseAdmin.from('club_camp_refund_parts').select('online_payment_id, amount_cents, fee_cents, status, created_at, settled_at, method, club_camp_refunds(by_user, by_name, reason)')
        .eq('org_id', orgId).in('online_payment_id', c).order('id').range(a, b)),
  ]);
  // Made in Stripe's dashboard, so no member pressed it: `stripe_dashboard` on a tournament or league refund, `stripe` on a sponsor's.
  const stripe = (origin: string | null) => origin === 'stripe_dashboard' || origin === 'stripe';
  return [
    ...opr.map(r => ({
      paymentId: r.online_payment_id, base: Number(r.amount) - Number(r.fee_refunded), feeBack: Number(r.fee_refunded), status: r.status, at: r.succeeded_at ?? r.created_at,
      by: stripe(r.origin) ? null : r.created_by, byName: null, rail: null, auto: false,
    })),
    // An event refund's amount is the whole charge given back; its fee share (`fee_back_cents`) is not the sign-up's money.
    ...ev.map(r => ({
      paymentId: r.online_payment_id, base: (r.amount_cents - (r.fee_back_cents ?? 0)) / 100, feeBack: (r.fee_back_cents ?? 0) / 100, status: EVENT_STATUS[r.status] ?? 'pending', at: r.succeeded_at ?? r.created_at,
      by: r.started_by, byName: null, rail: r.rail, auto: r.reason === 'late_payment',
    })),
    // A camp part's amount is the camp's money given back; the family's card fee that goes back with it is its own column.
    ...camp.map(r => {
      const act = Array.isArray(r.club_camp_refunds) ? r.club_camp_refunds[0] : r.club_camp_refunds;
      return {
        paymentId: r.online_payment_id, base: r.amount_cents / 100, feeBack: r.fee_cents / 100, status: EVENT_STATUS[r.status] ?? 'pending', at: r.settled_at ?? r.created_at,
        // Made in Stripe's own dashboard: nobody here pressed it.
        by: act?.reason === 'stripe_dashboard' ? null : act?.by_user ?? null, byName: act?.reason === 'stripe_dashboard' ? null : act?.by_name ?? null,
        rail: r.method === 'card' || r.method === 'bank_debit' ? r.method : null, auto: false,
      } satisfies RefundFact;
    }),
    // A sponsor's refund can carry the passed-on card fee (`fee_part`, mig 542: a refund made in Stripe); the payment's own amount
    // holds that fee's tax (`sponsor_fee_tax`), so the payment's money given back is the amount less the fee, plus its tax.
    ...sp.map(r => ({
      paymentId: r.online_payment_id, base: Number(r.amount) - Number(r.fee_part ?? 0) + Number(r.fee_tax_part ?? 0),
      feeBack: Math.max(0, Number(r.fee_part ?? 0) - Number(r.fee_tax_part ?? 0)), status: r.status, at: r.succeeded_at ?? r.created_at,
      by: null, byName: stripe(r.origin) ? null : r.created_by_name, rail: null, auto: false,
    })),
  ];
}

async function openDisputes(orgId: string, ids: readonly string[]): Promise<Map<string, 'dispute' | 'inquiry'>> {
  const rows = await fetchAllIn<{ online_payment_id: string; status: string }>(ids, (c, a, b) =>
    supabaseAdmin.from('online_payment_disputes').select('online_payment_id, status').eq('org_id', orgId)
      .in('online_payment_id', c).in('status', [...OPEN_DISPUTE_STATUSES]).order('id').range(a, b));
  const out = new Map<string, 'dispute' | 'inquiry'>();
  // A real dispute outranks a bank only asking, on the rare payment with both.
  for (const d of rows) if (out.get(d.online_payment_id) !== 'dispute') out.set(d.online_payment_id, isInquiry(d.status) ? 'inquiry' : 'dispute');
  return out;
}

interface Shaped { rows: OnlinePaymentRow[]; names: Map<string, PaymentNames>; refunds: RefundFact[] }

async function shape(orgId: string, pays: readonly PayRow[]): Promise<Shaped> {
  const ids = pays.map(p => p.id);
  const [names, refunds, disputes] = await Promise.all([namePayments(orgId, pays), refundsOf(orgId, ids), openDisputes(orgId, ids)]);
  const byPay = new Map<string, RefundFact[]>();
  for (const r of refunds) byPay.set(r.paymentId, [...(byPay.get(r.paymentId) ?? []), r]);
  const rows = pays.map(p => {
    const mine = (byPay.get(p.id) ?? []).slice().sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
    const done = mine.filter(r => r.status === 'succeeded');
    // The newest refund that still stands: one put back after a failure never hides the failure.
    const newest = mine.filter(r => r.status !== 'canceled').pop();
    const amount = Number(p.base_amount);
    const at = paidOrStarted(p);
    const n = names.get(p.id)!;
    return {
      id: p.id, program: PROGRAM_OF[p.flow], at, day: orgDayKey(at), payer: n.payer, forName: n.forName, rail: p.rail,
      amount, refunded: refundedOf(amount, done.map(r => r.base)), refunds: done.length,
      fee: Number(p.fee_amount), feePayer: p.fee_payer, feeBack: round2(done.reduce((n, r) => n + r.feeBack, 0)), state: p.status,
      status: paymentStatusKey({
        state: p.status, rail: p.rail, landed: !!p.landed_at, landError: p.land_error, dispute: disputes.get(p.id) ?? null,
        refundFailed: newest?.status === 'failed', refundPending: mine.some(r => r.status === 'pending'),
      }),
      receiptNo: p.receipt_no,
    } satisfies OnlinePaymentRow;
  });
  return { rows, names, refunds };
}

type DatedRow = { id: string; paid_at: string | null; clearing_at: string | null; created_at: string };

/** The club's listed payments paid on club days `from`–`to` (inclusive), with the columns asked. */
async function paysInDates<T extends DatedRow>(orgId: string, from: string, to: string, cols: string): Promise<T[]> {
  // Read by when the page was opened (indexed, and always before the payment), wide enough for a debit that cleared later;
  // then kept by the club day it was paid on.
  const since = zonedWallClockToUtc(addCalendarDays(from, -LOOKBACK_DAYS), '00:00')!;
  const until = zonedWallClockToUtc(addCalendarDays(to, 1), '00:00')!;
  const pays = await fetchAll<T>((a, b) =>
    supabaseAdmin.from('online_payments').select(cols).eq('org_id', orgId).in('status', [...LISTED_STATES])
      .gte('created_at', since).lt('created_at', until).order('created_at', { ascending: false }).order('id').range(a, b));
  return pays.filter(p => { const d = orgDayKey(paidOrStarted(p)); return d >= from && d <= to; });
}

/** The club's online payments paid between two club days (inclusive), newest first. */
export async function readOnlinePaymentsList(orgId: string, from: string, to: string): Promise<OnlinePaymentRow[]> {
  const { rows } = await shape(orgId, await paysInDates<PayRow>(orgId, from, to, COLS));
  return rows.sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));
}

/** The same payments as bare days, for the export's payout dates (the screen already holds the rows). */
export async function readPaymentDays(orgId: string, from: string, to: string): Promise<{ id: string; day: string }[]> {
  const pays = await paysInDates<DatedRow>(orgId, from, to, 'id, paid_at, clearing_at, created_at');
  return pays.map(p => ({ id: p.id, day: orgDayKey(paidOrStarted(p)) }));
}

/** One payment's days for its "In payouts": its own and each refund's not called off; null when it isn't the club's. */
export async function readPaymentPayoutDays(orgId: string, paymentId: string): Promise<{ clearing: boolean; days: string[] } | null> {
  const { data, error } = await supabaseAdmin.from('online_payments').select('id, status, paid_at, clearing_at, created_at')
    .eq('org_id', orgId).eq('id', paymentId).in('status', [...LISTED_STATES]).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const p = data as DatedRow & { status: string };
  const refunds = await refundsOf(orgId, [p.id]);
  return {
    clearing: p.status === 'clearing',
    days: [orgDayKey(paidOrStarted(p)), ...refunds.filter(r => r.status !== 'canceled').map(r => orgDayKey(r.at))],
  };
}

/** One payment for its window: its row, its names and its refunds (with who made each), or null when it isn't the club's. */
export async function readOnlinePayment(orgId: string, paymentId: string): Promise<{
  row: OnlinePaymentRow; names: PaymentNames; flow: PayRow['flow']; tournamentId: string | null; paidAt: string | null; clearingAt: string | null;
  refunds: (RefundFact & { name: string | null })[];
} | null> {
  const { data, error } = await supabaseAdmin.from('online_payments').select(COLS).eq('org_id', orgId).eq('id', paymentId)
    .in('status', [...LISTED_STATES]).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const p = data as PayRow;
  const s = await shape(orgId, [p]);
  // Never a former member's address (Close my account §6.4): the name the club knew them by.
  const refunds = await Promise.all(s.refunds.sort((a, b) => (a.at < b.at ? -1 : 1)).map(async r => ({
    ...r, name: r.byName ?? (r.by ? await memberDisplayName(orgId, r.by) : null),
  })));
  return {
    row: s.rows[0], names: s.names.get(p.id)!, flow: p.flow, tournamentId: p.tournament_id,
    paidAt: p.paid_at, clearingAt: p.clearing_at, refunds,
  };
}

/** One line an online payment wrote in the club's books, as the payment window lists it. */
export interface PaymentBookLine {
  id: string;
  date: string;
  /** What it is: the item it is filed under ("Entry fees", "Payment processing", "Refunds"), else its own words. */
  line: string;
  bookId: string;
  bookName: string;
  moneyIn: number | null;
  moneyOut: number | null;
}

/**
 * THE LINES ONE PAYMENT WROTE (B4 "In the books"): the bank check's index asked by payment (`paymentEntryIds`), read from the
 * club's books, oldest first. A voided line is gone from the book, so it is gone from here; a team's book is the coaches' and
 * never one of ours (a payment writes only to the club's books).
 */
export async function readPaymentBookLines(orgId: string, paymentId: string): Promise<PaymentBookLine[]> {
  const ids = await paymentEntryIds(orgId, paymentId);
  const rows = await fetchAllIn<{
    id: string; ledger_id: string; entry_date: string; description: string; amount: number | string; entry_type: string; status: string; created_at: string;
    budget_items: { name: string } | { name: string }[] | null; accounting_ledgers: { name: string; org_id: string; entity_type: string } | { name: string; org_id: string; entity_type: string }[] | null;
  }>(ids, (c, a, b) => supabaseAdmin.from('accounting_entries')
    .select('id, ledger_id, entry_date, description, amount, entry_type, status, created_at, budget_items(name), accounting_ledgers!inner(name, org_id, entity_type)')
    .in('id', c).neq('status', 'void').eq('accounting_ledgers.org_id', orgId).order('id').range(a, b));
  const one = <T,>(x: T | T[] | null): T | null => (Array.isArray(x) ? x[0] ?? null : x);
  return rows
    .filter(r => one(r.accounting_ledgers)?.entity_type !== 'team')
    .sort((a, b) => (a.entry_date < b.entry_date ? -1 : a.entry_date > b.entry_date ? 1 : a.created_at < b.created_at ? -1 : 1))
    .map(r => {
      const amount = Number(r.amount);
      const inn = isMoneyIn({ entryType: r.entry_type as BookLineFacts['entryType'] });
      return {
        id: r.id, date: r.entry_date, line: one(r.budget_items)?.name || r.description,
        bookId: r.ledger_id, bookName: one(r.accounting_ledgers)?.name ?? '',
        moneyIn: inn ? amount : null, moneyOut: inn ? null : amount,
      };
    });
}
