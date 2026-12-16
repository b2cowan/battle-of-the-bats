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
  ACCOUNT_CLOSED_REASON, HANDED_OVER_REASON, PAYER_STOPPED_REASON, PLANS_YOU_PAY_FOR_WORDS, TEAM_PAYER_WORDS, cardHolderToAsk, firstName, keepPlanRefusal,
  payerCardState, payerGateRefusal, teamCheckoutTrialDays, teamWasPaidFor,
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

  it('a payer who closed their account: nobody renews their card, however the plan was stopped (owner 2026-12-16)', () => {
    for (const reason of [PAYER_STOPPED_REASON, 'too expensive', ACCOUNT_CLOSED_REASON]) {
      assert.equal(ask({ pendingReason: reason, door: 'operator', actorUserId: null, closedCard: true }), 'not_the_payer', `${reason}: staff`);
    }
    // A club has no coach payer: the person whose close wrote the ending is the one asked about.
    assert.equal(ask({ coachPayerUserId: undefined, door: 'operator', actorUserId: null, closedCard: true }), 'not_the_payer');
    // After the wipe the team's payer is blank: staff may not renew it either.
    assert.equal(ask({ coachPayerUserId: null, door: 'operator', actorUserId: null }), 'not_the_payer');
  });

  it('whose account Keep checks: the team’s payer, or on a club whoever’s close stopped the plan', () => {
    const byClose = { reason: ACCOUNT_CLOSED_REASON, createdBy: PAYER };
    assert.equal(cardHolderToAsk({ coachPayerUserId: PAYER, pending: null }), PAYER);
    assert.equal(cardHolderToAsk({ coachPayerUserId: undefined, pending: byClose }), PAYER);
    assert.equal(cardHolderToAsk({ coachPayerUserId: undefined, pending: { ...byClose, createdBy: null } }), null, 'wiped');
    assert.equal(cardHolderToAsk({ coachPayerUserId: undefined, pending: { reason: 'too expensive', createdBy: PAYER } }), undefined);
    assert.equal(cardHolderToAsk({ coachPayerUserId: null, pending: null }), undefined, 'the null-payer rule refuses that one');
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
    assert.match(body, /TEAM_PAYER_WORDS\.notYours\(notPayer\.name, notPayer\.billed, notPayer\.payerOwns\)/);
    assert.match(body, /const showChanges = showChangesForPlan && !notPayer;/);
    assert.match(readCode('app/api/billing/cancel/preflight/route.ts'), /readTeamPayerView\(ctx\.org, ctx\.user\.id\)/);
  });

  it('the words say whose card it is, and never a price or plan name', () => {
    assert.equal(TEAM_PAYER_WORDS.notYours('Sam', true), 'The card and invoices are Sam’s until you take the plan up with your own card. Sam finds them under Account › Plans you pay for.');
    assert.equal(TEAM_PAYER_WORDS.notYours('Chris', true), 'The card and invoices are Chris’ until you take the plan up with your own card. Chris finds them under Account › Plans you pay for.');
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

describe('no free trial on a team that was already paid for (S3-7, owner 2026-12-14)', () => {
  const days = (over: Partial<Parameters<typeof teamCheckoutTrialDays>[0]>) =>
    teamCheckoutTrialDays({ planTrialDays: 14, keepPremium: false, returningCustomer: false, teamPaidBefore: false, ...over });
  it('a handed-over team taken up on a brand-new customer gets no trial', () => {
    assert.equal(teamWasPaidFor({ stripeSubscriptionId: 'sub_old_payer' }), true);
    assert.equal(days({ teamPaidBefore: teamWasPaidFor({ stripeSubscriptionId: 'sub_old_payer' }) }), 0);
  });
  it('a team never paid for, on a new customer, keeps the plan\'s trial as today', () => {
    assert.equal(teamWasPaidFor({ stripeSubscriptionId: null }), false);
    assert.equal(teamWasPaidFor(null), false, 'a brand-new team has no workspace yet');
    assert.equal(days({}), 14);
  });
  it('Keep Premium and a returning customer stay without a trial; a plan with no trial gives none', () => {
    assert.equal(days({ keepPremium: true }), 0);
    assert.equal(days({ returningCustomer: true }), 0);
    assert.equal(days({ planTrialDays: 0 }), 0);
  });
  it('the team checkout asks it, after the reactivation check', () => {
    const route = readCode('app/api/billing/create-team-checkout/route.ts');
    assert.ok(route.indexOf('reactivatedTeamWasPaidFor(checkoutRequest.reactivateOrgSlug)') > route.indexOf('checkTeamReactivation('));
    assert.match(route, /trial_period_days: trialDays/);
  });
});

describe('Account › Plans you pay for (S3-6, four asks ruled as recommended 2026-12-14)', () => {
  const W = PLANS_YOU_PAY_FOR_WORDS;
  it('the card states: a live plan renews, fails, or won\'t renew; a plan Stripe ended or someone else took up is Ended', () => {
    assert.equal(payerCardState({ live: true, subscriptionStatus: 'active', pendingEnding: false }), 'renews');
    assert.equal(payerCardState({ live: true, subscriptionStatus: 'trialing', pendingEnding: false }), 'renews');
    assert.equal(payerCardState({ live: true, subscriptionStatus: 'active', pendingEnding: true }), 'wont_renew');
    assert.equal(payerCardState({ live: true, subscriptionStatus: 'past_due', pendingEnding: false }), 'payment_failed');
    assert.equal(payerCardState({ live: true, subscriptionStatus: 'canceled', pendingEnding: true }), 'ended');
    assert.equal(payerCardState({ live: false, subscriptionStatus: 'active', pendingEnding: false }), 'ended', 'the new owner took it up');
  });
  it('the payer\'s own stop: the owner may not renew it on the payer\'s card; support may, at the payer\'s request (no Keep on their page)', () => {
    assert.equal(keepPlanRefusal({ coachPayerUserId: PAYER, pendingReason: PAYER_STOPPED_REASON, door: 'owner', actorUserId: NEW_OWNER }), 'not_the_payer');
    assert.equal(keepPlanRefusal({ coachPayerUserId: PAYER, pendingReason: PAYER_STOPPED_REASON, door: 'operator', actorUserId: null }), null);
  });
  it('the owner\'s plan page points at Account only when the payer no longer owns the team', () => {
    assert.equal(TEAM_PAYER_WORDS.notYours('Sam Rivera', true, true), 'The card and invoices are Sam Rivera’s until you take the plan up with your own card.');
  });
  it('the words, as drawn', () => {
    assert.equal(W.rowSub(['U13 Ospreys', 'U11 Kestrels']), 'U13 Ospreys and 1 more');
    assert.equal(W.rowSub(['U13 Ospreys']), 'U13 Ospreys');
    assert.equal(W.wontRenew('Sam Rivera', 'Mar 3, 2027'), 'Your card won’t be charged again. Sam takes the plan up with their own card on Mar 3, 2027.');
    assert.equal(W.stopTitle('U15 Falcons'), 'Stop renewing U15 Falcons?');
    assert.equal(W.stopOwner('Jo Okafor'), 'Jo Okafor owns the team and is told by email. Jo can take the plan up with their own card when it ends.');
    assert.equal(W.stopped('Dec 14'), 'You stopped it renewing on Dec 14. Your card won’t be charged again.');
    assert.equal(firstName('Madonna'), 'Madonna');
    assert.equal(TEAM_PAYER_WORDS.notYours(null, true), 'The card and invoices are the payer’s until you take the plan up with your own card. The payer finds them under Account › Plans you pay for.');
  });
  it('no Keep my plan on the page (ask 1); Stop renewing only where the server says the plan renews on a real subscription', () => {
    const client = readCode('app/(consumer)/account/plans/PlansClient.tsx');
    assert.doesNotMatch(client, /keep/i);
    assert.match(client, /\{card\.canStop && \(/);
    assert.match(readCode('lib/team-payer-server.ts'), /canStop: state === 'renews' && hasRealSubscription\(/);
  });
  it('Stripe\'s page opens on the payer\'s narrower setup, after the payer gate, and comes back to the page', () => {
    const route = readCode('app/api/account/plans-you-pay-for/portal/route.ts');
    assert.ok(route.indexOf('payerAccessFor(user.id, orgId)') < route.indexOf('billingPortal.sessions.create'));
    assert.match(route, /ourPayerPortalConfigurationId\(stripe\)/);
    assert.doesNotMatch(route, /ourPortalConfigurationId/);
    assert.match(route, /customer: access\.customerId/);
    assert.match(route, /const RETURN_PATH = '\/account\/plans';/);
  });
  it('Stop renewing: the payer gate, a live plan on their card, its own reason, and the owners\' own email (never the "ends on" one)', () => {
    const route = readCode('app/api/account/plans-you-pay-for/stop/route.ts');
    assert.ok(route.indexOf('payerAccessFor(user.id, orgId)') < route.indexOf('scheduleEnding('));
    assert.match(route, /account\.coachPayerUserId !== user\.id \|\| !hasRealSubscription\(account\) \|\| await readPendingEnding\(orgId\)/);
    assert.match(route, /\{ reason: PAYER_STOPPED_REASON, notifyOwner: false \}/);
    assert.match(route, /await tellOwnersPayerStopped\(/);
    // The owners' email lives in one place, shared with a close that stops the plan (Close my account, Stage 4 ask).
    const send = readCode('lib/team-payer-server.ts');
    assert.match(send, /kind: 'team_plan_stopped_by_payer'/);
    assert.match(send, /await sendEmail\(/);
  });
  it('the row and the rail entry show only to a payer (ask 4)', () => {
    assert.match(readCode('app/(consumer)/account/page.tsx'), /\{payerTeams\.length > 0 && \(/);
    assert.match(readCode('app/(consumer)/account/AccountRail.tsx'), /payerOnly: true/);
    assert.match(readCode('app/(consumer)/account/layout.tsx'), /paysForPlans=\{paysForPlans\}/);
  });
  it('the read checks every organization is a coach team, and leaves out a team the person owns again', () => {
    const code = readCode('lib/team-payer-server.ts');
    assert.match(code, /if \(!isTeamWorkspaceOrg\(\{ accountKind: org\.account_kind, planId: org\.plan_id \}\)\) continue;/);
    assert.match(code, /if \(ownerUserIds\.includes\(userId\)\) continue;/);
  });
});

describe('a plan never paid for is never worded as paid (/legal 2026-12-16)', () => {
  const W = PLANS_YOU_PAY_FOR_WORDS;
  it('the Stop renewing window: a trial and a retried payment', () => {
    assert.equal(W.stopBody('Mar 3, 2027', 'trial'), 'The team’s plan won’t renew on your card. Its free trial runs to Mar 3, 2027, and you won’t be charged.');
    assert.equal(W.stopBody('Mar 3, 2027', 'retrying'), 'The team’s plan won’t renew on your card. A payment that hasn’t gone through may still be taken.');
    assert.equal(W.stopBody('Mar 3, 2027'), 'The team’s plan won’t renew on your card. It stays paid through Mar 3, 2027 and isn’t refunded.');
  });
  it('the owners’ email is told the plan is unpaid', () => {
    assert.match(readCode('app/api/account/plans-you-pay-for/stop/route.ts'), /unpaid: !!planStanding\(account\.subscriptionStatus\)/);
  });
  it('both hand-over emails have their own trial and retried lines', () => {
    const email = readCode('lib/email.ts');
    for (const name of ['teamHandedOverToYouHtml', 'teamHandedOverByYouHtml']) {
      const from = email.indexOf(`export function ${name}(`);
      const body = email.slice(from, email.indexOf('return wrap(', from));
      assert.match(body, /p\.plan\.standing === 'trial'/);
      assert.match(body, /p\.plan\.standing === 'retrying'/);
      assert.match(body, /may still be taken/);
    }
  });
});
