# Close my account — Stage 1 build: the classification and the table

Written 2026-12-14 for a fresh session. Plan of record: [CLOSE_MY_ACCOUNT_PLAN.md](../archive/CLOSE_MY_ACCOUNT_PLAN.md) (read it whole
first: §2 rulings, §3 census, §5 classification, §6 the hard cases, §7 data model, §10 tests, §13 the ladder, §16 the
asks, all ruled 2026-12-14). PM brief: [CLOSE_MY_ACCOUNT_PM_BRIEF.md](../archive/CLOSE_MY_ACCOUNT_PM_BRIEF.md). Approved drawing (the
spec for later stages, not this one): https://claude.ai/artifact/F6TcVYaNjU9LHhDSnjXtkr.

## What Stage 1 is

The first code, and none of it shows on a screen. It decides, for **every** link from a person's account to the rest of
the database, what closing does to it, and holds that decision in a pure module plus a test that fails the build when a new
link appears undecided. It adds the one table that records a closure. Nothing calls either yet (Stage 2 does).

Plan §13 Stage 1, in full:
1. **The migration** for the `account_closures` table exactly as §7 describes it (state, when, via, purge date, undo-token
   hash, snapshot, wiped date, end state; RLS on, no grants to `authenticated`, service role only). The snapshot must be able
   to record that closing set a paid coach team's plan not to renew (§2 ruling 6, §6.2), so undo can run "Keep my plan".
   **The number is the next free one when you write it** (`ls supabase/migrations`; 642 to 644 are taken already; the plan
   says 642/643 only as the numbers free when it was written, and Stage 6's cron migration is renumbered the same way).
   Apply it to **dev only**. Not production: production waits for the release step, in the plan's order.
2. **`docs/agents/db/DATA_DICTIONARY.md`** updated and `npm run refresh:snapshots` (dev + prod: schema only) in the same
   change; `npm run check:dictionary` must pass.
3. **`lib/account-close-plan.ts`** (pure, no database calls) and **`tests/unit/account-close-plan.test.ts`** (§10 tests 1
   and 2): every foreign key to `auth.users` (261 at the census: 37 cascade, 14 no action = the account-record links, 210 set
   null) and the no-key person columns (§3), each classified into §5's classes. The test reads the committed schema snapshots
   (like `member-account-keep.test.ts` does), so a new link fails the build until someone classifies it. Reuse
   `accountHasRecords` / `lib/member-account-keep-server.ts` and its record-link list rather than restating it (§6.4, the
   hybrid end state, ruled C).
4. **Settle the open code facts and write the answers into the plan** (§6.4, §13):
   - where a "who" name on a kept record comes from (§6.4), and the sign-in service's admin reach (can the service role ban,
     end sessions, and delete a user the way §4 needs?);
   - whether any family-side upload sits in `rep_player_documents.uploaded_by`;
   - which sign-ins have a password (the third re-confirm variant, an emailed code, for link-only sign-ins, §9.2);
   - every place that checks a coach team's owner or billing owner (for ruling 6's "the head coach acts as owner if there
     is one, otherwise support", which Stage 3 builds);
   - how the plan page's cancel-at-renewal and "Keep my plan" are called (the 2026-10-31 rule,
     `PLAN_ENDS_AT_RENEWAL_PLAN.md`), so Stage 2's close and undo reuse that path and never add a second one.

Tick each Stage 1 box in plan §13 as it is done (`[x]` with the commit), and put the answers to item 4 in the sections that
asked them (replace the open wording; do not append a second copy).

## Runs alongside the A2 walk (owner asked, 2026-12-14)

The owner is walking One App A2 on staging at the same time. This stage is safe beside it because it touches no screen and
no file A2 touched. To keep it that way:
- **Do not push.** Commit locally only (after the owner's yes, below); push once the owner says the A2 walk is done, so
  staging does not rebuild under his phone mid-walk.
- **The dev database is staging's database.** The new table is additive and nobody reads it, so applying it to dev changes
  nothing the walk sees. Apply nothing else.
- **Another session may be committing in the same working copy** (the A2 cleanup). Explicit pathspecs only; re-check the
  branch is `dev` before committing; `git show --stat HEAD` after.
- Leave the dev server alone (the walk is on staging, and other sessions use it).

## Standing rules

- **Production data: counts and schema only, never rows that hold a person's information** (AGENCY_RULES 2026-11-18).
  Classification work reads schema; any row-level question is answered on dev.
- **No commit without the owner's yes** for this stage. Ask once, at the end, naming the files.
- `npm run verify:changed` (it runs the full test suite; 9 failures on 2026-12-14 were other sessions' unfinished work:
  club communications, team move, table recipe, migration grants, stage-2 screens, schedule parts, online-payment reverse;
  compare against that rather than treating them as yours, but a migration-grants failure naming YOUR table is yours), and
  `NODE_OPTIONS=--max-old-space-size=8192 npx tsc --noEmit` because this adds a shared module.
- The migration-table-grants guard must pass for the new table (service role only, stated the way that guard expects).
- Broad reading goes to a helper agent (CLAUDE.md): the 261-key census and the "every place that checks an owner" search
  are helper jobs; open the cited lines yourself before relying on them.
- Shared automation and database checks change only on the owner's ask in this conversation; adding a new test file is
  not changing one.
- Product-owner language in every message to the owner.

## Hand-off

In product-owner language:
- what is now decided for every kind of record (counts per class, and anything surprising);
- the answers to item 4, especially anything that changes a later stage;
- the migration number and "applied to dev on <date>" (production owed at the release step);
- the checks run and their results;
- the uncommitted files;
- the owner questions, if any;
- the offers: `/review` (a substantive new module), and `/simplify` if the classification module looks like it duplicates
  the member-account-keep one.

Update the board's `close-my-account` line in `docs/agents/strategy/OWNER_BRIEF_PROJECTS.json` (hand-formatted: targeted
replace, never re-stringify; `next` ≤200 characters, others ≤400; replace, never add): Stage 1 built on dev, Stage 2 (the
close engine) next.
