import 'server-only';
import type Stripe from 'stripe';
import { supabaseAdmin } from './supabase-admin';
import { listPayoutLinesPage, listPayoutsPage } from './stripe-connect';
import { NAMEABLE_COLS, namePayments, type NameableRow } from './online-payment-names';
import { onlinePaymentsOn } from './online-payments-switch';
import { toCents } from './coach-register';
import { fetchAllIn } from './supabase-paging';
import {
  mapPayoutLines, payoutContents, payoutCounts, payoutFailReason, payoutStatus,
  type BtIn, type DisputeFacts, type OurIndex, type OurPayment, type PayoutEntryIndex, type PayoutContents, type PayoutFailReason, type PayoutLine, type PayoutStatus,
} from './online-payouts-map';

/**
 * THE PAYOUTS READ (Club Tier Stage 12d-2 Part 2 — frame 3; owner ruling 1, 2026-10-27: read Stripe LIVE, held a few
 * minutes, never a stored copy). One read per screen: the club's payouts that arrive in the chosen dates and, for each
 * automatic payout Stripe has finished matching, the balance transactions inside it — so Find (a name, a receipt) and
 * Export work across every payout on screen, and opening one costs nothing more. Never a read per row.
 *
 * Stripe's limits (plan §0, 12d-2 state): reads are 25 a second in a sandbox and count against a rolling allowance per
 * connected account, so the payouts are read a few at a time and the whole read is held in this server's memory for a
 * few minutes. A failure is never held: the screen says Stripe didn't answer and offers Try again.
 */

export interface PayoutRow {
  id: string;
  sent: string;
  /** Stripe's expected arrival in the bank (`arrival_date`), what the bank statement is matched against. */
  arrives: string | null;
  status: PayoutStatus;
  failReason: PayoutFailReason;
  amount: number;
  contents: PayoutContents;
  lines: PayoutLine[];
  counts: { payments: number; refunds: number };
  /** The bank account THIS payout went to (a club can change its account inside the chosen dates; /review). */
  last4: string | null;
}

export interface PayoutsRead {
  from: string;
  to: string;
  testMode: boolean;
  /** The bank account the newest payout went to; null before the first payout. */
  last4: string | null;
  payouts: PayoutRow[];
}

const HOLD_MS = 3 * 60 * 1000;
const MAX_PAGES = 20;
const CONCURRENT = 4;
/** How many ids one `.in()` filter carries: a long list overruns the request. */
const ID_CHUNK = 100;
/** A payout on its way arrives after today: the read looks this far past the chosen end for one (/review). */
const ON_ITS_WAY_DAYS = 21;
const held = new Map<string, { at: number; read: PayoutsRead }>();
/** A read in flight, shared by a second screen asking the same thing (the card's summary and its list; /review). */
const inFlight = new Map<string, Promise<PayoutsRead>>();

/** Rows of one table whose column is in `ids`, read 100 ids at a time; a failed read throws (never a silent "not ours"). */
async function rowsWhereIn<T>(ids: readonly string[], read: (chunk: string[]) => PromiseLike<{ data: unknown[] | null; error: unknown }>): Promise<T[]> {
  const out: T[] = [];
  for (let i = 0; i < ids.length; i += ID_CHUNK) {
    const { data, error } = await read(ids.slice(i, i + ID_CHUNK));
    if (error) throw error;
    out.push(...((data ?? []) as T[]));
  }
  return out;
}

/** A calendar day as Stripe's unix seconds. Stripe stamps a payout's `arrival_date` at midnight UTC of the arrival day
 *  (a date, not a moment), so the day is read in UTC, never in the club's zone. */
function dayStart(day: string): number {
  const [y, m, d] = day.split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 1000);
}

async function listAll<T>(page: (startingAfter?: string) => Promise<Stripe.ApiList<T & { id: string }>>): Promise<(T & { id: string })[]> {
  const out: (T & { id: string })[] = [];
  let after: string | undefined;
  for (let i = 0; i < MAX_PAGES; i++) {
    const res = await page(after);
    out.push(...res.data);
    if (!res.has_more || !res.data.length) break;
    after = res.data[res.data.length - 1].id;
  }
  return out;
}

