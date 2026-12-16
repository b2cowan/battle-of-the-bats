/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * THE OWNER HANDS A COACH TEAM TO ONE OF ITS COACHES (Close my account, Stage 3 B; CLOSE_MY_ACCOUNT_PLAN.md §6.2, rulings
 * S3-1 and S3-4; the /accounting review CLOSE_MY_ACCOUNT_STAGE3_HANDOVER_BILLING_REVIEW.md).
 *
 * A coach team is its own organization (`team_workspace`). Its staff are already members of it (role `coach`,
 * lib/assistant-invites.ts), so a handover changes ROLES and never adds a membership.
 * ⚖ ON A COACHES PORTAL THE OWNER IS ALWAYS A HEAD COACH (owner 2026-12-16): otherwise removing the old head coach, or
 * closing their account, leaves an owner who cannot run the team and nobody who can.
 *   0. the target's staff seat → head coach (nothing to do when they already are one),
 *   1. the target `coach` → `owner` (conditional on the row still being an active coach),
 *   2. `team_workspaces.primary_owner_user_id` → the target (conditional on it still naming the caller; left alone when it
 *      names another owner, who is still one),
 *   3. the caller `owner` → `coach` (their own staff seat is untouched: S3-4),
 *   4. the plan ends, when the caller is the one who PAID for it: set not to renew by the plan page's own path, paid through
 *      its date, no refund (S3-1). `billing_owner_user_id` is never moved here: it moves when the new owner pays with their
 *      own card. A club-paid portal, a staff-comped one, or one someone else pays for changes hands with nothing to end.
 * The team always has an owner: the target is one before the caller stops being one. A refusal or a failure after step 0
 * puts back every step already taken, in reverse, and nothing is said to have happened.
 *
 * SUPPORT'S MAKE OWNER on a coach team runs this same handover (S3-8, owner 2026-12-14): every active owner is outgoing (not
 * only a caller), the plan ends by the operator door when its payer is one of them, and the old owners become coaches, never
 * admins (an admin in a coach team would hold nearly every organization permission and one of its seats). The route is
 * app/api/platform-admin/orgs/[id]/transfer-ownership/route.ts.
 *
 * The logic only, every step injected (HandoverDeps), the way lib/account-close.ts is, so tests/unit/team-handover.test.ts
 * runs it in memory. The route is app/api/coaches/[orgSlug]/teams/[teamId]/staff/[coachId]/hand-over/route.ts; the window
 * is components/coaches/HandOverTeamDialog.tsx (drawing 6b's handover, reused by Stage 4's close screen).
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */
import { endCoachPlan, type CoachPlanEnd, type PlanDeps, type PlanEndOutcome, type PlanStanding } from './account-close.ts';
import { HANDED_OVER_REASON } from './team-payer.ts';
import type { StaffKind } from './coach-capabilities.ts';
import type { HandoverRefusal } from './team-handover-words.ts';

export { HANDOVER_REFUSAL, HANDOVER_STATUS, HANDOVER_WORDS, type HandoverRefusal } from './team-handover-words.ts';


/** The caller's half: an ACTIVE owner (the auth context reads only an active membership) of a coach team's own organization. */
export function handoverCallerRefusal(callerRole: string | null | undefined, isCoachTeam: boolean): HandoverRefusal | null {
  if (callerRole !== 'owner') return 'owner_only';
  if (!isCoachTeam) return 'not_a_team';
  return null;
}

/** The target as the route reads it: their staff seat on THIS team (null when they have none) and their membership here. */
export type HandoverTarget = {
  seat: { userId: string; status: string; coachRole: 'head_coach' | 'assistant_coach'; staffKind: StaffKind | null } | null;
  membership: { id: string; role: string; status: string } | null;
};

