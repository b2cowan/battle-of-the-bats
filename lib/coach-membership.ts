import 'server-only';
import { sharedRead } from './batch-shared-reads';
import { supabaseAdmin } from './supabase-admin';
import { chunked } from './supabase-paging';
import { WAITING_ROLE_CLEARED } from './waiting-board-role';
import { GROUP_UNSCOPED_ROLES, LEVEL_LIMIT_CLEARED } from './member-access';
import { getAuthContext, unauthorized, forbidden } from './api-auth';
import { NextResponse } from 'next/server';
import {
  addRepTeamCoach,
  getRepTeam,
  getRepTeamCoachForUserYear,
  getActiveRepProgramYear,
  getLatestClosedRepProgramYear,
  resolveCoachUserIdentities,
} from './db';
import {
  resolveCoachCapabilities,
  canViewMoney,
  denyUnless,
  canManageStaff,
  MANAGE_STAFF_DENIED_MESSAGE,
  type AssistantCapabilityGrants,
  type CoachCapabilities,
  type StaffKind,
  wouldLeaveNoHeadCoach,
} from './coach-capabilities';
import { isTeamWorkspaceOrg, getActiveTeamEntitledRepTeamIds } from './team-workspace-entitlements';
import { applyTournamentGrant } from './coach-tournament-grant';
import { clearTryoutContactSetBy } from './coach-tryout-contact-clear';
import { discardTeamWorkOf } from './bank-check-work-server';
import { keepClubNameBeforeRemoval } from './kept-names-server';
import type { Organization, RepProgramYear } from './types';

/**
 * M1 — staff membership lives on the TEAM (owner ruling 2026-08-16, Design A on M1).
 *
 * `rep_team_staff_memberships` is the ONLY source of truth for who may open a team and with what
 * capabilities. `rep_team_coaches` remains as (a) the immutable per-season RECORD of who coached
 * each year, and (b) a live-season PROJECTION this module keeps in sync so the ~54 write routes
 * that resolve "an assignment row on the active year" keep working unchanged.
 *
 * ⚠ THE PROJECTION INVARIANT: the live season's row for a member mirrors the membership's role AND
 * capabilities on every membership write. The write routes gate on the row's capabilities, so a
 * stale mirror would gate writes on yesterday's grants. Nothing may read access truth from a season
 * row when a membership exists — season rows answer "who coached that season", never "who gets in".
 *
 * ⚠ REVOCATION SEMANTICS (ruled): revoke flips `status`, never deletes — the record survives and
 * re-adding reactivates it (grants where they were left, unless the caller passes new ones). The
 * LIVE season's projection row IS deleted on revoke: that person is no longer on this season's
 * staff, and deleting it is precisely what makes every write route refuse them immediately.
 * Closed seasons' rows are never touched — they are the record.
 *
 * ⚠ ORDERING IS THE SAFETY PROPERTY (adversarial review, 2026-08-16). Removal deletes the live
 * row FIRST and flips the membership second, so every partial failure lands CLOSED (worst case: a
 * member still listed whose writes are already refused, and a retry completes it). The reverse
 * order failed OPEN — revoked on every screen while the row silently kept admitting their writes
 * for the rest of the season, with nothing left that could heal it. For the same reason the sync
 * below re-checks the membership after inserting a row and treats a REVOKED membership as "delete
 * any row", so whichever of two racing writers lands last converges the pair to the truth.
 */
export interface TeamStaffMembership {
  id: string;
  orgId: string;
  teamId: string;
  userId: string;
  coachRole: 'head_coach' | 'assistant_coach';
  capabilities: AssistantCapabilityGrants | null;
  /**
   * The kind the head coach chose (mig 288) — a LABEL that picks the row's word and the invite
   * email, never an access decision. NULL on rows written before the column existed (the display
   * layer derives one) and always NULL on a head-coach row. NOT projected onto the season record.
   */
  staffKind: StaffKind | null;
  status: 'active' | 'revoked';
  createdAt: string;
  revokedAt: string | null;
  /**
   * This coach's own "Show my name on the team's public page" (mig 350, Club Tier 4c-2 Part B). Name and role only; off
   * by default; the removal write turns it off, so a re-added coach decides again (owner ruling 2026-10-22).
   */
  showNamePublic: boolean;
}

interface MembershipRow {
  id: string;
  org_id: string;
  team_id: string;
  user_id: string;
  coach_role: 'head_coach' | 'assistant_coach';
  capabilities: AssistantCapabilityGrants | null;
  staff_kind: StaffKind | null;
  status: 'active' | 'revoked';
  created_at: string;
  revoked_at: string | null;
  show_name_public?: boolean | null;
}

function mapMembership(r: MembershipRow): TeamStaffMembership {
  return {
    id: r.id,
    orgId: r.org_id,
    teamId: r.team_id,
    userId: r.user_id,
    coachRole: r.coach_role,
    capabilities: r.capabilities,
    staffKind: r.staff_kind ?? null,
    status: r.status,
    createdAt: r.created_at,
    revokedAt: r.revoked_at,
    // `=== true`: a row read before mig 350 reaches a database shows no name (fails closed).
    showNamePublic: r.show_name_public === true,
  };
}

/** The member's effective capabilities — their CURRENT ones, everywhere (owner ruling). */
export function resolveMembershipCapabilities(m: TeamStaffMembership): CoachCapabilities {
  return resolveCoachCapabilities(m.coachRole, m.capabilities);
}

/**
 * The team's WORKING season: the live (draft/active) year, else the newest finished one — the
 * between-seasons state is ordinary, never a lock-out. This is access-model vocabulary, named
 * once: reads that say "the season the team is on right now" call this instead of hand-rolling
 * the fallback. (Writes that must address a LIVE season only keep calling
 * `getActiveRepProgramYear` directly — a finished season is a record.)
 */
export async function resolveWorkingProgramYear(teamId: string): Promise<RepProgramYear | null> {
  return (await getActiveRepProgramYear(teamId)) ?? getLatestClosedRepProgramYear(teamId);
}

/**
 * The live (draft/active) year, STRICT: a query error THROWS instead of reading as "no season".
 * `getActiveRepProgramYear` swallows errors to null — fine for page reads, lethal for the
 * access-critical writes below, where null means "nothing to delete/project": a transient DB
 * error would silently skip the one write that blocks a removed coach, and the caller would
 * report success (adversarial review, 2026-08-16 — the Critical).
 */
async function getLiveRepProgramYearIdStrict(teamId: string): Promise<string | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_program_years')
    .select('id')
    .eq('team_id', teamId)
    .in('status', ['draft', 'active'])
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle<{ id: string }>();
  if (error) throw error;
  return data?.id ?? null;
}

