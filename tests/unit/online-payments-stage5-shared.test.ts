import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { functionBody, readCode, readSource } from './_source-code.ts';
import { clubCanTakePayments, planRefusal } from '../../lib/club-takes-payments.ts';
import type { PayoutsAccountFacts } from '../../lib/online-payment-account.ts';

/**
 * Online payments, one standard — Stage 5: the shared pieces (ONLINE_PAYMENTS_DEEP_DIVE_PLAN.md §2 Stage 5, §3.6 C1, C4, C5;
 * build prompt ONLINE_PAYMENTS_DEEP_DIVE_STAGE5_BUILD_PROMPT.md). Session A: one gate, one close of Stripe's page, one return.
 * The gate runs here; the close and the return reach Stripe and the landing, so they are held by reading the source.
 */

const taking: PayoutsAccountFacts = {
  stripeAccountId: 'acct_1', livemode: false, cardPayments: 'active', cardPaymentsReason: null, onboardingFinishedAt: '2026-01-01',
  requirementsDue: [], requirementsDeadline: null, feePayer: 'family', refundPolicy: 'Refunds until the first game.', disconnectedAt: null,
};
const club = { planId: 'club', subscriptionStatus: 'active' } as const;

describe('C1 — the one gate: what it answers, in its order', () => {
  const saved = { on: process.env.ONLINE_PAYMENTS_ENABLED, key: process.env.STRIPE_SECRET_KEY };
  before(() => { process.env.ONLINE_PAYMENTS_ENABLED = 'true'; process.env.STRIPE_SECRET_KEY = 'sk_test_x'; });
  after(() => { process.env.ONLINE_PAYMENTS_ENABLED = saved.on; process.env.STRIPE_SECRET_KEY = saved.key; });

  it('a club on a plan with online payments, its account taking payments, takes them', () => {
    assert.equal(clubCanTakePayments(club, taking), null);
  });
  it('each reason, alone', () => {
    assert.equal(clubCanTakePayments({ ...club, planId: 'tournament' }, taking), 'plan');
    assert.equal(clubCanTakePayments({ ...club, subscriptionStatus: 'canceled' }, taking), 'cancelled');
    assert.equal(clubCanTakePayments({ ...club, subscriptionStatus: 'past_due' }, taking), null, 'past due keeps working (the billing rail)');
    assert.equal(clubCanTakePayments(club, null), 'not_taking_payments');
    assert.equal(clubCanTakePayments(club, { ...taking, disconnectedAt: '2026-12-01' }), 'not_taking_payments');
    assert.equal(clubCanTakePayments(club, { ...taking, refundPolicy: ' ' }), 'not_taking_payments');
    assert.equal(clubCanTakePayments(club, { ...taking, feesCollector: 'application' }), 'not_taking_payments', 'the old fee setting (kept, dev only)');
    assert.equal(clubCanTakePayments(club, taking, { termsAgreed: false }), 'terms');
    assert.equal(clubCanTakePayments(club, taking, { termsAgreed: true }), null);
  });
  it('the order: the switch, the plan, a cancel, the account, the terms', () => {
    const all = { planId: 'tournament', subscriptionStatus: 'canceled' } as const;
    assert.equal(clubCanTakePayments(all, null, { termsAgreed: false }), 'plan');
    assert.equal(clubCanTakePayments({ ...club, subscriptionStatus: 'canceled' }, null, { termsAgreed: false }), 'cancelled');
    assert.equal(clubCanTakePayments(club, null, { termsAgreed: false }), 'not_taking_payments');
    process.env.ONLINE_PAYMENTS_ENABLED = 'false';
    try { assert.equal(clubCanTakePayments(club, taking), 'switch_off'); } finally { process.env.ONLINE_PAYMENTS_ENABLED = 'true'; }
  });
  it('plan: false leaves the plan and a cancel to planRefusal; feature: false leaves only the plan feature', () => {
    assert.equal(planRefusal(club), null);
    assert.equal(planRefusal({ ...club, planId: 'tournament' }), 'plan');
    assert.equal(planRefusal({ ...club, subscriptionStatus: 'canceled' }), 'cancelled');
    assert.equal(planRefusal({ ...club, planId: 'tournament' }, { feature: false }), null);
    const wound = { planId: 'tournament', subscriptionStatus: 'canceled' } as const;
    assert.equal(clubCanTakePayments(wound, taking, { plan: false }), null);
    assert.equal(clubCanTakePayments(wound, null, { plan: false }), 'not_taking_payments');
    assert.equal(clubCanTakePayments({ ...club, planId: 'tournament' }, taking, { feature: false }), null);
    assert.equal(clubCanTakePayments({ planId: 'tournament', subscriptionStatus: 'canceled' }, taking, { feature: false }), 'cancelled');
  });
});

