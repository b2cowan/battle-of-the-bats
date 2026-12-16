import 'server-only';
import type Stripe from 'stripe';
import { supabaseAdmin } from './supabase-admin';
import { expireCheckout, retrieveCheckoutState } from './stripe-connect';

/**
 * CLOSING STRIPE'S PAGE — the one close every pay path uses (Online payments, one standard, Stage 5, C4).
 *
 * Stripe answers a close with the page, expired; it refuses to close one that has just completed. Only a refusal needs the
 * page read back: complete = paid (or a bank debit now clearing); expired already = closed; anything else, or a read that
 * fails, = busy. Before Stage 5 the team and house-league routes answered "couldn't open" for a page that completed during
 * the close, and an event's Back button gave the spots up for one; the sponsor path already read it this way.
 *
 * Kept apart from lib/online-pay-pages.ts (which holds the page lives and the desk's closes, and uses this) because that
 * module imports the landing, and the landing imports the events' server: the events could not import it without a loop.
 * The page lives stay each path's (D20): 2 hours for a team or family, 32 minutes for an event, 24 hours for a sponsor.
 */
export type PageEnd = 'closed' | 'paid' | 'clearing' | 'busy';

type PageState = Pick<Stripe.Checkout.Session, 'status' | 'payment_status' | 'url'>;

/** A completed page: card paid, or a bank debit that finished Stripe's page and is clearing (unpaid until the bank settles). */
const completedAs = (s: PageState): 'paid' | 'clearing' => s.payment_status === 'unpaid' ? 'clearing' : 'paid';

/** Close one open page and say how it ended. Never throws; never calls a page closed on doubt. */
export async function closeOpenPage(accountId: string, sessionId: string): Promise<PageEnd> {
  if (await expireCheckout(accountId, sessionId)) return 'closed';
  const still = await retrieveCheckoutState(accountId, sessionId).catch(() => null);
  if (still?.status === 'expired') return 'closed';
  if (still?.status === 'complete') return completedAs(still);
  return 'busy';
}

/** The payment record of a page Stripe closed, marked expired (only while it is still open). */
export async function markPageExpired(onlinePaymentId: string): Promise<void> {
  const { error } = await supabaseAdmin.from('online_payments').update({ status: 'expired', updated_at: new Date().toISOString() })
    .eq('id', onlinePaymentId).eq('status', 'open');
  // Not thrown: the page is closed at Stripe, and the one-open index refuses a second page while the record still says open.
  if (error) console.error('[stripe-page-close] couldn’t mark a closed pay page expired:', onlinePaymentId, error.message);
}

/** The record's open page, as the pay routes read it before opening another. */
export type OpenPageRow = { id: string; stripe_account_id: string; stripe_checkout_session_id: string | null };

/**
 * The record's open page, settled before a new one may open (team, house league, sponsor): `{ reuse }` = the same page back,
 * when it is open and `reusable` (the caller's own test: young, same amount, same refund words…); 'paid' / 'clearing' = it
 * completed (before the close or during it), never a second payment; 'busy' = Stripe could not be read or would not close
 * it, so "try again", never closed on doubt; null = there is none, or it is now closed and recorded so, and a new one may open.
 */
export async function settleOpenPage(row: OpenPageRow, reusable: boolean): Promise<{ reuse: string } | Exclude<PageEnd, 'closed'> | null> {
  if (!row.stripe_checkout_session_id) return null;
  const session = await retrieveCheckoutState(row.stripe_account_id, row.stripe_checkout_session_id).catch(() => null);
  if (!session) return 'busy';
  if (session.status === 'complete') return completedAs(session);
  if (session.status === 'open') {
    if (reusable && session.url) return { reuse: session.url };
    const end = await closeOpenPage(row.stripe_account_id, row.stripe_checkout_session_id);
    if (end !== 'closed') return end;
  }
  await markPageExpired(row.id);
  return null;
}
