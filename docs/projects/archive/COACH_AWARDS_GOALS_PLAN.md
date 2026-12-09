# Coach Awards and Goals — Plan

> **Status:** on the board (`coach-awards-goals`); this header never restates it.
> **Created:** 2026-12-06 · **Branch:** dev · **PM brief:** [COACH_AWARDS_GOALS_PM_BRIEF.md](COACH_AWARDS_GOALS_PM_BRIEF.md)
> **Source:** the deep dive "Awards and Goals, Walked and Drawn" (published 2026-12-06,
> https://claude.ai/artifact/MU8iDdiiXMFLxHeSUziXkw; saved copy
> [COACH_AWARDS_GOALS_DEEP_DIVE.html](COACH_AWARDS_GOALS_DEEP_DIVE.html)). Walked as head coach of Milton Bats U15 Rep
> Purple on dev: 12 players, 6 awards, 10 working goals, 4 tests + 1 skill, 2 sessions.
> **Rulings:** all 18 asks ruled as recommended by the owner, 2026-12-06 (§7). Made a board project the same day, with
> the four small defects folded into Stage 2.

## 1. Goal (the end state, as drawn)

A coach picking a player for an award sees who has had one. The Awards screen answers "who has not had Hustle
lately?" in one look. A goal and the test that shows it are read together, and a review keeps the number it looked at.
Goals with no review date are counted, not hidden behind a green label. An award can reach the player the same
evening, wearing the team's colours and logo, and it is still there to read and print after the season is closed.

## 2. What exists today (from the walk, 2026-12-06)

The deep dive names screens in product words only; a build session finds the code behind each and re-verifies it.

- **Give an award:** For / Player / Award / Note, two choices plus Save, closes on Save (ruled 2026-07-12). For
  defaults to the nearest occasion. Player is a plain list: the coach cannot see who has had an award.
- **Insights → Awards:** one Award filter, then "Leaderboard", then "Full history". The Leaderboard is built from
  awards, not the roster, so only 6 of 12 players appear, and six players tied on one award each are ranked 1–6 by
  recency. No player filter. "Print certificates" only after one award is filtered. An award never left the portal (true at the walk; Stage 4
  changes it under the five-part rule in §3).
- **Player page:** "Awards · 1 this season", the list reads "Player of the Game ×1" with no date; "When each was
  given →" opens the whole team's history, not this player's.
- **After close:** the closed-season page has results, roster, practices and money shelves, none for awards. Start
  next season and Help promise past awards and post-season certificates that no screen delivers; the Season's End
  notice leaves awards out.
- **Skills & goals overview:** a green "no reviews due" plus "No review dates set" over 10 goals nobody has reviewed.
  Needs attention lists only the 2 unfinished sessions. A goal cannot be added here, though the team home tile "Set a
  focus for each player" leads here; goals are added one player page at a time (12 visits).
- **Goals and tests:** two views of one card behind a switch; a goal never mentions a test and a test never mentions a
  goal. Add a goal has Focus area + Note, with "What would success look like?" and a focus tag under More; no review
  date (2026-09-16) and no way to name a test. A review's evidence is observations only.
- **Player progress:** reached after 4 choices; says "79 km/h on Nov 22 · 4 km/h higher since Sep 10 / 2 recorded
  results · 6 attempts · higher is the aim"; does not know about the goal.
- **Coverage › Current focus:** "10 of 12 players have a goal being worked on · roster order, not a ranking", with no
  sign of review. Stage 2 reuses this pattern.

## 3. Rulings and rules that bound this

- **The five rules the drawings keep:** a fact may sit beside a child's name, a judgement may not; nothing sorts by
  most or least; a link shows and never grades; no invented thresholds; a closed season gets a shelf, not a screen.
- **2026-09-16:** no stale threshold, no percent, no "on track"; a result never changes a goal's status. Stages 1 and 3
  hold to it. A2 extends "no number beside a child" to awards (a date, not a count-rank).
- **2026-09-16, the review date lives on the Review sheet:** L2 adds a first review date offered **only while a goal
  is being added** (ruled 2026-12-06). Edit wording never gets it. **Changed 2026-12-08 (owner):** a later date is also set by tapping it on the open goal, with no history line, and removing a review never moves it (design log, same date).
- **2026-09-15:** a goal stays one line → "Shown by" sits inside More (G2).
- **2026-09-11:** the optional target number stays deferred (G3).
- **2026-07-12:** the Give window keeps two choices plus Save and closes on Save.
- **2026-07-09, "awards are internal only":** reopened by R1 (2026-12-06) for one thing only, a picture the coach
  sends from their own phone, and only after the `/legal` review (Stage 4).
- **The rule for every picture that names a child (L1, ruled 2026-12-08)** — the award picture, Season Wrapped and
  the family keepsake. A picture leaves the app only when (1) it is made by someone who may already open that child's
  record; (2) it is made on their own device and sent by them; (3) it carries a first name and number only, never a
  surname, photo, date of birth, health fact, place or link; (4) there is no stored copy, no public address, and
  nothing sent by FieldLogicHQ; (5) any free text stays off until the person ticks it, and is shown in full before it
  goes. The printed certificate stays the paper exception. Its one home in code is the header of
  `lib/share-picture-look.ts`; the three picture files point there.
