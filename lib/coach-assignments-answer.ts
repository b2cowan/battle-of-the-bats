import 'server-only';
import { cache } from 'react';
import { getCoachPortalAssignments, getCoachPortalClosedAssignments } from './coach-portal-request';
import { countActiveBasicCoachTeamMembershipsForUser } from './basic-coach-teams';
import type { ClosedCoachingAssignment, CoachingAssignment } from './db';
import { isTeamWorkspaceOrg } from './team-workspace-kind';

/**
 * WHAT THIS PERSON COACHES IN THIS CLUB — the one reader behind `/api/coaches/{org}/assignments` and the server pages that
 * hand the same answer down (Lighter page loads Stage 4a, 2026-12-18): the coaches layout, the coaches home (where a coach
 * lands), the admin layout (the rail's and phone bar's Coaches Portal door) and the admin hub ("You also coach…", the
 * upgrade's team list).
 *
 * ⚖ PER REQUEST ONLY. `cache()` lives for one server render and dies with it; a client-side sign-out unmounts the tree that
 * holds the answer (the reason the coach-access hook never shared it through a module cache, /review 2026-07-22). No
 * module-level store, no cross-request cache — `page-load-cost-4a.test.ts` holds it.
 *
 * ⚠ Primitive arguments: `cache()` keys on identity (`coach-portal-request.ts`'s header).
 */
export type CoachPortalTeams = {
  /** Rep (paid) coaching on a LIVE season in this club. */
  assignments: CoachingAssignment[];
  /** Teams with NO live assignment, the newest closed season each (Batch 3, P0 #1). */
  closedAssignments: ClosedCoachingAssignment[];
};

export type CoachAssignmentsAnswer = CoachPortalTeams & {
  /** Coaches a free (Basic) team anywhere (P3-2). */
  hasBasicCoachTeam: boolean;
};

/**
 * The coach's live and closed teams here. Closed: only teams with NO active assignment, and only the newest closed season per
 * team — it answers "which of my TEAMS has finished", which is what the team switcher, the Overview redirect and the
 * working-season resolver all ask. A rolled-forward team must keep resolving to its live season everywhere.
 */
export const readCoachPortalTeams = cache(
  async (orgId: string, userId: string, isTeamWorkspace: boolean): Promise<CoachPortalTeams> => {
    const [assignments, closedAll] = await Promise.all([
      getCoachPortalAssignments(orgId, userId, isTeamWorkspace),
      getCoachPortalClosedAssignments(orgId, userId, isTeamWorkspace),
    ]);
    const activeTeamIds = new Set(assignments.map(a => a.teamId));
    const seenTeams = new Set<string>();
    const closedAssignments = closedAll.filter(a => {
      if (activeTeamIds.has(a.teamId) || seenTeams.has(a.teamId)) return false;
      seenTeams.add(a.teamId);
      return true;
    });
    return { assignments, closedAssignments };
  },
);

export const readCoachAssignmentsAnswer = cache(
  async (orgId: string, userId: string, isTeamWorkspace: boolean): Promise<CoachAssignmentsAnswer> => {
    const [teams, basicMemberships] = await Promise.all([
      readCoachPortalTeams(orgId, userId, isTeamWorkspace),
      countActiveBasicCoachTeamMembershipsForUser(userId),
    ]);
    return { ...teams, hasBasicCoachTeam: basicMemberships > 0 };
  },
);

/** The same answer for the club as the server pages hold it (the request's org row, read fresh): the one portal test decides
 *  how the coach's teams are looked up. */
export function readCoachAssignmentsFor(
  org: { id: string; accountKind?: string | null; planId?: string | null },
  userId: string,
): Promise<CoachAssignmentsAnswer> {
  return readCoachAssignmentsAnswer(org.id, userId, isTeamWorkspaceOrg(org));
}
