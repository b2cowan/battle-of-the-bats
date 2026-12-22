# Club Website Stage 8 follow-ups — champions, our own wins, past names, staff take-down

> **Status:** on the board (project `club-website`). The sessions built to Phase E (E5 included) are on prod 2026-12-16 (job 305); the tournament-limit fix is on prod 2026-12-21 (job 306). Drawn 2026-12-08; the nine asks RULED the same day, all A.
> **Created:** 2026-12-08 · **Branch:** dev
> **From:** walk §642 calls 2 and 4 (owner, 2026-12-08). Parent: `CLUB_WEBSITE_ENHANCEMENTS_PLAN.md` §9 and §7 (T17, T19).
> **Drawing:** [Trophy Case Follow-ups](https://claude.ai/artifact/S2f5gQJ19ySR6JgK9saXCS), saved as `CLUB_WEBSITE_STAGE8_FOLLOW_UPS_DRAWINGS.html`.
> **Build prompt:** `CLUB_WEBSITE_STAGE8_FOLLOW_UPS_BUILD_PROMPT.md` (six sessions, order A, D, B, C, set by the owner 2026-12-08).
> **Next:** Session 3 (what the club reads during and after a staff take-down) is BUILT on dev 2026-12-09, reviewed, and its walk (ledger §652) PASSED 25 of 25 on 2026-12-09 with the three calls ruled as recommended (keep photos and link out of a taken-down post; keep the chip words "Taken off by FieldLogicHQ"; leave "by Dec 19" after the date); committed `b221fda41`; the design, layout, legal and marketing passes ran 2026-12-09 (ledger §652 lists what they found and the wording calls left to the owner); then Session 4 (B), BUILT on dev 2026-12-10 and reviewed (its walk, ledger §655, PASSED 39 of 39 on 2026-12-11 with all six calls kept as recommended and nothing to change; migration 627 is applied to prod), then Session 5 (C), BUILT on dev 2026-12-11, its walk (ledger §658) PASSED 34 of 34 on 2026-12-11 with calls 1 and 3 kept as built and 2 and 4 noted. Sessions 1 and 2 are committed (`5bf9a6dcf`, `ee87bad03`, `04a44b5c9`). **Phase E** (take a sealed record off the site, added 2026-12-09) is planned at the foot of this file; its four asks are ruled (2026-12-09, all as recommended) and it is built after Follow-up D.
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
- [x] Build what is ruled (see Rulings); update the "no proactive match prompts" comment in
      `app/api/admin/teams/rep-team-link/route.ts` to name the one ruled exception; help. **Built on dev 2026-12-10 (Session 4):**
      migration 627 (dev only), reviewed, design/legal/marketing/docs passes run; the walk is ledger §655 (owed).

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
- [x] `/db`: the per-season name (migration 630 written 2026-12-11, shape reviewed; **not yet applied to dev**, waits for the owner's word;
      dictionary written, `npm run refresh:snapshots` after the apply). **No backfill:** the change log holds 0 renames on dev and prod.
      One routine, `rename_rep_team`, is the only way a team is renamed (guard `tests/unit/season-team-name-guard.test.ts`).
- [x] **Session 5 built 2026-12-11 (code; untested on dev until 630 is applied):** both rename paths write it; the rename window (team page,
      Start next season's "Rename it", the coach's Team settings); Past seasons "Played as"; the season page's "Team name that season" with Change.
      Decisions said out loud: "Played as" only when it differs from today's name; the Change window was not drawn (built like the Name
      window, with "Use today's name"); the box hides when no closed season reads the name being replaced; the Tryouts page's Start window links to
      the team page instead. The public trophy case's "By team" keeps the 2026-12-07 ruling (a renamed team reads as two), as the owner ruled.
