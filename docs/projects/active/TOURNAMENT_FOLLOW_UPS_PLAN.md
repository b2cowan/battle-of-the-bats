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
      leave the played game.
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
