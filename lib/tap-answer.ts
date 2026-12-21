'use client';
/**
 * lib/tap-answer.ts — A TAP ON A BOTTOM BAR ANSWERS AT ONCE (One app C2-A, owner ruling 1, 2026-12-21).
 *
 * The one place that knows a bar tab was tapped and its screen has not arrived yet. The bar's link tells it
 * (`components/shared/TapAnswer.tsx`, `TapSignal`), and three things read it: the bar lights the tapped tab, the top bar names
 * the tapped screen (`useShownPathname`), and `TapCover` draws the loading line over the old screen.
 *
 * ⚠ WHY NOT A `loading.tsx` PER SCREEN (what the build brief first proposed). A `loading.tsx` shows only once the server has
 * answered: these bars load ahead on touch at the earliest (`IntentPrefetchLink`), and most of the club's places wait in their
 * LAYOUT, which a `loading.tsx` beside it does not cover. Measured on staging 2026-12-21: 0.4 to 2.1 s of nothing. This answers
 * on the phone itself, never waits on the server, and never draws a live tool, so a closed season's one door is untouched.
 *
 * ⚠ The old screen stays MOUNTED under the cover. A tap that is taken back (another tab, a guard's "Keep editing") uncovers it
 * exactly as it was: its scroll, its typing, its open rows.
 */
import { useSyncExternalStore } from 'react';
import { usePublicPathname } from '@/lib/use-public-pathname';
import type { LoadingWords } from '@/components/shared/LoadingState';

export type Tap = {
  /** The tapped screen's path (no query). */
  path: string;
  /** What is coming, in that screen's own loading sentence (lib/bar-loading-words.ts). */
  words: LoadingWords;
  /** The tapped screen's name, for a top bar that does not read its name from the address (the volunteer screens). */
  title?: string;
};

let current: Tap | null = null;
const listeners = new Set<() => void>();

function set(next: Tap | null): void {
  if (current === next) return;
  current = next;
  if (next) window.addEventListener('beforeunload', onLeave);
  else window.removeEventListener('beforeunload', onLeave);
  listeners.forEach(l => l());
}

/** A bar link is on its way to its screen. Returns the way to say it has arrived (or was dropped); a later tap's is left alone. */
export function startTap(tap: Tap): () => void {
  set(tap);
  return () => { if (current === tap) set(null); };
}

function subscribe(listener: () => void): () => void {
  if (listeners.size === 0) window.addEventListener('pageshow', onPageShow);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener('pageshow', onPageShow);
  };
}
/** A tap that ended in a whole new document (offline, a sign-in) and was then come back from: the browser restores this page
 *  as it was left, cover and all, with nothing left to arrive. */
function onPageShow(e: PageTransitionEvent): void {
  if (e.persisted) set(null);
}

/** The trip became a whole page load and the browser asked "Leave site?" (an unsaved form). Still here a moment later means they
 *  stayed: the form must not sit under the cover. The timer waits while the question is up. */
function onLeave(e: BeforeUnloadEvent): void {
  window.setTimeout(() => { if (e.defaultPrevented) set(null); }, 0);
}

/** The tapped screen still on its way, or null. Null on the server and in the first client frame. */
export function useTap(): Tap | null {
  return useSyncExternalStore(subscribe, () => current, () => null);
}

/** The address the CHROME should speak for: the tapped screen's while it is on its way, else the real one. For naming and
 *  lighting only. Never for anything that reads, saves or decides access. */
export function useShownPathname(): string {
  const pathname = usePublicPathname();
  return useTap()?.path ?? pathname;
}
