import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { fetchAllIn } from './supabase-paging';
import { onlinePaymentsOn } from './online-payments-switch';

/**
 * WHICH ONLINE PAYMENT WROTE THIS BOOK LINE (Online payments Stage 4, C2: the Ledger line's door back to the payment).
 *
 * The other direction of the bank check's index (`entryIndex` in lib/online-payouts.ts, `PayoutEntryIndex` in
 * lib/online-payouts-map.ts): there a payment names its lines; here a line names its payment. ⚠ The two read the SAME
 * columns — a writer that starts keeping a new line on a payment, a refund or a dispute row is added to both, or the
 * payment window's "In the books" and the Ledger line's "Online payment" disagree. Kept apart from lib/online-payouts.ts
 * so the Ledger's read never reaches the Stripe read.
 *
 * Not read here, by choice: a dispute's lost and won-back lines kept only in the dispute's JSON (the dispute's own window is
 * the door to them; an event's or a camp's taken-back lines, which the payment row also keeps, ARE read). A line voided since still
 * names its payment.
 *
 * Asked only while the payment window behind the door can open (online payments offered, the club's payouts connected —
 * the Payments tab's own condition), so the door is never a dead end (/review 2026-12-14). A failed read gives no doors
 * rather than failing the Ledger: the door is a convenience, the book is the record.
 */

/** The candidate lines: the sources an online payment writes under. A line typed in by hand is never asked. */
const ONLINE_SOURCES = new Set(['tournament_fee_receipt', 'league_registration', 'online_payment', 'sponsorship_deal', 'club_event', 'club_camp']);
export const mayBeOnline = (sourceModule: string | null): boolean => !!sourceModule && ONLINE_SOURCES.has(sourceModule);

export interface LineOnlinePayment { id: string; receiptNo: number | null }

type Pair = { entry: string | null; payment: string | null };

/** Each asked line that an online payment of this club wrote → that payment and its receipt number. */
export async function onlinePaymentsOfLines(orgId: string, entryIds: readonly string[]): Promise<Map<string, LineOnlinePayment>> {
  const out = new Map<string, LineOnlinePayment>();
  if (!entryIds.length || !onlinePaymentsOn()) return out;
  try {
    const { data: account, error } = await supabaseAdmin.from('org_payment_accounts').select('org_id').eq('org_id', orgId).maybeSingle();
    if (error || !account) return out;
    return await readPaymentsOfLines(orgId, [...new Set(entryIds)], out);
  } catch (e) {
    console.warn('[ledger] the online payment behind a line could not be read; the lines show without their door', e);
    return new Map();
  }
}

