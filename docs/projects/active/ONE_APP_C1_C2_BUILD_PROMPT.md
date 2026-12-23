# One app — Track C, stages C1 "One frame" and C2 "Behaves like an app"

Six pieces. Each is its own go and its own fresh chat. Paste one line:

1. "Execute Session C1-A of docs/projects/active/ONE_APP_C1_C2_BUILD_PROMPT.md" (the app's own pages: the top bar, the mark, the back arrow)
2. "Execute Session C1-B of docs/projects/active/ONE_APP_C1_C2_BUILD_PROMPT.md" (tournament and club pages inside the app: no footer, the app's bar on club pages)
3. "Execute Session C1-C of docs/projects/active/ONE_APP_C1_C2_BUILD_PROMPT.md" (workspaces and volunteers: Help, the free coach header, the review strip, the way back to Today)
4. "Execute Session C2-A of docs/projects/active/ONE_APP_C1_C2_BUILD_PROMPT.md" (a tap answers at once; screens are fresh on return)
5. "Execute Session C2-B of docs/projects/active/ONE_APP_C1_C2_BUILD_PROMPT.md" (touch: field size, press, keyboards, Back, notices, help topics)
6. "Execute Session C2-C of docs/projects/active/ONE_APP_C1_C2_BUILD_PROMPT.md" (the shell: the buzz on a press; needs a new app build)

C1-A comes first (B and C use its bar). C2-A and C2-B do not depend on C1 and can run beside it. C2-C is last.

**The go:** the owner asked for this brief on 2026-12-19 ("yes commit and write the build brief"), after ruling 23 of the
evaluation's 28 questions. Pasting a line is the go for that piece only. No commit, push or release without his yes.

**Ruled 2026-12-19 (L1):** both stages come before the first **public** release. They can run while the store-ready
sessions, the owner's store steps and the 14-day test are under way, and they reach phones through the live site. Only
C2-C needs an app build.

## Ruled (owner, 2026-12-19; binding)

The table, in the words he ticked: [ONE_APP_PLAN.md](ONE_APP_PLAN.md) §9, "Track C rulings". Drawing (pictures 1, 2, 4
and 5 are this brief's; 3 and 6 show later stages): saved copy
[one-app-evaluation/index.html](one-app-evaluation/index.html), live at <https://claude.ai/artifact/Eq9vvEJtdwb8xJtzJgxZXX>,
tab 5. Where a ruling differs from a picture, the ruling wins. The ones these six sessions build:

| | Ruled | Session |
|---|---|---|
| A1 | One top bar recipe on every screen inside the app: the page name in the bar, a small line under it for where you are, a back arrow one level down. Bars keep their destinations | all of C1 |
| P1 | The app's own first-level pages: the logo mark at the left, then the page name | C1-A |
| P2 | One level down in the app: a back arrow and the page name in the bar | C1-A |
| P3 | The game page: the website's footer is not shown in the app; the host club stays as a row. (The score-first layout and the action rows are C4 and C6, not here) | C1-B |
| P4 | A club's pages inside the app: the app's bar for everyone (signed out Home, Scores, Sign in; signed in Today, Schedule, Inbox, Account). "Sign in" leaves the club's band. No website footer | C1-B |
| P5 | Help, Setup and first-run pages inside a workspace wear the frame they were opened from; a topic about a computer-only control is not offered on a phone | C1-C (frame), C2-B (topics) |
| A2 | When you arrived from Today, the workspace's bar shows a back arrow that returns there | C1-C |
| A3 | Scorekeeper and gate: the same top bar recipe (the page name, the event under it) and the same bar style. Score, Gate and Account stay | C1-C |
| E1 | The free coach portal takes the paid portal's header (name in the bar, team under it). (Its rows for figures and lists are C5's coach piece, not here) | C1-C |
| G1 | The "teams to review" strip shows on the Dashboard and Teams only | C1-C |
| H1 | Field text is 16px on a phone in every portal; computers keep today's size | C2-B |

**Not ruled, so each session asks before it builds them:** everything else in C2 (the plan's rules 5 and 6 were never
put to the owner as questions), and the points marked **Ask** below.

## Five corrections to the evaluation (found mapping the code, 2026-12-19)

The page and the plan's first draft said these; the code says otherwise. The plan is corrected. Build from this list.

1. **Club pages have no bar because the owner ruled it** (Club Tier Stage 4b-1, Ask 8, 2026-10-19: "a family on the
   club's site sees the club's site"; `components/consumer/ConsumerNav.tsx:146-149`, pinned by
   `tests/unit/club-frame-guard.test.ts:131`). **P4 narrows that ruling inside the app only.** In a browser, at any
   width, a club's pages still take no platform bar.
2. **The review strip's count is not on More.** While registration is open, Teams is a tab on the phone bar and carries
   the number (`tournamentBarKeys`, `lib/admin-kit-nav.ts:807`). From the first game Teams is under More, and More's pill
   counts only unread notices and chat, or the billing alert (`AdminKitBottomNav.tsx:163-170`, owner 2026-11-05). The
   strip also carries three other messages: games to finalize, finish setup, the summary (`AdminContextStrip.tsx:107-112`).
3. **The club admin's Help page has no bottom bar either** (`AdminChrome.tsx:66-70` makes it a focused page; the capture
   agrees). P5's ruling is unchanged.
4. **The product has ONE loading state and ONE notice line, both ruled and guarded.** `components/shared/LoadingState.tsx`
   (owner 2026-08-26, 10-12, 11-29; `tests/unit/loading-state-guard.test.ts`; the layout sweep waits on its words) and
   `components/shared/PageNotice.tsx` with `useNotice` ("Saved" fades, an error stays). So C2 does **not** add grey
   placeholders or a toast on its own authority. What is missing is that **nothing paints at the moment of the tap**
   (one `loading.tsx` in the whole app), and that the app's own pages do not use the notice line.
5. **Most sheets and windows already close on the phone's Back** through one shared stack
   (`components/coaches/useBackStep.ts`: `KitDialog`, `SheetFrame`, `useDialogFloor`, all three More sheets). What is
   left out is short: `components/admin/BottomSheet.tsx` (seven callers, among them the app's own account menu and
   Schedule's sheet), `CallUpSheet`, `StartMenu`, `SidebarMenu`, `EventSwitchMenu`, `PlanMoveDialog`, `NewRoomDialog`.

## Read first

`ONE_APP_PLAN.md` §6.1 and §9 (Track C, its rulings, "P1 in full"); `CLAUDE.md`'s season rules;
`docs/agents/design/NAV_STANDARD.md` and `TABLE_AND_LIST_STANDARD.md`; `docs/agents/brand/VISUAL_IDENTITY.md` (the
lockup, and the 2026-12-19 note); the newest entries of `memory/design_decisions.md`; `AGENTS.md` on this Next.js
version before writing a `loading.tsx` or touching a layout. The drawing is the layout; it is hand-drawn in the app's
colours, so **build from the shipped components**, not by copying its markup.

## The map (read 2026-12-19 by three helpers; the lines the rulings turn on were opened. A lead: open the lines before building on it)

- **Inside the app or not:** `lib/app-shell.ts` only (`isAppShellUserAgent` on the server, `isAppShell()` in the
  browser), `lib/hooks/useInStoreApp.ts` (false through hydration), and `html[data-app-shell]` set before first paint
  by `lib/no-flash-script.ts:68` (rules at `app/globals.css:2801+`).
- **The app's own pages:** `app/(consumer)/layout.tsx:81` mounts `components/consumer/ConsumerNav.tsx`. Its top bar is
  `#consumer-topbar` (`:482`), 48px (`ConsumerShell.module.css:16,34-51`); at 900px and under it holds only
  `<BrandLockup href="/discover" size={17}>` (`:303-305`). The bar branches only on signed in or out (`:54-68`, `:220`).
  First level: `/today`, `/schedule`, `/inbox`, `/account`, and `/discover`, `/scores` for a visitor. Everything else
  under `app/(consumer)/` is one level down.
- **There is no shared page heading.** Each page draws its own: `TodayClient.tsx:92-100` (name, date, search),
  `ScheduleClient.tsx:171`, `InboxClient.tsx:47-57` (name and the gear), `account/page.tsx:90`, `ScoresClient.tsx:186`,
  `discover/DiscoverClient.tsx:359` (no heading, a sticky search), `FollowingList.tsx:167` ("← Home"), the account
  sub-pages' `paneHeading` (`appearance`, `help`, `get-the-app`, `plans`, `security`, `security/close`; `notifications`
  uses `.title`).
- **Back today:** none in a bar. `app/(consumer)/account/AccountReturnBar.tsx` shows "Back to your {workspace}" only for
  a `?back=` that names a workspace, so the Inbox gear's `?back=/inbox` shows nothing. `?back=` is the one recorded-origin
  pattern (`safeNextPath`); writers: `CoachesBottomNav.tsx:380`, `CoachFreeBottomNav.tsx:207`, `AccountMenu.tsx:11`.
- **The recipe to reuse:** the coach bar, `components/coaches/CoachTeamHeader.tsx` with
  `app/[orgSlug]/coaches/coaches.module.css` (`.teamBarBack` `:714`, `.teamBarBackRule` `:730`, `.teamBarName` `:736`,
  `.teamBarLine` `:784`, the 53px floor `:960`). Its title comes from the address (`coachDeskTitleAt`,
  `lib/coach-team-nav.ts:188`; back from `coachDrillBack` `:135`). Admin: `components/admin/AdminEventHeader.tsx`,
  `useDeskTitle` (`DeskNamedPage.tsx:47`).
- **The mark:** `components/shared/BrandLockup.tsx` has no mark-only mode; shapes in `lib/brand-mark.ts`;
  `tests/unit/public-face-s4-identity.test.ts:78-83` requires `<BrandLockup` in `ConsumerNav.tsx`.
- **Tournament pages:** frame div in `app/[orgSlug]/[tournamentSlug]/layout.tsx:316`
  (`components/public/TournamentFrame.module.css`, `lib/public-frame.ts`); footer `<TournamentFooter>` `:364`
  (`components/public/TournamentFooter.tsx`: a contact address, page links, the host club). The app's bar is
  `<ConsumerNav variant="tournament">` from `app/layout.tsx:118`, drawn only on a tournament route
  (`ConsumerNav.tsx:143-149, 200`). Game page: `schedule/[gameId]/page.tsx`.
- **Club pages:** `app/[orgSlug]/layout.tsx:180` wraps in `components/public/ClubFrame.tsx` (`ClubBar.tsx:66` band,
  "Sign in" `:98`, account menu `:92`; `ClubFooter.tsx:36`: a contact address, links, "Contacts and documents").
  `showsTournamentChrome` (`lib/consumer-routes.ts:125-129`) is what keeps the bar off them.
- **Volunteers:** `app/[orgSlug]/scorekeeper/layout.tsx:117-121`, `check-in/layout.tsx:111-117`,
  `components/volunteer/DayOfShell.module.css`, the bar `DayOfTabBar` (`DayOfBottomBars.tsx:131`). Today: a 52px header
  (the name and the organization) and a 62px bar; every other bar is 72px.
- **Help and Setup:** coach Help `app/[orgSlug]/coaches/help/page.tsx` sits outside the team layout that draws the
  title bar; `CoachesChrome.tsx:65,106-116` gives it a bare shell with no bottom bar; free coach Help the same
  (`CoachPortalShell.tsx:163,326`). Admin: `AdminChrome.tsx:61-70` (`/admin/onboarding` and `/admin/help` are focused).
- **Free coach header:** `components/coaches/CoachPortalShell.tsx:371-443` (`.mhead`, 89px; the 10px label always reads
  "Coaches Portal"), chosen by address (`app/coaches/layout.tsx:56`).
- **The strip:** `components/admin/AdminContextStrip.tsx`, mounted in `AdminKitBottomNav.tsx:220` on the tournament bar;
  never points at the page you are on (`:113-119`); dismissal per event in the browser's storage.
- **Which admin bar:** `tournamentBar = onTournaments || tournamentOnly` (`AdminKitBottomNav.tsx:70`), so the club's
  Tournaments list wears the event's bar; pinned by `tests/unit/admin-nav-phase2b.test.ts:155`.
- **Into a workspace from Today:** `TodayClient.tsx:151-156` → `HomePersonalization.tsx:443`. Back: the Today rows in
  the More sheets (`CoachesBottomNav.tsx:390`, `CoachFreeBottomNav.tsx:198`, `AdminKitBottomNav.tsx:315`). Nothing
  records the trip.
- **Waiting and returning:** one `loading.tsx` (`app/(consumer)/family/`). Today and Schedule draw a grey block while
  they fetch (`TodayClient.tsx:102`, `ScheduleClient.tsx:181`); Inbox a "Loading…" line; Account, Discover and Scores
  show nothing until the server answers. None of Today, Schedule or Inbox reloads when the screen comes back. Existing
  one-off patterns: `useVisiblePoll.ts`, `use-chat-unread.ts:47`, `lib/admin-worklist.tsx:75`. `lib/coaches-context.tsx`
  loads once.
- **Touch:** fields are 15px in `app/globals.css:2167-2175` (`.form-input`, `.form-select`, `.form-textarea`) and 14px
  in `coaches.module.css:5082-5088` (through `--type-body`); 16px is set screen by screen today
  (`discover/page.module.css:627`, `register.module.css:738`). `:active` 44 rules, `:hover` 1,183; `.btn-primary:hover`
  lifts (`globals.css:1805`) and the kit turns that off (`:2000-2003`). `inputMode=` 136 uses, `enterKeyHint=` 3.
- **Help words:** the model's `hideInApp` (`lib/help-content/index.ts:17,32,61`) hides a topic in the store app; there
  is no computer-only field. "How to collapse the sidebar": `lib/help-content/coaches.tsx:153`, `org.tsx:379`. "your
  free home base": `coaches.tsx:11`. "click" appears 408 times in what a customer reads, 283 of them in help.
- **The shell** (`C:\flhq-app\cap`, a private repository): Back is the shell's own (`MainActivity.java:136-150`, goes
  back in the page's history, so a sheet on the shared stack closes first). No haptics plugin. The page reaches native
  code through `window.Capacitor.Plugins` (`lib/native-push-client.ts`, `lib/export/deliver-file.ts`).
- **The checks:** `npm run check:layout` (`scripts/check-layout-invariants.mjs`, screens in
  `scripts/layout-screens.mjs`; rules page-overflow, tap-floor, control-width, type-ladder, list-ground,
  content-overflow, sticky-no-travel, contrast, field-floor, hidden-behind-chrome). The evaluation's own capture and
  measure script is local only: `.probe/one-app-eval/capture.mjs` (it sets the app's user-agent marker).

## What every session keeps to

- **Open with the plain-language summary** of what a person will see, then the session's asks, before any code.
- **One way to tell "inside the app":** `lib/app-shell.ts` and `html[data-app-shell]`. Prefer the attribute in CSS for
  showing and hiding, so nothing flashes while the page wakes up. No second detector.
- **A computer is unchanged** unless a session's ask says otherwise. These are phone rulings.
- **The standing bar rules:** bars never shrink on scroll; back is the arrow only, never "Back to…" words; 44px targets;
  a record's name wraps and is never cut; one lime per screen; Warm and Dark both; in Dark the mark takes the text colour.
- **A closed season stays one page, and a team with no live season has one door** (`CLAUDE.md`). Nothing here adds a
  frame element, a placeholder or a refresh that shows a live tool for such a team. A house league season and a club's
  fiscal year still read in place.
- **Build from what is shipped.** The coach bar's recipe, the one loading line, the one notice line, the one Back
  stack. A second copy of any of them is a defect.
- **A pinned test moves deliberately**, with the ruling named in the test. Never deleted to pass.
- **Nothing in the app names a plan or a price** (`tests/unit/app-store-no-plans-guard.test.ts`). No schema. No plan gates.
- Other sessions share this working copy (store-ready may be running): explicit paths only; ask before any commit.
- **Each session ends with:** `/simplify` where it added a shared part, `/review`, `/docs`, `npm run typecheck`,
  `npm run verify:changed`, `npm run check:layout -- --changed`, the board line in the same commit, and a checkable walk
  (20 to 50 boxes, one action a step, exact test logins, Copy summary) at phone width in a browser and on the Android
  app against staging, opened for the owner. Things built on a default the owner has not seen are listed in the walk as
  owner calls.
- **Each C1 session adds the check for its own rule:** a screen shown inside the app has a top bar that names the place,
  one level down it has a back control at least 44px, and it shows no website footer. The layout sweep has no in-app
  pass today; add one, or a guard test, and say which.

## Session C1-A — the app's own pages

**What a person sees.** Today, Schedule, Inbox and Account (and Discover and Scores for a visitor) open with one 53px
bar: the olive mark at the left, the page's name, and the page's own button at the right (search on Today, alert
settings on Inbox). The logo strip and the heading row under it are gone, so about 75px more of the page is on screen.
One level down (the account pages, All following, closing an account, the family pages) the bar shows a back arrow and
the page's name, and the page no longer repeats its name in a heading. The bottom bar does not change.

**Build**
- One shared top bar for the pages under `app/(consumer)/`, drawn from the coach bar's recipe (the same sizes, the same
  arrow, rule and small line). The page's name and its parent come from the address, in one map beside
  `lib/consumer-routes.ts`, the way the coach bar reads `coachDeskTitleAt`. A page under the group with no entry in the
  map fails a guard.
- **The mark** is drawn by `BrandLockup` in a new mark-only form (22px, no name, not a link), never by a hand-drawn
  copy. Extend `public-face-s4-identity` to allow the bare mark in this bar and nowhere else, and change the note in
  `VISUAL_IDENTITY.md` from "not built" to built.
- The small line: Today's date. No other first-level page has one unless it has a real fact to show (an owner call in
  the walk).