/** Point delete of one member's projection row on one year — the (year, user) unique index. */
async function deleteProjectionRow(programYearId: string, userId: string): Promise<void> {
  const { error } = await supabaseAdmin
    .from('rep_team_coaches')
    .delete()
    .eq('program_year_id', programYearId)
    .eq('user_id', userId);
  if (error) throw error;
}

/**
 * Takes one person off a team's LIVE-season coach list — the projection step of `removeStaffMember`, alone. Close my account
 * Stage 6 (S6-4, ruled 2026-12-15): the day-14 wipe does this for a closed coach, whose seat the close already revoked; past
 * seasons keep their row (the season's record of who coached).
 */
export async function removeFromLiveSeasonCoachList(teamId: string, userId: string): Promise<void> {
  const liveYearId = await getLiveRepProgramYearIdStrict(teamId);
  if (liveYearId) await deleteProjectionRow(liveYearId, userId);
}

export async function getActiveTeamMembership(
  orgId: string,
  teamId: string,
  userId: string,
): Promise<TeamStaffMembership | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_staff_memberships')
    .select('*')
    .eq('org_id', orgId)
    .eq('team_id', teamId)
    .eq('user_id', userId)
    .eq('status', 'active')
    .maybeSingle<MembershipRow>();
  if (error) throw error;
  return data ? mapMembership(data) : null;
}

/**
 * Same question, with the standalone-workspace entitlement posture applied (a lapsed Team
 * workspace serves no portal — the identical filter `loadCoachAssignmentRows` applies to
 * assignment lookups, so membership can't become a back door around a lapsed plan).
 *
 * Shared across the parts of the coach overview's one call (Stage 4b, `lib/batch-shared-reads.ts`); else reads.
 */
export async function getEntitledTeamMembership(
  org: Pick<Organization, 'id' | 'planId' | 'accountKind'>,
  teamId: string,
  userId: string,
): Promise<TeamStaffMembership | null> {
  const key = `getEntitledTeamMembership:${org.id}:${org.planId}:${org.accountKind}:${teamId}:${userId}`;
  return sharedRead(key, () => readEntitledTeamMembership(org, teamId, userId));
}

async function readEntitledTeamMembership(
  org: Pick<Organization, 'id' | 'planId' | 'accountKind'>,
  teamId: string,
  userId: string,
): Promise<TeamStaffMembership | null> {
  const membership = await getActiveTeamMembership(org.id, teamId, userId);
  if (!membership) return null;
  if (isTeamWorkspaceOrg(org)) {
    const entitled = await getActiveTeamEntitledRepTeamIds(org.id);
    if (!entitled.has(teamId)) return null;
  }
  return membership;
}

type StaffGate =
  | { error: Response }
  | {
      ctx: NonNullable<Awaited<ReturnType<typeof getAuthContext>>>;
      team: NonNullable<Awaited<ReturnType<typeof getRepTeam>>>;
      membership: TeamStaffMembership;
      capabilities: CoachCapabilities;
    };

/**
 * The staff routes' shared gate: signed in → this org → this team → ACTIVE membership → `allowed`.
 * The team and membership lookups are independent, so they run together — this is the resolver
 * three staff routes (list, per-member, invite) used to hand-copy, one serial await apiece.
 */
async function requireStaffGate(
  orgSlug: string,
  teamId: string,
  allowed: (c: CoachCapabilities) => boolean,
  deniedMessage: string,
): Promise<StaffGate> {
  const ctx = await getAuthContext({ orgSlug, requireOrgSlug: true });
  if (!ctx) return { error: unauthorized() };
  if (ctx.org.slug !== orgSlug) return { error: forbidden() };

  const [team, membership] = await Promise.all([
    getRepTeam(teamId),
    getEntitledTeamMembership(ctx.org, teamId, ctx.user.id),
  ]);
  if (!team || team.orgId !== ctx.org.id) {
    return { error: NextResponse.json({ error: 'Not found' }, { status: 404 }) };
  }
  if (!membership) return { error: forbidden() };

  const capabilities = resolveMembershipCapabilities(membership);
  const denied = denyUnless(allowed(capabilities), deniedMessage);
  if (denied) return { error: denied };

  return { ctx, team, membership, capabilities };
}

/** Head coach ONLY — role changes (Make head coach / Make assistant coach) and nothing else on Staff. */
export function requireHeadCoachMembership(
  orgSlug: string,
  teamId: string,
  deniedMessage = 'Only the head coach manages the coaching staff.',
): Promise<StaffGate> {
  return requireStaffGate(orgSlug, teamId, c => c.isHeadCoach, deniedMessage);
}

/**
 * A head coach OR a holder of the Manage staff grant (owner ruling 2026-09-13) — the list, the
 * invite, a member's grants/kind/removal, and the pending-invite verbs. ⚠ Passing this gate does
 * not make the caller a head coach: every write behind it runs `delegationViolation` and the
 * head-row / self-row refusals in `lib/coach-staff-delegation.ts`.
 */
export function requireStaffManagerMembership(
  orgSlug: string,
  teamId: string,
  deniedMessage = MANAGE_STAFF_DENIED_MESSAGE,
): Promise<StaffGate> {
  return requireStaffGate(orgSlug, teamId, canManageStaff, deniedMessage);
}

/* ⚰ `getActiveMembershipsForUser` and `getActiveMembershipTeamIds` stood here and were deleted on
   2026-09-01 (cleanup tranche 6) with zero callers, ever. The second described itself as "the
   one-call filter for nav/context lists" — a job the coaches context does by reading the
   assignments it already holds, which is why nothing reached for either. A helper written for a
   caller that never arrived is indistinguishable, six months later, from one whose caller was
   removed by mistake; both read as load-bearing. Re-add either only with the caller in the same
   commit. */

export async function getTeamStaffMembershipById(id: string): Promise<TeamStaffMembership | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_staff_memberships')
    .select('*')
    .eq('id', id)
    .maybeSingle<MembershipRow>();
  if (error) throw error;
  return data ? mapMembership(data) : null;
}

/**
 * The stored kind of every ACTIVE assistant in an org, keyed `${teamId}:${userId}` — for the
 * club admin's oversight page, which names people by their season row (no kind there) and needs
 * the word from the membership. One read for the whole org rather than one per row.
 */
export async function listActiveStaffKindsForOrg(orgId: string): Promise<Map<string, StaffKind | null>> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_staff_memberships')
    .select('team_id, user_id, staff_kind')
    .eq('org_id', orgId)
    .eq('status', 'active')
    .eq('coach_role', 'assistant_coach');
  if (error) throw error;
  return new Map((data ?? []).map((r: { team_id: string; user_id: string; staff_kind: StaffKind | null }) =>
    [`${r.team_id}:${r.user_id}`, r.staff_kind ?? null]));
}

