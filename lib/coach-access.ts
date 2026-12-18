/**
 * The person's coach access in a club, as the admin shell reads it — ONE rule for both of its sources (Lighter page loads 4a):
 * the server's answer the admin layout hands down (`readAdminCoachAccess`) and the browser's fetch outside the admin shell
 * (`useCurrentOrgCoachAccess`). Plain module: no client or server marker, so both sides import it.
 */

export interface OrgCoachAccess {
  /** Rep (paid) coaching assignment in THIS org — coach home is `/${orgSlug}/coaches`. */
  hasRepAccess: boolean;
  /** Coaches a free (Basic) team anywhere — coach home is the global launchpad `/coaches`. */
  hasBasicCoachTeam: boolean;
  /** The first team they coach in THIS org (a live season first, else a closed one) — a one-team workspace's one team, for
   *  the links that open its portal pages from the admin shell (Settings in both workspaces, Session 3). */
  teamId?: string | null;
}

export const NO_COACH_ACCESS: OrgCoachAccess = { hasRepAccess: false, hasBasicCoachTeam: false, teamId: null };

function firstTeamId(list: unknown): string | null {
  const id = Array.isArray(list) ? (list[0] as { teamId?: unknown } | undefined)?.teamId : null;
  return typeof id === 'string' ? id : null;
}

/** `/api/coaches/{org}/assignments`'s answer (or the server's same object), read as access. */
export function coachAccessFromAnswer(data: unknown): OrgCoachAccess {
  const d = data as { assignments?: unknown; closedAssignments?: unknown; hasBasicCoachTeam?: unknown } | null | undefined;
  return {
    // Closed-season assignments count (Batch 3, P0 #1): an owner-coach whose season was just completed keeps read-only
    // Season's End access, so the admin shell's "Coaches Portal" door must not vanish the moment the season closes — the
    // coaches layout itself admits exactly this coach.
    hasRepAccess:
      (Array.isArray(d?.assignments) && d.assignments.length > 0)
      || (Array.isArray(d?.closedAssignments) && d.closedAssignments.length > 0),
    hasBasicCoachTeam: Boolean(d?.hasBasicCoachTeam),
    teamId: firstTeamId(d?.assignments) ?? firstTeamId(d?.closedAssignments),
  };
}
