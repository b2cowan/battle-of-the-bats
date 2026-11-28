# Scheduling, end to end — build prompt, Stages 1 and 2

**Rulings:** the owner ruled all 17 asks "as recommended" on 2026-11-27, and then said to kick off Stages 1 and 2. That
is the go for these two stages and no others.
**Plan of record:** [SCHEDULING_END_TO_END_PLAN.md](SCHEDULING_END_TO_END_PLAN.md). Read §2, §2.1, §2.2, §4, the stage you
are running in §5, and §6 before anything else. **PM brief:** [SCHEDULING_END_TO_END_PM_BRIEF.md](SCHEDULING_END_TO_END_PM_BRIEF.md).
**Drawings (binding as far as they go):** https://claude.ai/artifact/BJDG47ant8E6a2VLHkfa7G, source
`SCHEDULING_END_TO_END_WALK.html` beside this file. It is a large page: open only the screens your stage names (search the
source for `data-draw-show="b"` for Stage 1, and `data-bdraw-show="e"` and `data-bdraw-show="g"` for Stage 2).

Two sessions, each in a fresh chat. **Session A is Stage 1. Session B is Stage 2.** Run A first and start B once A is
committed: both edit the house league season's Schedule page.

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
- [ ] Owner's word to commit; committed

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
- [ ] Owner's word to commit; committed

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

## To start a session

Paste one of these into a fresh chat.

> Read `docs/projects/active/SCHEDULING_END_TO_END_BUILD_PROMPT.md` and run **Session A** (Stage 1: doors and words).
> Start with its blocking gate. Stop and hand me the drawing and its asks before you write any code.

> Read `docs/projects/active/SCHEDULING_END_TO_END_BUILD_PROMPT.md` and run **Session B** (Stage 2: see the schedule by
> team). Start with its blocking gate. Stop and hand me the drawing and its asks before you write any code.
