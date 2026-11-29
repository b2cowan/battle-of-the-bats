/**
 * A CLUB EVENT'S PUBLIC PAGE — the pure rules (Board Ready Stage 5 Part 3 Session 2; Session 1 rulings 2, 3, 4 and 7, all A
 * 2026-11-28; drawing BOARD_READY_STAGE5_P3_DRAWINGS.html tabs 1–4 and 9). No server imports, so the page, its card, the
 * sitemap, the season schedule's row and the unit tests read one statement of: what an address looks like, which state the
 * page is in, and the words it says.
 *
 *   · ruling 2 — the address is /{club}/events/{name}-{year}, made once by the database (mig 568), never rebuilt here.
 *   · ruling 3 — the page is in one of three states: coming, cancelled (the page stays under its notice, no sign-up) and,
 *     from the day after the last day, ended (nothing of the event, one door). Every address that shows nothing — a Club
 *     staff event, a deleted one, an unknown one, a plan without Events, the hold — is the club site's page-not-found, and
 *     never reaches these rules.
 *   · ruling 4 — only a coming page is in the sitemap and indexed; the preview line is the day and the place, never About.
 */
import { eventDayLine, type ClubEvent } from './club-events';

/** The shape mig 568 makes (`club_event_addresses_slug_shape`): lower-case words and digits joined by single hyphens. */
const EVENT_SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export function isEventSlug(slug: string): boolean {
  return slug.length <= 100 && EVENT_SLUG.test(slug);
}

/** The page's path inside the club's site (an `orgLinks` href, or `/{club}` + this). */
export const eventPagePath = (slug: string): string => `/events/${slug}`;

export type PublicEventState = 'coming' | 'cancelled' | 'ended';

/** Which page an Everyone event's address shows today (a club day). Ended wins: a cancelled event's page ends too. */
export function publicEventState(e: Pick<ClubEvent, 'endsOn' | 'cancelledAt'>, today: string): PublicEventState {
  if (today > e.endsOn) return 'ended';
  return e.cancelledAt ? 'cancelled' : 'coming';
}

/** In the sitemap and indexed (ruling 4): a coming event only (full and closed, Session 3's, are coming too). */
export const eventIsSearchable = (state: PublicEventState): boolean => state === 'coming';

export const PUBLIC_EVENT_WORDS = {
  /** The cancelled page's notice, above the event (drawing tab 3). */
  cancelled: (club: string) => `Cancelled. ${club} cancelled this event.`,
  /** The ended page (drawing tab 3, as the club website drawing's tab 4 drew it). */
  endedTitle: 'This event has ended',
  endedLine: (club: string) => `See what’s coming up at ${club}.`,
  home: (club: string) => `${club} home`,
  directionsTo: (place: string) => `Directions to ${place}`,
} as const;

/** The link preview's line (ruling 4): "Sat, Jun 26, 2027 at Riverdale Legion Hall". Never About. */
export function eventPreviewLine(e: Pick<ClubEvent, 'startsOn' | 'endsOn' | 'location'>): string {
  return `${eventDayLine(e)} at ${e.location}`;
}
