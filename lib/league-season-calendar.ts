/**
 * league-season-calendar.ts — A HOUSE-LEAGUE SEASON'S SCHEDULE AS THE CALENDAR'S BOOKINGS (House League Stage 9d-2a; ruling
 * 9d2·12, frames b1–b4, drawings TdXm5jmTEJ9qPvR3T5H9qU v4; words HOUSE_LEAGUE_STAGE9D2_11B_COPY.md "Stage 9d-2a"). Client-safe,
 * pure.
 *
 * ⚖ ONE CALENDAR, NOT A FOURTH. The season's Schedule screen draws the club calendar's views (components/admin/kit/club/
 * ClubCalendarViews.tsx) over the club calendar's booking (`CalendarBooking`, lib/club-calendar-view.ts) — the club calendar,
 * the coach's schedule and the tournament's day already share one recipe (TABLE_AND_LIST_STANDARD §11.1), and a season page
 * with its own booking shape would be the fourth spelling of a day, a week and a state. This module is the season's side of
 * that shape: its games and practices, with the season's own facts the club page never needed —
 *   - a POSTPONED game leaves its week for "Needs a new date" (9d2·10) — it is not in `bookings` at all, so no view can
 *     draw it as on, and it waits in `needsDate` by the date it had;
 *   - a CANCELLED game stays in its week, struck through with its word (C9 — nothing hidden);
 *   - a played game says its result ("Final 7–4");
 *   - "Time from {schedule}" (b4): a game says it only when it sits EXACTLY on one of its division's game-time slots — the
 *     same start, on the same facility. There is no link on a game (mig 392's header: 9d-2b adds it), so the rule is a
 *     match, and a game that matches no slot (moved by hand, typed place, the time taken back) SAYS NOTHING: a guess would
 *     name a schedule the game no longer comes from. A club practice says its own slot's schedule (its link is real).
 *   - a night of practices folds into one List row (9d2·12): one division's practices on one day, two or more of them.
 * The postponed game keeps the date it had (`scheduled_at` is never cleared by Postpone), which is the "Was …" line.
 * ⚖ NO "MOVED" IN 9d-2a (owner 2026-10-27): a game holds one date and no history, so a postponed game given a new date reads
 * as an ordinary game in its new week. "Moved" comes with 9d-2b's change record.
 */
import { mondayOfDay, orgDayKey } from './timezone.ts';
import { DEFAULT_BOOKING_MINUTES } from './booking-length.ts';
import { pluralize } from './utils.ts';
import { maskOf, maskRank, maskSuffix, partWords, sectionsOf } from './field-parts.ts';
import { bookingWindow, findLeagueBookingConflicts, isBlockingConflict, type LeagueBooking } from './league-schedule-conflict.ts';
import type { CalendarBooking, CalendarOther, CalendarWhere } from './club-calendar-view.ts';
import type { PermitOutside } from './permit-words.ts';
import type { LeagueGame, LeaguePractice } from './types.ts';

/** A slot of a division's game time, as the season page matches its games to it. */
export interface SeasonGameSlot {
  slotId: string;
  divisionId: string;
  startsAt: string;
  /** When the slot ends (the Open game slots list says "10:00–11:30 a.m.", Scheduling Stage 2). The read always sends it;
   *  a slot built by hand may leave it out. */
  endsAt?: string;
  venueId: string;
  facilityId: string | null;
  /** The slot's part; absent on the whole field. A game matches its slot only on the same part (side A ≠ side B). */
  sectionMask?: number;
  scheduleId: string;
  scheduleName: string;
  /** The league bookings on its place and time that hold no slot ("game:{id}", "practice:{id}"; Scheduling end to end
   *  S5·3c): a slot one of them uses is not open. Absent when none does, and on a read that did not ask. */
  usedBy?: string[];
}

/** A club venue's current words, by id. `sections`: how the facility splits (absent: whole), so a booking's part reads in
 *  words ("Field 1, side A", Club schedules Stage 2, 2E part 2). */
export interface SeasonPlace { venue: string | null; facility: string | null; address: string | null; sections?: number | null }

