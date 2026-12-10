/**
 * THE TROPHY CASE'S WORDS, the club's side (Club Website Stage 8, Session 8A; the drawing's tabs 4, 7 and 8; /marketing's Stage 8
 * pass). One home for every string the tab and its windows show. "Trophy case" everywhere (T20), never "Championships"; never
 * "automatic" (/strategy). Who added or confirmed a row shows only here, never on the site (/legal MUST 13).
 */
import { SEVERAL_MAX, TROPHY_FIRST_YEAR, trophyLastYear, type TrophyFinish, type TrophyLevel } from './club-trophies-rules';
import { possessive } from './utils';

/** The six event levels, in T3's order (the drawing's tab 4). */
export const TROPHY_LEVEL_WORDS: Record<TrophyLevel, string> = {
  national: 'National',
  regional: 'Regional',
  provincial: 'Provincial',
  league: 'League',
  tournament: 'Tournament',
  house_league: 'House league',
};

/** The four finishes (T4). Another finish shows the club's own words instead. */
export const TROPHY_FINISH_WORDS: Record<TrophyFinish, string> = {
  champions: 'Champions',
  second: 'Second',
  third: 'Third',
  other: 'Another finish',
};
/** A row's finish as the club reads it: the club's words for another finish. */
export const finishShown = (finish: TrophyFinish, finishText: string | null): string =>
  (finish === 'other' && finishText ? finishText : TROPHY_FINISH_WORDS[finish]);

export const TROPHY_WORDS = {
  tab: 'Trophy case',
  loading: 'Loading your trophy case…',
  loadFailed: 'Your trophy case didn’t load. Refresh the page to try again.',

  // The tab's buttons (tab 7, in its order; the lime one last).
  addSeveral: 'Add several',
  add: 'Add to the trophy case',

  // Filters (the prompt's set, with the drawing's search).
  everySeason: 'Every season',
  everyLevel: 'Every level',
  everyFinish: 'Every finish',
  search: 'Search a team or event',
  seasonFilter: 'Season',
  levelFilter: 'Event level',
  finishFilter: 'Finish',

  // The list.
  colFinish: 'Finish',
  colEvent: 'Event',
  colLevel: 'Level',
  colTeam: 'Team',
  colAdded: 'Added',
  open: 'Open',
  typedByLead: 'Typed by',
  hiddenChip: 'Hidden',
  // The drawn words (tab 7), restored in 8C now the page is live (/marketing 2026-12-06 held them back until then).
  emptyCase: 'Nothing here yet. Add a trophy and it shows on your site.',
  noMatch: 'Nothing matches these filters.',
  addedHereOnly: 'Who typed a row shows only here, never on your site.',

  // The Add window (tab 8, in its order).
  addTitle: 'Add to the trophy case',
  year: 'Year',
  wonOn: 'Date won',
  wonOnHint: 'For a tournament, its last day. Leave it empty if you only know the year.',
  team: 'Team',
  ourTeam: 'One of your teams',
  typeTeam: 'Type a name',
  pickTeam: 'Choose a team',
  noTeams: 'Your club has no teams to pick yet. Type a name instead.',
  teamName: 'Team name',
  ageGroup: 'Age group',
  teamLevel: 'Team level',
  event: 'Event',
  eventHint: 'In your words. Don’t name a player or point at one (a number, “our goalie”).',
  eventLevel: 'Event level',
  // True since 8C (8A walk call 3): the level picks the trophy's band on the page, and a champion at provincial and up leads it.
  eventLevelHint: 'Decides where it sits on your trophy case page. Champions at provincial level and up lead the page as headline titles.',
  pickLevel: 'Pick a level',
  finish: 'Finish',
  pickFinish: 'Pick a finish',
  finishText: 'The finish, in your words',
  finishTextPlaceholder: 'Semi-finalist',
  where: 'Where',
  optional: '(optional)',
  /** /legal MUST 3: what the check can and can't do. Never a promise. */
  nameHint: 'We can only check names on your current rosters, and only full names. We can’t catch a nickname or a first name alone.',
  cancel: 'Cancel',
  addIt: 'Add it',

  // Add several (tab 8).
  severalTitle: 'Add several from one tournament',
  severalTeams: 'Teams and how they finished',
  anotherTeam: '+ Another team',
  removeTeamRow: 'Take this team out',

  // Edit.
  saveChanges: 'Save changes',
  hideIt: 'Hide it',
  putBack: 'Put it back',
  remove: 'Remove from the trophy case',
  removeHint: 'Gone for good. To keep it but not show it, hide it instead.',
  // A trophy added from a coach's answer waits in Skipped once removed (owner 2026-12-07).
  removeAnswerHint: 'You can put it back from Skipped. To keep it but not show it, hide it instead.',

  // Hide (with the club's reason).
  hideTitle: 'Hide this trophy?',
  hideBody: 'It stays in this list, but it won’t show on your site. You can put it back.',
  hideReason: 'Why are you hiding it?',
  hideReasonHint: 'Only your owners and admins see this.',

  // Remove (confirmed).
  removeTitle: 'Remove this trophy?',
  removeBody: 'It’s gone from your trophy case for good.',
  removeAnswerBody: 'It leaves your trophy case. You can put it back from Skipped.',
  removeIt: 'Remove it',

  // The name question (T16, /legal MUST 1): asked once in each window, never refused.
  nameAskTitle: 'Add it with a player’s name?',
  nameAskBack: 'Go back',
  nameAskGo: 'Save anyway',

  // Toasts and errors.
  addedToast: 'Added to the trophy case.',
  savedToast: 'Saved.',
  hiddenToast: 'Hidden.',
  putBackToast: 'Put back.',
  removedToast: 'Removed.',
  failed: 'That didn’t save. Try again.',
  gone: 'This trophy was removed. Close this window to see your list.',
  // Our staff's hold (Stage 8 follow-ups, Phase D; T17, D1; mig 623). New (/marketing): follows the drawn trophy window's sentence.
  heldRefused: 'Only FieldLogicHQ can put this trophy back. Once the name is out, email FieldLogicHQ support to ask for it to go back up.',
  teamGone: 'That team isn’t one of your teams any more. Pick another, or type a name.',
  /** The row's chip when our staff took the trophy off (Session 3): the word says whose step it was. */
  takenOffChip: 'Taken off by FieldLogicHQ',
} as const;

