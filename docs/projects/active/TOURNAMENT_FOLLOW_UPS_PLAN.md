# Tournament follow-up fixes — Implementation Plan

> **Status:** on the board (Owner Morning Brief). This plan holds the steps. On hold by the owner 2026-12-02 (stays in the Later lane) until the
> club site updates and the club events work are finished; A3 onward resume then.
> **Created:** 2026-11-30 · **Branch:** dev
> **Comes from:** Public tournament pages, closed by the owner 2026-11-30. Everything below was open when it closed
> (a closing sweep of its records against that day's code).

## PM brief

**What it is:** the defects and loose ends left behind when Public tournament pages closed. None blocks what shipped.
**Why it matters:** a few can show a wrong result, or show something an organizer chose not to publish.
**Who benefits:** organizers, teams and families on tournaments; items differ by plan only where said.
**Priority:** section A first (results can be wrong), then B. The rest is Low.
**Success:** each item is fixed, ruled out, or moved to the ideas backlog by the owner.

⚠ **Read the confidence of each line.** Only item A1 was re-opened line by line when this plan was written, plus the
facts in the contact plan. The rest come from a helper's sweep that cited code: **re-open the cited lines before
building or ranking any of them** (this project already had one recorded defect that was wrong).

## A — Results can be wrong
- [x] **A1 · Re-scoring a semifinal rewrites a played final** (High, confirmed). Changing a semifinal so the winner
      changes writes the new team into the next game even when it has been played, and it keeps its score.
      `lib/db.ts:1135-1152` (`advancePlayoffs` step 1 has no status guard; the seed fill at `:1217` and GF2 at `:1166`
      do). Recorded as `BRACKET_GAME_ORDER_RULE_PLAN.md` (archive) wider finding 3. Needs a ruling: refuse, warn, or
      leave the played game. **Ruled 2026-12-01: B, all six asks as recommended — see "A1 · plan" below. Built on dev
      2026-12-01 (commit "Tournament follow-ups A1 built"); the owner's browser check (walk §611 G) passed 14 of 14 on 2026-12-02 — see "A1 · as built".**

### A1 · plan (RULED by the owner 2026-12-01)

**Ruling (owner, 2026-12-01, "go ahead with your recommendations"):** option **B · Ask who played**, and Asks 1–6 as
recommended below: nothing preselected; the kept-game caption is organizer-only; no champion correction push or email
in this fix; A4 and the forfeit half of A5 come with it; the return word is **Back**. Not yet a go to build: the build
session starts from the prompt below when the owner sends it.

Drawings: https://claude.ai/artifact/YUTP9SauCAnUPovRjoDzFf (source `TOURNAMENT_RESCORE_PLAYED_GAME_DRAWINGS.html`,
this folder). Every fact below was re-opened in the code on 2026-12-01.

**What it fixes, plainly.** An organizer corrects a Semifinal so the other team won, after the Final was played.
Today the save quietly writes the other team into the played Final (and the losing side into a played 3rd Place game),
and each game keeps the score the original team played. Every champion display then names a team that never played the
Final. Nobody is told.

**Who can cause it.** Only someone who can finalize scores (owner and admin by default; ruling 2026-10-07): a final
result is theirs to change. A pending score never advances anyone, and the phone scorekeeper cannot touch a final game.
A tournament marked complete refuses every game change, so a finished event meets this only after it is reopened; a
sealed one never.

**Every way a result changes after the next round is played (traced 2026-12-01):**

| Path | Reaches the advancer? | Today |
|---|---|---|
| Score editor, Results and the schedule's game window (`ScoreEditor` → `submit-score` → `submitTournamentScore` → `updateGame` → `advancePlayoffs`) | Yes | Rewrites the played next game's team, keeps its score. No warning; the editor just closes. |
| Re-forfeit a forfeit, or forfeit a pending game (API only; the screen offers Forfeit on scheduled games) | Yes | Same rewrite. |
| Finalize a pending score (`finalize`) | Yes | Same rewrite, in principle; in practice the next game has no team until the source is final. |
| Phone scorekeeper | Cannot change a final game (409) | — |
| Revert score (`revert-score`) | No (status goes to scheduled) | The next game keeps the old team: the same mismatch, from the other side. |
| Delete game (schedule game window) | No | Clears the teams off every game it feeds first, played ones included, then deletes. |
| Bracket editor save (`save-bracket`) | No | Never writes a played game's teams or score, but can rename a played game's code or re-point its slots. |
| Edit game (`update`) | No | Team pickers are disabled on a played game; the API lets a finalizer change teams and slots. |
| Inside the advancer: the second Grand Final step | — | Skips a final or pending GF2, but **not a forfeited one** (`lib/db.ts:1166`). |

