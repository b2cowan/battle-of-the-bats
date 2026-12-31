# Staff on a phone — plan

**Status:** on the board (`docs/agents/strategy/OWNER_BRIEF_PROJECTS.json`, "Staff on a phone"). This file holds the
project's steps, rulings and evidence, never its status.

**PM brief:** [STAFF_ON_A_PHONE_PM_BRIEF.md](STAFF_ON_A_PHONE_PM_BRIEF.md) · **Kickoff prompt:**
[STAFF_ON_A_PHONE_KICKOFF_PROMPT.md](STAFF_ON_A_PHONE_KICKOFF_PROMPT.md) · **The standard this project writes:**
[PHONE_STANDARD.md](../../agents/design/PHONE_STANDARD.md) · **Stage 1's build brief:**
[STAFF_ON_A_PHONE_STAGE1_BUILD_PROMPT.md](STAFF_ON_A_PHONE_STAGE1_BUILD_PROMPT.md) · **The floor's build brief:**
[STAFF_ON_A_PHONE_FLOOR_BUILD_PROMPT.md](STAFF_ON_A_PHONE_FLOOR_BUILD_PROMPT.md) (drawing: [Staff on a phone · The floor](https://claude.ai/artifact/HhzCD2tySXTxLACjAANGeA), saved copy `staff-on-a-phone-floor/`)

---

## 1. What this project is

Written 2026-12-24 on the owner's request: *"walk through every screen in stages for the backend users of each portal
from a mobile perspective and recommend changes we can make to make it a true mobile experience along the way. As we
identify themes that we want consistent across our app, log them in our design rules so each subsequent review will
keep them into consideration."*

Every screen that a person who **works** in the product uses (coaches, club staff, tournament staff, game-day
volunteers, camp instructors) is walked at phone width, stage by stage. Each stage ends with drawn proposals the owner
rules, then builds. Every theme the owner wants consistent becomes a numbered rule in one phone standard that every
later design and UX review reads first.

**End state.** A staff member can do every job they do from a phone without pinching, hunting or hitting a desk page.
Every job they should not do on a phone says so plainly and stays reachable. The rules that make that true are written
down, held by the layout sweep where they can be measured, and loaded by `/design` and `/ux` on every later review.

**Out of scope.** Platform admin and the support console; marketing pages; fan, follower and public pages (One app
Track C, C3 and C4); families (One app R2 and the family accounts project); scoring and the gate with no signal (One
app C7).

**Every screen gets a verdict, not necessarily a redraw.** One of F1's three columns (owner, 2026-12-19): **Phone job**
(redrawn to the Coaches Portal's best), **Fine on a phone** (fixed to the standard, not redrawn), **Desk job** ("Best on
a computer", reachable, not redrawn). Moving a screen between columns is an ask, with a reason.

---

## 2. Session 0 (2026-12-24): what it produced

| Piece | Where |
|---|---|
| The owner page: what moved, the census, the walk of getting around, the standard, the ladder, Stage 1 drawn, 10 asks with a Copy summary | https://claude.ai/artifact/C1i1g1cbAN9WGhbaiFRFzF (artifact `592dccaf-95fe-423c-a442-04ccf066eb70`) |
| A saved copy of the page as served, with its sort rules | [staff-on-a-phone-s0/index.html](staff-on-a-phone-s0/index.html) (its stylesheets, script and 36 pictures beside it; `sort.mjs` is the sort of every screen) |
| The phone standard, seeded PH1 to PH20 | [PHONE_STANDARD.md](../../agents/design/PHONE_STANDARD.md) |
| The capture and its numbers | Local, not in git: `.probe/one-app-eval/out-1224*` (the 12-19 instrument, reused) and `.probe/staff-phone-s0/` (the page's parts and build) |

**Nothing was built. Nothing on the page is a ruling until the owner answers it.**

### 2.1 The asks: RULED 2026-12-24, all ten as recommended (the owner's paste-back, 10 of 10 answered; in words in §2.4)

| Ask | Question | Ruled 2026-12-24, as recommended |
|---|---|---|
| **Ask 1** | This project takes over **C5** (staff phone jobs) and **C8** (one navigation for everyone) from One app Track C. One app keeps C1 to C4, C6 and C7 | Yes |
| **F1** | The sort of all 353 staff screens into the three columns (§5, appendix A) | Accept as the working sort; each stage re-asks its own |
| **T1** | The smallest words on staff screens | The admin's split everywhere: read text never under 12px, a label over a figure 11px, 10px for badges and the bars' own labels |
| **L1** | The order of the stages after getting around and the floor | House league, then coaches, then the rest of the club |
| **L2** | What "the floor" carries | Everything ruled and not built that needs no new screen drawing: the 7 screens with a small field, the 38 with a small target, "Best on a computer" on the 33 desk screens the owner named (after one small drawing of the line), Stage 1's fixes |
| **P1** | Arriving from Today, does a staff tool's bar show the arrow back (left open by the 2026-12-22 ruling, "that question goes to the dive") | The arrow on all three (scorekeeper, gate, My sessions), the same as every workspace. The reason on record against it ("a gloved volunteer is never one mis-tap from the consumer app", `lib/from-today.ts`) was tested: the Gate tab sits nearer the thumb and leaves the score list at the same cost |
| **P2** | What the staff tools' Account sheet holds | Today, Send feedback, Sign out |
| **P3** | Staff tools between 641 and 900px wide wear the phone's bar and sheet, as every other workspace does (one switch for the whole product: 900). Today's tablet header was ruled as drawn on 2026-10-07 (V4 of the tournament admin redesign) and kept by A3 on 2026-12-19; the 2026-12-22 ruling came after both | Reshape |
| **P4** | The three coach pages with no top bar (Premium Notifications and Plan & billing, free Notifications) get the bar. Asked once before: walk §522 (2026-11-13), open question Q2·5 "keep or draw a bar", ticked through as built; A1 (2026-12-19, one recipe everywhere) points the other way | Reshape |
| **P5** | The free coach's More sheet takes the one You order (Account, What's new, Today, then Scores). Its order today was ruled on 2026-10-15; the free portal was left out of the one-navigation project on 2026-11-09 (E13, "a later look") | Reshape |

**Ask 1 is ruled yes.** C5 and C8 in `ONE_APP_PLAN.md` are each one line pointing here, and the One app board line's
"remains" no longer lists them (§2.5 holds the split).

### 2.2 Where the kickoff prompt was wrong (argued from the code and the capture)

1. **"S1b · The floor" was mostly done.** H1 (16px fields) was built 2026-12-21. The gap is 7 Premium coach screens and
   the 44px debt. L2 gives the stage a better job.
2. **"Club admin is the largest and weakest" no longer holds on the numbers** (§3). The Premium coach portal carries
   the most measured debt. L1 asks the order.
3. **The 12px floor (C3 ask 12) cannot be extended to the portals as written:** 259 of 353 staff screens show a word
   under 12px outside the bars, nearly all 11px label capitals and 10px badges sized on purpose. T1 proposes the split
   the admin already has (B3, 2026-10-19).
4. **P6 and the Events sign-ups ruling meet in Stage 2.** P6 (2026-12-19): house-league sign-ups on a phone are
   approved one at a time, ticking several stays on a computer. 2026-12-21: Events sign-ups got phone tick boxes with a
   docked bar (PH18). House-league sign-ups have phone tick boxes today. Stage 2 asks which wins.
5. **The staff tools' 640px switch is a written exception** (the top-nav audit's §3; V4 of the tournament admin
   redesign, ruled as drawn 2026-10-07; kept by A3), older than the 2026-12-22 ruling. It is ask P3, not a defect.

### 2.3 What the two reviews changed before hand-off (`/design` and `/ux`, 2026-12-24)

`/design` checked the five drawings against the decisions log, the ledger and the shipped components; `/ux` walked the
flows the drawings change. What they changed on the page:

1. **An ask was dropped: W1** (should the club's Overview keep the club's name as its bar title). It is ruled:
   2026-11-07, Admin header bar option 4 ("Overview is effectively the home screen, which is why the club's name heads
   it"), A3, A4 (phones leave the club off every other bar) and D2 of 2026-11-08. A club place carries its section and
   status on the small line (A2). The page states it as a note in station A. **Ten asks, not eleven.**
2. **P1's recommendation moved** from "no arrow" to "the arrow on all three". The 2026-12-22 ruling starts every staff
   tool from the coach and admin pattern and asks each difference for a stated reason; the reason on record does not
   separate the arrow from the Gate tab already in the bar. The costs are on the page: each of the three is a single
   screen, so the arrow stays while the person works there; a mis-tap is a page load each way and a half-typed score is
   typed again.
3. **The instructor tab's icon differs from the 2026-12-22 drawing**, and the page says so: that drawing showed a
   calendar with a tick; picture 1 draws the clipboard with a tick that the My sessions card on Today wears
   (`components/consumer/HomePersonalization.tsx`).
4. **P3, P4 and P5 now carry their history** (the table above), so no ask reads as if nothing had been ruled.
5. **G-8 was confirmed as one action with two names:** "Download app" (`MoreSheetFoot`) and "Install this app" (the
   staff tools' Account sheet) raise the same install prompt.
6. **`/ux` costs added:** under P3 Reshape a phone on its side gives the two bars 125px of about 400 (as the coach
   portal and the club already do); a computer has no Account sheet under either P3 answer, so where its Today link
   goes is a detail for Stage 1's build brief; P5 moves Today from the first place to the third; Ask 1 "No" sends
   Stage 1's drawings and answers to One app's C8.
7. **Checked and left alone:** Send feedback is open to a volunteer (the feedback route takes any signed-in person);
   a coach who is not the owner has no Plan & billing row in the More sheet (the wall in the capture is reached by
   address only); the gear on coach Notifications stays in the page (N12: a page's own buttons stay in the page), where
   the app's own Inbox has its gear in the bar, a difference between the app and the workspaces that Stage 1 does not
   touch.

### 2.4 The rulings in words (owner, 2026-12-24; the written record, readable without the page)

1. **Ask 1 · Yes.** This project owns the staff side of the phone: what One app's Track C called C5 (staff phone jobs)
   and C8 (one navigation for everyone, added 2026-12-22). One app keeps the app itself: its own pages, the fan pages,
   scoring and the gate with no signal, the stores. Each of the two pieces is one line in `ONE_APP_PLAN.md` that points
   here.
2. **F1 · The sort is the working sort.** 353 staff screens: 147 phone jobs, 166 fine on a phone, 40 desk jobs
   (appendix A). Each stage opens with its own screens' columns and asks the owner about any it wants to move.
3. **T1 · The smallest words, on every staff screen.** Words someone reads are never under 12px. A label over a figure
   may be 11px capitals. 10px is for badges and the bars' own labels. Each stage fixes the read text it finds under 12px
   (PH20).
4. **L1 · The order.** Getting around; the floor; house league (ruled first on 2026-12-19); coaches; then families and
   people, the club's day, club money, rep teams for the club, tournament staff, game-day volunteers, Help and first
   run; close-out.
5. **L2 · The floor carries everything ruled that needs no new drawing of a screen:** the 7 screens with a small typing
   field, the 38 with a small target, "Best on a computer" on the 33 desk screens the owner named on 2026-12-19 (after
   one small drawing of the line, for the owner to rule), and Stage 1's fixes.
6. **P1 · The arrow back to Today on all three staff tools** (scorekeeper, gate, My sessions), when the person arrived
   from Today, as every workspace shows it. The Today row in Account stays as the second way. This answers the question
   the 2026-12-22 ruling left open.
7. **P2 · The staff tools' Account sheet holds** who is signed in and what they hold, then Today, Send feedback, Sign
   out. In a browser the install row sits above Sign out and reads "Download app". Help joins when a help topic is
   written for volunteers and instructors (Stage 10).
8. **P3 · One width where the phone's frame starts, for the whole product: 900px.** Between 641 and 900 the scorekeeper,
   the gate and My sessions wear the phone's top bar, bottom bar and Account sheet, as the coach portals, the club and
   the tournament do. This retires the staff tools' own switch at 640 (the tablet header ruled as drawn on 2026-10-07).
   A computer keeps its header; where its Today link goes is a detail of Stage 1's build brief.
9. **P4 · The three coach pages with no top bar get it:** the coach's Notifications and Plan & billing, and the free
   coach's Notifications. The bar names the page, the "?" is its last control, the page's own title row goes, and
   Notification settings stays in the page beside "mark all read". No arrow, except the arrow back to Today when the
   person arrived from Today. This replaces the 2026-11-13 call that kept them as built (walk §522, Q2·5).
   "Join a club", the paid portal's third page outside a team, was not in the capture (the screen list lacks it): Stage
   1's build brief checks it and gives it the same bar if it has none.
10. **P5 · One You, in one order, in every More sheet:** the free coach's sheet reads Account, What's new, Today, then
    Scores. Its bar and its tiles stay as ruled on 2026-10-15.

**Not a go to build.** The owner asked for Stage 1's build brief the same day:
[STAFF_ON_A_PHONE_STAGE1_BUILD_PROMPT.md](STAFF_ON_A_PHONE_STAGE1_BUILD_PROMPT.md), five sessions (S1-A the camp
instructor, the one Account sheet and the arrow; S1-B the frame at 900; S1-C the coach pages with no top bar; S1-D the
More sheets; S1-E one build of the top bar). Each session is its own go: the owner pastes its line. **S1-A was built
2026-12-24** (findings G-4, G-5 and G-8 closed) and walked the same day, 35 of 35, its five calls kept as built (ledger §726).
**S1-B was built 2026-12-24** (finding G-3 closed) and walked 2026-12-25, 35 of 35, its three calls kept as built (ledger §729, which
holds one check to repeat in the Android app). Its one ask, ruled the same day: above 900 each staff tool's
header has one Today link, with the sun, left of Sign out.
**S1-D was built 2026-12-25** (findings G-6, G-9, G-10 and G-11 closed; walked 2026-12-30, 42 of 42, ledger §731). Its one ask, ruled the same day: a coach who can
open fewer than three of the tiles sees none. Its last piece, the way back from Account for a club and a tournament (G-7), was built 2026-12-30, after Club seats 4B, and walked the same day, 10 of 10 (ledger §736).
**S1-C was built 2026-12-30** (P4; the "three pages have no top bar" half of finding G-1 closed, on four pages) and walked the same day, passed (ledger §741).
**S1-E was built 2026-12-30** (finding G-1 closed) and walked the same day, 39 of 39, its four calls kept as built (ledger §742): one part draws the phone's top bar in every workspace. Its two
asks, ruled the same day, both as recommended: the free coach's "?" is in the bar on every page, and the back arrow is the coach
portal's in the club and the tournament too. **With it Stage 1 is built and walked.** One app's iPhone half can fit
its safe areas to one bar.

**Where Stage 1's fixes sit.** L2 as ruled puts "Stage 1's fixes" (the §6 findings that needed no ruling: G-1, G-7,
G-9, G-10, G-11) in the floor. An earlier line here said they ride with Stage 1's build; the ruling is the record. They
are written into Stage 1's brief all the same, as S1-D's fixes and S1-E, because they touch the same bars and sheets
as the ruled pieces; the floor's own brief (small fields, small targets, "Best on a computer") does not repeat them.
The owner was told on 2026-12-24.

**The floor, measured again 2026-12-30** for its brief: 356 staff screens at 412 and 768. By the ruled measure (44 tall; 44 wide
only for a control with no words; the area a finger hits, not the drawn size) **19 screens have a small target on a phone and 27
on a tablet**; 4 and 6 have a small typing field, and about seven more fields sit in windows no picture opens. L2's 38 and 7 are
Session 0's counts, taken before the fixes since and with a stricter measure. Four questions about "Best on a computer" and the
older coach sheets are drawn for the owner; the brief's table takes each ruling in words.

**F-A was built 2026-12-30** (every small target and field; the brief's "Built" note has what it found). On the screens it touched,
measured at 360, 412 and 768: no small field, and no small target but the links inside a line of text. F-A's part 4 (the older coach
sheets) was left until question 4 was ruled.

**The four questions, ruled 2026-12-31, all as recommended.** (1) "Best on a computer" is the first thing under the tabs; where the
page opens with a row holding only buttons, it takes that row's empty left end; in a full-screen window it is first in the body,
under the title. (2) Only the 11 places where it is true carry it, which narrows F1's list. (3) Phones only, 640 and under; a tablet
never shows it. (4) What is left of "Coaches portal tap targets" folds into the floor as F-A's part 4, and that project closes when
the floor is walked.

**F-A's part 4 was built 2026-12-31**, on the owner's go: the foot of every older coach sheet (the dues schedule, a staff member's
access, the tag manager's ask, the lineup builder's sheets, practice groups) and the portal tour, with the small controls found
inside them. On a computer the tour now starts below the top bar, which had covered its title and Close (owner yes the same day).

**F-B was built 2026-12-31**, on the owner's go: the 11 places carry "Best on a computer" on a phone, and the layout check holds it
(once on each, nowhere else, never above 640). The rulings in words are in `memory/design_decisions.md` (2026-12-31). The floor's one
walk is §749: [STAFF_ON_A_PHONE_FLOOR_WALK.html](STAFF_ON_A_PHONE_FLOOR_WALK.html), https://claude.ai/artifact/RZwt2vWrpVvEcGFpcSD1dg.

**Two checks the rulings left to the brief, done 2026-12-24:** "Join a club" has no phone top bar, so P4 covers four
pages (S1-C). A cancelled club draws no bottom bar on purpose (the top strip stays, with the account menu and
Workspaces as the exits), so G-9 is a correction to `NAV_STANDARD.md` N10 and the removal of code that cannot run
(S1-D), listed in that walk as an owner call.

**Re-pointed in the same change:** `ONE_APP_PLAN.md` (the C5 and C8 rows, the order paragraph, R5),
`ONE_APP_PM_BRIEF.md`, the One app board line, `NAV_STANDARD.md` (a "ruled, not built yet" section; its rows change
when Stage 1 is built), `PHONE_STANDARD.md` (PH1, PH19, PH20, the widths, F1) and the decisions log (2026-12-24).

### 2.5 The seam with One app and its neighbours (written 2026-12-24 on the owner's question; RULED the same day)

The split is ruled (Ask 1). **The sequencing is ruled too (owner, 2026-12-24, "I accept"):** the four notes that needed
his call (1 camps, 2 Notifications, 3 scoring with no signal, 9 fans and families) are accepted as recommended; notes 4
to 8 were shown to him as working rules and stand. Each note's "Recommended" below is therefore the rule.

**Where each rule is held, so a session meets it without reading this section:** note 1 in the camps release checklist
(`BOARD_READY_STAGE7_CAMPS_BUILD_PROMPT.md`, Session 6) and as Session S1-A of Stage 1's build brief; note 2 in One
app's `ONE_APP_C3_BUILD_PROMPT.md` (Session C3-D) and in Session S1-C here; note 3 in `ONE_APP_PLAN.md`'s C7 row and
in S8's row of the ladder (§8); note 9 in S11's row of the ladder; notes 4, 6 and 8 in Stage 1's build brief ("What
every session keeps to"); the board carries the order between the two projects.

**Who owns what.**

| One app | Staff on a phone | The seam |
|---|---|---|
| Today, Inbox and alerts, Discover, Scores, Following, sign-in, Account (C3) | Every screen inside a workspace: the coach portals, the club, the tournament | A door on Today is One app's; the screen it lands on and its frame are this project's. The arrow back to Today was built by One app (C1-C); Stage 1 extends it to the staff tools |
| Fan pages (C4); what only an app can do (C6); the app shell, the stores, the iPhone half | The staff tools (scorekeeper, gate, camp instructor) and their frame | The shell's safe areas (the iPhone half) reach every bar, the staff bars included |
| Scoring and the gate with no signal (C7) | The same two screens' frame (S1) and their own layout (S8) | Note 3 |
| R5 "The club on a phone": the admin's Today, acting from an alert | R5's "phone audit", and every club screen an alert opens (S2 to S5) | An alert's action is One app's; the screen behind it is this project's |

**What each project has to sequence around.**

1. **Camps.** Camps must not open on production with the instructor stuck on My sessions (it was in C8's row). The
   camps release session (`BOARD_READY_STAGE7_CAMPS_BUILD_PROMPT.md`, Session 6, "the hold comes off") lists seven steps
   and none of them carries this; Session 5's second half is built and Session 6 runs at the owner's word. Either Stage
   1's instructor piece (the bar, the Account sheet with Today, the arrow) lands first, or Session 6 carries it.
   Recommended: build the instructor piece as Stage 1's first session, and add it to Session 6's "Done when".
2. **Notifications.** One app's C3-D changes the rows of the shared notification list, which the coach, the club staff
   and the family all read (`ONE_APP_C3_BUILD_PROMPT.md`, Session C3-D). P4 gives the coach's Notifications page its top
   bar and moves its "?". Same page, two projects. Recommended: C3-D first (written and ruled), then Stage 1 builds the
   bar on top; never both in flight.
3. **Scoring with no signal (C7).** Its design session has not run. It starts from Stage 1's frame for the staff tools:
   the arrow and the Today row both leave a screen that will work with no signal for one that will not, and C7 has to
   say what a held score does then. Recommended: C7's design reads P1 to P3 first; S8 (the volunteers' own screens)
   runs after C7's design, or with it.
4. **The iPhone half.** Its safe-area work touches every bar. Stage 1 turns three builds of the top bar into one (G-1).
   Recommended: Stage 1's one build before the iPhone half, so the safe areas are fitted once.
5. **The layout check.** One app's 12px floor (`app-floor`) is scoped to the app's own pages, and once leaked into the
   coach and admin notification pages (C3-A's as-built note). T1's floor for staff screens is a different rule (labels
   and badges stay), and gets its own name and scope when a stage adds it.
6. **Club seats.** That project owns what each seat's bar and More sheet list (the sheet follows the sidebar's groups).
   Stage 1 changes how the sheet behaves and looks (Account's arrow back, "What's new" on one line), never what a seat
   is given. Its Session 4B is next; Stage 1's club-sheet fixes go after it.
7. **The store test.** Nothing here needs a store upload: staff screens reach phones through the live site, and One
   app's plan sets no freeze on navigation during the 14-day test.
8. **The shared working copy.** Two projects now edit the same frame files. One session in the bars, the sheets and
   the arrow at a time; the board's "next" line of whichever project is in them says so.
9. **The "everyone" in C8.** C8 was written for every kind of user, fans and families included. This project covers
   staff; the fans' and families' navigation is the app's own pages (C1, C3). After the split nobody is asked to hold the
   two side by side. One difference is already known: the app's Inbox keeps its gear in the top bar, and a workspace
   keeps a page's buttons in the page. Recommended: this project's last stage ends with one comparison of the app's own
   pages against the workspaces; a difference on a workspace is fixed here, and one on the app's own pages goes to One
   app as an item.

---

## 3. What was measured, and what moved since 2026-12-19

**How.** The 12-19 instrument (`.probe/one-app-eval/capture.mjs`), reused. Staging (`dev.fieldlogichq.ca`, which shares
the dev database), 412×880, the app's user-agent marker, signed in fresh by password as each fixture person. Every staff
entry of `scripts/layout-screens.mjs` (353), plus 43 seat-by-seat screens and 19 of the app's own pages as staff see
them. Spot checks of 59 screens each at 360, at 768, and in a phone browser without the app marker: no sideways scroll,
no field under 16px, the same bars. Staging has camps switched off and lacks the 2026-12-23 ask-for-access wall, so 9
screens (the camp instructor, camp sign-ups, that wall, the fields seat) were captured on the local dev server.

**Added to the instrument for this project** (switches and measures, not a second tool): `--vw=` and `--ua=browser`;
words under 12px and 11px **outside the bars**; tab rows (count, whether they run off the edge); rows of controls above
the first content; seat-by-seat screens (`seat-*`). `compare-1224.mjs` joins a run to the 12-19 run.

| Surface | Screens | Target under 44px (screens) | Typing field under 16px (screens / with fields) | Tables wider than the screen | Notes |
|---|---|---|---|---|---|
| Coach portal (paid) | 125 | 25 → 24 | 61 → 11 / 62 | 12 → 12 | 7 real (skills, development, commitment, the club's bill); 4 are a colour picker |
| Coach portal (free) | 12 | 1 → 0 | 1 → 0 / 2 | 0 | Top bar 89px → 53px (E1's header built; its rows are not) |
| Club admin | 149 → 169 | 16 → 7 | 55 → 1 / 63 | 12 → 7 | The 1 is a colour picker |
| Tournament admin | 42 | 4 → 4 | 13 → 1 / 13 | 2 → 1 | The 1 is a colour picker |
| Game-day volunteers | 5 | 3 → 3 | 3 → 0 / 3 | 0 | A3 built: shared top bar and bar style. The date field is 29px tall |

**Measured for the first time** (so there is no 12-19 figure):

| Measure | Coach (paid) | Club | Tournament | Free | Volunteers |
|---|---|---|---|---|---|
| A word under 12px outside the bars (screens) | 90 | 126 | 29 | 9 | 5 |
| A word under 11px outside the bars | 30 | 86 | 19 | 5 | 5 |
| The tab row runs off the edge | 40 | 55 | 3 | 0 | 0 |
| More than five tabs in a row | 38 | 50 | 0 | 0 | 0 |
| Three or more rows of controls before the first content | 49 | 41 | 15 | 1 | 0 |
| Forms that fill the screen / small cards | 31 / 1 | 49 / 4 | 10 / 0 | | 0 / 1 |

⚠ "Rows of controls" is a guide, not a ruler: it over-counts where a row of content is a row of narrow buttons (coach
Dues). Cite a screen only after looking at it. Checked by eye: the house-league Schedule (six or seven rows and three
lime buttons before the first game, unchanged since 12-19), the tournament Schedule (four), club Families (five), the
coach Ledger (six). Club Accounting now has ten tabs.

**Ruled 2026-12-19 to 12-22 and not built** (read in the code): D1 (coach budget rows), D2 (the "jump to" sheet), D3
(the roster's List view), P6 (house-league sign-ups), F1's line "Best on a computer" (the string is nowhere in the
product), A3's amendment (the camp instructor's bar, the Today row).

**Grades** (A = reads as a native app, C = a web page that fits, D = a desk page on a phone; moved only where a measure
or a rebuilt frame moved, the rest carried from 12-19). Coach: A schedule, practice and run mode; B roster; C+ money
tables and Insights; D Documents; Help D → **B**. Free coach C+ → **B**. Club: A- Accounting and Calendar; B+ Families;
B rep teams; C+ house league; Help C → **B**; C Setup and the public site's look. Tournament: A- Dashboard; B schedule
tools; settings C → **C+**; D bracket editor. Volunteers: A- gate, B+ scorekeeper. New: camp instructor **C**; getting
around, every seat, **B**.

---

## 4. The seats (decided from what each can open)

| Seat | Phone bar (captured 2026-12-24) | Fixture |
|---|---|---|
| Club owner, club admin | Overview · Calendar · Rep teams · Accounting · More | uat-rep-club owner, admin |
| Treasurer | Overview · Accounting · More | yes |
| Registrar, league admin | Overview · Calendar · House league · More | yes |
| Head of rep teams, head of a level | Overview · Calendar · Rep teams · More | yes |
| Fields and permits | Overview · Calendar · More | yes |
| Website and announcements | Overview · Public site · More | yes |
| Member manager | Overview · Calendar · Tournaments · More | yes |
| Tournament organizer | Dashboard · Teams · Schedule · Messages · More (open); Dashboard · Results · Schedule · Messages · More (game day) | uat-plus-org |
| Head coach, assistant coach (Premium) | Overview · Schedule · Practices · Roster · More | uat-rep-club 15U AAA |
| Coach (free) | Overview · Tournaments · More | yes |
| Game-day volunteer | Score · Gate · Account (640px and under) | uat-plus-scorekeeper |
| Camp instructor | none | uat-rep-club, dev only (camps are off on staging) |

**No fixture yet** (each stage adds what it needs): a plain club Staff member; tournament-only Staff; a team's manager,
treasurer or helper; a volunteer who holds only the gate.

**Staff screens `scripts/layout-screens.mjs` lacks** (so the sweep does not check them): any camp-instructor screen;
any screen as the league admin, head of rep teams, head of a level, fields seat or website seat sees it; any screen as
an assistant coach; the house-league coach's team page; the tryout scorer's link. Stage 1's build adds the first three.

---

## 5. The sort (F1's three columns)

| Where | Screens | Phone job | Fine on a phone | Desk job | Sorted by the owner's 12-19 answer |
|---|---|---|---|---|---|
| Club admin | 169 | 43 | 100 | 26 | 96 |
| Tournament admin | 42 | 13 | 21 | 8 | 5 |
| Game-day volunteers | 5 | 5 | 0 | 0 | 0 |
| Coach portal (paid) | 125 | 78 | 41 | 6 | 6 |
| Coach portal (free) | 12 | 8 | 4 | 0 | 0 |
| **All** | **353** | **147** | **166** | **40** | **107** |

Place by place in appendix A. The rules that sort a screen id into a place are `staff-on-a-phone-s0/sort.mjs` (first
match wins; the id is the sweep's own). Seven desk screens are proposed here and were not named on 12-19: the club's
bank balance check, its rules for document types (three screens), a tournament's bracket editor and its two imports.

---

## 6. Stage 1 · Getting around: findings

Finding numbers are fixed: `PHONE_STANDARD.md` cites G-1, G-3 and G-9.

| # | Finding | Answered by |
|---|---|---|
| G-1 | One top bar, built three times (the Premium coach's, the admin's, the shared one). The free coach's "?" sits in the page. Three pages have no top bar: Premium Notifications and Plan & billing, free Notifications | A fix (one build; A1 ruled one recipe). P4 for the three pages. **Closed 2026-12-30 (S1-C the pages, S1-E the one build)** |
| G-2 | The camp instructor has no bar and no Account (a "Sign out" link in the header) | Ruled 2026-12-22 (PH19). Picture 1 |
| G-3 | Staff tools change frame at 640px; every other workspace at 900px. A tablet, or a phone on its side, gets a header with the doors in it, no bar and no Account sheet | P3 |
| G-4 | The staff tools' Account sheet has no Today row and no feedback row | Today: ruled 2026-12-22. The rest: P2 |
| G-5 | No way back to Today from a staff tool except the phone's Back | Picture 2. The arrow: P1 |
| G-6 | The free coach's You is Today, Scores, Account, What's new; the other three sheets are Account, What's new, Today | P5. **Closed 2026-12-25 (S1-D)** |
| G-7 | Account from the coach's sheet carries the way back (`?back=`), Premium and free; from the club's and the tournament's (one sheet component) it does not | A fix: the coach portal's pattern. **Closed 2026-12-30.** It waited for Club seats 4B, which holds that sheet's files (S1-D's step 2) |
| G-8 | "Download app" in every More sheet, "Install this app" in the staff tools' sheet | A fix: N7's word |
| G-9 | A cancelled club: N10 says its bar is More alone; the code draws none. No cancelled fixture | Looked 2026-12-24: the code draws none on purpose. **Closed 2026-12-25 (S1-D):** N10 corrected, the code that could not run removed |
| G-10 | An assistant coach's More sheet shows one tile (Lineups). N8: none, or three. The Premium sheet filters its tiles by what the seat can open and does not apply the rule | **Closed 2026-12-25 (S1-D; owner the same day: "No tiles"):** none or three, one rule for every sheet |
| G-11 | "What's new" wraps onto two lines beside its "New" pill in every sheet (the label is a few pixels short of fitting) | Picture 5. **Closed 2026-12-25 (S1-D)** |

**Routed to Club seats, not this project:** the Fields-and-permits seat (Tournaments off) opens the scorekeeper and
gate, and on a tournaments address meets a red "Forbidden" card that blames the connection; the member manager's bar
gives Tournaments a tab. The newer seats appear to keep a plain staff member's tournament controls. Captures:
`fields-forbidden.jpg`, `fields-scorekeeper.jpg`, `seat-membership.jpg` in the saved copy.

---

## 7. The standard, and how a theme becomes a rule

`docs/agents/design/PHONE_STANDARD.md` was seeded on 2026-12-24 with PH1 to PH20: the One app plan's ten standing
rules with their brackets, and ten rules ruled earlier that had no standard to live in. Nothing was ruled by seeding
it. It never restates `NAV_STANDARD.md` or `TABLE_AND_LIST_STANDARD.md`; it points at them.

Every stage:
1. The walk opens with **the standard check**: its screens against every Ruled row. Breaking one is a finding to fix.
2. A new pattern that should hold everywhere is its own ask (*"Make this a rule everywhere?"*), with a count of the
   screens it would change in the other portals.
3. Ruled: it goes into the standard in the same commit as the ruling's record, with one dated line in
   `memory/design_decisions.md` pointing at its PH number. Where it can be measured, the stage's build adds it to the
   layout sweep and the row's **Held by** names the check.
4. A later stage may propose changing a Ruled row only as an ask.

**Load lists.** The standard is added to `memory/agents/design-review-agent.md`, `memory/agents/ux-flow-agent.md`,
`.claude/commands/design.md` and `.claude/commands/ux.md` as binding for anything at phone width, in its own commit
whose message says it changes what every later review reads.

---

## 8. The ladder

**Order ruled 2026-12-24 (L1):** S1 getting around, the floor, S2 house league, S9 coaches, then S3, S4, S5, S6, S7, S8,
S10 and S11. Stages are sized for drawing; each drawing produces its own build brief with sessions
sized for one chat. The next stage's drawing may start once the one before is ruled, not built.

**Order amended 2026-12-30 (owner): S8 moves up to follow S2.** What is left, in order (S1-E, first on this list, was built the same day): the floor, S2 house league, S8
the volunteers' own screens, S9 coaches, S3, S4, S5, S6, S7, S10, S11. S8 is best built with One app's scoring with no signal
(C7), after C7's design session, so those two screens are redone once. How these stages sit among One app's, with every
dependency, is one table: [ONE_APP_PLAN.md](ONE_APP_PLAN.md) §9, "The order of what is left". It is an order, not a go.

| Stage | Covers | Screens (phone · fine · desk) | Measured debt |
|---|---|---|---|
| **S0** | Census, standard, ladder, Stage 1 drawn | | Done 2026-12-24 |
| **S1 · Getting around** (was C8) | Every seat's bar, More sheet, back arrow, way back to Today; the staff tools' frame. **Ruled 2026-12-24; build brief [STAFF_ON_A_PHONE_STAGE1_BUILD_PROMPT.md](STAFF_ON_A_PHONE_STAGE1_BUILD_PROMPT.md)** | 12 on the list, plus the instructor and each seat's view | Findings G-1 to G-11. Camps must not open on production with the instructor stuck on My sessions (Session S1-A, first). **Built and walked: S1-A to S1-E, 2026-12-24 to 2026-12-30** |
| **The floor** (was S1b) | What is ruled and not built across every portal (L2) | | Measured 2026-12-30: 19 screens with a small target on a phone, 27 on a tablet; 4 and 6 with a small field. Two sessions: F-A (sizes) **built 2026-12-30**, its part 4 **2026-12-31**; F-B ("Best on a computer") **built 2026-12-31**. One walk covers both (§749). [Brief](STAFF_ON_A_PHONE_FLOOR_BUILD_PROMPT.md) |
| **S2 · House league** (C5's first piece, L2 of 12-19) | Sign-ups (P6), the schedule toolbar, the season's tab row (D2), approve from an alert | 17 (6 · 9 · 2) | 2 wide tables; six or seven rows of controls; P6 against PH18 |
| **S3 · Families and people** | Look up a family and message them, People, members, documents | 29 (14 · 7 · 8) | The family record's Previous and Next foot replaces the bar |
| **S4 · The club's day** | Calendar, close a place, Permits & venues, Events and camps, Communications, the public site's notices, sponsors | 52 (12 · 30 · 10) | One form opens as a small card |
| **S5 · Club money** | Who paid, payment requests, payouts, the treasurer's seat | 27 (4 · 17 · 6) | 3 wide tables; ten tabs |
| **S6 · Rep teams for the club** | Head of rep teams, head of a level: teams, rosters, coaches, tryouts | 24 (0 · 24 · 0) | 4 small targets, 2 wide tables |
| **S7 · Tournament staff** | Game-day Dashboard, check-in, staff kit, results, schedule changes, messages, settings | 42 (13 · 21 · 8) | 3 small targets, 1 wide table |
| **S8 · Game-day volunteers** | Scorekeeper, gate, camp instructor: their own screens. **Runs after One app's design session for scoring with no signal (C7), or with it** (§2.5 note 3, ruled 2026-12-24) | 5 and the instructor's | 3 small targets (the date field) |
| **S9 · Coaches** | Premium: D1, D3, Documents, Insights, forms, the assistant's seat. Free: E1's rows | 129 (81 · 42 · 6) | 23 small targets, 12 wide tables, 11 small fields |
| **S10 · Help, Setup, first run** | P5 across every portal | 16 (0 · 16 · 0) | |
| **S11 · Close-out** | The whole sweep against every Ruled row; the standard tidied; help guides checked. **Ends with one comparison of the app's own pages against the workspaces** (§2.5 note 9, ruled 2026-12-24): a difference on a workspace is fixed here, one on the app's own pages goes to One app as an item | | |

### Every stage's cycle

1. **One owner page** (a Claude Artifact, HTML; search by title first and update, never a twin): the measured walk, the
   standard check, the end state drawn at true phone size from the shipped components, the asks with one checkbox per
   option, a Copy summary. `/design` and `/ux` before hand-off; tabs checked in a browser; the page opened for the owner.
2. The owner pastes the summary back. The rulings are recorded as ruled, here. Ruled themes go into the standard. An
   agreement is not a go to build: ask build-now or later.
3. Build brief, then builds in fresh chats. Each ends with `/simplify` where it adds an abstraction, `/review`,
   `/docs`, `npm run check:layout -- --changed`, and a checkable walk with its ledger section.

---

## 9. Do not

- Re-measure as if 12-19 never happened, or write a second capture tool.
- Plan a staff screen in One app, or one of the app's own pages here. The split is §2.5 (Ask 1, ruled 2026-12-24).
- Merge workspace bars, or reopen the parked navigation-frame unification (2026-11-05) or A1's "bars keep their
  destinations", except as an ask with a reason.
- Redraw an F1 desk job for a phone.
- Restate a `NAV_STANDARD.md` or `TABLE_AND_LIST_STANDARD.md` rule in the phone standard.
- Put a rule in the standard as Ruled unless the owner ruled it, or drop a 12-19 rule's bracket of what carries it.

---

## 10. To revise the Session 0 page

The parts are local: `.probe/staff-phone-s0/page/parts/`. `gen.mjs` writes the census tables and the icon shapes from
the capture and `sort.mjs`; `compose.mjs` gathers and patches the pictures; `build.mjs` joins the parts; `check.mjs` is
the browser check (tabs, stations, drawings at true size, every marker, the summary). Rebuild, check, republish to the
same artifact, and copy `page/` over `docs/projects/active/staff-on-a-phone-s0/`. If the local parts are gone, edit the
saved `index.html` and republish that.

---

## Appendix A · Every place, its column and its stage

### Club admin (169 screens, 48 places)

| Place | Screens | Column | Sorted by | Stage | Small target | Small field | Wide table |
|---|---|---|---|---|---|---|---|
| Notifications | 1 | Phone job | Proposed, Session 0 | S1 |  |  |  |
| Overview | 4 | Phone job | Proposed, Session 0 | S1 |  |  |  |
| The bar and the More sheet | 1 | Phone job | Proposed, Session 0 | S1 |  |  |  |
| House league: sign-ups | 2 | Phone job | Owner, F1 2026-12-19 ("approve a sign-up") | S2 |  |  |  |
| House league: the schedule | 4 | Phone job | Proposed, Session 0 | S2 |  |  |  |
| House league: field time | 3 | Fine on a phone | Proposed, Session 0 | S2 |  |  |  |
| House league: seasons, a season, standings | 5 | Fine on a phone | Proposed, Session 0 | S2 |  |  | 2 |
| House league: the season's money | 1 | Fine on a phone | Proposed, Session 0 | S2 |  |  |  |
| House league: generate the schedule | 1 | Desk job | Owner, F1 2026-12-19 ("generating a schedule") | S2 |  |  |  |
| House league: teams and the draft | 1 | Desk job | Owner, F1 2026-12-19 ("the draft") | S2 |  |  |  |
| Families: look up a family | 4 | Phone job | Owner, F1 2026-12-19 ("look up a family and message them") | S3 |  |  |  |
| Organization: The board (members) | 8 | Phone job | Owner, F1 2026-12-19 ("members") | S3 |  |  |  |
| People and their documents | 2 | Phone job | Proposed, Session 0 | S3 |  |  |  |
| Organization: Settings | 6 | Fine on a phone | Proposed, Session 0 | S3 |  |  |  |
| Plan and billing | 1 | Fine on a phone | Proposed, Session 0 | S3 |  |  |  |
| Families: duplicates | 3 | Desk job | Owner, F1 2026-12-19 ("merging duplicates") | S3 |  |  |  |
| Organization: Audit log | 1 | Desk job | Owner, F1 2026-12-19 ("the audit log") | S3 |  |  |  |
| Organization: PDF settings | 1 | Desk job | Owner, F1 2026-12-19 ("document templates") | S3 | 1 | 1 |  |
| People: document types and rules | 3 | Desk job | Proposed, Session 0 | S3 |  |  |  |
| Calendar | 5 | Phone job | Owner, F1 2026-12-19 ("the calendar") | S4 |  |  |  |
| Calendar: close a place and tell everyone | 2 | Phone job | Owner, F1 2026-12-19 ("close a place and tell everyone") | S4 |  |  |  |
| Communications: send | 2 | Phone job | Owner, F1 2026-12-19 ("look up a family and message them") | S4 |  |  |  |
| Events and camps: sign-ups and who is coming | 3 | Phone job | Proposed, Session 0 | S4 |  |  |  |
| Events and camps: set up | 5 | Fine on a phone | Proposed, Session 0 | S4 |  |  |  |
| Public site: a notice, a photo, the trophy case | 8 | Fine on a phone | Owner, F1 2026-12-19 ("a notice or a photo on the public site") | S4 |  |  |  |
| Schedules: read, change a time, send | 7 | Fine on a phone | Proposed, Session 0 | S4 |  |  |  |
| Sponsorships | 6 | Fine on a phone | Owner, F1 2026-12-19 ("sponsors") | S4 | 1 |  |  |
| Venues | 4 | Fine on a phone | Proposed, Session 0 | S4 |  |  |  |
| Permits | 5 | Desk job | Owner, F1 2026-12-19 ("permits") | S4 |  |  |  |
| Public site: the look | 3 | Desk job | Owner, F1 2026-12-19 ("the public site's look") | S4 |  |  |  |
| Schedules: build a schedule | 2 | Desk job | Owner, F1 2026-12-19 ("generating a schedule") | S4 |  |  |  |
| Accounting: Coming due | 1 | Phone job | Owner, F1 2026-12-19 ("who has paid and what is waiting") | S5 |  |  |  |
| Accounting: Overview | 2 | Phone job | Owner, F1 2026-12-19 ("who has paid and what is waiting") | S5 |  |  |  |
| Accounting: Payment requests | 1 | Phone job | Owner, F1 2026-12-19 ("payment requests") | S5 |  |  |  |
| Accounting: Setup | 6 | Fine on a phone | Proposed, Session 0 | S5 |  |  |  |
| Accounting: teams, allocations, payouts | 11 | Fine on a phone | Owner, F1 2026-12-19 ("teams and payouts in Accounting") | S5 | 1 |  | 1 |
| Accounting: Bank (the balance check) | 1 | Desk job | Proposed, Session 0 | S5 |  |  |  |
| Accounting: Budget | 1 | Desk job | Owner, F1 2026-12-19 ("building a budget") | S5 |  |  | 1 |
| Accounting: Budget vs. Actual | 1 | Desk job | Owner, F1 2026-12-19 ("Budget vs. Actual by line") | S5 |  |  | 1 |
| Accounting: Ledger and payees | 3 | Desk job | Owner, F1 2026-12-19 ("the ledger") | S5 |  |  |  |
| Organization: Coach links | 1 | Fine on a phone | Proposed, Session 0 | S6 |  |  |  |
| Rep teams: documents and the shared library | 3 | Fine on a phone | Proposed, Session 0 | S6 | 1 |  | 2 |
| Rep teams: teams, roster, schedule, coaches | 17 | Fine on a phone | Owner, F1 2026-12-19 ("rep team roster, schedule and coaches") | S6 | 3 |  |  |
| Rep teams: tryouts | 3 | Fine on a phone | Owner, F1 2026-12-19 ("tryouts") | S6 |  |  |  |
| Tournament in a club: Dashboard | 1 | Phone job | Proposed, Session 0 | S7 |  |  |  |
| Tournaments list (and its wall) | 2 | Fine on a phone | Owner, F1 2026-12-19 ("the Tournaments list") | S7 |  |  |  |
| Help | 10 | Fine on a phone | Proposed, Session 0 | S10 |  |  |  |
| Setup and first run | 1 | Fine on a phone | Proposed, Session 0 | S10 |  |  |  |

### Tournament admin (42 screens, 17 places)

| Place | Screens | Column | Sorted by | Stage | Small target | Small field | Wide table |
|---|---|---|---|---|---|---|---|
| The bar and the More sheet | 1 | Phone job | Proposed, Session 0 | S1 |  |  |  |
| Check-in and the staff kit | 2 | Phone job | Proposed, Session 0 | S7 |  |  |  |
| Dashboard | 1 | Phone job | Proposed, Session 0 | S7 |  |  |  |
| Messages | 1 | Phone job | Proposed, Session 0 | S7 |  |  |  |
| Results and scores | 1 | Phone job | Proposed, Session 0 | S7 |  |  |  |
| Schedule: read, move a game, rain delay | 5 | Phone job | Proposed, Session 0 | S7 |  |  |  |
| Teams and registrations | 2 | Phone job | Proposed, Session 0 | S7 |  |  |  |
| Schedule: health, timeline, bracket | 4 | Fine on a phone | Proposed, Session 0 | S7 |  |  | 1 |
| Set up: divisions, rules, venues, sponsors, settings, summary | 15 | Fine on a phone | Proposed, Session 0 | S7 | 2 |  |  |
| Imports | 2 | Desk job | Proposed, Session 0 | S7 |  |  |  |
| Schedule: generate | 2 | Desk job | Owner, F1 2026-12-19 ("generating a schedule") | S7 |  |  |  |
| Schedule: the bracket editor | 1 | Desk job | Proposed, Session 0 | S7 |  |  |  |
| Settings: Audit log | 1 | Desk job | Owner, F1 2026-12-19 ("the audit log") | S7 |  |  |  |
| Settings: PDF settings | 1 | Desk job | Owner, F1 2026-12-19 ("document templates") | S7 | 1 | 1 |  |
| The site: its look | 1 | Desk job | Owner, F1 2026-12-19 ("the public site's look") | S7 |  |  |  |
| Help | 1 | Fine on a phone | Proposed, Session 0 | S10 | 1 |  |  |
| Setup and first run | 1 | Fine on a phone | Proposed, Session 0 | S10 |  |  |  |

### Game-day volunteers (5 screens, 2 places)

| Place | Screens | Column | Sorted by | Stage | Small target | Small field | Wide table |
|---|---|---|---|---|---|---|---|
| Gate | 2 | Phone job | Proposed, Session 0 | S8 |  |  |  |
| Scorekeeper | 3 | Phone job | Proposed, Session 0 | S8 | 3 |  |  |

### Coach portal (paid) (125 screens, 17 places)

| Place | Screens | Column | Sorted by | Stage | Small target | Small field | Wide table |
|---|---|---|---|---|---|---|---|
| Overview, the bar, notifications | 5 | Phone job | Proposed, Session 0 | S1 |  |  |  |
| Email families | 1 | Phone job | Proposed, Session 0 | S9 |  |  |  |
| Lineups | 9 | Phone job | Proposed, Session 0 | S9 |  |  |  |
| Money: dues | 4 | Phone job | Proposed, Session 0 | S9 |  |  |  |
| Practice plans and run mode | 17 | Phone job | Proposed, Session 0 | S9 | 6 |  | 1 |
| Roster and the player page | 16 | Phone job | Proposed, Session 0 | S9 | 8 | 3 |  |
| Schedule, attendance, the game console | 11 | Phone job | Proposed, Session 0 | S9 | 2 |  |  |
| Skills and goals | 13 | Phone job | Proposed, Session 0 | S9 | 1 | 2 |  |
| Tryouts | 2 | Phone job | Proposed, Session 0 | S9 | 2 |  |  |
| A closed season | 5 | Fine on a phone | Proposed, Session 0 | S9 |  |  | 4 |
| Documents | 1 | Fine on a phone | Proposed, Session 0 | S9 |  |  | 1 |
| Insights | 14 | Fine on a phone | Proposed, Session 0 | S9 | 1 |  | 2 |
| Money: record, payables, fundraising, the club | 14 | Fine on a phone | Proposed, Session 0 | S9 | 2 | 3 |  |
| Staff, settings, plan | 5 | Fine on a phone | Proposed, Session 0 | S9 |  | 3 |  |
| Money: Budget and Budget vs. Actual | 5 | Desk job | Owner, F1 2026-12-19 ("building a budget; Budget vs. Actual by line (D1 rules rows for reading them)") | S9 | 1 |  | 4 |
| Money: Ledger and Bank | 1 | Desk job | Owner, F1 2026-12-19 ("the ledger") | S9 |  |  |  |
| Help | 2 | Fine on a phone | Proposed, Session 0 | S10 | 1 |  |  |

### Coach portal (free) (12 screens, 3 places)

| Place | Screens | Column | Sorted by | Stage | Small target | Small field | Wide table |
|---|---|---|---|---|---|---|---|
| Overview, roster, schedule, tournaments | 8 | Phone job | Proposed, Session 0 | S9 |  |  |  |
| Fees, announcements, explore | 3 | Fine on a phone | Proposed, Session 0 | S9 |  |  |  |
| Help | 1 | Fine on a phone | Proposed, Session 0 | S10 |  |  |  |
