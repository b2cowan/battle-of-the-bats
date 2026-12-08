/**
 * lib/team-structure-words.ts — EVERY NEW SENTENCE OF TEAM STRUCTURE STAGE 1, IN ONE PLACE (plan §10: one /marketing pass
 * per stage, before the walk). The windows, the board, Team details, Add team and Start next season read their words from
 * here, so the pass reads one file. The refusals the routes send live in the routes and in lib/team-age-group.ts.
 *
 * One spelling (AGENCY_RULES): "Level", "age group" (two words, never hyphenated, also as an adjective), "label".
 */
import { pluralize, possessive } from './utils';

export const TEAM_STRUCTURE_WORDS = {
  // ── Rep teams board ───────────────────────────────────────────────────────────────────────────────────────────────
  checkLine: 'Your age groups are ready to check.',
  checkLink: 'Check your age groups',
  levelsButton: 'Levels and age groups',
  allLevels: 'All levels',
  noLevel: 'No level',
  /** A level's heading in a team tick list, at its end (the team picker standard, Stage 3b item 4): "11 teams". */
  levelTeamCount: (n: number) => pluralize(n, 'team'),
  ageNotSet: 'Age not set',
  ageNotSetCaption: 'These teams list here until their birth years fit an age group.',

  // ── Check your age groups ─────────────────────────────────────────────────────────────────────────────────────────
  checkTitle: 'Check your age groups',
  checkEyebrow: 'Rep teams',
  checkIntro: (year: number) =>
    `We made this list from your teams’ birth years for the ${year} season. Once it looks right, every team list shows your teams by age group.`,
  checkFits: (fit: number, none: number) => {
    const a = fit === 0 ? 'No team with birth years fits an age group yet.'
      : `${fit === 1 ? '1 team' : `All ${fit} teams`} with birth years ${fit === 1 ? 'fits' : 'fit'} an age group.`;
    const b = none === 0 ? '' : ` ${pluralize(none, 'team')} ${none === 1 ? 'has' : 'have'} no age group yet and ${none === 1 ? 'lists' : 'list'} under “Age not set”.`;
    return `${a}${b}`;
  },
  checkMisfit: (n: number) => ` ${pluralize(n, 'team')} ${n === 1 ? 'falls' : 'fall'} outside the list and ${n === 1 ? 'lists' : 'list'} under “Age not set”.`,
  oneYearInstead: 'One-year age groups instead',
  twoYearInstead: 'Two-year age groups instead',
  changeLater: 'You can change the list later.',
  changeTheList: 'Change the list',
  looksRight: 'Looks right',
  useIt: 'Use it',
  checking: 'Saving…',
  noYearsIntro: 'None of your teams has birth years yet, so there is nothing to build the list from. Pick a start; you can change any of it.',
  startTwo: 'Two-year age groups',
  startTwoDetail: 'U9, U11, U13, U15, U17, U19',
  startOne: 'One-year age groups',
  startOneDetail: 'U8, U9, U10, and so on to U19',
  startEmpty: 'An empty list',
  startEmptyDetail: 'Add your own age groups',
  emptyProposal: 'No age groups yet.',
  thAgeGroup: 'Age group',
  thAges: 'Ages',
  thBorn: (year: number) => `Born, ${year} season`,
  thTeams: 'Teams',
  teamsCount: (n: number) => pluralize(n, 'team'),
  checked: 'Your age groups are set. Every team list now uses them.',

  // ── Levels and age groups ─────────────────────────────────────────────────────────────────────────────────────────
  levelsTitle: 'Levels and age groups',
  levelsHead: 'Levels',
  levelsNote: 'Every team list shows your levels in this order. A member limited to a level sees only its teams.',
  addLevel: 'Add a level',
  ageGroupsHead: 'Age groups',
  ageGroupsNote: (sports: string) => `A team’s age group comes from its birth years. ${sports}`,
  changeInSettings: 'Change in Settings',
  notCheckedNote: 'This list isn’t checked yet. Until you use it, team lists stay as they are.',
  useThisList: 'Use this list',
  addAgeGroup: 'Add an age group',
  labelsHead: 'Labels',
  labelsNote: 'For an age group with more than one team in a level. Teams list in this order.',
  addLabel: 'Add a label',
  noLevels: 'No levels yet.',
  noLabels: 'No labels yet.',
  name: 'Name',
  youngestAge: 'Youngest age',
  oldestAge: 'Oldest age',
  add: 'Add',
  cancel: 'Cancel',
  delete: 'Delete',
  backTo: 'Levels and age groups',
  newLevel: 'New level',
  newAgeGroup: 'New age group',
  newLabel: 'New label',
  levelInUse: (name: string, n: number) => `A level with teams can’t be deleted. Move ${possessive(name)} ${pluralize(n, 'team')} to another level first.`,
  levelFree: 'No team is in this level.',
  ageGroupBorn: (born: string) => `${born}.`,
  ageGroupInUse: (name: string, n: number) =>
    `${n === 1 ? '1 team is' : `${n} teams are`} in ${name}, so ${name} can be renamed or have its ages changed, but not deleted.`,
  ageGroupFree: 'No team is in this age group.',
  labelInUse: (name: string, n: number) => `${name} is on ${pluralize(n, 'team')}, so it can’t be deleted. Take it off ${n === 1 ? 'that team' : 'those teams'} first.`,
  labelFree: 'No team has this label.',
  deleteLevelAsk: (name: string) => `Delete the ${name} level?`,
  deleteAgeGroupAsk: (name: string) => `Delete ${name}?`,
  deleteLabelAsk: (name: string) => `Delete the ${name} label?`,
  deleteNote: 'It comes off every list. This can’t be undone.',
  keepIt: 'Keep it',

  // ── Team details, Add team, Start next season ─────────────────────────────────────────────────────────────────────
  level: 'Level',
  label: 'Label',
  none: 'None',
  thatsAgeGroup: (name: string) => `That’s ${name}.`,
  firstSeason: 'First season',
  birthYears: 'Birth years',
  firstSeasonNote: (year: number) =>
    `Add birth years to start the team’s ${year} season now, the same as “Start the first season” on its page. Leave them empty to start it later.`,
  addedWithSeason: (team: string, season: string) => `${team} added, with its ${season}. Invite its head coach from its page.`,
  addedNoSeason: (team: string) => `${team} added. Start its first season and invite its head coach from its page.`,
  addedSeasonFailed: (team: string) => `${team} added, but its season didn’t start. Start it from its page.`,
  playsIn: (ageGroup: string, year: number) => `Plays ${ageGroup} in ${year}.`,
  playsNoAge: (year: number) => `No age group for ${year} yet.`,
  renameOnPage: 'Rename it on the team page',
  nameStays: 'The team keeps its name.',
} as const;