export interface SeasonCalendarInput {
  seasonName: string;
  sport: string | null;
  games: readonly LeagueGame[];
  practices: readonly LeaguePractice[];
  teamName: ReadonlyMap<string, string>;
  divisionName: ReadonlyMap<string, string>;
  /** A club venue's words (null for a place the club doesn't hold). */
  placeOf: (venueId: string, facilityId: string | null) => SeasonPlace | null;
  /** The season's game-time slots (every division's), for "Time from". */
  gameSlots?: readonly SeasonGameSlot[];
  /** A club practice's schedule, by its slot. */
  practiceSchedule?: ReadonlyMap<string, { scheduleId: string; scheduleName: string }>;
  /** The reader opens the club's schedules (the schedule's name is a door). */
  canOpenSchedules?: boolean;
  /** The club's zone: the day a game or practice files under (Club time zone 2C). Omitted = Toronto. */
  timeZone?: string;
  /** The server's clash read, by booking key (`league_game:…`, `league_practice:…`). */
  clashes?: ReadonlyMap<string, Pick<CalendarBooking, 'clash' | 'clashesWith'>>;
  /** The server's permit read, by booking key. */
  permits?: ReadonlyMap<string, PermitOutside>;
}

/** A booking the season page draws, with the season's own facts. */
export interface SeasonBooking extends CalendarBooking {
  divisionId: string | null;
  /** "Final 7–4" on a played game. */
  result: string | null;
  /** The game or practice row it came from. */
  source: { kind: 'game'; game: LeagueGame } | { kind: 'practice'; practice: LeaguePractice };
  /** A published game's change still waiting to be sent: "Moved · not sent" (9d-2b f1; set by the page, runners only). */
  held?: string | null;
}

export interface SeasonCalendar {
  /** Everything with a date that isn't postponed, by start. */
  bookings: SeasonBooking[];
  /** Postponed games (and any game with no date), by the date they had. */
  needsDate: SeasonBooking[];
}

const MIN = 60_000;

/** "Final 7–4" — a played game's result (both scores in). */
export function resultWords(g: Pick<LeagueGame, 'status' | 'homeScore' | 'awayScore'>): string | null {
  if (g.status !== 'completed' || g.homeScore == null || g.awayScore == null) return null;
  return `Final ${g.homeScore}–${g.awayScore}`;
}

/** A game on one of its division's game-time slots: the same division and facility, and INSIDE the slot — starting at or
 *  after its start and ending no later than its end (Stage 8, S8·GL1: a 45-minute game at 9:45 in a 9:00–10:30 slot is on
 *  it). A game with no end is inside when its start is; a slot with no end recorded matches only its own start. */
type GameAt = Pick<LeagueGame, 'divisionId' | 'scheduledAt' | 'orgVenueId' | 'orgVenueFacilityId' | 'sectionMask'> & { endsAt?: string | null };

/** A slot's start and end in ms (null: no end recorded), parsed once per slot. */
type SlotSpan = readonly [from: number, to: number | null];
const spanOf = (s: Pick<SeasonGameSlot, 'startsAt' | 'endsAt'>): SlotSpan => [Date.parse(s.startsAt), s.endsAt ? Date.parse(s.endsAt) : null];

/** The game's [start, end] sits inside the slot (see `GameAt`). */
function inside(at: number, end: number, [from, to]: SlotSpan): boolean {
  if (to == null) return at === from;
  return from <= at && at < to && end <= to;
}
const endOf = (g: GameAt, at: number) => {
  const e = g.endsAt ? Date.parse(g.endsAt) : NaN;
  return Number.isFinite(e) && e > at ? e : at;
};

export function gameSlotOf(g: GameAt, slots: readonly SeasonGameSlot[]): SeasonGameSlot | null {
  return gameSlotLookup(slots)(g);
}

/** Every one of a division's game-time slots a game sits inside on its field, whatever their part: the game's own part first,
 *  then the field's parts in their one order (`maskRank`). A hand-placed game takes the first free one (`placeGame`). */
export function gameSlotsAt(g: GameAt, slots: readonly SeasonGameSlot[]): SeasonGameSlot[] {
  if (!g.scheduledAt || !g.orgVenueId) return [];
  const at = Date.parse(g.scheduledAt);
  const end = endOf(g, at);
  const own = maskOf(g.sectionMask);
  return slots
    .filter(s => s.divisionId === g.divisionId && s.venueId === g.orgVenueId && (s.facilityId ?? null) === (g.orgVenueFacilityId ?? null)
      && inside(at, end, spanOf(s)))
    .sort((a, b) => Number(maskOf(b.sectionMask) === own) - Number(maskOf(a.sectionMask) === own)
      || maskRank(a.sectionMask) - maskRank(b.sectionMask));
}

