/**
 * A CAMP SIGN-UP'S "YOUR SIGN-UP" LINK (Board Ready Stage 7 Session 3, C16; mig 666). Signed, never stored: the event
 * sign-up link's scheme (`lib/club-event-signup-link.ts`) with its OWN message, so an event sign-up's token can never be read
 * as a camp sign-up's, nor the other way.
 *
 *   token   = {sign-up id, base64url, 22} . {HMAC-SHA256 over the message, first 16 bytes, 22} [ . {version} ]
 *   message = "camp-signup:{sign-up id}" at version 0, "camp-signup:{sign-up id}:v{n}" at version n ≥ 1
 *   link    = {origin}/{club slug}/events/{camp address}/your-sign-up/{token}   (the event's own address: the page reads the kind)
 *
 * Whether the version is still the row's, and whether the link has run out (30 days after the camp), is the one door's question
 * (`lib/club-camp-signup-server.ts` `openCampSignup`); never read a token anywhere else.
 *
 * Pure (Node's crypto, no database). The secret is `PAY_LINK_SECRET`, shared with the other family links. No secret → no link
 * → no button, never a dead one.
 */
import { eventSignupPath, signedSignupLink } from './club-event-signup-link';
import { payLinkSecret } from './team-pay-link';
import { tournamentToday } from './timezone';

const CAMP_LINK = signedSignupLink('camp-signup');
export const signCampSignupToken = CAMP_LINK.sign;
export const readCampSignupToken = CAMP_LINK.read;

/** The family's Your sign-up path, without the origin (the event's own address). */
export const campSignupPath = eventSignupPath;

/** The token at the sign-up's `link_version`, or null when the environment has no secret. */
export function campSignupToken(signupId: string, version: number): string | null {
  const secret = payLinkSecret();
  return secret ? signCampSignupToken(signupId, secret, version) : null;
}

/**
 * A PAID CAMP'S RECEIPTS, once its sign-up is gone (Session 4, C13; drawing tab 9). The same address, its own message, so neither
 * link opens the other. The id is the paid record's, and the number a sign-up's link keeps its version in is here the day the link
 * stops (days since 1970), so a link runs out by itself 30 days after it was sent and "Email me my link" sends a fresh one.
 */
const RECEIPTS_LINK = signedSignupLink('camp-receipts');
export const CAMP_RECEIPTS_LINK_DAYS = 30;
const dayNumber = (day: string) => Math.floor(Date.parse(`${day}T00:00:00Z`) / 86_400_000);
const dayOfNumber = (n: number) => new Date(n * 86_400_000).toISOString().slice(0, 10);

export function campReceiptsToken(recordId: string, today = tournamentToday()): string | null {
  const secret = payLinkSecret();
  return secret ? RECEIPTS_LINK.sign(recordId, secret, dayNumber(today) + CAMP_RECEIPTS_LINK_DAYS) : null;
}
/** The record a receipts link opens and its last day, or null: forged, another link's, or run out. */
export function readCampReceiptsToken(token: string, today = tournamentToday()): { recordId: string; until: string } | null {
  const secret = payLinkSecret();
  const read = secret ? RECEIPTS_LINK.read(token, secret) : null;
  return read && read.version >= dayNumber(today) ? { recordId: read.signupId, until: dayOfNumber(read.version) } : null;
}

export { payLinkSecret };
