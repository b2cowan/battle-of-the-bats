/**
 * Import this FIRST in a test that exercises PAID club events (a price, held spots, Mark received, the Club events heading). Paid
 * events have their own switch, closed off the local dev server (lib/paid-events-open.ts), and it opens only where Events is
 * open — so this sets both seams. Never an environment variable. The closed state is proved by
 * `paid-events-switch-guard.test.ts`, which does not import it.
 */
(globalThis as { __EVENTS_OPEN_FOR_TESTS__?: boolean }).__EVENTS_OPEN_FOR_TESTS__ = true;
(globalThis as { __PAID_EVENTS_OPEN_FOR_TESTS__?: boolean }).__PAID_EVENTS_OPEN_FOR_TESTS__ = true;
export {};
