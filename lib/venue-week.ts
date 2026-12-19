/**
 * venue-week.ts — A VENUE'S WEEK, as its page and its printed sheet read it (Club seats Stage 1 Session 1B, rulings 4–6,
 * 12b; owner 2026-12-18). Client-safe, pure: the row the server sends, the page's words, and the printed sheet's shape.
 *
 * ⚖ WHO IS NAMED (ruling 6, /legal 2026-12-18 `docs/agents/legal/CLUB_SEATS_STAGE1B_THIS_WEEK_REVIEW.md`): a booking from a
 * program the reader opens reads as their Calendar reads it, a link into it; one from a program they don't open is named as
 * the venue window has always named it — the team, the house league season, the tournament — plain text, with its kind and
 * time and nothing else (no person, head coach, contact or a booking's own typed title). A club event is named only to
 * someone who opens Events ("A club event" to everyone else, the 2026-11-28 rule). ⚖ A member limited to some levels reads
 * a team outside them as "A team" (owner ruling 2026-12-18, question A; the Calendar's Stage 2a word). The server decides
 * all of it (`lib/venue-week-server.ts`): the page and the sheet print what they are sent.
 */
import { formatShortWeekdayDate, formatWeekRange, formatWeekdayDate, isCalendarDate, mondayOfDay, orgDayKey } from './timezone.ts';
import { pluralize } from './utils.ts';
import { clashTimeRange } from './venue-clash-words.ts';
import type { ClubBooking } from './venue-clash.ts';
import { clockOf, timeWords, type CalendarBooking } from './club-calendar-view.ts';
import type { ScheduleDocument } from './export/schedule-document.ts';
import { buildDayDocument } from './export/schedule-document.ts';

/** One booking at the venue, as the reader may see it. */
export interface VenueWeekRow {
  key: string;
  /** The org-zone day (YYYY-MM-DD). */
  day: string;
  startMs: number;
  /** "6:00–7:30 p.m.", or the words for a day with no time yet. */
  time: string;
  /** "Diamond 2"; several for a tournament's day ("Diamond 1, Diamond 2"); null when the booking names none. */
  facility: string | null;
  /** "13U AAA" · "Lynx vs Ospreys" · "2026 House League" · "A team" · "A club event". */
  who: string;
  /** "Rep team practice" · "2026 House League game" · "8 tournament games"; null when `who` already says it. */
  sub: string | null;
  /** Into the program, for a reader who opens it; null = plain text. */
  href: string | null;
}

export interface VenueWeekRead {
  /** The Monday and the Sunday read. */
  from: string;
  to: string;
  rows: VenueWeekRow[];
  /** The reader opens the Calendar (at least one program): its door is drawn. */
  calendar: boolean;
}

/** How many rows the page lists before "and N more" (ruling 5: "up to about eight"). */
export const VENUE_WEEK_ROWS = 8;

export const VENUE_PAGE_WORDS = {
  thisWeek: 'This week',
  permitsHere: 'Permits here',
  facilities: 'Facilities',
  bookedThisSeason: 'Booked this season',
  details: 'Details',
  printWeek: 'Print this week',
  edit: 'Edit',
  earlierWeek: 'Earlier week',
  laterWeek: 'Later week',
  nothingThisWeek: 'Nothing is booked here this week.',
  noPermitHere: 'No permit holds time here this year. None is needed to book it.',
  seeInPermits: 'See it in Permits',
  openCalendarAt: (venue: string) => `Open the Calendar at ${venue}`,
  openCalendarPhone: 'Open the Calendar here',
  andMore: (n: number) => `and ${n} more`,
  noContact: 'None yet',
  none: 'None',
  archivedChip: 'Archived',
  notFoundTitle: 'This venue isn’t in the club’s venues',
  notFoundBody: 'It may have been deleted. The Venues tab lists every venue the club has.',
  weekFailed: 'This week’s bookings couldn’t be read. Try again in a moment.',
  permitsFailed: 'The permits here couldn’t be read. Open Permits to see them.',
  printedBy: (club: string, day: string) => `Printed by ${club} on ${day}.`,
  sheetTitle: (venue: string) => `${venue}, this week`,
} as const;

/** The Monday of the week holding `day` (any day; today when absent, not a real date, or outside 2000 to 2099). */
export function venueWeekStart(day: string | null | undefined, today: string): string {
  return mondayOfDay(day && isCalendarDate(day) && day >= '2000-01-01' && day <= '2099-12-31' ? day : today);
}

/** "Dec 14 to 20" — the week's span, as the arrows say it. */
export function venueWeekWords(from: string, to: string): string {
  return formatWeekRange(from, to, false).replace(' – ', ' to ');
}