/**
 * The teams in an org that have an ACTIVE head coach — one read for the whole org. The club's setup
 * checklist asks "does every team have a head coach?" (Club Tier Stage 1, A11) and must ask the
 * access truth (this table), never the per-season projection.
 */
export async function listTeamsWithActiveHeadCoach(orgId: string): Promise<Set<string>> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_staff_memberships')
    .select('team_id')
    .eq('org_id', orgId)
    .eq('status', 'active')
    .eq('coach_role', 'head_coach');
  if (error) throw error;
  return new Set((data ?? []).map((r: { team_id: string }) => r.team_id));
}

/**
 * The user ids of a team's ACTIVE staff (optionally its head coaches only) — the one read behind
 * every "tell the team's staff" bell. ⚠ Memberships, never a season's record rows: the old accept
 * notice read `rep_team_coaches` on the live season and so told NOBODY between seasons (Club Tier
 * Stage 2, the B10 class).
 */
export async function listActiveStaffUserIds(
  teamId: string,
  opts?: { headCoachesOnly?: boolean },
): Promise<string[]> {
  let q = supabaseAdmin
    .from('rep_team_staff_memberships')
    .select('user_id')
    .eq('team_id', teamId)
    .eq('status', 'active');
  if (opts?.headCoachesOnly) q = q.eq('coach_role', 'head_coach');
  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []).map((r: { user_id: string }) => r.user_id);
}

/**
 * The ACTIVE head coaches of many teams at once, oldest first — the club's Rep Teams board reads a
 * whole club's head coaches in one query (Club Tier Stage 2, Ask 5).
 */
export async function listActiveHeadCoachesForTeams(
  teamIds: readonly string[],
): Promise<Array<{ teamId: string; userId: string; createdAt: string }>> {
  if (teamIds.length === 0) return [];
  const { data, error } = await supabaseAdmin
    .from('rep_team_staff_memberships')
    .select('team_id, user_id, created_at')
    .in('team_id', [...teamIds])
    .eq('status', 'active')
    .eq('coach_role', 'head_coach')
    .order('created_at', { ascending: true });
  if (error) throw error;
  // `createdAt`: when the seat began (a re-added seat keeps its first day) — Close my account Stage 3 C picks the earliest.
  return (data ?? []).map((r: { team_id: string; user_id: string; created_at: string }) => ({ teamId: r.team_id, userId: r.user_id, createdAt: r.created_at }));
}

/**
 * The orgs where this person is an ACTIVE head coach — a club naming a coach by email finds the
 * coach's own portal through it (Club Tier Stage 2, the team move: the portal's owner OR a co-head).
 */
export async function listHeadCoachOrgIdsForUser(userId: string): Promise<string[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_staff_memberships')
    .select('org_id')
    .eq('user_id', userId)
    .eq('status', 'active')
    .eq('coach_role', 'head_coach');
  if (error) throw error;
  return [...new Set((data ?? []).map((r: { org_id: string }) => r.org_id))];
}

/**
 * Is this member one of a team's MONEY people — the head coach, or staff the head coach has given
 * money access (read or write)? A head coach always holds money, so it is `canViewMoney` on the
 * member's resolved capabilities. ONE test for every club-money audience (Club Tier Stage 3a,
 * question 2): who a reminder reaches, who hears about club money, who sees those toggles.
 */
export function isTeamMoneyMember(m: TeamStaffMembership): boolean {
  return canViewMoney(resolveMembershipCapabilities(m));
}

/**
 * Does this person hold a team's money anywhere in the org? The coach's notification card offers the
 * five club-money rows only to someone they can reach (a toggle with nothing behind it is the thing
 * Stage 1's rule forbids).
 */
export async function holdsTeamMoneyInOrg(orgId: string, userId: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_staff_memberships')
    .select('*')
    .eq('org_id', orgId)
    .eq('user_id', userId)
    .eq('status', 'active');
  if (error) throw error;
  return (data ?? []).some(r => isTeamMoneyMember(mapMembership(r as MembershipRow)));
}

/**
 * The teams a person is ACTIVE staff on, in any org — the registration form's question "which
 * Premium teams is this person on?" (`getRegistrableTeamsForUser`, Register Your Existing Team,
 * 2026-10-13). Re-added WITH its caller, as the tombstone above asks.
 */
export async function listActiveStaffTeamIdsForUser(userId: string): Promise<string[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_staff_memberships')
    .select('team_id')
    .eq('user_id', userId)
    .eq('status', 'active');
  if (error) throw error;
  return [...new Set((data ?? []).map((r: { team_id: string }) => r.team_id))];
}

/** When each of these memberships was revoked (People, Board Ready Stage 3: a coach's role there ends on that date). Read
 *  only; an id missing from the map is unknown or not revoked. */
export async function revokedAtByMembershipIds(ids: readonly string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  for (const chunk of chunked([...new Set(ids)])) { // a long id list fails on its length
    const { data, error } = await supabaseAdmin.from('rep_team_staff_memberships').select('id, revoked_at').in('id', chunk);
    if (error) throw error;
    for (const r of (data ?? []) as { id: string; revoked_at: string | null }[]) if (r.revoked_at) out.set(String(r.id), String(r.revoked_at));
  }
  return out;
}

/** The ACTIVE staff of many teams at once (one read), head coach first within each team. */
export async function listActiveStaffForTeams(teamIds: readonly string[]): Promise<TeamStaffMembership[]> {
  if (teamIds.length === 0) return [];
  const { data, error } = await supabaseAdmin
    .from('rep_team_staff_memberships')
    .select('*')
    .in('team_id', [...teamIds])
    .eq('status', 'active');
  if (error) throw error;
  return (data ?? [])
    .map(r => mapMembership(r as MembershipRow))
    .sort((a, b) => a.teamId.localeCompare(b.teamId)
      || (a.coachRole === b.coachRole ? a.createdAt.localeCompare(b.createdAt) : a.coachRole === 'head_coach' ? -1 : 1));
}

/** Every ACTIVE member of a team's staff (head coach first, then assistants oldest-first). */
async function getTeamStaffMembershipList(teamId: string): Promise<TeamStaffMembership[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_staff_memberships')
    .select('*')
    .eq('team_id', teamId)
    .eq('status', 'active');
  if (error) throw error;
  return (data ?? [])
    .map(r => mapMembership(r as MembershipRow))
    .sort((a, b) => {
      if (a.coachRole !== b.coachRole) return a.coachRole === 'head_coach' ? -1 : 1;
      return a.createdAt.localeCompare(b.createdAt);
    });
}

export interface TeamStaffPanelMember extends TeamStaffMembership {
  displayName: string | null;
  email: string | null;
}

