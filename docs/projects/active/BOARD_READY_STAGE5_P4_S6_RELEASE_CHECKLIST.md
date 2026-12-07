# Board Ready · Stage 5 · Part 4 · Session 6: checklist for the next production promote

> Prepared 2026-12-06, report only: nothing was applied, pushed or promoted to make it. It follows `.claude/commands/release.md`
> §1d-0 and replaces `BOARD_READY_STAGE5_P4_S5_RELEASE_LIST.md` for sections (a) and (b), whose migrations went out with job 300.
> **Re-read git and `supabase/migrations/MANUAL_PROD_STEPS.json` on the day:** other sessions share this working copy.
> Every step that changes anything outside this PC waits for the owner's word. Production reads are counts and schema only.

## Where things stood when this was written

- Production: `9732d5f72`, master job 300, tag `release/2026-12-06`, deployed size 200.9 of 230.7 MB.
- `origin/dev` = production. Local `dev` was 14 commits ahead (head `6cd2b493e`).
- Database changes the range carries: **605** and **608** (both pending on production), **606** (on production since 2026-12-06;
  its route step ships with this promote).
- No build-config or native-module change in the range, so deploy-only verification (§1d-2) does not apply.
- No frozen policy text in the range (drafts and review notes only). Paid events stay closed.
- Production counts, 2026-12-06: owner/admin/treasurer members with level rows 0 · Run the teams true 0 · members limited to
  levels 0 · league_divisions 0 · league_games 0 · league_slot_uses 0 · club_event_refunds 0 · fee credits 0 ·
  payments_terms_agreements 0.
- The clean-up job: 3 clean runs of 8 in the last 48 hours (the 3 since the 602 fix reached production); last 18:37 UTC.
- Stack health: 0 problems, 3 to review (two failed dev scheduled jobs; production query time 266 s a day against a 74 s
  median, top entry the live-updates change reader; production behind dev, expected before a promote).

## 0 · Scheduling Stage 8 (migration 607): the owner chose A, 2026-12-06

607 is applied to **dev**; its code is in the working copy with no commit yet. No commit in the range reads
`league_divisions.game_minutes`. The gate's `migrations` step compares the two **live** databases, so it fails while dev has the
column and production does not, whether or not the code ships.

- **A (CHOSEN): wait for the Stage 8 commit and promote once with 605, 607, 608.** No waiver, one sweep. Start at section 1 once that
  commit is on local `dev`, and re-read the range then: every commit on `dev` at the push ships, including any other session's.
- B (not chosen): promote without it. Do **not** apply 607 early (it drops the signatures the shipped Generate save calls). Waive only
  `migrations`, quoting the owner: `--skip=migrations --reason="…"`, after confirming the one extra column is
  `league_divisions.game_minutes`.
- Either way, staging reads the dev database: until Stage 8's code is on staging, Generate games there meets the new signatures
  with old code.

## 1 · Release note (committed to dev before the staging build)

`npm run draft:notes` reports no customer-facing change because these titles are not conventional commits. Customer-facing:

- Club public site: live scores, standings and bracket changes land with a quiet animation (steady under Reduce Motion).
- "View it" straight after posting news no longer reads "we couldn't find that page".
- The family-email previews show the club's band, From line, footer and reply line; a long team list names three and counts the rest.
- A level lead can be given Communications, and the access-change email says so.
- (With option A, add Stage 8's own line: a game length per house-league division.)

Not for the note: the unpaid-email clean-up step, the owner-only "Record from Stripe", the stored level-limit fact.
Run the `/marketing` pass before the owner reads it. Proposed verdict: **do not announce**. Promoted on 2026-12-06: merge into that
date's entry. Later: a new entry dated the promote day. Never rename the 2026-12-06 policy versions.

## 2 · Apply the database changes, then record them

Applying before the final dev push lets the "applied" marks ride the same staging build and sweep, so the sweep needs no waiver
(job 300 needed one because records were committed after the sweep). The cost: from 605's apply until the promote, the shipped
code's save of Run the teams for a newly limited member is refused. Keep that window to the same sitting.

1. Pre-checks (counts): the two 605 zeros and "members limited" = 0; with 607, the three league counts = 0.
2. Apply in this order, running each note's verify list after it: **608**, then **607** (option A only), then **605** last.
   `node scripts/apply-migration-api.mjs supabase/migrations/<file>.sql --prod`
3. Mark each `applied` with its date in `MANUAL_PROD_STEPS.json`; commit it with the refreshed schema snapshots.
4. `npm run check:migrations` and `node scripts/check-manual-prod-migrations.mjs --promote`.

## 3 · Staging, sweep, gate

1. Commit the release note and records; the owner says **push**; `git push origin HEAD:dev`.
2. Wait for the staging build of that commit; quote its `Deployed size:` line.
3. Re-date the fixtures, then sweep staging (about 23 minutes last time; no other heavy work on the PC):
   `node scripts/refresh-layout-public-fixtures.mjs`, `$env:UAT_BASE_URL='https://dev.fieldlogichq.ca'`,
   `npm run check:layout -- --with-dark --dump=.probe/release-<date>/warm.json`.
   Stale staging sign-ins: ask before running auth-setup (it signs other sessions out).
4. `npm run health` (a monitor, never a blocker).
5. `npm run release:gate`. Any red step stops the release.

## 4 · Promote

Show the gate table; the owner says **push**; `git push origin origin/dev:master`.

## 5 · After the master build succeeds

1. Tag `origin/master` (`release/<date>`; skip if that date's tag exists).
2. Open production: a public club page, Members (reads 605's column), the platform Fees page.
3. **The clean-up job**, after the first scheduled run following the deploy (00:37, 06:37, 12:37, 18:37 UTC = 7:37 p.m.,
   1:37 a.m., 7:37 a.m., 1:37 p.m. Toronto). Fields only:

   ```sql
   select created_at,
          new_value::jsonb->>'error' is null as no_error,
          case when jsonb_typeof(new_value::jsonb->'errors') = 'array' then jsonb_array_length(new_value::jsonb->'errors') else 0 end as errors,
          new_value::jsonb ? 'unpaidEmails' as has_unpaid_step,
          new_value::jsonb->'unpaidEmails' as unpaid_emails_cleared
   from platform_audit_log where action = 'club_form_files_sweep' order by created_at desc limit 3;
   ```

   Pass: `no_error` true, `errors` 0, `has_unpaid_step` true (0 cleared is right while nothing is priced).
4. Truth-up (release.md Phase 2b): TODO.md, the QA ledger, the release-history memory, plan headers, the board line.

## Way back

Redeploy master job 300 in Amplify. Applied database changes stay. 608 is harmless to the older code. 605: roll back only while
`select count(*) from organization_members where limited_to_levels` is 0 (the older code reads a limit with no levels as the
whole club). 607: the older code's Generate saves fail while it stays.

## Not part of this promote

The switch release (freeze the paid-events policy drafts, then open paid events) is its own session. Its preconditions are in
`BOARD_READY_STAGE5_P4_S5_RELEASE_LIST.md` (c) and (d).
