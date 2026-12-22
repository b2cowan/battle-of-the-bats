# People: a person under 18 is never matched by email (plan)

**Status: planned 2026-12-21; A1 to A4 RULED 2026-12-21, all the recommended option (§4); the live hint wording is committed `39426b369` (2026-12-21); the screens and rules are BUILT on dev 2026-12-21 (database step 670 on dev), not committed; `/legal` read it with no MUST (`docs/agents/legal/PEOPLE_UNDER_18_REVIEW.md`); the walk is written and owed (ledger §713, artifact https://claude.ai/artifact/FTXbjbTizri24XV5dDz4ym, 37 steps); A5 ruled (reminders to a parent stay off).** Board line: Board Ready. PM brief: [PEOPLE_UNDER_18_PM_BRIEF.md](PEOPLE_UNDER_18_PM_BRIEF.md).
**Why it exists:** `/legal` "Junior helpers" H1 (`docs/agents/legal/BOARD_READY_STAGE7_CAMPS_S1_REVIEW.md`, MUST, "before the helper is built"). The camps build prompt (Session 5) will not start until this lands.

## 1. The fault (read from the code 2026-12-21)

- People keeps **one row per email per club** (mig 626: unique `(org_id, email)`, `email NOT NULL`). Nothing records age, or whose email it is.
- The Add window **tells the club to type a parent's email for anyone under 18** (`lib/club-people-words.ts:291`). That is live on production (People shipped 2026-12-16, job 305).
- `addPerson` (`lib/club-people-server.ts:512-520`) finds an existing row by email and adds the new role to it. So a second teen at the same parent address cannot be added; they become the first teen's row.
- `planSync` (`lib/club-people-model.ts:171-186`) matches a seat to a row by email and attaches the seat's account. So a coaching parent's account attaches to the teen's row, and "Your documents" then shows that account the teen's files (`lib/club-people-own-server.ts:41-60`), screening status included.
- Reminders and "Email everyone who needs a document" send to the row's email (`lib/club-people-reminders-server.ts:147`, `lib/club-people-email.ts`).

## 2. What changes (H1)

1. **Add a person gains a tick "Under 18".** Ticked: the email label becomes "Parent’s email (optional)", hint "Used only for reminders about their documents."
2. **An under-18 row is never matched by email:** not merged on Add, not merged on import, not joined to a seat by sync, never given an account (`user_id` stays empty; a database check backs it). Two siblings at one parent address are two people.
3. **Data shape (draft `supabase/migrations/670_a_person_under_18_is_never_matched_by_email.sql`, not applied; needs the owner's yes):** `club_helpers.under_18 boolean not null default false` and a new `parent_email`. A teen's `email` is EMPTY (so `email` becomes nullable) and the parent's address sits in `parent_email`; a check says a teen has no `email`, `user_id` or `joined_into`, and an adult has an `email` and no `parent_email`. Everything that matches by email reads `email` only, so a path that is missed fails to match instead of matching. The unique index on `(org_id, email)` is untouched, which keeps the import's upsert on it working (a partial index would break that upsert; found 2026-12-21, replacing the first draft's partial index). Only the tick is stored, never a date of birth. **Production holds no People rows (counted 2026-12-21: 0 clubs, 0 people), so there is nothing to clean up.**
4. **Where the code must stop using email as identity for a minor:** `addPerson`, the import's join step, `planSync` (both email lookups), `setUser`, the duplicates proposal (already name-based), the person page, the list and search (show "no address" cleanly), reminders and "Email everyone" (skip a row with no address; say so).
5. **A teen with no address:** the Documents list shows "Nobody to remind" for them, so the club chases by hand. Nothing breaks.
6. **The tick is editable.** Unticking (a teen turns 18) asks for their own email; the ordinary rules then apply and the window warns if that address is already in People. Ticking an existing row is refused while an account is attached to it, and says "Add them as a new person"; the parent's row stays untouched.
7. **Import** gains an optional "Under 18" column (yes / blank); a "yes" row follows rule 2.
8. **Words:** the Add hint stops telling clubs to use a parent's email (that sentence is the live exposure); the first-mail "added your address" line, when sent to a parent for a teen, names the club and says it is about their child's documents. Routed through `/marketing` and the one-spelling gate.

**Not here (Camps Session 5 material):** H2's helper-window words, the role that ends after the last session, "Delete this person" taking the name off sessions, the Data Terms §12 helper sentence.

## 3. Facts to check before building (not yet read)

- **Seats are adults:** `/legal` cites Terms §3 / Privacy §8: every account holder confirms 18 or older. If true, a sync-created row (from a seat) can never be under 18 and rule 2 never touches sync's account path except to refuse. Confirm in the signup code before relying on it.
- **Existing rows (counted 2026-12-21, owner's yes): none.** Production has 0 clubs and 0 people in People, so the "tick an existing row" door (A2) matters on dev only for now.

## 4. Owner asks: RULED 2026-12-21, A1 to A4 each the recommended option (below, as asked)

- **A1. What is stored:** only the "Under 18" tick (recommended; nothing else about the child) / a date of birth.
- **A2. Rows already on production:** fix going forward and give a club the "tick an existing row" door of §2.6 (recommended), with no automatic splitting / also build a one-time split tool for rows already merged.
- **A3. The live hint (built 2026-12-21: the Add hint and the People help article now say only "Reminders go to this address."):** change the Add hint now, on its own, to drop "use a parent’s email" (recommended: it is the exposure and costs one line) / wait for the whole fix.
- **A4. Policy version:** `/legal` says Privacy §5 and Data Terms §12 wording is "owed already, since People takes under-18s today". Ship it in the next dated version with this fix (recommended) / fold into Session 5's version.

## 5. Build order (after the asks)

1. `/legal` runs before hand-off (the change records a new fact about a person). No `/accounting` review: no money moves.
2. Database step on dev at the owner's yes (dictionary, snapshots, `MANUAL_PROD_STEPS.json`).
3. Model, server, import, reminders, UI at 390 and desktop; words; guard test that no code path matches a minor by email.
4. `/docs` for the People help article; `npm run verify:changed`, `typecheck`, `check:layout -- --only=` the People screens; probe; a checkable walk.
5. Board line replaced in the same commit as the work; camps Session 5's "Before you start" is ticked by this landing on dev AND its database step on production before Session 5's code.

## 6. Built on dev 2026-12-21 (what differs from §2)

- **Reminders to a parent are OFF (ask A5, RULED 2026-12-21).** Every reminder is written to the person ("one of yours needs attention", "you got this because you're on…"), so it cannot go to a parent about their child without new words. The parent's address is kept and nothing is sent to it; the Add hint says so ("Kept with their record. FieldLogicHQ doesn’t send anything to it."), not the "Used only for reminders" line /legal H1 drafted. `/legal` recommends this and drafted the parent words for later (review §3). **A5 RULED 2026-12-21: keep reminders off (the recommended option); nothing is sent to a parent’s address.**
- The Documents list says "Under 18, nobody to remind" under the name (§2.5), the person page has an Under 18 switch (§2.6; refused for an account or a seat-made row), the import takes an "Under 18" column (§2.7), and two teens with the same name and parent address are one person (a repeat adds the role), never two by name alone.
- Policy sentences (Privacy §5, Data Terms §12) are drafted in the review §2 and ride the same promote as this code. The S1 sentence "any email about their documents goes to it" must NOT be used.
- Tests: `tests/unit/people-under-18.test.ts` (the model rules, the import, and source guards that every address match leaves a teen alone).
