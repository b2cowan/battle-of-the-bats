/**
 * WHAT ADD A GAME AND ADD A PRACTICE START FILLED IN WITH (owner, 2026-12-01). The two windows had drifted: a practice
 * opened on today (months before its season) with 8:00 p.m. written in, a game on no date and no end. One rule for both.
 *
 * ⚖ THE DATE IS TODAY ONLY INSIDE THE SEASON. Outside it the date is empty — never opening day, a guess a person could
 *   save without looking — and before the season the empty calendar opens on its first month. After the last day it opens
 *   on today, where a late playoff is. A season with no dates is always "inside": today.
 * ⚖ A DAY OUTSIDE THE SEASON IS STILL ALLOWED (pre-season practices, late playoffs): this fills in, it never refuses.
 * ⚖ A SERIES runs from the season's first day (today once it is under way) to its last. Past the end, both are empty.
 * ⚖ THE END is the start plus the division's own length where one is set, otherwise the one booking length
 *   (`DEFAULT_BOOKING_MINUTES`, what a booking with no end is already read as). Editing a booking fills in nothing.
 */
import { DEFAULT_BOOKING_MINUTES } from './booking-length.ts';
import { minutesToTime, timeToMinutes } from './schedule-conflict.ts';

export const ADD_START_TIME = '18:00';

export interface AddDefaults {
  /** The single date; '' outside the season. */
  date: string;
  /** Where an empty calendar opens (the season's first day, before the season); undefined: today. */
  openOn: string | undefined;
  /** A series' From and To. */
  seriesFrom: string;
  seriesTo: string;
  startTime: string;
  endTime: string;
}

export function addBookingDefaults({ seasonStart, seasonEnd, today, minutes }: {
  seasonStart: string | null | undefined;
  seasonEnd: string | null | undefined;
  /** The club's today (`tournamentToday()`). */
  today: string;
  /** The division's own length for this kind of booking; null or undefined where none is set. */
  minutes?: number | null;
}): AddDefaults {
  const before = !!seasonStart && today < seasonStart;
  const after = !!seasonEnd && today > seasonEnd;
  const from = after ? '' : before ? seasonStart! : today;
  const length = minutes && minutes > 0 ? minutes : DEFAULT_BOOKING_MINUTES;
  return {
    date: before || after ? '' : today,
    openOn: before ? seasonStart! : undefined,
    seriesFrom: from,
    seriesTo: after ? '' : seasonEnd || from,
    startTime: ADD_START_TIME,
    endTime: minutesToTime(Math.min(24 * 60 - 1, timeToMinutes(ADD_START_TIME) + length)),
  };
}

/**
 * A division's own game length: the one length its game time still to come is cut into. Null when it has none, or its
 * slots differ (there is no one answer to fill in).
 */
export function divisionGameMinutes(
  slots: readonly { divisionId: string; startsAt: string; endsAt?: string }[], divisionId: string, nowMs: number,
): number | null {
  const lengths = new Set<number>();
  for (const s of slots) {
    if (s.divisionId !== divisionId || !s.endsAt || Date.parse(s.startsAt) < nowMs) continue;
    lengths.add(Math.round((Date.parse(s.endsAt) - Date.parse(s.startsAt)) / 60_000));
  }
  return lengths.size === 1 ? [...lengths][0] : null;
}
