# Team Structure — build prompt, Stage 3a: "limited" as its own fact

**Rulings:** walk §624 owner call 2 (2026-12-04): make "limited" its own fact so that an empty limit means "no teams", not
"every team", with Stage 3. Stage 3 gate ask **ap** (2026-12-06, A as recommended): it is **its own session, first**,
with its own `/review`; the lists follow in Stage 3b. The owner asked for this prompt on 2026-12-06 ("go ahead with the
build prompt"); as with 2a's and 2b's, **that is the go for this build, Stage 3a.**
**Plan of record:** [TEAM_STRUCTURE_PLAN.md](TEAM_STRUCTURE_PLAN.md) (§7 ap, the Stage 2a record and its trap).
**PM brief:** [TEAM_STRUCTURE_PM_BRIEF.md](TEAM_STRUCTURE_PM_BRIEF.md). **Drawing:** none needed; nothing changes on a
screen. The gate drawing's finding is tab 8's last card (https://claude.ai/artifact/EAmzUZZVPvSodqMyBYcSSu).
**Next:** [TEAM_STRUCTURE_STAGE3B_BUILD_PROMPT.md](TEAM_STRUCTURE_STAGE3B_BUILD_PROMPT.md), after this is committed.

## What every session here keeps to

- **Settled rulings are not re-asked.** Something the code makes impossible, or something this prompt could not know, is
  an owner question: stop and say what you found, with a recommendation.
- **Argue from the code.** Lines marked ✔ were opened on 2026-12-06; the rest came from a census and are leads. Open each
  one you build on first. If the code disagrees with this prompt, say so before building.
- **This is access control.** Every change fails CLOSED: a failed read, a missing row or a value the code does not
  recognise gives LESS access, never more, and never a 401 or a sign-in page (ruling 2026-11-27).
- **One shared working copy.** Stage explicit paths; ask the owner before any commit. Other sessions' files are in the tree.
- **Schema = dictionary, same unit of work.** Migration on dev only, `DATA_DICTIONARY.md`, `npm run refresh:snapshots`,
  the production step recorded. Production gets it with the promote, **before** the code.
- **No production rows.** Counts and schema only.
- **Records in the same commit as the work:** the board line (`team-structure`, replace its text), the plan's Stage 3a
  record, the walk's QA ledger entry. **Re-read this file before you publish or hand off.**

---

## Session — Stage 3a build

### What the person sees and does differently (for the owner)

**Nothing on a screen changes.** Manage member reads as today (All levels, or the levels ticked, and Run or Look); the
Members row reads as today ("Runs Select"). Dana, who runs Select, still sees Select and nothing else.

What changes is underneath: today the product **guesses** whether someone is limited to some levels by looking for level
rows; no rows at all reads as "every level". That is why deleting someone's only level had to be refused by name (it would
have handed them the whole club). After this, "limited to some levels" is something the club SET, stored on the person, and
someone limited with no levels left sees **no** teams. A future slip (a bulk delete, a failed write, a script) then takes
access away instead of giving it.

### What to build

1. **The fact.** `/db` first: one column on `organization_members` (recommended `limited_to_levels boolean NOT NULL DEFAULT
   false`; `/db` names it), backfilled TRUE for every member with at least one `org_member_rep_group_scopes` row and FALSE
   otherwise, so no one's access changes on the day it lands. ✔ Owner, admin and treasurer are never limited
   (`GROUP_UNSCOPED_ROLES`, `lib/api-auth.ts:383`); `/db` decides whether a CHECK holds that (recommended, if the backfill
   shows no row breaks it: count first, on dev and as a count on production). Next free migration number on dev (604 was the
   last on 2026-12-06; check `supabase/migrations/` and the prod step file, another session may have taken 605).
   `DATA_DICTIONARY.md`: the new column, and the `org_member_rep_group_scopes` section's sentence that zero rows means
   unlimited (✔ around `:331-346` and `:3483`) rewritten.
2. **Sign-in reads the fact.** ✔ `getAuthContextWithRole` (`lib/api-auth.ts:372-400`) today sets `repGroupIds = scopes.length
   ? ids : null`. After: not limited → `null` (every level, as today); limited → the ids, **possibly `[]`**. `[]` must mean no
   teams on every reader. Read the fact in the same place it reads the scopes, not in `getAcceptedMember` (✔ the 2a comment
   at `:395-397`: a gate's common read must not fail every sign-in on a database without the column). A failed read of the
   fact is "limited, no levels", never "unlimited".
3. **Every other place that works "limited" out for itself reads the fact instead.** The census (✔ grep 2026-12-06) of
   direct scope-table readers: `lib/api-auth.ts:487`; `app/api/admin/members/[memberId]/route.ts:48-60`
   (`limitedToSomeGroups`), `:228`, `:632-636`; `app/api/admin/members/route.ts:70`;
   `app/api/admin/rep-teams/groups/[groupId]/route.ts:78` (the level-delete refusal); `lib/club-money-notify.ts:83-87`;
   `lib/online-payment-landing.ts:2120-2127`; `lib/user-contexts.ts:449-457`. Then the ~20 tests of `!!repGroupIds` /
   `limitedToTeamGroups` (37 files; e.g. ✔ `app/[orgSlug]/admin/families/layout.tsx:38`, `sponsorships/layout.tsx:33`,
   `admin/layout.tsx:157`, `components/admin/AdminBarPlace.tsx:67-70`, `components/admin/kit/useAdminKitNav.ts:113`,
   `components/admin/kit/club/PermitWindows.tsx:330`): `!!repGroupIds` keeps meaning "limited" because `[]` is truthy, so
   most are already right. **The danger is the other spelling:** any `repGroupIds?.length`, `repGroupIds && repGroupIds.length`,
   `.length ? … : null`, or a query that skips its `.in('group_id', ids)` filter when the list is empty (Supabase's `.in`
   with `[]` must return nothing, not everything: check how each one is written). Find every one (a helper's census across
   `app/`, `lib/`, `components/`, and the SQL functions and policies in the dev snapshot that read the scope table) and list
   them in the plan's record, each with "already right" or "changed".
4. **The writes keep the fact and the rows together.** Manage member's save (✔ `[memberId]/route.ts` around `:538-561` and
   `:632-636`): choosing levels sets the fact TRUE and writes the rows; choosing All levels sets it FALSE and deletes them;
   a role change into owner, admin or treasurer clears both (as it clears `runs_rep_groups` today). Order the writes so a
   failure part-way leaves the person with LESS access (the 2a member PATCH already writes in a fail-closed order: keep it).
   Any invite or other path that sets a limit (census it) does the same. The audit row `rep_group_scope_changed` is
   unchanged in what it says.
5. **The level-delete refusal.** ✔ ruled on walk §624 call 1 to keep it, so it stays, worded as today. With the fact it is
   no longer the only thing between a delete and a widening; say so in its comment.
6. **The Organization record trap does not apply** (this is a member column, not an org one), but the member is read in
   more than one place: find every hand-built member record the fact must be copied into (the Stage 1 trap was three
   hand-built org records; look for the same shape here).

### Tests and checks

Unit and guard tests: the backfill rule (rows → TRUE, none → FALSE); sign-in gives `null` for an unlimited member, the ids
for a limited one and `[]` for a limited member with none, and `[]` for a failed fact read; every reader in step 3's list
shows a limited member with `[]` NO teams, NO level, NO team money, nothing in a picker (one test per family of readers, not
per file); Manage member's save writes both together and the role change clears both; owner, admin and treasurer are never
limited. Update the guards that pin today's "zero rows = unlimited" (search the tests for `repGroupIds: null`,
`limitedToSomeGroups`, `GROUP_UNSCOPED_ROLES`; ✔ `tests/unit/member-access.test.ts` exists). `npm run verify:changed`;
`npm run typecheck` (auth, shared modules); `npm run check:dictionary`.