/** Our staff told the club a parent asked for a child's name to come out of a trophy (Phase D, Session 3; the drawing's tab 5): the
 *  Trophy case tab and the trophy's window. Never why, never who asked. */
export const staffToldTrophyLead = (year: number, event: string, team: string): string =>
  `A parent or guardian asked FieldLogicHQ to take a child’s name out of this ${year} trophy: ${event}, ${team}.`;
/** The button on the Trophy case tab's notice: opens that trophy's own window. Never in the window itself. */
export const STAFF_TOLD_OPEN_TROPHY = 'Open the trophy';
export const staffToldTrophyBody = (by: string): string =>
  `Take the name out, or hide the trophy. If the name is still on your site after ${by}, FieldLogicHQ will take the whole trophy off.`;
/** The window of a trophy our staff took off (the drawing's "A trophy, 390 wide"): edit or remove, never put back by the club. */
export const takenOffTrophyNotice = (year: number): string =>
  `FieldLogicHQ took this ${year} trophy off your website because a parent or guardian asked for a child’s name to come out. You can edit it, but only FieldLogicHQ can put it back. Once the name is out, email FieldLogicHQ support to ask for it to go back up. You can also remove the trophy.`;

/**
 * The line about a finished tournament (follow-ups ruling B1, the drawing's tab 3, words as ruled 2026-12-08). Names no team and
 * no person. "Open its teams" opens that tournament's Teams page; Dismiss clears the line for the whole club.
 */
export const TOURNAMENT_LINE_WORDS = {
  lead: (tournament: string): string =>
    `${tournament} has finished. If one of your rep teams won, link the winning registration to that team. The result then shows under To approve.`,
  openTeams: 'Open its teams',
  dismiss: 'Dismiss',
  dismissFailed: 'That didn’t save. Try again.',
} as const;

/**
 * SESSION 8B's words, the club's side (the drawing's tabs 7, 8 and 9). /marketing's Stage 8 pass held back "your site" until the
 * page shipped; 8C restored the drawn words where the page is meant. Never "automatic" (/strategy).
 */
