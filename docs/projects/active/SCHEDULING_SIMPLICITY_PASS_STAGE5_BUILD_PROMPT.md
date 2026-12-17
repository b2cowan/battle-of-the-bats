# Scheduling simplicity pass — build prompt, stage 5 (Session C): the club's own screens

**Paste into a fresh chat:** "Execute docs/projects/active/SCHEDULING_SIMPLICITY_PASS_STAGE5_BUILD_PROMPT.md"

**The go:** on 2026-12-09 the owner chose Stage 5 as what follows Session B ("go with stage 5, give me the build prompt").
All 14 asks were ruled 2026-12-07 as recommended; stage 5 is asks **9, 11 and 12**. That is the go for stage 5 and for
nothing else: stages 4, 6 and 7 have no go.

**Plans of record, read before anything else:**
- [SCHEDULING_SIMPLICITY_PASS_PLAN.md](../archive/SCHEDULING_SIMPLICITY_PASS_PLAN.md): §2 (the model), §3 findings **9, 10, 11, 12**
  and the "Also seen on the walk" paragraph, §4 tab 6, §5 (stages), §6 asks 7, 9, 11, 12, **§6a (ruled after Session A;
  it changes one sentence of the drawing, see "Where the drawing is out of date" below)**, §8, §9.
- [SCHEDULING_END_TO_END_PLAN.md](../archive/SCHEDULING_END_TO_END_PLAN.md) §2.1a (what the pass changed in earlier rulings).
- PM brief: [SCHEDULING_SIMPLICITY_PASS_PM_BRIEF.md](../archive/SCHEDULING_SIMPLICITY_PASS_PM_BRIEF.md).
- Earlier prompt, for how Sessions A and B were run and closed: [SCHEDULING_SIMPLICITY_PASS_BUILD_PROMPT.md](SCHEDULING_SIMPLICITY_PASS_BUILD_PROMPT.md).

**Drawing (binding):** the hub, https://claude.ai/artifact/7XsduQX9bKUCbAGyWA2DgT, source
[SCHEDULING_SIMPLICITY_PASS_HUB.html](SCHEDULING_SIMPLICITY_PASS_HUB.html) (`<section data-panel="club">`, about lines
1520 to 1726; the Asks tab about 1934 to 2040). **Tab 6 is this session's.** Tab 8 lists every sentence. Before-pictures are
PNG captures served by the artifact (the saved HTML keeps their alt text); open the artifact for the pictures.

One session, in a fresh chat. It builds the whole stage in one pass, obvious polish included (the phone widths, empty and
edge states, the limited-admin state), and **opens with a short product-manager summary before any code** (what the club's
admin sees and does differently, the benefit, who sees what).

## What every session here keeps to

- **The rulings are settled.** A ruling the code makes impossible is an owner question: stop, say what you found, give a
  recommendation (the flexible option unless there is a stated reason). **Disagree out loud** and **argue from the code**:
  every `file:line` below is a lead read on 2026-12-09; open it before you build on it.
- **One shared working copy.** Other sessions commit on `dev` while you work (the Coach Awards and Club Website work is
  in the tree now). Stage explicit paths, check whose hunks are in a shared file (the board JSON, the plans, the ledger,
  `lib/help-content/*`, the dictionary) before staging, and ask the owner before any commit. No commit footer naming an
  assistant.
- **No production rows**, counts and schema only. **Expect no migration.** If one turns out to be needed, stop and ask.
- **Words.** Every sentence in the drawing is a placeholder until `/marketing` has read it on the built screen. Times only
  through `formatTime()` ("8:00 a.m."). The sport's own word for a field (Field, Diamond, Court), from the venue. **No
  dotted joins in a cell or list row** (facts get columns; on a phone, rows). One lime button per window. **Only someone who
  can open Permits ever reads the word "permit".** Before adding a word with a known variant, grep for the other one.
- **Nothing a family reads changes.** No notice, email or family page is touched.
- **No plan gate moves. No permit cost, team share or bill changes.** The tile "The bill" becomes "Billed to teams": a
  label only, the same figure (`/accounting` is not triggered; if a change would touch a figure, stop and say so).
- **The words pass is stage 4's, not yours.** Change a word only where this stage's drawing names it or where it sits on a
  screen this stage builds; record every other stray word you find ("Held", "Slot", "Handed out" elsewhere) for stage 4
  instead of sweeping it.
- **Re-read this file before you publish or hand off.** Another session may have edited it.

