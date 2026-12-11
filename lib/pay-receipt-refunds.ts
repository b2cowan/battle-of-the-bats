import 'server-only';
import { supabaseAdmin } from './supabase-admin';

/** One refund Stripe finished, as the payer's receipt says it: the money back (the fee included when it went back) and
 *  Stripe's own day. */
export type ReceiptRefund = { cents: number; at: string };

/**
 * Online payments, one standard — Stage 0, B11: each payment's refunds that reached the card or bank account, oldest first,
 * for the team's and the family's own pay page. Read from the refund rows themselves, so a part refund is seen (the pages
 * looked only at a payment refunded in full) and its day is the refund's own (the tournament page took the payment row's
 * last change). Only a refund Stripe finished is said ("Refunded"); one still on its way is not yet the payer's money. Never throws.
 */
export async function receiptRefunds(paymentIds: readonly string[]): Promise<Map<string, ReceiptRefund[]>> {
  const out = new Map<string, ReceiptRefund[]>();
  if (!paymentIds.length) return out;
  const { data, error } = await supabaseAdmin.from('online_payment_refunds')
    .select('online_payment_id, amount, succeeded_at')
    .in('online_payment_id', [...paymentIds]).eq('status', 'succeeded').not('succeeded_at', 'is', null)
    .order('succeeded_at', { ascending: true });
  // A failed read leaves the receipts as they were (no refund lines) rather than breaking the payer's page (/review).
  if (error) { console.error('[pay-receipt-refunds] could not read the refunds:', error.message); return out; }
  for (const r of (data ?? []) as Array<{ online_payment_id: string; amount: number | string; succeeded_at: string }>) {
    const list = out.get(r.online_payment_id) ?? [];
    list.push({ cents: Math.round(Number(r.amount) * 100), at: r.succeeded_at });
    out.set(r.online_payment_id, list);
  }
  return out;
}