**What people see today, after the rewrite:** the organizer's Results row, bracket view, dashboard and finished-board
recap all show the new team as winner and champion; nothing flags it. The public bracket, home banner, champions page,
share image, team pages ("Division Champion" chip moves) and follow cards all name the new team. Staff get a
"corrected" notice for the Semifinal only; followers of both Semifinal teams get a push for the Semifinal only; the
"Champions crowned" push already named the original team and never fires again. Club calendars (synced when a coach
opens their events) drop the Final from the original team and add it, as a win with the score, to the new one. No
history of the change is kept.

**The choice (owner):**
- **A · Refuse.** The save stops with: *"The Final and the 3rd Place game have already been played, so Semifinal 1's
  winner can't change. Revert the score of both games first, then change this score and enter them again."* Running:
  safe but rigid. Finished: same after reopening. Breaks: a result overturned after the Final (the original team really
  did play) can't be recorded without wiping a game that was really played.
- **B · Ask who played (recommended).** Save score turns the editor into one more step (the Forfeit step's pattern, no
  popup), listing the played games it feeds and asking *"Who played the Final?"*: the original team (keep the played
  games as played; only the Semifinal changes) or the new team (the games were entered under the wrong teams; move each
  score to the team that was on the field, and carry it on through any later played game). Nothing preselected. If
  kept, those games carry an organizer-only caption *"Played before Semifinal 1 was changed."* Running: either story
  records truthfully. Finished: same after reopening; a changed champion updates every page, but the announcement and
  results email are not re-sent (Ask 4).
- **C · Keep and flag.** Save in one press; played games never touched; an amber *Check* chip and caption on each
  mismatched played game. Running: never wrong, but the typo case becomes a revert-and-re-enter chore found after the
  save. Finished: the flag stays on the record unless the organizer re-enters the games. The flag has no "resolve".

**Recommendation: B.** The real question is "who was on the field?", which only the organizer knows. A and C guess
the original team; today guesses the new one, silently. B never guesses, and costs one step only when a played game is
at stake.

