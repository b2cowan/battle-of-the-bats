import 'server-only';
import type Stripe from 'stripe';
import { getStripe } from './stripe';
import type { StripeProfile } from './online-payment-profile';

/**
 * Every Stripe Connect call online payments make (Club Tier Stage 12). One module, so no route talks to Stripe directly
 * and the account shape ruled on 2026-10-25 (plan §0c, §0d) lives in one place.
 *
 * The account (ruled 2026-07-28 + 2026-10-25), on Stripe's Accounts v2 (owner 2026-10-25, plan §0d — Stripe refuses v1
 * account creation for new platforms, and the "Accounts v1 support" toggle stays OFF):
 *   - the club's OWN connected account, a merchant; charges are DIRECT charges on it, so FieldLogicHQ never holds the
 *     money;
 *   - the Express Dashboard for the club (`dashboard: 'express'`), Stripe collecting what it needs (derived on v2:
 *     `requirements_collector` comes back `stripe`);
 *   - Stripe covers losses (`losses_collector: 'stripe'`) — with the Express Dashboard that is a public preview, so the
 *     account is CREATED on the preview API version below;
 *   - Stripe charges the CLUB its own fees (`fees_collector: 'stripe'`, Stripe-owned pricing — owner R3 + rate design A,
 *     2026-11-17, plan STRIPE_OWNED_PRICING_PLAN.md): Stripe takes its processing fee and its extras (a foreign card, a
 *     dispute) from the club's balance, and the application fee is only FieldLogicHQ's margin (`onlineFee()`). The
 *     setting is immutable per account; an account made under the old `'application'` setting (dev only) opens no new
 *     payment and is replaced, never reused, when the club sets up payouts again (owner 2026-11-18). The setting is
 *     recorded on the club's row (`org_payment_accounts.fees_collector`) as `CLUB_ACCOUNT_FEES_COLLECTOR`.
 * ⚠ The preview version is for account creation ONLY. Every other call stays on the repo's pinned version
 * (`lib/stripe.ts`): the two disagree on the onboarding link's body (probe 2026-10-25, plan §0d).
 */
export const CONNECT_ACCOUNT_API_VERSION = '2026-09-30.preview';

/** What a v2 account read includes: the rule reads the merchant capability, the country and the requirements. */
const ACCOUNT_INCLUDE: Stripe.V2.Core.AccountRetrieveParams['include'] = ['configuration.merchant', 'identity', 'requirements'];

/** The connected account to act on, as Stripe's request option. */
function on(accountId: string): Stripe.RequestOptions {
  return { stripeAccount: accountId };
}

/** The fee setting every club account is created with, as the club's row records it. */
export const CLUB_ACCOUNT_FEES_COLLECTOR = 'stripe' as const;

/**
 * The idempotency key of a club's account creation: one per org. `stripe-fees` names the setting: the dev accounts made
 * under the old setting used `club-account:<org>`, and Stripe can keep a key past a day — re-creating under that key could
 * hand back the old account (or refuse the changed body). A new setting gets a new key.
 */
export function clubAccountIdempotencyKey(orgId: string): string {
  return `club-account:stripe-fees:${orgId}`;
}

export async function createClubAccount(args: {
  orgId: string;
  email: string | null;
  businessName: string;
}): Promise<Stripe.V2.Core.Account> {
  return getStripe().v2.core.accounts.create(
    {
      contact_email: args.email ?? undefined,
      display_name: args.businessName,
      identity: { country: 'ca' },
      dashboard: 'express',
      defaults: {
        currency: 'cad',
        responsibilities: { fees_collector: 'stripe', losses_collector: 'stripe' },
      },
      // 12c: bank debit (Canadian pre-authorized debit) beside the card; the pay block offers it once Stripe turns it on.
      configuration: { merchant: { capabilities: { card_payments: { requested: true }, acss_debit_payments: { requested: true } } } },
      metadata: { org_id: args.orgId },
    },
    { apiVersion: CONNECT_ACCOUNT_API_VERSION, idempotencyKey: clubAccountIdempotencyKey(args.orgId) },
  );
}

/**
 * Hand Stripe's sign-up what it would otherwise ask the club (`lib/online-payment-profile.ts`), before the first onboarding
 * link. A SEPARATE call from the creation, on purpose (/review 2026-10-25): the creation keeps one fixed body under its
 * idempotency key, so a retried Set up payouts never meets a body that changed with the club's site; and nothing here can
 * block setting up payouts. A website Stripe refuses is tried again as the description alone; any other failure leaves the
 * question to Stripe's form, as before this existed.
 */