- **2026-10-06:** result emails stay removed. No family email anywhere in this project.
- **Closed season = one page** (CLAUDE.md, 2026-08-18): Stage 5 adds a shelf to that page, nothing else learns a year.
  The deep dive's Stage 5 tab was offered as the owner's shelf mockup session, and P1 ruled it "build as drawn".

## 4. PM Brief

See [COACH_AWARDS_GOALS_PM_BRIEF.md](COACH_AWARDS_GOALS_PM_BRIEF.md).

## 5. Plans and gates

No new plan gate. Each screen is open to the same people and plans as today. One gate is inherited: the share
picture's logo comes from the team's document crest, which only plans with document branding can set (§6 Stage 4).
A build session confirms the existing gates on Awards and Skills & goals before changing them.

## 6. Stage ladder (order ruled O1, 2026-12-06: as listed)

Stages 1, 2 and 3 are independent of each other; 1 and 3 share the Add a goal window, so whichever is built second
reads the first's window. Help articles are updated for each stage as it is built (`/docs`).

### Stage 1 · A goal names the test that shows it (G1–G3)

- **Player page › Skills & goals › Goals:** a "Shown by" block appears only on a goal that names a test or skill.
  Columns: Shown by + aim ("Exit velocity off the tee / Higher is the aim"), Latest ("79 km/h Nov 22"), Change ("4 km/h
  higher since Sep 10"; none with one result), Recorded ("2 results 6 attempts"). A skill shows its latest rating and
  date. Link "Ava's progress on this test →" opens Player progress for this player and test. Phone: label/value rows.
  A goal with no link looks as it does today, with no prompt.
- **Add a goal and Edit wording:** an optional "Shown by" dropdown inside More, default "No test or skill", listing the
  team's own tests and skills except retired ones. Helper: "Optional. A test or skill you already record. Its results
  then sit with this goal." Everything else unchanged.
- **Review the goal:** a quiet block with a left rule above "How it's going" shows the latest result, the change and
  the recorded count. The review saves the result it showed, so history reads "Reviewed · Working on it" with "Exit
  velocity off the tee: 79 km/h on Nov 22". The footnote ends "…with the result above."
- **Insights › Development › Player progress:** one line between the answer and the chart, only when a working goal
  names this test: "Goal this test shows / Stay through the ball / Status Working on it / Ava's goals →".
- **Never:** percent, target line, "on track", projected date; a result never changes a goal's status. No target
  number (G3).
- **Roles:** anyone who can open Skills & goals reads it; only the head coach and staff allowed to edit development
  set "Shown by".
- **New stored facts:** the test or skill a goal names, and the result a review showed (a migration; dictionary and
  snapshots in the same unit of work).

### Stage 2 · Awards show the whole roster (A1–A5) + four defects

- **Insights › Awards:** a "Player" tick-list filter beside the Award filter. "By player" replaces "Leaderboard": all
  players in roster order with jersey number; the rank and Total columns go. Columns Player / Awards (chips) / Last
  given. Line above: "6 of 12 players have an award this season · roster order, not a ranking". A player with none
  reads "No award yet this season", Last given empty. A player who has left is listed below the roster only if they
  have an award. No sorting. Give an award and Full history unchanged.
- **One award filtered** (e.g. Hustle): every player keeps a row, the column is headed by the award's name, empty cells
  read "None yet this season", the line reads "2 of 12 players have the Hustle Award this season · roster order, not
  a ranking". Two or more ticked: the column is headed "Awards" again. "Print N certificates" only with exactly one
  award ticked, as today.
- **Give an award window:** Player becomes the two-line list the For field uses: name, last award as the second line,
  date on the right, or "No award yet this season"; roster order; closed field shows the name only. Still two choices
  plus Save, still closes on Save.
- **Player page › This season › Awards:** columns Award / Last given / Times. "When each was given →" opens Insights ›
  Awards with the Player filter set to that player.
- **Insights dashboard "What stands out":** one nameless line, "N players have no award yet this season. Awards →",
  only when at least 3 players have an award and at least 2 have none. (The drawing's "16 players" is a typo; the
  demo count is 6.)
- **Never:** rank, sort by fewest, "due". Roles: the same people who give and read awards today. No new stored data.
- **Defects folded in (owner 2026-12-06):**
  1. A treasurer can give an award but cannot open the Awards report in Insights — make the two doors agree (decide
     from the role rules which side is wrong; say which in the build hand-off).
  2. A retired shared award reads as just "Award" on past awards — past awards keep the award's name.
  3. Removing an award from the schedule asks "Undo MVP for…?" whatever the award is — name the actual award.
  4. Help calls the report "Who's earning it?" — it says "By player", the screen's word (this is P3's last line too).

### Stage 3 · Goals that cannot go quiet (L1–L4)

- **Skills & goals overview, Goals card:** the green "no reviews due" label shows only when at least one working goal
  has a review date; a due review still shows red. A "+ Add goal" button on the Goals card (white, small, right of the
  card's "Coverage →"; the screen's one lime button stays "+ Start session"), so the team home tile "Set a focus for each
  player" leads somewhere a goal can be added. (Corrected 2026-12-08 to the drawing; this line had recorded it as lime.)
- **Needs attention:** one amber line, "10 goals have no review date / Ava Mendoza, Chloe Tremblay, Maya Okafor,
  Harper Lindqvist and 6 more / Coverage →": up to 4 players in roster order, gone at zero, never counts a goal added
  with a first review date.