**Asks (drawn on the artifact's Asks tab):**
1. A, B or C — recommend **B**.
2. Nothing preselected; Save waits for a choice — recommend **yes** ("keep as played" listed first).
3. The kept-game caption is organizer-only (Results, admin bracket, game window) — recommend **yes**; public pages
   show what was played.
4. A champion that changes after the announcement: no correction push or email in this fix — recommend **no push**;
   a correction notice is its own decision (ideas backlog if wanted).
5. Take **A4** and the **forfeit half of A5** with it — recommend **yes**. A4: the question must list exactly the games
   the save will write, so the save and the question read the bracket one way (`sourceSide` in `lib/game-order.ts`),
   which fixes the exact-match gap. A5's missing `forfeit` in the GF2 guard is A1's own defect. A5's real subject
   (reinstating a cancelled GF2 without the game-order check) is timing, not played games, and stays A5.
6. "Back" or "Cancel" to return from the step to the steppers — recommend **Back**. The Forfeit step says "Cancel"
   for the same act, but "Cancel" reads as dropping the edit (Discard's job); Back for both steps is the cleaner change.

**/design review (2026-12-01), applied to the drawings:** the step reuses the editor's own prompt face for its lead;
the played games are drawn as the list's Game cell (round, then each team over its score, winner in green), never a
comma-joined line; the question is a plain radio fieldset with a legend (the league Move window's pattern, native
radios, no cards), each row a 44 tap target on a phone; Save score faded until a choice; the error sentence in A sits
after the audit line as shipped; C's flag is the shipped warning chip with a new word, CHECK.

**A1 · as built (2026-12-01, after `/review`):**
- The ask lists **every** played game a "move" changes, later rounds included (the change carries through, as ruled),
  and sends their ids with the answer; if the played games differ at save time (someone changed the bracket while the
  organizer chose) the editor is asked again with the current games, never applies the answer to games it didn't show.
- Only someone who can change a final result (`seal_tournaments`) is asked or has an answer honoured (ruling
  2026-10-07): anyone else's save leaves played games as played. A re-save with the **same winner** (a margin fix, or
  after "keep") asks nothing.
- Pure rules and tests: `lib/playoff-feeds.ts`, `tests/unit/playoff-feeds.test.ts` (21 cases). The advancer guards a
  malformed bracket that feeds itself.
- **Known limits, by design or for later:** Finalize (a pending score approved), Forfeit and the scorekeeper never
  ask; they leave played games as played and the quiet note explains (a "move" there means re-saving the score from
  the editor). On a phone the bracket's list form shows no note (the game window does). A played second Grand Final
  keeps its status when the first is re-scored. The writes are not one transaction (as before); a failed move retried
  finishes it, since a team already right is skipped. The step shows no game times (the design review dropped them).

**Seen while tracing, NOT in this fix** (siblings; listed so they are not lost, each needs its own line if wanted):
Revert score leaves the next game holding the old team; Delete game clears a played game's teams; the bracket editor
and Edit game can re-point a played game's slots. All produce the same mismatch the B caption describes, and the
caption (worked out from the games, not stored) will explain them too.

**Build prompt (for the build session; B as ruled):**

> Build Tournament follow-up A1 as ruled on 2026-12-01 (plan `docs/projects/active/TOURNAMENT_FOLLOW_UPS_PLAN.md`, section
> "A1 · ruling-ready plan"; drawings https://claude.ai/artifact/YUTP9SauCAnUPovRjoDzFf). Re-open `lib/db.ts`
> `advancePlayoffs` and `updateGame`, `lib/tournament-scoring-service.ts`, `app/api/admin/games/route.ts`
> (`submit-score`, `forfeit`, `finalize`) and `ScoreEditor` in `app/[orgSlug]/admin/tournaments/results/ResultsList.tsx`
> before relying on any line here.
> **Gate (blocking):** (1) the drawings above are the approved specimens — build to them; if anything must differ,
> redraw it on the same artifact and get a yes first. (2) Present the PM UX summary in the chat before code.
> **Server (the rule lives here, whatever screen sends the save):**
> - One reader of "which games does this game feed": `sourceSide` from `lib/game-order.ts`, same division, skipped only
>   when both bracket ids are set and differ. The advancer uses it (fixes A4); so does the check below.
> - When a save changes a playoff game's winner and any game it feeds is submitted, completed or forfeit, the advancer
>   never rewrites that game unless the request carries the organizer's answer. With no answer the route returns a
>   409 naming each played game (its name, teams as played, score, when) so the editor can ask. Unplayed games always
>   follow the new winner, as today.
> - Answer "keep": save the source game only; played games untouched. Answer "move": swap the old winner for the new
>   one (and old loser for new loser) in each played game it feeds, then advance again from each of those games, so the
>   change carries through every later played game the team reached.
> - GF2 guard also skips `forfeit` (A5 half).
> - Tests: unit tests for the reader (loose case/space, bracket scope) and the advancer (unplayed follows; played
>   untouched without an answer; keep; move with a two-round carry; Loser side; GF2 forfeit untouched).
> **Screen:** the editor's new step exactly as drawn (both Results and the schedule's game window use the same editor):
> lead in `.editorPrompt`, the played games through the shipped Game cell (`GameTeams`), the question as a `<fieldset>`
> of `<label>` rows with native radios (the league MoveWindow pattern; no new component); nothing preselected; the
> return word **Back** (Ask 6; the Forfeit step's "Cancel" is not changed by this ruling), keeping the typed score; the organizer-only caption on a played game whose team no longer
> matches the result of the game that feeds it, on Results, the admin bracket and the game window, worked out from the
> games, not stored. No public change. Words in `lib/game-day-words.ts`.
> **Not in this build:** A2, A3, A6, A7, A5's reinstatement half, the revert/delete/bracket-editor siblings above, a
> champion correction notice, and the suspended-contact fix.
> **After:** `/review`; `/docs` for the Results help (a new step a customer follows); a QA walk only when the owner asks.
> Update this project's board line in the same commit as the work.
- [x] **A2 · A cancelled pool game holds playoff seeding forever** (Medium, confirmed 2026-12-01; the gate is now
      `lib/db.ts:1211`). **Ruled 2026-12-01: C, all five asks as recommended — see "A2 · plan" below. Built on dev
      2026-12-01 (commit "Tournament follow-ups A2 built"); the owner's browser check (walk §611 A–F) passed 40 of 40 on 2026-12-02 — see "A2 · as built".**

### A2 · plan (RULED by the owner 2026-12-01)

**Ruling (owner, 2026-12-01, "go ahead with your recommendations"):** option **C · Counts as done, said at the
button**, and Asks 1–5 as recommended below: one rule for "the round robin is over" (final, forfeited or cancelled; a
pending score still waits), which also fixes the public Overview's forfeit gap; a reinstated game's playoff teams stay
until it is scored; ranking stays on points (no "points per game" in this fix; nothing sent to the ideas backlog); a
quiet line, not a confirm step. Not yet a go to build: the build session starts from the prompt below when the owner
sends it.

Drawings: https://claude.ai/artifact/MvFJsYLMguGxAZEBNY55Yp (source `TOURNAMENT_CANCELLED_POOL_GAME_DRAWINGS.html`, this folder). Every fact below was
re-opened in the code on 2026-12-01, after A1 (`fba771867`, `f73d22593`) moved the lines around it.

**What it fixes, plainly.** A division's playoff slots that read the standings ("1st Pool A", "Seed #1") fill in only
when every pool game is final or forfeited. A cancelled pool game (rained out, dropped) is neither, so the slots read
"Not decided yet" forever. The organizer's way out today is to reinstate the game and enter a score nobody played, or
type the teams into each playoff game by hand.

**Who sees it today:** the organizer (bracket slots empty; the dashboard says "Semifinals to play"; a coin toss is asked
for and then says "Coin toss saved · U11 is reseeded" while nothing is reseeded); the public (bracket shows "1st Pool A
vs 2nd Pool B"; the "How seeding works" panel names the teams from live standings beside it; every team in the division
reads "next game to be confirmed"); followers (their app home says "Playoffs are set", the alert of that name never
goes).

**The gate.** `resolveAndFillPlayoffSeeds` (`lib/db.ts:1201`): `allPoolDone = poolGames.every(completed || forfeit)`
(`:1211`). It runs only from `advancePlayoffs` (`:1184`, a game becoming completed/forfeit) and
`fillPlayoffTeams(ThenAnnounce)` (`lib/playoffs-set.ts:120,132`: bulk-save with playoff rows, save-bracket,
replace-division-playoffs, record-coin-toss). **Nothing that cancels, reinstates or deletes a game runs it**, so even a
fixed rule would not fill on the cancel itself.

**How a pool game becomes cancelled** (`GameStatus`, `lib/types.ts:688`: scheduled · submitted · completed · cancelled
· forfeit; no "postponed" for tournament games):

| Path | Who | Runs the fill? |
|---|---|---|
| Game window **Cancel game** → `games` PATCH `cancel` (`app/api/admin/games/route.ts:1424-1430`), any non-final game | `update_schedule` | No |
| **Rain delay** → PATCH `bulk-reschedule` (`:1050-1227`) → RPC `bulk_reschedule_games` (mig 178:54-58), scheduled games only; the modal warns only for playoff games (`cancellingPlayoff`) | `update_schedule` + plan `bulk_reschedule` | No |
| **Generate the round robin again** in a published division: a pairing the new draft drops is inserted as a cancelled pool game so its teams are told (`tellTheReplace`, `:255-280`, called at `:791`) | `manage_schedule_structure` | No |
| **Schedule import** with Status = cancelled (`lib/import/tournament-schedule.ts:35,125-127`) | import capabilities | No |

Not a cancel: changing a team's status (games untouched; teams have no "withdrawn"), deleting a team (FK
`ON DELETE SET NULL`, mig 200: its games stay with an empty side and keep their status, so a scheduled one keeps
blocking), coin toss, sealing.

**How it comes back:** game window **Reinstate game** and the cancel's Undo (`revert-to-scheduled`, `:1435-1445`, with
the game-order check); the rain delay's Undo (`bulk-restore`, `:1235-1309`); `revert-score` (API only); an import. All
go to scheduled; none runs the fill. **Delete game** (`delete-game`, `:554-578`) removes it; no fill either. A completed
tournament refuses all of them (`isTournamentLocked`, `:134-141`) until reopened.

