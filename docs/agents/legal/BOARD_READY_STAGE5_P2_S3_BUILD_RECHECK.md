# Board Ready Stage 5 Part 2, Session 3 (an event listed on team schedules; E12; Close a place's events) — /legal re-check of the build
**Last verified:** 2026-11-28 (code read, uncommitted on dev; mig 565 read; no outside source opened)
**Re-verify by:** Part 3 build prompt (E11's public season row, the public event page, opening Events on production); any new reader of `readListedEvents` or `club_event_listings`; "Our families" or "Only people with the link" (Part 5) joining Shown to; any email added to Events
**Depends on facts:** `BOARD_READY_STAGE5_7_EVENTS_CAMPS_REVIEW.md` (line 27's rule: a Club staff event on no public page, feed, sitemap, share image or public JSON), `BOARD_READY_STAGE5_P2_S2_BUILD_RECHECK.md` (the naming rule), `BOARD_READY_STAGE5_P1_BUILD_RECHECK.md`. Report only; not legal advice.

## Question(s) this answers
E12 is the first time anyone outside the club admin sees a club event. Does showing a Club staff event's name and "About it" to a listed team's staff fit the promise and the Session 2 naming rule? Do the families' signed-in schedule and calendar address carry an Everyone event acceptably while the public site is held? CASL?

## Finding

1. **The naming rule holds, with E12 as the exception the rulings make.** A team sees an event only when the club listed it on that team (`club_event_listings`, written only through the Events doors `requireEvents`). That is the club's own choice to show it to that team, so naming it there is not the clash pool's leak (Session 2's fix stays: the clash pool still says "a club event"). The coach reads the name, when, where, the address, Shown to and About; nothing about who comes (`components/coaches/ClubEventSheet.tsx`; the type `TeamClubEvent` carries no person's field).

2. **MUST FIX (a product promise): the "Club staff" hint is now false for a listed event.** `club-events-words.ts:29` says "On your calendar only, never on your public site". Listed on a team, a Club staff event reaches that team's **staff** — every member with schedule access on the team (`canViewSchedule`: assistants, managers and helpers, who may be parent volunteers), their coaches' **calendar feeds**, and a house league coach's team page. A club treasurer reading "calendar only" will not expect a parent-helper to read "Discipline hearing". Change the hint to say where it goes: on the club's calendar and, when listed, the staff of those teams; never the public site or a family's page. Wording to `/marketing`. The help line saying the same (`lib/help-content/org.tsx`, the Events article) carries the same promise; it is `/docs`' at Part 3 (help would show on production while held), so record it as owed rather than edit it now.

3. **The coaches' calendar feeds carry a Club staff event: holds as ruled (ruling 5), one soft spot.** A feed is a bearer address: whoever holds it reads it, and a coach may share it into a family calendar. The coach feed has carried only the team's own events until now (`lib/coach-calendar-feed.ts` header: "an event has no visibility of its own"). The club's line ("About it") rides in the entry's notes. Not a public feed in the review's sense (no index, no sitemap, issued to one member, stoppable), so it holds. The hint fix in 2 is what makes it honest. No change recommended beyond that; if the owner wants it tighter, leave About out of a Club staff event's feed entry (owner call, not required).

4. **Families: holds.** `lib/family-team-schedule.ts` asks with the families' reach (`eventReaches`: Everyone only) for both kinds of team, and only after the team's own rule lets families see its schedule (a rep team set to staff shares nothing; a finished house league season shares nothing), so a club event never reaches a family the team's own events don't. An Everyone event on a family's signed-in schedule and in the family calendar address is inside what "Everyone" promises ("On your public site and your calendar"). The family address is a bearer address too, but an Everyone event is meant to be public at Part 3, so nothing is exposed that the club didn't choose to publish. Rows are not answerable (no Coming switch covers `club_event`). **Nothing public reads a listing** (test `board-ready-stage5-p2-listing.test.ts`; E11's public row is Part 3's).

5. **Close a place: holds.** The Club events group is read only for someone who opens Events (`app/api/admin/org/place-closures/route.ts`, `opensEvents`), so the naming rule stands; it moves and emails nothing.

6. **CASL: nothing owed.** No email or notification is sent by listing, unlisting, cancelling or putting back (tests guard the new files). Showing a row on a signed-in page or a calendar address the person set up is not an electronic message sent to them.

7. **The plan gate fails closed.** Every team-side read asks the club's plan first (`clubEventsOn` in `lib/club-events-server.ts`, the same `module_events` entitlement the hold closes), so production shows nothing until Part 3.

## What the product does today
Read in the uncommitted tree, 2026-11-28: `lib/club-events-server.ts` (`readListedEvents`, `clubEventsOn`, `saveEventListing`), `lib/club-event-team-row.ts` (`eventReaches`), mig 565 (RLS on, service role only; a check refuses another club's team, season or division), `app/api/coaches/[orgSlug]/teams/[teamId]/events/route.ts` (staff reach, behind `canViewSchedule`), `lib/coach-calendar-feed.ts`, `lib/league-coach-calendar.ts`, `lib/house-league-coach.ts` (live season only), `lib/family-team-schedule.ts`, `lib/family-calendar.ts`, `lib/place-closure-window-server.ts`.

## Recommendation
- Fix 2 before the walk (the hint's words; `/marketing` words it).
- Policy text owed at Part 3, added to the Stage 5/7 list (Privacy §3/§5/§6): a club can list an event on its teams' schedules; a Club staff one reaches those teams' staff and their calendar addresses; an Everyone one reaches the teams' families on their signed-in pages and calendar address.
- `/docs` at Part 3: the Events help's "Shown to" line says what the hint says.

## Sources
None outside the repository (the rules applied are those already recorded in the files named above).

## Lawyer's eye needed?
No. Nothing here creates a promise a lawyer would read differently from the existing ones.
