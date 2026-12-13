/**
 * league-time.ts — HOUSE LEAGUE'S TIME, read and said (Club Tier Stage 11b Part 3; frames k2 + k4, drawings
 * TdXm5jmTEJ9qPvR3T5H9qU tab "11b · club time"; words HOUSE_LEAGUE_STAGE9D2_11B_COPY.md). Client-safe, pure.
 *
 * The club gives House league its time as a whole (9d2·15); a league admin divides it from the house-league season: each
 * house-league slot is a division's GAME time, its PRACTICE time, or Not given yet (`league_slot_uses`, mig 392). The club
 * cuts its time into fixed slots, so a PART is the unit a league admin works with: one weekday, one start and end, one
 * facility, across the weeks ("Tuesdays · 7:30–9:00 p.m. · Diamond 1"). The window reads parts grouped twice:
 *   a STRETCH — one block of the club's schedule (org_time_blocks), titled by the time house league holds in it;
 *   a ROW — the stretch's parts with one use ("U12 games"), or Not given yet.
 *
 * ⚖ What the window holds (the server enforces the same in lib/league-time-server.ts):
 *   - live slots of FINAL schedules that house league holds (only a final schedule's slots can be divided: mig 392);
 *   - still to come (a slot that has started is history, never re-divided);
 *   - inside the season's dates when it has them (a use is owned by a SEASON: house league's time can span two);
 *   - never another season's slot (that season divides it).
 * A use waiting on a slot house league no longer holds (mig 393) is not a slot house league holds, so it never shows.
 */
import { formatTimeRange, isUuid, joinWithAnd, pluralize, possessive } from './utils.ts';
import { formatWeekRange } from './timezone.ts';
import { facilityListWords, hoursNumber, weekdayPlural, weekdaysPlural, weekdaysWords } from './permit-words.ts';
import { houseLeagueUse, rowPlacesWords } from './club-schedule-words.ts';
import { CLUB_SCREENS_WORDS } from './club-own-screens-words.ts';
import { fieldPartName, maskOf, maskSuffix, partFactor, WHOLE, type FieldSections } from './field-parts.ts';

export type LeagueUseKind = 'games' | 'practices';
export interface LeagueUse { divisionId: string; kind: LeagueUseKind }

/**
 * A slot's part of a split field (Stage 2, round 2 Ask 1 A: house league gets parts only through club time): the field,
 * its name and split, and the part's mask. Absent on a whole field, so a whole field reads exactly as before parts.
 */
export interface PlacePart { id: string; name: string; mask: number; sections: FieldSections }

/** A slot's part with its field's name and split, or null on the whole field (or a slot with no field). */
export function partOfSlot(
  s: { facilityId: string | null; sectionMask?: number | null }, name: string, sectionsOf?: (facilityId: string) => FieldSections,
): PlacePart | null {
  const mask = maskOf(s.sectionMask);
  if (!s.facilityId || mask === WHOLE) return null;
  return { id: s.facilityId, name, mask, sections: sectionsOf?.(s.facilityId) ?? 1 };
}

/** One house-league slot as the window reads it: its club day and clock already worked out in the club's zone. */
export interface LeagueTimeSlot {
  id: string;
  scheduleId: string;
  blockId: string | null;
  venueId: string;
  facilityId: string | null;
  /** The slot's part (`club_schedule_slots.section_mask`); absent on the whole field. */
  sectionMask?: number;
  /** The club day (YYYY-MM-DD) and its weekday, 1 = Monday. */
  day: string;
  weekday: number;
  /** "18:00" — the slot's clock in the club's zone. */
  start: string;
  end: string;
  use: LeagueUse | null;
}

export interface LeagueTimeSchedule { id: string; name: string; startsOn: string; endsOn: string }
export interface LeagueTimeDivision { id: string; name: string }

/** A part: one weekday, one clock and one facility across the weeks, with one use. */
export interface LeagueTimePart {
  key: string;
  weekday: number;
  start: string;
  end: string;
  /** The facility's name, or the venue's when the slot is the venue itself; a part names its part ("Field 1 side A"). */
  place: string;
  /** A part of a split field: what folds "Field 1 side A" and "side B" back into "Field 1 in two sides". */
  field?: PlacePart;
  slotIds: string[];
  firstDay: string;
  lastDay: string;
  /** One week's minutes (one slot a week); a part counts its share of the field's time (a side half, round 1 Ask 9 A). */
  minutes: number;
  /** How long one slot lasts, start to end: what a game on it runs. Never a part's share (`minutes` is). */
  slotMinutes: number;
  use: LeagueUse | null;
}

export interface LeagueTimeRow {
  /** `${divisionId}:${kind}`, or `open` for Not given yet. */
  key: string;
  use: LeagueUse | null;
  label: string;
  /** "Tue and Thu · 6:00–7:30 p.m. · Diamond 1 and Diamond 2" — joined with "; " when the parts aren't one shape. */
  detail: string;
  minutesAWeek: number;
  parts: LeagueTimePart[];
}

export interface LeagueTimeStretch { key: string; title: string; minutesAWeek: number; rows: LeagueTimeRow[] }

export interface LeagueTimeSource {
  scheduleId: string;
  name: string;
  /** "Jun 1 – Aug 31, 2027" */
  dates: string;
  /** The venues house league holds time at, in this schedule. */
  venues: string[];
  stretches: LeagueTimeStretch[];
  /** Scheduling end to end Stage 6 (S6·2, S6·3): the season's OWN time — "Your own time at {place}", the place's name the door
   *  to change it, with the form's values. Absent: the club's time ("Given by the club in …"), changed only in the club's
   *  schedule. Added by the server read (`readLeagueTime`). */
  own?: LeagueOwnTime;
}

