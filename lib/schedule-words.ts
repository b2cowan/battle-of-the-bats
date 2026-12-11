/**
 * THE SCHEDULE'S SAVE WORDS — one home (Tournament admin redesign, Stage 3 defects pass A45, 2026-10-09).
 *
 * The defects pass changed what three things DO, and their old sentences became false:
 *   - the generator's save no longer "permanently clears" a division — it replaces only games still to play and
 *     keeps everything else (F70), in one step that either all happens or none of it does (P1);
 *   - a save the server refuses now says so instead of snapping the game back in silence (F71);
 *   - the Publish window's game-day reminder sentence shows only when the reminder will really be scheduled (F73).
 * The words are `/marketing`'s (2026-10-09); the placement is the pass's. Plain strings and small functions only —
 * no React — so the games route, the screens and a unit test read the same sentence.
 *
 * ⚠ A generator save tells NO ONE (it records no schedule change). Nothing here may say or imply teams are told.
 */

import { formatTime, joinWithAnd, pluralize as count, possessive } from './utils.ts';
import { GAME_DAY_LIST, GAME_STATE_WORD } from './game-day-words.ts';
import { TEAMS_WORDS } from './registration-words.ts';
import { formatShortWeekdayDate } from './timezone.ts';
import { fanSlotLabel, ordinal, parseStandingsSlot } from './playoff-bracket.ts';
import type { ScheduleConflict, ScheduleStage, ScheduleState, ScheduleView } from './schedule-day.ts';

// A division's (or a team's) possessive — "U13’s", but "U11 Girls’" — is the product's one, `possessive` in utils.

// ── THE DAY (Stage 3 build, Part 2 — S1, A33, A44; /marketing 2026-10-09) ────────────────────────────────────────

/** The two paid tools and the free one, by name (A34 as amended 2026-10-09: a door names the tool it opens). */
export const SCHEDULE_TOOL_NAMES = {
  roundRobin: 'Round-robin generator',
  playoffs: 'Playoff generator',
  rainDelay: 'Rain delay',
  publish: 'Publish…',
  unpublish: 'Unpublish a division…',
  buildBracket: 'Build bracket',
  editBracket: 'Edit bracket',
  clearBracket: 'Clear bracket',
} as const;

export const SCHEDULE_DAY_WORDS = {
  title: 'Schedule',
  view: 'View',
  views: {
    day: { label: 'Day', hint: 'One day, every game' },
    all: { label: 'All games', hint: 'Every day, by day' },
    timeline: { label: 'Timeline', hint: (fieldPlural: string) => `${fieldPlural} across the day` },
    bracket: { label: 'Bracket', hint: "One division's playoffs" },
  } satisfies Record<ScheduleView, { label: string; hint: string | ((p: string) => string) }>,
  /** Teams' own words, so the two toolbars spell the Filter one way. */
  filter: TEAMS_WORDS.filter,
  filtersOn: TEAMS_WORDS.filtersOn,
  resetFilters: TEAMS_WORDS.resetFilters,
  search: 'Search teams',
  tools: TEAMS_WORDS.tools,
  groups: { conflicts: 'Conflicts', division: 'Division', stage: 'Stage', status: TEAMS_WORDS.filterStatus },
  /** A game still to play too close to another on its diamond (walk §294, ruled 2026-10-12): the row's chip and the
   *  Filter's Conflicts rows say the same word. Both games of a tight pair wear it. `order` (Stage 9, A6): a playoff
   *  game before a game it waits for ends — both games of the pair wear it (`lib/game-order-words.ts` reads this). The
   *  menu lists them in this order. */
  conflicts: { buffer: 'Tight turnover', overlap: 'Double-booked', order: 'Out of order' } satisfies Record<ScheduleConflict, string>,
  stages: { pool: 'Round robin', playoff: 'Playoffs' } satisfies Record<ScheduleStage, string>,
  states: {
    needsScore: GAME_STATE_WORD.needsScore,
    pendingReview: GAME_STATE_WORD.pendingReview,
    playingNow: GAME_DAY_LIST.playingNow,
    scheduled: GAME_DAY_LIST.scheduled,
    final: GAME_STATE_WORD.final,
    forfeit: GAME_STATE_WORD.forfeit,
    cancelled: 'Cancelled',
  } satisfies Record<ScheduleState, string>,
  previousDay: 'Previous day',
  nextDay: 'Next day',
  chooseDay: 'Choose a day',
  previousDivision: 'Previous division',
  nextDivision: 'Next division',
  chooseDivision: 'Choose a division',
  noDate: 'No date yet',
  /** "Today · Fri, Oct 9" — the day row's label; any other day is just its date. */
  dayLabel: (day: string, today: string) => (day === today ? `Today · ${formatShortWeekdayDate(day)}` : formatShortWeekdayDate(day)),
  /** "4 games · U11 and U13" / "12 games · 3 divisions" / "1 game · U11" / "No games". */
  dayCaption: (games: number, divisionNames: readonly string[]) => {
    if (games === 0) return 'No games';
    const which = divisionNames.length === 0 ? ''
      : divisionNames.length === 1 ? divisionNames[0]
        : divisionNames.length === 2 ? `${divisionNames[0]} and ${divisionNames[1]}`
          : `${divisionNames.length} divisions`;
    return [count(games, 'game', 'games'), which].filter(Boolean).join(' · ');
  },
  /** A band's count in All games. */
  bandCount: (games: number) => count(games, 'game', 'games'),
  noGamesOnDay: (day: string) => `No games on ${formatShortWeekdayDate(day)}.`,
  noGamesMatch: 'No games match the filter.',
  clearFilter: 'Clear the filter',
  /** The health row's division scope, after Stage 1's caption ("Healthy · no issues · both divisions"). */
  healthScope: (divisions: number) => (divisions <= 1 ? '' : divisions === 2 ? 'both divisions' : 'every division'),
  /** A Tools row the plan doesn't include: the tool's name, then the plan's (A44 — never a bare padlock). */
  lockedPlan: 'Tournament Plus',
  addGame: 'Add game',
  adjustRules: 'Adjust the rules',
  /** Schedule health's rare door, ending its window (owner 2026-10-19, A3): what the door changes, then the door. */
  healthRulesNote: "The score uses this tournament's rules.",
  /** The header button's spoken name: the score with its scale, and its issues (the window says it in words). */
  healthButtonLabel: (score: number | null, issues: number) =>
    score == null ? 'Schedule health, no timed schedule yet'
      : `Schedule health, ${score} out of 100, ${issues === 0 ? 'no issues' : issues === 1 ? '1 issue' : `${issues} issues`}`,
  /** A clash issue's door in Schedule health: ticks the Filter's Conflicts row (walk §294). */
  showThem: 'Show them',
  /** An event with no games yet: how to make them, by format and plan (/marketing 2026-10-09). */
  noGamesYet: {
    playoffsOnly: 'This tournament is playoffs only. Build the bracket by hand, or use the playoff generator to seed and schedule it.',
    playoffsOnlyLocked: 'This tournament is playoffs only. Build the bracket by hand. The playoff generator, which seeds and schedules it for you, is on Tournament Plus.',
    noPlayoffs: 'Add your games by hand — a day of scrimmages is a handful of rows — or use the round-robin generator to build them from your teams.',
    noPlayoffsLocked: 'Add your games by hand — a day of scrimmages is a handful of rows. The round-robin generator can build them from your teams on Tournament Plus.',
    both: 'Add games by hand, or use the round-robin generator to build them from your teams. For the playoffs, use the playoff generator or build the bracket by hand.',
    bothLocked: 'Add games by hand, or build the playoff bracket by hand. The round-robin and playoff generators are on Tournament Plus.',
  },
  /** Unpublish, from Tools (/marketing 2026-10-09). */
  unpublishTitle: (division: string) => `Unpublish ${division}?`,
  unpublishBody: (division: string) => `${possessive(division)} games come off the public schedule. Registration stays closed; reopen it yourself if you want new sign-ups.`,
  unpublishConfirm: (division: string) => `Unpublish ${division}`,
  unpublishAllTitle: (n: number) => `Unpublish all ${n} divisions?`,
  unpublishAllBody: 'Their games come off the public schedule; you can publish them again at any time. Registration stays closed; reopen it yourself if you want new sign-ups.',
  unpublishAllConfirm: (n: number) => `Unpublish all ${n}`,
  unpublishWindowTitle: 'Unpublish a division',
  toolHints: {
    roundRobin: 'Builds the round robin from your teams',
    playoffs: 'Seeds and schedules the playoffs',
    rainDelay: "Move or cancel a day's games at once",
    publish: "Put a division's games on the public site",
    unpublish: "Take a division's games off the public site",
  },
} as const;

