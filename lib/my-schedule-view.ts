/**
 * lib/my-schedule-view.ts — WHAT ONE PERSON'S SCHEDULE SAYS (One app R1, Session 3; drawing ONE_APP_R1_SCHEDULE_DRAWING.html,
 * all eight asks ruled 2026-12-18). The row's shape and its words, pure, so the screen, Today and the tests read one copy.
 * What goes ON the list is decided by lib/my-schedule.ts (server).
 */
import { addCalendarDays, formatShortWeekdayDate, utcToZonedInputs } from './timezone';
import { formatTime, joinWithAnd, pluralize } from './utils';
import { DEFAULT_GAME_DURATION_MINUTES } from './game-status';

/** What a row is: a team's game, practice or other event; a club's own event; a tournament day its staff run. */
export type ScheduleRowKind = 'game' | 'practice' | 'event' | 'club' | 'tournament_day';
/** Where a row comes from, for Today's card and the count it is tapped under. */
export type ScheduleSource = 'team' | 'followed' | 'club' | 'tournament';

export interface ScheduleRow {
  key: string;
  /** The club-local day (YYYY-MM-DD) the row falls on. */
  day: string;
  /** When it starts, as an instant; null when the day is set and the time is not ("To be set"). */
  startsAt: string | null;
  endsAt: string | null;
  /** All day: a club event with no time, a tournament day. */
  allDay?: boolean;
  kind: ScheduleRowKind;
  source: ScheduleSource;
  /** The pick it counts under (a team, a club, a followed team): `ScheduleGroup.id`. */
  group: string;
  /** The other picks the same thing belongs to: a club event listed for two of a person's teams, or for their team and their
   *  club, is one row under each (ruling 9, 2026-12-18). */
  also?: string[];
  /** Whose it is, said in the title only when more than one thing is on the list ("Hawks U14 vs Storm"). Null on a club's or
   *  a tournament's own row, whose name is already the title. */
  who: string | null;
  /** "vs Cedar Valley Storm", "Practice", "Awards night", the tournament's name. */
  what: string;
  place: string | null;
  /** Struck through and never hidden (cancelled); said in words (postponed, moved); in red (live). */
  state: 'cancelled' | 'postponed' | 'moved' | 'live' | null;
  /** A live game's running score, from the row's team's side. */
  score?: { mine: number | null; theirs: number | null } | null;
  /** A finished game, from the row's team's side: a followed team's, a free coach's tournament game, a club coach's own game
   *  (its saved result: End game, or the organizer's on a tournament game; 3F call, 2026-12-18). */
  result?: { outcome: 'win' | 'loss' | 'tie'; mine: number; theirs: number } | null;
  /** A tournament game and the side it is read from (`<game id>:home` or `:away`). A coach's own copy of a game and a followed
   *  team's copy of the same side are ONE row (3F, 2026-12-18; `mergeShared`). Absent on everything else. */
  game?: string;
  /** A coach's own event, for a coach who can mark attendance: as staff and families marked it. */
  attendance?: { in: number; out: number; maybe: number; total: number } | null;
  /** A tournament day: its games, how many are over, and the next one still to start. */
  tournamentDay?: { games: number; finished: number; nextStart: string | null; venues: string[] } | null;
  /** The one named door (the team's schedule, the game's page, the event). */
  door: { label: string; href: string };
}

export interface ScheduleGroup {
  id: string;
  name: string;
  /** The drawer's three groups (a family's children join first in Release 2). */
  section: 'teams' | 'clubs' | 'following';
}

export interface SchedulePayload {
  from: string;
  to: string;
  /** The club-local day the server read "today" as. */
  today: string;
  rows: ScheduleRow[];
  groups: ScheduleGroup[];
}

