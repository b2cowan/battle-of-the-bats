/**
 * Goals that cannot go quiet (Coach Awards and Goals Stage 3, asks L1–L4 ruled 2026-12-06, owner calls 2026-12-08).
 *
 * The three rules the overview, the Add a goal window and Coverage › Current focus share, pure so they are read once and
 * tested once. ⚠ None of them is a threshold: nothing here decides that a goal has been quiet "too long". They say what the
 * record holds (a date, no date, never reviewed) and the coach reads it. Never "stale", never "overdue" (2026-09-16).
 */
import { addCalendarDays, addCalendarMonths } from './timezone.ts';
import { formatShortDate } from './measurable-format.ts';
import { joinWithAnd } from './utils.ts';

// ── The first review date, offered only while a goal is being added (L2) ─────────────────────────────

export type FirstReviewChoice = 'twoWeeks' | 'month' | 'none';
/** "In a month" is preselected (L2: "Offer it, 'In a month' chosen"). */
export const FIRST_REVIEW_DEFAULT: FirstReviewChoice = 'month';
export const FIRST_REVIEW_OPTIONS: { id: FirstReviewChoice; label: string }[] = [
  { id: 'twoWeeks', label: 'In two weeks' },
  { id: 'month', label: 'In a month' },
  { id: 'none', label: 'No date' },
];

/** The date a choice lands on, counted from the coach's own local day (never the server's). */
export function firstReviewOn(choice: FirstReviewChoice, today: string): string | null {
  if (choice === 'twoWeeks') return addCalendarDays(today, 14);
  if (choice === 'month') return addCalendarMonths(today, 1);
  return null;
}

/** The helper under the field: "Review on Jan 6. Change it later on the goal." No helper under "No date". */
export function firstReviewHint(on: string | null): string | null {
  return on ? `Review on ${formatShortDate(on)}. Change it later on the goal.` : null;
}

// ── Needs attention: working goals with no review date (L3) ──────────────────────────────────────────

/** What the amber line needs from each roster row, in roster order. */
export interface UndatedGoalsRow {
  name: string;
  goals: readonly { status: string; reviewOn: string | null }[];
}

/** How many players a Needs-attention line names before "and N more". */
const ATTENTION_NAMES_SHOWN = 4;

/**
 * The names under a Needs-attention line, one rule for both amber lines (owner, walk §644 question 3): "Ana, Ben and Cy",
 * and past four "Ana, Ben, Cy, Dee and 2 more".
 */
export function attentionNames(players: readonly string[]): string {
  const more = players.length - ATTENTION_NAMES_SHOWN;
  return more > 0 ? `${players.slice(0, ATTENTION_NAMES_SHOWN).join(', ')} and ${more} more` : joinWithAnd([...players]);
}

/**
 * The amber line: the HEADLINE counts working goals with no review date; the names are the players who hold them, in
 * roster order, the first four; "and N more" counts the remaining PLAYERS (build call, 2026-12-08). `null` at zero, so
 * the line is gone rather than reading "0 goals".
 */
export function undatedGoalsLine(rows: readonly UndatedGoalsRow[]): { headline: string; names: string } | null {
  let goals = 0;
  const players: string[] = [];
  for (const r of rows) {
    const n = r.goals.filter(g => g.status === 'working' && !g.reviewOn).length;
    if (n === 0) continue;
    goals += n;
    players.push(r.name);
  }
  if (goals === 0) return null;
  return {
    headline: goals === 1 ? '1 goal has no review date' : `${goals} goals have no review date`,
    names: attentionNames(players),
  };
}

/** The green "no reviews due" label covers only goals that HAVE a date (L3): with no dated working goal it says nothing. */
export function hasDatedWorkingGoal(goals: readonly { status: string; reviewOn: string | null }[]): boolean {
  return goals.some(g => g.status === 'working' && !!g.reviewOn);
}

// ── Coverage › Current focus: "Last reviewed" (L4) ────────────────────────────────────────────────────

/** One goal as the cell reads it: its status and the date of its LATEST review (a status change is a review). */
export interface ReviewedGoal {
  status: string;
  lastReviewedOn?: string | null;
}

export const NOT_REVIEWED_YET = 'Not reviewed yet';

/**
 * ONE cell for a player who may hold several working goals (owner call 3, 2026-12-08): "Not reviewed yet" when any of
 * them has never been reviewed; otherwise the OLDEST of the goals' latest review dates, so a fresh review on one goal
 * cannot hide a goal that has gone quiet. `null` with no working goal: the screen draws its dash.
 */
export function lastReviewedWords(goals: readonly ReviewedGoal[]): string | null {
  let oldest: string | null = null;
  for (const g of goals) {
    if (g.status !== 'working') continue;
    if (!g.lastReviewedOn) return NOT_REVIEWED_YET;
    if (oldest === null || g.lastReviewedOn < oldest) oldest = g.lastReviewedOn;
  }
  return oldest === null ? null : formatShortDate(oldest);
}

// ── A corrected review, and the goal's date (owner ruling 2026-12-08: only typing moves it) ──────────

/**
 * What correcting a review does to the goal's date: nothing, unless the coach changed that review's Next review field,
 * in which case the goal takes what they entered. Removing a review never moves the date. ⚠ Never work the date back
 * out of the remaining reviews: a status change names none, and a coach can set the date by hand with no review at all.
 */
export function goalDatePatchAfterReviewEdit(was: string | null, now: string | null): { reviewOn?: string | null } {
  return was === now ? {} : { reviewOn: now };
}