export async function prefillClubProfile(accountId: string, profile: StripeProfile): Promise<void> {
  // Stripe's rule: the website when there is one, the description only when there is not.
  const send = (p: { business_url?: string; product_description?: string }) => getStripe().v2.core.accounts.update(accountId, { defaults: { profile: p } });
  try {
    await send(profile.businessUrl ? { business_url: profile.businessUrl } : { product_description: profile.productDescription });
  } catch (first) {
    console.warn('[stripe-connect] Stripe refused the filled-in profile:', (first as Error).message);
    if (!profile.businessUrl) return;
    try {
      await send({ product_description: profile.productDescription });
    } catch (second) {
      console.warn('[stripe-connect] Stripe refused the description too; the club answers in Stripe:', (second as Error).message);
    }
  }
}

/**
 * Stripe's own onboarding, single use; the return URL never says whether it finished, so the caller re-reads. Collects
 * what Stripe will eventually need as well as what is due now, so the club fills the form once.
 */
export async function onboardingLink(accountId: string, refreshUrl: string, returnUrl: string): Promise<string> {
  const link = await getStripe().v2.core.accountLinks.create({
    account: accountId,
    use_case: {
      type: 'account_onboarding',
      account_onboarding: {
        configurations: ['merchant'],
        refresh_url: refreshUrl,
        return_url: returnUrl,
        collection_options: { fields: 'eventually_due' },
      },
    },
  });
  return link.url;
}

/**
 * 12c: ask Stripe to turn bank debit on for an account that has card payments (an account made before 12c). On the pinned
 * version (sandbox probe 2026-10-26: accepted, and the capability then reads "pending").
 */
export async function requestBankDebit(accountId: string): Promise<void> {
  await getStripe().v2.core.accounts.update(
    accountId,
    { configuration: { merchant: { capabilities: { acss_debit_payments: { requested: true } } } } },
    { idempotencyKey: `bank-debit:${accountId}` },
  );
}

export async function retrieveAccount(accountId: string): Promise<Stripe.V2.Core.Account> {
  return getStripe().v2.core.accounts.retrieve(accountId, { include: ACCOUNT_INCLUDE });
}

/** "Open Stripe": a single-use sign-in to the club's Express Dashboard. */
export async function dashboardLink(accountId: string): Promise<string> {
  const link = await getStripe().accounts.createLoginLink(accountId);
  return link.url;
}

/**
 * A Checkout Session on the club's account (a direct charge). No saved cards (A3) — no customer is created and nothing is
 * set up for later use. `receipt_email` is never set: our receipt is the only one (Stripe sends its own whenever that field
 * is set). 12c: `rail` 'bank_debit' opens a Canadian pre-authorized debit (`acss_debit`) instead of the card: one-off
 * ("sporadic") on a personal account, verified by the family signing in to their bank only (owner §0k 3 — no micro-deposit
 * wait), the agreement shown and accepted on Stripe's own page. The rail is one per session: its fee differs.
 */
export async function createCheckout(args: {
  accountId: string;
  currency: 'cad';
  rail?: 'card' | 'bank_debit';
  lines: { name: string; amountCents: number }[];
  applicationFeeCents: number;
  payerEmail: string | null;
  successUrl: string;
  cancelUrl: string;
  description: string;
  metadata: Record<string, string>;
  idempotencyKey: string;
  /** When the page closes (Unix seconds; Stripe takes 30 minutes to 24 hours). Absent: Stripe's own 24 hours — a sponsor's
   *  page only, since tournaments and house league pass 2 hours (Online payments Stage 0, owner ruling A7,
   *  `payPageExpiresAt`) and paid club events 32 minutes (their spots are held 36, Part 4 ruling 7). */
  expiresAt?: number;
}): Promise<Stripe.Checkout.Session> {
  return getStripe().checkout.sessions.create(
    {
      mode: 'payment',
      payment_method_types: [args.rail === 'bank_debit' ? 'acss_debit' : 'card'],
      ...(args.rail === 'bank_debit' ? {
        payment_method_options: {
          acss_debit: {
            mandate_options: { payment_schedule: 'sporadic', transaction_type: 'personal' },
            verification_method: 'instant',
          },
        },
      } : {}),
      line_items: args.lines.map((l) => ({
        quantity: 1,
        price_data: { currency: args.currency, unit_amount: l.amountCents, product_data: { name: l.name } },
      })),
      customer_email: args.payerEmail ?? undefined,
      customer_creation: 'if_required',
      payment_intent_data: {
        application_fee_amount: args.applicationFeeCents,
        description: args.description,
        metadata: args.metadata,
      },
      metadata: args.metadata,
      success_url: args.successUrl,
      cancel_url: args.cancelUrl,
      ...(args.expiresAt ? { expires_at: args.expiresAt } : {}),
    },
    { ...on(args.accountId), idempotencyKey: args.idempotencyKey },
  );
}

