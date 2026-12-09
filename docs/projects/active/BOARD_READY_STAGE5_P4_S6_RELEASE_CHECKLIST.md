# Board Ready · Stage 5 · Part 4 · Session 6: checklist for the next production promote

> **REWRITTEN 2026-12-09** (first prepared 2026-12-06). The first version covered 14 commits and three database changes
> (605, 607, 608). The range is now **107 commits and 20 database changes (605 to 624)**, plus four things that hold the
> promote up (section 0). Report only: nothing was applied, pushed or promoted to make it. It follows
> `.claude/commands/release.md` §1d-0 and replaces `BOARD_READY_STAGE5_P4_S5_RELEASE_LIST.md` for sections (a) and (b), whose
> migrations went out with job 300.
> **Re-read git and `supabase/migrations/MANUAL_PROD_STEPS.json` on the day:** other sessions share this working copy and the
> owner is still pushing to `dev`. Every commit on `dev` at the push ships, including any other session's.
> Every step that changes anything outside this PC waits for the owner's word. Production reads are counts and schema only.

## Where things stood on 2026-12-09

- Production: `9732d5f72`, master job 300, tag `release/2026-12-06`, deployed size 200.9 of 230.7 MB (re-read it; the range is large).
- Local `dev` was at `c05b874c6`, **107 commits ahead** of production, 761 files.
- **Database changes: 20 files, 605 to 624.** 606 is on production (2026-12-06); **the other 19 are pending**. Every file has an entry in
  `MANUAL_PROD_STEPS.json` (620 and 622 were added 2026-12-09: they are plain column adds the schema check would have caught as
  drift, but no entry existed, so no checklist named them). The entries carry each file's own verify query.
- No new environment variable, Stripe product or webhook event, package, build-config, `proxy.ts`, plan or price change in the range,
  and no new scheduled route (the only changed job route is `club-form-files-sweep`). So deploy-only verification (§1d-2) does not apply.
- Paid events stay closed: `PAID_EVENTS_OPEN = false` (`lib/paid-events-open.ts`), unchanged. The switch release is its own session.
- Production counts of 2026-12-06 are **stale: re-run them** (section 2, step 1).
- `check:spelling` and `check:dictionary` passed on 2026-12-09. Typecheck, the full test run, `check:pdf` and the layout sweep were not run.

## 0 · Four things that hold the promote (settle before section 1)

1. **A new dated Privacy Policy version (owner action plus a build session, `/legal` read).** The award share-picture sentence
   (draft `docs/agents/legal/drafts/PRIVACY_POLICY_AWARD_SHARE_PICTURE_ADDENDUM.md`, "Effective date: none yet") must be in force no
   later than the day Coach Awards and Goals Stage 4 reaches production, and migration 620 goes first. Also owed to "the next
   version": Team Structure's roster/schedule line and the trophy-case sentence "its teams' results and championships"
   (`docs/agents/legal/CLUB_WEBSITE_STAGE8_TROPHY_REVIEW.md`, `TODO.md`). `lib/legal-documents.ts` still comments the 2026-12-06 versions
   as "UPCOMING / provisional", but they reached production with job 300 on 2026-12-06, so they are frozen: **never rename or
   re-hash them.** The new version is a new file dated the promote day in `lib/legal-documents/privacy/`, a registry entry with
   its hash, and a decision on the notice email (minor, no notice has been the pattern while production has no customers; owner decides).
   Confirm 2026-12-06 is on production in the release history before relying on this. Run the legal tests.
   The first checklist said "no frozen policy text in the range": true of the code diff, not of what the range ships.
2. **The gate's `tests` step is red until one decision is made (owner ruling, then a one-line build fix).**
   `tests/unit/team-move-coverage.test.ts` fails on dev HEAD (re-run: `node --import ./tests/ts-resolver.mjs --test
   tests/unit/team-move-coverage.test.ts`): the new `club_site_staff_requests` table (mig 623) carries `org_id`, and nobody has ruled
   whether a club's staff take-down requests **move with a team** or **stay** with the club. The ruling is the owner's; the fix is
   one classification in that test's lists with its written reason (`OWNER_QA_LEDGER.md` near "Session 2's decision").
