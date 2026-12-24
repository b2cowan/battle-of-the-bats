/**
 * lib/public-freshness.ts — THE FRESHNESS LINE (Club Website loose ends ask 7, owner ruling 2026-12-21, drawing
 * docs/projects/active/CLUB_WEBSITE_FRESHNESS_LINE_DRAWINGS.html; memory/design_decisions.md 2026-12-21 "A LIVE PUBLIC
 * PAGE SAYS WHEN IT LAST GOT ITS SCORES…").
 *
 * A live public page says when it last got its scores: "Updated 3:42 p.m.", right-aligned just above the games, on the
 * tournament Schedule and the club home's games (the two pages families leave open; the other tabs are ruled for later,
 * each drawn first). Its words live here, once, for both pages. Three states:
 *   · all well: "Updated 3:42 p.m." — the moment of the last good answer, in the club's clock;
 *   · from another club day: "Updated Sat, Dec 21 at 11:58 p.m.", so a late time is never read as tonight's;
 *   · two or more failed checks in a row: the time turns amber and one sentence says the page keeps what it has. One
 *     failure changes nothing (a single dropped answer never flashes amber).
 * The time line is plain text, never a live region; the sentence is announced once, politely, when it appears
 * (components/public/PublicFreshness.tsx draws both).
 */
import { formatShortWeekdayDate, orgDayKey, utcToZonedInputs } from './timezone';
import { formatTime } from './utils';

export const FRESHNESS_WORDS = {
  updated: 'Updated',
  /** Between the day and the time when the last good answer came on an earlier club day. */
  at: 'at',
  say: 'Showing the last scores we received. We keep trying.',
} as const;

/** Failed checks in a row before the line turns amber (ask 4 · A: two — about 30 seconds at the live pace). A count, not
 *  a timing number: the checks' rhythm stays lib/public-score-check.ts's alone. */
export const FRESHNESS_WARN_FAILURES = 2;

export interface FreshnessView {
  /** "Updated 3:42 p.m." or "Updated Sat, Dec 21 at 11:58 p.m." */
  text: string;
  /** The time in amber: checks have failed twice or more in a row. */
  warn: boolean;
  /** The one sentence under the line while it warns; null while all is well. */
  say: string | null;
}

/**
 * What the line shows: from the last good answer's instant, today's club day and the failed checks in a row since. Null
 * with no instant (nothing to say yet: the line never says "Updated" without a time).
 */
export function freshnessView({ lastGoodAt, today, failures, timeZone }: {
  /** The last good answer's instant (ISO), or null before the first. */
  lastGoodAt: string | null;
  /** Today's club day (YYYY-MM-DD): `tournamentToday()`. */
  today: string;
  failures: number;
  /** The club's zone (`orgTimeZone(org)` / `useOrgTimeZone()`): the clock and the day it is read in. Omitted = Toronto. */
  timeZone?: string;
}): FreshnessView | null {
  if (!lastGoodAt) return null;
  const time = formatTime(utcToZonedInputs(lastGoodAt, timeZone).time);
  if (!time) return null;
  const day = orgDayKey(lastGoodAt, timeZone);
  const when = day === today ? time : `${formatShortWeekdayDate(day)} ${FRESHNESS_WORDS.at} ${time}`;
  const warn = failures >= FRESHNESS_WARN_FAILURES;
  return { text: `${FRESHNESS_WORDS.updated} ${when}`, warn, say: warn ? FRESHNESS_WORDS.say : null };
}
