# Lighter page loads — PM brief

**Plan:** [PAGE_LOAD_COST_PLAN.md](PAGE_LOAD_COST_PLAN.md) · status on the board (`page-load-cost`).

## The problem
Opening one page in FieldLogicHQ costs far more behind the scenes than it should. Measured on 17 Dec 2026, opening the
club admin hub once made 661 requests to the database and the coach home 436. Nobody notices today because production is
quiet, but every club we add pays this on every page, and it is why the release-day screen check sent almost a million
requests to the dev database.

## Where it stands (18 Dec)
Stages 1–3 are built and measured: menus load a page ahead only when you point at or touch them, each server pass
checks who you are once, and the public home asks "who's coming" once. The saving was real but small: coach home 436 →
393, admin hub 661 → 560, public home 154 → 125.

Stages 1–4 (4a, 4b and 4c below) are on production 2026-12-21 (job 306).

## What Stage 4 found
- A coach's team page asks the server for its data in 18 separate requests, and the admin hub in 20. Each request checks
  again who is signed in and re-reads the club and team. That repeat is about a quarter of the coach page's cost and a
  sixth of the admin hub's.
- Some of those requests are plain duplicates. The admin hub asks "does this person also coach?" six times, because six
  parts of the screen each ask for themselves. The coach page asks for the unread-notice count three times.
- The biggest single cost on the admin side is something else: the club summary behind the hub's counts and the menu
  badges costs about 160 database requests on its own, and it runs on the first load of every admin page.
- Coaches wait about 1.3 seconds longer than they need to on every portal open, because the jump to their last team
  happens after the page has drawn rather than before.
- The original target (coach ~100, admin ~120) was built on the wrong cause and is withdrawn. The honest target is below.

## What changes for users
Nothing they can see, except speed. If approved, a coach lands on their team about 1.3 seconds sooner. Who can see and do
what is unchanged: every access and plan check still runs fresh on every request.

## Proposed stages
- **4a — Ask once per page.** Remove the duplicate requests and hand over what the server already knows when it draws
  the page. Low risk.
- **4b — Fewer requests for the coach's team overview.** Ruled 18 Dec: our hosting sends a reply all at once, so only
  panels already shown together are asked for together (the setup strip's four, the next event's three), and no panel
  appears later. Each answer is still its own panel's, refusals included. Medium risk; the coach's most-opened page.
  **Done on staging 18 Dec:** the overview opens with 10 requests instead of 15, about 300–335 database requests instead
  of 350–375 and 10–12 sign-in checks instead of 16; every panel arrives at the same time or a little earlier.
- **4c — The club summary.** Measure which counts are expensive, then bring a choice with numbers. Counts stay live.

## Success
- Coach home: about 320 database requests per open (from 393) and about 11 sign-in checks (from 25), on desktop and phone
  (about 285 was the aim before we learned the hosting does not stream; reaching it would show some panels a second later).
  Met 18 Dec: 329 desktop, 336 phone, 301 for a returning coach; 10–12 sign-in checks.
- Admin hub: about 490 after 4a; the final number is set once 4c's measurement is in (aim: about 400 or less).
- No request asked twice on either page; the coach home opens its team without the extra hop.
- No change to what anyone can see or do.

## Priority
Ongoing quality. It does not hold the Canadian launch. It matters before the release check moves to GitHub and runs on
every build (4c helps that most), and before real clubs fill production.
