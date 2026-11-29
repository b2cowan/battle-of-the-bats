import { addCalendarDays, orgDayKey } from './timezone';

/**
 * THE 10 DAYS (Club Website Stage 3, Session 3E, ruling Q6b): a parent asked us for a photo to come down and our staff told
 * the club. The club has 10 days; our take-off opens after them. Told on Nov 28, the last day is Dec 8 and it opens Dec 9.
 *
 * Its own small module because two sides read it and neither should load the other: the club's notice
 * (lib/club-photos-club.ts, which reads answers and names) and our staff's door (lib/club-photos-staff.ts, which never does).
 */
export const STAFF_DAYS = 10;
/** The last day of the 10, a day key in the club's day. */
export const staffDeadline = (toldAt: string): string => addCalendarDays(orgDayKey(toldAt), STAFF_DAYS);
/** Is our staff's take-off open today? Only after the last day. */
export const staffTakeOffOpen = (deadline: string, today: string): boolean => today > deadline;
