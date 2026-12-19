# Club seats and navigation — Stage 1 build prompt (the sidebar, and venues beside permits)

> Written 2026-12-18, after the owner ruled all 18 asks on the Stage 1 drawing "Keep as recommended", no notes.
> **Three sessions, in order**, each pasted into a fresh chat (`/clear` first):
> - **1A** the sidebar in five groups, the phone's More sheet, Permits & venues as one place with two tabs, the Overview's
>   map: *"Read and follow docs/projects/active/CLUB_SEATS_STAGE1_BUILD_PROMPT.md — Session 1A"*
> - **1B** the venue's own page, the Permits column, search and a Venue pill on Permits, Print this week; **1C** a venue's
>   name as a link everywhere, the one venue picker, no typed places on the club side, Close a place on the Calendar, and
>   the Stage 1 close, the same way.
>
> Plan of record: [CLUB_SEATS_AND_NAVIGATION_PLAN.md](CLUB_SEATS_AND_NAVIGATION_PLAN.md). Read §5 (earlier rulings changed
> and kept) and §6 Stage 1, whose checklist holds the 18 rulings in words. Status lives on the board (project
> `club-seats`).
> **The drawing is the spec:** [CLUB_SEATS_STAGE1_DRAWING.html](CLUB_SEATS_STAGE1_DRAWING.html), the Claude Artifact "Club
> seats Stage 1 drawing", https://claude.ai/artifact/PEpzto9AwEiWX7B9XUCC4z. Its tabs: Summary, the sidebar, Permits &
> venues, the venue page, Close a place, the picker, the Overview, the quiet club, the asks. **The drawing's frames are the
> look; the shipped admin kit is the truth.** Where they differ, the shipped code wins: say so.
> Where this prompt and the plan differ, the plan wins. Where the plan and the CODE differ, the code wins. **Say so out loud
> before you build on a plan claim.** The drawing session's census (2026-12-18) corrected the plan three times; every code
> citation below is a lead, not evidence: open the lines before you rely on them.

## ⛔ Start conditions (every session)

1. The 18 rulings are in the plan's §6 Stage 1 checklist, ticked ("The owner ruled all 18 asks …"). If not, stop and tell
   the owner.
2. **Other sessions share this working copy and the dev branch.** Commit through a private index (auto-memory
   `reference_partial_commit_shared_tree.md`), never `git add -A`. The plan, the board, `NAV_STANDARD.md`, the design
   decisions log, the help files and the layout baseline are shared: commit only your hunks, then `git show --stat HEAD`.
   **No commit without the owner's word.** No Co-Authored-By line.
3. **Dev server:** check whether one is already running and healthy first. Start it only with `npm run dev` in its own
   window (AGENTS.md "Local Dev Server"), confirm the platform-admin login returns 200 and the log has no Supabase
   `EACCES`. These sessions add and move routes and change `lib/admin-kit-nav.ts` (a shared module): restart once near the
   hand-off.
4. **Product Manager UX summary first** (AGENCY_RULES): what a president, a head of house league, the person who looks
   after the fields and a narrow seat (staff, a scorekeeper) see and do differently after THIS session, and the session's
   plan. No code until it is said.
5. **Production is read as counts and schema only** (owner ruling 2026-11-18). Fixtures, probes and walks run on dev.
6. **No migration is expected** (`/dba` line in the drawing: nothing new is stored). If one turns out to be needed, stop
   and tell the owner what and why before writing it.
7. **Not in Stage 1, however tempting:**
   - **Pinning the sidebar's foot.** Ask 15 = No; the 2026-11-09 N4 ruling stands and its guard stays green.
   - **Adding, removing or regating a place.** The same fourteen places, the same people open each. `canReadVenueLibrary`
     (`lib/venue-library.ts`) still decides who opens Permits and Venues.
   - **Close a place on the Permits tab** (ask 8a = No).
   - **Typed places in the coaches portal or in tournaments** change in no way (ask 16). Tournaments keep their own copy of
     a venue.
   - **Moving any setting** (that is Stage 2), any seat or invite change (Stage 3), any rename beyond the words ruled in ask
     1 (Stage 5).
   - **A plan gate or an upgrade prompt.**
   - **Undoing an accidental anything**, or a venue's history across fiscal years beyond the one Permits count (ask 10).

## What the owner ruled (2026-12-18; the plan's Stage 1 checklist is the full text)