export const TROPHY_8B_WORDS = {
  // To approve (tab 7).
  toApprove: 'To approve',
  toApproveLead: 'Nothing shows on your site until you add it.',
  skipIt: 'Skip it',
  editIt: 'Edit',
  addIt: 'Add it',
  approveTitle: 'Add to the trophy case',
  // A skip can be undone from the Skipped view (owner 2026-12-07), as News puts back a skipped win.
  skippedToast: 'Skipped. You can put it back from Skipped.',
  offerGone: 'This one changed or was already added. Your list is up to date now.',

  // The list's toolbar (Toolbar Rules; owner 2026-12-07): which list on the left, then find and narrow; the rare buttons in Tools.
  views: 'Which list',
  viewCase: 'In the trophy case',
  viewSkipped: 'Skipped',
  tools: 'Tools',
  colSkipped: 'Skipped',
  noneThisSeason: 'No trophies this season.',
  noSkipped: 'Nothing skipped this season.',
  noSkippedEver: 'Nothing skipped. What you skip from To approve waits here, in case you change your mind.',
  unskippedToast: 'Put back in To approve.',

  // Waiting on coaches (tab 7).
  waiting: 'Waiting on coaches',
  waitingLead: 'Outside tournaments this season that ended with no finish sent.',
  addItYourself: 'Add it yourself',
  remindCoaches: 'Remind the coaches',
  remindedToast: 'Reminded. The team’s coaches see it in their notifications.',
  remindedToday: 'Reminded today',
  noCoachesToRemind: 'This team has no coaches to remind. Add it yourself, or add a coach to the team first.',
  colEnded: 'Ended',

  // The changed notice (tab 9; T14): the club decides, the case waits.
  changedLeague: 'The standings changed after you added this.',
  changedTournament: 'The result changed after you added this.',
  removeIt: 'Remove it',
  keepIt: 'Keep it as it is',
  updateIt: 'Update it',
  keptToast: 'Kept as it is.',
  changedChip: 'Changed',
  updatedToast: 'Updated.',

  // Import past years (tab 8; T15, T16). A computer only.
  importPast: 'Import past years',
  importTitle: 'Import past years',
  importBody: 'Copy the rows from your spreadsheet and paste them here. One trophy a row, with a column for each of: year, team, event, level, finish, where. A date column is optional. Put the headings in the first row.',
  importPasteLabel: 'Your rows',
  importCheck: 'Check my rows',
  checkTitle: 'Check your past years',
  back: 'Back',
  colYear: 'Year',
  colWhere: 'Where',
  keptAsTyped: 'Every team is kept as you typed it.',
  pickOne: 'Pick one',
  keepAsOther: 'Keep it as another finish',
  nothingToImport: 'Nothing here is ready to import yet.',
  importNamedNote: 'Names a player. You’ll be asked once before importing.',
  importNameLead: 'These rows name a player on your roster. Your trophy case is on your public site for anyone to see. A name stays there until you take it down, and once it’s been seen it can’t be taken back.',
} as const;

/** "6" waiting, said on a section's badge (the drawing's count). */
export const addAll = (n: number): string => `Add all ${n}`;

/** Where an item in To approve came from: the coach's name is staff, shown on the club's side only (/legal Redraw §1). */
export const fromCoach = (name: string | null, day: string): string => (name ? `From coach ${name}, ${day}` : `From a coach, ${day}`);
/** The product's own results (T12): what it read, in fixed words (MUST 2: no name; team, division and year only). */
export const fromOurTournament = (division: string): string => `From your results: won the ${division} final at your tournament`;
export const fromHouseLeague = (division: string, shared: boolean): string =>
  `From your results: ${shared ? 'shared first' : 'first'} in ${division}`;
/** A Waiting row's day. */
export const endedOn = (day: string): string => `Ended ${day}`;

/** The changed notice's sentence: what the standings or the final say now, then what the case still shows. */
export function changedNow(team: string, now: 'first' | 'first_shared' | 'champions' | 'second' | 'third' | 'gone', shows: string): string {
  const said = {
    first: `${team} is first now.`,
    first_shared: `${team} now shares first place.`,
    champions: `${team} won the final now.`,
    second: `${team} is second now.`,
    third: `${team} is third now.`,
    gone: `${team} isn’t in the top three now, or the result was taken back.`,
  }[now];
  return `${said} Your site still shows ${shows}.`;
}

