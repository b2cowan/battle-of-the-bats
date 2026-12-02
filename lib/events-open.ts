/**
 * IS THE CLUB'S EVENTS PLACE OPEN TO CUSTOMERS? — one switch. It was HELD while Parts 1 and 2 were built (owner ruling
 * 2026-11-27, Board Ready Stage 5 Part 1 ask 7A: Events opens with Part 3, when an Everyone event first reaches the public
 * site). Part 3 opens it by date.
 *
 * ⚖ OPENS BY DATE (owner 2026-11-30, Part 3 Session 4, "all as recommended"; docs/agents/legal/BOARD_READY_STAGE5_P3_S4_POLICY_REVIEW.md):
 * one release carries photos and Events, and ONE policy version describes both. Events may not open before that version is in
 * force — the Data Terms in force before it promise that answers to a club's own sign-up questions are readable only with
 * Registrations, which an event's sign-ups are not. So Events opens BY ITSELF ON `EVENTS_POLICY_VERSION`'s day, the same
 * day as photos. ZERO DAYS (owner 2026-11-30): the release dates that version its own promote day, so Events opens with the
 * release; the policy notice email goes that day. `EVENTS_OPEN` stays false: it is the hand override, never needed now.
 * ⚠ So a promote that carries this code before that date still waits for it, and one that carries a PAST date opens at once.
 * Before the promote, on production: Part 3 ruling 8's recount (club events shown to Everyone, expecting 0; stop on any); and
 * the day after it, the clean-up's first clean runs (the sweep's audit rows) — supabase/migrations/MANUAL_PROD_STEPS.json, 569's entry.
 *
 * "Open on dev" before that date is the LOCAL dev server against the dev database, and nothing else: `next dev` (NODE_ENV
 * 'development') with a Supabase URL that is not the production project. Until the date, every production build is closed
 * whatever its database says (staging runs a production build on the dev database, and is closed too). Unlike Sponsorships' hold (lib/sponsorships-open.ts), the ruling asked for dev to stay open, so the owner can
 * walk Parts 1 and 2 without a local edit. Both NODE_ENV and NEXT_PUBLIC_SUPABASE_URL are inlined into client bundles at build.
 *
 * What it closes, all through the one plan question (`planCarriesModule` in lib/module-entitlements.ts, which every entry point
 * already asks): the sidebar, phone bar and More-sheet rows, the bar's place name, the place's pages (its layout sends the visitor
 * to the admin home), every /api/admin/events route (`requireEvents`), the Members "What they can open" row and the role guide
 * row, the help hub link and the guide's Events article (lib/help-content/held.ts), and the "what stops if you cancel" line
 * (lib/billing-cancellation-policy.ts). `tests/unit/events-switch-guard.test.ts` fails the build if one stops asking.
 *
 * Its one import is lib/timezone.ts, which imports nothing, so client components and the unit tests can load it. Callers ask
 * `eventsOpen()`, never the constant.
 */
import { tournamentToday } from './timezone.ts';

export const EVENTS_OPEN: boolean = false;

/**
 * The date of the policy version that describes Events — the club photos version, which Part 3 joined (2026-11-30). ⚠ PROVISIONAL,
 * as those files are: the release that first carries them renames them to that promote day (zero days, owner 2026-11-30), and THIS CONSTANT MOVES IN
 * THE SAME COMMIT as `PHOTO_POLICY_VERSION` (lib/club-photos-switch.ts). `tests/unit/events-switch-guard.test.ts` fails while
 * the two differ, and the photo guard fails while that date is not a registered version of all three documents — so this date
 * is always a version's own date, and "in force" is the date question below. null would keep Events closed everywhere.
 */
// 2026-12-02 with the photo switch (one release, one version). Never ahead of a promote day, so Events never closes on production.
export const EVENTS_POLICY_VERSION: string | null = '2026-12-02';

/** Has the policy version that describes Events taken effect (its own day included: zero days, owner 2026-11-30)? */
export function eventsPolicyDayPassed(today: string = tournamentToday(), version: string | null = EVENTS_POLICY_VERSION): boolean {
  return version !== null && today >= version;
}

const PROD_SUPABASE_REF = 'qcttcboqysynwcdyghil';

/** The local dev server on the dev database — the one place the held Events opens (fails closed on anything else). */
export function eventsOpenOnThisServer(env: { NODE_ENV?: string; NEXT_PUBLIC_SUPABASE_URL?: string } = {
  NODE_ENV: process.env.NODE_ENV,
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
}): boolean {
  if (env.NODE_ENV !== 'development') return false;
  const url = env.NEXT_PUBLIC_SUPABASE_URL ?? '';
  return url !== '' && !url.includes(PROD_SUPABASE_REF);
}

/**
 * The question every entry point asks. TEST SEAM: a unit test that exercises the feature itself sets
 * `globalThis.__EVENTS_OPEN_FOR_TESTS__ = true` at the top of its file (tests/unit/_events-open-for-test.ts) — a global, never an
 * environment variable a deployment could set. Nothing outside a test file sets it (events-switch-guard fails the build if it does).
 */
export function eventsOpen(): boolean {
  return EVENTS_OPEN
    || eventsPolicyDayPassed()
    || eventsOpenOnThisServer()
    || (globalThis as { __EVENTS_OPEN_FOR_TESTS__?: boolean }).__EVENTS_OPEN_FOR_TESTS__ === true;
}