- **Add a goal from the overview:** a "Player" field, two-line list ("1 working goal" / "No goal being worked on"),
  roster order; absent when opened from a player page. A "First review" dropdown: In two weeks / **In a month
  (preselected)** / No date, with a helper such as "Review on Jan 6. Change it later from Review goal." Only while a
  goal is being added; Edit wording does not get it.
- **Coverage › Current focus:** a "Last reviewed" column between Status and In a plan: a date, "Not reviewed yet", or
  a dash with no working goal. Phone: a second line under the name. No sorting.
- **Never:** "stale", "overdue". Goals still do not carry into the next season.
- **Roles:** overview and Coverage for anyone with Skills & goals; "Add goal" for the head coach and development-edit
  staff only.

### Stage 4 · An award reaches the player (R1–R2) — `/legal` first

- **Gate:** the `/legal` review runs and its findings are applied or put to the owner **before** any build. It must
  see the version with the team's logo (below). The Season Wrapped share card is the precedent to test, not a pass.
- **Doors:** the award's own window on both sizes — no icon in the row (the desktop row's print · pencil · bin left
  the row 2026-12-08; it opens the Edit award window). On a desktop, "Share as a picture" then "Print certificate" end
  the Edit award window's body, and Remove award stays alone at the foot's left (D5, 2026-12-08, amending the same
  day's foot); on a phone, Share sits above "Print certificate" in the award's sheet. No door for a player who has left
  the roster (L3) or who carries the "Leave out of share pictures" mark (L4); Print stays for both.
- **"Share this award" window:** a 1080×1080 picture in the Season Wrapped share card style: team and season, award,
  "Ava #7" (first name and number only), occasion and date, "Made with FieldLogicHQ". "Include your note" unticked by
  default; ticked, the note is added in quotes, with a warning (never a refusal) when it names another rostered player
  (L2). Share where the device can share a picture file, else Save picture (D4). Words and the rest: the Stage 4 prompt.
- **Ruled 2026-12-08 after Part 1 (all as recommended):** L1 one five-part rule for every picture that names a child
  replaces the keepsake card's "no second surface"; L4 a per-player "Leave out of share pictures" mark (the stage's one
  migration); D1 true team colour, text picked; D2 Season Wrapped and the keepsake follow; D3 the logo on a white tile.
  Full table: [COACH_AWARDS_GOALS_STAGE4_BUILD_PROMPT.md](COACH_AWARDS_GOALS_STAGE4_BUILD_PROMPT.md) Part 1.
- **Team colours and logo (owner note on R1, 2026-12-06):** the picture wears the team's colour and its logo when it
  has one. Logo order is the one team paper already uses: the team's document crest, else the club's logo, else none.
  The crest is settable only on plans with document branding, so other plans get the club logo or no logo. Check the
  white/dark text against the team's colour so a pale team colour still reads.
- **Nothing is stored, FieldLogicHQ sends nothing,** no family list is touched.

### Stage 5 · Past awards keep their promise (P1–P3)