export async function retrieveCheckout(accountId: string, sessionId: string): Promise<Stripe.Checkout.Session> {
  return getStripe().checkout.sessions.retrieve(
    sessionId,
    // Stripe-owned pricing Stage 3: the charge's balance transaction carries Stripe's own fee (its `stripe_fee` detail).
    // Three levels, within Stripe's four; it may be null for about a second after the payment succeeds.
    { expand: ['payment_intent.latest_charge.balance_transaction', 'payment_intent.payment_method'] },
    on(accountId),
  );
}

/** A charge on the club's account with its balance transaction (Stage 3's catch-up of Stripe's fee). Read only. */
export async function retrieveChargeWithFee(accountId: string, chargeId: string): Promise<Stripe.Charge> {
  return getStripe().charges.retrieve(chargeId, { expand: ['balance_transaction'] }, on(accountId));
}

/**
 * FieldLogicHQ's application fee on a club's charge and what has come back of it (our fee record, ruling 12/13): the charge is the
 * club's (read as the connected account), the application fee object is ours (read on the platform). Null when the charge carries
 * no application fee. Read only; never throws a Stripe "not found" as anything but null.
 */
export async function readApplicationFeeReturn(accountId: string, chargeId: string):
  Promise<{ feeId: string; feeCents: number; returnedCents: number; refundId: string | null; returnedAt: string | null } | null> {
  const charge = await getStripe().charges.retrieve(chargeId, {}, on(accountId));
  const feeId = typeof charge.application_fee === 'string' ? charge.application_fee : (charge.application_fee?.id ?? null);
  if (!feeId) return null;
  const fee = await getStripe().applicationFees.retrieve(feeId);
  const refunds = fee.amount_refunded > 0 ? await getStripe().applicationFees.listRefunds(feeId, { limit: 10 }) : { data: [] };
  // returnedAt is the newest fee-refund's own created time (Stripe's clock): the day our fee came back, which dates the credit (mig 608).
  const created = refunds.data[0]?.created;
  return { feeId, feeCents: fee.amount, returnedCents: fee.amount_refunded, refundId: refunds.data[0]?.id ?? null,
    returnedAt: typeof created === 'number' ? new Date(created * 1000).toISOString() : null };
}

/** The club's stand-alone Stripe fee lines made since `gte` (Stage 3, ruling (d)): `stripe_fee` balance transactions,
 *  which Stripe bills later with no source. Read only. */
export async function listStripeFeeLines(accountId: string, gte: number): Promise<Stripe.BalanceTransaction[]> {
  const out: Stripe.BalanceTransaction[] = [];
  for await (const bt of getStripe().balanceTransactions.list({ type: 'stripe_fee', created: { gte }, limit: 100 }, on(accountId))) {
    out.push(bt);
  }
  return out;
}

/** Close an open Checkout page. True when Stripe closed it now; false when it refused (already complete or expired) or
 *  could not be reached — never throws. A caller that must know which reads the page back (lib/stripe-page-close.ts). */
export async function expireCheckout(accountId: string, sessionId: string): Promise<boolean> {
  try {
    const s = await getStripe().checkout.sessions.expire(sessionId, {}, on(accountId));
    return s.status === 'expired';
  } catch {
    return false;
  }
}

/** A Checkout page's state only (no expansion): what closing and reusing a page read. The landing reads the expanded one. */
export async function retrieveCheckoutState(accountId: string, sessionId: string): Promise<Pick<Stripe.Checkout.Session, 'status' | 'payment_status' | 'url'>> {
  return getStripe().checkout.sessions.retrieve(sessionId, {}, on(accountId));
}

/**
 * A full refund to the card (12a, A12). The payer gets `amountCents` back out of the club's balance: the base, plus the
 * processing fee when the organizer includes it (A2's box). FieldLogicHQ's application fee is NEVER refunded — Stripe
 * keeps its own fee on a refund, and FieldLogicHQ keeps its (owner, 2026-10-25, plan §0c) — so `refund_application_fee`
 * is deliberately absent. Idempotent on our refund's own id.
 */
