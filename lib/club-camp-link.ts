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

export { payLinkSecret };
