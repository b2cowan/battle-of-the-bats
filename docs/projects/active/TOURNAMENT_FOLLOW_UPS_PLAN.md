# Tournament follow-up fixes — Implementation Plan

> **Status:** on the board (Owner Morning Brief). This plan holds the steps.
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
- [ ] **A1 · Re-scoring a semifinal rewrites a played final** (High, confirmed). Changing a semifinal so the winner
      changes writes the new team into the next game even when it has been played, and it keeps its score.
      `lib/db.ts:1135-1152` (`advancePlayoffs` step 1 has no status guard; the seed fill at `:1217` and GF2 at `:1166`
      do). Recorded as `BRACKET_GAME_ORDER_RULE_PLAN.md` (archive) wider finding 3. Needs a ruling: refuse, warn, or
      leave the played game. **Ruled 2026-12-01: B, all six asks as recommended — see "A1 · plan" below. Built on dev
      2026-12-01 (commit "Tournament follow-ups A1 built"); the owner's browser check is owed — see "A1 · as built".**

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
- [ ] A2 · A cancelled pool game holds playoff seeding forever (Medium; `lib/db.ts:1201-1203`).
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