/** A season's own time, as its change form opens on it (one row of hours; lib/league-own-time.ts). */
export interface LeagueOwnTime {
  venueId: string; venueName: string; facilityIds: string[]; weekdays: number[];
  startTime: string; endTime: string; slotMinutes: number; startsOn: string; endsOn: string;
  /** The schedule's version: a change or a removal that saw another is refused `changed`. */
  version: number;
}

/** A practice still to come on one of the window's slots — what giving that time back would remove. */
export interface LeagueTimePractice { slotId: string; divisionId: string; team: string }

/** What the route answers: every source the club gave, the season's divisions (Give it to's list), and the practices
 *  still to come on the time (the piece's question on Save names their teams). */
export interface LeagueTime {
  sources: LeagueTimeSource[];
  divisions: LeagueTimeDivision[];
  practices: LeagueTimePractice[];
  /** Stage 13d (A3): when the season last asked the club for time — the window's and Generate games' "Ask for time". The
   *  route adds it; absent on an older read. */
  askedAt?: string | null;
}

/**
 * IS THIS SLOT THE SEASON'S TIME? (Stage 13d-7 A, owner 2026-11-13) — inside the season's dates (a season with no dates takes
 * every day) and not divided by ANOTHER season (a slot another season has divided is that season's alone). The one rule:
 * House league's time draws it (`readLeagueTime`), the time-given bell attributes by it, and `houseLeagueSlotCount` counts
 * it in SQL (pinned to this rule in tests). Undivided time belongs to house league as a whole, so every season whose dates
 * hold it reads it (ruled, decision 2).
 */
export function seasonHoldsSlot(
  season: { id: string; startDate: string | null; endDate: string | null }, day: string, usedBySeasonId: string | null,
): boolean {
  if (season.startDate && day < season.startDate) return false;
  if (season.endDate && day > season.endDate) return false;
  return !usedBySeasonId || usedBySeasonId === season.id;
}

export const keyOfUse = (u: LeagueUse | null) => (u ? `${u.divisionId}:${u.kind}` : 'open');

const minutesOf = (clock: string) => {
  const [h, m] = clock.split(':').map(Number);
  return h * 60 + (m || 0);
};
const clockOf = (min: number) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
const byName = (a: string, b: string) => a.localeCompare(b, 'en-CA', { numeric: true });

/** "6 hours a week", "1.5 hours a week", "1 hour a week" — every figure in the window. */
export const hoursAWeek = (minutes: number) => `${pluralize(hoursNumber(minutes), 'hour')} a week`;

/** "1.5 hours" — a part's own figure. */
export const hoursOf = (minutes: number) => pluralize(hoursNumber(minutes), 'hour');

/**
 * Some parts said as their shapes: each facility's touching clocks on a day joined ("6:00–7:30" + "7:30–9:00" →
 * "6:00–9:00 p.m."), then the days and facilities that share a clock gathered — "Tue and Thu · 6:00–7:30 p.m. · Diamond 1
 * and Diamond 2". Shapes that don't line up are each said, joined by "; ", Monday first.
 */
export function partsWords(parts: readonly ShapeInput[]): string {
  // dot-join-ok: the shipped row detail "when · where" (two items); 2E changed only the place words
  return partsShapes(parts).map(s => `${s.when} · ${placesWords(s)}`).join('; ');
}

/** House league's time window's row, as drawn (stage 5, hub tab 6): "Tuesdays, 6:00–9:00 p.m., on Diamond 1 and Diamond 2" —
 *  no dotted join; a second shape after a semicolon. The bell and the Send window keep `partsWords`. */
export function rowWords(parts: readonly ShapeInput[]): string {
  return partsShapes(parts).map(s => `${weekdaysPlural(s.days)}, ${s.clock}, on ${placesWords(s)}`).join('; ');
}

/** A shape's places in words: "Diamond 1 and Diamond 2", or with a split field's parts folded the way New schedule's box
 *  says them, "Field 1 in two sides, Field 3" (round 2 tab 6). */
export const placesWords = (s: PartsShape) => s.where ?? facilityListWords(s.places);

/** One shape of some parts: its days and clock ("Mon and Wed · 6:00–9:00 p.m."), its facilities, and a week's minutes
 *  (the clock on each day at each facility, a part at its share). Practice time lists its division's time one row per
 *  shape (frame h1). `where` is set only when a place is a part of a split field. */
export interface PartsShape { days: number[]; when: string; places: string[]; minutesAWeek: number; where?: string;
  /** The clock alone, "6:00–9:00 p.m." (the window's row says it after the days, stage 5). */
  clock?: string }

type ShapeInput = Pick<LeagueTimePart, 'weekday' | 'start' | 'end' | 'place' | 'field'>;

/** The shape's places said with their parts folded per field (`rowPlacesWords`, New schedule's box words). */
function foldedWhere(places: readonly string[], fieldOf: ReadonlyMap<string, PlacePart>): string | undefined {
  if (!places.some(x => fieldOf.has(x))) return undefined;
  const fields: { id: string; name: string; sections: FieldSections }[] = [];
  const parts: Record<string, number[]> = {};
  for (const label of places) {
    const f = fieldOf.get(label);
    const id = f ? f.id : `whole:${label}`;
    if (!fields.some(x => x.id === id)) fields.push(f ? { id, name: f.name, sections: f.sections } : { id, name: label, sections: 1 });
    if (f) parts[id] = [...(parts[id] ?? []), f.mask];
  }
  return rowPlacesWords(fields, { facilityIds: fields.map(x => x.id), parts });
}