**Everything that asks "is the round robin over?" — and they disagree:**

| Reader | Cancelled pool game counts as | Today, with one cancelled game |
|---|---|---|
| Seed fill `lib/db.ts:1211` | not done | slots never fill |
| "Playoffs are set" alert `lib/playoffs-set.ts:34` (staff + followers) | waits on the fill | never sent |
| Playoff generator's line `PlayoffGenerator.tsx:400-402` | not done | its "saving puts the teams in" line is hidden |
| Ready to finalize `lib/tournament-phase.ts:117-128` | done, but the unfilled playoff games hold it | never shows |
| Standings `lib/tie-breakers.ts:196-200` | **not played: counts nothing** | correct standings |
| Coin toss `lib/tie-breakers.ts:210` | done | asks for a toss; "is reseeded" is false |
| Dashboard division line `tournament-dashboard/route.ts:303,340` | done (left out) | "Semifinals to play" |
| Followers' status `lib/entity-follow-status.ts:88,124` | done (left out) | "Playoffs are set" |
| Public Overview `lib/tournament-moment.ts:81` | done — but a **forfeited** pool game counts as NOT done here | bracket door open |
| Playoff picture `lib/playoff-picture.ts`, schedule metrics | never asks (live standings) | names the seeds |
| Public bracket, public Teams `lib/public-teams.ts:68-72` | waits on the fill | "1st Pool A"; "next game to be confirmed" |

