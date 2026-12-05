# Club Website Enhancements — Stage 6 build prompt (Scores that land faster)

> Written 2026-12-05, after the Stage 6 drawing and its rulings (owner: "i agree with your recommendations", all eleven asks A;
> then "can you give me the build prompt?"). **Four sessions, in order**, each pasted into a fresh chat (`/clear` first):
> - **6A** (small, on its own): *"Read and follow docs/projects/active/CLUB_WEBSITE_STAGE6_BUILD_PROMPT.md — Session 6A"*
> - **6B** (Pass 1, the cheaper check), **6C** (Pass 1 ends here: one shared check, 15 seconds, the refreshes), **6D**
>   (Pass 2, the motion) the same way.
>
> Plan: `CLUB_WEBSITE_ENHANCEMENTS_PLAN.md` (§6 Stage 6; §7 "Stage 6 … RULED 2026-12-05"; the three Stage 6 Progress entries of
> 2026-12-04: Part 1 the census and the measurement, the source of every code citation below; the reviews entry; and the
> `/design` entry). Status lives on the board (project `club-website`).
> **The drawing is the spec:** `CLUB_WEBSITE_STAGE6_DRAWINGS.html`, https://claude.ai/artifact/Uz5ysuszP2McAo6hzCcWvS. Tab 2 is
> how fast (the measurement, the cost table, the options, what `/db` and `/strategy` found), 3 a score landing, 4 a standings
> row, 5 a bracket slot, 6 the quiet moments, 7 the admin side, 8 the build's shape, 9 the asks. **The drawing's frames are the
> look; the shipped CSS is the truth** (the `/design` pass already corrected the drawing against it; where they still differ,
> the shipped CSS wins, and say so).
> Where this prompt and the plan differ, the plan wins; where the plan and the CODE differ, the code wins. **Say so out loud
> before building on a plan claim**: this plan was wrong four times in Part 1 alone.

## ⛔ Start conditions (every session)

1. The 11 rulings are in plan §7, ticked ("Stage 6 … RULED 2026-12-05"). If not, stop and tell the owner.
2. **Other sessions share this working copy and the dev branch.** Commit your lines through a private index
   (`reference_partial_commit_shared_tree.md` in auto-memory), never `git add -A`. The plan, the board, the dictionary and
   `MANUAL_PROD_STEPS.json` are shared files: commit only your hunks. **No commit without the owner's word.**
