/**
 * THE RENAME WINDOW'S WORDS (Club Website Stage 8 follow-ups, Session 5; drawing tab 4, rulings C1 to C3). One window for the
 * club's team page, its Start next season door and a Premium coach's team settings. The drawing is the spec; the captions
 * carry the rules.
 */
export const RENAME_WORDS = {
  title: 'Team name',
  field: 'Team name',
  clubHint: 'Shows across the club and on the team’s public page. The web address stays the same.',
  save: 'Save name',
  saving: 'Saving…',
  cancel: 'Cancel',
  failed: 'Couldn’t rename the team. Nothing was changed.',
  /** The running season's question: always on screen when the team has a running season. */
  runningLabel: (season: string) => `Name for the ${season}`,
  newName: (name: string) => `${name || 'The new name'}, the new name`,
  oldName: (name: string) => `${name}, the old name`,
  /** What closed seasons keep: one line each for the newest three, then a sentence for the rest. */
  keeps: (season: string, name: string) => `The ${season} keeps ${name}.`,
  keepsMore: 'Older closed seasons keep the names they were played under.',
  fixBox: (old: string) => `Also change past seasons that show ${old}`,
  fixNote: 'For fixing a spelling mistake. Trophies and tournament entries keep the name they were entered with.',
  /** Start next season's line under the read-only team name (C2). */
  startStays: (season: string, name: string) => `The ${season} stays ${name} unless you choose otherwise.`,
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