1. **Words:** headings *Where & when, Programs, Community, Get the word out, Club office*, and *Also on your plan* kept;
   the place *Permits & venues*; the tab *Venues* (never "Venue library", in about eight other messages too); the Overview
   block *Around your club*. The tournament side's own page named Venues is not touched.
2. **Order:** Overview alone at the top. *Where & when:* Calendar, Schedules, Permits & venues. *Programs:* Rep teams, House
   league, Events, then *Also on your plan*. *Community:* Families, People. *Get the word out:* Public site, Communications,
   Sponsorships. *Club office:* Accounting, Organization. Foot: Plan & billing, Tournaments, Collapse.
3. **Standing rule:** a new place names the group it joins and the seat that uses it before it gets a sidebar row.
4. **The venue page is where a venue is read.** The list's row opens it; Edit opens today's venue window; the window's
   Previous / Next go. An archived venue: an Archived chip and Bring back this venue at the end. No facilities: said in
   Facilities. Someone who cannot open venues never gets a link; an old address answers as today's no-access page.
5. **This week:** up to about eight rows, week arrows, then "and N more" opening the Calendar set to that venue, plus a door
   to the Calendar. A link from a booking in another week opens the page at that week.
6. **A booking from a program the reader cannot open:** teams and seasons named as today's venue window names them, plain
   text, never a link, with day and time; a club event reads "a club event" to anyone who doesn't open Events.
7. **A venue name for someone who cannot open venues:** plain text, the same words.
8. **Close a place on the Calendar:** a cloud on each day's head, opening the window with that day set; owner, Admins and
   league admins only.
8a. **Not on the Permits tab.** It stays on the Venues tab's toolbar and goes on each venue's page.
9. **Add a venue from a picker:** anyone who can save the form the picker sits in may add one; adding only. Changing,
   archiving and the bookings contact stay with the library's savers.
10. **Permits column / "Permits here":** this fiscal year's count, a dash when none, opening Permits set to that venue and
    that fiscal year. The count is a link inside a row whose name opens the page (two targets, as today's rows).
11. **Phone More sheet:** Permits & venues inside its group; the "lone row above the groups" (N7) ends.
12. **Search and a Venue pill on Permits**, in this stage, shown only when the club has permits.
12b. **Print this week on the venue page**, reusing the PDF a schedule's Export already makes, for one venue's week.
13. **The Overview's block:** every place the person can open, as one quiet map in the sidebar's groups, each place with its
    waiting count; two columns under the five headings on a phone. It replaces today's six cards.
14. **The old Venue library address redirects** to the Venues tab; `/docs` changes the help passages.
15. **The foot is not pinned.**
16. **Library venues only on the club side.** Places already typed stay as they are; the coaches portal keeps typed places
    and a coach's own.

## Findings that are build rules (not asks)

- **The place field is shared.** `components/venue/WhereField.tsx` serves the club's house league practice and game windows,
  the coaches portal's schedule form (`components/coaches/ScheduleEventForm.tsx`), the tryout day card
  (`components/rep-teams/TryoutDayCard.tsx`) and the tournament game window and move sheet. Ask 16 is an option the club
  windows switch on, never a change to the field's default. Tournaments and the coaches portal must behave exactly as today:
  pin that with a test.
- **The tryout day is a coaches portal screen.** The drawing listed "a rep team's tryout day" among the club-side windows
  that take typed words, but the tryout day card is mounted only by the coaches portal's tryouts page
  (`app/[orgSlug]/coaches/teams/[teamId]/tryouts/page.tsx`). Under ask 16's own words, it keeps typed places. **Owner
  question put 2026-12-18 with the prompt; ruled 2026-12-19: the tryout day keeps typed places.** So the club side
  drops typed places in two windows: the house league practice and the house league game.
- **Typing goes only where adding on the spot arrives.** The two house league windows lose typed words in the same session
  (1C) as their picker gains Add a venue. Never ship one without the other: a volunteer at a park the club hasn't entered
  would be stuck.
- **A place already typed** still shows, reads "isn't checked" as today, and can be kept when the window is saved without
  touching the field. Changing it means choosing a library venue.
- **The venue window already holds most of a page** (address with Open in Maps, bookings contact, notes, facilities with
  "N upcoming", the permits at this venue, "Booked by this season"). The page reorganises what is there; "this week" and
  Print are new. Reuse the window's reads; do not write a second query for the same facts.
- **No venue name links anywhere today.** In the library the name is a button opening the window; in house league's time
  window it opens that venue's own time. Keep that second behaviour where it is the window's job; link the name elsewhere.
- **The Calendar's week card joins facts with dots** ("House league · Harbourview Park · Diamond 1"), against the house rule
  (no dotted joins). Put the place on its own line where it becomes the link, as drawn.
- **The old address is used in about 15 places in the product** (18 files under `app`, `components`, `lib` name
  `org/venues` today), 9 tests, 6 scripts and help anchors; no email carries it; nothing redirects it today.
- **Money on a permit stays with the people who handle money** ("time to all, money to accounting", 2026-10-11), on the
  venue page as on Permits (`/accounting` line: not needed on that condition).
- **A club with no permits and one venue sees nothing heavier than today.** Search and the Venue pill show only with
  permits; the Permits column reads a dash; a quiet venue page says "Nothing upcoming". Drawn on the quiet-club tab.
- **One spelling** (AGENCY_RULES): "Venues" replaces "Venue library" on every surface a customer reads, help `keywords`
  and `searchText` included. Grep for both before and after; `npm run check:spelling` is part of `verify:changed`.
- **The demo club holds no permits this year and the no-permits club has no venues.** Before a walk, add two permits on dev
  through the product (Permits › Add permit) at one Kestrel Bay venue; never a production row, never a seed change.

## The /legal check before 1B builds "This week"

The drawing's `/legal` line ("not needed") was written against an earlier framing of ask 6 (the Calendar's masked words for
every booking), and it says `/legal` runs first if ask 6 is ruled otherwise. The ruled form names teams as today's venue
window does. **At the start of 1B, run `/legal` on that one point:** read the venue window's render, confirm the page shows
no name, team or contact to anyone today's window does not, and that club events stay masked (the 2026-11-28 rule). If it
finds a new reader of a name, stop and bring it to the owner.

