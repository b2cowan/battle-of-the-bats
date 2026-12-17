# Scheduling, end to end — gate prompt, Stage 8 item: a game length for each division

**Where things stand (2026-12-06):** Stages 1 to 7 are built and walked (1 to 6 on production, job 298). Stage 8 item 1 (a rep team's
families told when the club changes a practice) is built, walked (§627, 28 of 28, all six calls ruled as recommended) and committed
(`3443e9d8c`, `c7320a8e1`). **A game length for each division (ask 13) has not been drawn.** Nothing is built for it and no migration
is written. **Plan of record:** [SCHEDULING_END_TO_END_PLAN.md](../archive/SCHEDULING_END_TO_END_PLAN.md): read ask 13 (§ the asks table, row 13) and
"Stage 8 — Wider" first. **PM brief:** [SCHEDULING_END_TO_END_PM_BRIEF.md](../archive/SCHEDULING_END_TO_END_PM_BRIEF.md).

**This is a GATE session, not a build.** It ends with a `/dba` finding, one drawing and a list of asks for the owner. The build prompt
is written only after he rules them (gate, rulings, then build: the way every stage here has gone).

## What every session here keeps to

- **Settled rulings are not re-asked.** A ruling the code makes impossible is an owner question: stop, say what you found, with a
  recommendation. **Disagree out loud** and **argue from the code**, never from what this prompt or the plan says it does.
- **A deep dive = the walk first, then the stages** (memory: feedback_deep_dive_is_walk_then_stages): walk today's screens on dev,
  then draw. An old QA walk is never a gate.
- **Drawings are Claude Artifacts** (an HTML page, never the canvas), drawn from the SHIPPED components at true size, **phone and
  computer**, and `/design` and `/ux` run on them BEFORE hand-off. Every new sentence goes through `/marketing`. One spelling:
  "slot", times read "8:00 a.m." (`formatTime()` only), no dotted joins in a cell or list (owner 11-26).
- **A new artifact comes with the five cleanup candidates** from `docs/agents/ops/ARTIFACT_CLEANUP_QUEUE.md` (CLAUDE.md).
- **One shared working copy.** Stage explicit paths; ask before any commit. **No production rows**: counts and schema only.
- **Records in the same unit of work:** the board line `scheduling-end-to-end` (replace its text, never add), the plan's Stage 8
  section, the QA ledger when a walk exists.

## What the person should see and do differently (for the owner; confirm or correct it in the drawing)

Today a house league game is exactly as long as the slot it lands on. The club cuts its time into slots of one length (New schedule's
"slot length", 15 to 480 minutes, one number per club schedule), the league admin gives whole slots to a division as its game time, and
Generate games writes each game with the slot's own start and end ("Each game is 60 minutes, the length of a slot"). So a division of
seven-year-olds that wants 45-minute games and a division of fourteen-year-olds that wants 90 cannot share one club schedule unless
the club cuts separate schedules of different slot lengths. Ask 13: the league admin sets **each division's game length**, inside its
game time, the way Practice time already cuts a division's practice time. After it, the admin says "U9 plays 45-minute games" once
and Generate games honours it.

## What the code does today (verified 2026-12-06; re-verify before drawing, these are leads)

- **A game has no length of its own.** The generator copies the slot's times onto the game (`lib/league-game-generator.ts:473`
  `scheduledAt: slot.startsAt, endsAt: slot.endsAt`; also `lib/league-generate-server.ts` ~371). The window's words say so
  (`eachGame`, `lib/league-game-generator.ts:757`; footer in `GenerateGamesWindow.tsx`, whose "Change it in House league's time" door
  already points at the game-time window).
- **The slot length is one number per club schedule:** `slotMinutes` inside `club_schedules.settings` (jsonb, 15 to 480,
  `lib/club-schedule-settings.ts`), picked in `NewScheduleWindow.tsx`; "Add time of our own" has its own 30 to 180
  (`lib/league-own-time.ts`). `cutSlots` (`lib/club-schedule-engine.ts` ~152) cuts slots of that length plus the changeover.
- **`league_games` has `scheduled_at` and `ends_at`, and no minutes column.** `league_divisions`, `league_seasons` and
  `league_slot_uses` carry no game-length column either. Decide from the live `information_schema` and the dev snapshot in
  `docs/agents/db/schema-snapshots/`, never from migration files.
