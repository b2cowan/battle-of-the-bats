/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * HANDING A COACH TEAM OVER — Close my account, Stage 3 B (CLOSE_MY_ACCOUNT_PLAN.md §6.2, rulings S3-1 and S3-4; plan §10
 * test 7's B half). lib/team-handover.ts is the logic only; here every step is an in-memory team whose owners, owner column,
 * billing owner and Stripe subscription a test can read after each step, so it can say: who was refused and that nothing
 * changed; the order of the writes and that the team is never without an owner; that the billing owner never moves; and that
 * a refused plan end puts everything back. The plan ends through lib/account-close.ts `endCoachPlan` and lib/plan-ending.ts
 * itself, against an in-memory subscription.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type Stripe from 'stripe';
import { readCode, sourceExists } from './_source-code.ts';
import {
  HANDOVER_REFUSAL, HANDOVER_STATUS, handOverTeam, handoverCallerRefusal, handoverEndsPlan, handoverTargetRefusal,
  type HandoverDeps, type HandoverTarget, type HandoverWorkspace,
} from '../../lib/team-handover.ts';
import { planOfOutcome } from '../../lib/team-handover.ts';
import { SUPPORT_TRANSFER_WORDS } from '../../lib/team-handover-words.ts';
import type { EndingAccount, EndingDeps, EndingIntent } from '../../lib/plan-ending.ts';

const ORG = 'ws-org-1';
const TEAM = 'team-1';
const OWNER = 'owner-1';
const COACH = 'coach-1';
const RENEWAL = '2027-03-01T05:00:00.000Z';
const NOW = new Date('2026-12-14T15:00:00.000Z');
const unix = (iso: string) => Math.floor(new Date(iso).getTime() / 1000);

type Member = { id: string; userId: string; role: string; status: string };
type Seat = NonNullable<HandoverTarget['seat']>;

function team(o: {
  ws?: Partial<HandoverWorkspace>;
  seat?: { userId: string; status: string } | null;
  /** The target's coaching role before the handover (their seat changes with it). */
  coachRole?: Seat['coachRole']; staffKind?: Seat['staffKind']; seatGone?: boolean;
  members?: Member[];
  closing?: boolean; unreachable?: boolean; ownsLive?: boolean; ownsFreeTime?: boolean;
  codeNeeded?: boolean; stripeRefuses?: boolean; failAt?: string;
} = {}) {
  const calls: string[] = [];
  const ws: HandoverWorkspace = {
    orgId: ORG, teamId: TEAM, primaryOwnerUserId: OWNER, billingOwnerUserId: OWNER, billingMode: 'team_direct',
    workspaceState: 'independent', freeTimeGivenAt: null, stripeCustomerId: 'cus_old', stripeSubscriptionId: 'sub_1', ...o.ws,
  };
  const members = new Map((o.members ?? [
    { id: 'om-owner', userId: OWNER, role: 'owner', status: 'active' },
    { id: 'om-coach', userId: COACH, role: 'coach', status: 'active' },
  ]).map(m => [m.id, { ...m }]));
  const coaching: Pick<Seat, 'coachRole' | 'staffKind'> = { coachRole: o.coachRole ?? 'assistant_coach', staffKind: o.staffKind ?? null };
  const intents = new Map<string, EndingIntent>();
  let sub = { id: 'sub_1', status: 'active', cancel_at_period_end: false, cancel_at: null, trial_end: null, schedule: null, metadata: {}, items: { data: [{ current_period_end: unix(RENEWAL) }] } } as unknown as Stripe.Subscription;
  const audits: Array<Record<string, unknown>> = [];
  const owners = () => [...members.values()].filter(m => m.role === 'owner' && m.status === 'active').map(m => m.userId);
  /** Every write records how many owners the team has right after it: never zero. */
  const ownerCounts: number[] = [];
  const step = (name: string) => {
    calls.push(name);
    if (o.failAt === name) throw new Error(`crash at ${name}`);
  };
  const unexpected = (name: string) => async () => { throw new Error(`unexpected ending call: ${name}`); };
  const ending: EndingDeps = {
    now: () => NOW, retentionDays: () => 365,
    async findPending(orgId) { return [...intents.values()].find(i => i.orgId === orgId && i.status === 'pending') ?? null; },
    async accountClosed() { return false; },
    findAppliedFor: unexpected('findAppliedFor'),
    async insertIntent(row) {
      const intent = { ...row, id: `intent-${intents.size + 1}`, appliedAt: null, endedEmailSentAt: null, endsOnEmailSentAt: null, reminderEmailSentAt: null, keptEmailSentAt: null, createdAt: NOW.toISOString() } as EndingIntent;
      intents.set(intent.id, intent);
      return intent;
    },
    async updateIntent(id, patch, onlyIf) {
      const cur = intents.get(id);
      if (!cur || !onlyIf.includes(cur.status)) return null;
      const { log, ...fields } = patch;
      const next = { ...cur, ...fields, changeLog: [...cur.changeLog, ...(log ?? [])] };
      intents.set(id, next);
      return next;
    },
    preflight: unexpected('preflight'), recordedFor: unexpected('recordedFor'), supersedeOthers: unexpected('supersedeOthers'),
    insertRecords: unexpected('insertRecords'), archive: unexpected('archive'), slotHolders: unexpected('slotHolders'),
    setPlan: unexpected('setPlan'), closePayPagesIfPlanHasNone: unexpected('closePayPagesIfPlanHasNone'),
    writeDowngradedEvent: unexpected('writeDowngradedEvent'), suspend: unexpected('suspend'),
    closePayPages: unexpected('closePayPages'), writeEndedEvent: unexpected('writeEndedEvent'), sendEndedEmail: unexpected('sendEndedEmail'),
    async freePlanGrant() { return null; },
    async claimEmail() { return null; },
    async releaseEmail() { /* nothing claimed */ },
    async sendEndingEmail() { calls.push('plan:email'); return 'sent'; },
    clearEndedSubscription: unexpected('clearEndedSubscription'),
    async retrieveSubscription() { return sub; },
    async scheduleCancel() {
      calls.push('stripe:schedule');
      if (o.stripeRefuses) throw new Error('Stripe said no');
      sub = { ...sub, cancel_at_period_end: true } as Stripe.Subscription;
      return sub;
    },
    async clearCancel() { calls.push('stripe:clear'); sub = { ...sub, cancel_at_period_end: false } as Stripe.Subscription; return sub; },
    releaseSchedule: unexpected('releaseSchedule'),
    async rescheduleMove() { return { ok: true as const }; },
  };
  const account = (): EndingAccount => ({
    orgId: ORG, name: 'Riverside 12U', slug: 'riverside-12u', ownPlan: 'team', accountKind: 'team_workspace', enabledAddons: [],
    isCoachesPortal: true, teamWorkspaceId: 'ws-1', subscriptionStatus: 'active', subscriptionId: ws.stripeSubscriptionId,
    ...(ws.billingMode === 'team_direct' ? { coachPayerUserId: ws.billingOwnerUserId } : {}),
  });
  const deps: HandoverDeps = {
    async readWorkspace(orgId) { calls.push('read:workspace'); return orgId === ORG ? { ...ws } : null; },
    async readTarget(_orgId, teamId, staffMemberId) {
      calls.push('read:target');
      if (teamId !== TEAM || staffMemberId !== 'seat-coach') return { seat: null, membership: null };
      const seat = o.seat === undefined ? { userId: COACH, status: 'active' } : o.seat;
      if (!seat) return { seat: null, membership: null };
      const m = [...members.values()].find(x => x.userId === seat.userId);
      return { seat: { ...seat, ...coaching }, membership: m ? { id: m.id, role: m.role, status: m.status } : null };
    },
    async makeHeadCoach() {
      step('write:headcoach');
      if (o.seatGone) return false;
      coaching.coachRole = 'head_coach'; coaching.staffKind = null;
      return true;
    },
    async undoHeadCoach(_orgId, _teamId, _id, staffKind) { calls.push('undo:headcoach'); coaching.coachRole = 'assistant_coach'; coaching.staffKind = staffKind; },
    async hasOpenClosure() { return !!o.closing; },
    async reachableEmail() { return o.unreachable ? null : 'coach@example.com'; },
    async ownsAnotherLivePortal() { return !!o.ownsLive; },
    async ownsAnotherFreeTimePortal() { return !!o.ownsFreeTime; },
    async freshCode() { calls.push('code'); return o.codeNeeded ? { status: 401 } : null; },
    async promote(_orgId, id) {
      step('write:promote');
      const m = members.get(id);
      if (!m || m.role !== 'coach' || m.status !== 'active') return false;
      m.role = 'owner'; ownerCounts.push(owners().length);
      return true;
    },
    async movePrimaryOwner(_orgId, from, to) {
      step('write:primary');
      if (ws.primaryOwnerUserId !== from) return false;
      ws.primaryOwnerUserId = to;
      return true;
    },
    async demote(_orgId, userId) {
      step('write:demote');
      const m = [...members.values()].find(x => x.userId === userId && x.role === 'owner' && x.status === 'active');
      if (!m) return false;
      m.role = 'coach'; ownerCounts.push(owners().length);
      return true;
    },
    plans: {
      async readOwnedPortals() { return []; },
      async readPaidForPortals() { return []; },
      async readEndingAccount() { return account(); },
      async onFreeTime() { return false; },
      ending,
      async stopSubscriptionNow() { calls.push('stripe:cancelNow'); },
      async writeBillingAudit(_o, _u, action) { calls.push(`billing:${action}`); },
    },
    async unpromote(_orgId, id) { calls.push('undo:promote'); const m = members.get(id); if (m?.role === 'owner') m.role = 'coach'; ownerCounts.push(owners().length); },
    async restorePrimaryOwner(_orgId, from, to) { calls.push('undo:primary'); if (ws.primaryOwnerUserId === from) ws.primaryOwnerUserId = to; },
    async repromote(_orgId, userId) {
      calls.push('undo:demote');
      const m = [...members.values()].find(x => x.userId === userId && x.role === 'coach');
      if (m) m.role = 'owner';
      ownerCounts.push(owners().length);
    },
    async writeAudit(_orgId, _a, _t, payload) { calls.push('audit'); audits.push(payload); },
  };
  const run = (staffMemberId = 'seat-coach', caller = OWNER) =>
    handOverTeam({ orgId: ORG, teamId: TEAM, staffMemberId, callerUserId: caller, callerEmail: 'owner@example.com' }, deps);
  return { deps, calls, ws, members, coaching, intents, audits, ownerCounts, owners, run, sub: () => sub, account };
}

describe('B · who may hand over, and to whom (every refusal changes nothing)', () => {
  it('the caller: only an active owner, and only of a coach team\'s own organization (a club makes a co-owner instead)', () => {
    assert.equal(handoverCallerRefusal('admin', true), 'owner_only');
    assert.equal(handoverCallerRefusal('coach', true), 'owner_only');
    assert.equal(handoverCallerRefusal(null, true), 'owner_only');
    assert.equal(handoverCallerRefusal('owner', false), 'not_a_team');
    assert.equal(handoverCallerRefusal('owner', true), null);
  });

  it('the target, pure: on the team, active, an active coach member, never the caller', () => {
    const seat: Seat = { userId: COACH, status: 'active', coachRole: 'assistant_coach', staffKind: null };
    const coach = { id: 'om', role: 'coach', status: 'active' };
    assert.equal(handoverTargetRefusal({ seat: null, membership: null }, OWNER), 'not_on_team');
    assert.equal(handoverTargetRefusal({ seat: { ...seat, userId: OWNER }, membership: coach }, OWNER), 'self');
    assert.equal(handoverTargetRefusal({ seat: { ...seat, status: 'revoked' }, membership: coach }, OWNER), 'seat_revoked');
    assert.equal(handoverTargetRefusal({ seat, membership: null }, OWNER), 'not_a_member');
    assert.equal(handoverTargetRefusal({ seat, membership: { ...coach, status: 'suspended' } }, OWNER), 'not_a_member');
    assert.equal(handoverTargetRefusal({ seat, membership: { ...coach, role: 'owner' } }, OWNER), 'already_owner');
    assert.equal(handoverTargetRefusal({ seat, membership: coach }, OWNER), null);
  });

  const cases: Array<[string, Parameters<typeof team>[0], string?, string?]> = [
    ['the caller themself', { seat: { userId: OWNER, status: 'active' } }, undefined, 'self'],
    ['a revoked seat', { seat: { userId: COACH, status: 'revoked' } }, undefined, 'seat_revoked'],
    ['someone not on the team', {}, 'seat-elsewhere', 'not_on_team'],
    ['an account with an open closure', { closing: true }, undefined, 'account_closed'],
    ['an account that cannot be reached', { unreachable: true }, undefined, 'account_unreachable'],
    ['a coach who already owns another live paid team', { ownsLive: true }, undefined, 'owns_paid_team'],
    ['a coach whose other portal carries the free-time mark (the one-free-time-portal index)', { ws: { freeTimeGivenAt: '2026-10-01' }, ownsFreeTime: true }, undefined, 'free_time_portal'],
  ];
  for (const [what, o, seat, reason] of cases) {
    it(`refuses ${what}, before the code and before any write`, async () => {
      const t = team(o);
      const r = await t.run(seat);
      assert.deepEqual(r, { outcome: 'refused', reason });
      assert.ok(!t.calls.includes('code'), 'refused before the code is asked');
      assert.deepEqual(t.calls.filter(c => c.startsWith('write:')), []);
      assert.deepEqual(t.owners(), [OWNER]);
      assert.ok(HANDOVER_REFUSAL[reason as keyof typeof HANDOVER_REFUSAL] && HANDOVER_STATUS[reason as keyof typeof HANDOVER_STATUS] >= 400);
    });
  }

  it('/legal: a refusal about the other person\'s own account tells the owner nothing about it (one line for all four)', () => {
    const line = HANDOVER_REFUSAL.account_closed;
    for (const r of ['account_unreachable', 'owns_paid_team', 'free_time_portal'] as const) assert.equal(HANDOVER_REFUSAL[r], line, r);
    assert.doesNotMatch(line, /closed|paid|free time|sign in|account/i);
  });

  it('a team other than this portal\'s is not found', async () => {
    const t = team({ ws: { teamId: 'team-other' } });
    assert.deepEqual(await t.run(), { outcome: 'refused', reason: 'not_this_team' });
  });

  it('the code is asked after every check and before the first write; declined, nothing changes', async () => {
    const t = team({ codeNeeded: true });
    const r = await t.run();
    assert.equal(r.outcome, 'code_needed');
    assert.ok(t.calls.indexOf('read:target') < t.calls.indexOf('code'));
    assert.deepEqual(t.calls.filter(c => c.startsWith('write:')), []);
  });
});

describe('B · the writes: promote, move the owner column, step down, end the plan', () => {
  it('in that order, the team never without an owner, the billing owner untouched, the plan set not to renew (handed_over)', async () => {
    const t = team();
    const r = await t.run();
    assert.equal(r.outcome, 'handed_over');
    if (r.outcome !== 'handed_over') return;
    // Head coach before owner, and asked again once they are the owner.
    const order = ['code', 'write:headcoach', 'write:promote', 'write:headcoach', 'write:primary', 'write:demote', 'stripe:schedule', 'audit'];
    const expected = new Set(order);
    assert.deepEqual(t.calls.filter(c => expected.has(c)), order);
    assert.ok(t.ownerCounts.every(n => n >= 1), `owners after each write: ${t.ownerCounts.join(', ')}`);
    assert.deepEqual(t.owners(), [COACH]);
    assert.equal(t.members.get('om-owner')!.role, 'coach', 'the old owner stays a member, now a coach (S3-4)');
    assert.equal(t.ws.primaryOwnerUserId, COACH);
    assert.equal(t.ws.billingOwnerUserId, OWNER, 'the billing owner never moves at a handover (S3-1)');
    assert.equal(t.sub().cancel_at_period_end, true);
    assert.equal([...t.intents.values()][0].reason, 'handed_over');
    assert.deepEqual(r.plan, { kind: 'ends', paidThrough: RENEWAL });
    assert.ok(t.calls.includes('billing:coaches_portal_cancellation_scheduled'));
    assert.ok(!t.calls.includes('plan:email'), 'no "ends on" email: the handover\'s own emails carry the date');
  });

  it('the new owner is a head coach (owner 2026-12-16: on a coaches portal the owner always is one)', async () => {
    const t = team();
    await t.run();
    assert.equal(t.coaching.coachRole, 'head_coach');
    assert.equal(t.audits[0].madeHeadCoach, true);
  });

  it('a target who is already a head coach keeps that seat, and a failed handover never demotes them', async () => {
    const t = team({ coachRole: 'head_coach', stripeRefuses: true });
    assert.equal((await t.run()).outcome, 'plan_refused');
    assert.ok(!t.calls.includes('undo:headcoach'));
    assert.equal(t.coaching.coachRole, 'head_coach');
  });

  it('a seat write that lands and then fails is still undone ("nothing changed" has to be true)', async () => {
    const t = team();
    const real = t.deps.makeHeadCoach;
    t.deps.makeHeadCoach = async (...a) => { await real(...a); throw new Error('the season row could not be written'); };
    await assert.rejects(t.run(), /season row/);
    assert.equal(t.coaching.coachRole, 'assistant_coach');
    assert.ok(!t.calls.includes('write:promote'));
  });

  it('the undo leaves an owner alone and ignores the last-head guard (structure)', () => {
    const server = readCode('lib/team-handover-server.ts');
    assert.match(server, /eq\('role', 'owner'\)\.maybeSingle[\s\S]{0,160}?if \(data\) return;[\s\S]{0,400}?\{ restoring: true \}/);
    const membership = readCode('lib/coach-membership.ts');
    assert.match(membership, /const guarded = demoting && !opts\?\.restoring;/);
    assert.match(membership, /export async function listCoachPortalOwnerIds[\s\S]{0,200}?if \(!isTeamWorkspaceOrg\(org\)\) return new Set\(\);/, 'a club owner is never held to the rule');
  });

  it('a failed handover puts their coaching role and its word back (a treasurer stays a treasurer)', async () => {
    const t = team({ staffKind: 'treasurer', failAt: 'write:promote' });
    await assert.rejects(t.run(), /crash at write:promote/);
    assert.deepEqual(t.coaching, { coachRole: 'assistant_coach', staffKind: 'treasurer' });
    assert.deepEqual(t.owners(), [OWNER]);
  });

  it('a target who left the staff after the read is "changed", before anyone is made owner', async () => {
    const t = team({ seatGone: true });
    assert.deepEqual(await t.run(), { outcome: 'refused', reason: 'changed' });
    assert.ok(!t.calls.includes('write:promote'));
  });

  it('the staff doors refuse to demote or remove the owner, and the window offers neither', () => {
    const route = readCode('app/api/coaches/[orgSlug]/teams/[teamId]/staff/[coachId]/route.ts');
    const guard = /listCoachPortalOwnerIds\([\s\S]{0,40}?\)\)\.has\([\s\S]{0,140}?OWNER_STAYS_HEAD_COACH/g;
    assert.equal(route.match(guard)?.length, 2);
    assert.equal(readCode('app/api/admin/rep-teams/teams/[teamId]/coaches/[membershipId]/route.ts').match(guard)?.length, 1);
    // The club's Assistant coaches page, a third door, retired with Club seats Stage 5B: the team's Coaches page is the one.
    assert.ok(!sourceExists('app/api/admin/rep-teams/assistant-coaches/route.ts'));
    const sheet = readCode('components/coaches/CoachStaffSheet.tsx');
    assert.match(sheet, /member\.isOwner \? \(/);
    assert.match(sheet, /actorIsHead && !\(member\.isOwner && isHeadRow\)/);
  });

  it('the audit keeps the old Stripe customer and subscription (/accounting recommendation 5)', async () => {
    const t = team();
    await t.run();
    assert.equal(t.audits[0].previousStripeCustomerId, 'cus_old');
    assert.equal(t.audits[0].previousStripeSubscriptionId, 'sub_1');
    assert.equal(t.audits[0].billingOwnerUserId, OWNER);
  });

  it('afterwards the new owner cannot keep the plan: it renews on the old owner\'s card (must-fix 3)', async () => {
    const t = team();
    await t.run();
    const { keepEnding } = await import('../../lib/plan-ending.ts');
    const kept = await keepEnding(t.account(), { door: 'owner', userId: COACH, email: null }, t.deps.plans.ending);
    assert.equal(kept.outcome, 'refused');
    assert.equal(t.sub().cancel_at_period_end, true);
  });

  it('a refused plan end puts back every step, in reverse, and the team is as it was', async () => {
    const t = team({ stripeRefuses: true });
    const r = await t.run();
    assert.equal(r.outcome, 'plan_refused');
    assert.deepEqual(t.calls.filter(c => c.startsWith('undo:')), ['undo:demote', 'undo:primary', 'undo:promote', 'undo:headcoach']);
    assert.equal(t.coaching.coachRole, 'assistant_coach');
    assert.deepEqual(t.owners(), [OWNER]);
    assert.equal(t.ws.primaryOwnerUserId, OWNER);
    assert.ok(t.ownerCounts.every(n => n >= 1), 'never ownerless while it is put back either');
    assert.ok(!t.calls.includes('audit'));
  });

  it('a crash part-way puts back what was done and throws', async () => {
    const t = team({ failAt: 'write:demote' });
    await assert.rejects(t.run(), /crash at write:demote/);
    assert.deepEqual(t.owners(), [OWNER]);
    assert.equal(t.ws.primaryOwnerUserId, OWNER);
  });

  it('a target who changed after the read (another owner got there first) is "changed", with nothing left behind', async () => {
    const t = team();
    t.members.get('om-coach')!.status = 'active';
    const realPromote = t.deps.promote;
    t.deps.promote = async (...a) => { t.members.get('om-coach')!.status = 'suspended'; return realPromote(...a); };
    assert.deepEqual(await t.run(), { outcome: 'refused', reason: 'changed' });
    assert.deepEqual(t.owners(), [OWNER]);
  });

  it('the owner column moves only when it names the caller; a co-owner handing over leaves it with the other owner', async () => {
    const t = team({
      ws: { primaryOwnerUserId: 'other-owner', billingOwnerUserId: 'other-owner' },
      members: [
        { id: 'om-owner', userId: OWNER, role: 'owner', status: 'active' },
        { id: 'om-other', userId: 'other-owner', role: 'owner', status: 'active' },
        { id: 'om-coach', userId: COACH, role: 'coach', status: 'active' },
      ],
    });
    const r = await t.run();
    assert.ok(r.outcome === 'handed_over' && !r.primaryMoved);
    assert.ok(!t.calls.includes('write:primary'));
    assert.equal(t.ws.primaryOwnerUserId, 'other-owner');
    // The caller is not the payer: someone else's plan is never ended by them.
    assert.ok(!t.calls.includes('stripe:schedule'));
    assert.deepEqual(r.outcome === 'handed_over' && r.plan, { kind: 'nothing', why: 'not_the_payer' });
  });

  it('a club-paid portal or staff free time changes hands with nothing to end', async () => {
    for (const billingMode of ['org_team_addon', 'platform_override']) {
      const t = team({ ws: { billingMode } });
      const r = await t.run();
      assert.ok(r.outcome === 'handed_over');
      assert.ok(!t.calls.some(c => c.startsWith('stripe:')), billingMode);
      assert.deepEqual(r.outcome === 'handed_over' && r.plan, { kind: 'nothing', why: 'not_coach_paid' });
    }
  });

  it('which plans a handover ends (pure): coach-paid, the team its own, and the caller pays for it', () => {
    const ws = team().ws;
    assert.equal(handoverEndsPlan(ws, OWNER), true);
    assert.equal(handoverEndsPlan(ws, 'someone-else'), false);
    assert.equal(handoverEndsPlan({ ...ws, billingMode: 'org_team_addon' }, OWNER), false);
    assert.equal(handoverEndsPlan({ ...ws, workspaceState: 'org_owned' }, OWNER), false);
  });
});

describe('B · the route and the window (structure)', () => {
  const route = readCode('app/api/coaches/[orgSlug]/teams/[teamId]/staff/[coachId]/hand-over/route.ts');
  it('checks the caller first, and sends both emails awaited through the one reach check', () => {
    assert.ok(route.indexOf('handoverCallerRefusal(') < route.indexOf('handOverTeam('));
    assert.match(route, /await sendEmail\([\s\S]*kind: 'team_handed_over_to_you'/);
    assert.match(route, /const toOld = reachableEmail\(ctx\.user\)[\s\S]*kind: 'team_handed_over_by_you'/);
  });
  it('the window never pulls the close engine into the browser: it reads only the words file', () => {
    const dialog = readCode('components/coaches/HandOverTeamDialog.tsx');
    assert.doesNotMatch(dialog, /from '@\/lib\/team-handover'/);
    assert.match(dialog, /from '@\/lib\/team-handover-words'/);
  });
  it('the door is drawn only for the team\'s owner, on someone else\'s row', () => {
    const sheet = readCode('components/coaches/CoachStaffSheet.tsx');
    assert.match(sheet, /member && !isOwnRow && viewer\.isTeamOwner && onHandOver/);
    const list = readCode('app/api/coaches/[orgSlug]/teams/[teamId]/staff/route.ts');
    assert.match(list, /isTeamOwner: ownerIds\.has\(ctx\.user\.id\)/);
  });
});

describe('S3-8 · support\'s Make owner on a coach team is this handover (owner 2026-12-14)', () => {
  const STAFF = 'staff-9';
  const asSupport = (t: ReturnType<typeof team>, outgoing: string[], checkOnly = false) => handOverTeam({
    orgId: ORG, teamId: TEAM, staffMemberId: 'seat-coach', callerUserId: STAFF, callerEmail: 'support@fieldlogichq.ca',
    outgoingUserIds: outgoing, door: 'operator', checkOnly,
  }, t.deps);

  it('the check alone writes nothing, asks no code, and says whether the plan ends', async () => {
    const t = team();
    const r = await asSupport(t, [OWNER], true);
    assert.equal(r.outcome, 'would_hand_over');
    assert.ok(r.outcome === 'would_hand_over' && r.endsPlan && r.payerUserId === OWNER);
    assert.ok(!t.calls.some(c => c.startsWith('write:') || c === 'code' || c.startsWith('stripe:')), t.calls.join(','));
  });

  it('the old owner becomes a coach (never an admin), the owner record moves, and the payer\'s plan ends by the operator door', async () => {
    const t = team();
    const r = await asSupport(t, [OWNER]);
    assert.equal(r.outcome, 'handed_over');
    assert.deepEqual(t.owners(), [COACH]);
    assert.equal([...t.members.values()].find(m => m.userId === OWNER)?.role, 'coach');
    assert.equal(t.ws.primaryOwnerUserId, COACH);
    assert.equal(t.ws.billingOwnerUserId, OWNER, 'the billing owner never moves here');
    assert.ok(t.calls.includes('stripe:schedule'));
    const intent = [...t.intents.values()][0];
    assert.equal(intent.reason, 'handed_over');
    assert.equal(intent.changeLog[0]?.door, 'operator');
    assert.equal(t.audits[0]?.door, 'operator');
  });

  it('every active owner steps down; a co-owner who pays is one of them, so the plan still ends', async () => {
    const t = team({
      ws: { billingOwnerUserId: 'owner-2' },
      members: [
        { id: 'om-owner', userId: OWNER, role: 'owner', status: 'active' },
        { id: 'om-owner2', userId: 'owner-2', role: 'owner', status: 'active' },
        { id: 'om-coach', userId: COACH, role: 'coach', status: 'active' },
      ],
    });
    const r = await asSupport(t, [OWNER, 'owner-2']);
    assert.equal(r.outcome, 'handed_over');
    assert.deepEqual(t.owners(), [COACH]);
    assert.ok(t.ownerCounts.every(n => n > 0), 'never without an owner');
    assert.ok(t.calls.includes('stripe:schedule'));
  });

  it('the payer who is not stepping down keeps the plan as it is', async () => {
    const t = team({ ws: { billingOwnerUserId: 'someone-else' } });
    const r = await asSupport(t, [OWNER]);
    assert.ok(r.outcome === 'handed_over' && r.plan.kind === 'nothing');
    assert.ok(!t.calls.includes('stripe:schedule'));
  });

  it('the hand-over\'s own refusals hold for support (not a coach on the team; a paid team of their own)', async () => {
    const off = team({ seat: null });
    assert.deepEqual(await asSupport(off, [OWNER]), { outcome: 'refused', reason: 'not_on_team' });
    const owns = team({ ownsLive: true });
    assert.deepEqual(await asSupport(owns, [OWNER]), { outcome: 'refused', reason: 'owns_paid_team' });
    assert.ok(!owns.calls.some(c => c.startsWith('write:')));
  });

  it('a failure after a demote puts every outgoing owner back', async () => {
    const t = team({
      members: [
        { id: 'om-owner', userId: OWNER, role: 'owner', status: 'active' },
        { id: 'om-owner2', userId: 'owner-2', role: 'owner', status: 'active' },
        { id: 'om-coach', userId: COACH, role: 'coach', status: 'active' },
      ],
      stripeRefuses: true,
    });
    const r = await asSupport(t, [OWNER, 'owner-2']);
    assert.equal(r.outcome, 'plan_refused');
    assert.deepEqual(t.owners().sort(), [OWNER, 'owner-2'].sort());
    assert.equal(t.ws.primaryOwnerUserId, OWNER);
  });

  it('the support route takes this path only for a coach team, by the organization\'s own kind, and a club keeps the admin path', () => {
    const route = readCode('app/api/platform-admin/orgs/[id]/transfer-ownership/route.ts');
    assert.match(route, /if \(!isTeamWorkspaceOrg\(/);
    assert.match(route, /outgoingUserIds: team\.outgoing, door: 'operator', checkOnly: true/);
    assert.match(route, /outgoingUserIds: team\.outgoing, door: 'operator',\n\s*\}, handoverDeps\)/);
    assert.match(route, /\.update\(\{ role: 'admin' \}\)/, 'a club still demotes to admin');
    assert.ok(route.indexOf("if (team) return handOverAsSupport(") < route.indexOf('const stale = await requireFreshCode();'));
  });
});

describe('a plan never paid for is never worded as paid (/legal 2026-12-16)', () => {
  it('the plan’s standing is carried to the emails', () => {
    assert.deepEqual(planOfOutcome({ orgId: ORG, outcome: 'scheduled', paidThrough: RENEWAL, standing: 'trial' }, 'not_the_payer'), { kind: 'ends', paidThrough: RENEWAL, standing: 'trial' });
  });
  it('support’s window: a trial and a retried payment', () => {
    for (const standing of ['trial', 'retrying'] as const) {
      for (const kind of ['ends', 'already_ending'] as const) {
        const line = SUPPORT_TRANSFER_WORDS.plan({ kind, payerName: 'Sam', paidThrough: 'Mar 3, 2027', standing }, 'Jo');
        assert.doesNotMatch(line, /paid through|refunded/);
        assert.match(line, standing === 'trial' ? /free trial runs to Mar 3, 2027/ : /may still be taken/);
      }
    }
  });
});