/** The target's half, pure: an ACTIVE staff member of this team with an ACTIVE `coach` membership, never the caller. */
export function handoverTargetRefusal(target: HandoverTarget, callerUserId: string): HandoverRefusal | null {
  if (!target.seat) return 'not_on_team';
  if (target.seat.userId === callerUserId) return 'self';
  if (target.seat.status !== 'active') return 'seat_revoked';
  if (!target.membership) return 'not_a_member';
  if (target.membership.role === 'owner') return 'already_owner';
  if (target.membership.role !== 'coach' || target.membership.status !== 'active') return 'not_a_member';
  return null;
}

/** The workspace row as a handover reads it, before anything is written (also the audit's record of what was). */
export type HandoverWorkspace = {
  orgId: string;
  teamId: string | null;
  primaryOwnerUserId: string | null;
  billingOwnerUserId: string | null;
  billingMode: string | null;
  workspaceState: string | null;
  freeTimeGivenAt: string | null;
  stripeCustomerId: string | null;
  stripeSubscriptionId: string | null;
};

/**
 * Is there a plan this handover ends? Only one the CALLER pays for on the coach-paid billing mode of a team still its own
 * (the close engine's allowlist, `isCoachPaidPlanToEnd`, without its "alone owns" half: the payer leaving ownership ends
 * their plan even when a co-owner stays, S3-1). A club-paid portal, staff free time, a team in a club, or a plan someone
 * else pays for: nothing to end here.
 */
export function handoverEndsPlan(ws: HandoverWorkspace, callerUserId: string): boolean {
  return ws.billingMode === 'team_direct' && ws.workspaceState === 'independent' && ws.billingOwnerUserId === callerUserId;
}

/** What the handover says about the plan (the window's notice, both emails): ended at its date, or nothing to end. */
export type HandoverPlan =
  | { kind: 'ends'; paidThrough: string | null; standing?: PlanStanding }
  | { kind: 'ended_now' }
  | { kind: 'nothing'; why: 'not_coach_paid' | 'not_the_payer' | 'free_time' | 'already_ended' | 'already_ending' | 'not_billed' | 'not_found' };

export function planOfOutcome(outcome: PlanEndOutcome | null, why: 'not_coach_paid' | 'not_the_payer'): HandoverPlan {
  if (!outcome) return { kind: 'nothing', why };
  if (outcome.outcome === 'scheduled') return { kind: 'ends', paidThrough: outcome.paidThrough, ...(outcome.standing ? { standing: outcome.standing } : {}) };
  if (outcome.outcome === 'ended') return { kind: 'ended_now' };
  if (outcome.outcome === 'nothing_to_end') return { kind: 'nothing', why: outcome.why };
  throw new Error('a refused plan end is not a handover outcome');
}

export interface HandoverDeps {
  // checks (nothing changes on a refusal)
  readWorkspace(orgId: string): Promise<HandoverWorkspace | null>;
  readTarget(orgId: string, teamId: string, staffMemberId: string): Promise<HandoverTarget>;
  hasOpenClosure(userId: string): Promise<boolean>;
  /** The target's address through `reachableEmail` (banned or wiped: null). */
  reachableEmail(userId: string): Promise<string | null>;
  /** One paid team per person (`getActiveOwnedTeamWorkspace`): a live portal they own other than this one. */
  ownsAnotherLivePortal(userId: string, exceptOrgId: string): Promise<boolean>;
  /** `team_workspaces_one_free_time_portal_per_coach`: another portal they own still carrying the free-time mark. */
  ownsAnotherFreeTimePortal(userId: string, exceptOrgId: string): Promise<boolean>;
  /** The two-step code, after every check and before the first write. Non-null: the route's answer, nothing written. */
  freshCode(): Promise<unknown | null>;

  // act, each conditional on what it read
  /** Their staff seat → head coach (the season's staff row follows it). False: they left the staff meanwhile. */
  makeHeadCoach(teamId: string, staffMemberId: string): Promise<boolean>;
  promote(orgId: string, membershipId: string): Promise<boolean>;
  movePrimaryOwner(orgId: string, from: string, to: string): Promise<boolean>;
  demote(orgId: string, userId: string): Promise<boolean>;
  plans: PlanDeps;