- **The model to copy is `league_practice_time`:** one row per season and division (`practice_minutes`, `teams_at_once`), edited in
  `PracticeTimeWindow.tsx` ("Each practice", options 30 to 120, default 60), read by `lib/league-practice-time.ts`, whose planner
  CUTS each slot into practices of that length and leaves a slot shorter than the length open. **Games have no such step: they take
  the whole slot.** A per-division game length is therefore either a new cutter (one slot, several games) or a rule that a game may
  be shorter than its slot. That is the real question, and the plan's "the way Practice time cuts practice time" assumes the first.
- **Everything downstream reads the game's own `ends_at`,** so it follows the slot today: clash checks (`lib/venue-clash.ts`;
  a missing end reads as 90 minutes), schedule health (`lib/league-schedule-health.ts`), the club calendar, the game window's
  editable end time (a game can already be shortened by hand), and the games-needed-versus-slots count in the generator
  (`lib/league-game-generator.ts` ~457), which counts SLOTS, not minutes. A game length that fits two games to a slot changes that
  count and every "games each" figure on the Generate games window.
- **House league time is never billed** (`lib/club-schedule-bill.ts`: "House league is never billed"), so a game length changes no
  permit bill and no rep bill. It may change how much of the club's hours read as used.
- **Tournaments already have this** (`divisions.settings.game_duration_minutes`, owner A39 2026-10-09, the game→division→tournament→90
  chain in `lib/booking-length.ts`). This ask is house league only; say so on the drawing and do not touch the tournament chain.

## What to do (one session, in this order)

1. **`/dba` first** (the plan requires it): where does a division's game length live (a column on `league_practice_time`'s sibling, a
   new table keyed season + division, or a field on the division), what does "no value" mean, what happens to games that already exist
   when it changes, and does "Start from last season" (`lib/house-league-start-from-server.ts`, which copies `practice_minutes`) carry it.
   Counts and schema only; the write-up is the input to the asks.
2. **Walk today's screens on dev**, phone and computer: New schedule's slot length, House league's time (the window that divides a
   slot to a division), Practice time, Generate games (steps and footer), the Schedule page and the game window. The earlier walks used
   the seasons "Practice table league 2027" and "Generate walk league 2027" (UAT fixtures; confirm which club holds them and read
   `docs/projects/active/SCHEDULING_END_TO_END_STAGE7_WALK.html` for the logins; fixture logins use `UATPassword2026!`).
3. **Census from code** (not from this list): every reader of a game's length or a slot's length and what each would do with a
   shorter game; the generator's slot arithmetic is the critical one.
4. **Draw the end state** once, as one set: where the control lives; a division with a game length that fits its slots evenly; one that
   does not (a 100-minute slot at 45); a division with no value set (follows the slot, as today); the Generate games window's figures
   band with game-length pieces; a division whose games already exist when the length changes. One club with mixed divisions (U9 45,
   U12 60, U14 90).
5. **Bring the asks**, each with a recommendation (below).
6. **`/legal` is not needed** (no person's information, no email). **`/accounting` is not needed** (no billing). Say so on the
   hand-off so nobody wonders.

## The asks to bring (from the code census; add the ones the walk finds)

1. Does a game length **cut a slot into several games** (a 90-minute slot holds two 45-minute games), or may a game only be **shorter
   than its slot**? Recommend after reading the generator: say which one the code can do without a second way to build a schedule
   (ruling 11: never a second way).
2. A slot that is **not a whole number of games** (100 minutes at 45): leave the remainder open (Practice time's rule), or refuse the
   length for that division?
3. **Where the control lives**: House league's time (the window that gives a division its slots), a field beside "Each practice", or
   Generate games. The plan says "inside its game time".
4. **Default and range**: blank follows the slot (today's behaviour, so no club changes unless it opts in)? Options and steps (practice
   is 30 to 120 in 15s)?
5. **After games exist**: does changing the length move or rebuild them? Locked once a division has games or is published, or only the
   open slots follow (the Start over rules, S3·6)?
6. **Start from last season** copies it, as `practice_minutes` does?
7. **The figures band** on Generate games: games needed versus slots, and "games each", measured in game-length pieces.
8. **House league only**, tournaments untouched (recommend yes).
9. **Display of unused time** left over from a shorter game on the club's hours views (no billing effect).
10. Is any change needed for **rep teams or coaches**? The code says none today.

## Hand-off (what you give the owner)

The `/dba` finding in plain words, the drawing link, the asks with a recommendation each, the five cleanup candidates, and the
build-or-not question. **Do not write the build prompt** until he rules.