async function inBatches<T, R>(xs: readonly T[], fn: (x: T) => Promise<R>): Promise<R[]> {
  const out: R[] = [];
  for (let i = 0; i < xs.length; i += CONCURRENT) out.push(...await Promise.all(xs.slice(i, i + CONCURRENT).map(fn)));
  return out;
}

function sourceOf(bt: Stripe.BalanceTransaction): { sourceId: string | null; sourceCharge: string | null } {
  const s = bt.source as unknown;
  if (!s) return { sourceId: null, sourceCharge: null };
  if (typeof s === 'string') return { sourceId: s, sourceCharge: null };
  const o = s as { id: string; object?: string; charge?: string | { id: string } | null };
  const charge = o.object === 'charge' ? o.id : typeof o.charge === 'string' ? o.charge : o.charge?.id ?? null;
  return { sourceId: o.id, sourceCharge: charge };
}

type PaymentRowForEntries = {
  id: string; flow: 'tournament_team' | 'league_signup' | 'sponsorship' | 'event' | 'camp'; rail: 'card' | 'bank_debit'; status: string; processing_cost_entry_id: string | null;
  // Stripe-owned pricing Stage 3 (mig 501).
  stripe_extra_entry_id: string | null; dispute_fee_entry_id: string | null; reversal_fee_entry_id: string | null;
};

/**
 * The bank check's extra read (Bank reconciliation R2a): the club-book lines behind our payments, refunds and disputes
 * (`PayoutEntryIndex` in lib/online-payouts-map.ts says where each lives). Only `readPayouts({ withEntries: true })`
 * asks, so the Payouts tab reads exactly what it read before.
 */