async function readPaymentsOfLines(orgId: string, ids: string[], out: Map<string, LineOnlinePayment>): Promise<Map<string, LineOnlinePayment>> {

  // One read per column that holds a line id, each `.in(col, ids)` — paged, a long book is thousands of lines.
  const by = <R extends Record<string, unknown>>(table: string, cols: readonly string[], payCol = 'online_payment_id') =>
    Promise.all(cols.map(col => fetchAllIn<R>(ids, (c, a, b) =>
      supabaseAdmin.from(table).select(`${payCol}, ${col}`).in(col, c).not(payCol, 'is', null).order(col).range(a, b))
      .then(rows => rows.map((r): Pair => ({ entry: (r[col] as string | null) ?? null, payment: (r[payCol] as string | null) ?? null })))))
      .then(parts => parts.flat());

  const reads = await Promise.all([
    // The payment's own cost lines (the card fee, Stripe's extras, a dispute's fee, a fee taken back with it).
    by('online_payments', ['processing_cost_entry_id', 'stripe_extra_entry_id', 'dispute_fee_entry_id', 'reversal_fee_entry_id'], 'id'),
    // The receipt lines, per program.
    by('tournament_team_payments', ['entry_id']),
    by('online_payment_items', ['entry_id']),
    by('club_sponsor_deal_payments', ['income_entry_id', 'tax_entry_id', 'fee_income_entry_id']),
    by('club_event_payments', ['tickets_entry_id', 'fee_entry_id', 'tax_entry_id']),
    // A club event's payment taken back (a bank return, a lost dispute) keeps those lines on the record (mig 584/597).
    fetchAllIn<{ online_payment_id: string | null; reversal_entry_ids: string[] | null }>(ids, (c, a, b) =>
      supabaseAdmin.from('club_event_payments').select('online_payment_id, reversal_entry_ids').overlaps('reversal_entry_ids', c)
        .not('online_payment_id', 'is', null).order('id').range(a, b))
      .then(rows => rows.flatMap(r => (r.reversal_entry_ids ?? []).map((entry): Pair => ({ entry, payment: r.online_payment_id })))),
    // A camp's payment (Board Ready Stage 7 Session 4, mig 668): its fees, passed-on fee and tax lines, the lines of one taken back
    // (a bank return, a lost dispute) and those of a lost dispute won again, which the payment row keeps.
    by('club_camp_payments', ['fees_entry_id', 'fee_entry_id', 'tax_entry_id']),
    ...(['reversal_entry_ids', 'won_entry_ids'] as const).map(col =>
      fetchAllIn<{ online_payment_id: string | null; reversal_entry_ids?: string[] | null; won_entry_ids?: string[] | null }>(ids, (c, a, b) =>
        supabaseAdmin.from('club_camp_payments').select(`online_payment_id, ${col}`).overlaps(col, c)
          .not('online_payment_id', 'is', null).order('id').range(a, b))
        .then(rows => rows.flatMap(r => (r[col] ?? []).map((entry): Pair => ({ entry, payment: r.online_payment_id }))))),
    leagueReturnedLines(ids),
    // The refunds' lines.
    by('online_payment_refunds', ['refund_entry_id', 'processing_cost_entry_id']),
    by('club_sponsor_deal_refunds', ['income_entry_id', 'tax_entry_id', 'fee_refund_entry_id']),
    by('club_event_refunds', ['tickets_entry_id', 'fee_entry_id', 'tax_entry_id', 'cost_entry_id']),
    by('club_camp_refund_parts', ['fees_entry_id', 'fee_entry_id', 'tax_entry_id', 'cost_entry_id']),
    // A team's debit returned by the bank: its line names the payment itself (migrations 387/388 keep no id elsewhere).
    fetchAllIn<{ id: string; source_entity_id: string | null }>(ids, (c, a, b) =>
      supabaseAdmin.from('accounting_entries').select('id, source_entity_id').in('id', c).eq('source_module', 'online_payment')
        // dot-join-ok: a query pattern matching the bank-return line's stored description, not words shown to anyone
        .like('description', 'Returned by the bank · %').order('id').range(a, b))
      .then(rows => rows.map((r): Pair => ({ entry: r.id, payment: r.source_entity_id }))),
  ]);

  const asked = new Set(ids);
  const paymentOf = new Map<string, string>();
  for (const p of reads.flat()) if (p.entry && p.payment && asked.has(p.entry) && !paymentOf.has(p.entry)) paymentOf.set(p.entry, p.payment);
  if (!paymentOf.size) return out;

  // This club's payments only, with their receipt numbers.
  const pays = await fetchAllIn<{ id: string; receipt_no: number | null }>([...new Set(paymentOf.values())], (c, a, b) =>
    supabaseAdmin.from('online_payments').select('id, receipt_no').eq('org_id', orgId).in('id', c).order('id').range(a, b));
  const receipt = new Map(pays.map(p => [p.id, p.receipt_no] as const));
  for (const [entry, payment] of paymentOf) {
    if (receipt.has(payment)) out.set(entry, { id: payment, receiptNo: receipt.get(payment) ?? null });
  }
  return out;
}

/** A child's debit the bank reversed after it landed: the child's `registration_returned` line is keyed by the registration
 *  alone, so it is tied to a payment only when exactly ONE reversed bank-debit payment carried that registration — the
 *  bank check's own rule (`entryIndex`); a child paid twice and returned twice is left without a door. */
async function leagueReturnedLines(ids: string[]): Promise<Pair[]> {
  const lines = await fetchAllIn<{ id: string; source_entity_id: string | null }>(ids, (c, a, b) =>
    supabaseAdmin.from('accounting_entries').select('id, source_entity_id').in('id', c).eq('source_module', 'league_registration')
      .eq('category', 'registration_returned').order('id').range(a, b));
  const regs = [...new Set(lines.map(l => l.source_entity_id).filter((v): v is string => !!v))];
  if (!regs.length) return [];
  const items = await fetchAllIn<{ registration_id: string; online_payment_id: string }>(regs, (c, a, b) =>
    supabaseAdmin.from('online_payment_items').select('registration_id, online_payment_id').in('registration_id', c)
      .not('entry_id', 'is', null).order('id').range(a, b));
  const reversed = new Set((await fetchAllIn<{ id: string }>([...new Set(items.map(i => i.online_payment_id))], (c, a, b) =>
    supabaseAdmin.from('online_payments').select('id').in('id', c).eq('status', 'reversed').eq('rail', 'bank_debit')
      .eq('flow', 'league_signup').order('id').range(a, b))).map(p => p.id));
  const of = new Map<string, Set<string>>();
  for (const i of items) if (reversed.has(i.online_payment_id)) of.set(i.registration_id, (of.get(i.registration_id) ?? new Set()).add(i.online_payment_id));
  return lines.flatMap(l => {
    const ops = l.source_entity_id ? of.get(l.source_entity_id) : undefined;
    return ops?.size === 1 ? [{ entry: l.id, payment: [...ops][0] }] : [];
  });
}