/** Import: what the first step says once there is a paste. */
export const rowsPasted = (n: number): string => (n === 1 ? '1 row pasted. Next, check how we read it.' : `${n} rows pasted. Next, check how we read them.`);
export const importReadyLine = (ready: number, look: number): string =>
  `${ready} ready${look ? `, ${look} to look at` : ''}. Rows to look at aren’t imported until they’re settled.`;
export const importPlacings = (n: number): string => (n === 1 ? 'Import 1 placing' : `Import ${n} placings`);
export const importedToast = (n: number): string => (n === 1 ? '1 placing imported.' : `${n} placings imported.`);
export const importOverLimit = (max: number): string => `Only the first ${max} rows are read. Import the rest in a second paste.`;
export const importSkippedColumns = (cols: string[]): string => `Not read: ${cols.map(c => `“${c}”`).join(', ')}. We never read a player column.`;
/** How a cell was read ("“Prov” read as Provincial, “Gold” as Champions"). */
export function readAs(parts: Array<{ seen: string; as: string }>): string {
  return parts.map((p, i) => (i === 0 ? `“${p.seen}” read as ${p.as}` : `“${p.seen}” as ${p.as}`)).join(', ');
}
/** Why a pasted row needs a look, by the problem. */
export const IMPORT_PROBLEM_WORDS = {
  yearMissing: 'No year.',
  yearBad: 'The year isn’t one we can read. Use one four-digit year.',
  teamMissing: 'No team.',
  eventMissing: 'No event.',
  tooLong: (what: string) => `${what} is longer than we can save.`,
  levelMissing: 'No level: pick one.',
  levelUnknown: (seen: string) => `Level “${seen}” isn’t one we know: pick one.`,
  finishMissing: 'No finish: pick one.',
  finishUnknown: (seen: string) => `Finish “${seen}” isn’t one we know: pick one, or keep it as another finish.`,
  formula: 'A cell holds a formula, not its value. Copy the values from your spreadsheet and paste again.',
  dateDropped: (seen: string) => `The date “${seen}” wasn’t read, so this one goes in with its year only.`,
} as const;
/** The import's one name question: each flagged row with the words that matched (never a blanket "confirm all"). */
export function importNameRow(line: number, field: string, words: string, name: string | null, team: string | null): string {
  const who = name && team ? `names ${name} (${team} roster)` : 'names a player on your roster';
  return `Line ${line}, ${field.toLowerCase()}: “${words}” ${who}`;
}

/** Who skipped an item, and when (the Skipped view; staff names, the club's side only). */
export const skippedBy = (by: string | null, day: string): string => (by ? `Skipped by ${by}, ${day}` : `Skipped ${day}`);
/** "2026 season". */
export const seasonWord = (year: number): string => `${year} season`;
/** "Add 4 placings" (tab 8). */
export const addPlacings = (n: number): string => (n === 0 ? 'Add placings' : n === 1 ? 'Add 1 placing' : `Add ${n} placings`);
/** "4 placings added." */
export const placingsAddedToast = (n: number): string => (n === 1 ? '1 placing added.' : `${n} placings added.`);

/** The picked team's copy, said before saving (tab 8): its age group and level as they are today. */
export function teamCopyHint(age: string | null, level: string | null): string {
  const parts = [age ? `age group (${age})` : null, level ? `level (${level})` : null].filter(Boolean);
  const saved = parts.length ? `Saved with its ${parts.join(' and ')} as they are today.` : 'Saved with its name as it is today.';
  return `${saved} A later rename won’t change this trophy.`;
}

/** The Added cell: who typed it, admin-side only ("Typed by" + the name, kept whole on screen). */
export const typedBy = (by: string | null): string => (by ? `Typed by ${by}` : 'Typed, name not on file');

/** The Added cell by where the row came from (8B; the drawing's tab 7): the lead words, and the staff name to keep whole. */
export function addedBy(source: string, by: string | null): { lead: string; by: string | null } {
  if (source === 'coach_report') return by ? { lead: 'From coach', by } : { lead: 'From a coach', by: null };
  if (source === 'our_tournament' || source === 'house_league') return { lead: 'From your results', by: null };
  if (source === 'import') return by ? { lead: 'Imported by', by } : { lead: 'Imported', by: null };
  return by ? { lead: 'Typed by', by } : { lead: typedBy(null), by: null };
}

