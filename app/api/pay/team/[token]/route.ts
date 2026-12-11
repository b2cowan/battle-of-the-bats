import { randomUUID } from 'crypto';
import { PAY_PAGE_REUSE_MS, payPageExpiresAt } from '@/lib/online-pay-pages';
import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { withObservability } from '@/lib/observability';
import { resolveTrustedAppOrigin } from '@/lib/app-origin';
import { onlinePaymentsOn } from '@/lib/online-payments-switch';
import { throttlePublicForm } from '@/lib/public-form-throttle';
import { createCheckout, expireCheckout, retrieveCheckout } from '@/lib/stripe-connect';
import { loadTeamPayFacts } from '@/lib/team-pay-facts';
import { refusalMessage, teamFromPayToken } from '@/lib/team-pay-view';
import { teamPayPath } from '@/lib/team-pay-link';
import { canOpen, toDollars } from '@/lib/online-payment-fee';
import { BANK_DEBIT_WORDS as B, PAY_WORDS as W, SCOPE_LINE } from '@/lib/online-payment-words';
import type { PayScope } from '@/lib/team-pay-options';
import { isMaskedEmail } from '@/lib/utils';
import { previewWriteRefusal } from '@/lib/preview-write-refusal';
import { readRefundWords, refundWordsChanged } from '@/lib/refund-words-server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** A pay page lives 2 hours (Online payments Stage 0, owner ruling A7); an open one younger than this — so with at least half
 *  an hour left — is offered again rather than a second one opened. */
const REUSE_MS = PAY_PAGE_REUSE_MS;

/**
 * The team's open payment page, answered as the route's response: the same page again when it is still open, young, for
 * this amount and keeping these refund words; "already paid" when it completed; "try again" when Stripe can't be read or won't close it; null when
 * there is none (or it is now closed and recorded so) and a new one may be opened.
 */