- The page's own button moves into the bar: Today's search, Inbox's gear. Each keeps a 44px target.
- One level down, the arrow goes to the page's parent. A safe `?back=` naming one of the app's own first-level pages
  wins (so alert settings opened from the Inbox gear returns to Inbox). "Back to your {workspace}" becomes the same
  arrow with the same target (an owner call in the walk: the words go).
- Remove each page's own heading and its in-page "← Home" link once the bar carries them. Leave the bottom bar and its
  tests (`one-app-schedule`, `chat-pause-guard`) alone.

**Ask before building**
1. **Does a phone browser get this bar too, or only the app?** Recommended: every phone-width view of these pages (the
   app, the installed web app and a phone browser), with computers keeping today's top bar. One look and one piece of
   code; "inside the app" then decides only what a browser cannot do.
2. **The name in the bar for `/discover`.** A visitor's tab calls it "Home"; a signed-in person reaches it from Today's
   search. Recommended: "Discover" in both cases. Say if the visitor's should read "Home" to match the tab.

**Ruled 2026-12-19 (owner, at the session's start; both were the session's own recommendation, which differed from the
brief's above).** 1: every phone width (the app, the installed web app and a phone browser), computers unchanged, and **a
signed-out visitor in a phone browser keeps the name beside the mark**, since the P1 ruling gave the bare mark to the app's bar
and nothing else on a visitor's screen would name us. Inside the store app everyone sees the bare mark. 2: **the visitor's bar
reads "Home"** (the lit tab's word) and **a signed-in person's reads "Discover"** (one level down from Today, with the arrow).

**Walked 2026-12-19:** 43 of 43 passed, on dev in a phone browser and on the Android app, and all nine owner calls were
ruled "As built" (ledger §702). The defaults listed below now stand.

**Built 2026-12-19.** One map (`lib/consumer-page-bar.ts`) names every page in the group, its parent and its button; one bar
(`components/consumer/ConsumerPageBar.tsx`) draws it at 900px and under; the pages' headings carry `data-bar-named` and fold
away there through one rule in `app/globals.css`. **The in-app check is a guard test, not a layout-sweep pass:**
`tests/unit/consumer-page-bar.test.ts` (every page named, first level wears the mark, one level down has a 44px arrow, the
`?back=` rule, every heading marked, the names are the pages' own words). Defaults the owner has not seen, listed in the walk
as owner calls: a record's page (a child, a team, a season recap) keeps the record's name as its heading and the bar names
the kind ("Child", "Team"); a family's team page goes back to Today when the family has one team ("Your family" would open
the same team again) and to "Your family" when it has several (the page tells the bar, `ConsumerBarParent`); the sign-in and
sign-up cards keep their titles under the bar's short name; All following's
count leaves the phone with its heading; Scores keeps its line under the bar; Chat (paused) keeps its own heading and way
back. Not unified: the coach bar still holds its own copy of the recipe (`coaches.module.css`); this bar copies its measures
and names them, and folding the two into one shared part is left for C1-C, which redraws the free coach header.

## Session C1-B — tournament and club pages inside the app

**What a person sees.** Inside the app, a tournament's pages and a club's pages end where their content ends: the
website's footer is not there. A club's pages have the app's bar at the bottom, so there is a way back to Today (or, for
a visitor, to Home, Scores and Sign in). The club's band no longer carries "Sign in" inside the app, because the bar
does. In a browser nothing changes.

**Build**
- **List every door in `TournamentFooter` and `ClubFooter` first** and give each a place the app still shows, or report
  it. Ruled places: the host club stays as a row on the game page; a club's contact details and documents stay as the
  last rows of its Home ("Contacts and documents" is already a page). "Built on FieldLogicHQ" is not shown in the app.
  If a policy link or a contact route would be reachable only through a footer, stop and run `/legal` before hiding it.
- Hide both footers with `html[data-app-shell]`, and take back the space the bar's padding assumed.
- Club pages get the app's bar inside the app, for everyone. This narrows the 2026-10-19 ruling (correction 1): keep
  "no platform bar on a club page in a browser, at any width", and move `club-frame-guard` deliberately to pin both
  halves. `public-tournament-stage1-frame-guard` (`:289`, one footer on every page; `:328`, no app bar in a browser)
  moves the same way.
- Inside the app the club band drops "Sign in". For a signed-in person the band's account menu goes too, since Account
  is on the bar (an owner call in the walk).
- The organizer's and the club's band and tabs are the top bar on their own pages and do not change. Their colours stay
  on their pages only.
- Not here: the game page's new layout (score first, Directions, Add to calendar, Follow, Share). That is C4 and C6,
  drawn again first.

**The doors, listed (2026-12-19).** `TournamentFooter`: the event's name; the address with Copy (when the organizer's
contact switch is on); the page list (the tabs again); "Hosted by {club} ›" or "Run by {organizer}"; the paid credit.
`ClubFooter`: the club's name; the address with Copy; the social tiles; "Contacts and documents"; a preview club's line;
the paid credit. Found while listing them: **a phone reached the tournament's address only through the footer** (Rules
shows it only when there are rules, News only when there are no posts, the Overview never); **the game page had no host
row** (the band's host link is desk-only; the Overview's host card shows only when the club has something open now); and
**a club's address and socials had left its Home** because the footer carried them. Neither footer carries a policy link;
`/legal` found no exposure in hiding either (2026-12-19).

