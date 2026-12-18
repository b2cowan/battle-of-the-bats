import 'server-only';
import { cache } from 'react';
import { getCoachPortalAssignments, getCoachPortalClosedAssignments } from './coach-portal-request';
import { countActiveBasicCoachTeamMembershipsForUser } from './basic-coach-teams';
import type { ClosedCoachingAssignment, CoachingAssignment } from './db';
import { coachAccessFromAnswer, type OrgCoachAccess } from './coach-access';
import { isTeamWorkspaceOrg } from './team-workspace-kind';

/** The club as the server pages hold it (the request's org row, read fresh): its id and the one portal test's two facts. */
type OrgFacts = { id: string; accountKind?: string | null; planId?: string | null };

/**
 * WHAT THIS PERSON COACHES IN THIS CLUB — the one reader behind `/api/coaches/{org}/assignments` and the server pages that
 * hand the same answer down (Lighter page loads Stage 4a, 2026-12-18): the admin layout (the rail's and phone bar's Coaches
 * Portal door), the admin hub ("You also coach…" and the upgrade's team list) and the coaches home (where a coach lands).
 *
 * ⚖ PER REQUEST ONLY. `cache()` lives for one server render and dies with it; a client-side sign-out unmounts the tree that
 * holds the answer (the reason `useCurrentOrgCoachAccess` never shared it through a module cache, /review 2026-07-22). No
 * module-level store, no `unstable_cache` — `page-load-cost-4a.test.ts` holds it.
 *
 * ⚠ Primitive arguments: `cache()` keys on identity (`coach-portal-request.ts`'s header).
 */
export type CoachAssignmentsAnswer = {
  /** Rep (paid) coaching on a LIVE season in this club. */
  assignments: CoachingAssignment[];
  /** Teams with NO live assignment, the newest closed season each (Batch 3, P0 #1) — `closedTeamsWithoutLive`. */
  closedAssignments: ClosedCoachingAssignment[];
  /** Coaches a free (Basic) team anywhere (P3-2). */
  hasBasicCoachTeam: boolean;
};

/**
 * Only teams with NO active assignment are listed, and only the newest closed season per team: it answers "which of my TEAMS
 * has finished", which is what the team switcher, the Overview redirect and the working-season resolver all ask. A
 * rolled-forward team must keep resolving to its live season everywhere that predicate is used.
 */
export function closedTeamsWithoutLive<C extends { teamId: string }>(assignments: readonly { teamId: string }[], closedAll: readonly C[]): C[] {
  const activeTeamIds = new Set(assignments.map(a => a.teamId));
  const seenTeams = new Set<string>();
  return closedAll.filter(a => {
    if (activeTeamIds.has(a.teamId) || seenTeams.has(a.teamId)) return false;
    seenTeams.add(a.teamId);
    return true;
  });
}

export const readCoachAssignmentsAnswer = cache(
  async (orgId: string, userId: string, isTeamWorkspace: boolean): Promise<CoachAssignmentsAnswer> => {
    const [assignments, closedAll, basicMemberships] = await Promise.all([
      getCoachPortalAssignments(orgId, userId, isTeamWorkspace),
      getCoachPortalClosedAssignments(orgId, userId, isTeamWorkspace),
      countActiveBasicCoachTeamMembershipsForUser(userId),
    ]);
    return {
      assignments,
      closedAssignments: closedTeamsWithoutLive(assignments, closedAll),
      hasBasicCoachTeam: basicMemberships > 0,
    };
  },
);

/** The admin shell's Coaches Portal door, from the server: null when the read failed (the shell then shows no door, as a failed
 *  fetch did). Never asked for a cancelled club — the browser's hook was off there (`!isCanceled`) and the route refused it. */
export async function readAdminCoachAccess(org: OrgFacts, userId: string): Promise<OrgCoachAccess | null> {
  try {
    return coachAccessFromAnswer(await readCoachAssignmentsAnswer(org.id, userId, isTeamWorkspaceOrg(org)));
  } catch {
    return null;
  }
}

/** The teams the hub names — "You also coach…" and the upgrade's team list: exactly the fields it reads, live seasons first,
 *  then closed ones. Null when the read failed (the hub's "couldn't read your team" notice). */
export async function readHubCoachedTeams(org: OrgFacts, userId: string): Promise<{ teamId: string; teamName: string }[] | null> {
  try {
    const answer = await readCoachAssignmentsAnswer(org.id, userId, isTeamWorkspaceOrg(org));
    return [...answer.assignments, ...answer.closedAssignments].map(a => ({ teamId: a.teamId, teamName: a.teamName }));
  } catch {
    return null;
  }
}