3. **No release note exists for this range (build action, `/marketing` pass, then the owner's announce / don't-announce call).**
   `lib/release-notes.ts` is unchanged since the 2026-12-06 entry. See section 1.
4. **The working copy must be clean (owner action).** Five files show line-ending changes only (about 1,309 lines each,
   `git diff --ignore-space-at-eol` is empty): the sponsorship pay route, the sponsor route, `DealsList.tsx`,
   `SponsorDealContent.tsx` and the coach development route. They are not meant to ship; `git restore` them or leave them out of
   the commit set, and expect §1a's clean-tree check to trip. `docs/projects/active/FieldLogicHQ - What's new since November 24.pdf`
   is an untracked handout: never commit it.

## 1 · Release note (committed to dev before the staging build)

`npm run draft:notes` reports no customer-facing change because these titles are not conventional commits. Customer-facing in this range:

- **Club public site:** live scores, standings and bracket changes land with a quiet animation (steady under Reduce Motion);
  "View it" straight after posting news no longer reads "we couldn't find that page"; a trophy case; the sealed tournament record
  (every champion kept, what was public remembered).
- **Club staff:** a club can take a post or a trophy off its public site and put it back (our staff can hold one off: Stage 8
  follow-ups Sessions 2 and 3, shipped together with 623 and 624).
- **Coach portal:** awards and goals (a goal names the test that shows it; share a picture of an award; a player can be left out of
  share pictures; "how the team finished" question); a test says which positions it is for; Season Wrapped picture.
- **Club time:** a club decides who books its time; a practice the coach cancelled can still be handed back or given; a game on
  club time is never deleted.
- **Team structure:** a level lead's limit is its own setting; a level lead can be given Communications and the access-change email
  says so; the club's public Teams page, Tryouts and home read the club's one order.
- **House league:** a game length per division (Generate games).
- **Club email previews** show the club's band, From line, footer and reply line; a long team list names three and counts the rest.

Not for the note: the unpaid-email clean-up step, the owner-only "Record from Stripe", the stored level-limit fact, the nightly
clean-up of a coach's old answer.
Run the `/marketing` pass before the owner reads it. Proposed verdict: **do not announce** (owner decides). The 2026-12-06 entry is
already published: a later promote date is a **new entry dated that day** (same-day entries merge). Never rename the 2026-12-06
policy versions.

## 2 · Apply the database changes, then record them

Applying before the final dev push lets the "applied" marks ride the same staging build and sweep, so the sweep needs no waiver.
The cost: from 605's apply until the promote, the shipped code's save of Run the teams for a newly limited member is refused.
Keep that window to the same sitting.

1. **Pre-checks (counts only, re-run today):** the two 605 zeros and "members limited" = 0; league_divisions, league_games,
   league_slot_uses (607) = 0; club_schedule_hand_back_slots and trade rows (619 re-makes nine functions and drops one signature);
   tournament_archives = 0 sealed records (618 and 621); club_event_refunds and fee credits (608); payments_terms_agreements = 0.
2. **Apply in this order, running each file's own verify list after it** (`MANUAL_PROD_STEPS.json` has them):
   `node scripts/apply-migration-api.mjs supabase/migrations/<file>.sql --prod`

   | Step | File | Why here |
   |---|---|---|
   | 1 | 608 | harmless to older code |
   | 2 | 607 | **drops and re-makes the Generate signatures: the older code's Generate fails once it is applied, so same sitting as the promote** |
   | 3 | 609 | trophy case table; the chain 609, 611, 612, 614, 615, 616 is strictly in this order |
   | 4 | 610 | goal "shown by" columns; code ahead of it fails every goal add, edit and review save |
   | 5 | 611, 612 | 611 after 609; 612 after 609 and 611 |
   | 6 | 613 | `is_club_time_open`: code ahead of it errors coach saves at club venues and the settings card |
   | 7 | 614, 615 | 614 after 612; 615 after 612 and 614 |
   | 8 | **616** | **a nightly job on production (watched automation): the owner's explicit word first.** After 615 only. Then run its two verify queries; the morning after, check `cron.job_run_details` shows `succeeded` |
   | 9 | 617 | function fix; before or with the promote |
   | 10 | 618 | champions column plus a trigger. **Do not seal either finished production tournament (both have 2+ champions) until 618, 621 and the code are all live** |
   | 11 | 619 | after 617; **drops the 7-argument `club_schedule_trade_row_stands`**; with the club-time code |
   | 12 | **620** | **new entry.** The share-picture setting; the Privacy Policy sentence must be in force the day the code is |
   | 13 | 621 | after 618; trigger on `tournaments` |
   | 14 | **622** | **new entry.** The "positions" list on a test |
   | 15 | 623, then 624 | 623 after 609 to 616, 618, 621; **ships with 624 and Sessions 2 and 3's code**; 624 after 623, before the code that reads its marker |
   | 16 | **605** | **last, in ONE window with the promote** (see the way back: never roll the code back once anyone is limited) |

   606 is already applied (2026-12-06); its route step rides this promote.
3. Mark each `applied` with its date in `MANUAL_PROD_STEPS.json`; commit it with the refreshed schema snapshots.
4. `npm run check:migrations` and `node scripts/check-manual-prod-migrations.mjs --promote`.

## 3 · Staging, sweep, gate

1. Settle section 0, commit the release note and records; the owner says **push**; `git push origin HEAD:dev`.
2. Wait for the staging build of that commit; quote its `Deployed size:` line (the range is large: compare it to the 230.7 MB ceiling).
3. Re-date the fixtures, then sweep staging (about 23 minutes for the old range; expect **longer, and new findings**: about 15 new
   `.module.css` files and many new screens such as the trophy case, the seal preview, the award share window, the club team list and
   club time; no other heavy work on the PC): `node scripts/refresh-layout-public-fixtures.mjs`,
   `$env:UAT_BASE_URL='https://dev.fieldlogichq.ca'`, `npm run check:layout -- --with-dark --dump=.probe/release-<date>/warm.json`.
   Stale staging sign-ins: ask before running auth-setup (it signs other sessions out). A real phone share sheet cannot be walked
   until staging after release (`OWNER_QA_LEDGER.md` near §649).
4. `npm run health` (a monitor, never a blocker).
5. `npm run release:gate`. Any red step stops the release. The `tests` step is the one section 0 item 2 clears.

## 4 · Promote

Show the gate table; the owner says **push**; `git push origin origin/dev:master`.

## 5 · After the master build succeeds

1. Tag `origin/master` (`release/<date>`; skip if that date's tag exists).
2. Open production: a public club page, Members (reads 605's column), the club's Trophies and News desks (623), a coach's player
   page (620) and goals (610), the platform Fees page.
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

   Pass: `no_error` true, `errors` 0, `has_unpaid_step` true (0 cleared is right while nothing is priced). This is also "the one
   clean clean-up run" the paid-events switch waits on.
4. Truth-up (release.md Phase 2b): TODO.md, the QA ledger, the release-history memory, plan headers, the board line (Board Ready's
   own line understates the range: it names 605, 607 and 608 only).

## Way back

Redeploy master job 300 in Amplify. Applied database changes stay.
- 608, 609 to 615, 617, 618, 620, 621, 622, 623, 624 are additive and harmless to the older code.
- **605:** roll back only while `select count(*) from organization_members where limited_to_levels` is 0 (the older code reads a
  limit with no levels as the whole club).
- **607:** the older code's Generate saves fail while it stays. **619:** the older code's club-time hand-back and trade steps call
  a function signature 619 dropped; the older code does not use the new one.
- 616 is a schedule only; unschedule it by name if it must go (watched automation: the owner's word).

## Owner calls and chores that do not block this promote

- Do not seal the two live tournaments yet (Stage 8, board line `club-website` "next").
- The Instagram post owes a stricter frame setting and a re-walk (`CLUB_WEBSITE_ENHANCEMENTS_PLAN.md`).
- Coach awards: the "Who is it for?" browser look (`TODO.md`).

## Not part of this promote

The switch release (freeze the paid-events policy drafts, then open paid events) is its own session. Its preconditions are in
`BOARD_READY_STAGE5_P4_S5_RELEASE_LIST.md` (c) and (d). That freeze produces a **different** policy version from section 0's: do
not fold the two.