/** "Tue, Dec 15". */
export const venueDayWords = (day: string) => formatShortWeekdayDate(day);

/**
 * THE PRINTED WEEK (ruling 12b): one venue's week through the schedule PDF's shared day grouping (`buildDayDocument`), a
 * section per day, a row per booking — Time · Facility · Booking. No contact, head coach, permit reference or typed title
 * (/legal 2026-12-18 MUST 2): only what the page itself shows this reader.
 */
export function venueWeekDocument(rows: readonly VenueWeekRow[]): ScheduleDocument {
  return buildDayDocument<VenueWeekRow, null>(rows, ['Time', 'Facility', 'Booking'], {
    dateOf: r => r.day,
    dayWords: formatWeekdayDate,
    prepare: () => null,
    facts: list => [pluralize(list.length, 'booking')],
    cells: r => [r.time, r.facility ?? '', r.sub ? `${r.who}, ${r.sub}` : r.who],
  });
}

// ── How one booking becomes a row (the server's `readVenueWeek` calls these; pure, so the masks are pinned by tests) ──

const REP_KIND: Record<string, string> = {
  practice: 'Rep team practice', game: 'Rep team game', tryout: 'Rep team tryout', team_event: 'Rep team event',
};

/** A booking the reader's Calendar shows, as this page lists it: the Calendar's own name and door. */
export function weekRowFromCalendar(b: CalendarBooking): VenueWeekRow {
  const who = b.sharedWith?.length ? b.sharedWith.map(t => t.name).join(', ') : b.who;
  const sub = b.program === 'rep' ? REP_KIND[b.kind] ?? null
    : b.program === 'league' ? `${b.ownerName} ${b.kind === 'practice' ? 'practice' : 'game'}`
    : b.program === 'event' ? 'Club event'
    : null;
  return {
    key: b.key, day: b.day, startMs: b.startMs,
    // The Calendar's own words: "All day", the start alone when it holds no end, else the range (never an invented end).
    time: timeWords(b),
    facility: [b.where.facility, b.where.part].filter(Boolean).join(', ') || null, who, sub,
    // A tournament's door sets the admin's current tournament first (the Calendar's click does): never a bare link here.
    href: b.door && !b.door.tournamentId ? b.door.href : null,
  };
}

/**
 * A pool booking from a program the reader's Calendar doesn't show, named as the venue window names it (ruling 6): plain
 * text, the team / season / tournament with its kind and time. `hiddenTeam`: the reader is limited to some levels and this
 * team is outside them — "A team" (owner 2026-12-18). A club event is never named here (/legal 2026-11-28: the pool has no name).
 */
export function weekRowFromPool(b: ClubBooking, hiddenTeam: (teamId: string) => boolean): VenueWeekRow {
  const base = { key: b.key, day: orgDayKey(new Date(b.startMs).toISOString()), startMs: b.startMs, time: b.endAssumed ? clockOf(b.startMs) : clashTimeRange(b.startMs, b.endMs), facility: b.facilityName, href: null };
  if (b.program === 'rep') {
    const teamId = b.owner.startsWith('team:') ? b.owner.slice(5) : '';
    return { ...base, who: teamId && hiddenTeam(teamId) ? 'A team' : b.ownerName, sub: REP_KIND[b.kind] ?? null };
  }
  if (b.program === 'league') return { ...base, who: b.ownerName, sub: `House league ${b.kind === 'practice' ? 'practice' : 'game'}` };
  if (b.program === 'tournament') return { ...base, who: b.ownerName, sub: pluralize(1, 'tournament game') };
  return { ...base, who: 'A club event', sub: null };
}

/** A tournament's games at the venue on one day: one row, first start to last end, its fields named once each. */
export function weekRowForTournamentDay(games: readonly ClubBooking[]): VenueWeekRow {
  const first = games.reduce((a, b) => (b.startMs < a.startMs ? b : a));
  const endMs = Math.max(...games.map(g => g.endMs));
  // In the order the day uses them (the earliest game's field first), each once.
  const fields = [...new Set([...games].sort((a, b) => a.startMs - b.startMs).map(g => g.facilityName).filter((x): x is string => !!x))];
  const day = orgDayKey(new Date(first.startMs).toISOString());
  return {
    key: `tday:${first.owner}:${day}`, day, startMs: first.startMs,
    time: clashTimeRange(first.startMs, endMs), facility: fields.join(', ') || null,
    who: first.ownerName, sub: pluralize(games.length, 'tournament game'), href: null,
  };
}