/**
 * IS A HAND PRACTICE ON ITS DIVISION'S PRACTICE TIME? (Scheduling end to end Stage 6, S6·4a, the mirror of games.) On the
 * club's ground a league admin's practice must sit inside the division's practice time: the same venue and facility,
 * starting no earlier and ending no later. It is CHECKED, never linked (a link would bring back the club's lock).
 * A practice with no end is checked at its start.
 * ⚖ S6·11 (owner 2026-11-30): it may span back-to-back slots of that time, inside ONE UNBROKEN STRETCH. Slots join only
 *   where one ends exactly as (or after) the next begins; a gap — a changeover the club left between slots included — is
 *   time the division was not given, and breaks the stretch. Games are unchanged (one slot each).
 */
export function onPracticeTime(
  p: { divisionId: string | null; startsAt: string; endsAt: string | null; orgVenueId: string | null; orgVenueFacilityId: string | null },
  slots: readonly SeasonGameSlot[],
): boolean {
  if (!p.divisionId || !p.orgVenueId) return false;
  const start = Date.parse(p.startsAt);
  const end = p.endsAt ? Date.parse(p.endsAt) : start;
  if (!Number.isFinite(start) || !Number.isFinite(end)) return false;
  const here = slots
    .filter(s => s.divisionId === p.divisionId && s.venueId === p.orgVenueId
      && (s.facilityId ?? null) === (p.orgVenueFacilityId ?? null) && !!s.endsAt)
    .map(s => ({ from: Date.parse(s.startsAt), to: Date.parse(s.endsAt!) }))
    .filter(s => Number.isFinite(s.from) && Number.isFinite(s.to) && s.to > s.from)
    .sort((a, b) => a.from - b.from);
  // Walk the stretches in order: each is the slots that touch or overlap, end to start.
  let from = NaN, to = NaN;
  for (const s of here) {
    if (Number.isFinite(to) && s.from <= to) { to = Math.max(to, s.to); continue; }
    if (Number.isFinite(from) && from <= start && end <= to) return true;
    from = s.from; to = s.to;
  }
  return Number.isFinite(from) && from <= start && end <= to;
}

/** `gameSlotOf` for many games: the slots are grouped once by division and field, so each game scans only its field's slots.
 *  The part is in the key: a game on the whole field (a hand move: house league never splits a field) matches no side's
 *  slot, and side A never matches side B's. The slot is the one the game sits inside (`GameAt`). */
export function gameSlotLookup(slots: readonly SeasonGameSlot[]) {
  const fieldKey = (divisionId: string, venueId: string, facilityId: string | null | undefined, mask: number | null | undefined) =>
    `${divisionId}|${venueId}|${facilityId ?? ''}${maskSuffix(mask)}`;
  const byField = new Map<string, { s: SeasonGameSlot; span: SlotSpan }[]>();
  for (const s of slots) {
    const k = fieldKey(s.divisionId, s.venueId, s.facilityId, s.sectionMask);
    (byField.get(k) ?? byField.set(k, []).get(k)!).push({ s, span: spanOf(s) });
  }
  return (g: GameAt): SeasonGameSlot | null => {
    if (!g.scheduledAt || !g.orgVenueId) return null;
    const at = Date.parse(g.scheduledAt);
    const end = endOf(g, at);
    return byField.get(fieldKey(g.divisionId, g.orgVenueId, g.orgVenueFacilityId, g.sectionMask))?.find(x => inside(at, end, x.span))?.s ?? null;
  };
}