// ── THE ROUND-ROBIN GENERATOR (Stage 3 build, Part 5 — S3, A34, A40; /marketing 2026-10-09) ──────────────────────

/** What a draft's save does to its division, counted (the generator's one statement, and its replace question). */
export interface DraftStatementCounts {
  division: string;
  /** The draft's new games. */
  added: number;
  /** The division's round-robin games still to play (scheduled, not kept) the save replaces. */
  replaced: number;
  /** Round-robin games already played or waiting on a score: they stay, with their scores. */
  played: number;
  /** Games still to play the organizer marked Keep: they stay where they are. */
  kept: number;
  /** Everything else the save leaves alone (its playoff games, a cancelled game). */
  other: number;
  /** The division's schedule is on the public site and in the app. */
  published: boolean;
}

/**
 * The statement under the chosen draft — what saving does, before anything is saved (S3): "Saving adds 12 games to
 * U11. U11 has none yet, so nothing is replaced. …" or "Saving changes U13's games." with what it adds, replaces and
 * keeps.
 */
export function draftStatement(c: DraftStatementCounts): { lead: string; rest: string; bullets: string[] } {
  const games = (n: number) => count(n, 'game', 'games');
  if (c.added === 0 && c.replaced === 0) return { lead: 'There is nothing to save.', rest: '', bullets: [] };
  if (c.replaced === 0 && c.played === 0 && c.kept === 0 && c.other === 0) {
    return {
      lead: `Saving adds ${games(c.added)} to ${c.division}.`,
      rest: ` ${c.division} has none yet, so nothing is replaced. ${c.published
        ? 'They show on the public site and in the app as soon as you save.'
        : `They aren't published yet: teams and families see them once you publish ${c.division}.`}`,
      bullets: [],
    };
  }
  const bullets: string[] = [];
  if (c.added > 0) bullets.push(`Adds ${games(c.added)} from this draft`);
  if (c.replaced > 0) bullets.push(`${c.added > 0 ? 'Replaces' : 'Removes'} ${count(c.replaced, 'game still to play', 'games still to play')}`);
  const played = c.played > 0 ? `${count(c.played, 'played game and its score', 'played games and their scores')}` : '';
  const kept = c.kept > 0 ? `${count(c.kept, 'game you marked Keep', 'games you marked Keep')}` : '';
  if (played || kept) bullets.push(`Keeps ${[played, kept].filter(Boolean).join(', and ')}`);
  if (c.other > 0) bullets.push(`Leaves its ${count(c.other, 'other game', 'other games')} as ${c.other === 1 ? 'it is' : 'they are'}`);
  return { lead: `Saving changes ${possessive(c.division)} games.`, rest: '', bullets };
}

export const GENERATOR_WORDS = {
  title: 'Round-robin generator',
  caption: {
    settings: (tournament: string) => `${tournament} · step 1 of 2 · settings`,
    drafts: (tournament: string, division: string) => `${tournament} · step 2 of 2 · drafts for ${division}`,
  },
  sections: { pairs: 'What it pairs', when: 'When', where: 'Where', rules: 'Rules' },
  fields: {
    division: 'Division',
    gamesPerTeam: 'Games per team',
    gamesPerSlot: 'Games per slot',
    gamesPerTeamHint: 'Round-robin rounds to generate, not a guaranteed game count. With an odd number of teams, one gets a bye each round and plays one fewer game.',
    pair: 'Pair',
    pairTeams: 'The accepted teams',
    pairSlots: 'Slots now, the teams later',
    pairSlotsHint: (division: string, pooled: boolean) => (pooled
      ? 'Builds the games with placeholder names ("Pool A Team 1") so you can lay out the schedule before teams are final. Assign real teams to the slots; the public schedule shows real names once you publish.'
      : `Builds the games with placeholder names ("${division} Team 1") without pools. Assign real teams; the public schedule shows real names once you publish.`),
    slots: (pool: string) => `${pool} slots`,
    day: 'Day',
    from: 'From',
    until: 'Until',
    addDay: 'Add a day',
    removeDay: (day: string) => `Remove ${day}`,
    chooseDay: 'Choose a day',
    gameLength: 'Game length',
    gameLengthHint: 'Saved on every game it makes',
    turnover: 'Turnover',
    turnoverHint: (noun: string) => `Between games on one ${noun.toLowerCase()}`,
    minutes: (n: number) => `${n} min`,
    aimFor: 'Aim for',
    moreRules: 'More rules',
    fewerRules: 'Fewer rules',
    rulesSummary: (perDay: number, rest: number) => `Most ${perDay} games a day · ${rest} min rest`,
    maxPerDay: 'Most games a day, per team',
    minRest: 'Rest between a team\'s games',
    effort: 'How many drafts it tries',
    effortChoices: { 12: 'Fewer, faster', 24: 'Balanced', 40: 'The most' } as Record<number, string>,
    avoidBackToBack: 'Avoid back-to-back games',
    fewerMoves: 'Keep teams on one field',
    balanceEarlyLate: 'Spread early and late games',
    allFields: 'All',
    noFields: 'None',
    temporary: 'Use temporary facilities',
    temporaryHint: 'Generate now and place the games on real fields later.',
    temporaryCount: 'Facilities',
  },
  /** The presets' names in the Aim for dropdown (ids are the engine's). */
  presets: { balanced: 'Balanced', rest: 'Rest-friendly', compact: 'Compact', facility: 'Fewest field moves', early: 'Younger teams earlier', custom: 'Your own rules' } as Record<string, string>,
  /** The other divisions' kept games, drawn as taken (F69 made the drafts leave them free). */
  taken: (opts: { divisions: string[]; games: number; fields: string[]; days: string[]; times: string[] }) => {
    const list = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
    const verb = opts.games === 1 ? 'holds' : 'hold';
    const where = `${list(opts.fields)} on ${list(opts.days)}`;
    const first = opts.divisions.length === 1
      ? `${possessive(opts.divisions[0])} ${count(opts.games, 'game', 'games')} ${verb} ${where}${opts.times.length && opts.times.length <= 4 ? ` at ${list(opts.times)}` : ''}`
      : `Other divisions' ${count(opts.games, 'game', 'games')} ${verb} ${where}`;
    // A clock ending "p.m." already ends the sentence: one period, never two.
    return `${first}${first.endsWith('.') ? '' : '.'} The drafts leave those times free.`;
  },
  noGamesYet: (division: string) => `${division} has no games yet.`,
  hasGames: (division: string, n: number) => `${division} has ${count(n, 'game', 'games')}.`,
  generate: 'Generate drafts',
  threeMore: 'Three more drafts',
  backToSettings: 'Back to settings',
  settings: 'Settings',
  save: 'Save this schedule',
  saveReplace: (n: number) => `Save and replace ${count(n, 'game', 'games')}`,
  seeGames: (n: number) => `See its ${count(n, 'game', 'games')}`,
  hideGames: 'Hide its games',
  /** A long day's list closes on ONE row for the games it holds back (the drawing's "7 more · Fri 12:00 p.m. – 4:30 p.m. ·
   *  Diamonds 1, 2 and 4"): how many, when, where — and any on a club booking, said so a cap never hides a warning. */
  more: {
    title: (n: number) => `${n} more`,
    /** Read aloud, where "38 more" alone names nothing: "Show 38 more games on Sat, Oct 17, 12:00–8:15 p.m. · 9 diamonds". */
    label: (n: number, day: string, rest: string) => `Show ${count(n, 'more game', 'more games')} on ${day}${rest ? `, ${rest}` : ''}`,
    /** The facilities' own word, counted: "9 diamonds", "4 fields" — and "5 facilities" where the kinds differ. */
    fields: (n: number, noun: string) => {
      const one = noun.toLowerCase();
      return count(n, one, one.endsWith('y') ? `${one.slice(0, -1)}ies` : `${one}s`);
    },
    club: (n: number) => `${n} on a club booking`,
  },
  draftsLabel: 'Drafts',
  /** A draft card: its rank's name, then what decides between them. */
  cards: {
    best: 'Best overall', moves: 'Fewest field moves', rest: 'Best rest', backToBacks: 'Fewest back-to-backs',
    lightDays: 'Lightest days', health: 'Highest health', other: (n: number) => `Draft ${n}`, current: 'Current schedule',
  },
  measures: {
    noClashes: (others: string) => `No clashes with ${others}`,
    loadAndMoves: (backToBacks: number, moves: number) => `${count(backToBacks, 'back-to-back', 'back-to-backs')} · ${count(moves, 'field move', 'field moves')}`,
    shortestRest: (rest: string) => `Shortest rest ${rest}`,
    clubOne: (where: string) => `1 game on a club booking: ${where}`,
    clubMany: (n: number) => `${n} games on a club booking`,
    clubClear: 'Clear of club bookings',
  },
  others: (names: string[]) => (names.length === 1 ? names[0] : names.length === 2 ? `${names[0]} and ${names[1]}` : `${names.length} other divisions`),
  /** The replace asks once (the lime names the replace; this is its question). */
  replace: {
    title: (n: number) => `Replace ${count(n, 'game', 'games')} still to play?`,
    published: (division: string) => `${division} is published. Where two teams still meet, their followers are told the new time, and a game this draft drops is told as cancelled. A new pairing appears on the schedule without an alert.`,
    unpublished: (division: string) => `${division} isn't published, so nobody is told.`,
    back: 'Back',
    go: (n: number) => `Replace ${count(n, 'game', 'games')}`,
  },
  slotDraftNote: (pooled: boolean) => (pooled
    ? 'These are placeholder games. Assign real teams to the slots; the public schedule shows real names once you publish.'
    : 'These placeholder games need no pools. Save them now, then assign real teams by hand or generate again from the teams.'),
  errors: {
    chooseDays: 'Choose a day for every row of When.',
    twoTeams: 'It needs at least 2 accepted teams to pair.',
    noMatchups: 'There is nothing to pair. Check the pools.',
    noSlotMatchups: 'There is nothing to pair. Give each pool at least 2 slots.',
    notEnoughSlots: (need: number, have: number, noun: string) => `There is room for ${count(have, 'game', 'games')} and the draft needs ${need}. Add a day, widen the hours, choose more ${noun.toLowerCase()}s, or shorten the game length.`,
    noDraft: 'No draft fits without two games for one team at once. Add a day or a field.',
  },
  /** Only the drafts that differ get a card (A66, both generators — /marketing 2026-10-12). */
  onlyNDiffer: (n: number) => `Only ${n} drafts differ: every other draft it tried matched one of these.`,
  oneDraft: 'One draft: every draft it tried came out the same, so there is nothing to choose between.',
} as const;

