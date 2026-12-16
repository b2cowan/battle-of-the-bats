/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * THE CLOSE ENGINE — Close my account, Stage 2 (CLOSE_MY_ACCOUNT_PLAN.md §4, §6, §8; §10 tests 3, 4, 5 and the close/undo
 * half of 10). lib/account-close.ts is the logic only; here every database, sign-in, Stripe and email step is an in-memory
 * world that logs each call in order, so a test can say what a close touched and in what order, what undo put back, and
 * what a wipe that stops and resumes leaves. The plan endings run through lib/plan-ending.ts itself, against an in-memory
 * Stripe subscription.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readCode } from './_source-code.ts';
import type Stripe from 'stripe';
import {
  SOLE_OWNER_WAYS_OUT, UNDO_DAYS, WIPE_GRACE_MS, clubsNeedingHandover, closeAccount, hashUndoToken, isCoachPaidPlanToEnd, payerPlansToStop, pickStepIn, clubsWhosePlanStops, undoClose, undoRefusal, wipeClosure,
  type CloseDeps, type ClosureRow, type OwnedPortal, type Ownership, type PaidForPortal, type SnapshotRow, type StepInCandidate, type StepInTeam,
  freeTeamsShownAsPaid, keptTeamHelper,
} from '../../lib/account-close.ts';
import { keepEnding } from '../../lib/plan-ending.ts';
import { CLOSED_EMAIL_WORDS, CLOSED_WORDS, CLOSE_SCREEN_WORDS, REOPEN_WORDS } from '../../lib/account-close-words.ts';
import { END_STATE_LINKS, STATUS_AT_CLOSE, type AccountClosureSnapshot, type SuspendedTable } from '../../lib/account-close-plan.ts';
import type { EndingAccount, EndingDeps, EndingIntent } from '../../lib/plan-ending.ts';

const DAY = 86_400_000;
const NOW = new Date('2026-12-14T15:00:00.000Z');
const RENEWAL = '2027-03-01T05:00:00.000Z';
const USER = 'user-1';
const unix = (iso: string) => Math.floor(new Date(iso).getTime() / 1000);

type Row = { table: SuspendedTable; id: string; userId: string; status: string; revokedAt: string | null };

function subscription(over: Record<string, unknown> = {}): Stripe.Subscription {
  return {
    id: 'sub_1', status: 'active', cancel_at_period_end: false, cancel_at: null, trial_end: null, created: unix('2026-03-01T00:00:00Z'),
    ended_at: null, canceled_at: null, schedule: null, metadata: {}, items: { data: [{ current_period_end: unix(RENEWAL) }] }, ...over,
  } as unknown as Stripe.Subscription;
}