export function seasonCalendar(input: SeasonCalendarInput): SeasonCalendar {
  const where = (venueId: string | null, facilityId: string | null, mask: number | undefined, location: string | null): CalendarWhere => {
    const club = venueId ? input.placeOf(venueId, facilityId) : null;
    // The part from (mask, sections) at read time ("side A"); no `part` key on the whole field (as before parts).
    const part = club?.facility ? partWords(mask, sectionsOf(club.sections)) : null;
    return club
      ? { venueId, venueName: club.venue, facility: club.facility, address: club.address, text: null, ...(part ? { part } : {}) }
      : { venueId: null, venueName: null, facility: null, address: null, text: location || null };
  };
  const span = (startIso: string, endIso: string | null) => {
    const startMs = Date.parse(startIso);
    const endParsed = endIso ? Date.parse(endIso) : NaN;
    const hasEnd = endParsed > startMs;
    return { startMs, endMs: hasEnd ? endParsed : startMs + DEFAULT_BOOKING_MINUTES * MIN, hasEnd, allDay: false };
  };
  const team = (id: string) => input.teamName.get(id) ?? 'A team';
  const common = (key: string) => ({
    program: 'league' as const, teamId: null, ownerName: input.seasonName, colour: null, sport: input.sport, headCoach: null,
    door: null, clash: input.clashes?.get(key)?.clash ?? null, clashesWith: input.clashes?.get(key)?.clashesWith ?? [],
    permit: input.permits?.get(key) ?? null,
  });

  const bookings: SeasonBooking[] = [];
  const needsDate: SeasonBooking[] = [];
  const slotOf = gameSlotLookup(input.gameSlots ?? []);
  for (const g of input.games) {
    const key = `league_game:${g.id}`;
    const slot = slotOf(g);
    const b: SeasonBooking = {
      ...common(key), key, kind: 'game',
      day: g.scheduledAt ? orgDayKey(g.scheduledAt, input.timeZone) : '',
      ...(g.scheduledAt ? span(g.scheduledAt, g.endsAt) : { startMs: 0, endMs: 0, hasEnd: false, allDay: false }),
      who: `${team(g.homeTeamId)} vs ${team(g.awayTeamId)}`,
      what: input.divisionName.get(g.divisionId) ?? '',
      where: where(g.orgVenueId, g.orgVenueFacilityId, g.sectionMask, g.location),
      state: g.status === 'cancelled' ? 'cancelled' : g.status === 'postponed' ? 'postponed' : null,
      clubSchedule: slot ? { slotId: slot.slotId, scheduleId: slot.scheduleId, scheduleName: slot.scheduleName, canOpen: !!input.canOpenSchedules } : null,
      divisionId: g.divisionId,
      result: resultWords(g),
      source: { kind: 'game', game: g },
    };
    // A postponed game (or one with no date) leaves its week: it is never drawn as on (9d2·10).
    if (g.status === 'postponed' || !g.scheduledAt) {
      needsDate.push({ ...b, clash: null, clashesWith: [] });
    } else {
      bookings.push(b);
    }
  }
  for (const p of input.practices) {
    if (!p.scheduledAt) continue;
    const key = `league_practice:${p.id}`;
    const from = p.clubScheduleSlotId ? input.practiceSchedule?.get(p.clubScheduleSlotId) : undefined;
    bookings.push({
      ...common(key), key, kind: 'practice',
      day: orgDayKey(p.scheduledAt, input.timeZone),
      ...span(p.scheduledAt, p.endsAt),
      teamId: p.teamId,
      // The club calendar's spelling ("13U AAA practice"), so a practice reads as one in every view and window title.
      who: SEASON_SCHEDULE_WORDS.practiceTitle(team(p.teamId)),
      what: 'Practice',
      where: where(p.orgVenueId, p.orgVenueFacilityId, p.sectionMask, p.location),
      state: p.status === 'cancelled' ? 'cancelled' : null,
      clubSchedule: p.clubScheduleSlotId && from
        ? { slotId: p.clubScheduleSlotId, scheduleId: from.scheduleId, scheduleName: from.scheduleName, canOpen: !!input.canOpenSchedules }
        : null,
      divisionId: p.divisionId,
      result: null,
      source: { kind: 'practice', practice: p },
    });
  }
  const byStart = (a: SeasonBooking, b: SeasonBooking) =>
    a.startMs - b.startMs || (a.kind === b.kind ? 0 : a.kind === 'game' ? -1 : 1) || a.who.localeCompare(b.who, 'en-CA', { numeric: true }) || a.key.localeCompare(b.key);
  bookings.sort(byStart);
  needsDate.sort(byStart);
  return { bookings, needsDate };
}

