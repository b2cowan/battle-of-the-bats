/**
 * club-slot-event.ts — is this team event the CLUB'S booking (Club Tier Stage 11a, mig 326; Stage 11 Ask 1, Asks 16–17)?
 * Dependency-free, as `isMirroredEvent` is, so the coach's routes, the coach's screens and the guards read one predicate.
 *
 * Time the club gave a team arrives as a practice on the team's schedule — the published-tournament-game pattern: its
 * time and place are the club's (written at Finalize, changed at Send the changes, never on read). The coach keeps arrival,
 * notes, uniform, links, tags, attendance, the lineup and the practice plan, and can HAND IT BACK
 * (`/api/coaches/…/events/[eventId]/hand-back`).
 *
 * ⚖ Scheduling simplicity pass, Session B (rep home games rulings 7, 11–14; pass asks 6, 7, 10): what happens ON the time is
 * the coach's. They can make the practice a home game and back (`lib/club-time-event.ts`), and cancel it and put it back,
 * the team keeping the time. The server refuses the rest, not just the screen.
 */

/** The club's time: an event with a club schedule slot. ONE named predicate — when "the club's" needs a second
 *  condition, it changes here. */
export function isClubSlotEvent(event: { clubScheduleSlotId?: string | null } | null | undefined): boolean {
  return Boolean(event?.clubScheduleSlotId);
}

/**
 * The API fields a coach may NOT write on the club's time — its WHEN and WHERE, and the name the product derives from what
 * is on it. Since Session B what is on the time (practice or home game, the opponent, the score, the scrimmage box) and
 * whether it happens (Cancel, Put it back) are the coach's, through `clubEventChange`.
 */
export const CLUB_OWNED_API_FIELDS = [
  'name', 'startsAt', 'endsAt', 'location', 'locationAddress', 'fieldNumber',
  'placeId', 'orgVenueId', 'orgVenueFacilityId',
] as const;

/** [marketing] The coach's refusals (pass ask 10: no schedule's name, which means nothing to a coach). */
export const CLUB_SLOT_REFUSALS = {
  change: 'Only the club can move or remove this time. You can still set arrival, notes, uniform, links and tags, make it a home game or a practice, cancel it, and take attendance or plan it. If you won’t use it, hand it back.',
  remove: 'Only the club can move or remove this time. If you won’t use it, hand it back and the club can give it to another team.',
} as const;
