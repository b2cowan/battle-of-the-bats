/**
 * THE NAME A SEASON WAS PLAYED UNDER (Club Website Stage 8 follow-ups, Session 5; migration 630).
 *
 * A rep team has one CURRENT name (`rep_teams.name`). A season may hold the name it was played under
 * (`rep_program_years.team_name`); NULL means "read the team's current name", which is what every season did before a
 * rename ever happened. A rename stamps the seasons that must not move (lib/db renameRepTeam, one routine for both rename
 * paths), so nothing here ever decides WHEN a season is stamped, only what it reads.
 *
 * Live screens, pickers and this season's money keep today's name: they do not call this. A past-season reader does.
 */
export function seasonTeamName(season: { teamName?: string | null }, team: { name: string }): string {
  const own = (season.teamName ?? '').trim();
  return own || team.name;
}

/** The name to show under a season ("Played as …"), or null when it is simply today's name. */
export function playedAsName(season: { teamName?: string | null }, team: { name: string }): string | null {
  const name = seasonTeamName(season, team);
  return name === team.name ? null : name;
}

/** What the rename window offers for the running season and the box under it. */
export interface RenameChoices {
  /** True: the running season keeps the OLD name. False: it takes the new one. */
  runningKeepsOld: boolean;
  /** True: closed seasons stamped with exactly the old name read the new one (a spelling fix). */
  fixPast: boolean;
}

/** The seasons the rename window needs to say what each will read (from the team's own season list). */
export interface RenameSeason { name: string; year: number; status: string; teamName: string | null }

export interface RenamePreview {
  /** The running season(s), or null between seasons: there is no choice to ask. The choice reaches EVERY live season (the
   *  rename routine does), so with two open (a state the club's own doors refuse but older teams can hold) the window names
   *  both. `reads` is what they read NOW: the "old name" choice keeps exactly that. */
  running: { name: string; reads: string } | null;
  /** Closed seasons and the name each reads today. */
  closed: { name: string; reads: string }[];
  /** How many closed seasons read the name being replaced: the box "Also change past seasons that show …" has something to do. */
  fixable: number;
}

const CLOSED = new Set(['completed', 'archived']);

/** What a rename of this team will do, seen from its seasons. Pure: the window and its tests share it. */
export function renamePreview(team: { name: string }, seasons: readonly RenameSeason[]): RenamePreview {
  const live = seasons.filter(s => !CLOSED.has(s.status)).sort((a, b) => b.year - a.year);
  const closed = seasons.filter(s => CLOSED.has(s.status)).sort((a, b) => b.year - a.year)
    .map(s => ({ name: s.name, reads: seasonTeamName(s, team) }));
  const distinct = (xs: string[]) => [...new Set(xs)];
  return {
    running: live.length
      ? { name: distinct(live.map(s => s.name)).join(' and the '), reads: distinct(live.map(s => seasonTeamName(s, team))).join(' and ') }
      : null,
    closed,
    fixable: closed.filter(c => c.reads === team.name).length,
  };
}
