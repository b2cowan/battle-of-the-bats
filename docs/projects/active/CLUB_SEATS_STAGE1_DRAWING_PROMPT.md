# Club seats and navigation — drawing prompt, Stage 1: the sidebar, and venues beside permits

**Where things stand (2026-12-18):** the club side was reviewed seat by seat on 18 December and the owner ruled every ask
the same day. Nothing is built and nothing is drawn at true size. **Plan of record:**
[CLUB_SEATS_AND_NAVIGATION_PLAN.md](CLUB_SEATS_AND_NAVIGATION_PLAN.md): read §4 (the asks as ruled), §5 (earlier rulings
changed and kept), §6 Stage 1, and the Stage 1 rows of §7 first. **PM brief:**
[CLUB_SEATS_AND_NAVIGATION_PM_BRIEF.md](CLUB_SEATS_AND_NAVIGATION_PM_BRIEF.md). **The review page** (structure drawings,
not mockups): [CLUB_SEATS_REVIEW.html](CLUB_SEATS_REVIEW.html), tabs 2 (Sidebar) and 3 (Venues); shown as the Claude
Artifact "Club seats review", https://claude.ai/artifact/QhuhCz5Haa8U3nsAAFSJqo.

**This is a DRAWING session, not a build.** It ends with one drawing (computer and phone) and a list of asks for the
owner, each with a recommendation. The build prompt is written only after he rules them, and agreeing the drawing is not
a go to build (memory: feedback_agreement_is_not_a_build_go).

## What every session here keeps to

- **Settled rulings are not re-asked.** N1 and V1 below are settled. A ruling the code makes impossible is an owner
  question: stop and say what you found, with a recommendation. **Disagree out loud, argue from the code:** every lead
  below was read on 2026-12-18; open it before you act on it.
- **A "missing" claim is checked twice.** The review's first pass called fifteen features missing and eleven were in the
  product (plan §2). Before the drawing says something does not exist, read the screen's render and the server or
  navigation rule behind it, and open the lines yourself.
- **Lean flexible** (owner ruling 2026-12-07, `AGENCY_RULES.md`): a restrictive-or-flexible call is an ask, flexible
  recommended unless you state a reason. Strictness follows what a club enters: a club with no permits and one venue must
  see nothing heavier than today.
- **Search the artifacts before making a new one** (`list_artifacts` by title; update, never twin). **Drawings are Claude
  Artifacts** (an HTML page, never the canvas), drawn from the SHIPPED components at true size, computer and phone; the
  coaches portal is the formatting benchmark; `/design` and `/ux` run on the drawing BEFORE hand-off; every new sentence
  is a placeholder for `/marketing`. Asks sit beside the drawing each one concerns (Keep, Reshape, Not yet, with a
  recommendation). Tags on a drawing are clickable and open what they stand for. Tabs need the `[hidden]` rule and a
  Playwright check. A Copy-summary button. Open the page for the owner after you make it.
- **House rules for what is drawn:** times read "8:00 a.m."; no dotted joins in a cell or a list; a record page one level
  down has a back arrow and no tab row; one lime button per window; required fields are starred, never "(optional)".
- **A new artifact comes with the five cleanup candidates** from `docs/agents/ops/ARTIFACT_CLEANUP_QUEUE.md` (CLAUDE.md).
- **One shared working copy.** Stage explicit paths; ask before any commit. **No production rows:** counts and schema only.
- **Records in the same unit of work:** the board line `club-seats` (replace its text, never add; next step up to 200
  characters; the file is hand-formatted, never re-stringify it) and the plan's §6 Stage 1 checklist. The sidebar standard
  (`docs/agents/design/NAV_STANDARD.md`) and the design decisions log are **not** changed in this session: they change in
  the build, so they keep describing the product as it is.
- **Re-read this file before you publish or hand off.** Another session may have edited it.

## What is settled (owner, 2026-12-18; the plan's §4 is the full text)

