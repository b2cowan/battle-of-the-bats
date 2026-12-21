/**
 * lib/help-door.ts — HELP INSIDE A WORKSPACE KNOWS WHERE IT WAS OPENED FROM (One app Track C, Session C1-C; owner ruling P5
 * of 2026-12-19 and the session's ask 6, ruled the same day).
 *
 * ⚖ P5: Help inside a workspace wears the frame it was opened from — on a phone, a title bar reading "Help" with a back arrow,
 * and the workspace's bottom bar. The arrow returns to where Help was opened when that is known, and to the workspace's first
 * page otherwise.
 * ⚖ Ask 6: on a phone (and in the store app, which has no second window) Help opens in the SAME window, so its arrow and bar
 * mean something. A computer keeps the new tab of the 2026-08-14 ruling ("BOTH doors into the guide force a new tab").
 *
 * The origin rides the one recorded-origin pattern the product already has, `?back=` (`safeNextPath`), and is honoured only
 * when it stays inside the workspace's own pages (`within`), so a crafted link cannot send the arrow anywhere else.
 * Isomorphic and pure; the doors' hook is `useHelpDoor` (components/help/useHelpDoor.ts).
 */
import { safeNextPath } from './safe-redirect';
import { COACHES_HELP_PATH } from './coaches-portal-routes';

/** A workspace guide's address (a query or hash is ignored): the coach portal's (paid or free) or an admin area's. */
export function isHelpPath(href: string): boolean {
  const path = href.split(/[?#]/)[0].replace(/\/$/, '');
  return path === COACHES_HELP_PATH || /^\/[^/]+\/coaches\/help$/.test(path) || /^\/[^/]+\/admin\/help(\/|$)/.test(path);
}

/** The guide's own address with `back=<where you are>` added before the hash. A door that already names one keeps it. */
export function helpHrefWithBack(href: string, from: string | null | undefined): string {
  const safeFrom = safeNextPath(from, null);
  // Help never records Help as where it was opened (a topic link inside the guide).
  if (!safeFrom || isHelpPath(safeFrom)) return href;
  const hashAt = href.indexOf('#');
  const path = hashAt === -1 ? href : href.slice(0, hashAt);
  const hash = hashAt === -1 ? '' : href.slice(hashAt);
  if (/[?&]back=/.test(path)) return href;
  return `${path}${path.includes('?') ? '&' : '?'}back=${encodeURIComponent(safeFrom)}${hash}`;
}

export type HelpDoor = { href: string; target?: '_blank'; rel?: string; sameWindow: boolean };

/**
 * How a door opens: a workspace guide opens in this window with the way back when `sameWindow` (a phone, the store app);
 * anything else — and every guide on a computer — opens in a new tab, as Help's doors always did.
 */
export function helpDoorFor(href: string, from: string | null | undefined, sameWindow: boolean): HelpDoor {
  return sameWindow && isHelpPath(href)
    ? { href: helpHrefWithBack(href, from), sameWindow: true }
    : { href, target: '_blank', rel: 'noopener noreferrer', sameWindow: false };
}

export type HelpBack = { href: string; label: string };

/**
 * Where Help's arrow goes: the recorded origin when it is safe, inside the workspace (`within`, path prefixes) and not this
 * very page; otherwise the workspace's first page.
 */
export function helpBarBack(rawBack: string | null, pathname: string, within: readonly string[], fallback: HelpBack): HelpBack {
  const safe = helpOpenedFrom(rawBack, within);
  return safe && safe.split(/[?#]/)[0] !== pathname ? { href: safe, label: 'the page you were on' } : fallback;
}

/**
 * The page Help was opened from, when the recorded `?back=` is safe, inside the workspace and not a guide itself; else null.
 * The arrow's target, and the place whose bottom bar the guide wears (an admin guide opened from an event wears the event's).
 */
export function helpOpenedFrom(rawBack: string | null | undefined, within: readonly string[]): string | null {
  const safe = safeNextPath(rawBack, null);
  if (!safe || isHelpPath(safe)) return null;
  const path = safe.split(/[?#]/)[0];
  return within.some(prefix => path === prefix || path.startsWith(`${prefix}/`)) ? safe : null;
}
