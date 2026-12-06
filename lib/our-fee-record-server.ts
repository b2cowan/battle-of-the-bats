import 'server-only';
/**
 * OUR FEE RECORD — the server's reads and its one safety net (Club Stage 12 ruling 12; mig 604; plan OUR_FEE_RECORD_PLAN.md).
 * The record is written by the DATABASE in the transaction that stamps a payment paid, so nothing here writes a fee. This file:
 *   · reads the two tables for the owner's page and its export;
 *   · `checkFeeRecordAfterLanding` — after any landing, confirms the record exists and says so loudly when it does not (the
 *     landing itself is never refused for it, Q3): one email to the owner's inbox per payment, once;
 *   · `compareWithStripe` — the report-only comparison with Stripe's application-fee list, matched on the charge id (M5/M7).
 */
import { supabaseAdmin } from './supabase-admin';
import { stripe } from './stripe';
import { stripeKeyIsLive } from './stripe-mode';
import { captureError } from './observability/capture';
import { ADMIN_EMAIL, SITE_URL, escapeHtml, sendEmail } from './email';
import type { FeeCreditRow, FeeRecordRow } from './our-fee-record';

const RECORD_COLUMNS = 'id, online_payment_id, org_id, source, livemode, charge_day, debit_started_at, paid_at, currency, fee_cents, country, region_code, '
  + 'tax_position, tax_kind, rate_bps, tax_cents, net_cents, needs_review, review_reason, resolved_at, resolved_country, resolved_region, '
  + 'resolved_tax_kind, resolved_rate_bps, resolved_tax_cents, resolved_net_cents, stripe_charge_id';
const CREDIT_COLUMNS = 'id, fee_record_id, online_payment_id, org_id, livemode, credited_day, fee_cents, tax_cents, net_cents, told_at, stripe_charge_id, stripe_fee_refund_id';
const PAGE = 1000;

async function readAll<T>(table: string, columns: string, order: string, from: string, to: string, dayColumn: string): Promise<T[]> {
  const out: T[] = [];
  for (let offset = 0; ; offset += PAGE) {
    const { data, error } = await supabaseAdmin.from(table).select(columns)
      .gte(dayColumn, from).lt(dayColumn, to).order(order, { ascending: true }).order('id', { ascending: true }).range(offset, offset + PAGE - 1);
    if (error) throw new Error(error.message);
    out.push(...((data ?? []) as unknown as T[]));
    if (!data || data.length < PAGE) return out;
  }
}

/** Every fee and every credit of a Toronto calendar year (the return's year). Fees are kept by the day of the charge. */
export async function readFeeYear(year: number): Promise<{ records: FeeRecordRow[]; credits: FeeCreditRow[] }> {
  const from = `${year}-01-01`; const to = `${year + 1}-01-01`;
  const [records, credits] = await Promise.all([
    readAll<FeeRecordRow>('online_payment_fee_records', RECORD_COLUMNS, 'charge_day', from, to, 'charge_day'),
    readAll<FeeCreditRow>('online_payment_fee_credit_records', CREDIT_COLUMNS, 'credited_day', from, to, 'credited_day'),
  ]);
  // A credit given this year may belong to a fee of an earlier year: its place comes from that fee's record.
  const known = new Set(records.map(r => r.id));
  const missing = [...new Set(credits.map(c => c.fee_record_id).filter(id => !known.has(id)))];
  if (missing.length) {
    // In chunks (a long list of ids would overrun the request line). Kept apart from the year's own fees: they are other years' fees,
    // only named so a credit has its place and its fee's review state.
    for (let i = 0; i < missing.length; i += 100) {
      const { data, error } = await supabaseAdmin.from('online_payment_fee_records').select(RECORD_COLUMNS).in('id', missing.slice(i, i + 100));
      if (error) throw new Error(error.message);
      for (const r of (data ?? []) as unknown as FeeRecordRow[]) records.push(r);
    }
  }
  return { records, credits };
}

