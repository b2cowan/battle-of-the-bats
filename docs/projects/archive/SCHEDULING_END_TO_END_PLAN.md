# Scheduling, end to end — plan

> **Closed by the owner 2026-12-16.** Everything built is live. What was not built or asked is in `docs/projects/IDEAS_BACKLOG.md`.

**Owner rulings 2026-11-27** (all binding; §2). Walk, findings and drawings:
[SCHEDULING_END_TO_END_WALK.html](../active/SCHEDULING_END_TO_END_WALK.html), artifact
https://claude.ai/artifact/BJDG47ant8E6a2VLHkfa7G (round 2, after the /design check). PM brief:
[SCHEDULING_END_TO_END_PM_BRIEF.md](SCHEDULING_END_TO_END_PM_BRIEF.md). Status lives on the board (`scheduling-end-to-end`).
**Production:** Stages 1 to 6 on prod 2026-12-01 (`15eee28dc`, job 298), with their migrations (570, 575, 577 among them);
dated notes below that say production waits for the promote were written before it.

## 0. Why this exists

The owner asked for a walk of scheduling from a town permit to a family's calendar, from every seat, and then named the
part that matters most: **making the house league admin's life as easy as possible when building a schedule.**

What the walk found, in two sentences. Permits, the club's schedule and the house league schedule are three good tools
that each explain themselves, and no screen says they are one job, in what order, or whose turn it is. And the tool the
league admin builds with gives far less help than the other two schedulers: one choice, one draft, no start over, and a
per-team summary folded inside another window.

## 1. The owner's words

**The ask (2026-11-27):** "do a detailed walkthrough of how we schedule games and practices from end to end, starting at
permits, to the club allocating time, to the house league admin allocating times to games and practices, to publishing.
is the workflow clear to all users? is anything missing? are we showing the right screens? for a first time user, is it
clear how the process works? is it flexible enough to accomodate different scheduling scenarios?"

**After round 1 (2026-11-27):** "the house league admin needs to be able to set the games/practices schedules for house
league once the permits have been granted and time allocated. they should be able to do it without permits if they want
to build a schedule outside of a permit like they can today. one thing I didn't see and is the part I am the most curious
about is improving the user experience and information presented to the house league admin who is creating the schedule.
is it easy for them to understand how to generate games/practices? can they see summarized information after a schedule is
made like the club admins can on the scheduler (i.e. number of games for each team, number of distinct opponents for each
team, number of games/practices scheduled for each, etc.). that is the main part of the workflow that I am concerned with
the most, making the life of the house league admin as easy as possible when building these schedules."

**The ruling (2026-11-27), on the 17 asks of round 2:** "all as recommended, write the plan and PM brief, this looks much
better."

## 2. Rulings

Each ask's recommended option, as the asks page worded it. "Drawn" names the screen on the artifact (tab 3 holds D–G,
tab 6 holds A–C).

| # | Ruling | Drawn | Stage |
|---|---|---|---|
| 1 | **A By team view on the season's Schedule tab, as a fourth view, with a Team filter on the other three.** Four views means the white view switch becomes the olive View pill on this page (the standing rule: a switch holds three), as the club schedule page has it. | E | 2 |
| 2 | **A figures band on the Schedule tab once a division has games, on every view:** games, games each, open game slots, practices. Under the toolbar, about 72px. | E | 2 |
| 3 | **Generate games asks how many games each team plays, the first week, and at most one game a week.** The choices for games each are worked out from the division's time. | D | 3 |
| 4 | **Three scored drafts with a ticked list each, and "Three more drafts"**, laid out as the club's New schedule lays out its drafts. | D | 3 |
| 5 | **"Start over" removes a division's draft games after a question, and Generate games is offered again.** A draft only, never a published schedule. | not drawn | 3 |
| 6 | **"Generate the rest" places the games still to be played into time that arrives mid-season, as drafts.** | not drawn | 3 |
| 7 | **Practice time shows each team's practices before they are handed out.** | F | 4 |
| 8 | **Moving a game, or dating a postponed one, lists the division's open times, both teams free first.** | G | 5 |
| 9 | **Every division's schedule in one table on the season's Overview.** | G | 2 |
| 10 | **A league admin is free anywhere the club holds no permit. On a permitted place they use only the time the club gave, and can ask for more.** ⚖ Changed 2026-12-07 (simplicity pass ask 2, §2.1a): one rule for a coach and a league admin, told by default, the club's one switch refuses. | G | 6 |
| 11 | **A schedule outside a permit is built by "Add time of our own" in House league's time, then the same Generate games and Practice time.** One way to build, not two. | G | 6 |
| 12 | **A club one person runs: "Give this season time" opens from the season, straight into the short form.** | A (step one) | 6 |
| 13 | **The league admin sets each division's game length inside its game time.** A database review comes before it is drawn. | Stage 8 game-length drawing (S8·GL1–12 ruled 2026-12-06) | 8 |
| 14 | **The steps still to do show on the season's Schedule tab until the division has games; then the figures band takes their place.** | A | 7 |
| 15 | **A coach can mark a club-given slot as a home game. The time and place stay the club's.** ⚖ Widened 2026-12-07 (owner), see §5 Stage 8 "Rep home games": time the club gives a team is field time the coach uses as they choose; a home game on a permitted field is checked against the team's given time, warned or refused by a club setting; no permits, no change. | not drawn | 8 |
| 16 | **A "Schedules" permission the owner can give a member, the way Accounting is given.** | not drawn | 8 |
| 17 | **A club change to a team's practice reaches its families through the notice a coach's own change already sends.** Through /legal first. | not drawn | 8 |

### 2.1 Earlier rulings these change

A build session reading an older plan must not apply the older text unqualified. Pointers were added to the two plans
marked †.

| Earlier ruling | Where it is recorded | What 2026-11-27 changes |
|---|---|---|
| The amendment of 2026-10-27: "we can't have the house league people allowed to click any day or time before the club allocates the time they choose to allocate to them." | `HOUSE_LEAGUE_STAGE9_PLAN.md` §0h † | **Narrowed, not reversed** (10, 11). Its reason is a diamond the club holds a permit for and has not finished allocating. It still holds on a permitted place. It no longer reaches a place the club holds no permit for. |
| 9d2·3: Generate games "only pairs teams: once or twice through". | `HOUSE_LEAGUE_STAGE9_PLAN.md` §0h | Widened (3, 4): games each, first week, one a week, three drafts. It still never picks a day, time or place outside the division's game time. |
| 9d2·11: "A published division adds games one at a time." | `HOUSE_LEAGUE_STAGE9_PLAN.md` §0h | Amended (6): "Generate the rest" for time that arrives later. |
| 9d2·12: List · Week · Month. | `HOUSE_LEAGUE_STAGE9_PLAN.md` §0h | A fourth view, By team (1). |
| Who builds the club's schedules: owner and admin (Stage 11 Ask 3; the gate's own comment cites Ask 6). | `CLUB_PERMITS_AND_SCHEDULER_PLAN.md` line 221 †; `lib/club-schedule-gate.ts` | Amended (16): a Schedules permission a member can be given. |
| "Only the club can move or remove this practice." | `lib/club-schedule-words.ts:43` | **Unchanged.** Ruling 15 lets a coach say what a slot is used for; the time and place stay locked. |
| The club gives house league its time as a whole; the league admin divides it (9d2·15). | `HOUSE_LEAGUE_STAGE9_PLAN.md` §0h | **Unchanged.** |

### 2.1a Changed by the simplicity pass, 2026-12-07

All 14 asks of [SCHEDULING_SIMPLICITY_PASS_PLAN.md](SCHEDULING_SIMPLICITY_PASS_PLAN.md) were ruled as recommended (owner:
"i agree with your recommendations here"). Nothing below is built. A build session applies the right-hand column.

| Earlier ruling | Where it is recorded | What the pass changes |
|---|---|---|
| Ruling 10: on a permitted place a league admin uses only the time the club gave (refused otherwise). | §2 here | **One rule for a coach and a league admin** (pass ask 2): the club's time is the field and hours a permit holds; booking there on time not given is **told** by default; the club's one switch makes it a refusal. House league's own blocks still cannot be added on club time. |
| S6·1 (owner 2026-11-30): a venue is the club's on every date a permit there runs, whatever the day, hour or facility. S6·4a: a practice by hand there only on the division's practice time. | Stage 6 here; `lib/permit-time.ts` | **Narrowed** to the permitted field and hours, and the answer there is the one rule above: told by default, refused by the club's switch (pass ask 2). The build session works through each S6 refusal against it. |
| Rep ask 9: house league untouched. | §5 Stage 8 here | **Changed:** the same rule and the same switch reach house league (pass ask 2). The switch reads "Let coaches and house league book club time you haven't given them". |
| Rep ask 17, and the quiet line "Outside the club's permit for …". | §5 Stage 8 here; `lib/permit-words.ts` | **Reworded** (pass ask 3): only people who can open Permits read the word "permit"; everyone else reads a plain sentence about the club's time. Hours outside a permit stay unchecked. |
| Rep ask 11: "Call off" for a game or practice. | §5 Stage 8 here | **The word changes** (pass ask 6): "Cancel this practice" / "Cancel this game", undone by "Put it back". The act and the kept time are as ruled. |
| Rep ask 12: Trade and Give only while a practice. | §5 Stage 8 here | **Shown differently** (pass ask 6): a practice has three doors (Make it a home game, Cancel this practice, "Trade, give or hand back"); no act is removed; a game keeps "Make it a practice again". |
| Two calendar marks from the rep home games drawing. | The drawing | **One dropped, one reworded** (pass ask 9): "Home game on club time" goes; the other reads "Not 15U AAA's time". A booking on a date off says so on the booking; the day chip goes. |
| Board Ready stage 5 part 2: an event takes field time by ticking it in a list. | `BOARD_READY_STAGE5_P2_BUILD_PROMPT.md` | **Changed in two steps** (pass ask 5): first the list is retitled and an event's own time joins the clash check; later the list goes and saving an event on open club time takes it (its own drawing). |
| 2026-11-27 wording: Hand back and Take it back say nothing of families. | The club schedules plans | **Changed** (pass ask 8): every window whose act tells families says so in its foot, without promising delivery. |

### 2.2 Not ruled

- **A go to build.** "All as recommended" ruled the asks. No stage has a build go.
- **The order of the stages.** §5 is a recommendation by dependency and rework risk.
- **Ask 15a, answered 2026-12-06 (owner):** "Milton's rep teams use the town's diamonds, get their home games from their
  permits." So the diamonds do come through permits, not outside them, and the gap ruling 15 names is real. Ruling 15 stands as
  recorded and its drawing no longer waits. (One thing the words leave open, to settle in the drawing: whether those are the CLUB's
  permits, which the platform holds, or permits each team holds itself.) **Answered 2026-12-07 (owner):** the club's permits, "but I
  don't necessarily want to limit our functionality to the Milton use case". Ruling 15 was widened the same day (§5 Stage 8).
