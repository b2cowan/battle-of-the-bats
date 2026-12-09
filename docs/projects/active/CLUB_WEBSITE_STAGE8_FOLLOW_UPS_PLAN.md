# Club Website Stage 8 follow-ups — champions, our own wins, past names, staff take-down

> **Status:** Planning (status lives on the board, project `club-website`). Nothing built. Drawn 2026-12-08; the nine asks RULED the same day, all A.
> **Created:** 2026-12-08 · **Branch:** dev
> **From:** walk §642 calls 2 and 4 (owner, 2026-12-08). Parent: `CLUB_WEBSITE_ENHANCEMENTS_PLAN.md` §9 and §7 (T17, T19).
> **Drawing:** [Trophy Case Follow-ups](https://claude.ai/artifact/S2f5gQJ19ySR6JgK9saXCS), saved as `CLUB_WEBSITE_STAGE8_FOLLOW_UPS_DRAWINGS.html`.
> **Build prompt:** `CLUB_WEBSITE_STAGE8_FOLLOW_UPS_BUILD_PROMPT.md` (six sessions, order A, D, B, C, set by the owner 2026-12-08).
> **Next:** Session 1 (champions).
> **Evidence:** code read, screens walked on dev and counted (production: counts only), 2026-12-08. PM brief: `CLUB_WEBSITE_STAGE8_FOLLOW_UPS_PM_BRIEF.md`.

## Goal

Close four gaps the trophy case work exposed. Three are true with or without a trophy case; the fourth is the staff step
the owner ruled at ask T17. The phase letters are labels; the owner set the order A, D, B, C (2026-12-08). Each phase that changes
a screen gets a drawing and the owner's rulings before it is built.

## PM Brief

See `CLUB_WEBSITE_STAGE8_FOLLOW_UPS_PM_BRIEF.md`.

## What the walk and the counts found (2026-12-08)

| Count | Production | Dev |
|---|---|---|
| Sealed records · covering 2+ divisions | 0 · 0 | 2 · 1 (test clubs) |
| Finished, unsealed tournaments · with 2+ champions | 2 · 2 | 9 · 1 |
| Clubs with rep teams | 0 | 15 |
| Accepted teams in a club's own tournaments · linked | 0 · 0 | 96 · 3 |
| Team renames in the change log | 0 | 0 |
| Finished rep seasons | 1 | 25 |
| News posts | 0 | 39 |

The trophy case table is not on production yet.

**Corrections to the phases below**
- **A:** no sealed record exists on production, so nothing needs correcting. **Until A ships, do not seal either finished
  production tournament:** both have two or more champions and a seal keeps one, permanently. Sealing also ignores its
  read errors (an empty record could be sealed) and copies coach name and email into the snapshot. The archive page
  leaves forfeits out of the playoff list and out of the pool standings.
- **B:** a finished tournament cannot be linked at all (the whole record is read only; the link route itself has no status
  check). A link gives that team's staff the event roster, with names, birth dates and notes. A coach's name and email
  can still be edited on a completed event.
- **C:** about twenty past-season readers use today's name, News win headlines among them. The coach portal's rename
  writes no change log. The club's rename is a field that saves as you type.
- **D:** the database's put-back would undo a staff take-down; removing a trophy and adding it again, and "Also post it in
  News", are ways round it.
- **Side finding, not part of this work:** coach Settings, "Past seasons · Season Review", opens the current season's
  Insights.

**Not walked:** the platform staff screens need a sign-in code, so D's staff windows are drawn from the shipped windows' code.

## Reviews heard before drawing (apply at build)

- **/db:** champions in a new column on the sealed record, written once at seal (empty means an old record), with bracket
  id and label kept in the snapshot; unapproved scores do not count. Past names: a team name on each season (empty means
  the current name), stamped with the old name on closed seasons; a spelling fix changes only empty or matching seasons;
  reopening keeps the stamp. Take-down: a staff hold on News posts (never on site) and on trophy rows (always hidden), put
  back refuses a held item, the automatic win step skips it, one request record that survives deletion and never copies
  the words.
- **/legal (flags, not recorded in the legal files):** confirm in words before linking; refuse coach name and email edits
  on a completed event; log link and unlink; the take-down record keeps club, item, dates and staff only; the whole item
  comes down; stop copying coach contacts into the sealed snapshot; let a past season's name be corrected later; the
  staff tool first, then one dated policy version, then help.

## Phase A — The right champions on the past tournament pages (findings 1 and 2)

**What is true today**
- Sealing stores ONE winner for the whole tournament: the first `FIN` final it finds in any division; GF/GF2 and tiers are
  ignored; a tied final goes to the home team (`app/api/admin/seal-tournament/route.ts:169-185`). It shows on the club's
  Past tournaments list and the archive page.
- A finished, unsealed tournament shows "—" under Champion even when champions were crowned
  (`app/[orgSlug]/tournaments/page.tsx:70-75`, `champion: null`).
- The live public surfaces already get it right from one helper: `deriveTierChampions` and
  `isTournamentPlayoffsComplete` (`lib/champions.ts`).
- The sealed snapshot's games carry no bracket id or label (route :134-151), so an existing record cannot be re-derived by
  tier from itself. Nothing can re-seal or correct a record; the help says sealing is permanent.

**Tasks**
- [x] Count first (counts only on production): sealed records, and how many cover more than one division or tier.
- [x] Drawing: how several champions show in one column and on the archive page, desk and phone.
- [x] `/db`: where several champions are stored (see "Reviews heard"; needs a migration).
- [x] Sealing derives champions with `lib/champions.ts`; a tie crowns nobody; the snapshot keeps bracket id and label.
      Built on dev 2026-12-08 (mig 618 applied to dev on the owner's go; prod needs 618 before the code): every tier's
      champion on the record, an unapproved or pending reset final crowns nobody, a failed read seals nothing, the
      snapshot no longer copies coach name or email; the seal window lists who will be recorded and names each gap. Walk §645.
- [x] A finished, unsealed tournament shows champions with the champions page's own gate (standings not hidden, every
      division published, all playoffs finished). Do not use `champions_crowned_at` as the result; it is never cleared.
- [x] The archive page lists a final decided by forfeit (it lists only completed playoff games today).
- [x] Help (`lib/help-content/tournaments.tsx`, the sealing articles).

## Phase B — Our own team's win is recognized (finding 3)

**What is true today**
- A tournament team counts as the host club's own only through a link (`rep_team_tournament_registrations`). "Add our
  teams" and a coach portal's "Add my team" make it; otherwise a person presses "Link to rep team" on the registration.
- **Owner ruling 2026-07-22: linking is PASSIVE, no proactive match prompts anywhere**
  (`docs/projects/archive/TOURNAMENT_SEAM_P2_PLAN.md:72`). **Narrowed 2026-12-08 by ask B1:** one quiet line on the trophy
  case is allowed; match prompts are still not.
- Without the link: no trophy offer, the fee exemption does not apply, and that team's coaches do not see the registration.
- Rules a fix must keep: a link is refused while a fee or paid status is recorded; a link gives that team's coaches access;
  `/legal` MUST 16 (a result is offered only to the club the winning team is linked to, never about a visiting team);
  guard `tests/unit/our-team-one-answer-guard.test.ts`.

**Tasks**
- [x] Count on production (counts only): hosted tournament teams whose club has rep teams, linked and not.
- [x] Drawn; the owner ruled asks B1 and B2 (both A).
- [ ] Build what is ruled (see Rulings); update the "no proactive match prompts" comment in
      `app/api/admin/teams/rep-team-link/route.ts` to name the one ruled exception; help.

## Phase C — A past season keeps the name it was played under (finding 4)

**What is true today**
- A rep team has one name. The club's rename and a coach portal's rename (`rename_team_workspace`, mig 517) both
  overwrite it, so past seasons, child and family records and exports, and older News show today's name. No season holds
  its own team name. Standalone closed seasons keep a "{old name} {year}" label; trophy rows keep their saved name.
- Standing ruling it sits beside: 2026-11-20 C1, "records keep the name they were made with".
- Team structure ask t keeps the team name as the club's words and links Start next season to rename
  (`TEAM_STRUCTURE_PLAN.md`), which makes renames between seasons more likely, not less. Coordinate with that project.

**Tasks**
- [x] Drawn, with where an old name shows; the owner ruled asks C1 to C3 (all A).
- [ ] `/db`: the per-season name (migration first; `DATA_DICTIONARY.md` + `npm run refresh:snapshots` in the same unit).
      Backfill can only use the club change log's `renamedFrom`; renames it did not record cannot be recovered.
- [ ] Both rename paths write it; past-season readers read it (club Past seasons, coach history, child and family records,
      the family export, News). Guard `tests/unit/settings-names-and-addresses.test.ts`.
- [ ] Help.

## Phase D — Our staff can take down a child's name in a club's own words (T17, ruled A 2026-12-06)

**What is true today**
- Our staff can take off a photo and switch off an Instagram post (club record, Access tab; the club is told in the
  product; ten days to act, urgent removes at once; platform audit log). Nothing can take down a News post's words or a
  trophy row.
- News posts have draft / on site / taken down with no staff reason; the club can put back or delete its own. Trophy rows
  have on site / hidden, and the club can put back or remove any hidden row. Trophy rows are not on production; News is.
- T17 covers a child's name in a club's own words, not a team-level row (`CLUB_WEBSITE_STAGE8_TROPHY_REVIEW.md`).

**Tasks**
- [x] Drawn: the staff door, what the club reads, what the public sees; the owner ruled asks D1 and D2 (both A).
- [ ] `/db` migration: a staff reason on News posts and a staff marker on trophy rows, plus the request record (told,
      taken down, put back). The database's own put-back must refuse a staff take-down, not only the app.
- [ ] Staff door beside the photo and Instagram doors; the club's told notice; the ten-day clock; urgent; audit; cached
      News cleared at once (`forgetClubNews`). The parent's name is never kept.
- [ ] Fix the places that would call a new News reason "automatic" (`lib/club-news-desk.ts`, `W.automatic`).
- [ ] After the tool exists, and only then: `/legal` writes the policy sentence for News and trophies together, in one
      dated version with the owner's go (the same version may carry the 12-month coach-answer sentence, if it is the next).
      No help article mentions the step before that version.

## Architectural decisions
- **Decision:** champions come from the one helper the live pages already use. **Rationale:** two rules for who won is the
  defect.
- **Decision:** the staff step ships before its policy words. **Rationale:** a policy must not promise what the product
  cannot do (`/legal`, 2026-12-08).
- **Gates:** no new plan gate or key in any phase.

## Words for /marketing
None yet; collected per phase at build.

## Rulings — owner, 2026-12-08: all nine A, as recommended, no notes

- [x] **A1** Several champions in one list row: name up to three, one line each, beside their divisions; four or more read
      "8 champions" and the row opens the page that names them (the Champions page, or the sealed record). One champion
      reads as today. An unsealed row follows the Champions page's own rule; otherwise it stays a dash.
- [x] **A2** Sealing with a division that has no champion: allowed; the seal window names the gap first.
- [x] **B1** How a club gets its own win offered: "Link to a rep team" works on a finished team (the pencil opens only Rep
      team; an entry with money recorded is still refused, and the refusal offers adding the trophy by hand), plus one quiet
      line on the club's trophy case tab for each finished tournament with champions: "{Tournament} has finished. If one of
      your rep teams won, link the winning registration to that team. The result then shows under To approve." with "Open
      its teams" and "Dismiss". It names no team or person, shows only once the champions are public and only to clubs with
      rep teams, Dismiss clears it for the whole club, no email or bell. **This narrows the 2026-07-22 passive-linking
      ruling by that one line**, put to the owner in the ask itself.
- [x] **B2** What a late link opens: the same as any other link, after a confirm: "Link only if this was your own team. The
      coaching staff of {team} will be able to open this registration, including the coach's name and email. If a player
      roster came with it, they'll see that too, with birth dates and notes."
- [x] **C1** What a rename does: each season keeps its own name. Closed seasons stay, the running season is asked, and a box
      covers spelling fixes.
- [x] **C2** Rename at the start of a season: Team structure ruling t stands. Start next season shows the name and links to
      the rename window, set so the old season keeps its name.
- [x] **C3** Correcting a past season's name later: yes, a Change button on that season's page.
- [x] **D1** After we take something down: the club can edit or delete it, and emails support to ask for it back; only our
      staff can put it back.
- [x] **D2** How the club hears: the notice in the product, and our staff also write to the club's owner by hand (the staff
      window reminds them). The product sends no email; nothing to build for it.

