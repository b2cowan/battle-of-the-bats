import { TROPHY_MAX, cleanText, type TrophyFinish } from './club-trophies-rules';
import { daysBetween } from './coach-schedule-view';

/**
 * "HOW DID YOU FINISH?" — the rules (Club Website Stage 8, Session 8B; T8, T9; mig 612). Pure: the server and the tests read them.
 *
 * ⚖ The question shows on an outside tournament once its LAST day has passed (the club's day, the tournament's span:
 *   lib/coach-schedule-view.ts tournamentSpan), on a club team only, to its current staff only.
 * ⚖ The ONE reminder (T9): two days after the last day, and only while the tournament ended in the last REMINDER_WINDOW_DAYS
 *   (owner 2026-12-07: "this season, no backlog reminders" — the day this ships sends no burst for old tournaments). Never repeated;
 *   none after an answer or "Nothing to report".
 * ⚖ The club's "Remind the coaches": at most one a day (mig 612's conditional UPDATE holds it).
 */

export const TROPHY_REPORT_ANSWERS = ['champions', 'second', 'third', 'other', 'none'] as const;
export type TrophyReportAnswer = (typeof TROPHY_REPORT_ANSWERS)[number];
export const isReportAnswer = (v: unknown): v is TrophyReportAnswer =>
  typeof v === 'string' && (TROPHY_REPORT_ANSWERS as readonly string[]).includes(v);

/** Days after the last day the one reminder waits, and the most days after it that it is still sent. */
export const REMINDER_AFTER_DAYS = 2;
export const REMINDER_WINDOW_DAYS = 14;

/** The tournament has ended: its last day is before today (both the club's day keys). */
export const hasEnded = (lastDay: string, today: string): boolean => lastDay < today;

/** The one reminder is due: two or more days after the last day, and no more than the window after it. */
export function reminderDue(lastDay: string, today: string): boolean {
  const after = daysBetween(lastDay, today);
  return after >= REMINDER_AFTER_DAYS && after <= REMINDER_WINDOW_DAYS;
}

export type ReadAnswer =
  | { ok: true; answer: TrophyReportAnswer; finishText: string | null }
  | { ok: false; code: 'missing' | 'too_long'; field: 'answer' | 'finishText' };

/** What the coach sent: one of the five; another finish needs the coach's words, and only it keeps them. */
export function readReportAnswer(raw: Record<string, unknown>): ReadAnswer {
  if (!isReportAnswer(raw.answer)) return { ok: false, code: 'missing', field: 'answer' };
  if (raw.answer !== 'other') return { ok: true, answer: raw.answer, finishText: null };
  const text = cleanText(raw.finishText, TROPHY_MAX.finishText);
  if (text === null) return { ok: false, code: 'missing', field: 'finishText' };
  if (text === 'too_long') return { ok: false, code: 'too_long', field: 'finishText' };
  return { ok: true, answer: 'other', finishText: text };
}

/** The finish the club's trophy case holds for a tournament (the club's words for another finish). */
export type TrophyPlacing = { finish: TrophyFinish; finishText: string | null };

/** How the club closed a coach's answer: added as a trophy, skipped, added by the club itself, or cleared 12 months on (mig 615). */
export type TrophyReportClose = 'added' | 'dismissed' | 'added_by_club' | 'cleared';

/** What the coach's sheet shows for one tournament. `club` is the club's name for the fixed line. */
export type CoachTrophyQuestion = {
  club: string;
  answer: TrophyReportAnswer | null;
  finishText: string | null;
  /** 'cleared' (mig 615): the answer was emptied 12 months on; with no answer and no trophy the coach's card shows nothing. */
  closed: TrophyReportClose | null;
  /** Set only on a closed question whose trophy is still in the case; null once the club removes it. */
  placed: TrophyPlacing | null;
};
