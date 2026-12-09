# FieldLogicHQ — Database Architecture Review

> **Maintained by:** `/dba` agent  
> **Last reviewed:** 2026-08-17 (**Quarterly health check** — Findings #33–#39. Full-schema audit of 165 tables against the live dev+prod snapshots: FK integrity is strong (471 constraints, only 18 ID-shaped columns unconstrained, all deliberate); index coverage is the weak spot (154 FK columns with no usable index, incl. 25+ `org_id`); the one real architectural debt is **identity-by-email-string**. Prod carries 20,857 rows across 162 tables with **86 completely empty** — the schema is well ahead of the business, which is the context for every severity below.) — prev 2026-06-22 (Finding #26: Club Repackaging entitlement decoupling reviewed pre-build — reuse `club_included`, cap via a new `organizations.team_limit` column NOT `org_overrides`, no per-team rows for org-owned teams; verify-zero confirmed against live dev+prod.) — prev 2026-06-08 (Finding #25: full dev+prod re-snapshot via new `scripts/refresh-db-snapshots.mjs`; 50 dev/prod divergences catalogued in `schema-snapshots/DRIFT_dev_vs_prod.md`. Schema now **103 tables** both envs.) — prev 2026-06-04 (H8 Findings #22–24: extend `org_overrides` not a new table, embed-not-flag hot path, reuse billing-suspension columns).  
> **Schema source (authoritative):** `docs/agents/db/schema-snapshots/*.json` — regenerated for **dev AND prod** by `node scripts/refresh-db-snapshots.mjs` (run after every migration). It also emits `DRIFT_dev_vs_prod.md` and refreshes `memory/reference_db_schema.md`. **Decide column existence from these snapshots / live `information_schema`, never from migrations** (see `docs/agents/db/DATA_DICTIONARY.md` rules).  
> **Tables reviewed:** 165 across 10 modules (tournament, league, rep teams, standalone team workspace, accounting, stripe, org/platform core, platform admin, CRM, other) — re-counted 2026-08-17; the "85" that stood here was three months stale.  
> **Validation:** `docs/validate_db_state.sql` — checks 17–18 added (pools); check 19 added (games FK duplicates). Will FAIL on prod until migrations 081 Part B and 082 applied.

---

## Review Summary

| Severity | Open | Addressed | Accepted Risk |
|---|---|---|---|
| Critical | 0 | 0 | 0 |
| High | 2 | 9 | 1 |
| Medium | 2 | 5 | 2 |
| Low | 2 | 5 | 3 |
| Advisory | 9 | 1 | 0 |

> **Newest (2026-08-17, quarterly health check):** #33 FK columns with no usable index, 25+ of them `org_id` — this log's own standing rule, silently untrue — **fixed the same day, migration 249, 139 indexes — on dev AND prod (release `5ae39f10`); the standing gate that stops it recurring is built (`npm run check:indexes`)**; #34 twin tables (`org_budget_periods` ≡ `rep_budget_periods` column-for-column; `rep_dues_payments` ≡ `rep_dues_payouts` but for one date-column name); #35 **identity is a string** — guardian/coach identity travels as a normalized email across 30 tables with no person entity (**High**, the one real architectural debt); #36 opponent + venue links recomputed from free text on rep events only; #37 six polymorphic `(type, id)` pairs and 18 unconstrained ID columns — all deliberate, but no orphan check exists; #38 preference/opt-out sprawl (8 tables + 1 column); #39 schema is ahead of the business (86 of 162 prod tables empty).
> **Prior (2026-06-30):** #30 Dedicated tryout surface (Phase 2A) — `rep_tryouts` (1:1 subsystem-root) + `rep_tryout_sessions`; calendar via read-time projection (no fake `rep_team_events` row); candidate bib/check-in on `rep_tryout_registrations`; both new tables RLS-enabled-no-policies; ⚠ verify `rep_tryout_registrations` RLS is ON (pre-existing PII-leak check). Owner to ratify in the Phase 2A plan. (Advisory/pre-build)
> **Prior (2026-06-28):** #27 rep game scoring should be team-relative (`team_score`/`opponent_score`) not home/away-assumed — **High, fix now while pre-launch/cheap**; #28 lineup/stats analytics readiness — model sound, keep future stats in own leaf tables (Advisory); #29 Phase-4 lineup templates → new dedicated table, not the event-bound `rep_team_lineups` (Advisory).

---

## Open Findings

---

### [2026-11-25] — Finding #55: A field in parts — shape (B), and a booking names its part as a quarter mask (designed before the migration)
**Severity:** Advisory
**Finding:** Club schedules Stage 2 splits a venue field into two sides or four quarters (owner rulings 2026-11-25,
rounds 1 and 2). Shape (B) was ruled: the field stays one `org_venue_facilities` row carrying `sections`, and a booking
names its part. Round 2 allows a quartered field to be booked as the fixed halves A–B and C–D as well as whole or one
quarter, carries the part into house-league practices and games made from club time, and locks a field's split while any
part is booked. A part number (0 whole, 1–4, 5 = A–B, 6 = C–D) would make overlap and weight a lookup every clash
reader copies; a reader that copies it wrong double-books.
**Tables affected:** org_venue_facilities, club_schedule_slots, org_time_block_facilities, rep_team_events, league_practices, league_games
**Recommendation:** `section_mask smallint NOT NULL DEFAULT 0` in quarter units (1/2/4/8 = A–D; a side and a half of a
quartered field = 3 or 12; 0 = whole, never 15), a named CHECK `IN (0,1,2,3,4,8,12)` on all five tables and
`section_mask = 0 OR <facility> IS NOT NULL` on the four booking tables; `sections` CHECK `IN (1,2,4)`. The weight is
share × (bits ÷ 4), with one shared overlap helper. The downstream tables copy the part beside the field they already
copy (dev 2026-11-25: 0 of 456 slot-made rows sit off their slot's field). Replace
`club_schedule_slots_family_place_start` with a `btree_gist` exclusion constraint on family, venue, facility,
`section_range(mask)` and the time range (dev: 0 overlapping pairs in 1,516 slots; prod: no slots). Triggers keep the
legal-for-`sections` check, the permit-block refusal and the split lock. Map SQLSTATE 23P01 in the schedule save's
refusal mapping, check the save paths' insert/delete order (deferrable if needed), and add `ends_at > starts_at` first.
Full text: `docs/projects/archive/SCHEDULE_FIELDS_SAME_TIME_TRADES_PLAN.md` §5.
**Status:** Open (proposed; the migration session reviews it again with the migration)

### [2026-11-25] — Finding #56: A gained shared slot's hours are recorded at the full slot
**Severity:** Low
**Finding:** When a club sends schedule changes, a gained shared slot's hours are recorded at the full slot
(`lib/club-schedule-send.ts:421`, `:678`, `teamIds: [t]`); the amount billed is right, the hours shown beside it are
not. Pre-existing; it becomes visible once parts exist, because a gained part would record its share.
**Tables affected:** club_schedule_sends
**Recommendation:** Fix in Club schedules Stage 2 so sharing and parts record hours alike.
**Status:** Addressed 2026-11-26 (Stage 2, Session 2C part 2): a gained slot carries every holder (`billSlotsOf`), and its
recorded hours are the team's priced minutes (`pricedMinutes`), so a shared slot and a part record their share alike; the
amount was already right and is unchanged. Test: `tests/unit/club-schedule-send-parts.test.ts`.

### [2026-11-22] — Finding #54: Migrations 522–523 (a bank check in progress, kept on the server per person) designed and reviewed before apply
**Severity:** Advisory
**Finding:** S7 (plan `BANK_CHECK_NOVICE_UX_PLAN.md` §0 A18, nine rulings 2026-11-22) moves the bank check's working draft
from the browser to the server: the first per-person server-side draft in the product, so there was no precedent to copy.
Design decisions: (1) **Keyed to `bank_account_id`, no `org_id` column**, overriding the build prompt's "key to the org
id". The prompt's aim was "not the slug" (a rename orphaned the browser key), and the account key meets it. But a team's
account MOVES with the team into a club (`move_team_into_club` re-keys `bank_accounts.org_id`), so an own `org_id` would
go stale on a move, or the move function would have to learn the table. `bank_checks` is keyed the same way. The org is
one hop away, and every read is scoped by an account the route gate has proven is the caller's. Not named in
`team-move-coverage` (it carries no `org_id`). (2) **Team account opened at Start** when none exists yet (the first save's
`openTeamAccount`). An account with no check already reads as none (dictionary `bank_accounts` gotcha 6), so there is no
nullable `team_id` alternative key. (3) **`expires_at` stored, not derived**: it is stamped on every write from one TS
constant, so the 30-day rule has one home and the sweep is a plain indexed range delete. (4) **Compare-and-swap on
`revision`** so two devices never overwrite each other's work unseen ("Kept as you go" across devices). (5) **Loss of
write access** has many paths (member removal, a capability or role change, staff removal, a money-permission change).
The explicit removal routes delete eagerly. Each read of an account deletes a colleague's row whose owner can no longer
save a check there. The person's own row is unreachable to them the moment the gate refuses them. Expiry is the backstop.
(6) **Season rollover/close** deletes the team account's drafts inside `lib/rep-season-rollover.ts`, so both portals'
callers get it. A team's drafts go through a database step, `bank_check_drafts_discard_team(team, user?)`, so the
club-side callers (the club's season door, the club's staff removal) never read a team's bank account in app code (D1,
held by `bank-coach-routes-guard`). (7) **Sweep**: pg_cron, pure SQL, nightly (mig 523, its own file and commit, owner's
yes 2026-11-22). Checked: named constraints throughout; RLS on with no policies; grants revoked and re-granted to
`service_role`; both functions invoker's rights like every bank function (the bank guard forbids SECURITY DEFINER), with
`search_path` set and execute for `service_role` only; FK indexes (the unique leads with
`bank_account_id`, plus a `user_id` index); `IF NOT EXISTS` guards; no NOT NULL column without a default except
`expires_at` on a new, empty table.
**Tables affected:** bank_check_drafts (new)
**Recommendation:** Apply as written (dev 2026-11-22; prod before the S7 promote, MANUAL_PROD_STEPS 522 then 523).
Accepted: (a, Low) a marked key's 3–200 length is checked by the route, not the table (no per-element CHECK without a
function); the count is capped at 500. (b, Low) discard-on-save is a delete after `bank_check_save` succeeds, not in its
transaction (the step is not re-made for this). A failed delete leaves work whose date is now checked, and the card
already answers that with the shipped replace sentence. Expiry is the backstop.
**Status:** Addressed (applied to dev 2026-11-22).

---

### [2026-11-17] — Finding #53: Migration 497 (the payments-terms agreement record) reviewed before it was applied
**Severity:** Advisory
**Finding:** The payments terms §15 promise a record of every agreement, kept six years after the account closes. The record
was four columns on `org_payment_accounts` (overwritten on each agreement, deleted with the org by mig 358's cascade; the
`org_audit_log` row cascades too). Mig 497 adds `payments_terms_agreements`. Decisions:
1. **A sibling, not `legal_acceptances`.** That table is a person's acceptance (no `org_id` by design) and is read as "has this
   person accepted the current Terms"; a club's agreement would need a nullable `privacy_version`, an org column and new doors,
   and every reader would have to skip it.
2. **`org_id` and `user_id` are plain ids, no FK** (mig 451's retention pattern) — the record outlives the org and the account;
   `org_name` and `user_email` are copied as text. Classified STAYS in `team-move-coverage.test.ts`; kept by the Milton demo
   reset (`seed-prospect-demo.mjs` KEEP).
3. **Append-only with NO exception** (no FK to set null), the 429/455 trigger shape; service_role keeps all four grants (house rule).
4. **Changed at review:** no upper bound on `org_name` or `box_text` — `organizations.name` has none, and a cap would refuse a
   real agreement. The email keeps 320.
5. Index `(org_id, agreed_at DESC)` covers every read; no user index (nothing reads by person).
**Tables affected:** payments_terms_agreements (new), org_payment_accounts (standing only, unchanged)
**Recommendation:** Apply as amended. The six-year end needs a named trigger exception, built with the Terms/tax retention step.
**Status:** Addressed — mig 497 written as amended 2026-11-17 (dev apply in the same build).

---

### [2026-11-16] — Finding #52: Phase 8 storage — an added part of a final schedule is its own `club_schedules` row (B), not a parts table (A)
**Severity:** Advisory (design review before any migration; owner call owed)
**Finding:** Phase 8 (plan `CLUB_SCHEDULE_SEVERAL_PERMITS_PLAN.md`, prompt `CLUB_SCHEDULE_ADD_TIME_PARTS_BUILD_PROMPT.md`) needs, per
added part, everything held once per schedule today: settings, dates, dates off (UNIQUE schedule+day 326:139), bill columns +
`allocation_id`, bill rates (UNIQUE schedule+permit 489:77), the send baseline, keep rules. Census (57 reader rows, 2026-11-16):
~16 list/name readers need HIDE or a name roll-up (small); no money reader double counts a child (`readDraftBills` excludes a
row with `allocation_id`; coach Money already sums several allocations under one word). The not-small items, and how each
weighs between B and A:
- **Place double booking.** `club_schedule_slots_place_start` is per `schedule_id` (326:213). Under A it holds for free; under B
  it needs a family key. Fix under B: `club_schedule_slots.family_id` set by the existing BEFORE trigger
  `club_schedule_slots_check` from the schedule's `coalesce(part_of_schedule_id, id)`, and the unique index re-keyed to
  `(family_id, venue, coalesce(facility), starts_at)` — strictly stronger than today's, backfill = `schedule_id` (no children exist).
- **Team twice.** `club_schedule_assert_no_team_twice(p_schedule)` (326:488) compares one schedule. Fix under B: replace only
  this function so both sides range over the family (signature unchanged, so save 488:264 and edit 392:414 inherit it), and lock
  the family's root row `for update` inside it to serialize a parent save against a part save (lock order child→root; the root's
  own save already holds the root, so no deadlock).
- **Bill pool / hand-back room / "this & future"** (328:630/649, `practiceSeries`, `club_schedule_hand_back(p_schedule)`): keyed
  per schedule = **per bill**, which is exactly the ruling (each part its own bill). Under A every one of these would have to be
  split by `part_id` instead. A series that runs on into a part stops at the part's edge (one hand-back = one bill) — product
  rule to record, not a schema defect.
- **One send for the family.** Finalize / `apply_changes` lock and version one row. Under B: one wrapper RPC that locks root then
  parts by id, runs `apply_changes_priced` on the root (when it has changes) and `finalize_priced` on each unsent part, in one
  transaction. Under A the same per-part bill making is needed inside the one send — no saving either way.
- **Cost of A:** a part row per existing schedule (backfill), `part_id` on blocks, dates off, slots, bill rates, sends, and every
  SECURITY DEFINER function rewritten part-aware (save, edit_slots, finalize(_priced), bill_late(_priced), apply_changes(_priced),
  bill_rates_put, bill_pool, hand_back_room, hand_back) plus generate/keep/settings readers — re-plumbing what 487–489 just built.
**Tables affected:** club_schedules, club_schedule_slots (family_id), functions club_schedule_assert_no_team_twice, club_schedule_slots_check
**Recommendation:** **B.** Migration shape (one migration, next free number):
1. `club_schedules.part_of_schedule_id uuid null references club_schedules(id)` **NO ACTION** (not CASCADE: deleting a parent
   must never silently delete a billed part; an org delete removes both rows in one statement, which NO ACTION allows — 488's
   precedent). Partial index `where part_of_schedule_id is not null`.
2. `club_schedules.part_label text null`; named CHECK `club_schedules_part_label_pairs` (`(part_of_schedule_id is null) = (part_label is null)`);
   partial UNIQUE `(part_of_schedule_id, part_label)`; named CHECK `club_schedules_part_never_in_review` (`part_of_schedule_id is null or state <> 'in_review'`).
3. Trigger `club_schedules_part_check` (BEFORE INSERT OR UPDATE): parent same org; parent has no parent (one level); parent is
   `final` at insert; `part_of_schedule_id` immutable after insert; a row with parts can never gain a parent.
4. `club_schedule_slots.family_id` + trigger set + family unique index (above); replace the per-schedule index in the same migration.
5. Replace `club_schedule_assert_no_team_twice` (family-wide + root lock).
6. **Do not store** the parent's "Changed since sent" for an unsent part: derive it (`parent.changed_since_sent OR a part not final`)
   in one TS helper for the ~6 readers — a stored flag goes stale when an unsent part is deleted.
Session 3 note: a part that has been sent owns an allocation and a send log, so "removed" after the send = its practices credited
and the part hidden when it has no live slots, not a deleted row. **Would flip to A:** a ruling that parts share one bill, one
hand-back series, or one slot — none of the seven rulings asks for it.
**Amended at the build (2026-11-17):** `family_id` carries NO foreign key — a second FK from `club_schedule_slots` to `club_schedules` makes every PostgREST embed of the schedule from a slot ambiguous (twelve readers); the trigger sets it from the slot's own schedule, a part's link is immutable and a schedule with a part can't be deleted, so it is always valid. Proven on dev: the embed reads, a club delete removes a schedule and its part in one statement, fixture 7/7.
**Status:** Addressed — owner ruled B 2026-11-17 ("yes b"); mig 491 applied to DEV 2026-11-17 (prod step recorded)

---

### [2026-11-15] — Finding #51: Migration 489 (several permits, Session C — the bill's rates) reviewed before it was written
**Severity:** None blocking; Medium ×1 (a bill with no rate rows), Low ×3
**Finding:** Pre-write pass on Finding #50's mig 3 plus four refinements. Live schema (snapshots 2026-11-15, dev + prod):
`club_schedules.bill_scale numeric` with `club_schedules_bill_scale_check (bill_scale IS NULL OR bill_scale > 0)`; no
`bill_price_mode`, no `club_schedule_bill_rates` on either. Dev census 2026-11-15: 2 billed schedules (both with a scale),
1 pending bill, 0 billed schedules with rows on more than one permit. Prod not queried (read at the apply).
- **R1 — a rate row for EVERY permit behind the bill, in both modes. GO.** One-rate rows carry the one rate (= `bill_scale`).
  The owner's P9 B ("a later permit is its own small bill") needs "was this permit behind the bill?" as a stored fact; one
  shape for both modes removes a mode branch from every reader. Each-permit rows = the permit's price × (total ÷ time price),
  so Σ priced minutes × the row's rate = the bill total and a typed part scales every row alike.
- **R2 — `bill_scale` keeps today's meaning in every mode (total ÷ priced minutes). GO, with one change (Medium).** Lookup:
  `rates[slot permit ?? price permit]` → else a permit never billed prices at its own price, stored at that send
  (`first_billed_send_id`) → else `bill_scale`. **Change:** a billed schedule with **zero** rate rows is a legacy bill and
  prices EVERY slot at `bill_scale` — never "never billed, so its own price". Prod applies migrations BEFORE the promote
  (`apply-migration-api.mjs` header), so a bill made by the old code in that window has no rows; without this rule its next
  Send the changes would re-price time already billed. Pin it in the arithmetic test.
