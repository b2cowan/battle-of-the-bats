/**
 * IS THE CLUB'S EVENTS PLACE OPEN TO CUSTOMERS? — one switch. HELD (owner ruling 2026-11-27, Board Ready Stage 5 Part 1 ask 7A):
 * Parts 1 and 2 are built behind ONE release hold, closed on production and open on dev, and Events opens with Part 3, when an
 * Everyone event first reaches the public site. FLIP `EVENTS_OPEN` TO `true` IN THE PART THAT OPENS IT — that one edit opens
 * everything below on every deployment.
 *
 * "Open on dev" is the LOCAL dev server against the dev database, and nothing else: `next dev` (NODE_ENV 'development') with a
 * Supabase URL that is not the production project. Every production build is closed whatever its database says (staging runs a
 * production build on the dev database, and is closed too), so no deployed server or customer browser can open it before the
 * switch flips. Unlike Sponsorships' hold (lib/sponsorships-open.ts), the ruling asked for dev to stay open, so the owner can
 * walk Parts 1 and 2 without a local edit. Both NODE_ENV and NEXT_PUBLIC_SUPABASE_URL are inlined into client bundles at build.
 *
 * What it closes, all through the one plan question (`planCarriesModule` in lib/module-entitlements.ts, which every entry point
 * already asks): the sidebar, phone bar and More-sheet rows, the bar's place name, the place's pages (its layout sends the visitor
 * to the admin home), every /api/admin/events route (`requireEvents`), the Members "What they can open" row and the role guide
 * row, the help hub link and the guide's Events article (lib/help-content/held.ts), and the "what stops if you cancel" line
 * (lib/billing-cancellation-policy.ts). `tests/unit/events-switch-guard.test.ts` fails the build if one stops asking.
 *
 * No imports, so client components and the unit tests can load it. Callers ask `eventsOpen()`, never the constant.
 */
export const EVENTS_OPEN: boolean = false;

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
    || eventsOpenOnThisServer()
    || (globalThis as { __EVENTS_OPEN_FOR_TESTS__?: boolean }).__EVENTS_OPEN_FOR_TESTS__ === true;
}