/** Some parts as their shapes, Monday first (`partsWords` says them on one line). */
export function partsShapes(parts: readonly ShapeInput[]): PartsShape[] {
  // A part's place label names its part; its weight is its share of the field (a side counts half the field's time).
  const fieldOf = new Map<string, PlacePart>();
  for (const p of parts) if (p.field) fieldOf.set(p.place, p.field);
  const weight = (place: string) => partFactor(fieldOf.get(place)?.mask);
  // 1. Each (day, place)'s clocks, touching ones joined.
  const runs = new Map<string, { weekday: number; place: string; spans: [number, number][] }>();
  for (const p of parts) {
    const k = `${p.weekday}|${p.place}`;
    const r = runs.get(k) ?? { weekday: p.weekday, place: p.place, spans: [] };
    r.spans.push([minutesOf(p.start), minutesOf(p.end)]);
    runs.set(k, r);
  }
  // 2. Each clock's days and their places.
  const byClock = new Map<string, { start: number; end: number; days: Map<number, Set<string>> }>();
  for (const r of runs.values()) {
    const merged: [number, number][] = [];
    for (const s of [...r.spans].sort((a, b) => a[0] - b[0])) {
      const last = merged[merged.length - 1];
      if (last && s[0] <= last[1]) last[1] = Math.max(last[1], s[1]);
      else merged.push([s[0], s[1]]);
    }
    for (const [start, end] of merged) {
      const k = `${start}-${end}`;
      const c = byClock.get(k) ?? { start, end, days: new Map() };
      c.days.set(r.weekday, (c.days.get(r.weekday) ?? new Set()).add(r.place));
      byClock.set(k, c);
    }
  }
  // 3. Within a clock, the days that share the same places.
  const shapes: (PartsShape & { firstDay: number; start: number })[] = [];
  for (const c of byClock.values()) {
    const byPlaces = new Map<string, { places: string[]; days: number[] }>();
    for (const [day, places] of c.days) {
      const sorted = [...places].sort(byName);
      const k = sorted.join('\u0000');
      const g = byPlaces.get(k) ?? { places: sorted, days: [] };
      g.days.push(day);
      byPlaces.set(k, g);
    }
    for (const g of byPlaces.values()) {
      const days = [...g.days].sort((a, b) => a - b);
      const where = foldedWhere(g.places, fieldOf);
      const clock = formatTimeRange(clockOf(c.start), clockOf(c.end));
      shapes.push({
        firstDay: days[0], start: c.start, days, places: g.places,
        // dot-join-ok: a quiet caption of two, the days and the clock
        when: `${weekdaysWords(days)} · ${clock}`,
        clock,
        minutesAWeek: (c.end - c.start) * days.length * g.places.reduce((n, x) => n + weight(x), 0),
        ...(where ? { where } : {}),
      });
    }
  }
  return shapes.sort((a, b) => a.firstDay - b.firstDay || a.start - b.start)
    .map(({ days, when, clock, places, minutesAWeek, where }) => ({ days, when, clock, places, minutesAWeek, ...(where ? { where } : {}) }));
}

/** A stretch's title: the days, the clock, the park and the facilities house league holds in it, as one envelope.
 *  `parks`: the venues its facilities stand in (a slot that is the venue itself already names it as its place). */
function stretchTitle(parts: readonly LeagueTimePart[], parks: readonly string[]): string {
  const days = [...new Set(parts.map(p => p.weekday))];
  const start = Math.min(...parts.map(p => minutesOf(p.start)));
  const end = Math.max(...parts.map(p => minutesOf(p.end)));
  const places = [...new Set(parts.map(p => p.place))].sort(byName);
  const fieldOf = new Map(parts.flatMap(p => (p.field ? [[p.place, p.field] as const] : [])));
  const where = foldedWhere(places, fieldOf) ?? facilityListWords(places);
  // Scheduling simplicity pass 4a (a stray word stage 5 recorded): no dotted join in the heading — "Tue and Thu, 6:00–7:30 p.m.
  // at Diamond 1" (was "days · clock · fields"). 6-4 ruling 4 (owner 2026-12-13): the park is named, so two stretches at two
  // parks never read the same — "Sat, 9:00 a.m.–12:00 p.m. at Harbourview Park on Diamond 2 and Diamond 3" (the row's own
  // detail already says "on Diamond 2 and Diamond 3").
  const at = parks.length ? `${joinWithAnd([...parks].sort(byName))} on ${where}` : where;
  return `${weekdaysWords(days)}, ${formatTimeRange(clockOf(start), clockOf(end))} at ${at}`;
}

/**
 * THE WINDOW'S READ: the slots grouped into sources (one per schedule), stretches (one per block) and rows (one per use,
 * Not given yet last). Rows follow the divisions' order, games before practice time. A slot whose division isn't in
 * `divisions` reads as Not given yet's neighbour under its own key, never dropped: it is still house league's time.
 */
