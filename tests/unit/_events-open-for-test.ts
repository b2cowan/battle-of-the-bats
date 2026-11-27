/**
 * Import this FIRST in a test that exercises the Events place itself (who opens it, what a nav lists, what a plan carries). The
 * place is held on production until Part 3 (lib/events-open.ts), and the switch's test seam is this global — never an environment
 * variable. A test that imports this proves the feature with the switch ON; the held state is proved by
 * `events-switch-guard.test.ts`, which does not import it.
 */
(globalThis as { __EVENTS_OPEN_FOR_TESTS__?: boolean }).__EVENTS_OPEN_FOR_TESTS__ = true;
export {};