/** The staff panel's list: active memberships + display identities (one shared recipe in db.ts). */
export async function getTeamStaffPanelList(
  teamId: string,
  orgId: string,
): Promise<TeamStaffPanelMember[]> {
  const members = await getTeamStaffMembershipList(teamId);
  if (members.length === 0) return [];
  const identities = await resolveCoachUserIdentities(orgId, members.map(m => m.userId));
  return members.map(m => ({
    ...m,
    displayName: identities.get(m.userId)?.displayName ?? null,
    email: identities.get(m.userId)?.email ?? null,
  }));
}

/**
 * Write a program year's staff RECORD rows from the team's active memberships (role +
 * capabilities, one insert per member). Called by both rollover paths when a new season is
 * created, so every season names its staff and the write routes see their rows. Returns the ids
 * of rows THIS call created.
 *
 * ⚠ Deliberately SEQUENTIAL: the standalone rollover accumulates the returned ids into its
 * revert-on-failure cleanup, and a parallel fan-out that fails midway would strand rows it never
 * learned the ids of. Staff lists are small; correctness of the revert wins over the round trips.
 *
 * ⚠ COLLISION-TOLERANT (adversarial review): the moment the new year exists it is "the live
 * season", so any concurrent membership write (a grant toggle, an invite acceptance) may project
 * the same member onto it first. That used to surface as a unique-key throw, which the callers'
 * failure handling then answered by DELETING THE WHOLE JUST-CREATED YEAR — cascading away the
 * concurrent writer's already-committed row. A duplicate here now converges instead of throwing.
 */
export async function projectMembershipsOntoProgramYear(
  teamId: string,
  orgId: string,
  programYearId: string,
): Promise<string[]> {
  const members = await getTeamStaffMembershipList(teamId);
  const createdIds: string[] = [];
  for (const m of members) {
    try {
      const created = await addRepTeamCoach(
        programYearId, teamId, orgId, m.userId, m.coachRole, m.capabilities,
      );
      createdIds.push(created.id);
    } catch (e) {
      if ((e as { code?: string })?.code !== '23505') throw e;
      // A concurrent sync won the insert — converge the row to the membership instead.
      const existing = await getRepTeamCoachForUserYear(programYearId, m.userId);
      if (existing) await patchProjectionRow(existing.id, m, existing);
    }
  }
  return createdIds;
}

export interface AddStaffMemberInput {
  orgId: string;
  teamId: string;
  userId: string;
  coachRole: 'head_coach' | 'assistant_coach';
  /** Initial grants. Omit/null on a REACTIVATION to restore the stored ones ("nothing was destroyed"). */
  capabilities?: AssistantCapabilityGrants | null;
  /**
   * The kind the invite offered. Written whenever the caller knows it (every invite since mig 288);
   * omitted on a reactivation with no invite so the stored word survives. Ignored for a head coach.
   */
  staffKind?: StaffKind | null;
  /**
   * The last-head race restore only (`removeStaffMember`): the removal was undone, so the seat keeps the tryout
   * questions address it set. Every other add or re-add clears it (below).
   */
  keepTryoutContact?: boolean;
}

/**
 * The tryout questions address must never come back with a seat (Club Tier 4c-2 Part B, Ask 1: "never handed on").
 * Best-effort, logged: the membership write has landed and must not 500, and while the seat is revoked or an assistant
 * every reader already treats the address as unset.
 */
async function clearTryoutContactOf(teamId: string, membershipId: string, why: string): Promise<void> {
  await clearTryoutContactSetBy(teamId, membershipId).catch((e) => {
    console.error(`[coach-membership] tryout address clear failed (${why} succeeded):`, e);
  });
}

/**
 * Add someone to the team's staff — or reactivate their revoked membership. Also writes the
 * live-season projection row (when the team currently has a draft/active year) so the write
 * routes admit them immediately.
 *
 * One upsert on the `(team_id, user_id)` unique key. `capabilities` is sent only when the caller
 * provided real grants: on a fresh insert an omitted column lands as NULL (role defaults), and on
 * a reactivation an unsent column is left exactly as stored — which is the ruling's "re-adding
 * restores their access" with no second read. An EMPTY grants object is treated as "none
 * provided" — `{}` and NULL read identically through `resolveCoachCapabilities`, but as an upsert
 * payload `{}` would overwrite (and thereby erase) the stored bundle.
 */
export async function addStaffMember(input: AddStaffMemberInput): Promise<TeamStaffMembership> {
  const payload: Record<string, unknown> = {
    org_id: input.orgId,
    team_id: input.teamId,
    user_id: input.userId,
    coach_role: input.coachRole,
    status: 'active',
    revoked_at: null,
    revoked_by: null,
  };
  if (input.capabilities && Object.keys(input.capabilities).length > 0) {
    payload.capabilities = input.capabilities;
  }
  // A head coach never carries a kind; an assistant carries the one the caller knows, else the
  // stored one (unsent column = left as it was, the same rule as `capabilities` above).
  if (input.coachRole === 'head_coach') payload.staff_kind = null;
  else if (input.staffKind) payload.staff_kind = input.staffKind;
  const { data, error } = await supabaseAdmin
    .from('rep_team_staff_memberships')
    .upsert(payload, { onConflict: 'team_id,user_id' })
    .select('*')
    .single<MembershipRow>();
  if (error) throw error;
  const membership = mapMembership(data);
  // A reactivated (or re-promoted) seat never brings back an address it set before — a removal or demotion that
  // missed its own clear would otherwise revive it the moment the read-time check passes again.
  if (!input.keepTryoutContact) await clearTryoutContactOf(membership.teamId, membership.id, 'staff add');

  await syncLiveSeasonProjection(membership);
  // Best-effort here: an invite acceptance has already consumed its token and written the row, so
  // a transient projection failure must not 500 a join that succeeded. The coach-side read
  // (hosted-tournaments) re-derives the projection before answering, which is what heals this.
  await syncTournamentGrantProjection(membership.orgId, membership.userId).catch((e) => {
    console.error('[coach-membership] tournament-grant projection failed (membership written):', e);
  });
  return membership;
}

/**
 * The owners of a coach's own portal. ⚖ On a coaches portal the owner is always a head coach (owner 2026-12-16), so the
 * staff doors refuse to demote or remove one of these. A club's owner is not a team's coach: empty for a club.
 */
export async function listCoachPortalOwnerIds(org: Pick<Organization, 'id' | 'accountKind' | 'planId'>): Promise<Set<string>> {
  if (!isTeamWorkspaceOrg(org)) return new Set();
  const { data, error } = await supabaseAdmin.from('organization_members').select('user_id')
    .eq('organization_id', org.id).eq('role', 'owner').eq('status', 'active');
  if (error) throw error;
  return new Set((data ?? []).map((r: { user_id: string }) => r.user_id));
}

