/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * CUTTING A SLOT INTO PIECES — one rule for Practice time and for games (Scheduling end to end Stage 8, ask 13: S8·GL1,
 * S8·GL2, S8·GL11, ruled 2026-12-06; plan SCHEDULING_END_TO_END_PLAN.md §5 Stage 8).
 *
 * A slot holds as many pieces of N minutes as fit, back to back from its start (the floor). What is left at the end is left
 * empty, never a shorter piece. A slot shorter than one piece holds none. Each slot is cut on its own: two slots back to
 * back are never joined (S8·GL11). A slot that ends at midnight reads "00:00": its end is the next day's start.
 * Pure, client-safe.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

import { minutesToTime, timeToMinutes } from './schedule-conflict.ts';

const MIN = 60_000;

/** A slot's clock in minutes (an end at or before the start is the next day's), and how many pieces of `minutes` fit. */
export function cutClock(slot: { start: string; end: string }, minutes: number) {
  const startMin = timeToMinutes(slot.start), end = timeToMinutes(slot.end);
  const endMin = end <= startMin ? end + 24 * 60 : end;
  return { startMin, endMin, pieces: minutes > 0 ? Math.max(0, Math.floor((endMin - startMin) / minutes)) : 0 };
}

/** One piece of a slot: minutes from the slot's start, its clock and its instants. */
export interface SlotPiece { offset: number; start: string; end: string; startsAt: string; endsAt: string }

/** The pieces of a slot known by its instants, earliest first (none when the slot is shorter than a piece). The one loop:
 *  `cutSlot` adds the clock to these. */
export function cutInstants(slot: { startsAt: string; endsAt: string }, minutes: number): { offset: number; startsAt: string; endsAt: string }[] {
  const from = Date.parse(slot.startsAt), to = Date.parse(slot.endsAt);
  if (!Number.isFinite(from) || !Number.isFinite(to) || minutes <= 0) return [];
  const pieces = Math.max(0, Math.floor((to - from) / (minutes * MIN)));
  return Array.from({ length: pieces }, (_, k) => ({
    offset: k * minutes,
    startsAt: new Date(from + k * minutes * MIN).toISOString(),
    endsAt: new Date(from + (k + 1) * minutes * MIN).toISOString(),
  }));
}

/** The pieces of a slot known by its clock and its start: `cutInstants` over the clock's length, with each piece's clock. */
export function cutSlot(slot: { start: string; end: string; startsAt: string }, minutes: number): SlotPiece[] {
  const { startMin, endMin } = cutClock(slot, minutes);
  const from = Date.parse(slot.startsAt);
  if (!Number.isFinite(from)) return [];
  return cutInstants({ startsAt: slot.startsAt, endsAt: new Date(from + (endMin - startMin) * MIN).toISOString() }, minutes)
    .map(x => ({ ...x, start: minutesToTime(startMin + x.offset), end: minutesToTime(startMin + x.offset + minutes) }));
}

/** A piece's id: the slot's own id, and the minutes from its start ("…@45"). Stable between reads, so a plan's fingerprint
 *  made on one read is reproduced on the next. */
export const pieceId = (slotId: string, offset: number) => `${slotId}@${offset}`;