### Not in this session

Any team list, order, word or band (Stage 3b). Changing who may be limited or what a limit opens (rulings j, y, aa–ad
stand). Relaxing the level-delete refusal. Production.

### Close

`/review` (it is access control: ask it specifically for a widening — any reader that turns `[]` into "every level").
`/simplify` only if the census finds the same "is limited" test written many ways and one helper would replace them; offer,
don't assume. No `/marketing` (no new words), no `/docs` (no screen changes), no `/legal` (nothing about a person is shown
or kept that wasn't). Restart the dev server (a shared module and a migration). **The walk is short** (10 to 15 boxes, a
checkable artifact with exact logins): owner `b2cowan+owner@gmail.com` (the Milton demo password) and the dev lead Dana
Whitfield `b2cowan+selectlead@gmail.com` (`UATPassword2026!`, a private window), on Milton Bats. It proves nothing moved:
Dana sees Select only, runs it, gets "is in Rep" on a Rep team; Manage member reads the same for Dana and for an unlimited
Staff member; setting Dana to All levels and back works; deleting Select is still refused by name. The `[]` case cannot be
reached from a screen, so the tests prove it; say so on the walk. QA ledger section (next free number; never sort the
section numbers). Replace the board line; add Stage 3a's record to the plan. Hand off in the owner's language and ask
before committing. Prod: the migration goes with the promote, before the code.

### Progress (tick as you go)

- [x] 1 the fact (`/db`, migration, dictionary, snapshots) · [x] 2 sign-in · [x] 3 every reader (census in the plan)
- [x] 4 the writes · [x] 5 delete refusal comment · [x] 6 member records · [x] tests · [x] `/review` · [x] walk + ledger
- [x] board and plan (built 2026-12-06; walk §630 owed; see the plan's Stage 3a record)