export function groupLeagueTime(p: {
  slots: readonly LeagueTimeSlot[];
  schedules: readonly LeagueTimeSchedule[];
  divisions: readonly LeagueTimeDivision[];
  placeOf: (venueId: string, facilityId: string | null) => string;
  venueOf: (venueId: string) => string;
  /** A split field's split, by facility (a part's words); a field not in it reads not split. */
  sectionsOf?: (facilityId: string) => FieldSections;
}): LeagueTimeSource[] {
  const divisionOrder = new Map(p.divisions.map((d, i) => [d.id, i]));
  const divisionName = new Map(p.divisions.map(d => [d.id, d.name]));
  const rowRank = (u: LeagueUse | null) =>
    (u ? (divisionOrder.get(u.divisionId) ?? p.divisions.length) * 2 + (u.kind === 'games' ? 0 : 1) : Number.MAX_SAFE_INTEGER);

  const sources: LeagueTimeSource[] = [];
  for (const schedule of p.schedules) {
    const mine = p.slots.filter(s => s.scheduleId === schedule.id);
    if (!mine.length) continue;
    // Parts: weekday + clock + place + use, across the weeks.
    const parts = new Map<string, LeagueTimePart & { blockKey: string }>();
    // The parks each block's facilities stand in (6-4 ruling 4: the stretch's heading names them).
    const parksOf = new Map<string, Set<string>>();
    for (const s of [...mine].sort((a, b) => a.day.localeCompare(b.day) || a.start.localeCompare(b.start))) {
      const field = partOfSlot(s, p.placeOf(s.venueId, s.facilityId), p.sectionsOf);
      const place = field ? fieldPartName(field.name, field.mask, field.sections, ', ') : p.placeOf(s.venueId, s.facilityId);
      const blockKey = s.blockId ?? 'none';
      const park = s.facilityId ? p.venueOf(s.venueId) : '';
      if (park && park !== place) (parksOf.get(blockKey) ?? parksOf.set(blockKey, new Set()).get(blockKey)!).add(park);
      // Side A and side B at one clock are two parts (a part's key carries its mask; a whole field keys as before).
      const key = `${blockKey}|${s.weekday}|${s.start}|${s.end}|${s.venueId}|${s.facilityId ?? ''}${maskSuffix(s.sectionMask)}|${keyOfUse(s.use)}`;
      const part = parts.get(key);
      if (part) {
        part.slotIds.push(s.id);
        part.lastDay = s.day;
      } else {
        const slotMinutes = minutesOf(s.end) - minutesOf(s.start);
        parts.set(key, {
          key, blockKey, weekday: s.weekday, start: s.start, end: s.end, place, ...(field ? { field } : {}),
          slotIds: [s.id], firstDay: s.day, lastDay: s.day,
          minutes: slotMinutes * partFactor(s.sectionMask), slotMinutes, use: s.use,
        });
      }
    }
    // Stretches: one per block, in the order its first part comes in the week.
    const byBlock = new Map<string, LeagueTimePart[]>();
    for (const part of parts.values()) {
      const { blockKey, ...rest } = part;
      byBlock.set(blockKey, [...(byBlock.get(blockKey) ?? []), rest]);
    }
    const partOrder = (a: LeagueTimePart, b: LeagueTimePart) =>
      a.weekday - b.weekday || a.start.localeCompare(b.start) || byName(a.place, b.place);
    const stretches = [...byBlock.entries()].map(([blockKey, list]): LeagueTimeStretch => {
      list.sort(partOrder);
      const rows = new Map<string, LeagueTimePart[]>();
      for (const part of list) rows.set(keyOfUse(part.use), [...(rows.get(keyOfUse(part.use)) ?? []), part]);
      return {
        key: `${schedule.id}|${blockKey}`,
        title: stretchTitle(list, [...(parksOf.get(blockKey) ?? [])]),
        minutesAWeek: list.reduce((n, x) => n + x.minutes, 0),
        rows: [...rows.entries()]
          .map(([key, rowParts]): LeagueTimeRow => {
            const use = rowParts[0].use;
            return {
              key, use,
              label: use ? houseLeagueUse(divisionName.get(use.divisionId) ?? LEAGUE_TIME_WORDS.aDivision, use.kind) : LEAGUE_TIME_WORDS.notUsed,
              detail: rowWords(rowParts),
              minutesAWeek: rowParts.reduce((n, x) => n + x.minutes, 0),
              parts: rowParts,
            };
          })
          .sort((a, b) => rowRank(a.use) - rowRank(b.use)),
      };
    }).sort((a, b) => partOrder(a.rows[0].parts[0], b.rows[0].parts[0]));
    const venues = [...new Set(mine.map(s => p.venueOf(s.venueId)))].filter(Boolean).sort(byName);
    sources.push({ scheduleId: schedule.id, name: schedule.name, dates: formatWeekRange(schedule.startsOn, schedule.endsOn), venues, stretches });
  }
  return sources;
}

/** A Save names at most this many slots (a whole summer of three facilities a night is well under it). */
export const MAX_GIVE = 2000;

/**
 * ONE CHANGE: a slot, the use the window SAW on it (`from`), and the use it gets (`to`); null = Not given yet. `from` is
 * REQUIRED (/ux 2026-10-27): the SQL step (`league_slot_uses_apply`, mig 394) refuses `changed` unless each slot still
 * holds it, so a window left open while someone gave that time to another division never takes it back without a word.
 */
export interface LeagueTimeChange { slotId: string; from: LeagueUse | null; to: LeagueUse | null }

/** A use as a body carries it: `{ divisionId, kind }`, or null for Not given yet. Undefined when malformed or absent. */
function readUse(v: unknown): LeagueUse | null | undefined {
  if (v === null) return null;
  const u = (v ?? {}) as Record<string, unknown>;
  if ((u.kind === 'games' || u.kind === 'practices') && typeof u.divisionId === 'string' && isUuid(u.divisionId)) {
    return { divisionId: u.divisionId, kind: u.kind };
  }
  return undefined;
}

/** A Save's body, read: `{ changes: LeagueTimeChange[] }`, every slot once, each with its `from` and `to`. Null when
 *  malformed. The step applies every change or none (mig 394). */
export function readChangesBody(body: unknown): LeagueTimeChange[] | null {
  const list = ((body ?? {}) as Record<string, unknown>).changes;
  if (!Array.isArray(list) || !list.length || list.length > MAX_GIVE) return null;
  const changes: LeagueTimeChange[] = [];
  const seen = new Set<string>();
  for (const c of list) {
    const r = (c ?? {}) as Record<string, unknown>;
    const slotId = typeof r.slotId === 'string' ? r.slotId.toLowerCase() : '';
    if (!isUuid(slotId) || seen.has(slotId) || !('from' in r) || !('to' in r)) return null;
    const from = readUse(r.from), to = readUse(r.to);
    if (from === undefined || to === undefined) return null;
    seen.add(slotId);
    changes.push({ slotId, from, to });
  }
  return changes;
}