---

## What the person sees and does differently

A club admin who holds a permit:
1. **The club calendar** says what is wrong *on the booking that is wrong*. The "Outside the permit" chip on the whole day
   goes. Each booking on a day the permit gave up carries a warning and the words **On a date off**. The picnic and the
   banquet lower in the same day carry nothing, as today. Only someone who can open Permits sees it. The Permits list and the
   permit's own window say the same fact: "1 date off, with 3 bookings on it" / "3 bookings are on a date off: Dec 12." with
   "They stay booked until someone moves them."
2. **A schedule's page** opens with its facts in a quiet labelled row (Place, Days, Dates, Sent, then **Permit** as the last
   fact and a door to the permit) instead of one dotted run-on line, and its four tiles say what they count:
   **Given · Teams short of time · Clashes · Billed to teams**. The rows' marks become plain: **Set by hand**, **Date off**.
   A person without Money still sees their fourth tile (Open); on a phone the facts and figures are rows.
3. **Add permit** asks in the order a person says it: Name; then the time (Venue, Fields, Days, Start time, End time, with
   "+ Add a block" and "+ Add a date off"); First day, Last day; Cost and Budget line; and **"+ More — issuer, reference,
   who it's for, document, notes"**. Nothing is removed. No two fields share a name.
4. **House league's time**, as a league admin reads it, says "From the club, at {place}, {dates}", and the league admin
   **uses** time for a division ("Use it for", "Not used yet"). Only the club "gives".
5. **A club with no permits** stops meeting them where it books: no Permits field on New schedule, no false sentence on the
   house league card, and a setup step worded as a choice ("Hold a permit? Add it, and the club's time is tracked for you.").
   The Permits menu row stays: it is the door.

A coach, a league admin, a family and a club with no permit see no new "permit" word anywhere. **No plan gate moves.**

---

## The rulings this stage builds (pass ask n; plan §6)

- **Ask 9 · the club's marks on its calendar.** Part 1 = **A**: "On a date off" on each booking, the day chip goes. Part 2 =
  drop "Home game on club time" and reword the other to "Not {team}'s time". **Part 2 is already built** (Session A:
  `notTheirs` in `lib/club-time-words.ts:56`; "Home game on club time" is in no code). Check it, do not rebuild it.
- **Ask 11 · a club with no permits** = **A**: keep the two doors (the Permits menu row and the setup step), clear the other
  three places (the New schedule form's Permits field, the house league card's sentence, the event list's title).
- **Ask 12 · the Add permit form** = **A**: as drawn, no field removed; Cost and Budget line stay in view.
- **Ask 7 (one word per act), only where tab 6 uses it:** Give/Given are the club's alone; "Date off" replaces "No time held";
  Venue is the park, Field/Diamond its part; "Held" stays only on the Permits page; "Used" is the one word for how much of a
  permit is in use; "Slot" survives only on the club's schedule page.
- **§6a (owner 2026-12-08):** hours the club doesn't hold say nothing; a date off is said only for hours the club would
  otherwise have had (`dateOffSaid`, `lib/permit-time.ts:203`). **Build on that definition; do not add a second one.**

## Where the drawing is out of date (read before building from it)

1. **Tab 6 note cl2 says** "a booking at an hour the club does not hold is said in the booking form's own line (tab 4)".
   **§6a changed that:** it is now said nowhere. Nothing you build says it.
2. **Tab 6 section 4 (the switch) and its first-permit pointer are built** (Session A; the pointer is
   `lib/club-time-words.ts:70-72`, shown at `PermitWindows.tsx` ~849-854). Verify they read as drawn; do not rebuild.
3. **The event window's title "Fields for this event" is already built** (Stage 1, `EventWindow.tsx`,
   `lib/club-event-field-time-server.ts`). That is one of ask 11's three places, so it is done; confirm and move on.
4. **The hub's picture of the in-review schedule** still shows "Handed out 15 of 0" as a *today* problem: it is a wrong
   total you fix (see "Small defects"), not a drawing to copy.
5. **Tab 8 lists a tile "Open".** Tab 6 draws four tiles without it. "Open" is the fourth tile for a reader who cannot open
   Money (today: `FairShares.tsx:~133`, `tileOpen`); **keep it**, same position, same figure.

---

## What the code does today (leads read 2026-12-09; open each before building on it)