/**
 * THE SEASON'S OWN CLASHES (9d-2a step 3): every game and practice of the season against every other, by house league's own
 * rule (`findLeagueBookingConflicts` — the save routes refuse by the same one; the club's cross-program rule never compares
 * two house-league bookings). The pool is the WHOLE season, not the division on screen: two divisions booked onto one
 * diamond at once is a clash the U12 page must still mark. A structured match (facility or venue) is `booked_by`; two
 * identical typed places are `busy_then` — they MAY be one place (the save warns and never refuses there). A called-off or
 * postponed booking holds no slot and clashes with nothing. Keyed as `seasonCalendar`'s `clashes` input.
 */
export function seasonClashes(input: {
  games: readonly LeagueGame[];
  practices: readonly LeaguePractice[];
  teamName: ReadonlyMap<string, string>;
}): Map<string, Pick<CalendarBooking, 'clash' | 'clashesWith'>> {
  const team = (id: string) => input.teamName.get(id) ?? 'A team';
  const pool: LeagueBooking[] = [
    ...input.games.map((g): LeagueBooking => ({
      id: g.id, kind: 'game', startsAt: g.scheduledAt, endsAt: g.endsAt, status: g.status,
      orgVenueId: g.orgVenueId, orgVenueFacilityId: g.orgVenueFacilityId, sectionMask: g.sectionMask, location: g.location,
      label: `${team(g.homeTeamId)} vs ${team(g.awayTeamId)}`,
    })),
    ...input.practices.map((p): LeagueBooking => ({
      id: p.id, kind: 'practice', startsAt: p.scheduledAt, endsAt: p.endsAt, status: p.status,
      orgVenueId: p.orgVenueId, orgVenueFacilityId: p.orgVenueFacilityId, sectionMask: p.sectionMask, location: p.location,
      label: `${team(p.teamId)} practice`,
    })),
  ];
  const out = new Map<string, Pick<CalendarBooking, 'clash' | 'clashesWith'>>();
  for (const b of pool) {
    const found = findLeagueBookingConflicts(b, pool);
    if (!found.length) continue;
    const clashesWith: CalendarOther[] = found.map(c => {
      const w = bookingWindow(c.partner)!;
      return {
        key: `league_${c.partner.kind}:${c.partner.id}`, program: 'league', kind: c.partner.kind,
        label: c.partner.label ?? '', startMs: w.startMs, endMs: w.endMs, where: c.partner.location ?? '', contact: null,
        clash: isBlockingConflict(c) ? 'booked_by' : 'busy_then',
      };
    });
    out.set(`league_${b.kind}:${b.id}`, {
      clash: clashesWith.some(o => o.clash === 'booked_by') ? 'booked_by' : 'busy_then',
      clashesWith,
    });
  }
  return out;
}

/** The Show filter's kinds (9d2·12): empty = both. */
export type SeasonShow = 'game' | 'practice';

/** One List row: a booking, or a night of one division's practices folded (9d2·12). */
export type SeasonListRow =
  | { kind: 'one'; booking: SeasonBooking }
  | { kind: 'night'; key: string; day: string; startMs: number; endMs: number; divisionId: string | null; practices: SeasonBooking[] };

/**
 * A night of practices folds into one row: one division's practices on one day that are on (a cancelled one stays its own
 * struck row), two or more of them. The row sits where its first practice would and opens to each team's hour.
 */
export function foldNights(bookings: readonly SeasonBooking[]): SeasonListRow[] {
  const nights = new Map<string, SeasonBooking[]>();
  for (const b of bookings) {
    if (b.kind !== 'practice' || b.state) continue;
    const k = `${b.day}|${b.divisionId ?? ''}`;
    nights.set(k, [...(nights.get(k) ?? []), b]);
  }
  const rows: SeasonListRow[] = [];
  const done = new Set<string>();
  for (const b of bookings) {
    const k = `${b.day}|${b.divisionId ?? ''}`;
    const night = b.kind === 'practice' && !b.state ? nights.get(k)! : null;
    if (!night || night.length < 2) { rows.push({ kind: 'one', booking: b }); continue; }
    if (done.has(k)) continue;
    done.add(k);
    rows.push({
      kind: 'night', key: `night:${k}`, day: b.day, divisionId: b.divisionId,
      startMs: Math.min(...night.map(x => x.startMs)), endMs: Math.max(...night.map(x => x.endMs)), practices: night,
    });
  }
  return rows;
}

