# Scheduling, end to end — build prompt, Stages 1 to 5

**Rulings:** the owner ruled all 17 asks "as recommended" on 2026-11-27, and then said to kick off Stages 1 and 2. That
was the go for those two stages. **Stage 3:** "yes, give me the stage 3 prompt" (2026-11-27) is the go for Session C,
which starts with its drawing and asks; nothing is built until they are ruled. **Stage 4:** "give me the stage 4 prompt"
(2026-11-28) is the go for Session D, on the same terms: its drawing and asks first. **Stage 5:** "yes, commit it, and
give me the Stage 5 prompt" (2026-11-29) is the go for Session E, on the same terms; its five asks were ruled the same
day, all A ("I agree with your recommendations, write up the build prompt"), which is the go to build them. Stages 6 to 8
have no go.
**Plan of record:** [SCHEDULING_END_TO_END_PLAN.md](SCHEDULING_END_TO_END_PLAN.md). Read §2, §2.1, §2.2, §4, the stage you
are running in §5, and §6 before anything else. **PM brief:** [SCHEDULING_END_TO_END_PM_BRIEF.md](SCHEDULING_END_TO_END_PM_BRIEF.md).
**Drawings (binding as far as they go):** https://claude.ai/artifact/BJDG47ant8E6a2VLHkfa7G, source
`SCHEDULING_END_TO_END_WALK.html` beside this file. It is a large page: open only the screens your stage names (search the
source for `data-draw-show="b"` for Stage 1, and `data-bdraw-show="e"` and `data-bdraw-show="g"` for Stage 2).

Five sessions, each in a fresh chat. **Session A is Stage 1. Session B is Stage 2. Session C is Stage 3. Session D is
Stage 4. Session E is Stage 5.** Each starts once the one before it is committed (A `ac93c5c91`, B `342998282`, C
`16708c640`, D `6f7c0ce3c`): they work in the house league season's Schedule tab.

## What every session here keeps to

- **The 17 rulings are settled.** Do not re-ask them. A drawing or a ruling that the code makes impossible is an owner
  question: stop and say what you found.
- **Argue from the code.** The plan's §3 gives a file and line for each finding. Rows marked **L** were a helper's reading
  and nobody has opened them: open each one you build on first. If the code disagrees with the plan, say so before building.
- **The drawing comes before the code.** Each session's gate below names the specimens still owed. Publish them as an HTML
  page artifact in the house layout, run `/design` on them, hand them to the owner with the asks, and wait for the rulings.
- **Every new sentence goes through `/marketing`.** The words on the drawings are placeholders.
- **One shared working copy.** Other sessions are committing on `dev` while you work. Stage explicit paths, check whose
  lines are in a shared file before you stage it, and ask the owner before any commit.
- **Records in the same commit as the work:** the board line (`scheduling-end-to-end`), this plan's stage section (what was
  built, the commit, the date), the help articles, and the walk's entry in the QA ledger.
- **Re-read this file before you publish or hand off.** Another session may have edited it.

---

## Session A — Stage 1: doors and words

### What the person sees and does differently

A club admin who opens an empty Permits page is told to add a venue first, with a way there. An empty Schedules page says
what a schedule starts from and what happens after it is saved. On a phone, the two places that led nowhere say that New
schedule opens on a computer. A permit that is still running shows in this year's list. An owner who runs the house league
gets a button from the season to give it time, and the button opens the right form. In Generate games, "3 games a week"
stops meaning three slots. The sentences that told a coach their families could see something they cannot are corrected.

No new screens and no new features. Nobody loses anything.

### Blocking gate

1. **Publish the Stage 1 drawing** and get its asks ruled. One page, these specimens, each beside what ships today:
   - The whole Permits page, empty, on a computer and on a 390px phone: with no venues, and with venues. Start from tab 6,
     screen B. The empty card is the shipped one (left-aligned, its icon above the title). Its door to the Venue library
     is an outline; the page's one lime stays Add permit.
   - Add permit's Venue field with no venues and with some, with "Add a venue…" as its last entry. The payee picker's
     "Manage payees…" is the shipped pattern for an entry that goes somewhere.
   - The Schedules page, empty: on a computer, on a phone, and for a club that has only house league.
   - The permit window's "Hand out this time in a schedule" on a phone.
   - The Permits list in a fiscal year that a permit started before. See the caution under item 4 below.
   - The season Overview's "no time yet" line for an owner or admin, with its door, and where "Give house league time" lands.
   - Generate games: the step 1 row, the bye sentence, and the step that gives a division time inside the window.
   - The Schedule tab: the time line as a sentence, and Export with no games.
   - **A words sheet:** every sentence that changes, before and after. This is what `/marketing` and the owner read.