**Calendar marks (ask 9).**
- `components/admin/kit/club/ClubCalendarViews.tsx:64-98`: `OutsideMarksContext`; **`DayMark` (87-98) is the day chip**
  (a `RepChip` warn reading `PW.outside` = "Outside the permit", a link to the permit for a Permits reader). `OutsideGlyph`
  (74-78, 149) is today's wordless 14px warning triangle on each booking (its title and aria carry the words).
  `NotGivenMark` (100-105, used ~234; a WhereLine with "See the permit" ~368-371) is Session A's "Not {team}'s time".
- Words: `lib/permit-words.ts:442` `outside`; 109-117 `permitLine` / `permitCalendarLine` ("Outside the club's permit for …:
  Oct 12 is a date off"). **`PW.outside` / "Outside the permit" must end up used for nothing** (hub note cl2). Grep every use
  and decide per use: a date off says "On a date off"; an hour the club doesn't hold says nothing (§6a).
- The classifier: `lib/permit-time.ts:203` `dateOffSaid`, 216-238; read in `lib/club-calendar.ts` ~556-576 and
  `app/api/admin/club-calendar/route.ts`. "On a date off" is in no code today.
- Marks are drawn **only on the club Calendar page**; the house league season page gets no context.
- The drawing is Week view; **List and Month take the same words on the same bookings.**
- The permit's own window and the Permits list must say the same fact in the same words (the walk saw the permit count 3
  bookings on a date off where the schedule said "5 slots still on it": see "Small defects").

**The schedule page's top.**
- `app/[orgSlug]/admin/schedules/[scheduleId]/page.tsx:402-420` builds the facts line (place, dates, team count; words
  `lib/club-schedule-words.ts:1272-1274`: draft / sent / review variants). **828-850** is the `sch.meta` paragraph: "From the
  permit(s) <name ›>" doors (words 1370/1372 `metaFrom`/`metaFromMany`), then the dotted meta; parts get their own line
  (`PART_WORDS.metaRest`, ~1756). A schedule built with no permit has no "Permit" fact and no door.
- Tiles: `components/admin/kit/club/schedules/FairShares.tsx:128-136`, words `lib/club-schedule-words.ts:1317-1326`
  (`tileHandedOut` "Handed out", `tileShort` "Short", `tileBill` "The bill", `tileNotBilled`, `tileOpen`, `tileClashes`,
  `ofSlots`). The "Short" tile has a door to "Open slots and short teams" while anything is short (owner 2026-11-24
  ruling 3): **keep the door.** **"Teams short of time" is a count of teams, not pieces:** the figure changes meaning, so
  read what `t.short` counts (`fairness.totals`) and what the door's window lists before you rename; if the count of teams
  is not already available it is a small read, never a changed share. Say so in the PM summary.
- Row marks "Locked · Moved by hand" and "No time held" (the closed day): grep `lib/club-schedule-words.ts` and the grid
  components. `tests/unit/club-scheduler-screens-guard.test.ts` pins the tile array at ~447-454.

**Add permit.**
- `components/admin/kit/club/PermitWindows.tsx:285-432` (the form body; labels `lib/permit-words.ts:333-363`). Order today:
  Name* > [Issuer | Reference] (Issuer is a payee combobox with Money, otherwise text) > [For + Team* when For = team] >
  [From* | To*] (the permit's dates) > section "The time" (blocks: Venue*, **Facilities**, Days*, **From***, **Until***; Date
  off + Why rows; "Add a block" / "Add a date off") > summary line > (Money readers) section "Cost": [Cost | Budget line].
  **Two fields are named From** (finding 12).
- **There is no "More" disclosure in the form today.** Find the portal's *shipped* "More" / disclosure pattern and use it;
  do not invent one. `moneyLocked` shows Cost read-only for some readers.
- `lib/permit-group-scope.ts` decides who may edit a permit when an admin is limited to some team groups: **"For" drives
  that and nothing in scheduling** (checked 2026-12-07).