async function entryIndex(orgId: string, payments: readonly PaymentRowForEntries[], refundIds: readonly string[], disputeIds: readonly string[], standaloneTxnIds: readonly string[]): Promise<PayoutEntryIndex> {
  const teamIds = payments.filter(p => p.flow === 'tournament_team').map(p => p.id);
  const leagueIds = payments.filter(p => p.flow === 'league_signup').map(p => p.id);
  const reversed = payments.filter(p => p.status === 'reversed' && p.rail === 'bank_debit');
  const reversedTeams = reversed.filter(p => p.flow === 'tournament_team').map(p => p.id);
  const reversedLeagueIds = new Set(reversed.filter(p => p.flow === 'league_signup').map(p => p.id));
  // Board Ready Stage 6 Part 3b: a sponsor's card payment keeps its book lines on the deal's payment row (the income, the tax,
  // the passed-on fee and the card-fee cost), so those are keyed here, not through the tournament or league tables.
  const sponsorIds = payments.filter(p => p.flow === 'sponsorship').map(p => p.id);
  // Paged (`fetchAllIn`): one league payment carries many children, and a plain `.in()` read stops silently at 1,000 rows.
  const [teamRows, itemRows, refundRows, disputeRows, teamReturned, standaloneRows, sponsorRows, sponsorRefundRows] = await Promise.all([
    fetchAllIn<{ online_payment_id: string; entry_id: string | null }>(teamIds, (c, a, b) =>
      supabaseAdmin.from('tournament_team_payments').select('online_payment_id, entry_id').in('online_payment_id', c).order('id').range(a, b)),
    fetchAllIn<{ online_payment_id: string; entry_id: string | null; registration_id: string | null }>(leagueIds, (c, a, b) =>
      supabaseAdmin.from('online_payment_items').select('online_payment_id, entry_id, registration_id').in('online_payment_id', c).order('id').range(a, b)),
    fetchAllIn<{ stripe_refund_id: string; refund_entry_id: string | null; processing_cost_entry_id: string | null }>(refundIds, (c, a, b) =>
      supabaseAdmin.from('online_payment_refunds').select('stripe_refund_id, refund_entry_id, processing_cost_entry_id').eq('org_id', orgId).in('stripe_refund_id', c).order('stripe_refund_id').range(a, b)),
    fetchAllIn<{ stripe_dispute_id: string; online_payment_id: string; amount: number | string; stripe_fee: number | string | null;
      taken_back: { entryId?: string | null; children?: { entryId?: string | null }[] } | null;
      won_back: { back?: { entryId?: string | null }[] } | null }>(disputeIds, (c, a, b) =>
      supabaseAdmin.from('online_payment_disputes').select('stripe_dispute_id, online_payment_id, amount, stripe_fee, taken_back, won_back').eq('org_id', orgId).in('stripe_dispute_id', c).order('stripe_dispute_id').range(a, b)),
    // A team's debit reversed after it landed: its "Returned by the bank · …" line (the writer does not keep the id). The
    // text is fixed inside the database function that books it (migrations 387/388), not in app wording; scripts/online-payments-12c-check.sql matches it the same way.
    fetchAllIn<{ id: string; source_entity_id: string }>(reversedTeams, (c, a, b) =>
      supabaseAdmin.from('accounting_entries').select('id, source_entity_id').eq('source_module', 'online_payment')
        .like('description', 'Returned by the bank · %').in('source_entity_id', c).order('id').range(a, b)),
    // Stage 3 (ruling (d)): a stand-alone Stripe fee line the daily job recorded: booked (its line), or left unmatched with
    // its reason (the bank check names it to record by hand). A line the job hasn't read yet has no row: neither.
    fetchAllIn<{ stripe_txn_id: string; entry_id: string | null; unmatched_reason: string | null }>(standaloneTxnIds, (c, a, b) =>
      supabaseAdmin.from('online_payment_stripe_fee_lines').select('stripe_txn_id, entry_id, unmatched_reason').eq('org_id', orgId)
        .in('stripe_txn_id', c).order('stripe_txn_id').range(a, b)),
    fetchAllIn<{ online_payment_id: string; income_entry_id: string | null; tax_entry_id: string | null; fee_income_entry_id: string | null }>(sponsorIds, (c, a, b) =>
      supabaseAdmin.from('club_sponsor_deal_payments').select('online_payment_id, income_entry_id, tax_entry_id, fee_income_entry_id')
        .eq('org_id', orgId).in('online_payment_id', c).order('id').range(a, b)),
    // A refund only has book lines once Stripe said it succeeded (a failed one has its lines voided); the Stripe id is set before then.
    fetchAllIn<{ stripe_refund_id: string; income_entry_id: string | null; tax_entry_id: string | null; fee_refund_entry_id: string | null }>(refundIds, (c, a, b) =>
      supabaseAdmin.from('club_sponsor_deal_refunds').select('stripe_refund_id, income_entry_id, tax_entry_id, fee_refund_entry_id')
        .eq('org_id', orgId).in('stripe_refund_id', c).order('stripe_refund_id').range(a, b)),
  ]);
  // A child's debit reversed after it landed: the child's `registration_returned` line (keyed by the registration).
  // The line is keyed by the registration alone, so it is tied to a payment only when exactly one REVERSED payment carried
  // that registration; a child paid twice and returned twice is ambiguous and is left unmatched (the gap shows, no wrong member).
  const reversedOf = new Map<string, Set<string>>();
  for (const i of itemRows) {
    if (!i.registration_id || !i.entry_id || !reversedLeagueIds.has(i.online_payment_id)) continue;
    const set = reversedOf.get(i.registration_id) ?? new Set<string>();
    set.add(i.online_payment_id);
    reversedOf.set(i.registration_id, set);
  }
  const regOf = new Map([...reversedOf].filter(([, ops]) => ops.size === 1).map(([reg, ops]) => [reg, [...ops][0]] as const));
  const regIds = [...regOf.keys()];
  const leagueReturned = await fetchAllIn<{ id: string; source_entity_id: string }>(regIds, (c, a, b) =>
    supabaseAdmin.from('accounting_entries').select('id, source_entity_id').eq('source_module', 'league_registration')
      .eq('category', 'registration_returned').in('source_entity_id', c).order('id').range(a, b));

  const push = (m: Record<string, string[]>, k: string, v: string | null | undefined) => { if (v) (m[k] ??= []).push(v); };
  const pay: Record<string, string[]> = {};
  for (const r of teamRows) push(pay, r.online_payment_id, r.entry_id);
  for (const r of itemRows) push(pay, r.online_payment_id, r.entry_id);
  for (const r of sponsorRows) {
    for (const id of [r.income_entry_id, r.tax_entry_id, r.fee_income_entry_id]) push(pay, r.online_payment_id, id);
  }
  // Part 4 Session 3 (mig 581): a club event's payment keeps its lines on its record (the tickets, a passed-on fee, the tax),
  // and our own late-payment refund its one cost line — read here, never through the team or league tables.
  // Online payments, one standard, Stage 0 (B9): a club's own event refund writes its tickets, fee and tax lines too (mig 589), and a
  // payment taken back (a bank return, a lost dispute) keeps its lines in `reversal_entry_ids` (mig 584/597): every one is read.
  const eventIds = payments.filter(p => p.flow === 'event').map(p => p.id);
  const [eventRows, eventRefundRows] = await Promise.all([
    fetchAllIn<{ online_payment_id: string; tickets_entry_id: string | null; fee_entry_id: string | null; tax_entry_id: string | null; reversal_entry_ids: string[] | null }>(eventIds, (c, a, b) =>
      supabaseAdmin.from('club_event_payments').select('online_payment_id, tickets_entry_id, fee_entry_id, tax_entry_id, reversal_entry_ids')
        .eq('org_id', orgId).in('online_payment_id', c).order('id').range(a, b)),
    fetchAllIn<{ stripe_refund_id: string; cost_entry_id: string | null; tickets_entry_id: string | null; fee_entry_id: string | null; tax_entry_id: string | null }>(refundIds, (c, a, b) =>
      supabaseAdmin.from('club_event_refunds').select('stripe_refund_id, cost_entry_id, tickets_entry_id, fee_entry_id, tax_entry_id')
        .eq('org_id', orgId).in('stripe_refund_id', c).order('stripe_refund_id').range(a, b)),
  ]);
  for (const r of eventRows) for (const id of [r.tickets_entry_id, r.fee_entry_id, r.tax_entry_id]) push(pay, r.online_payment_id, id);
  // Board Ready Stage 7 Session 4 (mig 668): a camp's payment keeps its fees, passed-on fee and tax lines on its row, its refund
  // parts theirs (mig 669), a payment taken back its `reversal_entry_ids` and a lost dispute won again its `won_entry_ids`.
  const campIds = payments.filter(p => p.flow === 'camp').map(p => p.id);
  const [campRows, campRefundRows] = await Promise.all([
    fetchAllIn<{ online_payment_id: string; fees_entry_id: string | null; fee_entry_id: string | null; tax_entry_id: string | null; reversal_entry_ids: string[] | null; won_entry_ids: string[] | null }>(campIds, (c, a, b) =>
      supabaseAdmin.from('club_camp_payments').select('online_payment_id, fees_entry_id, fee_entry_id, tax_entry_id, reversal_entry_ids, won_entry_ids')
        .eq('org_id', orgId).in('online_payment_id', c).order('id').range(a, b)),
    fetchAllIn<{ stripe_refund_id: string; cost_entry_id: string | null; fees_entry_id: string | null; fee_entry_id: string | null; tax_entry_id: string | null }>(refundIds, (c, a, b) =>
      supabaseAdmin.from('club_camp_refund_parts').select('stripe_refund_id, cost_entry_id, fees_entry_id, fee_entry_id, tax_entry_id')
        .eq('org_id', orgId).in('stripe_refund_id', c).order('stripe_refund_id').range(a, b)),
  ]);
  for (const r of campRows) for (const id of [r.fees_entry_id, r.fee_entry_id, r.tax_entry_id]) push(pay, r.online_payment_id, id);
  // The card-fee cost line is the payment's `processing_cost_entry_id` (mig 530), pushed once just below.
  for (const p of payments) { push(pay, p.id, p.processing_cost_entry_id); push(pay, p.id, p.stripe_extra_entry_id); }
  // Stage 3: a dispute's fee and a family-paid fee taken back with the payment leave with the dispute's withdrawal.
  const fees: Record<string, string[]> = {};
  for (const p of payments) { push(fees, p.id, p.dispute_fee_entry_id); push(fees, p.id, p.reversal_fee_entry_id); }
  const standalone: Record<string, string[]> = {};
  const unbooked: Record<string, string> = {};
  for (const r of standaloneRows) {
    push(standalone, r.stripe_txn_id, r.entry_id);
    if (!r.entry_id && r.unmatched_reason) unbooked[r.stripe_txn_id] = r.unmatched_reason;
  }
  const refunds: Record<string, string[]> = {};
  for (const r of refundRows) { push(refunds, r.stripe_refund_id, r.refund_entry_id); push(refunds, r.stripe_refund_id, r.processing_cost_entry_id); }
  for (const r of sponsorRefundRows) { push(refunds, r.stripe_refund_id, r.income_entry_id); push(refunds, r.stripe_refund_id, r.tax_entry_id); push(refunds, r.stripe_refund_id, r.fee_refund_entry_id); }
  for (const r of eventRefundRows) for (const id of [r.tickets_entry_id, r.fee_entry_id, r.tax_entry_id, r.cost_entry_id]) push(refunds, r.stripe_refund_id, id);
  for (const r of campRefundRows) for (const id of [r.fees_entry_id, r.fee_entry_id, r.tax_entry_id, r.cost_entry_id]) push(refunds, r.stripe_refund_id, id);
  const reversals: Record<string, string[]> = {};
  for (const e of teamReturned) push(reversals, e.source_entity_id, e.id);
  for (const e of leagueReturned) { const op = regOf.get(e.source_entity_id); if (op) push(reversals, op, e.id); }
  const eventTaken = new Map(eventRows.filter(r => r.reversal_entry_ids?.length).map(r => [r.online_payment_id, r.reversal_entry_ids as string[]] as const));
  for (const [op, ids] of eventTaken) for (const id of ids) push(reversals, op, id);
  const campTaken = new Map(campRows.filter(r => r.reversal_entry_ids?.length).map(r => [r.online_payment_id, r.reversal_entry_ids as string[]] as const));
  for (const [op, ids] of campTaken) for (const id of ids) push(reversals, op, id);
  // A won dispute puts back every line (the fees and the tax), though the dispute's own record names only the first.
  const campWon = new Map(campRows.filter(r => r.won_entry_ids?.length).map(r => [r.online_payment_id, r.won_entry_ids as string[]] as const));
  const disputes: Record<string, DisputeFacts> = {};
  for (const d of disputeRows) {
    // An event's lost dispute names only its tickets line on the dispute; its tax line is on the payment (B9).
    const lost = [...new Set([d.taken_back?.entryId, ...(d.taken_back?.children ?? []).map(c => c.entryId), ...(eventTaken.get(d.online_payment_id) ?? []), ...(campTaken.get(d.online_payment_id) ?? [])]
      .filter((x): x is string => !!x))];
    const won = [...new Set([...(d.won_back?.back ?? []).map(b => b.entryId), ...(campWon.get(d.online_payment_id) ?? [])].filter((x): x is string => !!x))];
    disputes[d.stripe_dispute_id] = { amountCents: toCents(d.amount), feeCents: toCents(d.stripe_fee), lostEntryIds: lost, wonEntryIds: won };
  }
  return { payments: pay, refunds, reversals, disputes, fees, standalone, unbooked };
}

