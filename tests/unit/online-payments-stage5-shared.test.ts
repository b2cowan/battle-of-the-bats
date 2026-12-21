import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { between, functionBody, readCode, readSource } from './_source-code.ts';
import { clubCanTakePayments, planRefusal } from '../../lib/club-takes-payments.ts';
import type { PayoutsAccountFacts } from '../../lib/online-payment-account.ts';
import { paidPageNoRecordError, paidPageNoRecordMessage, paidPageWithNoRecord } from '../../lib/paid-page-no-record.ts';
import { fingerprint } from '../../lib/observability/fingerprint.ts';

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
/** Put an environment variable back as it was: an unset one is deleted, never set to the string "undefined". */
const restore = (name: string, was: string | undefined) => { if (was === undefined) delete process.env[name]; else process.env[name] = was; };
/** A top-level function's own body, to its closing brace at column 0 (`functionBody` runs an exported one on into the next). */
const ownBody = (code: string, name: string) => between(code, `function ${name}(`, '\n}\n');

describe('C1 — the one gate: what it answers, in its order', () => {
  const saved = { on: process.env.ONLINE_PAYMENTS_ENABLED, key: process.env.STRIPE_SECRET_KEY };
  before(() => { process.env.ONLINE_PAYMENTS_ENABLED = 'true'; process.env.STRIPE_SECRET_KEY = 'sk_test_x'; });
  after(() => { restore('ONLINE_PAYMENTS_ENABLED', saved.on); restore('STRIPE_SECRET_KEY', saved.key); });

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
    // Sponsorships: the module is their door (upstream); it does not also need the plan feature (owner ruling 2026-12-16).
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
      /data\?\.flow === 'sponsorship' \|\| data\?\.flow === 'event' \|\| data\?\.flow === 'camp' \? \[\.\.\.refunds\]\.sort\(\(a, b\) => a\.created - b\.created\)/);
  });
  it('the unmatched notice it raised is done once the event payment carries the refund', () => {
    const resolver = readCode('lib/needs-attention.ts');
    const at = resolver.indexOf('const cardRefundUnmatched');
    const own = resolver.slice(at, resolver.indexOf('\n};', at));
    // Asked by `stripe_refund_id` through the resolver's one `ask` (camps Session 4 put the five reads in one Promise.all).
    assert.match(own, /const ask = <T,>\(table: string, cols: string\) => \(ids\.length \? rowsIn<T>\(table, cols, 'stripe_refund_id', ids\)/);
    assert.match(own, /ask<IdState>\('club_event_refunds', 'stripe_refund_id, status'\)/);
    assert.match(own, /const onEvent = new Set\(eventRows\.filter\(f => f\.status !== 'void'\)/);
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

/**
 * Session C (C10, C4): Stripe's message door, the gate on each path, a stuck refund. The webhook and the sweeps reach Stripe and
 * the database, so they are held by reading the source; the gate and the staff report are pure, so they run.
 */
describe('C10 (a) — Stripe\'s message door', () => {
  const HOOK = readCode('app/api/payments/connect-webhook/route.ts');
  it('refuses a message with no signature, or a bad one, before it logs or lands anything', () => {
    assert.match(HOOK, /if \(!sig\) return NextResponse\.json\(\{ error: 'No signature' \}, \{ status: 400 \}\);/);
    assert.match(HOOK, /try \{\s*event = constructConnectEvent\(rawBody, sig, secret\);\s*\} catch \{\s*return NextResponse\.json\(\{ error: 'Bad signature' \}, \{ status: 400 \}\);\s*\}/);
    const signed = HOOK.indexOf('constructConnectEvent(');
    for (const later of ['openConnectEvent(', 'landCheckoutSession(', 'applyRefundEvent(']) assert.ok(HOOK.indexOf(later) > signed, `${later} after the signature`);
  });
  it('answers a kind of event it does not handle with "received" (Stripe stops sending it again)', () => {
    assert.match(HOOK, /default:\s*break;\s*\}/);
    assert.match(HOOK, /await markConnectEventProcessed\(event\.id\);\s*return NextResponse\.json\(\{ received: true \}\);\s*\}, \{ route: '\/api\/payments\/connect-webhook' \}\);/);
  });
  it('never reads the launch switch or the plan: money Stripe already took still lands', () => {
    assert.doesNotMatch(HOOK, /onlinePaymentsOn\(|ONLINE_PAYMENTS_ENABLED|clubCanTakePayments\(/);
  });
});

describe('C4 (L3) — a completed page we opened, with no record, is reported to platform staff (owner ruling 2026-12-16)', () => {
  const OURS = '6f1c2b8e-1d2a-4c3b-9e4f-0a1b2c3d4e5f';
  it('reports only a page carrying our record\'s id, and names the flow in the database\'s own words', () => {
    assert.equal(paidPageWithNoRecord({ id: 'cs_1', metadata: {} }, 'acct_1'), null, 'a club\'s own Checkout page stays silent');
    assert.equal(paidPageWithNoRecord({ id: 'cs_1', metadata: null }, 'acct_1'), null);
    assert.equal(paidPageWithNoRecord({ id: 'cs_1', metadata: { online_payment_id: 'order-42' } }, 'acct_1'), null, 'not our id');
    const flows: [Record<string, string>, string][] = [
      [{ team_id: 't' }, 'tournament_team'], [{ signup_key: 'k' }, 'league_signup'], [{ sponsor_deal_id: 'd' }, 'sponsorship'], [{ flow: 'event' }, 'event'], [{ flow: 'camp' }, 'camp'], [{}, 'unknown'],
      // The metadata lives on the club's own account: a flow it typed is never copied as text (review 2026-12-16).
      [{ flow: 'Pat Smith, 555-0100' }, 'unknown'],
    ];
    for (const [meta, flow] of flows) assert.equal(paidPageWithNoRecord({ id: 'cs_1', metadata: { online_payment_id: OURS, ...meta } }, 'acct_1')?.flow, flow);
  });
  it('carries ids only, never the payer (the Data Terms: no person\'s information to a service)', () => {
    const lost = paidPageWithNoRecord({ id: 'cs_9', metadata: { online_payment_id: OURS, team_id: 't', payer_name: 'Pat', email: 'p@x.ca' } }, 'acct_9');
    assert.deepEqual(Object.keys(lost ?? {}).sort(), ['accountId', 'flow', 'onlinePaymentId', 'sessionId']);
    assert.equal(paidPageNoRecordMessage(lost!), `A completed Stripe page we opened has no record on its account: session cs_9, account acct_9, our payment ${OURS}, flow tournament_team`);
  });
  it('each lost page is an error group of its own, so a second one alerts instead of folding into the first', () => {
    const a = paidPageNoRecordError(paidPageWithNoRecord({ id: 'cs_live_a1Bc', metadata: { online_payment_id: OURS, team_id: 't' } }, 'acct_1Aa')!);
    const b = paidPageNoRecordError(paidPageWithNoRecord({ id: 'cs_live_z9Yx', metadata: { online_payment_id: OURS, team_id: 't' } }, 'acct_1Aa')!);
    const group = (e: Error) => fingerprint({ route: '/api/payments/connect-webhook', errorName: e.name, stack: e.stack });
    assert.notEqual(group(a), group(b));
    assert.equal(group(a), group(paidPageNoRecordError(paidPageWithNoRecord({ id: 'cs_live_a1Bc', metadata: { online_payment_id: OURS, team_id: 't' } }, 'acct_1Aa')!)), 'the same page again is the same issue');
  });
  it('the webhook reports it only on the landing\'s "unknown", as a side issue, and still answers received', () => {
    const HOOK = readCode('app/api/payments/connect-webhook/route.ts');
    assert.match(HOOK, /const outcome = await landCheckoutSession\(account, session\.id\);/);
    assert.match(HOOK, /const lost = outcome === 'unknown' \? paidPageWithNoRecord\(session, account\) : null;/);
    // Each field named: a field added to the report later is not sent by itself.
    assert.match(HOOK, /await captureError\(paidPageNoRecordError\(lost\), \{[\s\S]*?marksRequestCaptured: false,[\s\S]*?requestContext: \{ stripeEvent: event\.id, sessionId: lost\.sessionId, accountId: lost\.accountId, onlinePaymentId: lost\.onlinePaymentId, flow: lost\.flow \},/);
    const report = HOOK.indexOf('paidPageNoRecordError(lost)');
    assert.match(HOOK.slice(report, HOOK.indexOf("case '", report)), /\}\s*break;/, 'then the case ends');
    // A report that threw would land in the route's catch: a 500, and Stripe sending the event again. It cannot throw.
    assert.match(readCode('lib/observability/capture.ts'), /export async function captureError\(err: unknown, opts: CaptureOptions = \{\}\): Promise<void> \{\s*try \{/);
  });
});

describe('C10 (b) — the gate under each path\'s options, run (the C1 pins above hold that each path makes this call)', () => {
  const saved = { on: process.env.ONLINE_PAYMENTS_ENABLED, key: process.env.STRIPE_SECRET_KEY };
  before(() => { process.env.ONLINE_PAYMENTS_ENABLED = 'true'; process.env.STRIPE_SECRET_KEY = 'sk_test_x'; });
  after(() => { restore('ONLINE_PAYMENTS_ENABLED', saved.on); restore('STRIPE_SECRET_KEY', saved.key); });

  type Org = Parameters<typeof clubCanTakePayments>[0];
  /** Each path's call with its options, as the C1 pins above hold it in its source (this runs the gate; it does not run the
   *  paths, whose own refusals sit between). Team and house league read the plan LAST: a plan or cancel refusal after the
   *  gate's yes reads as the switch being off to the family (12d-2 ask 4). The tournament's yes/no and the house-league desk ask
   *  with no options (plan first), as `plain`. */
  const lastPlan = (org: Org, a: PayoutsAccountFacts | null) => clubCanTakePayments(org, a, { plan: false }) ?? (planRefusal(org) ? 'switch_off' : null);
  const PATH_GATE: Record<string, (org: Org, a: PayoutsAccountFacts | null) => string | null> = {
    tournament_team: lastPlan,
    league_signup: lastPlan,
    event: (org, a) => clubCanTakePayments(org, a, { termsAgreed: true }),
    sponsorship: (org, a) => clubCanTakePayments(org, a, { feature: false }),
    plain: (org, a) => clubCanTakePayments(org, a),
  };
  it('every path takes payments for a club on a plan with them and an account taking them', () => {
    for (const [path, gate] of Object.entries(PATH_GATE)) assert.equal(gate(club, taking), null, path);
  });
  it('every path refuses a cancelled club, a switch turned off and an account not taking payments', () => {
    for (const [path, gate] of Object.entries(PATH_GATE)) {
      assert.notEqual(gate({ ...club, subscriptionStatus: 'canceled' }, taking), null, `${path}: cancelled`);
      assert.notEqual(gate(club, null), null, `${path}: no account`);
      assert.notEqual(gate(club, { ...taking, cardPayments: 'restricted' }), null, `${path}: card payments off`);
      process.env.ONLINE_PAYMENTS_ENABLED = 'false';
      try { assert.equal(gate(club, taking), 'switch_off', `${path}: the switch`); } finally { process.env.ONLINE_PAYMENTS_ENABLED = 'true'; }
    }
  });
  it('a plan without online payments: refused on every path but the sponsor\'s (owner ruling 2026-12-16, different on purpose)', () => {
    const noFeature = { ...club, planId: 'tournament' } as const;
    for (const path of ['tournament_team', 'league_signup', 'event', 'plain']) assert.notEqual(PATH_GATE[path](noFeature, taking), null, path);
    assert.equal(PATH_GATE.sponsorship(noFeature, taking), null, 'the sponsorship module alone opens it');
  });
});

describe('C10 (c) — a refund left on its way is settled by the daily job, on every path', () => {
  const DAILY = readCode('app/api/platform-admin/stripe-fees-daily/route.ts');
  const LANDING = readCode('lib/online-payment-landing.ts');
  const EVENTS = readCode('lib/club-event-refund-server.ts');
  const SWEEPS = {
    tournament_team: { step: /run\('card_refunds', \(\) => sweepStuckCardRefunds\(now\)\)/, body: () => ownBody(LANDING, 'sweepStuckCardRefunds') },
    league_signup: { step: /run\('card_refunds', \(\) => sweepStuckCardRefunds\(now\)\)/, body: () => ownBody(LANDING, 'sweepStuckCardRefunds') },
    event: { step: /run\('event_refunds', \(\) => sweepClubRefunds\(now\)\)/, body: () => ownBody(EVENTS, 'sweepClubRefunds') },
    sponsorship: { step: /run\('sponsor_refunds', \(\) => sweepStuckSponsorRefunds\(now\)\)/, body: () => ownBody(LANDING, 'sweepStuckSponsorRefunds') },
  };
  it('each path\'s sweep is a step of the daily job', () => {
    for (const [path, s] of Object.entries(SWEEPS)) assert.match(DAILY, s.step, path);
  });
  it('a refund Stripe was never asked for (a crash between our record and Stripe) is asked again', () => {
    assert.match(SWEEPS.tournament_team.body(), /\.in\('online_payments\.flow', \['tournament_team', 'league_signup'\]\)/);
    for (const path of ['tournament_team', 'sponsorship'] as const) {
      const body = SWEEPS[path].body();
      assert.match(body, /\.eq\('status', 'pending'\)\.is\('stripe_refund_id', null\)/, path);
      assert.match(body, /refund = await refundToCard\(\{/, `${path}: asked with our own id, so a refund Stripe already made is returned, never doubled`);
    }
    assert.match(SWEEPS.event.body(), /if \(!r\.stripe_refund_id\) \{[\s\S]*?await makeClubRefund\(r\.id\)/);
  });
  it('a refund Stripe accepted and has not finished a day on is read again from Stripe: team, house league, events', () => {
    assert.match(SWEEPS.tournament_team.body(), /const refund = await retrieveRefund\(op\.stripe_account_id, s\.stripe_refund_id\);/);
    assert.match(SWEEPS.event.body(), /const s = await retrieveRefund\(op\.stripe_account_id as string, r\.stripe_refund_id\);/);
    // Owner ruling 2026-12-16 (Session C call 2), built in the Stage 5 follow-up Session A: the sponsor's too, settled by its own
    // once-only settle, only when Stripe no longer says pending, and only the app's own (a refund made in Stripe has its catch-up).
    assert.match(SWEEPS.sponsorship.body(), /const refund = await retrieveRefund\(op\.stripe_account_id, s\.stripe_refund_id\);\s*if \(refund\.status !== 'pending'\) \{ await settleSponsorRefund\(s\.org_id, s\.id, refund\); reread\+\+; \}/);
    assert.match(SWEEPS.sponsorship.body(), /from\('club_sponsor_deal_refunds'\)[\s\S]*?\.eq\('origin', 'app'\)\.eq\('status', 'pending'\)\.not\('stripe_refund_id', 'is', null\)\.lt\('created_at', dayAgo\)/);
  });
  it('a refund asked again waits while the switch is off or a dispute is open, on every path (call 1, owner 2026-12-16)', () => {
    const waits = /if \(!asking \|\| \(await disputedPayments\(\[op\.id\]\)\)\.size\) \{ waiting\+\+; continue; \}/;
    for (const path of ['tournament_team', 'sponsorship'] as const) {
      assert.match(SWEEPS[path].body(), /const asking = onlinePaymentsOn\(\);/, path);
      assert.match(SWEEPS[path].body(), waits, path);
    }
    // Only the re-ask waits: the wait sits after the look for a refund Stripe already made (money already gone is still settled).
    const sponsor = SWEEPS.sponsorship.body();
    const look = sponsor.indexOf('.find(x => x.metadata?.refund_id === row.id)');
    assert.ok(look >= 0, 'the look for a refund Stripe already made is still there');
    assert.ok(look < sponsor.search(waits), 'the wait comes after the look');
  });
});

describe('Call 7 — a read on the Connect webhook\'s path that failed is retried, never read as "nothing there" (owner 2026-12-16)', () => {
  const LANDING = readCode('lib/online-payment-landing.ts');
  const HOOK = readCode('app/api/payments/connect-webhook/route.ts');
  it('the landing throws on a failed read of the payment, before it can answer "unknown"', () => {
    const inner = ownBody(LANDING, 'landCheckoutSessionInner');
    assert.match(inner, /const \{ data, error: readError \} = await supabaseAdmin\s*\.from\('online_payments'\)/);
    assert.ok(inner.indexOf("if (readError) throw new Error(") > 0, 'throws on the error');
    assert.ok(inner.indexOf("if (readError) throw") < inner.indexOf("return 'unknown'"), 'before the "unknown" answer');
  });
  it('the one helper throws on an error and hands back the data otherwise', () => {
    assert.match(between(LANDING, 'function readOrRetry<T>(', '\n}\n'), /if \(res\.error\) throw new Error\(`\$\{what\} will retry: \$\{res\.error\.message\}`\);\s*return res\.data;/);
  });
  it('each first read on the webhook\'s other paths goes through it', () => {
    const through: Array<[string, number]> = [
      ['returnDebit', 1], ['reverseDebit', 2], ['applyCardDispute', 2], ['bookDisputeFee', 2], ['expireCheckoutSession', 1],
      ['applyRefundEvent', 2], ['recordTeamDashboardRefund', 1], ['recordLeagueDashboardRefund', 2],
    ];
    for (const [fn, n] of through) {
      const reads = ownBody(LANDING, fn).match(/readOrRetry\(/g)?.length ?? 0;
      assert.ok(reads >= n, `${fn}: ${reads} of ${n} reads retried`);
    }
    // The refund event's first read already threw (unchanged).
    assert.match(ownBody(LANDING, 'applyRefundEvent'), /if \(opError\) throw new Error\(opError\.message\);/);
    // The event refunds' doors (reached from the refund event): a failed read is not "not this door's".
    assert.equal(ownBody(readCode('lib/club-event-card-server.ts'), 'settleEventRefundEvent').match(/throw new Error\(`Event refund will retry/g)?.length, 2);
    assert.equal(ownBody(readCode('lib/club-event-refund-server.ts'), 'applyClubRefundEvent').match(/throw new Error\(`Event refund will retry/g)?.length, 2);
  });
  it('the webhook still answers 500 from its catch, so Stripe sends the event again', () => {
    assert.match(HOOK, /\} catch \(err\) \{\s*await Promise\.all\(\[markConnectEventFailed\(event\.id, err\), captureError\(err, [^\n]*\)\]\);\s*return NextResponse\.json\(\{ error: 'Processing failed' \}, \{ status: 500 \}\);/);
  });
});