/** A night's places: "Maple Grove Park · Diamonds 1, 2" is the view's to say; this is the distinct facilities (and parts:
 *  side A and side B are two places) in order. */
export const nightPlaces = (night: { practices: readonly SeasonBooking[] }) =>
  [...new Map(night.practices.map(p => [`${p.where.venueId ?? ''}|${p.where.facility ?? p.where.text ?? ''}|${p.where.part ?? ''}`, p.where])).values()];

/** A week as a list heads it: its Monday and what falls in it, by start. */
export interface SeasonWeek<B> { monday: string; bookings: B[] }

/**
 * The weeks a season list draws (g1, b1): it opens on this week, and the weeks before it fold behind "Show {n} earlier
 * weeks". A season wholly behind today folds nothing — there is no this-week to open on, and the whole season is the
 * record. The week is the club's (C2): `day` is already the org-zone day (`orgDayKey`), so its Monday is the org's week.
 */
export function seasonWeeks<B extends { day: string }>(bookings: readonly B[], today: string): { earlier: SeasonWeek<B>[]; ahead: SeasonWeek<B>[] } {
  const byMonday = new Map<string, B[]>();
  for (const b of bookings) {
    const monday = mondayOfDay(b.day);
    const week = byMonday.get(monday);
    if (week) week.push(b); else byMonday.set(monday, [b]);
  }
  const weeks = [...byMonday].sort(([a], [b]) => a.localeCompare(b)).map(([monday, bs]) => ({ monday, bookings: bs }));
  const at = weeks.findIndex(w => w.monday >= mondayOfDay(today));
  return at <= 0 ? { earlier: [], ahead: weeks } : { earlier: weeks.slice(0, at), ahead: weeks.slice(at) };
}

/**
 * The day a season's Week and Month open on (C3): today when this week holds something; otherwise the next day with
 * something on it; a finished season on its last. Today when the season has nothing at all.
 */
export function seasonOpeningDay(bookings: readonly { day: string }[], today: string): string {
  const days = bookings.map(b => b.day).filter(Boolean).sort();
  const monday = mondayOfDay(today);
  if (!days.length || days.some(d => mondayOfDay(d) === monday)) return today;
  return days.find(d => d >= today) ?? days[days.length - 1];
}

/**
 * A team's next game or practice (Club Tier Stage 13e-1, F-R5-4 closed into Find a child): over the bookings the schedule
 * itself draws (`seasonCalendar` — a postponed game has already left them), the first one still to come or under way that
 * is on (never called off) and not already scored, whatever its kind. A game is the team's when it is home or away; a
 * practice when it is its own.
 * Null when the team has nothing ahead.
 */
export function teamNextBooking(bookings: readonly SeasonBooking[], teamId: string, nowMs: number): SeasonBooking | null {
  for (const b of bookings) {
    if (b.state || b.endMs <= nowMs) continue;
    // A game already scored is played, even inside its default window (a score entered before the hour is up).
    if (b.source.kind === 'game' && b.source.game.status === 'completed') continue;
    if (bookingTeamIds(b).includes(teamId)) return b;
  }
  return null;
}

/** The teams a booking is: a game's two, a practice's one. The one test of "this team's bookings" (the next booking above,
 *  the season Schedule tab's Team filter). */
export function bookingTeamIds(b: Pick<SeasonBooking, 'source'>): string[] {
  return b.source.kind === 'game' ? [b.source.game.homeTeamId, b.source.game.awayTeamId] : [b.source.practice.teamId];
}

/**
 * Where the "Today · Thu, Jun 17" line sits in a week (C7): before its first booking on or after today, or after the last
 * when the week's bookings are all behind today; null in any week but this one.
 */
export function todayLineAt(week: SeasonWeek<{ day: string }>, today: string): number | null {
  if (week.monday !== mondayOfDay(today)) return null;
  const at = week.bookings.findIndex(b => b.day >= today);
  return at < 0 ? week.bookings.length : at;
}

/** The public schedule's own words (g1, g2). Settled: HOUSE_LEAGUE_STAGE9D2_11B_COPY.md "Stage 9d-2a" g. */
export const SEASON_PUBLIC_WORDS = {
  /** "Was Sat, Jun 12" — a postponed game's old day; its clock follows. */
  was: (day: string) => `Was ${day}`,
  /** A game that has never had a date (the admin can save one without): nothing to say it "was". */
  dateToCome: 'Date to come',
  noGames: 'No games scheduled yet.',
} as const;

