/**
 * CLEAR PERSONAL DETAILS — who may, and on which team (Online payments, one standard, Stage 3 Session B2, ruling P2,
 * 2026-12-12; owner calls at the build 2026-12-13). Pure, so the route and its guard test read the same rule.
 *
 *  - WHO: the owner, or an admin not limited to some tournaments (ruled Ask 4: a registrar, treasurer, volunteer or a
 *    member limited by tournament ticks never sees the door — absent, not greyed). FieldLogicHQ support has no door.
 *  - WHICH TEAM: one that can't be deleted — money on its record (Stage 0, `teamsWithMoney`), or ANY team of a finished
 *    tournament, which refuses every delete (owner 2026-12-13: the drawing's "no money = it can be deleted" isn't true
 *    there). Never "Our team" (its people are the club's own members, removed through Members: Ask 2). Never twice.
 */

export function mayClearTeamDetails(role: string, assignedTournamentIds: readonly string[] | null): boolean {
  return role === 'owner' || (role === 'admin' && assignedTournamentIds === null);
}

export type ClearRefusal = 'cleared' | 'our_team' | 'can_be_deleted';

export function clearRefusal(team: {
  alreadyCleared: boolean;
  ourTeam: boolean;
  hasMoney: boolean;
  tournamentFinished: boolean;
}): ClearRefusal | null {
  if (team.alreadyCleared) return 'cleared';
  if (team.ourTeam) return 'our_team';
  if (!team.hasMoney && !team.tournamentFinished) return 'can_be_deleted';
  return null;
}

/** What the record needs to draw the door (the route's GET): shown or not, and whether the linked-coach line shows. */
export type ClearDoor = { door: boolean; linked: boolean };

/** The route's address (GET the door, POST the clear); `orgQuery` is the page's `?orgSlug=…`. */
export const clearDetailsUrl = (tournamentId: string, teamId: string, orgQuery: string): string =>
  `/api/admin/tournaments/${encodeURIComponent(tournamentId)}/registrations/${encodeURIComponent(teamId)}/clear-details${orgQuery}`;
