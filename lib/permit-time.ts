/**
 * permit-time.ts — THE TIME THE CLUB HOLDS, AS ONE RULE (Club Tier Stage 10a — Asks 2, 3, 21, ratified 2026-10-11; hub
 * K4MPu4ni53Ct7yrDcmWJd9 → Mockups → Stages 10 + 11, specimens 2, 3 and 14 step 1). Pure and client-safe: the permits
 * route, the clash checks, every writer's reply, the club calendar and the use workbook all answer through here, and its
 * unit tests are the hub's cases, one by one (`tests/unit/permit-time.test.ts`).
 *
 * ONE MODEL OF THE CLUB'S TIME (Stage 11 Ask 2). A BLOCK is a weekly stretch at one club venue: its facilities (none
 * listed = EVERY facility there, read at the time; a venue with no facilities is one place), weekdays (1 = Monday …
 * 7 = Sunday), a start and an end on the club's clock, and a date range (null = the permit's). A PERMIT is a set of
 * blocks with its own dates and dates off. Stage 11a's schedule cuts the same blocks into slots; nothing else holds the
 * club's time.
 *
 * THREE ANSWERS, beside the clash rule (`lib/venue-clash.ts`), never inside it:
 *   1. `permitAnswer` — is this booking inside a permit the club holds? `inside`, `outside` (what the permit covers,
 *      for the quiet line), or `none` (the club holds no permit at that venue that day — say nothing). A booking against
 *      a permit is not a PAIR of bookings, so it is its own answer and never a third clash kind (P11-04b).
 *   2. `heldTime` / `fieldPrices` — what the permit holds, and what an hour of each field costs (Ask 21).
 *   3. `permitUse` — Held · Booked · Unused, per block and per facility, read from the club's bookings.
 *
 * ONE CLOCK: a block's times are wall clocks on the club's clock; each date's window is worked out with
 * `zonedWallClockToUtc` (daylight saving included), and a booking is an instant pair, exactly as the clash rule reads it.
 */
import { ORG_TIME_ZONE, addCalendarDays, zonedWallClockToUtc } from './timezone.ts';
import { WHOLE, byQuarter, maskProp, masksOn, partsOverlap, rowsShareGround } from './field-parts.ts';

const MIN = 60_000;

let dayFormat: Intl.DateTimeFormat | null = null;
/** The club day an instant falls on, `YYYY-MM-DD` — one formatter for the module (a use reads thousands of bookings,
 *  and building a formatter per call is the expensive part). */
