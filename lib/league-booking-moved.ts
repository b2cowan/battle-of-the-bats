/**
 * WHEN A HAND BOOKING IS ASKED WHERE IT MAY GO (Scheduling end to end Stage 6, ruling 10, S6·4a): when it is added or
 * moved, never when it stands as it was. ONE rule for the saves and for the live line under Where: that line greys
 * Create and ✓ (owner 2026-12-01), so it must never refuse a save the server would take. Pure.
 */
export interface BookedAt {
  startsAt: string | null;
  endsAt: string | null;
  orgVenueId: string | null;
  orgVenueFacilityId: string | null;
  /** The place's words: compared only for a typed place (no venue from the library). */
  location: string | null;
}

/** An instant, compared as one (a stored timestamp and a built one spell the same moment differently). */
const at = (v: string | null) => (v === null || v === undefined ? null : Date.parse(v));

/** A game moves when its start, venue or facility changes; a new end time moves nothing. */
export function gameStartOrPlaceMoved(
  was: Pick<BookedAt, 'startsAt' | 'orgVenueId' | 'orgVenueFacilityId'>,
  now: Pick<BookedAt, 'startsAt' | 'orgVenueId' | 'orgVenueFacilityId'>,
): boolean {
  return at(was.startsAt) !== at(now.startsAt) || (was.orgVenueId ?? null) !== (now.orgVenueId ?? null)
    || (was.orgVenueFacilityId ?? null) !== (now.orgVenueFacilityId ?? null);
}

/**
 * A practice moves when its start, end or place changes. A picked place is its venue and facility (its words are a label
 * of their names, which a rename changes); a typed one is its words.
 */
export function practiceMoved(was: BookedAt, now: BookedAt): boolean {
  return gameStartOrPlaceMoved(was, now) || at(was.endsAt) !== at(now.endsAt)
    || (!now.orgVenueId && (now.location ?? null) !== (was.location?.trim() || null));
}

/**
 * Whether the live check asks where a game may go: a new one, one coming back on (the only form a postponed or cancelled
 * game opens puts it back), or one this edit moves. An edit whose game couldn't be read is not asked; the save still is.
 */
export function gameIsAsked(
  edit: boolean,
  standing: (Pick<BookedAt, 'startsAt' | 'orgVenueId' | 'orgVenueFacilityId'> & { status: string }) | null,
  now: Pick<BookedAt, 'startsAt' | 'orgVenueId' | 'orgVenueFacilityId'>,
): boolean {
  if (!edit) return true;
  if (!standing) return false;
  return standing.status === 'postponed' || standing.status === 'cancelled' || gameStartOrPlaceMoved(standing, now);
}

/**
 * The dates of a practice add or edit the live check asks about: every date of a new one, and of an edit those it moves.
 * An edit sends its ids and its dates in one order. An edit whose practices couldn't be read is not asked at all.
 */
export function practiceDatesAsked(
  dates: readonly { startsAt: string | null; endsAt: string | null }[],
  editedIds: readonly string[],
  standing: readonly (BookedAt & { id: string })[],
  place: Pick<BookedAt, 'orgVenueId' | 'orgVenueFacilityId' | 'location'>,
): { startsAt: string; endsAt: string | null }[] {
  if (editedIds.length && !standing.length) return [];
  return dates.flatMap(({ startsAt, endsAt }, i) => {
    if (!startsAt) return [];
    const was = standing.find(r => r.id === editedIds[i]);
    return was && !practiceMoved(was, { startsAt, endsAt, ...place }) ? [] : [{ startsAt, endsAt }];
  });
}
