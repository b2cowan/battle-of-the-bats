# Scheduling, end to end — build prompt, Stage 8 item: a game length for each division (Session I)

**The go:** the owner ruled all twelve asks on the game-length drawing "all as recommended" on 2026-12-06 and said "go ahead
and get me the build prompt". That is the go to build what follows. **Plan of record:**
[SCHEDULING_END_TO_END_PLAN.md](../archive/SCHEDULING_END_TO_END_PLAN.md): read §2 (ruling 13), §6 and the Stage 8 bullet "A game length
per division" before anything else. **PM brief:** [SCHEDULING_END_TO_END_PM_BRIEF.md](../archive/SCHEDULING_END_TO_END_PM_BRIEF.md).
**Drawing (binding):** https://claude.ai/artifact/7XwEYSDFyY9nWRfdyWdSaP, source `SCHEDULING_STAGE8_GAME_LENGTH_DRAWINGS.html`
beside this file (tabs 1 to 7; tab 8 holds the asks as ruled). **Database review:** Finding #64 in
`docs/agents/db/DB_ARCHITECTURE_REVIEW.md`. **Gate prompt (history only):** `SCHEDULING_STAGE8_GAME_LENGTH_GATE_PROMPT.md`.

One session, in a fresh chat. It is larger than it looks: one field on one window, but the rule "one game per slot" lives in
seven places and every one of them changes.

## What every session here keeps to

- **The rulings are settled** (below and §2 of the plan). A ruling the code makes impossible is an owner question: stop, say
  what you found, with a recommendation. **Disagree out loud** and **argue from the code**: every file:line below is a lead read
  on 2026-12-06; open it before you build on it.
- **One shared working copy.** Other sessions commit on `dev` while you work. Stage explicit paths, check whose lines are in a
  shared file (the board JSON, the plan, the ledger, the dictionary) before staging, and ask the owner before any commit.
- **No production rows**, counts and schema only. Production holds no house league divisions or games today.
- **Spelling:** the unit is "slot"; a "game slot" is room for one game; times are built only with `formatTime()` ("8:00 a.m.");
  no dotted joins in a new cell or list row; one lime per window; no door drawn disabled.
- **Re-read this file before you publish or hand off.** Another session may have edited it.

## What the person sees and does differently

A league admin opening **Generate games** for a division sees a new field in step 1, **Each game**, under the division's game
time, opening on **"The whole slot"** (today's behaviour). Picking 45 minutes cuts every 90-minute slot into two game slots:
step 1's counts double ("4 game slots a week", "48 game slots in all"), the line beside the field names the start times
("Games start at 9:00 a.m. and 9:45 a.m."), and step 2's choices are worked out from the cut time (U9 goes from 6 games each,
half the Saturdays off, to 12 games, one every Saturday). The length is saved with the chosen draft, as games each is. After
the save the Schedule tab's time line says "Its games are 45 minutes long."; Generate the rest, Add a game and Move a game place
45-minute games; the figures band's Open game slots counts 45-minute room. A published division can change the length for the
games Generate the rest adds. No club changes until it picks a length. Owners, admins and league admins: whoever can open
Generate games today. Coaches and families just see each game's own times, as now.

## The rulings (S8·GLn = ask n, all ruled as recommended 2026-12-06)

1. **Cut.** A slot holds as many games of the division's length as fit, back to back. Every "is this slot taken" test becomes
   "is a game on this slot at this time".
2. **Left-over time is left empty and said** ("Games start at 6:00 p.m. and 7:00 p.m. Nothing is played 8:00–8:30 p.m."). A slot
   shorter than a game: "2 slots are shorter than a game, so they stay empty."
3. **Each game lives in Generate games, step 1**, under the game time, saved with the chosen draft (the way `games_per_team` is,
   S3·3). Step 3's statement under the chosen draft adds "…plan to 7 games each, 45 minutes long."
