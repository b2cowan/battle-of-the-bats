'use client';
import { useOrg } from './org-context';
import { mayChangeClubTeam, mayStartClubTeam, runsEveryLevel, runsSomeLevel, writesSomeTeam, type ClubTeamWriter } from './club-team-access';

/**
 * The club team rule, for a SCREEN (Team Structure Stage 2a). Every write door on the club's team screens asks this, which
 * asks `mayChangeClubTeam` with the same three facts the routes use (role, the member's levels, the Run choice), so a
 * screen can never offer a door the route refuses — nor hide one it would allow. The facts come from the admin layout,
 * decided on the server (never refetched): a change mid-visit is met by the route's refusal ("Your access changed").
 */
export function useClubTeamAccess() {
  const { userRole, repGroupIds, runsRepGroups, limitedToTeamGroups } = useOrg();
  const member: ClubTeamWriter | null = userRole ? { role: userRole, repGroupIds, runsRepGroups } : null;
  return {
    /** May change this team (its level = `groupId`). */
    mayChange: (teamGroupId: string | null) => !!member && mayChangeClubTeam(member, teamGroupId),
    /** Owner or admin: the club-wide doors (archive, levels, the shared library, bring in a coach's team). */
    runsTheClub: userRole === 'owner' || userRole === 'admin',
    /** May start a new team: the owner, an admin, or someone who runs every level. */
    startsTeams: !!member && mayStartClubTeam(member),
    /** May change some team (the owner, an admin, or a level lead): what a page asks before it has read a team. */
    writesSomeTeam: !!member && writesSomeTeam(member),
    /** Limited to some levels (runs or looks). */
    limited: limitedToTeamGroups,
    /** Runs at least one level (a level lead). */
    runsLevels: !!member && runsSomeLevel(member),
    /** Club Seats Stage 3A: runs every level (unlimited, given "Every level" — `runsEveryLevel`). Reads what a level lead
     *  reads, for every team; it is not `limited`, so no orientation line. */
    runsEvery: !!member && runsEveryLevel(member),
  };
}