/** A whole row given in one pick (Give it to): every slot of its parts, from the row's use to `to`. */
export const rowChanges = (row: Pick<LeagueTimeRow, 'use' | 'parts'>, to: LeagueUse | null): LeagueTimeChange[] =>
  row.parts.flatMap(p => p.slotIds.map(slotId => ({ slotId, from: row.use, to })));

/** The practices a Save removes: those still to come on a slot that stops being their division's practice time. */
export function practicesRemovedBy(changes: readonly LeagueTimeChange[], practices: readonly LeagueTimePractice[]): LeagueTimePractice[] {
  const to = new Map(changes.map(c => [c.slotId, c.to]));
  return practices.filter(p => to.has(p.slotId) && !(to.get(p.slotId)?.kind === 'practices' && to.get(p.slotId)?.divisionId === p.divisionId));
}

// ── A DIVISION'S PIECE (drawings "A piece's window", ruled 2026-10-27) ──────────────────────────────────────────────
// The piece's level groups parts by weekday + start + end + facility WITHOUT the use, so one part can be partly this
// division's (a mixed part, "8 of 12 dates") — the club extended a schedule, or a one-date Use changed one week. Its
// dates are this piece's (`mine`), Not given yet (`free`), or another division's (`held`). A part with nothing mine or
// free has no box; its holder is a link to that piece. Ticks STAGE; one Save sends every change (mig 394).

export interface PiecePart {
  /** The part without its use: stretch, weekday, clock, venue and facility. */
  key: string;
  weekday: number;
  start: string;
  end: string;
  place: string;
  minutes: number;
  mine: string[];
  free: string[];
  /** Other divisions' dates, the largest holder first. */
  held: { use: LeagueUse; slotIds: string[] }[];
}

export interface PieceDay { weekday: number; parts: PiecePart[] }
export interface PieceStretch { key: string; source: string; title: string; days: PieceDay[] }

/** A part's key without its use (the use is the key's last segment; `keyOfUse` never holds a `|`). */
const partKeyWithoutUse = (key: string) => key.slice(0, key.lastIndexOf('|'));
const sameUse = (a: LeagueUse | null, b: LeagueUse | null) => keyOfUse(a) === keyOfUse(b);

/** The piece's level: every stretch of every source, its parts by weekday, each part's dates sorted three ways. */
export function leaguePiece(sources: readonly LeagueTimeSource[], use: LeagueUse): PieceStretch[] {
  const stretches: PieceStretch[] = [];
  for (const source of sources) {
    for (const stretch of source.stretches) {
      const parts = new Map<string, PiecePart>();
      for (const row of stretch.rows) {
        for (const p of row.parts) {
          // The schedule's id leads: a part with no block (`none`) in two schedules is still two parts (/review).
          const key = `${source.scheduleId}|${partKeyWithoutUse(p.key)}`;
          const part = parts.get(key) ?? {
            key, weekday: p.weekday, start: p.start, end: p.end, place: p.place, minutes: p.minutes, mine: [], free: [], held: [],
          };
          if (!p.use) part.free.push(...p.slotIds);
          else if (sameUse(p.use, use)) part.mine.push(...p.slotIds);
          else {
            const h = part.held.find(x => sameUse(x.use, p.use));
            if (h) h.slotIds.push(...p.slotIds); else part.held.push({ use: p.use, slotIds: [...p.slotIds] });
          }
          parts.set(key, part);
        }
      }
      const days = new Map<number, PiecePart[]>();
      for (const part of [...parts.values()].sort((a, b) => a.weekday - b.weekday || a.start.localeCompare(b.start) || byName(a.place, b.place))) {
        part.held.sort((a, b) => b.slotIds.length - a.slotIds.length);
        days.set(part.weekday, [...(days.get(part.weekday) ?? []), part]);
      }
      stretches.push({
        key: stretch.key, source: source.name, title: stretch.title,
        days: [...days.entries()].map(([weekday, list]) => ({ weekday, parts: list })),
      });
    }
  }
  return stretches;
}

/** What a part is staged to become: all of its free dates taken, or all of this piece's given back. */
export type PieceStage = Readonly<Record<string, 'all' | 'none'>>;
export type Tick = 'on' | 'off' | 'mixed';

/** A part's box: null when it has none (nothing mine or free). Staged, then as it is. */
export function partTick(part: PiecePart, stage: PieceStage): Tick | null {
  if (!part.mine.length && !part.free.length) return null;
  const s = stage[part.key];
  if (s === 'all') return 'on';
  if (s === 'none') return 'off';
  return !part.mine.length ? 'off' : !part.free.length ? 'on' : 'mixed';
}

/** A group's box (a weekday, a stretch): its parts with boxes, all on, all off, or some. Null when none has a box. */
export function groupTick(parts: readonly PiecePart[], stage: PieceStage): Tick | null {
  const ticks = parts.map(p => partTick(p, stage)).filter((t): t is Tick => t !== null);
  if (!ticks.length) return null;
  return ticks.every(t => t === 'on') ? 'on' : ticks.every(t => t === 'off') ? 'off' : 'mixed';
}

/** Ticking a box: off or mixed → on (takes the free dates); on → off (gives this piece's back). A stage equal to how the
 *  part already is drops out, so the count is only real changes. */
export function stageParts(parts: readonly PiecePart[], stage: PieceStage, to: 'all' | 'none'): PieceStage {
  const next: Record<string, 'all' | 'none'> = { ...stage };
  for (const p of parts) {
    if (!p.mine.length && !p.free.length) continue;
    const noChange = to === 'all' ? !p.free.length : !p.mine.length;
    if (noChange) delete next[p.key]; else next[p.key] = to;
  }
  return next;
}

