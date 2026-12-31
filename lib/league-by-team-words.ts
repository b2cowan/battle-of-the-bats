/**
 * league-by-team-words.ts — THE WORDS OF A HOUSE LEAGUE DIVISION, TEAM BY TEAM (Scheduling, end to end, Stage 2; drawing
 * https://claude.ai/artifact/8q2vYaR84QfJv858Mc3TJC, asks S2·1 to S2·9 ruled 2026-11-27). The By team view, the four
 * figures under the toolbar, Who plays whom, the Open game slots window, Schedule health's line that points here, and the
 * season Overview's Schedules section. Every sentence is the drawing's placeholder until /marketing reads it.
 *
 * The clock is "8:00 a.m." everywhere a customer reads a time, headings included (AGENCY_RULES "one spelling"), which is
 * why the start times sit under one "Games starting at" heading instead of being column headings of their own in capitals.
 *
 * ⚖ ONE LIST OF COLUMNS (`byTeamColumns`): the computer's table, the phone's rows and the Excel sheet all read it, so a
 * column is added, dropped or reordered in one place.
 */
import { formatTime, pluralize } from './utils.ts';
import { dayAndClockWords } from './calendar-recipe.ts';
import { CHANGES_TO_SEND_WORDS, SCHEDULE_PUBLISH_WORDS } from './league-schedule-words.ts';
import type { LeagueDivisionFacts, LeagueTeamFacts, TeamNextGame } from './league-team-facts.ts';

const range = (min: number, max: number) => (min === max ? String(min) : `${min} to ${max}`);
/** The middle band past three start times (S2·1): a column heading on screen, "Games in between" on the sheet. */
const BETWEEN = 'In between';

export const BY_TEAM_WORDS = {
  view: 'By team',
  /** The olive View pill's label (four views, ruling 1), as the club schedule page's pill reads. */
  viewPill: 'View',
  /** The Team filter at rest. */
  teamFilterAll: 'All teams',

  figures: {
    /** The band's and the phone rows' name for a screen reader (never shown). */
    label: (division: string) => `${division} schedule figures`,
    games: 'Games',
    played: 'Played',
    eachTeam: 'Each team',
    openSlots: 'Open game slots',
    practices: 'Practices',
    ofN: (n: number, m: number) => `${n} of ${m}`,
    range,
    aWeek: (min: number, max: number) => `${range(min, max)} a week`,
    noPractices: 'None yet',
  },

  table: {
    label: (division: string) => `${division}, team by team`,
    team: 'Team',
    games: 'Games',
    played: 'Played',
    postponed: 'Postponed',
    home: 'Home',
    away: 'Away',
    opponents: 'Opponents',
    byes: 'Byes',
    startingAt: 'Games starting at',
    /** A start column: its time, or its band past three start times (S2·1). */
    start: (time: string) => formatTime(time),
    earliest: 'Earliest',
    between: BETWEEN,
    latest: 'Latest',
    practices: 'Practices',
    next: 'Next game',
    against: 'Against',
    open: 'Open',
    vs: (team: string) => `vs ${team}`,
    at: (team: string) => `at ${team}`,
    of: (met: number, of: number) => `${met} of ${of}`,
    none: '—',
  },

  whoPlaysWhom: 'Who plays whom',
  timesTheyMeet: 'Times they meet',

  empty: {
    title: (division: string) => `${division} has no games yet`,
    body: 'Once there are games, each team’s home and away games, opponents and practices show here.',
  },

  /** The window's eyebrow names the division, so its lead does not. A postponed game "needs a new date", as the page's
   *  own fold says (league-season-calendar.ts `needsDate`); the column is "Where", as every league window heads it. */
  slots: {
    title: 'Open game slots',
    lead: 'Game time from now on with no game on it.',
    date: 'Date',
    time: 'Time',
    place: 'Where',
    waiting: (match: string) => `${match} needs a new date.`,
    waitingMany: (n: number) => `${pluralize(n, 'game')} ${n === 1 ? 'needs' : 'need'} a new date.`,
    close: 'Close',
  },

  /** Schedule health's line where its Team detail fold was (S2·3). */
  health: {
    line: 'Each team’s games, opponents and practices are on By team.',
    door: 'Open By team',
  },

  /** The Excel file's second sheet (S2·4). A sheet has no heading over its columns, so each start column says it:
   *  "Games at 6:00 p.m.", or "Earliest games", "Games in between" ("In between games" reads as the gap between them),
   *  "Latest games". */
  sheet: 'By team',
  sheetStart: (label: string, isTime: boolean) =>
    (isTime ? `Games at ${label}` : label === BETWEEN ? 'Games in between' : `${label} games`),

  /** The season Overview's section (ruling 9, S2·5, S2·8). Draft and Changes to send are the Schedule tab's own words. */
  overview: {
    // "Division schedules", so it never reads as the club's own Schedules place (Club seats Stage 5, name 2).
    title: 'Division schedules',
    division: 'Division',
    teams: 'Teams',
    gameTime: 'Game time',
    games: 'Games',
    practices: 'Practices',
    schedule: 'Schedule',
    familiesTold: 'Families told',
    changesToSend: CHANGES_TO_SEND_WORDS.title,
    open: 'Open',
    draft: SCHEDULE_PUBLISH_WORDS.tagDraft,
    published: (day: string) => `Published ${day}`,
    noTime: 'None yet',
    noTimePhone: 'No game time yet',
    told: (reached: number, families: number) => `${reached} of ${families}`,
    changes: (n: number) => `${pluralize(n, 'change')} to send`,
    gamesCount: (n: number) => pluralize(n, 'game'),
    teamsCount: (n: number) => pluralize(n, 'team'),
    none: '—',
    loadFailed: 'We couldn’t load the schedules.',
  },
} as const;

