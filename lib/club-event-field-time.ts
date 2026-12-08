/**
 * A CLUB EVENT'S FIELD TIME — the pure rules (Board Ready Stage 5 Part 2, Session 2; plan BOARD_READY_PLAN.md §5 Stage 5,
 * round 1 ask 4 and Part 2 Session 1 rulings 2, 4, 7 and 8, all ruled A 2026-11-27; drawing BOARD_READY_STAGE5_P2_DRAWINGS.html
 * tab 2). The window's "Fields for this event" (was "Field time from your permit") rows, the event page's and the calendar's Field time line, and the
 * window's footer line all read one statement of:
 *
 *   · ONE ROW PER FIELD AND TIME (ruling 2): "Diamond 2, 10:00 a.m.–1:00 p.m.". A split field is offered WHOLE only —
 *     "Field 1 (whole), 8:00–10:00 a.m." — when its slots at that same start and end cover every part; ticking it takes
 *     every part. With one part held the row can't be ticked and says whose ("Quarter B is 11U AA’s at this time. An event
 *     takes the whole field."). Parts at different times aren't offered.
 *   · AN EVENT TAKES ONLY OPEN TIME (ruling 4): a slot a team, house league or another event holds says who has it and
 *     can't be ticked; the club frees it on that schedule first (the hint names the schedule, the /marketing pass of
 *     Session 1: "13U AAA has this time. Give it to the event on Spring 2027 to use it.").
 *   · THE FOOTER says what the event takes, in one quiet line, never joined to another (ruling 13's footer rule).
 *
 * The time of day is not a filter: every slot that day is listed (the drawing), earliest first, by field. Pure and
 * client-safe; the server reads the slots (`lib/club-event-field-time-server.ts`) and the database is the floor (mig 562).
 */
import { formatTimeRange, isUuid, joinWithAnd, pluralize, possessive } from './utils';
import { utcToZonedInputs } from './timezone';
import { partLabel, tickLabel, WHOLE, type FieldSections } from './field-parts';
import { formatShortWeekdayDate } from './timezone';
import { EVENTS_WORDS } from './club-events-words';

/** Who holds a slot, as the window says it. */
export type FieldHolder =
  | { kind: 'open' }
  | { kind: 'teams'; names: string[] }
  | { kind: 'house_league' }
  | { kind: 'event'; eventId: string; name: string };

/** One schedule slot at the event's venue on one of its days. */
export interface FieldSlot {
  slotId: string;
  scheduleId: string;
  scheduleName: string;
  /** The club day (YYYY-MM-DD). */
  day: string;
  facilityId: string | null;
  facilityName: string;
  /** How the field splits (1 when not split). */
  sections: FieldSections;
  /** The part the slot stands on (0 = the whole field). */
  mask: number;
  startMs: number;
  endMs: number;
  holder: FieldHolder;
}

/** One row of the window: a field and a time on one schedule. */
export interface FieldRow {
  key: string;
  day: string;
  /** "Diamond 2, 10:00 a.m.–1:00 p.m.", "Field 1 (whole), 8:00–10:00 a.m.". */
  label: string;
  /** The field's words alone ("Diamond 2", "Field 1 (whole)"): the footer's "on Diamond 2". */
  field: string;
  /** Every slot the row takes (a split field's every part). */
  slotIds: string[];
  /** open: can be ticked · mine: this event holds it (ticked) · held: someone else has it (can't be ticked). */
  state: 'open' | 'mine' | 'held';
  hint: string;
  startMs: number;
  /** Who holds it, when `held` (the window keeps it out of the ticks). */
  heldBy?: string;
}

export interface FieldTimeDay {
  day: string;
  /** "Sat, Apr 24". */
  dayWords: string;
  rows: FieldRow[];
  /** Ruling 8's line, when the venue is on a permit that day and no schedule has a slot there. */
  noSchedule: string | null;
}

export interface FieldTimeRead {
  /** False: the venue is on no permit and no schedule those days, so the window shows no section at all. */
  shown: boolean;
  days: FieldTimeDay[];
}