/**
 * A stage held against the time as it is NOW (/review 2026-10-27): another piece's Save can take the free dates a tick
 * here meant to take, or give back the dates an untick meant to give. A tick that no longer changes anything drops out,
 * so the count, the dirty ask and the Save read only what a Save would really do.
 */
export function pruneStage(stretches: readonly PieceStretch[], stage: PieceStage): PieceStage {
  const parts = new Map(stretches.flatMap(x => x.days.flatMap(d => d.parts)).map(p => [p.key, p]));
  const out: Record<string, 'all' | 'none'> = {};
  for (const [key, to] of Object.entries(stage)) {
    const p = parts.get(key);
    if (p && (to === 'all' ? p.free.length : p.mine.length)) out[key] = to;
  }
  return out;
}

/** The question on Save, counted (ruled card 6): the parts whose dates remove practices, their week's minutes, and
 *  whether they are all of the piece's own time. */
export function askCounts(stretches: readonly PieceStretch[], stage: PieceStage, removedSlots: ReadonlySet<string>) {
  const parts = stretches.flatMap(x => x.days.flatMap(d => d.parts));
  const back = parts.filter(p => stage[p.key] === 'none' && p.mine.some(id => removedSlots.has(id)));
  const allMine = parts.filter(p => p.mine.length);
  return {
    parts: back.length,
    all: back.length > 0 && allMine.every(p => stage[p.key] === 'none'),
    minutes: back.reduce((n, p) => n + p.minutes, 0),
  };
}

/** The box's own toggle: whatever is ticked (wholly) goes off; anything else comes on. */
export const toggleParts = (parts: readonly PiecePart[], stage: PieceStage): PieceStage =>
  stageParts(parts, stage, groupTick(parts, stage) === 'on' ? 'none' : 'all');

/** The Save: one change per date the stage moves. */
export function pieceChanges(stretches: readonly PieceStretch[], use: LeagueUse, stage: PieceStage): LeagueTimeChange[] {
  const changes: LeagueTimeChange[] = [];
  for (const part of stretches.flatMap(s => s.days.flatMap(d => d.parts))) {
    if (stage[part.key] === 'all') changes.push(...part.free.map(slotId => ({ slotId, from: null, to: use })));
    if (stage[part.key] === 'none') changes.push(...part.mine.map(slotId => ({ slotId, from: use, to: null })));
  }
  return changes;
}

/** The piece's figure: a week's hours of the parts it has (or is staged to have), a mixed part counted whole. */
export const pieceMinutes = (stretches: readonly PieceStretch[], stage: PieceStage) =>
  stretches.flatMap(s => s.days.flatMap(d => d.parts)).reduce((n, p) => n + (partTick(p, stage) === 'on' || partTick(p, stage) === 'mixed' ? p.minutes : 0), 0);

/**
 * Some parts said as days and clocks alone, no facilities (the time line): each weekday's clocks joined across its
 * facilities, then the days that share them gathered — "Tue and Thu, 6:00–7:30 p.m.", shapes joined by "; ".
 */
export function daysAndClocksWords(parts: readonly Pick<LeagueTimePart, 'weekday' | 'start' | 'end'>[]): string {
  const byDay = new Map<number, [number, number][]>();
  for (const p of parts) byDay.set(p.weekday, [...(byDay.get(p.weekday) ?? []), [minutesOf(p.start), minutesOf(p.end)]]);
  const shapes = new Map<string, { days: number[]; spans: [number, number][] }>();
  for (const [day, spans] of [...byDay.entries()].sort((a, b) => a[0] - b[0])) {
    const merged: [number, number][] = [];
    for (const s of [...spans].sort((a, b) => a[0] - b[0])) {
      const last = merged[merged.length - 1];
      if (last && s[0] <= last[1]) last[1] = Math.max(last[1], s[1]); else merged.push([s[0], s[1]]);
    }
    const k = merged.map(m => m.join('-')).join(',');
    const shape = shapes.get(k) ?? { days: [], spans: merged };
    shape.days.push(day);
    shapes.set(k, shape);
  }
  return [...shapes.values()]
    .map(s => `${weekdaysWords(s.days)}, ${joinWithAnd(s.spans.map(([a, b]) => formatTimeRange(clockOf(a), clockOf(b))))}`)
    .join('; ');
}

/** The time line under the Schedule page's title (ruled 2026-10-27, card 8): where a division's time comes from. Null
 *  `games` / `practices` drop their clause; no schedules at all is "no time from the club yet". */
export interface DivisionTimeLine { schedules: string[]; games: string | null; practices: string | null }

export function divisionTimeLine(sources: readonly LeagueTimeSource[], divisionId: string): DivisionTimeLine {
  const schedules: string[] = [];
  const of = (kind: LeagueUseKind) => sources.flatMap(s => s.stretches.flatMap(x => x.rows
    .filter(r => r.use?.divisionId === divisionId && r.use.kind === kind).flatMap(r => r.parts)));
  for (const s of sources) {
    if (s.stretches.some(x => x.rows.some(r => r.use?.divisionId === divisionId))) schedules.push(s.name);
  }
  const games = of('games'), practices = of('practices');
  return { schedules, games: games.length ? daysAndClocksWords(games) : null, practices: practices.length ? daysAndClocksWords(practices) : null };
}

/** A division's game time a week, in minutes, over every source (the season Overview's Schedules table, Scheduling end to
 *  end Stage 2) — summed the way the window's own figures are. */
export function divisionGameMinutes(sources: readonly LeagueTimeSource[], divisionId: string): number {
  return sources.flatMap(s => s.stretches.flatMap(x => x.rows))
    .filter(r => r.use?.divisionId === divisionId && r.use.kind === 'games')
    .reduce((n, r) => n + r.minutesAWeek, 0);
}