**House league's time (the league admin's window).**
- `lib/league-time.ts:615-720` `LEAGUE_TIME_WORDS`: title "House league's time" (616), `source` "Given by the club in
  <schedule>" (618-621), `notGiven` "Not given yet", `giveItTo` "Give it to" (625; used **twice**, once as the menu label and
  once as the drawer title, `HouseLeagueTimeWindow.tsx:~286`), `piece.hint` ("Tick the time … A tick gives it to U10 when you
  save…"), `noneGivenClubHint`, `club.use`/`club.heldBy`/`club.back`/`club.openNote`. The use is `LeagueUse` games |
  practices (`lib/league-time.ts:26`). Also `OwnTimeLevel.tsx`, `AskForTime.tsx`, `PracticeTimeWindow.tsx`,
  `OpenGameSlotsWindow.tsx`, `OpenTimesList.tsx`, `lib/league-schedule-words.ts:23,114`, and the Schedules page's line
  `ScheduleLeagueLine.tsx` / `lib/club-schedule-league-line.ts`. **The target "used for" wording is in no code.**

**A club with no permits.**
- Setup step: `lib/club-setup-words.ts:~14` ("Add your permits", button "Permits"). Menu row: `lib/admin-kit-nav.ts` / `ScopeNav`.
- New schedule form: `lib/club-schedule-words.ts:887` `noPermit` "No permit", `:904` `noPermitTyped` "No permit: type the time
  below", hint `:1519` `billNoPermitHint`; rendered in `components/admin/kit/club/schedules/NewScheduleWindow.tsx`.
- House league card: `lib/league-time-handoff.ts:147` `PERMITS_FOR_LEAGUE_WHY` ("House league's time comes from a permit",
  untrue: time can be typed), shown at `app/[orgSlug]/admin/permits/page.tsx:~313`; also `lib/league-time-handoff.ts:~114`
  ("add a permit to give time"), `lib/league-time.ts` `noneGivenClubHint` and `openNote` (~704).
- Other "held / given time" words: `lib/club-schedule-words.ts:~1819` ("of <permit names> or the time").
- Fixtures: `qa-families-fixture` is a club with no permits and no venues (the walk's no-permit club).

**Tests that pin these words or layouts** (`tests/unit/`; update the ones your change breaks, and say why in the summary):
`club-scheduler-screens-guard`, `club-permits-guard`, `club-stage13c-b-guard`, `club-schedule-several-permits-guard`,
`club-scheduler-guard`, `club-stage6b-screens-guard`, `club-stage6c-screens-guard`, `club-stage13d-time-handoff`,
`club-calendar`, `club-time`, `league-time`, `league-own-time`, `league-path`, `permit-dates-off`, `permit-time`,
`permit-stage1`, `permit-holding-place`, `club-schedule-dates-off-venues`, `board-ready-stage5-p2-field-time`,
`admin-kit-nav`, `club-schedule-parts-guard`, `club-stage13a-doors-guard`, `house-league-game-window-guard`.
(Note: `house-league-game-window-guard` and the Milton seed script already fail on `dev` from other sessions' work; do not
"fix" those, report them.)

---

## What to build

Build in this order (each part stands alone and is checked before the next):

### 1. One words home for what this stage says
A single module for the new sentences (the calendar's "On a date off", the permit's count lines, the facts' labels, the
tile names, "Set by hand", "Date off", the Add permit labels, the house league window's "Use it for" / "Not used yet", the
no-permit sentences), beside the existing words modules rather than a new pattern. Every sentence is a placeholder until
`/marketing` reads it built.

### 2. The club calendar (ask 9)
- Remove the day chip. On each booking that sits on a date off, show the warning **and the words "On a date off"** (Week,
  List, Month). Only a Permits reader sees it. The booking's aria-label carries it.
- The permit's own window and the Permits list say the same fact in the same words with the same count. The count must be
  one number from one read, not two reads that can disagree (the walk saw 3 vs 5).
- "Not {team}'s time" (built) keeps working beside it; a booking can carry both: draw the two states together at 390 px.
- Nothing changes for a booking at an hour the club does not hold (§6a): confirm it says nothing.

### 3. The schedule page's top
- The facts row (Place, Days, Dates, Sent, Permit) with **no dotted join**; the Permit is the last and quietest fact and a
  door. No permit = no Permit fact. Several permits (`metaFromMany`) must still read; **draw that state** (the hub does
  not). Parts keep their own line.
- The four tiles: Given, Teams short of time, Clashes, Billed to teams; Open for a reader without Money; the "Not billed"
  figure on a final schedule with no bill keeps its quiet state. The "Short" door stays.
- Row marks: **Set by hand**, **Date off** ("Hand-back asked" is unchanged). Census first (open point P3).
- On a phone: facts and figures as label/value rows, as the hub draws (the phone's "Permit" row and a gap before the figures).
- A clash on an in-review schedule is said in the one clash sentence (hub cs5; Stage 1's words: check they are already used
  here and fix any of the three wordings that are not).

### 4. Add permit (ask 12)
- Order and labels as drawn: Name; "The time" box (Venue, **Fields** (the sport's word, from the venue), Days, **Start time**,
  **End time**; "+ Add a block", "+ Add a date off"); **First day**, **Last day**; Cost (Money readers) with Budget line;
  **"+ More — issuer, reference, who it's for, document, notes"**; Cancel / Add permit.
- **Editing** a permit opens with More already open when any of its fields is filled.
- **A limited admin** (an admin limited to some team groups): "For" (and Team) show in the **first** view, because their save
  depends on them (`lib/permit-group-scope.ts`). The hub's drawing does not show this state: draw it, run it through
  `/design`.
- **No field is removed and nothing is saved differently**: the same payload, the same validation. Add a test that the
  request body is byte-for-byte what it was for the same inputs.
- The first-permit pointer still shows once, on the first save.

### 5. House league's time (the league admin's window)
- Subtitle "From the club, at {place}, {dates}." (no schedule name; the "Hours add up across facilities…" line goes: each row
  says its own hours). Rows: "U12 games · Tuesdays, 6:00–9:00 p.m., on Diamond 1 and Diamond 2 · 6 hours a week". The
  unassigned row reads **"Not used yet"** with a **"Use it for"** menu. Door "Add your own time" and the footer's two
  sentences stay as they are.
- The league admin **uses** time; **only the club "gives"**. Replace "Give it to" (said twice) and the tick hint's "gives it
  to U10". Someone who can open Schedules keeps their door to the schedule (the hub text says so; the drawing shows none:
  open point P2).
- The Schedules page's house league line (`ScheduleLeagueLine`) and "slot / game slot / open time" read in the same words
  **where they sit on this window and that line**; the rest is stage 4's.

### 6. A club with no permits (ask 11)
- New schedule: no Permits field until the club has a permit; the form opens on the place and the time (`NewScheduleWindow`).
- House league card: "Give house league its time" with the one door that does it (open point P4), replacing "House league's
  time comes from a permit".
- Setup step: "Hold a permit? Add it, and the club's time is tracked for you." with its Permits door; the menu row stays.
- The event window's retitle is done: confirm and test it still reads right for a club that built a schedule from typed time.

### Small defects (the walk saw them on these screens; fix where this stage touches the page, or record)
1. **"Handed out 15 of 0"** on an in-review schedule: the tile's total is wrong (`ofSlots(t.handedOut, t.seats)`). Fix it;
   say what "Given" should read before a schedule has seats.
2. **"Changed since sent" badge beside a notice reading "nothing waits to be sent"** on one final schedule: find which is
   true and make them agree.
3. **The permit counts 3 bookings on a date off where the schedule says "5 slots still on it."** (see part 2.)
4. **On a phone, Schedules has no New schedule.** Not on a page this stage rebuilds: open point P5.

---

## Open points to settle before the part they touch (each a short owner ask, with a recommendation)

- **P1 · Is House league's time (part 5) in this stage?** Tab 6 draws it and the demo's beat 3 names it a stage 5 blocker,
  but the plan's stage-5 row lists only "Date off; the schedule page's top; the Add permit form; a no-permit club"
  (asks 9, 11, 12), and the word "give" is ask 7's. **Recommend: in**, it is the same club-side clean-up and the demo needs
  it. If the owner says out, drop part 5 and the P2/P4 questions.
- **P2 · The league admin's door to the schedule.** Hub text: someone who can open Schedules "keeps the door"; no drawing
  shows it. **Recommend:** a quiet "See the schedule ›" link at the foot, only for a Schedules reader.
- **P3 · "Set by hand" (hub cs3):** does the lock ever differ from a hand move? Census the code (`locked` and `movedByHand`
  on slots). **Recommend:** if they never differ in what the club can act on, one mark "Set by hand" with the "it stays put
  in a rebuild" fact in its hint; if they do differ, keep two marks, each in plain words.
- **P4 · The house league card's "one door that does it"** (hub names no door). **Recommend:** the card's door goes to
  **Schedules** (where time is given); a club that has never built a schedule gets the New schedule door, a Permits reader
  also keeps "Add a permit".
- **P5 · New schedule on a phone.** **Recommend:** record it for stage 4/6 (the demo's club admin is at a computer); do not
  rebuild the Schedules list here.
- **P6 · Ask 12's "For" rule.** Option A says "no field removed"; hub note cp3 adds the limited-admin rule (For in the first
  view). **Recommend: build cp3 as written** (it is option A plus the one state the save needs).

---

## Tests and checks

- Unit/guard tests for the new words, the day chip gone and the per-booking words in all three calendar views, the permit
  window's and the list's count from one read, the facts row (no dotted join; no permit = no Permit fact; several
  permits), the four tiles and the Open tile, Add permit's order and labels with **an unchanged request body**, the
  limited-admin state, editing with More open, the house league window's words, and each no-permit place.
- `npm run verify:changed`, `npm run typecheck` (it needs `NODE_OPTIONS=--max-old-space-size=7000` when memory is tight),
  `npm run lint:focused -- <files>`, `npm run check:spelling`.
- **`npm run check:layout -- --changed`** for the calendar, the schedule page and the Add permit window (390 and 1440).
  It needs a running dev server and signed-in fixture sessions; if the sessions are signed out, **ask the owner before
  re-running the auth setup** (it signs every other session out). Say plainly in the report if it did not run.
- A browser look is the owner's walk. A session may still probe the server reads against **dev** data with a host-guarded
  script (`.probe/`), and must remove what it adds.

## Not in Stage 5

The booking forms' clash lines (stage 1, built). The switch and its pointer (stage 2, built). Everything on a team's club
time (stage 3, built). "Who is told" on existing windows and the word sweep across other screens (stage 4). The demo club,
its family login and the run sheet (stage 6). A club event that books like everything else, and the tick list going (stage
7). A Schedules permission and the five unasked walk questions (the parent plan's Stage 8).

## Close

`/simplify`, `/review` (high-risk: it reads shared club words and permit screens), `/design` on the built screens at 390
and a desk (the limited-admin Add permit, several permits on the schedule's facts, a booking with both marks), `/marketing`
on every sentence built, `/docs` (the club's help for permits, the calendar and schedules; **`lib/help-content/*` is shared:
stage only your own hunks**). `/legal` is not triggered (no family notice and no policy changes) and `/accounting` is not
(a label, no figure): say so in the close. Then the owner's walk as a checkable artifact (a club admin at a computer, then
a phone; exact logins; a Copy-summary button), its ledger section, the board line, the plan's §5 stage 5 row, and a close
prompt if the context is deep. **Ask before any commit.**

---

## Fixtures and logins (dev only)

- `uat-rep-club`: owner `uat-club-owner@uat-rep-club.local`, league admin `uat-club-league-admin@uat-rep-club.local`,
  coach of 15U AAA `uat-club-coach-15aaa@uat-rep-club.local`; password `UATPassword2026!`. Lakeshore Dome has a Sunday
  permit on Fields 1 to 6; **Kinsmen Park has a Saturday permit with a date off on Dec 12, 2026** (the calendar's drawing:
  three practices on it). The hub's schedule page is "Winter dome · Sundays" (final) and "Winter dome 2026–27" (in review).
- `qa-families-fixture` (owner `uat-families-owner@qa-families-fixture.local`): a club with no permits and no venues.
- **A limited admin** (an admin limited to some team groups) is needed for Add permit: find an existing fixture, or make one
  on dev and remove it after.
- `uat-rep-only` stops at the "We've published our Terms" screen for its owner and its coach; re-seeding signs every fixture
  out, so it is the owner's call.
- House league's window: a league admin on a fixture season with a club schedule given to it (the 2026-12-07 walk used a
  "Generate walk" season at "Generate Walk Park").
- `.probe/simplicity-pass/` and `.probe/sbclose/` hold earlier walk scripts (git-ignored); `.probe/sbclose/seed-walk.mjs`
  builds a final schedule on `uat-rep-club` and `unseed-walk.mjs` removes it.

## Progress (tick as you go)

- [x] Plans, the hub's tab 6 and code leads opened; anything the code disagrees with reported before building
- [x] Open points P1 to P6 answered (owner asks where needed)
- [x] One words home; the club calendar (Week, List, Month) and the permit's own count
- [x] The schedule page's top (facts row, tiles, row marks, phone) and its small defects
- [x] Add permit (order, labels, More, the limited admin) with an unchanged request body
- [x] House league's time window (if P1 is "in")
- [x] A club with no permits (three places cleared, the two doors kept)
- [x] Tests and checks
- [x] Close: reviews, drawings, words, help, the walk (§651) and records done 2026-12-09; committed `c9a6f671d`; walk §651 passed 45 of 45 (2026-12-09), calls 1 and 2 "As built"