- **Every new sentence on the drawings.** They are placeholders; `/marketing` settles them at each stage.
- **Shapes that were never drawn** (5, 6, 13, 15, 16, 17, and the Stage 8 items). Each needs its own drawing and asks
  before it is built.
- **Questions that came up while planning** (owner calls, to be put with the stage's drawing):
  1. *A place the club schedules without a permit* (time typed into a club schedule). Ruling 10 says "holds no permit".
     Is time on such a schedule that the club has not given also the club's? (Stage 6.)
  2. *One number for games each.* **Ruled 2026-11-27 (S3·3, §5 Stage 3):** saving a draft makes its games each the
     division's plan in Schedule health.
  3. *Generate the rest on a published division.* **Ruled 2026-11-27 (S3·8):** the games wait in Changes to send.
  4. *Start over and practices.* **Ruled 2026-11-27 (S3·6):** every game in a draft division; never its practices,
     teams or game time.

## 3. What the walk found

Evidence is file and line as read on 2026-11-27. **O** = opened by the planning session. **L** = a helper's reading, a
lead: open the code before building on it.

### 3.1 The league admin's build (G)

| # | Finding | Evidence | |
|---|---|---|---|
| G1 | One choice (Once / Twice). No games each, first week, weekly limit or dates to skip. | `components/admin/kit/club/league/schedule/GenerateGamesWindow.tsx:281-314` | O |
| G2 | Games fill the earliest slots; the season's end is left open and never counted. | `lib/league-game-generator.ts:18-19` (header), `planGames` `:190-299` | O |
| G3 | One draft, identical every time (teams sorted by name, no randomness). | `lib/league-game-generator.ts:191-192` | O |
| G4 | No start over. Generate is offered only while a division has no game rows; no bulk delete. | `schedule/page.tsx:1241-1248`, `:1307`; `lib/league-generate-server.ts:63-67` (L) | O |
| G5 | "Schedule health N." alone in the check; a games-per-team rule set in health lowers it unexplained. | `GenerateGamesWindow.tsx:320-325`; `schedule/generate/route.ts:38,57` (L) | O |
| G6 | Before saving, a flat list of games is the only detail. | `GenerateGamesWindow.tsx:326-341` | O |
| G7 | Four traps: "N games a week" counts slots; the bye hint is by round while the warning is by week; giving time inside the window saves on Next; the page stays on the old division after saving another. | `GenerateGamesWindow.tsx:219-221`, `:133-146`, `:257`; `lib/league-game-generator.ts:168-181`, `:461`; `schedule/page.tsx:1495-1499` | L |
| G8 | The only per-team table is a fold in Schedule health, every division at once: Games, Home–away, Byes, Prime time, Places. | `LeagueHealthWindow.tsx:148-173`; `lib/league-schedule-health.ts:366-395` | O |
| G9 | Nothing counts opponents or how often two teams meet. | no "opponent" in `lib/league-schedule-health.ts`, `lib/league-game-generator.ts` | O |
| G10 | No one-team view. Views are List, Week, Month; the filter is Games / Practices. | `schedule/page.tsx:632-635`, `:866-870` | O |
| G11 | Practices are never counted. The preview before hand-out is one sentence; the plan's rows are computed and not drawn. **Closed by Stage 4 (2026-11-29).** | `PracticeTimeWindow.tsx:206-234` (the result; lines as of 2026-11-29, the old `:114-137` went stale with the 2026-11-28 layout); `lib/league-practice-time.ts:346-429` (`planPractices`; was `:236-307`) | O |
| G12 | House league's time has no totals: slots used by games against slots open. | `HouseLeagueTimeWindow.tsx:215-231` | L |
| G13 | No roll-up across divisions. The Overview's Divisions table is Born in, Players, Price, Early bird. | `DivisionsBlock.tsx:62-132` | L |
| G14 | "Pick one of its open times" with no list of them. | `lib/league-game-place.ts:48`; `lib/league-schedule-words.ts:98-99` (closed by Stage 5) | O |
| G15 | No swap and no drag; a form, one game. | `schedule/GameWindow.tsx:330-407` | L |
| G16 | A handed-out practice cannot be adjusted for one team. | `practices/PracticeWindow.tsx:18-20`, `:86-90` | L |

### 3.2 The chain, from all five seats (F)

| # | Finding | Evidence | |
|---|---|---|---|
| F1 | Venues come first and nothing says so; Add permit's Venue list has no door to the library. | `components/admin/kit/club/PermitWindows.tsx:396-401` | O |
| F2 | The club's setup steps are board, teams, coaches, public, budget. | `lib/club-setup-words.ts:6-14`; no "permit", "venue" or "schedule" in `lib/club-checklist.ts` | O |
| F3 | One door from a permit to a schedule, at the foot of the permit's window, owner or admin only. | `PermitWindows.tsx:681-682`, `:990-995` | O |
| F4 | Two dead ends on a phone: that door, and "Start one with New schedule." | `app/[orgSlug]/admin/schedules/page.tsx:89`, `:192` | O |
| F5 | The Permits list files a permit by the year it starts. | `lib/permit-server.ts:220` | O |
| F6 | A house-league-only club reads the rep-only sentence; the one naming both programs is unused there. | `lib/club-schedule-words.ts:88-89`; `schedules/page.tsx:189`, `:195` | O |
| F7 | Editing a permit's time under a live schedule gives no warning. | `app/api/admin/org/permits/route.ts:279-293` | L |
| F8 | One slot length per club schedule; a game is "the length of a slot". | `NewScheduleWindow.tsx:1241-1246`; `lib/league-game-generator.ts:434` | O |
| F9 | Only an owner or admin builds a club schedule. | `lib/club-schedule-gate.ts:21` | O |
| F10 | A club schedule makes practices only. | `supabase/migrations/326_the_club_hands_out_its_time.sql:579-582` | O |
| F11 | Only a final club schedule gives house league time; league admins hear by notification, not email. | `lib/league-time.ts:12-17`; `lib/league-time-handoff.ts:92` | O |
| F12 | An owner who runs the league is told "the club hasn't given…", with no door, on a desk only; "Give house league time" lands on the Schedules list. | `seasons/[seasonId]/page.tsx:286-296`; `schedule/page.tsx:1195`, `:1484` | O |
| F13 | House league's time, Practice time and Generate games are in the Tools menu. | `schedule/page.tsx:1299-1308` | O |
| F14 | Generate works once per division. | `schedule/page.tsx:1241-1245` | O |
| F15 | A make-up is re-dated by hand. | `schedule/GameWindow.tsx:487`, `:577` (closed by Stage 5) | L |
| F16 | Close a place leaves practices "Not changed here". | `lib/place-closure-window.ts:533`, `:547` | O |
| F17 | No check for a coach with two teams, or a team's practice against its game. | no "coach" in `lib/league-schedule-health.ts` | O |
| F18 | A league admin's game must be on game time; a practice can go anywhere. | `lib/league-game-place.ts:46`; `schedule/page.tsx:383-547` (L) | O |
| F19 | The older generator is still in the code. | `schedule/page.tsx:240-379`; `schedule/generate/route.ts:135` onward | O |
| F20 | After final, a rep coach's only move is Hand back. In flight: the fields project. | `lib/club-schedule-coach.ts:203-227` | L |
| F21 | A coach cannot see the club's open time. In flight: the fields project. | `lib/venue-clash-lookup.ts:263-289` | L |
| F22 | The coach's email says "slots", the screen says "practices". | `lib/club-schedule-words.ts:415-431`, `:668-671` | L |
| F23 | Publishing copies no coach; the coach's page is read-only. | `lib/league-schedule-mail.ts:38` | L |
| F24 | A rep family is told nothing the club does; two sentences say otherwise. | `lib/club-schedule-words.ts:48`, `:53`, `:431`; `lib/family-guardian.ts:40` | O |
| F25 | The public house league schedule has no team filter and no subscribe. | `app/[orgSlug]/league/[seasonSlug]/schedule/page.tsx:50-60` | L |
| F26 | One place for a family with a child in each program is behind the family sign-in. In flight: the family app. | `app/(consumer)/family/page.tsx:39` | L |
| F27 | Six phrases for telling people; "draft" and "part" mean three things each. | `lib/club-schedule-words.ts`, `lib/league-schedule-words.ts`, `lib/league-time.ts` | L |

## 4. The end state

**Build to the drawings.** The artifact's tabs 3 and 6 are the specification for everything marked drawn in §2; each note
carries a NEW / REWORDED / UNCHANGED tag. What follows is the same thing in words, for a reader without the page.

### 4.1 The league admin

- **Generate games, step 2** (the shipped 640px window): the division on the left and its team count on the right;
  *Each team plays* as a short list of rows (owner 2026-11-28, replacing the dropdown): every team once, every team
  twice, one a week for as long as the time lasts, each with its number of games, and another number with its field in
  the row. *First games* and *In one week, a team plays* are dropdowns, side by side. One line
  always says how many slots the choice uses, how many it leaves open and until when, and that a full season leaves none
  for a make-up. A choice that does not fit shows the amber notice at once with today's words, and the lime becomes
  *Give U12 more time*. The lime otherwise reads *Generate drafts*.
- **Generate games, the drafts** (the 1,024px window, the club's layout): cards down the left, each a name, a score out of
  100 and a line per measure (ticked, or amber); *Three more drafts* under them; the chosen draft read beside them by
  *By team*, *By week* or *Who plays whom* (three options, the white switch). The score is the Schedule health score. A
  problem every draft shares shows as an amber notice above the cards. Footer: what saving does, *Back*, *Save N games*.
- **The Schedule tab:** the view control is the olive View pill with List, Week, Month and By team. Under the toolbar, once
  the division has games, a four-figure joined band: Games, Each team, Open game slots, Practices. Practices is a door to
  Practice time for whoever runs the season; Open game slots is a door to their list when there are any. Things to look at
  stay on the Schedule health button.
- **By team:** one row a team: Games, Home, Away, Opponents ("5 of 5"), Late games, Practices, Next game, Against. A figure
  that is off is amber. A row opens the List with the Team filter set to that team. *Who plays whom* opens under the table.
  Team and Show are absent on this view. After games are played, Games reads as played and still to play.
- **Team filter:** on List, Week and Month, beside Division and drawn the same way.
- **Practice time:** under the result line, a row a team: Practices, and a count at each start time (with more than three
  start times: Earliest, Latest, In between).
- **A game's form:** under Where, *Open times for {division}* as rows to pick; picking one fills Date, Time, End time and
  Where. A row that would have a team play twice that day says so in amber and can still be picked.
- **House league's time:** a door at its foot opens a level, *Add time of our own*: Place, Days, Each slot, From, Until,
  First day, Last day; a line counts the slots; *Cancel*, *Add this time*. The time joins as Not given yet. On a place the
  club holds a permit for, it answers with the permit's name and *Ask for time*.
- **The season's Overview:** a *Schedules* section under Divisions: Division, Teams, Game time, Games, Schedule, Practices,
  Families told. Amber where something is still to do. A row opens that division's Schedule tab. Hidden while the season
  is getting ready.
- **The steps:** on the Schedule tab, for the division picked, until it has games: the steps still to do, drawn from the
  shipped "Before you open registration" checklist. Step one names who the admin is waiting on.
- **On a phone:** the band's figures are rows; By team joins Week and Month in the View drawer as a list of rows; windows
  are full screen.

### 4.2 The club admin

- **Permits, empty, with no venues:** "Add a venue first" and an outline door to the Venue library (the screen's lime stays
  Add permit). With venues: today's words plus what comes next. Add permit's Venue list ends with "Add a venue…".
- **Schedules, empty:** says where a schedule starts, that it gives three drafts, and that sending is a separate step. On a
  phone, where New schedule is absent by ruling, it says New schedule opens on a computer; so does the permit's door.
- **The setup page:** three steps join the five, on a plan with permits: Add your venues, Add your permits, Hand out the
  time. The same three appear in "Still to do" on an admin's Overview.
- **The club schedule's page:** once final and holding house league time, one quiet line says how much house league holds
  and what it has done with it, with a door to the season.

## 5. Stages

Recommended order. Each stage is its own build session with its own go.

### Stage 1 — Doors and words
**Covers.** Every dead end and wrong sentence, no new shapes.
- The Permits and Schedules empty states and the phone lines (drawn, tab 6 B). `app/[orgSlug]/admin/permits/page.tsx:300`,
  `lib/permit-words.ts:362-363`, `schedules/page.tsx:188-195`, `lib/club-schedule-words.ts:733-734`.
- Use the sentence that names both programs when there is nothing to schedule (`club-schedule-words.ts:89`).
- The Permits list shows a permit in every fiscal year it runs in, not only the year it starts (`lib/permit-server.ts:220`).
- "Give house league time" opens New schedule with House league ticked, the way an ask's door does
  (`lib/league-time-handoff.ts:134-145`), from `schedule/page.tsx:1195` and `:1484`. The owner's "no time" line on the
  season's Overview gets its door (`seasons/[seasonId]/page.tsx:286-296`).
- The two family sentences say what is true (`club-schedule-words.ts:48`, `:431`). `/legal` reads the new wording.
- Generate games' four traps (G7), and the dotted time line said as a sentence (`lib/league-time.ts:567-570`).
- Export on the season's Schedule tab is absent, not greyed, while a division has no games (`schedule/page.tsx:1282`).
- Remove the older generator (F19), **after** confirming no organization holds house league without the club's schedule
  (the three plans that carry one carry the other; check granted entitlements, counts only on production).
- Leads to open first: a permit saves with no blocks (`lib/permit-form.ts:84-94`); three refusals still say "Venue library"
  (`app/api/admin/org/permits/route.ts:58,145,276`); "field" used of gyms and courts in permit words.

**Closes** F1, F3–F6, F19, F22, G7, part of F12 and F24. **Gates:** `/marketing` for every sentence, `/legal` for the two
family sentences, `/docs`, `/review`. **Done when** no screen in the chain ends without naming the next step.

**Stage 1 drawing and its asks (owner 2026-11-27: "all as recommended").** Drawing
https://claude.ai/artifact/5bakyga9tjkEtHHQMC4RKD, source `SCHEDULING_END_TO_END_STAGE1_DRAWING.html` (through `/design`,
11 findings applied; `/legal` on the family sentences). Rulings, each at its option A:

| # | Ruling |
|---|---|
| S1·1 | A permit running in a later fiscal year joins that year's list inside the shipped by-date bands; its Cost reads "In {start year}" instead of the figure; the export lists it with Cost empty and its subtitle counts it. |
| S1·2 | Add permit's Venue field is the club event window's place picker, "＋ Add a venue" at its foot, opening the Venue library's Add venue window over the permit; the new venue comes back chosen in its block. |
| S1·3 | "Give house league time" (and the ask card's door) with several permits or a schedule already: New schedule, House league ticked, no permit picked. One permit and no schedule: that permit. No permit: Permits. |
| S1·4 | The season Overview's door reads "Give house league time". |
| S1·5 | Giving a division time inside Generate games says it saves: the lime names the give, step 2 says no games are saved yet. |
| S1·6 | The bye sentence speaks of rounds; the warning keeps weeks and says "no game", not "bye". |
| S1·7 | Coach email: "practices" once the club sends (send, change and bill emails); "slots" in the review email. |
| S1·8 | The permit's door, with no rep team or house league season running, becomes the sentence naming both programs. |
| S1·9 | A permit needs at least one block of time; the last block has no remove. |
| S1·10 | The family claim comes out of all six sentences (three named by the code read, three found by `/legal`). Turning on the family app gets a release-list line to put back a true sentence. |

**Found while drawing:** six family sentences, not two; the ask card's door never ticked House league; a club with only
house league gets no drafts (New schedule gives its time in one step); the time line names days and clocks, not hours.
**F19 check (2026-11-27, counts only):** production holds no organization with house league (4 orgs); dev holds 19 with
house league, none without the club's schedule. The older generator is removed.

**Built 2026-11-27 (Session A), committed `ac93c5c91`; walk §582 passed 25 of 25 on 2026-11-27.** Everything above except **S1·2** (Add permit's "＋ Add a venue"), held until the
club events window's place picker landed (Board Ready Stage 5 Part 1, `3f2967402`).

**S1·2 built 2026-11-28; walk §592 passed 23 of 23 the same day** (it also covers the S1·3 follow-up adopted below; no
notes). A block's Venue field is the event window's picker (each active venue's name over its address; a
venue archived since that the block holds shows as chosen), with "＋ Add a venue" at its foot in Add permit only: it raises
the Venue library's own Add venue window over the permit (the library's route and save rule, the same one Add permit's
route checks), and the new venue comes back chosen in the block it was asked from, in the library's name order; Cancel
leaves the block as it was. The Permits page keeps the venue too, so the permit it opens next, the next Add permit and the
empty year's card know it without a reload. **Departure, said at build:** the permit's edit form (the pencil) has the same
picker WITHOUT the add, because the ruling names Add permit; offering it there is one prop and an owner call (its other four
hosts would also have to keep the venue). `/review` (two lenses: one Medium, the page not keeping the venue, fixed; one Low,
the list re-sorting around the new venue, fixed), the layout check on Add permit and the permit window (361 / 768 / 1,440,
clean) and `/docs` (Permits › Adding a permit, step 3, and its search words). Walk §592 (Walk A and B).

**Adopted 2026-11-28 with S1·2 (owner: "yes, adopt it"):** a follow-up to S1·3 left staged by a session since closed, unrecorded.
"Give house league time" is decided BEFORE the click — the season's two reads carry the club's door, only for whoever gives
time (a new house-league gate field, `giveTime`: an owner or an admin on a plan with the club's schedule), and the links use
it, falling back to the old address. Permits reached from that door with no permit says why ("House league's time comes from
a permit…", only on the current year, only while it has none); the Schedules page shows its loading state while it picks,
never the list it is about to leave. Found on adopting: both routes read the role themselves, which the house-league gate guard
refuses; they ask the gate's new field instead. Walk §592 (Walk C). `/marketing` settled every sentence (final words in the drawing's words sheet,
with three changes after it: a rep-only Schedules card, a rep-only permit-door sentence, and the export subtitle "…and 1 that
started in an earlier year", true of a permit that has ended). `/legal` read the family sentences; `/design` the drawing;
`/review` (2 important, both fixed: a `league=1` visit left the list's own New schedule opening house-league-only; a stale
test) and `/docs` (Permits, Schedules, Generate games, House league's time, the coach's club schedule). Left as found:
- The bill and fair-shares words on the club's schedule still say "full field" (only the permit's price words take the
  facility's noun); `/marketing` to decide whether they follow.
- "house-league" against "house league" as an adjective is mixed across the product; an owner ruling if one spelling is
  wanted (`/marketing`, 2026-11-27).
- A plan without the club's schedule is refused by Generate games' route with "Generate games needs the club’s schedule,
  which this plan doesn’t include." No plan on sale reaches it.
- The season calendar's two empty-division hints still mention generating on such a plan (unreachable today; `/review` nit).

### Stage 2 — See the schedule by team
**Covers.** Rulings 1, 2, 9. Reads only; nothing about how a schedule is made changes.
- Per-team facts in one place. Today's are in `lib/league-schedule-health.ts:366-395` (games against plan, postponed, home,
  away, byes, places, the rarest time). **New:** opponents met and of how many, meetings per pair, games at each start
  time (late games), practices per team in the season and a week. Find where a division's practices are read before
  designing the count (lead).
- The View pill with four views (`schedule/page.tsx:632-635`; the club schedule page's pill is the pattern,
  `app/[orgSlug]/admin/schedules/[scheduleId]/page.tsx:748-878`). The phone's View drawer gains By team.
- The Team filter beside Division (`schedule/page.tsx:1434-1437`); a `team` address parameter beside `division`.
- The band: `JoinedBand` (`components/admin/kit/club/schedules/ScheduleParts.tsx:56`), four tiles. Open game slots = the
  division's game slots (`lib/league-time-server.ts`) less the ones a game holds (`lib/league-game-place.ts:53-61`).
- The Overview's Schedules section, under `DivisionsBlock`.
- Schedule health keeps its Team detail fold; decide at the build whether it points to By team.
- A finished season reads in place and locked (Q16): every piece here is a read, so it shows there unchanged.

**Closes** G8–G13. **Owes:** the phone frames for the band and By team (not drawn). **Gates:** `/design` on those,
`/marketing`, `/docs`, `/review`. **Tests:** the per-team facts as a pure function with the drawn fixture (6 teams, 39
games: rows sum to 13, home to 39, the pair grid symmetric). **Done when** a league admin can answer "how many games,
against whom, how many practices" for any team without opening a window.

**Stage 2 drawing and its asks (owner 2026-11-27: "all as recommended", ask 8 at B).** Drawing
https://claude.ai/artifact/8q2vYaR84QfJv858Mc3TJC, source `SCHEDULING_STAGE2_DRAWINGS.html` (through `/design`). The line
above that Schedule health keeps its Team detail fold is superseded by S2·3.

| # | Ruling |
|---|---|
| S2·1 | "Late games": a column for each start time, headed by the time, up to three. Past three, Earliest, In between and Latest, counted within each day at each place. |
| S2·2 | Games stays each team's total on the schedule, amber off the plan. Played joins from the first game played and counts games whose time has passed, scores or not; Postponed joins while a game waits for a date. In the band, Games becomes Played, "19 of 38". |
| S2·3 | Schedule health's Team detail fold goes; one line and a door to By team take its place. |
| S2·4 | The Excel export gets a second sheet, By team, with the view's columns. CSV and the calendar file stay as they are. |
| S2·5 | Families told counts the families the schedule reached, amber when some emails did not send; a Changes to send column joins it. |
| S2·6 | Open game slots counts the slots from today on that no game holds. Everyone who reads the season sees the figure and can open its list. |
| S2·7 | On a phone the figures are rows on By team only; computers keep the band on every view. |
| S2·8 | The Overview's Schedules table sits under Divisions while registration is open, and straight under the figures from the day it closes. **Amended (owner 2026-11-27, on the built page: "yes, make the change with your recommended rule"):** it also moves up as soon as any division's schedule is published, whichever comes first, because families are then reading it. Saved drafts alone don't move it. |
| S2·9 | The Team filter sits beside Show, right of the gap, white at rest and olive once a team is picked; on a phone it joins Show in the Filter sheet. |
| Byes | (owner 2026-11-27, when the fold went) A Byes column on By team only while a team in the division has a bye, amber on byes two weeks running. The start-time columns supersede prime time; places are dropped. |

**Built 2026-11-27 (Session B), committed `342998282`; walk §584** (https://claude.ai/artifact/RjapAprKrqTC2QqUvUokMv)
**passed 28 of 28 on 2026-11-27** (owner paste-back, no notes). Everything above. Each team's facts are worked out once, in `lib/league-team-facts.ts`, from a list of games and
practices and Schedule health's own result (games, postponed, home and away, byes and which teams are off are read from
health, never counted twice), so Stage 3's drafts can call it on unsaved games. The four figures use the club schedule's
joined band from where it lives (`components/admin/kit/club/schedules/ScheduleParts.tsx`); it was not moved. The
Overview's table is a server summary on the season read (`?schedules=1`, `lib/league-schedule-summary-server.ts`).
`/simplify` and `/review` ran on the build; the Byes column, added after, had its own `/review` (no defects). `/marketing`
settled the words (`lib/league-by-team-words.ts`); it changed only placeholders: Open game slots' lead ("Game time from now
on with no game on it."), its column "Where" and "needs a new date" (the page's own words for a postponed game), the empty
card's sentence, the sheet's "Games in between", the band's screen-reader name, and the Overview's load-failed line moved
into the words file. `/docs`: the Schedule page answer names four views and the Team filter, two new answers (By team; the
four figures and the Overview's table), and Schedule health's Team detail entry replaced. Schedule health no longer works
out each team's prime time and places, which nothing read once the fold went (the Byes `/review`'s advisory; owner
2026-11-27, "remove the leftover"); the place key it shared moved to the facts file, its only reader. Left as found:
- Byes counts a week lost to a postponed or cancelled game as a bye, as Schedule health always has. In a division with an
  even number of teams, one postponement can bring the Byes column in for its two teams.
- The page's List, Week and Month words are written on the page rather than in a words file (as before this stage).
- The rendered layout check has not run. Its saved sign-ins were repaired 2026-11-27 (owner yes), but the PC was under
  the sweep's memory floor (the dev server had grown to 8 GB); it runs after the next dev-server restart, as
  `--only=admin-hl-season,admin-hl-schedule,admin-hl-schedule-health`. By team itself has no screen in the sweep's list.

### Stage 3 — Generate games asks the real questions
**Covers.** Rulings 3, 4, 5, 6.
- The generator (`planGames`, `lib/league-game-generator.ts:190-299`) takes games each (cycling the round robin and
  stopping part-way through a round), a first week and a weekly limit, and still places only into the division's game
  time. Today's "once" and "twice" are two of its values.
- Drafts: the same plan from different team orders, each scored by the league health rules. **The save must write the
  draft the admin chose:** the route plans again on the server from its own read before it writes
  (`lib/league-game-generator.ts:4-5`), so a draft carries a seed from the check to the save.
- The drafts step follows the club's (`NewScheduleWindow.tsx:1972-2080`, `Schedules.module.css:206-240`) in the `xwide`
  window (`components/shared/KitDialog.module.css:59-65`). The window is `medium` for steps 1 and 2.
- Start over: a division's draft games removed in one step, refused once the division is published.
- Generate the rest: a division with games is offered Generate again when its game time has open slots and its teams are
  under the plan.

**Stage 3 drawing (2026-11-27, ten asks RULED the same day, each A):**
https://claude.ai/artifact/Vu3usuy1F9y3kn1CmkCHko, source `SCHEDULING_STAGE3_DRAWINGS.html`. ⚠ **The "Drafts" line
above is replaced by S3·1: drafts are not made from team orders alone.** Run on the drawn U12, a draft from another team
order is the same schedule with the names swapped, and Schedule health (games on plan, clashes, twice in a day, home and
away, byes back to back) scores all 720 orders at 100. What differs between arrangements, start times and places, was not
scored. And `planGames` shares out times but never places: twice through, the Cubs play 0 of 10 games on Diamond 2 and
the Rays 6, on every order.

| Ask | Ruled 2026-11-27 (all A) |
|---|---|
| S3·1 | Schedule health also counts start times shared out and places shared out, and its window names them. The generator tries many arrangements (which slot, time and place each game gets, as well as the team order) and keeps the three best that differ. When all three reach 100, each card says what is its own: the game it opens with. Every season's score can move where its start times or places are uneven. By team stays as ruled. |
| S3·2 | The generator shares places out the way it shares start times, and each card says so. By team stays without a places column. Schedules already saved keep what they have until someone uses Start over. |
| S3·3 | Saving a draft makes its games each the division's plan in Schedule health. Step 2 opens on the plan when the division has one, and otherwise on all the time holds. |
| S3·4 | The games-each dropdown offers only what fits, including all the time holds, which may be fewer than every team once. A line says what the bigger choice would need, with the door to more time in that sentence. |
| S3·5 | Every team plays the same number. With an odd number of teams the choices are even numbers; an odd number typed in says why and offers the even numbers either side (only ones the game time holds, owner 2026-11-28; with none, more time). |
| S3·6 | Start over removes every game in the division, after a question that gives the count. Never its practices, teams or game time. In Tools, for the division picked, while it is a draft with games. The server refuses it once the division is published. |
| S3·7 | "The rest" is everything still to be played: games waiting for a date are moved into the new time, a cancelled game gets a make-up between the same two teams, and raising the plan adds new match-ups. |
| S3·8 | On a published division those games wait in Changes to send like any change and go out with the next send. No new family email. |
| S3·9 | When the time changed before the save, the window makes the drafts again on the time the division has now and says so above the cards, with nothing saved. When the choice no longer fits, it goes back to step 2 with its notice. |
| S3·10 | Generate games stays on a phone, and Start over and Generate the rest join it. The drafts stack; a card there shows only its score and what is amber or its own. |

Drawn with no ask of its own (screen notes on tabs 1 and 3): today's separate Check the games step goes, its warnings
move onto the drafts, and the weekly limit offers 1 game, 2 games or no limit.

**Closes** G1–G6, F14. **Owes:** nothing before the build (S3·3, S3·8 and S3·6 answer §2.2's questions 2, 3 and 4).
**Gates:** `/design`, `/marketing`, `/docs`, `/review`; `/dba` only if a draft's seed or the plan is stored. No `/legal`
(S3·8 adds no family email).
**Tests:** generator units for each choice (13 each over 39 slots uses every slot once; one a week never places a team
twice in a week; a first week leaves earlier slots open; the same seed gives the same draft). **Done when** a convenor
can ask for the season they have in mind and choose between drafts they can read.

**Built 2026-11-27 (Session C), closed and committed 2026-11-28 (`16708c640`); walk §588 passed 31 of 31 on 2026-11-28**
(https://claude.ai/artifact/GwBrSfYpFb6Rv1M86ThHHR, on the walk's own season; no notes). Everything above, S3·1 to S3·10. The generator (`lib/league-game-generator.ts`) takes games
each, the first week and the weekly limit, and arranges week by week, sharing start times and places out as S3·2 rules; a
seed changes the arrangement. Drafts are 48 seeds (24 for the rest) scored by Schedule health, the three best that differ a
page (`lib/league-generate-drafts.ts`); the save makes the chosen seed's draft again on the server and refuses `changed` when
its fingerprint differs, and sets the division's `games_per_team` (S3·3). Schedule health counts start times and places
shared out (weights now 30/30/10/10/10/5/5: twice in a day and home and away gave 5 each, the build's choice). Start over and
Generate the rest are two service-role functions under the division's schedule lock (mig 561). The words are `GENERATE_WORDS`.
The close (2026-11-28):
- `/simplify`: the shared seeded random reused, a mode flag with no second user removed, a draft's slot costs worked out once a
  week (the drafts for a 12-team division went from about 5 seconds to 1 to 2.5, the same games placed), the choices read only
  on the step that shows them (the drafts and the save now take the number the admin chose, never a default), one request
  helper and the kit's Cancel in the three windows, one "meets every other team" wording.
- `/review` (four lenses): a back-to-back bye said twice on a card; a team that sat out the opening week not given priority the
  next (byes two weeks running); one game off read as more than one (fixed in whole numbers); with two start times or places,
  one unevenness said as two lines; a failed remake silent on the drafts step; a late answer able to undo a newer question, and
  a division change keeping the old one's read; Generate drafts pressable before its read was back; Generate the rest's
  `changed` read twice out of order, the page's games not read again; Generate the rest hidden for a division whose every game
  is cancelled, and refused by the server on a division with no games. All fixed.
- `/dba` (Finding #58): `search_path` pinned to `public, pg_temp`; the rest's save refuses a slot that is not the division's
  own games use this season, or is named twice. Re-applied to dev 2026-11-28 at the owner's word. A single hand move racing the
  rest's `taken` check accepted (Stage 5 moves the hand move under the lock).
- `/marketing`: four sentences fixed that promised what the code doesn't do ("None of these games fit" when only some don't;
  "start it over" on a published division; "Your choices are kept" before any choice; "They wait" for one game), plus clarity
  changes; Schedule health's lines read "Games not shared evenly…". The [build] "bigger choice" line now says the real reason
  (too few slots, twice in a day, or the weekly limit), found on the walk's data.
- `/docs`: the Generate games answer rewritten for the three questions, "What the check tells you" became "Choose a draft",
  and a new answer, "Start over, or generate the rest"; Schedule health's issues and what the score counts.
- **Owner rulings 2026-11-28:** the walk gets a season of its own (`scripts/seed-generate-walk.mjs`, dev only, re-runnable),
  so U9 Rookie stays as earlier walks left it; Start over still removes every game, and its question says how many have scores
  ("1 of them has a score, which goes too."); the rendered layout check is left (its sign-in repair signs other sessions out).
Left as found:
- The layout check has a Generate games window screen now (`admin-hl-schedule-generate`), not run (above).
- A team name is a singular subject in the warnings ("Cubs plays twice…"), as Schedule health's home-and-away line already is.
- The rest's open slots are counted from the moment of each call, so a slot that starts between the drafts and the save makes
  the save refuse `changed` and remake the drafts.

### Stage 4 — Practices you can see first
**Covers.** Ruling 7. The plan's rows already exist (`planPractices`, `lib/league-practice-time.ts:346-429` as of
2026-11-29); the window draws them under its result line (`PracticeTimeWindow.tsx:389-392`).
**Closes** G11, part of G16. **Gates:** `/marketing`, `/docs`, `/review`. **Done when** the admin sees each team's count
and start times change as the three settings change.

**Drawing and rulings (2026-11-28/29).** Drawing: https://claude.ai/artifact/2ikX1f4jjRufXWw4HEqYBg (source
`SCHEDULING_STAGE4_DRAWINGS.html`, through `/design`). The owner, 2026-11-29: "I agree with your recommendations", all three:
- **S4·1 What Practices counts: A.** What this hand-out gives (the practices still to come), with their dates on a quiet
  caption above the table ("What each team gets, Jun 10 to Sep 2"). On a first hand-out that is the season; mid-season it
  differs from By team's season count, and the caption says why.
- **S4·2 Short time: A.** Practices is amber on By team's own test (fewer than the team with the most); a **Weeks off**
  column joins while any team misses a week of the plan, amber on the same teams. This also shows a short week under a good
  line (found while drawing: the line describes the usual week, the planner plans a week with less time on its own).
- **S4·3 The night and the place: A.** A quiet line under the team's name ("Thursdays, Diamond 1"; two a week in two places
  "Tuesdays, Diamond 4 and Thursdays, Diamond 1": plural by `/marketing` 2026-11-29, as every recurring-day line), only when the teams' nights or places differ; a side of a field is a place.
  Not Day and Place columns: with three start times they do not fit the 640px window (the owner's "facts get columns" rule,
  departed from by ruling, for width). The phone carries the same line under the figures.
- Also drawn and not asked: the table sits after the "too short" hint and outside the announced block; no table when
  nothing would be handed out (no lime); "Starting at" (not By team's "Games starting at"); Practices first; no chevron; a
  start time with none is a grey dash; the twelve-team window keeps its column headings pinned; the bands in By team's
  shipped order, Earliest, In between, Latest (screen F and §4.1 said "Earliest, Latest, In between").

**Built 2026-11-29 (Session D), committed `6f7c0ce3c` the same day; walk §594 passed 26 of 26 on 2026-11-29, no notes.**
No database change.
- `lib/league-practice-figures.ts` (`practiceFigures`, `PRACTICE_FIGURES_WORDS`): each team's figures read off the plan's rows,
  one pass, each slot's facts once; By team's start-column rule shared, not copied (`startColumnsOf` in
  `lib/league-team-facts.ts`, now exported over a `StartItem`; games behave byte for byte as before). Tests:
  `tests/unit/league-practice-figures.test.ts` (13).
- `components/admin/kit/club/league/time/PracticeFiguresTable.tsx`, mounted in `PracticeTimeWindow.tsx` after the "too short"
  hint, outside `aria-live`, only while the lime shows. One column list feeds the desk table (the kit's `.table`, By team's
  group heading) and the phone's rows (By team's, as a new `.rowStatic` that opens nothing). Pinned headings: the frame
  clips instead of scrolling above 720px; below it the frame scrolls sideways as the kit's does.
- Found by `/review` and fixed here: amber never coloured on a desk kit table (the kit's `.table td` colour outranked
  `.amber`, leaving only the weight) — By team and Generate drafts had it since Stage 2; `table td.amber` in
  `ByTeam.module.css` fixes all three. Also: a team given no practice reads an amber 0, not a dash; a team with none no
  longer makes the others' night-and-place line show; one day's caption reads "What each team gets on Jun 10".
- `/marketing`: kept every word but the line under the name, now plural ("Thursdays, Diamond 1"); it proposed "Weeks
  without" for "Weeks off", which the owner ruled on the drawing and which does not fit 640px beside three start times:
  kept, raised at hand-off; **ruled 2026-11-29: "keep Weeks off"** (owner). Do not re-ask. `/docs`: Practice time's article (`house-league-time-t-practice`) and the section's search words.
- Layout check: screen `admin-hl-practice-time` added to `scripts/layout-screens.mjs`, not yet run (its sign-in expired;
  left as ruled 2026-11-28). Walk §594.
- **G16** ("a handed-out practice cannot be adjusted for one team"): nothing here closes it. The table only shows what each
  team would get; changing one team's practice after hand-out stays a Stage 8 item.

### Stage 5 — Moving a game
**Covers.** Ruling 8, in the game's form (`schedule/GameWindow.tsx:421-514` as of 2026-11-30) and in Give it a new date.
**Closes** G14, F15. **Check first:** `HOUSE_LEAGUE_INSEASON_TRUST_PLAN.md` (scoped in June, waiting on its own go) for
overlap. **Gates:** `/design` on the phone form, `/marketing`, `/docs`, `/review`. **Done when** the refusal that says
"pick one of its open times" can be answered from the same window.

**Go (owner 2026-11-29):** drawing and asks first; Session E of the build prompt, which also lists what the code does
today. **Carried in from Stage 3** (`/dba` Finding #58): the hand move goes under the division's schedule lock, so this
stage has a database change.

**Drawing (2026-11-29, through `/design`):** https://claude.ai/artifact/NoB2UkRFFmxuGJn5EuqTnA,
source `SCHEDULING_STAGE5_DRAWINGS.html`, binding. **Asks ruled 2026-11-29, all A** (owner: "I agree with your
recommendations, write up the build prompt"). Do not re-ask:
- **S5·1 When the list shows:** open in the new-date form (Give it a new date). In the pencil's form, behind a text door
  under Where, "See U10's open times", which opens by itself when a save is refused.
- **S5·2 Add game:** the same door as the pencil's form; the rows read Home and Away as they are picked.
- **S5·3a A team already in another game at that very time:** the row is left off. A typed time is still not refused (no
  new check).
- **S5·3b Both sides of a field open at one time:** one row, "Field 1, side A or B"; the save picks the side as ruled
  2026-11-27 ("the side follows the time"), and the record names it.
- **S5·3c A game slot that a booking made by hand already uses:** not open. It is left off the list, the Open game slots
  figure and Generate the rest, so all three agree with what the save allows.
- **S5·4 The two dead ends:** Put it back on, when refused, opens the new-date form with the refusal and the list. Schedule
  health's "Give it a new date" on a game that is on opens the pencil's form with the list showing.
- **S5·5 A failed read of the slots:** says it failed. The form says so (a red notice, "Try again"); the Open game slots
  figure shows a dash with "Couldn't be read"; Generate the rest stays in Tools and says why it cannot run.
- Drawn and not asked (`/design`): a dash, not "Both teams free", in That day (the Venue library ruling, "a dash for
  none"); the window stays `medium` (640px) with short words.

Found while drawing: a team already in another game at the same time is not
stopped by any check (the booking check looks at the place, not the team); a house league practice put by hand on a game
slot leaves it "open" in the list, the Open game slots figure and Generate the rest; a failed read of the slots reads as
"no game time" everywhere (the figure shows 0 and Generate the rest leaves Tools); Schedule health's "Give it a new date"
on a game that is on (outside the permit, or with no date) lands on the read record; Put it back on can be refused with no
form to answer it.

**Built 2026-11-29, closed 2026-11-30 (Session E).** Walk §598, passed 35 of 35 on 2026-11-30. **Closes G14 and F15.** In-season trust plan checked: it
lists no open times, so nothing there overlaps (it stays on its own go).
- `lib/league-open-times.ts` (the rule, the rows, the empty states, `OPEN_TIMES_WORDS`),
  `lib/league-open-times-server.ts` (which slots a booking made by hand uses, from the save's own pool),
  `schedule/OpenTimesList.tsx`; `openGameSlots` leaves those slots off, so the list, the figure and Generate agree (S5·3c;
  the first Generate games too, one read in `divisionGameTime`). A booking clash now answers `code: 'clash'`.
- **Mig 570** (`/dba` Finding #60, closing #58 (3)): every game save by hand goes through the locked write; a slot taken
  first is refused `taken`. Applied to dev 2026-11-29; production before the promote that ships this stage.
- **/review 2026-11-30, fixed:** an evening slot missed a hand booking that starts after midnight UTC (listed as open,
  and Generate could double-book it); giving time never re-read the schedule; "+ Give U10 more time" threw away what was
  typed (the form now comes back); the other side of a game's own field showed as picked and did nothing; a failed read
  gave Generate no reason; a failed pool read could skip half the clash check or fail a split-field save; an empty list
  said "no open game time" when open times existed (new line, not on the drawing: "None of U10's open times works for this
  game."). Three tests and `MANUAL_PROD_STEPS.json` (an unescaped quote) were this stage's and fixed.
- **Left, said at hand-off:** a hand save in the same instant as the club sending schedule changes can deadlock (one side
  fails and is retried; nothing is corrupted); the lock does not hold a slot against being re-assigned mid-save; Undo and
  Put all back do not ask the `taken` test (older); the season's games read is not paged past 1,000 (older); Generate
  step 1's slot count includes a slot used by hand while step 2 does not; the save picks a split field's side before the
  lock.
- `/marketing` 2026-11-30: "no game time left this season" (was "no open game time left"), "The time is still checked
  when you save.", "That time is no longer open. Pick another one.", and a nothing-was-saved line for Generate. `/docs`:
  a new page, "Move a game: pick from the division's open times", and the game, places, rainout, figures, Generate and
  Schedule health lines.
- `/design` 2026-11-30 on the built screen at 390px and a desk: matches the drawing's tabs 5 and 7 (the shipped form
  labels the diamond box "Field" for this venue). Fixed: the pick and the list's text doors were under the 44px tap floor
  at 768px and below, and a desk row's radio sat above the row's middle.
- Layout check 2026-11-30 (sign-ins repaired at the owner's word): screen `admin-hl-schedule-game-times` added and the
  Add game screen's door repaired; both pass at 361, 768 and 1440. The Add game entry now measures its window, so 21 old
  baseline entries no longer reproduce (left unpruned: the baseline is a shared check).

### Stage 6 — Time of its own
**Go (owner 2026-11-30, "commit, then give me the Stage 6 prompt"):** Session F of the build prompt: the storage review,
the drawing and its asks first. The build prompt also lists what the code does today, which is newer than the lines below.

**Covers.** Rulings 10, 11, 12.
- Where own time is stored is the first decision, with `/dba`. Recommended, to be argued there: it is a club schedule that
  house league owns, final when it is added, with no permit, so every reader that already works (the calendar, the clash
  check, House league's time, Generate games) keeps working. The standing rule is one model of time
  (`CLUB_PERMITS_AND_SCHEDULER_PLAN.md` line 219). "Give it to house league" already saves and finalizes in one step
  (`app/api/admin/schedules/route.ts:126-155`, lead).
- The permit test: a place and time inside one of the club's permits is refused with the permit's name and Ask for time.
- One rule for placing by hand: a league admin's single game or practice follows the same line (`lib/league-game-place.ts:48`
  for games; the practice form is unrestricted today, `schedule/page.tsx:383-547`, lead).
- Ruling 12 rides here: "Give this season time" from the season.

**Closes** F12, F18. **Owes:** owner question 1 of §2.2; the whole-window drawing with its states. **Gates:** `/dba`
before the drawing, `/design`, `/marketing`, `/docs`, `/review`. **Done when** a league with a school field builds its
season without the club's schedule, and a league on a town permit still cannot take time the club has not given.

**Storage (`/dba` Finding #62, 2026-11-30):** own time is a club schedule, final when added, with no permit, held by house
league, and marked with the season that added it (`club_schedules.league_season_id`). Every reader keeps working; the mark
is what tells it from the club's time. A separate table was rejected (a second model of time).

**Drawing (2026-11-30, round 2 after `/design`):** https://claude.ai/artifact/KSpdVGo2yvorHoCa3XsnjU, source
`SCHEDULING_STAGE6_DRAWINGS.html`, binding. **Asks ruled 2026-11-30, all A** (owner: "I agree with your recommendations,
write up the build prompt"). Do not re-ask:
- **S6·1 A permitted place:** a venue is the club's on every date a permit there runs, whatever the day, hour or facility,
  dates off included. A place the club never permitted is free. Time that touches a permitted date is refused whole,
  naming the permit, never trimmed. (Answers ruling 10's "place" vs the old bullet's "place and time".)
- **S6·2 Whose time:** own time belongs to the season that added it. Another season never sees it (the club's undivided
  time keeps the every-season rule of 2026-11-13).
- **S6·3 Changing or removing it:** whoever runs the season changes and removes their own time, after a question naming
  what is on it. Games on it stay where they are and leave the division's game time; practices still to come are
  removed, past ones stay. A practice on own time can be moved or removed like one placed by hand, never "Only the club
  can move or remove this practice."
- **S6·4a A practice by hand on a permitted place:** only on the division's practice time, the mirror of games. Existing
  practices and series are never re-checked; the rule applies when one is added or moved.
- **S6·4b A typed place:** refused for a league admin, for games and practices alike, with a door to add the venue. An
  owner or an admin can still type one.
- **S6·5 Permits and venues:** only an owner or an admin adds, changes or removes a permit; a league admin reads them and
  keeps adding venues. The Venue library refuses a second venue with the same name.
- **S6·6 Ask for time and who is told:** Ask for time works on a season that already has time (still once a week, still
  naming no place). Adding own time tells no one and leaves an open ask open. The club sees own time in Schedules, marked
  as house league's own; its own schedules treat those hours as taken.
- **S6·7 A permit added later over own time:** nothing moves. Time already added stays the league's; only new time there
  is refused.
- **S6·8 (§2.2 question 1) A club schedule typed in with no permit:** the place stays free under ruling 10. The hours that
  schedule holds are taken, like any booking, which the booking check already does.
- **S6·9 An owner or an admin on a permitted place:** the same form, titled "Give house league time" for them, gives
  house league the club's time from the permit. It is ruling 12's short form. It takes the place of the window's "Give
  house league more time" door to Schedules.
- **S6·10 A season's own time in the club's Schedules (owner 2026-11-30, asked at the build, A as recommended):** the
  list marks it as house league's own and names the season. Opened there, it is read-only: one line names the season
  ("This is {season}'s own time. Change it in House league's time.") with a door to that season's House league's time,
  and the server refuses every club-side change to it with that sentence. One place to change it, so S6·3 always holds:
  the club's Send the changes would postpone a published game and delete a draft one. Settled with it, not asked: it is
  never offered as New schedule's copy to start from (a copy would turn own time into a club draft), and it has no
  bill and no Add time as a part (S6·2's shape).
- **S6·11 A practice longer than one slot (owner 2026-11-30, asked at `/review`, as recommended):** on a permitted place a
  league admin's practice may span back-to-back practice slots of its division, on the same field, as long as it stays
  inside one unbroken stretch of the division's practice time. The rule keeps practices on time the club gave, not on slot
  edges. Games are unchanged.
- **S6·12 A season that finishes early (owner 2026-11-30, asked at `/review`, as recommended):** finishing a season ends its
  own time from tomorrow, the way Remove does: what is still to come is given back and taken off, past games and practices
  stay, and the field is free for everyone else. The club's time is untouched.
- **S6·13 A placing refusal is said once (owner 2026-12-01, on walk §604; replaces drawing tab 6, note 3):** the line
  under Where is red and greys Create or ✓, in the game and practice windows alike; its door to the open times hides once
  the list shows. The drawing's amber line, live button and second copy after the press are gone (the two copies were
  never drawn together). Because the line now holds the button, it speaks only where the save would refuse: a booking
  being added or moved (`lib/league-booking-moved.ts`, read by both saves and the live check). The save's own refusal
  stays as the backstop. Same day, same walk: Create and ✓ are also held until the live check answers (released by a
  failed check, or after 6 seconds), and the permit's quiet "outside the club's permit" line is left out under the
  placing refusal (the two read as a disagreement); it still shows beside a double booking and on every other form.
- Settled on the drawing, not asked: no plan has house league without the club's scheduler (that branch gets nothing);
  the name is made from the place and the season, with no changeover and no dates off on the form; a venue not in the
  library is added through the shipped Venue picker's "＋ Add a venue" and the library's own Add venue window raised over
  the form (S1·2's pattern); the reading of ruling 12's "short form" as this form.

Found while drawing: the club's "give it all to house league" leaves a slot another booking holds out without a word; a
league admin can change the permits that limit them; Ask for time is refused on a season that has any time; the live line
under Where never states a league admin's refusal before the press.

**Built 2026-11-30 (Session F, six build sessions) and committed `d51715541` the same day; walk §604
(https://claude.ai/artifact/5LqfaHDA77wgB3skWhtfeq) PASSED 50 of 50 on 2026-12-01.** **Closes F12 and F18.** The
build prompt's Session F Progress and "Where the build stands" sections hold the file list and each session's record.
- **Storage:** own time is a club schedule marked with its season (`club_schedules.league_season_id`, mig 575, `/dba` Finding
  #62, ON DELETE CASCADE) and saved through the one save (mig 577, Finding #63). Both applied to dev 2026-11-30; production
  before the promote that ships this stage. The one definition of house league's time reads the club's time plus the
  season's own (S6·2); readers with no season (the club calendar, the clash pool, the builder, Find the time) read every
  final schedule, so a school field is never booked twice.
- **The form** (S6·9, ruling 12): House league's time's door at the body's foot, "Add your own time" (whoever runs the season)
  or "Give house league time" (an owner or an admin), opened from the Overview's callout and Generate games' nothing-to-give
  door too, on a phone too. A preview counts the slots and lists every slot another booking holds (left out). A permitted
  place refuses a league admin by the permit's name, with Ask for time (S6·1); an owner or an admin gives the club's time
  from the permit there. Change and Remove (S6·3) give back first, then take off; a change takes effect from tomorrow.
- **Placing by hand** (ruling 10, S6·4, S6·11): free at a place no permit holds, refused by the permit's name on a permitted
  place off the division's time (a practice may span back-to-back practice slots on one field, inside one unbroken stretch);
  a typed place refused for a league admin. The live line under Where says it before the press, in red with the button
  greyed (S6·13, 2026-12-01; §604's D2, D3 and D7–D9 rewritten for it).
- **Permits and venues** (S6·5): every permit write is an owner's or an admin's; a second venue of one name is refused.
- **Ask for time and Schedules** (S6·6, S6·10): Ask for time works on a season with time; own time rings no bell; the club's
  Schedules marks it "House league’s own time for {season}" and reads it only, with a door to House league's time.
- **Completing a season** (S6·12): Complete the season (the one finish path) ends the season's own time from tomorrow
  through Remove, before the status moves; the Complete window names it first; a failure never blocks the finish and is
  said in the window. The season's status write now refuses loudly on a failed write (it was silent).

### Stage 7 — The path on the screen
**Covers.** Ruling 14 and tab 6's screens A, B (the setup page) and C.
- The steps on the Schedule tab (the shipped checklist: `seasons/[seasonId]/page.tsx:244-282`,
  `components/admin/kit/club/league/LeagueSeason.module.css:46-61`, `:201-203`). After Stages 3 and 6 its steps are: time,
  the division's part of it, teams published, games; then the band takes over.
- Three steps on the club's setup page (`components/admin/kit/club/ClubSetupKit.tsx:150-171`,
  `lib/club-setup-words.ts`, `lib/club-checklist.ts`) and in "Still to do".
- The house league line on the club schedule's page, drawn as a quiet line, not an amber one.

**Closes** F2, F11, F13. **Gates:** `/design` (the steps are redrawn once Stages 3 and 6 have settled them),
`/marketing`, `/docs`, `/review`.

**Drawing and rulings (2026-12-03).** Redrawn against what Stages 3 and 6 built: https://claude.ai/artifact/NiFpHwfS3iNSzfNHLUfGw1,
source `SCHEDULING_STAGE7_DRAWINGS.html` (through `/design`, ten findings applied). Its ten asks were ruled the same day, all A
("I agree with your recommendations, go ahead with the build prompt"), the go to build. The drawing found that the plan's and
the 11-27 drawing's seven steps cannot all show (the steps leave when the division has games), so ruling 14 stands with four
steps and done steps kept.

| # | Ruling (all A) |
|---|---|
| S7·1 | Step one: a league admin gets Ask for time as the button and "Add your own time" as a text door; an owner or admin gets one button, "Give house league time". Never two buttons in a row. |
| S7·2 | Four steps (time from the club, the division's game time, teams published, games), counted "n of 4"; one closing sentence names what follows the games. Optional steps are not counted. |
| S7·3 | Every club sees all three setup steps; the hand-out sentence names only what the club runs; the permit step also ticks once the club has sent a schedule. |
| S7·4 | The club schedule's quiet line is one plain fact in slots (held, divided, not given to a division yet). No colour, no deadline. |
| S7·5 | Clubs that finished setup are not special-cased: the steps tick from what the club has, and "Setup: 5 of 8" returns where one is missing. |
| S7·6 | Every step that would work carries its button; one that would be refused says why and has none. |
| S7·7 | Done steps stay in the list with the shipped olive check (supersedes "only steps still to do are listed"). |
| S7·8 | The setup page puts lime on the first open step only. |
| S7·9 | While the steps show, the empty block keeps its first sentence only. |
| S7·10 | The quiet line sits under the fair shares band, computer only, never above Needs attention. |

**Built (2026-12-03, dev; committed with its close 2026-12-04):** the four steps on the house league Schedule tab (`lib/league-path.ts`,
`SchedulePath.tsx`; gone once the division has a game; the empty block keeps its first sentence only; one Generate door on the
screen); three setup steps (Add your venues, Add your permits, Hand out the time: counts only, no stored mark, no migration;
the permit step also ticks on a sent schedule; the hand-out sentence names what the club runs; lime on the first open step
only; each step has its own "can this person open it" rule); the club schedule's quiet line (`club-schedule-league-line.ts`,
slots still to come, under the fair shares band, computer only, not for a season's own time). "Hand out the time" is done by a
club schedule with a sent date that is not a season's own time. A venue added from the event window is the same table row, so
it ticks. Step four with game time given but no open slot says why and has no button (S7·6, found in review).

**Closed (2026-12-04, dev):** the rendered layout check passed on the three screens (desktop clean; at 390px the same four
season-switcher rows the baseline already accepts at 361px as a false alarm; the fixture's own season has games in every
division, so the steps were seen on two other seasons' empty divisions). `/simplify`: the new steps compose the shipped
checklist's ring, check, title and line rules instead of copying them; the setup page's running-season test is the one
`houseLeagueRuns` the schedule pages use; three unused exports removed. `/marketing`: step one's title is "Time for the season"
(the old one read wrongly for an owner and for time the club added itself), the owner's sentence matches the season start screen's,
the hand-out sentences say "hands out", the venues line names fields, diamonds and courts. `/design`: the closing sentence now
starts where the step text starts, and a step that waits reads one ink step quieter (title secondary, line tertiary); the setup
page and the club schedule's line passed in both themes. `/docs`: a new sub-topic "Getting a division's schedule started: the four
steps" in the house league guide, and the club setup, Overview and club schedules articles say eight steps and name the quiet
line. **Owner question raised by `/design`, not built:** the empty ring is faint in the dark theme (and about 20% brown in light);
a stronger ring would be one change to the shipped checklist's shared rule, so it would also change the registration checklist.
Walk §620 (`SCHEDULING_END_TO_END_STAGE7_WALK.html`). No migration.

### Stage 8 — Wider
Each item is its own drawing and asks before any build.
- **A game length per division** (13): `/dba` first, since a division then cuts its own game time the way Practice time
  cuts practice time. **Gated and drawn 2026-12-06; all twelve asks ruled as recommended the same day (S8·GL1 to S8·GL12); build prompt [SCHEDULING_STAGE8_GAME_LENGTH_BUILD_PROMPT.md](../active/SCHEDULING_STAGE8_GAME_LENGTH_BUILD_PROMPT.md).** Drawing
  https://claude.ai/artifact/7XwEYSDFyY9nWRfdyWdSaP (source `SCHEDULING_STAGE8_GAME_LENGTH_DRAWINGS.html`); `/dba` Finding #64
  in `docs/agents/db/DB_ARCHITECTURE_REVIEW.md`. What the gate found, from the code: (1) the planner places games on a list of
  slots and never looks inside one, so cutting each slot into game-length pieces BEFORE it runs, as Practice time does
  (`practiceStarts`), keeps one way to build (ruling 11); (2) the database allows several games on one slot (the link is
  indexed, not unique); one game per slot is a rule, `league_slot_taken` (Add a game, Move a game) and the same test inline in
  `league_games_rest_save`, plus four app reads (Generate the rest's open slots, the team facts' open slots, Move a game's open
  times, the hand-placed game's `heldSlots`), and linking a game to its slot needs an exact start match (`gameSlotsAt`); all
  become "a game on this slot at this time"; (3) proposed storage `league_divisions.game_minutes` (nullable, null = the whole
  slot, today), beside `games_per_team`, copied by Start next season with the division; production holds 0 house-league
  divisions, so nothing there changes; (4) the dev demo seasons (Milton prospect demo, Kestrel Bay on-sale pictures) already hold
  two 90-minute U11 games in one 180-minute slot, which today's Move a game and Generate the rest read as a full slot. Ruled, all as
  recommended (S8·GLn = ask n): cut a slot (1 A), left-over time unused and said (2 A), the field
  in Generate games step 1 saved with the chosen draft (3 A), starts on "The whole slot" with 30 to 180 minutes (4 A), Generate
  the rest also shows the field after publish (5 B, changed by the `/ux` check), copied with the division (6 A), "game slot" =
  room for one game with start times named beside the field (7 A), house league only (8 A), no "unused" figure on the club's
  views (9 A), no rep or coach change (10 A), each slot cut on its own as Practice time does (11 A, `/ux` leans B), no break
  between games in one slot for now, an idea logged (12 C). `/legal` and `/accounting` not needed (no person's information, no
  email, house league is never billed).
  **Built on dev 2026-12-06 (Session I), committed `3666ba0c1`** from [SCHEDULING_STAGE8_GAME_LENGTH_BUILD_PROMPT.md](../active/SCHEDULING_STAGE8_GAME_LENGTH_BUILD_PROMPT.md):
  `league_divisions.game_minutes` (null = the whole slot), slots cut into game slots before the unchanged planner, Each game in
  Generate games step 1 and Generate the rest, "taken" an overlap and "linked" containment everywhere, Add game's end, the time
  line, Start next season. Migration **607** applied to dev (the production step is in `MANUAL_PROD_STEPS.json`; migration before
  code). **Behaviour changes, all inside the rulings:** a game running past its slot's end is no longer on that slot (no "Time
  from"); a booking made by hand still closes its whole slot (only games share one); changing only a game's end does not re-place
  it (S8·GL5); with no length picked, nothing changes for any club. **Close, 2026-12-06:** `/simplify`; `/review` (four lenses),
  fixed: the page kept the old length after a save; "Give U9 this time" saved the whole slot over a saved length; a save erased a
  saved length nobody had changed while it did not fit; the start-times line could be false when two days' hours overlap; a slot
  already under way hid hand bookings from its later game slots; a game saved with no end could have another placed over it; a
  step-2 read still out could overwrite a new length; the getting-started step counted slots where the next step counted game
  slots; "slots are shorter than a game" counted weekly slots, not every date. `/design` (390px and a desk): matches the drawing.
  `/marketing`, `/docs` (new help topic "How long each game is"). **Left, known:** two admins at once, one lengthening a game
  by its end time only while another takes the time after it, can both save (the end-only edit takes no slot lock, as before
  this work); the database reads a game with no end as its start instant where the app gives it the default length (the app is
  the stricter); Generate the rest's door is offered by the saved length, so a division with none and no whole slot free does
  not show it, though a shorter length would fit. **Owner's walk:** §633 ([walk](https://claude.ai/artifact/CYCA3s2zkg6KUduqKVN7sH),
  [repository HTML](../active/SCHEDULING_STAGE8_GAME_LENGTH_WALK.html)), published 2026-12-06 with four calls.
  **Calls ruled 2026-12-06 (owner):** (1) the time line reads “Its game length is 45 minutes. U12’s time comes from …”;
  (2) Generate the rest reads “No new game is played …”; both made on dev that day. (3) The screen-layout check of these
  windows is left to the next release’s staging check. (4) Kestrel Bay’s U11 gets 90-minute games in the sales demo, once
  the other uncommitted changes in `scripts/seed-prospect-demo.mjs` are committed. **Item complete 2026-12-06 on the
  owner’s word** (ledger §633: walks F and G left nothing on dev; Start next season’s copy of the length is not walked and
  has no automated test).
- **Rep home games** (15): ask 15a answered (above). **Ruling 15 widened 2026-12-07 (owner, ruled; no go to build).** The owner:
  the product must serve a club that allocates every game to permit time, a club that schedules freely and deals with permits
  outside the app, and everything between; lean to the more flexible option unless there is a good reason not to, and bring
  the doubtful calls to him. What the code does today (read 2026-12-07): a rep coach adds a home or away game at any date, time
  and place, with clash and "outside the permit's hours" lines that warn and never refuse; the club's schedule hands rep teams
  practices only (F10), with the label locked alongside the time and place; no club setting chooses how strict to be. The
  widened shape, strictness following what the club enters (as ruling 10 does for house league):
  1. **No permits entered:** unchanged. Coaches book freely; clashes are warned.
  2. **A permitted field:** a coach's home game there is checked against time given to that team ("this time wasn't given to
     your team"). Warned or refused is **one club setting**, since some clubs enter permits only to track use.
  3. **Given time is field time, not game or practice time** (owner: "to them it is just field time"). The time and place stay
     the club's; what goes on it is the coach's: a practice, or a home game with its opponent, and back again. The club's
     calendar and schedule show it as that team's home game on the club's time.
  **For the drawing's asks:** what given time arrives as (Practice, as today, or a neutral "Field time" until the coach picks);
  whether a club can ever mark time "games only" (left out unless a club asks: the flexible default); the setting's default
  (warn is the flexible one); families told through the notice a coach's own change already sends; where the setting lives.
  Away games are on another club's field and stay free. The row "Only the club can move or remove this practice." (§2.1)
  stays true for the time and place; its word "practice" becomes whatever the coach chose. **Drawing prompt:**
  [SCHEDULING_STAGE8_REP_HOME_GAMES_DRAWING_PROMPT.md](../active/SCHEDULING_STAGE8_REP_HOME_GAMES_DRAWING_PROMPT.md) (2026-12-07).
  **Drawn 2026-12-07; all 17 asks ruled the same day, NOT a go to build.** The other 15 (1, 2, 5 to 17) ruled as recommended
  (A) (owner: "I agree with your recommendations, before implementing anything, give me a prompt to do one final pass on the
  overall solution"). **The build prompt waits for that pass:**
  [SCHEDULING_SIMPLICITY_PASS_PROMPT.md](../active/SCHEDULING_SIMPLICITY_PASS_PROMPT.md) (simplicity and ease of use across every
  booking surface; permits kept apart from what is booked on them). **The pass was drawn 2026-12-07 and all 14 of its
  asks ruled the same day, as recommended (owner: "i agree with your recommendations here"); nothing is built; the go for its stages 1 to 3 came the same day:** plan
  [SCHEDULING_SIMPLICITY_PASS_PLAN.md](SCHEDULING_SIMPLICITY_PASS_PLAN.md), hub https://claude.ai/artifact/7XsduQX9bKUCbAGyWA2DgT (saved copy
  `SCHEDULING_SIMPLICITY_PASS_HUB.html`). Its stages 2 and 3 ARE this build with the pass's changes (one rule and one
  switch for coaches and league admins alike; three doors on a practice where asks 11 and 12 drew five; the coach never
  reads "permit"), so this build has no prompt of its own: one prompt, written from both plans, [SCHEDULING_SIMPLICITY_PASS_BUILD_PROMPT.md](../active/SCHEDULING_SIMPLICITY_PASS_BUILD_PROMPT.md)
  (**go 2026-12-07**, owner: "commit, then give me the build prompt"; Session A = the pass's stages 1 and 2, Session B = its
  stage 3, which is this item). What the pass changes in the 17 rulings below is in §2.1a. Six of its asks touch
  an earlier ruling and say so: ruling 10 and the 2026-11-30 whole-venue ruling, rep asks 9, 11, 12 and 17 here, two
  calendar marks from this drawing, Board Ready stage 5 part 2, and the 2026-11-27 wording ruling.
  **Ruled 2026-12-07 (owner):** ask 3 = A,
  the flexible default (coaches can book, and are told); ask 4 = B, the setting lives in Organization › Settings, not on the
  Permits page ("they don't need to see this every time they open permits"). Redrawn as one card with one switch, "Let coaches
  book time you didn't give their team", on by default, shown to owner and admins once the club has a permit; the Permits page
  does not change. Drawing https://claude.ai/artifact/6CiCZLMZ7rMXNj8owhFBfN
  (source `SCHEDULING_STAGE8_REP_HOME_GAMES_DRAWINGS.html`; `/design` and `/ux` run on it, both applied). `/dba`: the coach's
  choice is the event row changed in place, nothing new stored; one new club column for Warn/Refuse (default warn), club-wide;
  "given" = the team's slots on FINAL club schedules only (`org_permits.held_for` is informational, Ask 28 open); Send the changes
  moves an event in place keeping type and opponent; re-finalize does not exist. **Defect found:** `club_practice_worked_on`
  (mig 326:517) ignores opponent, type and scores, so a retired slot's home game with no lineup is DELETED (opened 2026-12-07).
  Census: the edit route refuses opponent/home-away/score on a club slot event; hand-back "This & future/All" sweeps games;
  trades refuse non-practices in SQL (mig 567:164); a place closure tells the coach to edit a game they can't; the calendar
  folds a shared slot into one booking; "practice" words throughout. `/legal`: no MUST
  (`docs/agents/legal/REP_HOME_GAMES_FAMILIES_TOLD_REVIEW.md`): family sender with unsubscribe; the way back names no opponent;
  today a type or opponent change alone tells no family, so the message is new. Asks (each ruled A): 1 arrives as a
  practice · 2 no "games only" · (3 and 4 ruled above) · 5 given = final
  schedules only · 6 families told, opponent changes too · 7 a club change keeps the game, removal cancels never deletes · 8
  the coach's own practices under the same setting · 9 house league untouched · 10 a shared slot can become a game, warned ·
  11 Call off for a game or practice, time kept · 12 Trade/Give only while a practice, a game hands back alone · 13 turning
  back offered until a score · 14 adding a game on own time converts that practice · 15 families' answers carry over · 16 a
  past practice can become a game, no family told · 17 times outside the permit's hours not checked.
  **Built 2026-12-08 as the simplicity pass's Session B, on dev** (migrations 617 and 619, dev only; production takes 617, then
  619, before the code). Closed the same day (reviews, help, records); its owner's walk is §646 in the Owner QA Ledger, closed 2026-12-09
  on the owner's word (walks B to D not run), six calls ruled. Two changes from the asks above, both ruled 2026-12-08 (C1, C2 in the pass plan): a practice its coach cancelled can
  still be handed back or given (never traded), and a club move or removal names a game as a home game to families.
- **A Schedules permission** (16): the gate is `lib/club-schedule-gate.ts`; every door that reads it follows.
- **Rep families told** (17): through the family notice a coach's change sends (`lib/family-notify.ts`). `/legal` before
  the drawing, as it changes what the product emails people. **Drawn and asks ruled 2026-12-04 (Session H, all five A; no
  go to build yet).** Drawing https://claude.ai/artifact/Ez9rRuAMFkZenGTVu2y28E (source
  `SCHEDULING_STAGE8_REP_FAMILIES_DRAWINGS.html`); `/legal`: `docs/agents/legal/REP_FAMILIES_TOLD_CLUB_PRACTICE_CHANGE_REVIEW.md`.
  **The sentence above is narrower than the job:** the coach's notice describes one practice, so the build reuses its
  sender and recipients and writes one new summary per team. Ruled: **S8·1 (a)** the first final hand-out stays quiet, only
  later changes email families (the window says "Nothing is emailed to a family. Later changes are."); **S8·2 (b)** one email
  per family per send, per team their child is on, listing that team's changes, the team's tick deciding coaches and
  families together (no second switch); **S8·3 (c)** connected, verified families only, with a count (never names) of the
  unconnected on the row's callout; **S8·4 (d)** a family who unsubscribed from the club's emails gets the bell, not the
  email (keeps Privacy §12 true); **S8·5 (e)** a coach's own hand-back and take-back send the same summary in this build
  (a hand-back that asks for money back tells families only when the club accepts). The Send windows' and help's "no
  family is emailed" sentences change in the same commit.
  **Built 2026-12-04 (Session H, steps 1 to 5 committed `ad272e509`; the close committed `6175b2ae0`).** A rep team's row in Send the
  changes says how many family members are emailed (or that it is closed to families, or that none is to email), an amber box counts
  the children with no connected parent, and a second link opens the family's email; the lime and the Send log count coaches plus
  family members emailed. Only a `changes` send tells families; the first final hand-out, a review and a late bill tell none. A
  coach's hand-back, take-back and a club-accepted money-back hand-back send the same summary. **Known limit, ruled 2026-12-04:**
  a rep team with no reachable coach has no row, so its families are not told; the window and the help say so plainly. No
  migration; no new Privacy, Data Terms or Terms version (`/legal`, built-words re-review: no MUST outstanding). Close: `/marketing`,
  `/docs`, `/simplify`, `/review` (one defect fixed: a run with a skipped week now names its days), `/design`, layout check clean.
  Walk §627 (`SCHEDULING_STAGE8_REP_FAMILIES_WALK.html`) **passed 28 of 28 on 2026-12-05; all six calls ruled as recommended**
  (calls 3 to 5 keep as built; call 6 recorded). **Both follow-ups the calls ruled yes built on dev 2026-12-06, no migration:** the
  family-email sample now wears the club's band, the real email's footer with its Unsubscribe line, the reply line and the platform
  line (read from the same face the real send reads, once per preview, only when some family is emailed); the amber box names the
  first three teams, then "and N more teams". Committed `3443e9d8c` (the two follow-ups; `/simplify` and `/review` run, no defect
  found) and `c7320a8e1` (the cleanup: one shared family-email sample, `FamilyEnvelopeSample` in `SendParts.tsx`, now drawn by Email
  families, Message a family and Send the changes alike). **The owner skipped the on-screen look at both on 2026-12-06**: they are
  proved by the unit tests and the review, not seen. Stage 8 item 1 is closed. **Still owed:** the three other items. **A game length
  per division** has its gate prompt written: [SCHEDULING_STAGE8_GAME_LENGTH_GATE_PROMPT.md](../active/SCHEDULING_STAGE8_GAME_LENGTH_GATE_PROMPT.md)
  (`/dba` first; the code gives a game the whole slot, so the first ask is whether a length cuts a slot or only shortens a game).
- **Simplicity pass Session A, "Picking a place" (the pass's stages 1 and 2), built and closed on dev 2026-12-07.** One
  answer to "whose time is it" (`lib/club-time.ts`, `lib/club-time-server.ts`) and one words module
  (`lib/club-time-words.ts`) behind every booking form: a coach's game, practice, weekly run and tryout day; a league admin's
  house league game and practice by hand; a club event (who is on each field before the save; the list retitled "Fields
  for this event"); a tournament game on a club field (live, ruling 10). The club's switch `organizations.is_club_time_open`,
  **migration 613, applied to dev; production pending in `MANUAL_PROD_STEPS.json`, before the code**; its card in
  Organization › Settings; the one-time note on a permit add; the calendar's "Not 15U AAA's time". S6·1's whole-venue
  refusal is gone: on a permitted field and hours a league admin is told and saves, refused only with the switch off; house
  league's own time outside a division's time still refuses in its own words; "Add your own time" keeps its refusal.
  **Rulings A1–A4 (owner 2026-12-07, all as recommended):** A1 the event form reads who's there; A2 house league is refused
  in its own words; A3 the refusal offers the team's own time nearest the typed start; A4 the owner and admins are never
  refused (both may change the switch, through its own route). **Close rulings (owner 2026-12-07):** the saved-booking
  wording on the calendar and read windows folds with stage 4's sweep; the one-time note is spent only on the owner or an
  admin. Walk §640 (`SCHEDULING_SIMPLICITY_PASS_SESSION_A_WALK.html`), owed. Commit: see the git log for "Scheduling
  simplicity pass Session A" (2026-12-07). Known and left alone: a booking crossing midnight is checked on its start day;
  the league's ask door doesn't know an earlier ask that week; who's-there shows every field to anyone who opens Events.
- From the walk, not yet asked: practices in a weather closure (F16; plan it with "Cancel a day across programs" in the
  ideas backlog), a check for a coach with two teams (F17), swapping two games (G15), adjusting one team's handed-out
  practice (G16), the house league coach copied at publish (F23).

### Why this order
- Stage 1 has no shape decisions and removes the dead ends.
- Stage 2 only reads what exists, so nothing later reworks it, and Stage 3's draft cards reuse its per-team facts.
- Stages 4 and 5 are small and stand alone.
- Stage 6 changes where time can come from; Generate games reads slots the same way either side of it.
- Stage 7 follows 3 and 6 because both change the steps its list names.

## 6. Rules for every build session

1. **The drawing comes first.** A stage whose shape is drawn builds to it. A stage or item marked "owes" publishes its
   drawing as an artifact and gets its asks ruled before any code. Every drawing goes through `/design` before hand-off.
2. **Argue from the code.** §3's lines are a starting point. Anything marked L is opened before it is built on.
3. **Never a second way to build a schedule.** The older "when and where" generator is not revived (ruling 11).
4. **The words:** the unit is "slot"; times read "8:00 a.m."; a new cell or list holds no dotted joins; no door is drawn
   disabled; one lime per screen and per window.
5. **Records in the same commit:** the board line, the help articles (`/docs`: `lib/help-content/house-league.tsx`
   "Generate a house league schedule" and "House league's time"; `org.tsx` permits and club schedules), and the QA
   ledger's walk when one is owed.
6. **No pricing or plan change is in this project.** Every piece shows wherever house league and the club's schedule
   already show.

## 7. Related work

| Project | Why it matters here |
|---|---|
| Club schedules: part of a permit, same time, coach trades | Its Stages 3–5 answer F20 and F21. The same-time rule also reaches Practice time; build Stage 4 here with that in view. |
| Family accounts (the signed-in family app) | Answers F26; where F25's subscribe belongs. Ruling 17 does not wait for it. |
| Every tournament game on a real venue (widened to every schedule) | "Add time of our own" picks a real place; keep to its rule on typed places. |
| House league in-season trust | Possible overlap with Stage 5. |
| After-launch club work | The free-time view across permits, and coaches entering their own permits. |

## 8. Records

- **This plan** holds the rulings and the stages. **The board** holds the status.
- **The artifact** is the walk and the drawings; its asks tab shows the rulings.
- **Pointers added 2026-11-27:** `HOUSE_LEAGUE_STAGE9_PLAN.md` §0h and `CLUB_PERMITS_AND_SCHEDULER_PLAN.md` line 221.
- **The simplicity pass (2026-12-07)** has its own plan, brief and hub: `SCHEDULING_SIMPLICITY_PASS_PLAN.md`. Its asks are
  ruled there; a ruling that changes one made here is recorded in both.
- When a stage is built, its section here gains the commit and the walk number, and the board line moves in that commit.