/** Active head coaches on the team — the number the last-head-coach guard reads. */
export async function countActiveHeadCoaches(teamId: string): Promise<number> {
  const { count, error } = await supabaseAdmin
    .from('rep_team_staff_memberships')
    .select('id', { count: 'exact', head: true })
    .eq('team_id', teamId)
    .eq('status', 'active')
    .eq('coach_role', 'head_coach');
  if (error) throw error;
  return count ?? 0;
}

export type SetStaffRoleResult =
  | { ok: true; membership: TeamStaffMembership }
  | { ok: false; reason: 'gone' | 'last_head' };

/**
 * Make an assistant the head coach, or a head coach an assistant (R8). Head-coach-only at the
 * route; this is the write. The projection row mirrors the new role (the write routes gate on it),
 * and the staff chat room re-derives moderator/member standing on its next reconcile.
 *
 * ⚠ THE GUARD IS CHECKED TWICE, and the second check is the one that holds. A count-then-update
 * has the check-then-act gap this module keeps meeting: two head coaches demoting each other at
 * the same instant each read "2" and each proceed. So after a demotion lands, the count is read
 * AGAIN, and if it has reached zero the row is restored and the call reports `last_head` — the
 * convergence pattern `syncLiveSeasonProjection` already uses for the add/remove race. Worst case
 * is a brief window in which the team has no head coach and nothing but a staff-page read could
 * notice; the alternative (a serialised SQL guard) needs a function, which is a rule-changing
 * migration this pass does not need.
 *
 * A promotion NULLs the kind (a head coach has no kind); a demotion writes `'assistant'` so the
 * row has a word again. Grants are left exactly as stored: ignored while head, back in force when
 * assistant — "nothing was destroyed".
 */
export async function setStaffMemberRole(
  membershipId: string,
  teamId: string,
  coachRole: 'head_coach' | 'assistant_coach',
  /** `restoring`: undoing a promotion this same request made (a failed handover), so the last-head-coach guard does not
   *  apply: the team goes back to how it was. */
  opts?: { restoring?: boolean },
): Promise<SetStaffRoleResult> {
  const current = await getTeamStaffMembershipById(membershipId);
  if (!current || current.teamId !== teamId || current.status !== 'active') return { ok: false, reason: 'gone' };
  if (current.coachRole === coachRole) return { ok: true, membership: current };

  const demoting = coachRole === 'assistant_coach';
  const guarded = demoting && !opts?.restoring;
  if (guarded && wouldLeaveNoHeadCoach(await countActiveHeadCoaches(teamId), true)) {
    return { ok: false, reason: 'last_head' };
  }

  const patch: Record<string, unknown> = { coach_role: coachRole };
  patch.staff_kind = demoting ? 'assistant' : null;
  const { data, error } = await supabaseAdmin
    .from('rep_team_staff_memberships')
    .update(patch)
    .eq('id', membershipId)
    .eq('team_id', teamId)
    .eq('status', 'active')
    .eq('coach_role', current.coachRole) // still the role we read — a concurrent change lands as "gone"
    .select('*')
    .maybeSingle<MembershipRow>();
  if (error) throw error;
  if (!data) return { ok: false, reason: 'gone' };

  if (guarded && (await countActiveHeadCoaches(teamId)) === 0) {
    // Lost the race with another demotion — put this row back and refuse.
    const { error: restoreError } = await supabaseAdmin
      .from('rep_team_staff_memberships')
      .update({ coach_role: 'head_coach', staff_kind: null })
      .eq('id', membershipId);
    if (restoreError) throw restoreError;
    return { ok: false, reason: 'last_head' };
  }

  const membership = mapMembership(data);
  await syncLiveSeasonProjection(membership);
  // A head coach always holds Run tournaments; a demoted one holds what their stored grants say.
  await syncTournamentGrantProjection(membership.orgId, membership.userId);
  // The tryout questions address ends with the setter's head-coach role (Club Tier 4c-2 Part B, Ask 1): a demotion
  // clears it, and so does a promotion (a new head coach never inherits a stale one). Last, and after the second
  // check, so a demotion undone by the race above keeps it and a failed clear never skips the projection.
  await clearTryoutContactOf(teamId, membershipId, 'role change');
  return { ok: true, membership };
}

/**
 * Remove someone from the team — everywhere, at once.
 *
 * ORDER MATTERS (see the module header): (1) delete the live season's projection row — the write
 * routes' key — then (2) flip the membership to revoked (the read gate), then (3) best-effort
 * guest-org-membership cleanup. Every prefix of that sequence is safe, and re-running heals a
 * half-done removal because step 1 runs UNCONDITIONALLY — it never asks the membership first.
 * Returns `'removed'` when an active membership was revoked, `'nothing'` when there was nothing
 * active (the row cleanup still ran, which is what makes a second click a repair rather than a
 * no-op), and `'last_head'` when the guard below refused before touching anything.
 *
 * ⚠ `refuseLastHeadCoach` is the PORTAL's rule (R8): a head coach may remove another head coach,
 * but never the last one. The club admin's routes do not pass it — an admin re-assigning a team's
 * head coach from the season page is the path that existed before this one, and narrowing it was
 * not decided. Checked BEFORE the projection delete so a refusal leaves no half-done removal —
 * AND AGAIN AFTER THE REVOKE (/review, 2026-09-11): two head coaches removing each other at the
 * same instant each read "2" and each proceed, the exact race `setStaffMemberRole` closes for a
 * demotion. So when the target was a head coach, the count is re-read after the revoke, and at
 * zero the membership is put back through `addStaffMember` (a reactivation — grants untouched,
 * the projection row re-written) and the call reports `last_head`. Whichever of the two
 * removals lands second is the one undone; the team keeps one head coach in every interleaving.
 *
 * ⚠ The revoke below also RETIRES THE COACH'S CALENDAR LINK — mig 323's trigger bumps
 * `calendar_link_generation` in the same write (Club Tier 6d, Ask 1): their subscribed calendar
 * empties, and re-adding them (a reactivation of this row) never revives the old link.
 */
