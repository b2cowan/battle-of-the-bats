import { NextResponse } from 'next/server';
import type Stripe from 'stripe';
import { markConnectEventFailed, markConnectEventProcessed, openConnectEvent } from '@/lib/connect-event-log';
import { withObservability, captureError } from '@/lib/observability';
import { stripeKeyIsLive } from '@/lib/stripe-mode';
import { connectWebhookSecret, constructConnectEvent } from '@/lib/stripe-connect';
import { applyCardDispute, applyRefundEvent, bookDisputeFee, expireCheckoutSession, landCheckoutSession, returnDebit, reverseDebit } from '@/lib/online-payment-landing';
import { paidPageNoRecordError, paidPageWithNoRecord } from '@/lib/paid-page-no-record';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * THE CONNECT PAYMENTS WEBHOOK (Club Tier Stage 12a) — v1 snapshot events on clubs' own connected accounts (checkout and
 * refunds), with its own signing secret (`STRIPE_CONNECT_WEBHOOK_SECRET`), never the billing webhook's. It is the source
 * of truth for "Paid": the receipt page never shows Paid on the redirect alone. The ACCOUNT's own changes arrive as v2
 * thin events on the account webhook (`/api/payments/connect-account-events`, plan §0d), not here.
 *
 * ⚠ Deliberately NOT behind the launch switch (`tests/unit/online-payments-guard.test.ts` names it the one exception):
 * money Stripe already took must land, and a refund already asked for must record, even if the switch goes off between.
 * Passes `proxy.ts` without a session (every `/api/*` outside `/api/admin` does).
 *
 * Each event is logged once (`stripe_connect_events`, through its one writer `lib/connect-event-log.ts`); a redelivery of a
 * processed event is acknowledged and skipped. Correctness does not rest on the log: every landing function is idempotent
 * under its own row locks, so a log line that fails to save opens an issue and never changes the answer to Stripe.
 */
export const POST = withObservability(async (req: Request) => {
  const secret = connectWebhookSecret();
  if (!secret) return NextResponse.json({ error: 'Not configured' }, { status: 503 });
  const rawBody = await req.text();
  const sig = req.headers.get('stripe-signature');
  if (!sig) return NextResponse.json({ error: 'No signature' }, { status: 400 });
  let event: Stripe.Event;
  try {
    event = constructConnectEvent(rawBody, sig, secret);
  } catch {
    return NextResponse.json({ error: 'Bad signature' }, { status: 400 });
  }
  const account = event.account ?? null;
  if (!account) return NextResponse.json({ received: true }); // not a connected-account event

  // A test event must never touch a live account's records, nor a live event a test environment's.
  const liveKey = stripeKeyIsLive();
  if (event.livemode !== liveKey) return NextResponse.json({ received: true });

  if ((await openConnectEvent(event, account)) === 'processed') return NextResponse.json({ received: true, duplicate: true });

  try {
    switch (event.type) {
      case 'checkout.session.completed':
      case 'checkout.session.async_payment_succeeded': {
        // A card lands here (paid). 12c: a bank debit's "completed" arrives unpaid and records it clearing; its
        // async_payment_succeeded lands it. The landing re-reads the session itself, so either order is one result.
        const session = event.data.object as Stripe.Checkout.Session;
        const outcome = await landCheckoutSession(account, session.id);
        // L3 (owner 2026-12-16): a page WE opened, completed, with no record of ours on this account, is reported to platform
        // staff, ids only, one error group per page. Still answered "received": a retry would only report it again. A club's own
        // pages (no id of ours) stay silent.
        const lost = outcome === 'unknown' ? paidPageWithNoRecord(session, account) : null;
        if (lost) {
          await captureError(paidPageNoRecordError(lost), {
            route: '/api/payments/connect-webhook', method: 'POST', severity: 'critical', marksRequestCaptured: false,
            title: 'A completed Stripe page we opened has no record',
            requestContext: { stripeEvent: event.id, sessionId: lost.sessionId, accountId: lost.accountId, onlinePaymentId: lost.onlinePaymentId, flow: lost.flow },
          });
        }
        break;
      }
      case 'checkout.session.async_payment_failed': {
        // 12c: the bank returned a debit before it settled: nothing taken, the family told.
        await returnDebit(account, (event.data.object as Stripe.Checkout.Session).id);
        break;
      }
      case 'charge.dispute.created':
      case 'charge.dispute.updated':
      case 'charge.dispute.closed':
      case 'charge.dispute.funds_withdrawn':
      case 'charge.dispute.funds_reinstated': {
        const dispute = event.data.object as Stripe.Dispute;
        // 12c Part 6, unchanged: a bank debit reversed by the bank after it cleared (it returns early for a card).
        if (event.type === 'charge.dispute.created') await reverseDebit(account, dispute);
        // 12d-1 Part 3: a card dispute, re-read from Stripe on every event (they state no order), written once per read
        // (it returns early for a bank debit).
        await applyCardDispute(account, dispute);
        // Stripe-owned pricing Stage 3 (ruling (b)): the fee Stripe attached to the dispute, either rail, booked once.
        await bookDisputeFee(account, dispute);
        break;
      }
      case 'checkout.session.expired': {
        await expireCheckoutSession((event.data.object as Stripe.Checkout.Session).id, account);
        break;
      }
      case 'refund.created':
      case 'refund.updated':
      case 'refund.failed': {
        await applyRefundEvent(account, event.data.object as Stripe.Refund);
        break;
      }
      default:
        break;
    }
  } catch (err) {
    await Promise.all([markConnectEventFailed(event.id, err), captureError(err, { route: '/api/payments/connect-webhook', method: 'POST' })]);
    return NextResponse.json({ error: 'Processing failed' }, { status: 500 }); // Stripe retries
  }
  await markConnectEventProcessed(event.id);
  return NextResponse.json({ received: true });
}, { route: '/api/payments/connect-webhook' });