export const FIELD_TIME_WORDS = {
  /** Retitled by the Scheduling simplicity pass (ruling 9 / A1, owner 2026-12-07): the list stays; "permit" is read only by
   *  someone who can open Permits, and anyone who opens Events reads this. */
  title: 'Fields for this event',
  /** Under the list (the drawing). */
  onlyOpen: 'Only open time can be taken. No team is billed for it.',
  open: (schedule: string) => `Open on ${schedule}`,
  wholeOpen: (parts: number, schedule: string) => `${parts === 2 ? 'Both sides' : `All ${parts} quarters`} open on ${schedule}`,
  teams: (names: readonly string[], schedule: string) =>
    `${joinNames(names)} ${names.length === 1 ? 'has' : 'have'} this time. Give it to the event on ${schedule} to use it.`,
  houseLeague: (schedule: string) => `House league has this time on ${schedule}. Give it to the event there to use it.`,
  /** (not drawn; /marketing 2026-11-28) another event holds the slot: its free-text name quoted, as the asks quote it. */
  otherEvent: (event: string, schedule: string) => `“${event}” has this time on ${schedule}.`,
  /** One part held of a whole field (ruling 2). */
  partHeld: (part: string, holder: string) => `${part} is ${possessive(holder)} at this time. An event takes the whole field.`,
  /** Ruling 8: the venue is on a permit that day but no schedule has a slot there. */
  noSchedule: (venue: string, day: string) =>
    `No schedule has ${venue} on ${day} yet. Once one does, give the event its time from that schedule’s “Give it to” list.`,
  /** The footer line (ruling 13's footer: one quiet line, never joined to the listing line). */
  takes: (rows: readonly Pick<FieldRow, 'label' | 'field'>[]): string | null => {
    if (!rows.length) return null;
    if (rows.length === 1) return `Takes ${rows[0].label}`;
    const fields = [...new Set(rows.map(r => r.field))];
    return fields.length === 1
      ? `Takes ${pluralize(rows.length, 'slot')} on ${fields[0]}`
      : `Takes ${pluralize(rows.length, 'slot')} on ${pluralize(fields.length, 'field')}`;
  },
  /** Ruling 7, after a new day or venue let go of time (the window's one line, the drawing's tab 2). */
  letGo: (rows: readonly { field: string; day: string; from: string; to: string }[], moved: 'day' | 'place'): string | null => {
    if (!rows.length) return null;
    const now = moved === 'day' ? 'The event is on another day now.' : 'The event is at another place now.';
    if (rows.length === 1) {
      const r = rows[0];
      // A time already ends in "p.m.", which is its own full stop.
      return `${r.field} on ${r.day} is open again from ${r.from} to ${r.to}${r.to.endsWith('.') ? '' : '.'} ${now}`;
    }
    return `The ${rows.length} slots the event held are open again. ${now}`;
  },
  failed: 'The field time didn’t load.',
  taken: 'Someone just took that time on its schedule. Choose another.',
  saveFailed: 'That didn’t save. Try again.',
  /** (not drawn) A tick on a cancelled event. */
  cancelled: 'A cancelled event holds no field time. Put it back first.',
} as const;

const joinNames = (names: readonly string[]): string => joinWithAnd([...names]);

/** The ticks a route was sent: at most 200 slot ids, each a uuid, or null for a bad body (the add and the edit read it). */
export function parseSlotIds(value: unknown): string[] | null {
  return Array.isArray(value) && value.length <= 200 && value.every(x => typeof x === 'string' && isUuid(x)) ? [...new Set(value as string[])] : null;
}

const hm = (ms: number) => utcToZonedInputs(new Date(ms).toISOString()).time;

/** "10:00 a.m.–1:00 p.m." */
export const slotTimeWords = (startMs: number, endMs: number): string => formatTimeRange(hm(startMs), hm(endMs));

/** The holder of a slot in a part-held hint's words. */
function holderName(h: FieldHolder): string {
  if (h.kind === 'teams') return joinNames(h.names);
  if (h.kind === 'house_league') return 'House league';
  if (h.kind === 'event') return h.name;
  return '';
}

function hintOf(h: FieldHolder, schedule: string): string {
  if (h.kind === 'teams') return FIELD_TIME_WORDS.teams(h.names, schedule);
  if (h.kind === 'house_league') return FIELD_TIME_WORDS.houseLeague(schedule);
  if (h.kind === 'event') return FIELD_TIME_WORDS.otherEvent(h.name, schedule);
  return FIELD_TIME_WORDS.open(schedule);
}

const ALL_QUARTERS = 15;
const quarters = (mask: number) => (mask === WHOLE ? ALL_QUARTERS : mask);