/** Our rows behind every source a payout names, already named (who, what) for the screen. */
async function ourIndex(orgId: string, bts: readonly BtIn[], withEntries = false): Promise<OurIndex> {
  const ids = new Set<string>();
  for (const b of bts) { if (b.sourceId) ids.add(b.sourceId); if (b.sourceCharge) ids.add(b.sourceCharge); }
  const all = [...ids];
  const charges = all.filter(i => i.startsWith('ch_') || i.startsWith('py_'));
  const refundIds = all.filter(i => i.startsWith('re_') || i.startsWith('pyr_'));
  const disputeIds = all.filter(i => i.startsWith('du_') || i.startsWith('dp_'));
  // A stand-alone Stripe fee has no source, so a payout of nothing else still needs the bank check's read of it.
  const standaloneTxnIds = bts.filter(b => b.type === 'stripe_fee' && !b.sourceId).map(b => b.id);
  if (!all.length && !(withEntries && standaloneTxnIds.length)) {
    const none = { payments: [], refunds: {}, disputes: {} };
    return withEntries ? { ...none, entries: { payments: {}, refunds: {}, reversals: {}, disputes: {} } } : none;
  }

  const [refunds, disputes, sponsorRefunds] = await Promise.all([
    rowsWhereIn<{ stripe_refund_id: string; online_payment_id: string }>(refundIds, c =>
      supabaseAdmin.from('online_payment_refunds').select('stripe_refund_id, online_payment_id').eq('org_id', orgId).in('stripe_refund_id', c)),
    rowsWhereIn<{ stripe_dispute_id: string; online_payment_id: string }>(disputeIds, c =>
      supabaseAdmin.from('online_payment_disputes').select('stripe_dispute_id, online_payment_id').eq('org_id', orgId).in('stripe_dispute_id', c)),
    // A sponsor's refund lives in its own table (Board Ready Stage 6 Part 3b), never in `online_payment_refunds`.
    rowsWhereIn<{ stripe_refund_id: string; online_payment_id: string }>(refundIds, c =>
      supabaseAdmin.from('club_sponsor_deal_refunds').select('stripe_refund_id, online_payment_id').eq('org_id', orgId).in('stripe_refund_id', c)),
  ]);
  const refundMap: Record<string, string> = {};
  for (const r of refunds) refundMap[r.stripe_refund_id] = r.online_payment_id;
  for (const r of sponsorRefunds) refundMap[r.stripe_refund_id] = r.online_payment_id;
  const disputeMap: Record<string, string> = {};
  for (const d of disputes) disputeMap[d.stripe_dispute_id] = d.online_payment_id;

  const byIdWanted = [...new Set([...Object.values(refundMap), ...Object.values(disputeMap)])];
  const cols = `id, rail, receipt_no, stripe_charge_id, stripe_payment_intent_id, stripe_dispute_id, status, ${NAMEABLE_COLS}, ${ENTRY_COLS}`;
  type Row = NameableRow & PaymentRowForEntries & {
    receipt_no: number | null; stripe_charge_id: string | null; stripe_payment_intent_id: string | null; stripe_dispute_id: string | null;
  };
  const rows = new Map<string, Row>();
  const reads = await Promise.all([
    rowsWhereIn<Row>(charges, c => supabaseAdmin.from('online_payments').select(cols).eq('org_id', orgId).in('stripe_charge_id', c)),
    rowsWhereIn<Row>(disputeIds, c => supabaseAdmin.from('online_payments').select(cols).eq('org_id', orgId).in('stripe_dispute_id', c)),
    rowsWhereIn<Row>(byIdWanted, c => supabaseAdmin.from('online_payments').select(cols).eq('org_id', orgId).in('id', c)),
  ]);
  for (const r of reads.flat()) rows.set(r.id, r);
  const list = [...rows.values()];
  const names = await namePayments(orgId, list);

  const payments: OurPayment[] = list.map(r => {
    const n = names.get(r.id)!;
    return { id: r.id, chargeId: r.stripe_charge_id, paymentIntentId: r.stripe_payment_intent_id, disputeId: r.stripe_dispute_id, receiptNo: r.receipt_no, rail: r.rail, who: n.who, what: n.what };
  });
  const entries = withEntries ? await entryIndex(orgId, list, refundIds, disputeIds, standaloneTxnIds) : undefined;
  return { payments, refunds: refundMap, disputes: disputeMap, ...(entries ? { entries } : {}) };
}