**Does a cancelled game count in standings and tie-breakers today? No, and that decides it.** Standings count only
completed, submitted and forfeit pool games (`lib/tie-breakers.ts:196-200`): a cancelled game adds no win, loss, tie,
run or game played, and head-to-head reads only counted games (an unplayed meeting falls through to the next breaker,
`:331-333`). The coin toss already treats it as settled (`:210`). So the standings the seeds would be filled from are
already final; only the fill refuses to read them. Ranking is by points (2 a win, 1 a tie, `:373-383`), so a team that
lost a game to cancellation has one fewer chance at points (Ask 4).

**The choice (owner):**
- **A · Counts as done.** One rule: a pool game is settled when final, forfeited or cancelled. Cancelling (or deleting)
  the last open game fills the seeds and the "Playoffs are set" alert goes. No new words. *Reinstated after the fill:*
  the playoff teams stay until the game is scored, then are worked out again (as a corrected pool score does today); a
  played playoff game keeps its teams; no second alert. *Running:* the bracket fills at the cancel, unannounced to the
  organizer, and every follower is alerted. *Finished:* locked; after reopening the same rules apply and the fill never
  touches a played game.
- **B · Warn and decide.** Seeding keeps waiting; a card says what it waits on: reinstate it, or "fill in the playoffs
  without it". *Costs:* every cancelled game needs an answer, including pairings dropped on purpose by regenerating the
  round robin; "without it" must be stored (a schema change); the four places that already say "done" would need
  changing back. *Reinstated after "without it":* as A. *Running:* one more chore on a rained-out evening, bracket empty
  until done. *Finished:* the card appears after reopening.
