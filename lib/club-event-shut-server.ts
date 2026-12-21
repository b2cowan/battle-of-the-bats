import 'server-only';
/**
 * The server's answer to "would a family be refused right now, and why?" (lib/club-event-shut.ts), for the club's own
 * screens. It asks the family page's rule (`paidShutReason`) of the same card read (`readEventCardClub`); it is its own file
 * because lib/club-event-money-server.ts never imports the card door.
 */
import { readEventCardClub } from './club-event-card-server';
import { readClubPaidFacts } from './club-event-money-server';
import { isPriced } from './club-event-price';
import { signupTakesChanges } from './club-event-signup';
import { paidShutReason, type ClubShutReason, type PaidShutReason } from './club-event-shut';
import { familiesSignUp, type ClubEvent } from './club-events';
import { readCampPriceFacts } from './club-camp-terms-server';
import { campsOpen } from './camps-open';
import { paidEventsOpen } from './paid-events-open';
import { tournamentToday } from './timezone';

/** A priced event families are meant to be able to sign up for now. */
const meantOpen = (e: ClubEvent): boolean => isPriced(e.paid) && familiesSignUp(e.signup) && signupTakesChanges(e);

/** Why this event refuses a family now; null when it doesn't (or isn't meant to take one). */
export async function readEventShut(orgId: string, event: ClubEvent, today = tournamentToday()): Promise<PaidShutReason | null> {
  // Board Ready Stage 7 Session 4: a priced camp's own reasons (its box asks the same facts).
  if (event.camp) return campsOpen() && signupTakesChanges(event) ? (await readCampPriceFacts(orgId, event, today))?.shut ?? null : null;
  if (!paidEventsOpen() || !meantOpen(event)) return null;
  const [way, club] = await Promise.all([readEventCardClub(orgId), readClubPaidFacts(orgId, today)]);
  return paidShutReason(event, way, club);
}

/** The reason shutting the club's priced events, for the Events list and the Overview: only while an upcoming one is actually
 *  shut, and never one event's own gap (`how_to_pay` speaks on that event's page). */
export async function readClubShut(orgId: string, events: ClubEvent[], today = tournamentToday()): Promise<ClubShutReason | null> {
  if (!paidEventsOpen()) return null;
  const open = events.filter(meantOpen);
  if (!open.length) return null;
  const [way, club] = await Promise.all([readEventCardClub(orgId), readClubPaidFacts(orgId, today)]);
  for (const e of open) {
    const reason = paidShutReason(e, way, club);
    if (reason && reason !== 'how_to_pay') return reason;
  }
  return null;
}