- [x] **Session 6 built 2026-12-11 (committed ea7466d12):** every reader of a past season reads the name it was played under through
      `lib/season-team-name.ts`: the child's record and family pages (and the duplicate-children review), the families export, the recap and
      keepsake card, Season Wrapped, certificates and the award picture, the past practice sheet's top line, the roster printout, the coach's
      closed-season page, "played for … in the … Season", and public News win headlines (a club's own posts and their "Filed under" keep the
      club's words and today's team). Live screens, pickers and this season's money keep today's name; trophies keep their saved name. The guard
      test's READERS table lists every reader. **Owner ruling 2026-12-11 (below) replaced C1's running-season choice and box and C2's link**: a
      rename names this year's team only, and Start next season carries the next year's name, saved after last season closes (a rename that
      could not close last season first is not made). Cached News is cleared on a rename, on Start with a new name and on a past season's
      Change. `/review` (high risk) fixed one Medium and the readers it found; `/legal`
      (`docs/agents/legal/CLUB_WEBSITE_STAGE8_C_PAST_NAMES_S6_REVIEW.md`): no gate, one should-fix applied. Walk §661. **Prod: migration 630
      first, then Sessions 5 and 6 together**: the coach portal's every-page read and public News now select the column.
      Stored copies that cannot follow a later name, listed for the owner: trophies, tournament entries and sealed records, event team lists and
      bills, staff invitations, sent emails and notices, headlines the club typed, anything downloaded or printed. **Walk §661 passed 29 of 29
      2026-12-12.** Calls ruled 2026-12-12: a season reopened after a rename made while it was closed **takes today's name** (built 2026-12-12: the
      reopen clears the stamp, a reopen that backs out on a race restores it, and public News is cleared); the Premium coach gets no past-season Change (leave it).
