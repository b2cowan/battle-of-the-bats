'use client';
/**
 * lib/hooks/useInStoreApp.ts — is this page running inside the FieldLogicHQ store app? (One app, Stage A2: our plans
 * are not sold in the app; plan docs/projects/active/ONE_APP_PLAN.md §8.3, Ask 11, the 2026-12-14 ruling "plan as a
 * fact, no link").
 *
 * Reads FALSE on the server and through hydration, then the real answer (`isAppShell()`, the user agent the PAGE sees),
 * the same useSyncExternalStore shape as useIsPhone. Decided in the phone, never by the server: the site's offline
 * helper (service worker) can re-ask the server without the app's marker (plan §9 item 5), and a decision the page
 * makes from its own user agent cannot be undone by that.
 *
 * ⚠ For anything that RENDERS on the server, render both forms and let `[data-store-hidden]` / `[data-store-only]`
 * (app/globals.css) decide, so nothing flashes. This hook is for what the stylesheet cannot decide: a window that must
 * not open, a fetch that must not run, words chosen when a button is pressed, a menu row's link.
 */
import { useSyncExternalStore } from 'react';
import { isAppShell } from '@/lib/app-shell';

const subscribe = () => () => {};

export function useInStoreApp(): boolean {
  return useSyncExternalStore(subscribe, isAppShell, () => false);
}