describe('C1 — every pay path asks the one gate, and keeps no copy of its own', () => {
  const PATHS: Record<string, RegExp[]> = {
    // Tournament team: the switch and the account first, the plan and a cancel LAST (12d-2 ask 4), and the page's takesCards.
    'lib/team-pay-facts.ts': [/clubCanTakePayments\(org, account, \{ plan: false \}\)/, /const plan = planRefusal\(org\);/, /if \(refusal === null && plan\) refusal = 'switch_off';/, /takesCards: !before && !plan && tournamentTracksPayments/],
    // House league: the same two calls, and the desk's "Email the pay link".
    'lib/league-pay-facts.ts': [/clubCanTakePayments\(org, account, \{ plan: false \}\)/, /if \(refusal === null && planRefusal\(org\)\) refusal = 'switch_off';/, /\|\| planRefusal\(org\)\) return false;/, /return clubCanTakePayments\(org, factsFromRow\(/],
    // The tournament's yes/no for the registration form and its emails.
    'lib/tournament-online-payments.ts': [/clubCanTakePayments\(full, factsFromRow\(/],
    // Events, with the terms naming event tickets.
    'lib/club-event-card-server.ts': [/clubCanTakePayments\(door, facts, \{ termsAgreed: /],
    // Sponsorships: the module is their door (upstream); the plan feature is an owner question, so it is left out here.
    'lib/sponsor-card-server.ts': [/clubCanTakePayments\(org, account, \{ feature: false \}\)/],
  };
  for (const [file, pins] of Object.entries(PATHS)) {
    it(file, () => {
      const src = readCode(file);
      for (const p of pins) assert.match(src, p, `${file} asks the gate: ${p}`);
      // No path re-reads the pieces the gate owns (the drift Stage 5 removed).
      assert.doesNotMatch(src, /hasPlanFeature\([^)]*'online_payments'\)/, `${file}: the plan feature is the gate's`);
      assert.doesNotMatch(src, /isOrgBillingSuspended\(/, `${file}: a cancel is the gate's`);
      assert.doesNotMatch(src, /\btakesPayments\(/, `${file}: the account is the gate's`);
    });
  }
});

describe('C4 — one close of Stripe\'s page', () => {
  const CLOSE = readCode('lib/stripe-page-close.ts');
  it('answers closed only when Stripe says expired, paid (or clearing) when it completed, busy otherwise', () => {
    const body = functionBody(CLOSE, 'closeOpenPage');
    assert.match(body, /if \(await expireCheckout\(accountId, sessionId\)\) return 'closed';/, 'Stripe\'s own answer to the close; a re-read only on a refusal');
    assert.match(body, /retrieveCheckoutState\(/);
    assert.match(body, /if \(still\?\.status === 'expired'\) return 'closed';/);
    assert.match(body, /if \(still\?\.status === 'complete'\) return completedAs\(still\);/);
    assert.match(body, /return 'busy';/);
  });
  it('the settle marks the record expired only after a page closed, never on doubt', () => {
    const body = functionBody(CLOSE, 'settleOpenPage');
    assert.match(body, /if \(!session\) return 'busy';/);
    assert.match(body, /const end = await closeOpenPage\(row\.stripe_account_id, row\.stripe_checkout_session_id\);\s*if \(end !== 'closed'\) return end;/);
    assert.ok(body.indexOf('closeOpenPage(') < body.indexOf('markPageExpired('));
    // Reading and closing a page asks Stripe for its state only, never the landing's expanded read.
    assert.doesNotMatch(CLOSE, /\bretrieveCheckout\(/);
  });
  it('imports neither the landing nor the events, so every path, the events included, can use it', () => {
    assert.doesNotMatch(CLOSE, /online-payment-landing|club-event-card-server|online-pay-pages/);
  });
  it('every path closes through it, and no pay path reads a page back by itself', () => {
    for (const f of ['app/api/pay/team/[token]/route.ts', 'app/api/pay/league/[token]/route.ts', 'lib/sponsor-card-server.ts']) {
      const src = readCode(f);
      assert.match(src, /await settleOpenPage\(/, f);
      assert.doesNotMatch(src, /retrieveCheckout/, `${f}: the settle reads the page`);
    }
    assert.match(functionBody(readCode('lib/online-pay-pages.ts'), 'closeOne'), /await closeOpenPage\(/);
    // An event's Back button gives the spots back only for a page Stripe says is closed: club_event_online_unpaid reads only
    // 'held', which a page paid a moment ago still is until it lands.
    const leave = functionBody(readCode('lib/club-event-card-server.ts'), 'leaveEventPage');
    assert.match(leave, /if \(await closeOpenPage\([^)]*\) !== 'closed'\) return false;\s*await markPageExpired\(/);
    assert.doesNotMatch(leave, /expireCheckout\(/);
  });
  it('a page that completes during the close answers "already paid" on the team and house-league routes, not "try again"', () => {
    for (const f of ['app/api/pay/team/[token]/route.ts', 'app/api/pay/league/[token]/route.ts']) {
      const src = readCode(f);
      assert.match(src, /if \(page === 'paid'\) return NextResponse\.json\(\{ error: [^}]+\}, \{ status: 409 \}\);/, f);
      assert.match(src, /if \(page === 'busy'\) return NextResponse\.json\(\{ error: W\.error\.couldntOpen \}, \{ status: 503 \}\);/, f);
    }
  });
  it('the page lives stay each path\'s (D20)', () => {
    assert.match(readCode('lib/online-pay-pages.ts'), /PAY_PAGE_LIFE_MS = 2 \* 60 \* 60 \* 1000/);
    assert.match(readCode('lib/club-event-card-server.ts'), /expiresAt: Math\.floor\(Date\.now\(\) \/ 1000\) \+ 32 \* 60,/);
    assert.match(readCode('lib/sponsor-card-server.ts'), /const REUSE_MS = 23 \* 60 \* 60 \* 1000;/);
  });
});

describe('C5 — one return', () => {
  const RETURN = readCode('lib/pay-return.ts');
  it('holds the list that reads as paid, the expired answer and the 8-second wait', () => {
    assert.match(RETURN, /\['paid', 'partly_refunded', 'refunded', 'clearing', 'returned', 'reversed'\]/);
    assert.match(RETURN, /if \(op\.status === 'expired'\) return 'not_finished';/);
    assert.match(RETURN, /const ASK_STRIPE_AFTER_MS = 8_000;/);
    // The landing's answers by their type, so a new outcome is a compile question, not an endless "Confirming".
    assert.match(RETURN, /new Set<LandOutcome>\(/);
  });
  it('both status routes check the link owns the payment, then answer through it, with no list of their own', () => {
    const team = readCode('app/api/pay/team/[token]/status/route.ts');
    const league = readCode('app/api/pay/league/[token]/status/route.ts');
    assert.match(team, /if \(!op \|\| op\.team_id !== teamId\) return NextResponse\.json\(\{ state: 'unknown' \}, \{ status: 404 \}\);/);
    assert.match(league, /op\.season_id !== link\.seasonId \|\| op\.signup_key !== link\.signupKey/);
    for (const [f, src] of [['team', team], ['league', league]]) {
      assert.ok(src.indexOf('confirmReturnedPayment(') > src.indexOf("state: 'unknown'"), `${f}: ownership first`);
      assert.doesNotMatch(src, /'partly_refunded'|landCheckoutSession|ASK_STRIPE_AFTER_MS/, `${f}: the list is the return's`);
    }
  });
  it('every app file that reaches the return or the shared close reads the launch switch (the online-payments-guard rule)', () => {
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const n of readdirSync(dir)) {
        const p = join(dir, n);
        if (statSync(p).isDirectory()) walk(p);
        else if (/\.(ts|tsx)$/.test(n)) files.push(relative(process.cwd(), p).replace(/\\/g, '/'));
      }
    };
    walk('app');
    const returns = files.filter(f => readCode(f).includes('@/lib/pay-return'));
    const closes = files.filter(f => readCode(f).includes('@/lib/stripe-page-close'));
    assert.ok(returns.length >= 2, 'the two status routes');
    assert.ok(closes.length >= 2, 'the team and house-league pay routes');
    for (const f of [...returns, ...closes]) assert.match(readCode(f), /onlinePaymentsOn\(/, f);
  });
});

/**
 * Session B: after a landing, a won dispute, the dead branches. The money facts are proved in the database by
 * scripts/online-payments-stage5-check.sql (B1's booking once and a replay; B2's status after a won dispute); these hold the
 * code that reaches them.
 */
describe('B1 — an event payment reads back the refunds made in Stripe before it landed', () => {
  const LANDING = readCode('lib/online-payment-landing.ts');
  const body = functionBody(LANDING, 'landEvent');
  it('calls the re-read once, after a fresh landing, as the sponsor landing does', () => {
    assert.match(body, /if \(!res\.already\) await reconcileDashboardRefunds\(op\.stripe_account_id, op\.id\)\.catch\(/);
  });
  it('after the late and not-recorded returns, and before a dispute lost before landing is booked', () => {
    const at = body.indexOf('reconcileDashboardRefunds(');
    assert.ok(at > body.lastIndexOf("return 'not_recorded';"), 'a late or unrecorded payment is refunded whole: nothing to read back');
    assert.ok(at < body.indexOf('bookDisputesLostBeforeLanding('), 'a payment already taken back refuses the booking (/accounting B1)');
  });
  it('reads them oldest first, as the sponsor\'s, so each is booked against what was left before it', () => {
    assert.match(functionBody(LANDING, 'reconcileDashboardRefunds'),
      /data\?\.flow === 'sponsorship' \|\| data\?\.flow === 'event' \? \[\.\.\.refunds\]\.sort\(\(a, b\) => a\.created - b\.created\)/);
  });
  it('the unmatched notice it raised is done once the event payment carries the refund', () => {
    const resolver = readCode('lib/needs-attention.ts');
    const at = resolver.indexOf('const cardRefundUnmatched');
    const own = resolver.slice(at, resolver.indexOf('\n};', at));
    assert.match(own, /rowsIn<[^>]*>\('club_event_refunds', 'stripe_refund_id, status', 'stripe_refund_id', ids\)/);
    assert.match(own, /onDeal\.has\(id\) \|\| onEvent\.has\(id\)/);
  });
});

describe('B2 — a won dispute keeps an event payment\'s refunds (mig 655)', () => {
  const MIG = readSource('supabase/migrations/655_a_won_dispute_keeps_an_event_refund.sql');
  it('re-creates the dispute function with an event branch read from club_event_refunds', () => {
    assert.match(MIG, /CREATE OR REPLACE FUNCTION public\.online_payment_dispute_apply\(/);
    assert.match(MIG, /IF v_op\.flow = 'event' THEN[\s\S]*?FROM club_event_refunds r\s+WHERE r\.payment_id = v_op\.club_event_payment_id AND r\.status = 'succeeded' AND r\.reason <> 'late_payment'/);
    assert.match(MIG, /ELSIF v_op\.flow <> 'sponsorship' THEN/);
  });
  it('has its production step, ordered after 634', () => {
    const steps = JSON.parse(readSource('supabase/migrations/MANUAL_PROD_STEPS.json')) as { migrations: Record<string, { prod: string; note: string }> };
    const step = steps.migrations['655_a_won_dispute_keeps_an_event_refund.sql'];
    assert.ok(step, 'a MANUAL_PROD_STEPS entry for 655');
    assert.match(step.note, /ORDER: after 634/);
  });
});

describe('B4 — a tournament team is never withdrawn', () => {
  it('the team statuses hold no withdrawn', () => {
    assert.doesNotMatch(readCode('lib/team-update-allowlist.ts').match(/TEAM_STATUSES[^;]*;/)?.[0] ?? '', /withdrawn/);
  });
  it('the landing\'s carried-out answer and the pay-link sentence read no withdrawn team (house league\'s withdrawn stays)', () => {
    const landing = readCode('lib/online-payment-landing.ts');
    assert.doesNotMatch(landing, /t\?\.status === 'withdrawn'/);
    assert.match(landing, /reg\?\.status === 'withdrawn' \? 'family_left'/, 'a house-league registration really withdraws');
    const windows = readCode('app/[orgSlug]/admin/tournaments/registrations/components/OnlinePaymentWindows.tsx');
    assert.doesNotMatch(functionBody(windows, 'payLinkCauseSentence'), /withdrawn/);
  });
});