  // put back, in reverse (each conditional on the step's own result still being there)
  /** Back to assistant, with the word their row carried before (a treasurer stays a treasurer). Does nothing when they
   *  own the team by then (another handover got there) or have left the staff. */
  undoHeadCoach(orgId: string, teamId: string, staffMemberId: string, staffKind: StaffKind | null): Promise<void>;
  unpromote(orgId: string, membershipId: string): Promise<void>;
  restorePrimaryOwner(orgId: string, from: string, to: string): Promise<void>;
  repromote(orgId: string, userId: string): Promise<void>;

  /** The team's record (org audit): who, to whom, what the plan did, and the old Stripe ids (/accounting recommendation 5:
   *  findable after the new owner's own checkout overwrites them). */
  writeAudit(orgId: string, actorId: string, targetId: string, payload: Record<string, unknown>): Promise<void>;
}

export type HandoverResult =
  | { outcome: 'handed_over'; targetUserId: string; targetEmail: string; plan: HandoverPlan; primaryMoved: boolean }
  | { outcome: 'would_hand_over'; targetUserId: string; endsPlan: boolean; payerUserId: string | null; workspace: HandoverWorkspace }
  | { outcome: 'refused'; reason: HandoverRefusal }
  | { outcome: 'code_needed'; response: unknown }
  | { outcome: 'plan_refused'; error: string };

