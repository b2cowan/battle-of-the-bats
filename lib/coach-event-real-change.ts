/**
 * coach-event-real-change.ts — WHAT A COACH'S SAVE TELLS FAMILIES ABOUT (Scheduling simplicity pass §6b, owner 2026-12-11).
 *
 * ⚖ The rule: connected families are told when a cancel, a put-back, a date, a start or end time, a place, or what is on the
 * club's time (a practice made a home game, or a practice again) changes. Never for notes, uniform, tags, arrival time,
 * opponent, attendance or a score; a save that moves nothing is silent. Decided by comparing the event BEFORE and AFTER the
 * save, never by what the form sent (the form re-sends every field on every save, and a date can come back in another text
 * form for the same instant).
 *
 * ⚠ ONE DEFINITION for both sides: the coach's events PATCH (one date and a series) decides from it whether to notify, and
 * the pencil and the Cancel / Put it back questions decide from it whether to show the "Tell connected families" tick. A
 * test imports it from both (`tests/unit/coach-event-real-change.test.ts`). Change who is told here, and both follow.
 *
 * The choice (§6b ruling 2): the request carries `notifyFamilies`; absent means on (an older tab behaves as before), and a
 * tick left on over no real change sends nothing (`shouldTellFamilies`).
 *
 * Client-safe: pure, no server imports.
 */
import { wallClockStringToUtc } from './timezone.ts';

/** The facts of a coach's event that the rule reads. Any field left out is read as "not part of this comparison". */
export interface EventWhenWhere {
  status?: string | null;
  startsAt?: string | null;
  endsAt?: string | null;
  eventType?: string | null;
  location?: string | null;
  locationAddress?: string | null;
  fieldNumber?: string | null;
  placeId?: string | null;
  orgVenueId?: string | null;
  orgVenueFacilityId?: string | null;
}

/** What families are told; each maps one-to-one onto a `FamilyGameUpdateKind`. */
export type RealChange = 'cancelled' | 'reinstated' | 'schedule_change' | 'now_game' | 'now_practice';

/** An instant, whatever text form it came in ("2026-12-12T18:00" wall clock, or a stored UTC string). */
function instant(v: string | null | undefined): number | null {
  if (!v) return null;
  const ms = Date.parse(wallClockStringToUtc(v) ?? v);
  return Number.isNaN(ms) ? null : ms;
}

/** Typed words compared as a family reads them: trimmed, inner runs of spaces as one, empty = none. */
const words = (v: string | null | undefined) => (v ?? '').replace(/\s+/g, ' ').trim() || null;
const ref = (v: string | null | undefined) => v || null;

/** The start or the end moved to another instant (a date change moves the start). */
export function movesWhen(before: EventWhenWhere, after: EventWhenWhere): boolean {
  return instant(before.startsAt) !== instant(after.startsAt) || instant(before.endsAt) !== instant(after.endsAt);
}

/**
 * The place changed. Judged on the links where there are links, as house league's `classifyScheduleChange` does: on one of
 * the club's venues the venue and its facility decide (the club's words are copied onto the booking, so a rename is not a
 * move); on the team's own place the place and the field within it decide; typed words decide only where neither side has
 * a link. Gaining or losing a link is a move.
 */
export function movesWhere(before: EventWhenWhere, after: EventWhenWhere): boolean {
  const bVenue = ref(before.orgVenueId), aVenue = ref(after.orgVenueId);
  if (bVenue || aVenue) {
    return bVenue !== aVenue || ref(before.orgVenueFacilityId) !== ref(after.orgVenueFacilityId);
  }
  const bPlace = ref(before.placeId), aPlace = ref(after.placeId);
  if (bPlace || aPlace) {
    return bPlace !== aPlace || words(before.fieldNumber) !== words(after.fieldNumber);
  }
  return words(before.location) !== words(after.location)
    || words(before.locationAddress) !== words(after.locationAddress)
    || words(before.fieldNumber) !== words(after.fieldNumber);
}

const kindOf = (t: string | null | undefined) => (t === 'league_game' ? 'game' : t === 'practice' ? 'practice' : null);

/**
 * THE RULE. `nowMs` is "now": what is on the club's time changing tells no one about a date already past (rep home games
 * ruling 16); a move, a cancel and a put-back are told whatever the date, as before.
 */
export function realChange(before: EventWhenWhere, after: EventWhenWhere, nowMs: number): RealChange | null {
  const wasOff = before.status === 'cancelled';
  const isOff = after.status === 'cancelled';
  if (!wasOff && isOff) return 'cancelled';
  if (wasOff && !isOff) return 'reinstated';
  // Nothing more is said of an event that is off: putting it back tells families, with its details as they then stand.
  if (isOff) return null;
  if (movesWhen(before, after) || movesWhere(before, after)) return 'schedule_change';
  const was = kindOf(before.eventType), is = kindOf(after.eventType);
  if (was && is && was !== is) {
    const start = instant(before.startsAt);
    if (start !== null && start < nowMs) return null;
    return is === 'game' ? 'now_game' : 'now_practice';
  }
  return null;
}

/** Notify only when the save really changed something families are told about AND the coach left the tick on.
 *  The request's choice: absent means on (an older tab tells families as it always did); only an explicit false is off. */
export function shouldTellFamilies(change: RealChange | null, body: { notifyFamilies?: unknown } | null | undefined): change is RealChange {
  return change !== null && body?.notifyFamilies !== false;
}