/** An in-memory account: its rows, its closures, its sign-in, one coach team's Stripe subscription. Every call logged. */
function world(opts: {
  rows?: Row[]; ownerships?: Ownership[]; portals?: OwnedPortal[]; hasRecords?: boolean | 'fails';
  freeTime?: boolean; subStatus?: string; accountEmail?: string | null; subscriptionId?: string | null;
  /** Active owners each club has once this close's own seat is gone (the race re-count). Default: one left. */
  ownersAfter?: Record<string, number>;
  /** Stage 3 C: the coach teams this person alone owns, with their head coaches. */
  stepInTeams?: StepInTeam[];
  /** A coach-paid team's payer (`billing_owner_user_id`): Keep my plan is theirs alone. Absent: no payer rule. */
  payer?: string | null;
  /** Stage 4 ask: the coach teams whose plan bills this person's card, owned or not. */
  paidFor?: PaidForPortal[];
  /** Stage 6 (S6-3): the paid coach teams this person alone owned and paid for that no other staff carries on. */
  paidSoloTeams?: string[];
  /** Stage 6: a paid team whose money is still moving (an open dispute, a debit clearing): its delete waits. */
  moneyMoving?: string[];
} = {}) {
  const calls: string[] = [];
  const rows = new Map<string, Row>((opts.rows ?? []).map(r => [`${r.table}:${r.id}`, { ...r }]));
  const closures = new Map<string, ClosureRow & { tokenHash: string | null; reopenedAt: string | null; endState: string | null }>();
  const intents = new Map<string, EndingIntent>();
  const state = {
    now: NOW, banned: false, bannedForGood: false, sessionsEnded: 0, deleted: false, email: opts.accountEmail === undefined ? 'pat@example.com' : opts.accountEmail,
    failAt: null as string | null, emailsSent: [] as string[], seq: 0, token: 'tok_0123456789abcdef0123456789abcdef',
    sub: subscription({ status: opts.subStatus ?? 'active' }), restoreConflicts: new Set<string>(),
    /** Stage 3 C: each team's head coach role and owner column, as the steps leave them. */
    teams: new Map((opts.stepInTeams ?? []).map(t => [t.orgId, { roles: new Map(t.headCoaches.map(c => [c.userId, c.membershipRole ?? 'coach'])), primary: t.primaryOwnerUserId }])),
    /** A membership that moved after RECORD: its promotion finds nothing to change. */
    stepInMoved: new Set<string>(),
    /** Stage 6: the paid teams deleted, a team's money still moving, the addresses cleared from club history. */
    teamsDeleted: [] as string[], moneyMoving: new Set(opts.moneyMoving ?? []), historyScrubbed: [] as string[],
  };
  const step = (name: string) => {
    calls.push(name);
    if (state.failAt === name) { state.failAt = null; throw new Error(`crash at ${name}`); }
  };
  // An `org-…` id is a club; every other id is a coach team's own organization.
  const portalAccount = (orgId: string): EndingAccount => ({
    orgId, name: 'Riverside 12U', slug: 'riverside-12u', ownPlan: 'team', accountKind: 'team_workspace', enabledAddons: [],
    isCoachesPortal: !orgId.startsWith('org-'), teamWorkspaceId: `ws-${orgId}`, subscriptionStatus: opts.subStatus ?? 'active',
    subscriptionId: opts.subscriptionId === undefined ? 'sub_1' : opts.subscriptionId,
    ...(opts.payer !== undefined ? { coachPayerUserId: opts.payer } : {}),
  });
  const unexpected = (name: string) => async () => { throw new Error(`unexpected ending call: ${name}`); };

  const ending: EndingDeps = {
    now: () => state.now,
    retentionDays: () => 365,
    async findPending(orgId) { return [...intents.values()].find(i => i.orgId === orgId && i.status === 'pending') ?? null; },
    async accountClosed() { return false; },
    findAppliedFor: unexpected('findAppliedFor'),
    async insertIntent(row) {
      calls.push('plan:insert');
      const intent: EndingIntent = { ...row, id: `intent-${++state.seq}`, appliedAt: null, endedEmailSentAt: null, endsOnEmailSentAt: null, reminderEmailSentAt: null, keptEmailSentAt: null, createdAt: state.now.toISOString() };
      intents.set(intent.id, intent);
      return intent;
    },
    async updateIntent(id, patch, onlyIf) {
      calls.push(`plan:update:${patch.status ?? 'log'}`);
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
    writeDowngradedEvent: unexpected('writeDowngradedEvent'),
    async suspend() { calls.push('plan:SUSPEND'); }, // a close must never suspend a paying team: asserted absent
    closePayPages: unexpected('closePayPages'), writeEndedEvent: unexpected('writeEndedEvent'), sendEndedEmail: unexpected('sendEndedEmail'),
    async freePlanGrant() { return null; },
    async claimEmail() { calls.push('plan:claimEmail'); return null; },
    async releaseEmail() { /* nothing claimed */ },
    async sendEndingEmail() { calls.push('plan:email'); return 'sent'; },
    clearEndedSubscription: unexpected('clearEndedSubscription'),
    async retrieveSubscription() { calls.push('stripe:retrieve'); return state.sub; },
    async scheduleCancel() { calls.push('stripe:schedule'); state.sub = { ...state.sub, cancel_at_period_end: true } as Stripe.Subscription; return state.sub; },
    async clearCancel() { calls.push('stripe:clear'); state.sub = { ...state.sub, cancel_at_period_end: false, cancel_at: null } as Stripe.Subscription; return state.sub; },
    releaseSchedule: unexpected('releaseSchedule'),
    async rescheduleMove() { return { ok: true as const }; },
  };

  const deps: CloseDeps = {
    now: () => state.now,
    newToken: () => state.token,
    async readOwnerships() { calls.push('read:ownerships'); return opts.ownerships ?? []; },
    async findOpenClosure(userId) {
      const open = [...closures.values()].find(c => c.userId === userId && c.state === 'closed');
      return open ?? null;
    },
    async readRowsToSuspend(userId) {
      calls.push('read:rows');
      return [...rows.values()].filter(r => r.userId === userId && r.status !== STATUS_AT_CLOSE[r.table])
        .map(r => ({ table: r.table, id: r.id, status: r.status, revokedAt: r.revokedAt }));
    },
    async insertClosure(row) {
      step('closure:insert');
      if ([...closures.values()].some(c => c.userId === row.userId && c.state === 'closed')) return 'conflict';
      const c = {
        id: `closure-${++state.seq}`, userId: row.userId, state: 'closed' as const, closedAt: row.closedAt, purgeAfter: row.purgeAfter,
        snapshot: row.snapshot, finalEmailAt: null, tokenHash: row.undoTokenHash, reopenedAt: null, endState: null,
      };
      closures.set(c.id, c);
      return c;
    },
    async updateSnapshot(id, snapshot) {
      calls.push('closure:snapshot');
      const c = closures.get(id);
      if (c && c.state === 'closed') c.snapshot = snapshot;
    },
    async suspendRows(list, at) {
      step('act:suspend');
      for (const r of list) {
        const row = rows.get(`${r.table}:${r.id}`)!;
        if (row.status !== r.status) continue;
        row.status = STATUS_AT_CLOSE[r.table];
        if (r.table === 'rep_team_staff_memberships' || r.table === 'family_links') row.revokedAt = at;
      }
    },
    async countActiveOwners(orgIds) {
      calls.push('act:recountOwners');
      return new Map(orgIds.map(id => [id, opts.ownersAfter?.[id] ?? 1]));
    },
    async abandonClosure(id, at) {
      calls.push('closure:abandon');
      const c = closures.get(id);
      if (c && c.state === 'closed') { c.state = 'reopened'; c.reopenedAt = at; }
    },
    async ban() { step('act:ban'); state.banned = true; },
    async endSessions() { calls.push('act:sessions'); state.sessionsEnded += 1; return true; },
    async removeAlertAddresses() { step('act:alerts'); },
    async deleteAtClose() { step('act:deleteAtClose'); },
    plans: {
      async readOwnedPortals() { return opts.portals ?? []; },
      async readPaidForPortals() { return opts.paidFor ?? []; },
      async readEndingAccount(orgId) { return portalAccount(orgId); },
      async onFreeTime() { return !!opts.freeTime; },
      ending,
      async stopSubscriptionNow() { calls.push('stripe:cancelNow'); },
      async writeBillingAudit(_o, _u, action) { calls.push(`audit:${action}`); },
    },
    async readStepInTeams(orgIds) { calls.push('read:stepIn'); return (opts.stepInTeams ?? []).filter(t => orgIds.includes(t.orgId)); },
    async promoteStepIn(s) {
      step('act:stepIn');
      const t = state.teams.get(s.orgId)!;
      if (state.stepInMoved.has(s.userId) || t.roles.get(s.userId) !== 'coach') return false;
      t.roles.set(s.userId, 'owner');
      if (t.primary === s.previousPrimaryOwnerUserId) t.primary = s.userId;
      return true;
    },
    async takeBackStepIn(s) {
      calls.push('rollback:stepIn');
      const t = state.teams.get(s.orgId)!;
      if (t.primary === s.userId) t.primary = s.previousPrimaryOwnerUserId;
      if (t.roles.get(s.userId) === 'owner') t.roles.set(s.userId, 'coach');
    },
    async restoreOwnerColumn(s, returningUserId) {
      calls.push('undo:ownerColumn');
      const t = state.teams.get(s.orgId)!;
      if (t.primary === s.userId) t.primary = returningUserId;
    },
    async announceStepIn(s) { step('stepIn:announce'); state.emailsSent.push(`stepIn:${s.userId}`); },
    async announcePayerStop(orgId, _closer, _date, standing) { step('payerStop:announce'); state.emailsSent.push(`payerStop:${orgId}${standing ? `:${standing}` : ''}`); },
    async announcePayerKept(orgId) { step('payerKept:announce'); state.emailsSent.push(`payerKept:${orgId}`); },
    async sendClosedEmail() {
      step('email:closed:start');
      await new Promise(r => setTimeout(r, 5)); // a slow send: the close must wait for it
      calls.push('email:closed:done');
      state.emailsSent.push('closed');
    },
    async findClosureByTokenHash(hash) { return [...closures.values()].find(c => c.tokenHash === hash) ?? null; },
    async reopenClosure(id, at) {
      calls.push('closure:reopen');
      const c = closures.get(id);
      if (!c || c.state !== 'closed') return false;
      c.state = 'reopened'; c.reopenedAt = at;
      return true;
    },
    async restoreRow(r: SnapshotRow) {
      calls.push(`restore:${r.id}`);
      if (state.restoreConflicts.has(r.id)) return 'conflict';
      const row = rows.get(`${r.table}:${r.id}`);
      if (!row || row.status !== STATUS_AT_CLOSE[r.table]) return 'changed';
      row.status = r.status;
      if (r.table === 'rep_team_staff_memberships' || r.table === 'family_links') row.revokedAt = r.revokedAt ?? null;
      return 'restored';
    },
    async unban() { step('unban'); state.banned = false; },
    async revertReopen(id) {
      calls.push('closure:revertReopen');
      const c = closures.get(id);
      if (c && c.state === 'reopened') { c.state = 'closed'; c.reopenedAt = null; }
    },
    async readClosure(id) { return closures.get(id) ?? null; },
    async sendFinalEmail() { step('email:final'); state.emailsSent.push('final'); },
    async markFinalEmailSent(id, at) {
      calls.push('closure:finalEmail');
      const c = closures.get(id)!;
      if (c.finalEmailAt || c.state !== 'closed') return false;
      c.finalEmailAt = at;
      return true;
    },
    async countEndStateRecords(_u, links) {
      calls.push(`count:${links.length}`);
      if (opts.hasRecords === 'fails') throw new Error('record count unavailable');
      return !!opts.hasRecords;
    },
    // As the real one: no account, or only the placeholder, reads as nothing to move.
    async readAccountEmail() { return state.deleted || state.email?.endsWith('@closed.invalid') ? null : state.email; },
    // As the real one: live = exists, not a placeholder, not banned.
    async accountIsLive() { return !state.deleted && !!state.email && !state.email.endsWith('@closed.invalid') && !state.banned; },
    async moveStripeCustomerEmails() { step('wipe:stripeEmail'); },
    async keepClubNames() { step('wipe:keepNames'); },
    async deleteSoloFreeTeams() { step('wipe:soloTeams'); },
    async deleteSuspendedRows(userId) { step('wipe:deleteRows'); for (const [k, r] of rows) if (r.userId === userId) rows.delete(k); },
    async scrubCopies() { step('wipe:scrub'); },
    // Stage 6. The paid teams are found through the person's (suspended) seats, as the real read does; once the seats are
    // deleted, only the remembered (waiting) list finds a team again.
    async readPaidSoloTeams(userId, waiting) {
      calls.push('read:paidSoloTeams');
      const bySeat = [...rows.values()].some(r => r.userId === userId) ? (opts.paidSoloTeams ?? []) : [];
      return [...new Set([...bySeat, ...waiting])].filter(t => !state.teamsDeleted.includes(t));
    },
    async deletePaidTeam(orgId) {
      step(`wipe:paidTeam:${orgId}`);
      if (state.moneyMoving.has(orgId)) return 'waiting';
      if (!state.teamsDeleted.includes(orgId)) state.teamsDeleted.push(orgId);
      return 'deleted';
    },
    async removeFromLiveCoachLists() { step('wipe:liveCoachLists'); },
    async scrubHistoryAddresses(_u, email) { step('wipe:historyAddresses'); state.historyScrubbed.push(email); },
    async keepMarketingStop() { step('wipe:marketingStop'); },
    async deleteAtWipe() { step('wipe:deleteAtWipe'); },
    async clearOwnerSeats() { step('wipe:ownerSeats'); },
    async scrubSignIn() { step('wipe:signIn'); state.email = `closed-${USER}@closed.invalid`; },
    async banForGood() { step('wipe:banForGood'); state.bannedForGood = true; },
    async deleteAccount() { step('wipe:deleteAccount'); state.deleted = true; },
    async finishWipe(id, at, endState) {
      calls.push('closure:wiped');
      const c = closures.get(id);
      if (!c || c.state !== 'closed') return false;
      c.state = 'wiped'; c.snapshot = null; c.tokenHash = null; c.endState = endState; void at;
      return true;
    },
  };
  return { deps, calls, rows, closures, intents, state, only: () => [...closures.values()][0] };
}

const ROWS: Row[] = [
  { table: 'organization_members', id: 'om-1', userId: USER, status: 'active', revokedAt: null },
  { table: 'organization_members', id: 'om-2', userId: USER, status: 'invited', revokedAt: null },
  { table: 'rep_team_staff_memberships', id: 'rtsm-1', userId: USER, status: 'active', revokedAt: null },
  { table: 'basic_coach_team_users', id: 'bctu-1', userId: USER, status: 'active', revokedAt: null },
  { table: 'family_links', id: 'fl-1', userId: USER, status: 'verified', revokedAt: null },
  { table: 'chat_room_members', id: 'crm-1', userId: USER, status: 'muted', revokedAt: null },
  { table: 'organization_members', id: 'om-other', userId: 'someone-else', status: 'active', revokedAt: null },
];
const PERMANENT = ['wipe:keepNames', 'wipe:soloTeams', 'wipe:deleteRows', 'wipe:scrub', 'wipe:deleteAtWipe', 'wipe:ownerSeats', 'wipe:signIn', 'wipe:banForGood', 'wipe:deleteAccount', 'wipe:stripeEmail'];
const statuses = (w: ReturnType<typeof world>) => Object.fromEntries([...w.rows.values()].map(r => [r.id, r.status]));

// ── Checks (§6.1) ────────────────────────────────────────────────────────────────────────────────

describe('the sole-owner check comes first and changes nothing on a refusal (§6.1)', () => {
  const club = (over: Partial<Ownership>): Ownership => ({ orgId: 'org-a', orgName: 'Riverside', isCoachTeam: false, activeOwners: 1, deletionRequestOpen: false, ...over });

  it('a club\'s only owner is refused, every unresolved club listed; a coach team\'s own organization never blocks', () => {
    assert.deepEqual(clubsNeedingHandover([
      club({ orgId: 'a', orgName: 'Riverside' }),
      club({ orgId: 'b', orgName: 'Lakeside' }),
      club({ orgId: 'c', orgName: 'Two owners', activeOwners: 2 }),
      club({ orgId: 'd', orgName: 'Asked to delete', deletionRequestOpen: true }), // Ask 5: the owner may close
      club({ orgId: 'e', orgName: 'My coach team', isCoachTeam: true }), // ruling 6: closing never blocks
    ]), [{ orgId: 'a', orgName: 'Riverside' }, { orgId: 'b', orgName: 'Lakeside' }]);
  });

  it('test 7: the last owner\'s refusal names both ways out, make an admin a co-owner or ask us to delete the club', async () => {
    const w = world({ rows: ROWS, ownerships: [club({})] });
    const r = await closeAccount(USER, 'app', w.deps);
    assert.deepEqual(r, { outcome: 'refused', reason: 'sole_owner', clubs: [{ orgId: 'org-a', orgName: 'Riverside' }], waysOut: SOLE_OWNER_WAYS_OUT });
    assert.deepEqual([...SOLE_OWNER_WAYS_OUT], ['make_co_owner', 'ask_to_delete_club']);
  });

  it('Stage 3: a co-owner made, then removed while the close runs, is caught by the re-count, and the close is put back', async () => {
    // The owner made an admin a co-owner (two active owners at the check), and the co-owner was removed or demoted between
    // the check and the close's own seat going: the re-count finds nobody, and the club is never left without an owner.
    const madeCoOwner = club({ activeOwners: 2 });
    const w = world({ rows: ROWS, ownerships: [madeCoOwner], ownersAfter: { 'org-a': 0 } });
    const before = statuses(w);
    const r = await closeAccount(USER, 'app', w.deps);
    assert.equal(r.outcome, 'refused');
    assert.deepEqual(statuses(w), before, 'every row put back');
    assert.equal(w.state.banned, false);
    assert.deepEqual(w.state.emailsSent, []);
    // the co-owner still there: the close goes through, and nothing about the club is touched by it
    const kept = world({ rows: ROWS, ownerships: [madeCoOwner], ownersAfter: { 'org-a': 1 } });
    assert.equal((await closeAccount(USER, 'app', kept.deps)).outcome, 'closed');
  });

  it('a refused close writes no row, bans no one and sends nothing', async () => {
    const w = world({ rows: ROWS, ownerships: [club({})] });
    const before = statuses(w);
    const r = await closeAccount(USER, 'app', w.deps);
    assert.equal(r.outcome, 'refused');
    assert.equal(w.closures.size, 0);
    assert.deepEqual(statuses(w), before);
    assert.equal(w.state.banned, false);
    assert.deepEqual(w.state.emailsSent, []);
    assert.deepEqual(w.calls, ['read:ownerships']);
  });
});

// ── Close (§4 moment 1, §8) ──────────────────────────────────────────────────────────────────────

describe('close: record, then act, then the awaited email (§8)', () => {
  it('records the whole snapshot before anything changes, flips every row, bans, ends sessions, then emails last', async () => {
    const w = world({ rows: ROWS });
    const r = await closeAccount(USER, 'app', w.deps);
    assert.equal(r.outcome, 'closed');
    const order = w.calls.filter(c => !c.startsWith('read:'));
    // The rows that cannot be put back (alert addresses, delete-at-close rows) go after the email, the last step that may
    // roll the close back (/review 2026-12-15: before it, a failed email rolled back a close with those already gone).
    assert.deepEqual(order, ['closure:insert', 'act:suspend', 'act:ban', 'act:sessions', 'closure:snapshot', 'email:closed:start', 'email:closed:done', 'act:alerts', 'act:deleteAtClose']);
    assert.deepEqual(statuses(w), {
      'om-1': 'suspended', 'om-2': 'suspended', 'rtsm-1': 'revoked', 'bctu-1': 'removed', 'fl-1': 'revoked', 'crm-1': 'removed', 'om-other': 'active',
    });
    const c = w.only();
    assert.equal(c.snapshot!.rows.length, 6, 'every row of theirs, nobody else\'s');
    assert.equal(new Date(c.purgeAfter).getTime() - new Date(c.closedAt).getTime(), UNDO_DAYS * DAY);
    assert.equal(w.state.banned, true);
  });

  it('a close from the public page’s emailed link (Stage 5) records web_request and does exactly what the app close does', async () => {
    const app = world({ rows: ROWS });
    const web = world({ rows: ROWS });
    let via: string | null = null;
    const insert = web.deps.insertClosure;
    web.deps.insertClosure = async row => { via = row.via; return insert(row); };
    assert.equal((await closeAccount(USER, 'web_request', web.deps)).outcome, 'closed');
    assert.equal((await closeAccount(USER, 'app', app.deps)).outcome, 'closed');
    assert.equal(via, 'web_request');
    assert.deepEqual(web.calls, app.calls);
    assert.deepEqual(statuses(web), statuses(app));
    assert.equal(web.state.banned, true);
  });

  it('a web close refuses a club’s only owner exactly as the app does (12c), and changes nothing', async () => {
    const w = world({ rows: ROWS, ownerships: [{ orgId: 'org-a', orgName: 'Riverside', isCoachTeam: false, activeOwners: 1, deletionRequestOpen: false }] });
    const r = await closeAccount(USER, 'web_request', w.deps);
    assert.deepEqual(r, { outcome: 'refused', reason: 'sole_owner', clubs: [{ orgId: 'org-a', orgName: 'Riverside' }], waysOut: SOLE_OWNER_WAYS_OUT });
    assert.equal(w.state.banned, false);
    assert.equal(w.closures.size, 0);
  });

  it('never deletes an account and never removes a row a record names (test 3): nothing permanent runs at close', async () => {
    const w = world({ rows: ROWS });
    await closeAccount(USER, 'app', w.deps);
    assert.deepEqual(w.calls.filter(c => PERMANENT.includes(c)), []);
    assert.equal(w.state.deleted, false);
  });

  it('stores only the SHA-256 of the undo token, never the token', async () => {
    const w = world({ rows: ROWS });
    await closeAccount(USER, 'app', w.deps);
    const c = w.only();
    assert.equal(c.tokenHash, hashUndoToken(w.state.token));
    assert.notEqual(c.tokenHash, w.state.token);
    assert.match(c.tokenHash!, /^[0-9a-f]{64}$/);
  });

  it('waits for the email (test 5): close does not answer before the send finishes, and nothing that cannot be put back runs before it', async () => {
    const w = world({ rows: ROWS });
    await closeAccount(USER, 'app', w.deps);
    assert.ok(w.calls.includes('email:closed:done'));
    assert.ok(w.calls.indexOf('email:closed:done') < w.calls.indexOf('act:alerts'));
    assert.ok(w.calls.indexOf('email:closed:done') < w.calls.indexOf('act:deleteAtClose'));
    assert.deepEqual(w.state.emailsSent, ['closed']);
  });

  it('/review 2026-12-15: removing alert addresses or delete-at-close rows failing AFTER the email never rolls the close back', async () => {
    for (const failAt of ['act:alerts', 'act:deleteAtClose']) {
      const w = world({ rows: ROWS });
      w.state.failAt = failAt;
      assert.equal((await closeAccount(USER, 'app', w.deps)).outcome, 'closed', failAt);
      assert.equal(w.only().state, 'closed', `${failAt}: the undo link the email carries still works`);
      assert.equal(w.state.banned, true);
    }
  });

  it('a second close returns the open one and changes nothing; a close that loses the race does too', async () => {
    const w = world({ rows: ROWS });
    const first = await closeAccount(USER, 'app', w.deps);
    const calls = w.calls.length;
    const second = await closeAccount(USER, 'web_request', w.deps);
    assert.equal(second.outcome, 'already_closed');
    assert.equal(first.outcome === 'closed' && second.outcome === 'already_closed' && second.closureId === first.closureId, true);
    assert.equal(w.calls.length, calls, 'nothing read or written');

    // The race: the open row lands between this close's check and its insert.
    const raced = world({ rows: ROWS });
    const realFind = raced.deps.findOpenClosure;
    let first2 = true;
    raced.deps.findOpenClosure = async u => (first2 ? ((first2 = false), null) : realFind(u));
    await closeAccount(USER, 'app', raced.deps); // writes the row (the "other" close)
    first2 = true;
    const lost = await closeAccount(USER, 'app', raced.deps);
    assert.equal(lost.outcome, 'already_closed');
  });

  it('ALL OR NOTHING: a failure part-way rolls everything back and throws; nobody is left closed with no undo link', async () => {
    for (const failAt of ['act:suspend', 'act:ban', 'email:closed:start']) {
      const w = world({ rows: ROWS });
      const before = statuses(w);
      w.state.failAt = failAt;
      await assert.rejects(closeAccount(USER, 'app', w.deps), new RegExp(`crash at ${failAt}`));
      assert.deepEqual(statuses(w), before, `${failAt}: every row put back`);
      assert.equal(w.state.banned, false, `${failAt}: the ban is lifted`);
      assert.equal(w.only().state, 'reopened', `${failAt}: the closure is not left open`);
      assert.ok(w.calls.includes('closure:abandon'));
      // and the person can close again straight away
      assert.equal((await closeAccount(USER, 'app', w.deps)).outcome, 'closed', `${failAt}: a second try goes through`);
    }
  });

  it('a failure before the ban never unbans: an account banned for another reason stays banned', async () => {
    const w = world({ rows: ROWS });
    w.state.failAt = 'act:suspend';
    await assert.rejects(closeAccount(USER, 'app', w.deps));
    assert.ok(!w.calls.includes('unban'));
  });

  it('two owners of one club closing at once: the re-count after our seat went finds nobody left, and this close loses', async () => {
    const club: Ownership = { orgId: 'org-a', orgName: 'Riverside', isCoachTeam: false, activeOwners: 2, deletionRequestOpen: false };
    const w = world({ rows: ROWS, ownerships: [club], ownersAfter: { 'org-a': 0 } });
    const before = statuses(w);
    const r = await closeAccount(USER, 'app', w.deps);
    assert.deepEqual(r, { outcome: 'refused', reason: 'sole_owner', clubs: [{ orgId: 'org-a', orgName: 'Riverside' }], waysOut: SOLE_OWNER_WAYS_OUT });
    assert.deepEqual(statuses(w), before, 'put back');
    assert.equal(w.state.banned, false);
    assert.ok(w.calls.indexOf('act:recountOwners') < w.calls.indexOf('closure:abandon'));
    assert.ok(!w.calls.includes('act:ban'), 'refused before the ban');
    assert.deepEqual(w.state.emailsSent, []);
    // with the other owner still there, the same close goes through
    const ok = world({ rows: ROWS, ownerships: [club], ownersAfter: { 'org-a': 1 } });
    assert.equal((await closeAccount(USER, 'app', ok.deps)).outcome, 'closed');
  });
});

// ── Undo (§8, test 4) ────────────────────────────────────────────────────────────────────────────

describe('undo restores exactly the snapshot; expired, used and invalid tokens refuse (test 4)', () => {
  it('puts back every row the close changed, exactly as it was, and unbans', async () => {
    const w = world({ rows: ROWS });
    const before = structuredClone([...w.rows.values()]);
    await closeAccount(USER, 'app', w.deps);
    const r = await undoClose(w.state.token, w.deps);
    assert.equal(r.outcome, 'reopened');
    assert.deepEqual([...w.rows.values()], before);
    assert.equal(w.state.banned, false);
    assert.equal(w.only().state, 'reopened');
  });

  it('leaves a row the club changed meanwhile, and a family link re-invited meanwhile, and says so', async () => {
    const w = world({ rows: ROWS });
    await closeAccount(USER, 'app', w.deps);
    w.rows.get('organization_members:om-1')!.status = 'active'; // the club re-added them by hand? left as the club set it
    w.state.restoreConflicts.add('fl-1'); // family_links_live_child_uniq: a re-invitation holds the live slot
    const r = await undoClose(w.state.token, w.deps);
    assert.equal(r.outcome, 'reopened');
    if (r.outcome !== 'reopened') return;
    assert.deepEqual(r.leftAsChanged.map(x => x.id), ['om-1']);
    assert.deepEqual(r.leftForReinvite.map(x => x.id), ['fl-1']);
    assert.equal(r.restored, 4);
  });

  it('an undo that fails part-way puts the closure back to closed, so pressing the link again finishes the job', async () => {
    const w = world({ rows: ROWS });
    const before = structuredClone([...w.rows.values()]);
    await closeAccount(USER, 'app', w.deps);
    w.state.failAt = 'unban';
    await assert.rejects(undoClose(w.state.token, w.deps), /crash at unban/);
    assert.equal(w.only().state, 'closed', 'the link is not spent');
    assert.equal(w.state.banned, true);
    const r = await undoClose(w.state.token, w.deps);
    assert.equal(r.outcome, 'reopened');
    assert.deepEqual([...w.rows.values()], before, 'everything back, the rows restored the first time read as already there');
    assert.equal(w.state.banned, false);
  });

  it('a used link says "already used"; a second press after the race too', async () => {
    const w = world({ rows: ROWS });
    await closeAccount(USER, 'app', w.deps);
    await undoClose(w.state.token, w.deps);
    assert.deepEqual(await undoClose(w.state.token, w.deps), { outcome: 'used' });
  });

  it('an unknown or short token is invalid, and nothing is read for a short one', async () => {
    const w = world({ rows: ROWS });
    await closeAccount(USER, 'app', w.deps);
    assert.deepEqual(await undoClose('tok_not_the_right_one_at_all_0000', w.deps), { outcome: 'invalid' });
    assert.deepEqual(await undoClose('short', w.deps), { outcome: 'invalid' });
  });

  it('past purge_after (the injected clock) the link has expired; one moment before, it works', async () => {
    const w = world({ rows: ROWS });
    await closeAccount(USER, 'app', w.deps);
    const purge = new Date(w.only().purgeAfter).getTime();
    w.state.now = new Date(purge);
    assert.deepEqual(await undoClose(w.state.token, w.deps), { outcome: 'expired' });
    w.state.now = new Date(purge - 1);
    assert.equal((await undoClose(w.state.token, w.deps)).outcome, 'reopened');
  });

  it('a wiped closure has expired (pure)', () => {
    const row = { id: 'c', userId: USER, state: 'wiped' as const, closedAt: NOW.toISOString(), purgeAfter: new Date(NOW.getTime() + DAY).toISOString(), snapshot: null, finalEmailAt: null };
    assert.equal(undoRefusal(row, NOW), 'expired');
    assert.equal(undoRefusal(null, NOW), 'invalid');
  });
});

// ── The plan closing ends (§6.2, the close/undo half of test 10) ─────────────────────────────────

describe('a coach-paid plan ends at renewal through the plan page\'s own path; undo runs Keep my plan (test 10)', () => {
  const coachPaid: OwnedPortal = { orgId: 'ws-org-1', billingMode: 'team_direct', workspaceState: 'independent', activeOwners: 1, billingOwnerUserId: USER };

  it('only a coach-paid plan of a team the person alone owns is one closing ends', () => {
    assert.equal(isCoachPaidPlanToEnd(coachPaid, USER), true);
    for (const billingMode of ['org_team_addon', 'club_included', 'platform_override', null, 'something_new']) {
      assert.equal(isCoachPaidPlanToEnd({ ...coachPaid, billingMode }, USER), false, `${billingMode} is never ended`);
    }
    assert.equal(isCoachPaidPlanToEnd({ ...coachPaid, workspaceState: 'org_owned' }, USER), false);
    assert.equal(isCoachPaidPlanToEnd({ ...coachPaid, workspaceState: 'archived' }, USER), false);
    assert.equal(isCoachPaidPlanToEnd({ ...coachPaid, activeOwners: 2 }, USER), false, 'another owner still answers for it');
    assert.equal(isCoachPaidPlanToEnd({ ...coachPaid, billingOwnerUserId: 'someone-else' }, USER), false, 'a plan on someone else\'s card is theirs to end (/review)');
  });

  it('close: Stripe is set to cancel at the period end, nothing is suspended, the snapshot holds the paid-through date', async () => {
    const w = world({ rows: ROWS, portals: [coachPaid] });
    const r = await closeAccount(USER, 'app', w.deps);
    assert.equal(r.outcome, 'closed');
    assert.ok(w.calls.includes('stripe:schedule'));
    assert.ok(!w.calls.includes('plan:SUSPEND'), 'a paying team is never suspended at close');
    assert.ok(w.calls.includes('audit:coaches_portal_cancellation_scheduled'));
    assert.ok(!w.calls.includes('plan:email'), 'no "ends on" email: the closure email carries the plan line');
    const snap = w.only().snapshot as AccountClosureSnapshot;
    assert.deepEqual(snap.plansSetNotToRenew, [{ orgId: 'ws-org-1', paidThrough: RENEWAL }]);
    assert.equal(w.state.sub.cancel_at_period_end, true);
    // the plan line is ordered before the email
    assert.ok(w.calls.indexOf('stripe:schedule') < w.calls.indexOf('email:closed:start'));
  });

  it('undo: Keep my plan clears the cancel at Stripe and withdraws the waiting row', async () => {
    const w = world({ rows: ROWS, portals: [coachPaid] });
    await closeAccount(USER, 'app', w.deps);
    const r = await undoClose(w.state.token, w.deps);
    assert.equal(r.outcome, 'reopened');
    if (r.outcome !== 'reopened') return;
    assert.deepEqual(r.plans, [{ orgId: 'ws-org-1', outcome: 'kept', renewsOn: RENEWAL }]);
    assert.ok(w.calls.includes('stripe:clear'));
    assert.equal(w.state.sub.cancel_at_period_end, false);
    assert.equal([...w.intents.values()][0].status, 'canceled');
  });

  it('a plan whose date passed inside the 14 days is not restored, and the result says so', async () => {
    const w = world({ rows: ROWS, portals: [coachPaid] });
    await closeAccount(USER, 'app', w.deps);
    // Renewal before purge_after in this test: move the clock past the renewal, still inside the 14 days.
    w.only().purgeAfter = new Date(new Date(RENEWAL).getTime() + 3 * DAY).toISOString();
    w.state.now = new Date(new Date(RENEWAL).getTime() + DAY);
    const r = await undoClose(w.state.token, w.deps);
    assert.equal(r.outcome, 'reopened');
    if (r.outcome !== 'reopened') return;
    assert.deepEqual(r.plans, [{ orgId: 'ws-org-1', outcome: 'not_restored', why: 'date_passed' }]);
    assert.ok(!w.calls.includes('stripe:clear'));
  });

  it('a club-paid portal is never touched: no Stripe call, nothing in the snapshot', async () => {
    const w = world({ rows: ROWS, portals: [{ ...coachPaid, billingMode: 'org_team_addon' }] });
    await closeAccount(USER, 'app', w.deps);
    assert.deepEqual(w.calls.filter(c => c.startsWith('stripe:')), []);
    assert.deepEqual(w.only().snapshot!.plansSetNotToRenew, []);
  });

  it('a portal on staff-given free time has nothing to end (the cancel route\'s refusal), and closing still goes on', async () => {
    const w = world({ rows: ROWS, portals: [coachPaid], freeTime: true });
    const r = await closeAccount(USER, 'app', w.deps);
    assert.equal(r.outcome, 'closed');
    if (r.outcome !== 'closed') return;
    assert.deepEqual(r.plans, [{ orgId: 'ws-org-1', outcome: 'nothing_to_end', why: 'free_time' }]);
    assert.deepEqual(w.calls.filter(c => c.startsWith('stripe:')), []);
  });

  it('Stripe refusing the cancel stops the close and puts it all back: a plan never keeps charging an account nobody can open', async () => {
    const w = world({ rows: ROWS, portals: [coachPaid] });
    const before = statuses(w);
    w.deps.plans.ending.scheduleCancel = async () => { throw new Error('Stripe said no'); };
    await assert.rejects(closeAccount(USER, 'app', w.deps), /a plan could not be set to end/);
    assert.deepEqual(statuses(w), before);
    assert.equal(w.state.banned, false);
    assert.equal(w.only().state, 'reopened');
    assert.deepEqual(w.state.emailsSent, []);
  });

  it('a failure after a plan was set to end runs Keep my plan for it in the roll-back', async () => {
    const w = world({ rows: ROWS, portals: [coachPaid] });
    w.state.failAt = 'email:closed:start';
    await assert.rejects(closeAccount(USER, 'app', w.deps));
    assert.ok(w.calls.includes('stripe:schedule'));
    assert.ok(w.calls.includes('stripe:clear'), 'the cancel is taken back');
    assert.equal(w.state.sub.cancel_at_period_end, false);
  });

  it('/review 2026-12-15: a row that will not come back never stops the roll-back: the person is unbanned and the close abandoned', async () => {
    const w = world({ rows: ROWS });
    w.state.failAt = 'email:closed:start';
    w.deps.restoreRow = async () => { throw new Error('database said no'); };
    await assert.rejects(closeAccount(USER, 'app', w.deps), /crash at email:closed:start/);
    assert.equal(w.state.banned, false);
    assert.equal(w.only().state, 'reopened');
  });

  it('/review 2026-12-15: a plan Stripe will not put back never stops the roll-back (the close is still abandoned, never left to the wipe)', async () => {
    const w = world({ rows: ROWS, portals: [coachPaid] });
    w.state.failAt = 'email:closed:start';
    w.deps.plans.ending.clearCancel = async () => { throw new Error('Stripe said no'); };
    await assert.rejects(closeAccount(USER, 'app', w.deps), /crash at email:closed:start/);
    assert.equal(w.state.banned, false);
    assert.equal(w.only().state, 'reopened', 'an unbanned account is never left on a closed row');
  });

  it('a plan the coach had already set to end is left alone: undo never reverses a cancel the coach chose', async () => {
    const w = world({ rows: ROWS, portals: [coachPaid] });
    w.intents.set('mine', {
      id: 'mine', orgId: 'ws-org-1', intentType: 'cancellation', targetPlan: null, keepTournamentIds: [], status: 'pending',
      effectiveAt: RENEWAL, retentionUntil: RENEWAL, reason: 'my own', fromPlan: 'team', createdBy: USER, createdByEmail: null,
      stripeSubscriptionId: 'sub_1', heldMovePlan: null, notifyOwner: true, changeLog: [], appliedAt: null, endedEmailSentAt: null,
      endsOnEmailSentAt: null, reminderEmailSentAt: null, keptEmailSentAt: null, createdAt: NOW.toISOString(),
    } as unknown as EndingIntent);
    const r = await closeAccount(USER, 'app', w.deps);
    assert.equal(r.outcome, 'closed');
    if (r.outcome !== 'closed') return;
    assert.deepEqual(r.plans, [{ orgId: 'ws-org-1', outcome: 'nothing_to_end', why: 'already_ending' }]);
    assert.deepEqual(w.only().snapshot!.plansSetNotToRenew, []);
    const u = await undoClose(w.state.token, w.deps);
    assert.ok(u.outcome === 'reopened' && u.plans.length === 0);
    assert.equal(w.intents.get('mine')!.status, 'pending', 'the coach\'s own cancel still waits');
  });

  it('a plan nothing bills (staff-comped, no subscription) is left running: ending it now could never be undone', async () => {
    const w = world({ rows: ROWS, portals: [coachPaid], subscriptionId: null });
    const r = await closeAccount(USER, 'app', w.deps);
    assert.ok(r.outcome === 'closed' && r.plans[0].outcome === 'nothing_to_end' && r.plans[0].why === 'not_billed');
    assert.ok(!w.calls.includes('plan:SUSPEND'));
    assert.deepEqual(w.calls.filter(c => c.startsWith('stripe:')), []);
  });
});

// ── Stage 4 ask (owner 2026-12-15): a plan on the closer's card on a team they don't alone own stops renewing ──────────

const handedOver: PaidForPortal = { orgId: 'ws-org-1', billingMode: 'team_direct', billingOwnerUserId: USER };

describe('Stage 4 ask: closing stops every plan still renewing on the closer\'s card, owned or not', () => {
  it('which plans: a team handed over and a co-owned team, never one the closer alone owns, never someone else\'s card', () => {
    const coOwned: OwnedPortal = { orgId: 'ws-co', billingMode: 'team_direct', workspaceState: 'independent', activeOwners: 2, billingOwnerUserId: USER };
    const alone: OwnedPortal = { orgId: 'ws-alone', billingMode: 'team_direct', workspaceState: 'independent', activeOwners: 1, billingOwnerUserId: USER };
    const paid: PaidForPortal[] = [
      handedOver,
      { orgId: 'ws-co', billingMode: 'team_direct', billingOwnerUserId: USER },
      { orgId: 'ws-alone', billingMode: 'team_direct', billingOwnerUserId: USER },
      { orgId: 'ws-theirs', billingMode: 'team_direct', billingOwnerUserId: 'someone-else' },
      { orgId: 'ws-club', billingMode: 'org_team_addon', billingOwnerUserId: USER },
    ];
    assert.deepEqual(payerPlansToStop(paid, [coOwned, alone], USER).map(p => p.orgId), ['ws-org-1', 'ws-co']);
  });

  it('/accounting 2026-12-15: a team they alone own and pay for that closing does not END (archived) is stopped instead', () => {
    const archived: OwnedPortal = { orgId: 'ws-arch', billingMode: 'team_direct', workspaceState: 'archived', activeOwners: 1, billingOwnerUserId: USER };
    assert.equal(isCoachPaidPlanToEnd(archived, USER), false);
    const paid: PaidForPortal[] = [{ orgId: 'ws-arch', billingMode: 'team_direct', billingOwnerUserId: USER }];
    assert.deepEqual(payerPlansToStop(paid, [archived], USER).map(p => p.orgId), ['ws-arch'], 'never left charging a closed account');
  });

  it('close: Stripe set to cancel at the period end with Stop renewing\'s reason, in the snapshot, owners told after the closed email', async () => {
    const w = world({ rows: ROWS, paidFor: [handedOver], payer: USER });
    const r = await closeAccount(USER, 'app', w.deps);
    assert.equal(r.outcome, 'closed');
    if (r.outcome !== 'closed') return;
    assert.deepEqual(r.plans, []);
    assert.deepEqual(r.paidFor, [{ orgId: 'ws-org-1', outcome: 'scheduled', paidThrough: RENEWAL }]);
    assert.equal([...w.intents.values()][0].reason, 'payer_stopped');
    assert.deepEqual(w.only().snapshot!.plansSetNotToRenew, [{ orgId: 'ws-org-1', paidThrough: RENEWAL, byPayer: true }]);
    assert.ok(w.calls.indexOf('stripe:schedule') < w.calls.indexOf('email:closed:start'));
    assert.ok(w.calls.indexOf('email:closed:done') < w.calls.indexOf('payerStop:announce'), 'the owners hear it after the close is done');
    assert.deepEqual(w.state.emailsSent, ['closed', 'payerStop:ws-org-1']);
  });

  it('undo puts it back to renewing on the payer\'s card', async () => {
    const w = world({ rows: ROWS, paidFor: [handedOver], payer: USER });
    await closeAccount(USER, 'app', w.deps);
    const u = await undoClose(w.state.token, w.deps);
    assert.ok(u.outcome === 'reopened');
    if (u.outcome !== 'reopened') return;
    assert.deepEqual(u.plans, [{ orgId: 'ws-org-1', outcome: 'kept', renewsOn: RENEWAL }]);
    assert.equal(w.state.sub.cancel_at_period_end, false);
    // owner 2026-12-15: the owners told it won't renew are told it renews again, after the plan is kept.
    assert.ok(w.calls.indexOf('stripe:clear') < w.calls.indexOf('payerKept:announce'));
    assert.deepEqual(w.state.emailsSent, ['closed', 'payerStop:ws-org-1', 'payerKept:ws-org-1']);
  });

  it('owner 2026-12-15: an undo of a plan the closer alone owned tells nobody (nobody was told it would stop)', async () => {
    const owned: OwnedPortal = { orgId: 'ws-org-1', billingMode: 'team_direct', workspaceState: 'independent', activeOwners: 1, billingOwnerUserId: USER };
    const w = world({ rows: ROWS, portals: [owned] });
    await closeAccount(USER, 'app', w.deps);
    const u = await undoClose(w.state.token, w.deps);
    assert.ok(u.outcome === 'reopened' && u.plans[0].outcome === 'kept');
    assert.ok(!w.calls.includes('payerKept:announce'));
  });

  it('owner 2026-12-15: the owners\' renews-again email failing never fails the undo', async () => {
    const w = world({ rows: ROWS, paidFor: [handedOver], payer: USER });
    await closeAccount(USER, 'app', w.deps);
    w.state.failAt = 'payerKept:announce';
    const u = await undoClose(w.state.token, w.deps);
    assert.equal(u.outcome, 'reopened');
    assert.equal(w.only().state, 'reopened');
    assert.equal(w.state.banned, false);
  });

  it('a plan with no real subscription is never ended now on someone else\'s team (Stop renewing\'s rule)', async () => {
    const w = world({ rows: ROWS, paidFor: [handedOver], subscriptionId: null });
    const r = await closeAccount(USER, 'app', w.deps);
    assert.ok(r.outcome === 'closed' && r.paidFor[0].outcome === 'nothing_to_end' && r.paidFor[0].why === 'not_billed');
    assert.deepEqual(w.calls.filter(c => c.startsWith('stripe:')), []);
    assert.ok(!w.calls.includes('payerStop:announce'));
  });

  it('Stripe refusing the stop puts the close back, as for an owned plan', async () => {
    const w = world({ rows: ROWS, paidFor: [handedOver], payer: USER });
    const before = statuses(w);
    w.deps.plans.ending.scheduleCancel = async () => { throw new Error('Stripe said no'); };
    await assert.rejects(closeAccount(USER, 'app', w.deps), /a plan could not be set to end/);
    assert.deepEqual(statuses(w), before);
    assert.equal(w.state.banned, false);
    assert.equal(w.only().state, 'reopened');
  });

  it('the owners\' email failing never rolls the close back', async () => {
    const w = world({ rows: ROWS, paidFor: [handedOver], payer: USER });
    w.state.failAt = 'payerStop:announce';
    const r = await closeAccount(USER, 'app', w.deps);
    assert.equal(r.outcome, 'closed');
    assert.equal(w.only().state, 'closed');
  });
});

// ── Stage 3 C: the head coach steps in (§6.2 "ownerless meanwhile", S3-2, S3-3) ─────────────────────────

const head = (userId: string, seatCreatedAt: string, over: Partial<StepInCandidate> = {}): StepInCandidate => ({
  userId, membershipId: `om-${userId}`, membershipRole: 'coach', membershipStatus: 'active', seatCreatedAt, reachable: true, closing: false, ownsAnotherTeam: false, ...over,
});
const TEAM_ORG = 'ws-org-1';
describe('no close line says time was paid when it wasn\'t (/legal 2026-12-16)', () => {
  it('a team\'s lines, the ones on the closer\'s card included, have their own words for a trial and a retried payment', () => {
    for (const standing of ['trial', 'retrying'] as const) {
      for (const line of [
        CLOSE_SCREEN_WORDS.paidForLine('Riverside', 'March 1, 2027', standing), CLOSED_WORDS.paidFor('Riverside', 'March 1, 2027', standing),
        CLOSED_WORDS.plan('Riverside', 'March 1, 2027', standing), CLOSED_EMAIL_WORDS.paidFor('Riverside', 'March 1, 2027', standing),
      ]) assert.doesNotMatch(line, /stays paid|paid through|refunded/);
    }
    for (const line of [CLOSE_SCREEN_WORDS.undo(1).before, CLOSE_SCREEN_WORDS.undo(2).before, REOPEN_WORDS.askPlans(1), REOPEN_WORDS.askPlans(2)]) {
      assert.doesNotMatch(line, /paid/);
    }
    assert.doesNotMatch(CLOSE_SCREEN_WORDS.paidForNote(false), /already paid/);
    assert.match(CLOSE_SCREEN_WORDS.paidForNote(true), /already paid isn’t refunded/);
  });

  it('the team\'s owners are told its standing, so their email never says paid', async () => {
    const w = world({ rows: ROWS, paidFor: [{ orgId: 'ws-org-1', billingMode: 'team_direct', billingOwnerUserId: USER }], payer: USER, subStatus: 'trialing' });
    await closeAccount(USER, 'app', w.deps);
    assert.ok(w.state.emailsSent.includes('payerStop:ws-org-1:trial'));
  });
});

describe('a club we\'ve been asked to delete stops renewing when its only owner closes (owner 2026-12-16)', () => {
  const club: Ownership = { orgId: 'org-a', orgName: 'Riverside', isCoachTeam: false, activeOwners: 1, deletionRequestOpen: true };
  const gone = { 'org-a': 0 };

  it('only a club they alone own with a deletion request open', () => {
    assert.deepEqual(clubsWhosePlanStops([
      club,
      { ...club, orgId: 'b', deletionRequestOpen: false },
      { ...club, orgId: 'c', activeOwners: 2 },
      { ...club, orgId: 'd', isCoachTeam: true },
    ]).map(o => o.orgId), ['org-a']);
  });

  it('close sets it to cancel at the period end, never suspends it, and names it for undo', async () => {
    const w = world({ rows: ROWS, ownerships: [club], ownersAfter: gone });
    const r = await closeAccount(USER, 'app', w.deps);
    assert.equal(r.outcome, 'closed');
    if (r.outcome !== 'closed') return;
    assert.deepEqual(r.plans, [{ orgId: 'org-a', outcome: 'scheduled', paidThrough: RENEWAL }]);
    assert.equal(w.state.sub.cancel_at_period_end, true);
    assert.ok(!w.calls.includes('plan:SUSPEND'));
    assert.deepEqual((w.only().snapshot as AccountClosureSnapshot).plansSetNotToRenew, [{ orgId: 'org-a', paidThrough: RENEWAL }]);
    assert.ok(w.calls.indexOf('stripe:schedule') < w.calls.indexOf('email:closed:start'), 'set before the email that says so');
  });

  it('its history line is a club\'s cancel, and a trial or a retried payment is never worded as paid', async () => {
    const paid = world({ rows: ROWS, ownerships: [club], ownersAfter: gone });
    await closeAccount(USER, 'app', paid.deps);
    assert.ok(paid.calls.includes('audit:billing_cancellation_scheduled'));
    for (const [subStatus, standing] of [['trialing', 'trial'], ['past_due', 'retrying']] as const) {
      const w = world({ rows: ROWS, ownerships: [club], ownersAfter: gone, subStatus });
      const r = await closeAccount(USER, 'app', w.deps);
      assert.equal(r.outcome === 'closed' && r.plans[0].outcome === 'scheduled' && r.plans[0].standing, standing);
      for (const line of [CLOSED_EMAIL_WORDS.plan('Riverside', 'March 1, 2027', standing), CLOSE_SCREEN_WORDS.clubPlanBand('Riverside', 'March 1, 2027', standing).text]) {
        assert.doesNotMatch(line, /stays paid|refunded/);
      }
    }
  });

  it('a club given free time while it still pays is stopped all the same', async () => {
    const w = world({ rows: ROWS, ownerships: [club], ownersAfter: gone, freeTime: true });
    await closeAccount(USER, 'app', w.deps);
    assert.equal(w.state.sub.cancel_at_period_end, true);
  });

  it('undo turns renewal back on', async () => {
    const w = world({ rows: ROWS, ownerships: [club], ownersAfter: gone });
    await closeAccount(USER, 'app', w.deps);
    const r = await undoClose(w.state.token, w.deps);
    assert.equal(r.outcome, 'reopened');
    assert.equal(w.state.sub.cancel_at_period_end, false);
  });

  it('undo leaves a change support made to the waiting ending since', async () => {
    const w = world({ rows: ROWS, ownerships: [club], ownersAfter: gone });
    await closeAccount(USER, 'app', w.deps);
    Object.assign([...w.intents.values()][0], { reason: 'asked to delete', createdBy: null, createdByEmail: 'support@fieldlogichq.ca' });
    const r = await undoClose(w.state.token, w.deps);
    assert.deepEqual(r.outcome === 'reopened' && r.plans, [{ orgId: 'org-a', outcome: 'not_restored', why: 'changed' }]);
    assert.equal(w.state.sub.cancel_at_period_end, true);
  });

  it('a club another owner still answers for is left renewing', async () => {
    const w = world({ rows: ROWS, ownerships: [{ ...club, activeOwners: 2 }], ownersAfter: { 'org-a': 1 } });
    await closeAccount(USER, 'app', w.deps);
    assert.ok(!w.calls.includes('stripe:schedule'));
  });

  it('a second owner who left while the close ran still stops it', async () => {
    const w = world({ rows: ROWS, ownerships: [{ ...club, activeOwners: 2 }], ownersAfter: gone });
    await closeAccount(USER, 'app', w.deps);
    assert.equal(w.state.sub.cancel_at_period_end, true);
  });

  it('payments already failing outright: left as it is, never ended today', async () => {
    const w = world({ rows: ROWS, ownerships: [club], ownersAfter: gone, subStatus: 'unpaid' });
    const r = await closeAccount(USER, 'app', w.deps);
    assert.equal(r.outcome, 'closed');
    assert.ok(!w.calls.includes('stripe:schedule') && !w.calls.includes('stripe:cancelNow') && !w.calls.includes('plan:SUSPEND'));
  });

  it('a close that fails afterwards puts renewal back', async () => {
    const w = world({ rows: ROWS, ownerships: [club], ownersAfter: gone });
    w.state.failAt = 'email:closed:start';
    await assert.rejects(closeAccount(USER, 'app', w.deps));
    assert.equal(w.state.sub.cancel_at_period_end, false);
  });
});

const coachTeam: Ownership = { orgId: TEAM_ORG, orgName: 'Riverside 12U Coaches Portal', isCoachTeam: true, activeOwners: 1, deletionRequestOpen: false };
const teamWith = (...headCoaches: StepInCandidate[]): StepInTeam => ({ orgId: TEAM_ORG, primaryOwnerUserId: USER, headCoaches });

describe('Stage 3 C: the longest-serving head coach steps in when the owner closes without handing over', () => {
  it('pure: the earliest active head coach other than the closer, with an active coach membership, reachable, not closing', () => {
    const team = teamWith(head(USER, '2024-01-01'), head('late', '2026-05-01'), head('early', '2025-02-01'));
    assert.deepEqual(pickStepIn(team, USER), { orgId: TEAM_ORG, userId: 'early', membershipId: 'om-early', previousPrimaryOwnerUserId: USER });
    for (const over of [{ reachable: false }, { closing: true }, { membershipStatus: 'suspended' }, { membershipRole: 'owner' }, { membershipId: null }, { ownsAnotherTeam: true }] as Partial<StepInCandidate>[]) {
      assert.equal(pickStepIn(teamWith(head('early', '2025-02-01', over)), USER), null, JSON.stringify(over));
    }
    assert.equal(pickStepIn(teamWith(head(USER, '2024-01-01')), USER), null, 'the closer is the only head coach');
    // /review: the hand-over's own refusals pass over a head coach who owns another team; the next one steps in.
    assert.equal(pickStepIn(teamWith(head('early', '2025-02-01', { ownsAnotherTeam: true }), head('late', '2026-05-01')), USER)?.userId, 'late');
    assert.equal(pickStepIn(teamWith(), USER), null, 'no other staff');
  });

  it('close: the head coach is made owner AFTER the re-count and BEFORE the ban, recorded in the snapshot first', async () => {
    const w = world({ rows: ROWS, ownerships: [coachTeam], stepInTeams: [teamWith(head('late', '2026-05-01'), head('early', '2025-02-01'))] });
    const r = await closeAccount(USER, 'app', w.deps);
    assert.equal(r.outcome, 'closed');
    const insertSnap = w.calls.indexOf('closure:insert');
    assert.ok(insertSnap < w.calls.indexOf('act:stepIn'), 'recorded before acting');
    assert.ok(w.calls.indexOf('act:suspend') < w.calls.indexOf('act:stepIn'));
    assert.ok(w.calls.indexOf('act:stepIn') < w.calls.indexOf('act:ban'));
    assert.equal(w.state.teams.get(TEAM_ORG)!.roles.get('early'), 'owner');
    assert.equal(w.state.teams.get(TEAM_ORG)!.roles.get('late'), 'coach', 'only one steps in (S3-3)');
    assert.equal(w.state.teams.get(TEAM_ORG)!.primary, 'early');
    assert.deepEqual(w.only().snapshot!.ownersStepIn, [{ orgId: TEAM_ORG, userId: 'early', membershipId: 'om-early', previousPrimaryOwnerUserId: USER }]);
    // the head coach's email goes AFTER the close's own email
    assert.ok(w.calls.indexOf('email:closed:done') < w.calls.indexOf('stepIn:announce'));
  });

  it('nobody is promoted when the closer is the only head coach, when there is no other staff, or when another owner remains', async () => {
    for (const o of [
      { ownerships: [coachTeam], stepInTeams: [teamWith(head(USER, '2024-01-01'))] },
      { ownerships: [coachTeam], stepInTeams: [teamWith()] },
      { ownerships: [{ ...coachTeam, activeOwners: 2 }], stepInTeams: [teamWith(head('early', '2025-02-01'))] },
    ]) {
      const w = world({ rows: ROWS, ...o });
      assert.equal((await closeAccount(USER, 'app', w.deps)).outcome, 'closed');
      assert.ok(!w.calls.includes('act:stepIn'));
      assert.deepEqual(w.only().snapshot!.ownersStepIn, []);
    }
  });

  it('a membership that moved after RECORD is skipped, not an error: the close goes on and the snapshot does not name it', async () => {
    const w = world({ rows: ROWS, ownerships: [coachTeam], stepInTeams: [teamWith(head('early', '2025-02-01'))] });
    w.state.stepInMoved.add('early');
    assert.equal((await closeAccount(USER, 'app', w.deps)).outcome, 'closed');
    assert.deepEqual(w.only().snapshot!.ownersStepIn, []);
    assert.ok(!w.calls.includes('stepIn:announce'));
  });

  it('ALL OR NOTHING: a close that fails after the promotion takes it back, AFTER the closer\'s own rows came back', async () => {
    const w = world({ rows: ROWS, ownerships: [coachTeam], stepInTeams: [teamWith(head('early', '2025-02-01'))] });
    w.state.failAt = 'email:closed:start';
    await assert.rejects(closeAccount(USER, 'app', w.deps));
    const t = w.state.teams.get(TEAM_ORG)!;
    assert.equal(t.roles.get('early'), 'coach');
    assert.equal(t.primary, USER);
    assert.ok(w.calls.indexOf('restore:om-1') < w.calls.indexOf('rollback:stepIn'), 'never ownerless while it is put back');
    assert.equal(w.only().state, 'reopened');
  });

  it('/review: a take-back that fails never keeps the closer out (rows back, the close abandoned, the error logged)', async () => {
    const w = world({ rows: ROWS, ownerships: [coachTeam], stepInTeams: [teamWith(head('early', '2025-02-01'))] });
    w.state.failAt = 'email:closed:start';
    w.deps.takeBackStepIn = async () => { throw new Error('take-back failed'); };
    await assert.rejects(closeAccount(USER, 'app', w.deps), /crash at email:closed:start/);
    assert.ok(w.calls.includes('restore:om-1'));
    assert.equal(w.only().state, 'reopened', 'the rest of the rollback still ran');
  });

  it('the head coach\'s email failing never rolls the close back', async () => {
    const w = world({ rows: ROWS, ownerships: [coachTeam], stepInTeams: [teamWith(head('early', '2025-02-01'))] });
    w.state.failAt = 'stepIn:announce';
    assert.equal((await closeAccount(USER, 'app', w.deps)).outcome, 'closed');
    assert.equal(w.state.teams.get(TEAM_ORG)!.roles.get('early'), 'owner');
    assert.equal(w.only().state, 'closed');
  });

  it('undo (S3-2): the head coach stays an owner, and the owner column goes back to the returning person', async () => {
    const w = world({ rows: ROWS, ownerships: [coachTeam], stepInTeams: [teamWith(head('early', '2025-02-01'))] });
    await closeAccount(USER, 'app', w.deps);
    assert.equal((await undoClose(w.state.token, w.deps)).outcome, 'reopened');
    const t = w.state.teams.get(TEAM_ORG)!;
    assert.equal(t.roles.get('early'), 'owner', 'two owners');
    assert.equal(t.primary, USER);
  });

  it('undo leaves the column alone when someone moved it meanwhile (it no longer names the head coach)', async () => {
    const w = world({ rows: ROWS, ownerships: [coachTeam], stepInTeams: [teamWith(head('early', '2025-02-01'))] });
    await closeAccount(USER, 'app', w.deps);
    w.state.teams.get(TEAM_ORG)!.primary = 'support-moved-it';
    await undoClose(w.state.token, w.deps);
    assert.equal(w.state.teams.get(TEAM_ORG)!.primary, 'support-moved-it');
  });

  it('⚠ the order against the plan: RECORD chose the plan before the promotion, so it still ends (account_closed) and the head coach cannot keep it; undo, as the payer, can', async () => {
    const coachPaid: OwnedPortal = { orgId: TEAM_ORG, billingMode: 'team_direct', workspaceState: 'independent', activeOwners: 1, billingOwnerUserId: USER };
    const w = world({ rows: ROWS, ownerships: [coachTeam], portals: [coachPaid], payer: USER, stepInTeams: [teamWith(head('early', '2025-02-01'))] });
    const r = await closeAccount(USER, 'app', w.deps);
    assert.ok(r.outcome === 'closed' && r.plans[0].outcome === 'scheduled');
    assert.equal([...w.intents.values()][0].reason, 'account_closed');
    // The head coach, now an owner, presses Keep my plan on the plan page: refused, it would renew the closer's card.
    const account = await w.deps.plans.readEndingAccount(TEAM_ORG);
    const kept = await keepEnding(account!, { door: 'owner', userId: 'early', email: null }, w.deps.plans.ending);
    assert.equal(kept.outcome, 'refused');
    assert.equal(w.state.sub.cancel_at_period_end, true, 'still set not to renew');
    // Undo passes the system door AS THE PAYER: Keep my plan renews on their own card (S3-2).
    const u = await undoClose(w.state.token, w.deps);
    assert.ok(u.outcome === 'reopened' && u.plans[0].outcome === 'kept');
    assert.equal(w.state.sub.cancel_at_period_end, false);
  });
});

// ── Wipe (§4 moment 2, §6.4) ─────────────────────────────────────────────────────────────────────

async function closedWorld(o: Parameters<typeof world>[0] = {}) {
  const w = world({ rows: ROWS, ...o });
  await closeAccount(USER, 'app', w.deps);
  w.state.now = new Date(new Date(w.only().purgeAfter).getTime() + WIPE_GRACE_MS + 1);
  w.calls.length = 0;
  return w;
}

describe('wipe: the end state is decided by the records, counted before anything permanent (test 3)', () => {
  it('counts every END_STATE_LINKS link (60), after the last email and before anything permanent', async () => {
    const w = await closedWorld({ hasRecords: true });
    await wipeClosure(w.only().id, w.deps);
    assert.equal(END_STATE_LINKS.length, 60);
    const count = w.calls.indexOf(`count:${END_STATE_LINKS.length}`);
    assert.ok(count > w.calls.indexOf('email:final'));
    for (const p of PERMANENT) { const i = w.calls.indexOf(p); if (i >= 0) assert.ok(i > count, `${p} ran before the record count`); }
  });

  it('a count that fails throws, and NOTHING permanent runs: a doubt never deletes', async () => {
    const w = await closedWorld({ hasRecords: 'fails' });
    await assert.rejects(wipeClosure(w.only().id, w.deps), /record count/);
    assert.deepEqual(w.calls.filter(c => PERMANENT.includes(c)), []);
    assert.equal(w.only().state, 'closed', 'left for the next run');
  });

  it('a record names them → kept as who: names kept FIRST, rows deleted, sign-in scrubbed, banned for good, never deleted', async () => {
    const w = await closedWorld({ hasRecords: true });
    const r = await wipeClosure(w.only().id, w.deps);
    assert.deepEqual(r, { outcome: 'wiped', endState: 'kept_as_who' });
    assert.ok(!w.calls.includes('wipe:deleteAccount'));
    assert.ok(w.calls.indexOf('wipe:keepNames') < w.calls.indexOf('wipe:deleteRows'), 'the clubs\' names are kept before the memberships go');
    assert.ok(w.calls.indexOf('wipe:soloTeams') < w.calls.indexOf('wipe:deleteRows'), 'solo teams are found before their seats go');
    assert.equal(w.state.bannedForGood, true);
    assert.equal(w.state.deleted, false);
    const c = w.only();
    assert.equal(c.state, 'wiped');
    assert.equal(c.snapshot, null);
    assert.equal(c.tokenHash, null);
  });

  it('no record names them → deleted: copies cleared and family links deleted BEFORE the account goes', async () => {
    const w = await closedWorld({ hasRecords: false });
    const r = await wipeClosure(w.only().id, w.deps);
    assert.deepEqual(r, { outcome: 'wiped', endState: 'deleted' });
    const del = w.calls.indexOf('wipe:deleteAccount');
    assert.ok(w.calls.indexOf('wipe:deleteRows') < del);
    assert.ok(w.calls.indexOf('wipe:scrub') < del);
    assert.ok(!w.calls.includes('wipe:keepNames'));
  });

  it('/review 2026-12-15: a closed row over an account that can still sign in (a failed undo) is marked reopened and NEVER wiped', async () => {
    const w = await closedWorld({ hasRecords: false });
    w.state.banned = false;
    const r = await wipeClosure(w.only().id, w.deps);
    assert.deepEqual(r, { outcome: 'skipped', why: 'live_account' });
    assert.equal(w.only().state, 'reopened');
    assert.deepEqual(w.calls.filter(c => PERMANENT.includes(c)), []);
    assert.ok(!w.calls.includes('email:final'), 'no last email to a working account');
  });

  it('the day-14 email goes once: a wipe that stops after it and resumes never sends it twice', async () => {
    const w = await closedWorld({ hasRecords: true });
    w.state.failAt = 'wipe:deleteRows';
    await assert.rejects(wipeClosure(w.only().id, w.deps));
    assert.equal(w.only().state, 'closed');
    const r = await wipeClosure(w.only().id, w.deps);
    assert.equal(r.outcome, 'wiped');
    assert.deepEqual(w.state.emailsSent.filter(e => e === 'final'), ['final']);
  });

  it('the day-14 email is claimed before it is sent (two runs never both send), and one that fails never holds up the wipe', async () => {
    const w = await closedWorld({ hasRecords: true });
    assert.ok(w.calls.length === 0);
    w.state.failAt = 'email:final';
    const r = await wipeClosure(w.only().id, w.deps);
    assert.equal(r.outcome, 'wiped', 'a bounced address does not keep the account past its 14 days');
    assert.ok(w.calls.indexOf('closure:finalEmail') < w.calls.indexOf('email:final'), 'claimed first');

    const twice = await closedWorld({ hasRecords: true });
    const row = twice.only();
    // A second run that read the row before the first stamped it: the claim answers no, and it sends nothing.
    const stale = { ...row };
    twice.deps.readClosure = async () => stale;
    await Promise.all([wipeClosure(row.id, twice.deps), wipeClosure(row.id, twice.deps)]);
    assert.deepEqual(twice.state.emailsSent.filter(e => e === 'final'), ['final']);
  });

  it('only a closed row past purge_after AND the grace hour is wiped; a wiped or reopened one is never run again', async () => {
    const early = world({ rows: ROWS });
    await closeAccount(USER, 'app', early.deps);
    assert.deepEqual(await wipeClosure(early.only().id, early.deps), { outcome: 'skipped', why: 'not_due' });
    // Inside the grace hour after the undo window shut: an undo that read "open" a moment ago may still be finishing.
    early.state.now = new Date(new Date(early.only().purgeAfter).getTime() + WIPE_GRACE_MS - 1);
    assert.deepEqual(await wipeClosure(early.only().id, early.deps), { outcome: 'skipped', why: 'not_due' });

    const w = await closedWorld({ hasRecords: true });
    await wipeClosure(w.only().id, w.deps);
    w.calls.length = 0;
    assert.deepEqual(await wipeClosure(w.only().id, w.deps), { outcome: 'skipped', why: 'not_closed' });
    assert.deepEqual(w.calls, []);

    const reopened = world({ rows: ROWS });
    await closeAccount(USER, 'app', reopened.deps);
    await undoClose(reopened.state.token, reopened.deps);
    reopened.state.now = new Date(NOW.getTime() + 30 * DAY);
    assert.deepEqual(await wipeClosure(reopened.only().id, reopened.deps), { outcome: 'skipped', why: 'not_closed' });
  });

  it('Stripe\'s copy of the address is moved while the address is still known; a resumed wipe after the scrub skips it', async () => {
    const w = await closedWorld({ hasRecords: true });
    w.state.failAt = 'wipe:banForGood';
    await assert.rejects(wipeClosure(w.only().id, w.deps));
    assert.equal(w.calls.filter(c => c === 'wipe:stripeEmail').length, 1);
    w.calls.length = 0;
    await wipeClosure(w.only().id, w.deps);
    assert.ok(!w.calls.includes('wipe:stripeEmail'), 'the placeholder is never looked up at Stripe');
  });
});

// ── Stage 6: the paid team, the history addresses, the coach list, the unsubscribe (§16 S6-2 to S6-4) ──────────────

describe('wipe, Stage 6: a paid coach team no other staff carries on (S6-3)', () => {
  it('is deleted FIRST (before any club name is kept for it), then the person is wiped and the closure finished', async () => {
    const w = await closedWorld({ hasRecords: true, paidSoloTeams: ['team-org-1'] });
    const r = await wipeClosure(w.only().id, w.deps);
    assert.deepEqual(r, { outcome: 'wiped', endState: 'kept_as_who' });
    assert.deepEqual(w.state.teamsDeleted, ['team-org-1']);
    const del = w.calls.indexOf('wipe:paidTeam:team-org-1');
    assert.ok(del > w.calls.indexOf('email:final'), 'after the day-14 email');
    assert.ok(del < w.calls.indexOf(`count:${END_STATE_LINKS.length}`), 'the end state counts only what is left');
    assert.ok(del < w.calls.indexOf('wipe:keepNames'), 'no club name is kept for a team about to go');
    assert.equal(w.only().state, 'wiped');
  });

  it('a team with other staff is never found (the read leaves it out), so nothing is deleted', async () => {
    const w = await closedWorld({ hasRecords: true, paidSoloTeams: [] });
    await wipeClosure(w.only().id, w.deps);
    assert.ok(!w.calls.some(c => c.startsWith('wipe:paidTeam:')));
  });

  it('money still moving: the person is wiped on day 14 anyway, the team waits, the closure stays open; the next night finishes it', async () => {
    const w = await closedWorld({ hasRecords: false, paidSoloTeams: ['team-org-1'], moneyMoving: ['team-org-1'] });
    const r = await wipeClosure(w.only().id, w.deps);
    assert.deepEqual(r, { outcome: 'waiting', endState: 'kept_as_who', teamsWaiting: 1 },
      'kept as a placeholder, not deleted: deleting the account would lose the seats that name the team');
    assert.ok(w.calls.includes('wipe:signIn') && w.calls.includes('wipe:banForGood'), 'the sign-in and contact details went on day 14');
    assert.ok(!w.calls.includes('wipe:deleteAccount'));
    assert.equal(w.only().state, 'closed', 'still open for the next night');
    assert.deepEqual(w.only().snapshot?.teamsWaiting, ['team-org-1'], 'remembered: the seats that found it are gone');
    assert.deepEqual(w.state.emailsSent.filter(e => e === 'final'), ['final']);

    // The next night: the money landed. Found from the closure (the seats are gone), deleted, and only now the dated line.
    w.state.moneyMoving.clear();
    w.calls.length = 0;
    const next = await wipeClosure(w.only().id, w.deps);
    assert.deepEqual(next, { outcome: 'wiped', endState: 'deleted' }, 'nothing names them any more: the account is deleted');
    assert.deepEqual(w.state.teamsDeleted, ['team-org-1']);
    assert.deepEqual(w.only().snapshot, null);
    assert.equal(w.only().state, 'wiped');
    assert.ok(!w.calls.includes('email:final'), 'the day-14 email is never sent twice');
    assert.ok(!w.calls.includes('wipe:historyAddresses'), 'the address was already gone: nothing to look up');
  });
});

describe('wipe, Stage 6: addresses, the coach list and the unsubscribe (S6-2, S6-4, CASL note)', () => {
  it('clears the address from club history and keeps the unsubscribe at the address, while the address is known, before the opt-out row and the sign-in go', async () => {
    const w = await closedWorld({ hasRecords: true });
    await wipeClosure(w.only().id, w.deps);
    assert.deepEqual(w.state.historyScrubbed, ['pat@example.com']);
    const stop = w.calls.indexOf('wipe:marketingStop');
    const history = w.calls.indexOf('wipe:historyAddresses');
    assert.ok(stop >= 0 && stop < w.calls.indexOf('wipe:deleteAtWipe'), 'before user_marketing_opt_outs (delete-at-wipe) goes');
    assert.ok(history >= 0 && history < w.calls.indexOf('wipe:signIn'), 'before the sign-in that holds the address is replaced');
    assert.ok(stop > w.calls.indexOf(`count:${END_STATE_LINKS.length}`), 'after the count: a doubt still changes nothing');
  });

  it('the deleted end state clears the history addresses too (the account goes, the club rows stay)', async () => {
    const w = await closedWorld({ hasRecords: false });
    await wipeClosure(w.only().id, w.deps);
    assert.ok(w.calls.indexOf('wipe:historyAddresses') < w.calls.indexOf('wipe:deleteAccount'));
    assert.ok(w.calls.indexOf('wipe:marketingStop') < w.calls.indexOf('wipe:deleteAccount'));
  });

  it('takes the closed coach off this season\'s coach list BEFORE the count, on both end states (/review 2026-12-15)', async () => {
    for (const hasRecords of [true, false]) {
      const w = await closedWorld({ hasRecords });
      await wipeClosure(w.only().id, w.deps);
      const lists = w.calls.indexOf('wipe:liveCoachLists');
      assert.ok(lists >= 0 && lists < w.calls.indexOf(`count:${END_STATE_LINKS.length}`), 'a list row is not a record that keeps the account');
    }
  });

  it('a count that fails changes nothing past the paid team and the coach list: no address cleared, no seat touched', async () => {
    const w = await closedWorld({ hasRecords: 'fails' });
    await assert.rejects(wipeClosure(w.only().id, w.deps), /record count/);
    for (const c of ['wipe:historyAddresses', 'wipe:marketingStop', 'wipe:keepNames', 'wipe:signIn']) assert.ok(!w.calls.includes(c), c);
  });
});

describe('a paid team and its free base are one team on the close screen (walk B, 2026-12-16)', () => {
  const bases = [{ basicTeamId: 'free-1', orgId: 'org-1', repTeamId: 'rep-1' }];
  it('hidden when the paid team is shown: as their own paid team, or as their staff seat', () => {
    assert.deepEqual([...freeTeamsShownAsPaid(bases, [], ['org-1'])], ['free-1']);
    assert.deepEqual([...freeTeamsShownAsPaid(bases, ['rep-1'], [])], ['free-1']);
  });
  it('kept when the screen shows no paid team for it, so a free team never disappears', () => {
    assert.equal(freeTeamsShownAsPaid(bases, ['rep-other'], ['org-other']).size, 0);
    assert.equal(freeTeamsShownAsPaid([{ ...bases[0], repTeamId: null }], [], []).size, 0);
  });
});

describe('the only coach of a team closing keeps is told who can add one (owner 2026-12-16)', () => {
  it('their club, or us when the coach team is theirs alone; nothing when its owner is still there', () => {
    assert.equal(keptTeamHelper({ id: 'club', isCoachTeam: false }, []), 'club');
    assert.equal(keptTeamHelper({ id: 'own', isCoachTeam: true }, ['own']), 'support');
    assert.equal(keptTeamHelper({ id: 'theirs', isCoachTeam: true }, ['own']), null);
    assert.equal(keptTeamHelper(undefined, ['own']), null);
  });
  it('the screen says the team is kept, never that it is deleted', () => {
    for (const band of [CLOSE_SCREEN_WORDS.onlyCoachKeptOwn('U11'), CLOSE_SCREEN_WORDS.onlyCoachKeptClub('U11', 'Milton Softball')]) {
      assert.equal(band.lead, 'You are the only coach on U11.');
      assert.match(band.text, /^The team is kept/);
      assert.doesNotMatch(band.text, /delet/i);
    }
    assert.match(CLOSE_SCREEN_WORDS.onlyCoachKeptClub('U11', 'Milton Softball').text, /Milton Softball can add another coach/);
    assert.match(readCode('lib/account-close-screen-server.ts'), /keptTeamHelper\(org, aloneCoachTeams\)/);
  });
});

describe('Keep never renews the card of a person who has closed their account (owner 2026-12-16)', () => {
  const coachPaid: OwnedPortal = { orgId: TEAM_ORG, billingMode: 'team_direct', workspaceState: 'independent', activeOwners: 1, billingOwnerUserId: USER };
  const staff = { door: 'operator' as const, userId: null, email: 'support@example.com' };
  async function closed() {
    const w = world({ rows: ROWS, portals: [coachPaid], payer: USER });
    await closeAccount(USER, 'app', w.deps);
    const account = (await w.deps.plans.readEndingAccount(TEAM_ORG))!;
    return { w, account, row: [...w.intents.values()][0] };
  }

  it('staff are refused and Stripe is not touched, whatever wrote the ending on a coach team', async () => {
    const { w, account, row } = await closed();
    w.intents.set(row.id, { ...row, reason: 'payer_stopped' });
    const asked: string[] = [];
    w.deps.plans.ending.accountClosed = async id => { asked.push(id); return true; };
    w.calls.length = 0;
    const r = await keepEnding(account, staff, w.deps.plans.ending);
    assert.equal(r.outcome, 'refused');
    assert.deepEqual(asked, [USER]);
    assert.ok(!w.calls.includes('stripe:clear'));
  });

  it('a club\'s plan stopped by a close, its closer since wiped: refused without asking anyone', async () => {
    const { w, account, row } = await closed();
    w.intents.set(row.id, { ...row, createdBy: null });
    const r = await keepEnding({ ...account, coachPayerUserId: undefined }, staff, w.deps.plans.ending);
    assert.equal(r.outcome, 'refused');
  });

  it('the person\'s own undo keeps their own plan, and is never asked about', async () => {
    const { w, account } = await closed();
    w.deps.plans.ending.accountClosed = async () => { throw new Error('the payer pressing is not asked about'); };
    const r = await keepEnding(account, { door: 'system', userId: USER, email: null }, w.deps.plans.ending, { notifyOwner: false });
    assert.equal(r.outcome, 'kept');
  });

  it('production reads both closed states and never reads a failure as open', () => {
    const code = readCode('lib/plan-ending-server.ts');
    assert.match(code, /from\('account_closures'\)[\s\S]{0,120}\.in\('state', \['closed', 'wiped'\]\)/);
    assert.match(code, /if \(error\) throw new Error\(`Couldn’t check whether the account is closed/);
  });

  it('a paid team\'s free base goes with it, also after a night\'s wait; the screen never promises to delete one otherwise', () => {
    const server = readCode('lib/account-close-server.ts');
    assert.match(server, /if \(r\.ok\) return deleted\(\);/);
    assert.match(server, /deleteFreeTeamIfUnused\(b\.basic_coach_team_id/);
    const screen = readCode('lib/account-close-screen-server.ts');
    assert.match(screen, /freeTeamsShownAsPaid\(bases, staffTeamIds, paidOwned\.map\(p => p\.orgId\)\)/);
    assert.match(screen, /if \(underPaid\.has\(id\)\) continue;/);
  });
});