**Ruled 2026-12-19 (owner, at the session's start; all four as recommended).** 1: the tournament's address is the
Overview's last rows inside the app. 2: the host row is on the game page **and** the Overview. 3: inside the app the club
band drops its account menu too at phone width, as the tournament band does; a coach's teams are Today's cards, the staff
door stays as an icon. 4: **the installed web app counts as inside the app** (the store app's attribute AND the display
mode), the rule the tournament pages' bar already kept.

**Built 2026-12-19.** Both footers carry `data-web-footer`, hidden inside the app by one rule in `app/globals.css`. The
footer's doors are one shared part, `components/public/InAppFootRows.tsx`, drawn in the app only (PublicParts
`.appOnly`): the club's Home ends with its address, socials and "Contacts and documents" (`ClubHomeFootRows`, left out
when the home's About us row already opens that page); the Overview ends with the address and the host; a game's page
with the host. The club frame mounts `<ConsumerNav variant="club">` (the phone bar only, the tournament bar's light skin),
hidden in a browser by `ClubFrame.module.css`, which also gives the bar its 72px back in the app and steps the band's
`.visitorDoor` aside at phone width. The club bar asks who is signed in only when installed (`useStandalonePWA`), so a
browser fetches nothing for a bar it hides. In the installed web app the free event's floating banner and badge get their
room from the page's foot now the footer is gone (the store app shows neither). **The in-app check is a guard test, not a
layout-sweep pass:** `tests/unit/one-app-c1b-in-app-frame.test.ts` (every footer marked, the one rule, every door's new
place, the rows app-only), with both halves of the narrowed Ask 8 in `club-frame-guard` section 2. Moved deliberately,
each naming the ruling: `public-tournament-stage1-frame-guard` (the bar's light skin selector), `account-sheet-phone-guard`
(the staff door), `place-closures-2c` (the home hand-over renamed `HomeClub`), `club-tryout-blurb-preview` (the site's
height), `public-page-layout-guard` and `public-tournament-sponsors` (sponsors last, then the app-only rows),
`public-tournament-stage2-guard` (the rows piece joins the frame-only users; the host read side by side). Help: the club
Home article says where the address and socials are in the app. Defaults the owner has not seen, owner calls in the walk:
the rows carry no heading (each row says what it is); the band's right side is empty in the app for a family with no
staff door; a free event in the installed web app keeps its floating banner.
**Review 2026-12-19 (/review, standard tier: no Critical or High).** Fixed: the editor's previews (the club site preview
and the admin tournament preview) keep their footer, the band's Sign in and no bar room when opened from the installed
web app — the admin edits that footer there (`data-club-preview` on the site; no marker on a preview footer); and a
game's page starts the host lookup beside its own reads instead of after them. Recorded, not changed: a computer with the
web app installed also shows no footer (ask 4 counts the installed web app at every width; the app-only rows carry the
doors); a signed-in family sees the visitor's tabs for a moment on a cold club page in the app, the tournament bar's
known trade; a preview club's footer notice is not shown in the app.

**Walked 2026-12-19: 30 of 30 passed, on dev in the browser and on the Android app, and all four owner calls were
ruled "As built" (ledger §704). The defaults listed above now stand.**

## Session C1-C — workspaces and volunteers

**What a person sees.** Help opened inside the coach portal or an admin area looks like the rest of it: a title bar
with a back arrow, and the bottom bar still there. A free coach's screens have the same header as a paid coach's. The
scorekeeper and gate screens have the same bar style as everything else. An organizer sees the "teams to review" strip
on the Dashboard and Teams only, so the schedule on game day has its full height. Someone who opened a workspace from
Today has an arrow back to it.

**Build**
- **Help (P5):** the coach portal's Help (paid and free) and the admin's Help draw the workspace's title bar ("Help",
  one level down, a back arrow) and keep its bottom bar on a phone. The arrow returns to where Help was opened when that
  is known (the existing `?back=` pattern) and to the workspace's first page otherwise. On a computer Help is unchanged.
  The portal's error walls and the sign-up pages (which the app never shows) are not touched.
