# Scheduling, end to end — close prompt, Stage 8 item: a game length for each division (Session I, close)

**What this is:** the close of Session I. The build is done on dev and not committed. Everything left is review, words, help,
the owner's walk and the records, then a commit the owner says yes to. **Build prompt (read its rulings first):**
[SCHEDULING_STAGE8_GAME_LENGTH_BUILD_PROMPT.md](SCHEDULING_STAGE8_GAME_LENGTH_BUILD_PROMPT.md). **Plan of record:**
[SCHEDULING_END_TO_END_PLAN.md](../archive/SCHEDULING_END_TO_END_PLAN.md) §2 ruling 13 and the Stage 8 bullet "A game length per
division". **Drawing (binding):** https://claude.ai/artifact/7XwEYSDFyY9nWRfdyWdSaP (source
`SCHEDULING_STAGE8_GAME_LENGTH_DRAWINGS.html` beside this file). **Database review:** Finding #64 in
`docs/agents/db/DB_ARCHITECTURE_REVIEW.md` (its migration review, 2026-12-06: sound).

One session, in a fresh chat.

## What every session here keeps to

- **The rulings are settled** (S8·GL1–12 in the build prompt). A ruling the code makes impossible is an owner question.
  **Disagree out loud, argue from the code**: every lead below was read on 2026-12-06; open it before you act on it.
- **One shared working copy.** Other sessions commit on `dev` while you work. Stage explicit paths only, check whose lines are
  in a shared file before staging, and **ask the owner before any commit**. No `Co-Authored-By` line in the message.
- **No production rows**, counts and schema only (production held 0 league divisions, games and slot uses on 2026-12-06).
- **Spelling:** "slot"; a "game slot" is room for one game; times only through `formatTime()` ("8:00 a.m."); no dotted joins
  in a new cell or list row; one lime per window; no door drawn disabled.
- **Re-read this file before you publish or hand off.** Another session may have edited it.

## Where it stands (2026-12-06)

**Built on dev, all of build sections 1 to 8:** the `league_divisions.game_minutes` column (null = the whole slot); slots cut
into game slots before the unchanged planner (`lib/slot-cut.ts`, `cutGameTime`); the **Each game** field in Generate games
step 1 and Generate the rest (`GameLengthField.tsx`) with its line (start times, left-over time, too-short slots, "no longer
fits"); counts in game slots; the length saved inside both save functions; "taken" an overlap test and "linked" containment
everywhere (SQL `league_game_span` / `league_slot_taken`, JS `spansOverlap` / `openGameSlots`, the season calendar); Add game's
end the start plus the length (through `addBookingDefaults`, the page passes the fitted length first); the time line's "Its
games are 45 minutes long."; Start next season copies the length.

**Migration 607** applied to dev 2026-12-06 at the owner's "go ahead". `tests/sql/game-length-fixture.sql` passed 13/13 there;
both house-league schedule check scripts pass with the new signatures. Dictionary updated, snapshots refreshed, the production
step written in `supabase/migrations/MANUAL_PROD_STEPS.json` (pending; migration before code).

**The Kestrel Bay check (dev, rolled back):** on a real U11 slot holding two 90-minute games, neither half is taken by the
other; moving the first game over the second is refused; with the second postponed, moving the first into its half is allowed.
Generate the rest's open list, run over U11's real slots: with the length left empty (as the demo is saved) a half-freed slot
still reads full; at 90 minutes the freed half is offered. Probes kept in `.probe/kestrel-game-length.sql` and
`.probe/kestrel-rest.ts`.

**`/simplify` done 2026-12-06.** Fixed: Add game's end never used the game length (the page now passes it to
`addBookingDefaults`; a test pins it); a double read on every length pick in Generate the rest; the four "does it fit" helpers
cut to two; one cutting loop; the season calendar parses each slot once. Left, on purpose: one resolver for the windows and the
route (they measure clock rows and instants), sharing `openGameSlots` with `restState` (different shapes), renaming the open
slot's `slotId` to `key` in the window types, a shared sentence-ending helper (a product-wide tidy), the planner's own
`overlaps()` (not in this diff). Don't re-raise these as new; argue them if you disagree.

