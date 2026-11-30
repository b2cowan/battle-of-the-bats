/**
 * "TRADE FOR WHICH TIME?" AT MANY TEAMS — which rows the window lists (drawing SCHEDULE_COACH_TRADES_LONG_LIST_DRAWINGS.html,
 * https://claude.ai/artifact/GZTHNQ7ZStqwUUpZ8SX7Cg; asks 1–3 ruled A, owner 2026-11-30). Pure: the window holds the week
 * and the team, the route sends every row at once, and nothing here reads or writes.
 *
 *   · 15 times or fewer show whole, with no week arrows and no filter (ask 3).
 *   · More than that: the window opens on the week of the coach's own practice, Monday first, with a Team filter (ask 1).
 *   · A team picked: all of that team's times, whatever the week (ask 2).
 */
import { orgWeekKey } from './timezone';

/** The longest list that shows whole (ask 3). */
export const PICK_LIST_WHOLE_MAX = 15;

type Row = { startsAt: string; teamName: string };

const byName = new Intl.Collator('en', { numeric: true }).compare;

/** Rows by start time, then team name ("9U A" before "15U AAA"). */
export const sortPickRows = <T extends Row>(rows: readonly T[]): T[] =>
  [...rows].sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt) || byName(a.teamName, b.teamName));

/** The teams with a time in the list, each once, in name order: the Team filter's choices. */
export const pickTeams = (rows: readonly Row[]): string[] => [...new Set(rows.map(r => r.teamName))].sort(byName);

export interface PickPage<T> {
  /** The list is long: the window offers the week arrows and the Team filter. */
  long: boolean;
  /** The rows are one week of every team, so they sit under day headings. */
  byDay: boolean;
  /** The week on show (its Monday), and whether an arrow has somewhere to go. */
  week: string;
  canBack: boolean;
  canForward: boolean;
  rows: T[];
}

/**
 * What the window lists. `rows` come sorted (`sortPickRows`, applied where the route builds them); `give` is the coach's own practice's start; `week` is the
 * Monday the coach stepped to (null: the week of their practice); `team` the filter's pick ('' = all teams). The arrows
 * stop at the first and last week with a time, the opening week always inside that range.
 */
export function pickPage<T extends Row>(rows: readonly T[], give: string, week: string | null, team: string): PickPage<T> {
  const opening = orgWeekKey(give);
  const on = week ?? opening;
  const long = rows.length > PICK_LIST_WHOLE_MAX;
  if (!long) return { long, byDay: false, week: on, canBack: false, canForward: false, rows: [...rows] };
  const first = orgWeekKey(rows[0].startsAt), last = orgWeekKey(rows[rows.length - 1].startsAt);
  return {
    long, byDay: !team, week: on,
    canBack: on > (first < opening ? first : opening), canForward: on < (last > opening ? last : opening),
    rows: rows.filter(r => (team ? r.teamName === team : orgWeekKey(r.startsAt) === on)),
  };
}