- **The free coach header (E1):** `CoachPortalShell`'s 89px header becomes the paid portal's bar: the page's name, the
  team under it. Its bottom bar keeps its destinations (`coach-free-bar-guard`). Its lists and figures are not this
  session's.
- **Volunteers (A3):** the scorekeeper and gate shells take the bar recipe (the page's name, the event under it) and
  the common bar's height and highlight. Score, Gate and Account stay. The screens' own content, and its larger
  game-day type, are not touched.
- **The strip (G1):** `AdminContextStrip` shows on the Dashboard and Teams only.
- **The way back to Today (A2):** when a person opens a workspace from Today, the screen they land on shows a back
  arrow in its bar that returns to Today. Nothing records that trip today; choose one small mechanism and reuse it for
  every door on Today (a place card, a "Needs you" row, the next event).

**Ask before building**
1. **Setup.** P5 named Setup and first-run pages with Help, but only Help was drawn. Recommended for the club's Setup
   page: the title bar with a back arrow to the Overview, and the bottom bar. Say if Setup should stay a focused page.
2. **The strip carries four messages** (correction 2). Recommended: the whole strip follows the one rule, and because
   it never points at the page you are on, Teams shows the next message or none.
3. **The count once games start.** The page told the owner "the badge on More keeps counting"; it does not. Recommended:
   leave More's pill as ruled on 2026-11-05, since the Dashboard carries the strip and its own cards. The other choice
   is to add the count to More while Teams sits under it.
4. **How long the arrow to Today stays.** Recommended: on the screen you landed on only, where it means the same as
   Android's Back. After any move inside the workspace the bar follows its own rules, and More keeps its Today row.
5. **The club's Tournaments list** wears the event's bar on a phone, by an earlier decision a test pins
   (`admin-nav-phase2b`). The evaluation proposed that the list keeps the club's bar and an opened event wears the
   event's. That was never put to the owner. Recommended: the club's bar on the list, unless the organization runs
   tournaments only. Build it only on his yes.

**Ruled 2026-12-19 (owner, at the session's start; all six as recommended, "all as recommended").** 1: **the club's
setup checklist** (`/admin/onboarding?plan=club`, the hub's "Continue setup") takes the title bar with an arrow to the
Overview and the bottom bar; the first-run gate on the same address (choosing a plan, paying, a new organizer's first
tournament) stays a focused page. 2: the whole strip follows the one rule (Dashboard and Teams only; on Teams it shows the
next message or none). 3: More's pill stays as ruled 2026-11-05. 4: the arrow to Today shows on the landed screen only.
5: the club's Tournaments list wears the club's bar unless the organization runs tournaments only; an opened event wears
the event's. 6 (new, found reading the code): **on a phone Help opens in the same window**, so its arrow and bar mean
something (the store app already did, having no second window); a computer keeps the new tab of the 2026-08-14 ruling.

**Built 2026-12-19.** **One shared bar:** `components/shared/PageBar` is the recipe (C1-A's bar moved into it, so the app's
own pages, Help, the free coach portal and the volunteer screens draw ONE bar; colours through `--page-bar-*`). The paid
coach team bar keeps its own copy (its name slot takes a portaled record title, its line is the switcher). **Help (P5, ask
6):** `components/shared/FocusedPageBar` ("Help", the arrow) plus the workspace's bottom bar on the paid coach Help, the free
coach Help and the admin Help, at 900px and under; the arrow goes to the recorded `?back=` when it is inside the workspace,
else the workspace's first page (`lib/help-door.ts`). The doors (`useHelpDoor`: the drawer's full guide and its guide
shortcuts, the callout, every More sheet's Help row; the app's Account rows into the free guide) open in place with `?back=`
on a phone and in the store app, a new tab on a computer. More lights on Help in both coach bars; an admin guide opened from
an event wears the event's bar. **The club's checklist (ask 1)** takes the same bar ("Set up your club", arrow to the
Overview) and the club's bottom bar, chosen by the page's own rule (a club plan's owner); the first-run gate stays focused.
**Free coach (E1):** the 89px header is the shared bar at 900 and under (the page's name from `freeCoachBarAt`, the team
under it, the line the switcher for 2+ teams, the tournament record one level down with its name wrapping and an arrow to
its team's Tournaments, the Flip at the right end); the pages' headings carry `data-bar-named`. **Volunteers (A3):** at 640
and under the shared bar ("Field scores" / "Check-in", the event when the day has one, else the organization), no arrow or
door; the tab bar 72px with the common pill and dot. The ruled exception's substance stands (inert mark above 640, no
account door, no workspace pill). **The strip (G1, asks 2–3):** the standing action on the Dashboard and Teams only
(`isStripStandingPage`); More's pill unchanged. **The list (ask 5):** a club's Tournaments list (`manage`, `archives`) wears
the club's bar on a phone (`isTournamentPhoneBarPath`); a tournament-only organization and every event page keep the
event's; the computer's sidebar unchanged. **Today's arrow (A2, ask 4):** `lib/from-today.ts` — Today marks the trip on a
tap into a coach portal or an admin area, the landing screen's bar claims it (a forward moves the claim, any other move ends
it), drawn by the paid coach bar, the free coach bar and the admin bar. **The in-app check is guard tests, not a layout-sweep
pass:** `one-app-c1c-help-and-today`, `one-app-c1c-free-coach-bar`, `one-app-c1c-volunteer-bar`,
`one-app-c1c-strip-and-list-bar`. Moved deliberately, each naming the ruling: `consumer-page-bar` (the recipe moved into the
shared part), `coach-nav-phase5` (More → Help in place; the coach arrow also carries the trip from Today).
**Defaults the owner has not seen (owner calls in the walk):** the volunteer screens carry no arrow to Today (one screen; a
gloved thumb); the "Score saved — See it live" note keeps showing on Results; only the list's two pages wear the club's bar
(tournament settings, members and sponsors keep the event's); the strip matches the Dashboard and Teams pages exactly; the
free coach's phone bar drops the lifecycle chip, the next-event line and a record's organizer (the pages still carry them);
the volunteer tab labels keep their 11px; the gate with two or more events names the organization in the bar (the picker
names the event); Help's bar names the page "Help" over the guide's own title.
**/simplify and /review 2026-12-19:** the doors share one rule (`helpDoorFor`); the trip claims by history SLOT (the
Navigation API entry key, else the length), so leaving and coming back by another door, or a long session past the
browser's history cap, shows no arrow; a modifier or middle click marks nothing; Today reads its doors' paths, never the
site's origin; the focused mains clear the bottom bar; the admin nav reads the recorded `?back=` only through the bottom bar.
Left as known: a guide opened from inside a guide returns to the workspace's first page, and the recorded origin is the path
without its query (a page keeping state in the query reopens bare). Walk §706, `ONE_APP_C1C_WALK.html`, passed 40 of 40 on 2026-12-21, all seven calls "As built".

## Session C2-A — a tap answers at once; screens are fresh on return

**What a person sees.** Tapping a tab on any bottom bar shows the new screen's frame straight away, with the loading
line, instead of the old screen sitting still until the server answers. A screen left open for a while is up to date
when the person comes back to it, without leaving and returning.

**Ask before building** (none of this has a ruling of its own)
1. **What the wait looks like.** Recommended: the frame at once, with the product's one loading line inside it. The
   other choice is grey placeholder rows on the bar's destinations, which would be a second loading state, needs its own
   drawing, and changes a guarded standard. Today and Schedule already draw a grey block (built in Release 1): say
   whether they move to the line or stay as they are.
2. **Which screens reload on return, and after how long.** Recommended: the destinations of every bottom bar, after the
   screen has been hidden for a minute or more, quietly and in place.
3. **Pull down to refresh.** Recommended: not in this session. See whether "fresh on return" leaves anyone wanting it;
   if so it belongs to C2-C, because the sound way to do it is in the shell.

**Build** (as recommended, unless ruled otherwise)
- A `loading.tsx` for each bar destination of the app's own bar, the coach bars, the club admin bar and the event bar:
  the page's frame and `LoadingState` with that screen's sentence. Keep its words inside what the layout sweep waits on
  (`waitForNoLoading`), and keep `loading-state-guard` green. Each one sits inside the layout that decides the season
  gate and the bars, so it can never show a live tool the layout would have refused.
- One shared "came back to the screen" hook, built from the existing one-off patterns, and used by Today, Schedule,
  the Inbox feed and the bars' other destinations. It never reloads over a person's unsaved typing, an open sheet or
  window, or a save in flight; it keeps the scroll position; it swaps data in place with no flash.
- Check on the Pixel that the page is told when the app returns from the background. If it is not, the signal is a
  C2-C item; do not work around it in the page.
- Measure before and after: the time from the tap to the first paint of the new screen, for each bar's destinations.

**Ruled (owner, 2026-12-21; all four as recommended).** (1) The tap answers **at once, on the phone**: the tab lights and the
old screen gives way to the loading line immediately, on all six bars including the scorekeeper and gate, through one shared
part, with no wait on the server. This replaces the `loading.tsx` method above, which shows only once the server has answered
and does not cover a place that waits in its layout. (2) Today, Schedule and public Scores **move to the loading line**; Inbox's
bare "Loading…" gets a sentence. (3) **Every bar tab is re-read after 1 minute away**, the scorekeeper's Score screen
included; skipped while someone is typing, has a window open or is saving. Closed seasons and paused Chat are left out.
(4) **Pull down to refresh: not now** (if wanted later it is C2-C, which needs a new app build).

**As built (2026-12-21).** `TapSignal` sits inside each bar link and reads the framework's own link status, so a tap a guard
stopped, or one opened in a new tab, raises nothing; `lib/tap-answer.ts` holds the tap; `TapCover` lies between the top bar
(`data-tap-top`) and the bottom bar with that screen's sentence (`lib/bar-loading-words.ts`). The old screen stays mounted
and is made unreachable by keyboard while covered; a refused "Leave site?" and a page restored from the back button uncover
it. The top bar names the tapped screen at once (`useShownPathname`). Fresh on return is `useFreshOnReturn` (60 s): the screen
re-reads in place with no loading line and its scroll kept; a failed re-read leaves it as it was; an answer that arrives after
the person touched the screen is dropped and asked again 5 s later (up to three times, only with hands free); an ended
sign-in or removed access reloads the page so the server decides. Server-drawn screens (`RefreshOnReturn`) check the
connection first, because a failed refresh with no signal becomes a whole page load. Measured, tap to first answer: before
(staging, slowed) 0.19 to 2.1 s with nothing on screen; after 37 to 193 ms on a slowed connection (app, coach, event,
scorekeeper), 41 to 68 ms at full speed (club, free coach, which do not finish starting up when slowed on the dev build).
Tests moved deliberately, each naming this ruling: `admin-header-bar-guard`, `one-app-c1c-free-coach-bar`,
`one-app-c1c-volunteer-bar`, `chat-pause-guard`, `club-stage2-screens-guard`; new guard `tap-answer-guard`. No schema.
**Defaults the owner has not seen (owner calls in the walk):** rows in the More sheet do not raise the loading line (only
bar tabs do); Discover re-reads only while 48 or fewer listings are loaded; the roster's depth-chart view, Season's End and
paused Chat are not re-read; touching the screen during a re-read asks again about 5 s later; an ended sign-in or removed
access reloads the page; a club's waiting counts are not re-read while inside an event.
**Left as known:** a tap in the first moment after a page loads, before the app has started, is a plain link and loads the
whole page, as before. The Pixel check (is the page told when the app returns?) is a walk step, run on staging.
**/simplify and /review 2026-12-21** (four lenses; nothing Critical or High). Fixed: a press counts from its first moment, so
a drag (the roster's order, a game on the timeline) drops a late answer; every read a quiet loader waits on goes through the
reader, the ones a screen may go without as `{ soft: true }` (the money column, the dues line, registration questions, tryout
markers and tournament games), so none lands late and none reloads the page on a refusal; a quiet read never ends an ordinary
read's loading state; a retry that finds the person busy waits again; a screen that stops reading drops its answer, and the
minute away is counted even while a screen is between reads; an answer with no body (204) lands; an Inbox delete that failed
brings its row back; the paging re-read on Schedule stops on a page that does not move on. Left as known: the Overview's
read-only tiles (milestones, tournaments, attendance, goals, the club invite) re-read without the touch check; "Stay" on a
"Leave site?" is proven in Chrome only.

## Session C2-B — touch

**What a person sees.** On an iPhone, tapping a field in the coach portal or an admin area no longer zooms the page.
Buttons and rows dim under a finger. Number, money, phone and email fields open the matching keyboard. The phone's Back
closes the last few sheets that ignored it. The app's own pages say "Saved" or what went wrong in the same place and
the same way as the rest of the product. Help no longer offers a phone a topic about a control only a computer has.

**Build**
- **Fields (H1, ruled):** every input, select and text area in the coach portal, both admin areas and the volunteer
  screens is 16px at phone width. Change the field rules (`app/globals.css` beside `.form-input`, and
  `coaches.module.css` `.input`, `.select`, `.textarea`), not the `--type-body` token. Computers keep today's size.
  Add a layout rule: at phone width no visible field computes under 16px. Check that control heights did not move.
- **Back:** put the sheets and menus named in correction 5 on the shared Back stack. Read `useBackStep.ts`'s header
  first: the stack is shared and Next's router owns the history state.
- **Keyboards:** `inputMode` on the number, money and phone fields that lack it (the examples: tournament event
  settings, the coach dues, budget and expenses panels, the installment plan editor); `enterKeyHint` on search fields
  and one-field forms.
- **Notices:** the app's own pages use `PageNotice` and `useNotice`. List where they say nothing today or say it their
  own way (the account pages, follow and unfollow, alert settings) and move those. The portals' several hundred
  hand-rolled notices are a clean-up of their own, not this session.
- **Help topics (P5, ruled):** a computer-only field on the help model beside `hideInApp`; a topic that carries it is
  not offered at phone width. First uses: "How to collapse the sidebar" in the coach and club help. Fix "your free home
  base", which a paying coach reads, through `/docs`.

**Ask before building**
1. **The pressed look.** Recommended: the olive tint the bar's back arrow already uses, on the shared button classes
   and on rows that are doors; and the hover lift only where a device can hover, so it does not stay stuck after a tap.
   The 1,183 hover rules are not swept.
2. **"Click".** It appears 408 times in what a customer reads. Changing the verb is a wording ruling for the whole
   product (one spelling everywhere), not a tidy-up. Recommended: "select", which is true for a mouse and a finger,
   ruled by the owner with `/marketing`, then a `/docs` sweep as its own piece. Not built here.

**Not here:** asking an iPhone for the full screen (`viewportFit` in `app/layout.tsx`). It changes the layout in every
phone browser and cannot be checked without an iPhone. It belongs to the iPhone half; do not add it blind.

**Ruled (owner, 2026-12-21; both as recommended).** (1) The pressed look is the olive tint the bar's back arrow uses; the
hover lift only where a device can hover. (2) "Click" stays in this session; "select" goes to the owner with `/marketing`,
then a `/docs` sweep, as its own piece.

**As built (2026-12-21).** *Fields:* one token, `--field-min` (0 on a computer, 16px at 768px and under, beside
`--type-token` in `app/globals.css`; NOT a type step, `--type-body` stays 14px). Every field rule says its size as
`max(<its size>, var(--field-min))` (a field that takes its container's size: `max(1em, …)`): the global `.form-*`, the
coach, club-kit, budget, house-league, rep-teams, schedule-admin, bracket, check-in, scorekeeper and check-in-volunteer
field rules, about 45 in all, plus four inline sizes; a field no class sizes takes `max(1em, var(--field-min))` at element
weight. New layout rule `field-size` (`scripts/check-layout-invariants.mjs`): at touch widths no visible typed-in field
computes under 16px. Platform admin left out (staff, a computer). *Press:* `@media (hover: none)` press blocks on the
shared `.btn-*` set and the portal's `.btn*` (see-through: the soft olive; lime, red: `brightness(0.92)`, because olive
over lime is invisible in Dark), `.rowListDoor`, the club kit's `button.row`/`a.row` and `tr.rowOpens`, and the app's own
rows (Today, Account, Scores, the Home workspace and follow cards); their hovers, and `.card`'s lift, moved under
`@media (hover: hover)`. *Back:* `useBackStep` in `BottomSheet` (its seven callers), `SidebarMenu` (the event switcher,
team and player switchers, strip menu), `StartMenu` and `NewRoomDialog`. Correction 5 was half wrong: `CallUpSheet` and
`PlanMoveDialog` were already on the stack through their hosts (`SheetFrame`, `KitDialog`), and a second step would have
doubled the entry. *Keyboards:* `inputMode` on the 44 number fields that lacked it (all refuse a negative, so the iPhone pad
with no minus is safe), the four jersey fields, the guardian invite email; `enterKeyHint="search"` on `SearchField` (about
38 call sites) and the plain search boxes; `"done"` on the club's three one-name windows. Combobox filters (Enter picks a
match) left as they were. *Notices:* `PageNotice`/`useNotice` on Security, Plans, alert settings (the pause card, the per-
club and per-coach cards, Followed teams), close account, Appearance (a failed account save now says so, and choosing the
same theme again retries), All following ("You no longer follow X.", the device-follows add, both ways) and Today/Home's
hide-a-workspace error. Errors inside a window stay in the window. *Help (P5):* `computerOnly` on the help model beside
`hideInApp`, cut by `sectionsForWidth` (`lib/help-content/app-hidden.ts`) at 900px and under via `useIsPhoneNavAfterHydration` (`lib/hooks/useIsPhoneNav.ts`)
(false through hydration) and hidden before first paint by `[data-computer-only]`; first uses: "How to collapse the
sidebar", coach and club. The club topic also held the only "On a phone" bar and tiles note: moved to "Finding your way"
(via `/docs`), with its phone search terms. "your free home base" → "your home base". Tests: new
`one-app-c2b-touch-guard`; `app-store-help-hidden` moved deliberately (the panel passes the width). No schema.
The new `field-size` rule's first run (28 touched screens) caught what the per-rule pass missed: the shared search box
(`SearchField`), the date-range pill's two dates, Help's search box and the depth chart's pitching chip now say their size
through the floor; the dues "Credits reduce" picker takes the whole row on a phone (`settingRowCtlWide`, the row's own
pattern), since 16px text pushed it 7px off a 361px screen. Eight more hover lifts on the app's own screens moved under
`@media (hover: hover)` (Scores' event tile and board card, chat's doors, Discover's cards and result rows, the coach kit's
card door, the install prompt, Help's hub cards). `/simplify`: the width hook folded into `useIsPhoneNav.ts`
(`useIsPhoneNavAfterHydration`, one 900px query); `BottomSheet`/`SidebarMenu` pass their close straight to `useBackStep`.
`/review` (three lenses), fixed: the themed hovers (warm, guest kit, admin kit, light mode, the flat card) also moved under
`@media (hover: hover)`, and the see-through press background is `!important` because every theme's resting fill sits at
a heavier selector; the account sheet's "What's new" row closes in the click inside the app (a delayed close would now
run the sheet's Back step over the loading page); Security's "couldn't sign out your other devices" stays on screen (bad
tone); a late failure of an earlier theme choice no longer reports over the latest one; the depth chart's cap field is
60px wide in the touch band; `field-size` fails under 15.95px and is in the report's table; the People "months" label
left as it was (a span, not a field).
**Defaults the owner has not seen (owner calls in the walk):** filled buttons darken rather than tint; the press shows on a
phone or tablet only (`hover: none`), so a touchscreen laptop keeps its mouse hover; jersey fields open the number pad (no
letters on an iPhone); per-card errors on alert settings stay inside their card; a toggle that saved says nothing (the switch
is the answer); unfollow says "You no longer follow X." with no Undo; Help's computer-only cut is at 900px (where the sidebar
goes), not the 768px field band.
**Left as known:** the public tournament pages' own `[data-color-mode]` button hovers still stick after a tap (a website
rule, not a portal one); "Finding your way" was over the length standard before this (718 words now) and is not split here.
The rest of the product's hovers (about 1,100 rules, most a colour change) are still gated rule by rule; the deeper fix is
one build step that puts every `:hover` under `@media (hover: hover)`, after a check for hover-only reveals (a row's actions
that appear on hover), which today a phone reaches only through the stuck hover. Not built here: a follow-up for the owner.
`NewRoomDialog` keeps its own Escape and Back rather than moving onto `useDialogFloor` (that changes its focus handling).
From `/review`, left: the tournaments guide's own "Collapse the sidebar" is not `computerOnly` yet (it holds the phone's
club-door and switch-tournament lines, which need a new home first: an owner call in the walk); the follow nudge sheet
can open from another tab's change with no tap, so the browser may skip its Back step (Back then leaves the page, as it
did before); a sub-topic-level or whole-group `computerOnly` has no server marker (nothing uses either); unfollow's
notice trusts the device-side unfollow, as the list already did; every computer dropdown on `SidebarMenu`/`StartMenu`
now takes a history entry, so a computer's Back closes an open menu first.