4. **Starts on "The whole slot".** Choices 30, 45, 60, 75, 90, 105, 120, 150 and 180 minutes, only those **shorter than the
   division's longest game slot**. A saved length no slot can hold any more opens as "The whole slot" with the line "45-minute
   games no longer fit these slots, so each game takes its whole slot." (never a value nothing can hold). With "The whole
   slot" the line is today's footer sentence moved beside the field ("Each game is 90 minutes, the length of a slot." /
   "Each game is the length of its slot.").
5. **B:** changed on a draft through Start over (Generate games then opens on the saved length); **Generate the rest's first
   step shows Each game too**, opening on the saved length, and a change there applies to the games it places from then on
   (saved with them). Games carry their own start and end: nothing that exists moves when the length changes. One game is still
   changed by hand (End time).
6. **Start next season copies it with the division**, as `games_per_team` is copied.
7. **"Game slot" = room for one game.** Step 1, step 2, Generate the rest and the band's Open game slots count in it; the
   club's own slot stays a slot everywhere the club reads it. The line beside the field names start times, so the window never
   uses "slot" for two sizes.
8. **House league only.** The tournament length (`divisions.settings.game_duration_minutes`, `lib/booking-length.ts`) is not
   touched.
9. **No "unused" figure** on the club's views (House league time is never billed; nothing shows time used today).
10. **No change for rep teams or coaches.**
11. **Each slot is cut on its own**, as Practice time does; back-to-back slots are never joined (in the ideas backlog).
12. **No break between games in one slot** for now (ideas backlog); the help says the length includes any break ("for
    40-minute games with 5 minutes between, pick 45 minutes").

## What the code does today (read 2026-12-06; open each before building on it)

- **The planner never looks inside a slot.** `planGames` (`lib/league-game-generator.ts` ~427-477) takes `slots:
  GameTimeSlot[]` and places one game per slot: the `used` set in `arrange`'s `walk` (~373-388), step 3's `x.slot.id === s.id`
  (~394), games a week capped at slots a week (~353), `needed > slots.length` (~457), `mostGamesEach`'s `2*slots/n` (~546), the
  `open`/`used` figures (~514-515), and the game written as `scheduledAt: slot.startsAt, endsAt: slot.endsAt` (~473).
  **All of that is correct if the list it receives is already cut into game-length pieces.** That is the build's spine: cut
  before the planner, change nothing inside it.
- **The practice cutter to reuse:** `lib/league-practice-time.ts` `clockOf` (~268, not exported; floors the remainder, handles
  a slot ending at midnight) and `practiceStarts` (~334, exported). Generalise them behind a `{ start, end, startsAt } +
  minutes` signature in one shared place; Practice time keeps working exactly as it does (its tests must still pass).
- **Where a division's game time becomes slots:** `divisionGameTime` (`lib/league-generate-server.ts` ~51-76).
  `slotMinutesOf` (~86) feeds `GeneratePlanReply.slotMinutes`, which nothing on the client reads: reuse it for the field's
  choices or drop it.
- **Saving a draft:** `saveDraft` (~241-256) writes `slotUseId: s.id` per game, then `league_divisions.games_per_team` in a
  separate update (~256). `league_games_generate_save` checks no slot. `planFingerprint` (~669) covers slot id, start and end.
- **Generate the rest:** `restState` (~284-355): `held = Set(slot_use_id)`, `open = slots not held`; `restTry` (~367) writes
  the slot's times; `saveRest` (~395). SQL `league_games_rest_save` refuses `changed` when one slot is named twice in a save and
  `taken` when any live game holds the slot (the `JOIN league_games g ON g.slot_use_id = s.slot` check).
- **"Taken" in SQL:** `league_slot_taken(p_org, p_season, p_division, p_slot, p_except)`: any live, dated game on the slot use.
  Called by `league_game_add_by_hand` and `league_game_club_write`. The link `league_games.slot_use_id` →
  `league_slot_uses(slot_id)` is indexed (`league_games_slot_use_idx`, partial) and **not unique**.
- **"Taken" and "linked" in the app:** `lib/league-game-place.ts` `heldSlots` (~125, "a part holds one game") and `placeGame`
  via `gameSlotsAt` (`lib/league-season-calendar.ts` ~112, **exact start match**: a game typed at 7:00 inside a 6:00–8:00 slot
  is not linked, and on a permitted place is refused `outside_time`); `gameSlotLookup` (same file ~159, "Time from", exact
  start); `lib/league-team-facts.ts` `openGameSlots` (~314); `lib/league-open-times.ts` `openTimeRows` (~156-212, rows carry the
  SLOT's end) and `heldSlotIds` (~238); the Schedule page's `divOpenSlots`
  (`app/[orgSlug]/admin/house-league/seasons/[seasonId]/schedule/page.tsx` ~617); `GameWindow.tsx` `pickRow` (~258-268, fills
  End time with the row's end).
- **Reads that already follow the game's own end and need nothing:** venue clash (`lib/venue-clash.ts`), schedule health,
  the club calendar, the coach portal and family feed, iCal, the club's slot carry (`club_schedule_apply_changes`, and
  `lib/club-schedule-league-plan.ts`: moves a game by the slot's shift and refuses one that no longer fits inside its slot),
  Start over (`league_division_start_over`), publish, the bill.
- **Small ones:** `GenerateDrafts.tsx` ~208 `key={x.slotId}` (duplicate keys once two games share a slot);
  `clubWarnings` (`league-generate-server.ts` ~147, comment "one game per slot").
- **The Schedule tab's time line:** `timeLineWords` (`lib/league-time.ts` ~588).
- **Start next season:** `lib/house-league-start-from-server.ts` ~99 (division select) and ~126 (division insert) carry
  `games_per_team`; add the new column beside it.
- **Dev data:** the prospect demo seasons (Kestrel Bay `2026 House League`, Milton `2027 Summer House League`,
  `scripts/seed-prospect-demo.mjs` ~504) already hold 24 slot uses with two 90-minute games in a 180-minute slot. They are the
  ready-made check that the new rules read a half-full slot correctly.

## What to build

### 1. The migration (next free number; take it when you write the file, another session may have used 607)

- `league_divisions.game_minutes smallint NULL`, named CHECK `league_divisions_game_minutes_check` (15 to 240), no default, no
  backfill. Null = the whole slot.
- `league_slot_taken` becomes an overlap test: a live, dated game on the slot use whose `[scheduled_at, coalesce(ends_at,
  scheduled_at))` overlaps the new game's. Its signature gains the new game's start and end, so drop the old one and replace
  `league_game_add_by_hand` and `league_game_club_write` in the same migration (diff each against the LIVE dev definition with
  `pg_get_functiondef`, never a migration file: Finding #63's practice).
- `league_games_rest_save`: the "same slot named twice" refusal becomes "two named games overlap on one slot", and the `taken`
  check becomes the same overlap test.
- Generate games' save and Generate the rest's save write `game_minutes` (S8·GL3, GL5): either inside the two save functions
  or beside the existing `games_per_team` update in `saveDraft`; one transaction either way, and say which you chose.
- Pin `set search_path = public, pg_temp` on every function replaced. No new index (the partial index on `slot_use_id` serves
  the lookup). Grants unchanged.
- **Run `/dba` on the written migration before it is applied** (Finding #64 gains its migration review), then apply to dev at
  the owner's word. `DATA_DICTIONARY.md` (`league_divisions.game_minutes`, the function changes) and `npm run
  refresh:snapshots` in the same unit of work. Add the production step to `supabase/migrations/MANUAL_PROD_STEPS.json` (it goes
  before the code).

### 2. The cutter, shared with Practice time

One function that cuts a slot `{ start, end, startsAt }` into pieces of N minutes (floor; remainder left; midnight handled),
used by Practice time (unchanged behaviour) and by games. A game piece is a `GameTimeSlot` with **a stable id of its own**
(for example `${slotId}@${minutesFromSlotStart}`, so `planFingerprint` reproduces between the drafts and the save) and **the
real slot id** carried separately for the save and every link. Null length = the slot as today, unchanged id.

### 3. Generate games (window and route)

- The route's plan, drafts and save read the choice's `gameMinutes` (absent = the division's saved `game_minutes`, else null)
  and hand the planner the cut list. The save writes each game's piece start and end, `slotUseId` = the real slot.
- Step 1 (`GenerateGamesWindow.tsx` ~268-299): the **Each game** select (kit `select`, label "Each game", first option "The
  whole slot", the S8·GL4 choices), the line beside it (start times per row; the empty remainder; slots shorter than a game; the
  whole-slot sentences; the no-longer-fits sentence), the row counts and the in-all line in game slots, the footer start
  "Nothing is saved yet." (the length sentence moves into the body). Drawing tab 1, 3, 4; phone tab 7 (full-width field, the
  line under it).
- Step 2: unchanged except its figures. **If the admin goes Back to step 1 and changes the length, step 2 reopens on the
  planner's new opening games each** (a choice the new time cannot hold is not kept).
- Step 3: the statement under the chosen draft adds ", 45 minutes long" to the plan clause when a length is set.
- `GenerateDrafts.tsx` keys by piece, not slot.

### 4. Generate the rest

Its first step shows the same Each game field and line, opening on the saved length (S8·GL5). Open time = open pieces of the
chosen length on the division's game slots, cut around the games already there (a piece is open when no live game overlaps
it). A changed length is saved with the games it places. Its words count game slots (S8·GL7).

### 5. Taken, open and linked, everywhere

Every place in the census above: `heldSlots` and `gameSlotsAt` (a game is on a slot when it starts inside it and ends no later
than the slot's end; taken = overlap), `gameSlotLookup`, `openGameSlots`, `openTimeRows` and `heldSlotIds` (a row is an open
piece at the division's length, its end the piece's end; null length = today's whole-slot rows), the Schedule page's
`divOpenSlots`, `GameWindow`'s `pickRow` (fills End time with the piece's end). Add a game by hand defaults its end to start +
the division's length when one is set.

### 6. The Schedule tab's time line

When `game_minutes` is set: "U9 plays Sat, 9:00–10:30 a.m. Its games are 45 minutes long. It comes from …" (drawing tab 5).
Nothing new when it is null.

### 7. Start next season

Copy `game_minutes` with the division (the select and the insert beside `games_per_team`). The new season's step 1 opens on it,
or on "The whole slot" with the no-longer-fits line if its slots are shorter (S8·GL4).

### 8. Words

Read once by `/marketing` at the gate (drawn as placeholders; final words to settle in this session): "Each game", "The whole
slot", "Games start at 9:00 a.m. and 9:45 a.m.", "Games start at 6:00 p.m. and 7:00 p.m. Nothing is played 8:00–8:30 p.m.",
"2 slots are shorter than a game, so they stay empty.", "45-minute games no longer fit these slots, so each game takes its
whole slot.", "It also sets U9’s plan to 7 games each, 45 minutes long.", "Its games are 45 minutes long." The word "open" keeps
meaning a game slot free for a make-up; the left-over time is never called open. Put them in `GENERATE_WORDS` and the time
line's words, through `/marketing` again on the built screens.

## Tests and checks

- **Unit, the cutter:** remainders, a slot ending at midnight, a slot shorter than the length, null length = the slot. Practice
  time's existing tests pass untouched.
- **Unit, the drawing's figures** (the planner on the drawing's time, `planGames` / `gamesEachChoices` / `questionLines`): U9,
  8 teams, Saturdays 9:00–10:30 a.m. on two diamonds for 12 weeks: whole slot → choices [6 "all"], once needs 28; at 45 →
  [7 once, 12 week], twice needs 56, "48 games in 48 game slots", "8 teams: no byes." U12, 6 teams, one 150-minute Tuesday slot
  for 12 weeks: whole → [4]; at 60 → [5 once, 8 all]. U14 null: unchanged.
- **Unit, taken and linked:** a game at 9:45 inside a 9:00–10:30 slot links to it; a second game at 9:00 is refused only when it
  overlaps; open times list the free 45-minute pieces; `pickRow` fills the piece's end.
- **SQL fixture** (`tests/sql/`, a new file): `league_slot_taken` with two games in one slot (allowed), an overlap (refused), the
  game itself excepted; `league_games_rest_save` with two pieces of one slot in one save (allowed) and an overlapping pair
  (refused `changed`).
- **Existing suites:** `league-game-generator`, `scheduling-stage3-generate`, `league-open-times`, `league-practice-time`,
  `practice-time-stretch`, `league-game-patch`, `house-league-game-window-guard` pass.
- **On dev:** Move a game on the Kestrel Bay demo season into the free half of a two-game slot is refused only when it overlaps;
  Generate the rest there no longer reads a half-full slot as full.
- `npm run verify:changed`; `npm run typecheck` (shared modules change); `npm run check:layout --changed` on the Generate games
  window and the Schedule tab.

## Not in this session

Tournaments' game length; a break between games in one slot (S8·GL12, ideas backlog); joining back-to-back slots (S8·GL11,
ideas backlog); any change to how Practice time cuts or what it shows; an "unused" figure on the club's views (S8·GL9); rep
teams and coaches (S8·GL10); the other Stage 8 items.

## Close

`/simplify` (a new shared cutter and a changed SQL helper), `/review`, `/design` on the built window at 390px and a desk,
`/marketing` on every new sentence, `/docs` (the help articles "Generate a house league schedule" and "House league’s time" in
`lib/help-content/house-league.tsx`: Each game, the start-times line, the length includes any break, each slot is cut on its
own). `/legal` and `/accounting` are not needed (no person's information, no email; house league is never billed). The owner's
walk as a checkable artifact (20 to 50 boxes, exact logins; the "Generate walk league 2027" season on `uat-rep-club`, login
`uat-club-owner@uat-rep-club.local`, password `UATPassword2026!`, has a U12 with no games) with its section in the QA ledger;
the board line `scheduling-end-to-end` (replace its text); the plan's Stage 8 record (what was built, the commit, the date, the
migration number). Commit only our files, by explicit path, and ask first. Restart the dev server before the walk (new files,
shared modules).

## Progress (tick as you go)

- [x] Gate: `/dba` Finding #64, walk, census, drawing, `/design`, `/ux`, `/marketing` (2026-12-06)
- [x] Twelve asks ruled all as recommended; build go "go ahead and get me the build prompt" (2026-12-06)
- [x] Code leads opened; anything the code disagrees with reported before building
- [x] Migration written, `/dba` migration review, applied to dev at the owner's word ("go ahead", 2026-12-06); dictionary and snapshots
- [x] Cutter shared with Practice time; Generate games (route and window)
- [x] Generate the rest; taken, open and linked everywhere; Add a game's end
- [x] Time line; Start next season
- [x] Tests and checks (unit; SQL fixture 13/13 on dev; the Kestrel Bay check; typecheck. `check:layout --changed` NOT run: an owner question, see the close prompt)
- [x] Close (2026-12-06; walk §633 published, the commit waits for the owner's yes): `/simplify` done; the rest in [SCHEDULING_STAGE8_GAME_LENGTH_CLOSE_PROMPT.md](SCHEDULING_STAGE8_GAME_LENGTH_CLOSE_PROMPT.md)