/** "16 h 30 min", "2 h", "45 min" — a length of time as the generators' dropdowns spell it (the design review's D14). */
export function durationWords(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  const h = Math.floor(m / 60);
  const r = m % 60;
  return h && r ? `${h} h ${r} min` : h ? `${h} h` : `${r} min`;
}

/** A word list read as one label: "Final and 3rd place" (each after the first starts lower case, unless a figure). */
const andLabel = (words: readonly string[]) =>
  words.map((w, i) => (i === 0 || /^\d/.test(w) ? w : `${w.charAt(0).toLowerCase()}${w.slice(1)}`)).join(' and ');

// ── THE PLAYOFF GENERATOR (Stage 3 addendum — A61–A70 ruled 2026-10-12; build-start P1–P4; /marketing 2026-10-12,
//    `.probe/pgb/words-final.md`). The Round-robin generator's frame words are its own, kept (one spelling). ──────

type PlayoffFormatWord = 'single' | 'consolation' | 'double' | 'placement';

/** A round of the engine's, in a sentence: "2 semifinals", "the final", "a second final if it's needed". */
function roundWord(label: string, n: number): string {
  switch (label) {
    case 'Final': case 'Grand Final': return 'the final';
    case 'Grand Final (Game 2)': return 'a second final if it\'s needed';
    case '3rd Place': return 'a 3rd-place game';
    case 'Semifinal': return n === 1 ? 'a semifinal' : `${n} semifinals`;
    case 'Quarterfinal': return n === 1 ? 'a quarterfinal' : `${n} quarterfinals`;
    case 'Consolation': return n === 1 ? 'a consolation game' : `${n} consolation games`;
    case 'Winners Bracket': return `${n} in the winners bracket`;
    case 'Losers Bracket': return `${n} in the losers bracket`;
  }
  const place = /^(\d+(?:st|nd|rd|th)) Place$/.exec(label);
  if (place) return `a ${place[1]}-place game`;
  if (/Place Bracket$/.test(label)) return n === 1 ? 'a placement game' : `${n} placement games`;
  if (/^Round (?:of )?\d+$/.test(label)) return n === 1 ? 'a first-round game' : `${n} first-round games`;
  return `${n} ${label.toLowerCase()}`;
}

/** A band of the drafts' games, named by the rounds in it: "Semifinals", "Final and 3rd place". */
function bandWord(label: string, n: number): string {
  switch (label) {
    case 'Quarterfinal': return n > 1 ? 'Quarterfinals' : 'Quarterfinal';
    case 'Semifinal': return n > 1 ? 'Semifinals' : 'Semifinal';
    case 'Final': case 'Grand Final': return 'Final';
    case 'Grand Final (Game 2)': return 'Second final, if it\'s needed';
    case '3rd Place': return '3rd place';
    case 'Winners Bracket': return 'Winners bracket';
    case 'Losers Bracket': return 'Losers bracket';
    case 'Consolation': return 'Consolation';
  }
  const place = /^(\d+(?:st|nd|rd|th)) Place$/.exec(label);
  if (place) return `${place[1]} place`;
  if (/Place Bracket$/.test(label)) return 'Placement';
  if (/^Round (?:of )?\d+$/.test(label)) return 'First round';
  return label;
}

