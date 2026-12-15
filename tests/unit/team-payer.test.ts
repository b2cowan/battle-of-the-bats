/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * A PAID COACH TEAM'S CARD, INVOICES AND RENEWAL BELONG TO THE PERSON WHO PAID (Close my account, Stage 3; ruling S3-1;
 * /accounting must-fixes 1, 3, 4 and recommendation 6). lib/team-payer.ts is the rule; this holds it as behaviour (Keep my
 * plan at every door, the plan page's gate) and holds every door to asking it (the portal, plan moves, a club purchase, the
 * plan page, the team checkout's date answer, the wipe's Stripe address).
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readCode } from './_source-code.ts';
import {
  ACCOUNT_CLOSED_REASON, HANDED_OVER_REASON, TEAM_PAYER_WORDS, keepPlanRefusal, payerGateRefusal,
} from '../../lib/team-payer.ts';

const PAYER = 'payer-1';
const NEW_OWNER = 'owner-2';

describe('Keep my plan is the payer\'s alone on a coach-paid team (must-fix 3)', () => {
  const ask = (over: Partial<Parameters<typeof keepPlanRefusal>[0]>) =>
    keepPlanRefusal({ coachPayerUserId: PAYER, pendingReason: null, door: 'owner', actorUserId: PAYER, ...over });

  it('a handed-over or closed plan: refused to everyone but the payer, staff included', () => {
    for (const reason of [HANDED_OVER_REASON, ACCOUNT_CLOSED_REASON]) {
      assert.equal(ask({ pendingReason: reason, actorUserId: NEW_OWNER }), 'not_the_payer', `${reason}: the new owner`);
      assert.equal(ask({ pendingReason: reason, door: 'operator', actorUserId: null }), 'not_the_payer', `${reason}: staff`);
      assert.equal(ask({ pendingReason: reason, door: 'system', actorUserId: NEW_OWNER }), 'not_the_payer', `${reason}: system for someone else`);
      assert.equal(ask({ pendingReason: reason }), null, `${reason}: the payer`);
    }
  });

  it('the close\'s undo passes: the system door, the payer', () => {
    assert.equal(ask({ pendingReason: ACCOUNT_CLOSED_REASON, door: 'system', actorUserId: PAYER }), null);
  });

  it('wider than the two reasons, on purpose: an owner who is not the payer never renews someone else\'s card', () => {
    // A team whose owner set it to end BEFORE handing it over keeps that ending's own reason.
    assert.equal(ask({ pendingReason: 'too expensive', actorUserId: NEW_OWNER }), 'not_the_payer');
    assert.equal(ask({ pendingReason: null, actorUserId: NEW_OWNER }), 'not_the_payer');
    // Staff keeping an ordinary ending (a coach who asked support) is unchanged.
    assert.equal(ask({ pendingReason: 'too expensive', door: 'operator', actorUserId: null }), null);
  });

  it('Stripe\'s own doors are the payer by definition; a club or a club-paid portal has no payer rule; a null payer refuses', () => {
    assert.equal(ask({ pendingReason: HANDED_OVER_REASON, door: 'stripe_portal', actorUserId: null }), null);
    assert.equal(ask({ pendingReason: HANDED_OVER_REASON, door: 'stripe', actorUserId: null }), null);
    assert.equal(ask({ coachPayerUserId: undefined, actorUserId: NEW_OWNER }), null);
    assert.equal(ask({ coachPayerUserId: null }), 'not_the_payer');
  });

  it('every door asks it: the rule sits inside keepEnding, before Stripe is touched', () => {
    const code = readCode('lib/plan-ending.ts');
    const keep = code.slice(code.indexOf('export async function keepEnding'));
    assert.ok(keep.indexOf('keepPlanRefusal(') > 0 && keep.indexOf('keepPlanRefusal(') < keep.indexOf('retrieveSubscription('));
    const server = readCode('lib/plan-ending-server.ts');
    assert.match(server, /if \(ws\?\.billing_mode === 'team_direct'\) coachPayerUserId = ws\.billing_owner_user_id \?\? null;/);
  });
});

