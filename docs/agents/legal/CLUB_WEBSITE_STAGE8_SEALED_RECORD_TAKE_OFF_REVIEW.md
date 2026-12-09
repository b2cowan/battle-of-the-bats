# A club takes a sealed tournament record off its public site, and puts it back (Club Website Stage 8 follow-ups, Phase E), report only, before any build
**Last verified:** 2026-12-09 (read this session: the Phase E section of `docs/projects/active/CLUB_WEBSITE_STAGE8_FOLLOW_UPS_PLAN.md`; `CLUB_WEBSITE_STAGE8_SEALED_RECORD_REVIEW.md`; the frozen Privacy, Data Terms and Terms `2026-12-06` (no word about a sealed record in any version under `lib/legal-documents/`, searched); the census of readers in the plan; `LEGAL_FACTS.md`). Law NOT re-checked against primary sources this session: the rules relied on are the ones already in `PRIVACY_POLICY_REQUIREMENTS_PIPEDA.md` and the 2026-12-08 review.
**Re-verify by:** the first production seal; the build (the switch, its words, the delete window's second choice); the next Privacy / Data Terms version; a staff-held take-down for a sealed record; the first Québec club; Bill C-36.
**Depends on facts:** `LEGAL_FACTS.md` (privacy roles: the club decides what it publishes, FieldLogicHQ is its service provider; no sealed record on production per the plan's 2026-12-08 counts, counts only, re-count before the first seal); owner ruling 2026-12-08 (a deleted tournament's record keeps showing what was public at the delete); owner ruling 2026-12-02 (a club's own words: warn, confirm, never refuse).

## Question(s) this answers
1. What does "taken off our site" promise, and what must no word promise? 2. Do old records' coach names and emails require a scrub or an erase path, and does that change ask E3? 3. Does the switch need a log, and must it survive a deleted tournament or organization? 4. Does any published promise turn false, or need a new dated version? 5. Anything for CASL, PIPEDA or Law 25 (teams of minors)?

## Finding
- **1. It promises "hidden", never "gone". MUST (words).**
  - **True and safe to say:** the page and its row leave the club's public site and the Tournaments tab, the results stay sealed and unchanged, the club can put it back.
  - **MUST NOT say or imply:** "removed", "deleted" or "erased" (the copy stays in our database); that search engines, caches, archives or an already shared link no longer show it (we cannot reach those; a page we stop serving leaves a search engine's results only when it is next visited); that families or teams are told (nothing is sent); that it answers a request to erase data (see 2).
  - **The page's answer** when off is a plain "not found" (right: the take-off is reversible, so a "gone for good" answer would be wrong). Nothing to add for crawlers: sealed pages are on no sitemap today (census).
  - **The delete window's sentence stays true**: "Its sealed public record stays." plus the new choice. Say in the choice's own line which one is the default and where to change it later ("from Sealed records").
- **2. No scrub, no wipe: ask E3 stands (do not build one).**
  - Pre-618 snapshots keep coach name and email; no page renders them, the table is closed to the public key, and the plan's counts say production holds none (counts only, 2026-12-08; **re-count before the first seal**). Nothing here puts that data anywhere new.
  - The take-off is **not** an erase and cannot be sold as one. A club or family who wants the stored copy gone still goes to staff by the paths already written in the 2026-12-08 review: delete the record and re-seal while its tournament exists, otherwise the one-transaction scrub with the hash recomputed in Node. The new column does not touch the 618 trigger, and a DELETE and the organization's cascade still work, so Data Terms §11 stays true.
  - **SHOULD (still owed from 2026-12-08, now more useful):** write that two-path note in the dictionary's `tournament_archives` gotchas, in the same unit of work as the migration.
  - If a request ever needs a hard erase on demand, that is a platform-staff-only audited action, never a club control (E3's fallback, unchanged).
- **3. The two columns are enough. No separate log, no survival rule.**
  - `taken_off_site_at` and `taken_off_by` are the same pattern as `sealed_by`. Who and when is all anyone needs; no history table.
  - **Tournament deleted:** the row is the same row, so both survive. **Organization deleted:** the row goes with it by the cascade, as the whole record does; nothing in the Terms or Data Terms asks this switch to outlive the organization. **A deleted account:** `taken_off_by` blanks like `sealed_by` (the plan's task to list it with `sealed_by` in the account-keep list is right).
  - Do not confuse this with the staff take-down (Phase D): that one is a remedy for a child's name, ten days, and a record that survives deletion. This one is the club's own publishing choice, with no clock and no staff step.
  - **Put-back is the club's own call; no staff hold is needed**, because a sealed record is team-level (the T17 ruling covers a child's name in a club's own words, not a team-level row). If staff ever need to keep one down, that is Phase D's marker pattern, a new ask, not built here.
- **4. No published promise turns false. One sentence is owed, and now it can be written.**
  - Searched all frozen versions: nothing in the Terms, Privacy, Data Terms or the subprocessor list mentions a sealed record. The 2026-12-08 review's one-sentence addition to Privacy §9 and Data Terms §11 is **still not in any version** (latest is 2026-12-06).
  - **MUST before the first production seal, riding the next dated version (no version of its own; minor under Terms §18 and Privacy §13; no notice email while production has no sealed record and no customer, as ruled for 2026-12-02):** replace that sentence with the true one: "A tournament your organization seals keeps its results (team names, scores and champions) as a record for as long as your organization exists, even if the tournament is deleted. Your organization can take the record's page off its public site, and put it back. Taking it off hides it; it does not erase it. To have one corrected or erased, ask us." The Data Terms §10 line "your organization's owner asks us" covers who may ask. Wording goes through `/marketing`.
  - **This change makes an existing promise truer.** "You choose what your organization publishes" (Data Terms §4, Terms §4) is false today for a whole sealed record, because the club has no way to unpublish one; the live-rule fix (mig 621) only handles divisions. The record-level switch closes it, which is a reason to ship it before the first production seal, not after.
  - **A help article that says "permanent" must say what is permanent** (the results and the hash), which the plan's `/docs` task already covers.
- **5. CASL, PIPEDA, Law 25: nothing new.**
  - **CASL:** the switch sends nothing. **MUST NOT:** add an email, bell or notice to families, coaches or sponsors when a record goes off or comes back.
  - **PIPEDA:** team names, scores and champions are the standings class a club may publish (2026-12-08 (a)). Teams of minors are named by age group, not by child; a team name that carries a person's name is the club's own words (no check, as the Big Board). Hiding a record helps a club answer a family's request without staff; nothing here collects or uses anything new.
  - **Law 25:** no Québec club (Québec payouts refused). The cease-dissemination and de-indexation rules reach personal information; a team name rarely is one. Not re-read against primary sources; re-check at the first Québec club.

## What the product does today
Plan and census read this session; nothing built. A sealed record has no switch, edit, hide or delete screen. Three public gates and one admin list would carry the flag (the plan's task list). No policy sentence mentions a sealed record. Not checked: the exact words the build will write.

## Recommendation
1. Build as planned, with the words in 1. 2. The next dated Privacy, Data Terms and Terms version carries the sentence in 4, before the first production seal; freeze it with the owner's go, not here. 3. Dictionary note on the two ways staff correct or erase (2). 4. Re-count production's sealed records before the first seal. 5. Keep E3: no wipe.

## Sources
- Repo files named above; `docs/agents/legal/CLUB_WEBSITE_STAGE8_SEALED_RECORD_REVIEW.md`; `docs/agents/legal/PRIVACY_POLICY_REQUIREMENTS_PIPEDA.md` (not re-read against primary sources this session).

## Lawyer's eye needed?
No gate. Advisable, not urgent, owner decides when: whether a hide that is not an erase is enough for a family's request about a team name once a Québec club exists (Law 25's de-indexation rule is the question; a team name rarely is personal information).