- **N1 = A.** "Regroup by job. Five small groups as drawn: where and when, programs, people, getting the word out, club
  office." As drawn for a president: Overview alone at the top. *Where and when:* Calendar, Schedules, Permits & venues.
  *Programs:* Rep teams, House league, Events, as today, then the quiet "Also on your plan" group. *People:* Families,
  People. *Getting the word out:* Public site, Communications, Sponsorships. *Club office:* Accounting, Organization.
  Foot: Plan & billing, Tournaments, Collapse. The same fourteen places; nobody gains or loses one.
- **V1 = A.** "With permits. One place, two tabs, as drawn. No new row." The place is "Permits & venues" with two tabs,
  Permits and Venues. A new page for one venue, one level down.
- **Kept** (plan §5): places only; every group wears its heading; nothing folds; Plan & billing in the foot; Help in the
  account menu; "Also on your plan" after Programs; Permits is not put inside Schedules; the phone's bottom bar and its
  tiles are filled by the programs' own order and no added place takes a bar slot; the Venues list keeps the shape ruled
  on 2026-11-26 (a count with the names under it, four names then "and N more", a column for each kind of booking under
  "Booked this season"); no plan gate changes, and the same people open permits and venues as today.

**What is taken from the review and what is drawn new.** The five groups and the two-tab place are shown once at true
size as ruled, tagged, and are not asked again. **Drawn new:** the venue's own page; the Venues list with its Permits
column; the phone's More sheet in the new groups; where Close a place sits on Permits and the Calendar; the one venue
picker; the Overview's block; and the two riders below.

## What the person should see and do differently (for the owner; confirm or correct it in the drawing)

**Every club volunteer** opens a sidebar in five named groups instead of four loose places and two uneven lists. The
places are the same ones. Calendar, Schedules and the fields sit together under one heading, and the website sits beside
the email and the sponsors instead of thirteenth of fourteen. On a short laptop screen the foot (Plan & billing, the
door to Tournaments, Collapse) stays in view and the list scrolls under it. **The person who looks after the fields**
opens one place, Permits & venues, and finds the venue list as its second tab instead of the fourth tab of Organization.
They click a venue's name, anywhere on the club side, and land on that venue's own page: what is on there this week, the
permits the club holds there, its facilities and address. **Anyone looking at the Calendar or at Permits when it rains**
finds Close a place there, not only on the Overview. **Anyone picking a venue** in any window uses the same picker and
can add a venue on the spot. **On the Overview**, the block that lists the club's places lists every place the person
can open. **A club with one venue and no permits** sees the same screens, quieter: nothing new is asked of it.

## What the code does today (read 2026-12-18; re-verify before drawing, these are leads)

- **The sidebar has one source.** `lib/admin-kit-nav.ts`: `clubPlaceGroups` builds the groups, `placeGroupHeading` names
  them, `clubSheetGroups` feeds the phone's More sheet, and each place has its own link builder (`kitCalendarLink`,
  `kitSchedulesLink`, `kitPermitsLink`, `kitCommunicationsLink`, `kitPeopleLink`, `kitSponsorshipsLink`,
  `kitEventsLink`, `kitOrgLinks`). The sidebar is `components/admin/kit/AdminKitRail.tsx`; the phone bar and sheet are
  `components/admin/kit/AdminKitBottomNav.tsx`.
- **Today's order for a president:** Overview, Calendar, Permits, Schedules with no heading; Programs (Rep teams, House
  league, Events); "Also on your plan"; Club (Accounting, Families, People, Communications, Sponsorships, Public site,
  Organization). Measured on staging at 1366 × 768: the sidebar needs 788 pixels of height and has 675, so Plan &
  billing is cut in half and Tournaments and Collapse are below the edge. Three more headings add about 95 pixels.