export const PLAYOFF_GENERATOR_WORDS = {
  title: SCHEDULE_TOOL_NAMES.playoffs,
  caption: GENERATOR_WORDS.caption,
  /** When and Where are the shared sections' own (GeneratorParts reads GENERATOR_WORDS.sections). */
  sections: { who: 'Who plays', how: 'How it\'s played', rules: GENERATOR_WORDS.sections.rules },
  fields: {
    division: GENERATOR_WORDS.fields.division,
    brackets: 'Brackets',
    shapes: { one: 'One bracket', pools: 'One per pool', tiers: 'Tiers (Gold, Silver…)' },
    advance: 'Teams that advance',
    top: (n: number, of: number) => (n === of ? `All ${n}` : `Top ${n} of ${of}`),
    seeding: 'Seeding',
    seedings: { cross: 'Pools cross over', standings: 'By the standings' },
    /** "From Red Pool" — the pool as the product names it (formatPoolName), one spelling. */
    fromPool: (pool: string) => `From ${pool}`,
    tierName: 'Tier name',
    seeds: 'Seeds',
    seedRange: (from: number, to: number) => `Seeds ${from}–${to}`,
    addTier: 'Add a tier',
    removeTier: (tier: string) => `Remove ${tier}`,
    format: 'Format',
    /** The public Playoffs page's own words (`playoffFormatLabel`) — a test holds them equal. */
    formats: { single: 'Single elimination', consolation: 'Single elimination + consolation', double: 'Double elimination', placement: 'Placement bracket' } satisfies Record<PlayoffFormatWord, string>,
    formatHints: {
      single: 'Out after one loss.',
      consolation: 'A first-round loser plays on in a consolation bracket, so every team plays at least twice.',
      double: 'Out after two losses: a team that loses once drops to the losers bracket and plays on.',
      placement: 'Every team plays on to a final place, from 1st to last.',
    } satisfies Record<PlayoffFormatWord, string>,
    third: 'Play a 3rd-place game',
    thirdInEach: 'Play a 3rd-place game in each pool',
    thirdCaption: 'The two semifinal losers play for 3rd.',
    reset: 'Play a second final if it\'s needed',
    resetCaption: 'If the team from the losers bracket wins the final, both teams have one loss, so they play again.',
    /** "Leave times and diamonds for later" — the facility's own word (sport-neutral). */
    later: (fieldPlural: string) => `Leave times and ${fieldPlural.toLowerCase()} for later`,
    laterCaption: (field: string) => `Saves the bracket with no day, time or ${field.toLowerCase()}, so Where and Rules don\'t apply. You place each game on the schedule yourself.`,
    /** "U11 Girls' round robin ends Sat, Oct 17, 9:30 p.m. Its playoff games start after that." (one period after p.m.) */
    roundRobinEnds: (division: string, when: string) => `${possessive(division)} round robin ends ${when}${when.endsWith('.') ? '' : '.'} Its playoff games start after that.`,
    finalOn: 'Final played on',
    finalAny: 'Any of these',
    finalOnHint: 'Choose the one with the stands or the lights. The other games go anywhere chosen above.',
    rest: GENERATOR_WORDS.fields.minRest,
    restHint: 'A team\'s next game starts at least this long after its last one ends.',
    seedList: 'Seeds, in the order you set',
    bySeedNumber: 'By seed number',
    bySeedNumberHint: 'By seed number puts them in the order of the seed numbers on Teams.',
    shuffle: 'Shuffle',
    skipsFirstRound: 'Skips the first round',
    seedPlace: (n: number) => `Seed ${n}`,
  },
  /** The first round, said: "1st Pool Red plays 2nd Pool Blue and 1st Pool Blue plays 2nd Pool Red. The places come from
   *  U11 Girls' round-robin standings, tie-breakers included." — from the engine's own pairing (`firstRoundOf`). */
  seeding: (o: { cross: boolean; n: number; plays: ReadonlyArray<readonly [string, string]>; skips: readonly string[]; division: string }) => {
    const tail = ` The places come from ${possessive(o.division)} round-robin standings, tie-breakers included.`;
    if (o.n === 2) return `${o.cross ? 'The two pool winners play the final.' : 'The top two play the final.'}${tail}`;
    const plays = o.plays.map(([a, b]) => `${a} plays ${b}`);
    const parts: string[] = [];
    if (o.skips.length) parts.push(`${joinWithAnd([...o.skips])} ${o.skips.length === 1 ? 'skips' : 'skip'} the first round`);
    if (plays.length > 2) parts.push(`${plays.slice(0, 2).join(', ')} and so on`);
    else if (plays.length) parts.push(joinWithAnd(plays));
    return `${o.cross ? '' : 'By the standings: '}${parts.join('; ')}.${tail}`;
  },
  poolsHint: 'Each pool plays its own bracket and crowns its own winner. The places come from each pool\'s standings.',
  /** Tiers: what they cover, then where the seeds come from. */
  tierCoverage: (last: number, teams: number, division: string | null) => `${last >= teams
    ? `The tiers cover seeds 1–${last}, so every team plays.`
    : `The tiers cover seeds 1–${last} of ${teams}. Seeds ${last + 1}–${teams} don\'t play in the playoffs.`}${division ? ` Seeds come from ${possessive(division)} round-robin standings.` : ''}`,
  /** What the choices make: "**3 games** over 2 rounds: 2 semifinals and the final." The bold part is `lead`. */
  gets: (g: { games: number; depth: number; brackets: ReadonlyArray<{ label: string | null; games: number; rounds: ReadonlyArray<readonly [string, number]> }>; shape: 'one' | 'pools' | 'tiers' }) => {
    const words = (rounds: ReadonlyArray<readonly [string, number]>) => joinWithAnd(rounds.map(([l, n]) => roundWord(l, n)));
    if (g.games === 0) return { lead: '', rest: 'No games: a bracket needs at least 2 teams.' };
    if (g.brackets.length === 1) return { lead: count(g.games, 'game', 'games'), rest: ` over ${count(g.depth, 'round', 'rounds')}: ${words(g.brackets[0].rounds)}.` };
    if (g.shape === 'pools') {
      const same = g.brackets.every(b => b.games === g.brackets[0].games);
      return same
        ? { lead: count(g.games, 'game', 'games'), rest: `, ${g.brackets[0].games} in each pool: ${words(g.brackets[0].rounds)}.` }
        : { lead: count(g.games, 'game', 'games'), rest: `: ${g.brackets.map(b => `${b.label}, ${words(b.rounds)}`).join('; ')}.` };
    }
    return { lead: count(g.games, 'game', 'games'), rest: ` across ${g.brackets.length} tiers: ${g.brackets.map(b => `${b.label} ${b.games}`).join(', ')}.` };
  },
  /** The fit check's amber line at the foot (A65): "Too long for Sunday. 7 rounds one after another take about 16 h 30
   *  min with 90 min games and 60 min rest; Sunday holds 11 h 30 min. Add a day, shorten the rest, or choose single
   *  elimination (about 6 h 30 min)." Nothing shows while it fits. */
  fit: (o: { days: string | number; depth: number; span: number; holds: number; gameLength: number; rest: number; single: number | null }) => ({
    lead: typeof o.days === 'string' ? `Too long for ${o.days}.` : `Too long for these ${o.days} days.`,
    rest: ` ${count(o.depth, 'round', 'rounds')} one after another take about ${durationWords(o.span)} with ${o.gameLength} min games and ${o.rest} min rest; ${typeof o.days === 'string' ? `${o.days} holds` : `the ${o.days} days hold`} ${durationWords(o.holds)}. Add a day, shorten the rest${o.single != null ? `, or choose single elimination (about ${durationWords(o.single)})` : ''}.`,
  }),
  footNote: {
    none: (division: string) => `${division} has no playoff games yet.`,
    has: (division: string, n: number, played: number) => `${division} has ${count(n, 'playoff game', 'playoff games')}${played > 0 ? `, ${played} played` : ''}.`,
  },
  /** A bracket with a played game keeps its shape (A68). */
  held: {
    lead: 'This bracket keeps its shape.',
    body: (division: string, played: number, total: number, plan: string | null) =>
      `${played} of ${possessive(division)} ${count(total, 'playoff game', 'playoff games')} ${played === 1 ? 'has' : 'have'} been played, so who plays and the format stay as saved${plan ? `: ${plan}` : ''}.`,
    caption: (n: number, field: string) => `The generator finds a new time and ${field.toLowerCase()} for each of the ${count(n, 'game still to play', 'games still to play')}. To change a matchup, use Edit bracket on the schedule.`,
  },
  /** The plan, as the public pages read it: "top 4 advance · single elimination". */
  plan: {
    who: (o: { shape: 'one' | 'pools' | 'tiers'; n: number; teams: number; pools?: ReadonlyArray<{ label: string; n: number }>; tiers?: ReadonlyArray<{ label: string; from: number; to: number; how: string }> }) => {
      if (o.shape === 'pools' && o.pools?.length) {
        const same = o.pools.every(p => p.n === o.pools![0].n);
        return same ? `top ${o.pools[0].n} of each pool advance` : `${joinWithAnd(o.pools.map(p => `top ${p.n} of ${p.label}`))} advance`;
      }
      if (o.shape === 'tiers' && o.tiers?.length) return o.tiers.map(t => `${t.label} seeds ${t.from}–${t.to}, ${t.how}`).join(' · ');
      return o.n >= o.teams ? `all ${o.n} advance` : `top ${o.n} advance`;
    },
    how: (format: PlayoffFormatWord, third: boolean): string =>
      `${PLAYOFF_GENERATOR_WORDS.fields.formats[format].toLowerCase()}${third && (format === 'single' || format === 'consolation') ? ' with a 3rd-place game' : ''}`,
    saves: (division: string) => `It also saves ${possessive(division)} playoff plan, which its standings and Playoffs page show: `,
    changes: (division: string) => `${possessive(division)} plan changes from `,
    changesTo: ' to ',
    changesEnd: '; its standings and Playoffs page say so.',
  },
  /** What saving does, before anything is saved (the statement first, §294). */
  statement: {
    adds: (division: string, n: number, published: boolean) => ({
      lead: `Saving adds ${count(n, 'playoff game', 'playoff games')} to ${division}.`,
      rest: ` ${division} has none yet, so nothing is replaced. ${published ? 'They show on the public site and in the app as soon as you save.' : `They aren\'t published yet: teams and families see them once you publish ${division}.`}`,
    }),
    later: (division: string, n: number, field: string) => ({
      lead: `Saving adds ${count(n, 'playoff game', 'playoff games')} to ${division} with no day, time or ${field.toLowerCase()} yet.`,
      rest: ' Place each game on the schedule yourself.',
    }),
    replaces: (division: string, replaced: number, added: number) => ({
      lead: `Saving replaces ${possessive(division)} ${count(replaced, 'playoff game', 'playoff games')} with this draft\'s ${added}.`,
      rest: ` None of them has been played.`,
      bullets: [`Adds ${count(added, 'game', 'games')} from this draft`, `Removes ${count(replaced, 'game still to play', 'games still to play')}`],
    }),
    held: (division: string, n: number, played: number, field: string) => ({
      lead: `Saving gives ${possessive(division)} ${count(n, 'playoff game still to play', 'playoff games still to play')} a new time and ${field.toLowerCase()}.`,
      rest: ` The ${played === 1 ? 'played game and its score stays' : `${played} played games and their scores stay`}.`,
    }),
    /** P4: a published division whose round robin is over — saving fills the teams, and "Playoffs are set" goes. */
    announces: (division: string) => `${possessive(division)} round robin is finished, so saving puts the teams in, and your staff and the teams\' followers are told the playoffs are set.`,
    /** …and a playoffs-only event, its seeds set by hand: a published division's teams are known the moment it saves. */
    announcesSeeded: (division: string) => `${division} is published, so saving tells your staff and the teams\' followers the playoffs are set.`,
  },
  cards: { rest: 'Most rest', earliest: 'Finishes earliest', finalRest: 'Most rest before the final', lightDays: 'Fewest games in a day' },
  /** Drafts left out because each did worse than one shown (not the same): the cards are the best it found. */
  noneBetter: 'No other draft it tried does better on any of these measures.',
  measures: {
    shortestRest: (w: string) => `Shortest rest ${w}`,
    restBeforeFinal: (w: string) => `Rest before the final ${w}`,
    lastEnds: (when: string) => `Last game ends ${when}`,
    final: (when: string, field: string) => (field ? `Final ${when} · ${field}` : `Final ${when}`),
    /** The one-draft line's final: "Final Sun 5:45 p.m. on Maple Field 1". */
    finalOn: (when: string, field: string) => (field ? `Final ${when} on ${field}` : `Final ${when}`),
    gamesInDay: (n: number) => `Up to ${n} games in a day for one team`,
  },
  /** A band of the chosen draft's games, named by its rounds. */
  band: (rounds: ReadonlyArray<readonly [string, number]>) => andLabel([...new Set(rounds.map(([l, n]) => bandWord(l, n)))]),
  noTimeYet: 'No time yet',
  save: 'Save this bracket',
  saveReplace: GENERATOR_WORDS.saveReplace,
  replace: {
    title: GENERATOR_WORDS.replace.title,
    /** Published, no team in a playoff game yet: the Playoffs page changes, nobody gets an alert. */
    publishedNoTeams: (division: string) => `${division} is published: its Playoffs page shows the new bracket as soon as you save. No team is in a playoff game yet, so nobody gets an alert.`,
    /** Published, the teams known: a re-placed game is told as a move; a dropped bracket game comes off without one. */
    publishedTeams: (division: string) => `${division} is published. Where two teams still meet, their followers are told the new time. A game this draft drops comes off the schedule without an alert.`,
    unpublished: GENERATOR_WORDS.replace.unpublished,
    back: GENERATOR_WORDS.replace.back,
    go: GENERATOR_WORDS.replace.go,
  },
  errors: {
    chooseDays: GENERATOR_WORDS.errors.chooseDays,
    twoTeams: 'It needs at least 2 teams.',
    notEnoughSlots: GENERATOR_WORDS.errors.notEnoughSlots,
    noDraft: 'No draft fits the rest between rounds. Add a day, widen the hours or shorten the rest.',
    finalField: (field: string) => `There\'s no free time on ${field} for the final after the games before it. Choose Any of these, add a day or widen the hours.`,
  },
} as const;