describe('the card, invoices and plan changes open only for the payer (must-fix 1)', () => {
  it('pure: a club is never refused; on a coach team only the billing owner; a null billing owner refuses', () => {
    assert.equal(payerGateRefusal(null, NEW_OWNER), null);
    assert.equal(payerGateRefusal({ billingMode: 'team_direct', billingOwnerUserId: PAYER }, PAYER), null);
    assert.equal(payerGateRefusal({ billingMode: 'team_direct', billingOwnerUserId: PAYER }, NEW_OWNER), 'not_the_payer');
    assert.equal(payerGateRefusal({ billingMode: 'team_direct', billingOwnerUserId: null }, NEW_OWNER), 'not_the_payer');
    // /review: a club-paid team, and staff free time nobody paid for, have no person's billing record behind them.
    for (const billingMode of ['org_team_addon', 'club_included']) {
      assert.equal(payerGateRefusal({ billingMode, billingOwnerUserId: null, stripeCustomerId: 'cus_club' }, NEW_OWNER), null, billingMode);
    }
    assert.equal(payerGateRefusal({ billingMode: 'platform_override', billingOwnerUserId: PAYER, stripeCustomerId: null }, NEW_OWNER), null, 'free time never paid for');
    assert.equal(payerGateRefusal({ billingMode: 'platform_override', billingOwnerUserId: PAYER, stripeCustomerId: 'cus_payer' }, NEW_OWNER), 'not_the_payer', 'free time after paying: the old invoices are still the payer\'s');
  });

  it('/review: cancelling the running plan is the payer\'s too (the owner check, then the payer gate, before anything else)', () => {
    const code = readCode('app/api/billing/cancel/confirm/route.ts');
    const at = code.indexOf('refuseNonPayer(ctx.org, ctx.user.id)');
    assert.ok(at > code.indexOf("if (ctx.role !== 'owner') return forbidden();") && at < code.indexOf('runningPortalFreeTime(ctx.org.id)'));
  });

  it('the billing portal asks after the owner check and before Stripe', () => {
    const code = readCode('app/api/billing/portal/route.ts');
    const at = code.indexOf('refuseNonPayer(auth.org, auth.user.id)');
    assert.ok(at > code.indexOf("requireCapability(auth, 'billing')"));
    assert.ok(at < code.indexOf('createCardSetupSession('));
    assert.ok(at < code.indexOf('billingPortal.sessions.create('));
  });

  it('a plan move, its preview and undoing a scheduled move are the payer\'s; reading what moves exist is not', () => {
    const move = readCode('app/api/billing/move/route.ts');
    const post = move.slice(move.indexOf('export const POST'), move.indexOf('export const DELETE'));
    const del = move.slice(move.indexOf('export const DELETE'));
    const get = move.slice(move.indexOf('export const GET'), move.indexOf('export const POST'));
    assert.match(post, /authorizeMove\([^)]*\{ payerOnly: true \}\)/);
    assert.match(del, /authorizeMove\(orgSlug, \{ payerOnly: true \}\)/);
    assert.doesNotMatch(get, /payerOnly/);
    assert.match(readCode('app/api/billing/move/preview/route.ts'), /\{ payerOnly: true \}/);
    assert.match(readCode('lib/plan-move-route.ts'), /if \(opts\.payerOnly\) \{\s*const notPayer = await refuseNonPayer\(auth\.org, auth\.user\.id\);/);
  });

  it('a club purchase from a coach team never lands on someone else\'s billing record', () => {
    const code = readCode('app/api/billing/create-checkout/route.ts');
    const at = code.indexOf('refuseNonPayer(auth.org, auth.user.id)');
    assert.ok(at > 0 && at < code.indexOf('ensureStripeCustomer('));
  });

  it('the plan page: a fact where the card, invoices and Keep were, for an owner who is not the payer', () => {
    const body = readCode('components/billing/BillingBody.tsx');
    assert.match(body, /const notPayer = preflight\?\.payer && !preflight\.payer\.you \? preflight\.payer : null;/);
    assert.match(body, /const keepButton = pending && !notPayer && </);
    assert.match(body, /\{!notPayer && <button type="button" className="btn btn-outline" id="billing-manage-btn"/);
    assert.match(body, /TEAM_PAYER_WORDS\.notYours\(notPayer\.name, notPayer\.billed\)/);
    assert.match(body, /const showChanges = showChangesForPlan && !notPayer;/);
    assert.match(readCode('app/api/billing/cancel/preflight/route.ts'), /readTeamPayerView\(ctx\.org, ctx\.user\.id\)/);
  });

  it('the words say whose card it is, and never a price or plan name', () => {
    assert.equal(TEAM_PAYER_WORDS.notYours('Sam', true), 'The card and invoices are Sam’s until you take the plan up with your own card.');
    assert.equal(TEAM_PAYER_WORDS.notYours('Chris', true), 'The card and invoices are Chris’ until you take the plan up with your own card.');
    assert.match(TEAM_PAYER_WORDS.notYours(null, false), /your own card/);
    assert.equal(TEAM_PAYER_WORDS.takeUpOn('March 1, 2027'), 'You can take the plan up on March 1, 2027.');
  });
});

describe('no second live plan (must-fix 4) and the wipe\'s Stripe address (recommendation 6)', () => {
  it('a new owner taking up the team before the date is told the date, not "one portal per account"', () => {
    const code = readCode('app/api/billing/create-team-checkout/route.ts');
    const refusal = code.indexOf("code: 'plan_still_running'");
    assert.ok(refusal > 0 && refusal < code.indexOf("code: 'portal_exists'"));
    assert.match(code, /facts\.billingMode === 'team_direct' && payerGateRefusal\(facts, userId\) === 'not_the_payer'/, 'only a coach-paid plan on someone else\'s card holds the take-up back (free time does not)');
    assert.match(TEAM_PAYER_WORDS.checkoutTooEarly('March 1, 2027'), /You can take the plan up on March 1, 2027\./);
  });

  it('after the date the pick-up makes the new owner\'s OWN Stripe customer: the buyer\'s customer is found by billing owner', () => {
    // A portal they are the billing owner of: none yet for a new owner, so their own customer is made (never the payer's).
    const route = readCode('app/api/billing/create-team-checkout/route.ts');
    assert.match(route, /async portalCustomerIds\(userId\) \{[\s\S]{0,200}\.eq\('billing_owner_user_id', userId\)/);
  });

  it('at the wipe, a coach team\'s Stripe customer has its address blanked, never moved to whoever owns the team now', () => {
    const code = readCode('lib/account-close-server.ts');
    // /review: a club's customer that also sits on a club-paid team is still the club's, and moves to its other owner.
    assert.match(code, /const clubOrgIds = \(orgs\.data \?\? \[\]\)\.map\(o => o\.id as string\)\.filter\(id => !teamOrgIds\.has\(id\)\);/);
    assert.match(code, /const billsACoachTeam = teamOrgIds\.size > 0 && clubOrgIds\.length === 0;\s*for \(const orgId of billsACoachTeam \? \[\] : orgIds\)/);
  });
});
