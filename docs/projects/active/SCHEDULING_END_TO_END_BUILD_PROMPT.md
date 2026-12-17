# Scheduling, end to end — build prompt, Stages 1 to 7

**Rulings:** the owner ruled all 17 asks "as recommended" on 2026-11-27, and then said to kick off Stages 1 and 2. That
was the go for those two stages. **Stage 3:** "yes, give me the stage 3 prompt" (2026-11-27) is the go for Session C,
which starts with its drawing and asks; nothing is built until they are ruled. **Stage 4:** "give me the stage 4 prompt"
(2026-11-28) is the go for Session D, on the same terms: its drawing and asks first. **Stage 5:** "yes, commit it, and
give me the Stage 5 prompt" (2026-11-29) is the go for Session E, on the same terms; its five asks were ruled the same
day, all A ("I agree with your recommendations, write up the build prompt"), which is the go to build them. **Stage 6:**
"commit, then give me the Stage 6 prompt" (2026-11-30) is the go for Session F, which starts with the storage review, the
drawing and its asks; its nine asks were ruled the same day, all A ("I agree with your recommendations, write up the
build prompt"), which is the go to build them. **Stage 7:** "get me the prompt for scheduling end to end stage 7"
(2026-12-03) is the go for Session G, on the same terms: its redrawn specimens and asks first; its ten asks were ruled the
same day, all A ("I agree with your recommendations, go ahead with the build prompt"), which is the go to build them.
**Stage 8:** only item 1 (rep families told, ruling 17) has started, as **Session H**: "run Stage 8, item 1" (2026-12-04) was the
go for its drawing and asks; its five asks were ruled all A the same day and "get me the build prompt" is the go to build
them. **A game length per division** is **Session I**, in its own file:
[SCHEDULING_STAGE8_GAME_LENGTH_BUILD_PROMPT.md](SCHEDULING_STAGE8_GAME_LENGTH_BUILD_PROMPT.md) (its twelve asks ruled all as
recommended 2026-12-06; "go ahead and get me the build prompt" is the go). The other two Stage 8 items (rep home games, a
Schedules permission) have no go.
**Plan of record:** [SCHEDULING_END_TO_END_PLAN.md](../archive/SCHEDULING_END_TO_END_PLAN.md). Read §2, §2.1, §2.2, §4, the stage you
are running in §5, and §6 before anything else. **PM brief:** [SCHEDULING_END_TO_END_PM_BRIEF.md](../archive/SCHEDULING_END_TO_END_PM_BRIEF.md).
**Drawings (binding as far as they go):** https://claude.ai/artifact/BJDG47ant8E6a2VLHkfa7G, source
`SCHEDULING_END_TO_END_WALK.html` beside this file. It is a large page: open only the screens your stage names (search the
source for `data-draw-show="b"` for Stage 1, and `data-bdraw-show="e"` and `data-bdraw-show="g"` for Stage 2).

Seven sessions, each in a fresh chat. **Session A is Stage 1. Session B is Stage 2. Session C is Stage 3. Session D is
Stage 4. Session E is Stage 5. Session F is Stage 6. Session G is Stage 7.** Each starts once the one before it is committed (A `ac93c5c91`, B
`342998282`, C `16708c640`, D `6f7c0ce3c`, E `6c52d54b3`): they work in the house league season's Schedule tab.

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
`docs/projects/archive/SCHEDULING_END_TO_END_PLAN.md`, and Stage 2's hunks only of `lib/help-content/house-league.tsx`,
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

## Session F — Stage 6: time of its own

Plan §5 Stage 6 (rulings 10, 11, 12), §3.2 (F12, F18), §2.1 (the narrowed amendment of 2026-10-27), §2.2 question 1, and
§6's row on real venues. Closes F12 and F18. Done when a league with a school field builds its season without the club's
schedule, and a league on a town permit still cannot take time the club has not given.

### What the person sees and does differently (as ruled and drawn so far)

A league admin opens House league's time, presses a door at its foot, **Add time of our own**, and gives a place, days,
slot length, hours and dates. A line counts the slots. The time joins as **Not given yet**, goes to a division like any
other, and Generate games and Practice time work from it: one way to build a schedule, not two. A place the club holds a
permit for answers with the permit's name and **Ask for time**. Adding one game or practice by hand follows the same
line. A club one person runs reaches the short form from the season.

### What the code does today (read 2026-11-30; a helper read widely, ✓ = opened by the session that wrote this)

`SEASON` = the season's pages under `app/[orgSlug]/admin/house-league/seasons/[seasonId]`; `HLAPI` = the routes under
`app/api/admin/house-league/seasons/[seasonId]`.

**Where time comes from**
- ✓ Only the club's schedule. "Give it to house league" (`app/api/admin/schedules/route.ts:129-160`) saves a schedule
  and sends it final in one step. It needs a name (`:103`). ⚠ A slot another booking holds is **left out without a word**
  (`:137`).
- ✓ A typed place is impossible: every row of hours needs a venue from the library (`lib/club-schedule-server.ts:1515`).
  A row needs **no** permit (`:1526-1529`).
- Lead: a draft gives nothing; a live, future, final slot is given (`lib/league-time-server.ts:51-56`); "Not given yet"
  is a slot with no use row (`:174-178`); time not yet divided counts for **every season whose dates hold it** (`:75-76`).

**The permit test**
- ✓ `permitAnswer` (`lib/permit-time.ts:217-281`) answers `none`, `inside` or `outside` for one booking. `outside` is a
  venue the club holds, at another weekday, hour or facility, on a date off, or after the permits ended. Only later permits
  read `none`. Parts of a field are ignored: a permit holds whole fields.
- Lead: nothing refuses on this answer today. `lib/permit-lookup.ts:272-291` has forms that swallow a failed read: a
  refusal must not use them. No helper answers for a repeating block (`placesHeld`, `permit-time.ts:139`, expands one).

**Who may do what**
- ✓ `lib/house-league-access.ts:118-123`: `placeAnywhere` = a runner on a plan without the club's scheduler, or an owner
  or admin; `askForTime` = a runner with the scheduler who is not a builder; `giveTime` = an owner or admin with it.
- ✓ ⚠ **A league admin can add a permit** (`lib/venue-library.ts:28-32`, `app/api/admin/org/permits/route.ts:191`), so
  the permit test can be changed by the person it limits. Lead: the same for editing or removing one, and for adding a
  second venue with the same name.

**Placing by hand**
- ✓ A league admin's game on a scheduler plan must be on the division's game time; a typed place and a game with no date
  are refused, including where the club holds no permit (`lib/league-game-place.ts:41-48`).
- ✓ The live line under Where asks with `placeAnywhere: true` (`HLAPI/venue-check/route.ts:120`), so it never states that
  refusal. Stage 5's list opens when the save is refused: Stage 6 changes when that happens.
- ✓ A practice has no placing rule: only a booking clash on a picked field blocks it (`HLAPI/practices/route.ts`).
- ✓ A practice made from a club slot is locked: "Only the club can move or remove this practice"
  (`HLAPI/practices/[practiceId]/route.ts:43-44`).

**What assumes the club gave the time** (the reads themselves need no permit; lead: House league's time, Generate games,
Practice time, the open times list and the Overview summary would pick a no-permit schedule up unchanged)
- ✓ The window's words: "Given by the club in …", "Only an owner or an admin changes how much time house league has.",
  "Give it some from one of the club's permits" (`lib/league-time.ts:603-623`).
- ✓ ⚠ **Ask for time is refused once the season has any time** (`lib/league-time-handoff-server.ts:224`). The drawn
  refusal offers Ask for time to a season that may already have some. Lead: the ask names no place or time.
- ✓ The practice lock above. Lead: a final send rings the time-given bell and clears the ask
  (`lib/club-schedule-send.ts:1223-1224`).

**Ruling 12 is partly shipped**
- ✓ An owner's "Give house league time" opens New schedule with House league ticked, on the Schedules page
  (`lib/league-time-handoff.ts:149-158`; the Overview's notice in `SEASON/page.tsx`, a computer only). Open it before you
  say what is left to build. The plan's F12 line is older than this.

**Other work in the same files (at writing)**
- `SEASON/page.tsx`, `lib/help-content/house-league.tsx` and `lib/help-content/org.tsx` hold other sessions' uncommitted
  lines. The club schedules' give and take (`SCHEDULE_FIELDS_SAME_TIME_TRADES_PLAN.md`, its Stage 5) is in build and
  touches the scheduler's words and help. Take the next free migration number when you write one.

### Blocking gate

1. **`/dba` first: where own time is stored.** The plan recommends a club schedule that house league owns, final when it
   is added, with no permit. Argue it against the readers, the practice lock, the bell, the ask, the every-season rule and
   the write it needs (inferred: a house-league route, since the schedules route is owner and admin only). The standing
   rule is one model of time (`CLUB_PERMITS_AND_SCHEDULER_PLAN.md` line 219).
2. **Publish the Stage 6 drawing**, through `/design`, and get its asks ruled. The starting points are the second window
   of screen G on the walk page (`data-bdraw-show="g"`, "Add time of our own", note g2) and step one of
   `data-draw-show="a"` for ruling 12 (its checklist is Stage 7's, not yours). Draw from the shipped House league's time
   window, each specimen beside what ships today:
   - The door, the form, the slot count, the added time in the list as Not given yet.
   - Slots another booking already holds: how many are left out, and which.
   - A place the club holds a permit for, for a league admin and for an owner, with Ask for time on a season that has time.
   - A venue not in the library yet.
   - Changing or removing time already added, with and without games on it.
   - One game and one practice added by hand, allowed and refused.
   - The one-person club, from the season.
   - A plan without the club's scheduler, if it can open any of this.
   - A 390px phone. Tell the owner to open the page on their phone.
3. **Say where the drawing and the code disagree.** The drawn form has no name (the code requires one), no separate
   facility, no changeover and no dates off. "Checked against every other booking" does not say what happens to a held
   slot. The drawn sentence "It comes from one of the club's permits" stops being true.
4. **Asks to bring.** Settle what the code or an earlier ruling already settles, and say that you did. Bring the rest as
   owner calls, each with a recommendation argued on the drawing. Candidates:
   - **What "a permitted place" is.** Ruling 10 says place ("On a permitted place they use only the time the club gave");
     the plan's bullet says place **and time** inside a permit. Venue, facility, weekday and hour, ended permits, dates
     off; and whether a repeating block is refused whole or loses dates.
   - **Plan §2.2 question 1:** time typed into a club schedule without a permit, not given to house league.
   - Whether a league admin can change or remove their own time, and move a practice on it.
   - A league admin adding or changing permits, or a second venue of the same name.
   - A typed place on a single game or practice, which no permit test can match.
   - A practice on permitted ground: any house league time or only the division's practice time, and what happens to
     practices and series that already exist.
   - A permit added or widened later over time already added.
   - Whether the time belongs to one season or to every season in its dates, as club time does today.
   - Whether the club sees it in Schedules, who is told, and what happens to Ask for time.
   - An owner or admin using "Add time of our own" on permitted ground.
5. **Do not re-ask rulings 10, 11 or 12.** Never revive the old "when and where" generator (ruling 11).
6. **Give the owner a plain-language summary**, then stop. No code until the asks are ruled.

### Before the build starts

**The gate above is closed.** The storage is settled (`/dba` Finding #62, below and in the review log). The drawing is
published (https://claude.ai/artifact/KSpdVGo2yvorHoCa3XsnjU, source `SCHEDULING_STAGE6_DRAWINGS.html` beside this file)
and binding. Its nine asks were ruled on 2026-11-30, all A: read S6·1 to S6·9 in the plan, §5 Stage 6, before anything
below. Do not re-ask them, rulings 10 to 12, or what the drawing settled without asking (its tab 9's first box). The
drawing's "About these drawings" lists which shipped control each part is drawn from: build from those. Walk §598
(Stage 5) passed 35 of 35, so nothing earlier is owed first. Give the owner the plain-language summary, updated for the
rulings, before writing code. **The build is large: split it at the numbered steps below if the context runs deep**, and
record where it stands in Progress before handing on.

**Leads to open before building on them (2026-11-30; ✓ = opened by the session that wrote this):**
- ✓ **The permits route has one write handler** (`app/api/admin/org/permits/route.ts:186` POST, gated `:191` on
  `canSaveVenueLibrary`, which passes a league admin, `lib/venue-library.ts:28-32`). Every permit write (add, change,
  renew, delete, the budget line) goes through it: read its actions before choosing where S6·5's gate sits. The permit's
  document route (`permits/document`) is a second door.
- ✓ **The Venue library refuses two FACILITIES of one name, not two venues** (`app/api/admin/org/venues/route.ts:234-235`).
  S6·5's same-name rule is new. Count existing duplicates on dev and production (counts only, never rows) before deciding
  between a route check and a unique index.
- ✓ **A practice takes a typed place today** (`HLAPI/practices/route.ts:112`, `locationText`). S6·4b refuses it for a
  league admin; the edit path (`practices/[practiceId]`) too.
- ✓ **Three doors read the give-time address** (`giveTimeHref`): the season Overview's callout (`SEASON/page.tsx:310`) and
  the Schedule page's two House league's time mounts (`schedule/page.tsx:1120`, `:1426`, passed as `schedulesHref`).
  S6·9 changes what they open; the Schedules page's own `?new=1&league=1` stays for New schedule.
- Lead: **what the final send does for house league** (`lib/club-schedule-send.ts:1213-1245`: `tellHouseLeague`,
  `tellTimeGiven`, the send log's `heldHouseLeagueSlotIds`). A season's own schedule skips the bell and the ask (S6·6);
  an owner's permit time (S6·9) is the club's and keeps both.
- Lead: **how the club's Send the changes removes a slot that house league has used** (games keep their date and lose the
  link? practices removed?). S6·3 reuses that, not a second removal path.
- Lead: **how a hand practice could be matched to the division's practice time** (S6·4a). Games match by
  `gameSlotsAt` (`lib/league-season-calendar.ts`); find or add the practice twin. A hand practice is CHECKED against the
  time, never linked to a slot (a link would bring back the club's lock).
- Lead: **every season delete path**, for the FK's ON DELETE (Finding #62: never SET NULL).
- Lead: **which UAT or walk login is a league admin.** Stage 5's walk needed one (its record says what it used).

### What to build

1. **The migration (S6·2, Finding #62).** `club_schedules.league_season_id` with its index, same-org trigger, the CHECKs
   (not a part, never `in_review`) and the ON DELETE the season paths allow. `/dba` reviews the written SQL; apply to dev
   only at the owner's word. Data dictionary, snapshots and a production step in `MANUAL_PROD_STEPS.json`, same unit.
2. **The one definition learns the season.** `liveHouseLeagueSlots` and every function built on it take the season where
   they know it (`houseLeagueSlotRows`, `houseLeagueSlotCount`, `seasonTimeFacts`, `seasonGameSlots`, and through them
   Generate games, Practice time, the open times list and the Overview summary): a season's own schedule counts only for
   that season. Readers with no season (the club calendar, the clash pool, the builder, Find the time) keep reading every
   final schedule, which is what holds the school field against double booking. One test pins it both ways.
3. **The permit test (S6·1), one pure tested function** beside `permitAnswer` in `lib/permit-time.ts`: for a venue and a
   set of dates, the permit (name, last day) that holds the venue on any of them, any weekday, hour or facility, dates off
   included; ended and later permits do not count. A server read that throws on failure (never the swallowing forms in
   `lib/permit-lookup.ts:272-291`). The form, the hand placing and the venue-check line all ask it.
4. **The write: a new house-league route** (add, change, remove), gated on `run`, the scheduler plan and a live season,
   never `resolveScheduler`. It takes Venue, Facilities, Days, From, Until, Each slot, First day, Last day; builds the
   slots the way "give it all to house league" does (`app/api/admin/schedules/route.ts:129-160`, ✓); answers a preview
   for the form's live line (the count, and every slot left out with what holds it); and saves and finalizes through the
   one send path. A league admin on a permitted place is refused with the permit's name. An owner or an admin
   (`giveTime`) on a permitted place gives the CLUB's time from the permit (no season mark, the permit recorded on the
   rows, the bell rings as today); anywhere else, their time is the season's own like anyone's. The name is made from the
   place and the season. Change and remove follow S6·3 through the club's own change path, with the question's counts
   from the server.
5. **House league's time (the drawing's tabs 1, 2, 3, 5, 8).** The door at the body's foot (RecordAction: "Add time of
   our own" for whoever runs the season; "Give house league time" for an owner or an admin, which replaces the window's
   "Give house league more time" door to Schedules, S6·9). The form as a new level, on New schedule's row controls (the
   Venue picker with "＋ Add a venue" and the library's `AddVenueWindow` raised over it, as `PermitWindows.tsx:1260-1263`
   does), the count line, the amber held-slots box, the permit answer with `AskForTime`, the owner's olive note. The
   season's own section: "Your own time at {place}", the place's name the door to change it. The foot sentence. The
   empty state gains the door. The read carries which sources are the season's own.
6. **The practice lock (S6·3):** a practice on the season's own time is not `from_club`; it moves and is removed like one
   placed by hand. The club's time keeps "Only the club can move or remove this practice."
7. **Placing by hand (ruling 10, S6·4).** `placeGame` (`lib/league-game-place.ts:48`, ✓): a league admin off the
   division's game time is free where the permit test answers none, refused by the permit's name where it answers a
   permit, and refused for a typed place. Practices, added and edited: a league admin on a permitted place must be on the
   division's practice time (checked, never linked); a typed place is refused; existing practices are never re-checked.
   The venue-check line (`HLAPI/venue-check/route.ts:120`, ✓ asks `placeAnywhere: true` today) asks with the real answer,
   so the amber line says it before the press; the red refusal after it is the save's, and Stage 5's list opens with it.
8. **Permits and venues (S6·5).** Permit writes (every action, and the document upload) for an owner or an admin only, on
   the server and in the Permits screens (a league admin reads; no Add permit, pencil, Renew or Delete). Venues: a second
   venue with the same name is refused, on add and on rename.
9. **Ask for time (S6·6).** `askForTime` (`lib/league-time-handoff-server.ts:224`) drops its `given` refusal and keeps the
   week. Adding own time rings nothing and clears no ask. The Schedules list marks a season's own schedule as house
   league's own (and names the season).
10. **From the season (ruling 12, S6·9).** The Overview callout's owner button, "Give this season time", opens the
    season's House league's time on the form, on a phone too (the phone sentence goes for this door). The league admin's
    callout is unchanged.
11. **The words (`/marketing`) and the help (`/docs`).** Every sentence on the drawing is a placeholder: the door names,
    the form's hint, the count, the held-slots box, the permit answer, the owner's note, the section line, the foot
    sentence, the question, the hand-placing lines, the callout, the Schedules mark, the permit and venue refusals. Help:
    `lib/help-content/house-league.tsx` ("House league's time", "Generate a house league schedule", places and limits)
    and `lib/help-content/org.tsx` (permits: who manages them; the Venue library's same-name rule). Both files hold other
    sessions' uncommitted lines: commit only ours.

### Tests and checks

- Units: the permit test (a venue with a permit on another weekday, hour or facility is refused; a date off is refused;
  after an ended permit and before a later one is free; a venue never permitted is free); the slot count (Saturdays
  Jun 5 to Aug 28, 9:00 a.m. to 12:00 p.m., 60 minutes = 39; Tuesdays Jun 1 to Aug 31 = 14); held slots left out and
  listed; a season's own time unseen by another season and the club's time unchanged; the practice lock lifted only on
  own time; `placeGame` and the practice placing for a league admin and an owner (free, permit, typed); permit writes
  refused for a league admin; a second venue of one name refused; an ask on a season with time; the bell and the ask
  untouched by own time.
- A SQL fixture for the migration (the trigger, the CHECKs, the ON DELETE), as Stage 5's.
- Guard tests that pin these files (find them by grepping `tests/unit` for the paths you change; Stage 5's list is a
  start: `house-league-game-window-guard`, `club-stage6a-guard`, `club-stage13c-b-guard`).
- `npm run verify:changed`; `npm run typecheck` (shared modules change); `npm run check:dictionary` with the migration.
- Layout check on House league's time with the form open, at three widths (`--only=`; add the screen if none opens it;
  ask before repairing a sign-in).
- Walk data: a school venue with no permit, a permit with a day the club has not given, a rep booking on the school field
  for the held-slots box, and a league admin login. Restart the dev server before the owner's browser pass.

### Not in this session

The steps on the Schedule tab and the club's setup page (Stage 7). A game length for a division, rep home games, a
Schedules permission and telling rep families (Stage 8). The tournament and rep game forms. Changing what Stage 5 lists.

### Close (after the build, which the rulings open)

`/simplify`, then `/review`, then `/dba` on any migration, `/design` on the phone form, `/marketing`, `/docs`. Write the
owner's walk as a checkable artifact and add its section to the QA ledger. Move the board line and add Stage 6's record
to the plan. Ask before committing, and before applying anything to a database.

### The storage review (`/dba`, 2026-11-30; accepted with the rulings, Finding #62 in the review log)

**Recommended: the plan's club schedule, plus one column.** Own time is a `club_schedules` row, final when added, with no
permit (`org_time_blocks.permit_id` and `from_permit_id` both null, the "typed by hand" shape the CHECK
`org_time_blocks_one_owner` already allows), its slots held by `club_schedule_slot_programs` = `house_league`. Every reader
keeps working with no change: `liveHouseLeagueSlots` (`lib/league-time-server.ts:51-56`, ✓) reads final + house league +
future, with no permit test; the club's builder and Find the time count its final slots as taken
(`lib/club-schedule-server.ts:584-601`, ✓); rep coaches never see it (`lib/club-schedule-coach.ts:163-169`, lead).
**The one column:** `club_schedules.league_season_id uuid null`, FK → `league_seasons(id)`, same-org trigger (the
`club_schedules_part_check` pattern), partial index where not null. Null = the club's time, as today. Set = the season's
own. Without it nothing can tell own time from club time, and four things go wrong: the window's "Given by the club in"
(`lib/league-time.ts:605`), the practice lock (`HLAPI/practices/[practiceId]/route.ts:43-45`, ✓, any slot-linked practice
is 409 `from_club`), the time-given bell and the ask clearing on the final send (`lib/club-schedule-send.ts:1218-1224`,
lead), and the every-season rule (`houseLeagueSlotCount`, `league-time-server.ts:75-90`, ✓). The one definition gains the
season: `.or(league_season_id is null, = season)`. **Rejected:** a separate league-time table (a second model of time:
the clash pool, the builder and Find the time would stop seeing the field; standing rule
`CLUB_PERMITS_AND_SCHEDULER_PLAN.md` line 219). **Write path:** a new `HLAPI` route gated on `run` and the scheduler plan,
never `resolveScheduler` (owner/admin only, `club-schedule-server.ts:132-147`); it reuses `readTimeBody` /
`buildEngineInput` / `saveScheduleStep` and finalizes through the one send path with the bell and the ask skipped for a
season's own schedule; the permit refusal reads permits with a read that throws (never `lib/permit-lookup.ts:272-291`'s
swallowing forms). The name is made (place · season); check `club_schedules` name uniqueness at the build. **Open for the
migration review:** ON DELETE for the season FK (never SET NULL, which would turn own time into club time). Next free
migration at writing: 575.

### Progress (tick as you go)

- [x] Plan, both screens and today's windows read; every lead built on opened
- [x] `/dba` on where own time is stored (above)
- [x] Stage 6 drawing published, through `/design` — https://claude.ai/artifact/KSpdVGo2yvorHoCa3XsnjU (round 2, after
  `/design`), source `SCHEDULING_STAGE6_DRAWINGS.html`. Nine asks; settled on the page and not asked: the storage, no
  plan carries house league without the scheduler, the name/facilities/changeover/dates off, a venue not in the library
  (the shipped Venue picker + raised Add venue, S1·2), and the reading of ruling 12's "short form" as this form.
- [x] Asks ruled (owner 2026-11-30, "I agree with your recommendations, write up the build prompt": S6·1 to S6·9 all A,
  recorded in plan §5 Stage 6; the go to build)
- [x] Summary to the owner (2026-11-30)
- [x] Summary to the owner, updated for the rulings, before code (2026-11-30)
- [x] 1 The migration — mig 575 written, `/dba` "apply-ready" (Finding #62's migration review: ON DELETE **CASCADE**, from the
  delete paths; RESTRICT would break the preview club's clear), **applied to dev 2026-11-30 at the owner's word**;
  `tests/sql/season-own-time-fixture.sql` 10/10 on dev; dictionary, snapshots and `MANUAL_PROD_STEPS.json` done
- [x] 2 The one definition learns the season · [x] 3 The permit test
- [x] 4 The write route (+ mig 577, `/dba` Finding #63, applied to dev 2026-11-30, fixture 13/13) · [x] 5 House league's time · [x] 6 The practice lock
- [x] 7 Placing by hand · [x] 8 Permits and venues · [x] 9 Ask for time, the Schedules mark and S6·10 (read-only in
  Schedules, ruled 2026-11-30) · [x] 10 From the season
- [x] Checks (fifth session: typecheck clean; `verify:changed` 20,637 tests, the one failure the seed script's
  `club-schedule-parts-guard` from Stage 3; lint clean on our hunks; layout `admin-hl-time` + `admin-hl-time-own` (new screens)
  clean at 361/768/1440 after the source links and the place button got the 44px floor at ≤768) · [x] `/simplify` (2026-11-30, fourth session; four reviewers, Stage 6 hunks only. **Fixed:** the dead
  `giveTimeHref` / `giveHouseLeagueTimeHref` and the season + time reads' `door` (`readTimeAskDoor`, two queries a load for an
  owner) removed, the `door` type fields and `canHouseLeague` imports with them; a route **census** in `league-own-time.test.ts`
  (every write route under `app/api/admin/schedules/**` calls `seasonOwnRefusal` or is listed with its reason — New schedule,
  Find the time); the form's preview aborts a superseded request and waits 500 ms; `readOwnTimeForm` uses `isClock`,
  `isCalendarDate` (2026-02-31 now refused) and `SETTINGS_LIMITS.slotMinutes`; `refusal` exported from `club-schedule-server`
  and reused; the removal's quadratic split is one pass. **Skipped, recorded:** `plan()`'s second `buildEngineInput` on the
  owner's permit path and the removal's made-up form (a `plan()` restructure); `'preview-remove'` as its own action; the
  form's `preview`/`previewFor` pair; one mapper for own time's stored row (3 hand mappings); the "Each slot" list differing
  from New schedule's; `KIND_WORD`; `timeHandoffFor` returning the empty handoff itself; the venue-check's repeated permit /
  team / division reads (pre-existing shape, one more read added). **⚠ For `/review`:** a coach's practice read still says
  "From {schedule}" by a bare `club_schedule_slot_id` test (`lib/house-league-coach.ts:461`), so a practice on own time — which
  the admin can now move — may read as the club's to a coach.) · [x] `/review` (2026-11-30, fifth session; high-risk tier, four lenses, see "Where the build
  stands" below) · [x] S6·11 + S6·12 built, tested, words, help, re-reviewed (sixth session, below) · [x] `/design` on the
  built form and phone (sixth session, below) · [x] `/marketing` (2026-11-30,
  fourth session; owner "accept all": the door is **"Add your own time"** — "your own time" in House league's time, "house
  league's own time" in Schedules; five shipped neighbours that said only the club gives time corrected: `SF.timeNotDivided`,
  `SF.empty`, `LEAGUE_TIME_WORDS.foot` / `noneGivenLeagueAdmin`, `noneLeftLeagueAdmin`; `notSent` now "wasn't added" (the
  draft is deleted first). **Widened at the owner's word ("fix both now"):** Generate games' nothing-to-give door opens the
  season's form for everyone who runs the season (owner/admin "Give house league (more) time", league admin "Add your own
  time"), on a phone too, and Generate reopens on close; `schedulesHref` gone from `GenerateGamesWindow`, the two
  "…then come back here" hints reworded. `giveTimeHref` and the season reads' `door` now have no product caller —
  `/simplify` to judge.) · [x] `/docs` (2026-11-30, fourth session: `house-league.tsx` — permissions lines, "No club time
  yet", Generate games' warning + `faq-house-league-cant-generate`, the placing limit, House league's time's section with
  new subtopics `house-league-time-t-none` (split from `t-given`), `-t-own`, `-t-own-permit`, `-t-own-change`, the practice
  lock line; `org.tsx` — `permits-t-who` + `faq-permits-team-groups` (id kept), the Venue library's same-name rule, the
  Schedules house-league doors + the own-time mark, new `club-schedules-t-house-league-doors`. No anchor renamed. Help-shots
  unaffected. ⚠ Both files hold other sessions' lines: stage ours by hunk.)
- [x] Walk written and in the ledger (§604, https://claude.ai/artifact/5LqfaHDA77wgB3skWhtfeq, source
  `SCHEDULING_END_TO_END_STAGE6_WALK.html`; data `.probe/own-time-walk/setup.mjs`, DEV only, run at the owner's word) ·
  [x] Board line and plan record (2026-11-30) · [x] Owner's walk (§604 PASSED 50/50, 2026-12-01) · [x] Owner's word to
  commit (`d51715541`, 2026-11-30)

### Where the build stands (2026-11-30, the SIXTH build session; Stage 6 committed at the owner's word)

**Read this first.** S6·11 and S6·12 are BUILT, `/design` is DONE, the walk is published and in the ledger (§604), the board
line and the plan record are written. **Committed 2026-11-30 at the owner's word** (git log: "Scheduling end to end Stage 6");
the walk's data was set up on dev the same day (`.probe/own-time-walk/setup.mjs`; `--teardown` after the walk). That commit
also ADOPTED, at the owner's word, an unrecorded 2026-11-27 Overview change our button sat inside: the two "no time" lines
are the kit's notice cards, and Schedules moves under the figures from the first published division (S2·8 as amended).
The walk (§604) PASSED 50/50 on 2026-12-01. Also fixed while checking the walk: adding a practice that a placing rule
refuses titled its message "That diamond is already booked" (the add path; the edit path was already right) — now only a
codeless 409 is a clash.
- **S6·11:** `onPracticeTime` (`lib/league-season-calendar.ts`) merges the division's practice slots on one venue + facility
  into stretches (touching or overlapping slots join; any gap, a changeover included, breaks one) and accepts a practice
  inside one stretch. Games unchanged. The refusal's words already say "on U12's practice time": unchanged.
  `tests/unit/practice-time-stretch.test.ts` (8).
- **S6·12:** the ONE finish path is the season PATCH `active → completed` (helper census, opened: route `ALLOWED_TRANSITIONS`;
  nothing finishes a season by date; `archived` is legacy). `endOwnTimeForFinish` (end of `lib/league-own-time-server.ts`)
  runs `removeOwnTime` — preview, then remove — for each of the season's own final schedules BEFORE `updateLeagueSeason`
  (a finished season's give-back is refused, `season_closed`); never throws; logs; returns the places not ended →
  `ownTimeNotEnded` in the PATCH answer → the Complete window states "{season} is complete", the amber `finishNotEnded`,
  and one Done. A time another request already ended is never said as not ended (`endedAlready`). The GET adds
  `ownTimeEnds` (Overview, active season, `changeStatus`) → one "What changes" bullet (`finishEnds`). Route `maxDuration`
  120. **Fixed on the way (pre-existing, made worse):** `updateLeagueSeason` (`lib/db.ts`) ignored its write error, so a
  failed Complete answered "done" — it now throws. Words through `/marketing` (finishEnds and Done kept; finishNotEnded
  says "your" and names Remove this time); the two after-finish titles are `/design`'s, said plainly. Help: the placing
  limit (back-to-back slots), "Change or remove your own time" (completing ends it; Reopen doesn't bring it back), and
  "Closing out a season".
- **Re-review (S6·11/12 hunks only, high-risk tier, four lenses):** no Critical/High. Fixed: the double-Complete false
  "couldn't be ended"; the silent status write; `maxDuration`; a place with no name ("at  ends"); the after-finish window
  still showing the question's body; the parts guard's new line (`parts-ok:` — own time never has a part). **Recorded, not
  fixed:** the end runs before the status write, so a failed write leaves the season running without the time (accepted
  at the summary); the status write is not conditional on `active` (a Reopen racing a slow Complete); a save-then-send
  failure inside Remove leaves the time clipped but unsent on a season that then locks (Reopen → Remove recovers it);
  `ownTimeFinishing` reads each own schedule on every Overview load of an active season (one or two schedules in
  practice); parts of a field are ignored by the practice check (house league never splits a field).
- **`/design` (built form + phone; `check:layout` `admin-hl-time` / `admin-hl-time-own` at 361/390/1440 clean, but it renders
  only the blank Add form — the walk covers held, refused, change and phone-permit states):** fixed — refusals in the foot's
  reason slot (`DialogReason`), not the top of a scrolling body; the change form's foot counts changes ("1 change" /
  "Nothing is saved yet.", drawing tab 5); the registrar's place name is plain bold, not a fake link; the owner's permit
  note is the kit's neutral notice (no second olive); notes on two lines; the count line in the secondary ink; hint spacing;
  `ck.select`; the Complete window states after the finish. **Not done:** the drawing's olive ring on a changed field (the
  shared pickers take no class; owner call if wanted); Ask for time full width on a phone (the shipped Stage 13d phone
  behaviour, kept).
- **Files this sixth session touched (add to the commit list):** `lib/league-season-calendar.ts`, `lib/db.ts` (ONE hunk, the
  status write; the file holds another session's lines), `lib/house-league-status-words.ts`, `SeasonStatusWindow.tsx`,
  `tests/unit/practice-time-stretch.test.ts` (new), `tests/unit/house-league-season-page.test.ts`, plus edits to files already
  listed (the season route and page, `lib/league-own-time*.ts`, `OwnTimeLevel.tsx`, `HouseLeagueTimeWindow.tsx`,
  `LeagueTime.module.css`, `league-own-time.test.ts`, `house-league.tsx`).

### Where the build stood (2026-11-30, end of the FIFTH build session)

**Read this first (then).** `/review` is DONE (four lenses: correctness, security, data, regression; no Critical or High).
**Fixed:** a send that throws after the add's save now takes the draft away; change and remove require the version they
read, and re-read it just before the give-back (`stillAt`: the give-back cannot be undone, so a stale write gives nothing
back; the window is narrowed to the give-back itself, not closed — a database function doing both would close it); an add
starting today leaves out slots already begun; a practice's pencil re-checks only the practices whose time or place changed
(a notes-only edit of an older practice is never refused, S6·4b); the placing test reads the TEAM's division first (add and
edit); the admin's practice window says "· your own time" for own time, never "· the club's schedule" (`fromOwnValue`,
words to `/marketing`); one season's page no longer opens another season's own time by address (`readLeagueClubSchedule`);
a season's own time no longer stops the one-permit pre-fill (`readTimeAskDoor` + the Schedules page); a league admin on an
empty Permits page with no venue gets the plain card, never "come back for the permit"; a bare `?add=1` arms nothing; the
form never stays busy if the re-read after a save fails; `MANUAL_PROD_STEPS.json`'s 575/577 notes say what is applied.
**Refuted or settled:** events cannot take own time (mig 562 refuses a held slot); a game with no place was refused before
Stage 6 too; the held box naming a rep practice is the ruled drawing's own specimen; an owner's change onto a permit is
refused by the build's settled rule; the coach's practice line names the place and season, never "the club's".
**Ruled at hand-off (owner 2026-11-30, both as recommended; plan §5 Stage 6, S6·11 and S6·12), NOT YET BUILT:**
(S6·11) a league admin's practice on a permitted place may span back-to-back practice slots of its division on one field,
inside one unbroken stretch — today `onPracticeTime` (`lib/league-season-calendar.ts`) asks for ONE slot; (S6·12) finishing a
season ends its own time from tomorrow through the same path as Remove (`removeOwnTime`'s give-back then take-off) — find
every path that finishes a season (status → finished/archived, and any early finish) before choosing where it hooks; a failed
end must not block finishing the season, and must be seen (logged, and named to the person if the screen can say it).
**Advisory, recorded:** the give-back-then-save gap above; a draft season's own time goes with the draft when it is deleted
(Finding #62's CASCADE, no warning on the delete); the owner's club time from a permit is stamped with the permit without
clipping to its dates (as the club's New schedule); the 575 trigger's part rule is INSERT-only (the app never updates a part
link); `readClubPlaces` admits an archived venue by id. **Next:** build S6·11 and S6·12 (with tests and their help lines,
words through `/marketing`, a re-review of those hunks only), then `/design` on the built form and phone, then the walk +
ledger, the board line + plan record, the owner's word to commit. Restart the dev server before the owner's browser pass.
**Files this fifth session touched (add to the commit list):** `scripts/layout-screens.mjs`, `LeagueTime.module.css`,
`lib/league-club-schedule-server.ts`, `lib/league-practice-time.ts`, `PracticeWindow.tsx`, `app/[orgSlug]/admin/permits/page.tsx`,
`tests/unit/permit-stage1.test.ts`, plus edits to files already listed.

### Where the build stood (2026-11-30, end of the FOURTH build session)

**Read this first.** Item 5 (words, help) and `/simplify` are DONE — see Progress for each. **Next: `/review`**, then the rest
of the Close in order: `/design` on the built form and phone, the layout check, the walk + ledger, the board line + plan
record, the owner's word to commit. Unit tests of every touched file pass (223; the one failure is the seed script's
`club-schedule-parts-guard`, from before this stage); typecheck clean; lint 0 errors. **Files this fourth session touched
(add to the commit list):** `lib/league-time.ts`, `lib/league-game-generator.ts`, `lib/house-league-start-from.ts`,
`lib/league-time-handoff.ts`, `components/admin/kit/club/league/schedule/GenerateGamesWindow.tsx`,
`app/api/admin/house-league/seasons/[seasonId]/route.ts` and `…/time/route.ts`, `tests/unit/club-scheduler-screens-guard`,
`house-league-start-from`, `schedules-s1-group-s-guard`, `league-own-time` tests, both help files, plus the files already
listed. Restart the dev server before the owner's browser pass.

### Where the build stood (2026-11-30, end of the THIRD build session)

**Read this first (then).** Items 1 to 4 of the second session's "Left" list below are DONE (each struck through, with what was
done). Mig 577 is applied to dev (Finding #63; fixture 13/13). **What is left is item 5 and the Close:** the words
(`/marketing`: `OWN_TIME_WORDS` incl. the three Schedules lines, `PLACING_WORDS`, `VENUE_NAME_WORDS`, the Overview's two `SF`
lines), the help (`/docs`: House league's time, own time, placing limits; permits are an owner's or an admin's; the Venue
library's same-name rule; a season's own time reads in Schedules and changes in House league's time), then Session F's
Close in order (`/simplify`, `/review`, `/design` on the built form and phone, layout check, walk + ledger, board line + plan
record, the owner's word to commit). `npm test`'s `club-schedule-parts-guard` "no reader … leaves a part" failure is the
seed script's, from before this stage (not ours). Snapshots were refreshed by the apply hook (commit them with ours).
**Committing:** our files only, by explicit pathspec; the prompt's own list of files touched across the three sessions is
in the records below plus this session's: `supabase/migrations/577_…`, `tests/sql/season-own-time-fixture.sql`,
`tests/unit/league-own-time.test.ts`, `lib/club-schedule-server.ts`, `lib/league-own-time.ts`, the five
`app/api/admin/schedules/**` routes, both Schedules pages, `HouseLeagueTimeWindow.tsx`, the two re-pinned guards,
`DATA_DICTIONARY.md`, `DB_ARCHITECTURE_REVIEW.md`, the plan and this prompt.

### Where the build stood (2026-11-30, end of the SECOND build session)

**The first session's record follows this one.** Steps 4, 5 and 10 are built on dev, typecheck clean (the only
errors left are other sessions' files: `events/[eventId]/give` + `trade` routes, `club-photos-sweep.test.ts`), lint clean on
our files, and `tests/unit/league-own-time.test.ts` (new) plus the re-pinned guards pass (112/112 in the four files run).
- **Mig 577: applied to dev 2026-11-30 (third session, Finding #63); what follows is as it stood then.** It was written, not
  applied, and needed `/dba` on the text, then the
  owner's word for dev.** Found at the build: mig 575's trigger refuses the season mark on an UPDATE, and `club_schedule_save`
  never wrote it on the insert, so own time could not be saved. 577 is 544's save exactly plus `league_season_id` from
  `p_data.leagueSeasonId` on the insert. Its `MANUAL_PROD_STEPS.json` entry is in (after 575). **Until it is applied, "Add time
  of our own" refuses** (`addOwnTime` checks the mark landed and deletes the draft otherwise — without that check the time
  would have been saved as the CLUB's). The SQL fixture (`tests/sql/season-own-time-fixture.sql`) gains a case for it then.
  576 is another session's (photos).
- **4, the write route:** `app/api/admin/house-league/seasons/[seasonId]/time/own/route.ts` (POST `action` = `preview` | `add` |
  `change` | `remove`; `preview` + `remove: true` for the removal's question), gated `run` + `clubSchedulerOn`, never
  `resolveScheduler`. Rules in `lib/league-own-time-server.ts`; form, answers and words in `lib/league-own-time.ts`
  (`OWN_TIME_WORDS`, placeholders). Settled at the build, not asked: held slots are left out AND not saved (only house league's
  slots go to the save); a change takes effect from TOMORROW (`keepingFor` with tomorrow as "today", so nothing that already
  started is given back or moved); a removal with nothing from today back DELETES the schedule row, else it ends the time today;
  First day before today, or days outside the season's dates, are refused in words; on a change only NEW days are asked the
  permit test (S6·7), and a change onto a permitted date is refused for everyone (an owner gives the club's time by an ADD);
  the name is "{venue} · {season}". The send runs as a scheduler with no money and no rep teams (`schedulerOf`).
- **5, the window:** `components/admin/kit/club/league/time/OwnTimeLevel.tsx` (new; a hook drawn inside the one KitDialog) +
  `HouseLeagueTimeWindow.tsx`: the level `own`, the door at the body's foot (RecordAction, "Add time of our own" / "Give house
  league time"), "Your own time at {place}" with the place the door to change it, the foot sentence, the empty state's door;
  `schedulesHref` is GONE from the window (props now `canAddOwn`, `givesTime`, `seasonStart`, `seasonEnd`, `openAdd`). The read
  carries `own` per source (`readLeagueTime` → `LeagueOwnTime`). Styles at the end of `LeagueTime.module.css`.
- **10:** the Overview's owner callout → `…/schedule?time=1&add=1` on a phone too (the phone sentence `noTimePhone` is gone);
  the Schedule page reads `add=1`. **Generate games' own "Give house league time" door (schedule page, `GenerateGamesWindow`
  `schedulesHref`) still opens New schedule in Schedules — left deliberately (no ruling names it); say so to the owner.**
- Re-pinned: `schedules-s1-group-s-guard`, `club-scheduler-screens-guard` (two asserts), `house-league-start-from.test.ts`.

**Left, in this order:**
1. ~~`/dba` on mig 577's text → the owner's word to apply it to dev → the fixture case.~~ **Done 2026-11-30 (third build
   session):** `/dba` Finding #63, apply-ready after one change (search_path `public, pg_temp`); **applied to dev at the
   owner's word**; fixture 13/13 on dev (case 8: the save marks, a later save never moves the mark, `''` is the club's time);
   dictionary line updated. "Add time of our own" now saves on dev.
2. ~~Step 2's owed guard: no-season readers (club calendar, clash pool, builder, Find the time) never filter `league_season_id`.~~
   **Done 2026-11-30:** `tests/unit/league-own-time.test.ts` "whose time, both ways" (the one definition's filter; five
   no-season readers — `club-schedule-others-server`, `engineContext`, `permit-free-time-server`, `permit-server`,
   `club-calendar` — never name the season, and the builder, Find the time and the Used line still read every schedule's
   slots). 19/19.
3. ~~Step 9's rest: the Schedules list marks a season's own schedule (names the season), and `/dba` advisory (a): the club's
   Schedules actions a season's own schedule cannot take (send for review, Add time as a part, a bill, Start from a copy) are
   absent or worded.~~ **Done 2026-11-30, and widened by an owner ruling (S6·10, asked at the build, A as recommended; in
   the plan §5 Stage 6):** the screen offered more than the advisory named. Settings and Regenerate would have sent a change
   through the club's Send the changes, which postpones published games and deletes draft ones (against S6·3). So a
   season's own time is READ in Schedules: the list marks it ("House league's own time for {season}", desk and phone),
   the screen renders no write door (`canChange = !isPhone && !ownSeason`), shows no changes band and no bill, and an olive
   callout says "This is {season}'s own time. Change it in House league's time." with **Open House league's time**
   (`ownTimeHref`). The server refuses every club-side write with that sentence (`seasonOwnRefusal`, 409 `season_own`:
   the PATCH, the send's preview and POST, the regenerate preview, the trades switch, and `partParent`), **never in
   `sendSchedule`** (own time's own route sends through it). New schedule never offers it as a copy (picker and save
   filter `league_season_id is null`). The read: `ownSeasons` + `ScheduleListRow.leagueSeason` +
   `ScheduleView.schedule.leagueSeason`. Pinned in `league-own-time.test.ts` (24/24); re-pinned
   `club-schedule-parts-guard` (copy filter) and `club-scheduler-screens-guard` (`canChange`, the bill door). Typecheck clean,
   lint clean on our files. Words (`schedulesMark`, `schedulesReadOnly`, `schedulesDoor`) are placeholders in
   `OWN_TIME_WORDS`. Lead left: an event's field time on an own-time slot (events let club slots go) was not looked at.
4. ~~The window's header comment still describes the old k4 door to Schedules: rewrite it in the Close.~~ **Done
   2026-11-30** (the one door at the body's foot, S6·9; no door to Schedules).
5. Step 11 (words, help) and the Close. Placeholder words now also include `OWN_TIME_WORDS` and the Overview's two `SF` lines.
   Layout check `--only=` House league's time with the form open (add the screen if none opens it). The walk's data needs a
   school venue with no permit, a permit with a day the club has not given, a rep booking on the school field, and a league
   admin login. Restart the dev server before the owner's browser pass (new files, shared modules changed).

### The first build session's record (2026-11-30)

**Built on dev, uncommitted, typecheck clean, its guard tests green.** Steps 1–3 and 6–8 are done, and step 9 except the
Schedules mark. `npm test` has two failures that are NOT this work: `club-schedule-parts-guard` (it flags
`scripts/seed-generate-walk.mjs`, committed with Stage 3) and `org-billing-access-guard` (another session's untracked
`practice-offers` coach route).
- **2:** `liveHouseLeagueSlots(orgId, seasonId, …)` filters `seasonTimeFilter(seasonId)` on `club_schedules`; every caller
  passes the season. `ownTimeSlotIds` (new) answers which slots are the season's own. `seasonGameSlots` takes a `kind`
  ('practices' for S6·4a). **Still owed: the "one test pins it both ways"** (a guard that no-season readers — the club
  calendar, the clash pool, the builder, Find the time — never filter `league_season_id`).
- **3:** `permitHoldingPlace` (pure, `lib/permit-time.ts`, 7 tests in `tests/unit/permit-holding-place.test.ts`) and
  `placeHeldByPermit` (`lib/permit-lookup.ts`, throws on a failed read, returns `{ id, name, endsOn, venueName }`).
- **6:** the `[practiceId]` route lifts the `from_club` lock for an own-time slot (`ownTimeSlotIds`; a failed read keeps the
  lock); `updatePractices` clears the link only through `leavesOwnSlot`. The practices GET marks `ownTime: true`;
  `PracticeWindow` treats only the club's time as locked (own time reads From and gets the pencil and Cancel).
- **7:** `placeGame` (league admin off game time): typed place → `typed_place`; free where `placeHeldByPermit` is null;
  else `PLACING_WORDS.gameOnPermit` with code `outside_time` (opens Stage 5's list). `placePractices` (new) for the add
  and the edit routes (division = the practice's, else its team's; checked with `onPracticeTime`, never linked; a practice
  with no place at all stays free). The venue-check route returns `placing` with the real `placeAnywhere`;
  `useLeagueLine` draws it amber with the game window's "See {division}'s open times" door, and **never** holds the ✓
  (drawing tab 6, note 3). Words: `PLACING_WORDS` in `lib/league-schedule-words.ts` (placeholders).
- **8:** `canChangePermits` (owner/admin) gates every permits POST action and the document upload; the GET's `canSave` is
  now that (so Add permit, the pencil, Renew and Delete go for a league admin and a "Run tournaments" holder, as the owner
  was told); the file still opens for the library's savers and the money seats (`canOpenFile`, a new field on the window
  read). Venues: `venueNameRefusal` + `VENUE_NAME_WORDS` + `isVenueNameTaken` (`lib/venue-library-server.ts`) on add
  (`addLibraryVenue`, so the Events "＋ Add a venue" too) and on rename; `org_venues_name_once` is the floor.
- **9 (part):** `askForTime` drops `given` (the route, `AskForTime` and the word are gone too); This morning's card shows
  every open ask until the club's send answers it (S6·6's consequence: it used to hide a season that had time); a season's
  own schedule's final send has no handoff (`row.league_season_id` in `club-schedule-send.ts`), so no bell and no ask
  cleared. `ScheduleRow` / `SCHEDULE_COLUMNS` carry `league_season_id`.

**Left, in this order:**
- **4, the write route.** Settled at this session's lead-opening, not re-asked:
  - **Removing (S6·3)** goes FIRST through the season's own give-back (`league_slot_uses_apply` to Not given yet:
    practices still to come are deleted, past ones stay; games keep their date and lose `slot_use_id` by the FK's SET NULL),
    THEN takes the slots off through `sendSchedule(…, 'changes', …)` (run `previewSend` first for its `leagueSeen`
    fingerprint, `lib/club-schedule-send.ts:798`; it unlinks past practices before deleting a slot, mig 553:318).
  - ⚠ **Never send a removal straight through "Send the changes":** its league half POSTPONES a published game and DELETES a
    draft one (`lib/club-schedule-league-plan.ts:175-205`, mig 553:270-296), which S6·3 does not allow.
  - **The add** reuses `readTimeBody` → `buildEngineInput` → `draftToSave` → `saveScheduleStep` → `loadSchedule` →
    `sendSchedule('final', { version, teamIds: [] })`, as `app/api/admin/schedules/route.ts:113-160` does, with
    `league_season_id` written on the insert (find where `saveScheduleStep` / `club_schedule_save` takes the row's
    columns; the database's save function may need the column passed).
  - **The preview's held slots:** `built.input.held.get(s.key)` gives `ownerName` and `kind`
    (`lib/club-schedule-engine.ts:243`; words `heldLine`, `lib/club-schedule-words.ts:325`).
  - **The name** is "{place} · {season}" (no name rule on `club_schedules`; 1–120 characters).
- **5, House league's time:** the drawing's tabs 1, 2, 3, 5 and 8, from the shipped controls named on its "About these
  drawings". The read must carry which sources are the season's own (`readLeagueTime` groups by schedule:
  add `own: boolean` from `league_season_id`).
- **9 (rest):** the Schedules list marks a season's own schedule (and names the season); **`/dba` advisory (a)**: the club's
  Schedules actions a season's own schedule cannot take (send for review, Add time as a part, a bill, Start from a copy)
  must be absent or worded, because the database refuses them with bare errors.
- **10:** the Overview callout's owner door → the season's House league's time opened on the form (`?time=1&add=1` or
  similar), on a phone too; the three `giveTimeHref` doors (`SEASON/page.tsx:310`, `schedule/page.tsx:1120`, `:1426`) and
  their guard (`tests/unit/schedules-s1-group-s-guard.test.ts:48-87`).
- **11, then the Close.** Placeholder words so far: `PLACING_WORDS`, `VENUE_NAME_WORDS`. The help must say permits are an
  owner's or an admin's, and the Venue library's same-name rule.

---

## Session G — Stage 7: the path on the screen

Plan §5 Stage 7 (ruling 14), §3.2 (F2, F11, F13). **Go:** the owner's "get me the prompt for scheduling end to end
stage 7" (2026-12-03) started the gate; "I agree with your recommendations, go ahead with the build prompt" (2026-12-03)
ruled its ten asks, all A, and is the go to build them. Done when a first-time club can see, without opening a menu, what
comes next between "the club has no venue" and "families have their practice times", and closes F2, F11 and F13.

**Why it runs now.** The plan held it behind Stages 3 and 6 (both change the steps its list names) and, on the board,
behind the club schedules' close. Stage 3 (§588), Stage 6 (§604) and Club schedules' Stage 6 (§616) are all passed. The
Schedule tab and the club's setup page are free of the other builds.

### What the person sees and does differently (as ruled and drawn so far)

- **On a house league season's Schedule tab, a section of steps still to do**, shown for the division picked until that
  division has games: time from the club, the division's part of it, teams published, games, then publish, practices and
  telling families. Only steps still to do are listed; the heading counts the rest ("3 of 7 done"). The next step that can
  be done carries its button; a later one has a sentence and no button. Once the division has games, **Stage 2's figures band
  takes the section's place.** The Tools menu stays for coming back later.
- **Step one names who is waiting on whom.** A league admin keeps "Ask for time". An owner or admin is not told to wait for
  "the club": they get the button that gives the time. Stage 6 has since added a door of the season's own (**Add time of our
  own**), so step one's words and doors must be redrawn, not copied from the specimen.
- **Three steps join the club's setup page** (and "Still to do" on an admin's Overview): add your venues, add your permits,
  hand out the time. Shown only on a plan that has permits. A step is done when the club has a venue, a permit, and a
  schedule that has been sent.
- **One quiet line on the club schedule's page** once the schedule is final and holds house league time: what house league
  did with it. Not shown on a phone.

### What the code does today (read 2026-12-03; ✓ = opened by the session that wrote this, the rest are leads)

- ✓ **The Schedule tab has no steps today.** The plan's "the shipped checklist" is the *look* to copy, not something to
  extend: `seasonChecklist` (`lib/house-league-season.ts:421`) is the **registration** checklist (age groups, prices,
  dates, how to pay, documents) rendered on the season's Overview (`SEASON/page.tsx` ≈ 262–282; styles in
  `components/admin/kit/club/league/LeagueSeason.module.css`). The new steps are a second list with the same ring, title,
  line and outline button. Check the plan's line numbers before using them.
- ✓ **The club's setup page has five steps.** `lib/club-checklist.ts` computes them (board, teams, coaches, public, budget;
  the `ChecklistStepKey` union at `:35`), `lib/club-setup-words.ts` holds their words (`STEP_COPY`), and `ClubSetupKit.tsx`
  (`:150-171`), `ClubStillToDo.tsx`, `ClubHubKit.tsx` and `app/api/admin/org/club-checklist/route.ts` all read them. A new
  key means every one of these, the "n of m" count, and the Overview's "Still to do". Lead: a test guards the five.
- ✓ **Tools holds the three doors today** (House league's time, Practice time, Generate games), per F13. Stage 3 changed
  Generate games' questions; Stage 4 added the per-team practice list; Stage 6 added own time. Open each before wording it.
- Lead: the figures band's own "no games yet" state (Stage 2) and the two shipped reminder lines (publish the teams first;
  families not yet told their practice times). The drawing says the steps replace these while they are up. Open the Schedule
  page to see what is on it now.
- Lead: whether "a plan that has permits" has one test already (the scheduler on the plan; `lib/module-entitlements.ts`).
  Use it, do not write a second.
- Lead: F11, "only a final club schedule gives house league time; league admins hear by notification, not email"
  (`lib/league-time.ts:12-17`, `lib/league-time-handoff.ts:92`). Stage 6's own time changes what "waiting" means. Say what is
  still true before the step says anything about it.

### The gate is closed (2026-12-03)

The drawing is published (https://claude.ai/artifact/NiFpHwfS3iNSzfNHLUfGw1, source `SCHEDULING_STAGE7_DRAWINGS.html`
beside this file) and binding, through `/design` (ten findings applied). **Its ten asks were ruled on 2026-12-03, all A.**
Read S7·1 to S7·10 in the plan, §5 Stage 7, before anything below. Do not re-ask them or the 17 rulings.

| # | Ruling (all A) |
|---|---|
| S7·1 (a) | Step one's door: a **league admin** gets Ask for time as the button and "Add your own time" as a text door under the sentence; an **owner or admin** gets one button, "Give house league time". Never two buttons in a row. |
| S7·2 (b) | **Four steps** (time from the club, the division's game time, teams published, games). The heading counts them ("2 of 4 done"); one quiet closing sentence names what follows the games (publish, practices, tell the families). The optional steps are not counted. |
| S7·3 (c) | **Every club sees all three setup steps.** The hand-out step's sentence names only what the club runs (rep teams, house league, or both). **The permit step also ticks once the club has sent a schedule**, so a club that handed out time it typed in is not stuck at 7 of 8. |
| S7·4 (d) | The club schedule's quiet line is **one plain fact in slots**: how many house league holds, how many are divided, how many are not given to a division yet. No colour, no deadline. |
| S7·5 (e) | **Clubs that finished setup are not special-cased.** The three steps tick from what the club already has; a club missing one sees "Setup: 5 of 8" and the admin's "Still to do" returns. |
| S7·6 (f) | **Every step that would work carries its button.** A step that would be refused says why and has none. (Makes games before teams are published is allowed.) |
| S7·7 (g) | **Done steps stay in the list** with the shipped olive check and one line saying what is done. This supersedes the 11-27 drawing's "only steps still to do are listed". |
| S7·8 (h) | The setup page puts **lime on the first open step only**, outline on the rest. This changes shipped behaviour (lime on every open step) while the rows are added. |
| S7·9 (i) | While the steps show, the Schedule tab's empty block keeps **its first sentence only** ("U12 has no games or practices yet."). Add Event still adds one game by hand. |
| S7·10 (j) | The quiet line sits **under the fair shares band, computer only, and never above Needs attention**. |

**What the drawing found that the plan did not say** (its tab 7; the build keeps to it):
- The steps show until the division has games, so publish, practices and telling the families can never be on this
  screen. That is why the count is four.
- Adding steps reopens "Setup" for every club that has not done them (S7·5 accepts it).
- "Shown only on a plan that has permits" never excludes a club on this page: the setup page exists only for Club plans,
  and every one has the venue library and permits. There is no second state to build.
- The setup page's first steps already assume rep teams. Stage 7 does not change that.
- The Publish teams door is in the Teams & draft tab's head (absent until teams are drafted). The step's button opens that
  tab; it cannot publish.
- Telling league admins that the club gave time is still a notification, not an email (F11 unchanged).

### Before the build starts

Give the owner the plain-language summary, updated for the rulings (what changes on the three screens, who sees it, what is
not changing: the toolbar, the Tools menu, Generate games, the phone toolbar), then open the leads and say out loud
anything the code makes different from the drawing. **The build is medium-sized and has no migration expected: if a stored
mark turns out to be needed (S7·3's third option was not chosen), stop and say so.**

**Leads to open before building on them (2026-12-03; ✓ = opened by the session that wrote this):**
- ✓ **The Schedule tab's render** (`app/[orgSlug]/admin/house-league/seasons/[seasonId]/schedule/page.tsx` ≈ 1027–1088):
  the actions row, the two reminder lines (the practice reminder and the publish line, which only shows once the division
  has games), then the toolbar. The steps section goes between the actions row and the time line. The page already holds
  every fact a step needs: `leagueTime` (time given, the division's part through `divisionTimeLine`), the division's
  `teamsPublishedAt`, `divGames`, `divOpenSlots`, and the role flags (`canManage`, `canAsk`, `buildsSchedules`,
  `canAddOwn`). Reuse them. Do not add a read.
- ✓ **The Overview's setup line and the admin's "Still to do" read the count straight off the list**
  (`ClubHubKit.tsx:546-551`, `ClubStillToDo.tsx`; `lib/club-checklist.ts` `allDone`), so adding three steps raises "n of m"
  by itself.
- Lead: **a new setup key needs a "can this person open that page" rule** in `canOpenStep` (`ClubHubKit.tsx` ≈ 468–473) or it
  falls into the rep-teams rule. Venues and permits need the venue-library role (`canReadVenueLibrary`); Schedules needs
  `canOpenClubSchedules`. Open each.
- Lead: **the lime rule is in `ClubSetupKit.tsx` ≈ 166** (`btn-lime` when open, outline when done). S7·8 changes it to the first
  open step only. Open the tests around the setup kit first (`club-stage1-screens-guard`, `club-stage13b-band-guard`: they are
  source-regex guards, none asserts the count of five or the step words except the public step's ask).
- Lead: **"schedule sent"** — `club_schedules.state` is `draft | in_review | final` with `sent_at`; a final schedule can have a
  null `sent_at`; a schedule with `league_season_id` set is a season's own time and does **not** count as the club handing
  out time. Open `lib/club-schedule-server.ts` (≈ 276–294) and decide the one done test, and say which.
- Lead: **"venue added"** — `org_venues` rows with `is_active`; the Add permit form and House league's own-time form add to the
  same table. The club event window uses a different endpoint (`/api/admin/events/venues`): open it and say whether it
  writes the same table before the step claims a venue from there.
- Lead: **what the club runs, for the hand-out sentence** — non-archived `rep_teams` and a `league_seasons` row that is not
  completed or archived (`houseLeagueRuns` in `lib/club-schedule-server.ts` ≈ 99–104). Use those, not a new flag.
- Lead: **the quiet line's numbers** — `houseLeagueSlots` (`lib/club-schedule-server.ts` ≈ 1137–1167) already returns, per slot,
  its use, division, practice teams and games. "Given" is slots the schedule gives house league; "divided" is those with a
  use. Future slots only (a slot that has started is history). Say what the line shows when two seasons divide the time (the
  door goes to the season list, not one season).
- Lead: **who may see the line** — anyone who can open house league. Open how the page already decides that.
- Lead: **the Teams & draft tab's Publish teams** is absent until teams are drafted (`TeamsScreen.tsx`). The step's button
  opens that tab; say what the step reads when the division has fewer than two teams.

### The build, in order

1. **A single source for "where is this division on the path".** One function reads what the Schedule tab already holds and
   returns the four steps, each `done`, `open` (with its door) or `later` (a sentence, no door), plus the count and the closing
   sentence. It takes plain values, not rows. Test it on the six places the drawing shows (no time; the season has time and
   the division has none; share given, teams not published; ready for games; fewer than two teams; games saved, which
   returns no steps) and on both roles (league admin, with and without an ask; owner or admin), and on own time.
2. **The Schedule tab's section** (S7·1, 2, 6, 7, 9). The shipped checklist's look: ring that becomes the olive check, bold
   title, line, outline button, the heading's count in the section's meta style; the closing sentence as the shipped foot.
   Absent once the division has games (the band takes over, as ruled). The empty block keeps its first sentence only while
   the section shows. On a phone the button drops under the text at 44px. One lime per screen: the toolbar's Add Event.
3. **Three steps on the setup page and in "Still to do"** (S7·3, 5, 8). The keys, done tests, words (the hand-out sentence
   by what the club runs), doors, the `canOpenStep` rules, the count, lime on the first open step only (S7·8), the circle
   glyph in "Still to do", and the tests that guard the five.
4. **The quiet line** (S7·4, 10). Under the fair shares band on the club schedule's page, computer only, never above Needs
   attention, only for someone who can open house league, only on a final schedule the club made (not a season's own time),
   reading what the page already loads. No new write.

### Tests and checks

- The path function, as step 1. The setup steps' done tests and the plan-by-plan count. The quiet line's three moments (none
  divided, part divided, all divided) and its absence on a season's own time.
- `npm run verify:changed`, and `npm run typecheck` (a shared module and the setup checklist change).
- `npm run check:layout -- --only=` the Schedule tab, the setup page and the club schedule page (ask before repairing a
  sign-in). Not a whole sweep.
- Restart the dev server before the owner's browser pass: files were added.

### Not in this session

Anything in Generate games, Practice time or House league's time. The toolbar and the Tools menu. Publishing a division's
teams from the step (the Teams & draft tab keeps that). Stage 8.

### Close

`/simplify`, then `/review`, then `/design` on the built screens (the setup page and the Schedule tab at 390px and a desk),
`/marketing` on every new sentence (the drawing's words are placeholders; the step words, the hand-out sentences, the quiet
line), then `/docs` (the house league and org help). Write the owner's walk as a checkable artifact (a first-time club from
nothing, and a season in week nine), its section in the QA ledger, move the board line (`scheduling-end-to-end`) and add
Stage 7's record to the plan. Shared files hold other sessions' lines: commit only ours, by explicit path, and ask before
committing.

### Progress

- [x] Gate: specimens published, `/design` run, asks ruled (2026-12-03: https://claude.ai/artifact/NiFpHwfS3iNSzfNHLUfGw1,
  ten findings applied, S7·1 to S7·10 all A)
- [x] Summary given to the owner; leads opened (2026-12-03)
- [x] 1 the path function · [x] 2 the Schedule tab's steps · [x] 3 the setup page's three steps · [x] 4 the quiet line (built 2026-12-03, dev)
- [x] Close (2026-12-04, dev): layout check · `/simplify` · `/marketing` · `/design` · `/docs` · walk §620 and ledger · board line and plan record (the build's own first `/review` ran 2026-12-03; a final `/review` of the close's edits is offered to the owner). Committed 2026-12-04, by explicit path.

---

## Session H — Stage 8 item 1: rep families told of a club's change

Plan §5 Stage 8 (ruling 17; findings F25 and F26 are its neighbours, not its target). **Go:** the owner's "run Stage 8,
item 1" (2026-12-04) started the gate: the code read, `/legal`, the drawing and its asks. **No go to build yet.** Done when a
club's change to a rep team's practice reaches that team's connected families, the Send windows say so truthfully, and a
family who should not be emailed is not.

**Out of this session, and why:** a game length per division (needs `/dba` first), rep home games (waits on ask 15a, how
Milton's rep teams get their home diamonds), a Schedules permission (waits until a club asks). Do not touch them here.

### What the person sees and does differently (as drawn; nothing ruled)

- **A club admin**, in Send the changes: each rep team's row also says how many families are emailed, under the same tick
  (a ticked team tells its coaches and its families, no second switch). A team whose schedule is closed to families says so
  in its row. An amber callout counts, never names, the families on a roster who have not connected. A second door, "See a
  family's email", opens the shipped email level. The lime counts everyone ("Send to 29 people").
- **A coach** gets the club's email and bell as today, and their team's families now hear too.
- **A family** with a connected account gets one bell and one email per send, per team their child is on, listing only that
  team's changes (the team, the day, the time and the place; never a child's name, a coach's name, the club's reason or
  money). A family who unsubscribed from the club's emails still gets the bell, not the email.

### What the code does today (read 2026-12-04; ✓ = opened by the session that wrote this, the rest are leads)

- ✓ **A coach's own change tells families**: `notifyFamiliesOfGameUpdate` (`lib/family-notify.ts:113`), called only from the
  coach events routes and the coach trades (`lib/club-schedule-trade-coach.ts:230, 286, 292`). It gates on the team's schedule
  being open to families (`:141`), mails the verified family links of children on the team's non-call-up roster
  (`lib/family-access.ts:474`, `verifiedLinksReachingRepTeam`), through `sendFamilyEmail` (suppression list, unsubscribe link,
  the club's face and reply line). It describes **one** practice (`describe()`, `:49`).
- ✓ **The club's send tells coaches only for rep teams**: `sendSchedule` (`lib/club-schedule-send.ts:1143`) emails staff
  (`:1226-1230`) and bells them (`tellTeams`, `:1498`; audience `scheduleUserIds`, `:272`, staff only). No call to the family
  notice. The words say so: `finalStatement` "Nothing is emailed to a family." (`lib/club-schedule-words.ts:56`) and
  `changesStatement` "Only those teams' coaches are told" (`:77`); the hints at `:813`, `:1573`; the help article in
  `lib/help-content/org.tsx` (≈ 1690, "No family is emailed").
- ✓ **House league's half already tells its families** (`tellHouseLeague`, `club-schedule-send.ts:1406`;
  `sendPracticeChangeNotices`, `lib/club-schedule-league-mail.ts:79`): one service email per household, no unsubscribe link,
  to the registration's guardian email. Different sender, different rule; do not copy it for rep (see /legal below).
- Lead (a helper's census, 2026-12-04; open each before building): other paths that cancel a rep practice with no family
  message: the club accepting a money-back hand-back (`lib/club-hand-back.ts:360`), a coach's plain hand-back and take-back
  (`lib/club-schedule-coach.ts:344`, `lib/club-hand-back.ts:544`). The club's "change one team's practice" is slot edits then
  Send the changes (`club_schedule_apply_changes`, migration 583), so the one send covers it.
- Lead: coach events routes refuse to edit a club-slot practice (`CLUB_SLOT_REFUSALS`, `lib/club-slot-event.ts:29`).

### The gate is closed (2026-12-04)

**Go to build:** the owner's "get me the build prompt" (2026-12-04), after "I agree with your recommendations, go ahead"
ruled the five asks, all A. Do not re-ask them or the 17 rulings. Read S8·1 to S8·5 in the plan (§5 Stage 8) first.

- ✓ **`/legal` ran first** (2026-12-04): [REP_FAMILIES_TOLD_CLUB_PRACTICE_CHANGE_REVIEW.md](../../agents/legal/REP_FAMILIES_TOLD_CLUB_PRACTICE_CHANGE_REVIEW.md).
  No MUST against the idea; the same message class as a coach's move (CASL: most likely not a commercial message, s.6(6) as
  the fallback; the club is the identified sender). Keep the **family sender with its unsubscribe link** (Privacy 2026-12-02
  §12 says a rep team's schedule-change emails can be unsubscribed from; the house league service sender would make that
  false); **verified connected links only**, never unconnected roster addresses; **one notice per person per send**; send
  **after the step commits** and only for what landed. **MUST with the build:** the two sentences above (and the hints and
  help article) change in the same commit. No new Privacy, Data Terms or Terms version; no notice email (production has no
  families).
- ✓ **The drawing is published** (https://claude.ai/artifact/Ez9rRuAMFkZenGTVu2y28E, source
  `SCHEDULING_STAGE8_REP_FAMILIES_DRAWINGS.html` beside this file), through `/design` (the statement box, the amber callout,
  the changes lines and the "Who is told" label were redrawn from the shipped components; a before-window that dimmed what
  differs was fixed; the phone frame set to 844px). **Its five asks were ruled 2026-12-04, all A** ("I agree with your
  recommendations, go ahead"; recorded in the plan, §5 Stage 8, S8·1 to S8·5; **that is the ruling, not yet the go to build**,
  so ask once): (a) the first final hand-out stays quiet, later changes email families; (b) one email per family per send,
  the team's tick deciding coaches and families together; (c) connected, verified families only, with a count of the
  unconnected; (d) a family who unsubscribed gets the bell, not the email; (e) a coach's own hand-back and take-back send
  the same summary in this build. **The plan's sentence "through the notice a
  coach's own change already sends" is narrower than the job:** that notice describes one practice, so the build keeps its
  sender and recipients and writes **one new summary per team**.

### Before the build starts

Give the owner the plain-language summary with the rulings applied (what a club admin, a coach and a family see; what is
not changing: the first hand-out, house league's family email, the Privacy Policy), then open the leads below and say out
loud anything the code makes different from the drawing. **No migration is expected and no stored mark is needed: if a ruled
shape turns out to need one, stop and say so.** Re-read this file before you publish or hand off.

**Leads to open before building on them (✓ = opened by the session that wrote this):**
- ✓ `PreviewTeam` (`lib/club-schedule-send.ts:97`) already carries each team's `groups` (the changes as the window shows them)
  and `lines`. The family summary reads **those**, so a family is told what the club confirmed in the window, never a second
  reading of the schedule. The row's new facts (families emailed, closed, unconnected) join this shape.
- ✓ The recipient rule exists once: `verifiedLinksReachingRepTeam` (`lib/family-access.ts:474`) and `isVisibleToFamilies`;
  the suppression list is `getFamilySuppressionList` (`lib/family-email.ts`); the sender is `sendFamilyEmail`. **Reuse them;
  write no second copy of who counts.** `notifyFamiliesOfGameUpdate` carries a MIRRORED comment (`lib/family-notify.ts:139`):
  the coach events route sends the same test as `familiesSeeSchedule`. Say whether the new reader joins that comment.
- ✓ `sendSchedule` (`:1143`) runs the step, then emails and bells staff, then house league's half. The family notices go
  **after** the step has committed and only for the landed members of a part-way send (`toldTeams`, `:1221`), in their own
  try, never throwing: a failed notice must not turn a landed send into an error (the house league half's rule).
- Lead: **the unconnected count's unit.** The roster is children; links are parents. Count players on the team's non-call-up
  roster with no verified link, and decide the word ("3 families" in the drawing; a child with no connected parent). Say which.
- Lead: **a `changes` send that gives a team its first practices** (a team that had none). S8·1 is about the first FINAL
  hand-out. Build: `final` tells no family, `changes` always does. Say so in the summary to the owner.
- Lead: the coach hand-back (`lib/club-schedule-coach.ts:344`, which tells the builders) and take-back (`lib/club-hand-back.ts:535`),
  and the club's accepted money-back hand-back (`acceptAsk`, `:355`). Each returns what it cancelled or restored; open them
  and use that, not a second read. The actor is never told (the coach's own notice rule), and a coach who is also a linked
  parent gets the coach copy and no second bell (`skipBellUserIds`).
- Lead: `club_schedule_sends` and the send log count people (`:1267`): decide whether families join `people_count`, and keep
  the lime's count and the log's count the same number.
- Lead: the family app's notification kind `family_game_update` (`lib/notification-labels.ts:35, 150`): the line that describes
  it gains "or the club sets or moves one".

### The build, in order

1. **The family summary, as one function that takes plain values.** A team's name, its `groups`, the kind (changed,
   cancelled, back on) and the org's time zone in; a title and a list out. It names only the team, the day, the time and the
   place: never a child, a coach, the club's reason, a note or money. A run reads once ("12 Thursday practices move to
   7:15 p.m. at Field 3, from Apr 8 to Jun 17"), a cancelled one by its day. Times read "7:15 p.m." Test it on a run, a
   cancel, an addition, a mix, and on a string search that no name or money word can reach it.
2. **Who is reached, as one reader per send.** For the ticked rep teams: connected verified families (de-duplicated, one
   person once however many children on the team), minus a closed schedule, minus the club-email suppression list for the
   email (the bell still goes), plus the unconnected count. Returns per team `emailed`, `unconnected`, `closed`. Test closed,
   suppressed, call-ups, a parent with two children on one team, and no connected family.
3. **The Send window** (S8·2, S8·3, S8·4). The row gains "N families are emailed" or "Its schedule is closed to families, so
   none is emailed"; the amber callout (the shipped `Callout`, warn) counts the unconnected; the head and the lime count coaches
   plus families; the door "See a family's email" opens the shipped email level with a real sample. The two sentences and the
   hints change (`finalStatement` keeps "Nothing is emailed to a family. Later changes are."). House league's rows, the
   phone's 44px rows and every other kind of send are unchanged. One lime per window.
4. **The send** (S8·1, S8·2). After the step commits, for each ticked landed team: one bell and one email per person, through
   the one family sender; `kind: 'changes'` only. `final`, `review` and `bill` tell no family. The send log counts them.
5. **A coach's hand-back and take-back, and the club's accepted money-back hand-back** (S8·5). The same summary, kind
   cancelled or back on, to the same people through the same reader; never the club's answer, a figure or the coach's
   reason; a hand-back that asks for money back tells families only when the club accepts.
6. **The words and the records.** `/marketing` on every new sentence; the help articles that say "No family is emailed" and
   "Only the club's coaches are told" (`lib/help-content/org.tsx` ≈ 1690 to 1700, and the coach Schedule article) via `/docs`;
   the notification setting's line; the Owner QA Ledger walk; the board line; the plan's Stage 8 record.

### Tests and checks

- Steps 1 and 2 as named. A source guard that `sendSchedule` calls the family notice only for `changes` and only after the
  step, and that no path in the family notice reads a child's or a coach's name. A words test that "Nothing is emailed to a
  family" appears only on the first hand-out and nowhere else.
- `npm run verify:changed` and `npm run typecheck` (shared modules and a data contract change). `npm run check:layout --
  --only=` the club schedule page and its Send window at 390px and a desk (ask before repairing a sign-in). Not a whole sweep.
- Family email is unlogged and dev sends none (`reference_family_emails_are_unlogged_probes_cant_see_them`): the walk reads the
  window's counts, the send's answer and the server log; the words are proved by the unit tests, not a mailbox.
- Restart the dev server before the owner's browser pass (files were added).

### Not in this session

The other three Stage 8 items; a game length per division; a direct "adjust one team's handed-out practice" (G16); a
second parent's copy; push (the coach notice has none, and the delivery runbook is open).

### Close

`/simplify`, `/review`, `/design` on the built window at 390px and a desk, `/marketing` on every new sentence, `/legal`
again on the built words, `/docs` (the Schedules articles), the owner's walk as a checkable artifact with its ledger
section, the board line and the plan's Stage 8 record. Commit only our files, by explicit path, and ask first.

### Progress

- [x] Code read, the gap reported, `/legal` run (2026-12-04)
- [x] Drawing published, `/design` run, 5 asks listed (2026-12-04): https://claude.ai/artifact/Ez9rRuAMFkZenGTVu2y28E
- [x] Asks ruled by the owner, all A (2026-12-04); plan and board line updated (uncommitted)
- [x] Build go given: "get me the build prompt" (2026-12-04)
- [x] Summary given to the owner; leads opened (2026-12-04). Said out loud: a `changes` send that gives a team its first practices DOES tell families (only the first final hand-out is quiet); the unconnected count is CHILDREN with no connected parent; the lime and the send log count coaches plus families actually emailed (a bell-only family is not counted); a late money-back ask opens no practice, so it tells no family; a team with no reachable coach is not a row, so its families are not told in this build.
- [x] 1 the family summary (`lib/club-schedule-family-words.ts`; `ChangeGroup` gained plain `facts`, which only this reads) · [x] 2 who is reached (`lib/club-schedule-family-reach.ts` pure rule + `lib/club-schedule-family-tell.ts` reader and sender; the family email envelope gained an optional list) · [x] 3 the Send window (row line, amber callout, "See a family's email", counts; two statement sentences, the hint and the notification line changed) · [x] 4 the send (after the step and the coaches' bells, own try, log counts families) · [x] 5 hand-back, take-back, accepted money-back (`tellFamiliesOfPractices`)
- [x] 6 words and records (close, 2026-12-04): `/marketing` folded in (family members as the unit; children for the callout; connected; the no-coach limit said plainly); `/docs` pass (a stale FAQ, search keywords, a broken search string fixed); the walk [MZb1tBtJtigx4GhKzdcbUm](https://claude.ai/artifact/MZb1tBtJtigx4GhKzdcbUm) with ledger §627; the plan's Stage 8 record
- [x] Checks run 2026-12-04: `tsc --noEmit` clean (needs `NODE_OPTIONS=--max-old-space-size=10240`); new tests pass (family words, reach, told guard) and the statement-audience test now carries the ruled words; spelling, date, org-context checks clean. **Layout check NOT run**: `admin-schedule-send` needs the `repClubOwner` sign-in repaired and the UAT club's onboarding mark cleared on dev (the sign-in repair signs every session out: owner's call). Four unit failures belong to other sessions' uncommitted work (a KitDialog rule, `seed-milton-followup-extras.mjs` twice, PrintedPage font sizes).
- [x] Close run 2026-12-04: `/legal` on the built words (no MUST outstanding; the sample footer now carries the unsubscribe line) · `/simplify` · `/review` (one defect fixed: a skipped week in a run) · `/design` (the two email links open the same team) · layout check run after the owner approved the sign-in repair (restarted dev server, onboarding mark cleared on dev, sign-ins renewed): no new findings at 361/768/1440, and the real Send the changes window looked at 390 and 1280 · committed `6175b2ae0` 2026-12-04 · **NOT yet done: the owner's walk §627**

---

## To start a session

Paste one of these into a fresh chat.

> Read `docs/projects/active/SCHEDULING_END_TO_END_BUILD_PROMPT.md` and run the **build of Session H** (Stage 8 item 1: rep
> families told of a club's change). Its drawing is published and its five asks are ruled, all A: go to "Before the build
> starts", give me the summary, open its leads, then build. Only start once I have given the go.

> Read `docs/projects/active/SCHEDULING_END_TO_END_BUILD_PROMPT.md` and run the **build of Session G** (Stage 7: the path on
> the screen). Its drawing is published and all ten asks are ruled, all A: go to "Before the build starts", give me the
> summary, open its leads, then build in order. If the context runs deep, stop at a numbered step and record where the build
> stands in Progress.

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

> Read `docs/projects/active/SCHEDULING_END_TO_END_BUILD_PROMPT.md` and continue **Session F** (Stage 6: time of its own) from
> "Where the build stands (… THIRD build session)". Items 1–4 are done and mig 577 is applied to dev. Do item 5 (`/marketing`
> on every placeholder line it names, then `/docs`), then Session F's Close in its order. Every step is built and
> uncommitted, and other sessions have uncommitted lines in the same files: commit only ours, by explicit pathspec, and ask
> me before committing. If the context runs deep, stop at a Close step and record where the build stands.

> Read `docs/projects/active/SCHEDULING_END_TO_END_BUILD_PROMPT.md` and continue **Session F** (Stage 6: time of its own) from
> "Where the build stands (… FOURTH build session)". The words, the help and `/simplify` are done. Run `/review` on Stage 6's
> hunks only (Progress names what `/simplify` left for it), then the rest of Session F's Close in its order. Everything is
> uncommitted, and other sessions have uncommitted lines in the same files: commit only ours, by explicit pathspec and by
> hunk where a file is shared, and ask me before committing. If the context runs deep, stop at a Close step and record where
> the build stands.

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

> Read `docs/projects/active/SCHEDULING_END_TO_END_BUILD_PROMPT.md` and run **Session F** (Stage 6: time of its own).
> Start with its blocking gate: `/dba` on where our own time is stored, then the drawing and its asks. Stop and hand them
> to me before you write any code.

> Read `docs/projects/active/SCHEDULING_END_TO_END_BUILD_PROMPT.md` and run the **build of Session F** (Stage 6: time of
> its own). Its drawing is published and all nine asks are ruled: go to "Before the build starts", open its leads, give me
> the summary, then build. Run `/dba` on the migration's SQL before applying it, and apply it to dev only when I say so.
> If the context runs deep, stop at a numbered step and record where the build stands. Follow its Close, and ask me
> before committing.


> Read `docs/projects/active/SCHEDULING_END_TO_END_BUILD_PROMPT.md` and **continue the build of Session F** (Stage 6: time
> of its own). Mig 575 is applied to dev; steps 1–3 and 6–8 are built and uncommitted. Start at Session F's "Where the
> build stands" and build what is left in its order (4 the write route, 5 House league's time, the rest of 9, 10, 11).
> If the context runs deep, stop at a numbered step and record where the build stands. Follow its Close, and ask me
> before committing.

> Read `docs/projects/active/SCHEDULING_END_TO_END_BUILD_PROMPT.md` and run the **close of Session H** (Stage 8 item 1:
> rep families told of a club's change). Steps 1 to 5 are built and committed on dev; read Session H's Progress first. Five
> items are owed, in this order, and the last one gates the first: (1) `/marketing` on every new sentence and fold what it
> says into the code, the tests and the help text (the new family row and callout words, the door, the family email's title
> and body lines, the statement sentence for every audience mix, the hint, the notification setting's line, the help and
> coach articles I edited by hand); (2) `/docs` on the Schedules help (Send the changes, Changes after it's sent, handing a
> practice back) and the coach Schedule article, which also carry search keywords; (3) the owner's walk as a checkable
> Artifact with its Owner QA Ledger section (find the next free § number, never sort the numbers; name the exact logins and
> use the standard fixture password; the family email is unlogged and dev sends none, so the walk reads the window's counts,
> the send's answer and the server log, and the words are proved by the unit tests); (4) the plan's Stage 8 record
> (SCHEDULING_END_TO_END_PLAN.md §5: what was built, the commit, the date) and the board line; (5) the close checks:
> `/simplify`, `/review`, `/design` on the built Send window at 390px and a desk, and `/legal` again on the built words
> (REP_FAMILIES_TOLD_CLUB_PRACTICE_CHANGE_REVIEW.md). Say out loud, before you start, whether the layout check can run
> (`admin-schedule-send` needs the repClubOwner sign-in repaired, which signs every session out, and the UAT club's
> onboarding mark cleared on dev: ask me first). Also put to me, as a decision, the one gap the build left: a rep team with
> no reachable coach has no row in the window, so its families are not told. Restart the dev server before my browser pass.
> Four unit failures belong to other sessions (a KitDialog rule, seed-milton-followup-extras twice, PrintedPage font sizes):
> leave them. Stage explicit paths only and ask me before committing.