3. **The dev server was stopped on 2026-12-04** (it exited while another session's unfinished edit to
   `lib/help-content/org.tsx` had a syntax error, which breaks the ADMIN pages' compile). Before any browser step: check that
   file compiles (`npx tsc --noEmit` is too heavy; open it, or just start the server and read its log), then `npm run dev` with
   network access, and verify `http://localhost:3000/platform-admin/login?next=%2Fplatform-admin` returns 200 with no Supabase
   `EACCES` (AGENTS.md "Local Dev Server"). Do not restart a server that is already healthy.
4. **Measuring tools exist and are re-runnable**: `.probe/stage6-lib.mjs`, `stage6-save.mjs`, `stage6-latency.mjs`,
   `stage6-hidden.mjs`, `stage6-shots.mjs` (they re-seed the dev `live-demo` tournament with `scripts/seed-live-tournament.mjs`,
   sign in without a browser as `admin@dev.local` with `devpass123`, and drive a headless phone-sized browser). Dev only,
   never production. Read them before writing new ones.
5. **Product Manager UX summary first** (AGENCY_RULES): before any code, give the owner a plain-language summary of what a
   parent, a coach and a director see and do differently after THIS session, and the plan. Blocking.
6. **Nothing here needs a database migration.** If a session finds it does (the "check summary" in 6B is the likeliest
   place), STOP and ask the owner; do not write one.
7. **Not in Stage 6, however tempting:** a "check now" nudge (ruled a later pass, only if real crowds need it); any plan gate on
   speed (ruled none); a hosted push service; scores streamed over the open games feed; a standings row slide (drawn as option B,
   ruled out for the first pass); undoing a bracket advance when a result is taken back (found while measuring, a separate
   question for the scheduling stages); a "Corrected" word or a "Last checked" line (both ruled out); the Big Board.

## What the owner ruled (plan §7, 2026-12-05; build exactly this)

All eleven asks were A. In plain terms:

- **S11 (first, on its own):** the save no longer reads every game on the platform when a game is completed.
- **S1 speed:** faster checking while a game is live. No new outside service, no new way to read anything.
- **S2 interval:** **15 seconds while a game is live; 60 seconds on an event day between games; for everyone, every plan.** "Live"
  = from 30 minutes before the day's first game to the end of the day's last window (widened by S7). Outside event dates, no checking (as today).
- **S3 order:** make each tournament check cheaper first; then one shared check; then the faster interval. (The plan's
  "merge the three checks first" is pushed back: the duplicate exists only in the installed app.)
- **S4 no gate:** one interval for every plan, no plan lookup on the public check path.
- **S5 motion first pass:** the quiet set only, no slides (§6D).
- **S6 standings on a phone:** the row stays put with a wash and the ▲ / ▼ arrow. No slide.
- **S7 widen the games check's close:** stay on until every game today has its result, capped at 2 hours past the last
  scheduled end (so a house league score entered after the game, and a long final, still land), in the same build.
- **S8 a corrected (lower) score:** swaps at once and rings the card. No roll down, no new word.
- **S9 a lost connection:** silent, as Stage 1's G11 ruled (a failed check says nothing; the page keeps what it shows).
- **S10 refresh where there is none:** the champions page, the Tournament Overview and the desktop My Team card join the check in pass 1.

## Findings that are build rules (not asks)

- **The wait is the interval, not the save.** Measured on dev (eight tries): send to seen 4.3 s fastest, 10.2 s median, 25.0 s
  slowest at a 30.6 s check; the save is about 1 s; a check answers in about 0.5 s. A 15-second check should measure about half.
- **The tournament read is uncached and costs about 8 to 13 calls to the database per check** (`app/api/public/tournament-data/route.ts:8,46`
  is `force-dynamic` with no Cache-Control; `lib/public-tournament-data.ts:127-227`). The calls, not the rows, are the cost
  (`/db`: about 0.3 ms of database time for the biggest dev tournament). Three of them run one after the other first: the
  organization by slug, then ALL the organization's tournaments (every year, `select *`), then the contact chain (1 to 3 more
  calls ending in an Auth admin read, `lib/db.ts:~1888`). Nothing is cached anywhere (`lib/db.ts` has no `unstable_cache` or
  React `cache`).
- **Faster checking doubles reads per open tab.** At 15 s with today's check: ~2,160 reads per tab-hour (vs 1,080 now). With the
  cheaper check the drawing's estimate is ~1,100 (about today's load at twice the speed) on the assumption of about 15 score
  changes an hour across a tournament; **re-measure, do not trust the estimate.**
- **A held answer is also a delayed answer.** The club read is held up to 20 s at the edge
  (`app/api/public/club-games/[orgSlug]/route.ts:24`, `s-maxage=20`, deliberately no `stale-while-revalidate`); whether the
  edge honours it was never proved (§9). With a 15 s check it can make the club home's worst case 35 s. Do not add a hold to the
  tournament read. Do not lengthen this one.
- **The "something changed" summary must be computed over what the public sees, never over hidden rows** (published divisions,
  held-back opponents; `onlyPublishedGames`, `lib/public-games.ts:28`; the public shape `lib/public-teams.ts:24`). A summary
  over raw rows would tell a stranger that a held-back division changed. `/db` named the honest ingredients (the games' visible
  columns, which divisions are published, team status, news) and said `games` has NO `updated_at` and no trigger.
- **Do not hold or remember publish state for long.** The organization, its tournament list and the contact may be remembered
  for **at most 5 seconds** (they rarely change mid-event); a tournament switched to draft or unpublished must not stay
  visible longer than that plus one check. Divisions' publish state is NEVER remembered. Say the number to the owner.
- **`RollingNumber` (`components/public/RollingNumber.tsx`) is shared by the coaches portal** (`CoachLiveSchedule`) and the dock as
  well as the public pages. A behaviour change in 6D (no roll when a number goes DOWN) lands on all of them: say so, and run
  the coaches' surfaces' tests.
