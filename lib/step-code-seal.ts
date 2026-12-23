import { createHmac, timingSafeEqual } from 'crypto';
import type { StepCodeStep } from './code-again';

/**
 * The emailed code's arithmetic (Club seats Stage 3, ruling 5; the rest is lib/step-code-server.ts). Pure, so the tests run
 * it as behaviour: a challenge sealed with the server's key, and the six digits that are a second keyed digest of it.
 * Nothing here is stored: the window holds the sealed challenge, only the email holds the digits, and without the key
 * neither gives the other.
 */

export type StepChallenge = {
  /** person */ u: string;
  /** session ('' when the token names none) */ s: string;
  /** club */ o: string;
  /** step */ st: StepCodeStep;
  /** target: a membership id, an invited address, or the club itself */ t: string;
  /** nonce */ n: string;
  /** expires, ms epoch */ e: number;
};

const SEAL = 'flhq-step-code-seal:v1';
const DIGITS = 'flhq-step-code-digits:v1';
const STEPS: readonly StepCodeStep[] = ['make_admin', 'make_co_owner', 'step_down'];

const mac = (key: string, purpose: string, payload: string) => createHmac('sha256', key).update(`${purpose}:${payload}`).digest();

export function sealChallenge(key: string, c: StepChallenge): string {
  const payload = Buffer.from(JSON.stringify(c), 'utf8').toString('base64url');
  return `${payload}.${mac(key, SEAL, payload).toString('base64url')}`;
}

/** The challenge, when the seal is the server's; null for anything else (forged, altered, or malformed). */
export function openChallenge(key: string, sealed: string): StepChallenge | null {
  const dot = sealed.indexOf('.');
  if (dot < 1) return null;
  const payload = sealed.slice(0, dot);
  const sig = sealed.slice(dot + 1);
  const got = Buffer.from(sig, 'base64url');
  // One spelling per seal (/review 2026-12-23): base64url decoding is lenient, so a re-spelled signature is refused.
  if (got.toString('base64url') !== sig) return null;
  const want = mac(key, SEAL, payload);
  if (got.length !== want.length || !timingSafeEqual(got, want)) return null;
  try {
    const c = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as StepChallenge;
    if (typeof c.u !== 'string' || typeof c.s !== 'string' || typeof c.o !== 'string' || typeof c.t !== 'string'
      || typeof c.n !== 'string' || typeof c.e !== 'number' || !STEPS.includes(c.st)) return null;
    return c;
  } catch {
    return null;
  }
}

/** The six digits a sealed challenge stands for: a keyed digest, never stored. */
export function digitsFor(key: string, sealed: string): string {
  return String(mac(key, DIGITS, sealed).readUInt32BE(0) % 1_000_000).padStart(6, '0');
}

/** Does a typed code match the challenge's digits? Constant-time; spaces ignored ("123 456"). */
export function digitsMatch(key: string, sealed: string, typed: string): boolean {
  const digits = typed.replace(/\s+/g, '');
  if (!/^\d{6}$/.test(digits)) return false;
  const want = Buffer.from(digitsFor(key, sealed));
  const got = Buffer.from(digits);
  return got.length === want.length && timingSafeEqual(got, want);
}