- **R3 — backfill. GO, re-runnable.** Only billed schedules (allocation_id and bill_scale set) with no rate rows yet; one row per
  distinct existing permit in its blocks' `from_permit_id` ∪ {`bill_permit_id`, `started_from_permit_id`}, scale = `bill_scale`,
  name from `org_permits`, `first_billed_send_id` null. RAISE NOTICE schedules and rows. Re-run on prod at the promote catches
  a bill made in the window (R2's rule covers it until then).
- **Functions — thin wrappers. GO.** `club_schedule_finalize_priced`, `club_schedule_bill_late_priced`,
  `club_schedule_apply_changes_priced`: the inner function's exact args plus `(p_mode text, p_rates jsonb)`, SECURITY DEFINER,
  `set search_path = public`, revoke from public/anon/authenticated, grant service_role. Call the inner, write rates only when it
  returned ok. One RPC is one transaction, so the allocation and its rates land together or not at all. Re-making three large
  bodies to add one insert is the riskier change. **Do not revoke the inner three** (old prod code calls them between the apply
  and the promote); a TS guard test pins that the app calls only the `_priced` ones. The writer
  `club_schedule_bill_rates_put(p_org, p_schedule, p_rates, p_send)`: `on conflict (schedule_id, permit_id) do nothing`; revoke
  from EVERY role including service_role (only the definer wrappers reach it — the database, not a test, says who writes rates).
- **Terms freeze — a trigger on `bill_price_mode`. GO (Low).** `BEFORE UPDATE OF bill_price_mode`: refuse when
  `OLD.allocation_id IS NOT NULL` and the mode changes. The late-bill wrapper therefore sets the mode BEFORE calling the inner
  function (the row is unbilled then) and puts it back if the inner refuses (a refusal returns, it does not raise).
- **Same-club trigger on the rates table (Low).** `club_schedule_bill_rates_check`: the schedule's and (when set) the permit's
  `org_id` equal the row's — the `org_time_blocks_check` pattern; a SECURITY DEFINER writer is exactly where a cross-club id
  would slip through.
- **Constraints and indexes (Low).** Named CHECK `club_schedule_bill_rates_scale_check (scale > 0)` matching `bill_scale`'s;
  `permit_name` not null. UNIQUE `(schedule_id, permit_id)` serves the schedule lookup; `(org_id)`; partial `(permit_id) WHERE
  permit_id IS NOT NULL` and partial `(first_billed_send_id) WHERE first_billed_send_id IS NOT NULL` (both FKs SET NULL on
  delete). RLS on, no policies; `grant select, insert, update, delete … to service_role` (Finding #43's gate).
**Tables affected:** club_schedules, club_schedule_bill_rates (new)
**Recommendation:** Build 489 as above, with its SQL fixture (both modes write the rows; a refused inner writes none; the freeze
trigger; the backfill's legacy rows), the dictionary and snapshots. Prod step in `MANUAL_PROD_STEPS.json`: count billed schedules
without rows before, re-run the backfill after.
**Status:** Addressed on DEV 2026-11-15 (489 applied; backfill 2 schedules / 2 rows; `tests/sql/bill-rates-fixture.sql` 6/6). Prod: pending, in `MANUAL_PROD_STEPS.json`.

---

### [2026-11-14] — Finding #50: A schedule on several permits — three migrations reviewed together (pre-apply; only the first applied in Session A)
**Severity:** None blocking; Medium ×1 (mig 2's venue FK), Low ×3
**Finding:** A pre-apply /dba pass on the project's three migrations (plan `CLUB_SCHEDULE_SEVERAL_PERMITS_PLAN.md`), shapes decided together so B and C don't reopen A. Dev census 2026-11-14: 10 schedules, 5 started from a permit, 15 schedule-owned blocks, every one of those 5 schedules' blocks matches its permit's venue and facilities (0 left NULL by the backfill), 0 billed from another permit. Prod is counted at its apply (the step runs the count first).
- **Mig 1 (A) — `org_time_blocks.from_permit_id`. GO, with changes.** FK `org_permits(id)` **ON DELETE SET NULL** (kept, not NO ACTION: `scripts/seed-club-fixture.mjs` deletes permits directly while old schedules point at them, and the two existing links are SET NULL; the app's delete guard is the rule, `schedulesHandingOut` widened to the rows). Named CHECK `org_time_blocks_from_permit_on_schedule` (`from_permit_id is null or schedule_id is not null`). `org_time_blocks_check()` gains the same-club check for it. Index: a **full** `org_time_blocks_from_permit_idx (from_permit_id)` or one partial on exactly `from_permit_id IS NOT NULL` (the index gate only accepts that predicate); partial chosen. Backfill: the schedule block's facilities (empty = every facility at the venue) must be a subset of the UNION of the started-from permit's blocks' facilities at that venue (empty = every facility) — a union, not one block, since a permit often splits a park across rows; RAISE NOTICE the count left NULL. `club_schedule_save` re-made from 392 with ONE change (block `permitId`: insert writes it; update writes it only when the key is present, so an older client's regenerate keeps it).
- **Retiring `started_from_permit_id` (Low):** not before Session C ships, because until then a row with no permit prices from `bill_permit_id ?? started_from_permit_id`. Retire in its own migration after C and E are on prod, which FIRST copies `started_from_permit_id` into `bill_permit_id` on any schedule that still has a NULL-permit block and no `bill_permit_id`, so no price moves, then drops the column. The guard test from Session A proves no reader needs it.
- **Mig 2 (B) — dates off by venue. Join table, not `uuid[]`.** `org_time_date_off_venues (date_off_id → org_time_dates_off ON DELETE CASCADE, org_venue_id → org_venues, org_id → organizations ON DELETE CASCADE, PK (date_off_id, org_venue_id))`; an array of FKs has no integrity and is exactly what the normalization rule names. Delete-and-reinsert saves are fine (the cascade clears the set). **(Medium) the venue FK must be NO ACTION, not CASCADE:** "no rows = All venues" means a cascade that removed a date off's last venue would silently widen it to every park. NO ACTION matches mig 322's venue floor (checked at the statement's end, so an org delete still cascades). Venue delete words gain "a date off names it". Indexes: `(org_venue_id)` (the FK and the delete check) and `(org_id)` (the gate). A same-club trigger like `org_time_dates_off_check`. RLS on, no policies, `grant … to service_role`. The UNIQUE per (owner, day) stays; two permits' same day merge into one row with the venue union (first non-empty note).
- **Mig 3 (C) — the bill's rates. GO, with changes.** `club_schedules.bill_price_mode` as proposed (named CHECK `club_schedules_bill_price_mode_check`). **`bill_scale` STAYS** (Low): sent bills and every correction read it, and terms never change; its meaning becomes "the one rate, and the rate for a row with no permit". So **`club_schedule_bill_rates` holds per-permit rows only**: `permit_id` NOT NULL at write, no NULL "one rate" row (that is `bill_scale`), which removes the NULL-collision question. FK `permit_id → org_permits ON DELETE SET NULL` plus **`permit_name text NOT NULL`** kept at write, so a deleted permit's rate and name outlive it (the read-only view can still name it; the fixture can still delete permits). UNIQUE `(schedule_id, permit_id)` (nulls distinct, so two deleted permits' rows don't collide). `first_billed_send_id uuid null → club_schedule_sends(id) ON DELETE SET NULL` records P9 B's "stored at the send that first bills it" (null = at the bill's making). PK `id`; indexes `(org_id)`, `(schedule_id)` led by the unique, `(permit_id)` (FK). Written only by the SECURITY DEFINER bill functions (Finalize, `club_schedule_bill_late`, the changes step); service role only.
**Tables affected:** org_time_blocks, club_schedules, org_time_dates_off, org_time_date_off_venues (new), club_schedule_bill_rates (new)
**Recommendation:** Apply mig 1 as above in Session A; build 2 and 3 to these shapes in B and C. Prod order: 1 before the Session A code (the save sends `permitId` per block; the readers select `from_permit_id`); 2 before B's code; 3 before C's code; the retire migration last, after C and E are on prod.
**Status:** Open (mig 1 applied to prod 2026-11-15; mig 2 reviewed 2026-11-15, see the Stage 3 note below; 3 and the retire to come)

**Mig 2 (B) — pre-prod /dba review, 2026-11-15: GO, one amendment (owner said yes).** Shape matches the decision above exactly (join table, venue FK NO ACTION, indexes, RLS on with no policies, service-role grants only; verified live on dev: `confdeltype` 'c'/'c'/'a', 0 policies, `authenticated` has no table or function privilege). `club_schedule_save` diffed against 487's: ONLY the three declared variables and the datesOff block differ (nothing else drifted). Checked on dev: an org delete with a named park still cascades (NO ACTION is checked at statement end); both fixtures green (`date-off-venues-fixture` 5/5, `several-permits-fixture` 5/5). **Amended in place (not on prod):** the same-club trigger now also refuses a park row on a PERMIT's date off (`only a schedule's date off names parks`), because the permit readers never read this table and such a row would be silently read as All venues (invariant 4 at the floor, not just in the guard test); fixture check 5 proves it. **Left, Low, accepted:** a malformed park id in `venueIds` fails as the generic 500 (the route validates ids first); the whole function is re-created, so prod's `club_schedule_save` must still be 487's when 488 runs (added to the step's pre-check). **Prod order:** 488 before the Session B code (readers embed the table), after 487 (on prod 2026-11-15).

---

### [2026-11-06] — Finding #49: Migration 450 review (pre-apply) — the start records when it was corrected, a re-saved start holds its books (Bank balance check BC3b /review)
**Severity:** None blocking; Low ×2
**Finding:** A pre-apply /dba pass on 450 (`bank_checks.corrected_at` / `corrected_by` with a named shape CHECK `bank_checks_corrected_shape` and a partial `corrected_by` index; `bank_start_waiting` re-made so its one UPDATE stamps who and when; `bank_check_save` re-made so a START re-save's compare-and-swap also compares `p_start_books`). Both bodies diffed against 449: each differs by exactly the stated change, identical signatures (no new overload), grants re-stated, `search_path` set, no SECURITY DEFINER, the account-first lock order unchanged, every refusal before its write. Every existing row (NULL/NULL) satisfies the CHECK, and it survives the FK's SET NULL. A first start (NULL/NULL/NULL) passes `IS DISTINCT FROM`; the route sends the live start's id and books for both kinds. A re-saved start is a new row with `corrected_at` NULL, which the read covers through `createdAt`. Why it exists: BC3b's `/review` found "Take it off" (a hard delete, #48 item 2) left nothing for "Books now say" to name the start's reason by, and a start re-save compared only the id, so a correction in between was replaced unseen.
**Tables affected:** bank_checks
**Recommendation:** Apply as written. (1, Low) a start corrected on dev under 449 has no `corrected_at`: accepted (dev only; the walk's corrections were all removed; prod takes 449 + 450 together). (2, Low) `corrected_by`'s index alone is enough on a tiny table. Housekeeping: MANUAL_PROD_STEPS 450 entry after 449 in the same promote, and the dictionary's `bank_checks.corrected_*` entries, gotchas 2 and 6 and the two function entries.
**Status:** Addressed (housekeeping done with the dev apply 2026-11-06); Accepted Risk (1, 2)

---

### [2026-11-06] — Finding #48: Migration 449 review (pre-apply) — the starting statement can be corrected, a save holds its start (Bank balance check BC3b)
**Severity:** Medium (fixed before apply); Low ×2 accepted; Advisory
**Finding:** A pre-apply /dba pass on 449 (`bank_check_waiting.added_by/added_at` + a named shape check and a partial `added_by` index; `bank_check_save` re-made with `p_start` / `p_start_books`, a compare-and-swap on the live start, the BC2 review finding; new `bank_start_waiting`: attach one line to the live start or take one off and set the start's `books_cents`). The CAS is sufficient on its own (a start's books are linear in its items, so id + books equal means the route's figure is right), but (1, Medium) the start's books are the ONE figure any bank step re-writes and a wrong one skews every later check for good: the step now re-checks `p_books_after = p_books_before ± the item` (out −, in +; reversed on remove), refusing `bad_figures`, and every refusal comes BEFORE the write it guards (the draft's remove branch deleted first — a plain RETURN would have committed the delete). Checked sound: one account lock, never a book or the club row (no new deadlock path against `bank_book_move`'s accounts → book); the start-kind order (`start_exists` before the CAS `changed`, which also stops two first starts replacing each other); team accounts refuse a `p_start`; the shape check survives the FK's SET NULL; grants, search_path, no SECURITY DEFINER, no write outside bank tables.
**Tables affected:** bank_check_waiting, bank_checks
**Recommendation:** Accepted: (2, Low) removing a start's item is a hard delete — who removed it is not kept (the start's books return to what they were; a soft remove would need the `(check_id, line_key)` unique made partial); (3, Low) the 447 signature of `bank_check_save` is dropped, so dev saves fail between the apply and the BC3b code, and prod must take 447 + 449 with that code in one promote (MANUAL_PROD_STEPS entry, ordered after 447). Advisory: a malformed `p_add` amount is a raw cast error (447's accepted pattern: the route builds the item from its own read); the BC1 server guard must learn the second bank migration, `bank_start_waiting`, and the sign pin beside `startBooks`.
**Status:** Addressed (1 fixed in the file before the dev apply 2026-11-06); Accepted Risk (2, 3)

---

### [2026-11-05] — Finding #47: Migration 447 review (pre-apply) — the bank check becomes a balance (Bank balance check BC1)
**Severity:** High (fixed before apply); Medium ×2 (fixed); Low/Advisory accepted below
**Finding:** A pre-apply /dba pass on 447 (the tick-off taken apart: six tables dropped, `bank_checks` reshaped with `kind` / `books_cents` / `on_its_way_cents` / `cash_not_deposited_cents` / `book_ids` / soft delete, new `bank_check_waiting`, `bank_accounts.opening_*` dropped, new `bank_check_save` / `bank_check_delete` / `bank_books_through`). Fixed before the dev apply: (1, High) `bank_books_through`'s two CTEs were each referenced once, so Postgres 12+ would inline them into the per-date lookup and re-run the window over every posted line once per asked date; both are `MATERIALIZED`. (2, Medium) R2b's routes are on master, so prod can gain tick-era rows before the apply and the file deletes a tick-era statement; the MANUAL_PROD_STEPS entry carries a PRE-CHECK (count must be 0, else read first). (3, Medium) the only `bank_account_id` index had become partial (live rows), so the FK cascade and a history read had no cover; `bank_checks_account_idx (bank_account_id, statement_end_date)` added. (4, Low) a keyless or doubled waiting item surfaced as a raw 23502 / 23505; the key is validated in the step (`bad_item`), and the route reads `bank_check_waiting_once` as `bad_item`. Checked sound: the drop-by-signature list against live pg_proc on both projects; one end shape with or without 440/442; lock order (account-add advisory lock → accounts in id order → book; save/delete take one account and never a ledger); the `book_ids` race check under the account lock; the partial uniques; `club_book_totals`' type rule; grants/RLS; no write to `accounting_entries`.
**Tables affected:** bank_checks, bank_check_waiting, bank_accounts
**Recommendation:** Accepted risks: auto-named inline CHECKs on `bank_check_waiting` (436's pattern); `bank_check_waiting` reaches `org_id` in two hops (service role only, no policies, every read scoped by account; an `org_id` would have to join the team move for no gain); `book_ids uuid[]` without FK integrity (a snapshot read whole; a deleted book's lines leave "Books now say", which is true). Advisory: "which ledger is a club book" has three homes (`bank_club_account_of_book` IS DISTINCT FROM 'team'; `bank_check_save` and the conversion IN ('org','tournament','league_season'); TS `CLUB_OWNED_BOOK_KINDS`) and the club day two (SQL 'America/Toronto', TS `ORG_TIME_ZONE`): pin both in the BC1 server guard.
**Status:** Addressed (1–4 fixed in the file before the dev apply 2026-11-05; proved by .probe/bank-bc1/functions.sql, rolled back, BANK_BC1_SQL_PASSED); Accepted Risk (the rest)

---

### [2026-10-27] — Finding #46: Migrations 390–391 review — a card dispute is its own record, an overpaid team is flagged, every Stripe fee is the club's (Club Tier 12d-1 Part 1)
**Severity:** Medium (accepted risks below); the Critical/High findings were fixed before commit or in 391
**Finding:** An independent /dba pass (pre-apply) and a four-lens /review (on c938e871a) found, and 390/391 fixed: a card's dispute id refused by mig 382's bank-only check; a label the team writer silently rewrites; a dispute-vs-refund deadlock (the dispute now takes the writers' lock order) and a dispute-vs-landing deadlock on a club whose book is off (the tournament row is now held `FOR NO KEY UPDATE`, which a payment row's foreign key never waits on — also in `online_payment_reverse` and `online_payment_team_refund_book`); a NULL-passing CHECK (`platform_stripe_fees_billed_on_chk` rewritten NULL-safe); stale reads reopening or regressing a decided dispute; refunding an overpayment lowering the team's entry instead of clearing the extra (a part refund now returns what was paid past the entry first); and a won-after-lost dispute leaving the payment permanently "reversed" (it is now restored, with a "Dispute won" line beside the "Dispute lost" one; `online_payments_reversed_sticky` lifts only under `flhq.dispute_won`).
**Tables affected:** online_payments, online_payment_disputes, platform_stripe_fees (renamed from platform_debit_fees), platform_fee_invoices, tournament_team_payments, tournament_team_entry_adjustments
**Recommendation (accepted risks, "extremely rare" per Stripe):** a lost card dispute books what is STILL received from the payment, as 12c's reversal does — a payment already refunded, a family-paid processing fee and a dispute for only part of a payment are not booked past it (the dispute row keeps Stripe's own amount); a loss after a win-after-loss, or a second dispute lost on a payment already reversed, books nothing more. Pre-existing and out of scope: other 12c writers (`online_payment_refund_land`) still take the tournament row `FOR UPDATE` while a book-off landing can hold the team.
**Status:** Accepted Risk

### [2026-09-29] — Finding #45: Migration 313 review — a coach's own team moves into a club whole (`move_team_into_club`, replaces 067)
**Severity:** Low (approved; three pre-release prod reads owed, none blocking the build)
**Finding:** Reviewed pre-prod, after the dev apply, against the live dev catalog (read-only `.probe/tm-dba-checks.sql`) and the rolled-back dev rehearsals (`.probe/tm-rehearse*.sql`: two real workspaces moved whole, 23 and 39 tables each; wrong side refused; idempotent; cap refused under the lock; slug clash → `-2`).
- **Approved — correctness.** One transaction; the second side's yes is recorded INSIDE it (no "both approved, nothing moved" state can exist). The org-scoped move is sound only for a one-team org, and the function guards that (`team_move_workspace_holds_other_teams`). Every moved table has `org_id` indexed. Every unique index on a moved table that carries `org_id` without `team_id` is handled by name: the team ledger (conflict check; the coach org's general ledger stays), `family_consents` / `family_email_optouts` (moved only where the club holds none), `rep_teams (org_id, slug)` (suffix loop), `budget_items_unique_default_name` (`org_id IS NULL` — never moved). No composite FK carries `org_id`.
- **Approved — locking.** Link → workspace → team → coach org → club, all `FOR UPDATE`. Two moves into one club serialize on the club's `organizations` row (the team-place count is taken under it); a coach org is never a club, so no lock cycle. Two links racing for the SAME workspace serialize on the workspace row; the second reads `org_owned` and refuses.
- **Approved — security.** SECURITY DEFINER owned by `postgres`, `search_path` pinned, every relation schema-qualified (scanned), EXECUTE `postgres` + `service_role` only (revoked from public/anon/authenticated, Finding #43's pattern). 067's function is dropped in the same transaction (its only caller, the operator route, is removed with it).
- **Low — the guardian-cap trigger fires on the move.** `family_links_guardian_cap` (BEFORE UPDATE, mig 217) re-counts live guardians per player on every `family_links` update; a legacy player holding more than two live guardian links (pre-217 data) would abort the move with `guardian_cap_reached` (reported to the approver as "the move couldn't finish"). **Recommendation:** before the release, read prod for players with >2 live guardian links (expect 0).
- **Low — the library re-own can collide.** A coach org holding an org-level (`team_id` NULL) budget item or payee AND a same-named team one would hit `budget_items_unique_scope_side_name` / `idx_org_payees_team_name` when the former is re-owned to the team → the move aborts, atomically — **and since /review it refuses in words, naming the kind** (`team_move_library_name_clash: <table>` → "The team has two tags with the same name. Rename one…"; rehearsed on dev, rolled back). Dev holds zero `team_id`-NULL rows in any workspace org. **Recommendation:** the same prod read, for `team_id IS NULL` rows in team-workspace orgs across the seven library tables (expect 0).
- **Advisory — the families attach runs club-wide.** `families_attach_people(club)` inside the move locks the club's still-unattached roster/tryout/link rows and refreshes its people's names — fine at the Club bands' ≤30 teams. If clubs grow past that, scope the attach to the moved team's rows.
- **Advisory — words that carry the old address.** Free text (announcement bodies, delivered bells) and the team's public/tryout addresses under the coach org's slug are not rewritten; they dead-end after a move. A product item (public-face redirect, Stage 4), not schema.
**Tables affected:** `team_org_links`, `team_workspaces`, `organizations`, `organization_members`, `rep_team_staff_memberships`, `chat_rooms`, `family_links`, `family_consents`, `family_email_optouts`, every table in `c_moves`.
- **Added after /review (2026-09-29):** (a) `team_org_links_one_open_request` — a partial unique index, one `ownership_pending` row per team: the app's "one open request" check was an unlocked read, so two clubs asking at once could both open one, and two approvals of the same team then deadlocked (link → workspace vs workspace → the other link). ⚠ Its CREATE fails if a team already holds two open requests — a THIRD prod read (expected 0; the old routine allowed one active link per team). (b) the coach org's audit row carries `previousStripeSubscriptionId`, so a process dying between commit and the Stripe cancel leaves a durable record of what to cancel.
**Recommendation:** Apply 313 to prod before the promote that ships the club's page (recorded `pending` in `MANUAL_PROD_STEPS.json`); run the three prod reads above first. The coverage gate (`tests/unit/team-move-coverage.test.ts`) is the standing control for the table list.
**Status:** Addressed — the three prod reads RUN 2026-09-29 (owner go), all 0: players over the guardian cap 0, `team_id`-NULL library rows in coach orgs 0, teams with two open requests 0. Prod holds ONE coach workspace (independent, one team) with an OPEN tournament of its own, and no link rows at all. The migration is approved; it stays prod-owed until the release (`MANUAL_PROD_STEPS.json` `pending`).

---

### [2026-09-28] — Finding #44: Prod's public key reads every club's registrations — identity-blind policies × prod's blanket Data API grants; dev and prod differ in GRANTS, not policies
**Severity:** High (cross-tenant PII readable with a key shipped to every browser; cross-tenant WRITE on `pools`; unmetered anonymous INSERT on `teams`) — mitigated only by being pre-customer.
**Finding:** Read live, read-only, 2026-09-28 (probe scripts `.probe/dba-*.mjs`, `.probe/rt-*.mjs`). Surfaced by the stack-health "Live-update errors" amber on dev.
- **Policies are identical on both envs** (305 of 306; the one extra is prod-only, below). The difference is **grants**: prod `anon` + `authenticated` hold `arwdDxtm` on 181 of 184 public tables (the legacy default); dev holds SELECT for `authenticated` on 12 tables and for `anon` on 5, all from explicit migration grants. So **a policy is only a door on prod** — which is why dev "structurally cannot reproduce" this class ([[reference_supabase_rls_grants]], migs 212/223).
- **16 identity-blind policies** (`USING (true)` / `auth.role()`) exist on both envs; on prod every one is live. The ones that matter, all readable with the publishable key via PostgREST (and via realtime where published):
  - `teams_anon_read` (`USING true`, mig 009): every org's registrations — `email`, `coach_email`, `coach` (even where `tournaments.coach_names_show_on_public` is off), `payment_status`, `deposit_paid`, `total_paid`, `admin_notes`, `check_in_notes`. 53 rows, 35 with an email. `teams` is in prod's `supabase_realtime` publication (NOT dev's), so an unfiltered anon subscription live-streams new registrations across all orgs.
  - `games_anon_read` (`USING true`): `score_submitted_by_email` (set on **all 53** prod games), `score_submitted_by_user_id`, admin `notes`; drafts of unpublished schedules.
  - `tournaments_anon_read`: `contact_email` even when `contact_show_on_public` is off; `chat_reminder_last_sent_by`; `settings`. `announcements_anon_read`: `sent_by_email`, `email_failed_addresses` (family addresses; 0 rows today), soft-deleted rows. `age_groups_anon_read` (divisions: fees, `contact_member_id`), `diamonds_anon_read`, `archives_anon_read` + `anon_read_archives` (duplicate pair; `final_snapshot`, `sealed_by`).
- **Writes:** `teams_anon_insert` (`WITH CHECK true`) — anyone can insert a registration into any tournament, bypassing capacity, waitlist, fees and the `public_hidden_pages` gate (the known-open cleanup item T5). **`"Allow all for authenticated users on pools"`** (`ALL`, `USING (auth.role() = 'authenticated')`) is **prod-only** and survived mig 199 because it is not spelled `USING (true)` — any signed-in account (any family, any coach, any org) can insert/update/delete any club's pools. The member-keyed write policies on `teams`/`games` (`can_access_tournament` — true for **any** org member without tournament assignments) let a club coach rewrite scores, payment status or registrations directly, around the scoring service's approval flow — the mig-212 shape.
- **Nothing in the product uses the public path.** (1) Code: every read/write of these tables goes through `supabaseAdmin` — public pages pass `{ admin: true }`, registration inserts with the service role; the session-client writers left in `lib/db.ts` (`saveTournament`, `initializeDivisions`, `saveDivision`, `deleteTeam`, `saveGame`) have **no callers**. (2) Dev has run without these grants for months. (3) **Prod edge logs 2026-09-21..27: every one of 1,928 PostgREST calls to the 11 tournament/notification tables used the secret key from the server; zero publishable-key or browser calls.** The only genuine browser readers are **realtime**: `LogicSyncBracket` (public pages, `anon`, `games` UPDATE), the scorekeeper board and the admin rail (`LiveLogicProvider`, `LiveEventLog`: `games` UPDATE + `teams` INSERT, reading only `id`/`status`/scores/team ids and a new team's `name`), and the notification bell (`notifications` INSERT by `user_id`, own-rows policy — correct).
- `realtime.subscription_check_filters()` and `realtime.apply_rls()` both honour **column** privileges (`has_column_privilege`), so a column grant is enough both to keep the feeds working and to keep private columns out of their payloads. It is also why dev logs 2–4k `invalid column for filter` errors a day: the error means "this role may not read that column", not "the column is missing".
**Tables affected:** teams, games, pools, tournaments, divisions, announcements, diamonds, tournament_archives, notifications (grant only); Stage 2: every public table.
**Recommendation:** Two stages. Plan of record: `docs/projects/active/PROD_DATA_API_EXPOSURE_PLAN.md`.
- **Stage 1 — one migration, both envs, no code dependency.** `revoke all … from anon, authenticated` on the eight tournament tables. Then grant back only what the browser reads: `teams` → `select (id, tournament_id, name)` to `authenticated` under a new member-scoped read policy (the admin rail's new-registration line). `games` → `select` on 27 of 30 columns (every column except `score_submitted_by_email`, `score_submitted_by_user_id`, `notes`) to `anon, authenticated` (the public bracket and the scorekeeper). `notifications` → `select` to `authenticated` (a no-op on prod; turns the bell on for dev). Drop `teams_anon_read`, `teams_anon_insert` (**closes T5**), the `teams`/`games` member write policies and the prod-only `pools` ALL policy. Add `teams` to dev's publication so the envs match. **After it, dev and prod hold identical grants on these tables — dev becomes a faithful security replica for them.**
- **Stage 2 — converge prod's grants on dev's for every remaining table** (policies already match, so this retires the whole class, including any mig-212-shaped policy nobody has found). Evidence gate before applying: 14 days of prod edge logs, no publishable-key call to a table the dev ACL does not grant.
- `games.score_submitted_by_email` **belongs in Stage 1**: it is the same `games` grant surgery; splitting it would touch the same table's ACL twice.
- **Guard recommendations (watched automation; build only on the owner's explicit ask):** the snapshot/drift tooling compares neither grants nor policy bodies — the second time that blindness has hidden a prod-only security door (see mig 199). A migration guard should reject new identity-blind INSERT/UPDATE/DELETE/ALL policies.
- Advisory (owner's call, not in Stage 1): scope `games_anon_read` to published schedules.
**Status:** Stage 1 **Addressed**: migration 310 was applied to dev and prod on 2026-09-28 (owner go: "go ahead with stage 1"). The admin rail's name-only line was kept (the recommended default).
- **Dev verification: 25/25 end to end** (`.probe/dba-310-verify.mjs dev --writes`), with real realtime payloads for a visitor, an org admin and another club's user:
  - the public bracket receives game updates with 27 fields, and the email and notes are withheld;
  - the admin rail receives "new team registered" carrying only `id, name, tournament_id`;
  - another club's user receives nothing;
  - the bell ticks.
- **Prod verification: 14/14 read-only.**
  - **Before 310:** the publishable key read all eight tables, a team insert reached the NOT NULL check, and a pools PATCH returned 204.
  - **After 310:** every read and write is 42501, public game fields return 200, and the bracket feed subscribes.
- **Dev and prod now match:** identical grants on the nine tables, and identical policies (299 = 299).
- **`/review` found two 310 regressions, both latent on prod (0 archives there) and fixed in code:** the public archive page read through the anon client, and the admin Archives list read through the browser session. It also found a pre-existing dead realtime binding on `announcements` that killed the dashboard Recent Activity channel; it is removed. The plan (Status) has the detail.
- **Stage 2 (migration 311):** applied to dev, then to prod on the owner's explicit go ("apply stage 2 to prod"), both 2026-09-28.
  - **What it does on prod:** anon/authenticated privileges on every public table become identical to dev's (a 15-table browser keep-list), and prod's default privileges match dev's.
  - **Also, on both envs:** EXECUTE on five server-only functions is taken from the public key (tryout acceptance + dues, slot claim, ownership transfer, accounting transfer, error recorder).
  - **Storage:** the four prod-only `"Allow public …"` policies, which let anyone write or delete `resources` bucket files, are dropped.
  - **Prod verification: 11/11** (`.probe/dba-311-verify.mjs prod --after`), and the Stage 1 probe still passes 14/14.
  - **Dev and prod are now identical** on:
    - anon/authenticated privileges for all 184 public tables;
    - postgres's default privileges;
    - storage policies (3 = 3);
    - public policies (299 = 299);
    - function EXECUTE (28 = 28).
  - **The class is closed:** dev is a faithful security replica of prod again. Follow-ups are listed in the plan §4 (the proxy's refused early-bounce read, and bucket-wide resource delete by any signed-in account).

**Status (both stages):** **Addressed 2026-09-28** — 310 (`69e13025`) and 311, applied to dev + prod.

---

### [2026-09-24] — Finding #43: Supabase stops auto-granting Data API access to new `public` tables on 2026-10-30 — every new table must grant service_role itself
**Severity:** High (prod-only failure mode, invisible to every existing gate)
**Finding:** From 2026-10-30 Supabase runs, once, on every existing project: `alter default privileges for role postgres in schema public revoke select, insert, update, delete on tables from anon, authenticated, service_role` (+ sequences). Existing tables keep their grants; a table created after the date has none, and the Data API answers `permission denied` however correct its RLS is. We are fully in scope: every client (`supabaseAdmin`, server session, browser) goes through the Data API, and every migration runs as `postgres` via the Management API (all 184 public tables are owned by `postgres`). Read live on dev 2026-09-24: `postgres`'s table default ACL already withholds DML from anon/authenticated (mig 309's `rep_team_call_up_appearances` has no SELECT for either), and service_role still receives it **only because migration 025 re-granted it through the same default-privileges entry the revoke names — so 025 does not survive the date.** Not affected: functions (not in the revoke; our migrations already grant EXECUTE explicitly), sequences (no serial/identity columns), views (none). **The failure is prod-only:** a table migration applied to dev before 10-30 and prod after works in every test and fails for the server's own admin client on prod; the drift gate compares tables/columns, not grants, so it stays green. Upside: new prod tables stop inheriting prod's broad anon/authenticated SELECT (the posture behind the mig 212 and mig 223 near-misses), so dev and prod finally agree for new tables — existing prod tables keep the broad grant.
**Tables affected:** every `public` table created from migration 310 onward; none existing.
**Recommendation:** Every migration that creates a `public` table carries `grant select, insert, update, delete on public.<t> to service_role;` in the same file; anon/authenticated only when the browser genuinely reads the table (unchanged posture). Do NOT restore the auto-grant for anon/authenticated. Build-enforced by `tests/unit/migration-table-grants-guard.test.ts` (watermark 309; history is not edited; an exemption needs a `no-service-role-grant: <table> — <reason>` comment). Prod's live default ACL was NOT read on 2026-09-24 (the read was not authorized) — confirm it with a read-only `pg_default_acl` query when convenient; the rule holds either way.
**Status:** Addressed (guard built 2026-09-24).

---

### [2026-09-15] — Finding #42: Migration 298 — attempts are planned on the session, per test (the shape decided)
**Severity:** Advisory (accepted shape)
**Finding:** Re-evaluation stage 2 (owner ruling C1, 2026-09-15) moves the attempt count from the definition (`rep_team_measurable_types.attempts_per_session`) onto the session, per test. Three shapes were weighed: (a) a nullable `scope_attempts jsonb` map `{"<metric uuid>": 1..5}` beside `scope_metric_ids` / `scope_player_ids`; (b) folding the three scope columns into one jsonb; (c) a join table `rep_evaluation_session_metrics(session_id, metric_id, attempts)`. **(a) chosen.** Finding #41 item 3's reasoning carries: a scope is a snapshot of intent read only by its own session and never queried by member — "which sessions planned the sprint twice" is not a question the product asks, and the one read that needs the count (the pre-fill at Start session: the newest session's count for that test) is the sessions list read the hub already makes. (b) would rewrite two columns that have been on prod since 2026-09-13 and every reader, seed and check that names them, for no query gain. (c) is the normalized shape and is the answer the day the count is queried by member — not today. Constraints: `…_scope_attempts_object_check` (an object or NULL) and `…_scope_attempts_needs_scope_check` (NULL whenever the scope is NULL — extends 295's whole-or-neither). Keys ⊆ scope and values 1..5 are the route's proof (a CHECK over jsonb values needs a function); **added to the #37 orphan-check list with the id lists**. No index (never filtered on), no RLS change, no backfill — a pre-count session claims nothing, which is what the product wants it to say. `attempts_per_session` STAYS (no DROP — the column is read as the pre-fill's last resort and a DROP is a separate, order-critical prod step this stage does not need); the dictionary marks it "do not build on it".
**Tables affected:** rep_team_evaluation_sessions (one column, two CHECKs); rep_team_measurable_types (meaning of `attempts_per_session` demoted, no DDL)
**Recommendation:** Applied to dev 2026-09-15; snapshots refreshed; dictionary updated (gotcha 6, the field, and the `event_id` re-stamp rule rewritten for C10). PROD-OWED, order-critical after 297 — apply before the stage-2 code promotes. Revisit (c) only if a member-query on the count is ever asked for.
**Status:** Accepted Risk (shape ruled); the prod application is tracked in the Owner QA Ledger §189.

---

### [2026-09-13] — Finding #41: Migration 295 review (pre-apply) — every attempt, a session's scope, observations, goal reviews, corrections
**Severity:** Medium (two fixes before apply) · Advisory (four accepted shapes)
**Finding:** Development lifecycle Phase 2 adds `attempt_no` + `corrected_from/_at/_by` to `rep_player_measurables` (the partial unique becomes per attempt), `scope_metric_ids`/`scope_player_ids` on `rep_team_evaluation_sessions`, three new tables (session not-assessed, player observations, append-only goal reviews), `success`/`review_on`/`origin` on goals, and RLS copying mig 292's predicate. Reviewed against the dev snapshot. Multi-tenant scoping (`org_id` + `team_id` on every new table, both indexed), naming, explicit constraint names, IF NOT EXISTS guards, NOT NULL-with-default on existing rows, CHECKed status/kind/origin vocabularies and RLS-with-every-table are all in order. Two defects and four judgement calls:
1. **Identifier truncation (Medium, fix before apply).** Postgres silently truncates identifiers — policy names included — to 63 bytes. `development writers can insert rep_team_evaluation_session_not_assessed` (71), `…delete rep_team_evaluation_session_not_assessed` (71) and `development writers can insert rep_player_development_goal_reviews` (66) would be stored truncated; the migration's own verify query and the MANUAL_PROD_STEPS register would then never match the stored names. Rename the two tables shorter — `rep_evaluation_not_assessed` (27) and `rep_development_goal_reviews` (28) — so every derived name stays under the limit (the longest policy becomes 59). Same trap as 292's naming discipline, one level down.
2. **Cross-team attachment on the new tables' player and metric FKs (Medium, fix before apply).** `player_id` and `measurable_type_id` are single-column FKs on all three new tables, so a development writer on team A could (through PostgREST) file a not-assessed row, an observation or a review under team A naming team B's roster row or definition — the exact hole migs 190/191 closed with composite `(x_id, team_id)` FKs (Finding #31). Never surfaces to team B (reads are team-scoped), but it is a row about another team's child stored under the wrong team. `rep_roster_players_id_team_uniq (id, team_id)` already exists — use it. Add `rep_team_measurable_types_id_team_kind_uniq (id, team_id, kind)` and point the observation FK at it as `(measurable_type_id, team_id, metric_kind)` (one FK enforces both "this team's" and "a skill"), and `(id, team_id)` for the not-assessed table. `rep_player_measurables` keeps its 2026-07 single-column player/type FKs — pre-existing, out of scope, noted.
3. **Scope as `uuid[]` on the session — ACCEPTED (Advisory).** A scope is a snapshot of intent read only by the session it belongs to, never queried by member ("which sessions named player X" is not a question the product asks); the queryable half — not assessed — IS a table. The standing array rule ("growing into queryable data") does not bite. Conditions: the route proves every id is this team's (a definition on the team; a roster row of the session's season) before storing; the CHECK keeps the two lists whole-or-neither. Added to the Finding #37 orphan-check list.
4. **Composite `(id, kind)` FK instead of a trigger — ACCEPTED, preferred.** Declarative, visible to the parity gate, and it also refuses a later `kind` UPDATE on a referenced definition (ON UPDATE NO ACTION), which a trigger on the child table would not. With item 2 it becomes `(id, team_id, kind)`.
5. **`corrected_from` on the row, no history table — ACCEPTED (Advisory).** Plan §9 asks that a correction preserve the original without two active readings; the row shape does exactly that, keeping the FIRST original and the LAST corrector/time. What it loses is the middle of a chain of three or more corrections — not a record the product reads. A history table is deferred and named on the project's Decisions tab; build it when a correction audit is a feature. The whole-or-none CHECK correctly excludes `corrected_by` (SET NULL on user deletion must not violate it).
6. **Evidence ids as `uuid[]`, deliberately not FKs — ACCEPTED (Advisory).** A cascade from a deleted reading would silently rewrite a past review; a dangling id the screen reports as "no longer on record" is the honest outcome. Added to the #37 orphan-check list with the scope lists.
7. **Read posture (Advisory, unchanged).** Observations get mig 189's two SELECT policies (org members + assigned coaches) — the same posture as goals, which the app gates on Internal notes at the route. RLS is not the coach portal's enforcement layer (every route runs service-role); this is consistent, not new, and is why the app compound (grant AND notes) stays in the route rather than the policy — 292's reasoning.
8. **Schema-invisible parts for MANUAL_PROD_STEPS.json:** the TWELVE policies (2 SELECT + INSERT + DELETE on not-assessed; 2 SELECT + INSERT + UPDATE + DELETE on observations; 2 SELECT + INSERT and NOTHING else on goal reviews — append-only is a policy fact) with the `pg_policies` verify query. Everything else — columns, CHECKs, the dropped `rep_player_measurables_session_entry_uniq` and its per-attempt replacement, the three tables and their indexes — is visible to the parity gate. No data step. **ORDER-CRITICAL after 293 + 294** (the composite FK needs `kind`). `updated_at` on observations follows the repo's app-side convention (no trigger) — the update route must set it, as the goals update does.
**Tables affected:** rep_player_measurables, rep_team_evaluation_sessions, rep_player_development_goals, rep_team_measurable_types (one new unique), rep_evaluation_not_assessed (new), rep_player_observations (new), rep_development_goal_reviews (new)
**Recommendation:** Apply once items 1 and 2 are folded into the file (rename the two tables; composite FKs on player and metric for all three new tables; the `(id, team_id, kind)` unique replacing `(id, kind)`). Register the twelve policies. Dictionary + snapshots in the same commit.
**Status:** Open — review issued 2026-09-13, pre-apply; close when the amended file is applied to dev and the register carries the policies.

---

### [2026-09-12] — Finding #40: Migration 292 review — development write policies follow the Development grant (approved), and the `rep_*` coach policies have never been season-scoped
**Severity:** Advisory (the migration) · Medium (the pre-existing gap it walked past)
**Finding:** Migration 292 rewrites the 14 write policies on the five development tables (`rep_team_measurable_types`, `rep_player_measurables`, `rep_player_development_goals`, `rep_team_evaluation_sessions`, `rep_player_continuity_links`) from `coach_role = 'head_coach'` to `coach_role = 'head_coach' OR (capabilities->>'development') = 'true'`, reading `rep_team_coaches.capabilities`. Reviewed against live dev `pg_policies` before application: the 14 names it drops are exactly the 14 that exist (nothing else is on these tables besides the four SELECT pairs, which it leaves alone). The predicate is NULL-safe — a NULL bundle, a missing key or a non-boolean value all read as "not granted", and the `OR` carries the head coach whose bundle is NULL by construction. Reading the PROJECTION (`rep_team_coaches`) rather than the membership truth is correct: it is the row every write route gates on, `syncLiveSeasonProjection` mirrors capabilities onto it on every access change, and migs 189/190/191 read it. No index is needed for the `->>` comparison — it runs over the handful of rows one `user_id` holds.

**What the review found on the way past, and did not change:** every coach write policy in the `rep_*` family (these five included, since mig 071) admits a caller through `team_id IN (SELECT team_id FROM rep_team_coaches WHERE user_id = auth.uid() …)` with **no program-year or season filter**. Since M1 (2026-08-16) a CLOSED season's `rep_team_coaches` row is kept as the immutable record of who coached and "grants nothing" — but the policy cannot tell it from a live row, so a coach removed from a team who once head-coached a finished season still satisfies the predicate for a direct PostgREST write with their own JWT. Dormant today: every coach route runs service-role and gates on `getCoachingAssignmentsForUser`, which filters to draft/active years and (for closed rows) an active membership. Two further pre-existing notes: the subquery filters on `user_id` alone while the only covering index is `(org_id, user_id)` — harmless at this table's size; and the goals' app-layer compound (the grant AND `notes`) is deliberately NOT in the policy, because `notes` is a read grant and folding it into a write policy would make the two layers disagree the moment the app's compound moved.

**Tables affected:** rep_team_measurable_types, rep_player_measurables, rep_player_development_goals, rep_team_evaluation_sessions, rep_player_continuity_links (mig 292); every `rep_*` table whose coach policies read `rep_team_coaches` (the season gap).
**Recommendation:** Apply 292 as written (approved). For the season gap, when the `rep_*` policies are next touched as a family: join `rep_program_years` and require `status IN ('draft','active')` in the coach-write subqueries, or point them at `rep_team_staff_memberships` with `status = 'active'` (the M1 truth) — one migration for the whole family, never one table at a time. Not in scope for the development lifecycle; recorded so it is a decision rather than a surprise.
**Status:** Open (the season gap) · Addressed — mig 292 applied to dev 2026-09-12 (the migration itself)

**Addendum (2026-09-12, mig 294):** the successor step became a SECURITY DEFINER function (`replace_rep_team_measurable_type`) with EXECUTE for `service_role` ONLY — a definer function that takes a team id and checks only that its rows belong to that team cannot know whether the CALLER coaches the team, so granting it to `authenticated` would be an RLS bypass with a team id as the key. ⚠ `merge_rep_team_award_types` (mig 289) grants `authenticated` and has exactly that shape; its route proves ownership app-side, but a direct RPC call from any signed-in user's session would not. Recommend revoking `authenticated` on it in the next migration that touches awards. **Addendum (2026-09-15, mig 300):** `replace_rep_team_measurable_type` is DROPPED — the successor rule itself was removed (the unit is fixed once a result exists; a new unit is a new test). The advisory on `merge_rep_team_award_types` stands on its own. **Status:** Open (Advisory).

---

### [2026-08-17] — Finding #35: Identity is a STRING — guardian/coach identity travels as a normalized email across 30 tables; there is no person entity

**Severity:** High (architectural debt; the single largest one in the schema)
**Finding:** This is the honest answer to "are we only joining by IDs?" — **no, and the exception is people.** Everything *structural* is ID-joined and clean. But a human being has no row anywhere in this schema. Their identity is a lowercased email string, re-matched at read time in every module:
- `family_links.invited_email` ↔ `rep_roster_players.guardian_email` — matched in JS in `lib/family-guardian.ts` (`rosterContact.get(raw.player_id) === raw.invited_email`), not by FK. `claimed_email` exists as a *second* email column precisely because the coach-typed address and the address the guardian actually signed up with diverge.
- `family_consents` upserts on `(org_id, guardian_email, basis, scope, source_id)` — consent, a legal record about a minor's guardian, is keyed by a text address.
- `family_email_optouts(org_id, email)`, `organization_members.invited_email`, `early_access_leads.email_normalized`, `basic_coach_teams.primary_coach_email`, `teams.coach_email`/`email`, `league_registrations.guardian_email`, `rep_tryout_registrations.guardian_email`, `email_sends.recipient_email`. **30 tables carry a text identity column.**
- Consequence today: the same guardian with two children on two teams is two unrelated rows; a guardian who changes their email silently loses their history, their consent record and their opt-out; and "have we ever contacted this person" cannot be answered by a join. Finding #7 (2026-05-23) closed the narrow version of this as Accepted Risk ("`contacts` is tournament-scoped only") — **that finding was scoped too small.** The issue is not that contacts are per-module; it is that identity is not an entity anywhere.
**Tables affected:** `family_links`, `family_consents`, `family_email_optouts`, `rep_roster_players`, `rep_tryout_registrations`, `league_registrations`, `basic_coach_team_players`, `organization_members`, `contacts`, `teams`, `early_access_leads`, `email_sends`, +18 more
**Recommendation:**
- **Do not build a platform-wide `people` table.** Cross-org identity resolution is a privacy hazard (it would let one club's data confirm a guardian exists at another) and a migration far larger than the product currently justifies.
- **Do build `org_people` — org-scoped, additive, non-breaking:** `id`, `org_id` (NOT NULL, FK, indexed), `email_normalized` (NOT NULL), `first_name`, `last_name`, `phone`, timestamps, `UNIQUE (org_id, email_normalized)`. Then add a **nullable** `person_id` FK to the tables above and backfill. Existing email columns stay as the as-typed record; `person_id` becomes the join key. Nothing breaks on day one; each module cuts over when it next gets touched.
- **Sequence it behind the money work.** The trigger to build it is the first feature that must answer "everything about this family across the org" — a guardian portal, a household statement, or CASL-grade consent/audit. Until then this is a documented, deliberate carry.
- **Meanwhile, add the guardrail that costs nothing:** every write path that stores an email must run it through the one existing normalizer (`normalizeGuardianEmail`). Today `early_access_leads` has a dedicated `email_normalized` column while `family_links` normalizes in application code only — two different disciplines for the same job.
**Status:** Open — recommendation issued 2026-08-17. Supersedes and widens Finding #7 (Accepted Risk, 2026-05-23), which addressed only the tournament-scoping of `contacts`.

---

### [2026-08-17] — Finding #33: 154 foreign-key columns have no usable index — 25+ of them are `org_id`, violating this log's own standing rule

**Severity:** Medium (High by rule; Medium by present impact — see the volume note)
**Finding:** Audited all 471 FK constraints on dev (452 on prod) against every index definition in the snapshots, counting a column covered only when it is the **leading** column of a **non-partial** index. Result: **154 FK columns on dev / 143 on prod have no usable index** (audit columns pointing at `auth.users` excluded — those are never joined and are correctly unindexed). Among them:
- **`org_id` on 25+ tables** — `rep_roster_players`, `rep_team_events`, `rep_team_expenses`, `rep_team_money_in`, `rep_dues_payments`, `rep_dues_payouts`, `rep_fundraisers`, `rep_program_years`, `rep_tryout_registrations`, `rep_budget_lines`, `rep_team_announcements`, `game_change_notices`, `notification_preferences`, `family_recap_views`, and more. The mandate at the top of the `/dba` agent says *"Every `org_id` column must be indexed."* It is silently untrue in 25+ places and nothing checks it.
- **The hottest tournament tables:** `games.tournament_id`, `teams.tournament_id`, `teams.division_id`, `teams.pool_id`, `divisions.tournament_id`, `pools.division_id`, `diamonds.tournament_id`, `rules.tournament_id`, `resources.tournament_id`, `announcements.tournament_id`. ⚠ `games` *appears* to have tournament_id coverage but both such indexes are **partial** (`WHERE score_submitted_at IS NOT NULL`, `WHERE generator_locked = true`) and cannot serve `WHERE tournament_id = $1`. A naive audit that ignores the WHERE clause reports these as covered — mine did on the first pass.
- **`team_id` on 18 rep tables** and **`program_year_id` on 14** — the two columns every coach-portal read filters on.
- `rep_dues_credits` has **no index at all beyond its PK** — neither `player_id` nor `program_year_id`, on a table read by every dues screen.
**Volume note (this is why it is Medium, not High):** prod holds **20,857 rows across 162 tables**; the largest business table is `rep_team_event_attendance` at 1,077 rows and the largest tournament table is `games` at 83. Postgres will sequential-scan these faster than it would use an index. **There is no performance problem today and claiming one would be false.** The finding is that the gap is invisible, grows silently with the first real customer, and is cheapest to close now while every table is small enough that index creation is instant and non-blocking.
**Tables affected:** 78 tables (full list reproducible from the snapshots — see the audit method above)
**Recommendation:**
- **One additive migration, three tiers, `CREATE INDEX IF NOT EXISTS` throughout** (not `CONCURRENTLY` — at these row counts a plain create is instantaneous and `CONCURRENTLY` cannot run in a transaction):
  1. **Tenancy** — every unindexed `org_id`. These back RLS `USING` clauses; they are the rule.
  2. **Coach-portal hot path** — `team_id` and `program_year_id` on the rep tables, plus `rep_dues_credits(player_id)` and `rep_dues_credits(program_year_id)`. Prefer composite `(team_id, program_year_id)` where reads always pair them — it covers the `team_id` prefix too, so it is one index rather than two.
  3. **Tournament sub-tables** — plain `tournament_id` on `games`, `teams`, `divisions`, `diamonds`, `rules`, `resources`, `announcements`; plus `teams(division_id)`, `pools(division_id)`.
- **Add a standing gate.** The rule failed because nothing enforced it. Add an `org_id`-index check to `docs/agents/db/validate_db_state.sql` (and ideally a check script in `verify:changed`) that fails when any table with an `org_id` column lacks a leading-column index on it. Without this the next 25 will accumulate exactly the same way.
- Snapshots + `DATA_DICTIONARY` refresh in the same unit of work.
**Status:** **Addressed (dev) 2026-08-17 — migration 249** (`249_every_foreign_key_can_be_followed_backwards.sql`), 139 indexes, tiered as recommended. Dev index count 554 → **693** (exact match to the statement count — no silent skips). Verified live post-apply: **zero** tables now have an `org_id` column without a leading `org_id` index, and a full live FK re-audit leaves only 2 columns uncovered — `rep_tryout_scores.program_year_id` and `rep_tryout_evaluator_sessions.program_year_id`, both trailing columns of the deliberate composite `(team_id, program_year_id)`.
Two exclusions, both intentional and documented in the migration header: `rep_player_continuity_links` (its four side columns are covered by `coalesce()` expression indexes per Finding #31 — plain per-column indexes would be redundant), and the two telemetry buffers `request_metrics_raw` / `request_metrics_rollup` (their `org_id` is a metric label with no FK, never filtered on alone, and they are the hottest write paths in the app).
⚠ **Two audit traps recorded because both produced a wrong answer on a first pass:** (1) a **partial** index only covers a plain equality lookup when its predicate is exactly `<col> IS NOT NULL` — `games` has two indexes led by `tournament_id` but both are otherwise-predicated, so `games.tournament_id` was genuinely unindexed while appearing covered; (2) a verify regex of `\(org_id[,)]` also matches `COALESCE(org_id, …)` buried mid-composite, which let `request_metrics_rollup` pass a draft check with no usable `org_id` index at all. The shipped verify query anchors on `USING btree \(org_id[,)]`.
**ON PROD 2026-08-17** — applied in the migrations 236–250 release (`5ae39f10`). Verified against both live databases the same day: **dev and prod are both at 697 indexes**, and the prod-side `org_id` sweep returns **zero** uncovered tables. Finding #33 is closed on **both** environments; `check:schema-parity` and `check:prod-migration-drift` both green.
**Recurrence gate: BUILT** (2026-08-17, same unit of work) — `scripts/check-index-coverage.mjs` (`npm run check:indexes`), wired into `verify:changed` after the parity gate. Reads the committed snapshots offline (no network, no credentials), enforces the `org_id` rule on **dev only** — prod legitimately lags between a migration and its prod apply, and prod catch-up is already gated by `check-prod-migration-drift` + `check-schema-parity`; gating on prod here would block every commit until the owner runs an apply. Deliberate exemptions live in `scripts/.index-coverage-exceptions.json` and must carry a written reason (today: the two telemetry buffers). Current state: **87/89 org_id columns covered, 2 accepted exceptions.**
**The gate was proven to fail before it was trusted to pass** — run against the prod snapshot it reports 27 uncovered tables and exits 1; against dev it exits 0. A gate verified only in its passing state is the same green tick whether or not it works (the empty-fixture lesson, applied to schema).

---

### [2026-08-17] — Finding #34: Twin tables — `org_budget_periods` ≡ `rep_budget_periods` column-for-column; `rep_dues_payments` ≡ `rep_dues_payouts` but for one date-column name

**Severity:** Medium
**Finding:** Direct column-set comparison from the dev snapshot:
- **`org_budget_periods` (7 cols) vs `rep_budget_periods` (7 cols): identical.** `id, budget_line_id, period_label, period_date, amount, sort_order, created_at` — zero columns unique to either. The only difference is which parent table `budget_line_id` points at.
- **`org_budget_lines` (11) vs `rep_budget_lines` (13): 10 columns shared.** Differences are the scope key only (`season_year` vs `team_id` + `program_year_id`) plus `line_kind`.
- **`rep_dues_payments` (13) vs `rep_dues_payouts` (13): 12 columns shared.** The sole difference is `received_date` vs `paid_date`. **A sign flip has been modelled as a second table** — same shape, same FKs, same `accounting_entry_id` link, opposite direction.
This is the concrete answer to "are we storing similar values across tables": yes, in the money module, and it is structural rather than accidental.
**Tables affected:** `org_budget_lines`, `org_budget_periods`, `rep_budget_lines`, `rep_budget_periods`, `rep_dues_payments`, `rep_dues_payouts`
**Recommendation:**
- **Do not migrate these now.** All six are live, carry real (if small) data, and the coach money work is mid-flight (P2 on dev, P3 planned). Merging a live financial table during an active build is how a money bug ships.
- **Do impose the rule that stops it growing:** the next money surface does **not** get its own table because its rows point a different direction or hang off a different parent. `rep_team_money_in` already has an `entry_kind` discriminator doing exactly this job correctly — that is the pattern to copy.
- **When the money book (P4) is scoped, put consolidation in its scope explicitly:** `rep_dues_payments` + `rep_dues_payouts` → one table with a `direction` CHECK and one `occurred_at`; the two `*_budget_periods` tables → one `budget_periods` with a nullable parent pair or a scope discriminator. Both are mechanical at current row counts (125 and 0 rows respectively).
- Note the precedent already set: migration 246 gave `budget_items` a NOT NULL `direction` rather than splitting income and expense items into two tables. That decision was right; these two pairs predate it.
**Status:** Open — recommendation issued 2026-08-17; execute inside the money-book (P4) scope, not before.

---

### [2026-08-17] — Finding #36: Opponent and venue are resolved from free text forever — `rep_team_events` never stores the ID it just resolved

**Severity:** Medium
**Finding:** Two related gaps, both on `rep_team_events` and both invisible because the app recomputes around them:
- **Opponent:** `rep_team_events.opponent` is free text with no FK. `rep_team_opponents` (`normalized_name`) and `rep_team_opponent_aliases` (`normalized_alias`) exist to fold spellings together, and `lib/coach-opponents.ts` re-derives the grouping **on every read** by normalizing the event's text and looking it up. The resolved identity is never written back. So a coach who merges two opponent spellings, or renames one, has that judgement stored only in the alias table — and every scouting-book read pays to replay it. The alias table is a good design for *resolving* free text; the gap is that resolution never becomes a stored fact.
- **Venue:** `league_games` and `league_practices` both carry `org_venue_id` + `org_venue_facility_id` FKs; tournament `games` carries `diamond_id` + `venue_facility_id`. **`rep_team_events` carries only `location`, `location_address` and `field_number` as text** — it is the one scheduling surface in the product still entirely on free-text venue, despite the game-location-source-of-truth work having settled this question for the other two modules.
**Tables affected:** `rep_team_events`, `rep_team_opponents`, `rep_team_opponent_aliases`, `org_venues`, `org_venue_facilities`
**Recommendation:**
- **Opponent:** add nullable `opponent_id` (FK → `rep_team_opponents.id`, ON DELETE SET NULL, indexed) to `rep_team_events`. Stamp it whenever the resolver identifies an opponent; keep the `opponent` text as the as-typed record (same discipline as Finding #35's email columns). Reads prefer `opponent_id` and fall back to text resolution for unstamped rows — no backfill required, no flag day.
- **Venue:** add nullable `org_venue_id` + `org_venue_facility_id` FKs to `rep_team_events`, mirroring `league_practices` exactly. Text stays for the ad-hoc case (a parking-lot practice is not a venue row). This is what makes "which of our fields do we actually use" answerable across all three modules instead of two.
- Both are additive and independent. Neither should block the money work; take them the next time either surface is opened.
**Status:** Open — recommendation issued 2026-08-17.

---

### [2026-08-17] — Finding #37: Six polymorphic `(type, id)` pairs and 18 unconstrained ID columns — all deliberate, but nothing detects an orphan

**Severity:** Low
**Finding:** Audited every `uuid` column ending in `_id` against the FK constraint set. **Only 18 lack a FK** (excluding audit/actor columns, which point at `auth.users` and are consistently unconstrained by design). That is a genuinely good result across 165 tables — the schema's referential integrity is strong and this finding should not be read as alarm. The 18 break down as:
- **Six intentional polymorphic pairs**, where a FK is structurally impossible: `accounting_ledgers(entity_type, entity_id)`, `accounting_entries(source_module, source_entity_id)`, `chat_rooms(surface, ref_id, ref_sub_id)`, `fan_follows(entity_type, entity_id)`, `billing_retained_records(record_type, record_id)`, `family_consents(source_table, source_id)`.
- **Two correlation keys that reference nothing** and are correct as-is: `games.bracket_id`, `league_practices.recurrence_group_id`.
- **One pointer into a JSON array:** `chat_poll_votes.option_id` targets an option inside `chat_messages.metadata` — no FK possible by construction.
- **Six cross-module "source" pointers that COULD be constrained and are not:** `rep_team_events.source_tournament_game_id` → `games.id`, `rep_team_events.source_basic_event_id` → `basic_coach_team_events.id`, `rep_roster_players.source_basic_player_id` → `basic_coach_team_players.id`, `team_workspaces.source_tournament_team_id` → `teams.id`, `team_workspace_claims.tournament_team_id` → `teams.id`. Each has a unique index but no referential guarantee, so deleting the source silently leaves a dangling pointer.
- **One real money gap:** `league_registrations.fee_entry_id` points at `accounting_entries.id` with no FK — a financial link with no integrity guarantee, and the only one of its kind (every other `accounting_entry_id` column in the schema is properly constrained).
**Tables affected:** the 18 listed above
**Recommendation:**
- **Fix the one that is simply missing:** add `league_registrations.fee_entry_id` → `accounting_entries(id)` ON DELETE SET NULL, indexed. Pre-check for existing orphans first.
- **Leave the six source pointers unconstrained but document why.** They are deliberately weak links — a tournament game deleted upstream should not cascade into a coach's season, and SET NULL would erase the provenance trail. Record this in `DATA_DICTIONARY.md` as a decision rather than leaving it to look like an oversight.
- **Add orphan detection to `docs/agents/db/validate_db_state.sql`** for the six polymorphic pairs and the six source pointers — a `NOT EXISTS` count per pair. Polymorphic references are fine when something watches them; today nothing does.
**Status:** Open — recommendation issued 2026-08-17.

---

### [2026-08-17] — Finding #38: Preference and opt-out sprawl — eight tables plus a column answer one question

**Severity:** Low
**Finding:** "What may we send this person, and how?" is currently spread across `notification_preferences` (user × org × event_type × 3 channels), `tournament_notification_preferences` (user × tournament × event_type), `fan_alert_prefs` (user, two booleans), `user_notification_settings` (user, global pause), `user_marketing_opt_outs` (user), `user_preferences` (user, theme + coach hints), `family_email_optouts` (org × email), and `organizations.email_marketing_opt_out` — plus two near-identical push tables, `push_subscriptions` and `fan_push_subscriptions`, differing mainly in that the fan one is tournament-scoped and anonymous. Each was individually reasonable; together they mean any new send path has to consult a growing list of unrelated stores to decide "may I". The `notify()` chokepoint mitigates this in code, which is why it has not bitten yet.
**Tables affected:** `notification_preferences`, `tournament_notification_preferences`, `fan_alert_prefs`, `user_notification_settings`, `user_marketing_opt_outs`, `user_preferences`, `family_email_optouts`, `push_subscriptions`, `fan_push_subscriptions`, `organizations`
**Recommendation:** No migration now — the row counts are trivial and the chokepoint holds. Two cheap disciplines: (1) any new preference goes into an **existing** table, never a new one — `notification_preferences` already has the right shape (subject × scope × event × channel) to absorb most of them; (2) before the next messaging feature ships, confirm every one of these stores is consulted by `notify()` — the failure mode here is not performance, it is a send path that misses one opt-out table and mails someone who asked not to be mailed. Revisit consolidation if a preference-centre UI is ever scoped.
**Status:** Open — recommendation issued 2026-08-17.

---

### [2026-08-17] — Finding #39: The schema is ahead of the business — 86 of 162 prod tables hold zero rows

**Severity:** Advisory
**Finding:** Live counts (`pg_stat_user_tables`, 2026-08-17): **prod = 162 tables, 20,857 rows, 86 tables completely empty**; dev = 165 tables, 52,103 rows, 39 empty. The largest business table on prod is `rep_team_event_attendance` (1,077); the largest tournament table is `games` (83); `teams` is 53. Two of the top three prod tables by row count are infrastructure (`request_metrics_rollup` 14,326, `platform_audit_log` 3,610) — i.e. **the platform currently stores more telemetry about itself than customer data.** This is the direct answer to "do we have too many tables": 165 is not an unreasonable number for a genuinely modular multi-tenant platform, and the module boundaries are clean and consistently prefixed — but slightly over half of it has never held a row in production.
**Tables affected:** schema-wide
**Recommendation:**
- **This is not a defect and needs no migration.** A pre-revenue platform building ahead of demand is a deliberate strategy, and the modules were built to owner direction. Recording it because it is the correct lens for every other finding in this review: *nothing here is a performance problem, and any recommendation framed as one would be wrong.*
- **What it does change is the cost of fixing things.** Every structural change in this log — the index sweep (#33), the twin-table merges (#34), the `org_people` entity (#35) — is close to free right now and gets permanently more expensive with the first real customer. Ordering matters more than urgency.
- **The one thing worth watching:** empty tables are untested tables. `check:layout`'s empty-fixture lesson (a green sweep over an empty fixture proves nothing) applies to the schema too — a module with zero prod rows has never had its constraints, cascades or RLS exercised by real data. Prefer seeding a realistic fixture over trusting an empty table's clean bill of health.
**Status:** Open (informational) — recorded 2026-08-17.

---

### [2026-07-22] — Finding #32: `rep_team_tournament_registrations` (mig 196) — paid-portal coach↔registration bridge, mirrors the basic bridge; single-column FKs OK because service-role-only

**Severity:** Advisory (pre-build model confirmation; WI-2C, ratified into the build)
**Finding:** WI-2C needs a stored link from a tournament registration (`teams`) to a `rep_team` so a public tournament page can recognize a paid-portal coach whose registration email doesn't match their account. `teams` carries no `org_id` (org only via `tournament_id → tournaments.org_id`), so a denormalized `org_id` is required for the 1-hop tenant rule.
**Tables affected:** NEW `rep_team_tournament_registrations`; cross-refs `teams`, `rep_teams`
**Recommendation (ratified design, built):**
- Columns mirror `basic_coach_team_registrations` (mig 091): `tournament_team_id` (FK→teams.id CASCADE, **UNIQUE**), `rep_team_id` (FK→rep_teams.id CASCADE), `org_id` (FK→organizations.id CASCADE, NOT NULL, **indexed** — denormalized because teams has no org_id), `linked_by_user_id` (FK→auth.users SET NULL, audit), `link_source` (CHECK `explicit|backfill`, default `explicit`), `created_at`. No `updated_at` (immutable; unlink = delete). No `registration_flow` source — the shared `/register` route has no rep-team concept, so there is no auto-link path (unlike the basic bridge).
- **Single-column FKs are correct here** (not the composite `(id, team_id)` hardening of Finding #31): this table is RLS-enabled-**no-policies** (service-role only), so no direct PostgREST write path exists to exploit. Tenant coherence (`org_id` must equal both `tournaments.org_id` and `rep_teams.org_id`) is enforced by the **writing endpoint** (`requireTournamentInOrg` on the registration + `rep_teams.org_id === ctx.org.id` assertion), and the resolver org-scopes on **this table's own** `org_id`, never `rep_teams.org_id` alone. Finding #31's composite FKs were needed because that table had real RLS SELECT policies + a reachable write surface.
- RLS: `ENABLE ROW LEVEL SECURITY`, no policies (mig 091 / Finding #30 posture). Indexes: unique `(tournament_team_id)`, `(rep_team_id)`, `(org_id)`.
- **Dev-only apply; prod is a separate explicit owner step** (mig 196 applied to dev 2026-07-22; expect it in `DRIFT_dev_vs_prod.md` as a dev-only table — intentional).
**Status:** Addressed (built as ratified in mig 196; applied to dev, dictionary + snapshots refreshed).

---

### [2026-07-17] — Finding #31: Player Development 3C — `rep_player_continuity_links` = dual-nullable REAL-FK sides (roster|registration per side), one row per pair for the whole suggested→confirmed|rejected lifecycle

**Severity:** Advisory (pre-build model confirmation; plan-mandated /dba sign-off — ratified into the 3C build)
**Finding:** Cross-season identity links need each side to reference EITHER a `rep_roster_players` row OR a `rep_tryout_registrations` row: the Decision-Board verify moment precedes any roster row for the candidate, and a prior-year candidate who never made the team exists only as a registration — so roster-only anchoring (option c) can't represent the primary UX, and polymorphic `(source_type, source_id)` pairs (option b) would leave orphanable, non-FK-guaranteed identity records about minors, contradicting the mig-190 structural-integrity direction.
**Tables affected:** NEW `rep_player_continuity_links`
**Recommendation (ratified design):**
- Columns: `id` · `org_id`/`team_id` (NOT NULL, FK CASCADE, denormalized — 1-hop org rule; links are same-team by matcher scope) · `current_roster_id`/`current_registration_id`/`prior_roster_id`/`prior_registration_id` (all nullable REAL FKs, **ON DELETE CASCADE** — a link missing either side is meaningless; both source tables never hard-delete today so cascade is future-proofing, and SET NULL would violate the exactly-one CHECKs) · CHECK exactly-one-per-side (`(current_roster_id IS NOT NULL)::int + (current_registration_id IS NOT NULL)::int = 1`, same for prior) · `status` CHECK `suggested|confirmed|rejected` default `suggested` · `confidence` CHECK `high|possible` · `decided_by` (FK auth.users SET NULL) + `decided_at` (generalizes the plan's `confirmed_*` — a remembered rejection needs the same audit) · timestamps.
- **One row per (current, prior) PAIR** — expression unique index on `(coalesce(current_roster_id, current_registration_id), coalesce(prior_roster_id, prior_registration_id))` (uuids are globally unique, so coalesce-pairing is collision-safe). Status transitions UPDATE the row; a rejected row is the never-re-suggest tombstone by construction.
- **At most one CONFIRMED link per current entity** — partial unique expression index on `coalesce(current_roster_id, current_registration_id)` `WHERE status = 'confirmed'` (one identity per player; multiple suggested/rejected rows per current stay legal).
- Indexes: the pair-unique covers current-side prefix lookups (chip render); add an expression index on `coalesce(prior_roster_id, prior_registration_id)` (3D reverse walks) + `team_id` + `org_id`.
- **Sides are IMMUTABLE** — when a current registration is later accepted (roster row minted carrying `tryout_registration_id`), nothing rewrites the link; reads resolve a player's links as `current_roster_id = player.id OR current_registration_id = player.tryout_registration_id`. No migration job, no drift. Document as a dictionary gotcha.
- RLS: org-member + assigned-coach SELECT; **head-coach-only INSERT/UPDATE/DELETE** (D1 posture, migs 189/190 precedent), DROP-guarded, no org-admin writes. NEVER any guardian-PII column on this table.
- **Addendum (3C adversarial review, 2026-07-17):** the four side-FKs are **COMPOSITE** `(side_id, team_id) → source(id, team_id)` (backing `UNIQUE (id, team_id)` added on `rep_roster_players` + `rep_tryout_registrations` in the same migration) — single-column FKs would let a direct PostgREST write attach a link to ANY roster/registration row platform-wide (cross-tenant, with CASCADE side effects). Same structural-integrity direction as mig 190. Also ratified: status transitions guarded IN the UPDATE (confirm from `suggested` only; reject from `suggested|confirmed`; a rejected tombstone can never resurrect), and app-side accept-boundary ALIAS resolution (the one-confirmed partial unique can't see that a roster row and its originating registration are the same person — the decide API pre-checks across both ids).
**Status:** Addressed (built as ratified in mig 191, Player Development 3C)

---

### [2026-06-30] — Finding #30: Dedicated tryout surface (Phase 2A) — `rep_tryouts` subsystem-root + `rep_tryout_sessions`; calendar by read-time projection; candidate day-of on registrations

**Severity:** Advisory (pre-build model confirmation; owner to ratify in the Phase 2A plan)
**Finding:** Phase 2A needs a home for the tryout workspace (cycle config + date/time blocks for the calendar + candidate check-in) WITHOUT adding a value to the `rep_team_events` game-day type enum. The `rep_program_years` row is already effectively 1:1 with the tryout cycle (owns `tryout_open`/`tryout_description` and is the parent of the candidate pool `rep_tryout_registrations.program_year_id`). Question is where the tryout/evaluation concern lives so it (a) surfaces on the calendar, (b) doesn't bloat the season spine, and (c) doesn't block the large Phase-2B subtree (rubrics, evaluator sessions, scores, rankings).
**Tables affected:** NEW `rep_tryouts`, `rep_tryout_sessions`; ALTER `rep_tryout_registrations`; `rep_program_years` (unchanged in V1)
**Recommendation:**
- **`rep_tryouts` (NEW — intentional 1:1 subsystem-root, not an accidental 1:1):** `id`, `program_year_id` (FK, **UNIQUE** → 1:1), `team_id`, `org_id` (denormalized, all NOT NULL), `is_anonymous` (bool, default true — blind mode), `scores_locked_at` (timestamptz null), `scores_locked_by` (uuid null), `created_at`, `updated_at`. This is the clean FK anchor for sessions **and** every 2B table, and keeps evaluation columns OFF the financial/roster season spine — consistent with Findings #28/#29 ("new concern → own leaf table, don't overload the parent"). Created lazily when the coach first sets up the tryout. Convention fix: `is_anonymous` (is_ prefix), not `anonymous_mode`.
- **`rep_tryout_sessions` (NEW — child of `rep_tryouts`):** `id`, `tryout_id` (FK → rep_tryouts.id), `program_year_id`, `team_id`, `org_id` (denormalized NOT NULL — reaches org_id in ONE hop for RLS/queries, not via rep_tryouts), `starts_at` (NOT NULL), `ends_at`, `location`, `location_address`, `field_number`, `label`, `status` (CHECK `scheduled|cancelled`, mirror rep_team_events), `created_at`, `updated_at`. One row per scheduled block = multi-day/multi-session support. **Indexes:** `(tryout_id)`, `(org_id)`, `(team_id)`, `(program_year_id)`, `(starts_at)`.
- **Calendar entry = READ-TIME PROJECTION/UNION** of `rep_tryout_sessions` into the schedule view — do **NOT** auto-create a `rep_team_events` row. Rationale: an event row duplicates the session's date/time/location (two sources of truth → edit/cancel/delete drift), would surface the game-day form, and would pollute `rep_team_events` aggregates (W-L, "next event", counts). Keeping sessions in their own table means those aggregates exclude tryouts **by construction**; only the explicit schedule-display read merges them as a distinct, read-only-styled item linking into the tryout workspace.
- **Candidate day-of → ALTER `rep_tryout_registrations` (additive, nullable):** `bib_number` (text — allows alpha bibs; app sorts numerically; smallint is the alternative if numeric-only is preferred), `is_checked_in` (bool default false), `checked_in_at`. One bib/check-in per candidate per tryout for V1; a per-session check-in join table is deferred (most tryouts are 1–2 sessions).
- **KEEP `tryout_open`/`tryout_description` on `rep_program_years` for V1** — do not migrate them onto rep_tryouts now (the live public register route + admin gate read `programYear.tryoutOpen`; moving them = churn + risk on a live path). Optional future consolidation noted, not now. Accept the minor split-of-concern (open-gate on year, eval-config on rep_tryouts) for V1.
- **RLS (MANDATORY):** `rep_tryouts` + `rep_tryout_sessions` must `ENABLE ROW LEVEL SECURITY` with **NO policies** (server access is service-role, which bypasses RLS; anon/authenticated then get zero rows via REST). Without this, prod anon's default SELECT grant leaks tryout data via the REST endpoint (`reference_supabase_rls_grants`). ⚠ **VERIFY FIRST:** confirm `rep_tryout_registrations` itself already has RLS ENABLED — it holds minors' PII; if RLS is OFF that is a **pre-existing anon-REST PII leak (potential Critical)** to fix before/with this work.
- **2B seams (DO NOT build now — just confirmed unblocked):** `rep_tryout_rubrics`, `rep_tryout_evaluator_sessions` (`token_hash`/`expires_at`/`revoked_at`), `rep_tryout_scores` (`UNIQUE(evaluator_session_id, registration_id, category_key)` + **REPLICA IDENTITY FULL** + realtime publication per the mig-132 gotcha) — all anchor cleanly on `rep_tryouts.id`. Rankings are derived (read-time); offer/waitlist/cut reuses the existing registration `status` machine.
- **Migrations implied:** ONE additive file (IF NOT EXISTS; DATA_DICTIONARY + dev/prod snapshots in the same unit of work) — create `rep_tryouts` (+RLS +indexes), create `rep_tryout_sessions` (+RLS +FK +indexes), alter `rep_tryout_registrations` add the 3 day-of columns. Plus the `rep_tryout_registrations` RLS verify/fix as a pre-req.
- **Gotcha — accept→roster:** `acceptTryoutAndAddToRoster` is unaffected (it reads the registration, creates the roster player); the pre-existing "accept is non-transactional" issue should be wrapped in a transaction when Phase 2B builds one-click accept-to-roster — flag for 2B, not 2A.
**Status:** Open (proposed pre-build; owner to ratify in the Phase 2A plan).

---

### [2026-06-28] — Finding #27: rep game scoring is home/away-labelled but team-relative in practice — adopt explicit team-relative scoring (`team_score`/`opponent_score`)

**Severity:** High (data integrity + future analytics; pre-implementation decision)
**Finding:** `rep_team_events` stores `home_score`/`away_score` (int) + a separate `home_away` tag (CHECK `home|away|neutral`), but nothing binds the scores to the coach's team. The app derives `result` as `home_score > away_score → win` (`handleScoreSave` / `handleScoreSave` in the schedule page), i.e. it **assumes the coach's team is always the home side**, and the score-entry UI labels the two boxes "Home"/"Away" with **no link to `home_away`**. Consequences: (1) **away games can be recorded backwards** — if a coach enters the literal home team's runs in the "Home" box for an away game, a win is stored as a loss; (2) **future "home record vs away record" splits are unreliable** because we can't trust which score is the coach's team; (3) the column names actively mislead any future direct SQL / stats module. The DATA_DICTIONARY already hedges this (`home_score`/`away_score`: *"The coach UI labels them 'Home'/'Away'; no code binds `home_score` to the rep team specifically."*).
**Tables affected:** `rep_team_events`
**Recommendation:**
- **Store team-relative:** add `team_score` + `opponent_score` (int, nullable). `result` derives unambiguously (`team_score > opponent_score → win`). Keep `home_away` as the independent context tag — that is what enables clean home/away record splits later (`GROUP BY home_away` over `result`).
- **Scoreboard presentation stays correct** by deriving from `home_away` at render (if `home_away='away'`, show `team_score` on the away side), instead of storing literal home/away.
- **Backfill is 1:1 and safe** precisely because the current code already treats home = the coach's team: `team_score := home_score`, `opponent_score := away_score`. **Pre-check (read-only, live dev+prod) the count of rep game rows with a non-null score before migrating** — the Premium coach portal is effectively pre-launch (test data only), so this is almost certainly ~0 real rows and a trivial/no-op backfill. Do it **now while cheap.**
- Keep old columns for one release (additive add + backfill), drop in a follow-up after code is cut over; or drop immediately if the live pre-check shows 0 real rows. Update `result` derivation to remove the home-assumption.
- **DATA_DICTIONARY + dev/prod snapshots in the same unit of work**; this is exactly the kind of CHECK/semantic change `check-prod-migration-drift.mjs` is blind to — verify live.
**Status:** Addressed (dev) 2026-06-28 — owner chose team-relative. **Mig 158** RENAMEs `home_score→team_score`, `away_score→opponent_score` on `rep_team_events` (**ON PROD** — verified live 2026-08-17: `rep_team_events` carries `team_score`/`opponent_score` on prod and the `home_score`/`away_score` columns are gone. The PROD-PENDING warning that stood here was **false**, and had been for some time — exactly the perishable-negative drift the status-wording rule exists to prevent). Code cut over: type `RepTeamEvent`, db mapper + `updateRepTeamEvent`, events PATCH route, coach schedule (score entry relabelled "Your team / Opponent", result derives `team>opp`), admin rep history + schedule views. `home_away` retained as independent context tag. Snapshots refreshed; `check:dictionary` green. Tournament `games` + `league_games` untouched (true home/away).

---

### [2026-06-28] — Finding #28: Lineup/stats analytics readiness — model is sound; keep future game-stats in their own leaf tables, do NOT overload lineup data

**Severity:** Advisory (future-readiness; no action required now)
**Finding:** Reviewed whether the rep-team model can later answer "W/L with this lineup" / "W/L when player X starts at pitcher" and support a real game-stats module. **It can, with no rebuild.** Everything is ID-linked: `rep_team_events` (result/score/event_type/home_away, `year_idx`) ⇄ `rep_team_lineups` (1:1 per event, `rep_team_lineups_event_id_key`) ⇄ `rep_team_lineup_entries` (`player_id` FK, `batting_order`, `starter`, `inning_positions` jsonb; `player_idx`, `lineup_idx`, unique `(lineup_id, player_id)`) ⇄ `rep_team_event_attendance`. The example questions are plain joins; "started at pitcher" = `inning_positions->>'1' = 'P'`.
**Tables affected:** `rep_team_lineup_entries`, `rep_team_events` (+ future stats tables)
**Recommendation:**
- **`inning_positions` JSONB is the only soft spot** — fine for the app and light queries. At **team scale** (tens of games, ~15 players per season) even full scans are negligible; **no index needed now**. If a query ever proves slow, add an **expression index** (`(inning_positions->>'1')`) or a GIN index — additive, deferrable. Do **not** normalize the per-inning map into rows just for the app's sake.
- **Plan vs actual — confirmed:** a lineup is the *planned* assignment. A real stats module must live in **its own normalized leaf tables keyed by `(event_id, player_id)`** with denormalized `org_id`/`team_id`/`program_year_id` (mirror the established rep_* leaf pattern — Findings #5/#6). Do **not** add stat columns to lineup/entries or to `rep_team_events`.
- **Recommended future shape (do NOT pre-build):** `rep_player_game_stats(event_id, player_id, org_id, team_id, program_year_id, …, UNIQUE(event_id, player_id))` for the box-score line; optionally `rep_game_position_appearances(event_id, player_id, inning, position, …)` for actual (vs planned) per-inning play — which is also where a **derived read-model** from the lineup JSONB would live if planned positions ever need to be queried relationally at scale.
- **Sport-neutrality:** stat vocab differs by sport (baseball vs basketball). When the stats module is scoped, decide between a typed-per-sport table and a `stats jsonb` bag keyed by **Sport-Pack-defined** stat codes (`lib/sports.ts`). Flag as a design decision for that project, not now.
- **Results already structured on the event** (score + `result`) — keep them there (see Finding #27 for the score-semantics fix that makes these analytics trustworthy).
**Status:** Open (informational) — no migration now; revisit when a game-stats module is scoped.

---

### [2026-06-28] — Finding #29: Phase-4 named lineup templates — new dedicated table(s), do NOT overload the event-bound `rep_team_lineups`

**Severity:** Advisory (pre-implementation decision)
**Finding:** The lineup builder plan (`docs/projects/archive/COACH_LINEUP_BUILDER_PLAN.md`, Phase 4) adds **named, reusable lineup templates** ("Gold medal game"). Reusing `rep_team_lineups` with a nullable `event_id` + `name` is a poor fit: that table has **`event_id NOT NULL` + unique `rep_team_lineups_event_id_key`** (one lineup per event) and its entries are **full-replace-on-save, 1:1 with an event** — templates are not event-bound, so this would muddy the event-lineup invariants.
**Tables affected:** `rep_team_lineups` (avoid), new `rep_team_lineup_templates` (+ optional entries)
**Recommendation:**
- **New dedicated store**, `rep_*` prefixed, scoped by `team_id` + `program_year_id` + `org_id` (NOT NULL, **indexed** — don't repeat the Finding #13 missed-index miss), with `name`, `lineup_mode`, `inning_count`. Two clean options:
  1. **Header + entries pair** (`rep_team_lineup_templates` + `rep_team_lineup_template_entries`, mirroring the lineups/entries shape, entries keyed by `player_id`) — most consistent with existing conventions.
  2. **Single table with `entries jsonb`** — acceptable and lighter **because templates are a convenience snapshot, not an analytics surface** (unlike live lineups). Avoids a fourth lineup-shaped table.
  Recommend option 2 for footprint unless we expect to query across templates; either is fine — the key point is **not** reusing the event-bound table.
- **Scope to `program_year_id` for V1.** Template entries key on `player_id`, and the season rollover creates **new** roster rows (new `player_id`s), so a template can't transparently carry across seasons — note this caveat; cross-season reuse (map by jersey/name) is a future concern.
- **On load:** map to the current active roster, **silently skip players no longer rostered** (report how many were skipped). Loads into the editable (unsaved) grid — no silent overwrite (matches the plan).
- **RLS:** add write policies mirroring **migration 071** (coaches on their assigned teams via `rep_team_coaches` + org-admin), with `WITH CHECK`. Service-role app paths still work, but write policies should exist before any client-side access.
- Migration + DATA_DICTIONARY + dev/prod snapshots in the same unit of work (this is the one phase of the lineup plan that needs a migration).
**Status:** Open — recommendation issued 2026-06-28; applies when Phase 4 is built.

---

### [2026-06-22] — Finding #26: Club Repackaging entitlement decoupling — reuse `club_included`, cap via `organizations.team_limit` (NOT `org_overrides`), no per-team rows for org-owned teams

**Severity:** High (pre-implementation architecture decision)
**Finding:** Club Repackaging (`docs/projects/archive/CLUB_REPACKAGING_PLAN.md`) retires the `org_team_addon` per-team meter and entitles a Club / `club_large` org's rep teams up to a per-plan cap (15 / 30). **Verify-zero (read-only, live, 2026-06-22):** prod (`qcttcboqysynwcdyghil`) has **0 Club orgs, 0 rep_teams, 0 `org_team_addon`** across `team_workspaces.billing_mode` / `team_entitlements.source` / `team_org_links.billing_mode_after_approval`; dev (`npgnrxaitgbtbtvvykto`) has **0 `org_team_addon`**, 2 (test) Club orgs, 6 rep_teams, 0 `club_included`. **Greenfield — nothing to migrate, no access-loss / grandfather risk.**
Two access concepts already coexist and are mostly disjoint: (1) **module access** `module_rep_teams`, derived at read time from `PLAN_CONFIG[planId].moduleEntitlements` (Club already includes it) — covers a Club org's OWN rep teams with **no** `team_entitlements` rows; (2) **team-scoped** `team_entitlements` (`getTeamScopedRepTeamAccess`), which gates the standalone Coaches Portal product (`planId='team'`, deliberately lacking `module_rep_teams`). `club_included` is **already** a valid value in the live CHECK constraints (mig 065) for `team_workspaces.billing_mode`, `team_entitlements.source`, and `team_org_links.billing_mode_after_approval`, and is already written by the ownership-transfer RPC (mig 067).
**Tables affected:** `organizations`, `team_entitlements`, `team_workspaces`, `team_org_links`, `rep_teams` (+ plan config in code).
**Recommendation:**
- **Do NOT materialize per-team `club_included` entitlement rows for a Club org's own rep teams** — they are entitled by `module_rep_teams` at read time. Per-team rows would be redundant + drift-prone (every create/archive needs sync). Enforce the cap as a **write-time gate** at rep-team create/link; keep access plan-tier-derived.
- Reserve `source='club_included'` rows for the existing **external-workspace link/takeover** path only (extend it to write `club_included` instead of `org_team_addon`, capped). Reuse the existing cancel-then-insert discipline + honor the `team_entitlements_active_source_unique` partial index.
- **Per-plan `teamLimit` = plan-config only, NO DB** (mirror `tournamentLimit`).
- **Per-org custom cap (">30"): add nullable `organizations.team_limit integer`; `getEffectiveTeamLimit(planId, storedLimit)` mirrors `getEffectiveTournamentLimit`. Do NOT reuse `org_overrides`** — its `type` CHECK (`subscription_status|comp_period|module_addon|plan_tier`) would need DROP+ADD anyway, AND its grant reader is **inert by default** (`ENTITLEMENT_GRANTS_ENABLED` off) and only handles `module_addon`+`subscription_status`, so a `team_cap` type would never be read without a bespoke reader. The `organizations.tournament_limit` column is the proven per-org capacity-override pattern; `team_limit` should follow it exactly. **(This supersedes the plan's Phase 3.5-D "reuse org_overrides" proposal.)**
- **Cap count = `rep_teams WHERE org_id=? AND is_archived=false`.** `rep_teams` has no team-subtype/billing-class column (`division` is free text, `group_id` is display grouping) — all teams count equally (matches the "no separate select pricing" decision). `league_teams` and tournament `teams` are different modules and must not count.
- **Retiring `org_team_addon` is code-only** (remove checkout/takeover fns + the `$19` UI + `getStripePriceId('org_team_addon')`); zero rows to migrate. RLS unchanged — `team_entitlements`/`team_org_links`/`team_workspaces` are service-role-only by design (do not add client policies). No realtime dependency on entitlements.
**Migrations required:** **Three small additive migrations** (corrected 2026-06-22 by the Club Repackaging debt scan — my initial "zero migrations for Phases 1–2" was an undercount). `organizations.plan_id` and `stripe_prices.plan_id` carry **no DB CHECK**, but **two other plan-keyed tables do** and were missed:
1. **`plan_gating.plan_key`** — `plan_gating_plan_key_check` is live-locked to the 5 plans (verified in `schema_dumps.json`, **dev block + prod block**). Widen to add `'club_large'` + seed a `('club_large','early_access')` row (the route does UPDATE-only, so a missing row silently no-ops the gating toggle).
2. **`platform_plan_module_entitlements.plan_id`** — `platform_plan_module_entitlements_plan_check` is live-locked to the 5 plans (dev+prod). Widen to add `'club_large'`; the feature-matrix publish path will attempt `club_large` rows once it's in `PLAN_ORDER` and would otherwise hit the CHECK. Seed the 7 module rows mirroring `club`.
3. **`organizations.team_limit`** (nullable integer) — Phase 3.5-D per-org custom cap, mirrors `tournament_limit`.

All three are additive/idempotent (DROP+ADD the explicitly-named CHECK constraints; existing rows unaffected) and ride the same unit of work: update `DATA_DICTIONARY.md` + `npm run refresh:snapshots` (dev+prod); `check:dictionary` + the snapshot refresh gate them. **Note for future:** these two CHECK constraints are exactly the kind the column-only drift gate (`check-prod-migration-drift.mjs`) is BLIND to — widen them deliberately, don't assume the gate will catch a miss.
**Status:** Open — **GO for Phase 1** (with the corrected 3-migration set above). Recommendation issued 2026-06-22; migration count corrected same day post-debt-scan.

---

### [2026-06-08] — Finding #25: Dev/prod structural drift re-baselined (50 divergences); snapshots now regenerable for BOTH envs

**Severity:** Low (drift is mostly legacy/cosmetic) + Advisory (tooling)
**Finding:** The committed `schema-snapshots/*.json` were badly stale (82–85 vs 103 live tables — they predated the `age_groups→divisions` rename, the `org_id` rename, `tournaments.settings`, the contact refactor, per-game length (112), `teams.seed` (113), the `teams.players` drop, the roster split, and the `basic_coach_*` tables). New `scripts/refresh-db-snapshots.mjs` regenerated **dev + prod** from live `information_schema`/`pg_catalog` (structure only). Both envs are now **103 tables**, but `DRIFT_dev_vs_prod.md` catalogues **50 structural divergences**. Material items:
- **Dev MISSING `created_at`** on `resources`, `rule_items`, `rules` (present in prod) — same dev-behind-prod class as Finding #20 (`pools.created_at`).
- **`tournaments.status`** — dev: default `'draft'`, **no** CHECK; prod: default `'completed'` **with** `tournaments_status_check`. Prod constrains the enum and defaults differently. (App code always sets `status` explicitly on insert, so the default rarely bites — but the missing dev CHECK + default mismatch is real.)
- **Legacy tournament tables** (`announcements`, `diamonds`, `games`, `teams`, `rules`, `rule_items`, `resources`) carry widespread nullability/default drift, plus `id` default-fn drift (`gen_random_uuid()` dev vs `uuid_generate_v4()` prod). These predate the migration system — same accepted-risk basis as Findings #17/#18.
- **`league_practices` index-NAME drift** (`*_season_idx` dev vs `*_season_id_idx` prod, etc.) — functionally equivalent, cosmetic.
- **FK naming** (`*_tournament_id_fkey` dev vs `fk_*_tournament` prod) — **known/intentional** per Findings #11/#21, not new.

**Tables affected:** `resources`, `rule_items`, `rules`, `tournaments`, `announcements`, `diamonds`, `games`, `teams`, `league_practices`
**Recommendation:** Low priority. (1) If any code reads `created_at` on `resources`/`rules`/`rule_items`, add the column to dev (dev-only migration) to match prod. (2) Consider a parity migration adding `tournaments_status_check` + aligning the default to dev. (3) Treat the legacy nullability/default drift as accepted risk unless a write path depends on it. (4) **Re-run `node scripts/refresh-db-snapshots.mjs` after every migration (dev + prod)** to keep `DRIFT_dev_vs_prod.md` current — this is now the standing drift-watch. Cross-reference the field-level meaning in `DATA_DICTIONARY.md` (Phase 1+).
**Status:** Open (informational) — drift catalogued 2026-06-08; no corrective migration written yet. Tooling established (`scripts/refresh-db-snapshots.mjs` + `check-dictionary-coverage.mjs`).

---

### [2026-06-04] — Finding #22: Timed Entitlement Grants (H8) — **extend `org_overrides`, do not create a parallel `platform_entitlement_grants` table**

**Severity:** High (pre-implementation architecture decision)
**Finding:** The H8 plan ([TIMED_ENTITLEMENTS_PLAN.md](../../projects/archive/TIMED_ENTITLEMENTS_PLAN.md)) proposes a new `platform_entitlement_grants` table to drive time-boxed comps/trials. A near-identical table already exists and is endorsed in this log: **`org_overrides`** (`org_id`, `type` CHECK, `value`, `expires_at`, `reason`, `created_by`, `created_at`, soft-revoke via `revoked_at`/`revoked_by`; index `idx_org_overrides_org`). The 2026-05-23 advisory note says explicitly: *"This pattern should be followed for any future override or feature-flag tables."* A second parallel table would (a) duplicate the exact override/expiry/soft-revoke shape, (b) collide conceptually with the **existing `team_entitlements`** table (team-workspace entitlements with `source`/`status`/`starts_at`/`ends_at`), and (c) force the plan's awkward "migrate founding comps vs. dual-read" decision — because founding-season `comp_period` rows **already live in `org_overrides`**.
**Tables affected:** `org_overrides`, `organizations`
**Recommendation:**
- **Extend `org_overrides`** with additive, backward-compatible columns: `target jsonb` (e.g. `{"addons":["module_house_league"]}` / `{"plan":"league"}` / `{"status":"active"}`), `starts_at timestamptz NOT NULL DEFAULT now()`, `suppress_billing boolean NOT NULL DEFAULT false`. Widen the `type` CHECK to add `module_addon` and `plan_tier` (drop + re-add the explicitly-named constraint; existing rows unaffected).
- This **eliminates the founding-season migration/dual-read question** (Finding addresses plan §Phase 1): the entitlement layer reads one table and simply ignores `comp_period` rows for *module access* (founding comp is a billing concern, not an access grant).
- If a separate table is insisted upon despite the above, name it **`org_entitlement_grants`** (parallel to `org_overrides`/`org_internal_notes`/`org_audit_log`), **not** `platform_entitlement_grants`, and never bare "entitlements" (reserved for `team_entitlements`).
- Add a partial index **`idx_org_overrides_org_active ON org_overrides(org_id) WHERE revoked_at IS NULL`** to keep the active-grant lookup tight as the table grows.
- Keep reads **service-role only** (org_overrides has no client RLS policies today — consistent; do not expose comp reasons to customers).
**Status:** Open — recommendation issued 2026-06-04; pending implementation.

---

### [2026-06-04] — Finding #23: H8 hot-path enforcement — use a PostgREST embed, **drop the `has_active_grants` flag**

**Severity:** Medium
**Finding:** The plan adds a denormalized `has_active_grants boolean` on `organizations` to short-circuit the entitlement hot path (the 4 org loaders run on nearly every authenticated request). Two problems: (1) it's **drift-prone** — a grant *expiring* fires no DB write, so the flag goes stale (true forever) and the short-circuit erodes; (2) during the current **founding-season** GTM push most orgs already carry an `org_overrides` row, so a naive flag is true for most orgs and saves nothing.
**Tables affected:** `organizations`, `org_overrides`
**Recommendation:** Don't add the column. Instead fetch active overrides **in the same query** via a PostgREST embed — the loaders already use nested selects (e.g. [user-contexts.ts](../../../lib/user-contexts.ts) does `organizations(...)`). Embed `org_overrides(type,value,target,expires_at,starts_at,revoked_at)` on the org select and filter "active" in JS (per-org row count is tiny). This is **one round-trip, always correct, no denormalization, no reconciliation burden**. Only revisit a cached flag if profiling shows the embed is a measurable cost. Note: `hasModuleEntitlement()` checks `subscriptionStatus === 'canceled'` *first* — compute effective `subscriptionStatus` (status grants) **before** that guard, or a status grant on a canceled org won't take effect.
**Status:** Open — recommendation issued 2026-06-04; pending implementation.

---

### [2026-06-04] — Finding #24: Scenario A billing should reuse existing `organizations.billing_suspended_at` / `billing_suspension_reason`

**Severity:** Advisory
**Finding:** `organizations` already has `billing_suspended_at` and `billing_suspension_reason` columns. The plan's Scenario A (`suppress_billing` comps) should relate to / reuse these rather than inventing a parallel billing-state representation, to avoid two sources of truth for "is this org currently being billed." This is primarily a `/billing` concern but flagged here so the schema isn't duplicated.
**Tables affected:** `organizations`, `org_overrides`
**Recommendation:** During Scenario A design (`/billing`), decide whether a `suppress_billing` grant *sets* `billing_suspended_at` (single source of truth) or whether billing suspension is derived from active grants at read time. Do not store overlapping billing-suspension state in two places without a documented owner.
**Status:** Open — flag for `/billing` review (plan Phase 4).

---

### [2026-05-23] — Finding #10: `league_practices` exists in prod but not dev

**Severity:** High  
**Finding:** The `league_practices` table (`id`, `season_id`, `division_id`, `team_id`, `scheduled_at`, `ends_at`, `location`, `notes`, `status`, `recurrence_group_id`, `created_at`, `updated_at`) exists in production but does not exist in the dev database. A migration was applied to prod but skipped dev. This means dev is behind, any code referencing `league_practices` will fail on dev, and any future dev migration that touches league tables must account for the missing table to avoid conflicts.  
**Tables affected:** `league_practices`  
**Recommendation:** Write and apply a corrective migration to dev that creates `league_practices` matching the prod definition. Verify column types, nullability, and any indexes or RLS policies are in sync. Once applied, add to migration numbering sequence so it doesn't conflict. If `league_practices` is intentionally a prod-only experiment (not yet built in the UI), document why and suppress dev drift warnings.  
**Status:** Addressed — migration 077 applied to dev 2026-05-24. Migration 078 added `org_id` (NOT NULL, backfilled from `league_seasons`, indexed, RLS policy simplified to direct lookup) to both dev and prod 2026-05-24. `AgentPlaybook.tsx` note updated. `league_practices` is now fully consistent with the league module schema pattern.

---

### [2026-05-23] — Finding #11: Duplicate FK constraints on tournament tables in prod

**Severity:** Medium  
**Finding:** The prod database has duplicate FK constraints on several tournament sub-tables: e.g. `games` has both `fk_games_tournament` AND `games_tournament_id_fkey` pointing to the same column. Similar duplicates exist on `divisions`, `contacts`, `diamonds`, `announcements`, and `teams`. Duplicate constraints mean Postgres enforces the same referential integrity check twice on every INSERT/UPDATE, adds overhead to `pg_constraint` lookups, and creates confusion in schema introspection tools.  
**Tables affected:** `games`, `divisions`, `contacts`, `diamonds`, `announcements`, `teams` (prod only)  
**Recommendation:** In a cleanup migration, `ALTER TABLE … DROP CONSTRAINT` the auto-named `*_fkey` duplicates, keeping only the explicitly-named `fk_*` constraints. Run against prod only (dev doesn't have the duplicates). Wrap in a transaction. Test that the surviving named constraints still block orphan inserts before merging.  
**Status:** Addressed — migration 080 applied to prod 2026-05-24. All 6 `*_tournament_id_fkey` duplicates dropped. All 6 `fk_*_tournament` constraints retained. Verified via `validate_db_state.sql` — 16/16 checks passing.

---

### [2026-05-23] — Finding #15: `team_entitlements` — dual nullable owner FKs with no NOT NULL guard

**Severity:** Medium  
**Finding:** `team_entitlements` has `org_id` (FK → organizations.id, nullable) and `rep_team_id` (FK → rep_teams.id, nullable). Both are nullable. A row with both NULL is a dangling entitlement — no org owns it, no team owns it — and the RLS system cannot scope it to any tenant. There is no visible CHECK constraint requiring at least one to be non-null.  
**Tables affected:** `team_entitlements`  
**Recommendation:** Add `CHECK (org_id IS NOT NULL OR rep_team_id IS NOT NULL)` to `team_entitlements`. Also verify that RLS SELECT policies are defined and reference at least one of these columns (not just `team_workspace_id`) so entitlement reads stay tenant-scoped even when a row has only one of the two.  
**Status:** Closed — Incorrect finding (2026-05-24). Migration 065 source reviewed directly: `org_id` is defined as `uuid NOT NULL` and `rep_team_id` is defined as `uuid NOT NULL`. The dangling-row scenario is structurally impossible. The schema snapshot that generated this finding was incorrect. No migration needed. The related RLS concern (no client policies) is captured separately as an Advisory finding.

---

### [2026-05-23] — Finding #16: `team_org_links` has no direct `org_id` — 2-hop chain via `team_workspaces`

**Severity:** Medium  
**Finding:** `team_org_links` carries `team_workspace_id` but no direct org tenancy column. The primary org context is `team_workspace_id → team_workspaces.workspace_org_id` — a 2-hop join. Any RLS policy or cross-org lookup on link records requires traversing through `team_workspaces`.  
**Tables affected:** `team_org_links`  
**Recommendation:** Evaluate adding `workspace_org_id` (denormalized from `team_workspaces`) to `team_org_links` — the same pattern used for `league_games`, `rep_allocation_installments`, and `rep_player_dues_installments`. If the table is low-traffic (org setup, not scorekeeper-hot-path), accepted risk may be reasonable; document the decision explicitly.  
**Status:** Accepted Risk — Decision 2026-05-24. Two mitigating factors: (1) `team_org_links` already has a direct `linked_org_id NOT NULL` column — for a parent org's admin looking up links they're party to, this is a direct FK with an index. The 2-hop only applies to lookups from the team side (workspace_org_id context), which are service-role mediated (no direct client RLS needed). (2) The table is low-traffic (one-time setup/link events, not a hot write path). Adding a denormalized `workspace_org_id` column introduces write overhead and a new drift failure mode without meaningful RLS or query benefit at current volume. Flag before adding any client-side RLS policy to this table.

---

### [2026-05-23] — Finding #17: `games.game_time` type mismatch — `text` in dev, `time without time zone` in prod

**Severity:** High  
**Finding:** The `games` table predates the migration system; its column types were set manually and differ between environments. Dev has `game_time text`; prod has `game_time time without time zone`. Two confirmed impacts: (1) `ORDER BY game_time` is lexicographic in dev and temporal in prod — the seeder writes `'9:00'` (no leading zero) which sorts *after* `'10:00'` as a string but *before* as a time. Schedules display in wrong order in dev. (2) Any non-`HH:MM` string would be silently accepted in dev but rejected by prod's stricter type. Code audit confirms all write paths produce valid `HH:MM` time literals — prod type is correct.  
**Tables affected:** `games`  
**Recommendation:** Apply migration 076 to dev only: `ALTER TABLE games ALTER COLUMN game_time TYPE time without time zone USING game_time::time;`. All existing dev values cast cleanly. Do not touch prod — it is already correct.  
**Status:** Addressed — migration 076 applied to dev 2026-05-24. `game_time` is now `time without time zone` in both environments. Sort order corrected.

---

### [2026-05-23] — Finding #18: `games.bracket_id` type mismatch — `text` in dev, `uuid` in prod

**Severity:** High  
**Finding:** `games.bracket_id` is `text` in dev and `uuid` in prod. Code audit confirms the only write source is `crypto.randomUUID()` in `PlayoffWizard.tsx` — values are always UUID or NULL. The `'default'` string seen in `GameList.tsx` is a UI-only fallback for grouping, never stored. Prod's `uuid` type is correct; dev silently accepts any string without format validation.  
**Tables affected:** `games`  
**Recommendation:** Include in migration 076 (dev only): verify `SELECT COUNT(*) FROM games WHERE bracket_id IS NOT NULL AND bracket_id !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'` returns 0, then `ALTER TABLE games ALTER COLUMN bracket_id TYPE uuid USING bracket_id::uuid;`. Do not touch prod.  
**Status:** Addressed — migration 076 applied to dev 2026-05-24. `bracket_id` is now `uuid` in both environments.

---

### [2026-05-23] — Finding #19: `league_seasons.draft_state` column exists in prod only

**Severity:** ~~Medium~~ → **High** (severity upgraded after code audit)  
**Finding:** A `draft_state jsonb` column exists on `league_seasons` in prod but has no corresponding migration in the codebase. It was added directly to the prod database as part of Phase 5G (Team Placement + Draft Tools) implementation. App code fully depends on it: `lib/types.ts` (`LeagueSeason.draftState`), `lib/db.ts` mapper, `draft/route.ts` (`loadDraft()` / `saveDraft()`), and `placement/route.ts` (clears on finalization). Without this column, any dev test of the draft/placement feature fails with "column draft_state does not exist".  
**Tables affected:** `league_seasons`  
**Recommendation:** Migration 079 (dev only): `ALTER TABLE league_seasons ADD COLUMN IF NOT EXISTS draft_state jsonb;`  
**Status:** Addressed — migration 079 applied to dev 2026-05-24.

---

### [2026-05-23] — Finding #20: `pools` column drift — `created_at` missing from dev; `display_order` nullable in prod

**Severity:** Low  
**Finding:** Direct schema inspection (2026-05-24) revealed the original finding was incorrect. Actual drift:  
- `pools.created_at` — EXISTS in prod (`timestamptz NOT NULL DEFAULT now()`), **completely missing from dev**. Any dev code or test that reads `created_at` from `pools` will fail with "column does not exist".  
- `pools.display_order` — `NOT NULL` in dev, **nullable in prod** (default 0). Inverse drift; low practical risk since all app writes provide this value and the default is 0.  
- `pools.division_id` — originally claimed nullable in prod; **actually NOT NULL in both environments**. The original schema snapshot was wrong.  

**Tables affected:** `pools`  
**Recommendation:** Two-part migration 081 (`supabase/migrations/081_pools_nullability_prod.sql`):  
- Part A (dev only): `ALTER TABLE pools ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();`  
- Part B (prod only, optional): backfill NULLs then tighten `display_order` — run pre-check first: `SELECT COUNT(*) FROM pools WHERE display_order IS NULL;`  
**Status:** Addressed — Migration 081 Part A applied to dev 2026-05-24 (added `created_at`). Migration 081 Part B applied to prod 2026-05-24 (tightened `display_order` NOT NULL). Both environments verified clean via `validate_db_state.sql` — 19/19 checks passing on prod, 18/19 on dev (check 19 expected FAIL on dev — no duplicates, just auto-named constraints).

---

### [2026-05-24] — Finding #21: Residual duplicate FK constraints on `games.division_id` and `games.away_team_id` (prod only)

**Severity:** Low  
**Finding:** Migration 080 cleaned up `*_tournament_id_fkey` duplicates on six tournament sub-tables, but missed two additional duplicate FKs on `games` pointing to non-tournament tables. Live schema inspection confirms prod has both constraints on each column:  
- `games.division_id` → `games_division_id_fkey` (auto-named) AND `fk_games_division` (explicit) — both point to `divisions.id`  
- `games.away_team_id` → `games_away_team_id_fkey` (auto-named) AND `fk_games_away_team` (explicit) — both point to `teams.id`  

Dev has only the auto-named versions (`games_*_fkey`), which is correct for dev. Prod should keep only the explicit `fk_*` names to match its convention. `games.diamond_id` does NOT have this problem — prod has only `fk_games_diamond`.  
**Tables affected:** `games` (prod only)  
**Recommendation:** Migration 082 (prod only): `DROP CONSTRAINT IF EXISTS games_division_id_fkey` and `DROP CONSTRAINT IF EXISTS games_away_team_id_fkey`. Keep `fk_games_division` and `fk_games_away_team`.  
**Status:** Addressed — Migration 082 applied to prod 2026-05-24. `games_division_id_fkey` and `games_away_team_id_fkey` dropped. `fk_games_division` and `fk_games_away_team` retained. Run `validate_db_state.sql` check 19 to confirm.

---

### [2026-05-23] — Finding #12: Duplicate indexes on `org_audit_log` in prod

**Severity:** Low  
**Finding:** Prod has two indexes on `org_audit_log(org_id, created_at DESC)`: `idx_audit_log_org` and `idx_audit_org`. Both index identical columns with identical sort. The duplicate adds write overhead on every audit event insert (which fires frequently during platform admin operations) and wastes storage.  
**Tables affected:** `org_audit_log` (prod only)  
**Recommendation:** Drop the auto-named or older duplicate (`idx_audit_org` or whichever was created first) in a cleanup migration applied to prod only. Confirm the remaining index satisfies all existing query plans before dropping.  
**Status:** Addressed — migration 080 applied to prod 2026-05-24. `idx_audit_org` dropped, `idx_audit_log_org` retained. Verified via `validate_db_state.sql`.

---

### [2026-05-23] — Inconsistent FK naming: `organization_id` vs `org_id`

**Severity:** High  
**Finding:** The `tournaments` table uses `organization_id` as the FK to `organizations.id`. Every other module uses `org_id`. This inconsistency means any code that dynamically resolves tenancy must special-case the tournaments module, and it increases the risk of a missed filter.  
**Tables affected:** `tournaments`  
**Recommendation:** Add a migration that renames `tournaments.organization_id` → `tournaments.org_id` (add column, backfill, update all queries, drop old column in a follow-up migration after confirming no code references it). Update RLS policies and indexes at the same time.  
**Status:** Addressed — Fully complete as of 2026-05-23 (dev and prod). Migration 072 added `org_id`, backfilled, constrained NOT NULL, indexed, updated `can_access_tournament()` RLS helper, and recreated INSERT policy. Migration 073 dropped the legacy `organization_id` column. All ~37 app code call sites updated. `tournaments` now uses `org_id` consistently with all other modules.

---

### [2026-05-23] — Tournament sub-tables have no direct `org_id` — 2-hop RLS chain

**Severity:** High  
**Finding:** Tables `divisions`, `games`, `teams`, `diamonds`, `pools`, `contacts`, `resources`, `rules`, `rule_items`, and `announcements` all scope to a tournament via `tournament_id` but carry no `org_id` column. Multi-tenant isolation depends entirely on a 2-hop join: `table → tournaments → organizations`. RLS policies on these tables must join through `tournaments` to enforce org scoping — if any policy is misconfigured, cross-org data leakage is possible. Query performance also suffers on org-wide lookups.  
**Tables affected:** `divisions`, `games`, `teams`, `diamonds`, `pools`, `contacts`, `resources`, `rules`, `rule_items`, `announcements`  
**Recommendation:** Evaluate adding a denormalized `org_id` column to at minimum `games` and `teams` (the highest-traffic tables). For lower-traffic tables, document the explicit RLS join requirement and add a comment to each table's migration file. Do not add `org_id` unless a query actually needs it — but audit each RLS policy to confirm the join is present.  
**Status:** Accepted Risk — Decision 2026-05-23. The `tournaments` table is tiny (5–20 rows per org, ever) and the join cost is negligible — structurally different from the financial/league findings we fixed. The `can_access_tournament()` SECURITY DEFINER function (updated in migration 072) already collapses the RLS chain to a single function call for all sub-tables. Adding `org_id` to `games` (the highest-write table — scorekeeper updates fire constantly during tournaments) would introduce permanent write overhead and a new drift failure mode with no meaningful RLS or query benefit. All platform-admin cross-org queries use `supabaseAdmin` (service role, bypasses RLS) anyway. The Low findings #7–9 (`contacts`, `announcements`, `resources`) are closed on the same basis.

---

### [2026-05-23] — `teams.players` column — likely untyped denormalization

**Severity:** Medium  
**Finding:** The `teams` table has a `players` column. From the schema snapshot alone the type is unknown. If this is an integer (player count), it may become stale vs actual roster data. If it is a JSON array or text list of player names, it will become a maintenance liability as roster features grow.  
**Tables affected:** `teams`  
**Recommendation:** Confirm column type. If it is a player count, rename to `player_count` and document that it is a cached value (add a trigger or app-layer update rule). If it is a JSON player list, plan to deprecate it in favour of a proper `tournament_roster_players` table before any roster feature ships.  
**Status:** Accepted Risk — Investigated 2026-05-23. Column is `jsonb NOT NULL DEFAULT '[]'` — typed as `Player[]` (`{id, name, number, position}`) in `lib/types.ts`. **The column is vestigial:** no registration form writes to it, every insert path uses `players: []`, no admin or public UI reads or displays the data. The coaches portal `.players` references are for `rep_roster_players` via a separate API — unrelated. Risk level: Low in practice. **Do not build any new feature on this column.** Before shipping any tournament player-roster feature, drop this column and introduce a proper `tournament_roster_players` table. No migration needed now.

---

### [2026-05-23] — `league_games` has no `org_id` — 2-hop chain via `season_id`

**Severity:** Medium  
**Finding:** `league_games` scopes to `league_seasons` via `season_id`. `league_seasons` holds `org_id`. This is a 2-hop chain, same pattern as tournament sub-tables. For a query like "all games for org X in date range Y" the planner must join through `league_seasons`. As season and game counts grow this becomes a performance concern.  
**Tables affected:** `league_games`  
**Recommendation:** Add `org_id` to `league_games` with a backfill migration (derive from `league_seasons`). Index it. Update RLS policy.  
**Status:** Addressed — `org_id` (NOT NULL) added in migration 075 (`supabase/migrations/075_league_games_org_id.sql`), applied to dev and prod 2026-05-23. Backfilled from `league_seasons`. Index `league_games_org_idx` added. Org-member SELECT policy simplified to direct column lookup. Public "active seasons" policy left unchanged (status-based, not org-scoped).

---

### [2026-05-23] — `rep_player_dues_installments` has no `org_id` — 3-hop chain

**Severity:** Medium  
**Finding:** `rep_player_dues_installments` → `rep_player_dues_schedules` (via `schedule_id`) → `org_id`. This is a 3-hop chain. Any platform-admin or cross-org query on installments requires two joins before reaching tenancy context.  
**Tables affected:** `rep_player_dues_installments`  
**Recommendation:** Add `org_id` (and `player_id`, `team_id` if not already present) to `rep_player_dues_installments` as denormalized filter columns. Derive values from the schedule row at insert time. This makes direct RLS possible and speeds up common queries.  
**Status:** Addressed — `org_id` (NOT NULL) and `team_id` (nullable) added in migration 074 (`supabase/migrations/074_rep_installments_org_id.sql`), applied to dev and prod 2026-05-23. Backfilled from `rep_player_dues_schedules`. Indexes `rep_player_dues_installments_org_idx` and `_team_idx` added. SELECT policies simplified to direct column lookups (no more 3-hop join).

---

### [2026-05-23] — `rep_allocation_installments` has no `org_id` — 2-hop chain

**Severity:** Medium  
**Finding:** `rep_allocation_installments` → `rep_allocation_splits` (via `split_id`) → then `org_id` is on `rep_allocation_splits`. Similar to the dues installments issue above.  
**Tables affected:** `rep_allocation_installments`  
**Recommendation:** Same as dues installments — add denormalized `org_id` at the installment level.  
**Status:** Addressed — `org_id` (NOT NULL) and `team_id` (nullable) added in migration 074 (`supabase/migrations/074_rep_installments_org_id.sql`), applied to dev and prod 2026-05-23. Backfilled from `rep_allocation_splits`. Indexes `rep_allocation_installments_org_idx` and `_team_idx` added. SELECT policies simplified to direct column lookups (no more 2-hop join).

---

### [2026-05-23] — `contacts` table is tournament-scoped only — no league or rep equivalent

**Severity:** Low  
**Finding:** The `contacts` table has a `tournament_id` column, making it tournament-module-specific. The league and rep team modules likely store contact info inline (e.g. `league_registrations.guardian_email`, `rep_roster_players.guardian_email`). As the platform grows, a shared `org_contacts` or `people` table may be needed to avoid duplicate contact records across modules.  
**Tables affected:** `contacts`, `league_registrations`, `rep_roster_players`, `rep_tryout_registrations`  
**Recommendation:** No immediate action needed. Monitor: if guardian/contact deduplication becomes a user request, plan a shared contacts table. Flag this before building any cross-module communication or CRM feature.  
**Status:** Accepted Risk — Same basis as Finding #2. These are intentional module boundaries, not scoping bugs. Revisit if/when a cross-module CRM or contacts feature is planned. ⚠ **Superseded and widened by Finding #35 (2026-08-17):** this finding scoped the problem too small. The issue is not that contacts are per-module — it is that a person has no row anywhere in the schema, and identity travels as an email string across 30 tables. Read #35, not this one.

---

### [2026-05-23] — `announcements` is tournament-scoped only — no league equivalent

**Severity:** Low  
**Finding:** `announcements` is scoped to `tournament_id`. The league module has a `league_notification_log` but no `announcements` equivalent. If the platform adds a league announcements feature, a new table will be needed — or `announcements` should be refactored to support multiple entity types (tournament, league, org-wide).  
**Tables affected:** `announcements`  
**Recommendation:** Before building league announcements, decide: (a) add a `league_id` nullable column to `announcements` and make `tournament_id` nullable, or (b) create `league_announcements` as a separate table mirroring the structure. Option (b) is simpler and lower risk.  
**Status:** Accepted Risk — No league announcements feature planned. Flag this finding when it hits the roadmap; option (b) is the preferred approach.

---

### [2026-05-23] — `resources` is tournament-scoped — no shared resource pattern

**Severity:** Low  
**Finding:** `resources` (label, url, display_order) is scoped to `tournament_id`. If the platform ever adds org-level or league-level resource links, the table will need extension.  
**Tables affected:** `resources`  
**Recommendation:** No action now. Note for future: a `resource_type` + polymorphic `entity_id` column could generalize it. Flag before building any non-tournament document/link feature.  
**Status:** Accepted Risk — No non-tournament resource feature planned. Flag before building one.

---

## Advisory Notes

---

### [2026-05-24] — Advisory: `team_entitlements`, `team_org_links`, `team_workspace_claims` — RLS-enabled but no client policies defined

**Severity:** Advisory  
**Finding:** All three team workspace foundation tables (`team_entitlements`, `team_org_links`, `team_workspace_claims`) have RLS enabled but zero client-facing policies. Access is intentionally service-role-mediated — all app routes use the service role client, so the RLS enforcement layer is bypassed entirely. Migration 065 documents this explicitly: *"Keep new foundation tables service-role/API mediated until product routes are built."* The standalone Team workspace has now shipped and this pattern is confirmed correct for the current implementation. No RLS failures have been observed.  
**Tables affected:** `team_entitlements`, `team_org_links`, `team_workspace_claims`  
**Recommendation:** These tables must never be queried from a client-side Supabase instance (`createClientComponentClient`, `createServerActionClient`, etc.) — only service role. Before adding any coach portal, team owner, or org admin direct DB access to these tables, write explicit RLS SELECT/INSERT/UPDATE/DELETE policies first and run `/dba` to review them. Pattern reference: migration 071 (lineup tables) shows how to write coach + org admin write policies with `WITH CHECK` clauses.  
**Status:** Advisory — Deliberate design, confirmed correct for current implementation. Flag before any client-side direct DB access is added to these tables.

---

### [2026-05-23] — Good: `org_overrides` design

The `org_overrides` table (type, value, expires_at, revoked_at) is well-structured for time-bounded platform admin overrides. The soft-revoke pattern (`revoked_at`) is preferable to hard deletes for audit purposes. This pattern should be followed for any future override or feature-flag tables.

---

### [2026-05-23] — Good: dual audit log pattern

`org_audit_log` (org-scoped actions) and `platform_audit_log` (platform admin actions) are correctly separated. This avoids org admins seeing platform-level operations and keeps audit trail queries efficient per scope. Maintain this separation for all new audit events.

---

### [2026-05-23] — Good: rep financial table normalization

The three-level rep financial structure — `rep_cost_allocations` → `rep_allocation_splits` → `rep_allocation_installments` — and the parallel `rep_player_dues_schedules` → `rep_player_dues_installments` — is well-normalized for complex payment flows. The `org_id` denormalization gap (Findings #5 and #6) has been addressed in migration 074.

---

### [2026-05-23] — Watch: Stripe billing tables not yet reviewed

`organizations` has `stripe_customer_id`, `stripe_subscription_id`, `subscription_status`. The Stripe integration plan (see `memory/project_stripe_plan.md`) will add additional tables. When those migrations are written, run `/dba` to review before merging.

---

### [2026-05-23] — Advisory: `team_workspaces` dual org FK naming — justified exception, requires documentation

`team_workspaces` has two FKs to `organizations.id`: `workspace_org_id` (the team's primary tenant org) and `billing_owner_org_id` (who pays — may differ). Convention says FK to `organizations.id` should be `org_id`, but a table cannot have two columns with the same name. The descriptive naming here is the correct approach for this case. **`workspace_org_id` must be the RLS tenancy anchor** — all policies on `team_workspaces` and its child tables (`team_org_links`, `team_workspace_claims`, `team_entitlements`) should scope via this column. Confirm RLS policies enforce this. Add a migration comment noting the naming exception.

---

### [2026-05-23] — Advisory: `team_workspace_claims` — no direct `org_id`, 2-hop via `team_workspaces`

`team_workspace_claims` chains to tenancy via `team_workspace_id → team_workspaces.workspace_org_id`. This is a 2-hop chain (same as pre-fix league_games). The table is low-traffic (claim tokens, one-time setup events) so accepted risk is reasonable — but confirm an RLS SELECT policy exists and joins correctly through `team_workspaces` before this module goes to production.

---

### [2026-05-23] — Good: `billing_retained_records` + `billing_retention_intents` — fully audited, clean

**Status: Addressed (advisory)**  
Both tables are defined in migrations 038 + 039. Both have direct `org_id NOT NULL` (FK → organizations.id). Both have RLS enabled with SELECT policies scoped to `org_id` (restricted to org owners). Index coverage is complete: `(org_id, created_at DESC)` on intents, `(org_id, retained_state, retention_until)` on records, plus purpose-specific partial indexes for expiry processing. The `billing_retained_records` unique partial index (`record_type, record_id WHERE retained_state IN ('retained_inactive','pending_purge')`) correctly prevents duplicate active retention entries per record. No findings.

---

---

### [2026-05-23] — Migration 070: missing `org_id` index on `rep_team_lineups`

**Severity:** High  
**Finding:** Migration 070 introduces `rep_team_lineups` with a direct `org_id` column (correct pattern) but does not create an index on it. The column is used in RLS policy `USING` clauses and in tenant-scoped `WHERE` conditions. Without an index, every RLS check and every org-scoped select does a full table scan.  
**Tables affected:** `rep_team_lineups`  
**Recommendation:** Add `CREATE INDEX IF NOT EXISTS rep_team_lineups_org_idx ON public.rep_team_lineups(org_id);` to migration 070 before applying.  
**Status:** Addressed — `rep_team_lineups_org_idx` added in migration 071 (`supabase/migrations/071_rep_team_lineups_rls_fix.sql`), applied to **dev and prod** 2026-05-23.

---

### [2026-05-23] — Migration 070: no write (INSERT/UPDATE/DELETE) RLS policies

**Severity:** High  
**Finding:** Migration 070 creates only `FOR SELECT` policies on both `rep_team_lineups` and `rep_team_lineup_entries`. There are no `INSERT`, `UPDATE`, or `DELETE` policies. Any coach or org-member write via the Supabase client will be denied. The lineup feature will be read-only through the app until write policies are added.  
**Tables affected:** `rep_team_lineups`, `rep_team_lineup_entries`  
**Recommendation:** Add `FOR ALL` (or explicit `FOR INSERT / FOR UPDATE / FOR DELETE`) policies scoped to coaches on their assigned teams, and an admin write policy for org-admin-level access. Pattern: `USING (team_id IN (SELECT team_id FROM rep_team_coaches WHERE user_id = auth.uid())) WITH CHECK (same)`.  
**Status:** Addressed — Six write policies added per table (INSERT/UPDATE/DELETE × coaches + org admins) in migration 071 (`supabase/migrations/071_rep_team_lineups_rls_fix.sql`), applied to **dev and prod** 2026-05-23. `WITH CHECK` on INSERT/UPDATE prevents out-of-scope writes. Org admin policies scoped to `role = 'admin'` in `organization_members`.

---

## Priority Q&A Notes — 2026-05-23

### Q1: `organization_id → org_id` rename timing

**Decision: Do now, before Stripe ships.**  
Stripe tables will reference `organizations.id` directly — no dependency on `tournaments.organization_id`. Delaying the rename only grows the reference surface. Scope confirmed: ~15 call sites in application code + RLS policies in migrations 009 and 024. Use a two-step migration: (1) add + backfill + update code + update RLS; (2) drop old column after prod verification.

### Q2: Medium findings — proactive vs. accepted risk

**Priority order:**
1. **Fix now:** Finding #5 (`rep_player_dues_installments` — 3-hop) and Finding #6 (`rep_allocation_installments` — 2-hop) — financial tables; same migration; RLS correctness risk.
2. **Fix before next league feature:** Finding #4 (`league_games` — 2-hop).
3. **Investigate first:** Finding #3 (`teams.players` type) — run a schema query before deciding; if JSON, escalate to Medium-High.

**Not accepted risk:** 3-hop chains on financial tables do not qualify for accepted risk.

### Q3: Migration order

```
Migration N   — tournaments.org_id rename (Finding #1)
Migration N+1 — rep_player_dues_installments + rep_allocation_installments org_id (Findings #5, #6)
Migration N+2 — league_games org_id (Finding #4)
Migration N+3 — DROP tournaments.organization_id (after N verified in prod)
```

---

## Addressed / Accepted Risk

| # | Short title | Severity | Addressed in |
|---|---|---|---|
| 1 | `organization_id → org_id` rename on `tournaments` | High | Migrations 072+073 — dev + prod (2026-05-23) |
| 2 | Tournament sub-tables: 2-hop RLS chain | High | Accepted Risk (2026-05-23) — `can_access_tournament()` SECURITY DEFINER fn collapses chain |
| 3 | `teams.players` vestigial jsonb column | Medium | Accepted Risk (2026-05-23) — never written, never read; drop before any roster feature |
| 4 | `league_games` no `org_id` — 2-hop chain | Medium | Migration 075 — dev + prod (2026-05-23) |
| 5 | `rep_player_dues_installments` no `org_id` — 3-hop | Medium | Migration 074 — dev + prod (2026-05-23) |
| 6 | `rep_allocation_installments` no `org_id` — 2-hop | Medium | Migration 074 — dev + prod (2026-05-23) |
| 7 | `contacts` tournament-only — no cross-module pattern | Low | Accepted Risk (2026-05-23) — revisit if CRM planned |
| 8 | `announcements` tournament-only | Low | Accepted Risk (2026-05-23) — prefer new table if league feature ships |
| 9 | `resources` tournament-only | Low | Accepted Risk (2026-05-23) — flag before non-tournament doc feature |
| 13 | Missing `org_id` index on `rep_team_lineups` | High | Migration 071 — dev + prod (2026-05-23) |
| 14 | No write RLS policies on lineup tables | High | Migration 071 — dev + prod (2026-05-23) |
| 17 | `games.game_time` — text in dev, time in prod (sort bug) | High | Migration 076 — dev only (2026-05-24) |
| 18 | `games.bracket_id` — text in dev, uuid in prod | High | Migration 076 — dev only (2026-05-24) |
| 10 | `league_practices` missing from dev | High | Migrations 077+078 — dev+prod (2026-05-24) |
| 11 | Duplicate FK constraints on tournament sub-tables (prod) | Medium | Migration 080 — prod only (2026-05-24) |
| 12 | Duplicate indexes on `org_audit_log` (prod) | Low | Migration 080 — prod only (2026-05-24) |
| 19 | `league_seasons.draft_state` missing from dev | High | Migration 079 — dev only (2026-05-24) |
| 21 | Residual duplicate FK constraints on `games.division_id` and `games.away_team_id` (prod) | Low | Migration 082 — prod only (2026-05-24) |
| 15 | `team_entitlements` dual nullable FKs | Medium | Closed — Incorrect finding (2026-05-24). Migration 065 already enforces NOT NULL on both `org_id` and `rep_team_id`. Schema snapshot was wrong. |
| 16 | `team_org_links` no direct `org_id` — 2-hop | Medium | Accepted Risk (2026-05-24) — `linked_org_id` direct FK covers parent org lookups; team-side lookups are service-role mediated |
| 33 | 139 FK columns with no usable index (25+ `org_id`) | Medium | Migration 249 — **dev + prod** (2026-08-17, release `5ae39f10`); recurrence gate built (`npm run check:indexes`) |

---

### [2026-11-26] — A refunded sponsor card payment could put a covered deal back to owing; a pending Stripe refund kept its first dispute flag
**Severity:** High
**Finding:** `club_sponsor_card_refund_finish` (mig 542) and `club_sponsor_card_refund_book` (mig 534) set a paid deal to invoiced whenever the refunded payment came back in full, even when other standing payments covered the invoice. 542 also asked the deal question again on a second refund of one payment, judged `after_lost_dispute` when a pending refund was first seen rather than when it succeeded, and reported a bounced after-lost-dispute refund as booked. Locking (deal → payment → refund), SECURITY DEFINER grants, the CHECK, the fiscal-year lock, re-runnability and the notification index rebuild were reviewed and hold. Advisory: `fee_refund_entry_id` and `finished_by` have no index (small table, same as the sibling entry columns). Before applying 542 to prod, recount open duplicate notices: its unique index fails (and the migration rolls back) if any exist.
**Tables affected:** club_sponsor_deal_refunds, club_sponsor_deal_payments, club_sponsor_deals, notifications
**Recommendation:** Compare the standing sum with the invoice total before moving a deal; ask once per payment; judge the dispute flag at success; return wasBooked false for after-lost rows.
**Status:** Addressed — mig 542 revised and applied to dev 2026-11-26 after a rolled-back case run (.probe/fixes-a-542-cases2.sql); production gets it with the promote.

---

### [2026-11-27] — Finding #57: seven elevated functions never fixed where they look names up
**Severity:** Low
**Finding:** Seven SECURITY DEFINER functions owned by postgres had no `search_path` on dev and prod (six executable by anon and authenticated), with unqualified table names. A temporary table is searched before `public`: on dev a look-alike `organization_members` made `is_org_owner` answer true for a made-up person (rolled back). Not reachable today: the API lets no visitor create a table or send SQL, and neither role has CREATE on `public`. Also found: on both databases anon and authenticated hold no table privilege on `organization_members`, `org_audit_log`, `org_member_tournament_assignments`, `pools` or `tournaments`, so the access rules that call these functions are dormant there (`rule_items` is browser-readable). The morning check reports a new advisor finding once, so these standing ones never resurfaced. Still without a path, none elevated (10 on dev): create_accounting_transfer, obs_severity_rank, record_error_event, enforce_guardian_cap, stamp_rep_tryout_first_offered, league_game_public_state, place_name_in_typed, place_closure_match, section_range, section_mask_legal. The section and place helpers are SQL functions, and pinning one stops Postgres inlining it, so check their callers before pinning them.
**Tables affected:** organization_members, org_audit_log, org_member_tournament_assignments, pools, rule_items, tournaments, pool_slots (function settings only)
**Recommendation:** `SET search_path = public, pg_temp` on the seven, plus `league_game_snapshot` (the 2026-11-27 warning). Any later CREATE OR REPLACE of one of them must carry the SET clause.
**Status:** Addressed — mig 554 applied to dev 2026-11-27; production gets it with the promote, after 552 (MANUAL_PROD_STEPS.json).
**Follow-up 2026-11-28 (owner: "yes, apply to dev and commit"):** mig 564 pins the four closure and field-part helpers (new on production in the 2026-11-27 morning report), applied to dev. Callers checked first, as above. Dry run, rolled back: all 8,280 grid answers identical, and the five rolled-back field-part and closure checks matched their baseline before and after applying. Cost of losing inlining, per 100,000 calls on dev: `section_range` 30 → 614 ms, `section_mask_legal` 29 → 587 ms, `place_closure_match` (its worst branch) 130 → 4,427 ms, about 44 µs a call; the floor's index rebuilt in 78 ms over 1,770 slots. Accepted: the place helpers run only in a closure press (places × that press's games: 10 × 1,000 would be about 0.4 s). Still without a path, none elevated (6 on dev): create_accounting_transfer, enforce_guardian_cap, league_game_public_state, obs_severity_rank, record_error_event, stamp_rep_tryout_first_offered. Production: with the next promote.

---

### [2026-11-28] — Finding #58: Migration 561 review (Start over, Generate the rest)
**Severity:** Low
**Finding:** `league_division_start_over` and `league_games_rest_save` (Scheduling end to end Stage 3) take the division's schedule lock, scope every read and write to org → season → division, and are service-role only; no table or column changes. Three things found: (1) both pinned `search_path` to `public` alone, not `public, pg_temp` as Finding #57 set; (2) the rest's save trusted the payload's slot ids — not checked to be the division's own `games` uses this season, nor distinct within one save (the route builds the payload from the server's own read, so not reachable over HTTP; the same trust as 552's `league_games_generate_save`); (3) the `taken` check holds only against writers that take the lock — a single hand move (the game route's direct update) does not, so the two meeting in the same instant can leave two games on one slot. Also noted for the owner: Start over deletes every game of a draft division, a completed one with its scores too (they cascade), as the single-game delete already does.
**Tables affected:** league_games, league_slot_uses, league_game_scores, league_game_changes
**Recommendation:** (1) and (2) fixed in the file: `search_path` is `public, pg_temp`, and the rest's save refuses `changed` when a slot is not the division's `games` use this season or is named twice. (3) accepted: Schedule health names the clash, and moving the hand move under the lock belongs with Stage 5 (Moving a game). Start over and played games is an owner call, recorded in the Stage 3 hand-off.
**Status:** Addressed (1, 2: re-applied to dev 2026-11-28 at the owner's word; production before the promote that ships Stage 3, MANUAL_PROD_STEPS.json) · Accepted Risk (3). Start over and played games ruled by the owner 2026-11-28: it still removes every game, and its question says how many have scores.

---

### [2026-11-29] — Finding #59: Migration 567 (coaches trade practices like for like) designed before it was written
**Severity:** Advisory
**Finding:** Club schedules Stage 4 Session 4B's proposed shape (plan `SCHEDULE_FIELDS_SAME_TIME_TRADES_PLAN.md`, Session 4B) settled before the migration. Multi-tenant: both new tables carry `org_id` (FK, indexed); every FK is indexed; RLS on, service role only; enums are CHECKs with explicit names; the switch is a NOT NULL column with a default. Four calls: (1) **rows per practice and side, not per pair** — the proposed `club_schedule_trade_pairs` (two slot columns) could not hold "a slot in at most one open trade, on EITHER side" with a partial unique index; one row per practice and side (`club_schedule_trade_slots`, UNIQUE (trade, week, side)) does, with a second index for one open trade per practice. (2) **Ending when a practice in a trade changes: on read** (`club_schedule_trade_sweep`), not by amending the seven functions that write slots and practices — each a large function-only production step and a regression risk, and a writer missed now or added later would leave an open trade standing silently; the end condition is a state comparison, and the accept re-checks it under the lock. (3) **Fact 2 refused (`leftover`)**: the receiving team's own cancelled practice on the slot it receives survived `club_practice_retire` only because its coach worked on it; deleting loses that work, reusing grafts an old date's answers onto a new practice. (4) `coach_trades_on` keeps the plan's name rather than an `is_*` prefix, matching its table (`changed_since_sent`, `locked`).
**Tables affected:** club_schedules, club_schedule_trades, club_schedule_trade_slots, club_schedule_slot_teams, rep_team_events, club_schedule_hand_back_slots, notifications (indexes)
**Recommendation:** Built as above (mig 567's header records the rulings). The accept's practice move is ONE update statement so each side reads the other's place words from the statement's starting snapshot. `/review` in Session 4E on the step, the checks and the endings.
**Status:** Addressed (applied to dev 2026-11-29 at the owner's word; `tests/sql/coach-trades-fixture.sql` 8/8; production before the promote that ships Stage 4's code, MANUAL_PROD_STEPS.json).

---

### [2026-11-29] — Finding #60: The hand move goes under the division's schedule lock (Scheduling end to end Stage 5), designed before it was written
**Severity:** Low
**Finding:** Closes Finding #58 (3). A game moved, given a new date, put back on, or added by hand onto a division game slot writes outside `league_schedule:<division>` (the game route's `updateLeagueGame` / `createLeagueGame`, or `league_game_club_write` when it carries a score, which locks only the row), so it can meet `league_games_rest_save` or another hand move on one slot. Shape settled: (1) `league_game_club_write` (same signature, so its grants stand) becomes the write for every patch that names a non-null `slot_use_id`, score or not (it already stamps only when the score changed): it reads the game's division unlocked, takes the division's advisory lock, THEN the row (`FOR UPDATE`) — the order mig 409/411/413/561 use, and the coach score functions take no advisory lock, so no cycle — and refuses `taken` when the slot is no longer one of that division's `games` uses this season or another live game (`scheduled`/`completed`, dated) holds it. `search_path` pinned to `public, pg_temp` (Finding #57). (2) A new service-role `league_game_add_by_hand(org, season, division, row jsonb)` replaces the Add route's direct insert (its only caller): the same lock and check when a slot is named. (3) The JS booking check stays outside the lock: two hand writes onto a place that is NOT game time can still meet, as today (Schedule health names the clash); the slot race closes for every writer that names a slot. (4) Not touched: Undo, Close a place, Publish, Send (already locked).
**Tables affected:** league_games, league_slot_uses, league_game_scores
**Recommendation:** Build as above in one migration; the window answers `taken` by reading the season again and opening the open-times list. As built (after `/simplify`, 2026-11-29): the "taken" test is one STABLE helper, `league_slot_taken`, both writes ask; `league_game_club_write` is the route's ONE write for every PATCH (the plain `updateLeagueGame` path is gone from it); Add game's function returns the new row. The pool the save's booking check reads and the open-times rule's pool are one reader (`readLeagueBookingPool`, lib/league-venue.ts, now paged). Not done (`/simplify`'s altitude lens): picking the side under the lock — on a split field a race refuses `taken` though the other side is free; rare, and the list then offers it again.
**Status:** Addressed (mig 570, applied to dev 2026-11-29 at the owner's word; production before the promote that ships Stage 5's code, MANUAL_PROD_STEPS.json). `/review` (2026-11-30) left the file as written. Accepted there: this function takes the division lock before the row while `club_schedule_apply_changes` (mig 553) row-locks games (the use re-key cascades) before it asks for the lock, so the two in the same instant can deadlock (Postgres aborts one; retried, nothing corrupted); `league_slot_taken` does not lock the use row, so a use re-assigned mid-save is not caught; `league_game_undo` and Put all back do not ask the test.

---

### [2026-11-30] — Finding #61: Stage 5 give and take — the trade's bill, credit and baseline ride a `club_schedule_sends` row of kind 'trade' (mig 574), designed before it was written
**Severity:** High
**Finding:** Club schedules Stage 5 Session 5B's proposed shape (plan `SCHEDULE_FIELDS_SAME_TIME_TRADES_PLAN.md`, "Stage 5 build prompt, Sessions 5B–5E"; proposal `.probe/s5b/shape.md`) settled before the migration. (1) **Option S, not trade_id source columns:** a trade that moves money lands ONE `club_schedule_sends` row of kind `'trade'`, written complete and landed (`sent_at = clock_timestamp()`): `allocation_id` = the billed team's new bill, `team_values` = the latest landed final/changes/bill/trade row's values ± the cents (read in SQL under the schedule's lock; never negative — a rounding cent clamps at 0, within the owner's 2026-11-30 "Accept the cent"; never a key removed, as a missing key reads "new to the bill"). The credit's `send_id` and the request's `club_schedule_send_id` point at it, so `club_schedule_bill_pool`, `club_hand_back_room`, `club_credit_apply`, `club_request_reverse`, the request guard trigger, the one-source CHECK and the TS pool readers need no change; trade_id columns would have touched about twelve places and still had no honest baseline (editing a landed row rewrites a record; summing trades in `lastSends` is a second baseline rule). Readers that learn the kind: the kind CHECK; `club_schedule_send_claim` (its 60-second `just_sent` guard skips 'trade', and it refuses any kind but the four a send makes); `lastSends` (`told` takes it; `last`, `practicesTold` and `review` skip it — house league's cutoff untouched); `sendLog` (skips it); `creditsBySplit` (a trade credit reads "changes" until 5C words it from the send's kind). `SendKind` stays four values. (2) **The `over_line` way past** is a transaction setting (`app.club_trade_over_line`) wrapping `club_allocation_create`'s unchanged IF, set only around the accept's one call — `set_config` is no exposed RPC and each RPC is its own transaction (as `app.club_money_step`); the IF's text is byte-identical, so `check:club-money-atomicity`'s mutation regex still matches. Not a split of the function. (3) **Leftover practices:** a give brings the receiving team's own cancelled practice on that slot back through `club_practices_write`'s ON CONFLICT reinstate (Send the changes' own rule since mig 326); only a non-cancelled practice of the taker's refuses (`leftover`). Like and uneven trades move in place and keep Finding #59 (3). (4) `club_schedule_trade_owed` joins the needs-attention indexes now (the live list diffed first: equal to mig 567's). **Money-step hazards coded against:** every refusal before the first write, only RAISE after it; the new bill goes through `club_bill_file_shares`; the pool and P2's cap read before any write; the billed team's payments must sum to the cents; a trade never writes bill rates (the server refuses a money offer on a slot whose permit has no kept rate); a fully paid giver's request has no closed-year check (parity with Send the changes, accepted). Concurrency: the late bill and Send the changes take the schedule lock first and bump `version`, so a waiting offer ends `repriced` or `changed`.
**Tables affected:** club_schedule_sends, club_schedule_trades, club_schedule_trade_slots, club_schedules, rep_allocation_credits, rep_team_payment_requests, rep_cost_allocations, notifications (indexes)
**Recommendation:** Built as above (mig 574's header records the rulings): every constraint and index named (`club_schedule_trades_kind`, `_like_free`, `_unbilled_free`, `_send_accepted`, `_send_idx`, `club_schedule_sends_trade_landed`); the old offer and accept signatures dropped (no overload left for PostgREST to choose between). Run `check:club-money-atomicity` on dev after the apply. ⚠ Readers that join `club_schedule_trade_slots.team_id` for the asked team (`lib/club-schedule-coach.ts`, `lib/club-schedule-server.ts`) must take a give's asked team from `club_schedule_trades.asked_team_id` (Session 5C/5D).
**Status:** Addressed (mig 574 applied to dev 2026-11-30 at the owner's word; `tests/sql/coach-gives-fixture.sql` 12/12 with two mutations caught, `tests/sql/coach-trades-fixture.sql` 8/8 on the new signatures, `check:club-money-atomicity` clean; production before the promote that carries Session 5B's code, MANUAL_PROD_STEPS.json). Found while checking: the atomicity check's mutation "send the changes: a lost Sunday is credited in the step" is BROKEN on dev (its copy of `club_schedule_apply_changes` uses the 11-argument list from before mig 392, so the call is ambiguous) — predates 574, left for its own fix at the owner's word.

### [2026-11-30] — Finding #62: A house league season's own time is a club schedule marked with its season (Scheduling end to end Stage 6), designed before it was written
**Severity:** Medium
**Finding:** Ruling 11 ("Add time of our own") needs time a league admin adds at a place the club holds no permit for. Three shapes were weighed. (1) **A separate league-time table: rejected.** It is a second model of the club's time (standing rule `CLUB_PERMITS_AND_SCHEDULER_PLAN.md` line 219), and the clash pool, the club's builder and Find the time (`lib/club-schedule-server.ts:584-601`, final slots join the pool) would stop seeing the field. (2) **A plain club schedule, final, no permit, `club_schedule_slot_programs` = `house_league` (the plan's recommendation): every reader works unchanged** (`liveHouseLeagueSlots`, `lib/league-time-server.ts:51-56`; Generate games, Practice time, the open times list, the Overview summary, the club calendar; rep coaches never see it, `club-schedule-coach.ts:163-169` reads `slot_teams!inner`). `org_time_blocks_one_owner` already allows a block with `schedule_id` set and no permit. **But nothing can tell it from the club's time:** the window says "Given by the club in", a practice on it is locked `from_club` (any slot-linked practice, `HLAPI/practices/[practiceId]/route.ts:43-45`), the final send rings `house_league_time_given` and deletes the season's ask (`lib/club-schedule-send.ts:1218-1224`), and undivided time counts for every season whose dates hold it (`houseLeagueSlotCount`, `league-time-server.ts:75-90`). (3) **Chosen: (2) plus `club_schedules.league_season_id`.** Null = the club's time, exactly as today. Set = that season's own time (owner ruling S6·2: one season, never the every-season rule). No table carried a season before; only `league_slot_uses.season_id` did, after division.
**Tables affected:** club_schedules (new column), org_time_blocks, club_schedule_slots, club_schedule_slot_programs, league_season_time_asks (reader only)
**Recommendation:** `club_schedules.league_season_id uuid null references league_seasons(id)`; a named partial index where not null; a same-org check in a trigger on the `club_schedules_part_check` pattern (the season's `org_id` equals the schedule's); a named CHECK that a season's schedule is not a part (`part_of_schedule_id is null`) and is never `in_review`. **ON DELETE: decide at the migration from the season delete paths, never SET NULL** (that would turn a season's own time into the club's without a word); RESTRICT unless every season delete path already removes its time. The one definition filters `league_season_id is null or = {season}` wherever a season is known; readers with no season (the club calendar, the clash pool, the builder) keep reading every final schedule, which is what holds the school field against double booking. The write is a new house-league route gated on `run` + the scheduler plan, never `resolveScheduler` (owner/admin, `club-schedule-server.ts:132-147`). It reuses the schedules route's save-then-finalize path with the bell and the ask skipped for a season's schedule. Its permit refusal reads permits with a read that throws, never the swallowing forms in `lib/permit-lookup.ts:272-291`. The name is made from the place and the season, so check `club_schedules`' name rule. Data dictionary + snapshots in the same unit of work.
**Status:** Open (accepted by the owner's rulings 2026-11-30, S6·1 to S6·9 all A; to be written in Session F's build, applied to dev at the owner's word)
**Migration review (2026-11-30, mig 575 written, not applied): apply-ready.** ON DELETE settled as **CASCADE**, from the delete paths: `deleteDraftLeagueSeason` (a draft with no teams, games, registrations, emails or book), the start-from rollback of a season just made, `preview_clear_sample` (mig 540:345 deletes `league_seasons` and never `club_schedules`, so RESTRICT would have failed a preview club's clear the day it held own time) and the org cascade. In each the season's own time has nobody else to belong to, and everything under `club_schedules` already cascades (blocks, dates off, slots → programs → uses, events, sends, replies, hand backs, rates, trades). RESTRICT was rejected for that reason; SET NULL stays forbidden. The same-org trigger, the immutable mark, the "no part on a season's schedule" rule, the own-shape CHECK (no part, never `in_review`, no `started_from_permit_id`, no `bill_plan`) and the block trigger (no `from_permit_id`) are on the `club_schedules_part_check` pattern, search_path pinned, revoked. `org_venues_name_once` (`org_id, lower(btrim(name))`, archived included) is safe: 0 duplicate names on dev and production, counted. **For the build (advisory):** (a) the database floors raise bare exceptions, so the club's Schedules actions that a season's own schedule cannot take (send for review, Add time as a part, a bill, and a start-from copy, which would turn own time into a club draft) must be absent or worded before they reach it; (b) the venue routes word `23505` on `org_venues_name_once` and compare names as the index does (trimmed, case-folded); the seeds were checked the same day (seed-club-fixture, seed-prospect-demo, prospect-demo-rep, seed-on-sale-pictures-extras look the name up before inserting; seed-generate-walk deletes its venue first), so none inserts a name twice; (c) the SQL fixture (trigger, CHECKs, CASCADE) runs on dev after the apply; (d) data dictionary + snapshots after the apply.

---

### [2026-11-30] — Finding #63: Migration 577 (the save marks a season's own time) review
**Severity:** Low
**Finding:** Found at Session F's build: mig 575's trigger refuses the season mark on an UPDATE (`UPDATE OF league_season_id`), and `club_schedule_save` never wrote `league_season_id` on its INSERT, so a season's own time could not be saved marked. 577 replaces the save. **Diffed against the LIVE dev definition** (`pg_get_functiondef`, the only overload; no migration after 544 replaced it): the body is 544's exactly apart from the insert's column list and one value, `nullif(p_data->>'leagueSeasonId', '')::uuid`. Absent key or JSON null → null, `''` → null (the club's time, as before); a non-uuid string raises 22P02 and the whole save rolls back. The UPDATE branch and the closing version update never touch `league_season_id`, `org_id` or `part_of_schedule_id`, so 575's trigger does not even fire on them and the mark cannot be set or changed through the save. On the insert, 575's trigger checks the season is the club's; its CHECK holds because a new row is `state` 'draft' (default), `bill_plan` null (no default), and the one caller (`lib/league-own-time-server.ts:229-233`) sends `startedFromPermitId: null`, no `partOfScheduleId`, and `permitId: null` on the block for own time (`:105`, `:128` sets a permit only for the club's give). Security definer, revoke/grant to `service_role` only and the signature match the live function. The one difference worth making: the live save pins `search_path = public`, not `public, pg_temp`.
**Tables affected:** club_schedules (function `club_schedule_save` only)
**Recommendation:** Pin `set search_path = public, pg_temp` (the Finding #57/#58 practice for any function replaced; no behaviour change, the save makes no temporary tables) — done in the file. Then apply-ready. Production after 575 (`MANUAL_PROD_STEPS.json`). The SQL fixture gains a case after the apply: a save with `leagueSeasonId` marks the insert; a later save with `leagueSeasonId` set to another season leaves the mark unchanged; `''` saves the club's time.
**Status:** Addressed — applied to dev 2026-11-30 at the owner's word (live `search_path=public, pg_temp`); `tests/sql/season-own-time-fixture.sql` 13/13 on dev (case 8 is 577's save). Production after 575 (`MANUAL_PROD_STEPS.json`).

---

### [2026-12-06] — Finding #64: A game length per house-league division (Scheduling end to end ask 13), reviewed before it is drawn
**Severity:** Medium
**Finding:** Gate review, no migration written. Read from live dev `information_schema` / `pg_proc` and counts on both databases.
(1) **Where it lives.** Three shapes were weighed. A column on `league_practice_time` is **rejected**: that row is practice
settings, `practice_minutes` is NOT NULL (a division with games and no practice time would need a fake practice length), the
row is written only by `league_practices_hand_out`, and Start next season copies it only under the practice tick. A sibling
table keyed (season, division) is **rejected**: `league_divisions` is already one season's (`season_id` NOT NULL), so it would
be a 1:1 side table with nothing to hold but one number (mandate 3). **A nullable column on `league_divisions`** sits beside
`games_per_team` (mig 412), the division's other game rule, which Generate games' save already writes and Start next season
already copies with the division (`lib/house-league-start-from-server.ts:99,126`). (2) **No value = today.** NULL means a game
takes its whole slot; no backfill; every division reads NULL the day it ships. **Production holds 0 house-league divisions and
0 games**, so the column reaches no club's data there; dev holds 54 divisions and 142 games. (3) **Existing games carry their
own times** (`scheduled_at`, `ends_at`); nothing in the database derives a game's end from a division or slot, so changing the
length rewrites no row. Which games follow is a product rule, not a cascade. (4) **One game per slot is a rule in SQL, not a
constraint.** `league_games.slot_use_id` → `league_slot_uses(slot_id)` is indexed (`league_games_slot_use_idx`) but **not
unique**. The rule lives in `league_slot_taken(org, season, division, slot, except)`: "taken" = any live game (scheduled or
completed, dated) on the slot use, regardless of its time. It is called by `league_game_add_by_hand` and
`league_game_club_write` (move a game), and `league_games_rest_save` repeats it inline (the `JOIN league_games g ON
g.slot_use_id = s.slot` check). `league_games_generate_save` does not check (it refuses any division that has games).
`club_schedule_apply_changes` (the club's Send the changes carrying a game with its slot) is already **time-aware**: it refuses
a game whose start or end falls outside the slot it moves to, and moves it by the slot's shift, so a game shorter than its slot
survives a carry. (5) **Dev already holds the shape the product cannot make:** 24 slot uses hold two live games (a 180-minute
slot, two 90-minute games; `scripts/seed-prospect-demo.mjs:504`, the Kestrel Bay and Milton demo seasons), and 62 games are
shorter than their slot. On those seasons today, Move a game and Generate the rest read the whole 180-minute slot as taken by
its first game.
**Tables affected:** league_divisions (proposed column), league_games (reader), league_slot_uses (reader), functions
`league_slot_taken`, `league_game_add_by_hand`, `league_game_club_write`, `league_games_rest_save`, `club_schedule_apply_changes`
(reader, no change expected)
**Recommendation:** `league_divisions.game_minutes smallint NULL`, named CHECK `league_divisions_game_minutes_check` (between 15
and 240, matching `practice_minutes`), no default, no backfill; written by the window the owner rules for it (one SQL step
beside `league_season_rules_save`'s `games_per_team` write, or its own); added to Start next season's division copy list. **If
the owner rules that a length cuts a slot into several games**, `league_slot_taken` becomes an overlap test (a live game on the
slot use whose [start, end) overlaps the new one), which changes its signature (two `timestamptz` parameters), so its three
callers are replaced in the same migration, and `league_games_rest_save`'s inline check becomes the same overlap test; pin
`search_path = public, pg_temp` on every function replaced (Findings #57/#58). No new index: the existing partial index on
`slot_use_id` serves the overlap lookup (a slot use holds a handful of games). If the owner rules "shorter than its slot only",
no function changes. `DATA_DICTIONARY.md` (league_divisions) and the snapshots in the same unit of work.
**Status:** Open (accepted by the owner's rulings 2026-12-06, S8·GL1 to S8·GL12 all as recommended: cut slots, so `league_slot_taken` and `league_games_rest_save` become overlap tests; `league_divisions.game_minutes` as recommended; to be written in the build, applied to dev at the owner's word)
**Migration review (2026-12-06, mig 607 `607_a_division_has_a_game_length.sql`, before it is applied):** diffed against the live dev
`pg_get_functiondef` of all five functions. **Verdict: sound, apply.** (1) Column as recommended: `smallint` NULL, `IF NOT
EXISTS`, named CHECK `league_divisions_game_minutes_check` (15 to 240), comment; the table's only trigger is an AFTER DELETE
(sponsor places), so the new writes fire nothing. (2) `league_game_span(start, end)` (new, IMMUTABLE, pinned): `[start, end)`,
or the start instant `[start, start]` when there is no end, so a game with no end still takes its start and two such games at
one start clash (`[start, start)` would be empty and overlap nothing). Dev holds 0 slot-linked games with no end (of 76), so
it changes no answer today. A NULL start would give an unbounded range (overlaps everything, the safe way); every caller
excludes it. (3) `league_slot_taken` gains `p_starts_at, p_ends_at` (DROP + CREATE in one transaction; its only callers are the
two functions replaced beside it, checked in `pg_proc.prosrc`); `p_starts_at` NULL keeps today's rule (any live game takes the
slot). (4) `league_game_add_by_hand` and `league_game_club_write`: bodies identical to live but for the call, which passes the
game's time after the write (a move's patched start and end, else the stored); same signatures, so their grants stand.
(5) `league_games_rest_save`: "a slot named twice" becomes a pair test (`row_number()` pairs on one slot whose spans overlap →
`changed`), and `taken` becomes the span overlap against live games; `game_minutes` is written under the division's lock in
the same transaction as the games. (6) `league_games_generate_save`: unchanged checks, `game_minutes` written in the same
transaction, `search_path` now `public, pg_temp` (was `public`, Finding #57's drift, closed here). (7) Grants: both new
signatures and the helper revoked from PUBLIC/anon/authenticated and granted to service_role. No index needed.
**Fixed in this review:** `scripts/house-league-schedule-publish-check.sql` (3 calls) and
`scripts/schedule-parts-house-league-check.sql` (1) called the dropped four-argument `league_games_generate_save`; they now
pass `NULL::smallint`. **Sequencing (accepted):** dropping the old save signatures means the code and the migration go
together: on dev the new code's Generate saves fail until 607 is applied; on production the migration goes before the code
(MANUAL_PROD_STEPS.json), and between the two the old code's Generate saves would fail, which reaches nothing (production
holds 0 house-league divisions).

### [2026-12-08] — Finding #65: A game on the club's time was deleted when the club took the time away (Scheduling simplicity pass Session B)
**Severity:** High
**Finding:** Read from live dev `pg_get_functiondef`. `club_practice_retire` (mig 326), reached from Send the changes
(`club_schedule_apply_changes`, mig 583) and from a give's accept (`club_schedule_trade_accept`, mig 574), cancels a club-slot
event `club_practice_worked_on` calls worked on and DELETES any other. "Worked on" read only a practice's own fields and the
coach's records; it never read `event_type`, `opponent`, the scores or `result`. Session B lets a coach make the club's practice
a home game (rep ruling 7: "a removal cancels and never deletes"), so a game with a score but no lineup or attendance was
deleted, score and all, when the club removed its slot.
**Tables affected:** rep_team_events (reader), functions `club_practice_worked_on`, `club_practice_retire` (unchanged),
`club_schedule_apply_changes` and `club_schedule_trade_accept` (callers, unchanged)
**Recommendation:** Mig 617: `club_practice_worked_on` also reads `event_type <> 'practice'` (club time arrives only as a
practice; the coach's change to `league_game` is the only way off it, so "not a practice" = "never delete"), a typed opponent,
either score and a result (a practice turned back from a game keeps what was typed). Same signature; `search_path` now
`public, pg_temp` (#57/#58); server-only privileges re-stated. **The change between practice and game needs no migration**: a
guarded field on the coach's events PATCH, written before the waiting trade or hand-back ask is withdrawn, because
`club_schedule_trade_row_stands` already refuses a non-practice row at accept; a concurrent club accept of a waiting hand-back
ask lands the coach's own earlier request (a cancelled game), which is acceptable. Turning back clears `is_scrimmage` in the same
write (`rep_team_events_scrimmage_is_a_game_check`). An offer ANOTHER team made for this practice is declined on the change, so
its sender is not left waiting on an accept that would fail.
**Status:** Addressed — mig 617 applied to dev 2026-12-08; `tests/sql/club-time-home-game-fixture.sql` 5/5 (failed case 2
before the fix); coach-gives 18/18 and coach-trades 8/8 unchanged. Production: MANUAL_PROD_STEPS.json, with Session B's code.

### [2026-12-08] — Finding #66: A practice its coach cancelled could not be passed on, and Take it back would have revived it (Scheduling simplicity pass Session B close, C1)
**Severity:** Medium
**Finding:** Read from live dev `pg_get_functiondef`. Owner ruling C1 (2026-12-08): a cancelled practice on the club's time can be
handed back or given, never traded. Every path refused it: `club_schedule_hand_back` and `club_hand_back_ask` required
`status <> 'cancelled'`; `club_hand_back_events` skipped such a slot (so an ask's Accept handed nothing back);
`club_hand_back_accept` and `club_hand_back_sweep` counted only live practices; `club_schedule_trade_row_stands` (shared by
the offer, accept and sweep of trades AND gives) required `status = 'scheduled'`. Loosening those alone was unsafe:
`club_hand_back_take_back` (mig 330) sets EVERY cancelled practice on the slot back to `scheduled`, so one cancelled before the
hand-back would come back on, and a give's accept calls `club_practice_retire`, which deletes an untouched practice.
**Tables affected:** club_schedule_hand_back_slots (new column `cancelled_before`), functions `club_hand_back_events`,
`club_schedule_hand_back`, `club_hand_back_ask`, `club_hand_back_accept`, `club_hand_back_sweep`, `club_hand_back_take_back`,
`club_schedule_trade_row_stands`, `club_schedule_trade_offer`, `club_schedule_trade_accept`, `club_schedule_trade_sweep`
**Recommendation:** Mig 619. A boolean `cancelled_before` on the hand-back's slot row (no derivable fact can tell "cancelled by
the hand-back" from "cancelled first"); `club_hand_back_events` reads a live practice first, leaves a cancelled one as it is and
returns it as `kept` (not counted in `cancelled`, so the app tells no family again; `club_schedule_hand_back` and Accept pass `kept` on in their own results, added on /review 2026-12-08 after the hand-back first dropped it); the hand-back and Accept write
`cancelled_before` from it; Take it back leaves such a practice cancelled and returns it as `kept`. The row check gains
`p_give boolean default false` (the 7-argument version dropped; every caller passes `kind = 'give'`): a trade keeps refusing.
A give leaves the giver's cancelled practice as `kept` instead of `club_practice_retire`. Every re-created function pins
`search_path = public, pg_temp` (#57/#58/#65) and re-states server-only privileges. Function bodies were generated from the live
definitions by exact substitution and diffed line by line against them.
**Status:** Addressed — mig 619 applied to dev 2026-12-08 on the owner's word; `tests/sql/club-time-cancelled-pass-on-fixture.sql`
7/7 (dry-run rolled back first; re-applied after the /review fix, and the fixture asserts the hand-back's own `kept`), coach-gives 18/18, coach-trades 8/8, club-time-home-game 5/5, check:club-money-atomicity green.
Production: MANUAL_PROD_STEPS.json, after mig 617, with Session B's code.

---

## Trigger checklist — when to re-run `/dba`

- [ ] Before merging any migration that adds a new table
- [ ] Before the Stripe billing migration ships — billing retention tables ✅ clean; `stripe_prices` ✅ clean; remaining Stripe tables not yet written
- [ ] Before slot-first roster Phase 2 ships
- [ ] Before coaching standalone tables ship
- [x] Findings #17+#18 (`games` type mismatches) — migration 076 applied to dev 2026-05-24 ✅
- [x] Finding #19 (`league_seasons.draft_state`) — migration 079 applied to dev 2026-05-24 ✅
- [x] Finding #10 (`league_practices` dev sync) — migration 077 applied to dev 2026-05-24 ✅
- [x] `league_practices` org_id — migration 078 applied to dev + prod 2026-05-24 ✅
- [x] Findings #11 + #12 (prod constraint + index cleanup) — migration 080 applied to prod 2026-05-24 ✅
- [x] Quarterly health check — **completed 2026-08-17** (Findings #33–#39)
- [ ] Quarterly health check (next: 2026-11-17)
- [ ] Before the money book (P4) is built — Finding #34's twin-table consolidation belongs in its scope
- [ ] Before any guardian portal / household statement / consent-audit feature — Finding #35 (`org_people`) is its prerequisite
