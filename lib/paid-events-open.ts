/**
 * ARE PAID CLUB EVENTS OPEN? — its own switch, separate from Events (owner ruling 2026-11-30, Board Ready Stage 5 Part 4: "yes,
 * write the build prompt with the separate switch"). The free events release must be able to go whenever the other unfinished
 * work on `dev` is ready, with paid events OFF on production. Plan of record: docs/projects/active/BOARD_READY_STAGE5_P4_BUILD_PROMPT.md.
 *
 * Paid events open only where Events itself is open, AND one of: the constant below (flipped ON by ONE reviewed commit, the switch
 * commit of 2026-12-09, never by itself — there is deliberately NO date clause), or the local dev server on the dev database
 * (`eventsOpenOnThisServer`: `next dev` on a database that is not production), or a unit test's seam. Staging runs a production
 * build, so it opens with the constant (owner 2026-12-09: staging is the owner's test bed).
 *
 * ⚠ NO DATE CLAUSE means it opens the moment the build deploys, while the 2026-12-10 Privacy, Terms and Data Terms that describe
 *   paid events take effect only on their Toronto day (the Payments Terms are in force the moment they deploy). So the switch never
 *   deploys, to staging or production, before the day its policy versions are dated; a push that must come earlier renames the
 *   versions to that day first (allowed until production serves them).
 *
 * If it is ever turned off again (the emergency off), it is closed as follows: no price, tax or refund-policy control appears and every free sign-up behaves exactly as before Part 4; a
 * PRICED event refuses sign-up and never falls back to free (held in the database too, by `club_event_signup_place` — staging
 * and older code share the dev database); no paid route answers; no Mark received, pay, refund or withdraw door renders; no paid
 * help shows; the GST/HST settings card doesn't render; and no club is offered the Club events books heading. The Refund policy
 * card DOES render (refund wording per source, owner 2026-11-30: it holds every source's words), but while closed it has no Club
 * events row, the server refuses events words, none are used (lib/refund-words.ts), and no line on it names paid events.
 * `tests/unit/paid-events-switch-guard.test.ts` fails the build if a door stops asking.
 *
 * ⚠ What the switch does NOT do: Part 4's database changes still travel with the next release, so every Part 4 migration is
 * applied on production BEFORE whatever release carries this code; and any change to payment code that is live today ships
 * switch or no switch.
 *
 * Its one import is lib/events-open.ts (whose own import is the import-free timezone module), so client components and the unit
 * tests can load it. Callers ask `paidEventsOpen()`, never the constant.
 */
import { eventsOpen, eventsOpenOnThisServer } from './events-open.ts';

// ON (owner 2026-12-09, "go, accept all your recommendations"): flipped in the commit that freezes the 2026-12-10 Privacy Policy,
// Data Terms, Terms and Payments Terms versions that describe paid events. Staging opens with it (owner 2026-12-09).
export const PAID_EVENTS_OPEN: boolean = true;

/**
 * The question every paid door asks. TEST SEAM: a unit test that exercises paid events sets
 * `globalThis.__PAID_EVENTS_OPEN_FOR_TESTS__ = true` (and Events' own seam) at the top of its file
 * (tests/unit/_paid-events-open-for-test.ts) — a global, never an environment variable a deployment could set. Nothing outside a
 * test file sets it (the guard fails the build if it does).
 */
export function paidEventsOpen(): boolean {
  if (!eventsOpen()) return false;
  return PAID_EVENTS_OPEN
    || eventsOpenOnThisServer()
    || (globalThis as { __PAID_EVENTS_OPEN_FOR_TESTS__?: boolean }).__PAID_EVENTS_OPEN_FOR_TESTS__ === true;
}
