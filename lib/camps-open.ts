/**
 * ARE CAMPS AND CLINICS OPEN? — their own switch (Board Ready Stage 7, C18, ruled 2026-12-17; build prompt
 * docs/projects/active/BOARD_READY_STAGE7_CAMPS_BUILD_PROMPT.md, Session 2 "the hold on production"). Production opens Sessions 2,
 * 3 and 4 together, with one policy version, in Session 6; a release can happen between them, so Camp and Clinic are not offered
 * anywhere but the local dev server until then. `eventsOpen()` is already true and cannot hide them.
 *
 * Camps open only where Events itself is open, AND one of: the constant below (flipped ON by ONE reviewed commit in Session 6,
 * never by itself — there is deliberately NO date clause), or the local dev server on the dev database (`eventsOpenOnThisServer`:
 * `next dev` on a database that is not production), or a unit test's seam. Staging runs a production build, so it stays CLOSED:
 * the walk runs on dev. (Staging shares the dev database, so a camp made on dev is a row there; closed, its kind is not offered,
 * every camp route refuses, and its public page shows nothing.)
 *
 * Closed: Camp and Clinic are not in the window's Kind list; the server refuses a new camp and any change to a camp's sessions;
 * a stored camp's public page answers page-not-found and it is on no public list; no camp help shows.
 * `tests/unit/camps-switch-guard.test.ts` fails the build if a door stops asking.
 *
 * ⚠ What the switch does NOT do: the camps migrations still travel with the next release, so each is applied on production BEFORE
 * whatever release carries code that reads it (MANUAL_PROD_STEPS.json, in order).
 *
 * Its one import is lib/events-open.ts, so client components and the unit tests can load it. Callers ask `campsOpen()`, never the
 * constant.
 */
import { eventsOpen, eventsOpenOnThisServer } from './events-open.ts';

// OFF until Session 6 (C18): production opens camps Sessions 2 to 4 together, with the policy version dated that promote day.
export const CAMPS_OPEN: boolean = false;

/**
 * The question every camp door asks. TEST SEAM: a unit test that exercises camps sets `globalThis.__CAMPS_OPEN_FOR_TESTS__ = true`
 * (and Events' own seam) at the top of its file (tests/unit/_camps-open-for-test.ts) — a global, never an environment variable a
 * deployment could set. Nothing outside a test file sets it (the guard fails the build if it does).
 */
export function campsOpen(): boolean {
  if (!eventsOpen()) return false;
  return CAMPS_OPEN
    || eventsOpenOnThisServer()
    || (globalThis as { __CAMPS_OPEN_FOR_TESTS__?: boolean }).__CAMPS_OPEN_FOR_TESTS__ === true;
}