/** A hidden row's line in its window. */
export const hiddenLine = (date: string, by: string | null, reason: string): string =>
  `Hidden on ${date}${by ? ` by ${by}` : ''}: ${reason}`;

/** What the name question warns (/legal 2026-12-06, finding 2.2's "stays until you take it down"): "is on" since 8C shipped
 *  the page. */
const WHO_SEES = 'Your trophy case is on your public site for anyone to see. A name stays there until you take it down, and once it’s been seen it can’t be taken back.';

/** The name question's body, one row (Add, Edit, Put back). Names the player only to a seat that can read that roster. */
export function nameAskBody(name: string | null, team: string | null): string {
  return name && team
    ? `These words name ${name}, who is on your ${team} roster. ${WHO_SEES}`
    : `These words name a player on your roster. ${WHO_SEES}`;
}

/** Add several's one question: the placings whose words matched, each with the words that matched. */
export const nameAskSeveralLead = `Some of these placings name a player on your roster. ${WHO_SEES}`;
export function nameAskSeveralRow(where: string, name: string | null, team: string | null): string {
  return name && team ? `${where}: names ${name} (${team} roster)` : `${where}: names a player on your roster`;
}
/** Which words matched, for the several question's rows. */
export const SEVERAL_FIELD_WORDS = {
  event: 'The event', where: 'Where', team: 'Team name', age: 'Age group', teamLevel: 'Team level', finishText: 'The finish',
} as const;
/** Add several: a refusal about one team row says which row ("U13 Blue: Pick a finish."). */
export const rowRefusal = (team: string, words: string) => `${team}: ${words}`;
/** Add several: more rows than one save takes (the window stops offering rows at the same number). */
export const TOO_MANY_TEAMS = `Add up to ${SEVERAL_MAX} teams at a time.`;

/** What a refusal says beside the button. */
export const FIELD_MISSING: Record<string, string> = {
  year: 'Enter the year.',
  team: 'Choose a team or type its name.',
  event: 'Name the event.',
  eventLevel: 'Pick the level of the event.',
  finish: 'Pick a finish.',
  finishText: 'Say the finish in your words.',
  reason: 'Say why you’re hiding it.',
  teams: 'Add at least one team.',
};
export const TOO_LONG = 'That’s longer than we can save. Shorten it.';
/** A year outside what a trophy takes. */
export const yearRange = (thisYear: number): string => `Enter a year from ${TROPHY_FIRST_YEAR} to ${trophyLastYear(thisYear)}.`;
/** What a refused date says, by the refusal's code. */
export const DATE_REFUSED: Record<string, string> = {
  bad: 'Enter a date like Oct 25, 2026, or leave it empty.',
  future: 'That date hasn’t happened yet.',
  off_year: 'That date is more than a year from the year above. Check one of them.',
};

/**
 * SESSION 8C's words: the public trophy case page and About's row (the drawing's tabs 2–4; T1, T5–T7, T20). Fixed words only: the
 * page's title and description never carry a row's text (/legal MUST 10), "all time" is never said (the case's first year is),
 * and nothing names who added a row (MUST 13).
 */
export const TROPHY_PUBLIC_WORDS = {
  title: 'Trophy case',
  backToAbout: 'About us',
  headline: 'Headline titles',
  headlineLead: 'Provincial, regional and national champions, every season',
  record: 'The club’s record',
  recordLead: 'Titles won each season. Pick a season to see it below.',
  keyHeadline: 'Provincial and up',
  keyOther: 'League, tournament and house league',
  list: 'Every placing',
  season: 'Season',
  everySeason: 'Every season',
  /** The Season pill's face when every season shows: "Season: all". */
  allSeasonsFace: 'all',
  event: 'Event',
  everyEvent: 'Every event',
  allAges: 'All ages',
  ages: 'Age',
  views: 'Show the list',
  bySeason: 'By season',
  byTeam: 'By team',
  search: 'Search a team or event',
  closeSearch: 'Close search',
  fromResults: 'From our results',
  noMatch: 'Nothing matches these filters',
  noMatchHint: 'Try another season or age group.',
  noAgeGroup: 'Other teams',
} as const;