export const SCHEDULE_WORDS = {
  title: 'Schedule',
  everything: 'Everything',
  pickTitle: 'Show',
  sections: { teams: 'Your teams', clubs: 'Your clubs', following: 'Following' } as const,
  earlier: 'Show earlier',
  later: 'Show later',
  now: 'Now',
  today: 'Today',
  allDay: 'All day',
  toBeSet: 'To be set',
  emptyTitle: 'Nothing on your schedule',
  emptyBody: 'Games and events for your teams, and the teams you follow, show here.',
  findTeam: 'Find a team',
  nothingAhead: 'Nothing ahead.',
  failed: 'Your schedule didn’t load.',
  moreFailed: 'Those days didn’t load.',
  retry: 'Try again',
  state: { cancelled: 'Cancelled', postponed: 'Postponed', moved: 'Moved', live: 'Live' } as const,
  outcome: { win: 'Win', loss: 'Loss', tie: 'Tie' } as const,
  sheet: { where: 'Where', attendance: 'Attendance', games: 'Games', status: 'Status', result: 'Result' },
} as const;

/** The days one window reaches (ruling 4: four weeks at a time). */
export const SCHEDULE_WINDOW_DAYS = 28;
/** How many days the API will read in one request: a window, with room for a month's odd edge. */
export const SCHEDULE_MAX_SPAN_DAYS = 35;

