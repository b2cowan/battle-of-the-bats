/**
 * THE RENAME WINDOW'S WORDS (Club Website Stage 8 follow-ups, Session 5; drawing tab 4, rulings C1 to C3, trimmed by the owner
 * 2026-12-11: the running-season choice and the spelling box are gone). One window for the club's team page and a Premium
 * coach's team settings; Start next season names next year's team in its own field.
 */
export const RENAME_WORDS = {
  title: 'Team name',
  field: 'Team name',
  clubHint: 'Shows across the club and on the team’s public page. The web address stays the same.',
  save: 'Save name',
  saving: 'Saving…',
  cancel: 'Cancel',
  failed: 'Couldn’t rename the team. Nothing was changed.',
  /** The one quiet line, when the team has a closed season (owner 2026-12-11: a rename names this year's team only). */
  pastKeep: 'Past seasons keep the names they were played under.',
} as const;

/** A club team's name: the club's own words, at most this long (the team page, Start next season, both windows). */
export const CLUB_TEAM_NAME_MAX = 100;

/** A typed club team name, trimmed and checked: the name to save, or the words of the refusal (the club's twin of
 *  `cleanName` in lib/workspace-identity.ts, which a Premium workspace's shorter limit uses). */
export function cleanClubTeamName(raw: unknown): { name: string } | { error: string } {
  const name = typeof raw === 'string' ? raw.trim() : '';
  return name && name.length <= CLUB_TEAM_NAME_MAX ? { name } : { error: START_NAME_WORDS.required };
}

/** Start next season's team name (owner 2026-12-11): next year's team is named where it is started, saved only when Start is
 *  confirmed, after last season has closed, so last season keeps the name it was played under. */
export const START_NAME_WORDS = {
  label: (year: number | null) => (year ? `Team name for the ${year} Season` : 'Team name for the new season'),
  /** Under the field: what last season keeps, said only once the name has been changed. */
  keeps: (season: string, name: string) => `The ${season} keeps ${name}.`,
  same: 'Change it if the team has a new name this season.',
  required: `A team name is required (${CLUB_TEAM_NAME_MAX} characters or fewer).`,
  notRenamed: (where: 'Team details' | 'Team settings') => `The new season started, but the team’s name wasn’t changed. Rename it in ${where}.`,
} as const;

/** A past season's own page: the name the team played under, and its Change (ruling C3, drawing tab 4 frame 18). The window
 *  was not drawn: built like the Name window, with a way back to today's name. */
export const SEASON_NAME_WORDS = {
  label: 'Team name that season',
  change: 'Change',
  title: 'Team name that season',
  field: 'Team name',
  hint: (today: string) => `What the team was called that season. Today it is ${today}.`,
  save: 'Save name',
  useToday: 'Use today’s name',
  cancel: 'Cancel',
  failed: 'Couldn’t change the name. Nothing was changed.',
} as const;