The earlier open question 1 (correct records already sealed) closed on the count: none exist on production.

**Order set by the owner, 2026-12-08: A, D, B, C**, in six sessions: A one · D two, then the policy words · B one · C two.
A unblocks sealing the two finished live tournaments; D answers a child's name on News, already live; B is small and the
trophy case is not on production yet; C is the largest and no rename has been logged.

## Found writing the build prompt (2026-12-08)

- [ ] **Open, never one of the nine asks:** drawing tab 4's caption would have the public trophy case's "By team" keep a
      renamed team as one team. That reverses the 2026-12-07 ruling (a renamed team reads as two). Recommended: keep the
      ruling, because imported and typed wins are mostly not tied to a team record. Asked before Session 5; the ruling
      stands until the owner changes it.
- [ ] **Open, found by /legal at Session 1's close (2026-12-08): a seal publishes what the club hid.** Sealing records
      every division, and the sealed record shows every division's standings and results and the list its champions,
      even a division the club never published or a tournament whose Standings page is hidden (the archive page's
      every-division results predate Session 1; unsealed rows are safe, all-or-nothing). Breaks "you choose what to
      publish". Owner ask: apply the live public rule when the record is read (recommended: the club can still change its
      mind) or freeze what was public at seal. Hold sealing on production until ruled. Review:
      `docs/agents/legal/CLUB_WEBSITE_STAGE8_SEALED_RECORD_REVIEW.md`.
- **B is not database-free:** the trophy case line's "Dismiss" needs a home, and the shipped skips table (mig 612) requires
  a division and a team. Expect a small migration.
