/**
 * ARE CAMPS AND CLINICS OPEN? — their own switch (Board Ready Stage 7, C18, ruled 2026-12-17; build prompt
 * docs/projects/active/BOARD_READY_STAGE7_CAMPS_BUILD_PROMPT.md, Session 2 "the hold on production"). Held until Session 6, then
 * opened everywhere at once with the 2027-01-01 policy version that describes them. It stays after opening, as a way to close camps
 * quickly (owner 2027-01-01).
 *
 * Camps open only where Events itself is open, AND one of: the constant below (flipped ON by ONE reviewed commit, the camps
 * release of 2027-01-01, never by itself — there is deliberately NO date clause), or the local dev server on the dev database (`eventsOpenOnThisServer`:
 * `next dev` on a database that is not production), or a unit test's seam. Staging runs a production build, so it opens with
 * the constant.
 *
 * ⚠ NO DATE CLAUSE means camps open the moment the build deploys. The switch never deploys before the day its policy versions are
 *   dated; if the promote moves, the versions are renamed to that day first (allowed until production serves them).
 *
 * If it is ever turned off again: Camp and Clinic are not in the window's Kind list; the server refuses a new camp and any change to a camp's sessions;
 * a stored camp's public page answers page-not-found and it is on no public list; no camp help shows.
 * `tests/unit/camps-switch-guard.test.ts` fails the build if a door stops asking.
 *
 * ⚠ What the switch does NOT do: the camps migrations still travel with the next release, so each is applied on production BEFORE
 * whatever release carries code that reads it (MANUAL_PROD_STEPS.json, in order). Money and answers already stored stay as they are:
 * Stripe's answers still land, and the clean-up still runs.
 *
 * Its one import is lib/events-open.ts, so client components and the unit tests can load it. Callers ask `campsOpen()`, never the
 * constant.
 */
import { eventsOpen, eventsOpenOnThisServer } from './events-open.ts';

// ON (C18; the camps release, owner 2027-01-01): flipped in the commit that freezes the 2027-01-01 Privacy Policy, Data Terms and
// Payments Terms that describe camps and clinics.
export const CAMPS_OPEN: boolean = true;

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