2. **Run `/legal` on the two family sentences** before their words are final (the coach's email ending "Your families see
   them there", and the hand-back's "Your families see it as cancelled"). They say what the product does with families'
   information; a sentence that promises what the product does not do is a defect, not wording to soften.
3. **Give the owner the plain-language summary** above, updated for whatever the drawing changed.

### What to build

Plan §5 Stage 1 has the file and line for each. In the order a first-time admin meets them:

1. **Permits, empty.** With no venues: add a venue first, and the door. With venues: today's words and what comes next.
2. **Add permit's Venue field** offers the way to add a venue.
3. **Schedules, empty.** The new words. When there is nothing to schedule, the sentence that names both programs: it exists
   and is unused on that page.
4. **The Permits list shows a permit in every fiscal year it runs in.** ⚠ Caution: the list files by start date because a
   permit's cost and budget line belong to the year it starts in, and a permit can run up to three years. A permit shown in
   a later year must not show its cost a second time or count twice in an export. Draw how the row reads there and ask.
5. **The phone.** New schedule stays absent on a phone, by ruling. The permit's door and the empty Schedules page say it
   opens on a computer.
6. **The owner who runs the league.** The season Overview's line gets a door. "Give house league time", from House
   league's time and from Generate games, opens New schedule with House league ticked, on the club's permit when it has
   one, the way the "House league asks for time" card's door already chooses. Check how New schedule takes its opening
   state before adding to it.
7. **Generate games.** "N games a week" counts slots: say slots. Make the bye sentence and the bye warning count the same
   thing. The step that gives a division time saves when Next is pressed: either save at the end, or say it is saved (the
   drawing asks). After saving, the page shows the division that was just generated.
8. **The Schedule tab.** The time line's two facts as a sentence. Export is absent while a division has no games, at this
   call only: do not change the shared export menu for its other users.
9. **The two family sentences**, as `/legal` and `/marketing` settle them, and "slots" against "practices" in the coach's
   email and notice.
10. **The older generator.** Remove it only after confirming that no organization holds house league without the club's
    schedule. Check the plans in code, then any granted entitlements: on production, counts and schema only, never a row.
    If there is any doubt, leave it in and report what you found.
11. **Leads to open, and fix if true:** a permit saves with no blocks of time; three refusals still say "Venue library"
    for a permit; "field" is used of gyms and courts in the permit's price words.

### Not in this session

The three new steps on the club's setup page and the steps on the Schedule tab (Stage 7). The By team view, the figures
and the Team filter (Session B). Anything that lets a league admin build a club schedule (Stage 8, ruling 16).

### Close

`/marketing` on the words sheet. `/review`. `/docs` for every help article whose screen changed. `npm run verify:changed`;
`npm run typecheck` if a shared module changed. Restart the dev server if files were added or shared modules changed.
Write the owner's walk as a checkable artifact and add its section to the QA ledger. Move the board line and add the
stage's record to the plan. Hand off in the owner's language and ask before committing.

### Progress (tick as you go)

- [x] Plan and drawings read; every lead you build on opened (2026-11-27; all three leads true)
- [x] Stage 1 drawing published, through `/design` (2026-11-27: https://claude.ai/artifact/5bakyga9tjkEtHHQMC4RKD,
  source `SCHEDULING_END_TO_END_STAGE1_DRAWING.html`; 11 design findings applied)
- [x] `/legal` on the family sentences (2026-11-27: six sentences, not two; remove the claim from all six, no policy
  conflict, no CASL angle)
- [x] Asks ruled (2026-11-27, "all as recommended": S1·1 to S1·10 in the plan's Stage 1 section)
- [x] Built (2026-11-27; all but S1·2, which waits on the club events picker — plan Stage 1 record)
- [x] `/marketing`, `/review`, `/docs`
- [x] Checks run; dev server restarted if needed (typecheck clean; verify:changed 19,604 pass, 1 fail in another
  session's Venue library work)
- [x] Walk written and in the ledger (§582, https://claude.ai/artifact/JGMYxmseeVhyu8mUkdLoSt)
- [x] Board line and plan record updated
- [x] Owner's word to commit; committed (`ac93c5c91`)
- [x] Owner walked §582: 25 of 25 (2026-11-27)

---

## Session B — Stage 2: see the schedule by team

### What the person sees and does differently

On a house league season's Schedule tab, a league admin picks **By team** and sees one row for each team in the division:
games, home, away, how many of its opponents it meets, late games, practices, its next game and who against. Pressing a
team shows that team's whole season. A **Team** filter does the same on List, Week and Month. Once a division has games,
four figures sit under the toolbar: games, games each, open game slots, practices. On the season's Overview, a Schedules
table lists every division with what is done and what is still to do.

Everyone who can read the season reads all of it. The doors that change something show only to someone who runs the
season. Nothing about how a schedule is made changes in this stage.

### Blocking gate

1. **Publish the Stage 2 drawing** and get its asks ruled. Tab 3's screen E (the Schedule tab) and the third piece of
   screen G (the Overview table) are drawn and binding. Still owed, each beside what ships today:
   - **On a 390px phone:** the four figures as rows, By team as a list of rows, and the View drawer with By team in it.
     Tell the owner to open the page on their phone.
   - The View pill open, with its four views. Draw it from the club schedule page's pill.
   - The Team filter open, and List with one team picked.
   - By team **mid-season:** some games played, one postponed, one cancelled. What the Games figure says then.
   - By team for a division whose practices are not handed out, and for one with no games yet (the band is absent).
   - "Who plays whom" open under the table.
   - A reader who does not run the season, and a finished season (it reads in place, locked): the same figures, no doors.
   - The Overview's Schedules table inside the real Overview, under the Divisions table that ships.
   - **Asks to bring:** what "late games" means with three or more start times (the Practice time drawing answers the
     same question with a column a start time, or Earliest, Latest and In between); what Games reads mid-season; whether
     Schedule health keeps its Team detail fold or points to By team; whether the export gains a sheet of per-team totals.
2. **Give the owner the plain-language summary** above, updated for whatever the drawing changed.

### What to build

1. **Each team's facts, worked out in one place.** Schedule health already works out games against the plan, postponed,
   home, away, byes, places and the rarest time. Add opponents met and out of how many, meetings for each pair, games at
   each start time, and practices in the season and a week. **One source:** the health window and By team read the same
   function, never two that can disagree. **Make it take a list of games and practices, not database rows,** because
   Stage 3's draft cards will call it on games that are not saved yet. Find where the page reads a division's practices
   before you design the practice count.
2. **The view.** Four views means the olive View pill; the white switch holds three, by standing rule. By team is the
   table on the drawing. Team and Show are absent on it. A row opens List with that team picked.
3. **The Team filter,** beside Division and drawn the same way, on List, Week and Month. The page's address carries the
   team, as it carries the division.
4. **The four figures.** The club schedule page's joined band, four tiles, under the toolbar, only once the division has
   games. Open game slots is the division's game slots less the ones a game holds; it is a door to their list when above
   zero and a plain figure at zero. Practices is a door to Practice time for someone who runs the season. It lives with
   the club's schedule code today: use it from there or move it to a shared place, and say which in the hand-off.
5. **The Overview's Schedules section,** under Divisions, hidden while the season is getting ready. Its rows open that
   division's Schedule tab.
6. **The phone,** as ruled from the drawing.
7. **The words and the help.** The "Generate a house league schedule" article describes the views; it changes with them.

### Tests and checks

- The facts function on the drawn fixture: six teams, 39 games, 13 each. Every team's games sum to 13, home counts sum to
  39, the pair grid is symmetric and each row sums to 13, practices sum as drawn. Add a mid-season case with a postponed
  and a cancelled game.
- `npm run verify:changed`, and `npm run typecheck` (a shared module changes).
- `npm run check:layout -- --changed` for the screens you touched, on the dev server. Not a whole sweep.
- Restart the dev server before the owner's browser pass: files were added.

### Not in this session

Anything in Generate games, including drafts and the per-team table before saving (Stage 3). Practice time's table
(Stage 4). The list of open times in a game's form (Stage 5): here, Open game slots only counts them and lists them.

### Close

`/simplify` (a new shared function and a moved component), then `/review`. `/marketing`. `/docs`. Write the owner's walk
as a checkable artifact and add its section to the QA ledger. Move the board line and add the stage's record to the plan.
Hand off in the owner's language and ask before committing.

### Progress (tick as you go)

- [x] Plan and drawings read; Session A's commit is in (`ac93c5c91`)
- [x] Stage 2 drawing published, through `/design` — https://claude.ai/artifact/8q2vYaR84QfJv858Mc3TJC, source
  `SCHEDULING_STAGE2_DRAWINGS.html`
- [x] Asks ruled — S2·1 to S2·9 "all as recommended" (S2·8 is B), 2026-11-27; and, when Schedule health's Team detail
  fold went, a **Byes column on By team only while a team in the division has a bye** (amber on byes two weeks running;
  prime time superseded by the start-time columns, places dropped), 2026-11-27
- [x] The facts function and its tests (`lib/league-team-facts.ts`, reads Schedule health's result)
- [x] The View pill, By team, the Team filter
- [x] The four figures
- [x] The Overview's Schedules section (a server summary on the season read, `?schedules=1`)
- [x] The phone
- [x] `/simplify`, `/review` — and `/review` of the Byes column, added after (2026-11-27: no defects; its one advisory, the
  prime time and places Schedule health still worked out, removed at the owner's word), `/marketing` (placeholders only, no ruled
  word changed), `/docs` (2026-11-27)
- [x] Checks run; dev server restarted (2026-11-27: typecheck clean; verify:changed 19,700 pass, 1 fail in another
  session's club photo words, the possessive guard on `lib/club-photo-words.ts:98`). `check:layout` has not run: its sign-ins were repaired
  (owner yes, 2026-11-27) but the PC was under the memory floor with the dev server at 8 GB. After a dev-server restart,
  run `--only=admin-hl-season,admin-hl-schedule,admin-hl-schedule-health`, never `--changed` while another session's
  shared stylesheet is in the working copy (it widens to every screen)
- [x] Walk written and in the ledger (§584, https://claude.ai/artifact/RjapAprKrqTC2QqUvUokMv)
- [x] Board line and plan record updated
- [x] Owner's word to commit; committed (`342998282`, 2026-11-27: "yes to all three, remove the leftover then commit")

**Session B's files** (stage these by name; the working copy holds other sessions' work):
new — `lib/league-team-facts.ts`, `lib/league-by-team-words.ts`, `lib/league-schedule-summary-server.ts`,
`components/admin/kit/club/league/SchedulesBlock.tsx`, `components/admin/kit/club/league/schedule/ByTeamView.tsx`,
`ScheduleFigures.tsx`, `OpenGameSlotsWindow.tsx` and `ByTeam.module.css` beside it, `tests/unit/league-team-facts.test.ts`,
`docs/projects/active/SCHEDULING_STAGE2_DRAWINGS.html`; changed — the season Schedule page and Overview page under
`app/[orgSlug]/admin/house-league/seasons/[seasonId]/`, the season and schedule routes under
`app/api/admin/house-league/seasons/[seasonId]/`, `components/admin/kit/club/league/schedule/LeagueHealthWindow.tsx`,
`lib/league-schedule-health.ts`, `lib/league-season-calendar.ts`, `lib/league-time-server.ts`, `lib/league-time.ts`,
`lib/calendar-recipe.ts`, `tests/unit/league-schedule-health.test.ts`, `tests/unit/house-league-game-window-guard.test.ts`,
and this file; the close's records — new `docs/projects/active/SCHEDULING_END_TO_END_STAGE2_WALK.html`; changed
`docs/projects/active/SCHEDULING_END_TO_END_PLAN.md`, and Stage 2's hunks only of `lib/help-content/house-league.tsx`,
`docs/projects/active/OWNER_QA_LEDGER.md` (§584) and `docs/agents/strategy/OWNER_BRIEF_PROJECTS.json` (the
`scheduling-end-to-end` line). Before staging a changed file, read its diff: drop any hunk that is not Stage 2's.

---

## Session C — Stage 3: Generate games asks the real questions

Plan §5 Stage 3 (rulings 3, 4, 5 and 6), §3.1 (findings G1–G6) and §2.2's owner questions 2, 3 and 4.

### What the person sees and does differently

A league admin who opens Generate games on a division says the season they have in mind: how many games each team plays
(the choices worked out from the division's game time), the first week, and, if they want it, at most one game a week
for a team. Instead of one schedule they get three drafts, each with its health score, a ticked list, and each team's
games the way By team reads them, with "Three more drafts" for another three. They pick one, and what is saved is the
draft they picked. A division still in draft gets "Start over": after a question, its draft games go and Generate games
is offered again; it is never offered once the division is published. Mid-season, when the club gives more game time,
"Generate the rest" places the games the teams are still owed into the new time, as drafts.

Nothing changes for families, coaches or the club's own schedules, and practices are never touched.

### Blocking gate

1. **Publish the Stage 3 drawing** and get its asks ruled. Screen D on tab 3 of the walk page is drawn and binding for the
   questions and the drafts (search the source for `data-bdraw-show="d"`). Still owed, each beside what ships today:
   - Generate games' first step with the three questions, on a division of five teams (one sits out each round) and on
     the drawn six-team U12: the games-each choices the time allows, the first week, one game a week.
   - What those choices say when the time cannot hold one full round, and when it holds more than one round robin but
     not two.
   - The drafts step in the `xwide` window, laid out as the club's New schedule lays out its drafts (the club's cards
     stack down the left at 1,024px): each card's score, its ticked list, its per-team table (By team's columns, read
     from Stage 2's facts on the unsaved games), "Three more drafts", and one lime.
   - Start over: where it sits, its question, what it says it removes. It is absent on a published division, not
     greyed.
   - Generate the rest: where it is offered (a division with games whose time has open slots and whose teams are under
     the plan), its steps and its drafts.
   - What a phone shows of all this. Open the code first: check what a phone offers of Generate games today.
   - **Asks to bring:** §2.2 question 2 (Generate's games-each becomes the division's plan in Schedule health, so the
     score and the draft agree; recommended), question 3 (on a published division, the rest's games wait in Changes to
     send, or go out in a send of their own), question 4 (Start over removes draft games only and never practices;
     recommended), and what the save says when the time changed between the drafts and the save.
2. **If question 3 is ruled as a send of its own,** that is a new email to families: `/legal` reads it before its words
   are final.
3. **Give the owner the plain-language summary** above, updated for whatever the drawing changed.

### Before the build starts

**The gate above is closed:** the drawing's ten asks, S3·1 to S3·10, were ruled on 2026-11-27, each A. Read them in the
plan, §5 Stage 3, before anything below; the drawing (`SCHEDULING_STAGE3_DRAWINGS.html`) is binding. Walk §584 passed
28 of 28 the same day, so Stage 2's per-team facts, which the draft cards reuse, have no defect to fix first. Give the
owner the plain-language summary, updated for the rulings, before writing code.

### What to build

1. **The generator** takes games each (cycling the round robin and stopping part-way through a round), a first week and
   a weekly limit, and still places only into the division's game time. It shares places out the way it shares start
   times (S3·2). Today's "once" and "twice" are two of its values. Read its header first: the route plans again on the
   server from its own read before it writes.
2. **Drafts (S3·1):** many arrangements (which slot, time and place each game gets, as well as the team order), keeping
   the three best that differ; Schedule health also counts start times and places shared out, and its window names them.
   Each card's team table comes from Stage 2's facts on the draft's unsaved games (it was built to take them). **The save
   writes the draft the admin chose:** the draft's key travels from the check to the save; the server makes it again and
   refuses when the result differs, and the window then makes new drafts (S3·9).
3. **The drafts step** follows the club's in the `xwide` window; the window stays `medium` for the first steps. The
   plan's file and line references for the club's drafts are a lead: open them before building on them.
4. **Start over,** refused by the server once the division is published, not only hidden.
5. **Generate the rest.**
6. **One number for games each,** as question 2 is ruled.
7. **The words and the help:** the "Generate a house league schedule" article's Generate games answer changes with it.

### Tests and checks

- Generator units: 13 each over 39 slots uses every slot once; one a week never places a team twice in a week; a first
  week leaves the earlier slots open; the same seed gives the same draft; a season that stops part-way through a round;
  a five-team division.
- The save writes the chosen draft and refuses one whose time changed. Start over is refused on a published division.
- `npm run verify:changed` and `npm run typecheck` (shared modules change). If typecheck runs out of memory beside another
  session's, wait for theirs and run it with `NODE_OPTIONS=--max-old-space-size=7168`.
- `npm run check:layout -- --only=<the screens touched>`, never `--changed` while another session's shared stylesheet
  is in the working copy (it widens to every screen). Add a screen for the Generate games window if the list has none.
- `/dba` only if a draft's seed or the plan is stored.
- Restart the dev server before the owner's browser pass if files were added. Ask for the restart together with the
  closing asks: a second restart in the same session was refused without its own yes.

### Not in this session

Practice time's per-team table (Stage 4). Open times when moving a game (Stage 5). Time of its own (Stage 6). The steps
on the Schedule tab (Stage 7). Any change to By team or the four figures beyond reusing them: Stage 2 is committed and its
walk is the owner's.

### Close

`/simplify`, then `/review`. `/marketing`. `/docs`. Write the owner's walk as a checkable artifact and add its section to
the QA ledger. Move the board line and add the stage's record to the plan. Hand off in the owner's language and ask
before committing.

### Progress (tick as you go)

- [x] Plan, drawings and Stage 2's commit (`342998282`) read; every lead built on opened (2026-11-27; the generator,
  its server read and save, the club's drafts, Schedule health's score, the Tools menu and the change trigger opened)
- [x] Stage 3 drawing published, through `/design` (2026-11-27: https://claude.ai/artifact/Vu3usuy1F9y3kn1CmkCHko,
  source `SCHEDULING_STAGE3_DRAWINGS.html`; ten asks, S3·1 to S3·10). ⚠ Found against the code: drafts made from
  different team orders are the same schedule with the names swapped, and Schedule health scores all 720 orders of the
  drawn U12 at 100; today's generator never shares out two places at the same time (twice through, Cubs 0 games on
  Diamond 2, Rays 6). Asks S3·1 and S3·2 decide both; do not build drafts from team orders alone before they are ruled
- [x] Asks ruled, with §2.2 questions 2, 3 and 4 (2026-11-27: all ten A)
- [x] `/legal`, if question 3 makes a new family email (not needed: S3·8 A adds none)
- [x] The owner has walked §584 A and B, or said to go ahead without (2026-11-27: the whole walk passed, 28 of 28, no
  notes; no defect in Stage 2's facts to fix first)
- [x] The generator and its tests (built 2026-11-27: games each, first week, weekly limit, a seed per
  arrangement, places shared out as start times are; `tests/unit/league-game-generator.test.ts` 22 of 22. Schedule health
  gained start times and places shared out, weights 30/30/10/10/10/5/5 — twice in a day and home and away gave 5 each, the
  build's choice, told to the owner in the summary)
- [x] Drafts, and the seed from the check to the save (48 arrangements scored, three that differ a page; the save makes
  the seed's draft again and refuses `changed`, the window remakes the drafts with the notice; saving sets the division's
  games per team)
- [x] Start over (mig 561 `league_division_start_over`, under the division's schedule lock, refused `published`) —
  ⚠ mig 561 written 2026-11-27; applying it to dev waits on the owner's yes
- [x] Generate the rest (mig 561 `league_games_rest_save`; postponed games moved, make-ups for cancelled games whose
  teams are short, new match-ups for a raised plan; no weekly limit, never twice in a day unless the season allows it)
- [x] `/simplify`, `/review`, `/dba`, `/marketing`, `/docs` (2026-11-28; what each changed is in the plan's Stage 3 record.
  `/dba` Finding #58: mig 561 re-applied to dev at the owner's word. Owner rulings the same day: the walk gets its own season,
  Start over says how many games have scores, the layout check is left. Gates: typecheck clean for this work (other sessions'
  files had errors); the affected tests 139 of 139; verify:changed's tests 19,744 pass, 3 fail in other sessions' files (the
  staff presets, house-league-gate-guard on two routes another session staged); its checks after the tests run one by one,
  this work's red ones fixed (dot joins, the prod-steps record); `check:layout` not run, the Generate games window screen
  added to its list)
- [x] Checks run; dev server restarted (2026-11-27: typecheck clean; the affected tests 98 of 98; verify:changed 19,742
  pass, 2 fail, both in another session's season and time routes (house-league-gate-guard). Mig 561 applied to dev
  2026-11-27 at the owner's word, snapshots refreshed, the dictionary updated; dev server restarted the same day.
  check:layout on the Generate games window still owed, in the close)
- [x] Walk written and in the ledger (§588, https://claude.ai/artifact/GwBrSfYpFb6Rv1M86ThHHR, 31 steps; data from
  `scripts/seed-generate-walk.mjs`, built on dev 2026-11-28). Passed 31 of 31 on 2026-11-28, no notes
- [x] Board line and plan record updated (2026-11-28)
- [x] Owner's word to commit; committed (`16708c640`, 2026-11-28: "yes to both, commit it and restart the server")

---

## Session D — Stage 4: practices you can see first

Plan §5 Stage 4 (ruling 7), §3.1 (findings G11 and G16). Closes G11.

### What the person sees and does differently

A league admin in a division's Practice time window sees, before pressing Hand out practices, what each team is about to
get: a row for each team with its number of practices and how many are at each start time. It changes as the three
settings and the same-time rules change. Today they see one result line and learn the rest after the practices are
handed out. Who can open the window, what Hand out does and what families are told do not change.

### What the code does today (read 2026-11-28; the plan and the drawing are older)

- **The window changed after the drawing.** `components/admin/kit/club/league/time/PracticeTimeWindow.tsx`: two halves
  with a divider, "+ Give U12 more time" on the first heading's line, same-time rules above the result, and a good result
  as a line with a check where the drawing has a box (`f50602065`, `cc1553955`; walk §587 passed). Draw from the shipped
  window, never from screen F's "Before".
- **The plan's lead holds, its line numbers do not.** `planPractices` (`lib/league-practice-time.ts:346`) runs in the
  window as the settings change (`:132-134` of the window). The result is built at `:200-228` and rendered at `:383`,
  inside an `aria-live` block: a table inside that block would be read out on every change.
- **A planned row is only a slot, a team, a start and an end** (`PlannedPractice`, `:74` of the planner). The team's
  name comes from the read's teams, the place from the read's slots.
- ⚠ **The rows cover only times still to come** (the planner's header, `:33-34`). By team counts the season: every
  practice not cancelled, those already played and those added by hand included. The drawing's note "The same counts
  feed Practices on the By team view" is true only before anything is played, with none added by hand. The window does
  not read the practices of a team whose families have not been told, so a season total needs more of the read (lead:
  open `lib/league-practice-time-server.ts`).
- **Leads to open:** weeks with different time are planned separately and the "N a week" figures describe the usual
  week; short weeks take turns. A table summed from the rows may differ from team to team where the line does not.
- **Stage 2 already has the columns.** Up to three start times, one column each; past three, **Earliest, In between,
  Latest**, counted within each day at each place (S2·1, `lib/league-team-facts.ts:35`, `startColumnsOf` at `:137`,
  private and typed to games; headings in `lib/league-by-team-words.ts`). Share that rule with games; do not write a
  second one. Walk screen F and plan §4.1 say "Earliest, Latest, In between": draw the shipped order and tell the owner.
- **One window, several doors:** Tools, the Practices figure, a practice's "Change U12's practice time", the Tell step
  and the way back from giving more time all open it, on a computer and on a phone.

### Blocking gate

1. **Publish the Stage 4 drawing** and get its asks ruled. Screen F on the walk page (search the source for
   `data-bdraw-show="f"`) is the starting point: one row a team, Practices, a column a start time, and the team going
   without most in amber when the time is short. Each specimen beside what ships today:
   - The drawn six-team U12 with a good result, and with a same-time rule on it.
   - Time short (some teams go without each week), and fewer practices than picked.
   - Four or more start times; two weekdays or two places; a split field.
   - Handing out again mid-season, with some practices already played.
   - No table: a practice longer than every slot, no teams, no time.
   - A 390px phone (figures as rows). Tell the owner to open the page on their phone.
   - How tall the window gets with 12 teams, and where the result line and the lime sit then.
2. **Asks to bring:**
   - **What the Practices count covers:** the practices about to be handed out (times still to come), or the season, as
     By team counts it. Recommended, to be argued on the drawing: what is about to be handed out, with the heading saying
     so, because that is what the button does.
   - **Short time:** which team or teams read amber, and what the row says beside a result line that gives one figure
     for the week.
3. **Give the owner the plain-language summary** above, updated for whatever the drawing changed.

### What to build

1. Each team's figures worked out from the planned rows in one tested function, sharing Stage 2's start-time columns.
2. The table under the result, as ruled, outside the announced block, and the phone's rows.
3. The words (`/marketing`) and the Practice time help in `lib/help-content/house-league.tsx` (it holds other sessions'
   uncommitted lines: commit only ours).

### Tests and checks

- Units: each team's counts sum to the planned rows; they change with each of the three settings and with a rule; a short
  week; a split field; four start times fold into the three columns as By team folds them.
- The shipped tests still pass: `league-practice-time`, `league-practice-rules`, `house-league-parts`; By team's own
  (`league-team-facts`) if the column rule moves.
- `npm run verify:changed`; `npm run typecheck` if a shared module changes.
- The layout check has no Practice time window screen: add one and run it with `--only=`, never `--changed` while another
  session's shared stylesheet is in the working copy. Repairing its sign-in signs other sessions out: ask first.
- No database change is expected. If the ruled count needs one, stop and say so before writing it (`/dba`).
- Restart the dev server before the owner's browser pass if files were added.

### Not in this session

Changing one team's practice (G16 beyond what the table shows: read G16 and say at the close what part of it, if any,
this closed, because the plan says "part of"). Open times when moving a game (Stage 5). Time of its own (Stage 6). The
steps on the Schedule tab (Stage 7). Coach trades (the club schedules project's Stage 4).

### Close

`/simplify`, then `/review`. `/marketing`. `/docs`. Write the owner's walk as a checkable artifact and add its section to
the QA ledger, with its own data if no existing fixture shows every state (walk §587's walk D covers this window and must
still read true). Move the board line, add Stage 4's record to the plan and correct its stale line references there and in
G11. Hand off in the owner's language and ask before committing.

### Progress (tick as you go)

- [x] Plan, screen F and today's window read; every lead built on opened (2026-11-28: the planner run on every specimen,
  `.probe/stage4-practice-figures.ts`; the hand-out's delete confirmed in mig 560:158-161, still to come on its slots only)
- [x] Stage 4 drawing published, through `/design` (2026-11-28): https://claude.ai/artifact/2ikX1f4jjRufXWw4HEqYBg, source
  `SCHEDULING_STAGE4_DRAWINGS.html` beside this file. Three asks; found while drawing: a short week under a good line
  (tab 2), and Day and Place columns do not fit the 640px window (tab 3, ask 3)
- [x] Asks ruled (owner 2026-11-29: "I agree with your recommendations": S4·1 A, S4·2 A, S4·3 A, recorded in plan §5 Stage 4)
- [x] The team figures and their tests (2026-11-29: `lib/league-practice-figures.ts`, By team's `startColumnsOf` shared;
  `tests/unit/league-practice-figures.test.ts` 13/13)
- [x] The table, and the phone (`PracticeFiguresTable.tsx`, By team's phone rows as `.rowStatic`)
- [x] `/simplify`, `/review`, `/marketing`, `/docs` (2026-11-29; the review found amber never coloured on a desk kit
  table, By team and Generate drafts included, fixed in ByTeam.module.css; /marketing: plural weekdays, "Weeks off" kept as ruled)
- [x] Checks run; dev server restarted if needed (no restart needed: the running server started after the new files.
  `check:layout --only=admin-hl-practice-time` added and NOT run: its sign-in is expired, left as ruled 2026-11-28)
- [x] Walk written and in the ledger (§594, https://claude.ai/artifact/QHNDex3vCtUgQJrvUDCu1S, data
  `.probe/practice-table-walk/fixture.mjs`, numbers from the window's own read, `.probe/practice-table-walk/figures.ts`);
  passed 26 of 26 on 2026-11-29, no notes
- [x] Board line and plan record updated
- [x] Owner's word to commit (2026-11-29: "yes, commit it"); committed `6f7c0ce3c`

---

## Session E — Stage 5: moving a game

Plan §5 Stage 5 (ruling 8), §3.1 (G14, G15 for context), §3.2 (F15). Closes G14 and F15. Done when the refusal that says
"pick one of its open times" can be answered from the same window.

### What the person sees and does differently

A league admin moving a game, or dating a postponed one, sees the division's open game times in the same window, the
ones where both teams are free first. Picking one fills the date, time and place, and saving works as it does today. A
time that would have a team play twice that day says so and can still be picked. Today they type a date, a time and a
place from memory, press save, and may be told to pick an open time with no list of them. Who may move a game, what is
refused, and when families are told do not change.

As ruled (S5·1 to S5·5): the list is open in Give it a new date and one link away in the pencil's form and in Add game,
and it opens by itself when a save is refused. A time where a team is already in another game, or that a booking made by
hand already uses, is not offered. Put it back on and Schedule health's "Give it a new date" both land on the form with
the list. A read of the slots that fails says so, in the form, the Open game slots figure and Generate the rest, instead
of looking like "no game time".

### What the code does today (read 2026-11-29; a helper read widely, ✓ = opened by the session that wrote this)

Files: `components/admin/kit/club/league/schedule/GameWindow.tsx` (the window), the season's `schedule/page.tsx`, the
game's `schedule/[gameId]/route.ts` (the save), `lib/league-game-place.ts` (the placing rule).

- ✓ **One window, two forms.** Edit (the pencil) and "Give it a new date" (a postponed game) are the same form
  (`:326-429`): Home and Away, Date, Time, End time, Where, scores once started, Notes. No open times anywhere. The
  header ✓ saves; only Add has a footer.
- ✓ **The drawing differs from the shipped window.** Screen G has the title "Give it a new date", a line "Rays vs Mets,
  postponed from Tue, Jun 15." and a footer Cancel / Save. Shipped: the title is the two teams, the eyebrow the
  division, no such line, the header ✓. Draw from the shipped window and tell the owner what moved.
- ✓ **The window is not given the slots.** Its props (`:94-127`) hold one game, the division's teams and the venues.
  The page has the slots, the games, the practices and `divOpenSlots` (`schedule/page.tsx:831`).
- ✓ **"Open" is already defined:** `openGameSlots` (`lib/league-team-facts.ts:310`): the division's game slots that
  have not begun and that no live game holds. Stage 2's Open game slots list and Stage 3's "Generate the rest" use it.
  Share it; do not write a second rule. Lead: a practice or a booking added by hand on that place and time does not take
  a slot off the list, and the save then refuses it. A postponed game's own old slot reads open while still ahead.
- ✓ ⚠ **A failed read of the slots arrives as an empty list** (`schedule/route.ts:103`, `.catch(() => [])`). The form
  must never say "no open game time" on a read that failed. The Open game slots figure and "Generate the rest" read the
  same field: check what each says then.
- ✓ ⚠ **Sides of a field.** The form sends no side and no slot. The save takes the game's own part if that time is
  there and free, else the first free part (`placeGame`, owner 2026-11-27: "the side follows the time"). With sides A
  and B both open at one time, a row for B cannot promise B today: one row a place and time, or the choice is sent.
- ✓ **The refusal** (`lib/league-schedule-words.ts:97-99`) is made at `league-game-place.ts:46`, for a league admin on
  a plan with the club's schedule; an owner or admin may place anywhere. It shows as the form's error line, after the
  press. The live line under Where never says it. It also reaches a place the club holds no permit for: that is Stage 6.
- ✓ **A second dead end.** "Put it back on" (a cancelled game) can be refused with the same sentence; the record shows
  the error, and a cancelled game has no pencil and no date form (`gameWindowDoors`,
  `lib/league-season-calendar.ts:408-417`), so a league admin cannot answer it there.
- ✓ **A door that opens the wrong thing.** Schedule health opens a game asking for the new-date form
  (`LeagueHealthWindow.tsx:104`), but the window honours that only for a postponed game (`GameWindow.tsx:128`). Lead:
  the health lines for a game outside the club's permit, and for a scheduled game with no date, land on the read record.
  Open each line before you describe it.
- **Leads, other doors that change a game's date:** Generate the rest (bulk), Changes to send › Undo, Close a place
  (postpones), and the club's own send. None is the form; say which, if any, the stage touches.
- ✓ **Carried in from Stage 3 and not in the plan's Stage 5 text:** moving the hand move under the division's schedule
  lock, so a move by hand cannot race "Generate the rest" onto one slot (plan §5 Stage 3 record, `/dba` Finding #58,
  migration 561). The save writes without it today. `/dba` first.
- **Keep it house league's.** `WhereField`, `KitDialog`, the date and time inputs and the booking-check words are shared
  with the coaches' and tournament screens: put the list in `GameWindow.tsx` or a house-league component.
- **In-season trust plan** (`HOUSE_LEAGUE_INSEASON_TRUST_PLAN.md`, scoped June, no go): the helper found overlap in
  theme only (slot conflicts, rainouts, telling families), and nothing there that lists open times. Confirm, and say so
  at the close.

### Blocking gate

1. **Publish the Stage 5 drawing**, through `/design`, and get its asks ruled. Screen G on the walk page (search the
   source for `data-bdraw-show="g"`, its first window, note g1) is the starting point. Each specimen beside what ships
   today:
   - Dating a postponed game, and moving a game that is on (draft and published).
   - A row where one team already plays that day; a row where both do; no row where both are free.
   - More open times than fit ("Show all 10"), and how tall the form gets with the scores showing.
   - No open game time (and a division never given time), for a league admin and for an owner.
   - The slots could not be read.
   - The refusal, with the list beside it.
   - Both sides of one field open at one time.
   - A 390px phone (the plan owes this one). Tell the owner to open the page on their phone.
2. **Asks to bring**, each with a recommendation argued on the drawing:
   - **When the list shows:** in every game form, only while a game is being moved or dated, or behind a door. A form
     opened to enter a score should not lead with open times.
   - **Add a game:** ruling 8 names moving and dating. Whether Add gets the list too.
   - **Which times:** whether a time already booked by hand is left off, and how both sides of a field read.
   - **The two dead ends:** whether "Put it back on" and Schedule health's door land on the form with the list.
3. **Do not re-ask ruling 8** (the division's open times, both teams free first) or what screen G settles (picking a row
   fills the four fields; a clash of teams is amber and still pickable; other times can still be typed where the placing
   rule allows).
4. **Give the owner the plain-language summary** above, updated for whatever the drawing changed, with the carried-in
   database change said in one line.

### Before the build starts

**The gate above is closed.** The drawing is published (https://claude.ai/artifact/NoB2UkRFFmxuGJn5EuqTnA, source
`SCHEDULING_STAGE5_DRAWINGS.html` beside this file) and binding. Its five asks were ruled on 2026-11-29, all A: read
S5·1 to S5·5 in the plan, §5 Stage 5, before anything below. Do not re-ask them, ruling 8, or the two choices `/design`
drew without asking (a dash in That day; the window stays `medium`). The drawing's tab 8, "About these drawings", lists
which shipped control each part is drawn from: build from those. Walk §594 (Stage 4) passed 26 of 26, so nothing earlier
is owed first. Give the owner the plain-language summary above, updated for the rulings, before writing code.

**Leads found after the drawing (2026-11-29, opened by the session that wrote this, ✓):**
- ✓ **Generate does not leave a used slot off today.** `lib/league-generate-server.ts` reads the division's game time
  itself (`divisionGameTime`, `:47`), not `openGameSlots`, and turns the league's own booking refusals into warnings on
  the draft (`clubWarnings`, `:138-144`; header `:40`, "the club's records warn, never block"). A hand save refuses the
  same slot ("League bookings can't share a diamond"). S5·3c puts a slot that a booking by hand already uses off
  Generate the rest. That read is shared by the first Generate games too, so the change reaches both. Say so at the
  hand-off; do not split the rule to avoid it. Check what `league_games_rest_save` (mig 561) does when a slot is taken
  before relying on it.
- ✓ **The live line asks the server.** `useLeagueLine.tsx:78-89` sends the place and its `occurrences` (several at one
  place in one call) to the clash check, and the save's refusal comes from the same pool. Prefer asking that check about
  the candidate slots, one call per place, over rebuilding the bookings on the client. If a client copy is unavoidable,
  name what it can miss (another program's booking, the club's own events), and let the save's refusal, which now opens
  the list, catch the rest.
- ✓ **`openGameSlots` has one caller.** That caller is the page (`schedule/page.tsx:833`, over the PICKED division). The
  window needs the game's own division (a calendar click does not change the picked one). The Overview's Schedules
  section has its own server summary (`lib/league-schedule-summary-server.ts`): find where its Open game slots figure
  comes from before changing the rule, so the figure, the list and Generate the rest agree (S5·3c) and each says a failed
  read (S5·5).

### What to build

1. **The rows, in one tested function** over `openGameSlots`: the game's own division; a slot a booking by hand already
   uses is off (S5·3c); a slot where either team is in another game at an overlapping time is off (S5·3a; no new
   refusal on a typed time); both sides of a field open at one time make one row, "Field 1, side A or B" (S5·3b). Each
   row's That day: a dash when both are free, else "{Team} plays at {time}" or "Both play that day" in amber (the
   generator's twice-in-a-day wording, `lib/league-game-generator.ts`, `warnTwice`). The order is both free first, then
   by date, time and place. A postponed game's own old slot is listed, with "Its time before".
2. **The list in the window (`GameWindow.tsx`, or a house-league component beside it; never the shared `WhereField` or
   `KitDialog`).** It goes under Where: five rows, then "Show all N" or "Show fewer"; the kit's table with a native pick
   column, and the picked row tinted. When every row is at one park, the caption names the park once. Open in Give it a
   new date. Behind "See U10's open times" in the pencil's form and in Add game (S5·1, S5·2), and opened by itself when a
   save is refused. In Add game the rows read Home and Away as they are picked. Picking a row fills the date, the start
   and end times and Where; the live line and the ✓'s waiting work as they do now. Typing still works where the placing
   rule allows.
3. **The phone (390px):** ← on the left, ✓ on the right, no ×; each row is the day and time, then the place, then the
   amber line only when a team plays that day; "Its time before" is a quiet line of its own.
4. **Empty and failed (S5·5):** the five empty states as drawn on tab 5, for a league admin and for an owner, in
   Practice time's words-and-link pattern. A failed read carries a flag from the season's schedule read (`route.ts:103`
   swallows it today), not an empty list. The form shows the red notice with "Try again"; the Open game slots figure
   shows a dash and "Couldn't be read"; Generate the rest stays in Tools and says why it cannot run.
5. **The two dead ends (S5·4).** When Put it back on is refused, it opens the new-date form with the refusal and the
   list; the save puts the game back on at the time picked, in one change, under the same rules for who is told. Schedule
   health's "Give it a new date" on a game that is on opens the pencil's form with the list showing (`GameWindow.tsx:128`
   honours the request for a postponed game only). Open each health line it reaches before you describe it.
6. **The hand move under the division's schedule lock**, as `/dba` settles it (Finding #58, mig 561's lock): a new
   migration, applied to dev only at the owner's word, with the data dictionary, the snapshots and a production step in
   `MANUAL_PROD_STEPS.json`.
7. **The words (`/marketing`) and the help** in `lib/help-content/house-league.tsx` (the game article, the places and
   limits article, the rainout article). The file holds other sessions' uncommitted lines: commit only ours.
   Placeholder words to send: "Open times for {division}", "See {division}'s open times", "Show all N", "Show fewer",
   "All at {park}", the That day lines, "Its time before", the five empty states, the failed-read notice, "Couldn't be
   read", and Generate the rest's reason.

### Tests and checks

- Units: the order of the rows; a team that plays that day; a held slot, a begun slot and another division's slot are
  off; a slot a booking by hand uses is off (and off Generate's read, with the figure agreeing); a team in another game
  at an overlapping time is off; both sides of a field make one row; a postponed game's old slot is on; the failed read
  is a flag, not an empty list; Put it back on refused opens the date form; the health door opens the form on a game
  that is on.
- Walk counts to check against (walk data, U10): Elks vs Wolves lists 27 (28 open, one left off for a team at that
  time), Lynx vs Elks 27, and 26 once a slot carries a practice by hand.
- `tests/unit/house-league-game-window-guard.test.ts` pins the window by literal patterns and will need care; also
  `league-team-facts`, `league-game-patch`, `league-schedule-health`, `house-league-parts`, `club-stage6a-guard`,
  `club-stage13c-b-guard`.
- `npm run verify:changed`; `npm run typecheck` if a shared module changes; `npm run check:dictionary` with the
  migration.
- Layout check: no screen opens a game's edit or new-date form. Add one and run it with `--only=`. Lead: the Add game
  entry (`openLeagueAddGame`) looks for a button the toolbar may no longer have, so it may measure only the page.
  Repairing a sign-in signs other sessions out: ask first.
- Walk data: `scripts/seed-generate-walk.mjs` has a postponed game and open slots on U10;
  `.probe/schedule-parts-walk/fixture.mjs` has side A and B game slots. Lead: no UAT club login is a league admin; the
  walk needs one to meet the refusal.
- Restart the dev server before the owner's browser pass if files were added.

### Not in this session

Time of its own and the permit test (Stage 6, ruling 10). Swapping two games or dragging (G15, Stage 8). Changing one
team's practice (G16). The steps on the Schedule tab (Stage 7). The tournament and rep game forms.

### Close

`/simplify`, then `/review`. `/design` on the built phone form. `/marketing`. `/docs`. Write the owner's walk as a
checkable artifact and add its section to the QA ledger. Move the board line, add Stage 5's record to the plan and
correct its stale line references there. Hand off in the owner's language and ask before committing.

### Progress (tick as you go)

- [x] Plan, screen G and today's window read; every lead built on opened (2026-11-29)
- [x] Stage 5 drawing published, through `/design` (2026-11-29): https://claude.ai/artifact/NoB2UkRFFmxuGJn5EuqTnA,
  source `SCHEDULING_STAGE5_DRAWINGS.html`, five asks on its tab 8
- [x] Asks ruled (owner 2026-11-29, "I agree with your recommendations": S5·1 to S5·5 all A, recorded in plan §5 Stage 5)
- [x] Summary to the owner, updated for the rulings (2026-11-29)
- [x] The rows and their tests (the used-slot rule shared with the figure and Generate's read) (2026-11-29)
- [x] The list in the form, Add game, and the phone (2026-11-29)
- [x] Empty, failed read, refusal and the dead ends, as ruled (2026-11-29)
- [x] The hand move under the lock (`/dba` Finding #60; mig 570 applied to dev 2026-11-29 at the owner's word, verified)
- [x] `/simplify` (2026-11-29) · [x] `/review` · [x] `/design` on the built phone form · [x] `/marketing` · [x] `/docs` (all
  2026-11-30; what each changed is in the plan's Stage 5 record. Mig 570 unchanged, so nothing was re-applied)

**Where the build stands (2026-11-29, for the close).** Built on dev, NOT committed. New files:
`lib/league-open-times.ts` (the rule, the rows, `OPEN_TIMES_WORDS` — every sentence still a placeholder for `/marketing`),
`lib/league-open-times-server.ts`, `components/admin/kit/club/league/schedule/OpenTimesList.tsx`,
`tests/unit/league-open-times.test.ts` (11, the walk counts 27 / 27 / 26), mig 570. Changed (this stage's hunks only):
`GameWindow.tsx` (+ `.module.css`), `ScheduleFigures.tsx`, `ByTeam.module.css`, the season's `schedule/page.tsx`, the two
schedule routes, `lib/league-team-facts.ts` (`openGameSlots` + `usedByOther` + `holdsSlot`), `lib/league-season-calendar.ts`
(`SeasonGameSlot.usedBy`), `lib/league-game-place.ts`, `lib/league-generate-server.ts` (`divisionGameTime`),
`lib/league-venue.ts` (`readLeagueBookingPool`, now paged, shared with the open-times rule), `lib/field-parts.ts`
(`fieldPartsChoiceWords`), `lib/db.ts` (`createLeagueGame` retired), the guard tests `house-league-game-window-guard`,
`club-stage6a-guard`, `scheduling-stage3-generate`; records in `DATA_DICTIONARY.md`, `MANUAL_PROD_STEPS.json` and
`DB_ARCHITECTURE_REVIEW.md` (Finding #60) — ⚠ the last three, `lib/help-content/house-league.tsx` and the board JSON hold
other sessions' uncommitted lines: commit only ours. Typecheck clean. `npm test`: 4 failures, none this stage's (another
session's uncommitted change to `club-schedule-parts-guard` now flags Stage 3's `scripts/seed-generate-walk.mjs:56`; the
club Events possessive, tryouts and club-home guards are other sessions' work). Decided in the build, say so at hand-off:
the first Generate games also leaves a slot used by hand off (one read, `divisionGameTime`); every game save now goes
through the one locked write; a booking clash carries `code: 'clash'`. Left by `/simplify` (say so): picking the side
under the lock (a rare race on a split field refuses `taken` though the other side is free; the list offers it again);
renaming `league_game_club_write`; `ByTeam.figureNote` kept over `repKit.cellSub` (the band value is bold). Not yet done:
the layout screen for the game's form (build prompt "Tests and checks"), the dev server restart (files were added).
- [x] Checks run; dev server restarted (2026-11-30). Typecheck clean; `npm test` 20,404 pass, 3 fail in other work (the
  parts guard on `scripts/seed-generate-walk.mjs`, the plan-reader door on `lib/club-photos.ts`, a public team page's
  layout guard). Layout check passed on the game form and Add game at three widths (sign-ins repaired at the owner's word)
- [x] Walk written and in the ledger (§598, https://claude.ai/artifact/XpNyLDQ1ZAqG1jHwwTTsZd, 35 steps; data from
  `scripts/seed-generate-walk.mjs` then `.probe/open-times-walk/setup.mjs`, reset on dev 2026-11-30)
- [x] Board line and plan record updated (2026-11-30)
- [x] Owner's word to commit (2026-11-30, "commit"); committed in the commit that carries this line, only this stage's
  lines of the shared files
- [x] Walk §598 passed 35 of 35 on 2026-11-30, no notes

---

## To start a session

Paste one of these into a fresh chat.

> Read `docs/projects/active/SCHEDULING_END_TO_END_BUILD_PROMPT.md` and run **Session A** (Stage 1: doors and words).
> Start with its blocking gate. Stop and hand me the drawing and its asks before you write any code.

> Read `docs/projects/active/SCHEDULING_END_TO_END_BUILD_PROMPT.md` and run **Session B** (Stage 2: see the schedule by
> team). Start with its blocking gate. Stop and hand me the drawing and its asks before you write any code.

> Read `docs/projects/active/SCHEDULING_END_TO_END_BUILD_PROMPT.md` and run **Session C** (Stage 3: Generate games asks
> the real questions). Its drawing is published and all ten asks are ruled: go to "Before the build starts", give me the
> summary, then build.

> Read `docs/projects/active/SCHEDULING_END_TO_END_BUILD_PROMPT.md` and run the **close of Session C** (Stage 3). The build
> is done on dev and not yet committed; mig 561 is applied to dev. Start at the first unticked line of Session C's Progress
> and follow its Close: `/simplify`, then `/review`, then `/dba` on mig 561, then `/marketing` on every new sentence
> (`GENERATE_WORDS` in `lib/league-game-generator.ts` and the two new Schedule health lines), then `/docs`. Run
> `npm run check:layout -- --only=` the Schedule tab and the Generate games window. Write my walk as a checkable artifact
> and its section in the QA ledger; move the board line and add Stage 3's record to the plan. The Schedule page has another
> session's staged lines: commit only ours, and ask me before committing.

> Read `docs/projects/active/SCHEDULING_END_TO_END_BUILD_PROMPT.md` and run **Session D** (Stage 4: practices you can
> see first). Start with its blocking gate. Stop and hand me the drawing and its asks before you write any code.

> Read `docs/projects/active/SCHEDULING_END_TO_END_BUILD_PROMPT.md` and run **Session E** (Stage 5: moving a game).
> Start with its blocking gate. Stop and hand me the drawing and its asks before you write any code.

> Read `docs/projects/active/SCHEDULING_END_TO_END_BUILD_PROMPT.md` and run the **build of Session E** (Stage 5: moving a
> game). Its drawing is published and all five asks are ruled: go to "Before the build starts", give me the summary,
> then build. Run `/dba` on the hand move's lock before writing the migration, and apply it to dev only when I say so.
> Follow its Close, and ask me before committing.

> Read `docs/projects/active/SCHEDULING_END_TO_END_BUILD_PROMPT.md` and run the **close of Session E** (Stage 5: moving a
> game). The build is done on dev and not committed; mig 570 is applied to dev; `/simplify` has run. Start at Session E's
> "Where the build stands" and the first unticked line of its Progress, and follow its Close: `/review` (if it changes
> mig 570, re-apply it to dev only when I say so), `/design` on the built phone form, `/marketing` on every sentence in
> `OPEN_TIMES_WORDS` and the `taken` refusal, then `/docs` (the game, places and limits, and rainout articles in
> `lib/help-content/house-league.tsx`). Add a layout screen for the game's form and run `npm run check:layout -- --only=`
> it (ask me before repairing a sign-in). Restart the dev server. Write my walk as a checkable artifact on the walk
> season's U10 (it needs a league admin login to meet the refusal; say what you use) and its section in the QA ledger; move
> the board line and add Stage 5's record to the plan, correcting its stale line references. Several shared files hold other
> sessions' lines: commit only ours, and ask me before committing.