/** The one-step save's replies (the games route; shown in the generator's error band, the draft still on screen). */
export const DRAFT_SAVE_FAILED = {
  /** A game the draft replaces was scored, kept or removed since the draft was made. Nothing was written. */
  scheduleChanged: 'A game in this draft has changed since it was made. Nothing was saved. Generate the draft again.',
  /** Anything else. The save is one transaction, so nothing was written. */
  other: 'Something went wrong. Nothing was saved and the schedule is as it was. Try again.',
  /** The Playoff generator (mig 327): a playoff game was played or set aside since the draft was made, so the bracket
   *  keeps its shape. The window draws a held bracket itself; this is the race it can't see. */
  shapeHeld: 'A game in this bracket was played or cancelled since the draft was made, so the bracket keeps its shape. Nothing was saved. Generate the draft again.',
} as const;

/**
 * "Playoffs are set" — once per division, when a published division's playoff teams are all known (A69; P3 + P4,
 * owner 2026-10-12; /marketing 2026-10-12). The division as the Bracket view's heading names it ("U13 Boys playoffs").
 * Retires "the seeding is locked and the knockout stage is on" (a coin toss can still reseed) and "&".
 */
export const PLAYOFFS_SET_WORDS = {
  staffTitle: (division: string) => `🏆 ${division} playoffs are set`,
  staffBody: (tournament: string) => `${tournament} · every playoff team is known. See who plays who.`,
  fanTitle: (division: string) => `🏆 ${division} playoffs are set!`,
  fanBody: (tournament: string) => `${tournament} · See the seeding and who plays who`,
} as const;

/** Titles of the schedule page's message window when the server refuses a write (F71). */
export const SCHEDULE_REFUSAL_TITLE = {
  saveGame: 'Could not save game',
  cancelGame: 'Could not cancel game',
  /** Scheduling simplicity pass 4a: "Put it back" is the one word to undo a cancel (was "Could not reinstate game"). */
  reinstateGame: 'Could not put the game back',
  keepGame: 'Could not keep game',
  releaseGame: 'Could not release game',
  unpublish: 'Could not unpublish schedule',
  unpublishAll: 'Could not unpublish schedules',
} as const;

export const SCHEDULE_REFUSAL = {
  /** A game write refused with no usable reason, or a server error. */
  gameFallback: 'The game was not changed. Try again.',
  /** A division write (unpublish, close registration) refused with no usable reason, or a server error. */
  divisionFallback: 'Nothing was changed. Try again.',
  /** "Unpublish all" sends one request per division, so it can partly succeed — then "Nothing was changed" is
   *  false. The window lists the divisions still published above this. */
  partialFallback: 'Try again.',
  /** The server's bare permission refusal ("Forbidden"): this person's role cannot change the schedule. */
  noPermission: 'Your role cannot change the schedule. Ask an organizer who can.',
} as const;

/**
 * What a refused write says: the server's own reason when it has one, otherwise our words. A server error's text is
 * never shown (it can be a raw database message), and the bare tokens `Forbidden` / `Unauthorized` are not reasons.
 */
export function refusalReason(
  status: number,
  error: unknown,
  fallback: string = SCHEDULE_REFUSAL.gameFallback,
): string {
  const text = typeof error === 'string' ? error.trim() : '';
  if (status === 403 && (!text || text === 'Forbidden')) return SCHEDULE_REFUSAL.noPermission;
  if (status >= 500 || !text || text === 'Unauthorized' || text === 'Forbidden') return fallback;
  return text;
}

/** Read a refused reply's reason (the body may not be JSON). */
export async function readRefusal(res: Response, fallback?: string): Promise<string> {
  const body = await res.json().catch(() => ({})) as { error?: unknown };
  return refusalReason(res.status, body?.error, fallback);
}

/**
 * The Publish window's reminder sentence (F73) — shown ONLY when `willScheduleGameDayReminder` says the publish
 * will schedule it (lib/schedule-publish-rules.ts, the route's own conditions).
 */
export const GAME_DAY_REMINDER_SENTENCE =
  'Each accepted team with a contact email also gets a game-day reminder the evening before its first game. If that time has already passed when you publish, that team gets none.';

// ── THE GAME WINDOW (Stage 3 build, Part 3 — S2, A35, A36; /marketing 2026-10-09) ───────────────────────────────

/** The turnover line's ending, both sides of a tight pair (walk §294). */
const turnoverTail = (gap: number, editing: boolean) => ` — less than the ${gap}-minute turnover.${editing ? ' You can still save.' : ''}`;