/** The columns `entryIndex` reads off an `online_payments` row. */
const ENTRY_COLS = 'processing_cost_entry_id, stripe_extra_entry_id, dispute_fee_entry_id, reversal_fee_entry_id';

/**
 * THE BOOK LINES ONE PAYMENT WROTE (Online payments Stage 4, B4: the payment window's "In the books"). The bank check's index
 * (`entryIndex`, `PayoutEntryIndex` says where each line lives) asked by payment rather than by payout: the payment's own
 * lines, every refund's, a reversal's and a dispute's. One index, two askers, so the window and the bank check can never
 * disagree on which lines a payment holds. Ids only, in no order; a line voided since is still named here (the reader drops it).
 */
export async function paymentEntryIds(orgId: string, paymentId: string): Promise<string[]> {
  const { data: row, error } = await supabaseAdmin.from('online_payments')
    .select(`id, flow, rail, status, stripe_dispute_id, ${ENTRY_COLS}`).eq('org_id', orgId).eq('id', paymentId).maybeSingle();
  if (error) throw error;
  if (!row) return [];
  const p = row as PaymentRowForEntries & { stripe_dispute_id: string | null };
  const [refunds, sponsorRefunds, eventRefunds, campRefunds, disputes] = await Promise.all([
    supabaseAdmin.from('online_payment_refunds').select('stripe_refund_id').eq('org_id', orgId).eq('online_payment_id', paymentId),
    supabaseAdmin.from('club_sponsor_deal_refunds').select('stripe_refund_id').eq('org_id', orgId).eq('online_payment_id', paymentId),
    supabaseAdmin.from('club_event_refunds').select('stripe_refund_id').eq('org_id', orgId).eq('online_payment_id', paymentId),
    supabaseAdmin.from('club_camp_refund_parts').select('stripe_refund_id').eq('org_id', orgId).eq('online_payment_id', paymentId),
    supabaseAdmin.from('online_payment_disputes').select('stripe_dispute_id').eq('org_id', orgId).eq('online_payment_id', paymentId),
  ]);
  for (const r of [refunds, sponsorRefunds, eventRefunds, campRefunds, disputes]) if (r.error) throw r.error;
  const refundIds = [...refunds.data ?? [], ...sponsorRefunds.data ?? [], ...eventRefunds.data ?? [], ...campRefunds.data ?? []]
    .map(r => r.stripe_refund_id as string | null).filter((x): x is string => !!x);
  const disputeIds = [...new Set([...(disputes.data ?? []).map(d => d.stripe_dispute_id as string), ...(p.stripe_dispute_id ? [p.stripe_dispute_id] : [])])];
  const ix = await entryIndex(orgId, [p], refundIds, disputeIds, []);
  const ids = new Set<string>([...ix.payments[p.id] ?? [], ...ix.reversals[p.id] ?? [], ...ix.fees?.[p.id] ?? []]);
  for (const id of refundIds) for (const e of ix.refunds[id] ?? []) ids.add(e);
  for (const id of disputeIds) { const d = ix.disputes[id]; if (d) for (const e of [...d.lostEntryIds, ...d.wonEntryIds]) ids.add(e); }
  return [...ids];
}

