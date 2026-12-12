# Club Website Stage 8 follow-ups — Phase E build prompt (a club takes a sealed record off its public site, and puts it back)

> Written 2026-12-12, after Phase D (staff take-down) and Phases A to C were built and walked. Paste into a fresh chat (`/clear` first):
> *"Read and follow docs/projects/active/CLUB_WEBSITE_STAGE8_PHASE_E_BUILD_PROMPT.md"*
>
> **One session, two halves.** Half 1 builds Phase E. Half 2 is the held policy words: the one dated Privacy / Data Terms /
> Terms version that carries BOTH sentences still owed (Phase D's "a news post or trophy can be taken down by our staff", and
> Phase E's "a sealed record is kept; the club can take its page off and put it back"). Half 2 needs the owner's go; stop there
> and ask.

**Plan of record:** `CLUB_WEBSITE_STAGE8_FOLLOW_UPS_PLAN.md`, section **Phase E** (read it all: the design, the four ruled asks
E1 to E4, the legal findings, the words list). Status lives on the board (project `club-website`).
**`/legal` review of the idea:** `docs/agents/legal/CLUB_WEBSITE_STAGE8_SEALED_RECORD_TAKE_OFF_REVIEW.md` (no gate; findings
are in the plan under "Legal findings"). The earlier seal review is `CLUB_WEBSITE_STAGE8_SEALED_RECORD_REVIEW.md`.
Where this prompt and the plan differ, the plan wins. Where the plan and the CODE differ, the code wins. **Say so out loud
before you build on a claim.** The plan's task list was written 2026-12-09 and names line numbers and a migration number
("after 622") that have moved: re-find each by name.

## What the owner ruled (2026-12-09, all four as recommended; build go = this prompt, 2026-12-12)

- **E1** A taken-off record comes back as an ordinary unsealed past row (it is still the club's finished tournament). A club who
  wants it gone entirely archives or deletes the tournament too; the delete window offers both at once.
- **E2** The delete window keeps the record on the site by default, with the checkbox "Also take it off our site".
- **E3** No wipe or scrub is built. Taking off is not erasing. (If `/legal` ever disagrees: a platform-staff-only, audited erase,
  never a club control.)
- **E4** Scheduled after Phase D. **Phase D is done**, so this is it.
- Owner standing rulings that apply: lean flexible, **no plan gate** (a club that dropped below Tournament Plus must still
  control what its site shows); no email, bell or notice on the switch, on or off.

## Start conditions

1. Phase D's tool is on `dev` (commits `ee87bad03`, `04a44b5c9`, `b221fda41`; walks §650 and §652 passed). Confirm the hold
   pattern in `lib/club-site-staff.ts` is there; a staff hold on a sealed record is **not** part of this (plan: a team-level row
   is outside T17).
2. **Other sessions share this working copy and the `dev` branch.** Stage explicit paths only. Commit shared files (the plan,
   the board, the dictionary, `MANUAL_PROD_STEPS.json`, the ledger, help files) through a private index, because the ledger and
   board carry other sessions' unstaged edits (`reference_partial_commit_shared_tree.md`, and grep the ledger heading order
   before staging: another session's commit has split a ledger entry before). Check `git show --stat HEAD` after. **No commit
   without the owner's word. No Co-Authored-By line.**
3. **Dev server:** check for a healthy one first; start only with `npm run dev`, with network access (AGENTS.md). Restart once
   near hand-off, since this adds files and a migration.
4. **Product Manager UX summary before any code:** what a club admin (with and without the seal capability), a scoped user, a
   visitor, a family and our staff see and do differently. Plan summary first.
5. **Production is counts and schema only.** Fixtures, probes, walks on dev. **Re-count production's sealed records before
   anything is described as "none exist".**
6. **The migration:** run `/db` on the shape first; take the next free number (635 was the last on 2026-12-12; `ls
   supabase/migrations`, other sessions claim numbers). Apply to dev only on the owner's word. Same unit of work:
   `docs/agents/db/DATA_DICTIONARY.md` (`dict:col` entries, and the `tournament_archives` gotchas: a new public reader must apply
   the rule; the two staff correction paths from the 2026-12-08 review), `npm run refresh:snapshots`, a `MANUAL_PROD_STEPS.json`
   entry (edit as text). Production gets the migration **before the code**.

## Half 1 — Build Phase E

Build, in this order (the plan's task list has the detail and the file hints):

1. **Migration:** nullable `taken_off_site_at` and `taken_off_by` on `tournament_archives`. `taken_off_by` is blanked when an
   account is erased, like `sealed_by`: add it to the keep list in `lib/member-account-keep.ts` (and check
   `member-account-keep-server.ts`). The content-lock trigger (mig 618: `champions`, `final_snapshot`, `integrity_hash`) must
   need **no change**; add a SQL fixture under `tests/sql/` showing the content columns still refuse changes while the two new
   columns switch.
2. **The one rule, in one helper** beside `lib/sealed-record-public.ts`; `mapArchive` and the `TournamentArchive` type carry the
   flag. The three public gates use that helper and nothing else decides it: the archive page (beside its org check), the Past
   list (`listClubArchives` in `lib/club-archives.ts`) and the Tournaments tab's count (`countArchives` in
   `lib/org-section-availability.ts`). Off the site means: the page answers "not found", the row leaves the Past list **as a
   sealed row and comes back as an ordinary unsealed past row (E1)**, and it no longer counts toward the tab showing. The site
   editor's "shows once" hint reads the list, so check it follows. Find any other reader with a search; the plan says there is
   none, and **the code decides**.
3. **A route to take off and put back:** its own route; capability `seal_tournaments`; scope guard; org-scoped exactly like the
   seal route; an idempotent switch (no 409 for a repeat). No plan gate. Audit line only if `/legal` wants one.
4. **The admin list route returns the flag.** Its pinned select string is guarded by
   `tests/unit/club-website-stage8-champions.test.ts` (~line 167): edit the test with it. Then the `SealedRecord` type, the
   manage page's Sealed records band, `RecordFromList`, `TournamentRecord`. A taken-off row stays in the band, captioned "Off our
   site", with "Put back on our site". The band reads by club, so it stays reachable after the tournament is deleted. A user
   scoped to assigned tournaments loses the band once their tournament is deleted: the delete window is their only chance
   (plan, product note).
5. **The record's own section** (Permanent record: "Sealed {date} · Public record ↗") gains "Take off our site" /
   "Put back on our site", with a confirm.
6. **The delete window, for a sealed tournament:** the checkbox "Also take it off our site", record on by default (E2). Words in
   `lib/tournament-status-words.ts` and the delete action it calls. A deleted tournament's record keeps showing what was public at
   the moment of deletion (ruling 2026-12-08), unless taken off.
7. **Words.** Held for `/marketing`, one pass before the walk. Starting points from the plan: button "Take off our site" / "Put back on
   our site"; caption "Off our site"; the confirm says the page leaves the club's public site and the Past list, the results stay
   sealed and can be put back; the delete line "Its sealed public record stays on your site." Legal rules for every word:
   **say "hidden" / "off our site", never "removed", "deleted" or "erased"; never promise that search engines, caches, archives or an
   already shared link stop showing it; the confirm and the help say the copy stays with us and can be put back.**
8. **Tests:** the three public gates hide a taken-off record and show it again when put back; org scoping; a deleted tournament's
   taken-off record stays off; the count and the list agree; the switch sends nothing. Existing source-matching guards need the
   same edit: `club-stage4f` (the list call), `league-season-scope-guard`, `tournament-lists`, `admin-reads-capability-guard`.
   Find them by running the suite, not by the plan's line numbers.
9. **`/docs`:** the two sealing help articles (`lib/help-content/tournaments.tsx`) and the delete copy. "Permanent" now needs
   saying precisely: the results are permanent, the page is the club's to show or hide. **Do not state the Phase D staff
   take-down in help before Half 2's version is published** (the rule from Phase D: no help article mentions the step before
   the policy version).

## Every session closes with

`/simplify` where a new pattern appeared, then `/review` (this touches a public gate and a database trigger's neighbour: ask for
the leak lens and the blast-radius lens); `/design` at 390 and 1280; `npm run check:layout -- --changed` (or `--only=` the new
screens); `/legal` on the BUILT words and screens (the plan says this read is still owed; apply or record each finding);
`/marketing` for any word not given above; `npm run check:spelling` (the clock is "8:00 a.m."); `/docs`. Then the records: tick
the plan's Phase E tasks, replace the board line, add the Owner QA Ledger entry.

**A walk handed to the owner, not marked passed** (a checkable Artifact; one action per step; exact logins, all
`UATPassword2026!`; a Copy-summary button; open it for the owner after publishing; 20 to 50 boxes). Cover: seal, take off, check
the public page, the Past list and the Tournaments tab; put back; delete the tournament with the record on, then with it off;
phone and desktop; a club on Tournament and one on Tournament Plus; a scoped user. Start from the existing sealed-record walk
fixtures where they still serve, and say how to put the fixture back.

## Half 2 — The held policy words (needs the owner's go; stop and ask)

Only after Half 1 is built. Two sentences have been waiting, and both are owed in **one** dated version of Privacy, Data Terms
and Terms (the newest on disk is 2026-12-11; check):

- **Phase D (News and trophies):** our staff can take down a news post or trophy row that names a child in a club's own words
  when a parent asks; the club has ten days to act, then it comes down; the club can edit or delete what we took down and asks us
  to put it back; the product sends no email. (The current Privacy text covers a club's own words and photos, and the Data Terms
  cover photos and Instagram posts; neither says this. Read both before writing.)
- **Phase E (sealed records):** a sealed record is kept while the organization exists, even after its tournament is deleted; the club
  can take its page off the site and put it back; hiding is not erasing; to have one corrected or erased, ask us. Minor, no notice
  email while production has no sealed record and no customer (re-count first).

`/legal` writes the sentences, `/marketing` the customer words, and **publishing needs the owner's go**; the version must never be
served ahead of the code (it ships with the promote that carries Phase D and E). Then, and only then, help may mention the staff
take-down.

## Not in this work

A wipe or scrub of a sealed record (E3) · a staff hold on a sealed record · correcting a record already sealed · sealing the 2 live
tournaments (do not seal either until the owner says) · any plan gate · any email, bell or notice on the switch · any AI-written
text · the champions, own-win and past-name work (done) · the trophy case's "By team" spelling ruling (stands).

## Done means

On dev: the migration applied with its dictionary, snapshots and prod-steps entry; the three public gates and the band agree on one
rule; a taken-off record is "not found" to a visitor, absent from the Past list's sealed rows and the tab count, and back when put
back; the delete window offers the checkbox; tests, typecheck, focused lint and `check:layout` clean; reviews run and their findings
applied or recorded; the walk handed over; records updated; Half 2 asked, not assumed.
