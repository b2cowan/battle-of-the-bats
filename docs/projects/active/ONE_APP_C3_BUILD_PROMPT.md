# One app — Track C, stage C3 "The app's own pages"

Four pieces. Each is its own go and its own fresh chat. Paste one line:

1. "Execute Session C3-A of docs/projects/active/ONE_APP_C3_BUILD_PROMPT.md" (words, the 12px floor and 44px targets; Notification settings; the sign-in headings; Get the app and two-step set-up inside the app)
2. "Execute Session C3-C of docs/projects/active/ONE_APP_C3_BUILD_PROMPT.md" (Today and Following tell the truth: a new fan's Today, no empty sections for anyone, the past game with no score, the Score alerts row)
3. "Execute Session C3-B of docs/projects/active/ONE_APP_C3_BUILD_PROMPT.md" (Home, Discover and Scores as rows you tap)
4. "Execute Session C3-D of docs/projects/active/ONE_APP_C3_BUILD_PROMPT.md" (Inbox rows)

**Order:** A, then C, then B, then D (the drawing's order: A and C touch the most screens for the least change, and C
fixes a screen that contradicts two others). B uses A's wording and C's status words, so it comes after both.

**The go:** the owner ruled the C3 drawing on 2026-12-23 (all fifteen questions as recommended) and this brief was written
the same day. **Whether these sessions run now or later in the project is the owner's call, and was asked on 2026-12-23;
check the board line before starting.** Pasting a line is the go for that piece only. No commit, push or release without
his yes.

## Ruled (owner, 2026-12-23; binding)

> **⚖ Amended by the owner 2026-12-24 (button and colour standard, A1 and A2).** Wherever this brief says "ink button", build the
> **lime** main button (`--home-lime` / `--home-lime-ink`); "no lime" on Notification settings no longer covers its main
> buttons, and its on/off switches are **olive** at every width (owner, the same day). A chosen switch or pill, the Scores All or Live switch included, is
> **pale olive with olive words**, never dark ink. `docs/agents/design/BUTTON_AND_COLOUR_STANDARD.md`.

The table, in the words he ticked: [ONE_APP_PLAN.md](ONE_APP_PLAN.md) §9, "C3's asks, ruled 2026-12-23". The full
decision: `memory/design_decisions.md`, 2026-12-23 "THE APP'S OWN PAGES (C3)". Drawing: saved copy
[one-app-c3-drawing/index.html](one-app-c3-drawing/index.html), live at <https://claude.ai/artifact/RmzL6buVymRF5rMwrqvhwH>
(tab "Screens" is the layout; tab "Build order" is this ladder). Where a ruling differs from a picture, the ruling wins.

| Q | Ruled | Session |
|---|---|---|
| 1 | Home and Discover: search, ONE control row (an "Upcoming & live" chip opening a sheet with Completed and All, a Filters chip, the count), tournaments as rows; the whole row opens; "View tournament" and "Browse tournaments" go | C3-B |
| 2 | Rows only on a phone; the grid and list switch stays on a computer | C3-B |
| 3 | A signed-in fan who follows nothing: one sentence and "Find a team to follow"; the Scores row stays below with no heading | C3-C |
| 4 | **Amended 2026-12-24 (owner), for everyone, not only fans:** Needs you is shown only when something needs the person; with nothing this week, Next up shows the next event beyond it, with its date; with nothing ahead at all, one line, "Nothing coming up", with the Schedule link beside it (see C3-C). Replaces "not shown to a person with no team, club or workspace" and "No more games this week." | C3-C |
| 5 | A followed game whose time has passed with no score reads "Score not in yet" on Today, Discover, Scores and Following (see C3-C's first ask) | C3-C |
| 6 | Scores: one 44px All or Live switch; "Your events" as rows with the whole name; games in the Schedule's dated row (no chevron) under "Today" and "Earlier"; the subtitle goes | C3-B |
| 7 | The next step is "Find a team to follow" everywhere: one ink button with the search icon, opening Discover; signed-out Scores drops its Sign in button | C3-A |
| 8 | All following: a "Score alerts" row (says what is on, opens Notification settings) replaces the footnote | C3-C |
| 9 | Inbox rows: a line icon in the olive tile (no emoji), two lines of body, "Done" as the one worded action. *The chevron on every row was dropped by the owner on 2026-12-30; at 640 and under the list runs edge to edge* | C3-D |
| 10 | Needs attention shows three, then "Show all N", which opens the rest in place | C3-D |
| 11 | Sign in and Create account name themselves once, in the bar; the welcome line leads the form, left-aligned; the lit Sign in tab stays | C3-A |
| 12 | A 12px floor on every word of the app's own pages; the shared top bar's 11px line is not touched | C3-A |
| 13 | Notification settings: rows that are switches, one true sentence, one ink button, no lime, 16px side margin | C3-A |
| 14 | A link to Get the app inside the app opens Account; a browser keeps the page | C3-A |
| 15 | Two-step set-up inside the app leads with the key (Copy the key, then Open in your authenticator app); the code to scan sits below under "Using another device?" | C3-A |

## What the drawing corrected, and what mapping the code found (2026-12-23)

The drawing's first tab corrected four claims of the evaluation: Help, Appearance and Get the app are computer-only pages
(the account side list hides below 1,024px), so only Get the app's direct link is a phone defect; Plans inside the app was
already ruled on 2026-12-14 (the plan as a fact, no link); the lit "Sign in" tab while signing in is correct; nine
targets were under 44px, not eighteen. Mapping the code for this brief found five more. Build from this list.

1. **"No score yet" already exists, as the product's public wording** for the same state: `NO_SCORE_YET` in
   `lib/game-status.ts:132` (the public game row, the live card, `MyTeamDock`), `lib/club-games-home.ts:36` (club home)
   and `lib/public-team-profile.ts:126`. The ruling's "Score not in yet" would be a second spelling of one state, which
   the one-spelling rule forbids. **C3-C asks this first.**
2. **Today drops the past unscored game on purpose:** `rowAhead` (`lib/my-schedule-view.ts:255-264`) keeps a row in
   "Next" only until its start plus the default length. Scores calls the same game "upcoming" (`publicGameStatus`,
   `lib/game-status.ts:105`), Schedule shows it with no word (`rowStateWords`, `lib/my-schedule-view.ts:173-180`), and the
   follow cards skip it (`selectTeamGames`, `lib/game-status.ts:153-186`, so `followStatusText` says "No games yet").
   Four screens, four answers: one status must come from one function.
3. **The grid or list choice is not stored anywhere** (`useState('grid')`, `DiscoverClient.tsx:241`), so "rows only on a
   phone" is a width rule; nothing to migrate.
4. **The Inbox's rows are the shared notification list** (`components/notifications/NotificationFeedBody.tsx`), which the
   coach and admin notification pages also draw on a computer. A computer is unchanged, so C3-D's change is at phone width
   (or the list takes a phone variant); it is not a redraw of every notification list.
5. **The Plans page shows a plan's name from data** (`PlansClient.tsx:94`, `card.planLabel`). The 2026-12-14 ruling allows
   the plan as a fact, but nothing tests it: the no-plans guard matches literal plan names only. C3-A adds the pin.

## Read first

`ONE_APP_PLAN.md` §9 (Track C, its rulings, and "C3's asks, ruled"); [ONE_APP_C1_C2_BUILD_PROMPT.md](ONE_APP_C1_C2_BUILD_PROMPT.md)
"What every session keeps to" and C1-A's "Built" note (the bar map, the folded headings); `CLAUDE.md`'s season rules;
`docs/agents/design/NAV_STANDARD.md` and `TABLE_AND_LIST_STANDARD.md`; the newest entries of `memory/design_decisions.md`
(C3, the Schedule's row list of 2026-12-19, "olive is never a button fill" of 2026-07-22); `AGENTS.md` on this Next.js
version. The drawing is hand-drawn in the app's colours: **build from the shipped components** (the Schedule's row list,
`CoachRowList`; the account rows; the ink button; `ConsumerPageBar`), not by copying its markup.

## The map (read 2026-12-23 by a helper; the lines the rulings turn on were opened. A lead: open the lines before building on it)

- **Bar map:** `lib/consumer-page-bar.ts` (`/auth/login` `:112` and `/auth/signup` `:113` use `own()`, which keeps the
  page's own heading; `/account/get-the-app` `:86`; Inbox's gear `:33`; Today's search label `:32`). The bar:
  `components/consumer/ConsumerPageBar.tsx`. Headings fold at 900px and under through `data-bar-named` (`app/globals.css`
  around `:2926`). **Do not touch** `components/shared/PageBar.module.css:88-99` (the 11px line).
- **Discover:** `app/(consumer)/discover/DiscoverClient.tsx` (search `:374-394`, pills `:31-32` and `:418-429`, Filters
  `:433-443`, "Browse tournaments" `:412`, count `:494-503`, switch `:505-524`, `TournamentCard` `:122-162`, the personal
  sections `HomePersonalization` mounted at `:398`); CSS `discover/page.module.css`. `/home` redirects here.
- **Today:** `components/consumer/TodayClient.tsx` (Needs you `:132-145`, Next `:147-169` with "Nothing on this week."
  `:166`, the new-account block `:231-238`, Following `:192-229`, the Scores row `:215-226`); data `lib/today.ts:268`,
  `lib/my-schedule-view.ts:267`.
- **Scores:** `components/consumer/ScoresClient.tsx` (pills `:116-133`, the events grid `:136-141`, `gamesKicker` `:110`,
  `GameRow` `:334-337`, the signed-out board `PlatformBoard` `:371-416` with its two buttons `:408-410`); feed
  `lib/scores-feed.ts`, `lib/scores-view.ts:173`; CSS `ScoresClient.module.css` (names cut at `:137-145`, `:268-297`).
- **The Schedule's row to reuse:** `ScheduleClient.tsx` `Row` `:313-337` (`dated={{...stackedDay(...), time,
  everyWidth:true, trailOverCount:true}}`), `components/coaches/CoachRowList.tsx` (`CoachRow` `:152`, the date block
  `:159-165`), `lib/calendar-recipe.ts:32` `stackedDay`; CSS `app/[orgSlug]/coaches/coaches.module.css:12632-12690`
  (the weekday is `--type-label`, 11px, shared with the coach portal).
- **Following:** `components/consumer/FollowingList.tsx` (empty `:219-224`, the footnote `:289-292`, rows `:299-354`);
  the follow card status `lib/home-following.ts:23-42`, `lib/follow-feed.ts:113-176`; the Discover card's "All following"
  link `HomePersonalization.tsx:207-209` (CSS `HomePersonalization.module.css:32-44`, about 16px tall).
- **Notification settings:** `app/(consumer)/account/notifications/page.tsx` and `AccountNotificationsClient.tsx`
  (the Push sentences `:157-161` and `:202`, Pause `:265-320`); `components/notifications/FanAlertsCard.tsx` (switches
  `:120-134`, 36 by 20, lime at `PreferencesTable.module.css:206`), `PushDeviceTester.tsx` (Refresh `:195-197`, the lime
  `.enableBtn` and `.testBtnPrimary` in its CSS `:96-112`, `:222-227`); the 11px margin
  `AccountNotifications.module.css:355`.
- **Inbox:** `components/consumer/InboxClient.tsx`; rows `components/notifications/NotificationFeedBody.tsx` (row
  `:122-165`, emoji from `lib/notification-view.ts:17` `EVENT_ICONS`, bundle chevron only `:185`, Done `:146-156`,
  Needs attention header `:271-281`, the two-line clamp for one kind only `:44`); CSS `notifications-page.module.css`.
- **Sign in / Create account:** `app/(consumer)/auth/login/page.tsx:241` and `auth/signup/AccountOnlySignup.tsx:126`
  (and its fallback `:178`) render `StartHead` (`components/auth/AccountForm.tsx:43-50`), with no `data-bar-named`.
- **Get the app:** `app/(consumer)/account/get-the-app/page.tsx` (no app check today). The one detector:
  `lib/app-shell.ts` (`isAppShellUserAgent` `:30`). `STORE_HIDDEN_PATHS` redirects to `/`, not `/account`: do not add it
  there. `proxy.ts`'s app matcher entries are listed by hand and pinned by `app-store-no-plans-guard`.
- **Two-step set-up:** `app/(consumer)/auth/two-step/page.tsx` (the scan screen `:305-385`; the phone branch `:331-339`
  already offers "Open in authenticator app" with the code behind "Show the QR code"; the computer branch `:341-351` says
  "Scan this code with the app"; the key row `:314-322`).
- **Under 12px today:** about fifty declarations across `components/consumer/*.module.css`,
  `app/(consumer)/discover`, `account`, `account/notifications`, `account/security`, and the shared notification CSS
  shown on these pages. The helper's census is in this session's record; rerun it (a grep for font sizes below 0.75rem,
  `--type-label` and `--type-token`) rather than trusting a list that will move.
- **Tests that already pin these pages:** `consumer-page-bar`, `app-shell`, `app-store-no-plans-guard`, `one-app-today`,
  `one-app-inbox`, `one-app-schedule`, `one-app-c1c-help-and-today`, `one-app-c2b-touch-guard`, `first-look-stage3`
  (`:151-152`, the fan Home's start line), `two-step-part3`, `public-type-guard` (`scripts/check-public-type.mjs`),
  `warm-palette-contrast`.

## What every session keeps to

- **Open with the plain-language summary** of what a person will see, then the session's asks, before any code.
- **Phone width, as C1 did** (C3-A's first ask settles it for all four): the rulings are phone rulings; **a computer is
  unchanged.** "Inside the app" decides only what a browser cannot do (questions 14 and 15).
- **One way to tell "inside the app":** `lib/app-shell.ts` and `html[data-app-shell]`. No second detector.
- **Bars are unchanged:** the top bar (C1) and the bottom bar (P2). Nothing here moves a bar, its words or its sizes.
- **The standing rules:** one lime per screen (and none on Notification settings); 44px targets; a record's name wraps
  and is never cut; a row is a door, with at most one worded action; no text link inside a tappable row or card; no
  dotted captions in a row (facts get their own place); Warm and Dark both.
- **Build from what is shipped.** The Schedule's row list, the account rows, the ink button, the one loading line and the
  one notice line. A second copy of any of them is a defect.
- **A pinned test moves deliberately**, with the ruling named in the test. Never deleted to pass.
- **Nothing in the app names a plan or a price** (`tests/unit/app-store-no-plans-guard.test.ts`). No schema. No plan gates.
- **A closed season stays one page** (`CLAUDE.md`); nothing here touches the coach portal's screens.
- **One spelling:** grep for a word's other spelling before adding it; `npm run check:spelling` is in `verify:changed`.
- Other sessions share this working copy: explicit paths only; check you are on `dev`; ask before any commit.
- **Each session ends with:** `/simplify` where it added a shared part, `/review`, `/docs` (Discover, Scores, Following,
  the Inbox and Notification settings have help answers), `npm run typecheck`, `npm run verify:changed`,
  `npm run check:layout -- --changed`, the board line in the same commit (replace its text), and a checkable walk (20 to 50
  boxes, one action a step, exact test logins, Copy summary) at phone width in a browser and on the Android app against
  staging, opened for the owner. Things built on a default the owner has not seen are listed in the walk as owner calls.
- **Test logins** the drawing used (dev and staging, password in the walk rule): a visitor (signed out); `uat-visitor-g`
  (a new account that follows nothing); `uat-visitor-f` (a follower); the rep club's coach and owner (`uat-rep-club`).

## Session C3-A — words, the floor and targets

**What a person sees.** On every page of the app's own (Today, Discover, Scores, Following, Schedule, Inbox, Account and
its pages, sign-in and sign-up), no word is smaller than 12px and nothing tappable is smaller than 44px. Wherever there is
nothing yet, the button reads "Find a team to follow" and opens Discover; signed-out Scores has that one button and no
Sign in button beside it. Sign in and Create account name themselves once, in the bar, and the welcome line leads the
form. Notification settings becomes rows that are switches, one sentence that is true, one ink button and no lime, with a
16px margin. Inside the app, a link to Get the app opens Account, and two-step set-up leads with the key to copy.

**Ask before building**
1. **Does a phone browser get these too, or only the app?** Recommended: every phone width (the app, the installed web
   app and a phone browser), computers unchanged, as the owner ruled for C1-A. Questions 14 and 15 stay inside the app.
2. **The bottom bar's labels and badges are under 12px** (`ConsumerShell.module.css`: the tab label about 10px, badges
   about 9px). Ruling 12 names the top bar only. Recommended: leave the bottom bar (bars are unchanged; a tab label at
   10px is the phone norm), and say so in the guard's allowlist.
3. **The Schedule's weekday is 11px** and comes from the coach portal's row list. Recommended: raise it on the app's
   pages only (a consumer-side rule), leaving the coach portal's row list as is.
4. **The family pages and the paused chat** are app pages with small text but were not drawn. Recommended: leave them for
   C4 (family pages) and the chat's own return; list them as owner calls in the walk.

**Build**
- **The floor.** Raise every declaration under 12px on the named pages at 900px and under (letter spacing on small
  headings yields first; chips grow taller, never narrower). A guard (beside `public-type-guard`) fails when a style on
  these pages goes under 12px, with an allowlist naming the two bars.
- **The targets.** The nine found: Discover's pills and switch (40px), Discover's "All following" (16px), Scores' pills
  (29px), signed-out Scores' buttons (38px), Following's link (21px), Notification switches (20px), Pause (26px), Refresh
  (27px). Each reaches 44px as a tap area (the drawn size may stay smaller inside it). Extend the layout check's 44px rule
  to these screens, or a guard, and say which.
- **One wording.** "Find a team to follow" with the search icon, one ink button, opening Discover, on Today
  (`TodayClient.tsx:234`), Schedule (`lib/my-schedule-view.ts:104-106`, "Find a team"), Scores (`ScoresClient.tsx:408`),
  Following (`FollowingList.tsx:224`), Discover's personal empty line (`HomePersonalization.tsx:246`) and the signed-out
  Notification settings (`account/notifications/page.tsx:73`). One constant; a guard that the old wordings are gone. Drop
  signed-out Scores' Sign in button (the bottom bar already carries Sign in).
- **Sign in and Create account.** Mark `StartHead`'s heading `data-bar-named` on these two pages (or move them off `own()`
  in the bar map) so the name shows once at phone width; the welcome line leads, left-aligned. Extend
  `consumer-page-bar.test.ts`.
- **Notification settings.** Rows that are switches (the account row recipe, the switch inside the 44px row), one true
  sentence in place of the "Push" sentences (there is no Push switch on the fan's screen; write what the screen does), one
  ink button for "Turn on notifications on this device", no lime anywhere on the page at phone width
  (`PushDeviceTester`'s lime buttons and `PreferencesTable`'s lime "on" become the ink button and the ink "on"; a
  computer keeps its look), 16px side margin. Pause and Refresh at 44px.
- **Get the app inside the app.** In the page itself: read the user agent with `isAppShellUserAgent` and redirect to
  `/account`. Recommended over a `proxy.ts` branch (one place, no hand-listed matcher). Add the case to
  `app-shell.test.ts`.
- **Two-step set-up inside the app.** Lead with the key (Copy the key, then Open in your authenticator app), the code
  under "Using another device?". A browser keeps today's screen. Extend `two-step-part3`.
- **The plan label pin.** A test that `PlansClient`'s data-driven plan label is shown only as a fact (no link, no price)
  inside the app, named after the 2026-12-14 ruling, so a later change cannot turn it into a door.

**Asks ruled (owner, 2026-12-23, all four as recommended).** 1: every phone width (the app, the installed web app, a phone
browser); computers unchanged; 14 and 15 inside the app only. 2: the bottom bar is left as it is (and the top bar's line),
named in the guard. 3: the Schedule's weekday rises on the app's pages only. 4: the family pages and the paused chat wait
for C4 and the chat's return, listed as owner calls in the walk.

**Built 2026-12-23, committed `f14262078`; walk §724 passed 39 of 39 (owner, 2026-12-24).** Its switch-colour call is not a
ruling: olive was already settled the same day (the amendment at the top of this brief).
- *The floor* reuses the coach portal's field-floor idea (2026-09-20): each page root declares `data-app-floor` (Today,
  Discover, Scores, Following, Schedule, Inbox, the account layout, the auth layout) and `app/globals.css` lifts
  `--type-label` and `--type-token` to 12px inside it at 900px and under, which also lifts the Schedule's weekday without
  touching the coach portal (ask 3). The literal sizes under 12px rise in a phone-width block in each page's own stylesheet.
  Held twice: `tests/unit/one-app-c3a-floor.test.ts` (static: every literal under 12px is raised again below it; the bars'
  `ConsumerShell.module.css` and the portals' `notifications.module.css` are the named exclusions) and a new `app-floor` rule
  in `scripts/check-layout-invariants.mjs` (measured, phone width only).
- *The targets:* the layout sweep's existing 44px `tap-floor` rule, extended to four new screens (`one-app-discover`,
  `one-app-scores-signed-out`, `one-app-following-empty`, `one-app-notifications`). The workspace grids' switches on
  Notification settings sit three to a row, so they keep their drawn 36×20 track inside a 44px tap area (a transparent
  border) rather than becoming whole rows; the fan rows and Pause are whole-row switches. Send test and Turn off reach 44px too.
- *One wording:* `lib/find-team.ts` and `components/consumer/FindTeamButton.tsx` (the ink chip; Today's old button was an
  olive fill). Two departures from the brief's list, both owner calls in the walk: Discover's own empty line takes no button
  (a door to Discover on Discover), and signed-out Notification settings keeps Sign in as its one ink button with the shared
  words on the outlined second door.
- *Sign in and Create account:* `StartHead named` hides the card heading from sight at phone width (kept for a screen
  reader) rather than `data-bar-named`, and the bar stays `own()`: /auth/login also draws the two-step code step, whose
  heading must stay the screen's one `<h1>`.
- *Notification settings:* the false sentence was the device panel's "Push toggle" hint (the workspace cards' Push
  sentences are true: they have a Push column), now "Alerts reach this device only once you turn them on here." Lime fills
  become ink at phone width; olive accents stay (in Dark they draw in the theme's lime, as everywhere in the app). The
  button keeps its words, "Turn on notifications on this device" (the drawing said "Allow alerts on this phone").
- *Get the app* redirects in the page; *two-step* uses `useInStoreApp`; the plan pin is in `app-store-no-plans-guard`.
- Help: the two two-step answers name the in-app screen.
- */simplify and /review (same day):* the two floor rules in the sweep share one walker; a raise in a stylesheet the portals
  also draw is aimed at `[data-app-floor]` (the notification feed's counts had reached the coach and admin notification
  pages; the Inbox's view-pill counts likewise); the census reads every stylesheet the pages load, not only the app's
  folders (it missed Today's invitations card, now raised). The rendered sweep found four more, fixed: "TODAY" 4px wider
  than the Schedule's date column, a group's "N types" pill 19px tall, Discover's search and selects short of 44px and
  16px between 641 and 900, and the grid's "some on" switch still olive. Two new owner calls in the walk: the one wording
  on a computer too (ruling 7's "everywhere" against "a computer is unchanged"), and the device sentence on a computer.
  The Today bar's accepted icon finding re-keys every day because its record holds the date (a sweep-baseline matter,
  not this work).

## Session C3-C — Today and Following tell the truth

**What a person sees.** A new fan's Today says one sentence and offers "Find a team to follow", with the Scores row under
it and no empty headings. **Nobody sees an empty section on Today** (owner 2026-12-24, amending question 4): a fan, a
parent, a coach and a club admin all get the table below. A followed game whose time has passed with no score shows with its time and the words
for "no score yet" on Today, Discover, Scores and Following, the same on all four. All following gets a "Score alerts" row
that says what is on and opens Notification settings.

| Situation | What Today shows |
|---|---|
| Something needs the person (an invitation counts) | Needs you at the top, as now |
| Nothing needs them | No Needs you section: no heading, no "Nothing needs you today." |
| Something this week | Next up, as now |
| Nothing this week, something later | Next up shows that one event, with its date ("Saturday, January 9") |
| Nothing ahead at all | One line, "Nothing coming up", with the Schedule link beside it; what follows moves up under it |

The saved drawing shows the older version of this screen (a fan only, "No more games this week."); this table wins.

**Ask before building**
1. **"Score not in yet" or the existing "No score yet"?** The product already says "No score yet" for this state on a
   tournament's public game rows, the live card, the team dock, a club's home and a team's public page. The ruling's words
   were chosen without knowing that. Recommended: **"No score yet" everywhere** (one spelling, already live in four
   places, shorter on a phone row). The other choice is "Score not in yet" everywhere, which changes those public pages too.
2. **Settled 2026-12-24, don't ask:** "who counts as could need you?" no longer matters, because Needs you hides for
   everyone when it is empty.

**Build**
- **One status for a past unscored game,** from one function in `lib/game-status.ts`, used by Today's Next
  (`rowAhead` keeps the game until it is scored or a cut-off the session states), the follow card (`selectTeamGames`,
  `followStatusText`), Scores (`publicGameStatus` and `GameRow`) and Schedule (`rowStateWords`). A unit test of the four
  screens' words for that game. Staff wording ("Needs a score") is not touched.
- **Today for a new fan:** one sentence and the button (from C3-A), the Scores row below with no heading; the empty
  Following heading goes. Update `one-app-today` and `first-look-stage3` deliberately.
- **No empty section on Today, for anyone** (the table above; `TodayClient.tsx`, `lib/today.ts`).
  - *Needs you* draws only with a need or an invitation. Its read falls back to an empty list when one club or team fails
    (`quietly`), so a failed read would now look the same as nothing to do: say so on the screen rather than hide it.
    The same goes for "Nothing coming up", which must never be said when part of the schedule didn't load.
  - *Next up* keeps its week (`NEXT_DAYS`). Only when nothing in it is still to come, read further ahead in steps and stop at
    the first step holding an event (`SCHEDULE_PAGE_SPANS`: four weeks, four months, a year). `readSchedulePage` reads on
    until it has twenty rows, so it is not the read to call as it stands. Show that one event only.
  - A past game kept for its missing score (first Build line) is not "still to come": it doesn't stop the look ahead, and
    it doesn't take the lead card from the next event.
  - A date past this week carries its weekday ("Saturday, January 9"); `whenWords` gives "Jan 9" today.
  - "Nothing coming up", not "No more games": the section also holds practices and club events. With no visible heading,
    the section keeps an accessible name.
  - **Measure the further look** with a person in several clubs and with a fan whose events are all over (the worst case:
    every step is read, on every return to Today). If Today is noticeably slower, bring the owner a shorter reach.
  - Test each row of the table for a fan, a parent, a coach and a club admin.
- **A guard for the empty-state rule** (one sentence, one door) on Today, Schedule, Scores, Following and Inbox.
- **The Score alerts row** on All following, replacing the footnote (`FollowingList.tsx:289-292`): what is on in a
  plain line, opening Notification settings with `?back=` to All following.

**Asks ruled (owner 2026-12-24):** 1, **"No score yet" everywhere**. 2 was settled in this brief.

**Built on dev 2026-12-24; walk §728** ([ONE_APP_C3C_WALK.html](ONE_APP_C3C_WALK.html), seven owner calls), **walked 31/31 on 2026-12-25**, all seven calls
keep as built (Schedule with nothing ahead stays blank). Held by
`one-app-c3c`; `one-app-today`, `one-app-schedule` and `one-app-c3a-floor` moved deliberately.
- *The one rule* is `isOverUnscored` / `isGameOverUnscored` in `lib/game-status.ts`: a game is over when its live window ends
  (its length and the grace), so it is live or over, never both. **Cut-off:** it stays on Today and in All following's current
  list until scored or its day ends, then sits in Past events with the same words. Public tournament pages are untouched.
- *Today* never draws an empty section. `readNextBeyond` looks past the week in **two** steps, not the three named above (four
  weeks, then the rest of the year): each read costs its round trips, not its days, so the middle step only added a wait.
- *Measured (dev, median of eight):* the look costs a coach about 0.65 s, a club owner or house-league coach about 0.3 s, and
  only when nothing is ahead this week; a year with nothing ahead costs twice that. The fan whose events are all over went from
  1.1 s to nothing, because what is followed is now read once per request (`sharedOnce`; Schedule gains it too). No shorter
  reach needed.
- *A failure is said, a lock is not a failure.* "Some of Today didn’t load. Try again" when a part failed. The review found
  reads under it that answered an error as "nothing"; they now throw on this path (`strict`). A club that requires two-step
  sign-in and has not had it says so with its door, instead of vanishing. **Left:** the read of a person's own memberships
  (`getActiveMembershipRows`) still answers an error as "no places", for every screen that uses it, not only Today.
- *Found on the way:* a parent who follows only a club team was treated as a new account on Today; fixed.

## Session C3-B — Home, Discover and Scores as rows you tap

**What a person sees.** Discover opens with the search box, then one row of controls (an "Upcoming & live" chip that
opens a sheet with Completed and All, a Filters chip, the count), then the tournaments as rows: the whole row opens the
tournament, and the names are never cut. A phone has no grid; a computer keeps the switch. Scores has one 44px All or Live
switch, "Your events" as rows with whole names, and games in the Schedule's own dated row under "Today" and "Earlier";
its subtitle goes.

**Ask before building**
1. **The chip's sheet:** recommended the shared `SheetFrame` (it already closes on Back) with three choices; the choice
   stays in the address so Back and a shared link keep it.
2. **Scores' game row has no chevron** (ruled) because a game row opens nothing new today. Confirm a tap does nothing, or
   say where it goes.

**Build**
- Discover: one control row, the sheet, rows from the shared row list at phone width; remove "Browse tournaments" and
  "View tournament"; the grid and switch at computer width only. A guard that no tappable card or row holds a link-looking
  line, and "at most one control row above the first row" on these screens in the layout check.
- Scores: the switch, "Your events" rows (whole names: drop the cut at `ScoresClient.module.css:137-145`), the Schedule's
  dated row for games (reuse `CoachRow`'s `dated` form, as `ScheduleClient` does), "Today" and "Earlier" headings in
  place of `gamesKicker`'s "Next up" for played games. The "No score yet" words come from C3-C's function.
- Update the help answers for Discover and Scores (`/docs`).

**Asks ruled (owner, 2026-12-25, all as recommended; they win over the text above)**
1. **The chip's sheet:** the shared phone sheet. The chip's choice, the sport and the region all live in the address
   (`?show=`, `&sport=`, `&region=`), so Back and a shared link keep them.
2. **A game row on Scores keeps opening the game's page**; no chevron.
3. **Games still to come sit under "Coming up".** Order: Live now, Today, Coming up, Earlier; a heading only over games.
4. **A computer keeps its layout with the words corrected:** no "View tournament" on its cards either, "Your events" for
   "My Events", played games never under "Next up".

**Built on dev 2026-12-25; walk §732** ([ONE_APP_C3B_WALK.html](ONE_APP_C3B_WALK.html), ten owner calls), **walked 36/36 on 2026-12-30**, all ten calls
keep as built (search results stay "Organizations"; Schedule keeps its long dash in a place). Held by
`tests/unit/one-app-c3b.test.ts` and the sweep's `one-control-row` rule.
- **Shared pieces:** `DatedRow` (Schedule's row, now Scores' too), `TileRow` (picture, whole name, lines, state, chevron),
  `MoreRow` and `Rows` in `components/consumer/`; `lib/discover-view.ts` (address and view); `titleWhole` on `CoachRow`.
- **The address is never written while a sheet is open:** the sheet stands on its own history entry, so the write waits for
  its Back.
- **C3-D:** `TileRow` and `Rows` are the frame for the Inbox rows.

## Session C3-D — Inbox rows

**What a person sees (900 wide and under).** Every row in the list has a line icon in the olive tile (no emoji), a chevron,
at most two lines of body and, where it can be cleared, "Done" beside the chevron. Needs attention shows the newest three,
then "Show all 38", which opens the rest in place. It is the same list on the Inbox, the coach's Notifications (Premium and
free) and the club admin's Notifications. **A computer is unchanged, its emoji included.**

**Asks ruled (owner, 2026-12-30, both as recommended). Nothing is left to ask before building; pasting the line is the go.**
1. **A computer's notification pages keep today's rows.** Only the phone layout of the shared list changes.
2. **One line icon per kind of row**, from the product's existing line icons, in one table; the bell is the fallback.

**Checked against the code 2026-12-30 (these win over the drawing and the map above)**
- **The emoji table stays, for a computer.** `iconFor` / `EVENT_ICONS` (`lib/notification-view.ts`) is read in three places:
  this list, the bell's drawer (above 900 only) and the opened notice (`NotificationMessage.tsx`, every width). Ruling 1 keeps
  the first two as they are on a computer, so do not delete it, and leave the three tests that read it
  (`club-schedule-give-club`, `club-scheduler-guard`, `team-coach-notices`). The line icons are a second table.
- **Where the new table lives:** a component file (that lib is data only, no JSX), typed `Record<InboxEventType, …>` so a new
  kind with no icon fails the build. `InboxEventType` (`lib/types.ts`) also covers the follower alerts. Name it apart from the
  other `EVENT_ICONS`, the schedule's, in `components/coaches/eventTypeMark.tsx`.
- **Phone means 900 and under**, as in C3-A to C3-C. The list's own stylesheet still switches at 640 (the clamp) and 768 (tap
  floor, zone pills): move the clamp and the tap floor to 900. Check 769 to 900.
- **Two lines for every kind is safe now.** `CLAMPED_ON_A_PHONE` holds one kind because a cut message once had nowhere to be
  read. Every row on all three pages now opens the whole message (`onOpen` is required), so the set and its reason go.
  `tests/unit/coach-reports-phone-guard.test.ts:150-154` pins the old rule: move it deliberately, naming ruling 9.
- **The title is never cut**, only the body.
- **The fold is for the All view.** From 769 to 900 the zone pills still show, and a choice outlives turning the tablet: with
  "Needs attention" picked, show every row.
- **The count:** the heading and "Show all N" are the same number, from the same list. Only the Inbox is sent every waiting row
  up front (`app/api/notifications/route.ts`, `sendsPinned`); the coach and admin pages count what is loaded, as their heading
  does today. Leave that, and say so in the walk's calls.
- **Fold behaviour:** nothing folds at three or fewer. Done on one of the three brings the next one up. Once opened it stays
  open through a quiet refresh, Load more and an opened notice. Focus goes to the first row revealed. No "Show fewer".
- **Done** is a button inside a row that is itself a button, and stops its own tap. If the row moves onto `CoachRow`, Done goes
  in `beside` (a sibling), never inside the row's button. `TileRow` is a link and has no icon mark, so it does not fit as it is.
- **Unchanged:** the amber edge on Needs attention, the unread dot, the sender and time line, the day headings, bundles, Undo,
  Mark all read, the Unread and All switch, and both pages' title row, "?" and gear.

**Built on a default; list as owner calls in the walk**
1. **The opened notice wears the line icon on a phone too**, so a row and the notice it opens match. A computer keeps the emoji.
2. The count on the coach and admin pages, above.
3. The icon chosen for each kind, shown as one list in the walk.

**Order with Staff on a phone (owner 2026-12-24).** This session runs first; Session S1-C of
[STAFF_ON_A_PHONE_STAGE1_BUILD_PROMPT.md](STAFF_ON_A_PHONE_STAGE1_BUILD_PROMPT.md) then builds the coach page's top bar above
these rows. Never both in flight: check both board lines before starting.

**Build**
- The list's phone layout (`components/notifications/NotificationFeedBody.tsx` and `notifications-page.module.css`): tile, chevron
  on every row and bundle, two-line body, Done at 44px beside the chevron, the fold. No flash of the computer's layout on load.
- **Guards:** every kind has a line icon; the phone list draws no emoji; the emoji table is read only by the three files above.
  Update `one-app-inbox`, `follower-inbox`, `one-app-c3a-floor` and `notification-open-in-place-guard` only where a rule moved.
- **Layout check:** `one-app-inbox` (coach), `coach-notifications`, `free-coach-notifications`, `admin-notifications`, and a new
  Inbox screen signed in as the club owner (`repClubOwner`), whose long list is what the fold is for.
- **Help (`/docs`):** the answers on Notifications in `lib/help-content/coaches.tsx` (around lines 1513 and 2097) and the Inbox's own.
- **Record:** the two rulings in `memory/design_decisions.md`, the ledger's next free number, and the board line, in one commit.
- **Walk:** warm and dark; the club owner (`uat-club-owner@uat-rep-club.local`, a long list), a coach, a free coach, a follower; one part at computer width to show
  nothing moved; the last part in the Android app after a push to staging.

**Built on dev 2026-12-30; walk §737** ([ONE_APP_C3D_WALK.html](ONE_APP_C3D_WALK.html), five owner calls), **walked 35/35 on 2026-12-30**, all five calls keep as built, the Android app included. Held by `tests/unit/one-app-c3d.test.ts`.
- **Pieces:** `components/notifications/NoticeLineIcon.tsx` (the icon table, typed over every kind, and `phoneNoticeTitle`); the list picks its layout with `useIsPhoneNav`, since rows exist only after the first read.
- **Found while building:** FieldLogicHQ's own playoffs and champions titles open with a trophy, which would have put an emoji back on the phone's row. A phone drops it; a computer and the phone's alert keep it.
- **The unread dot** stood above the chevron, not before it: beside Done it left a long title about 110px at 361 wide.
- **Changed the same day (owner, from the built Inbox): no chevron on any phone row, and at 640 and under the list runs edge to edge.** The dot moved to the tile's corner. A tablet keeps the box. Message lists only: K-35 in `docs/agents/design/TABLE_EXCEPTION_REGISTER.md`. This wins over every chevron line above.
