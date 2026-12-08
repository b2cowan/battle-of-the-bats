# Club Website Stage 8 follow-ups — champions, our own wins, past names, staff take-down

> **Status:** Planning (status lives on the board, project `club-website`). Nothing built, nothing drawn.
> **Created:** 2026-12-08 · **Branch:** dev
> **From:** walk §642 calls 2 and 4 (owner, 2026-12-08). Parent: `CLUB_WEBSITE_ENHANCEMENTS_PLAN.md` §9 and §7 (T17, T19).
> **Evidence:** read from code 2026-12-08 (not counted on any database). PM brief: `CLUB_WEBSITE_STAGE8_FOLLOW_UPS_PM_BRIEF.md`.

## Goal

Close four gaps the trophy case work exposed. Three are true with or without a trophy case; the fourth is the staff step
the owner ruled at ask T17. The phase letters are labels, not an order; the owner sets the order. Each phase that changes
a screen gets a drawing and the owner's rulings before it is built.

## PM Brief

See `CLUB_WEBSITE_STAGE8_FOLLOW_UPS_PM_BRIEF.md`.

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
- [ ] Count first (counts only on production): sealed records, and how many cover more than one division or tier.
- [ ] Drawing: how several champions show in one column and on the archive page, desk and phone.
- [ ] `/db`: where several champions are stored (beside the sealed snapshot, or new columns/rows; migration if the latter).
- [ ] Sealing derives champions with `lib/champions.ts`; a tie crowns nobody; the snapshot keeps bracket id and label.
- [ ] A finished, unsealed tournament shows champions with the champions page's own gate (standings not hidden, every
      division published, all playoffs finished). Do not use `champions_crowned_at` as the result; it is never cleared.
- [ ] The archive page lists a final decided by forfeit (it lists only completed playoff games today).
- [ ] Help (`lib/help-content/tournaments.tsx`, the sealing articles).

## Phase B — Our own team's win is recognized (finding 3)

**What is true today**
- A tournament team counts as the host club's own only through a link (`rep_team_tournament_registrations`). "Add our
  teams" and a coach portal's "Add my team" make it; otherwise a person presses "Link to rep team" on the registration.
- **Owner ruling 2026-07-22: linking is PASSIVE, no proactive match prompts anywhere**
  (`docs/projects/archive/TOURNAMENT_SEAM_P2_PLAN.md:72`). So this phase starts as an ask, not a build.
- Without the link: no trophy offer, the fee exemption does not apply, and that team's coaches do not see the registration.
- Rules a fix must keep: a link is refused while a fee or paid status is recorded; a link gives that team's coaches access;
  `/legal` MUST 16 (a result is offered only to the club the winning team is linked to, never about a visiting team);
  guard `tests/unit/our-team-one-answer-guard.test.ts`.

**Tasks**
- [ ] Count on production (counts only): hosted tournament teams whose club has rep teams, linked and not.
- [ ] Ask the owner (open question 2), then draw.
- [ ] Build what is ruled; help.

## Phase C — A past season keeps the name it was played under (finding 4)

**What is true today**
- A rep team has one name. The club's rename and a coach portal's rename (`rename_team_workspace`, mig 517) both
  overwrite it, so past seasons, child and family records and exports, and older News show today's name. No season holds
  its own team name. Standalone closed seasons keep a "{old name} {year}" label; trophy rows keep their saved name.
- Standing ruling it sits beside: 2026-11-20 C1, "records keep the name they were made with".
- Team structure ask t keeps the team name as the club's words and links Start next season to rename
  (`TEAM_STRUCTURE_PLAN.md`), which makes renames between seasons more likely, not less. Coordinate with that project.

**Tasks**
- [ ] Ask the owner (open question 3), then draw where an old name shows.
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
- [ ] Drawing: the staff door, what the club reads, what the public sees (open question 4).
- [ ] `/db` migration: a staff reason on News posts and a staff marker on trophy rows, plus the request record (told,
      taken down, put back). The database's own put-back must refuse a staff take-down, not only the app.
- [ ] Staff door beside the photo and Instagram doors; the club's told notice; the ten-day clock; urgent; audit; cached
      News cleared at once (`forgetClubNews`). The parent's name is never kept.
- [ ] Fix the two places that would call a new News reason "automatic" (`lib/club-news-desk.ts:73,115`).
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

## Open questions (each ruled from its phase's drawing)
- [ ] 1 (A): records already sealed with a wrong or single champion: correct them from the live games where those still
      exist, or leave them and fix from now on? Depends on the production count.
- [ ] 2 (B): keep linking fully passive; or ask one quiet "Was this your team?" only once a championship is decided
      (recommended, narrows the 2026-07-22 ruling); or suggest links on the registrations list.
- [ ] 3 (C): when a team is renamed, past seasons keep the old name (recommended); or the person renaming chooses (a typo
      fix should reach the past, a real rename should not).
- [ ] 4 (D): after a take-down, may the club edit the name out and ask for it back (recommended; only our staff turn it
      back on), or is the item down for good?
