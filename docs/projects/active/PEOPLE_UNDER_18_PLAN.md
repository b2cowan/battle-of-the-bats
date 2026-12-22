# People: a person under 18 is never matched by email (plan)

**Status: planned 2026-12-21; A1 to A4 RULED 2026-12-21, all the recommended option (§4); the live hint is fixed on dev 2026-12-21 (uncommitted); the rest is not built.** Board line: Board Ready. PM brief: [PEOPLE_UNDER_18_PM_BRIEF.md](PEOPLE_UNDER_18_PM_BRIEF.md).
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
3. **Data shape (needs the owner's yes before any step):** `club_helpers.under_18 boolean not null default false`; `email` becomes nullable; the unique index becomes partial (`where not under_18 and email is not null`); a check that an under-18 row has no `user_id` and no `joined_into`. Only the tick is stored, never a date of birth.
4. **Where the code must stop using email as identity for a minor:** `addPerson`, the import's join step, `planSync` (both email lookups), `setUser`, the duplicates proposal (already name-based), the person page, the list and search (show "no address" cleanly), reminders and "Email everyone" (skip a row with no address; say so).
5. **A teen with no address:** the Documents list shows "Nobody to remind" for them, so the club chases by hand. Nothing breaks.
6. **The tick is editable.** Unticking (a teen turns 18) asks for their own email; the ordinary rules then apply and the window warns if that address is already in People. Ticking an existing row is refused while an account is attached to it, and says "Add them as a new person"; the parent's row stays untouched.
7. **Import** gains an optional "Under 18" column (yes / blank); a "yes" row follows rule 2.
8. **Words:** the Add hint stops telling clubs to use a parent's email (that sentence is the live exposure); the first-mail "added your address" line, when sent to a parent for a teen, names the club and says it is about their child's documents. Routed through `/marketing` and the one-spelling gate.

**Not here (Camps Session 5 material):** H2's helper-window words, the role that ends after the last session, "Delete this person" taking the name off sessions, the Data Terms §12 helper sentence.

## 3. Facts to check before building (not yet read)

- **Seats are adults:** `/legal` cites Terms §3 / Privacy §8: every account holder confirms 18 or older. If true, a sync-created row (from a seat) can never be under 18 and rule 2 never touches sync's account path except to refuse. Confirm in the signup code before relying on it.
- **Existing rows:** how many production People rows might be a teen under a parent's address. AI sessions read production as counts and schema only (ruling 2026-11-18), so this can be counted (rows with a parent's pattern cannot be told apart by a count; the owner or the club judges). Likely answer: very few, People is five days old on production.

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