/** Read a club's payouts that arrive between two club days (inclusive). Throws when Stripe doesn't answer. `withEntries`
 *  (the bank check, R2a) also names the club-book lines behind each payout line (`PayoutLine.entryIds`); that read holds
 *  only Stripe's half for a few minutes and reads OUR side fresh every time, since a book line can change within them. */
export interface ReadPayoutsArgs { orgId: string; accountId: string; livemode: boolean; from: string; to: string; withEntries?: boolean }

export async function readPayouts(args: ReadPayoutsArgs): Promise<PayoutsRead> {
  if (args.withEntries) return readWithEntries(args);
  const key = `${args.accountId}:${args.from}:${args.to}`;
  const now = Date.now();
  for (const [k, v] of held) if (now - v.at >= HOLD_MS) held.delete(k);
  const hit = held.get(key);
  if (hit) return hit.read;
  const running = inFlight.get(key);
  if (running) return running;
  const read = readFromStripe(args).finally(() => inFlight.delete(key));
  inFlight.set(key, read);
  const done = await read;
  held.set(key, { at: Date.now(), read: done });
  if (held.size > 200) held.delete(held.keys().next().value as string);
  return done;
}

/** What Stripe said, before our side is joined to it. */
interface StripeHalf {
  payouts: Stripe.Payout[]; inRange: Stripe.Payout[]; contents: Map<string, PayoutContents>; btsBy: Map<string, BtIn[]>;
}
const heldHalf = new Map<string, { at: number; half: StripeHalf }>();
const halfInFlight = new Map<string, Promise<StripeHalf>>();