/** The event filter's choices, by band (the drawing's "Every event" picker). */
export const TROPHY_BAND_WORDS = {
  top: 'Provincial and up', league: 'League', tournament: 'Tournaments', house_league: 'House league',
} as const;

/** A headline tile's fixed title (tab 4: "U13 Provincial champions"): the saved age group and the level, nothing typed. */
export const headlineTitle = (ageGroup: string | null, level: TrophyLevel): string =>
  `${ageGroup ? `${ageGroup} ` : ''}${TROPHY_LEVEL_WORDS[level]} champions`;

const plural = (n: number, one: string, many: string) => `${n.toLocaleString('en-CA')} ${n === 1 ? one : many}`;

/** The page's line under its name: "1,024 placings since 2017, 214 of them titles". */
export const casePlacingsLine = (placings: number, titles: number, since: number): string =>
  `${plural(placings, 'placing', 'placings')} since ${since}${titles > 0 ? `, ${titles.toLocaleString('en-CA')} of them ${titles === 1 ? 'a title' : 'titles'}` : ''}`;

/** The medal count's line: the season it counts, or every season since the first (never "all time", T7). */
export function medalCountLine(season: number | 'all', since: number, other: number): string {
  const when = season === 'all' ? `Every season since ${since}` : seasonWord(season);
  return `${when}, every team${other > 0 ? `, and ${plural(other, 'other finish', 'other finishes')}` : ''}`;
}

/** The headline band's door, and the tournament band's: "All 31 headline titles", "Show all 40 tournament placings". */
export const allHeadlines = (n: number): string => `All ${n} headline titles`;
export const allTournamentPlacings = (n: number): string => `Show all ${n} tournament placings`;
/** The list's count: "85 placings". */
export const placingsCount = (n: number): string => plural(n, 'placing', 'placings');
/** A band's heading with its count: "Provincial and up (9)". */
export const bandHeading = (band: keyof typeof TROPHY_BAND_WORDS, n: number): string => `${TROPHY_BAND_WORDS[band]} (${n})`;
/** A season bar, said aloud: "2024: 12 titles". */
export const seasonBarLabel = (year: number, titles: number): string => `${year}: ${plural(titles, 'title', 'titles')}`;
/** A team's medals, said aloud ("3 titles, 1 second, 0 third"). */
export const teamCountLabel = (c: { champions: number; second: number; third: number }): string =>
  `${plural(c.champions, 'title', 'titles')}, ${c.second} second, ${c.third} third`;

/**
 * About's row (T1, T20): "Trophy case", and under it "214 titles since 2017". A case of placings with no title yet counts its
 * placings instead (owner 2026-12-07, 8C: never "0 titles").
 */
export const doorLine = (d: { placings: number; titles: number; since: number }): string =>
  d.titles > 0 ? `${plural(d.titles, 'title', 'titles')} since ${d.since}` : `${plural(d.placings, 'placing', 'placings')} since ${d.since}`;

/**
 * SESSION 8C-2's words: News both ways (T10; the drawing's tab 5). A trophy links to its News post and back; "Also post it in
 * News" starts a draft in a fixed sentence the club edits; a post can be added to the trophy case. The public link is fixed
 * words ("Story", ruled 2026-12-07), never the post's title, excerpt or photo.
 */
export const TROPHY_NEWS_WORDS = {
  // The Add window (tab 8's "News post" and "Also post it in News").
  newsPost: 'News post',
  noNewsPost: 'No News post',
  newsPostHint: 'Link a post you’ve made. “Story” shows beside this trophy on your site while that post is up.',
  postsOnSite: 'On the site',
  postsDrafts: 'Drafts',
  postsDown: 'Taken down',
  alsoNews: 'Also post it in News',
  alsoNewsHintEmpty: 'Starts a draft from this trophy’s team, event and finish. You edit it and post it.',
  postGone: 'That News post was deleted. Pick another, or none.',
  /** "Add to the trophy case" from a post the trophy case can no longer open (deleted, or no longer the club's own). */
  postNotOpened: 'That News post was deleted, so there is nothing to add from it.',
  // The News post window (tab 5, "from the other side").
  addToCase: 'Add to the trophy case',
  addToCaseHint: 'Opens Add to the trophy case with this post linked. Save your changes first.',
  // The public page and the post's page.
  story: 'Story',
  inTheCase: 'In the trophy case',
} as const;