export function clubDayOf(ms: number): string {
  dayFormat ??= new Intl.DateTimeFormat('en-CA', { timeZone: ORG_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' });
  return dayFormat.format(new Date(ms));
}

/** A block of the club's time (org_time_blocks + org_time_block_facilities). */
export interface TimeBlock {
  id: string;
  venueId: string;
  /** Empty = every facility at the venue, read at the time. */
  facilityIds: readonly string[];
  /** 1 = Monday … 7 = Sunday. */
  weekdays: readonly number[];
  /** "HH:MM" on the club's clock. */
  startTime: string;
  endTime: string;
  /** Inside the permit's dates; null = the permit's own. */
  fromDate: string | null;
  untilDate: string | null;
}

/** A block as a schedule's row has it: a field may be named in parts (Club schedules Stage 2). A permit's never is. */
export type PartBlock = TimeBlock & { parts?: Readonly<Record<string, readonly number[]>> | null };

/** A day with no time held. `venueIds`: the parks a SCHEDULE's date off closes (`org_time_date_off_venues`, mig 488);
 *  absent or empty = ALL VENUES (a permit's own dates off never name parks: they close the permit's time, all of it). */
export interface DateOff { day: string; note: string | null; venueIds?: readonly string[] }

/**
 * ⚖ THE ONE ANSWER to "is this date off on that park?" (a schedule on several permits, Session B; owner rulings P5 A, P6 A:
 * venue by venue, never field by field). No parks named = every park, so a date off that names none stays all as parks are
 * added, and a named list never grows. Every reader of a schedule's dates off asks it — a guard test holds them to it.
 */
export const dateOffCovers = (off: Pick<DateOff, 'venueIds'>, venueId: string): boolean =>
  !off.venueIds?.length || off.venueIds.includes(venueId);

/** A permit, as the rule reads it — its time only (no money, no names). */
export interface PermitTime {
  id: string;
  startsOn: string;
  endsOn: string;
  blocks: readonly TimeBlock[];
  datesOff: readonly DateOff[];
}

/** The club's facilities at each venue, in the club's order — what "every facility" reads. */
export type VenueFacilities = ReadonlyMap<string, readonly string[]>;

/** One place a block holds: a facility id, or null for a venue that has no facilities (the venue itself). */
export type PlaceUnit = string | null;

// ── Days and clocks ──────────────────────────────────────────────────────────────────────────────

/** 1 = Monday … 7 = Sunday, for a `YYYY-MM-DD` club day. */
export function weekdayOf(day: string): number {
  const d = new Date(`${day}T12:00:00Z`).getUTCDay();
  return d === 0 ? 7 : d;
}

/** "HH:MM" from "HH:MM" or "HH:MM:SS". */
export const clock = (t: string) => t.slice(0, 5);

/** A block's window on one club day, as instants (ms), daylight saving included. */
export function windowOn(day: string, block: Pick<TimeBlock, 'startTime' | 'endTime'>): { startMs: number; endMs: number } {
  const s = zonedWallClockToUtc(day, clock(block.startTime));
  const e = zonedWallClockToUtc(day, clock(block.endTime));
  return { startMs: s ? Date.parse(s) : NaN, endMs: e ? Date.parse(e) : NaN };
}

/** The dates a block spans inside its permit: [first, last], or null when the two don't meet. */
export function blockSpan(permit: Pick<PermitTime, 'startsOn' | 'endsOn'>, block: Pick<TimeBlock, 'fromDate' | 'untilDate'>): { first: string; last: string } | null {
  const first = block.fromDate && block.fromDate > permit.startsOn ? block.fromDate : permit.startsOn;
  const last = block.untilDate && block.untilDate < permit.endsOn ? block.untilDate : permit.endsOn;
  return first <= last ? { first, last } : null;
}

/** Every date a block holds: its span, on its weekdays, never a date off on its park (`dateOffCovers`). */
export function blockDates(permit: PermitTime, block: TimeBlock): string[] {
  const span = blockSpan(permit, block);
  if (!span) return [];
  const off = new Set(permit.datesOff.filter(d => dateOffCovers(d, block.venueId)).map(d => d.day));
  const days = new Set(block.weekdays);
  const out: string[] = [];
  // At most ~1,100 days (the permit's CHECK), so a walk is cheap and never unbounded.
  for (let d = span.first, n = 0; d <= span.last && n < 1200; d = addCalendarDays(d, 1), n++) {
    if (days.has(weekdayOf(d)) && !off.has(d)) out.push(d);
  }
  return out;
}

/** The places a block holds: its facilities, every facility at its venue, or the venue itself when it has none. */
export function blockUnits(block: Pick<TimeBlock, 'venueId' | 'facilityIds'>, venueFacilities: VenueFacilities): PlaceUnit[] {
  if (block.facilityIds.length) return [...block.facilityIds];
  const all = venueFacilities.get(block.venueId) ?? [];
  return all.length ? [...all] : [null];
}

/** Does a block hold this facility? (A booking with no facility set is answered by `coversBooking`.) */
function blockHoldsFacility(block: TimeBlock, facilityId: string, venueFacilities: VenueFacilities): boolean {
  return blockUnits(block, venueFacilities).includes(facilityId);
}

/**
 * Every place some rows of time hold, day by day, as bookings (a venue with no facilities is the venue itself): the time
 * New schedule's form holds before it is saved, which Find the time never offers again. A field a row names in parts holds
 * only those, so side B on the form leaves side A to be found. The rows are a request body: only the club's own places
 * count, and a facility that is not at the venue is dropped (never read as "all of it").
 */
export function placesHeld(time: Omit<PermitTime, 'id' | 'blocks'> & { blocks: readonly PartBlock[] }, venueFacilities: VenueFacilities): BookingPlace[] {
  const permit: PermitTime = { id: 'held', ...time };
  const out: BookingPlace[] = [];
  for (const raw of time.blocks) {
    // A venue the club doesn't have cannot overlap a permit, so a stuffed list costs nothing.
    const atVenue = venueFacilities.get(raw.venueId);
    if (!atVenue) continue;
    const facilityIds = raw.facilityIds.filter(f => atVenue.includes(f));
    if (raw.facilityIds.length && !facilityIds.length) continue;
    const b = { ...raw, facilityIds };
    const units = blockUnits(b, venueFacilities);
    for (const day of blockDates(permit, b)) {
      const w = windowOn(day, b);
      if (!(w.endMs > w.startMs)) continue;
      for (const u of units) {
        for (const mask of u ? masksOn(b, u) : [WHOLE]) out.push({ venueId: b.venueId, facilityId: u, ...maskProp(mask), startMs: w.startMs, endMs: w.endMs });
      }
    }
  }
  return out;
}

// ── 1. The permit's answer ───────────────────────────────────────────────────────────────────────

/** A proposed or stored booking, in the rule's terms — the clash rule's `ClubBooking` fits it. */
export interface BookingPlace {
  venueId: string | null;
  facilityId: string | null;
  /** The part of its field it holds (Club schedules Stage 2; 0 or absent = the whole field). A permit holds whole fields. */
  sectionMask?: number | null;
  startMs: number;
  endMs: number;
}

/** What a permit covers at a venue, as the line describes it. Facility ids, or null = every facility there. */
export interface PermitCover {
  facilityIds: string[] | null;
  weekdays: number[];
  startTime: string;
  endTime: string;
}

export interface PermitOutsideIds {
  kind: 'outside';
  /** The booking's club day. */
  day: string;
  /** True when `covers` is about the booking's own facility (the permit holds it); false = every block at the venue. */
  onFacility: boolean;
  covers: PermitCover[];
  /** The last day of the permits that hold the venue that day — or, when `ended`, of the club's last permit there. */
  until: string;
  /** The date is a date off of a permit that holds the venue. */
  dateOff: DateOff | null;
  /** The club's permits at the venue had all ended by the booking's day (9d2a·H): `until` is the last one's last day and
   *  `covers` is empty — there is no time held there to move inside. */
  ended: boolean;
  /** The one permit the line is about ("See the permit" opens it); null when it is about several — no door, never a
   *  guess. */
  permitId: string | null;
}

export type PermitAnswer = { kind: 'none' } | { kind: 'inside' } | PermitOutsideIds;

const sameCover = (a: PermitCover, b: PermitCover) =>
  a.startTime === b.startTime && a.endTime === b.endTime && a.weekdays.join() === b.weekdays.join()
  && (a.facilityIds?.join() ?? '*') === (b.facilityIds?.join() ?? '*');

/**
 * THE RULE (Ask 3). A booking is INSIDE when some permit of the club holding its venue that day has a block — on its
 * facility (every facility counts; with no facility set, any block at the venue counts), on that weekday, inside the
 * block's dates, the day not a date off — whose window holds the booking's WHOLE time. Inside any one permit is inside.
 * OUTSIDE when the club holds a permit at that venue covering that day and none of that holds (a date off is outside,
 * and says so). ENDED (owner 2026-10-27, 9d2a·H — every surface, one rule) when no permit holds that day and some permit the club held
 * at that venue had ended before it: outside, and the line says when the last one ended (a permit starting LATER does not
 * undo that: a booking in the gap between two seasons' permits is outside both). NONE when the club holds no permit at that
 * venue that day and none ended before it (only later ones, or none at all) — the line says nothing, and so does a
 * booking on a place that isn't one of the club's venues.
 */
export function permitAnswer(b: BookingPlace, permits: readonly PermitTime[], venueFacilities: VenueFacilities): PermitAnswer {
  if (!b.venueId || !Number.isFinite(b.startMs) || !Number.isFinite(b.endMs)) return { kind: 'none' };
  // Most bookings stand where the club holds no permit at all: answered before any date work.
  if (!permits.some(p => p.blocks.some(x => x.venueId === b.venueId))) return { kind: 'none' };
  const day = clubDayOf(b.startMs);
  const atThisVenue = permits.filter(p => p.blocks.some(x => x.venueId === b.venueId));
  const holding = atThisVenue.filter(p => p.startsOn <= day && day <= p.endsOn);
  if (!holding.length) {
    const ended = atThisVenue.filter(p => p.endsOn < day);
    if (!ended.length) return { kind: 'none' };
    const lastDay = ended.reduce((u, p) => (p.endsOn > u ? p.endsOn : u), ended[0].endsOn);
    const last = ended.filter(p => p.endsOn === lastDay);
    return {
      kind: 'outside',
      day,
      onFacility: !!b.facilityId && last.some(p => p.blocks.some(x => x.venueId === b.venueId && blockHoldsFacility(x, b.facilityId!, venueFacilities))),
      covers: [],
      until: lastDay,
      dateOff: null,
      ended: true,
      permitId: last.length === 1 ? last[0].id : null,
    };
  }

  for (const p of holding) {
    if (p.datesOff.some(d => d.day === day)) continue;
    for (const block of p.blocks) {
      if (block.venueId !== b.venueId) continue;
      const span = blockSpan(p, block);
      if (!span || day < span.first || day > span.last || !block.weekdays.includes(weekdayOf(day))) continue;
      if (b.facilityId && !blockHoldsFacility(block, b.facilityId, venueFacilities)) continue;
      const w = windowOn(day, block);
      if (w.startMs <= b.startMs && b.endMs <= w.endMs) return { kind: 'inside' };
    }
  }

  const atVenue = holding.flatMap(p => p.blocks.filter(x => x.venueId === b.venueId).map(x => ({ p, x })));
  const onFacilityBlocks = b.facilityId ? atVenue.filter(({ x }) => blockHoldsFacility(x, b.facilityId!, venueFacilities)) : [];
  const onFacility = onFacilityBlocks.length > 0;
  const described = onFacility ? onFacilityBlocks : atVenue;
  const covers: PermitCover[] = [];
  for (const { x } of described) {
    const c: PermitCover = {
      facilityIds: onFacility ? [b.facilityId!] : x.facilityIds.length ? [...x.facilityIds] : null,
      weekdays: [...x.weekdays].sort((m, n) => m - n),
      startTime: clock(x.startTime),
      endTime: clock(x.endTime),
    };
    if (!covers.some(y => sameCover(y, c))) covers.push(c);
  }
  covers.sort((a, z) => (a.weekdays[0] ?? 8) - (z.weekdays[0] ?? 8) || a.startTime.localeCompare(z.startTime));
  const offPermit = holding.find(p => p.datesOff.some(d => d.day === day));
  // A date off is about the permit that has it; otherwise the line is about the permits whose blocks it describes.
  const about = offPermit ? [offPermit.id] : [...new Set(described.map(({ p }) => p.id))];
  return {
    kind: 'outside',
    day,
    onFacility,
    covers,
    until: holding.reduce((u, p) => (p.endsOn > u ? p.endsOn : u), holding[0].endsOn),
    dateOff: offPermit ? offPermit.datesOff.find(d => d.day === day) ?? null : null,
    ended: false,
    permitId: about.length === 1 ? about[0] : null,
  };
}

/**
 * ⚖ WHOSE PLACE IS IT? (Scheduling end to end Stage 6, S6·1, owner 2026-11-30.) Ruling 10's "a permitted place", for house
 * league's own time and a league admin's game or practice by hand: a VENUE is the club's on every date a permit there runs,
 * whatever the weekday, hour or facility, dates off included. A place the club never permitted is free, and so is a date
 * after its permits there ended or before a later one starts. Time that touches a permitted date is refused WHOLE, naming
 * the permit, never trimmed — so the answer is one permit, not a list of dates. Unlike `permitAnswer` this never says
 * "inside": a league admin on the club's ground takes only the time the club gave (the division's game or practice time),
 * which is asked elsewhere.
 * Returns the permit that holds the venue on the earliest date it touches (ties: the one that runs longest, then its id),
 * or null when the place is free on every date.
 */
export function permitHoldingPlace<P extends Pick<PermitTime, 'id' | 'startsOn' | 'endsOn' | 'blocks'>>(
  venueId: string | null | undefined,
  days: readonly string[],
  permits: readonly P[],
): P | null {
  if (!venueId || !days.length) return null;
  const here = permits.filter(p => p.blocks.some(b => b.venueId === venueId));
  if (!here.length) return null;
  for (const day of [...new Set(days)].sort()) {
    const running = here.filter(p => p.startsOn <= day && day <= p.endsOn);
    if (running.length) {
      return running.sort((a, b) => b.endsOn.localeCompare(a.endsOn) || a.id.localeCompare(b.id))[0];
    }
  }
  return null;
}

// ── 2. What a permit holds, and what an hour of each field costs (Ask 21) ─────────────────────────────

export interface BlockHeld {
  blockId: string;
  units: PlaceUnit[];
  dates: string[];
  /** Over every date and every place it holds. */
  heldMinutes: number;
  /** A week's worth, nominal: weekdays × the window × the places. */
  weekMinutes: number;
}

/** Wall-clock minutes of a block's window (a week's nominal length; the held total reads real instants). */
const wallMinutes = (b: Pick<TimeBlock, 'startTime' | 'endTime'>) => {
  const [sh, sm] = clock(b.startTime).split(':').map(Number);
  const [eh, em] = clock(b.endTime).split(':').map(Number);
  return Math.max(0, eh * 60 + em - (sh * 60 + sm));
};

export function heldTime(permit: PermitTime, venueFacilities: VenueFacilities): { blocks: BlockHeld[]; heldMinutes: number; weekMinutes: number } {
  const blocks = permit.blocks.map((block): BlockHeld => {
    const units = blockUnits(block, venueFacilities);
    const dates = blockDates(permit, block);
    let perUnit = 0;
    for (const d of dates) {
      const w = windowOn(d, block);
      if (Number.isFinite(w.startMs) && Number.isFinite(w.endMs) && w.endMs > w.startMs) perUnit += (w.endMs - w.startMs) / MIN;
    }
    return { blockId: block.id, units, dates, heldMinutes: perUnit * units.length, weekMinutes: block.weekdays.length * wallMinutes(block) * units.length };
  });
  return {
    blocks,
    heldMinutes: blocks.reduce((n, b) => n + b.heldMinutes, 0),
    weekMinutes: blocks.reduce((n, b) => n + b.weekMinutes, 0),
  };
}

/** A field's share of a full field's price in this permit: no entry = Full (1). */
export type FieldShares = ReadonlyMap<string, number>;
export const shareOf = (shares: FieldShares, unit: PlaceUnit) => (unit ? shares.get(unit) ?? 1 : 1);

/**
 * WHAT AN HOUR OF EACH FIELD COSTS (Ask 21): cost ÷ Σ(held hours × share) is an hour of a FULL field; an hour of a field
 * is that × its share. The dome: $27,000.00 over Fields 1–4 full and 5–6 half, 25 Sundays × 3 h = 375 full-field hours →
 * $72.00 a full field, $36.00 a half. Null when there is no cost, or nothing held.
 */
export function fieldPrices(permit: PermitTime, venueFacilities: VenueFacilities, shares: FieldShares, cost: number | null): {
  /** Σ(held hours × share) — the full-field hours the cost buys. */
  fullFieldHours: number;
  /** An hour of a full field. */
  fullHour: number | null;
  /** An hour of each place, by unit (null = the venue itself). */
  hourOf: (unit: PlaceUnit) => number | null;
  /** Every field is Full: one price, "an hour held". */
  allFull: boolean;
} {
  const held = heldTime(permit, venueFacilities);
  let weighted = 0;
  let allFull = true;
  for (const b of held.blocks) {
    const perUnit = b.units.length ? b.heldMinutes / b.units.length : 0;
    for (const u of b.units) {
      const s = shareOf(shares, u);
      if (s !== 1) allFull = false;
      weighted += (perUnit / 60) * s;
    }
  }
  const fullHour = cost != null && weighted > 0 ? cost / weighted : null;
  return {
    fullFieldHours: weighted,
    fullHour,
    hourOf: (unit) => (fullHour == null ? null : fullHour * shareOf(shares, unit)),
    allFull,
  };
}

// ── 3. The use: Held · Booked · Unused ──────────────────────────────────────────────────────────────
// ⚖ No "Outside it" (owner 2026-10-11): which of the club's bookings no permit covers is a question about the park, not a
// property of one permit — listed on a permit, it fell on whichever permit's dates spanned it, on every one that did, and
// read longest for a club that had not entered all its permits. A booking says it once, where it is made (`permitAnswer`
// → the quiet line) and in the calendar's read window; a permit never lists them. (What a permit's OWN dates off took is
// a different question, about that permit's own change — §4, Club Tier 13c.)

/** A booking as the use reads it (the clash pool's `ClubBooking` fits): its place, its time, who holds it. */
export interface UseBooking extends BookingPlace {
  key: string;
  ownerName: string;
}

/** An interval of instants (ms), start inclusive, end exclusive. */
export type Span = [number, number];

/** A set of intervals as non-overlapping ones, in order (the free-time finder reads it too, `lib/permit-free-time.ts`). */
export function unionSpans(spans: readonly Span[]): Span[] {
  const out: Span[] = [];
  for (const [s, e] of [...spans].sort((a, b) => a[0] - b[0])) {
    const last = out[out.length - 1];
    if (last && s <= last[1]) last[1] = Math.max(last[1], e);
    else out.push([s, e]);
  }
  return out;
}

/** The total length of a set of intervals, overlaps counted once. */
function unionMinutes(spans: Span[]): number {
  return unionSpans(spans).reduce((total, [s, e]) => total + (e - s), 0) / MIN;
}

/** Time on ONE field's part, less what `less` covers there: a span and the ground it holds. */
interface OnField { c: Span; mask?: number | null }

/**
 * The minutes a set of spans on one field holds, less `less`, a part counting its share (Club schedules Stage 2, Session
 * 2D; round 1 Ask 9 A): per quarter, the union of what holds it, ÷ 4 — side A and side B at once are the field once, two
 * hours on side A are one. When every span is the whole field the four quarters read alike, so the figure is the plain
 * union (no split = identical).
 */
function fieldMinutes(on: readonly OnField[], less: readonly OnField[] = []): number {
  return byQuarter(q => {
    const at = (list: readonly OnField[]) => list.filter(x => partsOverlap(x.mask, q)).map(x => x.c);
    return unionMinutes(without(at(on), at(less)));
  });
}

/** Taken spans out of a set of spans (the finder reads it too). */
export const without = (spans: readonly Span[], taken: readonly Span[]): Span[] => spans.flatMap(s => subtractSpans(s, taken));

/** Bookings bucketed once by venue and club day (one past midnight sits on both its days); `venues`: only those. The use,
 *  the Used line and the finder read the same buckets. */
export function bucketByDay<T extends BookingPlace>(list: readonly T[], venues?: ReadonlySet<string>): Map<string, T[]> {
  const out = new Map<string, T[]>();
  for (const b of list) {
    if (!b.venueId || (venues && !venues.has(b.venueId)) || !(b.endMs > b.startMs)) continue;
    for (const d of new Set([clubDayOf(b.startMs), clubDayOf(b.endMs - 1)])) {
      const k = `${b.venueId}|${d}`;
      const at = out.get(k);
      if (at) at.push(b); else out.set(k, [b]);
    }
  }
  return out;
}

/** The bookings that take time at one place: its own, and any at the venue with no facility set ("busy then" — the whole
 *  venue). A venue with no facilities is taken by any booking there. On a field, a booking takes the ground it holds
 *  (Stage 2, Session 2D): the whole field asked for is taken by any part, side B is not taken by side A. */
export function takenAt<T extends BookingPlace>(list: readonly T[] | undefined, unit: PlaceUnit, mask: number = WHOLE): T[] {
  return (list ?? []).filter(b => unit === null || b.facilityId === null || (b.facilityId === unit && partsOverlap(b.sectionMask, mask)));
}

const clip = (b: BookingPlace, w: { startMs: number; endMs: number }): Span | null => {
  const s = Math.max(b.startMs, w.startMs);
  const e = Math.min(b.endMs, w.endMs);
  return e > s ? [s, e] : null;
};

/** The parts of a span no taken span covers (the free-time finder reads it too, `lib/permit-free-time.ts`). */
export function subtractSpans(span: Span, taken: readonly Span[]): Span[] {
  let parts: Span[] = [span];
  for (const [ts, te] of taken) {
    parts = parts.flatMap(([s, e]): Span[] => (te <= s || ts >= e ? [[s, e]] : [
      ...(ts > s ? [[s, ts] as Span] : []),
      ...(te < e ? [[te, e] as Span] : []),
    ]));
  }
  return parts;
}

export interface BlockUse {
  blockId: string;
  heldMinutes: number;
  /** Placed bookings on its places (each place's time counted once) plus bookings with no facility set inside its
   *  hours, never more than it holds. */
  bookedMinutes: number;
  /** The part of `bookedMinutes` from bookings with no facility set ("says so" on the row). */
  unplacedMinutes: number;
  /** Who booked it, in first-booked order. */
  who: string[];
}

export interface PlaceUse {
  venueId: string;
  unit: PlaceUnit;
  heldMinutes: number;
  /** Bookings ON this place only (a booking with no facility set counts on its block, not a place). */
  bookedMinutes: number;
  who: string[];
}

export interface DayUse { day: string; heldMinutes: number; bookedMinutes: number }

export interface PermitUse {
  blocks: BlockUse[];
  places: PlaceUse[];
  days: DayUse[];
  totals: { heldMinutes: number; bookedMinutes: number; unusedMinutes: number };
}

/**
 * THE USE (specimen 2, the facilities person's number for the town). Held = the blocks' time over their dates, less dates
 * off, per place. Booked = the club's bookings on those places inside a block, each clipped to the block, a place's time
 * counted once however many bookings overlap it; a booking with no facility set inside a block's hours counts on that
 * block (never more than the block holds) and the row says so. Cancelled bookings never reach here (the pool drops
 * them); a postponed league game counts at its new time.
 */
export function permitUse(
  permit: PermitTime,
  bookings: readonly UseBooking[],
  ctx: { venueFacilities: VenueFacilities },
): PermitUse {
  const { venueFacilities } = ctx;
  const venues = new Set(permit.blocks.map(b => b.venueId));
  const placeKey = (v: string, u: PlaceUnit) => `${v}|${u ?? ''}`;
  const places = new Map<string, PlaceUse>();
  const byDay = new Map<string, DayUse>();
  // The bookings at the permit's venues, bucketed ONCE by venue and club day (a booking past midnight sits on both its
  // days), so each block-date reads only that evening's few bookings rather than the whole pool.
  const bucket = bucketByDay(bookings, venues);
  const addName = (list: string[], name: string) => { if (!list.includes(name)) list.push(name); };
  // A booking with no facility set counts once in this permit, however many of its blocks hold those hours (two blocks
  // of one venue's fields at the same hours, Fields 1–3 and 4–6): the part a block already counted is not counted again.
  const looseCounted = new Map<string, Span[]>();

  const blocks = permit.blocks.map((block): BlockUse => {
    const units = blockUnits(block, venueFacilities);
    const real = units.some(u => u !== null);
    const who: string[] = [];
    let held = 0, booked = 0, unplaced = 0;
    for (const day of blockDates(permit, block)) {
      const w = windowOn(day, block);
      if (!(w.endMs > w.startMs)) continue;
      const span = (w.endMs - w.startMs) / MIN;
      // That evening's bookings at the venue, each clipped to the block once.
      const clipped = (bucket.get(`${block.venueId}|${day}`) ?? [])
        .map(b => ({ b, c: clip(b, w) })).filter((x): x is { b: UseBooking; c: Span } => !!x.c);
      let dayHeld = 0, dayPlaced = 0;
      for (const u of units) {
        dayHeld += span;
        const on = clipped.filter(x => !real || x.b.facilityId === u);
        // A booking on a part counts its share (Session 2D; a permit holds whole fields, so the place is the field).
        const m = fieldMinutes(on.map(x => ({ c: x.c, mask: x.b.sectionMask })));
        dayPlaced += m;
        const p = places.get(placeKey(block.venueId, u)) ?? { venueId: block.venueId, unit: u, heldMinutes: 0, bookedMinutes: 0, who: [] };
        p.heldMinutes += span;
        p.bookedMinutes += m;
        for (const x of on) { addName(p.who, x.b.ownerName); addName(who, x.b.ownerName); }
        places.set(placeKey(block.venueId, u), p);
      }
      let dayUnplaced = 0;
      if (real) {
        const fresh: Span[] = [];
        for (const x of clipped) {
          if (x.b.facilityId) continue;
          addName(who, x.b.ownerName);
          const taken = looseCounted.get(x.b.key) ?? [];
          const parts = subtractSpans(x.c, taken);
          fresh.push(...parts);
          looseCounted.set(x.b.key, [...taken, ...parts]);
        }
        dayUnplaced = Math.min(unionMinutes(fresh), Math.max(0, dayHeld - dayPlaced));
      }
      const dayBooked = Math.min(dayHeld, dayPlaced + dayUnplaced);
      held += dayHeld;
      booked += dayBooked;
      unplaced += dayUnplaced;
      const d = byDay.get(day) ?? { day, heldMinutes: 0, bookedMinutes: 0 };
      d.heldMinutes += dayHeld;
      d.bookedMinutes += dayBooked;
      byDay.set(day, d);
    }
    return { blockId: block.id, heldMinutes: held, bookedMinutes: booked, unplacedMinutes: unplaced, who };
  });

  const heldMinutes = blocks.reduce((n, x) => n + x.heldMinutes, 0);
  const bookedMinutes = blocks.reduce((n, x) => n + x.bookedMinutes, 0);
  return {
    blocks,
    places: [...places.values()],
    days: [...byDay.values()].sort((a, z) => a.day.localeCompare(z.day)),
    totals: { heldMinutes, bookedMinutes, unusedMinutes: Math.max(0, heldMinutes - bookedMinutes) },
  };
}

/** A FINAL schedule's slot as the Used line reads it: its place and time, its schedule, and what it holds. */
export interface ScheduledTime extends BookingPlace {
  scheduleId: string;
  by: string;
  /** Nobody (an open slot), house league's time not yet given out, or teams not yet sent. */
  holds: 'open' | 'house_league' | 'teams' | 'event';
  /** Since when its schedule has held this slot (null while not final): the later of the schedule's finalize and the
   *  slot's own making, so time a final schedule gains afterwards counts from when it gained it. Two final schedules on
   *  the same ground: the one that held it first keeps it. */
  heldSince: number | null;
}

/** "Whichever is finalized first keeps it", as an order: held longest first (then the schedule's id). */
export const byFirstHeld = (a: Pick<ScheduledTime, 'heldSince' | 'scheduleId'>, b: Pick<ScheduledTime, 'heldSince' | 'scheduleId'>): number =>
  (a.heldSince ?? 0) - (b.heldSince ?? 0) || a.scheduleId.localeCompare(b.scheduleId);

/** Of a permit's unused time, what one final schedule holds that no team has: one line on the window (round 1 Ask 9 A). */
export interface HeldUnused { scheduleId: string; by: string; holds: ScheduledTime['holds']; minutes: number }

/**
 * THE USED LINE (Club schedules Stage 2, Session 2D; round 1 Ask 9 A, ruled): Used stays booked time; this says the part
 * of Unused a final schedule holds that nobody has — its open slots, and house league's time before the league divides
 * it (a practice or game the league or a send writes is a booking, so it is Booked and drops out here). Per place and
 * date, inside the permit's blocks: each schedule's slots, less every booking there, a part counting its share. A
 * booking with no facility set is the whole venue busy (as everywhere): it is taken out too. Two final schedules on the
 * same ground: the one that held it first keeps it (the other's slot there is its clash, not unused time). And a day's
 * lines never pass what `permitUse` leaves unused that day (it counts a booking with no facility set ON TOP of the
 * fields' own bookings at the same hours). Under a minute is no line. Largest first.
 */
export function heldUnused(
  permit: PermitTime,
  slots: readonly ScheduledTime[],
  bookings: readonly UseBooking[],
  ctx: { venueFacilities: VenueFacilities },
): HeldUnused[] {
  const venues = new Set(permit.blocks.map(b => b.venueId));
  // Held longest first: each slot is counted less what is booked there and what an earlier one already holds.
  const slotsAt = bucketByDay([...slots].sort(byFirstHeld), venues);
  if (!slotsAt.size) return [];
  const bookedAt = bucketByDay(bookings, venues);
  // What each day leaves unused, as Used counts it: the most that day's lines may say.
  const room = new Map(permitUse(permit, bookings, ctx).days.map(d => [d.day, d.heldMinutes - d.bookedMinutes]));
  const totals = new Map<string, HeldUnused>();
  for (const block of permit.blocks) {
    const units = blockUnits(block, ctx.venueFacilities);
    for (const day of blockDates(permit, block)) {
      const at = slotsAt.get(`${block.venueId}|${day}`);
      if (!at) continue;
      const w = windowOn(day, block);
      if (!(w.endMs > w.startMs)) continue;
      const clipOf = (b: BookingPlace): OnField | null => { const c = clip(b, w); return c ? { c, mask: b.sectionMask } : null; };
      const clipped = (list: readonly BookingPlace[]) => list.map(clipOf).filter((x): x is OnField => !!x);
      for (const u of units) {
        const less = clipped(takenAt(bookedAt.get(`${block.venueId}|${day}`), u));
        // A schedule's slot stands on its own facility (a slot always names one where the venue has them).
        for (const s of at) {
          if (u !== null && s.facilityId !== u) continue;
          const c = clipOf(s);
          if (!c) continue;
          const m = Math.min(fieldMinutes([c], less), room.get(day) ?? 0);
          less.push(c); // ground held earlier is not a later slot's unused time
          if (!(m > 0)) continue;
          room.set(day, room.get(day)! - m);
          const k = `${s.holds}|${s.scheduleId}`;
          (totals.get(k) ?? totals.set(k, { scheduleId: s.scheduleId, by: s.by, holds: s.holds, minutes: 0 }).get(k)!).minutes += m;
        }
      }
    }
  }
  return [...totals.values()].filter(t => t.minutes >= 1)
    .sort((a, b) => b.minutes - a.minutes || a.by.localeCompare(b.by) || a.holds.localeCompare(b.holds));
}

// ── 4. What a permit's dates off took (Club Tier Stage 13c, C2 = A — owner 2026-11-08) ────────────────────
// ⚖ NOT the removed "Outside it" (§3 above): a permit lists only the bookings ITS OWN dates off took — a booking its own
// hours would hold that day were the day not off, and that no other permit of the club still covers. A 7:00 p.m. booking
// on a date off of a 9:00 a.m.–3:00 p.m. permit was never inside it, so this permit never lists it. Said through
// `permitAnswer` twice — the day off, and the day on — so there is no second definition of "on a date off".

/** Did this permit's date off on `day` take this booking? (The day need not be stored yet: the form asks as it is picked.) */
export function tookByDateOff(
  permit: PermitTime, day: string, b: BookingPlace, others: readonly PermitTime[], venueFacilities: VenueFacilities,
): boolean {
  if (!b.venueId || !Number.isFinite(b.startMs) || clubDayOf(b.startMs) !== day) return false;
  if (!permit.blocks.some(x => x.venueId === b.venueId)) return false;
  const rest = others.filter(p => p.id !== permit.id);
  const off: PermitTime = { ...permit, datesOff: permit.datesOff.some(d => d.day === day) ? permit.datesOff : [...permit.datesOff, { day, note: null }] };
  const on: PermitTime = { ...permit, datesOff: permit.datesOff.filter(d => d.day !== day) };
  return permitAnswer(b, [...rest, off], venueFacilities).kind === 'outside'
    && permitAnswer(b, [...rest, on], venueFacilities).kind === 'inside';
}

/** A permit's dates off from `from` on (or the `days` asked about), each with the bookings it took, in day order. A day
 *  that took nothing is listed with none (the form says "Nothing booked that day"); a past day is never asked, and a
 *  booking that has already ENDED (`nowMs`) is never counted — on a date off of today, the morning's finished games have
 *  nothing left to move (owner 2026-11-08, 13c Session B, item d). `through` bounds the days (the Calendar's range). */
export function datesOffTaken<B extends BookingPlace>(
  permit: PermitTime, bookings: readonly B[], others: readonly PermitTime[], venueFacilities: VenueFacilities,
  opts: { from: string; nowMs: number; days?: readonly string[]; through?: string },
): { day: string; bookings: B[] }[] {
  const standing = bookings.filter(b => b.endMs > opts.nowMs);
  const days = [...new Set(opts.days ?? permit.datesOff.map(d => d.day))].filter(d => d >= opts.from && (!opts.through || d <= opts.through)).sort();
  // In time order; at one time, in the club's facility order (Diamond A before Diamond B), as the drawing lists them.
  const place = (b: B) => (b.venueId && b.facilityId ? (venueFacilities.get(b.venueId) ?? []).indexOf(b.facilityId) : -1);
  return days.map(day => ({
    day,
    bookings: standing.filter(b => tookByDateOff(permit, day, b, others, venueFacilities)).sort((a, z) => a.startMs - z.startMs || place(a) - place(z)),
  }));
}

// ── The record's own checks (the form holds, the route refuses — one rule) ───────────────────────────

/** The hours a permit's blocks overlap each other on one place — never allowed: a place's hour is held once. */
export function overlappingBlocks(
  /** Two rows on different ground (side A, side B) never overlap. */
  permit: { blocks: readonly PartBlock[] },
  venueFacilities: VenueFacilities,
): [string, string] | null {
  const bs = permit.blocks;
  for (let i = 0; i < bs.length; i++) {
    for (let j = i + 1; j < bs.length; j++) {
      const a = bs[i], b = bs[j];
      if (a.venueId !== b.venueId) continue;
      const ua = blockUnits(a, venueFacilities), ub = blockUnits(b, venueFacilities);
      if (!ua.some(u => ub.includes(u) && (u === null || rowsShareGround(a, b, u)))) continue;
      if (!a.weekdays.some(d => b.weekdays.includes(d))) continue;
      const aFrom = a.fromDate ?? '0000-01-01', aTo = a.untilDate ?? '9999-12-31';
      const bFrom = b.fromDate ?? '0000-01-01', bTo = b.untilDate ?? '9999-12-31';
      if (aTo < bFrom || bTo < aFrom) continue;
      if (clock(a.startTime) < clock(b.endTime) && clock(b.startTime) < clock(a.endTime)) return [a.id, b.id];
    }
  }
  return null;
}
