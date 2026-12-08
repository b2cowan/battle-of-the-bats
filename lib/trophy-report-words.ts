/**
 * "HOW DID YOU FINISH?" — the Coaches Portal's words (Club Website Stage 8, Session 8B; T8, T9; the drawing's tab 6). One home for
 * the coach's question, its sent and closed states, and the one reminder. Pure: the sheet, the server and the tests read it.
 *
 * ⚖ /legal Redraw §1: the coach sees AT THE QUESTION where the answer goes, in fixed words (`sentTo`). The drawing's "Your club adds
 *   it to its trophy case on the website" is not built: it claims a public page before 8C ships one, and legal's line is binding.
 * ⚖ /legal Redraw §2: "Nothing to report" exists so the question is never pressure (the drawing's "We didn't place" is said by it).
 *   The reminder is fixed words: the team, the event, "tell us how you finished". No link to a plan, a price or an offer.
 * ⚖ Never "automatic" (/strategy).
 */
import { finishShown } from './club-trophies-words';
import type { CoachTrophyQuestion, TrophyReportAnswer } from './trophy-report-rules';

export const TROPHY_REPORT_WORDS = {
  question: 'How did you finish?',
  champions: 'Champions',
  second: 'Second',
  third: 'Third',
  other: 'Another finish',
  none: 'Nothing to report',
  otherLabel: 'The finish, in your words',
  otherPlaceholder: 'Semi-finalist',
  otherHint: 'Don’t name a player or point at one (a number, “our goalie”).',
  send: 'Send to the club',
  change: 'Change it',
  cancelChange: 'Keep my answer',
  failed: 'That didn’t send. Try again.',
  closedNow: 'Your club has already dealt with this one.',
  pickOne: 'Pick how you finished.',
  sayIt: 'Say the finish in your words.',
  tooLong: 'That’s longer than we can save. Shorten it.',
} as const;

/** /legal Redraw §1's fixed line, under the question. */
export const sentTo = (club: string): string => `Sent to ${club} for approval; nothing shows publicly until the club says yes.`;

/** What the coach sent, in the sent state ("Champions, sent to the club"). */
export function sentLine(answer: TrophyReportAnswer, finishText: string | null): string {
  if (answer === 'none') return 'Nothing to report, sent to the club.';
  const said = answer === 'other' ? (finishText ?? TROPHY_REPORT_WORDS.other) : TROPHY_REPORT_WORDS[answer];
  return `${said}, sent to the club.`;
}
export const waitingForClub = 'Waiting for the club. You can change it until the club adds it.';

/**
 * The card once the club has closed it (owner 2026-12-07: the coach reads what the club's trophy case says).
 * In the case: the CLUB's finish, however it got there. Not in it (skipped, or removed since): the coach's own answer, seen; the
 * club's choice is never explained further. Nothing sent and nothing in the case: no card (null), there is nothing left to say.
 */
export function closedCard(q: Pick<CoachTrophyQuestion, 'club' | 'answer' | 'finishText' | 'placed'>): { head: string; line: string } | null {
  if (q.placed) return { head: finishShown(q.placed.finish, q.placed.finishText), line: `${q.club} added it to its trophy case.` };
  if (q.answer) return { head: sentLine(q.answer, q.finishText), line: `${q.club} has seen your answer.` };
  return null;
}

/** The ONE reminder (T9; /legal Redraw §2): fixed words, the team and the event only. */
export function finishReminder(team: string, event: string): { title: string; body: string } {
  return { title: TROPHY_REPORT_WORDS.question, body: `${team}, ${event}: tell us how you finished.` };
}
