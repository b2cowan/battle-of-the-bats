/**
 * Import this FIRST in a test that exercises camps and clinics (Board Ready Stage 7). Camps have their own switch, closed off the
 * local dev server (lib/camps-open.ts), and it opens only where Events is open — so this sets both seams (and paid events', which
 * a priced camp's tax section reads). Never an environment variable. The closed state is proved by `camps-switch-guard.test.ts`,
 * which does not import it.
 */
(globalThis as { __EVENTS_OPEN_FOR_TESTS__?: boolean }).__EVENTS_OPEN_FOR_TESTS__ = true;
(globalThis as { __PAID_EVENTS_OPEN_FOR_TESTS__?: boolean }).__PAID_EVENTS_OPEN_FOR_TESTS__ = true;
(globalThis as { __CAMPS_OPEN_FOR_TESTS__?: boolean }).__CAMPS_OPEN_FOR_TESTS__ = true;
export {};