- [x] Help (`lib/help-content/rep-teams.tsx` Rename a team, Start next season, a team's history; `coaches.tsx` Team name, Start next season).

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
- [x] `/db` migration: a staff reason on News posts and a staff marker on trophy rows, plus the request record (told,
      taken down, put back). The database's own put-back must refuse a staff take-down, not only the app.
      (Built; Sessions 2 and 3 committed `ee87bad03`, `04a44b5c9` (mig 624's hold refusals carry a marker), `b221fda41`.)
- [x] Staff door beside the photo and Instagram doors; the club's told notice; the ten-day clock; urgent; audit; cached
      News cleared at once (`forgetClubNews`). The parent's name is never kept. (Walks §650 and §652 passed.)
- [x] Fix the places that would call a new News reason "automatic" (`lib/club-news-desk.ts`, `W.automatic`).
- [ ] **The one Phase D item still open** (not in the Privacy or Data Terms on disk as of 2026-12-12; Half 2 of
      `CLUB_WEBSITE_STAGE8_PHASE_E_BUILD_PROMPT.md` carries it together with Phase E's sentence). After the tool exists, and only then: `/legal` writes the policy sentence for News and trophies together, in one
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
- [x] **Owner ruling 2026-12-11 (Session 6), replacing C1's running-season choice and box and C2's link:** a season is that year's team
      (last year's U13 Senior and this year's U15 Junior are linked, not the same). A rename names this year's team only: no running-season
      choice, no past-seasons box, no matching. Start next season carries a "Team name for the {year} Season" field. A club may still change one
      past season's name on its own (C3); the Premium coach has no such Change (the odd case, left).
- [x] **D1** After we take something down: the club can edit or delete it, and emails support to ask for it back; only our
      staff can put it back.
- [x] **D2** How the club hears: the notice in the product, and our staff also write to the club's owner by hand (the staff
      window reminds them). The product sends no email; nothing to build for it.

The earlier open question 1 (correct records already sealed) closed on the count: none exist on production.

**Order set by the owner, 2026-12-08: A, D, B, C**, in six sessions: A one · D two, then the policy words · B one · C two.
A unblocks sealing the two finished live tournaments; D answers a child's name on News, already live; B is small and the
trophy case is not on production yet; C is the largest and no rename has been logged.

## Found writing the build prompt (2026-12-08)

- [x] **Session 4, 2026-12-10: the Dismiss needed its own table, migration 627** (`club_trophy_line_dismissals`: tournament, club, date; no person). The
      plan and drawing said "no database", but `club_trophy_offer_skips` (mig 612) requires a division AND a team, so a line about a whole
      tournament could not live there. Applied to dev only; its production step is in `MANUAL_PROD_STEPS.json` (before the code).
- [x] *(Ticked 2026-12-21: the ruling stands as built; nothing to do.)* **Open, never one of the nine asks:** drawing tab 4's caption would have the public trophy case's "By team" keep a
      renamed team as one team. That reverses the 2026-12-07 ruling (a renamed team reads as two). Recommended: keep the
      ruling, because imported and typed wins are mostly not tied to a team record. Asked before Session 5; the ruling
      stands until the owner changes it.
- [x] *(Ticked 2026-12-21: ruled A at §645 and built.)* **Open, found by /legal at Session 1's close (2026-12-08): a seal publishes what the club hid.** Sealing records
      every division, and the sealed record shows every division's standings and results and the list its champions,
      even a division the club never published or a tournament whose Standings page is hidden (the archive page's
      every-division results predate Session 1; unsealed rows are safe, all-or-nothing). Breaks "you choose what to
      publish". Owner ask: apply the live public rule when the record is read (recommended: the club can still change its
      mind) or freeze what was public at seal. Review:
      `docs/agents/legal/CLUB_WEBSITE_STAGE8_SEALED_RECORD_REVIEW.md`.
      **RULED 2026-12-08 (walk §645 call 1): A, the record follows the tournament's public settings each time it is
      read.** Stored in full, filtered on read: the sealed record page and the Past list's sealed rows show a division only
      while the Standings page is on and the division is published.
      - [x] **RULED 2026-12-08, a deleted tournament's record: A, it keeps showing what was public at the moment of
        deletion** (not review (c)'s "read as hidden", which blanked a record the delete window says stays).
      - [x] **Built on dev 2026-12-08:** `lib/sealed-record-public.ts` (the rule; the club's own Standings switch, so a
        playoffs-only record is not blanked), `lib/club-archives.ts` (list rows come back held back; Teams and Games read a
        dash while anything is held back), the archive page (all hidden: "The organizer has hidden results and standings
        for this tournament."), migration 621 (applied to dev; prod BEFORE the code), the two sealing help articles.
        Checked: `tests/sql/sealed-record-public-at-delete-fixture.sql` 3/3, `tests/unit/sealed-record-public.test.ts`,
        and over HTTP on the walk fixtures (`.probe/s8a-walk/visibility-check.mjs`). Not seen in a browser; no /review yet.
      - [x] **Ruled 2026-12-08, yes: the seal window says what the record will hold back** (unpublished schedules by
        name; Standings off). Built on dev, above the champions list. Prod 2026-12-08 (counts): both finished tournaments
        have every division published and Standings on.
      - [x] **`/review` 2026-12-08** (high-risk; leaks, correctness, database, blast radius): no Critical or High. Fixed:
        an archived tournament's words go through Bring back; a whole record keeps a game with no division; the warning
        moved above the list; two inaccurate notes.
      - [x] **Ruled 2026-12-09, yes: Seal waits until the window's list has loaded.** Before, it could be pressed while
        loading or after the list failed, so the warning might never be seen. Built on dev; a failed list leaves Seal off
        (its line already says to close and try again).
      - Known and left alone: an unpublished division with nobody in it still makes the row's Teams and Games read a dash;
        the all-hidden sentence says "has hidden" also when schedules were never published; the publish lock reads
        Completed only (an Archived one has no screen); a snapshot from before 2026-05-25 uses another shape (none on prod).
      - Found by the review, older than this change: the public database key can read games' scores and bracket labels,
        unpublished divisions' too (checked on dev and prod: privileges only; team and division names are not readable).
        Not part of this work.
      - **Side finding, not part of this work:** for the same reason the live Champions page and the unsealed Past row
        never name a bracket-only tournament's champions (code read 2026-12-08, not walked).
- **B is not database-free:** the trophy case line's "Dismiss" needs a home, and the shipped skips table (mig 612) requires
  a division and a team. Expect a small migration.

## Phase E — A club can take a sealed record off its public site, and put it back (owner, 2026-12-09)

**Asked:** after the hidden-divisions walk (24 of 24), the owner asked how a club updates or removes a past tournament once
the tournament is deleted, and why the record stays. Answered from the code, and the owner agreed with the recommendation
("go ahead", 2026-12-09). **This is the plan, not a build go:** the owner has not yet said build now or in the project (see
"Asked of the owner"). Parent ruling kept: a deleted tournament's record keeps showing what was public at deletion
(2026-12-08).

**What is true today (code read 2026-12-09; the census's key lines re-opened)**
- Nothing edits, hides or deletes a sealed record. The only writer is the seal route; the only readers are the public page,
  the Past tournaments list, the Tournaments tab's count and the admin list. The delete dialog says "Its sealed public record
  stays."; the help says the same.
- The database already blocks changes to the sealed content (`champions`, `final_snapshot`, `integrity_hash`, mig 618); a
  NEW column is not covered, so it can be switched freely without touching the hash.
- Three public gates would need the flag: the archive page (`app/[orgSlug]/archives/[archiveId]/page.tsx`, beside the
  org check), the Past list (`listClubArchives`, `lib/club-archives.ts`) and the Tournaments tab's count
  (`countArchives`, `lib/org-section-availability.ts`). The site editor's "shows once" hint reads the list, so it follows.
- A sealed record is on no sitemap and has no own picture or noindex; nothing else (News, trophy case, home, families,
  coaches, platform admin) reads it. A page already opened or cached elsewhere is out of our hands.

**The design (recommended)**
- A sealed record gets a **taken-off-the-site** state, reversible by the club. The sealed copy, its hash and its champions
  are never touched. Off the site = the record's page answers "not found", its row leaves the public Past list, and it no
  longer counts toward the Tournaments tab showing.
- Where the club does it: the tournament's record (the Permanent record section: "Sealed ‹date› · Public record ↗" gains
  "Take off our site"), and the Sealed records band on the manage page. A taken-off row stays in the band, captioned "Off our
  site", with "Put back on our site". It stays reachable after the tournament is deleted (the band reads by club, not by
  tournament; a scoped user loses it, as today, because the tournament link is gone).
- The delete window, for a sealed tournament, offers the choice at the moment it matters: keep its record on the site
  (today's default) or "Also take its record off our site".
- Who: anyone who can seal (`seal_tournaments`). **No plan gate**: a club that dropped below Tournament Plus must still be
  able to control what its site shows, and the list already shows sealed records on any plan.

**Tasks** (order matters; nothing starts until the owner rules the asks below)
- [x] **Asks answered** (below; all four as recommended, 2026-12-09), this section updated with the rulings.
- [x] `/legal` review of the plan, 2026-12-09 (`docs/agents/legal/CLUB_WEBSITE_STAGE8_SEALED_RECORD_TAKE_OFF_REVIEW.md`):
      no gate, no must-fix against the idea; the findings are in "Legal findings" below. **The `/legal` read of the BUILT words, 2026-12-12:**
      clear with changes, no must-fix; applied: "permanent public record" → "permanent record" (shown until taken off) in the seal
      sentence, the lock line, the seal question and the after-event empty line; the FAQ question now reads "my club’s site".
      **Production does NOT wait on a policy version** (the 2026-12-09 Privacy and Data Terms already disclose the sealed record and
      "ask us"; nothing in them is false). The next dated version adds: "Your organization can take the record’s page off its public
      site and put it back. Taking it off hides it; it does not erase it." Noted for the owner: the live 2026-12-09 release note
      already says "If we ever have to hold one off your site, we tell your club" (Phase D's take-down, ahead of its policy).
- [x] `/db` migration **636** (applied to dev 2026-12-12 on the owner's word; production pending, before the code): nullable
      `taken_off_site_at` and `taken_off_by` (FK to `auth.users` **ON DELETE SET NULL**, named), plus a CHECK that a "who"
      needs a "when"; no index. ⚠ **Corrected at build:** this line said "blanked on account erase like `sealed_by`", but
      `sealed_by` is NO ACTION and is in `ACCOUNT_RECORD_LINKS`, so it KEEPS the account. `taken_off_by` is built as SET NULL
      and is NOT in that list: a deleted account blanks it. The 618 trigger is unchanged; `tests/sql/sealed-record-take-off-fixture.sql`
      passes 4/4 on dev.
- [x] Update `docs/agents/db/DATA_DICTIONARY.md` (`dict:col` entries; the `tournament_archives` gotchas say "a new public
      reader must apply the rule") and run `npm run refresh:snapshots` (dev + prod).
- [x] The one rule, in one helper beside `lib/sealed-record-public.ts`; the three public gates use it; `mapArchive` and the
      `TournamentArchive` type carry the flag.
- [x] A route to take off and put back (`app/api/admin/sealed-record-site/route.ts`; own route; capability `seal_tournaments`, scope guard, org-scoped like the seal
      route, a 409-free idempotent switch, audit line if /legal wants one).
- [x] Admin list route returns the flag (its pinned select string is guarded by `club-website-stage8-champions.test.ts`:167;
      update that test with it); `SealedRecord` type, the manage page band, `RecordFromList`, `TournamentRecord`.
- [x] The delete window's second choice for a sealed tournament (`lib/tournament-status-words.ts:291-296` and the delete
      action it calls).
- [x] Words: the take-off confirm, the "Off our site" caption, the delete choice, the empty and put-back lines (list in
      "Words for /marketing" below).
- [x] Tests (`tests/unit/club-website-stage8-take-off.test.ts`, 17; the four predicted guards needed no edit): the three public gates hide a taken-off record and show it again when put back; org scoping; a deleted tournament's
      taken-off record stays off; the count and the list agree. Existing guards that match the source text will need the same
      edit: `club-stage4f` (the list call), `league-season-scope-guard` (:223), `tournament-lists` (:79),
      `admin-reads-capability-guard` (:234).
- [x] `/docs`: the two sealing help articles (`lib/help-content/tournaments.tsx`, ~2908, 2909, 3070-3074) and the delete
      copy; "permanent" now needs saying precisely: the results are permanent, the page is the club's to show or hide.
- [x] Walk (a checkable Artifact, one action per step; fixture `.probe/s8e-walk/seed.mjs`): seal, take off, check the public page / list / tab, put back,
      delete the tournament with the record on, then off; both a phone and desk; a club on Tournament and one on Tournament Plus.
      **Passed 37 of 37, 2026-12-12 (ledger §665).** Calls: the limited-user finding → fix as its own piece of work; the 9 Dec
      release-note sentence → leave; the count and the release order → noted. After the walk the desk ↗ on a Sealed records row was
      made a real link (it was a picture).
- [x] **Own piece of work (owner, 2026-12-12; not Phase E's):** deleting a limited user's LAST assigned tournament leaves them with no
      assignment rows, which the access check reads as "every tournament". Keep them limited, to nothing, until someone assigns one.
      **BUILT ON DEV 2026-12-18 (migration 665, a tournament limit is its own fact; walk §697 passed 27 of 27, 2026-12-21).** Rulings the same day, all as
      recommended: the Manage window asks Every tournament / Only the ones ticked; a limited creator's new or copied tournament is ticked
      for them; every limited role (not only staff) hears only about their own tournaments, and chat follows. On prod 2026-12-21 (migration 665 and the code, job 306).
      **Access is whoever manages members' to give (owner ruling 2026-12-19, "everything in Manage"; it overtook Option A of the same
      day, committed `791dd1110` and undone):** anyone with Manage members changes what someone else opens, the program switches, the
      levels and the tournaments, even ones they don't open themselves. Never their own row or an owner's; billing and settings never
      handed out; Suspend the owner's. Same walk, §697.
- [x] Prod order: the migration before the code (migration 665 applied and read back, then job 306, 2026-12-21).

**Asked of the owner (recommendations first; flexible by default)**
**RULED 2026-12-09: all four as recommended (owner).** E1 yes (an ordinary unsealed past row; the delete window offers both
at once). E2 the record stays on the site by default, with the checkbox "Also take it off our site". E3 no wipe is built
(a platform-staff-only, audited erase if `/legal` ever disagrees, never a club control). E4 scheduled in the project after
Follow-up D, not built now. The first-production-seal sentence for the Privacy, Data Terms and Terms version is still held
for the owner's go.

- [x] **E1 Where it shows when taken off:** does a finished tournament whose record is off come back as an ordinary
      unsealed past row (it is still the club's finished tournament, and an archived one has no site)? Recommended: yes; the
      club who wants it gone entirely archives or deletes the tournament as well, and the delete window offers both at once.
- [x] **E2 Delete window default:** keep the record on the site (today, no surprise) or take it off. Recommended: keep it
      on, and ask in the window, with the sentence saying which.
- [x] **E3 Wiping a record altogether (a family or club asks for it gone, the data erased):** not built here. Recommended:
      do not build it now. After mig 618 a record holds team names and scores and no person's name; older records hold coach
      name and email but none exist on production. If `/legal` disagrees, the answer is a platform-staff-only, audited erase,
      never a club control.
- [x] **E4 Build now or in the project?** The owner's order for the follow-ups is A, D, B, C; this is a fifth, small, and
      independent of them. Recommended: schedule it in the project after D (it shares D's staff-and-take-down thinking).
- [x] **E5 RULED 2026-12-12 (owner: "go with the recommendation"): one row per tournament on the Tournaments list, as
      recommended below. BUILT ON DEV 2026-12-13 (owner: "build E5 now"); walk CLOSED UNWALKED 2026-12-21 on the owner's word (not a counted pass).** Raised by the owner while walking Phase E.
      **As built, three small differences from the recommendation:** (1) the seal is a quiet line on the tournament's own row
      ("Sealed Dec 12", or "Sealed, record off your site"), NOT a link plus Take off your site: the list's rule is no controls on
      a row beyond Reuse setup (F35), and the record's Permanent record section already holds both; (2) the empty-band hint
      ("None yet. Seal a finished tournament…") is gone with the band, since the band now shows only when a kept record exists;
      (3) the band's **Past tournaments** door goes with it (it lives in the band's header), so a club with no kept record has
      no admin door to that public page (View site still reaches it). A record that names no tournament on the viewer's list is
      kept, never dropped; a limited member sees the tag on their assigned tournaments. Checks: typecheck clean; focused lint
      and `check:spelling` clean; `tournament-lists.test.ts` 16/16 (5 new) plus the neighbouring tests; help articles
      updated. `/simplify` applied (shared sub-line style, one date-or-off rule, one band label, stale names and comments); `/review` (standard) found no Critical or High; fixed: an empty frame under "No tournaments yet."; accepted and disclosed: the Past tournaments door and the plan lock line now show only with a kept record; left alone: a failed archives read shows no seal notes (the hook has always done this), the walk's steps A1, A7, B3, C1, C7, E1, F1, G2 and two `.probe/s8e-walk` scripts still name the old band. `check:layout --only=admin-tournaments-list` run 2026-12-13 after the owner's go (the stored sign-ins had expired; the repair signed the
      other sessions out): clean at 361, 768 and 1440 once the desk ↗ link took the kit's tap size (it was 14 by 17 px at 768). Today a sealed tournament that still exists shows twice: its **Completed** row and its row in the
      **Sealed records** band (the band reads by club, so it lists every sealed record, deleted tournament or not). Walk steps A7
      and B3 expect both rows, so this was never ruled; it is a side effect. The owner's read: a tournament should have one state.
      Our read from the code: it does have one (Completed); the seal is a separate permanent copy that must outlive the
      tournament, which is why the band can't be tied to it. Moving a sealed tournament into a "Sealed" state would lose
      Reuse setup, its normal record page, and the plain meaning of Delete.
      **Recommended:** while the tournament exists, its Completed row carries a small "Sealed ‹date›" tag (link to the public
      record, with Take off your site); the band lists only records whose tournament is gone, renamed ("Kept records") and shown
      only when it has one. Cost: walks A and B, the two sealing help articles and the list's tests change. **Not a build go.**

**Legal findings (`/legal`, 2026-12-09; not a gate, not a lawyer's opinion)**
- [x] **Words say "hidden", never "removed", "deleted" or "erased"**, and never promise that search engines, caches, archives or
      an already shared link stop showing it. The take-off confirm and the help say the copy stays with us and can be put back.
- [x] **The switch sends nothing** (no email, bell or notice to families, coaches or sponsors, on or off).
- [x] **No scrub, no wipe: E3 stands.** Taking off is not an erase. The two staff correction paths from 2026-12-08 (delete and
      re-seal while the tournament exists; else the scripted scrub with the hash recomputed in Node) go in the dictionary's
      `tournament_archives` gotchas in the same unit of work as the migration.
- [x] *(Ticked 2026-12-21: the sealed-record sentence is in the Privacy Policy and Data Terms of 2026-12-21; the Terms carry none and the production re-count stays an operational step, both listed in the loose-ends build prompt.)* **Before the first production seal:** the next dated Privacy, Data Terms and Terms version carries one sentence (a sealed
      record is kept while the organization exists, even after its tournament is deleted; the club can take its page off the
      site and put it back; hiding is not erasing; to have one corrected or erased, ask us). Minor, no notice email while
      production has no sealed record and no customer. The owner's go freezes it; the words go through `/marketing`.
      Re-count production's sealed records before the first seal.
- [x] The two columns (who, when) are the whole log; no history table, and they need not outlive the organization. A deleted
      account blanks `taken_off_by` (unlike `sealed_by`, which keeps the account; see the migration line above).
- [x] A staff hold on a sealed record is **not** part of this (a team-level row is outside T17); if ever wanted, it is Phase D's
      marker pattern, a new ask.
- [x] Product note from the review's read of the code: a user scoped to assigned tournaments loses the Sealed records door once
      their tournament is deleted (the admin list filters by tournament), so the delete window is their only chance to take
      the record off; an unscoped admin keeps the door.
      - [x] ⚠ **Fixed 2026-12-18 (migration 665, §697; see the own-piece-of-work item above). Found at the walk fixture, 2026-12-12, an older access fault (not Phase E's):** `org_member_tournament_assignments.tournament_id`
        is ON DELETE CASCADE and no rows means "every tournament" (`readAssignedTournamentIds`, `lib/api-auth.ts`). Deleting a
        member's LAST assigned tournament therefore makes them an unscoped admin of the whole club. Reported to the owner; not
        fixed here (an access-model change, its own ask).

**Words for /marketing (settled in one pass 2026-12-12; they live in `SEALED_SITE_WORDS`, `lib/tournament-status-words.ts`):**
One voice: **"your site"** everywhere (the screen talks to the club, as the question titles and bodies already did); /marketing's
"Take off site" was declined because it reads as "off-site".
- [x] Button: "Take off your site" / "Put back on your site" (the record's section; the Sealed records band).
- [x] Caption: "Off your site" (the band row).
- [x] Confirm: "Take {name} off your site?" — the record leaves the club's site and its Past list; if still Completed, the
      tournament stays in Past tournaments, opening its own site, until archived or deleted; "We keep the sealed copy, and you
      can put it back at any time. A link someone already shared, or a copy a search engine kept, may still show it."
- [x] Delete window, sealed event: "Its sealed public record stays on your site." / ticked or already off: "Its sealed record
      stays with us, off your site.", with the checkbox "Also take it off your site".
- [x] The help sentence that replaces "Its sealed public record stays even if you later delete the tournament" (`faq-when-seal`).

**Gates:** none new. Taking off and putting back follow the seal capability with no plan gate; sealing itself is still
Tournament Plus.