export interface MissingRow { online_payment_id: string; org_id: string; flow: string; status: string; paid_at: string }

/** The safety count: live paid payments that took a fee and have no record. Must be empty. */
export async function readMissingFeeRecords(): Promise<MissingRow[]> {
  const { data, error } = await supabaseAdmin.rpc('online_payment_fee_records_missing');
  if (error) throw new Error(error.message);
  return (data ?? []) as MissingRow[];
}

export interface LateRefundGap { id: string; online_payment_id: string; refunded_on: string | null; fee_return_error: string | null; fee_returned_cents: number | null }

/**
 * Late club-event refunds Stripe finished whose fee return has no credit record: either the return was never recorded
 * (`fee_returned_cents` empty) or it was recorded and the credit was not written (no fee record, a fault). Must be empty.
 */
export async function readLateRefundsWithoutCredit(): Promise<LateRefundGap[]> {
  const { data, error } = await supabaseAdmin.from('club_event_refunds')
    .select('id, online_payment_id, refunded_on, fee_return_error, fee_returned_cents')
    .eq('reason', 'late_payment').eq('status', 'succeeded').eq('livemode', true).order('refunded_on', { ascending: true }).limit(1000);
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as LateRefundGap[];
  const returned = rows.filter(r => (r.fee_returned_cents ?? 0) > 0).map(r => r.id);
  const credited = new Set<string>();
  if (returned.length) {
    const { data: cr, error: crError } = await supabaseAdmin.from('online_payment_fee_credit_records').select('source_refund_id').in('source_refund_id', returned);
    if (crError) throw new Error(crError.message);
    for (const c of (cr ?? []) as Array<{ source_refund_id: string }>) credited.add(c.source_refund_id);
  }
  return rows.filter(r => r.fee_returned_cents == null || (r.fee_returned_cents > 0 && !credited.has(r.id)))
    .map(r => ({ id: r.id, online_payment_id: r.online_payment_id, refunded_on: r.refunded_on, fee_return_error: r.fee_return_error, fee_returned_cents: r.fee_returned_cents }));
}

/**
 * After a landing: the record must be there, and must not be waiting for review. Never throws, never refuses anything (Q3: the
 * money is already taken). A live payment only is emailed (a test payment is a dev walk), once per payment.
 */
export async function checkFeeRecordAfterLanding(stripeAccountId: string, sessionId: string): Promise<void> {
  try {
    const { data: op } = await supabaseAdmin.from('online_payments')
      .select('id, org_id, flow, status, livemode, application_fee_amount, stripe_account_id')
      .eq('stripe_checkout_session_id', sessionId).maybeSingle();
    if (!op || op.stripe_account_id !== stripeAccountId) return;
    if (!['paid', 'partly_refunded', 'refunded', 'reversed'].includes(op.status as string)) return;
    if (!(Number(op.application_fee_amount) > 0)) return;
    const { data: rec } = await supabaseAdmin.from('online_payment_fee_records')
      .select('id, needs_review, review_reason, resolved_at').eq('online_payment_id', op.id as string).maybeSingle();
    const problem = !rec ? 'no_record' : (rec.needs_review && !rec.resolved_at ? `needs_review:${rec.review_reason}` : null);
    if (!problem) return;
    void captureError(new Error(`Our fee record: ${problem} for online payment ${op.id}`), { route: 'our-fee-record' });
    if (!op.livemode) return;
    const what = !rec ? 'has NO fee record' : `has a fee record that needs review (${rec.review_reason})`;
    await sendEmail(ADMIN_EMAIL, 'A fee record needs your look',
      `<p>An online payment ${escapeHtml(what)}. The payment itself went through; the fee's tax is not worked out until this is resolved.</p>`
        + `<ul><li>Payment: ${escapeHtml(String(op.id))}</li><li>Kind: ${escapeHtml(String(op.flow))}</li></ul>`
        + `<p><a href="${SITE_URL}/platform-admin/online-payments/fees">Our fee record</a></p>`,
      { kind: 'tax_record_alert', orgId: null, idempotencyKey: `fee-record-alert:${op.id}`, timeoutMs: 8_000 },
    ).catch(mailError => console.error('[our-fee-record] the alert could not be sent:', mailError));
  } catch (error) {
    void captureError(error, { route: 'our-fee-record' });
  }
}

