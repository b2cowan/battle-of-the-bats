import 'server-only';
import { landCheckoutSession, type LandOutcome } from './online-payment-landing';

/**
 * BACK FROM STRIPE'S PAGE — the one answer to "is it paid?" for the "Confirming your payment" polls (Online payments, one
 * standard, Stage 5, C5). The team and house-league status routes check that the link owns the payment, then ask here.
 *
 * The answer is the RECORD, never the redirect: the payment is paid when it has landed. A bank debit clearing (or returned,
 * or reversed) answers "paid" too, so the page reloads and says so. If the webhook is late, after a few seconds this asks
 * Stripe's own API about the session (not the browser's word) and lands it the way the webhook would: idempotent, so the
 * two never double up.
 *
 * Two returns keep their own answer, on purpose: the events' return is a page, not a poll (it lands at once and reads its own
 * record, `club_event_payments`); the sponsor's poll counts `paid` only once it has LANDED and retries one that hasn't, at most
 * once a minute (owner walk 2026-11-24: a business shown the plain form again paid twice), and is card only.
 */

/** The payment statuses that read as "it went through" on the return. */
const PAID = new Set(['paid', 'partly_refunded', 'refunded', 'clearing', 'returned', 'reversed']);

/** How long the page waits on the webhook before asking Stripe itself. */
const ASK_STRIPE_AFTER_MS = 8_000;

/** The landing's answers that mean the money was taken (or is on its way). */
const LANDED = new Set<LandOutcome>(['landed', 'already', 'not_recorded', 'clearing', 'returned']);

/** The payment's record, as the status routes read it. */
export type ReturnedPayment = { status: string; updated_at: string; stripe_account_id: string };

export async function confirmReturnedPayment(op: ReturnedPayment, sessionId: string): Promise<'paid' | 'not_finished' | 'confirming'> {
  if (PAID.has(op.status)) return 'paid';
  if (op.status === 'expired') return 'not_finished';
  if (Date.now() - Date.parse(op.updated_at) > ASK_STRIPE_AFTER_MS) {
    const result = await landCheckoutSession(op.stripe_account_id, sessionId).catch((): LandOutcome => 'unknown');
    if (LANDED.has(result)) return 'paid';
  }
  return 'confirming';
}