export const GAME_WINDOW_WORDS = {
  noun: 'game',
  /** The window's place in what the view shows: '3 of 12', and at a desk '3 of 12 · Today · Fri, Oct 9'. */
  position: (i: number, n: number) => `${i} of ${n}`,
  positionWide: (position: string, scope: string) => (scope ? `${position} · ${scope}` : position),
  editGame: 'Edit game',
  addGame: 'Add game',
  cancel: 'Cancel',
  sections: {
    whenWhere: 'When and where', score: 'Score', bracket: 'In the bracket', roundRobin: 'In the round robin',
    whoSees: 'Who sees it', game: 'The game',
  },
  facts: { when: 'When', length: 'Length', where: 'Where', pool: 'Pool' },
  fields: {
    division: 'Division', stage: 'Stage', day: 'Day', start: 'Start', length: 'Length', away: 'Away', home: 'Home',
    awaySlot: 'Away slot', homeSlot: 'Home slot', notes: 'Notes', notesPlaceholder: 'Optional', choose: 'Choose…',
    seeds: 'Seeds', winners: 'Winner of…', losers: 'Loser of…', teams: 'Teams',
    /** A bracket with no name of its own, in Add game's pickers (Stage 9, A9: "Bracket 2 · Semifinal 1 winner"). */
    bracketN: (n: number) => `Bracket ${n}`,
  },
  noDate: 'No date yet',
  noPlace: 'No place yet',
  minutes: (n: number) => `${n} min`,
  /** The Length box's placeholder: what the game plays for when its own box is empty (A39's chain, said once). */
  inheritedLength: (by: 'division' | 'event', divisionName: string, n: number) =>
    by === 'division' ? `${possessive(divisionName)} ${n} min` : `The event's ${n} min`,
  score: {
    startsAt: (time: string) => `Starts at ${time}`,
    startedAt: (time: string) => `Started at ${time}`,
    notPlayed: 'Not played yet',
    notScored: 'Not scored yet',
  },
  doors: { enter: 'Enter the score', review: 'Review the score', edit: 'Edit the score', bracket: 'Edit the bracket' },
  undecided: 'Not decided yet',
  keep: 'Keep this game if you generate the round robin again',
  keepCaption: 'A new draft leaves a kept game where it is.',
  whoSees: {
    publishedAlerts: (division: string) => `${division} is published. Moving this game alerts both teams' followers, and a team linked to a Coaches Portal sees it on its own schedule.`,
    publishedNoAlerts: (division: string) => `${division} is published: a change shows on the public site and in the app straight away. Phone alerts to followers are on Tournament Plus, so on this plan nobody gets a notification.`,
    unpublished: (division: string) => `${division} isn't published, so only your staff can see this game. Nobody is told when it moves.`,
    /** A played game is never announced (`lib/schedule-change-classify.ts` drops it). */
    played: (division: string) => `${division} is published: this game and its result show on the public site and in the app. Changing a played game tells nobody.`,
    /** A cancelled game's move is not announced; putting it back is (the route records a reinstatement). */
    cancelledAlerts: (division: string) => `${division} is published. Putting it back alerts both teams' followers.`,
  },
  editingNote: {
    alerts: (division: string) => `${division} is published. Change when or where, and ✓ asks before it tells both teams.`,
    noAlerts: (division: string) => `${division} is published. Change when or where, and ✓ asks before the public schedule changes.`,
  },
  /** Scheduling simplicity pass 4a (owner 2026-12-10): one word per act — Cancel this game, Put it back, Delete this
   *  game (were Cancel game, Reinstate game, Delete game). Cancel and Put it back stay one press with the toast's Undo. */
  cancelGame: 'Cancel this game',
  reinstateGame: 'Put it back',
  deleteGame: 'Delete this game',
  /** The delete question (4a): door, title and button say one verb. Deleting tells nobody (read 2026-12-10: the
   *  delete branch of /api/admin/games queues no follower notice), so the window draws no who-is-told sentence. */
  deleteQuestion: {
    title: 'Delete this game?',
    titleWithLinked: 'Delete this game and reset the bracket spots it feeds?',
    button: 'Delete',
  },
  /** Tournament follow-up A2 (owner 2026-12-01, option C): the quiet line under Cancel this game / Delete this game on the one game
   *  whose going ends its division's round robin (`lastPoolGameLine`). The second half is "Who sees it"'s: nobody is
   *  told in an unpublished division or without alerts; a coin toss the cancel leaves owed holds the moment. */
  lastPoolGame: {
    lead: 'Last round-robin game still to play.',
    rest: (division: string, tell: 'none' | 'told' | 'toldAfterToss') =>
      ` Cancelling or deleting it puts ${possessive(division)} playoff teams in from the standings${
        tell === 'none' ? '' : `, and your staff and the teams' followers are told the playoffs are set${tell === 'toldAfterToss' ? ' once the coin toss is recorded' : ''}`}.`,
  },
  /** …and under Put it back, while a playoff game that cancel filled is still to play (Ask 3: the teams stay). */
  playoffTeamsPutIn: (division: string) =>
    `${possessive(division)} playoff teams were filled in when this game was cancelled. If you put it back, they're worked out again once it's scored.`,
  /** The quiet line under Venue: where a tournament venue came from (specimen 7). */
  venueSource: { library: "From the club's Venue library", tournament: 'Added in this tournament' },
  venueGroup: "This tournament's venues",
  /** The tournament's own refusal, red under the field (A37): "{Diamond 2} already has {the U11 final}, 4:00–5:15 p.m." */
  refusal: (field: string, other: string, range: string, noun: string) => ({
    // A range ending "p.m." already ends the sentence: one period, never two.
    lead: `${field} already has ${other}, ${range}${range.endsWith('.') ? '' : '.'}`,
    rest: ` Two games in this tournament can't share a ${noun}: change the time or the ${noun}.`,
  }),
  /** Two games whose TYPED places match: it saves, in the busy ink — a typed place isn't checked (A37). */
  typedOverlap: (field: string, other: string, range: string) => ({
    lead: `${field} also has ${other}, ${range}${range.endsWith('.') ? '' : '.'}`,
    rest: ' Both places are typed, so this isn’t refused: pick the venue to be sure.',
  }),
  /** Inside the turnover after the game before it: it saves, in the busy ink. `editing`: a form being changed says
   *  "You can still save."; a read view does not (walk §294 — "turnover", the generator's word, on every screen). */
  buffer: (field: string, other: string, until: string, gap: number, editing: boolean) => ({
    lead: `${field} has ${other} until ${until}`,
    rest: turnoverTail(gap, editing),
  }),
  /** …and the EARLIER game of a tight pair, told about the game after it (walk §294: it was told the later game's end,
   *  the wrong end of the gap). */
  bufferNext: (field: string, other: string, start: string, after: number, gap: number, editing: boolean) => ({
    lead: `${other} starts on ${field} at ${start}`,
    rest: `${after > 0 ? `, ${count(after, 'minute', 'minutes')} after this game ends` : ', right as this game ends'}${turnoverTail(gap, editing)}`,
  }),
  /** A playoff game named in another game's line ("the U11 final"). */
  playoffGame: (division: string, round: string) => `the ${division} ${round.toLowerCase()}`,
  vs: (away: string, home: string) => `${away} vs ${home}`,
  /** The save word while the red line under the field holds a value. */
  held: {
    refused: (noun: string) => `Not saved: that ${noun} is taken then`,
  },
  /** The published-game question (A36) — at ✓ in the window, before a drop or the phone's Move. */
  move: {
    title: 'Move a published game?',
    farBody: (away: string, home: string) => `Followers of ${away} and ${home} get one alert once you've made no changes for 10 minutes, and a team linked to a Coaches Portal sees the move on its own schedule. Undo it before then and nobody is told.`,
    nearBody: (away: string, home: string) => `This game starts within 6 hours, so followers of ${away} and ${home} are alerted in the next few minutes. If you undo it first, nobody is told; if the alert has gone, they're told it's back where it was.`,
    noAlertsBody: 'The new time shows on the public site and in the app straight away, and a team linked to a Coaches Portal sees it on its own schedule. Phone alerts are on Tournament Plus, so nobody gets a notification.',
    stay: "Don't move",
    go: 'Move it',
  },
  /**
   * A published game's cancel asks ONLY when it starts within 6 hours (owner 2026-12-11) — the alerts' urgent lane, where
   * the notice goes out in minutes and Undo may come too late. Any other cancel stays one press with Undo, because the
   * notice is held 10 minutes and an Undo inside that leaves nobody told (the toast says so: MOVE_WORDS.cancelledHeld).
   */
  cancelNear: {
    title: 'Cancel a game that starts soon?',
    body: (away: string, home: string) => `This game starts within 6 hours, so followers of ${away} and ${home} are told it's cancelled in the next few minutes. If you undo it first, nobody is told; if the notice has gone, they're told it's back on.`,
    stay: 'Keep the game',
    go: 'Cancel this game',
  },
} as const;

