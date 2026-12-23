/**
 * A CLUB EVENT SIGN-UP'S "YOUR SIGN-UP" LINK (Board Ready Stage 5 Part 3, ruling 5; mig 569). Signed, never stored: the house
 * league link's scheme (`lib/league-pay-link.ts`) with its OWN message, so a family's league token can never be read as an
 * event sign-up's, nor the other way.
 *
 *   token   = {sign-up id, base64url, 22} . {HMAC-SHA256 over the message, first 16 bytes, 22} [ . {version} ]
 *   message = "event-signup:{sign-up id}" at version 0, "event-signup:{sign-up id}:v{n}" at version n ≥ 1
 *   link    = {origin}/{club slug}/events/{event address}/your-sign-up/{token}
 *
 * Whether the version is still the row's, and whether the link has run out (30 days after the event), is the one door's
 * question (`lib/club-event-signup-server.ts` `openEventSignup`); never read a token anywhere else.
 *
 * Pure (Node's crypto, no database). The secret is `PAY_LINK_SECRET`, shared with the other family links. No secret → no link
 * → no button, never a dead one.
 */
import { createHmac, randomBytes, timingSafeEqual } from 'crypto';
import { payLinkSecret } from './team-pay-link';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TOKEN = /^([A-Za-z0-9_-]{22})\.([A-Za-z0-9_-]{22})(?:\.([1-9][0-9]{0,5}))?$/;

/** A family's reference: eight characters they can read back, to quote to the club (it opens nothing). */
export const newSignupReference = (): string => randomBytes(4).toString('hex').toUpperCase();

/** One signed sign-up link scheme per kind of sign-up: the message prefix is what keeps one kind's token from opening another's. */
// `salt` (camp receipts only, Session 5 second half): a number signed into the message but NOT written in the token, so a link can
// be cancelled by moving the row's number on; the reader reads the row first (`idOfSignupToken`) and checks with its number. 0 signs
// the message as before, so every link already sent still reads.
export function signedSignupLink(prefix: 'event-signup' | 'camp-signup' | 'camp-receipts') {
  const signature = (signupId: string, version: number, secret: string, salt = 0): Buffer => {
    const message = `${prefix}:${signupId.toLowerCase()}${version > 0 ? `:v${version}` : ''}${salt > 0 ? `:r${salt}` : ''}`;
    return createHmac('sha256', secret).update(message).digest().subarray(0, 16);
  };
  return {
    sign(signupId: string, secret: string, version = 0, salt = 0): string {
      if (!UUID.test(signupId)) throw new Error('A sign-up link needs a sign-up id.');
      if (!Number.isInteger(version) || version < 0 || version > 999999) throw new Error('A sign-up link needs a whole version.');
      const id = Buffer.from(signupId.replace(/-/g, ''), 'hex').toString('base64url');
      return `${id}.${signature(signupId, version, secret, salt).toString('base64url')}${version > 0 ? `.${version}` : ''}`;
    },
    /** The sign-up and version a token names, or null for anything forged, mangled, another link's token, or another secret's. */
    read(token: string, secret: string, salt = 0): { signupId: string; version: number } | null {
      const m = TOKEN.exec(token);
      const id = m && idOfPart(m[1]);
      if (!m || !id) return null;
      const version = m[3] ? Number(m[3]) : 0;
      const given = Buffer.from(m[2], 'base64url');
      const want = signature(id, version, secret, salt);
      return given.length === want.length && timingSafeEqual(given, want) ? { signupId: id, version } : null;
    },
  };
}

/** The id a token names, UNCHECKED: only to find the row whose number a salted link is then read with. Null when mangled. */
export function idOfSignupToken(token: string): string | null {
  const m = TOKEN.exec(token);
  return m && idOfPart(m[1]);
}

/** A token's first part back to the uuid it encodes, or null. */
function idOfPart(part: string): string | null {
  const hex = Buffer.from(part, 'base64url').toString('hex');
  if (hex.length !== 32) return null;
  const id = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  return UUID.test(id) ? id : null;
}

const EVENT_LINK = signedSignupLink('event-signup');
export const signEventSignupToken = EVENT_LINK.sign;
export const readEventSignupToken = EVENT_LINK.read;

/**
 * Whose link two tokens are: true only when both are signed and name the same sign-up (any version). For one question only, the
 * your-sign-up page's return from Stripe (Online payments, one standard, Stage 0 B17): a payment is said only on the link it was
 * paid from. Whether a link still OPENS stays the one door's question (`openEventSignup`).
 */
export function sameSignupLink(a: string, b: string): boolean {
  const secret = payLinkSecret();
  const x = secret ? readEventSignupToken(a, secret) : null;
  const y = secret ? readEventSignupToken(b, secret) : null;
  return !!x && !!y && x.signupId.toLowerCase() === y.signupId.toLowerCase();
}

/** The sign-up a token names, for the same one question as `sameSignupLink`; null for anything unsigned. */
export function signupOfLink(token: string): string | null {
  const secret = payLinkSecret();
  return (secret ? readEventSignupToken(token, secret)?.signupId.toLowerCase() : null) ?? null;
}

/** The family's Your sign-up path, without the origin. */
export function eventSignupPath(orgSlug: string, eventSlug: string, token: string): string {
  return `/${encodeURIComponent(orgSlug)}/events/${encodeURIComponent(eventSlug)}/your-sign-up/${token}`;
}

/** The token at the sign-up's `link_version`, or null when the environment has no secret. */
export function eventSignupToken(signupId: string, version: number): string | null {
  const secret = payLinkSecret();
  return secret ? signEventSignupToken(signupId, secret, version) : null;
}

export { payLinkSecret };