## Read first (delegate broad reading to a helper; open the lines a conclusion turns on yourself)

The drawing's Summary tab ("What the walk and the census found") and its census lines on the venue page and picker tabs;
`docs/agents/design/NAV_STANDARD.md` (N2, N4, N7, N8, N10, N11); `lib/admin-kit-nav.ts` (`clubPlaceGroups`,
`placeGroupHeading`, `clubSheetGroups`, the `kit*Link` builders, `clubPlaceAt`); the guards
`tests/unit/nav-standard-guard.test.ts`, `admin-kit-nav.test.ts`, `sidebar-strip-guard.test.ts`.

**Logins (dev):** Kestrel Bay Softball Association (`kestrel-bay`): `president@kestrel-bay.example.test` and
`league@kestrel-bay.example.test`; the no-permits club `uat-rep-only`. Password `UATPassword2026!`.

## Session 1A — the sidebar, the More sheet, one place with two tabs, the Overview's map (drawing tabs: sidebar, Permits & venues, Overview)

1. **Regroup from the one source** (`lib/admin-kit-nav.ts`): five headings in the ruled words and order (rulings 1, 2). The
   rail (`components/admin/kit/AdminKitRail.tsx`) and the phone bar and sheet (`AdminKitBottomNav.tsx`) read it; nothing is
   hard-coded twice. The phone bar and its tiles are unchanged (N8, N10); Permits & venues moves inside its group in the
   More sheet (ruling 11).
2. **The foot stays unpinned** (ruling 15). Measure the president's list at 1366 × 768: it scrolls and reaches Plan &
   billing, Tournaments and Collapse, as today.
3. **Permits & venues, two tabs.** Move the Venues tab from Organization (`app/[orgSlug]/admin/org/venues/`) into the
   permits place (`app/[orgSlug]/admin/permits/`, `components/admin/kit/club/PermitsFrame.tsx`), with the library's windows
   (`VenueLibraryWindows.tsx`) and its toolbar's Close a place. Organization loses the tab (N11). The old address redirects
   (ruling 14); every product link, test and script that names it is moved to the new address.
4. **The Overview's map** (`components/admin/kit/club/ClubHubKit.tsx`): *Around your club*, every place the person can
   open, in the sidebar's groups, each with its waiting count where one exists today; two columns on a phone (ruling 13).
   It reads the same group source as the sidebar, so the two never drift.
5. **Records:** rewrite `NAV_STANDARD.md` to the five groups (listing People, Sponsorships and Events, which it omits
   today), add the standing rule (ruling 3) and N7's end; update the nav guards; a design decisions log entry; `/docs` on
   every help passage that says "Organization › Venue library" or names the old groups.
6. **Checks:** `npm run verify:changed`, `npm run typecheck` (shared module), `npm run check:layout -- --changed` at desktop
   and phone and at 1366 × 768, `/review`.