// ── MOVING A GAME (Stage 3 build, Part 4 — S4, A36; /marketing 2026-10-09) ────────────────────────────────────

export const MOVE_WORDS = {
  /** After every move, with Undo: "Moved to 5:30 p.m. · Diamond 3" — the day too when it changed. */
  moved: (when: string, where: string) => `Moved to ${[when, where].filter(Boolean).join(' · ')}`,
  /** After Undo (no action): "Put back at 5:00 p.m. · Diamond 4"; another day, "Put back on Sat, Oct 10, 5:00 p.m. …". */
  putBack: (when: string, where: string, otherDay: boolean) => `Put back ${otherDay ? 'on' : 'at'} ${[when, where].filter(Boolean).join(' · ')}`,
  /** Undo found the game somewhere else (moved again, or by someone else): it is left where it is. */
  movedSince: 'That game has moved since — nothing was put back.',
  /** A move the server refused (Stage 9, tab 6): the notice's error face, the server's own sentence after it. The game
   *  is already back where it was. */
  notMoved: (reason: string) => `Not moved: ${reason}`,
  cancelled: 'Game cancelled',
  /** A published game's cancel, not starting within 6 hours: the notice is held, so Undo inside the window tells nobody. */
  cancelledHeld: 'Game cancelled. Followers are told in about 10 minutes unless you undo.',
  /** The same cancel after the "starts soon" question was answered yes: the notice goes out in minutes. */
  cancelledSoon: 'Game cancelled. Followers are being told within minutes.',
  backOn: 'Game back on',
  undo: 'Undo',
  /** The timeline's red band under a refused drop: "Diamond 2 has the U11 final until 5:15 p.m. — can't drop here". */
  dropRefused: (field: string, other: string, until: string) => `${field} has ${other} until ${until} — can't drop here`,
  /** The phone's move sheet: its lime names who it tells (a published game on a plan with alerts). */
  move: 'Move',
  moveTells: 'Move · tells both teams',
  sheetCaption: (division: string, stage: string, when: string, where: string) =>
    [division, stage, when ? `now ${when}` : '', where].filter(Boolean).join(' · '),
} as const;

// ── THE RAIN DELAY (Stage 3 build, Part 6 — S5, A42; /marketing 2026-10-09) ───────────────────────────────────────

/** "an hour", "30 minutes", "2 hours", "1 hour 30 minutes" — the shift in a sentence. */
export function shiftWords(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const hours = h === 1 ? (m ? '1 hour' : 'an hour') : h > 1 ? `${h} hours` : '';
  return [hours, m ? count(m, 'minute', 'minutes') : ''].filter(Boolean).join(' ') || '0 minutes';
}

/** A rain-delay row's move: "4:00 → 5:00 p.m." — the first clock drops its a.m./p.m. only when both share it. */
export function rainDelayMove(from: string, to: string, nextDay: boolean): string {
  const a = formatTime(from);
  const b = formatTime(to);
  const suffix = (t: string) => t.match(/[ap]\.m\.$/)?.[0] ?? '';
  return RAIN_DELAY_WORDS.move(suffix(a) && suffix(a) === suffix(b) && !nextDay ? a.replace(/\s?[ap]\.m\.$/, '') : a, b, nextDay);
}

export const RAIN_DELAY_WORDS = {
  title: 'Rain delay',
  /** "Today · Fri, Oct 9 · 2 games still to play". */
  caption: (dayLabel: string, n: number) => `${dayLabel} · ${count(n, 'game', 'games')} still to play`,
  day: 'Day',
  dayChoice: (dayLabel: string, n: number) => `${dayLabel} · ${count(n, 'game', 'games')}`,
  division: 'Division',
  allDivisions: 'All divisions',
  field: (noun: string) => noun,
  allFields: (noun: string) => `All ${noun.toLowerCase()}s`,
  shift: 'Push the games later by',
  shiftChoice: (minutes: number) => (minutes === 60 ? '1 hour' : minutes % 60 === 0 ? `${minutes / 60} hours` : `${minutes} minutes`),
  anotherAmount: 'Another amount',
  minutes: 'Minutes',
  /** A row's move: "4:00 → 5:00 p.m." (the next day says so). */
  move: (from: string, to: string, nextDay: boolean) => `${from} → ${to}${nextDay ? ', the next day' : ''}`,
  cancelGame: 'Cancel game',
  cancelled: 'Cancelled',
  moveInstead: 'Move instead',
  // A pair out of order: the row's mark is the schedule's chip word, the callout the rule's own sentence
  // (`orderRefusalWords`, door 'rain-delay', Stage 9 tab 5).
  cancellingPlayoff: "You're cancelling a playoff game. Its place in the bracket needs settling by hand afterwards.",
  /** A2 (owner 2026-12-01): one of its cancels ends a division's round robin. The lime already says it tells the teams. */
  endsRoundRobin: (division: string) =>
    `This cancels ${possessive(division)} last round-robin game, so ${possessive(division)} playoff teams are put in from the standings.`,
  noGames: 'No games left to move.',
  noGamesBody: 'This moves or cancels the games still to play on a day. Once a day has games, come back for a rain delay or a day running behind.',
  noMatch: 'No games match these filters.',
  /** The lime: what it does, and who it tells when any of it is published. */
  apply: (moving: number, cancelling: number, tells: boolean) => {
    const parts = moving > 0 && cancelling > 0
      ? `Move ${count(moving, 'game', 'games')}, cancel ${cancelling}`
      : moving > 0 ? `Move ${count(moving, 'game', 'games')}` : `Cancel ${count(cancelling, 'game', 'games')}`;
    return `${parts}${tells ? ' · tells their teams' : ''}`;
  },
  /** After the announcement step: the notice, with Undo. */
  done: (moved: number, cancelled: number, minutes: number) => (moved > 0 && cancelled > 0
    ? `${count(moved, 'game', 'games')} moved, ${cancelled} cancelled`
    : moved > 0 ? `${count(moved, 'game', 'games')} moved ${shiftWords(minutes)} later` : `${count(cancelled, 'game', 'games')} cancelled`),
  undone: 'The day is back as it was',
  /** Undo after the organizer posted a message (found by /marketing, not in the drawing): it asks first. */
  undoAsk: {
    title: 'Put the games back?',
    body: "Your message about the delay stays posted. Post a correction so teams aren't left with the old news.",
    keep: 'Keep the delay',
    go: 'Put them back',
  },
  /** The announcement step (kept). */
  announce: {
    lead: (moved: number, cancelled: number) => `${[moved ? `${count(moved, 'game', 'games')} moved` : '', cancelled ? `${cancelled} cancelled` : ''].filter(Boolean).join(' · ')}. Now let people know.`,
    title: 'Message title',
    body: 'Message',
    notify: (fans: boolean) => (fans ? 'Send a notification to opted-in fans and your staff and coaches' : 'Send a notification to your staff and coaches'),
    notifyHint: (fans: boolean) => (fans
      ? 'Pushes to fans following the tournament and to your coaches, and pins to the public schedule.'
      : 'Pushes to your staff and portal coaches, and pins to the public schedule. Fan push is on Tournament Plus.'),
    skip: 'Skip',
    post: (notify: boolean) => (notify ? 'Post & notify' : 'Post to schedule'),
    posting: 'Posting…',
    draftTitle: 'Schedule update',
  },
} as const;

/** A bracket slot's words in the admin — the ONE slot wording (owner 2026-07-17: "Semifinal 1 winner"), with a seed
 *  read as "Seed 1" (the stored "Seed #1" is the standings' key and never changes). */