/** Words. Settled: HOUSE_LEAGUE_STAGE9D2_11B_COPY.md "Stage 9d-2a" (b1–b4). */
export const SEASON_SCHEDULE_WORDS = {
  needsDate: 'Needs a new date',
  nightTitle: (teams: number) => `Practices · ${pluralize(teams, 'team')}`,
  earlierWeeks: (n: number) => `Show ${pluralize(n, 'earlier week')}`,
  thisWeek: 'this week',
  emptyDivision: (division: string) => `${division} has no games or practices yet.`,
  emptyDivisionHint: 'Add one, or generate the season’s games.',
  emptyWeek: 'Nothing is scheduled this week.',
  emptyMonth: (month: string) => `Nothing is scheduled in ${month}.`,
  nothingMatches: 'Nothing here matches the filters.',
  /** The coaches schedule's Add: the same button word and drawer title; its items are the event types' own words. */
  addButton: 'Add Event',
  addTitle: 'Add event',
  /** Edge k: a division with practices and no games. The Schedule page says the first as one line above the practices
   *  (owner 2026-11-28); the hint is Schedule health's alone. */
  noGamesYet: (division: string) => `${division} has no games yet`,
  noGamesHint: 'Generate the whole season, or add games one at a time.',
  generate: 'Generate games',
  /** The toolbar's scope and filter (b1; the club calendar's quiet pill and its "Every …" row). */
  division: 'Division',
  show: 'Show',
  showAll: 'Games and practices',
  showWord: { game: 'Games', practice: 'Practices' } as Record<SeasonShow, string>,
  /** A practice on a calendar cell or row: the club calendar's spelling ("13U AAA practice"). */
  practiceTitle: (team: string) => `${team} practice`,
} as const;

// ── A game's window (9d-2a step 4, frame b4) ────────────────────────────────────────────────────────────────────

/**
 * What a game's window offers whoever runs the season, by the game's state (a reader gets none of it). ⚖ The Status
 * dropdown is gone: a state is a door. On, a game is edited (the pencil) and postponed; played, only corrected (its score
 * is the pencil's); postponed, it is given a new date; cancelled, it is put back on (9d2a·E).
 * ⚖ 9d2·9, DELETE BEFORE PUBLISHING, CANCEL AFTER (9d-2b): a draft's game families never heard of is deleted; a published
 * game is cancelled and stays on the schedule, struck through — families were told it, so it never just disappears.
 */
export function gameWindowDoors(status: LeagueGame['status'], published: boolean) {
  return {
    pencil: status === 'scheduled' || status === 'completed',
    postpone: status === 'scheduled',
    cancel: published && (status === 'scheduled' || status === 'postponed'),
    delete: !published,
    giveDate: status === 'postponed',
    putBack: status === 'cancelled',
  };
}

/** The window's state word under its title: "Final 7–4", "Cancelled", "Needs a new date"; a game that's on has none. */
export function gameStateWords(g: Pick<LeagueGame, 'status' | 'homeScore' | 'awayScore'>): string | null {
  if (g.status === 'cancelled') return GAME_WINDOW_WORDS.cancelled;
  if (g.status === 'postponed') return SEASON_SCHEDULE_WORDS.needsDate;
  return resultWords(g);
}

/** The form asks the score once the game has started, or when it has one to correct. */
export const asksScores = (g: Pick<LeagueGame, 'status' | 'scheduledAt'>, nowMs: number) =>
  g.status === 'completed' || (g.status === 'scheduled' && !!g.scheduledAt && Date.parse(g.scheduledAt) <= nowMs);

/**
 * The two score boxes as the save sends them. Both in: the game is played (`completed`). Both empty: no score, and a game
 * that had one is on again (`scheduled`). One alone is held — a half score is neither, and the standings read it as a
 * result (`null`).
 */
export function scoresToSave(home: string, away: string): { homeScore: number | null; awayScore: number | null; status: 'scheduled' | 'completed' } | null {
  const h = home.trim(), a = away.trim();
  if (!h && !a) return { homeScore: null, awayScore: null, status: 'scheduled' };
  if (!/^\d{1,3}$/.test(h) || !/^\d{1,3}$/.test(a)) return null; // up to 999: the server's bound (MAX_SCORE)
  return { homeScore: Number(h), awayScore: Number(a), status: 'completed' };
}