export async function removeStaffMember(
  orgId: string,
  teamId: string,
  userId: string,
  revokedBy: string,
  opts?: { refuseLastHeadCoach?: boolean },
): Promise<'removed' | 'nothing' | 'last_head'> {
  let targetWasHead = false;
  if (opts?.refuseLastHeadCoach) {
    const target = await getActiveTeamMembership(orgId, teamId, userId);
    targetWasHead = target?.coachRole === 'head_coach';
    if (targetWasHead && wouldLeaveNoHeadCoach(await countActiveHeadCoaches(teamId), true)) {
      return 'last_head';
    }
  }
  const liveYearId = await getLiveRepProgramYearIdStrict(teamId);
  if (liveYearId) await deleteProjectionRow(liveYearId, userId);

  // `show_name_public: false` (owner ruling 2026-10-22): a re-add restores the grants, never the public name.
  const { data, error } = await supabaseAdmin
    .from('rep_team_staff_memberships')
    .update({ status: 'revoked', revoked_at: new Date().toISOString(), revoked_by: revokedBy, show_name_public: false })
    .eq('org_id', orgId)
    .eq('team_id', teamId)
    .eq('user_id', userId)
    .eq('status', 'active')
    .select('id')
    .maybeSingle<{ id: string }>();
  if (error) throw error;

  // The second check: lost the race with another head coach's removal — put this one back.
  if (data && targetWasHead && (await countActiveHeadCoaches(teamId)) === 0) {
    await addStaffMember({ orgId, teamId, userId, coachRole: 'head_coach', keepTryoutContact: true });
    return 'last_head';
  }

  // The tryout questions address ends with the seat (Club Tier 4c-2 Part B, Ask 1) — after the second check, so a
  // removal undone by the race above keeps it. Never handed on: the next head coach finds the row empty. Keyed on the
  // seat whatever this call revoked, so a second click heals a removal whose clear never ran.
  const seatId = data?.id ?? (await supabaseAdmin
    .from('rep_team_staff_memberships').select('id').eq('team_id', teamId).eq('user_id', userId).maybeSingle<{ id: string }>()
  ).data?.id;
  if (seatId) await clearTryoutContactOf(teamId, seatId, 'removal');
  // Bank check S7 (ruling 2): their saved bank work on the team's account goes with the seat (best-effort inside).
  if (data) await discardTeamWorkOf(teamId, userId);

  // Best-effort: the removal itself is complete; a failed guest-row cleanup must not 500 an
  // action that succeeded (it only leaves a capability-less org membership to clean up later).
  await cleanupOrphanedGuestOrgMembership(orgId, userId).catch((e) => {
    console.error('[coach-membership] guest org-membership cleanup failed (removal succeeded):', e);
  });
  // Still on another team in this workspace? Their tournament right follows what THOSE rows hold.
  // (Their last seat gone → the membership row above is deleted, and the right went with it.)
  await syncTournamentGrantProjection(orgId, userId).catch((e) => {
    console.error('[coach-membership] tournament-grant projection failed (removal succeeded):', e);
  });
  return data ? 'removed' : 'nothing';
}

/**
 * The team's ACTIVE coaches who switched their own name on — the public team page's Coaches (Club Tier 4c-2 Part B).
 * Read-only; the caller names them through the club's names and prints name and role only (lib/club-team-coaches.ts).
 */
export async function listPublicNameMemberships(orgId: string, teamId: string): Promise<TeamStaffMembership[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_staff_memberships')
    .select('*')
    .eq('org_id', orgId)
    .eq('team_id', teamId)
    .eq('status', 'active')
    .eq('show_name_public', true);
  if (error) throw error;
  return ((data ?? []) as MembershipRow[]).map(mapMembership);
}

/**
 * The team's ACTIVE seats, switch on or off — the Coaches shelf under a club choice other than "Coaches choose"
 * (mig 352), where the club's rule, not the coach's switch alone, decides who is listed. Read-only. The caller filters
 * through `seatNameListing()` (lib/coach-names-policy.ts). `listPublicNameMemberships` above keeps serving "Coaches choose".
 */
export async function listActiveMemberships(orgId: string, teamId: string): Promise<TeamStaffMembership[]> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_staff_memberships')
    .select('*')
    .eq('org_id', orgId)
    .eq('team_id', teamId)
    .eq('status', 'active');
  if (error) throw error;
  return ((data ?? []) as MembershipRow[]).map(mapMembership);
}

/**
 * Every ACTIVE seat on several teams of one org, switch on or off — the club's coach-names counts and notice audience
 * (mig 352; lib/coach-names-audience.ts). Read-only, org-scoped. Membership semantics stay in this module.
 */
export async function listActiveMembershipsForTeams(orgId: string, teamIds: readonly string[]): Promise<TeamStaffMembership[]> {
  if (teamIds.length === 0) return [];
  const { data, error } = await supabaseAdmin
    .from('rep_team_staff_memberships')
    .select('*')
    .eq('org_id', orgId)
    .eq('status', 'active')
    .in('team_id', [...teamIds]);
  if (error) throw error;
  return ((data ?? []) as MembershipRow[]).map(mapMembership);
}

/**
 * A coach's OWN "Show my name on the team's public page" (Club Tier Stage 4c-2 Part B). The WHERE re-asserts an ACTIVE
 * seat, so a coach removed after their screen loaded cannot switch their name back on a revoked row (which a re-add
 * would then carry). Returns the saved value, or null when no active seat remains.
 */
export async function setOwnShowNamePublic(membershipId: string, teamId: string, show: boolean): Promise<boolean | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_staff_memberships')
    .update({ show_name_public: show })
    .eq('id', membershipId)
    .eq('team_id', teamId)
    .eq('status', 'active')
    .select('show_name_public')
    .maybeSingle<{ show_name_public: boolean }>();
  if (error) throw error;
  return data ? data.show_name_public === true : null;
}

/**
 * Update an assistant's grants and/or their kind — on the membership AND (for grants) its
 * live-season projection row. The kind is a label and is not projected.
 *
 * The WHERE re-asserts everything the caller believes about the target (house discipline —
 * check-then-act races land here): still this team's row, still ACTIVE, still an assistant.
 * Returns null when no such row exists any more — e.g. the assistant was removed after the
 * caller's screen loaded — so the route can answer honestly instead of silently editing a
 * revoked record (whose stored grants a future reactivation would then resurrect).
 */
export async function updateStaffMemberAccess(
  membershipId: string,
  teamId: string,
  patch: { capabilities?: AssistantCapabilityGrants; staffKind?: StaffKind },
): Promise<TeamStaffMembership | null> {
  const update: Record<string, unknown> = {};
  if (patch.capabilities) update.capabilities = patch.capabilities;
  if (patch.staffKind) update.staff_kind = patch.staffKind;
  if (Object.keys(update).length === 0) {
    // Nothing to write — answer the same question the WHERE below asks, without writing.
    const m = await getTeamStaffMembershipById(membershipId);
    return m && m.teamId === teamId && m.status === 'active' && m.coachRole === 'assistant_coach' ? m : null;
  }
  const { data, error } = await supabaseAdmin
    .from('rep_team_staff_memberships')
    .update(update)
    .eq('id', membershipId)
    .eq('team_id', teamId)
    .eq('status', 'active')
    .eq('coach_role', 'assistant_coach')
    .select('*')
    .maybeSingle<MembershipRow>();
  if (error) throw error;
  if (!data) return null;
  const membership = mapMembership(data);
  await syncLiveSeasonProjection(membership);
  await syncTournamentGrantProjection(membership.orgId, membership.userId);
  return membership;
}