export function slotWords(placeholder: string | null | undefined): string {
  const p = (placeholder ?? '').trim();
  if (!p) return '';
  // Only a slot that is exactly "Seed #N" reads "Seed N"; anything else keeps its own words.
  const slot = parseStandingsSlot(p);
  return slot?.kind === 'seed' && p === `Seed #${slot.place}` ? `Seed ${slot.place}` : fanSlotLabel(p);
}

/** A side of a game in words: the team's name once it is known, else the slot it waits on, else "TBD". */
export const teamOrSlotWords = (name: string | null | undefined, placeholder: string | null | undefined) =>
  name?.trim() || slotWords(placeholder) || 'TBD';

// ── THE BRACKET (Stage 3 build, Part 7 — S6, A38; /marketing 2026-10-09) ─────────────────────────────────────────

/** The Bracket view's words. The champion's sentence is the finished board's (`FINISH_WORDS.caption`), never a copy. */
/** A bracket game's day and time: "Fri 2:00 p.m." (the card's when line; a phone band row's lead). */
export function bracketWhen(date?: string | null, time?: string | null): string {
  const day = date ? formatShortWeekdayDate(date).split(',')[0] : '';
  return [day, time ? formatTime(time) : ''].filter(Boolean).join(' ');
}

export const BRACKET_WORDS = {
  /** The bracket editor's game-order banner (Stage 9, tab 4, A3): only a problem this edit makes holds Save. */
  fixToSave: 'Fix this to save',
  alreadySaved: 'Already saved this way · you can still save',
  toFixCount: (n: number) => `${n} to fix`,
  /** "Single elimination · the top 4 of the round robin" (a playoffs-only event: "Single elimination · 4 teams"). */
  caption: (format: string, qualifying: number, fromRoundRobin: boolean) =>
    qualifying > 0 ? `${format} · ${fromRoundRobin ? `the top ${qualifying} of the round robin` : count(qualifying, 'team', 'teams')}` : format,
  champion: 'Champion',
  /** The champion's card before the final is decided; "Riverdale Rapids or Cedar Hollow Cyclones" once both are known. */
  championWaiting: 'Decided by the final',
  championEither: (a: string, b: string) => `${a} or ${b}`,
  /** A phone's round band: "2 of 2 played". */
  played: (played: number, of: number) => `${played} of ${of} played`,
  showDiagram: 'Show as diagram',
  showList: 'Show as list',
  /** A Filter or Search lists the bracket's matching games instead of drawing it, and the head line says so after the
   *  format: "Single elimination · 8 teams · the 6 games that match, listed by round" (owner 2026-10-19). */
  focusNote: (n: number) => `${n === 1 ? 'the one game that matches' : `the ${n} games that match`}, listed by round`,
  /** A division in the Playoffs stage with no bracket games yet. */
  emptyTitle: 'No playoff bracket yet',
  emptyBody: 'A bracket is rounds of games wired together: each game feeds its winner (or loser) into the next. Build one here, and the rounds and matchups link up for you.',
  winnerAdvances: 'Winner advances',
  loserDrops: 'Loser drops down',
  winnersBracket: 'Winners bracket',
  losersBracket: 'Losers bracket',
  /** A card's name for assistive tech: "Semifinal 1, Riverdale Rapids against Silver Creek Sharks. Open the game." */
  cardLabel: (round: string, first: string, second: string) => `${round}, ${first} against ${second}. Open the game.`,
} as const;

// ── THE COIN TOSS (Stage 3 build, Part 7 — S7, A43; /marketing 2026-10-09) ──────────────────────────────────────

/** "seeds 2 and 3" / "2nd and 3rd in Pool A" — the places a toss decides. */
const tossPlaces = (places: readonly number[], pool: string | null) =>
  pool ? `${joinWithAnd(places.map(ordinal))} in ${pool}` : `seeds ${joinWithAnd(places.map(String))}`;

export const COIN_TOSS_WORDS = {
  /** The note on the bracket and at the top of Results' Needs you: "A coin toss decides seeds 2 and 3". */
  title: (places: readonly number[], pool: string | null) => `A coin toss decides ${tossPlaces(places, pool)}`,
  /** "{A} and {B} are still tied after every other tie-breaker. Semifinal 2 waits for it." */
  body: (teams: readonly string[], waiting: readonly string[]) => [
    `${joinWithAnd(teams)} are still tied after every other tie-breaker.`,
    waiting.length === 0 ? '' : `${joinWithAnd(waiting)} ${waiting.length === 1 ? 'waits' : 'wait'} for it.`,
  ].filter(Boolean).join(' '),
  /** A division's own note names it when the screen shows more than one division (Results, the dashboard). */
  inDivision: (division: string, title: string) => `${division} · ${title.charAt(0).toLowerCase()}${title.slice(1)}`,
  record: 'Record the toss',
  /** A waiting game's when line ends with it: "Fri 12:00 p.m. · Diamond 2 · Semifinal 2 · waits for the toss". */
  waits: 'waits for the toss',
  /** The recorder's record head: "Coin toss · U11", "For seeds 2 and 3". */
  sheetTitle: (division: string) => `Coin toss · ${division}`,
  sheetFor: (places: readonly number[], pool: string | null) => `For ${tossPlaces(places, pool)}`,
  tapWinner: 'Tap the team that won the toss.',
  tapOrder: 'Tap the teams in finishing order.',
  /** A team's place in the order the organizer tapped ("Seed 2" / "2nd in Pool A"). */
  placeOf: (place: number, pool: string | null) => (pool ? `${ordinal(place)} in ${pool}` : `Seed ${place}`),
  startAgain: 'Start again',
  save: 'Save the result',
  saving: 'Saving…',
  failed: "The toss wasn't saved. Try again.",
  /** The notice once it is saved. */
  saved: (division: string) => `Coin toss saved · ${division} is reseeded`,
  /** The view pill's count, for assistive tech. */
  pending: (n: number) => (n === 1 ? '1 coin toss to record' : `${n} coin tosses to record`),
} as const;

// ── PUBLISHING (Stage 3 build, Part 7 — S8, A46; /marketing 2026-10-09) ─────────────────────────────────────────

export const PUBLISH_WORDS = {
  /** The note on the day while a division with games is unpublished. */
  noteTitle: "Teams and families can't see these games yet",
  noteBody: (divisions: readonly string[]) =>
    `${joinWithAnd(divisions)} ${divisions.length === 1 ? "isn't" : "aren't"} published.`,
  noteAction: 'Publish…',
  title: 'Publish the schedule',
  /** "Riverdale Summer Classic · 2 divisions not published". */
  caption: (event: string, unpublished: number) => `${event} · ${count(unpublished, 'division', 'divisions')} not published`,
  divisions: 'Divisions',
  games: (n: number) => count(n, 'game', 'games'),
  registrationOpen: 'Registration is open — publishing closes it',
  registrationClosed: 'Registration is closed',
  whoSees: 'Who sees them',
  seesPublic: "The public site and the app show these games with the teams' names.",
  seesCoaches: (event: string) => `Each team linked to a Coaches Portal gets its games on its own schedule, marked "From ${event}".`,
  /** What a later move does — Tournament Plus alerts followers; every plan's linked schedules follow. */
  seesMoves: (alerts: boolean) => (alerts
    ? "After this, moving a game alerts its teams' followers and updates those schedules."
    : 'After this, a moved game updates those schedules. Phone alerts to followers are on Tournament Plus.'),
  email: 'Email the teams',
  emailBox: (teams: number) => `Email the ${count(teams, 'accepted team', 'accepted teams')} that the schedule is live`,
  /** The Tournament plan's one plain lock line in place of the box (PlanLockLine adds the plan: "… · Tournament Plus"). */
  emailLocked: 'Emails to teams when you publish',
  /** "Publish 2 divisions" / "Publish U11". */
  go: (names: readonly string[]) => (names.length === 1 ? `Publish ${names[0]}` : `Publish ${count(names.length, 'division', 'divisions')}`),
  goNone: 'Choose a division to publish',
  publishing: 'Publishing…',
  /** The notice after it: "Published U11 and U13 · emailed 8 teams". */
  done: (names: readonly string[], emailed: number) =>
    [`Published ${joinWithAnd(names)}`, emailed > 0 ? `emailed ${count(emailed, 'team', 'teams')}` : ''].filter(Boolean).join(' · '),
  failed: "The schedule wasn't published. Nothing was changed.",
} as const;