/** The bank check's read: Stripe's half shared and held like the Payouts tab's, our book lines read fresh. */
async function readWithEntries(args: ReadPayoutsArgs): Promise<PayoutsRead> {
  const key = `${args.accountId}:${args.from}:${args.to}`;
  const now = Date.now();
  for (const [k, v] of heldHalf) if (now - v.at >= HOLD_MS) heldHalf.delete(k);
  let half = heldHalf.get(key)?.half;
  if (!half) {
    const running = halfInFlight.get(key) ?? readStripeHalf(args).finally(() => halfInFlight.delete(key));
    halfInFlight.set(key, running);
    half = await running;
    heldHalf.set(key, { at: Date.now(), half });
    if (heldHalf.size > 200) heldHalf.delete(heldHalf.keys().next().value as string);
  }
  return shapePayouts(args, half, await ourIndex(args.orgId, [...half.btsBy.values()].flat(), true));
}

async function readFromStripe(args: ReadPayoutsArgs): Promise<PayoutsRead> {
  const half = await readStripeHalf(args);
  return shapePayouts(args, half, await ourIndex(args.orgId, [...half.btsBy.values()].flat(), false));
}

async function readStripeHalf(args: ReadPayoutsArgs): Promise<StripeHalf> {
  // Arrival is what a bank statement shows: filtered by it, and trimmed to the chosen days below — except a payout still
  // on its way, which arrives after today and is the card's "is money coming?" (/review): kept whenever it was sent.
  const ahead = dayStart(args.to) + ON_ITS_WAY_DAYS * 86_400;
  const payouts = await listAll<Stripe.Payout>(after => listPayoutsPage(args.accountId, { gte: dayStart(args.from), lte: ahead }, after));
  const inRange = payouts.filter(p => {
    const day = new Date(p.arrival_date * 1000).toISOString().slice(0, 10);
    const onItsWay = p.status === 'pending' || p.status === 'in_transit';
    return day >= args.from && (day <= args.to || onItsWay);
  });

  const contents = new Map<string, PayoutContents>(inRange.map(p => [p.id, payoutContents({
    status: p.status, automatic: p.automatic, reconciliationStatus: (p as { reconciliation_status?: string }).reconciliation_status ?? null,
  })]));
  const listed = inRange.filter(p => contents.get(p.id) === 'listed');
  const btsBy = new Map<string, BtIn[]>();
  await inBatches(listed, async p => {
    const bts = await listAll<Stripe.BalanceTransaction>(after => listPayoutLinesPage(args.accountId, p.id, after));
    btsBy.set(p.id, bts.map(b => ({
      id: b.id, type: b.type, reportingCategory: b.reporting_category ?? null, net: b.net, created: b.created, ...sourceOf(b),
    })));
  });

  return { payouts, inRange, contents, btsBy };
}