export async function handOverTeam(
  p: {
    orgId: string; teamId: string; staffMemberId: string; callerUserId: string; callerEmail: string | null;
    /** The owners who stop being owners (default: the caller alone). Support's Make owner passes every active owner (S3-8). */
    outgoingUserIds?: string[];
    /** Who ends the plan: the owner handing over (default), or support (`operator`, S3-8). */
    door?: 'owner' | 'operator';
    /** Every check, then stop before the code and the first write: support's window says what WILL happen (S3-8). */
    checkOnly?: boolean;
  },
  deps: HandoverDeps,
): Promise<HandoverResult> {
  const refused = (reason: HandoverRefusal): HandoverResult => ({ outcome: 'refused', reason });
  const outgoing = p.outgoingUserIds ?? [p.callerUserId];
  const door = p.door ?? 'owner';

  // CHECKS
  const ws = await deps.readWorkspace(p.orgId);
  if (!ws) return refused('not_a_team');
  if (!ws.teamId || ws.teamId !== p.teamId) return refused('not_this_team');
  const target = await deps.readTarget(p.orgId, p.teamId, p.staffMemberId);
  const targetRefusal = handoverTargetRefusal(target, p.callerUserId);
  if (targetRefusal) return refused(targetRefusal);
  const targetUserId = target.seat!.userId;
  const membershipId = target.membership!.id;
  if (await deps.hasOpenClosure(targetUserId)) return refused('account_closed');
  const targetEmail = await deps.reachableEmail(targetUserId);
  if (!targetEmail) return refused('account_unreachable');
  if (await deps.ownsAnotherLivePortal(targetUserId, p.orgId)) return refused('owns_paid_team');
  // The owner column moves only when it names the caller; then a free-time mark on both portals would break the index.
  // An owner's handover moves the column only off the person handing over (a co-owner leaves the primary owner alone). Support's
  // Make owner replaces EVERY owner, so the column moves to the target whoever it names (even someone no longer an owner).
  const primaryFrom = ws.primaryOwnerUserId && ws.primaryOwnerUserId !== targetUserId
    && (door === 'operator' || outgoing.includes(ws.primaryOwnerUserId)) ? ws.primaryOwnerUserId : null;
  const primaryMoves = primaryFrom !== null;
  if (primaryMoves && ws.freeTimeGivenAt && (await deps.ownsAnotherFreeTimePortal(targetUserId, p.orgId))) return refused('free_time_portal');

  const payer = ws.billingOwnerUserId && outgoing.includes(ws.billingOwnerUserId) ? ws.billingOwnerUserId : null;
  const endsPlan = !!payer && handoverEndsPlan(ws, payer);
  if (p.checkOnly) return { outcome: 'would_hand_over', targetUserId, endsPlan, payerUserId: payer, workspace: ws };

  // THE CODE — after every check, before the first write.
  const code = await deps.freshCode();
  if (code) return { outcome: 'code_needed', response: code };

  // ACT — in this order, so the team is never without an owner; any failure puts back what was done.
  const done = { headCoach: false, promoted: false, primary: false, demoted: [] as string[] };
  const putBack = async () => {
    for (const userId of [...done.demoted].reverse()) await deps.repromote(p.orgId, userId);
    if (done.primary && primaryFrom) await deps.restorePrimaryOwner(p.orgId, targetUserId, primaryFrom);
    if (done.promoted) await deps.unpromote(p.orgId, membershipId);
    if (done.headCoach) await deps.undoHeadCoach(p.orgId, p.teamId, p.staffMemberId, target.seat!.staffKind);
  };
  try {
    // Head coach first, so there is no moment with an owner who is not one. Marked BEFORE the call: the seat write can
    // land and a later mirror write still fail, and the undo is harmless when nothing changed.
    if (target.seat!.coachRole !== 'head_coach') {
      done.headCoach = true;
      if (!(await deps.makeHeadCoach(p.teamId, p.staffMemberId))) return refused('changed');
    }
    if (!(await deps.promote(p.orgId, membershipId))) { await putBack(); return refused('changed'); }
    done.promoted = true;
    // Asked again now that they are the owner: a demotion that slipped in before the promotion is reversed here, and
    // from here on the staff doors refuse one.
    if (!(await deps.makeHeadCoach(p.teamId, p.staffMemberId))) { await putBack(); return refused('changed'); }
    if (primaryFrom) {
      if (!(await deps.movePrimaryOwner(p.orgId, primaryFrom, targetUserId))) { await putBack(); return refused('changed'); }
      done.primary = true;
    }
    for (const userId of outgoing) {
      if (!(await deps.demote(p.orgId, userId))) { await putBack(); return refused('changed'); }
      done.demoted.push(userId);
    }

    let outcome: PlanEndOutcome | null = null;
    // The payer, when they are one of the owners leaving (the caller in an owner's handover; any of them in support's).
    if (endsPlan && payer) {
      const how: CoachPlanEnd = { reason: HANDED_OVER_REASON, door, email: p.callerEmail, auditFlag: 'handedOver' };
      outcome = await endCoachPlan(p.orgId, payer, deps.plans, how);
      // A plan still billing the old owner's card after they handed the team over is a charge nobody can stop (the new owner
      // may not keep or cancel what someone else pays for): the handover does not go through without it.
      if (outcome.outcome === 'refused') { await putBack(); return { outcome: 'plan_refused', error: outcome.error }; }
    }
    const plan = planOfOutcome(outcome, ws.billingMode === 'team_direct' && ws.workspaceState === 'independent' ? 'not_the_payer' : 'not_coach_paid');

    // The handover stands from here (the plan may already be set to end at Stripe): a record line that fails is logged, never
    // a reason to put the owners back over a plan still ending (/review 2026-12-14).
    await deps.writeAudit(p.orgId, p.callerUserId, targetUserId, {
      primaryMoved: primaryMoves,
      madeHeadCoach: done.headCoach,
      ...(door === 'operator' ? { door, outgoingUserIds: outgoing } : {}),
      plan,
      // /accounting recommendation 5: the billing record as it stood, findable after the new owner's checkout replaces it.
      previousStripeCustomerId: ws.stripeCustomerId,
      previousStripeSubscriptionId: ws.stripeSubscriptionId,
      billingOwnerUserId: ws.billingOwnerUserId,
      billingMode: ws.billingMode,
    }).catch(error => console.error('[team-handover] the handover went through but its record line was not written:', p.orgId, error));
    return { outcome: 'handed_over', targetUserId, targetEmail, plan, primaryMoved: primaryMoves };
  } catch (error) {
    try {
      await putBack();
    } catch (putBackError) {
      console.error('[team-handover] a failed handover could not be put back; check the team’s owners by hand:', p.orgId, putBackError);
    }
    throw error;
  }
}