## Session C2-C — the shell

In `C:\flhq-app\cap`, the app's private repository. **Keys and signing files live only in `C:\flhq-keys`: never in a
repository, a memory note or the conversation; never `bash -x` a build; never print a key file.** Follow
`docs/agents/ops/ONE_APP_CONTAINER_RECIPE.md`.

**What a person sees.** A light buzz when something they did has taken effect.

**Ask before building:** where the buzz goes. Recommended: on a successful save, approve, check-in and score entry, and
on confirming something that cannot be undone. Nothing on moving between screens.

**Build**
- The official haptics plugin in the shell, and one small page-side helper that does nothing in a browser, in an older
  app build, or when the phone has touch feedback off.
- Anything C2-A handed over: the "returned from the background" signal, and pull down to refresh if the owner ruled it.
- A new build number in the app's user-agent marker; build and sign by the recipe; commit in the private repository.
- **Coordinate with the store-ready sessions.** If Session A of
  [ONE_APP_ANDROID_STORE_READY_BUILD_PROMPT.md](ONE_APP_ANDROID_STORE_READY_BUILD_PROMPT.md) has not run, these changes
  ride in its build. If the store build exists, this is a new upload, and it says so to the owner first.
- Walk on the Pixel: the buzz in each place ruled, none elsewhere, and nothing broken in an older build still installed.

