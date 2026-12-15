import type { SessionTwoStep } from './two-step-session';

/**
 * CLOSE MY ACCOUNT, STAGE 5 — THE EMAILED LINK'S RULE (S5-1, ruled 2026-12-15; plan §9.4, §16 "Stage 5 asks"). Client-safe:
 * no server import.
 *
 * The public page (/auth/close-account) emails the sign-in service's own one-time link, wrapped in our tap page. Pressing it
 * signs the person in; the confirm page and its route act only for a session an emailed link opened in the last hour. A
 * session signed in with a password is sent to the in-app close, which asks for the password again: otherwise the public
 * page would be a way around that re-check.
 *
 * "An emailed link opened it" is the session token's `amr` `otp` entry (lib/two-step-session.ts `emailLinkAt`). Proven on
 * dev 2026-12-15: a reset link and a magic link both mark the session `otp`; a password sign-in does not. Any emailed link
 * to the account's address counts (a reset link too): each proves the same thing, that the person holds the mailbox.
 */

/** The link's life: the project's email-link expiry (S5-1; plan §16 ask 8), and how long after it the confirm still acts. */
export const CLOSE_LINK_MINUTES = 60;

/** Where the emailed tap page sends the sign-in service, and where it lands after (`/auth/callback` takes `next`). */
export const CLOSE_REQUEST_PATH = '/auth/close-account';
export const CLOSE_OPEN_PATH = '/auth/close-account/open';
export const CLOSE_CONFIRM_PATH = '/auth/close-account/confirm';

/**
 * The sign-in service stamps the link's time by ITS clock, which can run a little ahead of ours (found on dev 2026-12-15: a
 * link opened "now" read as a second in the future and was refused). A small allowance, as token checks give; anything
 * further in the future never counts.
 */
export const CLOCK_SKEW_MS = 2 * 60_000;

/** True when an emailed link signed this session in within the last hour. */
export function arrivedByEmailLink(state: Pick<SessionTwoStep, 'emailLinkAt'> | null, now: number = Date.now()): boolean {
  const at = state?.emailLinkAt ?? null;
  if (at === null) return false;
  const age = now - at;
  return age >= -CLOCK_SKEW_MS && age <= CLOSE_LINK_MINUTES * 60_000;
}

/**
 * The confirm page's state (frame 12):
 *   - `spent`: nobody is signed in on this browser (the link expired, was used elsewhere, or the close already ran), or an
 *     emailed link signed it in MORE than an hour ago (a page left open past the hour: /review 2026-12-15);
 *   - `password`: signed in with a password, not by an emailed link: close from the account instead;
 *   - `code`: two-step is on and this session has not typed the code (12b: nothing about the account shows yet);
 *   - `ready`: the lists, then Close (12a, or 12c for a club's only owner).
 */
export type CloseLinkState = 'spent' | 'password' | 'code' | 'ready';
export function closeLinkState(
  state: Pick<SessionTwoStep, 'emailLinkAt' | 'passed'> | null,
  now: number = Date.now(),
): CloseLinkState {
  if (!state) return 'spent';
  if (!arrivedByEmailLink(state, now)) return state.emailLinkAt != null ? 'spent' : 'password';
  return state.passed ? 'ready' : 'code';
}
