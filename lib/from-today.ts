'use client';

/**
 * lib/from-today.ts — THE WAY BACK TO TODAY (One app Track C, Session C1-C; owner ruling A2 of 2026-12-19, "when you arrived
 * from Today, the workspace's bar shows a back arrow that returns there", and the session's ask 4, ruled the same day: on the
 * screen you landed on only, where it means the same as Android's Back; after any move inside the workspace the bar follows
 * its own rules, and More keeps its Today row).
 *
 * ONE small mechanism for every door on Today (a place card, a "Needs you" row, the next event): Today marks the trip as the
 * tap leaves (`markTripFromToday`, from one click handler on the screen), and the first workspace bar that settles claims it
 * for the screen it stands on (`useArrowToToday`). Not the address: most of Today's doors land on a page that forwards you on
 * (the portal's front door to your team, the club's to its first program), and those forwards drop a query string.
 *
 *   - A forward (a replace: the same history slot) moves the claim to the page it lands on — where the phone's own Back
 *     would also go to Today.
 *   - Any other move (a new slot) ends the trip — that is ask 4.
 *   - A trip not claimed within a minute of the tap is stale and never claimed (a door with no bar, like the wall a
 *     volunteer meets on the other job's screen).
 *   - Today clears it whenever it shows.
 * Per tab, in session storage; nothing leaves the device.
 */
import { useEffect, useSyncExternalStore } from 'react';

const KEY = 'flhq:trip-from-today';
/** How long a tap's trip waits for a bar to claim it: long enough for a page opening on a weak signal (owner 2026-12-24;
 *  it was 15 seconds, and a page that took 28 opened with no arrow). */
const CLAIM_WINDOW_MS = 60_000;

type Trip = { at: number; landed?: string; slot?: string };

/** The stored trip, parsed once per change: every bar's render reads it. */
let cache: { raw: string | null; trip: Trip | null } = { raw: null, trip: null };
function read(): Trip | null {
  try {
    const raw = window.sessionStorage.getItem(KEY);
    if (raw !== cache.raw) cache = { raw, trip: raw ? (JSON.parse(raw) as Trip) : null };
    return cache.trip;
  } catch {
    return null;
  }
}
/** Stores the trip; true when that changed it. */
function write(trip: Trip | null): boolean {
  try {
    const raw = trip ? JSON.stringify(trip) : null;
    if (raw === window.sessionStorage.getItem(KEY)) return false;
    if (raw) window.sessionStorage.setItem(KEY, raw);
    else window.sessionStorage.removeItem(KEY);
    return true;
  } catch {
    /* storage blocked: no arrow, and More's Today row is still there */
    return false;
  }
}

/**
 * A door on Today that opens a workspace with a bar to carry the arrow: the coach portal (paid `/{org}/coaches…`, free
 * `/coaches…`), an admin area (`/{org}/admin…`), or a staff tool: the scorekeeper, the gate (`/{org}/check-in`) and the camp
 * instructor. The volunteer screens were left out until owner rulings 2026-12-22 (a staff tool has the coach and admin
 * navigation unless a stated reason says otherwise) and 2026-12-24 (Staff on a phone, P1: the arrow on all three).
 */
export function opensWorkspaceFromToday(pathname: string): boolean {
  return /^\/coaches(\/|$)/.test(pathname) || /^\/[^/]+\/(coaches|admin|scorekeeper|check-in|instructor)(\/|$)/.test(pathname);
}

/** Today's one click handler: a tap on a workspace door marks the trip. Mounted once on the screen (capture phase). */
export function markTripFromTodayOnClick(event: { target: EventTarget | null; button?: number; metaKey?: boolean; ctrlKey?: boolean; shiftKey?: boolean; altKey?: boolean }) {
  // A click that opens another tab or window (a modifier, a middle click) leaves this one where it is: no trip.
  if ((event.button ?? 0) !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = (event.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
  if (!link || link.target === '_blank') return;
  // Today's doors are this site's own pages, written as a path; anything else (another site, `//host`) is no workspace door.
  const href = link.getAttribute('href') ?? '';
  if (!href.startsWith('/') || href.startsWith('//') || href.startsWith('/\\')) return;
  if (opensWorkspaceFromToday(href.split(/[?#]/)[0])) write({ at: Date.now() });
}

/** Today shows: any earlier trip is over. */
export function clearTripFromToday() {
  write(null);
}

/**
 * The history slot this page stands in: the same across a replace, new on every push. The Navigation API's entry key where
 * the browser has it (Chrome, Android's WebView); else the history's length, which stops growing at the browser's cap
 * (about 50 entries), so a long session falls back to that weaker test only where the key is missing.
 */
function historySlot(): string {
  const key = (window as { navigation?: { currentEntry?: { key?: string } | null } }).navigation?.currentEntry?.key;
  return key ? `key:${key}` : `len:${window.history.length}`;
}

/** The decision, pure (the tests' surface): what the stored trip says on this screen, and what to store next. */
export function claimTrip(trip: Trip | null, pathname: string, slot: string, now: number): { show: boolean; next: Trip | null } {
  if (!trip) return { show: false, next: null };
  if (trip.landed === undefined) {
    if (now - trip.at > CLAIM_WINDOW_MS) return { show: false, next: null };
    return { show: true, next: { ...trip, landed: pathname, slot } };
  }
  // Any move into another slot ends the trip, even back onto the landed address by another door (out through Account and
  // in again): the arrow holds only in the slot the trip landed in.
  if (slot !== trip.slot) return { show: false, next: null };
  // The same slot: the landed screen again (a second bar), or a forward that replaced it, where the arrow follows.
  return { show: true, next: trip.landed === pathname ? trip : { ...trip, landed: pathname } };
}

/**
 * True on the screen a trip from Today landed on. Read after the page wakes (the server cannot know), so the arrow arrives
 * with the first effect; every workspace bar asks this one hook.
 */
export function useArrowToToday(pathname: string): boolean {
  // The claim is a write, so it runs in an effect; the arrow READS the stored trip (an external store), told when it changes.
  useEffect(() => {
    if (write(claimTrip(read(), pathname, historySlot(), Date.now()).next)) for (const notify of listeners) notify();
  }, [pathname]);
  return useSyncExternalStore(subscribe, () => read()?.landed === pathname, () => false);
}

const listeners = new Set<() => void>();
function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => { listeners.delete(notify); };
}

/** The arrow's destination and spoken name. */
export const TODAY_BACK = { href: '/today', label: 'Today' } as const;