/**
 * The time line said, one sentence naming the division (Scheduling end to end S1·8, W29): "U12 plays Tue and Thu,
 * 6:00–7:30 p.m., and has practice time Mon and Wed, 6:00–9:00 p.m." then "It comes from {A}." (the caller draws the names,
 * bold, and the full stop after them, then the link). Games only or practices only drops the other half. `facts` is null
 * when the division has a schedule but neither a game nor a practice time in it; the source still says where its time
 * comes from.
 * ⚖ Scheduling end to end Stage 8 (drawing tab 5): with a game length set (`gameMinutes`), one more sentence after the game
 * time, "Its game length is 45 minutes." and the source sentence names the division again
 * ("U12’s time comes from …"), so "It" can't be read as the length (owner 2026-12-06, walk §633); nothing new without one.
 */
export function timeLineWords(line: DivisionTimeLine, division: string, gameMinutes: number | null = null): { facts: string | null; from: string; schedules: string[] } | null {
  if (!line.schedules.length) return null;
  // The clocks already end in "p.m." or "a.m.", which is the sentence's own full stop.
  const end = (t: string) => (t.endsWith('.') ? t : `${t}.`);
  const length = line.games && gameMinutes ? ` ${LEAGUE_TIME_WORDS.line.gameLength(gameMinutes)}` : '';
  const facts = line.games && line.practices ? end(`${division} plays ${line.games}, and has practice time ${line.practices}`) + length
    : line.games ? end(`${division} plays ${line.games}`) + length
    : line.practices ? end(`${division} has practice time ${line.practices}`)
    : null;
  return { facts, from: facts && !length ? 'It comes from ' : `${possessive(division)} time comes from `, schedules: line.schedules };
}

/** Teams named in a question: up to three by name, then a count, so a long list never wraps the window. */
export const teamsWords = (teams: readonly string[]) => (teams.length > 3 ? `${teams.length} teams` : joinWithAnd([...teams]));

/** The window's whole figure: every hour house league holds in a week, across the sources. */
export const leagueTimeMinutes = (sources: readonly LeagueTimeSource[]) =>
  sources.reduce((n, s) => n + s.stretches.reduce((m, x) => m + x.minutesAWeek, 0), 0);

/** Not given yet, anywhere: something to give. */
export const hasNotGiven = (sources: readonly LeagueTimeSource[]) =>
  sources.some(s => s.stretches.some(x => x.rows.some(r => !r.use)));