/** Words. Settled: HOUSE_LEAGUE_STAGE9D2_11B_COPY.md "Stage 9d-2a" b4, except where marked a build word. */
export const GAME_WINDOW_WORDS = {
  eyebrow: (division: string) => `${division} · a game`,
  title: (home: string, away: string) => `${home} vs ${away}`,
  /** Add › A game: the shipped create words. */
  addTitle: 'Add game',
  create: 'Create game',
  saving: 'Saving…',
  when: 'When',
  where: 'Where',
  home: 'Home',
  away: 'Away',
  notes: 'Notes',
  none: 'None',
  timeFrom: 'Time from',
  timeFromValue: (schedule: string) => `${schedule}, the club’s schedule`,
  edit: 'Edit this game',
  postpone: 'Postpone this game',
  cancel: 'Cancel this game',
  keep: 'Keep it',
  postponeAsk: (game: string) => `Postpone ${game}?`,
  /** 9d-2b f1: the state-true pair (9d2a·F's "Families aren't emailed." ends here). */
  postponeSays: (published: boolean) => published
    ? 'It moves to Needs a new date and stops holding its time and place. Families hear when you send changes, and the public schedule says Postponed from then.'
    : 'It moves to Needs a new date and stops holding its time and place. Nobody is told: the schedule isn’t published yet.',
  cancelAsk: (game: string) => `Cancel ${game}?`,
  /** A draft has no Cancel (9d2·9): this is the published sentence alone. */
  cancelSays: 'It stays on the schedule, struck through. Families hear when you send changes, and the public schedule shows it Cancelled from then.',
  /**
   * f5, a published division: the one question offers both — this change held with the rest, or sent now on its own.
   * "{Thu, Jun 17} · 6:00 p.m. · {place}. The {Red Sox} and {Mariners} families ({21}) can be emailed now, or with your
   * other changes."
   */
  urgentSays: (when: string, home: string, away: string, families: number) =>
    `${when}. The ${home} and ${away} families (${families}) can be emailed now, or with your other changes.`,
  cancelLater: 'Cancel, send later',
  cancelNow: 'Cancel and tell families now',
  postponeLater: 'Postpone, send later',
  postponeNow: 'Postpone and tell families now',
  /** "Sent to 21 families. Your 3 other changes keep waiting." */
  sentNow: (families: number, others: number) =>
    `Sent to ${pluralize(families, 'family', 'families')}.${others > 0 ? ` Your ${pluralize(others, 'other change')} keep${others === 1 ? 's' : ''} waiting.` : ''}`,
  /** The form's line (f1): who hears what ✓ saves. */
  formPublished: 'Families hear about this when you send changes.',
  formDraft: 'Nobody is told: this schedule isn’t published yet.',
  addPublished: 'Families hear about this game when you send changes.',
  /** A build default (plan §0h): a different match-up is a new game. */
  teamsFixed: 'Home and away can’t change on a published game. To play a different match-up, cancel this game and add a new one.',
  giveDate: 'Give it a new date',
  cancelled: 'Cancelled',
  /** Scheduling simplicity pass 4a: one word to undo a cancel, everywhere (was "Put it back on"). */
  putBack: 'Put it back',
  putBackSaid: 'Put back on the schedule.',
  deleteDoor: 'Delete this game',
  deleteAsk: (game: string) => `Delete ${game}?`,
  /** Only a draft deletes (9d2·9): families never heard of the game. */
  deleteSays: (scored: boolean) => `It leaves the draft for good.${scored ? ' Its score comes out of the standings.' : ''} Nobody is told.`,
  deleteYes: 'Delete',
  /** The form's fields: the shipped labels, the "(optional)" tags gone (a field is marked required, never optional). */
  homeTeam: 'Home team',
  awayTeam: 'Away team',
  date: 'Date',
  time: 'Time',
  endTime: 'End time',
  score: (team: string) => `${team} score`,
  /** A build word (/marketing did not settle it): one score box filled and the other empty. */
  bothScores: 'Enter both scores, or neither.',
  /** The shipped words a save's league warning is said with (Practice's window says the same). */
  possibleClash: (warning: string) => `Possible clash: ${warning}`,
} as const;
