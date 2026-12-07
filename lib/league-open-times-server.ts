import 'server-only';
import { maskProp } from './field-parts';
import { readLeagueBookingPool, type PoolRow } from './league-venue';
import { slotsUsedByHand, type OpenTimeSlot, type PoolBooking } from './league-open-times';

const DAY_MS = 24 * 60 * 60_000;

/**
 * S5·3c, read on the server (Scheduling end to end Stage 5): which of these game slots a league booking made by hand uses —
 * a league game or practice, any season, on the slot's place and time, holding no slot — from the pool the save's booking
 * check reads (`readLeagueBookingPool`, lib/league-venue.ts) by its rule (`slotsUsedByHand`). Only slots not yet over are
 * asked: one that has begun can still have a later game slot open (Stage 8), one that has ended cannot. The season's read, the
 * Open game slots figure, Generate and the save's choice of side all take it from here.
 * ⚠ A failed read THROWS: a read that failed must never say every slot is open (S5·5).
 */
export async function readSlotsUsedByHand(orgId: string, slots: readonly OpenTimeSlot[], nowMs = Date.now()): Promise<Map<string, string[]>> {
  const ahead = slots.filter(s => Date.parse(s.endsAt ?? s.startsAt) > nowMs);
  if (!ahead.length) return new Map();
  const starts = ahead.map(s => Date.parse(s.startsAt));
  const pool = await readLeagueBookingPool(orgId,
    new Date(Math.min(...starts) - DAY_MS).toISOString(), new Date(Math.max(...starts) + DAY_MS).toISOString());
  const booking = (kind: 'game' | 'practice') => (r: PoolRow): PoolBooking => ({
    id: r.id, kind, startsAt: r.scheduled_at, endsAt: r.ends_at ?? null, status: r.status,
    orgVenueId: r.org_venue_id, orgVenueFacilityId: r.org_venue_facility_id, ...maskProp(r.section_mask), location: r.location,
    slotUseId: r.slot_use_id ?? null,
  });
  return slotsUsedByHand(ahead, [...pool.games.map(booking('game')), ...pool.practices.map(booking('practice'))]);
}

/** The slots with their `usedBy` filled in (absent where none uses them). Throws on a failed read. */
export async function withSlotUse<S extends OpenTimeSlot>(orgId: string, slots: readonly S[]): Promise<S[]> {
  const used = await readSlotsUsedByHand(orgId, slots);
  return slots.map(s => (used.has(s.slotId) ? { ...s, usedBy: used.get(s.slotId)! } : s));
}