/** Words. The settled ones are HOUSE_LEAGUE_STAGE9D2_11B_COPY.md's (k2, k4); [marketing] marks the build's own. */
export const LEAGUE_TIME_WORDS = {
  title: 'House league’s time',
  /** ⚖ Simplicity pass stage 5 (hub tab 6, ch1–ch2): "From the club, at {place}, {dates}." — no schedule name, no hours sum
   *  (each row says its own hours); the club GIVES, house league USES. The words are CLUB_SCREENS_WORDS.leagueTime's. */
  source: CLUB_SCREENS_WORDS.leagueTime.source,
  /** The door to the club's schedule a week at a time, for everyone who reads the window (P2, owner 2026-12-09). */
  weekDoor: CLUB_SCREENS_WORDS.leagueTime.weekDoor,
  notUsed: CLUB_SCREENS_WORDS.leagueTime.notUsed,
  useItFor: CLUB_SCREENS_WORDS.leagueTime.useItFor,
  foot: 'Only an owner or an admin gives house league the club’s time.',
  done: 'Done',
  close: 'Close',
  /** k4, adapted to this window (owner 2026-10-27): a league admin when the club gave nothing — no link. ⚖ 13c C6 = A
   *  (owner 2026-11-08): no "in Schedules" — shown only to a reader who cannot open Schedules; 13d adds "Ask for time". */
  noneGivenLeagueAdmin: 'The club hasn’t given house league any time yet. An owner or an admin gives the club’s time.',
  /** k4's owner-or-admin sentence and door, where they are true here: everything divided (the door ends the body). */
  noneLeftClub: 'House league has no time left to give.',
  giveMore: 'Give house league more time',
  /** [marketing] An owner or an admin when the club gave nothing (/ux + /design 2026-10-27: "no time left" and "more"
   *  were k4's words for a different moment). The sentence is the league admin's first, the lime door names the act. */
  noneGivenClub: 'The club hasn’t given house league any time yet.',
  /** Stage 6 (owner 2026-11-30): the door opens the season's form, which takes both, and Generate opens again after it. */
  noneGivenClubHint: 'Give it time from the club’s permits, or add time at a place the club holds no permit for.',
  giveSome: 'Give house league time',
  nothingSaved: 'Nothing is saved yet.',
  /** [marketing] a division that is no longer the season's, still holding a piece. */
  aDivision: 'Former division',
  /** The read, refused or failed; a whole row given, or one date's Use, that failed (/marketing 2026-10-27: "didn't save",
   *  the house's active voice). */
  loadFailed: 'House league’s time didn’t load. Try again.',
  giveFailed: 'That change didn’t save. Try again.',
  /** The door to the club's schedule, on the source line's schedule name (club view, drawn tab 5). */
  openSchedule: (schedule: string) => `Open ${schedule}`,
  /** Give it to's last item, after the pairs and a separator (ruled card 2). [marketing] */
  chooseParts: 'Choose parts…',
  /** The piece's level (drawings "A piece's window"). */
  piece: {
    /** The two kinds' hints (settled in the drawing). */
    hint: (division: string, kind: LeagueUseKind) => CLUB_SCREENS_WORDS.leagueTime.pieceHint(division, kind),
    open: (label: string) => `Open ${label}`,
    /** The piece's figure; an empty piece never reads "0 hours a week" (/marketing 2026-10-27). */
    figure: (minutes: number) => (minutes > 0 ? hoursAWeek(minutes) : 'No time yet'),
    ofDates: (n: number, of: number) => `${n} of ${of} dates`,
    giveAllBack: 'Give all of it back',
    /** The foot's count: parts and group ticks, never the dates inside them. */
    changes: (n: number) => pluralize(n, 'change'),
    cancel: 'Cancel',
    save: 'Save',
    saveFailed: 'The changes didn’t save. Try again.',
    /** The tick on a weekday's line and a stretch's heading, for a screen reader. */
    tickAll: (what: string) => `All of ${what}`,
    /** A part another division holds: a link to that piece (ruled card 5). */
    heldBy: (label: string) => `${label} ›`,
    /** The registrar's read when the piece holds nothing — k3's own sentence ("U12 has no game time yet."). */
    nothing: (division: string, kind: LeagueUseKind) => `${division} has no ${kind === 'games' ? 'game' : 'practice'} time yet.`,
  },
  /** The question on Save when practices still to come sit on time being given back (ruled card 6). [marketing] */
  ask: {
    title: (division: string, kind: LeagueUseKind, parts: number, all: boolean) => {
      const piece = `${possessive(division)} ${kind === 'games' ? 'games' : 'practice time'}`;
      return all ? `Give back all of ${piece}?` : `Give back ${pluralize(parts, 'part')} of ${piece}?`;
    },
    body: (minutes: number) => CLUB_SCREENS_WORDS.leagueTime.backTo(hoursAWeek(minutes)),
    note: (teams: readonly string[]) =>
      `${teamsWords(teams)} ${teams.length === 1 ? 'has' : 'have'} practices on this time. Saving removes the ones still to come. Past practices stay.`,
    confirm: (n: number) => `Save and remove ${pluralize(n, 'practice')}`,
    /** The club's schedule's one-date Use (tab 5): the question names the choice; one date has no past practices. */
    titleOneDate: (date: string, choice: string) => `Change ${date} to ${choice}?`,
    noteOneDate: (teams: readonly string[], practices: number) =>
      `${teamsWords(teams)} ${teams.length === 1 && practices === 1 ? 'has a practice' : teams.length === 1 ? 'has practices' : 'have practices'} on this date. Saving removes ${practices === 1 ? 'it' : 'them'}.`,
    confirmOneDate: (n: number) => `Change and remove ${pluralize(n, 'practice')}`,
  },
  /** The league admin in the club's schedule (drawings tab 5; ruled card 11). The rep note is SCHEDULE_SCREEN_WORDS'. */
  club: {
    /** Not "Schedules": a league admin has no Schedules page of their own (/marketing 2026-10-27). */
    eyebrow: 'The club’s schedule',
    back: 'House league’s time',
    legend: { houseLeague: 'House league', notUsed: CLUB_SCREENS_WORDS.leagueTime.notUsed, rep: 'A rep team', open: 'Open' },
    aRepTeam: 'A rep team',
    open: 'Open',
    houseLeague: (use: string) => `House league · ${use}`,
    where: 'Where',
    team: 'Team',
    heldBy: 'Held by',
    repeats: 'Repeats',
    use: 'Use',
    openNote: 'This time is open. An owner or an admin can give it to a team or house league.',
    /** The door at its end is House league's time. */
    useHint: (date: string) => `This changes ${date} only. To change every week, use `,
    weekLabel: 'The schedule, a week at a time',
    prevWeek: 'Previous week',
    nextWeek: 'Next week',
    loadFailed: 'This schedule didn’t load. Try again.',
    /** [marketing] a phone's week with no slots (a desk shows the rows, each day "—"). */
    emptyWeek: 'No time this week.',
    close: 'Close',
  },
  /** Choose parts…'s small step: which piece to open (ruled card 2). The button repeats the title, as the kit's windows do. */
  choose: {
    title: 'Choose parts',
    hint: 'Which time are you choosing parts for?',
    next: 'Choose parts',
  },
  /** The time line under the Schedule page's title (ruled card 8; settled except where marked). */
  line: {
    none: (division: string) => `${division} has no time from the club yet.`,
    door: 'House league’s time →',
    /** A phone's one line, fitting 390 wide (the door already says "time"). */
    phone: 'From the club’s schedule',
    /** Stage 8 (drawing tab 5): the division's game length, once one is set. [marketing] */
    gameLength: (minutes: number) => `Its game length is ${minutes} minutes.`,
  },
  /** Tools on the house-league Schedule page (ruled card 7). */
  tools: 'Tools',
  excel: 'Excel',
  csv: 'CSV',
  calendar: 'Calendar file',
} as const;

/** A part as the piece's level says it: "6:00–7:30 p.m. · Diamond 1" under its weekday's line ("Tuesdays"). */
export const piecePartWords = (p: Pick<PiecePart, 'start' | 'end' | 'place'>) => `${formatTimeRange(p.start, p.end)} · ${p.place}`;
export const pieceDayWords = (weekday: number) => weekdayPlural(weekday);

/** [marketing] The routes' refusals, one sentence each (`error`). */
export const LEAGUE_TIME_REFUSALS = {
  notFound: 'That season or division isn’t this club’s.',
  seasonClosed: 'This season is finished, so its time can’t change.',
  changed: 'House league’s time changed while you were looking. Here it is again.',
  badRequest: 'Pick the time to give, and who it goes to.',
  /** The club's schedule, when it isn't a final schedule house league holds time in. */
  scheduleNotFound: 'House league has no time in that schedule.',
  /** The club's schedule's one-date Use, when that slot changed (drawn tab 5, b2): the holder changed, not the clock. */
  changedOneDate: 'This slot changed while you were looking. Close this and open it again.',
} as const;