/**
 * ═══ RUN TOURNAMENTS → THE ORG MEMBERSHIP (owner ruling 2026-09-13) ═══
 * The `tournaments` grant is the one grant no coach route reads: tournaments are run on the admin
 * side, whose pages and routes decide on `organization_members.capabilities`. This projects the
 * grant there. The rule is PERSON-level in the workspace — the tournament belongs to the
 * workspace, not to a team — so: any ACTIVE staff row this person holds in the org that carries
 * the grant (a head-coach row always does) ⇒ the tournament bundle is written onto their
 * coach-role membership; none ⇒ the bundle's keys are removed. Keys outside the bundle are never
 * touched, and a membership whose role is not `coach` (an owner, an admin, a treasurer the club
 * gave a real role) is never written — their rights come from that role.
 *
 * Runs ONLY in a standalone Premium workspace. In a club the switch is not offered
 * (`applyOrgGrantPolicy`), and a club admin's hand-set overrides on a coach-role member are theirs
 * to keep — a staff edit here must not silently clear them.
 *
 * Called after every write that can change what a person's rows hold: add / reactivate, a grant
 * or kind change, a role change, a removal. Idempotent; the no-change case does not write.
 */
export async function syncTournamentGrantProjection(orgId: string, userId: string): Promise<void> {
  const { data: org, error: orgError } = await supabaseAdmin
    .from('organizations')
    .select('account_kind, plan_id')
    .eq('id', orgId)
    .maybeSingle<{ account_kind: string | null; plan_id: string | null }>();
  if (orgError) throw orgError;
  if (!org || !isTeamWorkspaceOrg({ accountKind: org.account_kind as Organization['accountKind'], planId: org.plan_id as Organization['planId'] })) return;

  const { data: rows, error: rowsError } = await supabaseAdmin
    .from('rep_team_staff_memberships')
    .select('coach_role, capabilities')
    .eq('org_id', orgId)
    .eq('user_id', userId)
    .eq('status', 'active');
  if (rowsError) throw rowsError;
  const holds = (rows ?? []).some(r =>
    r.coach_role === 'head_coach'
    || (r.capabilities as AssistantCapabilityGrants | null)?.tournaments === true,
  );

  const { data: member, error: memberError } = await supabaseAdmin
    .from('organization_members')
    .select('id, role, capabilities')
    .eq('organization_id', orgId)
    .eq('user_id', userId)
    .maybeSingle<{ id: string; role: string; capabilities: Record<string, boolean> | null }>();
  if (memberError) throw memberError;
  if (!member || member.role !== 'coach') return;

  const next = applyTournamentGrant(member.capabilities, holds);
  if (next === (member.capabilities ?? null)) return;
  // The WHERE re-asserts the role — a membership promoted to a real role between the read and
  // the write keeps that role's map untouched (check-then-act discipline).
  const { error: writeError } = await supabaseAdmin
    .from('organization_members')
    .update({ capabilities: next })
    .eq('id', member.id)
    .eq('role', 'coach');
  if (writeError) throw writeError;
}

/** Mirror one field set onto an existing projection row when it diverges from the membership. */
async function patchProjectionRow(
  rowId: string,
  membership: TeamStaffMembership,
  existing: { coachRole: 'head_coach' | 'assistant_coach'; capabilities: AssistantCapabilityGrants | null },
): Promise<void> {
  const patch: Record<string, unknown> = {};
  if (existing.coachRole !== membership.coachRole) patch.coach_role = membership.coachRole;
  if (JSON.stringify(existing.capabilities ?? null) !== JSON.stringify(membership.capabilities ?? null)) {
    patch.capabilities = membership.capabilities;
  }
  if (Object.keys(patch).length > 0) {
    const { error } = await supabaseAdmin
      .from('rep_team_coaches')
      .update(patch)
      .eq('id', rowId);
    if (error) throw error;
  }
}

/**
 * Reconcile the LIVE season's `rep_team_coaches` row with a membership (role + capabilities).
 * No live season ⇒ nothing to project (the between-seasons state). A REVOKED membership deletes
 * any lingering row — so a sync arriving after a concurrent removal converges to "out", instead
 * of leaving a stray key behind (adversarial review: the race that used to strand a revoked
 * coach's write access for a whole season).
 */
async function syncLiveSeasonProjection(membership: TeamStaffMembership): Promise<void> {
  const liveYearId = await getLiveRepProgramYearIdStrict(membership.teamId);
  if (!liveYearId) return;

  if (membership.status !== 'active') {
    await deleteProjectionRow(liveYearId, membership.userId);
    return;
  }

  const existing = await getRepTeamCoachForUserYear(liveYearId, membership.userId);
  if (existing) {
    await patchProjectionRow(existing.id, membership, existing);
    return;
  }

  try {
    await addRepTeamCoach(
      liveYearId, membership.teamId, membership.orgId, membership.userId,
      membership.coachRole, membership.capabilities,
    );
  } catch (e) {
    if ((e as { code?: string })?.code !== '23505') throw e;
    // Lost an insert race (e.g. a season-creation projection loop) — converge instead.
    const row = await getRepTeamCoachForUserYear(liveYearId, membership.userId);
    if (row) await patchProjectionRow(row.id, membership, row);
    return;
  }

  // Post-insert compensation: if a concurrent removal revoked this membership between our
  // status read and the insert, the row we just wrote is a stray key — take it back out. One
  // point read on a rare path buys convergence in every interleaving of add vs remove.
  const still = await getActiveTeamMembership(membership.orgId, membership.teamId, membership.userId);
  if (!still) await deleteProjectionRow(liveYearId, membership.userId);
}

/**
 * Drop a user's capability-less `role='coach'` org membership once they hold NO active team
 * membership in the org. (The db.ts sibling of this check reads `rep_team_coaches` rows — a
 * premise M1 expired: closed seasons' rows are permanent now, so "any row remains" stopped
 * meaning "still coaches something". Membership is the question.)
 */