async function openSessionFor(teamId: string, scope: PayScope, rail: 'card' | 'bank_debit', totalCents: number, words: string, teamName: string, clubName: string): Promise<Response | null> {
  const { data: open } = await supabaseAdmin.from('online_payments')
    .select('id, scope, rail, total_amount, stripe_checkout_session_id, created_at, stripe_account_id, refund_policy')
    .eq('team_id', teamId).eq('status', 'open').maybeSingle();
  if (!open?.stripe_checkout_session_id) return null;
  const account = open.stripe_account_id as string;
  const sessionId = open.stripe_checkout_session_id as string;
  const session = await retrieveCheckout(account, sessionId).catch(() => null);
  if (!session) return NextResponse.json({ error: W.error.couldntOpen }, { status: 503 });
  // 12c: a bank debit that finished Stripe's page is clearing (unpaid until the bank settles it): never a second payment.
  if (session.status === 'complete') {
    return NextResponse.json({ error: session.payment_status === 'unpaid' ? B.errorClearing(teamName, clubName) : W.error.alreadyPaid(teamName) }, { status: 409 });
  }
  const young = Date.now() - Date.parse(open.created_at as string) < REUSE_MS;
  if (session.status === 'open' && young && open.scope === scope && (open.rail ?? 'card') === rail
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
 * THE PAY ROUTE (Club Tier Stage 12a, build prompt Part 3). Public: the signed pay link is the only key, scoped to one
 * team. It RE-READS what is owed at this moment (never trusting the page), refuses an unaccepted, ended or paid team,
 * and opens a Checkout Session on the club's own account for exactly that amount — a direct charge, the processing fee a
 * line of its own while the team pays it (A14), the application fee our margin (the fee less Stripe's standard cost, stored with it). One open session per team: a
 * second press (or a second tab) gets the same page back.
 */
export const POST = withObservability(async (req: Request, { params }: { params: Promise<{ token: string }> }) => {
  const { token } = await params;
  if (!onlinePaymentsOn()) return NextResponse.json({ error: W.error.switchOff }, { status: 404 });
  // Public: throttled like every family form, as the league pay route is — each press asks Stripe (review 2026-10-26).
  const throttled = throttlePublicForm(req);
  if (throttled) return throttled;
  const teamId = await teamFromPayToken(token);
  if (!teamId) return NextResponse.json({ error: W.error.linkInvalid }, { status: 404 });
  const body = await req.json().catch(() => ({}));
  const scope = body.scope as PayScope;
  // 12c: the button pressed decides the rail (each has its own fee and its own Checkout).
  const rail: 'card' | 'bank_debit' = body.rail === 'bank_debit' ? 'bank_debit' : 'card';
  const shownTotalCents = Number(body.totalCents);
  // A masked address (the page shows the one on file masked) is text, never a receipt address: fall back to the file.
  const email = typeof body.email === 'string' && !isMaskedEmail(body.email) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim()) ? body.email.trim() : null;

  const facts = await loadTeamPayFacts(teamId);
  if (!facts) return NextResponse.json({ error: W.error.linkInvalid }, { status: 404 });
  const previewClosed = previewWriteRefusal(facts.org); if (previewClosed) return previewClosed;
  const refusal = refusalMessage(facts);
  if (refusal) return NextResponse.json({ error: refusal }, { status: 409 });
  const choice = facts.options?.choices.find(c => c.scope === scope);
  const fee = choice ? (rail === 'bank_debit' ? choice.bankFee : choice.fee) : null;
  // The refund words the page showed must be the words that apply now: otherwise the new ones are sent back to be read,
  // and what a payment keeps is always the server's own text (refund wording per source; /legal M2). A team that can
  // pay has a club policy (`takesPayments`), so the first guard only types it.
  const words = await readRefundWords(facts.org, 'tournament', facts.account?.refundPolicy);
  if (!words) return NextResponse.json({ error: W.error.couldntOpen }, { status: 409 });
  if (body.refundWords !== words) return refundWordsChanged(facts.org.name, words);
  // The page showed one amount; the re-read must agree, or the team checks the new amount first. (A bank button whose
  // account no longer takes bank debit is the same: the page reloads without it.)
  if (!choice || !fee || fee.totalCents !== shownTotalCents) return NextResponse.json({ error: W.error.amountChanged, changed: true }, { status: 409 });
  // The whole fee must be below the charge (a club-pays payment of a dollar or so would leave the club below zero once
  // Stripe and we are paid), and our margin above zero (Stripe-owned pricing; `canOpen` is the one rule).
  if (!canOpen(fee)) return NextResponse.json({ error: W.error.tooSmall }, { status: 409 });
  const account = facts.account!;

  // An open session for this team: the same amount and young enough → the same page; otherwise close it first.
  // (Review 2026-10-25, H1.) A Stripe read that fails is NOT a closed session: answer "try again", never expire on doubt.
  const reuse = await openSessionFor(teamId, scope, rail, fee.totalCents, words, facts.teamName, facts.org.name);
  if (reuse) return reuse;

  // The page is asked of Stripe FIRST and recorded after, under the one-open-per-team index, so two presses can never
  // leave two payable pages: the press that loses the record closes its own page at once and hands back the winner's.
  const id = randomUUID();
  const lineName = [facts.teamName, facts.tournament.name, SCOPE_LINE[scope]].join(' · ');
  // Not `new URL(req.url).origin`: on the hosted site the server reports its own internal address (localhost), so
  // Stripe sent the payer back to localhost. The browser's own Origin (checked against our hosts) is the address.
  const origin = resolveTrustedAppOrigin(req);
  const back = teamPayPath(facts.org.slug, facts.tournament.slug, token);
  let session: Awaited<ReturnType<typeof createCheckout>>;
  try {
    session = await createCheckout({
      accountId: account.stripeAccountId,
      currency: 'cad',
      rail,
      lines: [
        { name: lineName, amountCents: fee.baseCents },
        ...(fee.feePayer === 'family' ? [{ name: W.receiptFee, amountCents: fee.feeCents }] : []),
      ],
      applicationFeeCents: fee.applicationFeeCents,
      payerEmail: email ?? facts.teamEmail,
      successUrl: `${origin}${back}?paid={CHECKOUT_SESSION_ID}`,
      cancelUrl: `${origin}${back}?left=1`,
      description: lineName,
      metadata: { online_payment_id: id, team_id: teamId, tournament_id: facts.tournament.id, org_id: facts.org.id },
      idempotencyKey: `checkout:${id}`,
      // 2 hours (owner ruling A7), and closed sooner when what is owed changes (`owedChanged`).
      expiresAt: payPageExpiresAt(),
    });
  } catch {
    return NextResponse.json({ error: W.error.couldntOpen }, { status: 502 });
  }

  const { error: insertError } = await supabaseAdmin.from('online_payments').insert({
    id,
    org_id: facts.org.id,
    stripe_account_id: account.stripeAccountId,
    flow: 'tournament_team',
    tournament_id: facts.tournament.id,
    team_id: teamId,
    scope,
    description: lineName,
    payer_email: email ?? facts.teamEmail,
    base_amount: toDollars(fee.baseCents),
    fee_amount: toDollars(fee.feeCents),
    application_fee_amount: toDollars(fee.applicationFeeCents),
    total_amount: toDollars(fee.totalCents),
    fee_payer: fee.feePayer,
    fee_pct: fee.pctBps / 100,
    fee_flat: toDollars(fee.flatCents),
    rail,
    livemode: account.livemode,
    stripe_checkout_session_id: session.id,
    refund_policy: words,
  });
  if (insertError) {
    // Another press recorded its page first: close ours before anyone sees it, and offer theirs.
    await expireCheckout(account.stripeAccountId, session.id);
    const theirs = await openSessionFor(teamId, scope, rail, fee.totalCents, words, facts.teamName, facts.org.name);
    return theirs ?? NextResponse.json({ error: W.error.couldntOpen }, { status: 409 });
  }
  return NextResponse.json({ url: session.url });
}, { route: '/api/pay/team/[token]' });
