/**
 * lib/app-shell.ts — THE one test for "this page is running inside the FieldLogicHQ store app" (One app, Android
 * session 1, 2026-12-12; plan docs/projects/active/ONE_APP_PLAN.md §9).
 *
 * The store app is a native shell around the live product (one shell for both stores, ruled 2026-12-12). It marks every
 * request it makes by appending `FieldLogicHQApp/<version> (<platform>; <build>)` to the web view's user agent (the
 * shell's `appendUserAgent`). Nothing else in a browser carries that token, so:
 *   - on the SERVER, `isAppShellUserAgent(request user-agent)` picks the app's front door (app/page.tsx) and keeps the
 *     plan and price pages out of the app (proxy.ts);
 *   - in the BROWSER, `isAppShell()` makes the product treat the app as installed (lib/device.ts isStandalonePWA);
 *   - for CSS, the root no-flash script sets `data-app-shell` on <html> before first paint, so a rule written beside
 *     each `@media (display-mode: standalone)` reaches the app too, and `[data-store-hidden]` / `[data-store-only]`
 *     swap a door without a flash (app/globals.css).
 *
 * ⚠ The no-flash script cannot import (it is stringified into an inline script), so it carries the token and the
 * attribute as literals; tests/unit/app-shell.test.ts pins them to the constants here. Change the token here, in that
 * script and in the shell's `appendUserAgent` together.
 *
 * Not an auth or entitlement decision: anyone can send any user agent. The marker only chooses what to SHOW (the app's
 * layout, no plans or prices); every write is still decided by the server as for any browser.
 */

/** The token the shell appends to the user agent. */
export const APP_SHELL_UA_TOKEN = 'FieldLogicHQApp/';

/** The <html> attribute the no-flash script sets inside the app (present = in the app). */
export const APP_SHELL_ATTR = 'data-app-shell';

/** Server or client: does this user-agent string come from the store app? */
export function isAppShellUserAgent(userAgent: string | null | undefined): boolean {
  return typeof userAgent === 'string' && userAgent.includes(APP_SHELL_UA_TOKEN);
}

/**
 * The pages that sell FieldLogicHQ's own plans (prices, the plan chooser, the persona pages, the Premium sign-up, the
 * prospect decks). Inside the store app none of them renders: proxy.ts sends the app to its front door (`/`, which
 * app/page.tsx routes to the workspace or the directory). Plan §8.3 / Ask 11: our plans are not sold in the app.
 * Each entry covers the path and everything under it. ⚠ proxy.ts's matcher must list each one (a matcher cannot read
 * this array); tests/unit/app-store-no-plans-guard.test.ts pins the two together.
 */
export const STORE_HIDDEN_PATHS = [
  '/pricing',
  '/start',
  '/coaches/start',
  '/for-clubs',
  '/for-leagues',
  '/for-tournament-organizers',
  '/for-coaches',
  '/pitch',
] as const;

/** Is this path one the store app never shows (STORE_HIDDEN_PATHS, the path or anything under it)? */
export function isStoreHiddenPath(pathname: string): boolean {
  return STORE_HIDDEN_PATHS.some((p) => pathname === p || pathname.startsWith(p + '/'));
}

/** Browser only: is this page running inside the store app? False during server rendering. */
export function isAppShell(): boolean {
  if (typeof navigator === 'undefined') return false;
  return isAppShellUserAgent(navigator.userAgent);
}