**Found before asking (2026-12-23).** C2-A handed over nothing: its walk (§709, F 5/5) confirmed on the Pixel that the page
is told when the app returns, and pull down to refresh was ruled "not now". And the official haptics plugin
(`@capacitor/haptics` 9.0.0, read in its Android source) drives the vibrator directly (`Vibrator.vibrate` with a waveform,
no usage attribute), so it **ignores the phone's Touch feedback switch**, the very switch this brief says the buzz obeys.

**Ruled (owner, 2026-12-23; all four as recommended).** (1) **Where:** a save that worked, an approval, a check-in, a score
entry, and an irreversible action once it has happened; never on moving between screens. (2) **Which buzz:** the phone's
own "confirm" feedback through the shell's own code, not the official plugin (the iPhone half may use the official plugin,
which obeys the iPhone's setting). (3) **Success only**; a failure keeps its red line. (4) **The phone's Touch feedback
setting is the only off switch**; no app setting.

**As built (2026-12-23).** Shell build 8 (`FieldLogicHQApp/0.8`, versionCode 8): `FlhqShell.buzz()` in `ShellBarsPlugin`
runs `performHapticFeedback(CONFIRM)` on the web view (Android 11+; `CONTEXT_CLICK` below), which the system skips when
Touch feedback is off, and resolves `{ done }` (a closing screen resolves `false`). No new permission, no new dependency.
Page side: `lib/app-buzz.ts` `buzzDone()` (nothing in a browser, in build 0.7 or older, while hidden; two success paths of
one press within 150 ms make one buzz). It fires from `PageNotice` on every good notice (floating: once per notice object;
in a window: by its words; never `inline`; `buzz={false}` for a good-toned status, the club upgrade's "going through"),
and from `NoticePill` **only where the screen passes `buzz`** (21 pills on 20 screens, the scorekeeper's score among
them). Direct calls where a success shows no line: the gate's check-in board (check in and undo), the coach's tryout
check-in, every organizer action on the tournament Teams desk (`withWorking`; a task returns `false` when nothing took
effect: has games, has money, a locked fee, no reminders sent, no registration changed, a refused swap).

**/review 2026-12-23 (standard tier, three lenses; one High, fixed).** The pill was first opt-out: 24 of its 48 callers
send failures through it unflagged (`public-site` `switchFailed`, `TrophyCase` `dismissFailed`, `permits` "couldn't be
made", house league `SW.missed`, people `exportFailed`, …), so it became opt-in, marked only on the 22 success-only
screens a census found (spot-checked). Fixed too: the Teams desk's no-op and refused-swap buzzes, the upgrade status, a
600 ms window that merged two quick gate taps (now 150 ms), the shell's null activity. **Game-day attendance was taken
out:** the game console's standing "no sound or vibration" ban (Game-Day Mode, from the practice run) was not part of the
ruling; walk call 3 asks. Known and left: two identical good notices in a row inside a window buzz once; a pill shown
again before the first fades (no new key) does not buzz again; the coach photo "already off the site" (a 404, deliberately
good-toned) buzzes; the tournament slot shuffle still reports nothing when a swap is refused (it was silent before; it no
longer buzzes). **Not buzzing, by design:** the typing autosave pills (`SavePill`, `SaveStatusPill`); the confirm windows
(`useConfirm`, `ConfirmWindow`, `GuardedDelete`) never learn the result, so a delete buzzes through the line its page shows
afterwards; the 24 mixed pills (walk call 4: their follow-up gives each failure its red face first); about 15 hand-written
success lines, mostly platform admin. Guard `tests/unit/app-buzz.test.ts`. A new success that should buzz calls
`buzzDone()` after the OK, or passes `buzz` to a pill that carries only successes. Rides as a test build: the store-ready
Session A has not run, so its build carries this.