- **The written standard and its guards:** `docs/agents/design/NAV_STANDARD.md` N2 (headings, places only), N4 (the
  foot's order), N7 (a place's pages are never sheet rows; Permits is the More sheet's lone row above the groups), N8
  (tiles), N10 (the phone bar), N11 (tabs; Organization's tabs). It does not list People, Sponsorships or Events.
  `tests/unit/nav-standard-guard.test.ts`, `admin-kit-nav.test.ts`, `sidebar-strip-guard.test.ts`.
- **Permits is its own place since 2026-11-08** (Club journeys 13c, C1 and Ask 1, in
  `CLUB_TIER_STAGE13_NAVIGATION_JOURNEYS_PLAN.md`): out of Organization's Venue library, whose Venues / Permits switch
  was removed. V1 brings a two-tab switch back, in the permits place. Route `app/[orgSlug]/admin/permits/`, frame
  `components/admin/kit/club/PermitsFrame.tsx`, windows `PermitWindows.tsx`.
- **The Venue library is Organization's fourth tab:** `app/[orgSlug]/admin/org/venues/page.tsx`,
  `VenueLibraryWindows.tsx`. A venue opens in **a window** today (640px, "a record that reads first and edits whole":
  address with Open in Maps, notes, facilities). There is no page for one venue. Archive when anything books it, Delete
  only when nothing does.
- **Who opens them:** permits and the library answer to one rule, `canReadVenueLibrary` in `lib/venue-library.ts`
  ("the people who schedule, run tournaments or handle money"; staff, a scorekeeper and a registrar do not). Money on a
  permit is shown to the people who handle money only ("time to all, money to accounting", 2026-10-11).
- **Venue names are plain text** on the Calendar, Schedules, Permits, a team's week and a house league schedule (one
  read; check each).
- **About sixteen places pick a venue; about five can add one on the spot** (one read; census it). Among them
  `components/venue/WhereField.tsx`, `components/admin/kit/club/events/VenuePicker.tsx`, `PickField.tsx`,
  `schedules/NewScheduleWindow.tsx`, `league/time/OwnTimeLevel.tsx`, `PermitWindows.tsx`. Events' "Add a venue" opens the
  library's own Add window (a Board Ready Stage 5 ruling; `BOARD_READY_PLAN.md`, the Events rulings).
- **Close a place** (`components/admin/kit/club/places/ClosePlaceWindow.tsx`) is offered on the Overview, in the
  library's toolbar and at the top of a season's Schedule, for the owner, Admins and league admins. It is not on Permits
  or the Calendar.
- **The Overview's "Your programs" block** (`components/admin/kit/club/ClubHubKit.tsx`) lists Accounting, Families and
  Public site, which are not programs, and leaves out Events, People, Communications, Sponsorships, Permits and
  Schedules (seen on staging).
- **The Calendar** is reported to have a Venue pill and an Export; one schedule's Export makes a PDF with a section per
  day and per venue (`lib/club-schedule-document.ts`). The Permits list is banded (in use now, starts later, ended) with
  a fiscal year pill and has no search.
- **Tournaments keep their own copy of a venue.** Out of this stage; name where it touches.

## What to do (one session, in this order)

1. **Walk today's screens** on dev or staging, computer and phone and at 1366 × 768: the sidebar and the phone's More
   sheet as a president and as a house league head; Permits; Organization › Venue library and a venue's window; the
   Calendar; a schedule; the Overview. The demo club is Kestrel Bay Softball Association (`kestrel-bay`):
   `president@kestrel-bay.example.test` and `league@kestrel-bay.example.test`, password `UATPassword2026!`. Check a club
   with no permits too (`uat-rep-only`), so the quiet case is drawn from a real screen.
2. **Census from code** (not from this list): every screen that shows a venue's name, and who can read it there; every
   venue picker and whether it can add; every entrance to Close a place; every link to the old Venue library address
   (help pages, emails, redirects); every reader of the sidebar's groups (the rail, the More sheet, the Overview block,
   the role guide, help).
3. **Draw the end state once, as one set**, computer and phone:
   - the sidebar in five groups for a president, a house league head and one narrow seat, with the foot pinned, at
     1366 × 768 as well; the phone's More sheet in the same groups;
   - Permits & venues with both tabs; the Venues list with its Permits column;
   - the venue's own page (this week, its permits, its details), for a busy venue and for a venue nothing books;
   - a venue's name as a link on the Calendar, a schedule and a permit, and what someone who cannot open venues sees;
   - Close a place on Permits and on the Calendar;
   - the one venue picker, adding a venue on the spot;
   - the Overview's block;
   - the riders, if they fit: **print a park's schedule from the venue** and **search and a venue filter on Permits**
     (plan §6 Stage 6, items 3 and 4; the owner put both in the plan, and placing them here is a recommendation).
   - the same screens for a club with one venue and no permits, side by side, to show nothing heavier is asked of it.