**1A done means:** a president, a head of house league and a scorekeeper each see their own places under the five headings
on a computer and a phone; Venues opens as the second tab of Permits & venues and the old address lands there; the Overview
lists every place the person can open; the foot is where it was; the guards are green; the walk is in the QA ledger.

## Session 1B — the venue's own page and the Permits tab (drawing tabs: Permits & venues, the venue page, the quiet club)

0. **The `/legal` check above**, first.
1. **The venue page**, one level down under Permits & venues (back arrow, no tab row): its details, facilities, "Permits
   here" and This week (rulings 4, 5, 6, 10). Edit opens today's window; the window's Previous / Next go. Archived and
   no-facilities cases as ruling 4. Close a place on the page for the people who have it today (ruling 8a).
2. **This week:** up to about eight rows with week arrows, "and N more" and a door to the Calendar set to that venue; a
   `week` in the address so a link from another week lands on it.
3. **Print this week** (ruling 12b): one venue's week through the schedule PDF's existing builder
   (`lib/club-schedule-document.ts`), a section per day; no new PDF engine.
4. **The Venues list:** its row opens the page; a Permits column with this fiscal year's count, a dash when none, linking
   to Permits set to that venue and year (ruling 10). The list keeps its 2026-11-26 shape.
5. **Permits:** search and a Venue pill, shown only when the club has permits (ruling 12); the pill and the fiscal year
   pill live in the address so the Venues count lands set.
6. **Checks** as 1A; `/docs` for the new page and the Permits search.

**1B done means:** the person who looks after the fields opens a busy venue and a quiet one, steps through weeks, prints a
week, and jumps from a venue's count to its permits and back; a club with no permits sees no search, no pill and dashes;
someone without money access sees no permit cost on the page; `/legal` is recorded; the walk is in the QA ledger.

## Session 1C — names as links, one picker, Close a place on the Calendar, and the Stage 1 close (drawing tabs: Close a place, the picker)

1. **A venue's name is a link** to its page wherever it shows on the club side (census in the drawing): the Calendar's week,
   month and list views and its booking window; the Schedules list; a schedule's grid, slot window and Find the time; a
   house league season's schedule, game and practice windows; Permits and the permit window; Events and an event's page;
   the Overview's "places closed" and "on a date off" cards. Plain text for anyone who cannot open venues (ruling 7). The
   drawing's census also listed a rep team's tryout days, which live in the coaches portal: leave them as they are.
2. **One venue picker** across the club pickers (the drawing counted eleven, but one of them, the tryout day, is in the
   coaches portal, so ten; re-count), each able to add a venue on the spot for anyone who can save its
   form, adding only (ruling 9). Events' "Add a venue" already opens the library's own Add window: use that one window
   everywhere.
3. **No typed places on the club side** (ruling 16) in the house league practice and game windows only, in the same session
   as their Add a venue; the shared field gets a club-only option; the coaches portal, the tryout day and tournaments are
   pinned unchanged by a test. A place already typed still shows and saves untouched.
4. **Close a place on the Calendar** (ruling 8): a cloud on each day's head, opening the window with that day set, for the
   owner, Admins and league admins. Check the 1366 wrap the drawing measured on today's column.
5. **Stage 1 close:** `/docs` across every changed screen; `/marketing` confirms no stray "Venue library" or old heading
   remains; the design decisions log; the plan's Stage 1 checklist ticked with commits; the board line moved to Stage 2's
   drawing; a combined Stage 1 walk (20 to 50 boxes, one action each, exact logins, a Copy-summary button) handed to the
   owner and opened.
6. **Checks** as 1A; `/review` on the whole stage's diff.

**1C done means:** a venue name opens its page from every listed screen, and stays plain for a scorekeeper; every club
picker can add a venue; a house league game and practice can no longer take typed words, while a coach's schedule, a
tryout day and a tournament game still can; the cloud closes a place from the Calendar; help and words are current; the
walk is handed over.

## Progress (tick as you go)

- [x] 1A built 2026-12-18, committed `0f009a59e`, walked (§696 passed 26 of 26, 2026-12-18)
- [x] 1B built 2026-12-19, committed `5f2083d98` (date row `a83881bc0`), `/legal` check recorded (question A ruled "A team"), walked (§698 passed 34 of 34, 2026-12-19)
- [x] 1C built 2026-12-19 (`/review` fixes applied, `/docs` done); combined Stage 1 walk passed (§701, 35 of 35, 2026-12-19); Stage 1 closed on the board
