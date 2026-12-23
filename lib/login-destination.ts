/**
 * WHERE SIGNING IN LANDS WHEN THE PERSON ARRIVED WITH A `next` (small fixes from the on-sale doors walk, call C5).
 *
 * The rule has always been: honour `next` only for a person who holds a workspace, because a person with none (a fan, a
 * waiting invitee) could be sent to an admin page they cannot open and bounce back to sign-in forever (J8-018).
 * ⚠ That is also exactly who starts a club or a league: signed in with no organization yet. So `/auth/login?next=/start/club`
 * landed them on Home. The fix is an explicit allow-list of the start doors, honoured without a workspace. It is a list,
 * not the removal of the workspace rule: a start door is a page every signed-in person can open, so it cannot trap anyone.
 *
 * Pure and client-safe (the sign-in page is a client page).
 */
import { safeNextPath } from './safe-redirect.ts';

/** The start pages: the picker and its four doors. Every one opens for any signed-in person. */
export const START_DOOR_NEXT_PATHS: readonly string[] = [
  '/start',
  '/start/club',
  '/start/league',
  '/start/tournament',
  '/start/team',
];

/** The claim of a preview club (Club Website Track P, Session P3): `/start/claim/{club}`, open to every signed-in person
 *  like the doors above, and reached with no workspace by definition (the claim is what makes one). */
const CLAIM_DOOR = /^\/start\/claim\/[a-z0-9-]{1,100}$/;

/** The signed-in tabs (One app R1): like the start doors, every signed-in person can open them, so a follower who was asked
 *  to sign in there comes back. */
const SIGNED_IN_TABS: ReadonlySet<string> = new Set(['/today', '/schedule', '/inbox']);

/** A camp instructor's page (owner 2026-12-22): every signed-in person can open it (it says "none" to anyone who isn't one,
 *  and never bounces to sign-in), and an instructor holds no workspace, so without this an instructor asked to sign in there
 *  landed on Home. */
const INSTRUCTOR_DOOR = /^\/[a-z0-9-]{1,100}\/instructor$/;

/** The invitation pages whose "Sign in to accept" comes back here (owner 2026-12-22, walk §717: an instructor who signed in
 *  from the invite landed on Home, invite unaccepted). An invitee often holds no workspace yet (one who does already gets their
 *  own `next` above), and each page opens
 *  for any signed-in person (a wrong account is told so on the page, never sent back to sign-in), so it cannot trap anyone. */
const INVITE_DOORS: ReadonlySet<string> = new Set(['/auth/accept-camp-instructor', '/auth/accept-league-coach', '/auth/accept-assistant-invite']);

/** A recovery destination wins over any `next`: a suspended member is shown why, not sent on to a start door. */
const RECOVERY_DESTINATIONS = new Set(['/auth/suspended', '/auth/login']);

/** `next`, when it is a safe same-site path to one of the start doors (a query such as `?plan=club` is kept). */
export function startDoorNext(next: string | null | undefined): string | null {
  const safe = safeNextPath(next ?? null, null);
  if (!safe) return null;
  const pathname = safe.split(/[?#]/)[0].replace(/\/+$/, '') || '/';
  return START_DOOR_NEXT_PATHS.includes(pathname) || CLAIM_DOOR.test(pathname) ? safe : null;
}

function signedInTabNext(next: string | null | undefined): string | null {
  const safe = safeNextPath(next ?? null, null);
  const path = safe ? safe.split(/[?#]/)[0] : '';
  return safe && (SIGNED_IN_TABS.has(path) || INSTRUCTOR_DOOR.test(path) || INVITE_DOORS.has(path)) ? safe : null;
}

/**
 * Where a signed-in person goes: their own `next` if they hold a workspace, a start door's or a signed-in tab's `next`
 * even if they do not, otherwise the resolved destination.
 */
export function chooseLoginDestination(p: {
  next: string | null | undefined;
  destination: string;
  hasWorkspace: boolean;
  /** Signing in inside the app (the store app or the installed web app — `isStandalonePWA()`), not a browser. */
  inApp?: boolean;
}): string {
  const safeNext = safeNextPath(p.next ?? null, null);
  if (safeNext && p.hasWorkspace) return safeNext;
  const door = startDoorNext(p.next) ?? signedInTabNext(p.next);
  if (door && !RECOVERY_DESTINATIONS.has(p.destination)) return door;
  // ⚖ In the app, signing in with nowhere specific to go lands on Today (One app R1, ruling 2, owner 2026-12-16): the
  // app opens there for everyone signed in. A person heading somewhere specific was handled above; a recovery page
  // still wins. A browser keeps landing where it always has.
  if (p.inApp && !RECOVERY_DESTINATIONS.has(p.destination) && !p.destination.startsWith('/auth/')) return APP_TODAY_PATH;
  return p.destination;
}

/** Today's address: where the app opens for a signed-in person (lib/app-front-door.ts) and where signing in inside the
 *  app lands with nowhere specific to go. Here because this file is client-safe and the sign-in page reads it. */
export const APP_TODAY_PATH = '/today';