/** "Starts a draft: “…”. You edit it and post it." (tab 8; the headline has no period of its own): the sentence the draft would open on, said before the save. */
export const alsoNewsHint = (sentence: string): string => `Starts a draft: “${sentence}”. You edit it and post it.`;
/** After a save that asked for a draft and could not start one: the trophy saved; the club writes the post itself. */
export const draftFailed = (added: boolean): string =>
  `${added ? 'Added to the trophy case' : 'Saved'}. The News draft didn’t start, so write it in News.`;
/** The News window's line for each trophy linked to the post ("In the trophy case: Kestrel Bay U13 Ospreys, Ontario
 *  Provincials, 2026"). A hidden one says so: it shows nowhere public. */
export const linkedTrophyLine = (t: { teamName: string; event: string; year: number; hidden: boolean }): string =>
  `${TROPHY_NEWS_WORDS.inTheCase}: ${t.teamName}, ${t.event}, ${t.year}${t.hidden ? ' (hidden)' : ''}`;
/** The public "Story" link, said aloud with its trophy's event (the visible word is the fixed "Story"). */
export const storyLabel = (event: string, year: number): string => `${TROPHY_NEWS_WORDS.story}: ${event}, ${year}`;
/** The post page's link back, under "In the trophy case": the trophy's year and event, words already on the trophy page. */
export const storyBackLine = (year: number, event: string): string => `${year}, ${event}`;

/**
 * THE DRAFT'S FIXED SENTENCE (T10; the drawing's tab 8: "Milton Bats U13 Rep Purple are the U13 Provincial champions."). Built
 * ONLY from the trophy's saved fields: the team, its age group, the event's level, the event, the finish and the year. The
 * club's own words in it (a typed event, another finish) have already been through the trophy's name question; the News
 * publish-time check asks again when the club posts. Our logic adds no name (MUST 2). The wording follows the finish
 * ("finished second at …") and the year ("won … in 2019"). It fits a News headline: a long name drops the event, then is cut.
 */
export function newsDraftHeadline(t: {
  teamName: string; ageGroup: string | null; eventLevel: TrophyLevel; event: string; finish: TrophyFinish; finishText: string | null; year: number;
}, thisYear: number, max: number): string {
  const team = t.teamName;
  const past = t.year < thisYear;
  const inYear = past ? ` in ${t.year}` : '';
  // Each finish's full sentence, then its short one for a name too long for the full one.
  const [long, short] = ((): [string, string] => {
    if (t.finish === 'other') {
      const said = `${team}: ${t.finishText ?? TROPHY_FINISH_WORDS.other}`;
      return [`${said} at ${t.event}${inYear}`, said];
    }
    if (t.finish !== 'champions') return [`${team} finished ${t.finish} at ${t.event}${inYear}`, `${team} finished ${t.finish}${inYear}`];
    const shortWin = past ? `${team} were champions${inYear}` : `${team} are champions`;
    if (!['national', 'regional', 'provincial'].includes(t.eventLevel)) return [`${team} won ${t.event}${inYear}`, shortWin];
    const age = t.ageGroup ? `${t.ageGroup} ` : '';
    return [past ? `${team} won the ${age}${TROPHY_LEVEL_WORDS[t.eventLevel]} championship${inYear}` : `${team} are the ${headlineTitle(t.ageGroup, t.eventLevel)}`, shortWin];
  })();
  for (const sentence of [long, short]) if (sentence.length <= max) return sentence;
  // A team name too long for any sentence: the short one, cut at a word with an ellipsis.
  const cutAt = short.slice(0, max - 1);
  return `${cutAt.slice(0, Math.max(cutAt.lastIndexOf(' '), Math.floor(max / 2))).trimEnd()}…`;
}

/** The page's fixed description (MUST 10): the club's name only, never a row's words. */
export const caseDescription = (club: string): string => `The titles and placings ${possessive(club)} teams have won, season by season.`;
