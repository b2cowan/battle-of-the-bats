import { randomUUID } from 'crypto';
import { PAY_PAGE_REUSE_MS, payPageExpiresAt } from '@/lib/online-pay-pages';
import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { withObservability } from '@/lib/observability';
import { resolveTrustedAppOrigin } from '@/lib/app-origin';
import { onlinePaymentsOn } from '@/lib/online-payments-switch';
import { createCheckout, expireCheckout, retrieveCheckout } from '@/lib/stripe-connect';
import { leagueRefusalMessage, loadLeaguePayFacts } from '@/lib/league-pay-facts';
import { leaguePayPath } from '@/lib/league-pay-link';
import { openSignupLink } from '@/lib/league-signup-link';
import { getClubSiteContent } from '@/lib/club-page-meta';
import { throttlePublicForm } from '@/lib/public-form-throttle';
import { canOpen, toDollars } from '@/lib/online-payment-fee';
import { BANK_DEBIT_WORDS as B, PAY_WORDS as W } from '@/lib/online-payment-words';
import { LEAGUE_PAY_WORDS as LW, childList } from '@/lib/league-pay-words';
import { isMaskedEmail } from '@/lib/utils';
import { previewWriteRefusal } from '@/lib/preview-write-refusal';
import { readRefundWords, refundWordsChanged } from '@/lib/refund-words-server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** A pay page lives 2 hours (Online payments Stage 0, owner ruling A7); an open one younger than this — so with at least half
 *  an hour left — is offered again rather than a second one opened. */
const REUSE_MS = PAY_PAGE_REUSE_MS;

/**
 * The sign-up's open payment page, answered as the route's response: the same page again when it is still open, young, for
 * this amount and keeping these refund words; "already paid" when it completed; "try again" when Stripe can't be read or won't close it; null when
 * there is none (or it is now closed and recorded so) and a new one may be opened. An open page older than the reuse
 * window is closed here too, so a missed "expired" event never holds the sign-up's one open slot (/review 2026-10-25).
 */
async function openSessionFor(seasonId: string, signupKey: string, rail: 'card' | 'bank_debit', totalCents: number, who: string, club: string, words: string): Promise<Response | null> {
  const { data: open } = await supabaseAdmin.from('online_payments')
    .select('id, rail, total_amount, stripe_checkout_session_id, created_at, stripe_account_id, refund_policy')
    .eq('flow', 'league_signup').eq('season_id', seasonId).eq('signup_key', signupKey).eq('status', 'open').maybeSingle();
  if (!open?.stripe_checkout_session_id) return null;
  const account = open.stripe_account_id as string;
  const sessionId = open.stripe_checkout_session_id as string;
  const session = await retrieveCheckout(account, sessionId).catch(() => null);
  if (!session) return NextResponse.json({ error: W.error.couldntOpen }, { status: 503 });
  // 12c: a bank debit that finished Stripe's page is clearing (unpaid until the bank settles it): never a second payment.
  if (session.status === 'complete') {
    return NextResponse.json({ error: session.payment_status === 'unpaid' ? B.errorClearing(who, club) : LW.error.nothingOwed }, { status: 409 });
  }
  const young = Date.now() - Date.parse(open.created_at as string) < REUSE_MS;
  if (session.status === 'open' && young && (open.rail ?? 'card') === rail
    && Math.round(Number(open.total_amount) * 100) === totalCents && open.refund_policy === words && session.url) {
    return NextResponse.json({ url: session.url });
  }
  if (session.status === 'open') {
    await expireCheckout(account, sessionId);
    const still = await retrieveCheckout(account, sessionId).catch(() => null);
    if (still?.status !== 'expired') return NextResponse.json({ error: W.error.couldntOpen }, { status: 503 });
  }
  await supabaseAdmin.from('online_payments').update({ status: 'expired', updated_at: new Date().toISOString() })
    .eq('id', open.id as string).eq('status', 'open');
  return null;
}

