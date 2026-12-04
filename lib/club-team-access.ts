import type { OrgRole } from './types';
import { GROUP_UNSCOPED_ROLES } from './member-access';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * WHO MAY CHANGE ONE CLUB TEAM — the one rule (Team Structure Stage 2a, rulings j and m, AD-2, 2026-12-04).
 *
 *   The OWNER, an ADMIN, or a member limited to some levels who RUNS them, on a team in one of those levels.
 *
 * "Change" is everything ruling j hands a level lead on their own level's teams: the team's details (never archive),
 * its seasons (start, close, reopen), its coaches (invite, remove, resend, cancel, approve an assistant), its tryouts and
 * its documents (a player's, and templates that name only their teams). Every per-team route asks this (through
 * `resolveClubTeam` / `refuseUnlessMayChangeTeam`, lib/club-team-route.ts), and every screen that shows a write door asks
 * the SAME function with the same three facts (`useClubTeamAccess`), so a screen can never offer a door the route refuses.
 *
 * Never:
 *   - a TREASURER (Club Tier Stage 2, Ask 1): they run the books, and a treasurer who holds Rep Teams still reads.
 *   - an unlimited member who isn't owner or admin (Staff with Rep Teams and no limit reads every level, changes none).
 *   - a member who only looks (`runsRepGroups` false, the default for every limit).
 *   - an ungrouped team for anyone limited (it is in no level they run).
 *
 * A role list never decides "runs": the Run choice is the person's (`organization_members.runs_rep_groups`, mig 598).
 * Club-wide writes (add a team, archive, levels, age groups, labels, the shared library, coach settings, the dues reminder
 * wave, a coach's two-step reset) do NOT use this rule; they stay owner or admin, each with its own check.
 *
 * Client-safe: no server imports.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */
export type ClubTeamWriter = {
  role: OrgRole;
  /** null = unlimited; an array = limited to those levels (rep_team_groups ids). */
  repGroupIds: readonly string[] | null;
  /** The limited member runs their levels (false = Look only). Means nothing when `repGroupIds` is null. */
  runsRepGroups: boolean;
};

export function mayChangeClubTeam(member: ClubTeamWriter, teamGroupId: string | null): boolean {
  if (member.role === 'owner' || member.role === 'admin') return true;
  return runsSomeLevel(member) && !!teamGroupId && member.repGroupIds!.includes(teamGroupId);
}

/** The member runs at least one level (a level lead). The lead's screens ask this: their landing, the orientation line. */
export function runsSomeLevel(member: ClubTeamWriter): boolean {
  return !GROUP_UNSCOPED_ROLES.includes(member.role)
    && !!member.repGroupIds && member.repGroupIds.length > 0 && member.runsRepGroups;
}

/** May change SOME club team: the owner, an admin, or a level lead. A screen asks it before it knows a team's level (which
 *  reads to fetch); once a team is read, `mayChangeClubTeam` decides its doors. */
export function writesSomeTeam(member: ClubTeamWriter): boolean {
  return member.role === 'owner' || member.role === 'admin' || runsSomeLevel(member);
}
