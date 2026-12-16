/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * THE CLOSE ENGINE — Close my account, Stage 2 (CLOSE_MY_ACCOUNT_PLAN.md §4, §6, §8; build prompt
 * CLOSE_MY_ACCOUNT_STAGE2_BUILD_PROMPT.md). Three functions, acting only from Stage 1's verdicts (lib/account-close-plan.ts):
 *
 *   closeAccount  moment 1 (§4, §8): CHECKS (nothing changes on a refusal) → RECORD (the closure row and its snapshot, before
 *                 anything changes) → ACT (flip statuses, re-check no club was left without an owner, ban, end every session,
 *                 end each coach-paid plan by the plan page's own path, stop each other plan still renewing on their card
 *                 (a team they handed over or co-own: Stop renewing's reason, Stage 4 ask) and the plan of a club this close leaves
 *                 with no owner while we've been asked to delete it (owner 2026-12-16), then drop alert addresses and the other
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
  type AccountClosureSnapshot, type LinkKey, type StepIn, type SuspendedTable, type WipeEndState,
} from './account-close-plan.ts';
import {
  hasRealSubscription, keepEnding, scheduleEnding, stripeIdToStopNow,
  type EndingAccount, type EndingActor, type EndingDeps,
} from './plan-ending.ts';
import { ACCOUNT_CLOSED_REASON, PAYER_STOPPED_REASON } from './team-payer.ts';

export type { StepIn };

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

// ── The head coach steps in (Stage 3 C; §6.2 "ownerless meanwhile", rulings S3-2, S3-3) ────────────────

/** A head coach of a team the closing person alone owns, as RECORD reads them. */
export interface StepInCandidate {
  userId: string;
  /** Their membership of the team's organization (null: none). */
  membershipId: string | null;
  membershipRole: string | null;
  membershipStatus: string | null;
  /** When their staff seat began (`rep_team_staff_memberships.created_at`): the earliest serves longest. */
  seatCreatedAt: string;
  /** `accountIsReachable`: not banned, not wiped. */
  reachable: boolean;
  /** An open closure of their own. */
  closing: boolean;
  /** The hand-over's own two refusals (lib/team-handover.ts), asked of the head coach too (/review 2026-12-14): they already
   *  own another live paid team (one per person), or this team carries the free-time mark and so does another team whose
   *  owner column names them (the one-free-time-portal index would refuse the column and roll the whole close back). */
  ownsAnotherTeam: boolean;
}

/** A coach team the closing person is the ONLY active owner of, with its active head coaches. */
export interface StepInTeam {
  orgId: string;
  primaryOwnerUserId: string | null;
  headCoaches: StepInCandidate[];
}

/**
 * Who steps in (S3-3): the longest-serving active head coach other than the closing person, with an active `coach`
 * membership of the team's organization and a reachable account with no open closure. Nobody qualifies: nobody is promoted,
 * and support acts through today's doors.
 */
export function pickStepIn(team: StepInTeam, closerUserId: string): StepIn | null {
  const fit = team.headCoaches
    .filter(c => c.userId !== closerUserId && !!c.membershipId && c.membershipRole === 'coach' && c.membershipStatus === 'active'
      && c.reachable && !c.closing && !c.ownsAnotherTeam)
    .sort((a, b) => a.seatCreatedAt.localeCompare(b.seatCreatedAt) || a.userId.localeCompare(b.userId));
  const first = fit[0];
  return first ? { orgId: team.orgId, userId: first.userId, membershipId: first.membershipId!, previousPrimaryOwnerUserId: team.primaryOwnerUserId } : null;
}

/** Who can put a coach back on a team closing keeps with nobody on it: its club, or (a coach team this person alone owns)
 *  only us. Null: a coach team someone else owns, who is still there to run it. */
export function keptTeamHelper(
  org: { id: string; isCoachTeam: boolean } | undefined, aloneCoachTeams: readonly string[],
): 'club' | 'support' | null {
  if (!org) return null;
  if (!org.isCoachTeam) return 'club';
  return aloneCoachTeams.includes(org.id) ? 'support' : null;
}

// ── The plans closing may end (§6.2 item 3) ──────────────────────────────────────────────────────

/** A coach team's organization this person is an active owner of, with its workspace's billing facts. */
export interface OwnedPortal {
  orgId: string;
  /** `team_workspaces.billing_mode`: only `team_direct` is paid by the coach. */
  billingMode: string | null;
  /** `team_workspaces.workspace_state`: only `independent` is still the coach's own team. */
  workspaceState: string | null;
  activeOwners: number;
  /** `team_workspaces.billing_owner_user_id`: whose card the plan bills. Closing ends only a plan the closer pays for. */
  billingOwnerUserId: string | null;
}

/**
 * Is this a plan closing ends? Only a COACH-PAID plan of a team the person alone owns. ⚠ Never a club-paid portal
 * (`org_team_addon`: its subscription id is the club's add-on, which `readEndingAccount` falls back to), never a team that
 * moved into or became a club (`club_included`, `org_owned`), never staff-given free time (`platform_override`), and never a
 * team another owner still answers for. An allowlist, so a new billing mode is never ended by default.
 */
export function isCoachPaidPlanToEnd(p: OwnedPortal, closerUserId: string): boolean {
  // The closer's own card only (/review 2026-12-14): a team whose owner is not its payer (an older ownership transfer, or a
  // handover before the payer closes) keeps billing its payer, who alone may keep or end it (lib/team-payer.ts).
  return p.billingMode === 'team_direct' && p.workspaceState === 'independent' && p.activeOwners <= 1
    && p.billingOwnerUserId === closerUserId;
}

/** A free team that became a paid coach team's base (`team_workspaces.basic_coach_team_id`). */
export type PaidTeamBase = { basicTeamId: string; orgId: string; repTeamId: string | null };

/**
 * The free teams the close screen already shows as a paid team: their base row is the SAME team, so listing it again says
 * the person has two, and its "only coach" warning is wrong while other coaches carry the paid team on (walk B, 2026-12-16).
 * Only when the screen really shows the paid one: the person is on its staff, or it is in their own paid-team block.
 */
export function freeTeamsShownAsPaid(bases: PaidTeamBase[], staffTeamIds: string[], paidOwnedOrgIds: string[]): Set<string> {
  return new Set(bases
    .filter(b => (b.repTeamId !== null && staffTeamIds.includes(b.repTeamId)) || paidOwnedOrgIds.includes(b.orgId))
    .map(b => b.basicTeamId));
}

/** A coach team plan billed to a person's card (`team_workspaces.billing_owner_user_id`), whoever owns the team now. */
export type PaidForPortal = Pick<OwnedPortal, 'orgId' | 'billingMode' | 'billingOwnerUserId'>;

/**
 * The plans closing STOPS RENEWING on the closer's card, on teams the closer does not alone own (Stage 4 ask, owner
 * 2026-12-15): a team they handed over, or one they co-own while paying for it. Each would otherwise keep charging a closed
 * account nobody can sign in to stop. A team the closer alone owns is never here: `isCoachPaidPlanToEnd` decides it (its
 * allowlist stands). Coach-paid only (`team_direct`), the closer's own card only.
 */
export function payerPlansToStop(paidFor: PaidForPortal[], owned: OwnedPortal[], closerUserId: string): PaidForPortal[] {
  // Only the plans closing ENDS are left out (/accounting 2026-12-15): a team they alone own and pay for that the allowlist
  // skips (archived, say) is stopped here instead, so no plan on their card keeps charging a closed account.
  const alone = new Set(owned.filter(p => isCoachPaidPlanToEnd(p, closerUserId)).map(p => p.orgId));
  return paidFor.filter(p => p.billingMode === 'team_direct' && p.billingOwnerUserId === closerUserId && !alone.has(p.orgId));
}

/**
 * The clubs whose own plan closing STOPS RENEWING (owner 2026-12-16): the person is the only active owner and has asked us
 * to delete it, so the close goes through (Ask 5) and leaves nobody who can sign in to cancel. A club with another owner is
 * theirs to manage and is never here; a coach team's organization is decided by the two rules above.
 */
export function clubsWhosePlanStops(ownerships: Ownership[]): Ownership[] {
  return ownerships.filter(o => !o.isCoachTeam && o.deletionRequestOpen && o.activeOwners <= 1);
}

/** A plan that isn't simply "paid until": on a free trial, or with a payment Stripe is still retrying. */
export type PlanStanding = 'trial' | 'retrying';
export const planStanding = (status: string | null): PlanStanding | undefined =>
  status === 'trialing' ? 'trial' : status === 'past_due' ? 'retrying' : undefined;

export type PlanEndOutcome =
  | { orgId: string; outcome: 'scheduled'; paidThrough: string | null; standing?: PlanStanding }
  | { orgId: string; outcome: 'ended' }
  | { orgId: string; outcome: 'nothing_to_end'; why: 'free_time' | 'already_ended' | 'already_ending' | 'not_billed' | 'not_found' }
  | { orgId: string; outcome: 'refused'; error: string };

export type PlanKeepOutcome =
  | { orgId: string; outcome: 'kept'; renewsOn: string | null }
  | { orgId: string; outcome: 'not_restored'; why: 'date_passed' | 'nothing_waiting' | 'changed' | 'refused' | 'not_found'; error?: string };

export interface PlanDeps {
  readOwnedPortals(userId: string): Promise<OwnedPortal[]>;
  /** Every coach team whose plan bills this person's card, owned or not. */
  readPaidForPortals(userId: string): Promise<PaidForPortal[]>;
  readEndingAccount(orgId: string): Promise<EndingAccount | null>;
  /** Staff-given free time running or ended on this portal: there is nothing to end (the cancel route refuses it). */
  onFreeTime(orgId: string): Promise<boolean>;
  ending: EndingDeps;
  /** Stops a subscription that is not paying, as the cancel route does after an immediate end. */
  stopSubscriptionNow(subscriptionId: string): Promise<void>;
  writeBillingAudit(orgId: string, actorUserId: string, action: string, details: Record<string, unknown>): Promise<void>;
}

/** Who ends a coach plan, and why: a close (the system door) or a handover (the owner who hands it over, Stage 3 B). */
/** `operator`: support's Make owner on a coach team (S3-8); the ending then names no user, as support's own cancel does. */
/** `atDateOnly`: only a plan with a real subscription to stop at its date; never one that would end now (Stop renewing's rule:
 *  a plan on someone else's team is never ended today, which undo could not bring back). */
export type CoachPlanEnd = { reason: string; door: 'system' | 'owner' | 'operator'; email: string | null; auditFlag: 'accountClosed' | 'handedOver'; atDateOnly?: boolean };
const CLOSE_ENDS_PLAN: CoachPlanEnd = { reason: ACCOUNT_CLOSED_REASON, door: 'system', email: null, auditFlag: 'accountClosed' };
/** A close stopping a plan on the closer's card on a team they don't alone own: Stop renewing's own reason (S3-6). */
const CLOSE_STOPS_PAYER_PLAN: CoachPlanEnd = { reason: PAYER_STOPPED_REASON, door: 'system', email: null, auditFlag: 'accountClosed', atDateOnly: true };

/** A club's own plan at a close: only at its date, never today (undo could not bring back a plan ended now). */
const CLOSE_STOPS_CLUB_PLAN: CoachPlanEnd = { reason: ACCOUNT_CLOSED_REASON, door: 'system', email: null, auditFlag: 'accountClosed', atDateOnly: true };

/** The cancel route's own sequence (`POST /api/billing/cancel/confirm`), for one organization's plan (a coach team's, or a
 *  club's at a close): by the system door for a close, by the owner's for a handover (lib/team-handover.ts). */
export async function endCoachPlan(orgId: string, userId: string, deps: PlanDeps, how: CoachPlanEnd = CLOSE_ENDS_PLAN): Promise<PlanEndOutcome> {
  const account = await deps.readEndingAccount(orgId);
  if (!account) return { orgId, outcome: 'nothing_to_end', why: 'not_found' };
  // A coach team's rule only. A club given free time while it still pays has a subscription to stop, and the free-time
  // read would match its grant too (/accounting 2026-12-16).
  if (account.isCoachesPortal && await deps.onFreeTime(orgId)) return { orgId, outcome: 'nothing_to_end', why: 'free_time' };
  if (account.subscriptionStatus === 'canceled') return { orgId, outcome: 'nothing_to_end', why: 'already_ended' };
  // The coach already set it to end (a cancel, or a move to the free plan, waiting): it stops charging on its own. Taking it
  // over would let undo's "Keep my plan" reverse a choice the coach made themselves (review 2026-12-14).
  if (await deps.ending.findPending(orgId)) return { orgId, outcome: 'nothing_to_end', why: 'already_ending' };
  // Nothing is billed and nothing at Stripe could charge (staff-comped, a dev mock id): leave it running. Ending it would end
  // it NOW (no date to wait for), which undo cannot bring back, and it stops no charge (review 2026-12-14).
  if (!hasRealSubscription(account) && (how.atDateOnly || !stripeIdToStopNow(account))) return { orgId, outcome: 'nothing_to_end', why: 'not_billed' };
  const actor: EndingActor = { door: how.door, userId: how.door === 'operator' ? null : userId, email: how.email };
  // The billing history names it as the cancel route does: a coach team's plan, or an organization's.
  const audit = account.isCoachesPortal ? 'coaches_portal_cancellation' : 'billing_cancellation';
  // notifyOwner false. A close: the closing person is the only owner and their membership is already suspended, so nobody
  // would get the plan's "ends on" email; the closure email states the plan line instead (Stage 5, §6.2 "words that carry
  // it"). A handover: the team's owner is already the new one, and both people get the handover's own emails with the date.
  const result = await scheduleEnding(account, actor, { reason: how.reason, notifyOwner: false }, deps.ending);
  if (result.outcome === 'refused') return { orgId, outcome: 'refused', error: result.error };
  if (result.outcome === 'ended') {
    await deps.writeBillingAudit(orgId, userId, `${audit}_confirmed`, {
      fromPlan: account.ownPlan, retainedTournamentIds: result.ended.retainedTournamentIds, retentionUntil: result.ended.retentionUntil,
      teamWorkspaceId: account.teamWorkspaceId, [how.auditFlag]: true, ...(how.door === 'operator' ? { door: 'operator', payerUserId: userId } : {}),
    });
    const stop = stripeIdToStopNow(account);
    if (stop) {
      try {
        await deps.stopSubscriptionNow(stop);
      } catch (e) {
        await deps.writeBillingAudit(orgId, userId, 'billing_stripe_reconciliation_failed', {
          action: 'cancellation', stripeSubscriptionId: stop, error: e instanceof Error ? e.message : String(e), [how.auditFlag]: true,
        });
      }
    }
    return { orgId, outcome: 'ended' };
  }
  await deps.writeBillingAudit(orgId, userId, `${audit}_scheduled`, {
    fromPlan: account.ownPlan, endsAt: result.endsAt, heldMovePlan: result.heldMovePlan, recorded: result.recorded, [how.auditFlag]: true,
    // Support's Make owner (S3-8): the line is the payer's plan, but support pressed it.
    ...(how.door === 'operator' ? { door: 'operator', payerUserId: userId } : {}),
  });
  // The close's words must not claim time was paid when it wasn't (/legal 2026-12-16).
  const standing = planStanding(account.subscriptionStatus);
  return { orgId, outcome: 'scheduled', paidThrough: result.endsAt, ...(standing ? { standing } : {}) };
}

/** "Keep my plan" (`POST /api/billing/cancel/keep`'s sequence), by the system door. A date already passed is not restored. */
export async function keepCoachPlan(plan: { orgId: string; paidThrough: string | null }, userId: string, now: Date, deps: PlanDeps): Promise<PlanKeepOutcome> {
  const { orgId } = plan;
  if (plan.paidThrough && new Date(plan.paidThrough).getTime() <= now.getTime()) return { orgId, outcome: 'not_restored', why: 'date_passed' };
  const account = await deps.readEndingAccount(orgId);
  if (!account) return { orgId, outcome: 'not_restored', why: 'not_found' };
  // Undo reverses only what the close wrote. A change a person made to the waiting ending since (support's cancel, a move to
  // the free plan) is theirs (/review 2026-12-16). A row Stripe's events wrote can be their record of the close's own cancel.
  // Read by email, not id: a staff action stores no user id.
  const waiting = await deps.ending.findPending(orgId);
  if (waiting && waiting.createdByEmail !== 'stripe-webhook' && waiting.reason !== ACCOUNT_CLOSED_REASON && waiting.reason !== PAYER_STOPPED_REASON) {
    return { orgId, outcome: 'not_restored', why: 'changed' };
  }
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

  // the head coach steps in (Stage 3 C)
  /** The coach teams in `orgIds` (those this person alone owns) with their active head coaches. */
  readStepInTeams(orgIds: string[]): Promise<StepInTeam[]>;
  /** `coach` → `owner` (conditional on the row still being an active coach), then the owner column to them (conditional on
   *  it still holding what was read). False when the membership moved meanwhile: nothing changed, nobody steps in there. */
  promoteStepIn(s: StepIn): Promise<boolean>;
  /** A close that rolls back: `owner` → `coach` again and the owner column back, each only while it still holds the close's. */
  takeBackStepIn(s: StepIn): Promise<void>;
  /** Undo (S3-2): the owner column back to the returning person, only while it still names the head coach. The role stays. */
  restoreOwnerColumn(s: StepIn, returningUserId: string): Promise<void>;
  /** After the close's own email: the team's record line and the head coach's email. Best effort; never rolls a close back. */
  announceStepIn(s: StepIn, closerUserId: string, plan: PlanEndOutcome | null): Promise<void>;
  /** After the close's own email: a plan on the closer's card on someone else's team stopped renewing (Stage 4 ask). The
   *  team's owners get Stop renewing's own email. Best effort; never rolls a close back. */
  announcePayerStop(orgId: string, closerUserId: string, paidThrough: string | null, standing?: PlanStanding): Promise<void>;
  /** After an undo kept such a plan renewing again (owner 2026-12-15, /legal + /accounting): the owners who were told it
   *  won't renew are told it renews again, with no reason given. Best effort; never fails an undo. */
  announcePayerKept(orgId: string, payerUserId: string, renewsOn: string | null): Promise<void>;

  // the email (Stage 4 writes the closed email; Stage 6 the day-14 one)
  sendClosedEmail(p: { userId: string; closureId: string; token: string; purgeAfter: string; plans: PlanEndOutcome[]; paidFor: PlanEndOutcome[] }): Promise<void>;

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
  /** True when the sign-in still works: the account exists, is not a closed placeholder and is not banned. A closure row
   *  that says 'closed' over such an account (a failed undo or rollback) is never wiped (/review 2026-12-15). A read that
   *  fails THROWS: a doubt never deletes. */
  accountIsLive(userId: string): Promise<boolean>;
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
  // Stage 6 (rulings S6-2 to S6-4 and the CASL note, 2026-12-15)
  /** The paid coach teams this person alone owned and paid for that no other staff carries on (S6-3, §6.2 "No other
   *  staff"): the organization ids. Found through the person's (suspended) owner seats, plus `waiting` (the closure's
   *  remembered teams, whose seats a first run already deleted), and EVERY candidate re-checked against the rule each run,
   *  so a team that changed hands meanwhile is never deleted (/review 2026-12-15). */
  readPaidSoloTeams(userId: string, waiting: string[]): Promise<string[]>;
  /** Deletes one such team through staff's organization deletion, its plan ended at once with no refund. 'waiting' = money
   *  is still moving, or another person on the team is inside their own 14 days (their undo would find the team gone) (an open dispute, a debit clearing, a pay page finishing): nothing changed, tried again the next night. */
  deletePaidTeam(orgId: string, closerUserId: string): Promise<'deleted' | 'waiting'>;
  /** Takes the person off each team's LIVE-season coach list, the way "remove coach" does (S6-4); past seasons keep them. */
  removeFromLiveCoachLists(userId: string): Promise<void>;
  /** Clears the person's address from the club history rows that copy it (S6-2, the /legal MUST); the kept name stays. */
  scrubHistoryAddresses(userId: string, email: string): Promise<void>;
  /** CASL (Stage 4 review): a person who unsubscribed keeps it at the address level before their own opt-out row goes. */
  keepMarketingStop(userId: string, email: string): Promise<void>;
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
  | { outcome: 'closed'; closureId: string; purgeAfter: string; plans: PlanEndOutcome[]; paidFor: PlanEndOutcome[]; sessionsEnded: boolean; steppedIn: StepIn[] }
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
  // The plans to end are chosen HERE, while the closing person is still the one owner (Stage 3 C's promotion comes after):
  // a team its head coach steps into still has its plan set not to renew, and only the payer may keep it (team-payer.ts).
  const owned = await deps.plans.readOwnedPortals(userId);
  const portals = owned.filter(p => isCoachPaidPlanToEnd(p, userId));
  // Stage 4 ask: the plans on the closer's card on teams they don't alone own stop renewing too.
  const payerPortals = payerPlansToStop(await deps.plans.readPaidForPortals(userId), owned, userId);
  // Stage 3 C: the coach teams this person alone owns, and the head coach who steps into each (recorded before acting).
  const aloneOwned = ownerships.filter(o => o.isCoachTeam && o.activeOwners <= 1).map(o => o.orgId);
  const stepIns = aloneOwned.length === 0 ? [] : (await deps.readStepInTeams(aloneOwned))
    .map(t => pickStepIn(t, userId)).filter((s): s is StepIn => !!s);
  const token = deps.newToken();
  const snapshot: AccountClosureSnapshot = {
    rows, plansSetNotToRenew: [...portals, ...payerPortals, ...clubsWhosePlanStops(ownerships)].map(p => ({ orgId: p.orgId, paidThrough: null })),
    ownersStepIn: stepIns,
  };
  const inserted = await deps.insertClosure({ userId, via, closedAt, purgeAfter, undoTokenHash: hashUndoToken(token), snapshot });
  if (inserted === 'conflict') {
    // A second close of the same account landed first: return the open one, change nothing.
    const winner = await deps.findOpenClosure(userId);
    if (!winner) throw new Error('account close: the one-open index refused the row, but no open closure was found');
    return { outcome: 'already_closed', closureId: winner.id, purgeAfter: winner.purgeAfter };
  }

  // ACT — all or nothing: any failure below rolls back what was done and throws (the header's ⚠).
  const plans: PlanEndOutcome[] = [];
  const paidFor: PlanEndOutcome[] = [];
  const done = { banned: false, steppedIn: [] as StepIn[] };
  try {
    await deps.suspendRows(rows, closedAt);
    // Two owners of one club closing at the same moment each saw the other still there. Counted again after our own seat
    // went: a club with no active owner left means this close loses, and is put back (both may lose; neither orphans it).
    const orphaned = await clubsLeftWithoutOwner(ownerships, deps);
    if (orphaned.length > 0) throw new ClubLeftWithoutOwner(orphaned);
    // Stage 3 C: the head coach steps into each coach team left without an owner (S3-3). A row that moved since RECORD is
    // skipped, not an error: nobody steps in there, and support acts as before.
    for (const s of stepIns) {
      if (await deps.promoteStepIn(s)) done.steppedIn.push(s);
    }
    await deps.ban(userId);
    done.banned = true;
    const sessionsEnded = await deps.endSessions(userId);
    for (const p of portals) {
      const ended = await endCoachPlan(p.orgId, userId, deps.plans);
      plans.push(ended);
      // A plan still billing after its owner closed is a charge nobody can stop: the close does not go through without it.
      if (ended.outcome === 'refused') throw new Error(`account close: a plan could not be set to end (${ended.orgId}): ${ended.error}`);
    }
    for (const p of payerPortals) {
      const stopped = await endCoachPlan(p.orgId, userId, deps.plans, CLOSE_STOPS_PAYER_PLAN);
      paidFor.push(stopped);
      if (stopped.outcome === 'refused') throw new Error(`account close: a plan could not be set to end (${stopped.orgId}): ${stopped.error}`);
    }
    // A club we've been asked to delete, now with no owner: its plan stops renewing (owner 2026-12-16). Counted after our own
    // seat went, so two co-owners closing at once still stop it.
    for (const orgId of await requestedClubsWithoutOwner(ownerships, deps)) {
      const stopped = await endCoachPlan(orgId, userId, deps.plans, CLOSE_STOPS_CLUB_PLAN);
      plans.push(stopped);
      if (stopped.outcome === 'refused') throw new Error(`account close: a plan could not be set to end (${stopped.orgId}): ${stopped.error}`);
    }
    // The snapshot now names only the plans actually set not to renew, with their real dates.
    const kept = [
      ...plans.flatMap(p => (p.outcome === 'scheduled' ? [{ orgId: p.orgId, paidThrough: p.paidThrough }] : [])),
      ...paidFor.flatMap(p => (p.outcome === 'scheduled' ? [{ orgId: p.orgId, paidThrough: p.paidThrough, byPayer: true }] : [])),
    ];
    await deps.updateSnapshot(inserted.id, { rows, plansSetNotToRenew: kept, ownersStepIn: done.steppedIn });

    // EMAIL — the last step that can roll the close back, awaited (Amplify drops an un-awaited send). It carries the only
    // copy of the undo token, so a close whose email did not go is put back.
    await deps.sendClosedEmail({ userId, closureId: inserted.id, token, purgeAfter, plans, paidFor });
    // AFTER the email, because they cannot be put back (/review 2026-12-15: before it, a failed email rolled the close back
    // with these already gone): a phone's alert address, calendar feeds, open invitations. Best effort: senders already skip
    // a closed account (Stage 2), and the wipe at day 14 deletes what is left.
    try {
      await deps.removeAlertAddresses(userId);
      await deps.deleteAtClose(userId);
    } catch (e) {
      console.error('[account-close] a closed account\'s alert addresses, calendar feeds or invitations could not be removed:', userId, e);
    }
    // AFTER the close's email, best effort: the head coach's email and the team's record line. Never rolls the close back.
    for (const s of done.steppedIn) {
      try {
        await deps.announceStepIn(s, userId, plans.find(p => p.orgId === s.orgId) ?? null);
      } catch (e) {
        console.error('[account-close] the head coach could not be told they own the team now:', s.orgId, e);
      }
    }
    for (const p of paidFor) {
      if (p.outcome !== 'scheduled') continue;
      try {
        await deps.announcePayerStop(p.orgId, userId, p.paidThrough, p.standing);
      } catch (e) {
        console.error('[account-close] a team\'s owners could not be told its plan won\'t renew:', p.orgId, e);
      }
    }
    return { outcome: 'closed', closureId: inserted.id, purgeAfter, plans, paidFor, sessionsEnded, steppedIn: done.steppedIn };
  } catch (error) {
    try {
      await rollBackClose(inserted.id, userId, rows, [...plans, ...paidFor], done.banned, done.steppedIn, deps);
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

/** The clubs with a deletion request open that have no active owner left right now. */
async function requestedClubsWithoutOwner(ownerships: Ownership[], deps: CloseDeps): Promise<string[]> {
  const requested = ownerships.filter(o => !o.isCoachTeam && o.deletionRequestOpen);
  if (requested.length === 0) return [];
  const counts = await deps.countActiveOwners(requested.map(o => o.orgId));
  return requested.filter(o => (counts.get(o.orgId) ?? 0) === 0).map(o => o.orgId);
}

/** Puts back what a failed close changed (rows still in the close's status, the head coaches it made owners, the ban if it
 *  set one, plans it set not to renew), then marks the closure reopened. Sessions ended stay ended: the person signs in again.
 *  The person's own rows come back BEFORE a head coach steps down, so the team is never left without an owner. */
async function rollBackClose(
  closureId: string, userId: string, rows: SnapshotRow[], plans: PlanEndOutcome[], banned: boolean, steppedIn: StepIn[], deps: CloseDeps,
): Promise<void> {
  const now = deps.now();
  // One row that will not come back never stops the person being let back in: the unban and the abandoned row below always run
  // (/review 2026-12-15: a throw here left a banned person with no undo link, wiped at day 14). Logged for a person to check.
  for (const r of rows) {
    try {
      await deps.restoreRow(r);
    } catch (error) {
      console.error('[account-close] a rolled-back close could not put one row back; check it by hand:', r, error);
    }
  }
  // A take-back that fails never stops the closer being let back in (unban, Keep my plan, the row abandoned) — it is logged
  // for a person to check the team's owners by hand (/review 2026-12-14).
  for (const s of steppedIn) {
    try {
      await deps.takeBackStepIn(s);
    } catch (error) {
      console.error('[account-close] a rolled-back close could not take a head coach\'s ownership back; check the team by hand:', s.orgId, error);
    }
  }
  if (banned) await deps.unban(userId);
  // One plan that will not come back never stops the rest, nor the row being abandoned (an unbanned account on a `closed`
  // row would be wiped at day 14). It is logged for a person to put that plan back by hand (/review 2026-12-15).
  for (const p of plans) {
    if (p.outcome !== 'scheduled') continue;
    try {
      const kept = await keepCoachPlan({ orgId: p.orgId, paidThrough: p.paidThrough }, userId, now, deps.plans);
      if (kept.outcome === 'not_restored' && kept.why === 'refused') console.error('[account-close] a rolled-back close could not put a plan back to renewing; fix it by hand:', p.orgId, kept);
    } catch (error) {
      console.error('[account-close] a rolled-back close could not put a plan back to renewing; fix it by hand:', p.orgId, error);
    }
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
    // Stage 3 C undo (S3-2): the head coach stays an owner (two owners); the team's owner column goes back to the person.
    // Best effort: the person is an owner again either way (the restored row); a column that cannot move back (the free-time
  // index, if they took another free-time team meanwhile) never makes the undo fail and fail again on every retry.
  for (const s of snapshot.ownersStepIn ?? []) {
    try {
      await deps.restoreOwnerColumn(s, row!.userId);
    } catch (error) {
      console.error('[account-close] undo could not give a team\'s owner column back; the person is an owner, check the column:', s.orgId, error);
    }
  }
    const plans: PlanKeepOutcome[] = [];
    for (const p of snapshot.plansSetNotToRenew) plans.push(await keepCoachPlan(p, row!.userId, now, deps.plans));
    // The owners of a team whose plan the close stopped on this person's card were told it won't renew: now it does.
    for (const p of snapshot.plansSetNotToRenew) {
      if (!p.byPayer) continue;
      const k = plans.find(x => x.orgId === p.orgId);
      if (k?.outcome !== 'kept') continue;
      try {
        await deps.announcePayerKept(p.orgId, row!.userId, k.renewsOn);
      } catch (e) {
        console.error('[account-close] a team\'s owners could not be told its plan renews again:', p.orgId, e);
      }
    }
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
  /** The person's details are wiped, but a paid team waits on money in flight (S6-3): the closure stays open, so the next
   *  night's run finds it again, tries the team and only then marks it wiped. */
  | { outcome: 'waiting'; endState: WipeEndState; teamsWaiting: number }
  | { outcome: 'skipped'; why: 'not_found' | 'not_closed' | 'not_due' | 'lost_race' | 'live_account' };

export async function wipeClosure(closureId: string, deps: CloseDeps): Promise<WipeResult> {
  const now = deps.now();
  const row = await deps.readClosure(closureId);
  if (!row) return { outcome: 'skipped', why: 'not_found' };
  if (row.state !== 'closed') return { outcome: 'skipped', why: 'not_closed' };
  if (new Date(row.purgeAfter).getTime() + WIPE_GRACE_MS > now.getTime()) return { outcome: 'skipped', why: 'not_due' };
  const { userId } = row;

  // 0 · a closure that says closed over an account that can still sign in (an undo or a rollback that failed half way) is
  // never wiped: the row is set to reopened and a person is told (/review 2026-12-15). Wiped, placeholder, banned: as before.
  if (await deps.accountIsLive(userId)) {
    console.error('[account-close] a closure was due but its account is live; marked reopened, not wiped:', closureId);
    await deps.abandonClosure(closureId, now.toISOString());
    return { outcome: 'skipped', why: 'live_account' };
  }

  // 1 · the day-14 email, at most once (Ask 7), before the address goes. The stamp is claimed first, so two runs never both
  // send; the send is best effort, so an address that bounces never holds up the deletion the person was promised.
  if (!row.finalEmailAt && (await deps.markFinalEmailSent(closureId, now.toISOString()))) {
    try {
      await deps.sendFinalEmail({ userId, closureId });
    } catch (e) {
      console.error('[account-close] the day-14 email could not be sent; the wipe goes on:', closureId, e);
    }
  }

  // 2 · a paid coach team no other staff carries on (S6-3): deleted with its plan ended now, no refund, as the close screen
  // said. FIRST, so no club name is kept for a team about to go and the end state below counts only what is left. A team
  // waiting on money in flight is remembered on the closure (the person's seats, which found it, are deleted below).
  const teams = await deps.readPaidSoloTeams(userId, row.snapshot?.teamsWaiting ?? []);
  const teamsWaiting: string[] = [];
  for (const orgId of teams) {
    if ((await deps.deletePaidTeam(orgId, userId)) === 'waiting') teamsWaiting.push(orgId);
  }
  if (row.snapshot && (teamsWaiting.length > 0 || (row.snapshot.teamsWaiting?.length ?? 0) > 0)) {
    await deps.updateSnapshot(closureId, { ...row.snapshot, teamsWaiting });
  }

  // The closed coach leaves each team's LIVE-season coach list (S6-4) BEFORE the count: a coach whose only record was that
  // row is then nobody's record, and is deleted rather than kept as a placeholder nothing names (/review 2026-12-15).
  // Idempotent; past seasons keep their rows.
  await deps.removeFromLiveCoachLists(userId);

  // 3 · the end state. Counted BEFORE anything else permanent; a count that fails throws here and nothing below runs. A team
  // still waiting keeps the account as a placeholder: deleting the account now would lose the seats that name the team, and
  // the shared deletion removes a placeholder nobody names once the team goes.
  const counted = wipeEndState(await deps.countEndStateRecords(userId, END_STATE_LINKS));
  const endState: WipeEndState = teamsWaiting.length > 0 ? 'kept_as_who' : counted;

  // Stripe's copy of the address (§6.1), while we still know it: a resumed wipe that already replaced it finds the
  // placeholder (or no account) and has nothing to move. The same address finds the history rows and the unsubscribe.
  const email = await deps.readAccountEmail(userId);
  if (email) {
    await deps.moveStripeCustomerEmails(email);
    // Before the opt-out row goes (delete-at-wipe), and before the sign-in that holds the address is replaced.
    await deps.keepMarketingStop(userId, email);
    await deps.scrubHistoryAddresses(userId, email);
  }

  if (endState === 'kept_as_who') {
    // 4 · kept as who: the clubs' names FIRST, then the rows that held them.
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
    // 5 · deleted: copies cleared and family links deleted (never blanked: a null strands the link) before the key goes.
    await deps.deleteSoloFreeTeams(userId, row.snapshot);
    await deps.deleteSuspendedRows(userId);
    await deps.scrubCopies(userId, SCRUB_COPIES);
    await deps.deleteAccount(userId);
  }

  // A team still waiting: the closure stays open for the next night (the undo link is already past its date).
  if (teamsWaiting.length > 0) return { outcome: 'waiting', endState, teamsWaiting: teamsWaiting.length };

  // 6 · the dated line; snapshot and token cleared.
  if (!(await deps.finishWipe(closureId, now.toISOString(), endState))) return { outcome: 'skipped', why: 'lost_race' };
  return { outcome: 'wiped', endState };
}