- **C · Counts as done, said at the button (recommended).** A, plus: a quiet line under the game window's Cancel game
  / Delete game row on the one game that would end the round robin while playoff slots wait on the standings (*"Last
  round-robin game still to play. Cancelling or deleting it puts U11's playoff teams in from the standings, and your
  staff and the teams' followers are told the playoffs are set."*); a callout in the rain delay when one of its cancels
  ends a round robin (*"This cancels U11's last round-robin game, so U11's playoff teams are put in from the
  standings."*); a line under Reinstate game on the cancelled game (*"U11's playoff teams were put in when this game was
  cancelled. If you reinstate it, they're worked out again once it's scored."*). The corner notice keeps "Game
  cancelled" (the Reinstate line, visible straight after the cancel, says it once). Reinstated / running / finished: as
  A, except the organizer knows before pressing.

**/design review (2026-12-01), applied to the drawings:** the rain delay was redrawn as shipped (one lime button whose
label is the summary, per-row Cancel game / Move instead; the new sentence is a Callout under the rows, where the
playoff-cancel warning sits, and drops "followers are told" since the button says it); the notice change was dropped
(the shipped pill sits bottom-right of the body, capped at half the window, and the longer words would wrap); the
quiet line is the shipped `WhereLine` quiet face, whose marks are a map pin or a clock, so it needs a third mark (an
"i") on that shared component, and the window grows by the line (~40px) since the doors row is no longer alone at the
foot; the line names Delete too, because it sits in that row and deleting the game ends the round robin as well; facts
drawn label-left / value-right, identity "U11 · Round robin" with the Cancelled chip, Delete as red text with its icon;
copy reuses the generator's "puts the teams in"; a phone sheet specimen added.

**Recommendation: C.** Five places already treat a cancelled pool game as done, and the standings already leave it
out, so A and C only bring the seed fill into line with the product. C exists because that press now sends an alert
that Undo cannot take back. B asks a question the product has already answered in five places, and asks it about games
the organizer dropped on purpose.

**Asks (drawn on the artifact's Asks tab):**
1. A, B or C — recommend **C**.
2. One rule for "the round robin is over" (final, forfeited or cancelled; a pending score still waits for approval),
   read by every place in the table — recommend **yes**. It also fixes the public Overview, which today keeps the
   bracket door shut on a **forfeited** pool game.
3. Reinstated after the fill: the playoff teams stay until it is scored — recommend **yes** (the alternative empties a
   bracket families were told about, and keeps it empty if the game is rained out again).
4. Teams with fewer games keep being ranked on points — recommend **no change in this fix**; "rank by points per game"
   is a rule change for every tournament, so it goes to the ideas backlog if wanted.
5. Said by a line, not a confirm step — recommend **the line** (Cancel stays one press with Undo, like every game).

**Seen while tracing, NOT in this fix:** the coin toss counts a *pending* pool score as settled (`tie-breakers.ts:210`)
while the fill waits for approval, so a toss can be asked for before it can take effect; the followers' status reads
the whole tournament, not one division (`entity-follow-status.ts:124`); the dashboard's `poolGamesTotal` /
`poolGamesCompleted` (`tournament-dashboard/route.ts:483-484`) count completed only and nothing shows them; deleting a
team with `force` leaves its scheduled games with an empty side, still blocking (cancel or delete them and the new rule
ends it).

**Build prompt (C as ruled 2026-12-01):**

> Build Tournament follow-up A2 as ruled (plan `docs/projects/active/TOURNAMENT_FOLLOW_UPS_PLAN.md`, "A2 · plan";
> drawings https://claude.ai/artifact/MvFJsYLMguGxAZEBNY55Yp). Re-open every line cited in "A2 · plan" before relying on it.
> **Gate (blocking):** (1) the drawings are the approved specimens — build to them; anything that must differ is
> redrawn on the same artifact and gets a yes first. (2) Present the PM UX summary in the chat before code.
> **One rule (server and screens):** a pure `isSettledPoolGame(status)` (completed · forfeit · cancelled) beside
> `isPlayedStatus` in `lib/playoff-feeds.ts`, read by the seed fill (`lib/db.ts:1211`), `lib/tournament-moment.ts:81`
> (adds forfeit), `lib/entity-follow-status.ts:124`, the dashboard division line, `PlayoffGenerator.tsx:400-402` and
> `isReadyToFinalize`. Standings and the coin toss stay as they are (Ask 2: a pending score still waits).
> **Fill where the round robin can end:** after `cancel`, `delete-game`, `bulk-reschedule` (when it cancelled
> anything), `replace-division-round-robin` and the schedule import commit, run `fillPlayoffTeamsThenAnnounce` for the
> divisions touched. `revert-to-scheduled` and `bulk-restore` run nothing new (the fill already declines while a pool
> game is open, which is Ask 3).
> **Screen:** the quiet line under the game window's doors row (shipped `WhereLine` quiet, with a new `mark="info"` —
> a shared-component extension, check its other callers are untouched), shown on a scheduled pool game whose division
> has an unstarted playoff game on a standings slot (`parseStandingsSlot`) with no team, and every other pool game
> settled — worked out in a pure function with unit tests; its second half follows "Who sees it" (drops out unpublished
> or without alerts; "…once the coin toss is recorded" when one is owed). The rain delay's olive Callout under the rows
> (`ShiftDayModal.tsx`, beside the `cancellingPlayoff` callout), from the same pure function over its planned cancels.
> The line under Reinstate game (shown while a playoff game the cancel filled is still to play). The corner notice is
> unchanged. Words in `lib/schedule-words.ts`.
> **Before merging:** count on prod (counts only, never rows) unfinished tournaments with a division that is stuck
> this way today; report the number to the owner. Filling those sends the alert, so it is the owner's call.
> **Not in this build:** A3–A7, the A1 siblings, the "seen while tracing" items above, ranking by points per game, the
> suspended-contact fix.
> **After:** `/review`; `/docs` for the Schedule help (cancelling the last pool game, rain delay); a QA walk only when
> the owner asks. Update this project's board line in the same commit as the work.

### A2 · as built (2026-12-01)

- **The rule:** `isSettledPoolGame` (`lib/playoff-feeds.ts`) — completed · forfeit · cancelled. Read by the seed fill
  (`resolveAndFillPlayoffSeeds`), the public Overview's `bracketSet` (`lib/tournament-moment.ts`, which now also counts a
  forfeit), the followers' status (`lib/entity-follow-status.ts`), the dashboard's division line and resolved count (the
  latter feeds `isReadyToFinalize`; both read the games still on, so the figures are unchanged), and the Playoff
  generator's "saving puts the teams in" line. Standings and the coin toss unchanged.
- **The fill** (`fillPlayoffTeamsThenAnnounce`) now runs after `cancel` (a pool game), `delete-game` (the pool games'
  divisions), `bulk-reschedule` (divisions of the pool games it actually cancelled), `replace-division-round-robin` and
  the schedule import commit (divisions of the pool games written). `revert-to-scheduled`, `bulk-restore` run nothing.
  Not wired, deliberately: `delete-games` and `delete-division-games` (the generator's draft-clearing tools; filling
  there would announce the playoffs mid-rebuild) — not in the ruling.
- **The screens:** `lib/round-robin-end.ts` (pure, `tests/unit/round-robin-end.test.ts`): `roundRobinEndedBy` (the
  window's line and the rain delay's olive Callout), `lastPoolGameLine` (the line's second half per "Who sees it", plus
  "already announced" → nobody told), `playoffTeamsPutIn` (the line under Reinstate). `WhereLine` gained `mark="info"`
  (its other callers pass `clock` or nothing; untouched). Words in `GAME_WINDOW_WORDS.lastPoolGame` /
  `.playoffTeamsPutIn` and `RAIN_DELAY_WORDS.endsRoundRobin`.
- **Build call (said to the owner before code):** the line under Reinstate claims *"were put in when this game was
  cancelled"*, and nothing records which press filled a bracket, so it shows only on a game whose own cancel ended the
  round robin in this visit (the schedule page remembers it; gone on reload), while a playoff game it filled is still
  to play. Same words and look as drawn.
- **/review (2026-12-01), applied:** (1) a round robin with NO result (every pool game cancelled) fills nothing —
  `hasPoolResult` in the fill and in `roundRobinEndedBy`; an all-zero table decides no seed, and the coin toss never asks
  in a division with no results, so it would have announced arbitrary seeds. (2) The cancel's reply carries
  `playoffSlotsWaiting` (read after the fill); the Reinstate line needs the press to have ended the round robin AND the
  reply to say nothing still waits; Reinstate/Undo forgets it. (3) The import reads its divisions by tournament, not
  `.in(id, …)` over up to 1,500 ids. Accepted, not changed: a published division on a plan without fan alerts still
  bells staff while the line drops its second half (as drawn); an unfillable slot ("Seed #5" in a 4-team division) can
  make the line promise an announcement that never goes; deleting a played pool game re-seeds unstarted playoff games
  (as a corrected score does); after a rain delay, "Playoffs are set" can reach followers before the held rain-out
  notices.
- **Walk:** owner QA ledger §611, https://claude.ai/artifact/FJnfQ8PxmqWhjq81EobSG7 (54 boxes, walks A–F for A2 and walk G for A1, added 2026-12-02; data `scripts/seed-a2-walk.mjs`).
- **Production count, 2026-12-01 (counts only):** 0 unfinished tournaments with a division stuck this way (every pool
  game settled, one cancelled, a standings slot still empty). Nothing fills on release.
- [ ] A3 · The bracket editor's save is not all-or-nothing (Medium; `app/api/admin/games/route.ts:636-695`).
- [ ] A4 · The advancer matches "Winner X" exactly, the other checks loosely, so a mistyped slot never advances (Low;
      `lib/db.ts:1145-1148`).
- [ ] A5 · Scoring a Grand Final can reinstate a cancelled second final without the game-order rule (Low;
      `lib/db.ts:1160-1170`).
- [ ] A6 · Oddly written dates in a hand-made request are read as no date, skipping the order check (Low;
      `lib/game-order.ts:77-82`).
- [ ] A7 · Not re-exercised since ledger §544: stale-screen edges, the build check's gaps, the finished-event health
      count, regenerated pool ids; and the owed browser look at an other-day and a double-elimination refusal.

## B — Shown when it shouldn't be
- [ ] B1 · A club team's mirrored games stay on its public page and calendar feed after the division is unpublished,
      until someone opens that team's events (Medium; `lib/family-view.ts:298-304`, `lib/tournament-game-mirror.ts`).
- [ ] B2 · A sealed archive shows a never-published division's results and champion (Medium;
      `app/api/admin/seal-tournament/route.ts:70-91`, `app/[orgSlug]/archives/[archiveId]/page.tsx:104-108`).
- [ ] B3 · The public database key can read draft and unpublished game rows (Low; notes and scorer identity are
      blocked by migration 310). `/db`. Advisory in `PROD_DATA_API_EXPOSURE_PLAN.md:175`, never ruled. The live
      bracket's realtime relies on the open read.
- [ ] B4 · A member limited to some tournaments who holds Sponsorships sees every tournament's name and dates (Low;
      `lib/club-sponsorships-server.ts:220-226`).
