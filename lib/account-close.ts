/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * THE CLOSE ENGINE — Close my account, Stage 2 (CLOSE_MY_ACCOUNT_PLAN.md §4, §6, §8; build prompt
 * CLOSE_MY_ACCOUNT_STAGE2_BUILD_PROMPT.md). Three functions, acting only from Stage 1's verdicts (lib/account-close-plan.ts):
 *
 *   closeAccount  moment 1 (§4, §8): CHECKS (nothing changes on a refusal) → RECORD (the closure row and its snapshot, before
 *                 anything changes) → ACT (flip statuses, re-check no club was left without an owner, ban, end every session,
 *                 end each coach-paid plan by the plan page's own path, then drop alert addresses and the other
 *                 delete-at-close rows, which cannot be put back) → then AWAIT the email.
 *                 ⚠ ALL OR NOTHING (review 2026-12-14): the undo token lives only in that email, so a close that fails
 *                 part-way (a database error, Stripe refusing a plan's end, the email itself) is ROLLED BACK — rows
 *                 restored, ban lifted, plans kept — and the closure marked reopened, then the error is thrown. A closed
 *                 account nobody can undo is never left behind.
 *   undoClose     the emailed link (§8): one conditional update to `reopened`, then restore from the snapshot — only rows still
 *                 in the status the close set — unban, and "Keep my plan" for each plan the close set not to renew. A failure
 *                 after the reopen puts the row back to `closed`, so the same link works again.
 *   wipeClosure   moment 2, day 14 (§4, §6.4): resumable and idempotent. The last email (at most once, best effort), then the
 *                 end state (a record names them → kept as a name; none does → deleted), then `wiped` by one conditional
 *                 update at the very end. It runs an hour after the undo window shuts, so the two never overlap.
 *
 * The logic only: every database, sign-in, Stripe and email step is a dependency (CloseDeps), the way lib/plan-ending.ts takes
 * EndingDeps, so tests/unit/account-close.test.ts runs it against an in-memory world. The real dependencies are
 * lib/account-close-server.ts. Plan endings go through lib/plan-ending.ts itself (`scheduleEnding` / `keepEnding`, door
 * 'system'), never a second path (§6.2).
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

import { createHash, randomBytes } from 'node:crypto';
import {
  END_STATE_LINKS, SCRUB_COPIES, STATUS_AT_CLOSE, wipeEndState,
  type AccountClosureSnapshot, type LinkKey, type SuspendedTable, type WipeEndState,
} from './account-close-plan.ts';
import {
  hasRealSubscription, keepEnding, scheduleEnding, stripeIdToStopNow,
  type EndingAccount, type EndingActor, type EndingDeps,
} from './plan-ending.ts';

export const UNDO_DAYS = 14;
const DAY_MS = 86_400_000;
/** The wipe waits this long past the undo window's end, so an undo that read "still open" a moment before can finish
 *  before the wipe starts (two servers' clocks need not agree to the second). */
export const WIPE_GRACE_MS = 60 * 60 * 1000;

export type ClosedVia = 'app' | 'web_request';
export type ClosureState = 'closed' | 'reopened' | 'wiped';
export type SnapshotRow = AccountClosureSnapshot['rows'][number];

export interface ClosureRow {
  id: string;
  userId: string;
  state: ClosureState;
  closedAt: string;
  purgeAfter: string;
  snapshot: AccountClosureSnapshot | null;
  finalEmailAt: string | null;
}

/** SHA-256 of the undo link's token: the only form the closure row ever holds (mig 645). */
export function hashUndoToken(token: string): string {
  return createHash('sha256').update(token, 'utf8').digest('hex');
}

/** A fresh undo token: 32 random bytes, URL-safe. */
export function newUndoToken(): string {
  return randomBytes(32).toString('base64url');
}

// ── Checks (§6.1) ────────────────────────────────────────────────────────────────────────────────

/** One organization the closing person is an active owner of. */
export interface Ownership {
  orgId: string;
  orgName: string;
  /** `account_kind = 'team_workspace'`: a coach team's own organization. Its coach is always its only owner. */
  isCoachTeam: boolean;
  /** Active owners of it, the closing person included. */
  activeOwners: number;
  /** An open club deletion request (`org_deletion_requests.status = 'sent'`): Ask 5, the owner may close. */
  deletionRequestOpen: boolean;
}

/**
 * The clubs that stop this close (§6.1, ruling 1): a club whose only active owner this person is, with no deletion request
 * open. ⚠ A coach team's own organization is SKIPPED: its coach is always its only owner, and ruling 6 says closing never
 * blocks (§6.2 "what this changes", item 1). Every unresolved club is listed, not the first.
 */
export function clubsNeedingHandover(ownerships: Ownership[]): Array<{ orgId: string; orgName: string }> {
  return ownerships
    .filter(o => !o.isCoachTeam && o.activeOwners <= 1 && !o.deletionRequestOpen)
    .map(o => ({ orgId: o.orgId, orgName: o.orgName }));
}

/** The two ways out a club's only owner is offered (§6.1, ruling 1), named by the refusal itself so the close screen (Stage 4)
 *  never offers one the engine does not know: make an existing active admin a co-owner (app/api/admin/members/[memberId]/
 *  co-owner, Stage 3 A), or ask us to delete the club (the existing deletion request, which also lets the close go on: Ask 5). */
export const SOLE_OWNER_WAYS_OUT = ['make_co_owner', 'ask_to_delete_club'] as const;
export type SoleOwnerWayOut = typeof SOLE_OWNER_WAYS_OUT[number];

// ── The plans closing may end (§6.2 item 3) ──────────────────────────────────────────────────────

/** A coach team's organization this person is an active owner of, with its workspace's billing facts. */
export interface OwnedPortal {
  orgId: string;
  /** `team_workspaces.billing_mode`: only `team_direct` is paid by the coach. */
  billingMode: string | null;
  /** `team_workspaces.workspace_state`: only `independent` is still the coach's own team. */
  workspaceState: string | null;
  activeOwners: number;
}

/**
 * Is this a plan closing ends? Only a COACH-PAID plan of a team the person alone owns. ⚠ Never a club-paid portal
 * (`org_team_addon`: its subscription id is the club's add-on, which `readEndingAccount` falls back to), never a team that
 * moved into or became a club (`club_included`, `org_owned`), never staff-given free time (`platform_override`), and never a
 * team another owner still answers for. An allowlist, so a new billing mode is never ended by default.
 */
export function isCoachPaidPlanToEnd(p: OwnedPortal): boolean {
  return p.billingMode === 'team_direct' && p.workspaceState === 'independent' && p.activeOwners <= 1;
}

export type PlanEndOutcome =
  | { orgId: string; outcome: 'scheduled'; paidThrough: string | null }
  | { orgId: string; outcome: 'ended' }
  | { orgId: string; outcome: 'nothing_to_end'; why: 'free_time' | 'already_ended' | 'already_ending' | 'not_billed' | 'not_found' }
  | { orgId: string; outcome: 'refused'; error: string };

export type PlanKeepOutcome =
  | { orgId: string; outcome: 'kept'; renewsOn: string | null }
  | { orgId: string; outcome: 'not_restored'; why: 'date_passed' | 'nothing_waiting' | 'refused' | 'not_found'; error?: string };

export interface PlanDeps {
  readOwnedPortals(userId: string): Promise<OwnedPortal[]>;
  readEndingAccount(orgId: string): Promise<EndingAccount | null>;
  /** Staff-given free time running or ended on this portal: there is nothing to end (the cancel route refuses it). */
  onFreeTime(orgId: string): Promise<boolean>;
  ending: EndingDeps;
  /** Stops a subscription that is not paying, as the cancel route does after an immediate end. */
  stopSubscriptionNow(subscriptionId: string): Promise<void>;
  writeBillingAudit(orgId: string, actorUserId: string, action: string, details: Record<string, unknown>): Promise<void>;
}

/** The cancel route's own sequence (`POST /api/billing/cancel/confirm`), for one coach team, by the system door. */
export async function endCoachPlan(orgId: string, userId: string, deps: PlanDeps): Promise<PlanEndOutcome> {
  const account = await deps.readEndingAccount(orgId);
  if (!account) return { orgId, outcome: 'nothing_to_end', why: 'not_found' };
  if (await deps.onFreeTime(orgId)) return { orgId, outcome: 'nothing_to_end', why: 'free_time' };
  if (account.subscriptionStatus === 'canceled') return { orgId, outcome: 'nothing_to_end', why: 'already_ended' };
  // The coach already set it to end (a cancel, or a move to the free plan, waiting): it stops charging on its own. Taking it
  // over would let undo's "Keep my plan" reverse a choice the coach made themselves (review 2026-12-14).
  if (await deps.ending.findPending(orgId)) return { orgId, outcome: 'nothing_to_end', why: 'already_ending' };
  // Nothing is billed and nothing at Stripe could charge (staff-comped, a dev mock id): leave it running. Ending it would end
  // it NOW (no date to wait for), which undo cannot bring back, and it stops no charge (review 2026-12-14).
  if (!hasRealSubscription(account) && !stripeIdToStopNow(account)) return { orgId, outcome: 'nothing_to_end', why: 'not_billed' };
  const actor: EndingActor = { door: 'system', userId, email: null };
  // notifyOwner false: the closing person is the only owner and their membership is already suspended, so nobody would get
  // the plan's "ends on" email; the closure email states the plan line instead (Stage 5, §6.2 "words that carry it").
  const result = await scheduleEnding(account, actor, { reason: 'account_closed', notifyOwner: false }, deps.ending);
  if (result.outcome === 'refused') return { orgId, outcome: 'refused', error: result.error };
  if (result.outcome === 'ended') {
    await deps.writeBillingAudit(orgId, userId, 'coaches_portal_cancellation_confirmed', {
      fromPlan: account.ownPlan, retainedTournamentIds: result.ended.retainedTournamentIds, retentionUntil: result.ended.retentionUntil,
      teamWorkspaceId: account.teamWorkspaceId, accountClosed: true,
    });
    const stop = stripeIdToStopNow(account);
    if (stop) {
      try {
        await deps.stopSubscriptionNow(stop);
      } catch (e) {
        await deps.writeBillingAudit(orgId, userId, 'billing_stripe_reconciliation_failed', {
          action: 'cancellation', stripeSubscriptionId: stop, error: e instanceof Error ? e.message : String(e), accountClosed: true,
        });
      }
    }
    return { orgId, outcome: 'ended' };
  }
  await deps.writeBillingAudit(orgId, userId, 'coaches_portal_cancellation_scheduled', {
    fromPlan: account.ownPlan, endsAt: result.endsAt, heldMovePlan: result.heldMovePlan, recorded: result.recorded, accountClosed: true,
  });
  return { orgId, outcome: 'scheduled', paidThrough: result.endsAt };
}

/** "Keep my plan" (`POST /api/billing/cancel/keep`'s sequence), by the system door. A date already passed is not restored. */
export async function keepCoachPlan(plan: { orgId: string; paidThrough: string | null }, userId: string, now: Date, deps: PlanDeps): Promise<PlanKeepOutcome> {
  const { orgId } = plan;
  if (plan.paidThrough && new Date(plan.paidThrough).getTime() <= now.getTime()) return { orgId, outcome: 'not_restored', why: 'date_passed' };
  const account = await deps.readEndingAccount(orgId);
  if (!account) return { orgId, outcome: 'not_restored', why: 'not_found' };
  const result = await keepEnding(account, { door: 'system', userId, email: null }, deps.ending, { notifyOwner: false });
  if (result.outcome === 'nothing') return { orgId, outcome: 'not_restored', why: 'nothing_waiting' };
  if (result.outcome === 'refused') {
    return { orgId, outcome: 'not_restored', why: result.status === 409 ? 'date_passed' : 'refused', error: result.error };
  }
  await deps.writeBillingAudit(orgId, userId, 'billing_cancellation_kept', {
    renewsOn: result.renewsOn, renewsAs: result.renewsAs, moveNotRestored: result.moveNotRestored, accountReopened: true,
  });
  return { orgId, outcome: 'kept', renewsOn: result.renewsOn };
}

// ── The dependencies ─────────────────────────────────────────────────────────────────────────────

export type RestoreOutcome = 'restored' | 'changed' | 'conflict';

export interface CloseDeps {
  now(): Date;
  newToken(): string;

  // checks
  readOwnerships(userId: string): Promise<Ownership[]>;
  findOpenClosure(userId: string): Promise<ClosureRow | null>;

  // record
  /** Every row of STATUS_AT_CLOSE's tables this person holds that is not already in its close status, with its status now. */
  readRowsToSuspend(userId: string): Promise<SnapshotRow[]>;
  /** 'conflict' when the one-open index refused it (a second close of the same account). */
  insertClosure(row: { userId: string; via: ClosedVia; closedAt: string; purgeAfter: string; undoTokenHash: string; snapshot: AccountClosureSnapshot }): Promise<ClosureRow | 'conflict'>;
  /** Writes the snapshot only while the row is still `closed`. */
  updateSnapshot(closureId: string, snapshot: AccountClosureSnapshot): Promise<void>;

  // act
  suspendRows(rows: SnapshotRow[], at: string): Promise<void>;
  /** Active owners of each organization now (an organization with none is absent or 0). */
  countActiveOwners(orgIds: string[]): Promise<Map<string, number>>;
  /** A close that could not finish: `closed` → `reopened` (conditional on `closed`), after the roll-back put everything back. */
  abandonClosure(closureId: string, at: string): Promise<void>;
  ban(userId: string): Promise<void>;
  /** `signOutEverywhere` (lib/two-step-reset.ts, mig 474). False when it could not. */
  endSessions(userId: string): Promise<boolean>;
  /** `removeAccountAlertAddresses` (lib/account-alert-addresses.ts, §9.3). */
  removeAlertAddresses(userId: string): Promise<void>;
  /** The other `delete-at-close` rows (calendar feeds, outstanding staff invitations). */
  deleteAtClose(userId: string): Promise<void>;
  plans: PlanDeps;

  // the email (Stage 5 writes the real one)
  sendClosedEmail(p: { userId: string; closureId: string; token: string; purgeAfter: string; plans: PlanEndOutcome[] }): Promise<void>;

  // undo
  findClosureByTokenHash(hash: string): Promise<ClosureRow | null>;
  /** `… SET state = 'reopened' WHERE id = $1 AND state = 'closed'`: true only for the one caller that moved it. */
  reopenClosure(closureId: string, at: string): Promise<boolean>;
  /** Puts one row back to its snapshot status ONLY while it still holds the close's status ('changed' otherwise); a family
   *  link restored over a re-invitation would break `family_links_live_child_uniq`: 'conflict', left as it is. */
  restoreRow(row: SnapshotRow): Promise<RestoreOutcome>;
  unban(userId: string): Promise<void>;
  /** An undo that failed after its reopen: `reopened` → `closed` (conditional on `reopened`), so the link works again. */
  revertReopen(closureId: string): Promise<void>;

  // wipe
  readClosure(closureId: string): Promise<ClosureRow | null>;
  sendFinalEmail(p: { userId: string; closureId: string }): Promise<void>;
  /** Stamps final_email_at only while it is null and the row is `closed`; true only for the one caller that stamped it (the
   *  stamp is the claim, made BEFORE the send, so two wipe runs never both send). */
  markFinalEmailSent(closureId: string, at: string): Promise<boolean>;
  /** Does a row in any of these links name the person? A failed or empty count THROWS: a doubt never deletes. */
  countEndStateRecords(userId: string, links: ReadonlyArray<LinkKey>): Promise<boolean>;
  /** The account's address now (null when the account is already gone: a wipe that resumes after its delete). */
  readAccountEmail(userId: string): Promise<string | null>;
  /** At Stripe, a customer whose email is this address gets an active owner's address, or none (§6.1). */
  moveStripeCustomerEmails(email: string): Promise<void>;
  /** Copies each club's name for the person onto the account (app_metadata kept_names) BEFORE the memberships go. */
  keepClubNames(userId: string): Promise<void>;
  /** The free teams this close took the person off whose last active member they were (§4 moment 2; the snapshot's rows). */
  deleteSoloFreeTeams(userId: string, snapshot: AccountClosureSnapshot | null): Promise<void>;
  /** Deletes every row the person holds in STATUS_AT_CLOSE's tables (memberships, seats, family links, chat rooms). */
  deleteSuspendedRows(userId: string): Promise<void>;
  /** Clears each SCRUB_COPIES copy. */
  scrubCopies(userId: string, copies: typeof SCRUB_COPIES): Promise<void>;
  // kept as who
  deleteAtWipe(userId: string): Promise<void>;
  /** Blanks `team_workspaces.primary_owner_user_id` / `billing_owner_user_id` (the two owner-seat columns). */
  clearOwnerSeats(userId: string): Promise<void>;
  /** Email → closed-<id>@closed.invalid (confirmed), random password, user_metadata emptied, MFA factors and two_step_* rows gone. */
  scrubSignIn(userId: string): Promise<void>;
  banForGood(userId: string): Promise<void>;
  // deleted
  /** deleteUser; an account already gone counts as done (a resumed wipe). */
  deleteAccount(userId: string): Promise<void>;

  /** `… SET state = 'wiped' … WHERE id = $1 AND state = 'closed'`; snapshot and token hash cleared. */
  finishWipe(closureId: string, at: string, endState: WipeEndState): Promise<boolean>;
}

// ── Close ────────────────────────────────────────────────────────────────────────────────────────

export type CloseResult =
  | { outcome: 'closed'; closureId: string; purgeAfter: string; plans: PlanEndOutcome[]; sessionsEnded: boolean }
  | { outcome: 'already_closed'; closureId: string; purgeAfter: string }
  | { outcome: 'refused'; reason: 'sole_owner'; clubs: Array<{ orgId: string; orgName: string }>; waysOut: readonly SoleOwnerWayOut[] };

export async function closeAccount(userId: string, via: ClosedVia, deps: CloseDeps): Promise<CloseResult> {
  // CHECKS — nothing changes on a refusal.
  const open = await deps.findOpenClosure(userId);
  if (open) return { outcome: 'already_closed', closureId: open.id, purgeAfter: open.purgeAfter };
  const ownerships = await deps.readOwnerships(userId);
  const clubs = clubsNeedingHandover(ownerships);
  if (clubs.length > 0) return { outcome: 'refused', reason: 'sole_owner', clubs, waysOut: SOLE_OWNER_WAYS_OUT };

  // RECORD — the whole snapshot before anything changes.
  const now = deps.now();
  const closedAt = now.toISOString();
  const purgeAfter = new Date(now.getTime() + UNDO_DAYS * DAY_MS).toISOString();
  const rows = await deps.readRowsToSuspend(userId);
  const portals = (await deps.plans.readOwnedPortals(userId)).filter(isCoachPaidPlanToEnd);
  const token = deps.newToken();
  const snapshot: AccountClosureSnapshot = { rows, plansSetNotToRenew: portals.map(p => ({ orgId: p.orgId, paidThrough: null })) };
  const inserted = await deps.insertClosure({ userId, via, closedAt, purgeAfter, undoTokenHash: hashUndoToken(token), snapshot });
  if (inserted === 'conflict') {
    // A second close of the same account landed first: return the open one, change nothing.
    const winner = await deps.findOpenClosure(userId);
    if (!winner) throw new Error('account close: the one-open index refused the row, but no open closure was found');
    return { outcome: 'already_closed', closureId: winner.id, purgeAfter: winner.purgeAfter };
  }

  // ACT — all or nothing: any failure below rolls back what was done and throws (the header's ⚠).
  const plans: PlanEndOutcome[] = [];
  const done = { banned: false };
  try {
    await deps.suspendRows(rows, closedAt);
    // Two owners of one club closing at the same moment each saw the other still there. Counted again after our own seat
    // went: a club with no active owner left means this close loses, and is put back (both may lose; neither orphans it).
    const orphaned = await clubsLeftWithoutOwner(ownerships, deps);
    if (orphaned.length > 0) throw new ClubLeftWithoutOwner(orphaned);
    await deps.ban(userId);
    done.banned = true;
    const sessionsEnded = await deps.endSessions(userId);
    for (const p of portals) {
      const ended = await endCoachPlan(p.orgId, userId, deps.plans);
      plans.push(ended);
      // A plan still billing after its owner closed is a charge nobody can stop: the close does not go through without it.
      if (ended.outcome === 'refused') throw new Error(`account close: a plan could not be set to end (${ended.orgId}): ${ended.error}`);
    }
    // The snapshot now names only the plans actually set not to renew, with their real dates.
    const kept = plans.flatMap(p => (p.outcome === 'scheduled' ? [{ orgId: p.orgId, paidThrough: p.paidThrough }] : []));
    await deps.updateSnapshot(inserted.id, { rows, plansSetNotToRenew: kept });
    // Last of the changes because they cannot be put back: a phone's alert address, calendar feeds, open invitations.
    await deps.removeAlertAddresses(userId);
    await deps.deleteAtClose(userId);

    // EMAIL — last, awaited (Amplify drops an un-awaited send). It carries the only copy of the undo token.
    await deps.sendClosedEmail({ userId, closureId: inserted.id, token, purgeAfter, plans });
    return { outcome: 'closed', closureId: inserted.id, purgeAfter, plans, sessionsEnded };
  } catch (error) {
    try {
      await rollBackClose(inserted.id, userId, rows, plans, done.banned, deps);
    } catch (rollBackError) {
      // Both failed: say so loudly. The row stays `closed` (the wipe would finish it); support must reopen it by hand.
      console.error('[account-close] a failed close could not be rolled back; reopen it by hand:', inserted.id, rollBackError);
    }
    if (error instanceof ClubLeftWithoutOwner) return { outcome: 'refused', reason: 'sole_owner', clubs: error.clubs, waysOut: SOLE_OWNER_WAYS_OUT };
    throw error;
  }
}

class ClubLeftWithoutOwner extends Error {
  readonly clubs: Array<{ orgId: string; orgName: string }>;
  constructor(clubs: Array<{ orgId: string; orgName: string }>) {
    super('account close: a club would be left without an owner');
    this.clubs = clubs;
  }
}

/** The clubs (never a coach team; never one with a deletion request open) that have no active owner left right now. */
async function clubsLeftWithoutOwner(ownerships: Ownership[], deps: CloseDeps): Promise<Array<{ orgId: string; orgName: string }>> {
  const watched = ownerships.filter(o => !o.isCoachTeam && !o.deletionRequestOpen);
  if (watched.length === 0) return [];
  const counts = await deps.countActiveOwners(watched.map(o => o.orgId));
  return watched.filter(o => (counts.get(o.orgId) ?? 0) === 0).map(o => ({ orgId: o.orgId, orgName: o.orgName }));
}

/** Puts back what a failed close changed (rows still in the close's status, the ban if it set one, plans it set not to renew),
 *  then marks the closure reopened. Sessions ended stay ended: the person signs in again. */
async function rollBackClose(
  closureId: string, userId: string, rows: SnapshotRow[], plans: PlanEndOutcome[], banned: boolean, deps: CloseDeps,
): Promise<void> {
  const now = deps.now();
  for (const r of rows) await deps.restoreRow(r);
  if (banned) await deps.unban(userId);
  for (const p of plans) {
    if (p.outcome === 'scheduled') await keepCoachPlan({ orgId: p.orgId, paidThrough: p.paidThrough }, userId, now, deps.plans);
  }
  await deps.abandonClosure(closureId, now.toISOString());
}

// ── Undo ─────────────────────────────────────────────────────────────────────────────────────────

export type UndoResult =
  | { outcome: 'reopened'; userId: string; restored: number; leftAsChanged: SnapshotRow[]; leftForReinvite: SnapshotRow[]; plans: PlanKeepOutcome[] }
  | { outcome: 'invalid' }
  | { outcome: 'used' }
  | { outcome: 'expired' };

/** Which answer a token gets before anything is written (pure; the clock is injected). */
export function undoRefusal(row: ClosureRow | null, now: Date): 'invalid' | 'used' | 'expired' | null {
  if (!row) return 'invalid';
  if (row.state === 'reopened') return 'used';
  if (row.state === 'wiped' || new Date(row.purgeAfter).getTime() <= now.getTime()) return 'expired';
  return null;
}

export async function undoClose(token: string, deps: CloseDeps): Promise<UndoResult> {
  const now = deps.now();
  const row = typeof token === 'string' && token.length >= 16 ? await deps.findClosureByTokenHash(hashUndoToken(token)) : null;
  const refusal = undoRefusal(row, now);
  if (refusal) return { outcome: refusal };
  if (!(await deps.reopenClosure(row!.id, now.toISOString()))) {
    // Someone else moved it between the read and the write: a second press of the link, or the wipe.
    const again = await deps.findClosureByTokenHash(hashUndoToken(token));
    return { outcome: again?.state === 'reopened' ? 'used' : 'expired' };
  }
  const snapshot = row!.snapshot ?? { rows: [], plansSetNotToRenew: [] };
  try {
    let restored = 0;
    const leftAsChanged: SnapshotRow[] = [];
    const leftForReinvite: SnapshotRow[] = [];
    for (const r of snapshot.rows) {
      const outcome = await deps.restoreRow(r);
      if (outcome === 'restored') restored += 1;
      else if (outcome === 'changed') leftAsChanged.push(r);
      else leftForReinvite.push(r);
    }
    await deps.unban(row!.userId);
    const plans: PlanKeepOutcome[] = [];
    for (const p of snapshot.plansSetNotToRenew) plans.push(await keepCoachPlan(p, row!.userId, now, deps.plans));
    return { outcome: 'reopened', userId: row!.userId, restored, leftAsChanged, leftForReinvite, plans };
  } catch (error) {
    // The link is the person's only way back: a failure part-way puts the row back to `closed`, so pressing it again finishes
    // the job (every step is safe to repeat: a row already restored reads as changed and is left alone).
    await deps.revertReopen(row!.id).catch(e => console.error('[account-close] a failed undo could not be put back to closed; reopen it by hand:', row!.id, e));
    throw error;
  }
}

/** The status undo writes back for one snapshot row, and the status it must find there first (the close's). */
export function restoreStep(row: SnapshotRow): { table: SuspendedTable; id: string; from: string; to: string; revokedAt: string | null } {
  return { table: row.table, id: row.id, from: STATUS_AT_CLOSE[row.table], to: row.status, revokedAt: row.revokedAt ?? null };
}

// ── Wipe ─────────────────────────────────────────────────────────────────────────────────────────

export type WipeResult =
  | { outcome: 'wiped'; endState: WipeEndState }
  | { outcome: 'skipped'; why: 'not_found' | 'not_closed' | 'not_due' | 'lost_race' };

export async function wipeClosure(closureId: string, deps: CloseDeps): Promise<WipeResult> {
  const now = deps.now();
  const row = await deps.readClosure(closureId);
  if (!row) return { outcome: 'skipped', why: 'not_found' };
  if (row.state !== 'closed') return { outcome: 'skipped', why: 'not_closed' };
  if (new Date(row.purgeAfter).getTime() + WIPE_GRACE_MS > now.getTime()) return { outcome: 'skipped', why: 'not_due' };
  const { userId } = row;

  // 1 · the day-14 email, at most once (Ask 7), before the address goes. The stamp is claimed first, so two runs never both
  // send; the send is best effort, so an address that bounces never holds up the deletion the person was promised.
  if (!row.finalEmailAt && (await deps.markFinalEmailSent(closureId, now.toISOString()))) {
    try {
      await deps.sendFinalEmail({ userId, closureId });
    } catch (e) {
      console.error('[account-close] the day-14 email could not be sent; the wipe goes on:', closureId, e);
    }
  }

  // 2 · the end state. Counted BEFORE anything permanent; a count that fails throws here and nothing below runs.
  const endState = wipeEndState(await deps.countEndStateRecords(userId, END_STATE_LINKS));

  // Stripe's copy of the address (§6.1), while we still know it: a resumed wipe that already replaced it finds the
  // placeholder (or no account) and has nothing to move.
  const email = await deps.readAccountEmail(userId);
  if (email) await deps.moveStripeCustomerEmails(email);

  if (endState === 'kept_as_who') {
    // 3 · kept as who: the clubs' names FIRST, then the rows that held them.
    await deps.keepClubNames(userId);
    await deps.deleteSoloFreeTeams(userId, row.snapshot);
    await deps.deleteSuspendedRows(userId);
    await deps.deleteAtWipe(userId);
    await deps.scrubCopies(userId, SCRUB_COPIES);
    await deps.clearOwnerSeats(userId);
    await deps.scrubSignIn(userId);
    await deps.banForGood(userId);
    await deps.endSessions(userId);
  } else {
    // 4 · deleted: copies cleared and family links deleted (never blanked: a null strands the link) before the key goes.
    await deps.deleteSoloFreeTeams(userId, row.snapshot);
    await deps.deleteSuspendedRows(userId);
    await deps.scrubCopies(userId, SCRUB_COPIES);
    await deps.deleteAccount(userId);
  }

  // 6 · the dated line; snapshot and token cleared.
  if (!(await deps.finishWipe(closureId, now.toISOString(), endState))) return { outcome: 'skipped', why: 'lost_race' };
  return { outcome: 'wiped', endState };
}
