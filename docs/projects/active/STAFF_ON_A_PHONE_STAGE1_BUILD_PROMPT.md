# Staff on a phone — Stage 1 "Getting around"

Five pieces. Each is its own go and its own fresh chat. Paste one line:

1. "Execute Session S1-A of docs/projects/active/STAFF_ON_A_PHONE_STAGE1_BUILD_PROMPT.md" (the camp instructor's bottom bar; one Account sheet for the scorekeeper, the gate and the instructor; the arrow back to Today on all three)
2. "Execute Session S1-B of docs/projects/active/STAFF_ON_A_PHONE_STAGE1_BUILD_PROMPT.md" (a tablet at the field: the staff tools wear the phone's frame up to 900; a computer's way to Today)
3. "Execute Session S1-C of docs/projects/active/STAFF_ON_A_PHONE_STAGE1_BUILD_PROMPT.md" (the coach pages with no top bar: Notifications, Plan & billing, Join a club, the free coach's Notifications)
4. "Execute Session S1-D of docs/projects/active/STAFF_ON_A_PHONE_STAGE1_BUILD_PROMPT.md" (the More sheets: one You in one order, Account's way back, tiles none or three, "What's new" on one line, a cancelled club)
5. "Execute Session S1-E of docs/projects/active/STAFF_ON_A_PHONE_STAGE1_BUILD_PROMPT.md" (one build of the phone top bar for every workspace)

**Order:** A, B, C, D, E, with three waits that are ruled (plan §2.5, owner 2026-12-24):

- **S1-A is first, and before camps open on production.** The camps release checklist
  (`BOARD_READY_STAGE7_CAMPS_BUILD_PROMPT.md`, Session 6) refuses to open camps until S1-A is built and walked.
- **S1-C waits for One app's Session C3-D** (Inbox rows; `ONE_APP_C3_BUILD_PROMPT.md`). Both change the coach's
  Notifications page. C3-D goes first; never both in flight. **C3-D was built and walked 2026-12-30 (ledger §737).**
- **S1-D's club-sheet rows wait for Club seats' Session 4B.** That project owns what each seat's sheet lists.
- **S1-E lands before One app's iPhone half,** so the iPhone's safe areas are fitted to one bar, once.

**The go:** the owner ruled Stage 1 on 2026-12-24 (all ten Session 0 questions as recommended) and asked for this brief
the same day. Pasting a line is the go for that piece only. No commit, push or release without his yes.

**What is Stage 1 and what is the floor.** The owner's L2 answer put "Stage 1's fixes" (the findings that needed no
ruling) in the floor stage. They touch the same bars and sheets as the ruled pieces, so they are written here: S1-D's
fixes and all of S1-E are that part of the floor. The floor's own brief (small fields, small targets, "Best on a
computer") is written later and does not repeat them.

## Ruled (owner; binding)

The rulings in words: [STAFF_ON_A_PHONE_PLAN.md](STAFF_ON_A_PHONE_PLAN.md) §2.4 (the ten asks) and §2.5 (the order with
One app). The decision entries: `memory/design_decisions.md`, 2026-12-22 (staff tools get the coach and admin
navigation) and 2026-12-24 (Staff on a phone, Session 0). Drawings: the saved Session 0 page
[staff-on-a-phone-s0/index.html](staff-on-a-phone-s0/index.html), tab "Stage 1 drawn" (live at
<https://claude.ai/artifact/C1i1g1cbAN9WGhbaiFRFzF>), and the 22 December drawing
[CAMP_INSTRUCTOR_BACK_TO_TODAY_DRAWING.html](CAMP_INSTRUCTOR_BACK_TO_TODAY_DRAWING.html). **Where a ruling differs from a
picture, the ruling wins. Where the two drawings differ, the 24 December one wins** (the instructor's tab wears the
clipboard with a tick, the icon of the My sessions card on Today, not the calendar of 22 December).

| Ruling | In words | Session |
|---|---|---|
| 2026-12-22 | A staff tool in the app (scorekeeper, gate, camp instructor, any later one) has the coach and admin navigation unless a stated reason says otherwise; "it is one screen" is not one. The camp instructor gets a bottom bar (My sessions, Account) and the Account sheet gets a Today row | S1-A |
| P1 | Arriving from Today, all three staff tools show the arrow back to Today in the top bar, as every workspace does. The Today row in Account stays as the second way | S1-A |
| P2 | The staff tools' Account sheet holds who is signed in and what they hold, then Today, Send feedback, Sign out. In a browser the install row sits above Sign out and reads "Download app". Help joins when a help topic is written for volunteers and instructors (Stage 10) | S1-A |
| P3 | One width where the phone's frame starts, for the whole product: 900px. Between 641 and 900 the three staff tools wear the phone's top bar, bottom bar and Account sheet. This retires their own switch at 640 (the tablet header ruled as drawn on 2026-10-07, kept by A3 on 2026-12-19). A computer keeps its header | S1-B |
| P4 | The coach's Notifications and Plan & billing and the free coach's Notifications get the phone top bar: the bar names the page, the "?" is its last control, the page's own title row goes, Notification settings stays in the page beside "mark all read". No arrow, except the arrow back to Today when the person arrived from Today. "Join a club" is treated the same (checked below: it has no bar) | S1-C |
| P5 | One You, in one order, in every More sheet: the free coach's reads Account, What's new, Today, then Scores. Its bar and its tiles stay as ruled on 2026-10-15 | S1-D |
| T1 (PH20) | Words someone reads are never under 12px; a label over a figure may be 11px capitals; 10px is for badges and the bars' own labels. Each session fixes the read text under 12px on the screens it touches | all |
| Order (§2.5) | Camps do not open on production before S1-A. C3-D before S1-C. S1-E before the iPhone half. Club seats owns what a sheet lists. One session at a time in the bars, the sheets and the arrow | all |

## What mapping the code found (2026-12-24)

Read by two helpers the same day; the lines each ruling turns on were opened. Build from this list.

1. **The volunteers' frame was built on a written exception, and the rulings retire it.** "A gloved volunteer is never
   one mis-tap from the consumer app": no arrow, no door to Today, no account door in the header. It is written in
   `app/[orgSlug]/scorekeeper/layout.tsx:112-119`, `app/[orgSlug]/check-in/layout.tsx:101-107`,
   `lib/from-today.ts:17-18` and `:56-57`, and the head of `components/volunteer/DayOfShell.module.css`, and pinned by
   `tests/unit/one-app-c1c-volunteer-bar.test.ts:66-73` and `tests/unit/one-app-c1c-help-and-today.test.ts:111`. The
   2026-12-22 and 2026-12-24 rulings replace it. Each comment is rewritten with the ruling's date, and each test moves
   with the ruling named in it. **What stays from it:** the wordmark is inert text, never a link (pinned at
   `one-app-c1c-volunteer-bar.test.ts:75-79` and `tests/unit/public-face-s4-identity.test.ts`), and the scorekeeper's
   flip pill stays in the bar at every width.
2. **"Send feedback" was taken off the two volunteer headers on 2026-08-07** (owner call: the most crowded row, the
   audience least likely to file feedback mid-shift; `scorekeeper/layout.tsx:151-154`). P2 puts it in the Account sheet,
   one tap behind the Account tab. The header still carries none. The request-id recorder went with the old launcher
   (`scorekeeper/layout.tsx:167-168`): check what `FeedbackWidget` needs and bring back only that.
3. **There is no shared shell.** The scorekeeper's and the gate's layouts are twins that share one stylesheet
   (`DayOfShell.module.css`), one top bar (`components/volunteer/DayOfPageBar.tsx`, which draws the shared `PageBar`) and
   one bottom bar with its Account sheet (`DayOfTabBar`, the default export of
   `components/volunteer/DayOfBottomBars.tsx`). The instructor's layout (`app/[orgSlug]/instructor/layout.tsx`) borrows
   the header classes, draws `PageBar` directly, keeps "Sign out" in the header at every width (`:45`), has no bottom
   bar, no sheet and no install prompt, and its wrapper is not the shell's (`css.shell`, so it gets none of the
   `--dayof-*` tokens and its header is 52px, not the bar's 53).
4. **The gate's address is `/{org}/check-in`.** There is no `/gate`.
5. **The 640 switch is stylesheet only, and it mixes two things.** Frame rules (the bars, the tokens, what the header
   shows) and content rules (the pinned filter bar, the bucket counts, the scorekeeper's Filters fold, the gate board's
   phone toolbar) all sit at 640. P3 moves the frame. Picture 3 keeps the page's tablet layout, so the content rules
   stay at 640. ⚠ The gate board is `components/admin/CheckInBoard`, shared with the organizer's Check-in, and its
   641 rule is paired with `components/admin/tournament/AdminToolbar.module.css:85-89` (every admin toolbar): leave
   both alone (`tests/unit/toolbar-rules-guard.test.ts:203-217` pins the pair).
6. **The arrow is a stored trip, not an address.** Today's one click handler marks a trip when the tapped link passes
   `opensWorkspaceFromToday` (`lib/from-today.ts:59-61`), and the first bar to call `useArrowToToday` claims it within
   60 seconds (owner 2026-12-24; it was 15). The three staff addresses are simply not on that list. ⚠ `tests/unit/camp-staff.test.ts:114-118` forbids
   session or local storage in `InstructorPhone.tsx`: the hook goes in the bar, not in the page.
7. **A half-typed score is lost on any move away, today.** No stash, no confirm; the bars are covered while the score
   sheet is open (`scorekeeper/page.tsx:577-588`, `:990-1002`). The only stash is the one a lapsed sign-in makes. The
   arrow does not change that: with the sheet open it cannot be tapped. One app's C7 (scoring with no signal) owns what
   a held score does; do not build a stash here.
8. **The Premium coach's off-team pages have no phone bar on purpose** (`lib/coach-off-team-pages.ts:9-10`: "Computer
   only — a phone has no bar on these pages"). On a computer they already name themselves in the strip (owner
   2026-11-23). **"Join a club" (`app/[orgSlug]/coaches/link-org/page.tsx`) has no bar either,** so P4 covers four
   pages, not three. The sweep has no entry for it.
9. **The free coach's Notifications has a bar in the map and hides it:** `freeCoachBarAt` already names the page
   (`lib/coach-free-nav.ts:126`), and `CoachPortalShell.tsx:445` hides the whole header there (`hidden={isNotifications}`,
   pinned by `tests/unit/coach-free-bar-guard.test.ts:140-142`), which takes the phone bar with it.
10. **Three sheet components, not four:** the club's and the tournament's More sheet are one
    (`components/admin/kit/AdminKitBottomNav.tsx`). No shared definition of the You rows exists: each sheet writes
    Account, What's new and Today by hand, and Today's row is written three times.
11. **Account's way back is missing from one sheet only.** The Premium and the free coach's sheets both carry
    `?back=` (`CoachesBottomNav.tsx:392`, `CoachFreeBottomNav.tsx:215`); the admin sheet opens plain `/account`
    (`AdminKitBottomNav.tsx:321`).
12. **Three words for the install row.** "Download app" in every More sheet (`MoreSheetFoot.tsx:70`, shown only where
    the browser can install), "Install this app" in the volunteers' sheet (`DayOfBottomBars.tsx:213`, no such test),
    "Install app" on the Account page (`app/(consumer)/account/AccountInstallRow.tsx`). S1-A fixes the volunteers'.
    The Account page is one of the app's own pages: **an item for One app, not changed here.**
13. **The Premium sheet applies no "none or three".** `MoreSheetTiles` draws one or two tiles; an assistant coach sees
    Lineups alone (captured on 2026-12-24). The club's and the tournament's sheets apply the rule in
    `lib/nav-tiles.ts:63-64` and `:82`. Help says three (`lib/help-content/coaches.tsx:2137`).
14. **A cancelled club draws no bottom bar, on purpose** (`AdminChrome.tsx:119-121`, `:199`: the top strip stays, the
    account menu and Workspaces are the exits). `NAV_STANDARD.md` N10 says "More alone", and
    `AdminKitBottomNav.tsx:127-129,154` still holds branches for it that can never run. The standard says the code is
    the fact.
15. **On a computer, a coach or admin reaches Today through the Workspaces pill** ("All workspaces", shown only with
    two or more places; `components/shared/WorkspacesPill.tsx:86`). Their logo opens Discover. The staff tools have
    neither. That is S1-B's one ask.

## Read first

- [STAFF_ON_A_PHONE_PLAN.md](STAFF_ON_A_PHONE_PLAN.md) §2.4, §2.5, §6 (findings G-1 to G-11) and §9 ("Do not").
- `docs/agents/design/PHONE_STANDARD.md` (every Ruled row; PH19 and PH20 are this stage's) and
  `docs/agents/design/NAV_STANDARD.md` (N7, N8, N10, N12 and the section "Ruled, not built yet").
- The saved Session 0 page, tab "Stage 1 drawn": the five pictures and the note under each.
- `components/shared/PageBar.tsx`, `lib/from-today.ts`, `components/coaches/MoreSheetFoot.tsx`: the three shipped parts
  every session builds from.
- The session's own section below, then the lines it names. The map is a lead: open the lines before building on them.

## The map

| Area | Where |
|---|---|
| The shared phone top bar | `components/shared/PageBar.tsx` (props `name, nameAs, line, back, lead, action, marker, nameWraps, lineOpen`), `PageBar.module.css`; `FocusedPageBar.tsx` wraps it for Help and the setup checklist |
| The volunteers' frame | `app/[orgSlug]/scorekeeper/layout.tsx` (header `:123`, doors `:133-158`, tab bar `:173`), `app/[orgSlug]/check-in/layout.tsx` (header `:117`, doors `:129-146`, tab bar `:163`), `components/volunteer/DayOfShell.module.css` (rules at 640/641: `:60` tokens, `:157` `.deskOnly`, `:170` `.phoneBar`, `:174` header, `:202` pinned filter bar, `:283` bucket counts, `:305` tab bar), `DayOfPageBar.tsx`, `DayOfBottomBars.tsx` (tabs `:143-184`, Account sheet `:187-235`) |
| The instructor's frame | `app/[orgSlug]/instructor/layout.tsx:37-45`; `components/camp-instructor/InstructorPhone.tsx` and `.module.css` (`:62`, "no bottom bars") |
| Content rules that stay at 640 | `app/[orgSlug]/scorekeeper/scorekeeper.module.css:31`, `:502`; `components/admin/CheckInBoard.module.css:61`, `:64`; `components/admin/tournament/AdminToolbar.module.css:85-89` |
| The width the workspaces use | `lib/hooks/useIsPhoneNav.ts:26` (max-width 900; true on the server); `components/coaches/CoachesBottomNav.module.css:20`; `components/admin/kit/AdminKitFrame.module.css:49`. The score sheet already switches at 900 (`scorekeeper/page.tsx:257`, `:990`), and `SheetFrame` styles to 900 |
| The arrow to Today | `lib/from-today.ts` (`opensWorkspaceFromToday` `:59-61`, `useArrowToToday` `:108-114`, `TODAY_BACK` `:123`); marked in `components/consumer/TodayClient.tsx:75`, `:112`; read by `CoachTeamHeader.tsx:181`, `CoachPortalShell.tsx:488`, `AdminEventHeader.tsx:73-74` |
| How Today opens the three | `lib/user-contexts.ts:252-264` (volunteer card; `lib/volunteer-jobs.ts:105-108` picks check-in for a gate-only volunteer), `:818-831` (instructor card); "N games to score" in `lib/today.ts:180` |
| The More sheets | Premium `components/coaches/CoachesBottomNav.tsx` (You `:388-432`, tiles `:84-92`, `:332-334`, `:367-372`); free `CoachFreeBottomNav.tsx` (You `:203-224`); club and tournament `components/admin/kit/AdminKitBottomNav.tsx` (You `:319-338`); the one foot `MoreSheetFoot.tsx`; tiles `MoreSheetTiles.tsx`, `lib/nav-tiles.ts`; `components/whats-new/WhatsNewSheetRow.tsx`, `whats-new.module.css:3-13`; row styles `CoachesBottomNav.module.css` (`.dropItem` `:232-251`, `.dropGrid` `:430-437`) |
| Feedback | `components/feedback/FeedbackWidget.tsx` (each sheet holds its own open state and draws the window outside the sheet); `app/api/feedback/route.ts:57-70` (anyone signed in may file; one an hour); `lib/feedback-shared.ts:35-36` (the area a page defaults to) |
| The coach pages with no bar | `lib/coach-off-team-pages.ts`; `components/coaches/CoachesChrome.tsx:146-149`; `CoachNotificationsPage.tsx` (title row `:102-118`, gear `:105-115`, "mark all read" `:127-131`); `app/[orgSlug]/coaches/billing/page.tsx:20-25`; `app/[orgSlug]/coaches/link-org/page.tsx:200`, `:221`, `:249`; `CoachPageHeader.tsx:238`, `:324-328` (`helpPhoneOnly`) with `coaches.module.css:1444`; free: `CoachPortalShell.tsx:171`, `:445`, `:476-492` |
| The three bar builds (S1-E) | Premium `components/coaches/CoachTeamHeader.tsx` (names from `lib/coach-team-nav.ts:135`, `:188`; styles `coaches.module.css` `.teamBar*`); admin `components/admin/AdminEventHeader.tsx` (names from `components/admin/kit/kit-tournament-groups.ts:91`, `lib/admin-kit-nav.ts:1132`; styles `AdminKitEventHeader.module.css`); shared `PageBar` (free coach `CoachPortalShell.tsx:479`, the app's pages, the staff tools) |
| Account's way back | `components/consumer/ConsumerPageBar.tsx:67`; `lib/consumer-page-bar.ts:139-146`, `:159-171` |
| A cancelled club | `app/[orgSlug]/admin/AdminChrome.tsx:93`, `:113-121`, `:199` |
| The layout sweep | `scripts/layout-screens.mjs`: volunteers `:298-306`, `:2232-2250`; coach `:892-922`; free `:1629-1637`; admin sheets `:1670-1675`. No instructor entry, no Join a club entry, no assistant coach or newer club seat. Rules in `scripts/check-layout-invariants.mjs` (`:469-470` widens the sweep when `components/volunteer/` changes) |
| Help that names any of this | `lib/help-content/tournaments.tsx:2159` (the volunteers' sheet: "Install this app and Sign out"); `coaches.tsx:57` (the free You order), `:2137` (three tiles; the Premium You), `:2138` (the bar names the page); `org.tsx:164`, `:169`, `:477`. Camp help is on the held list (`lib/help-content/held.ts`) |

**Tests that will move** (deliberately, with the ruling named; never deleted to pass):

| Test | What it pins today | Session |
|---|---|---|
| `tests/unit/one-app-c1c-volunteer-bar.test.ts` | `:66-73` no arrow, no `/today` in the two layouts and the bar; `:122-127` exactly Score, Gate, Account; `:29-43`, `:92-106`, `:134` the 640 blocks | S1-A, S1-B |
| `tests/unit/one-app-c1c-help-and-today.test.ts` | `:111` the volunteer addresses are not places with an arrow; `:139-149` the three bars that read the trip | S1-A, S1-E |
| `tests/unit/install-banner-layer-guard.test.ts:77-89` | the Account sheet's frame and the install banner's place above the bars | S1-A, S1-B |
| `tests/unit/camp-staff.test.ts:114-118` | no storage in `InstructorPhone.tsx` (stays true) | S1-A |
| `tests/unit/coach-free-bar-guard.test.ts` | `:101-107` the free You as Today, Scores, Account; `:140-142` Notifications hides the header | S1-D, S1-C |
| `tests/unit/coach-nav-phase4.test.ts:261-280`, `tests/unit/admin-page-help.test.ts:190-208`, `tests/unit/coach-band-phase4b.test.ts:144`, `:153` | a phone has no bar on the off-team pages and keeps its own "?" | S1-C |
| `tests/unit/nav-standard-guard.test.ts` | `:166-205` sheet order (the free check is loose; What's new is not checked); `:341-460` none-or-three for the club and tournament only | S1-D |
| `tests/unit/coach-nav-phase5.test.ts:26-95`, `:129-134`; `tests/unit/admin-nav-phase3.test.ts:24-43`; `tests/unit/admin-header-bar-guard.test.ts` | how the Premium and admin bars name the page and place the "?" | S1-E |

## What every session keeps to

- **Open with the plain-language summary** of what a person will see, then the session's asks, before any code.
- **A computer is unchanged** unless the session says otherwise. These are rulings about a phone and a tablet.
- **Build from what is shipped:** `PageBar` for a top bar, the common bottom bar's look (72px, the olive pill and dot),
  `SheetFrame` for a sheet, `MoreSheetFoot`'s word and test for the install row, `FeedbackWidget` for feedback, the one
  loading line and the one notice line. A second copy of any of them is a defect. `/simplify` where a session adds a
  shared part.
- **A pinned test moves deliberately,** with the ruling and its date named in the test. Never deleted to pass.
- **The standards move with the build, in the same commit.** `NAV_STANDARD.md`'s section "Ruled, not built yet" loses
  each item as it is built and the N-row it names is rewritten; `PHONE_STANDARD.md` PH19's "Held by" names the check
  that now holds it. The phone standard never restates a navigation rule.
- **PH20 on every screen touched:** read text under 12px rises; bar labels (10px) and badges stay.
- **Not this project** (plan §2.5): the app's own pages (Today, Inbox, Account, Discover) are One app's; what a seat's
  sheet lists is Club seats'; what a held score does with no signal is One app's C7. Note an item for them, do not fix
  it here.
- **One session at a time in the bars, the sheets and the arrow.** Before starting, read the board lines of One app,
  Club seats and this project; when you start, your project's "next" line says a session is in the bars.
- **No schema, no plan gates, no prices.** Nothing in the store app names a plan or a price
  (`tests/unit/app-store-no-plans-guard.test.ts`).
- **One spelling:** "Download app", "Sign out", "Send feedback", "What's new", "Today". Grep for a word's other
  spelling before adding it; `npm run check:spelling` is in `verify:changed`.
- Other sessions share this working copy: explicit paths only; check you are on `dev`; stage, check the list and
  commit in one command; ask before any commit.
- **Each session ends with:** `/simplify` where it added a shared part, `/review`, `/docs` (the help lines in the map),
  `npm run typecheck`, `npm run verify:changed`, `npm run check:layout -- --changed` (new screens added to
  `scripts/layout-screens.mjs` first), the board line in the same commit (replace its text), and a checkable walk
  (20 to 50 boxes, one action a step, exact test logins, Copy summary) at phone width in a browser and, where the
  screen can be reached there, in the Android app against staging, opened for the owner. Anything built on a default
  the owner has not seen is listed in the walk as an owner call. The walk takes the next free § in the QA ledger.
- **Test logins** (dev and staging; the password is in the walk rule): the scorekeeper who also holds the gate,
  `uat-plus-scorekeeper@uat-plus-org.local`; the camp instructor, `uat-camp-instructor@uat-rep-club.local` (**dev only:
  camps are off on staging**); the assistant coach, `uat-club-assistant-15aaa@uat-rep-club.local`; the rep club's head
  coach, owner and admin (`uat-rep-club`); the tournament organizer (`uat-plus-org`); the free coach fixture. Not
  seeded yet: a volunteer who holds only the gate. A session that needs one adds it and names it in the walk.

---

## Session S1-A — The camp instructor, one Account sheet, and the arrow

**What a person sees.**
- **A camp instructor on a phone** has a bottom bar on My sessions with two tabs, My sessions and Account, in the
  common bar's look. "Sign out" leaves the top of the screen. Account opens a sheet: who you are and what you hold, then
  Today, Send feedback and Sign out.
- **A scorekeeper or a gate volunteer** finds the same sheet behind their Account tab, with Today and Send feedback
  added. "Install this app" now reads "Download app" and shows only where the browser can install.
- **Anyone who came to one of the three from Today** sees the arrow back to Today at the left of the top bar. Each tool
  is one screen, so the arrow stays while they work there; moving to the other tab ends it, as in every workspace.
- **A computer** is unchanged in this session: the instructor keeps "Sign out" in the header above phone width.

**Ask before building**
1. **A person who holds two kinds of tool at one club** (scores games and also instructs at a camp): one bar with every
   tab they hold, or each tool with its own bar? Recommended: each with its own for now (Score, Gate, Account; My
   sessions, Account), as the 22 December drawing shows; Today lists both places. Stage 8 walks the volunteers' own
   screens and can join them.
2. **What the instructor's line under their name says.** The volunteers' reads "Score keeping · Gate — the club".
   Recommended: the word the camp's own page uses for that person (Instructor or Helper), then the club.

**Build**
1. **The arrow (P1).** `opensWorkspaceFromToday` accepts the three addresses (`/{org}/scorekeeper`, `/{org}/check-in`,
   `/{org}/instructor`). `DayOfPageBar` reads `useArrowToToday` and passes `TODAY_BACK` as the bar's `back`; the
   instructor's bar does the same through the same component or a twin of it, never in `InstructorPhone.tsx`. Rewrite
   the two comments in `lib/from-today.ts` and the two layout comments (finding 1) with the rulings' dates.
2. **One bottom bar for three tools.** `DayOfTabBar` draws the tabs the layout gives it: Score and Gate as today, My
   sessions for the instructor (the clipboard with a tick), Account last. The instructor's layout mounts it, takes the
   shell's wrapper so the header is the bar's 53px and the page clears the bar from the shell's own budget
   (`--dayof-bottom-h`, never a hand-picked number), and marks its header "Sign out" as computer-only. Check everything
   in `InstructorPhone` that reaches the bottom of the screen against the new bar.
3. **The Account sheet (P2),** one for the three: who (name, the email if it differs, what they hold and the club);
   Today (the sun and the word, as in every More sheet: take the row from one shared place so S1-D can use it, not a
   fourth hand-written copy); Send feedback (`FeedbackWidget`, opened as the More sheets open it, with the sheet closed
   in the same tap; give the instructor's address a default area in `lib/feedback-shared.ts`); the install row
   ("Download app", shown by `MoreSheetFoot`'s own test, hidden inside the store app; the instructor's layout mounts
   `InstallAppPrompt` so the row has a listener); Sign out, last. No Help row, no public-site row (owner 2026-08-07).
4. **The sweep:** add the instructor's My sessions and its Account sheet (dev only; say how the sweep skips a screen
   that is off on staging), and the gate's Account sheet. Keep `openVolunteerAccount` working if the bar's label
   changes.
5. **Help:** `tournaments.tsx:2159` names the sheet's rows; the instructor's held help section is corrected so it is
   right when camps open.
6. **`/legal`, one look:** the feedback window is now offered to volunteers and instructors. Confirm what the window
   attaches and that the privacy policy's sentence about feedback covers them.

**Done when**
- The three tools share one bottom bar and one Account sheet with the ruled rows; the arrow shows on all three when the
  person came from Today and not otherwise; the instructor has no "Sign out" in the header at phone width.
- The moved tests name the rulings; the sweep holds the instructor's screens; `NAV_STANDARD.md` and PH19 are updated.
- The walk is published (the instructor's part on dev at phone width; the scorekeeper's and the gate's in a browser and
  in the Android app), and the hand-off tells the owner that the camps checklist's gate can now be met.

**Built and walked 2026-12-24, 35 of 35 (status: the board; walk: ledger §726).** What a later session needs to know:
- **Owner, 2026-12-24:** each tool keeps its own bar (ask 1). **Leaving My sessions while a tick has not gone asks first** (a gap this
  brief missed: a tick waits only on the open page, so the new arrow and Today row would drop it). It is the shared leave guard; a
  button that leaves carries `data-leaves-page`, and both Sign outs do. It cannot catch the phone's own Back.
- **Ask 2 was no question:** a helper never signs in, so the line under the name always reads "Instructor — the club".
- **For S1-B:** the instructor's shell is `.shell.noBuckets` (no filter bar in its bottom budget). That rule and `.deskOnly` sit in
  the 640 frame blocks and move to 900 with them. The bar's label is "Staff sections"; the sweep also accepts the old
  "Volunteer sections" until staging and production have this build.
- **For S1-D:** the Today row is `components/shared/TodaySheetRow.tsx`; the three More sheets still hold their own copies.
- **The feedback window** is Warm inside a staff tool whatever the person's setting (`useGuestKit`).

---

## Session S1-B — A tablet at the field, and a computer's way to Today

**What a person sees.** On a tablet, or a phone turned on its side (641 to 900 wide), the scorekeeper, the gate and My
sessions wear the phone's top bar (the page's name, the event or the club under it), the bottom bar and the Account
sheet. The doors and "Sign out" leave the header at those widths. The page keeps the room a tablet gives it: the search
and filters in one row, the counts as a row, the two teams side by side. Above 900 the header is today's, with one
addition (the ask).

**Ask before building**
1. **A computer's way to Today (above 900).** A computer has no Account sheet. A coach or an admin there has the
   Workspaces pill ("All workspaces" opens Today) and a logo that opens Discover; the staff tools have an inert
   wordmark. Recommended: one plain "Today" door in the header's row, left of "Sign out", with the sun and the word, on
   all three. The other answers: the Workspaces pill as the coach and admin headers have it; or nothing.

**Build**
1. **Move the frame, not the content.** In `DayOfShell.module.css` the frame rules go to 900/901: the tab bar's and
   top bar's tokens (`:60`), `.deskOnly` (`:157`), `.phoneBar` (`:170`), the header block with `.identity` and
   `[data-dayof-named]` (`:174`), the tab bar itself (`:305`). The content rules stay at 640: the pinned filter bar and
   its token (`:60`, `:202`), the bucket counts (`:283`), `scorekeeper.module.css:31` and `:502`, and the gate board's
   pair (finding 5). The token block at `:60` therefore splits in two.
2. **Bottom clearance between 641 and 900** counts the tab bar and not the pinned filter bar; everything that reaches
   the bottom composes from `--dayof-bottom-h`. The install banner stays above the bars
   (`install-banner-layer-guard.test.ts`).
3. **The score sheet** already opens as the phone's sheet up to 900. Check it over the bars at 768: the dim covers
   both bars and the sheet's foot is not behind the tab bar.
4. **The computer's door** as ruled in the ask. The wordmark stays inert.
5. **Comments and the test** that say 640 for the frame (`DayOfBottomBars.tsx`, `DayOfPageBar.tsx`,
   `ShellSignOutButton.tsx`, the two layouts, `one-app-c1c-volunteer-bar.test.ts`, `layout-screens.mjs:313`,
   `:2243-2244`).
6. **The sweep** measures the three at 768 wide as well as at phone width.
7. **`PHONE_STANDARD.md`:** the one-width rule's "Held by" names the 768 sweep; `NAV_STANDARD.md` drops the item.

**Done when**
- At 768 wide the three show the top bar, the bottom bar and the Account sheet, with the page's tablet layout intact;
  at 901 and above the header is today's plus the ruled door; the organizer's Check-in and every admin toolbar are
  untouched (the toolbar guard passes unchanged).
- The walk covers a phone on its side and a 768-wide window, in a browser and the Android app.

**Built 2026-12-24, walked 35 of 35 on 2026-12-25 (status: the board; walk: ledger §729).** What a later session needs to know:
- **Owner, 2026-12-24:** a computer's header has one Today link, the sun and the word, left of Sign out, on all three. It is
  `TodaySheetRow` (`onClose` is now optional), wearing the header's door class.
- **Three places the brief was corrected against the code:** (1) the scorekeeper's Refresh rule (`scorekeeper.module.css`) is the twin of
  the hidden page title, so it moved to 900 with the frame; (2) `.shell.noBuckets` is about the pinned buckets, so it stayed at 640;
  (3) on a phone on its side the Account sheet gets about 255px and Sign out fell below the fold: at 480px high and under its rows go two
  to a line (S1-D: a More sheet has the same height there and more rows).
- **A sheet goes with its bar** (`/review`): a tablet turned on its side with Account open crosses 900, where the sheet has no look, so
  it is drawn only at 900 and under (`useIsPhoneNav`). S1-D: check the More sheets for the same turn.
- **The sweep** measured all three at 768 already; what was missing is a failure: the Account entries now fail at 900 and under when the
  bottom bar is not drawn.
- **Left for Stage 8 and the floor** (the page, not the frame): Refresh sits alone on its own row at 900 and under, as on a phone; the
  gate board's "1 of 6 in" is 11px and shared with the organizer's Check-in, which this session does not touch.

---

## Session S1-C — The coach pages with no top bar

**Before starting:** One app's Session C3-D has landed (its board line and `ONE_APP_C3_BUILD_PROMPT.md`). If not, stop
and run S1-D.

**What a person sees.** On a phone, the coach's Notifications, Plan & billing and Join a club, and the free coach's
Notifications, have the same top bar as every other coach screen: the page's name, and the "?" as its last control.
The page's own title row is gone. On Notifications, Notification settings sits in the page's one row of controls beside
"mark all read" and looks like its neighbour. There is no arrow, unless the person came from Today. A coach who is not
the owner sees the same bar over Plan & billing's wall. A computer is unchanged.

**Ask before building:** none, unless C3-D changed the Notifications control row. Then show the owner the row with the
settings button in it before building.

**Build**
1. **Premium, three pages.** `CoachesChrome` draws the shared `PageBar` at 900 and under on an off-team page: the name
   from `coachOffTeamPageName`, the help slot as its `action`, `TODAY_BACK` when `useArrowToToday` says so. The page's
   header drops its title at every width (it already does above 900), keeping one `<h1>` per width. Rewrite the rule at
   the head of `lib/coach-off-team-pages.ts`. Retire the phone-only "?" in `CoachPageHeader` (`helpPhoneOnly`) if
   nothing else uses it.
2. **Plan & billing's "?"** stays hidden inside the store app (its help is marked `hideInApp`).
3. **Notifications:** the settings button moves from the header's actions to the list toolbar's, beside "mark all
   read", at phone width.
4. **Free Notifications:** stop hiding the phone bar (`CoachPortalShell.tsx:445` hides the whole header). A computer
   still shows no team header there (design check RDC1). The "?" is the bar's last control on this page, as ruled;
   whether the free portal's other pages follow is S1-E's ask.
5. **The sweep** gains Join a club. A static test holds "these four pages draw the bar".
6. **`NAV_STANDARD.md` N12:** the sentence that these pages "keep their own on a phone" goes; the item leaves "Ruled,
   not built yet".

**Done when**
- The four pages show the bar with the "?" last and no second title; Notification settings is in the control row; the
  arrow shows only for a trip from Today; a computer is pixel-for-pixel today's.
- The moved tests name P4. The walk covers a head coach, an assistant coach (the wall over Plan & billing) and the free
  coach, in a browser and the Android app.

**Built and walked 2026-12-30, passed (status: the board; walk: ledger §741).** What a later session needs to know:
- **The Premium bar is `CoachOffTeamBar`**, mounted by `CoachesChrome` as the first child of `<main>`, on the team bar's ground
  (`.teamHeader`), so the pin and the 53px come with it. S1-E: it already draws through `PageBar`; `CoachTeamHeader` is what is left.
- **`helpPhoneOnly` stayed.** A team address whose layout finds no team has no bar, and its "?" would be lost (help host `strip`).
- **The gear is two elements, one shown per width** (CSS at 900/901): the header's on a computer, the control row's on a phone.
- **The free portal's bar draws the "?" on Notifications only.** S1-E's ask 1 decides the other pages; `barAction` in
  `CoachPortalShell` is the one place. The no-team "Get started" row stays off Notifications, as before.
- **A cancelled portal's billing page** (the owner's way back in) is drawn outside the portal's frame, so it keeps its own title.
- **Join a club's "Already part of a club" keeps its sentence on a phone** (walk call 3). `HelpCallout` hides a note's text at 640 and under unless
  it is given `keepTextOnPhone`. Two admin notes whose sentence is the answer have it too, 2026-12-30: the admin home's "Nothing here is open to you yet" and
  the tournament Schedule's "No games scheduled yet".
- **Left for the floor:** the club admin's "Needs attention" number is still 10.5px on a phone (T1); this session raised the coach's.

---

## Session S1-D — The More sheets

**Before starting:** Club seats' Session 4B (its board line). If it is in flight, build the coach sheets and leave the
club's row (build step 2) until it lands.

**What a person sees.**
- **The free coach's You** reads Account, What's new, Today, then Scores, the order of every other sheet.
- **"What's new"** sits on one line beside its "New" pill, in every sheet.
- **Account opened from the club's or the tournament's More sheet** carries the arrow back to where you were, as it
  does from the coach portals.
- **A coach whose seat opens fewer than three of the Premium tiles** (an assistant coach, today) sees no tiles; the
  same pages are rows in the list below.
- **A cancelled club** looks as it does today. The navigation standard is corrected to say so.

**Ask before building**
1. **The assistant coach's single tile.** The standard says none, or three (N8). Applying it takes the Lineups tile
   away from an assistant; Lineups stays a row. Recommended: apply the rule as written. The other answer: keep one or
   two tiles and change the rule.

**Build**
1. **One definition of the You rows** (Account with the way back, What's new, Today), used by the three sheet
   components and by the staff tools' sheet for its Today row. The free sheet adds Scores after it; the Premium and
   admin sheets add their portal doors and Plan & billing as today. `/simplify` after.
2. **The admin sheet's Account** carries `?back=`. Check the label the arrow speaks for a club and for a tournament
   address (`workspaceReturnLabel`).
3. **"What's new" on one line** at every width the sweep measures. The label is about 7px short at 390 in the
   two-column grid (`.dropGrid .dropItem`, `.newTag`). Do not shrink the label under the floor. Add a check that holds
   the row to one line.
4. **Tiles:** the Premium sheet uses the rule the admin sheets use (`lib/nav-tiles.ts`), not a second copy.
   `nav-standard-guard.test.ts` gains the Premium case.
5. **A cancelled club:** correct N10 in `NAV_STANDARD.md` to what the product does and why; remove the branches in
   `AdminKitBottomNav.tsx` that cannot run. Listed in the walk as an owner call.
6. **Help:** `coaches.tsx:57` (the free order) and `:2137` (the tiles).
7. **The sweep** gains the assistant coach's More sheet and the More sheet of each newer club seat (league admin, head
   of rep teams, head of a level, fields and permits, website and announcements).
8. **`NAV_STANDARD.md`:** N7 states the free You's order; the free portal's exception (E13) no longer covers You.

**Done when**
- The four sheets read their You rows from one place and in one order; "What's new" is one line; Account's arrow
  returns to the club or the tournament; the assistant's sheet has no tiles and every tile's page is still a row.
- The walk covers the free coach, a head coach, an assistant coach, a club admin and a tournament organizer.

**Built 2026-12-25, all but step 2 (status: the board; walk: ledger §731).** What a later session needs to know:
- **Step 2 was built 2026-12-30** (ledger §736); the next three lines are what it was built from.
- **Step 2 waits for Club seats 4B.** The club's and the tournament's More sheet is one component, so neither carries the way back yet.
  To finish: take `plainAccount` out of `AdminKitBottomNav.tsx` and out of `MoreSheetYou.tsx` (the prop exists only for this wait), check
  the words `workspaceReturnLabel` gives for a club and a tournament address, and decide what a tournament's `?tournamentId=` does: the
  way back is the address without its query today. Then N7's "Ruled, not built yet" item and finding G-7 close.
- **Owner, 2026-12-25: "No tiles".** None, or three, on the Premium sheet too. It reaches a team manager and a treasurer as well as an
  assistant coach: each had Money as a lone tile, and each has it as a row now.
- **The You group is one component** (`MoreSheetYou`), and how a sheet opens and closes is one hook (`useMoreSheet`). The staff tools'
  Account sheet keeps its own rows and shares `TodaySheetRow`. A new row for everyone goes in `MoreSheetYou`.
- **A sheet goes with its bar:** turning a tablet past 900 with More open closes it (S1-B asked for this check).
- **A phone on its side:** the sheet has about 305px at 844 by 390, so its rows go four to a line there (480px high and under, 740 wide
  and over). It still scrolls. Narrower than that on its side, it stays at two to a line.
- **"What's new" on one line** took the gap between the two columns, not the label's size; at 380 and under the pill is slimmer too.
  `holdWhatsNewLine` in `scripts/layout-screens.mjs` holds it in every More sheet the sweep opens, with a stand-in pill when there is no news.
- **Not changed, seen on the way:** on a phone narrower than about 400px the tournament sheet's longest rows ("Venues & facilities", "Rules
  & resources", "Settings & access", "Your notifications") take two lines, as before.

---

## Session S1-E — One build of the phone top bar

**What a person sees.** Nothing new. Every workspace's phone top bar is drawn by one part, so the next change to the
bar (the iPhone's safe areas) is made once, and "every staff screen has the top bar" can be held by the nightly check.

**Ask before building**
1. **The free coach's "?" on its other pages.** Everywhere else it is the bar's last control; in the free portal it
   sits in the page (the free portal was left out of the navigation project on 2026-11-09). After S1-C the free
   Notifications page has it in the bar. Recommended: the bar, on every free page, so the rule has no exception.
2. **If a bar cannot ride on the shared part without looking different** (the admin's tab row, the Premium team switch,
   the tablet's status), stop and show the owner the difference before building it.

**Build**
1. **Capture first.** The same list of phone-width screens before and after, with the 19 December instrument
   (`.probe/one-app-eval/`; do not write a second one): every Premium coach tab, one page a level down, the club's and
   the tournament's first-level pages and one of each a level down, in Warm and Dark.
2. **The Premium team bar** (`CoachTeamHeader`) and **the admin bar** (`AdminEventHeader`) draw their phone row through
   `PageBar`: the arrow, the name, the line, the right-end controls with the "?" last. What is theirs stays theirs and
   sits beside or under it: the team switch sheet, the record-name slot, the admin's tab row, the View site globe.
   `PageBar` gains only what both need.
3. **The sweep gains one rule:** a staff screen at phone width carries the shared bar exactly once. Name its
   exclusions (the sign-in pages) in the rule.
4. **Compare.** Any pixel that moved in the bar's row is fixed, or listed in the walk as an owner call.
5. **`NAV_STANDARD.md`:** the section "Ruled, not built yet" is removed (every item is built); N12 has no exception
   left unless ask 1 kept one. `PHONE_STANDARD.md` notes that G-1 is closed.
6. **Tell One app** in the hand-off and on this project's board line: the iPhone half can fit its safe areas to one
   bar.

**Done when**
- One part draws the phone top bar in the Premium portal, the free portal, the club, the tournament and the staff
  tools; the before and after captures match, or each difference is an owner call; the new sweep rule passes on every
  staff seat.
- Stage 1 is built: the plan's ladder row and the board line say so, and the floor's brief is next.

**Built 2026-12-30, walked 39 of 39 the same day (ledger §742).** Both asks ruled the same day, as recommended: (1) the free coach's "?" is in the bar on every page; (2) where
the two builds differed, the back arrow's spacing is the coach portal's.
- **`PageBar` gained** `tone="workspace"` (the portals' inks, once), `nameAs="own"` with `PageBarName` (a record's slot, a switcher
  beside the name), `PageBarDoor` (the team and the event switch as the small line; `chevron="beside"` for the free coach's) and `PAGE_BAR_HELP` / `PAGE_BAR_CONTROL` (the "?"
  and the globe). The hosts keep their ground, their sheets, their tab row and their words. The padding round the row is one
  declaration too (`--page-bar-pad`, `app/globals.css`), with the phone's safe areas in it.
- **The free portal's topics are one table** (`FREE_PAGE_HELP`). Four pages had no "?": the front page and Team workspaces open
  Getting around, all tournaments opens Tournaments, Explore opens its own part of the guide.
- **The free coach's team switch keeps its chevron beside the team's name** (the others hold it at the bar's right): an owner call.
- **The sweep's rule is `one-top-bar`;** its exclusions are named in the rule.