function shapePayouts(args: ReadPayoutsArgs, half: StripeHalf, index: OurIndex): PayoutsRead {
  const { payouts, inRange, contents, btsBy } = half;
  const rows: PayoutRow[] = [...inRange]
    .sort((a, b) => b.created - a.created)
    .map(p => {
      const lines = mapPayoutLines(btsBy.get(p.id) ?? [], index);
      return {
        id: p.id,
        sent: new Date(p.created * 1000).toISOString(),
        arrives: p.arrival_date ? new Date(p.arrival_date * 1000).toISOString().slice(0, 10) : null,
        status: payoutStatus(p.status),
        failReason: payoutFailReason(p.failure_code),
        amount: p.amount / 100,
        contents: contents.get(p.id) ?? 'none',
        lines,
        counts: payoutCounts(lines),
        last4: last4Of(p.destination),
      };
    });
  return { from: args.from, to: args.to, testMode: !args.livemode, last4: rows[0]?.last4 ?? last4Of(payouts[0]?.destination), payouts: rows };
}

function last4Of(dest: Stripe.Payout['destination'] | undefined): string | null {
  return dest && typeof dest !== 'string' && 'last4' in dest ? (dest as { last4: string }).last4 : null;
}

/** Whether the club has connected payouts at some time (the Payouts tab's condition, words §7 question 6), while online
 *  payments are offered at all. A failed read hides the tab rather than failing Accounting. */
export async function clubHasPayouts(orgId: string): Promise<boolean> {
  if (!onlinePaymentsOn()) return false;
  const { data, error } = await supabaseAdmin.from('org_payment_accounts').select('org_id').eq('org_id', orgId).maybeSingle();
  return !error && !!data;
}
