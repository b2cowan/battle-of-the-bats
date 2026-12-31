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
 *   - an unlimited member who isn't owner or admin and doesn't RUN EVERY LEVEL (Staff with Rep Teams and no limit reads
 *     every level and changes none, unless Manage gave them "Run the teams" under "Every level").
 *   - a member who only looks (`runsRepGroups` false, the default for every limit).
 *   - an ungrouped team for anyone limited (it is in no level they run).
 *
 * ⚖ RUNS EVERY LEVEL (Club seats Stage 3, rulings 3 and 11 + the owner's 3A ruling, 2026-12-21): a member with NO level
 *   limit whose `runsRepGroups` is true runs every level's teams, ungrouped ones included (the Head of rep teams). The
 *   membership read sets it from the `runs_every_level` access key (lib/api-auth.ts), never from the row's
 *   `runs_rep_groups`, which the database allows only with a limit.
 *
 * A role list never decides "runs": the Run choice is the person's (`organization_members.runs_rep_groups`, mig 598, for a
 * limited member; the `runs_every_level` access key for an unlimited one).
 * ⚖ STARTING A NEW TEAM is `mayStartClubTeam`, below.
 * Club-wide writes (bring in a coach's team, archive, levels, age groups, labels, the shared library, coach settings, the dues reminder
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
  if (runsEveryLevel(member)) return true;
  return runsSomeLevel(member) && !!teamGroupId && member.repGroupIds!.includes(teamGroupId);
}

/** The member runs every level's teams with no level limit (Club seats Stage 3: the Head of rep teams). Never owner, admin
 *  or treasurer (owner and admin run by role; a treasurer never writes a team). */
export function runsEveryLevel(member: ClubTeamWriter): boolean {
  return !GROUP_UNSCOPED_ROLES.includes(member.role) && member.repGroupIds === null && member.runsRepGroups === true;
}

/** May start a NEW team: the owner, an admin, or someone who runs every level (Club seats Stage 5, ask 5, owner 2026-12-30). A new
 *  team is in no level a limited lead runs, so a lead never starts one. */
export function mayStartClubTeam(member: ClubTeamWriter): boolean {
  return member.role === 'owner' || member.role === 'admin' || runsEveryLevel(member);
}

/** The member runs at least one level (a level lead). The lead's screens ask this: their landing, the orientation line. */
export function runsSomeLevel(member: ClubTeamWriter): boolean {
  return !GROUP_UNSCOPED_ROLES.includes(member.role)
    && !!member.repGroupIds && member.repGroupIds.length > 0 && member.runsRepGroups;
}

/** May change SOME club team: the owner, an admin, or a level lead. A screen asks it before it knows a team's level (which
 *  reads to fetch); once a team is read, `mayChangeClubTeam` decides its doors. */
export function writesSomeTeam(member: ClubTeamWriter): boolean {
  return member.role === 'owner' || member.role === 'admin' || runsEveryLevel(member) || runsSomeLevel(member);
}
