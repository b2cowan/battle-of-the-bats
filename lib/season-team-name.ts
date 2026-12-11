/**
 * THE NAME A SEASON WAS PLAYED UNDER (Club Website Stage 8 follow-ups, Sessions 5 and 6; migration 630).
 *
 * ⚖ Owner, 2026-12-11 (replaces rulings C1 and C2's running-season choice and spelling box): each season is that year's team.
 * Last year's U13 Senior is linked to this year's U15 Junior, not the same team. A rename names THIS year's team only; every
 * closed season keeps the name it was played under; a past season is renamed only from its own page (the club's "Team name
 * that season"). Nothing matches names across seasons.
 *
 * A rep team has one CURRENT name (`rep_teams.name`). A season may hold the name it was played under
 * (`rep_program_years.team_name`); NULL means "read the team's current name". A rename stamps the closed seasons with the old
 * name and leaves the running season reading the new one (lib/db renameRepTeam, one routine for both rename paths), so a
 * running season is never stamped and never reads anything but today's name.
 *
 * Live screens, pickers and this season's money keep today's name: they do not call this. A reader that shows a SEASON
 * (a past one, or a list of seasons) does.
 *
 * The one rule: a season's stamp when it has one, else the team's name today (`fallback` when even that is missing).
 */
export function stampedTeamName(stamp: string | null | undefined, current: string | null | undefined, fallback = 'Rep team'): string {
  return (stamp ?? '').trim() || (current ?? fallback);
}

/** The same rule for a season and its team. */
export function seasonTeamName(season: { teamName?: string | null }, team: { name: string }): string {
  return stampedTeamName(season.teamName, team.name);
}

/** The name to show under a season ("Played as …"), or null when it is simply today's name. */
export function playedAsName(season: { teamName?: string | null }, team: { name: string }): string | null {
  const name = seasonTeamName(season, team);
  return name === team.name ? null : name;
}

/** A roster or tryout row read with `rep_teams(name)` and `rep_program_years(…, team_name)`: the team by the name it played
 *  under in that row's season. */
export function rowTeamName(
  r: { rep_teams?: { name?: string | null } | null; rep_program_years?: { team_name?: string | null } | null },
  fallback = 'Rep team',
): string {
  return stampedTeamName(r.rep_program_years?.team_name, r.rep_teams?.name, fallback);
}
