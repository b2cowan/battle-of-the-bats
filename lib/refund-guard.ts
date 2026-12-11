import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { blocksRefund } from './online-payment-dispute';
import { DISPUTE_WORDS } from './online-payment-words';

/**
 * THE QUESTIONS EVERY REFUND TO A CARD OR BANK ACCOUNT ASKS BEFORE IT OPENS (Online payments, one standard, Stage 0 B7; the
 * start of the one refund runner, plan C2). Tournaments, house league and club events all ask here, so a refund is never sent
 * on top of a payment the bank is disputing. The switch question is `onlinePaymentsOn()` (lib/online-payments-switch.ts).
 *
 * A dispute that is open (never an inquiry, which took nothing) means Stripe already took the money back: a refund on top would
 * pay twice. A failed read refuses, never lets a refund out (/review 2026-10-27).
 */

export class DisputeOpenError extends Error {}

/** Of these online payments, the ones a dispute is open on. */
export async function disputedPayments(onlinePaymentIds: readonly string[]): Promise<Set<string>> {
  const ids = [...new Set(onlinePaymentIds)];
  const out = new Set<string>();
  if (!ids.length) return out;
  const { data, error } = await supabaseAdmin.from('online_payment_disputes').select('online_payment_id, status').in('online_payment_id', ids);
  if (error) throw new Error(error.message);
  for (const d of (data ?? []) as Array<{ online_payment_id: string; status: string }>) {
    if (blocksRefund(d.status)) out.add(d.online_payment_id);
  }
  return out;
}

/** Throws `DisputeOpenError` with the shared words (a team's, or a family's) when a dispute is open on this payment. */
export async function refuseWhileDisputed(onlinePaymentId: string): Promise<void> {
  if (!(await disputedPayments([onlinePaymentId])).size) return;
  const { data } = await supabaseAdmin.from('online_payments').select('flow').eq('id', onlinePaymentId).maybeSingle();
  throw new DisputeOpenError(DISPUTE_WORDS.noRefund(data?.flow === 'tournament_team'));
}