/**
 * The window's rows for one event (`eventId`; null while it is being added), from the slots at its venue on its days:
 * earliest first, then by field. A split field's parts at one start and end are ONE whole-field row when together they
 * cover the field, else not offered (ruling 2). A slot that stands on the whole of a split field is that row by itself.
 */
export function fieldRows(slots: readonly FieldSlot[], eventId: string | null): FieldRow[] {
  const mineOf = (h: FieldHolder) => h.kind === 'event' && eventId !== null && h.eventId === eventId;
  const groups = new Map<string, FieldSlot[]>();
  for (const s of slots) {
    // A field not split: every slot is its own row. A split field: its slots at one time on one schedule group.
    const k = s.sections === 1 || s.mask === WHOLE
      ? `slot:${s.slotId}`
      : `${s.scheduleId}|${s.facilityId ?? ''}|${s.startMs}|${s.endMs}`;
    (groups.get(k) ?? groups.set(k, []).get(k)!).push(s);
  }
  const rows: FieldRow[] = [];
  for (const [key, list] of groups) {
    const first = list[0];
    const covered = list.reduce((m, s) => m | quarters(s.mask), 0);
    if (covered !== ALL_QUARTERS) continue; // parts that don't make the whole field at this time aren't offered
    const field = tickLabel(first.facilityName, WHOLE, first.sections);
    const label = `${field}, ${slotTimeWords(first.startMs, first.endMs)}`;
    const others = list.filter(s => s.holder.kind !== 'open' && !mineOf(s.holder));
    const mine = list.filter(s => mineOf(s.holder));
    const split = first.sections !== 1 && first.mask !== WHOLE;
    let state: FieldRow['state'];
    let hint: string;
    if (others.length) {
      state = 'held';
      const h = others[0];
      hint = split
        ? FIELD_TIME_WORDS.partHeld(partLabel(h.mask, h.sections) ?? 'Part of the field', holderName(h.holder))
        : hintOf(h.holder, h.scheduleName);
    } else {
      state = mine.length ? 'mine' : 'open';
      hint = split ? FIELD_TIME_WORDS.wholeOpen(first.sections === 2 ? 2 : 4, first.scheduleName) : FIELD_TIME_WORDS.open(first.scheduleName);
    }
    rows.push({
      key, day: first.day, label, field, slotIds: list.map(s => s.slotId).sort(), state, hint, startMs: first.startMs,
      ...(others.length ? { heldBy: holderName(others[0].holder) } : {}),
    });
  }
  return rows.sort((a, b) => a.day.localeCompare(b.day) || a.startMs - b.startMs || a.label.localeCompare(b.label, 'en-CA', { numeric: true }));
}

/** Ruling 12's amber line for an event a closure meets ("Lions Park is closed that day."). The closure's own line is never
 *  quoted (walk §589 call 1). */
export function eventClosedLine(event: { startsOn: string; endsOn: string }, c: { place: string | null; day: string }): string {
  const when = event.startsOn === event.endsOn ? 'that day' : `on ${formatShortWeekdayDate(c.day)}`;
  return EVENTS_WORDS.page.closed(c.place, when);
}

/** One line of an event's own field time. */
export interface HeldLine { label: string; field: string; schedule: string; day: string }

/** The event's own field time as one line each ("Diamond 2, 10:00 a.m.–1:00 p.m."), with its schedule: the event page,
 *  the calendar window. A split field's parts the event holds at one time read as the whole field. */
export function heldLines(slots: readonly FieldSlot[], eventId: string): HeldLine[] {
  const mine = slots.filter(s => s.holder.kind === 'event' && s.holder.eventId === eventId);
  const rows = fieldRows(mine, eventId);
  const inRow = new Set(rows.flatMap(r => r.slotIds));
  // A part it holds without the rest of its field (given from the schedule): said as that part.
  const parts = mine.filter(s => !inRow.has(s.slotId)).map(s => {
    const field = tickLabel(s.facilityName, s.mask, s.sections);
    return { label: `${field}, ${slotTimeWords(s.startMs, s.endMs)}`, field, day: s.day, schedule: s.scheduleName, startMs: s.startMs };
  });
  return [
    ...rows.map(r => ({ label: r.label, field: r.field, day: r.day, schedule: mine.find(s => r.slotIds.includes(s.slotId))?.scheduleName ?? '', startMs: r.startMs })),
    ...parts,
  ].sort((a, b) => a.day.localeCompare(b.day) || a.startMs - b.startMs).map(({ startMs: _, ...line }) => line);
}