4. **`/marketing` placeholders:** the five headings, "Permits & venues", "Venues" for "Venue library". Mark each as a
   placeholder; the owner rules the words with the drawing.
5. **`/design` and `/ux`** on the drawing before hand-off.
6. **Bring the asks**, each with a recommendation (below).
7. **`/dba`, `/legal`, `/accounting`, one line each.** The venue page is expected to need nothing new stored: say so, or
   say what it needs. `/legal` is needed only if the page shows a person's name or contact (a permit's contact at the
   city, a coach's name on a booking) to someone who cannot see it today. `/accounting` is not needed; a permit's price
   stays with the people who see it today.

## The asks to bring (add the ones the walk finds)

1. **The five heading words**, from `/marketing`. One ask, the whole set.
2. **The order inside each group**, where the review's drawing and today's order differ (Public site first in its group).
3. **A standing rule for new places** (plan §5, proposed and not ruled): a new place names the group it joins and the
   seat that uses it before it gets a sidebar row. Recommend yes.
4. **The venue page and today's venue window.** Recommend: the page is where a venue is read; Edit opens today's window;
   the list's row opens the page.
5. **"This week" on the venue page:** its own short list with a door to the Calendar set to that venue, or only the
   door. Recommend the short list and the door.
6. **What a person sees of bookings from a program they cannot open** on the venue page (a team's name, or "Booked").
   Recommend the Calendar's own rule, whatever the census finds it is.
7. **A venue name as a link for someone who cannot open venues:** plain text. Recommend yes.
8. **Close a place on Permits and the Calendar:** for the same people as today. Recommend yes.
9. **Who may add a venue on the spot** from any picker: the people who may add one in the library today. Recommend yes.
10. **The Permits column** on the Venues list: a count that opens Permits set to that venue. Recommend yes, with rider 12.
11. **On a phone, where "Permits & venues" sits in the More sheet:** inside its group, ending the "lone row above the
    groups" (N7). Recommend inside the group.
12. **The two riders:** in this stage, or left for Stage 6. Recommend in, if the drawing shows them small.
13. **The Overview's block:** every place the person can open, in the sidebar's groups, and its title (it is no longer
    "Your programs").
14. **The old address** of the Venue library redirects. Recommend yes, with the help pages changed in the build.

## Hand-off (what you give the owner)

What a volunteer sees and does differently, in plain words; the drawing link; the asks with a recommendation each; the
`/dba`, `/legal` and `/accounting` lines; the five cleanup candidates; and the build-or-not question. **Do not write the
build prompt** until he rules.

## Progress (tick as you go)

- [x] Walk of today's screens (computer, phone, 1366 × 768; a club with permits and one with none)
- [x] Census: venue names, pickers, Close a place entrances, links to the old address, readers of the groups
- [x] Drawing made, `/design` and `/ux` applied, opened for the owner, five cleanup candidates offered (2026-12-18:
  [CLUB_SEATS_STAGE1_DRAWING.html](CLUB_SEATS_STAGE1_DRAWING.html), https://claude.ai/artifact/PEpzto9AwEiWX7B9XUCC4z; walk
  probe `.probe/club-seats-s1-walk.mjs`, page check `.probe/club-seats-s1-check.mjs`)
- [x] `/dba`, `/legal`, `/accounting` lines (in the drawing's Summary tab)
- [x] Asks handed to the owner (18: asks 8 and 12 split, 15 and 16 added; 6, 9 re-framed; 8a and 15 recommend no); plan checklist and board line updated.
- [x] Owner ruled all 18 "Keep as recommended" (2026-12-18); recorded in the plan's Stage 1 checklist and §5.
- [x] Build prompt written: [CLUB_SEATS_STAGE1_BUILD_PROMPT.md](CLUB_SEATS_STAGE1_BUILD_PROMPT.md) (2026-12-18).