/** "Tue, Jun 1, 6:00 p.m." on the club's clock: a team's next game. */
export const nextGameWhen = dayAndClockWords;

/** "vs Mets" at home, "at Twins" away. */
export function againstWords(next: TeamNextGame, teamName: (id: string) => string): string {
  return (next.atHome ? BY_TEAM_WORDS.table.vs : BY_TEAM_WORDS.table.at)(teamName(next.opponentId));
}

/** The division's start columns, said: each time, or the three bands past three start times (S2·1). */
export function startColumnLabels(facts: Pick<LeagueDivisionFacts, 'startColumns'>): string[] {
  const T = BY_TEAM_WORDS.table;
  return facts.startColumns.kind === 'times' ? facts.startColumns.times.map(T.start) : [T.earliest, T.between, T.latest];
}

/** One column of By team. */
export interface ByTeamColumn {
  key: string;
  label: string;
  /** The Excel sheet's heading (a start column says what it counts there, having no group heading). */
  sheetLabel: string;
  /** A figure: right-aligned, tabular. */
  num: boolean;
  /** A start column, under the one "Games starting at" heading on screen. */
  start?: boolean;
  /** Said on the phone row's own line, not in its figures. */
  line?: boolean;
  /** 0 or empty reads as a dash on screen. */
  dash?: boolean;
  value: (t: LeagueTeamFacts) => string | number;
  off?: (t: LeagueTeamFacts) => boolean;
}

/** By team's columns, in order (S2·1, S2·2, and Byes): the ones that only join while they say something are left out until then. */
export function byTeamColumns(facts: LeagueDivisionFacts, teamName: (id: string) => string): ByTeamColumn[] {
  const T = BY_TEAM_WORDS.table;
  const isTime = facts.startColumns.kind === 'times';
  const col = (c: Omit<ByTeamColumn, 'sheetLabel'> & { sheetLabel?: string }): ByTeamColumn => ({ ...c, sheetLabel: c.sheetLabel ?? c.label });
  return [
    col({ key: 'games', label: T.games, num: true, value: t => t.games, off: t => t.off.games }),
    ...(facts.anyPlayed ? [col({ key: 'played', label: T.played, num: true, value: t => t.played })] : []),
    ...(facts.anyPostponed ? [col({ key: 'postponed', label: T.postponed, num: true, dash: true, value: t => t.postponed, off: t => t.postponed > 0 })] : []),
    col({ key: 'home', label: T.home, num: true, value: t => t.home, off: t => t.off.homeAway }),
    col({ key: 'away', label: T.away, num: true, value: t => t.away, off: t => t.off.homeAway }),
    col({ key: 'opponents', label: T.opponents, num: true, value: t => T.of(t.opponents.met, t.opponents.of), off: t => t.off.opponents }),
    // Byes (the owner, 2026-11-27): only while a team has one; amber on the team with byes two weeks running, Schedule
    // health's own warning.
    ...(facts.anyByes ? [col({ key: 'byes', label: T.byes, num: true, dash: true, value: t => t.byes, off: t => t.off.byes })] : []),
    ...startColumnLabels(facts).map((label, i) => col({
      key: `start${i}`, label, sheetLabel: BY_TEAM_WORDS.sheetStart(label, isTime), num: true, start: true, dash: true, value: t => t.starts[i],
    })),
    ...(facts.anyPractices ? [col({ key: 'practices', label: T.practices, num: true, value: t => t.practices, off: t => t.off.practices })] : []),
    ...(facts.anyAhead ? [
      col({ key: 'next', label: T.next, num: false, line: true, dash: true, value: t => (t.next ? nextGameWhen(t.next.startsAt) : '') }),
      col({ key: 'against', label: T.against, num: false, line: true, dash: true, value: t => (t.next ? againstWords(t.next, teamName) : '') }),
    ] : []),
  ];
}

/** The Excel file's By team sheet (S2·4): the view's columns, the same figures, one row a team. */
export function byTeamSheet(facts: LeagueDivisionFacts, teamName: (id: string) => string): {
  name: string; headers: string[]; rows: (string | number)[][];
} {
  const columns = byTeamColumns(facts, teamName);
  return {
    name: BY_TEAM_WORDS.sheet,
    headers: [BY_TEAM_WORDS.table.team, ...columns.map(c => c.sheetLabel)],
    rows: facts.teams.map(t => [t.name, ...columns.map(c => c.value(t))]),
  };
}