async function cleanupOrphanedGuestOrgMembership(orgId: string, userId: string): Promise<void> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_staff_memberships')
    .select('id')
    .eq('org_id', orgId)
    .eq('user_id', userId)
    .eq('status', 'active')
    .limit(1);
  if (error) throw error;
  if (data && data.length > 0) return; // still on a team's staff in this org
  // ⚖ A board role WAITING on the row (trust close-out 13 P2b, mig 503) outlives their coaching: the club asked, and the
  // person has not answered. The row becomes the ordinary pending invitation for that role (an invitation to their own
  // account: `invited_email` stays empty), so Members, Home's card, Resend and Cancel go on working. It used to be
  // deleted with the rest, losing the invitation without a word to anyone.
  // The common case (nothing waiting) stays one statement: the delete skips a row with a role waiting.
  // ⚖ Close my account §6.4 (owner 2026-12-14): the club's records keep the name the club knew this coach by, kept on the
  // account before the row goes (never their address; never blocks the removal). Harmless for a row the delete then skips.
  await keepClubNameBeforeRemoval(userId, orgId);
  const { data: deleted, error: deleteError } = await supabaseAdmin
    .from('organization_members')
    .delete()
    .eq('organization_id', orgId)
    .eq('user_id', userId)
    .eq('role', 'coach')
    .is('pending_role', null)
    .select('id');
  if (deleteError) throw deleteError;
  if (deleted?.length) return;
  const { data: kept, error: keepError } = await supabaseAdmin
    .from('organization_members')
    .select('id, pending_role, pending_capabilities, pending_invited_at')
    .eq('organization_id', orgId)
    .eq('user_id', userId)
    .eq('role', 'coach')
    .eq('status', 'active')
    .not('pending_role', 'is', null)
    .maybeSingle();
  if (keepError) throw keepError;
  if (!kept) return;
  const { error: convertError } = await supabaseAdmin
    .from('organization_members')
    .update({
      role: kept.pending_role,
      capabilities: kept.pending_capabilities ?? null,
      status: 'invited',
      invited_at: kept.pending_invited_at,
      accepted_at: null,
      // The mark of an invitation to the person's own account (isInvitationToOwnAccount): a later Cancel keeps it.
      invited_email: null,
      ...WAITING_ROLE_CLEARED,
      // Owner, admin and treasurer are never limited to some levels (mig 605's CHECK refuses it; Team Structure Stage 3a).
      ...((GROUP_UNSCOPED_ROLES as readonly string[]).includes(kept.pending_role as string) ? LEVEL_LIMIT_CLEARED : {}),
    })
    .eq('id', kept.id)
    .eq('role', 'coach')
    // The offer read (/review): a decline or Cancel in between leaves nothing to revive.
    .eq('pending_role', kept.pending_role)
    .eq('pending_invited_at', kept.pending_invited_at);
  if (convertError) throw convertError;
}

// ── A coach's calendar link (Club Tier Stage 6d, mig 323) ─────────────────────────────────────
//
// The link itself is never stored: it is the membership's id, its generation and a signature
// (`lib/coach-calendar-link.ts`). These are the two columns it needs, read and written HERE because
// this module is the one door to the table. Removal's bump is not in this file on purpose: a
// trigger bumps the generation in the same write that revokes (mig 323), so no path that revokes
// can forget it, and a Reset racing a removal can't mint a link that survives it.

export interface CalendarLinkState {
  membershipId: string;
  orgId: string;
  teamId: string;
  userId: string;
  coachRole: 'head_coach' | 'assistant_coach';
  capabilities: AssistantCapabilityGrants | null;
  status: 'active' | 'revoked';
  generation: number;
  /** The club-local day a calendar last read the link, or null — "Read by your calendar today". */
  lastReadOn: string | null;
}

const CALENDAR_LINK_COLUMNS =
  'id, org_id, team_id, user_id, coach_role, capabilities, status, calendar_link_generation, calendar_last_read_on';

type CalendarLinkRow = {
  id: string; org_id: string; team_id: string; user_id: string;
  coach_role: 'head_coach' | 'assistant_coach'; capabilities: AssistantCapabilityGrants | null;
  status: 'active' | 'revoked'; calendar_link_generation: number; calendar_last_read_on: string | null;
};

function mapCalendarLinkState(r: CalendarLinkRow): CalendarLinkState {
  return {
    membershipId: r.id, orgId: r.org_id, teamId: r.team_id, userId: r.user_id,
    coachRole: r.coach_role, capabilities: r.capabilities, status: r.status,
    generation: r.calendar_link_generation ?? 0, lastReadOn: r.calendar_last_read_on ?? null,
  };
}

/** The link state a signed token names — revoked or not; the feed decides what a stopped one answers. */
export async function getCalendarLinkState(membershipId: string): Promise<CalendarLinkState | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_staff_memberships')
    .select(CALENDAR_LINK_COLUMNS)
    .eq('id', membershipId)
    .maybeSingle<CalendarLinkRow>();
  if (error) throw error;
  return data ? mapCalendarLinkState(data) : null;
}

/** This person's ACTIVE seat on the team, with its link state — the Subscribe window's read. */
export async function getActiveCalendarLinkState(
  orgId: string, teamId: string, userId: string,
): Promise<CalendarLinkState | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_staff_memberships')
    .select(CALENDAR_LINK_COLUMNS)
    .eq('org_id', orgId)
    .eq('team_id', teamId)
    .eq('user_id', userId)
    .eq('status', 'active')
    .maybeSingle<CalendarLinkRow>();
  if (error) throw error;
  return data ? mapCalendarLinkState(data) : null;
}

/**
 * Record that a calendar read the link today. The CALLER asks `shouldRecordCalendarRead` first, so a
 * second read on the same day writes nothing (the owner's cost ruling: at most one write per feed per
 * day). The WHERE repeats the question, so two reads racing past it still write one day.
 */
export async function recordCalendarRead(membershipId: string, generation: number, day: string): Promise<void> {
  const { error } = await supabaseAdmin
    .from('rep_team_staff_memberships')
    .update({ calendar_last_read_on: day })
    .eq('id', membershipId)
    // The link that was read, still live: a read that landed after a Reset (or a removal) must not mark the NEW link
    // as read by a calendar that never saw it (/review 2026-10-11).
    .eq('calendar_link_generation', generation)
    .eq('status', 'active')
    .or(`calendar_last_read_on.is.null,calendar_last_read_on.lt.${day}`);
  if (error) throw error;
}

/**
 * Reset the link: the next generation, and the last read cleared (the new link hasn't been read). A
 * compare-and-set on the generation the caller read, on an ACTIVE seat — a double press or a removal
 * landing first answers null rather than skipping a generation or touching a revoked row.
 */
export async function resetCalendarLink(
  membershipId: string, expectedGeneration: number,
): Promise<CalendarLinkState | null> {
  const { data, error } = await supabaseAdmin
    .from('rep_team_staff_memberships')
    .update({ calendar_link_generation: expectedGeneration + 1, calendar_last_read_on: null })
    .eq('id', membershipId)
    .eq('status', 'active')
    .eq('calendar_link_generation', expectedGeneration)
    .select(CALENDAR_LINK_COLUMNS)
    .maybeSingle<CalendarLinkRow>();
  if (error) throw error;
  return data ? mapCalendarLinkState(data) : null;
}