- [ ] B5 · Follow cards show a tournament's stored logo whatever the plan (Low; `lib/scores-feed.ts:275,323`).

## C — Emails and contact
- [ ] C1 · Suspended or never-accepted contact member: planned and ruled, waits for its own go:
      `TOURNAMENT_CONTACT_STANDING_PLAN.md`.
- [ ] C2 · One-team Accept or Decline ignores a customised template the bulk path honours (Low;
      `app/api/admin/teams/route.ts:695,714`).
- [ ] C3 · Editing a game can schedule a game-day reminder on a free event; the shift-the-day path has no publish check
      either (Low-Medium; `lib/game-day-reminders.ts:45-143`, `app/api/admin/games/route.ts:193,1147`).
- [ ] C4 · One sentence for the next privacy policy version: a tournament contact's address is shown to its teams and
      receives their replies (`docs/agents/legal/CASL_TOURNAMENT_EMAIL_LOOK.md` finding 6; `/legal`). Optional, same
      version: "a person or family who sponsors a club" also covers tournament-only organizers.
- [ ] C5 · Team emails still say "Team Accepted!" with an emoji and title-case buttons (`/marketing`).

## D — The installed app
- [ ] D1 · No app bar on a club's pages inside the installed app, so no way back by tab (Medium; direction accepted
      2026-10-27, details unruled; plan §10a in the archive; `components/consumer/ConsumerNav.tsx:129-132,180`).