- **In the shipped code a live game and a final are different pieces** (`PublicLiveCard` is a standalone card with a 3 px green
  left edge; a final is a row in the day's list, `PublicSchedule.tsx` ~lines 177 to 211). The drawing's "the pill settles in place"
  needs one piece kept mounted through the change. This is the one motion that is more than a style (6D).
- **Under reduced motion today a changed score has no marker at all** (`PublicSchedule.module.css:200` switches the ring off; the
  roll becomes an instant swap). The drawing's fix is a steady ring for 3 seconds that then drops at once.
- **The standings arrow today sits before the name** (`.movement` in `PublicStandings.module.css`, rendered at
  `PublicStandings.tsx:~158-165`), so showing it pushes the name over and the table grew 16 px in measurement. The drawing puts it
  in the cell's top-right corner.
- **Guard tests exist for the old paths and must keep passing:** `tests/unit/club-website-stage1-pass2-guard.test.ts` (the club
  check: window, 15 s timeout, 30 s `useVisiblePoll`, hidden pause), `club-website-stage1-reads-guard.test.ts:325-340` (the club
  read held 15 to 30 s, no stale-while-revalidate, no tag cache, no realtime), `public-tournament-stage3-guard.test.ts:136-146` (the
  game refresher's `intervalMs = 30_000` — **this number changes in 6C; update the guard to the new single home, and say so**),
  `public-tournament-stage5-guard.test.ts:62-71,165-196` (the team page's one timer; the dock, rail card and ticker read
  `schedule-preview`), `public-tournament-stage4-guard.test.ts:151` (the deleted fast path stays deleted).
- **Words: none are new in the ruled set.** Times only "8:00 a.m." through `formatTime()`; the spelling gate applies (`npm run check:spelling`).

## Read first (delegate broad reading to a helper; open the lines a conclusion turns on yourself)

- The plan's Stage 6 Progress entries (Part 1 census with its per-surface table; the measurement; the reviews) and §7.
- The drawing's tabs 2, 3, 4, 5, 6 and 8 (open it in a browser: the specimens are playable and have a Reduced motion switch).
- The poll hooks: `lib/hooks/usePublicTournamentLive.ts` (30 s `setInterval`, hidden skip at `:53`, catch-up at `:62-66`),
  `lib/hooks/useVisiblePoll.ts` (30 s, `GAME_DAY_POLL_MS`, visible only), `lib/hooks/useClubGamesCheck.ts`,
  `lib/hooks/useTodaysTournamentGames.ts`, `lib/public-tournament-client.ts`, and every caller of them (the census table lists
  them: `PublicSchedule`, `PublicStandings`, `PublicPlayoffs`, `PublicTeams`, `GameDetailLiveRefresher`, `PublicTeamPage`,
  `MyTeamDock`, `TodaysResultsLine`, `DesktopMyTeamRailCard`, `LeagueScoresRefresher`, `ClubGamesPart`, `CoachLiveSchedule`, the
  admin Results, board and check-in screens).
- The window logic: `lib/club-game-live.ts:22-30,77-94,100-141` and `lib/club-games-read.ts:128,244-252,260` (a tournament's
  last game gets start + 90 + 30 with no per-game length, `:245-251`).
- The save path: `app/api/admin/games/route.ts:1032` onward, `lib/tournament-scoring-service.ts`, `lib/db.ts:914-939` (`getGames`),
  `lib/db.ts:1025-1043` (`updateGame` and its whole-platform `getGames(undefined, options)` at `:1038`), `lib/db.ts:1118-1185`
  (`advancePlayoffs`).
- The public layout standard `docs/agents/design/PUBLIC_PAGE_LAYOUT_STANDARD.md`, the club-site look rulings and any motion
  ruling in in-repo `memory/design_decisions.md` (**1.5 MB: have a helper search it for motion, reduced motion, odometer, ring,
  wash; the Part 2 `/design` review did NOT**), and the owner's UI conventions in the auto-memory index.

---

## Session 6A — the save reads one game, not the platform (S11; nothing anyone sees)

**Goal.** Completing or forfeiting a game must not read every game on the platform to find one. Today
`lib/db.ts:1036-1038` does `(await getGames(undefined, options)).find(x => x.id === id)` after every completed or forfeit save;
`getGames` has no paging and the database returns at most 1,000 rows (confirmed on dev and production). Rows come oldest first,
so once the platform passes 1,000 games the newest drop out, `.find()` returns nothing and bracket advancement is **silently
skipped**. Production holds 53 games, dev 757, so nothing is skipped today.

**Build.** Read the one game by id (an `id` filter) with the same client and options, keep every other behaviour of `updateGame`
identical (the order of the write, the advancement, the playoff seed re-resolve). Look at every other caller of `getGames` with
no tournament id and report them (the census found this the only one in the save path; check the whole repo).
**Tests:** a unit test that a completed save advances the bracket when the platform has more than 1,000 games (a stub that
returns only 1,000 rows from an unfiltered read and the game by id), and that the read is by id. Re-run the dev measurement
`.probe/stage6-save.mjs`: a completing save should be no slower than the 0.9 to 1.9 s baseline.
**Dictionary lines (same unit of work; `/db` supplied the text, the plan Progress entry "Reviews heard 2026-12-04" holds it):**
correct the `games` "Who reads it" bullet (names the deleted `LogicSyncBracket`), the rep scores "prod-pending" note
(mig 158 is on prod), and the three `chat_reminder_*` "prod-pending" lines (mig 206 is on prod); do NOT touch the house league
"postponed" line (it is not stale). Find the lines by their text, not their old numbers (they drifted). Then
`npm run refresh:snapshots` only if a schema fact changed (none should); `npm run check:dictionary` must pass.
**Close.** `npm run verify:changed`; `npm run typecheck` (a shared module changed); `/simplify` is not needed (a small change);
offer `/review`. One commit, its own, the message says what behaviour changes ("completing a game no longer reads every game
on the platform"). Records: plan Progress, the board line.

---

## Session 6B — Pass 1a: a cheaper check (S3 first half; nothing anyone sees)

**Goal.** A tournament page's check costs a few tiny reads instead of 8 to 13 calls, and fetches the full page only when
something changed. No page looks different. This is the biggest cost lever and the riskiest piece: it touches the public read
that every tournament page depends on.

**Before code (blocking): `/db` sign-off on the mechanism.** Write down (and tell the owner in plain words) the exact summary:
which reads, what is hashed, and the proof that it is computed over the PUBLIC shape (a held-back division or opponent changing
must not change the summary). Cover the blind spots `/db` listed: a staff correction, a reschedule, a bracket slot filled by
advancement, a cancel, a deleted game, publish/unpublish (a division's visibility), a team renamed or withdrawn, news. A summary
that misses one of them is a bug that shows as a stale page, which is worse than a slow one. If the honest mechanism needs a
database change, STOP and ask.

**Build.**
1. **Remember the slow-changing lookups** for at most 5 seconds: the organization by slug, its tournament list, the contact. One
   small helper with a clearly named TTL constant, keyed by slug, per server instance. Never remember divisions' publish state,
   games, teams, or announcements. Tests: a change inside the TTL window is visible after it; a draft/unpublish is gone within
   TTL + one check.
2. **A quick check** for the tournament section the schedule page, the dock, the ticker, the game page, the team page and
   the standings read: a new, public, published-only way to ask "has anything changed since the summary I hold?". It returns the
   new summary (and nothing else that is not already public). It must be listed in the route's published-only whitelist
   (`VALID_SECTIONS` in `app/api/public/tournament-data/route.ts`), never reveal a draft or held-back division, have no query
   string beyond what the route already takes, and follow the club-games route's rule that a failure is never cached.
   **No Cache-Control hold on it** (a held answer is a delayed answer).
3. **Wire it into the one place every tournament check goes through** (`fetchPublicTournamentData`,
   `lib/public-tournament-client.ts`, and `usePublicTournamentLive`): hold the last summary; ask the quick check; fetch the full
   section only when it changed (or on the first load, or after a failure). A failed quick check falls back to the full fetch,
   never to silence. The page's own initial server render still holds the first summary (no extra read).
4. **Keep the interval at 30 s in this session.** 6C changes it. This session must show nothing new on any page.

**Guards (tests).** The summary does not change when a held-back division's game changes; it DOES change for each blind-spot
case above; the quick check route lists only public sections and takes no cache hold; an unchanged summary costs no full fetch;
a changed one costs exactly one. Re-run `.probe/stage6-latency.mjs` and `stage6-hidden.mjs` on dev: **latency must be unchanged
or better** (a stale page here is the failure), and count the database calls per quick check (the server log or a counter) and
report it against the 8 to 13 baseline.
**Close.** `/simplify` (a new abstraction), `/review` (high-risk: shared public read, correctness lens first), `/db` on the
final shape, then `npm run verify:changed`, `npm run typecheck`, the commit (its own, behaviour-change message). No walk yet
(nothing visible); 6C's walk covers it. Records: plan Progress, the board line.

---

## Session 6C — Pass 1b: one shared check, 15 seconds, the refreshes, the wider window (S1–S4, S7, S10)

**Carried from 6B (2026-12-05; plan Progress "Session 6B built on dev").** 6B's mechanism is NOT the one §6B above describes
(owner yes): there is no quick-check section. The route answers `304` against an `ETag` of its exact public JSON, and
`fetchPublicTournamentData` holds the last answer per address, sends the tag, returns the SAME object on a 304, and shares
an in-flight request (never one older than 15 s). Build 6C on that: (1) **the live hook must keep handing EVERY answer to
its page** — the schedule, standings, playoffs and teams pages move their clock on each one (a skip froze them; guarded in
`club-website-stage6b-check.test.ts`); (2) that test also pins the hook's `intervalMs = 30_000` — **change it with the
stage 3 guard** when the interval moves; (3) a 15 s check against the 5 s server memory means a lone tab never hits the
memory (only a crowd does); re-count reads with the test's `[6B] reads per check` line; (4) whether the edge passes
`If-None-Match` through is unproven — put "a quiet tab's checks come back 304" in the staging walk; (5) the probes look the
semifinal ids up (`liveDemoIds()` in `.probe/stage6-lib.mjs`), and `.probe/stage6b-quiet.mjs` counts 200 vs 304; (6) the
contact read still waits before the section reads on a cold check (1 to 3 round trips, serial) — starting it alongside
them is a free saving if 6C touches the feed.

**Goal.** A score reaches a parent's phone in about half the time (average about 8 seconds, worst about 16), the same for every
plan, on every score surface, with the pages that never refreshed now refreshing. Nothing new appears on any page.

**Build.**
1. **One home for the numbers**: a small module (for example `lib/public-score-check.ts`) holding `LIVE_MS = 15_000`,
   `IDLE_MS = 60_000` and the rule for "live" (below). Nothing else in the repo may hold a public-score interval. The existing
   `GAME_DAY_POLL_MS` (`lib/hooks/useVisiblePoll.ts:14`) and `usePublicTournamentLive`'s `intervalMs = 30_000` default
   (`:36`) read from it.
2. **"Live" for tournament pages:** from 30 minutes before the day's first game to the end of the day's last game's window
   (start, plus its real length where known, plus the 30-minute grace), widened by S7, computed on the client from the games the
   page already holds (no extra read). Outside it on an event day: `IDLE_MS`. Outside the tournament's dates, or a tournament not
   active: no checking (as today).
3. **S7 for the club home and house league:** the check does not close at the last scheduled end + 30 minutes while any of
   today's games has no result yet, capped at 2 hours past the last scheduled end (`lib/club-game-live.ts` `gameDayCheckWindow`;
   `lib/hooks/useClubGamesCheck.ts:56` keeps its "until an answer made after the close" rule; give a tournament's last game its
   real length at `lib/club-games-read.ts:245-251`). House league scores arrive as a final after the game
   (`club-game-live.ts:143-160`), so this is the case that matters most. Test: a house league game scored 40 minutes after its
   end still lands on an open page.
4. **One shared check for the installed app's duplicates:** the page, `MyTeamDock`, `TodaysResultsLine` (via
   `useTodaysTournamentGames`) and the team page stop owning their own timers; they subscribe to one check per tab and tournament
   (a tiny module-level store keyed by orgSlug/tournamentSlug/section). `PublicTeamPage` stops checking outside the event's dates
   (`:142-170`); the dock's 30 s clock timer (`MyTeamDock.tsx:120`), the ticker's 60 s re-sort (`TodaysResultsLine.tsx:101`) and
   `Countdown.tsx:47` pause while hidden. `GameDetailLiveRefresher.tsx` (the game's own page) uses the same check. Note: a
   changed game still costs a second read through `router.refresh()`; leave that as it is unless it is trivial to fold in.
5. **S10, add a refresh** to the champions page (`champions/page.tsx`, a `force-dynamic` server page), the Tournament Overview
   (`page.tsx`, its "Live now / Latest results"), and the desktop My Team rail card (`DesktopMyTeamRailCard.tsx:38-45`, which
   reads once and never again). Use the existing pattern of `LeagueScoresRefresher` (a client component that asks the shared
   check and calls `router.refresh()` only when the answer changed).
6. **The club home's hold:** shorten `s-maxage=20` at `app/api/public/club-games/[orgSlug]/route.ts:24` to match the faster check
   (the plan's recommendation is a few seconds, not zero) ONLY IF the edge's behaviour is proved on the staging site first (a
   `curl -I` pair a few seconds apart shows the same `Date`/an `Age` header); if it cannot be proved, say so and leave the hold,
   and tell the owner the club home's worst case stays about 35 s. Update `club-website-stage1-reads-guard.test.ts` to the new number.
7. **Admin screens** (`results/page.tsx` ~`:189` and the board and check-in screens) read their interval from the same module,
   so the director never sees a score later than a parent. No new look, no animation.
8. **The guard tests** (new, one file): no public score surface keeps its own timer (every `usePublicTournamentLive`,
   `useVisiblePoll`, `setInterval` in the census's surfaces goes through the module); the two numbers are pinned (changing one
   needs a decision); every surface pauses while hidden and checks once on return; no public page opens a browser database
   connection or `.channel(` (widen the home-only guard to every public score surface); the shared check makes one request per
   tab per interval however many components subscribe. Update the three older guards named above rather than weakening them.
9. **Help (`/docs`):** three lines say "30 seconds": house league help (`lib/help-content/house-league.tsx` ~line 1300) and the
   tournament director's Results and Check-in help (`lib/help-content/tournaments.tsx` ~lines 2104 and 2255, with their `keywords` /
   `searchText`). Change them to the new, true wording. Say it as a range, not a promise ("within about 15 seconds while a game is on").

**Measure (blocking for "done").** Re-run `.probe/stage6-latency.mjs` (eight or more trials spread across the cycle) and
`stage6-hidden.mjs` on dev and put the numbers in the plan next to the baseline (4.3 / 10.2 / 25.0 s; one request per ~30.6 s).
**Target: median about 8 s, worst about 16 s, one request per ~15.6 s per open tab, zero while hidden, catch-up within a second.**
Also count database calls per minute for one open tab before and after. If the numbers miss, say so; do not round.
**Close.** `/simplify`, `/review` (high-risk, shared hooks used by the coaches portal too), `/docs`, `/legal` (expect "not
applicable": no new service, no stored visitor signal; say so in one line), `npm run verify:changed`, `npm run typecheck`,
`npm run check:layout --changed` is not needed (nothing visible). **The walk, two real phones** (an Artifact, 20 to 50
checkable boxes, one action each, exact logins, per the owner's conventions): save a score on one phone and watch the other
(screen on; screen off for a minute and back on); the standings, the schedule, a game's own page and the club home; a house
league score entered after the game's end; the champions page and the Overview refresh; the installed app's dock; the director's
board. Hand the walk to the owner; do not mark it passed. Pass 1 is complete when it passes. Records: plan Progress, §7, the board, the Owner QA Ledger entry.

---

## Session 6D — Pass 2: the motion (S5, S6, S8; the drawings in tabs 3 to 6)

**Goal.** The page tells a parent what changed, quietly, once. Nothing moves unless its own value changed; nothing moves under a
finger; nothing slides; reduced motion is honoured with a marker instead of silence. No sound, no haptics, no confetti.

**Build (in this order; each is its own commit-sized piece).**
1. **Reduced motion becomes a marker, not silence.** Today the roll becomes an instant swap and the ring is off. Under
   `prefers-reduced-motion`, a changed card keeps a **steady** ring (the same box shadow in the club's accent, not animated) for
   3 seconds and then drops at once. The ring's lifetime today is set where `changedScheduleGameIds` is applied and cleared
   (`PublicSchedule.tsx:95-99`); give reduced motion its own 3 s clear. Apply the same steady marker to every surface that rings.
2. **A score going down swaps at once and rings (S8).** `RollingNumber` rolls only when the number goes UP; a lower number
   swaps instantly and the card rings. No new word. Remember `RollingNumber` is shared (see the build rule); run the coaches'
   portal tests.
3. **The Final settle (needs one piece kept mounted).** When a live game ends, the same card becomes the Final: the pill eases
   from green to grey (0.4 s colour, 0.3 s settle), the winner's name goes bold, the green left edge fades, the ring marks it.
   This needs `PublicLiveCard` and the final row in `PublicGameRow`/`rowGroup` to share a mounted piece (or the card to move into
   the list without remounting its score). **Say how you solved it before building; if the honest answer is a rewrite of the
   schedule's grouping, STOP and tell the owner**, since that is more than the drawing promised. Same pill settle on the game's own
   page (`PublicGameDetails`) and on the club home.
4. **Club home: the row lands in Final with a ring.** `ClubGamesPart.tsx:110` re-keys a row into another band on Live to Final
   (a remount, a jump, no marker). Keep the band move (the bands are the page's structure); add the ring on the row where it lands,
   and let the "N live now" count change in place. Nothing slides.
5. **Standings (S6).** On a rank change the changed rows wash for 1.6 s (`color-mix(in srgb, var(--club-edge) 15%, #fff)`; a new
   colour role, so declare it where the other `--club-*` roles are and keep the token checks green) and the existing ▲ / ▼ arrow
   shows for 2.4 s, **moved into the cell's top-right corner** (absolute, so showing it never changes the name's wrap or the row's
   height). Rows do not move or slide. Under reduced motion the wash is steady for 3 s. The pinned team column and the 376 px
   table are untouched. Two rows swapping, and three or more changing in one check, both just wash.
6. **Bracket slot.** When a slot fills (a placeholder becomes a team), the slot washes for 1.6 s and the name fades in over 0.2 s
   (no fade under reduced motion; steady wash 3 s). The semifinal carries its usual ring. The placeholder never slides or flips.
   Check where `PublicBracket`/`PublicPlayoffs` re-render the slot so the wash fires only when the slot's own team changed.
7. **Nothing moves when nothing changed.** Every motion keys on a value changing since the last check (the existing equality
   guard in `RollingNumber`; the same for the wash and the ring). A check that finds nothing re-renders nothing visible.
8. **Tab return: one catch-up, no replay.** After a hidden tab returns, the one check makes each changed game roll and ring
   once together; in-between scores are not replayed (the page does not know them). Test it with `.probe/stage6-hidden.mjs`.

**Guards (tests).** Every motion class has a reduced-motion twin that is a steady marker (a stylesheet scan: each `animation:`
rule on a public score surface has a matching `@media (prefers-reduced-motion: reduce)` rule that sets a static marker, not just
`animation: none`); `RollingNumber` does not roll on a decrease or on an unchanged value; the standings table's height does not
change when the arrow shows (a layout test or a CSS assertion that the arrow is absolutely positioned); no `transform`
transition on a standings row.
**Close.** `/simplify`, `/review`, `/design` at 390 and 1280 on the touched screens (it must also search `memory/design_decisions.md`
for earlier motion rulings: the Part 2 pass did not), `npm run check:layout -- --changed` on the touched screens (dev server, not a
sweep), `/legal` ("not applicable"), `/docs` only if a help screen describes motion. The walk, two real phones, with the phone's
Reduce Motion setting switched on for half of it; hand it to the owner; do not mark it passed. **Close of Stage 6** (tick the
plan's Stage 6, move the board to the next stage, add the ledger entry) only on the owner's word.

## Done means

6A: the save reads one game; the dictionary's stale lines corrected; a >1,000-game test passes. 6B: a tournament check is a few
tiny reads; the summary is proven to ignore held-back rows and to catch every listed change; latency not worse. 6C: measured
median about 8 s and worst about 16 s on dev (numbers in the plan beside the 4.3 / 10.2 / 25.0 baseline), one check per tab per
interval, the three never-refreshing pages refresh, a house league score entered late still lands, the three help lines true,
the guard tests green, the walk handed over. 6D: the quiet set is in, reduced motion marks changes steadily, nothing slides, the
walk handed over. Nothing in Stage 6 gates, adds a service, stores a visitor signal, or adds a word.