export async function refundToCard(args: {
  accountId: string;
  paymentIntentId: string;
  amountCents: number;
  refundId: string;
  metadata: Record<string, string>;
  // FieldLogicHQ's application fee is never returned with a refund, on any path (Online payments, one standard, Stage 0 S0-6,
  // owner 2026-12-11: the late club-event refund's opt-in, ruling 13, was the last and is gone). The club's balance carries it.
}): Promise<Stripe.Refund> {
  return getStripe().refunds.create(
    { payment_intent: args.paymentIntentId, amount: args.amountCents, metadata: args.metadata },
    { ...on(args.accountId), idempotencyKey: `refund:${args.refundId}` },
  );
}

/** One refund at Stripe, read when a person answers "whose was it?" (its status decides pending or refunded). */
export async function retrieveRefund(accountId: string, refundId: string): Promise<Stripe.Refund> {
  return getStripe().refunds.retrieve(refundId, {}, on(accountId));
}

/** A dispute on the club's account (12d-1), read fresh on every event: Stripe's events state no order. Its balance
 *  transactions (always included) say what Stripe took from the club's balance and the fee it charged there. */
export async function retrieveDispute(accountId: string, disputeId: string): Promise<Stripe.Dispute> {
  return getStripe().disputes.retrieve(disputeId, {}, on(accountId));
}

/** A payment's disputes at Stripe (Part 3b: a sponsor's card dispute is answered in Stripe and kept nowhere here, so a refund
 *  asks Stripe itself). */
export async function listDisputes(accountId: string, paymentIntentId: string): Promise<Stripe.Dispute[]> {
  const page = await getStripe().disputes.list({ payment_intent: paymentIntentId, limit: 100 }, on(accountId));
  return page.data;
}

/** A payment's metadata at Stripe (Stage 6 fixes Part A): a refund that arrives before its payment landed names no payment of
 *  ours yet, and the metadata we set at checkout says which flow it belongs to. Read only. */
export async function retrievePaymentIntentMetadata(accountId: string, paymentIntentId: string): Promise<Record<string, string>> {
  const pi = await getStripe().paymentIntents.retrieve(paymentIntentId, {}, on(accountId));
  return (pi.metadata ?? {}) as Record<string, string>;
}

/** A payment's refunds at Stripe (12c): a refund made in Stripe before its payment landed here is recorded once it lands. */
export async function listRefunds(accountId: string, paymentIntentId: string): Promise<Stripe.Refund[]> {
  const page = await getStripe().refunds.list({ payment_intent: paymentIntentId, limit: 100 }, on(accountId));
  return page.data;
}

/** One page of the club's payouts arriving in a window of Stripe days (12d-2, the Payouts tab), newest first, with the
 *  bank account each went to. Read only. */
export async function listPayoutsPage(accountId: string, arrival: { gte: number; lte: number }, startingAfter?: string): Promise<Stripe.ApiList<Stripe.Payout>> {
  return getStripe().payouts.list(
    { limit: 100, arrival_date: arrival, expand: ['data.destination'], ...(startingAfter ? { starting_after: startingAfter } : {}) },
    on(accountId),
  );
}

/** One page of what is inside an AUTOMATIC payout (12d-2): Stripe lists contents for automatic payouts only. Each line's
 *  source is expanded one level, so a refund or a dispute names its charge. Read only. */
export async function listPayoutLinesPage(accountId: string, payoutId: string, startingAfter?: string): Promise<Stripe.ApiList<Stripe.BalanceTransaction>> {
  return getStripe().balanceTransactions.list(
    { payout: payoutId, limit: 100, expand: ['data.source'], ...(startingAfter ? { starting_after: startingAfter } : {}) },
    on(accountId),
  );
}

/**
 * The two Connect webhooks, each with its own signing secret — never the billing webhook's (plan §0d):
 *   - the PAYMENTS webhook: v1 snapshot events from clubs' connected accounts (checkout, refunds);
 *   - the ACCOUNT webhook: v2 thin events from FieldLogicHQ's own account about the clubs' v2 accounts.
 */
export function connectWebhookSecret(): string | null {
  return process.env.STRIPE_CONNECT_WEBHOOK_SECRET?.trim() || null;
}

export function constructConnectEvent(rawBody: string, signature: string, secret: string): Stripe.Event {
  return getStripe().webhooks.constructEvent(rawBody, signature, secret);
}

export function connectAccountWebhookSecret(): string | null {
  return process.env.STRIPE_CONNECT_ACCOUNT_WEBHOOK_SECRET?.trim() || null;
}

/** A thin event carries no account data: the caller fetches the account (`retrieveAccount`), so order never matters. */
export function parseAccountEvent(rawBody: string, signature: string, secret: string): Stripe.V2.Core.EventNotification {
  return getStripe().parseEventNotification(rawBody, signature, secret);
}