- [ ] D2 · Review the app's own phone pages (Discover, Scores, Following, Account) and own-domain handling. Not run.
- [ ] D3 · A browser visitor is never told that following a team lives in the app.

## E — Public page polish (all Low)
- [ ] E1 · A division's own game length is ignored on public pages ("Live now", end time; `lib/db.ts:660-685`) —
      Low-Medium.
- [ ] E2 · A failed live refresh is silent; a game page opened before the event never starts refreshing, and each
      refresh downloads the whole event.
- [ ] E3 · Share pictures take the colour only (the logo and type owner call was never put), and lose the live line and
      champions with the Teams page off.
- [ ] E4 · The "finished" rule is copied in several places.
- [ ] E5 · The public sales pictures predate the redesign (`lib/marketing-shots.ts`, `public/marketing/tournament/`;
      `/marketing`; the capture source went with the demos) — Medium.
- [ ] E6 · Sponsors: "Change this deal" lacks ", finished" on a finished tournament; unchecked edges (picker offers a
      taken tournament, a row added mid-save, Remove offered then refused).
- [ ] E7 · Two screens both called "Public site"; help still has "Branding" headings.
- [ ] E8 · The Rules page's old "Division:" bar (Stage 10 A12), and the narrowed Rules layout screen's two findings,
      never accepted into the baseline.
- [ ] E9 · Code tidy recorded, not re-checked (dead old-Overview styles, tournament facts in the root context, tint
      tokens).

## Homed elsewhere (not here)
Retired branding columns drop pass (TODO › Chores) · event settings Save all-or-nothing (ideas backlog) · trusted
visitor address and the PDF footer date (TODO) · installed app private copies (its own line).