export interface StripeDifference {
  kind: 'not_in_our_record' | 'not_at_stripe' | 'amount_differs' | 'return_differs';
  chargeId: string;
  stripeFeeId: string | null;
  ours: number | null;
  stripe: number | null;
}

/**
 * Report-only: Stripe's application-fee list for the year against our records and credits, matched on the CHARGE id. A fee at
 * Stripe with no row of ours, a row of ours with no fee at Stripe, a different amount, or a different amount returned, each named.
 * It reads in the key's own mode, so a live key compares live rows only. A returned bank debit never has a row of ours; it should
 * show a fee that Stripe created while it was pending and returned whole: those pairs are counted apart, not named as differences.
 */
export async function compareWithStripe(year: number, records: readonly FeeRecordRow[], credits: readonly FeeCreditRow[]):
  Promise<{ mode: 'live' | 'test'; checked: number; returnedPairs: number; differences: StripeDifference[]; capped: boolean }> {
  const live = stripeKeyIsLive();
  const start = Math.floor(Date.UTC(year, 0, 1, 5) / 1000);
  const end = Math.floor(Date.UTC(year + 1, 0, 1, 5) / 1000);
  const ours = new Map<string, FeeRecordRow>();
  for (const r of records) if (r.livemode === live && r.stripe_charge_id && r.charge_day.startsWith(String(year))) ours.set(r.stripe_charge_id, r);
  const returned = new Map<string, number>();
  for (const c of credits) if (c.livemode === live && c.stripe_charge_id) returned.set(c.stripe_charge_id, (returned.get(c.stripe_charge_id) ?? 0) + c.fee_cents);
  const differences: StripeDifference[] = [];
  const seen = new Set<string>();
  let checked = 0;
  let returnedPairs = 0;
  let capped = false;
  for await (const fee of stripe.applicationFees.list({ created: { gte: start, lt: end }, limit: 100 })) {
    if (checked >= 10_000) { capped = true; break; }
    checked += 1;
    const chargeId = typeof fee.charge === 'string' ? fee.charge : fee.charge?.id;
    if (!chargeId) continue;
    seen.add(chargeId);
    const rec = ours.get(chargeId);
    // A bank debit that failed before it cleared: Stripe may have created our fee while it was pending and then returned it all. We
    // never recorded it (no money landed, Q1 ruled A), so a fee fully returned with no row of ours is expected, not a difference.
    if (!rec && fee.amount_refunded === fee.amount) { returnedPairs += 1; continue; }
    if (!rec) { differences.push({ kind: 'not_in_our_record', chargeId, stripeFeeId: fee.id, ours: null, stripe: fee.amount }); continue; }
    if (rec.fee_cents !== fee.amount) differences.push({ kind: 'amount_differs', chargeId, stripeFeeId: fee.id, ours: rec.fee_cents, stripe: fee.amount });
    const ourReturn = returned.get(chargeId) ?? 0;
    if (ourReturn !== fee.amount_refunded) differences.push({ kind: 'return_differs', chargeId, stripeFeeId: fee.id, ours: ourReturn, stripe: fee.amount_refunded });
  }
  if (!capped) {
    for (const [chargeId, rec] of ours) if (!seen.has(chargeId)) differences.push({ kind: 'not_at_stripe', chargeId, stripeFeeId: null, ours: rec.fee_cents, stripe: null });
  }
  return { mode: live ? 'live' : 'test', checked, returnedPairs, differences, capped };
}