**Checks:** 243 tests across the 13 scheduling suites pass; `tsc --noEmit` is clean **when
`app/[orgSlug]/admin/accounting/teams/page.tsx` is left out** (another session's file, mid-edit, a JSX syntax error);
focused lint is warnings only. The full `npm run verify:changed` fails only on other sessions' tests (stripe-mode prefix,
club-schedule-parts-guard via the untracked `scripts/seed-milton-followup-extras.mjs`, online-payments-console `fee_record`).

**Behaviour changes to say plainly on the walk and in the record** (all inside the rulings):
- A game that runs past its slot's end is no longer "on" that slot (no "Time from" link), since linked = containment.
- A booking made by hand still closes its whole slot (only games share a slot).
- Changing only a game's end does not re-place it on another slot (S8·GL5).
- With no length picked, nothing changes for any club.

## The close, in order

1. **`/review`** on the Stage 8 diff only (the file list below). Apply what it confirms; record the rest.
2. **`/design`** on the built Generate games step 1 and Generate the rest (the Each game field and its line), and the
   Schedule tab's time line, at **390px and a desk**, against the drawing's tabs. The field's CSS is in
   `GenerateGames.module.css` (`.gameLength`, `.gameLengthLine`; one column and a 44px select under 640px).
3. **`/marketing`** on every new sentence: the `GENERATE_WORDS` additions in `lib/league-game-generator.ts` (`eachGameField`,
   `wholeSlot`, `minutes`, `gamesStart`, `nothingPlayed`, `tooShortForGame`, `noLongerFits`, `saveRest`'s ", 45 minutes
   long", the game-slot counts) and `LEAGUE_TIME_WORDS.line.gameLength` in `lib/league-time.ts`. A word change updates the
   tests that pin it (`tests/unit/scheduling-stage8-game-length.test.ts`, `schedule-parts-walk-faults.test.ts`).
4. **`/docs`**: the help articles "Generate a house league schedule" and "House league’s time" in
   `lib/help-content/house-league.tsx`: Each game, the start-times line, the length includes any break, each slot is cut on
   its own (two slots back to back are never joined), and nothing changes until a length is picked. Keywords too.
5. **Owner question, still open: the layout check.** `npm run check:layout --changed` widened to every screen (384) because
   `GameWindow.tsx` counts as shared, and its `repClubOwner` session had expired; the repair
   (`npx playwright test --config playwright.config.ts --project=auth-setup`) **signs every other session out**. Ask the owner:
   repair and check only the Generate windows and the Schedule tab, or leave it to the release's staging sweep. Do not run it
   unasked.
6. **Restart the dev server** (new files, `lib/db.ts` and `lib/types.ts` changed): stop it, `rm -rf .next`, `npm run dev`,
   wait for Ready, and confirm `http://localhost:3000/platform-admin/login?next=%2Fplatform-admin` is 200.
7. **The owner's walk** as a checkable Claude artifact: 20 to 50 boxes, one action each, exact logins, a **Copy summary**
   button; **5 cleanup candidates** from `docs/agents/ops/ARTIFACT_CLEANUP_QUEUE.md` in the same reply (CLAUDE.md rule). Login
   `uat-club-owner@uat-rep-club.local`, password `UATPassword2026!`, club `uat-rep-club`, season "Generate walk league 2027"
   (its U12 has no games). **Read that season's U12 game time on dev first** (slot lengths, days) so every box names what will
   really show, and trace each sentence to the branch that renders it. Cover: the field opening on "The whole slot"; a length
   that cuts each slot in two (the counts and the start-times line change, step 2's choices change); a length that leaves time
   over; the save, then the time line sentence; Generate the rest with a length; Add game's end; Move a game onto the other
   half of a full slot (refused) and onto a free half (allowed); a length too long for every slot after the time changes (the
   "no longer fits" line); Start next season carries the length. Its section goes in
   `docs/projects/active/OWNER_QA_LEDGER.md` (next § number; never re-sort).
8. **Records:** the plan's Stage 8 record (what was built, the commit, the date, migration 607 on dev, the behaviour changes
   above); the board line `scheduling-end-to-end` in `docs/agents/strategy/OWNER_BRIEF_PROJECTS.json` (replace its text, never
   add; next step ≤200 characters; the file is hand-formatted, never re-stringify it); tick the build prompt's last box and
   this file's boxes.
9. **Ask the owner to commit**, then commit by explicit path and run `git show --stat HEAD`.

**Owner questions to carry, not act on:** the layout check (5); setting Kestrel Bay's U11 to 90 minutes in
`scripts/seed-prospect-demo.mjs` so the demo shows the new rule (that file holds another session's uncommitted changes).

## The files (Stage 8's own, and where they're shared)

**Wholly this work:** `lib/slot-cut.ts`, `components/admin/kit/club/league/schedule/GameLengthField.tsx`,
`supabase/migrations/607_a_division_has_a_game_length.sql`, `tests/sql/game-length-fixture.sql`,
`tests/unit/scheduling-stage8-game-length.test.ts`, the build prompt, the drawing HTML and this file.

**Changed for Stage 8 (check each diff is only Stage 8 before staging):** `lib/league-game-generator.ts`,
`lib/league-generate-server.ts`, `lib/league-team-facts.ts`, `lib/league-open-times.ts`, `lib/league-season-calendar.ts`,
`lib/league-game-place.ts`, `lib/league-practice-time.ts`, `lib/league-time.ts`, `lib/house-league-start-from-server.ts`,
`lib/db.ts` (one line), `lib/types.ts` (one field), the routes `schedule/route.ts`, `schedule/[gameId]/route.ts`,
`schedule/generate/route.ts` and `venue-check/route.ts` under `app/api/admin/house-league/seasons/[seasonId]/`, the page
`app/[orgSlug]/admin/house-league/seasons/[seasonId]/schedule/page.tsx`, `GenerateGamesWindow.tsx`,
`GenerateRestWindow.tsx`, `GameWindow.tsx`, `GenerateGames.module.css`, `time/HouseLeagueTimeLine.tsx`, the check scripts
`scripts/house-league-schedule-publish-check.sql` and `scripts/schedule-parts-house-league-check.sql`, the tests
`league-open-times.test.ts`, `league-team-facts.test.ts`, `schedule-parts-walk-faults.test.ts`.
**Added at the close:** `lib/league-path.ts`, `lib/league-open-times-server.ts`, `tests/unit/league-path.test.ts`,
`lib/help-content/house-league.tsx`, the walk `SCHEDULING_STAGE8_GAME_LENGTH_WALK.html`, `docs/projects/active/OWNER_QA_LEDGER.md`
(§633 only: §632 is another session's).

**Shared, stage only Stage 8's hunks:** `docs/agents/db/DATA_DICTIONARY.md` (three hunks: `league_divisions.game_minutes`,
the `league_slot_taken` note, the `league_games_rest_save` note); `docs/agents/db/DB_ARCHITECTURE_REVIEW.md` (Finding #64);
`supabase/migrations/MANUAL_PROD_STEPS.json` (the 607 entry sits in ONE hunk with another session's **608** entry: stage
607's lines only, `git add -p` or a temp copy); the snapshot files under `docs/agents/db/schema-snapshots/` (the 607 refresh;
608's may be in them too); the plan, the PM brief and `SCHEDULING_END_TO_END_BUILD_PROMPT.md` (the gate session's Stage 8
lines are ours; the plan's ruling-15 lines may be another session's, so ask or leave them); the board JSON (other projects'
lines are in it).

**Production, later:** migration 607 goes before the code that carries Stage 8 (`MANUAL_PROD_STEPS.json` has its checks).

## Progress (tick as you go)

- [x] Build, migration on dev, dictionary, snapshots, production step, `/simplify` (2026-12-06)
- [x] `/review` (2026-12-06; fixes and what was left are in the plan's record)
- [x] `/design` (390px and a desk): matches the drawing
- [x] `/marketing`: two wording calls, on the walk
- [x] `/docs`
- [x] Layout check: owner's answer (2026-12-06: leave it to the release's staging check)
- [x] Dev server restarted
- [x] Walk artifact (https://claude.ai/artifact/CYCA3s2zkg6KUduqKVN7sH), ledger §633, 5 cleanup candidates
- [x] Plan record, board line, build prompt box
- [x] Commit asked for and made (2026-12-06)