/** One of each, by `key`, keeping the first. */
export function uniqueBy<T>(items: readonly T[], key: (item: T) => string): T[] {
  const seen = new Set<string>();
  return items.filter(item => {
    const k = key(item);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/** The row's title: with more than one thing on the list, whose it is leads ("Hawks U14 vs Storm", "Hawks U14 practice"). */
export function rowTitle(r: Pick<ScheduleRow, 'who' | 'what' | 'kind'>, showWho: boolean): string {
  if (!showWho || !r.who) return r.what;
  if (r.kind === 'practice' && r.what === 'Practice') return `${r.who} practice`;
  if (/^(vs|at) /.test(r.what)) return `${r.who} ${r.what}`;
  return `${r.who}, ${r.what}`;
}

/** The time column: the clock in the club's zone, "All day", or "To be set". */
export function rowTime(r: Pick<ScheduleRow, 'startsAt' | 'allDay'>): string {
  if (r.allDay) return SCHEDULE_WORDS.allDay;
  if (!r.startsAt) return SCHEDULE_WORDS.toBeSet;
  const { time } = utcToZonedInputs(r.startsAt);
  return time ? formatTime(time) : SCHEDULE_WORDS.toBeSet;
}

/** The day band: "Today · Thu, May 20", else "Sat, May 22". */
export function dayBand(day: string, today: string): string {
  const words = formatShortWeekdayDate(day);
  // dot-join-ok: the ruled day band ("Today · Thu, May 20", Session 3), a heading of two items.
  return day === today ? `${SCHEDULE_WORDS.today} · ${words}` : words;
}

/** The row's count: "9 of 14 in" once anyone has an answer, nothing before (3F ask 1 = A, 2026-12-18: a count that reads
 *  "Not marked" on every row says nothing, and nags on games weeks gone). The sheet still says it in full (`attendanceLine`). */
export function attendanceCount(a: ScheduleRow['attendance']): string | undefined {
  if (!a || a.in + a.out + a.maybe === 0) return undefined;
  return `${a.in} of ${a.total} in`;
}

/** The sheet's line: "9 in, 3 out, 2 not marked" (never "hasn't answered" while families are off — ask 9's word). */
export function attendanceLine(a: NonNullable<ScheduleRow['attendance']>): string {
  const parts = [`${a.in} in`, `${a.out} out`];
  if (a.maybe > 0) parts.push(`${a.maybe} maybe`);
  parts.push(`${Math.max(0, a.total - a.in - a.out - a.maybe)} not marked`);
  return parts.join(', ');
}

/** A tournament day's second line: "14 games at Lions Park". */
export function tournamentDayLine(d: NonNullable<ScheduleRow['tournamentDay']>): string {
  const games = pluralize(d.games, 'game');
  if (d.venues.length === 0) return games;
  if (d.venues.length === 1) return `${games} at ${d.venues[0]}`;
  return `${games} at ${d.venues[0]} and ${pluralize(d.venues.length - 1, 'other place')}`;
}

/** The state's word at the row's end, with the score where there is one ("Live 4–2", "Win 4–2"). */
export function rowStateWords(r: Pick<ScheduleRow, 'state' | 'score' | 'result'>): string | null {
  if (r.result) return `${SCHEDULE_WORDS.outcome[r.result.outcome]} ${r.result.mine}–${r.result.theirs}`;
  if (r.state === 'live') {
    const s = r.score;
    return s && s.mine != null && s.theirs != null ? `${SCHEDULE_WORDS.state.live} ${s.mine}–${s.theirs}` : SCHEDULE_WORDS.state.live;
  }
  return r.state ? SCHEDULE_WORDS.state[r.state] : null;
}

/** Does the row show under this pick? Its own, or any other it belongs to. */
export const inGroup = (r: Pick<ScheduleRow, 'group' | 'also'>, group: string): boolean =>
  r.group === group || !!r.also?.includes(group);

/** Each pick with how many rows it has on what is loaded (the drawer's count at the row's end). A row under two picks counts
 *  under both, so the picks can add up to more than Everything (ruling 9's one cost, accepted). */
export function groupCounts(rows: readonly ScheduleRow[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const r of rows) for (const g of [r.group, ...(r.also ?? [])]) out.set(g, (out.get(g) ?? 0) + 1);
  return out;
}

/**
 * ONE ROW PER THING (ruling 9, 2026-12-18, drawing tab "An event on two teams"): rows with one key are one thing read under
 * several picks — a club event listed for two of a coach's teams, or for their team and their club. They become one row that
 * names every team ("Hawks U14 and Hawks U11") and shows under each pick. The first row read keeps its door and its place.
 *
 * A tournament game the person coaches AND follows the same side of is one row too (3F, 2026-12-18): the two copies share
 * `game`. The coach's copy is kept (their team's name, home or away, attendance, the team schedule's door) and shows under
 * the followed pick as well. The followed copy adds no name (it is the same team under its tournament name) and fills the
 * state only where the coach's copy says nothing yet. Following the OTHER side is another `game`, so it stays its own row.
 */
export function mergeShared(rows: readonly ScheduleRow[]): ScheduleRow[] {
  const byKey = new Map<string, { row: ScheduleRow; names: string[] }>();
  // A followed copy never wins over the person's own: it is read after them, whatever order the parts came in.
  const ordered = [...rows.filter(r => r.source !== 'followed'), ...rows.filter(r => r.source === 'followed')];
  for (const r of ordered) {
    const id = r.game ?? r.key;
    const had = byKey.get(id);
    if (!had) {
      byKey.set(id, { row: { ...r }, names: r.who ? [r.who] : [] });
      continue;
    }
    // Every pick the other copy shows under, its own and any it was already joined to (the screen joins two windows again).
    for (const g of [r.group, ...(r.also ?? [])]) if (!inGroup(had.row, g)) had.row.also = [...(had.row.also ?? []), g];
    if (r.source === 'followed' && r.game) {
      if (!had.row.state && !had.row.result) Object.assign(had.row, { state: r.state, score: r.score ?? null, result: r.result ?? null });
      continue;
    }
    if (r.who && !had.names.includes(r.who)) had.names.push(r.who);
  }
  return [...byKey.values()].map(({ row, names }) => (names.length > 1 ? { ...row, who: joinWithAnd(names) } : row));
}

/** The rows in day order and, within a day, all-day first, then by time; a time to be set last. */
export function sortRows(rows: readonly ScheduleRow[]): ScheduleRow[] {
  const at = (r: ScheduleRow) => (r.allDay ? 0 : r.startsAt ? Date.parse(r.startsAt) : Number.MAX_SAFE_INTEGER);
  return [...rows].sort((a, b) => a.day.localeCompare(b.day) || at(a) - at(b) || a.key.localeCompare(b.key));
}

/** The next window after one ending `to`, or before one starting `from` (ruling 4: four weeks at a time). */
export function laterWindow(to: string): { from: string; to: string } {
  const from = addCalendarDays(to, 1);
  return { from, to: addCalendarDays(from, SCHEDULE_WINDOW_DAYS - 1) };
}
export function earlierWindow(from: string): { from: string; to: string } {
  const to = addCalendarDays(from, -1);
  return { from: addCalendarDays(to, -(SCHEDULE_WINDOW_DAYS - 1)), to };
}

/**
 * THE EMPTY LIST POINTS AT THE NEAREST THING (owner 2026-12-18, after the S3 walk): a bare "Nothing on these days." never said
 * which days, and Show later could be tapped forever on a followed team with no games left. So an empty list asks once for the
 * nearest day with something on it before the loaded days and after them, per pick, looking a year either way.
 */
export interface ScheduleNearest {
  /** The loaded days this answer is for (the list reads it only while they still match). */
  from: string;
  to: string;
  /** Per pick id, and `NEAREST_ALL` for Everything: the last day before `from` and the first day after `to` with a row. */
  before: Record<string, string>;
  after: Record<string, string>;
}
/** How far the nearest-day read looks, either way. */
export const SCHEDULE_NEAR_DAYS = 365;
/** Everything's key in a `ScheduleNearest` (the pill's own id for it). */
export const NEAREST_ALL = 'all';

/** The nearest day per pick in rows read outside the loaded days: `last` for the side before, `first` for the side after. A row
 *  that is called off or put off is not something on (it would point at a slot that is not happening). */
export function nearestDays(rows: readonly ScheduleRow[], side: 'first' | 'last'): Record<string, string> {
  const out: Record<string, string> = {};
  const better = (a: string, b: string | undefined) => b === undefined || (side === 'first' ? a < b : a > b);
  for (const r of rows) {
    if (r.state === 'cancelled' || r.state === 'postponed') continue;
    for (const g of [NEAREST_ALL, r.group, ...(r.also ?? [])]) if (better(r.day, out[g])) out[g] = r.day;
  }
  return out;
}

/** A day the empty list points at: "Sun, Dec 13", with its year when it is not this year's ("Sat, Jan 9, 2027"). */
export function nearDay(day: string, today: string): string {
  const words = formatShortWeekdayDate(day);
  return day.slice(0, 4) === today.slice(0, 4) ? words : `${words}, ${day.slice(0, 4)}`;
}

/**
 * The empty list's two lines. The first names the days ("No games from Fri, Dec 18 to Thu, Jan 14." for a pick that shows games
 * only, a followed team's public page; "Nothing from …" otherwise). The second, once the nearest days are known, points at the
 * next thing, or says there is nothing ahead and when the last one was. Null while they are not known.
 */
export function emptyWords(p: {
  from: string; to: string; today: string; gamesOnly: boolean; before?: string | null; after?: string | null; known: boolean;
}): { title: string; pointer: string | null } {
  const range = `from ${nearDay(p.from, p.today)} to ${nearDay(p.to, p.today)}.`;
  const title = `${p.gamesOnly ? 'No games' : 'Nothing'} ${range}`;
  if (!p.known) return { title, pointer: null };
  if (p.after) return { title, pointer: `The next is ${nearDay(p.after, p.today)}.` };
  const last = p.before ? ` The last was ${nearDay(p.before, p.today)}.` : '';
  return { title, pointer: `${SCHEDULE_WORDS.nothingAhead}${last}` };
}

/** Show earlier's anchor (3F ask 2 = A, 2026-12-18): the first of the list's rows and bands still on screen, by their boxes in
 *  order (-1 when none is). It is held at the same height while the earlier days arrive above it, so the reader stays put. */
export function firstInView(boxes: readonly { top: number; bottom: number }[]): number {
  return boxes.findIndex(b => b.bottom > 0);
}

/** Is this row still ahead of `nowMs` (Today's "Next")? Live, or not over and not called off. */
export function rowAhead(r: ScheduleRow, nowMs: number, today: string): boolean {
  if (r.state === 'live') return true;
  // Called off or put off: its slot is not happening.
  if (r.state === 'cancelled' || r.state === 'postponed' || r.result) return false;
  if (r.tournamentDay) return r.day > today || (r.day === today && r.tournamentDay.finished < r.tournamentDay.games);
  if (r.allDay || !r.startsAt) return r.day >= today;
  const end = r.endsAt ? Date.parse(r.endsAt) : Date.parse(r.startsAt) + DEFAULT_GAME_DURATION_MINUTES * 60 * 1000;
  return end > nowMs;
}

/** Today's "Next" (ruling 7: the first rows of this list): what is still ahead, a live game first, then by when; `max` at most. */
export function nextRows(rows: readonly ScheduleRow[], nowMs: number, today: string, max: number): ScheduleRow[] {
  const ahead = sortRows(rows).filter(r => rowAhead(r, nowMs, today));
  return [...ahead.filter(r => r.state === 'live'), ...ahead.filter(r => r.state !== 'live')].slice(0, max);
}