- **Closed-season page (as redrawn and ruled 2026-12-09, S1–S3 and calls 1–4 in §7):** a collapsed "Awards" shelf after
  "The roster", closed by default, showing "N awards". Open: "What you gave", one line per kind with its count first
  ("4 Player of the Game") and its own "Print certificates" link (one certificate per player who got it); then a flat
  table, newest first: Date / Player / Award with what it was for. A player who left reads "Left during the season"
  (The roster's words). No note on the shelf (the certificate prints it). Nothing in a row opens. No awards = no shelf.
  Seen only by staff who can open Awards (`canManageAwards`; a money-only treasurer cannot).
- **Printing:** Print opens the existing certificate page with that season's year; with a year it reads the awards and
  the season's NAME from the history route, and Back returns to that season's page. The page is the gate's third record
  path (Coach Season Gate) and joins `HISTORY_PAGES`.
- **Year parameter:** the shelf and any route it calls join `HISTORY_ENDPOINTS` (the build-enforced look-back list);
  nothing else learns a year.
- **The sentences (P3, shelf built):** Start next season → "Awards stay with the season they were given in. Read and
  print them from that season's page."; the Help Awards article's post-season certificate sentence names the shelf;
  the Season's End notice → "…the results, the roster, the awards, the practices and how it added up."

## 7. Owner calls — RULED 2026-12-06 (all as recommended)

| Ask | Ruling |
|---|---|
| G1 A goal can name the test or skill that shows it | Build as drawn |
| G2 Where "Shown by" sits | Inside More |
| G3 A target number on a goal | Not in this round |
| A1 Whole roster replaces the ranked leaderboard | Replace it |
| A2 A last-given date beside each player | A date, roster order, no sorting |
| A3 Player filter; player page link lands on that player | Build |
| A4 Give window shows each player's last award | Build as drawn |
| A5 One nameless Insights dashboard line | Build |
| L1 "Add goal" on the Goals card | Build as drawn |
| L2 A first review date when a goal is added | Offer it, "In a month" chosen |
| L3 Count no-date goals; green label stops covering | Both, as drawn |
| L4 "Last reviewed" on Coverage › Current focus | Build |
| R1 A share image for one award | Build after the `/legal` review — **note:** in the team's colours, with its logo when it has one |
| R2 The coach's note on the image | Off unless ticked |
| P1 Awards shelf on the closed-season page | Build as drawn |
| P2 Certificates from a closed season | One award at a time, from the shelf |
| P3 The sentences about past awards | Correct them |
| 2026-12-09 · Drawing for the shelf | A short redraw first ([drawing](https://claude.ai/artifact/3N67MBwsN8dqsDyBGd9WVA)) |
| 2026-12-09 · How a closed season prints | Reuse the certificate page, reading the season from the history route |
| 2026-12-09 · What one Print prints | One kind at a time, one certificate per player who got it |
| 2026-12-09 · Who sees the shelf, and names | Staff who can open Awards; full roster names |
| 2026-12-09 · S1 a player who left | "Left during the season", The roster's words |
| 2026-12-09 · S2 what you gave | One line per kind, count first, Print beside it (no dotted line) |
| 2026-12-09 · S3 the coach's note | Not on the shelf; the certificate prints it |
| O1 Order of the stages | As listed |
| — The four small defects | Into Stage 2 (owner, same day) |

## 8. Out of scope

Review items 6–8 from the original review (sport starter test sets, tidier test management, the printed handout). The
scouting banner is unchanged. A target number on a goal (G3).

## Progress

- 2026-12-06 — deep dive published; all 18 asks ruled; board project created with this plan and its brief. Nothing
  built. Next: Stage 1 on the owner's go.
- 2026-12-07 — **Stage 1 built on dev** (owner go 2026-12-07, all five build calls accepted as recommended). Migration
  610 on dev (goal `shown_by_type_id`; the review's kept result as a copy: name, result in words, the result's date; shape
  settled with /db — words, not number + unit, because a range test's result is a count). Built: "Shown by" under More
  in Add a goal / Edit the goal (retired left out, a goal's own retired choice kept); the Shown by block on the open goal
  (four columns on a computer, label/value rows on a phone); the Review the goal sheet's quiet block and footnote; the
  kept result in the goal's history; the Player progress line for a working goal. One home for the facts
  (`lib/goal-shown-by.ts`, through `progressSeries`); the server works the kept result out at save. **Build calls
  (accepted):** (1) a review that kept a result reads as a review even with no note; (2) deleting a never-used definition
  unlinks a goal (SET NULL) rather than being refused; (3) no result yet → "No result recorded yet" / "No rating yet",
  nothing kept; a skill's link reads "…progress on this skill →"; (4) a retired test stays on a goal that names it;
  (5) an edited review keeps what it kept. Help: the player article (Shown by, Review goal) and Player progress (the goal
  line); the build prompt's `premium-development-review` is the SESSION review article and was left alone. New guard
  `tests/unit/goal-shown-by.test.ts` (facts, kept copy, history, readers, and the never-grades words). Committed `10e5d6243` 2026-12-07 (with the clean-up below). Next: the walk;
  migration 610 to production before the code.
- 2026-12-07 — **Stage 1 cleaned up, reviewed and legal-checked on dev.** /simplify: one home for the facts, a range
  test's change given in parts (no dotted join in a cell). /review (high-risk, four lenses) fixed: no progress link for a
  player off the roster (it would have opened another player's report); the review sheet re-reads before it shows the
  result it will keep; the delete-a-test message says a goal stops showing it; help search and the popular development
  question; the review's all-or-none database rule (610 re-applied on dev); a malformed id refused rather than a 500.
  /legal: keeping the copy is consistent with the Privacy Policy and Data Terms, no text change owed
  (`docs/agents/legal/GOAL_REVIEW_KEPT_RESULT.md`); the Remove review message and help say the copy goes with the review.
  **Owner questions (neither holds the build):** (a) a review **dated back** still keeps the latest result, whose own date
  the history line states. Recommend: leave it, it is what the coach was looking at. (b) taking a wrong kept result off a
  review means removing the whole review. Recommend: leave it until a coach asks.
  Walk §635 published ([the walk](https://claude.ai/artifact/VDqAZZTEd1EzVKb8HPkSDt), saved copy
  [COACH_AWARDS_GOALS_STAGE1_WALK.html](COACH_AWARDS_GOALS_STAGE1_WALK.html)); the layout check on the player and metric screens: no new findings.
- 2026-12-07 — **Walk §635 PASSED, 49 of 49** (owner paste-back, no notes). **Both owner questions RULED as recommended:**
  (a) a review dated back keeps the latest result; (b) a wrong kept result comes off only with its review, until a coach
  asks. Nothing in the build changes. Owed: migration 610 to production before the code, on the owner's go. Next:
  Stage 2 on the owner's go.
- 2026-12-07 — **Stage 2 built on dev** (owner go 2026-12-07, "go on Stage 2"). No migration, no new stored data. One
  home for the facts (`lib/awards-by-player.ts`): By player replaces the Leaderboard (whole roster in roster order,
  jersey number, chips, Last given; no rank, no Total; a former player below the roster only with an award, under "No
  longer on the roster"); the count line reuses Coverage's sentence; the Award filter keeps every player's row ("None
  yet this season", the column headed by the one award); a Player tick-list filter narrows both tables and is what a
  player page's "When each was given →" now lands on (`?player=`); Print N certificates prints the chosen players only
  when the Player filter is set (`&players=` on the certificate page). The Give window's Player field is the For
  field's two-line list (last award + its date, or "No award yet this season"; roster order); the player page reads
  Award / Last given / Times, newest first. The dashboard line ("N players have no award yet this season. Awards →",
  ≥3 with, ≥2 without) is passed by the Insights dashboard only, never the Sunday digest. **The four defects:**
  (1) **the treasurer — the GIVING side was wrong:** `canManageAwards` is now the Insights door's own non-money rule
  (owner ruling 3, 2026-08-18: Insights is player statistics, the treasurer's home is Money); a money-only treasurer
  no longer gives, edits or prints awards, and the player page shows "When each was given →" only to someone the
  report admits. This closes COACH_STAFF_ACCESS_REVIEW.md question 4b, open since 2026-09. (2) A retired club-wide
  award keeps its name on past awards (the readers that name past awards take retired shared types; the pickers
  still do not), its awards show in the Award filter, and editing such an award no longer refuses its own type.
  (3) The schedule sheet's remove question is the Awards screen's (`removeAwardQuestion`): "Remove Ava's Hustle
  Award?" / "This can't be undone." (4) Help says "By player" and Insights → Awards; "Who's earning it?" is gone from
  every article (kept as a search word). **Build calls:** (a) with the Player filter set the count line is not shown
  (a count of the coach's own pick says nothing); (b) the Player filter carries no count beside a name (A2's rule);
  (c) the Sunday digest does not carry the awards line (A5 drew the dashboard only). Guard
  `tests/unit/awards-by-player.test.ts`. Typecheck clean; 22,201 of 22,209 unit tests (the 2 failures are another
  session's unsaved Milton seed script). Next: /simplify, /review, then the walk.
- 2026-12-07 — **Stage 2 cleaned up and reviewed on dev** (/simplify, four angles; /review, high-risk, four lenses; no
  critical or high finding, no cross-team read, every award write behind the narrowed rule). **Fixed:** (1) the Player
  filter was silently set by Attendance and Development, which write a `player=` of their own on the same hub — only the
  Awards address seeds it now; (2) the dashboard line kept its old number after an award was given on the sibling tab —
  re-read on each visit to the Dashboard; (3) a filter that left nothing drew headings over an empty table — "No awards
  for these choices."; (4) two awards from one day could swap places on the player page; (5) help: a money-only
  treasurer does not open Insights or give, edit or print awards (the staff article said Insights opened); certificates
  are one page per time given, not per player; (6) past awards are now named by the type ids they hold
  (`getRepAwardTypesByIds`, replacing the `namesPastAwards` switch), so the duplicate-award message names a retired club
  award too; (7) the data dictionary, the capability comment and staff-access question 4b now say the narrowed rule.
  Tidy-ups: the count line, order note, award label and name join reuse the existing helpers (two files joined the
  stage by a line each: `lib/development-report.ts`, `lib/rep-season-wrapped.ts`). Typecheck clean; 22,212 of 22,220
  unit tests, 6 skipped, the 2 failures from another session’s unsaved Milton seed script.
  **Left as built, found in review (none holds the walk):** a money-only treasurer still READS a player’s awards on the
  player page (a walk question); with only one award type ever given there is no Award filter, so no "Print N
  certificates" (as before this stage; a walk question); with no awards at all the screen says "No awards given yet"
  rather than listing the roster; the Player filter stays set when the coach changes tabs and comes back (the pill names
  it), and a player-page link’s filter returns on Back or refresh; the phone’s award sheet still words a departed player
  "(not on the roster)"; a retired club award cannot be tapped back to once another is picked on the phone sheet.
- 2026-12-07 — **Stage 2 committed `eef885acc`** (the treasurer change named as a behaviour change); dev server
  restarted. **Walk §639 published:** [interactive walk](https://claude.ai/artifact/GdGHpf7vbnD64jivTZKapt) ·
  [repository HTML](COACH_AWARDS_GOALS_STAGE2_WALK.html) (49 boxes, walks A–I with a tidy-up, three questions: keep the
  treasurer narrowing; their read on the player page; Print certificates when only one kind has been given). Dev
  fixture added for it: a retired club-wide award and one award of it to Morgan Left on UAT Test Team. `check:layout`
  not run (the saved coach sign-in is signed out; repairing it signs every other session out). Next: the owner’s walk.
- 2026-12-08 — **Walk §639 PASSED, 49 of 49** (owner paste-back, no notes). **All three questions RULED as recommended:**
  (1) the money-only treasurer stays out of giving awards; (2) their read of a player's awards on the player page stays;
  (3) offer "Print N certificates" when a team has only ever given one kind. **(3) built on dev the same day:** the print
  link takes the one chosen award, or the only kind given; By player's heading and count line still read unfiltered; help's
  certificates answer says so. Award tests 95 of 95, typecheck and spelling pass; not seen in a browser. Stage 2 is
  complete. Next: Stage 3 on the owner's go.
- 2026-12-08 — Stage 3 build prompt written ([COACH_AWARDS_GOALS_STAGE3_BUILD_PROMPT.md](COACH_AWARDS_GOALS_STAGE3_BUILD_PROMPT.md)),
  with three owner calls found in the code (no Goals card before a first session; "Overdue" and "every goal is reviewed"
  on the overview; one "Last reviewed" cell for two goals). Nothing built.
- 2026-12-08 — **Stage 3 built on dev.** Owner calls 1–3 ruled as recommended the same day (recorded in the build
  prompt): a quiet "+ Add goal" on both getting-started cards; "Due: <name> and N more" and the all-clear "no review is
  due…"; one Last reviewed cell = "Not reviewed yet" if any working goal never was, else the oldest of the goals' latest
  reviews. No migration. Built: the Goals card's small white "+ Add goal" (head coach and staff with the Development and
  Internal notes grants, `canWriteDevelopmentGoals`); the window's Player field (the Give window's two-line list) from the
  overview and First review (In two weeks / In a month chosen / No date, with "Review on …") whenever a goal is added,
  never on Edit wording (the edit PATCH carries no `reviewOn` key at all); the green label only over a dated working
  goal; the amber "N goals have no review date" line after the session lines, counted, opening Current focus; Coverage ›
  Current focus "Last reviewed" (desktop column, a second line under the name on a phone), from one paged read of the
  team's reviews on the `?plans=1` board read behind the goals gate. One home for the rules
  (`lib/development-goal-review-dates.ts`); guard `tests/unit/goal-first-review.test.ts`. Help: the layout, player and
  Coverage articles and the popular development question. **Build calls (from the prompt, taken):** "1 goal has no
  review date"; four or fewer players all named; "and N more" counts players, the headline goals; no helper under "No
  date". Typecheck clean; 22,310 of 22,318 unit tests (the 2 failures are another session's unsaved Milton seed script).
- 2026-12-08 — **Stage 3 cleaned up and reviewed on dev** (/simplify, four angles; /review, high-risk, four lenses; no
  critical or high finding, no permission or cross-team leak). **/simplify changed:** the first review date left the
  goal's wording values and travels only with an add, so Edit wording cannot send one; the tag list is read when the
  window opens, not on every visit; the Last reviewed rule is one function; small reuse. **Declined:** sharing the add
  call with the player page (they do different things after saving); memoizing the player list; merging the phone second
  line into the shared card line (its ink would change); dropping the "dates were read" flag (it stops a false "Not
  reviewed yet"). **/review fixed:** (1) a save from a getting-started card showed nothing — it now says "Goal added for
  <name>. Open it →" (**not drawn; check it on the walk**); (2) a team with no players was offered "+ Add goal"; (3) on a
  phone the second line sat over the name's tap area; (4) help said the date changes only in Review goal — editing or
  removing a past review can change or clear it too. Typecheck clean; 22,307 of 22,316 unit tests, 6 skipped, 3 failures
  none of this stage's (two from the unsaved Milton seed script, one from `8365de5ff`'s "See the permit" door count).
  `check:layout` not run; not seen in a browser.
  **Owner questions (none holds the walk):** (a) a coach with Development but no Internal notes reads "No goals set yet"
  and "no review is due" about goals hidden from them. Recommend: say goals are hidden from them and drop the review
  clause. (b) the amber line's Coverage → names only four players and Coverage has no next-review date, so it does not
  show which goals lack one. Recommend: judge it on the walk; if it does not help, add that date to Coverage. (c) the "no
  result" line under it joins names without "and". Recommend: match the amber line.
  **Left as built:** editing or removing a review can take a first review date with it (known before the build; say it in
  the walk); a new goal's default date prints on the family handout (same); a coach without the Schedule grant cannot add
  a new focus tag from the window, and is not told why (the player page does the same); the getting-started "Add goal"
  link has no phone tap floor, like the links beside it; the player list does not hand focus back after a pick (shared
  control); if the re-read after a save fails, the old figures stay with the load error.
  **The certificate paragraphs in help are NOT in the Stage 3 commit:** Stage 2 item (3)'s code was not committed.
  Committed `c0fdb74a5` 2026-12-08. Next: the Stage 3 walk.
- 2026-12-08 — **Stage 3 walk §644 published:** [interactive walk](https://claude.ai/artifact/YAty7sp4KbFGis6Z7DqSTd) ·
  [repository HTML](COACH_AWARDS_GOALS_STAGE3_WALK.html) (47 boxes, walks A–H, the four questions above). On **UAT
  Standalone Team** and its No Metrics sister team rather than UAT Test Team, so no plan switch is needed. Added to
  dev: seven undated goals and four past reviews; the session removes them and the walk’s own goals when the summary
  comes back (`.probe/cag3-tidy.mjs`). No product code changed. Next: the owner’s walk.
- 2026-12-08 — **Walk §644 PASSED, 47 of 47** (owner paste-back, no notes). **Ruled:** (a) as recommended, say the goals
  are hidden and drop the review wording; (b) Coverage → was enough, no next review date on Coverage; (c) as recommended,
  "Ana, Ben and Cy"; the getting-started confirmation line stays. **(a) and (c) built on dev the same day:** the Goals
  card without Internal notes reads a dash and "Goals are hidden from you. They need Internal notes."; its "Coverage →"
  is not drawn for them (build call: it opens a view without goals); the all-clear drops "no review is due"; one naming
  rule for both amber lines (`attentionNames`). Goal tests 25 of 25, spelling passes; typecheck shows one error, in
  another session's tournament-archive work; not seen in a browser. The walk's dev data was removed. Stage 3 is
  complete. Next: Stage 4 on the owner's go, after `/legal`.
- 2026-12-08 — **Committed `d5ba07707`:** the two §644 fixes and the §639 certificate link with its two help passages.
- 2026-12-08 — Stage 4 prompt written ([COACH_AWARDS_GOALS_STAGE4_BUILD_PROMPT.md](COACH_AWARDS_GOALS_STAGE4_BUILD_PROMPT.md)):
  Part 1 draws the logo version and runs `/legal`, then stops. It raises a question no ask covered: the keepsake card's
  own header forbids a second picture that names a child. Nothing built.
- 2026-12-08 — **Stage 4 Part 1 done; nothing built.** The picture drawn for the first time in the team's colour and logo
  ("Award Share Picture", https://claude.ai/artifact/7NjVeJtXuHAnwuzPk6BigY, saved copy
  [COACH_AWARDS_GOALS_STAGE4_SHARE_PICTURE.html](COACH_AWARDS_GOALS_STAGE4_SHARE_PICTURE.html)), `/design` applied, then
  `/legal` on the drawings ([COACH_AWARD_SHARE_PICTURE_REVIEW.md](../../agents/legal/COACH_AWARD_SHARE_PICTURE_REVIEW.md)):
  buildable as drawn with four musts, no new policy version. Nine calls put to the owner (L1–L4, D1–D5), listed in the
  build prompt's Part 1 record; the §3 line "An award never leaves the portal" (§2) and the 2026-07-09 rule change with L1.
  Next: the owner's answers, then Part 2.
- 2026-12-08 — **The nine calls ruled, all as recommended** (table in the build prompt's Part 1). The prompt's Part 2
  is rewritten as the build to run: true colour and logo on all three pictures, Share and Print in the Edit window's body,
  the note warning, and the "Leave out of share pictures" mark (one migration; its frame is drawn before it is coded).
  Next: Part 2 in a fresh chat, on the owner's go.
- 2026-12-08 — **Stage 4 Part 2 built on dev; not committed, not seen in a browser.** The Edit award window ends its
  body with "Share as a picture" then "Print certificate" (Remove award alone in the foot); the phone's award sheet has
  Share above Print; the schedule's game window opens the same window, so it has the door too. "Share this award" makes
  the 1080×1080 picture in the browser (`lib/award-share-picture.ts`, `components/coaches/AwardShareWindow.tsx`), with
  the note off until ticked, the line under the tick, the L2 warning, and Share or Save picture by what the device can
  do. One look for all three pictures (`lib/share-picture-look.ts`, whose header is now the five-part rule's one home,
  §3): true colour, text picked, the logo on a white tile; Season Wrapped and the keepsake follow, on screen and in the
  picture. The L4 mark: migration **620** (`rep_roster_players.leave_out_of_share_pictures`, applied to dev; **production
  needs 620 before this code is promoted**), the player page's Safety section ("Share pictures", drawing tab 7), carried
  by a roll-forward; it hides the door and takes Wrapped's Most awarded tile off the picture only. Guard test
  `tests/unit/award-share-picture.test.ts`; help (a new "Can I share an award as a picture?" answer, the Edit window's
  doors, Season Wrapped and the keepsake); the Privacy §5 sentence listed as owed in `LEGAL_INDEX.md`. **Build calls,
  for the owner:** the club's logo goes on the picture on every plan, while the crest stays on document-branding plans
  (team paper itself shows no logo below those plans); the L2 warning counts only a capitalised word, so "will" is not
  Will (a name opening a sentence can still warn); the mark is set by a coach who can edit the roster, and the club
  side cannot set it (its roster is read-only); a free-text team colour that is not a colour now falls to the club's
  colour on Wrapped and the keepsake too; the family's keepsake gets the team crest (it had none before). `/legal`
  re-check of the built work: all four musts met, no must-fix; its "word for word" should is fixed (a long note shrinks,
  never cut). Walk §647 published ([COACH_AWARDS_GOALS_STAGE4_WALK.html](COACH_AWARDS_GOALS_STAGE4_WALK.html), 45 boxes,
  three questions). Next: the walk, then the owner's word on a commit.
- 2026-12-09 — **Walk §647 PASSED 45 of 45** (no notes). All three questions ruled as recommended: club logo on every plan
  (crest on document-branding plans only); the note warning counts capitalised words only; the warning reads today's roster
  and the mark belongs to the team. Nothing to build. Walk data tidied on dev (`.probe/cag4-tidy.sql`, plus the crest the
  walk left on UAT Standalone Team). **Stage 4 committed `c7119ff0d` 2026-12-09** (owner's go); production needs migration 620 before the code.
  Typecheck clean; the full test run's only failures are in other sessions' areas (club schedule parts, house league permit
  window, Stripe-mode allow-list). Left out of the commit because other sessions' work shares the file: the schema snapshots,
  `memory/reference_db_schema.md` and the artifact cleanup queue note.
- 2026-12-09 — **`/review` of `c7119ff0d` and its two release blockers fixed** (owner's go, own commit). (1) Season Wrapped now
  reads the "Leave out of share pictures" mark by CHILD across the team's seasons, so a mark set after a close or on next
  season's entry reaches an earlier season's picture (a closed entry is read-only); it only ever adds. (2) The player page's
  autosave sends the tick only when the coach changed it, so a stale tab can't clear it and a database without migration 620
  can still save a player edit. Left as Lows: colours at the foot of the picture, the Wrapped medal and button on lime teams,
  an unbroken long word in a note, caseless-script names in the note warning, a silent download on a non-cancel share failure,
  the keepsake's crest sent inside the page, no record of who ticked the mark (owner question).
- 2026-12-08 — **Added outside the ladder: "Who is it for?" on tests and skills** (owner report from the player page,
  drawn then ruled "build it now"; the decision is in `memory/design_decisions.md` 2026-12-08). Built on dev: migration
  622 (`for_positions`, applied to dev), one rule in `lib/test-audience.ts`, the definition window, Metrics list, player
  page, Coverage, Team progress, help. The same report also fixed the crowded "Not yet recorded" line and the empty past
  season fold. Owed: the owner's browser check; migration 622 to production before the code.
- 2026-12-09 — **Stage 5 built on dev; not committed, not seen in a browser.** Part 1: the open shelf redrawn
  ([COACH_AWARDS_GOALS_STAGE5_SHELF_DRAWING.html](COACH_AWARDS_GOALS_STAGE5_SHELF_DRAWING.html)), `/design`'s eight fixes
  applied, all seven calls ruled as recommended (§7). Part 2: a GET-only `season-awards` history route
  (`canManageAwards`, scoped by that season's roster, players who left included) in `HISTORY_ENDPOINTS`; the Awards shelf on
  Season's End; the certificate page reads a year (awards and the printed season name from that route; Back to that
  season) and is the gate's third record path; every list of what the closed page holds names the awards, and the Help
  Awards article tells the truth about printing. No migration. Walk §649 published
  ([COACH_AWARDS_GOALS_STAGE5_WALK.html](COACH_AWARDS_GOALS_STAGE5_WALK.html), 27 boxes); dev fixture
  `.probe/cag5-fixtures.sql`, tidy `.probe/cag5-tidy.sql`.
- 2026-12-09 — **Walk §649 PASSED 27 of 27** (no notes). Both Stage 4 review questions ruled as recommended: a "leave out"
  mark set later reaches past seasons' pictures, and a stale player-page tab must not clear it. Nothing to build: both are
  already on `dev` in `103561dbf`. Walk data tidied on dev (`.probe/cag5-tidy.sql`, counts checked). Stage 5's `/simplify` and `/review` pass
  ([COACH_AWARDS_GOALS_STAGE5_CLEANUP_PROMPT.md](COACH_AWARDS_GOALS_STAGE5_CLEANUP_PROMPT.md)) is the next line. Then the release of Stages 1–5: migrations 610 and 620 on production before the code.
- 2026-12-09 — **`/simplify` then `/review` run on Stage 5**, then **Stage 5 committed `7a09c93d6`** on the owner's word (code, tests, help and wording; 18 files, no migration; proved in a clean checkout: typecheck clean, 115 tests pass). `/simplify`: the certificate's own
  award type and the new season award type now share one definition, and the Awards panel calls the shared "what it was
  for" helper directly instead of through a local alias (the one test that pinned the alias follows); the shelf's per-kind
  count is not a duplicate of `lib/awards-by-player.ts` (that groups per player), so it stays. `/review`: one real find,
  fixed. A coach whose team is between seasons, opening an old year-less certificate link (a bookmark or history entry
  from the Awards screen), now lands on the closed season's page as before Stage 5, not on "No access"; the gate lets the
  certificate page through only when the link names a season, which the shelf's Print always does. Nothing a coach sees
  on the walk changed (walk not republished). Read and found sound: the certificate's access answer with and without
  `?year=`, a coach with a live season opening an older year, the gate's exact-path match, the shelf's quiet failure, the
  route's roster scope. Gate: the three guard tests 66 of 66, typecheck clean, spelling clean; the full unit run's only
  failures are in other sessions' areas (club schedule parts, house league permit window, Stripe-mode allow-list,
  platform-admin console record, and the team-move table list now naming `club_site_staff_requests`).
- 2026-12-09 — **Privacy words for the award share picture drafted and owner-approved** (`/legal`; draft
  `docs/agents/legal/drafts/PRIVACY_POLICY_AWARD_SHARE_PICTURE_ADDENDUM.md`, not rendered, no version bumped). All three
  calls ruled as recommended: fold into the 2026-12-06 Privacy file if the Stage 1–5 release promotes it; the Season Wrapped
  and keepsake sentence is in; the "Made with FieldLogicHQ" credit stays a plain line. Data Terms and Terms need no change.
  Owed at the release: put the words into the Privacy file, recompute its fingerprint, run the legal tests.
- 2026-12-09 — **Project closed by the owner.** Stages 1 to 5 built, walked and committed on `dev` (Stage 5 `7a09c93d6`);
  the stage ladder is complete and the work goes out with the next release. Nothing is left to build. Leftovers, kept as one
  line under Chores in `TODO.md`: the release itself (migrations 610, 620 and 622 on production before the code, 622 being the
  "Who is it for?" change added outside the ladder); the award share picture's Privacy words into the Privacy file (recompute its
  fingerprint, run the legal tests); the owner's browser look at "Who is it for?"; and the Lows recorded as left as built above.
  Plan, brief, prompts, walks and drawings moved to `docs/projects/archive/`.
