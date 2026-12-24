/**
 * lib/public-date-words.ts — THE `en-CA` DAY WORDS ON A TOURNAMENT'S PUBLIC PAGES (Club time zone plan, Stage 2B).
 *
 * The two tournament share cards (the event's, the game's) and the My Team dock's "Start" row print dates the way
 * `toLocaleDateString('en-CA')` spells them. They used to build `new Date('YYYY-MM-DDT12:00:00')` and format it in the
 * runtime's own zone (the server's, the visitor's phone's), which only worked because noon is the same calendar day
 * everywhere. A stored date is a calendar day, not an instant, so each is anchored at noon UTC (the same calendar day in
 * every Canadian zone) and read in the CLUB's zone: no server, device or club zone can move it, and the words are the
 * ones the cards always printed.
 */
const MONTH_DAY = { month: 'short', day: 'numeric' } as const;
const MONTH_DAY_YEAR = { ...MONTH_DAY, year: 'numeric' } as const;
const WEEKDAY_MONTH_DAY_YEAR = { weekday: 'short', ...MONTH_DAY_YEAR } as const;

const noon = (day: string): Date => new Date(`${day}T12:00:00Z`);
const say = (d: Date, opts: Intl.DateTimeFormatOptions, timeZone: string) => d.toLocaleDateString('en-CA', { ...opts, timeZone });

/** "Aug 14, 2026", "Aug 14–16, 2026" or "Aug 30 – Sep 1, 2026": the event's dates on its card. */
export function shareEventRange(start: string | undefined, end: string | undefined, timeZone: string): string {
  if (!start) return '';
  const s = noon(start);
  if (!end || end === start) return say(s, MONTH_DAY_YEAR, timeZone);
  const e = noon(end);
  const sameMonth = s.getUTCFullYear() === e.getUTCFullYear() && s.getUTCMonth() === e.getUTCMonth();
  if (sameMonth) return `${say(s, MONTH_DAY, timeZone)}–${e.getUTCDate()}, ${e.getUTCFullYear()}`;
  return `${say(s, MONTH_DAY, timeZone)} – ${say(e, MONTH_DAY_YEAR, timeZone)}`;
}

/** "Aug 14": a game's day on the My Team dock. */
export function shortMonthDay(date: string, timeZone: string): string {
  return say(noon(date), MONTH_DAY, timeZone);
}

/** "Fri, Aug 14, 2026": a game's day on its card; empty with no date. */
export function shareGameDay(date: string | null | undefined, timeZone: string): string {
  return date ? say(noon(date), WEEKDAY_MONTH_DAY_YEAR, timeZone) : '';
}

/** "Friday, August 14, 2026": an announcement's day on the News page. A stamped value is read as its stored calendar day
 *  (the part before the `T`), as the page always read it. */
export function longWeekdayDay(value: string, timeZone: string): string {
  if (!value) return '';
  const day = value.includes('T') ? value.split('T')[0] : value;
  return say(noon(day), { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }, timeZone);
}

/** "Aug 14, 2026": a due date on the registration form. */
export function shortMonthDayYear(date: string, timeZone: string): string {
  return say(noon(date), MONTH_DAY_YEAR, timeZone);
}