/**
 * THE HOUSE-LEAGUE PAY ROUTE (Club Tier Stage 12b, build prompt Part 2). Public: the signed pay link is the only key,
 * scoped to one sign-up. It RE-READS what is owed at this moment (never trusting the page), refuses a sign-up with
 * nothing to pay (ended, not accepted yet, already paid) or a payment still being checked, and opens ONE Checkout
 * Session on the club's own account for every child still owing — a line per child, the processing fee a line of its
 * own while families pay it (A14), the application fee our margin (the fee less Stripe's standard cost, stored with it). One open session per sign-up: a second
 * press (or a second tab) gets the same page back. The children and their split are recorded with the payment
 * (`online_payment_league_open`), so the landing books one line per child.
 */
export const POST = withObservability(async (req: Request, { params }: { params: Promise<{ token: string }> }) => {
  const { token } = await params;
  if (!onlinePaymentsOn()) return NextResponse.json({ error: W.error.switchOff }, { status: 404 });
  // Public: throttled like every family form (/review: each press asks Stripe).
  const throttled = throttlePublicForm(req);
  if (throttled) return throttled;
  // Stage 1: the one door — a replaced link, or a finished season's closed link, pays nothing.
  const link = await openSignupLink(token);
  if (!link.ok) return NextResponse.json({ error: LW.error.linkInvalid(null) }, { status: 404 });
  const regId = link.registrationId;
  const body = await req.json().catch(() => ({}));
  // 12c: the button pressed decides the rail (each has its own fee, its own split and its own Checkout).
  const rail: 'card' | 'bank_debit' = body.rail === 'bank_debit' ? 'bank_debit' : 'card';
  const shownTotalCents = Number(body.totalCents);
  // The page shows the address on file masked (Stage 1): a masked one sent back is not an address, so the receipt goes to
  // the one on file.
  const email = typeof body.email === 'string' && !isMaskedEmail(body.email) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim()) ? body.email.trim() : null;

  const facts = await loadLeaguePayFacts(regId);
  if (!facts) return NextResponse.json({ error: LW.error.linkInvalid(null) }, { status: 404 });
  const previewClosed = previewWriteRefusal(facts.org); if (previewClosed) return previewClosed;
  if (facts.refusal) {
    const contact = (await getClubSiteContent(facts.org.id).catch(() => null))?.contactEmail ?? null;
    return NextResponse.json({ error: leagueRefusalMessage(facts, contact) }, { status: 409 });
  }
  // The refund words the page showed must be the words that apply now: otherwise the new ones are sent back to be read,
  // and what a payment keeps is always the server's own text (refund wording per source; /legal M2). A family that can
  // pay has a club policy (`takesPayments`), so the first guard only types it.
  const words = await readRefundWords(facts.org, 'league', facts.account?.refundPolicy);
  if (!words) return NextResponse.json({ error: W.error.couldntOpen }, { status: 409 });
  if (body.refundWords !== words) return refundWordsChanged(facts.org.name, words);
  const fee = rail === 'bank_debit' ? facts.bankFee : facts.fee;
  const shares = rail === 'bank_debit' ? facts.bankShares : facts.shares;
  // The page showed one amount; the re-read must agree, or the family checks the new amount first. (A bank button whose
  // account no longer takes bank debit is the same: the page reloads without it.)
  if (!fee || fee.totalCents !== shownTotalCents) return NextResponse.json({ error: W.error.amountChanged, changed: true }, { status: 409 });
  // The whole fee must be below the charge (a club-pays payment of a dollar or so would leave the club below zero once
  // Stripe and we are paid), and our margin above zero (Stripe-owned pricing; `canOpen` is the one rule).
  if (!canOpen(fee)) return NextResponse.json({ error: W.error.tooSmall }, { status: 409 });
  const account = facts.account!;

  const who = shares.map(s => s.description.split(' · ')[0]).join(', ');
  // The clearing answer goes to the family's browser, so it names the children by first name; `who` (full names) stays
  // in the club's record.
  const childOf = new Map(facts.children.map(c => [c.registrationId, c]));
  const whoFirst = childList(shares.map(s => childOf.get(s.registrationId)?.firstName ?? '').filter(Boolean));
  const reuse = await openSessionFor(facts.season.id, facts.signupKey, rail, fee.totalCents, whoFirst, facts.org.name, words);
  if (reuse) return reuse;

  // Asked of Stripe FIRST and recorded after, under the one-open-per-sign-up index (the team route's order, review H1).
  const id = randomUUID();
  const description = [who, facts.season.name].join(' · ');
  // Not `new URL(req.url).origin`: on the hosted site the server reports its own internal address (localhost), so
  // Stripe sent the family back to localhost. The browser's own Origin (checked against our hosts) is the address.
  const origin = resolveTrustedAppOrigin(req);
  const back = leaguePayPath(facts.org.slug, facts.season.slug, token);
  let session: Awaited<ReturnType<typeof createCheckout>>;
  try {
    session = await createCheckout({
      accountId: account.stripeAccountId,
      currency: 'cad',
      rail,
      lines: [
        // Stripe's page is the family's browser: each line names the child by first name ("Maya · U9 · 2026 Season", owner
        // ruling 2026-11-01). The club's record (`description`, `p_description`, the items) keeps full names.
        ...shares.map(s => {
          const c = childOf.get(s.registrationId);
          return { name: [c?.firstName, c?.divisionName, facts.season.name].filter(Boolean).join(' · '), amountCents: s.amountCents };
        }),
        ...(fee.feePayer === 'family' ? [{ name: W.receiptFee, amountCents: fee.feeCents }] : []),
      ],
      applicationFeeCents: fee.applicationFeeCents,
      payerEmail: email ?? facts.guardianEmail,
      successUrl: `${origin}${back}?paid={CHECKOUT_SESSION_ID}`,
      cancelUrl: `${origin}${back}?left=1`,
      description,
      metadata: { online_payment_id: id, season_id: facts.season.id, org_id: facts.org.id, signup_key: facts.signupKey },
      idempotencyKey: `checkout:${id}`,
      // 2 hours (owner ruling A7), and closed sooner when what is owed changes (`owedChanged`).
      expiresAt: payPageExpiresAt(),
    });
  } catch {
    return NextResponse.json({ error: W.error.couldntOpen }, { status: 502 });
  }

  const { error: openError } = await supabaseAdmin.rpc('online_payment_league_open', {
    p_id: id,
    p_org: facts.org.id,
    p_stripe_account: account.stripeAccountId,
    p_season: facts.season.id,
    p_signup_key: facts.signupKey,
    p_description: description,
    p_payer_email: email ?? facts.guardianEmail,
    p_fee_amount: toDollars(fee.feeCents),
    p_application_fee: toDollars(fee.applicationFeeCents),
    p_fee_payer: fee.feePayer,
    p_fee_pct: fee.pctBps / 100,
    p_fee_flat: toDollars(fee.flatCents),
    p_livemode: account.livemode,
    p_session: session.id,
    p_refund_policy: words,
    p_rail: rail,
    p_items: shares.map(s => ({
      registrationId: s.registrationId, description: s.description,
      amount: toDollars(s.amountCents), feeShare: toDollars(s.feeShareCents),
    })),
  });
  if (openError) {
    // Another press recorded its page first (or a child changed in between): close ours before anyone sees it.
    await expireCheckout(account.stripeAccountId, session.id);
    const theirs = await openSessionFor(facts.season.id, facts.signupKey, rail, fee.totalCents, whoFirst, facts.org.name, words);
    return theirs ?? NextResponse.json({ error: W.error.couldntOpen }, { status: 409 });
  }
  return NextResponse.json({ url: session.url });
}, { route: '/api/pay/league/[token]' });
