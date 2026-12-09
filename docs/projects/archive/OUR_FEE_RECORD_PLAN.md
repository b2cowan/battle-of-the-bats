# Our fee record (per-fee tax record for the online-payment fee) — Implementation Plan

> **CLOSED by the owner 2026-12-08 ("close all three").** Committed 682bdcfb1; migration 604 applied to production 2026-12-05. The "uncommitted" and "production untouched" words below are history. What was left is one line under Chores in TODO.md.

> **Status:** BUILT on dev 2026-12-05 after the owner's "go" (migration 604 on dev only; uncommitted; production untouched). `/accounting` reviewed the plan first and re-checked the build.
> **Created:** 2026-12-05
> **Branch:** dev
> **Item:** Club Stage 12, Board Ready ruling 12 (owner 2026-11-30) and ruling 13's credit record. Not Part 4 of Board Ready, not a Board Ready stage.
> **PM brief:** [OUR_FEE_RECORD_PM_BRIEF.md](OUR_FEE_RECORD_PM_BRIEF.md)
> **Method of record:** `docs/agents/accounting/PLATFORM_FEE_TAX_COLLECTION_METHOD.md` ("The R1 method"); shape of the record:
> `docs/agents/accounting/BOARD_READY_STAGE5_P4_SESSION1_ASKS_REVIEW.md` (ask 12, points 1–6). **Our own tax goes through
> `/accounting`, never from memory** (CLAUDE.md).

## Goal

Write **one row for every online payment FieldLogicHQ takes a fee on**, in the same database transaction that lands the payment: the
fee in cents, the province or country used, the rate, the GST/HST inside the fee (R1: tax is inside the fee, not on top), and the fee
less that tax. Add a **separate credit record** for every time we give a fee back. Nothing a club or family sees changes. The owner
gets a read of it, because **Stripe Tax does not see application fees, so this record is the only source for GST/HST return lines
101 and 103** for the fee.

It does not exist today. Verified in code 2026-12-05 (not trusted from the plans): the only per-charge tax tables are
`platform_charge_tax_records` and `platform_credit_note_tax_records`, keyed by a **Stripe invoice id**, for plans, Premium and old
fee invoices; an application fee is not an invoice. `online_payments` holds the fee amount (`application_fee_amount`, dollars) and
nothing about province, rate or tax.

**Production today (counts only, owner 2026-12-05):** 0 connected clubs, 0 online payments. So nothing is wrong and nothing needs
backfilling; what the record protects is that **every** fee ever taken has its tax written at the charge. The line the owner holds
is "before the first club connects payouts live" (`/accounting` Session 1 asks review, point 3), and paid club events don't open
before it (Part 4 Session 5 gate).

## PM Brief

See [OUR_FEE_RECORD_PM_BRIEF.md](OUR_FEE_RECORD_PM_BRIEF.md).

## What the code does today (read 2026-12-05; a helper's census, every cited line re-opened by me where marked ✔)

**Where a payment becomes paid** (the only places; the guard trigger `online_payments_guard` refuses any other write unless the
transaction flag `flhq.online_payment_write` is on):

| Source (`online_payments.flow`) | Landing function | Paid stamp |
|---|---|---|
| `tournament_team` | `online_payment_land` (latest mig 390) | mig 390:175 |
| `league_signup` (house league) | `online_payment_league_land` (mig 388) | mig 388:111 |
| `sponsorship` (has `sponsor_deal_id`) | `club_sponsor_card_land` (logic mig 533, text mig 599) | mig 599:393 |
| `event` | `club_event_online_land` (mig 584) ✔ | in time :923; **late branch :862** |
| any of the four, when the landing throws | `online_payment_land_failed` (mig 382:748) | marks paid with `land_error`, `landed_at` NULL |

- **There is no `camp` flow** (CHECK is `tournament_team / league_signup / sponsorship / event`, mig 581 ✔). The owner's word "sponsor"
  is `sponsorship` in code; camps are Stage 7, later.
- **The late branch** ✔ sets `status = 'paid'` with `land_error = 'late_payment: …'` and `landed_at` NULL, then inserts a
  `club_event_refunds` row (`reason = 'late_payment'`). The fee WAS taken; the refund returns it. A record must be written here too.
- `online_payment_land_failed` ✔ is the same: money taken, landing failed, status paid. A fee record must be written here too.
- Every caller ends in `landCheckoutSession` (`lib/online-payment-landing.ts:989`): the connect webhook (`checkout.session.completed`,
  `async_payment_succeeded`), the status re-reads on the pay pages, and `settleOverdueDebits` in the daily job. There is no
  `payment_intent.succeeded` handler. Each landing RPC is one transaction and returns `{already:true}` on a repeat (row lock + `landed_at`).
- **Bank debit:** a debit never sets paid until `async_payment_succeeded`, so `paid_at` is the day it **cleared**, not the day it started.
- `club_event_refund_undone` (mig 584:284, 589:377) puts a refunded payment back to `paid` — the record must not be written twice.
- **Not touched by the record:** admin "mark received" paths write `teams.payment_status` / `tournament_team_payments`, not `online_payments`.

**Where our application fee is given back today** (`refundToCard`, `lib/stripe-connect.ts:231`, adds `refund_application_fee: true` only
when asked):
1. **Only one place passes it:** the late club-event payment refund (ruling 13) — `lib/club-event-card-server.ts:474` ✔, called from
   `landEvent` and the refund sweep. It then sets `club_event_refunds.fee_returned_cents` from the **stored** `application_fee_amount`,
   not from Stripe's answer (:506 ✔), once Stripe says the refund succeeded. `club_event_refunds.stripe_fee_refund_id` and
   `fee_return_error` exist and nothing uses them. **This is the hook the credit record hangs on.**
2. **A bank debit that fails before it clears** ✔ (`returnDebit` → `markReturned` → `online_payment_returned`, mig 382): the code says
   "nothing was taken and no book was touched", the row goes `returned`, **never lands, never gets a paid stamp, never gets a receipt
   number**. The R1 doc says Stripe returns our fee on it (probe evidence, not re-verified). **There is no moment to hang a fee row on
   unless we record the fee when the debit starts.** → Open question 1, and it is the question that shapes the design.
3. Not returned (our fee stays, a guard test must hold it): every club refund of a house-league, tournament, sponsor or event payment,
   a Stripe-dashboard refund (`applyRefundEvent` only records it), card disputes, and a debit reversed after it cleared (`reverseDebit`;
   the R1 doc says a lost dispute does not debit our fee — **Stripe-side unverified, probe in Phase 0**).

**Where the tax inputs live:** a club's province/country is `billing_locations` (mig 433; `org_id` XOR `user_id`; `country` CA/US,
`region_code`, `confirmed_at`, `card_country`, `review_reason`), written only by `lib/billing-location-server.ts`; the payout country is
`org_payment_accounts.country`. The rate table is `lib/gst-hst-rates.ts` (`gstHstRateFor(region, issuedAt)`, "THE one table", NS 15→14%
on its date; GST 5% only for BC/MB/SK/QC and says so). The tax-inside formula for the club's own event tax is `taxInside` in
`lib/club-event-price.ts:61`, and the database has its own equal copy (Session 2 review: "integer half-up equal to the database's").

**What checks exist:** `npm run health` (`scripts/stack-health.mjs`) has **no** online-payment check, and it is on the **watched
automation list** — changing it needs the owner's ask in this conversation (AGENCY_RULES). There is no monthly Stripe
application-fee reconciliation. The only recurring job is the daily `stripe-fees-daily` (Stripe's own fees and our invoices' tax records).

## Design (recommended; each marked item is an owner question below)

**One rule, one place: a database trigger on `online_payments`**, not five edits to five long landing functions.
- *After* `status` becomes `paid` (from anything else), insert the fee record **in the same transaction**. It covers all four
  landings, the late branch, `online_payment_land_failed`, and a camp flow later, without any function being able to forget. It runs
  *with* the landing, so a row exists exactly when the paid stamp does (a rolled-back landing leaves neither).
- **Idempotent:** one fee record per payment (unique `online_payment_id`, `ON CONFLICT DO NOTHING`), so a restored-to-paid payment or a
  repeated webhook never writes a second.
- **Fee amount:** `application_fee_amount` (dollars) → cents at write. No fee (NULL or 0) → no row; the health count (below) counts
  only paid live payments **with** a fee and no record.
- **Never block a landing.** The money is already taken. If province evidence is missing the row is written anyway with
  `needs_review` and the reason; if the insert itself fails the landing still completes, a WARNING is logged and the health count
  catches it. → **Open question 3.**
- **The rate is read in the database** from a small function held equal to `lib/gst-hst-rates.ts` by a unit test (the table is
  duplicated like the club-event tax formula already is, with a parity test, not read across the network). A rate change is a change to
  the TypeScript table first, then the function, in one commit, and the parity test fails if they differ.

### Table 1 — `online_payment_fee_records` (one row per fee taken)
Plain ids with **no foreign key** (`online_payments` cascades with the org; a club's deletion must not delete our six-year record).
`online_payment_id` (unique), `org_id`, `source` (`tournament_team`/`league_signup`/`sponsorship`/`event`, and `camp` **reserved in the
CHECK now** so Stage 7 needs no change), `livemode`, `paid_at`, `charge_day` (the Toronto day of `paid_at`; **not** `online_payments.paid_on`,
which is the club's book day), `fee_cents`, the evidence **copy** (`country`, `region_code`, `evidence_confirmed_at`, `evidence_review`,
payout country — as mig 451 copies the buyer's evidence), `tax_kind` (`GST`/`HST`/`none`), `rate_bps`, `tax_cents`, `net_cents`
(CHECK `net + tax = fee`), `tax_position` (`taxable_ca` / `zero_rated_us` / `no_evidence`), `needs_review` + reason, `how_recorded`
(`at_landing` / `reconstructed`), `created_at`.
- **Tax** = fee × rate ÷ (100 + rate), **half-up, one rounding per fee** (13/113 ON, 14/114 NS, 15/115 NB/NL/PEI, 5/105 elsewhere;
  US club 0, fee zero-rated). The base is **our application fee only** — never the club's HST on a sponsor-paid card fee
  (`sponsor_fee_tax` is the club's, not ours), never Stripe's cost.
- **Rate and province come from the club's billing address on the charge day**, copied into the row so a later move of the club never
  rewrites it. No address → `no_evidence`, fee recorded, tax **not guessed** (0 with `needs_review`), repairable only through one
  service-role function that stamps `resolved_at` and the evidence it used.
- **Immutable like mig 451:** a live row cannot be deleted or edited (a guard trigger; only the repair function above may fill a
  `needs_review` row, once); test-mode rows (`livemode = false`) can be deleted. RLS on, no policies, service role only.

### Table 2 — `online_payment_fee_credit_records` (one row per fee given back)
Plain ids: `fee_record_id`, `online_payment_id`, `org_id`, `livemode`, `kind` (`late_payment_refund`; `returned_debit` only if
Q1 = B), `credited_at` and its Toronto day (**its own date, never backdated**), `fee_cents`, `tax_cents` reversed, the original
reference (receipt number or payment id), `stripe_refund_id`, and `stripe_fee_refund_id` (Stripe's own application-fee refund object).
Unique per source refund; a trigger refuses credits totalling more than the fee. Tax reversed is worked from **cumulative** fee returned
× the original rate, minus tax already credited, so several partial credits add up to the whole tax exactly (same last-share-takes-the-cents
idea as `splitFeeAcross`). Today there is only ever one full credit per payment.
- **Written by a trigger on `club_event_refunds`** when `fee_returned_cents` goes from NULL to a value (the code already sets it once, only after
  Stripe says the refund succeeded), so the credit exists exactly when the app says the fee came back.
- ⚠ That column is set from the **stored** fee, not from what Stripe actually refunded. The build also captures Stripe's application-fee
  refund id on the refund (the unused `stripe_fee_refund_id` column) and the monthly check below compares it with Stripe.

## Phases

### Phase 0 — Answers and probes (before any migration)
- [ ] Owner answers Open Questions 1–7 below.
- [x] `/accounting` review of THIS plan — done 2026-12-05 (`docs/agents/accounting/OUR_FEE_RECORD_PLAN_REVIEW.md`, indexed); its seven changes are in the section at the bottom and override the text above.
- [ ] **Stripe test-mode probe** on dev (probes live in `.probe/`; reads `--dev` only — see the probe-env gotcha): (a) a bank debit that fails before clearing — is our application fee returned, and does a fee object ever appear on our balance? (b) a debit reversed after it cleared — is our fee returned? (c) the late-payment refund — does `refund_application_fee: true` produce an application-fee refund of the full fee, and what is its id? Records what the code assumes today as evidence, or corrects the plan.
- [ ] `/legal` confirmation, report-only: no new information about a person is collected (a club's address already on file is read and copied; no family data), no policy sentence changes. If any of that is wrong, stop and route.

### Phase 1 — Database
- [ ] **Migration 604 (take the next free number at build time; latest seen 603), dev only at the owner's yes:** the two tables, the rate function, the insert trigger on `online_payments`, the credit trigger on `club_event_refunds`, the guards, RLS, grants, the one repair function.
- [ ] **Update `docs/agents/db/DATA_DICTIONARY.md` (both tables, every column anchor) and run `npm run refresh:snapshots` (dev + prod)** — `npm run check:dictionary` fails otherwise.
- [ ] Zero foreign keys (the schema snapshot guard reads it, as for `platform_charge_tax_records`).
- [ ] Fixture SQL (like `scripts/online-payments-12d1-check.sql`): for each of the four flows plus the late branch plus `online_payment_land_failed`: a landing writes exactly one record with the right tax; a repeat writes none; a rolled-back landing writes none; a US club writes 0 and `zero_rated_us`; a missing address writes `no_evidence` and still lands; a payment with no fee writes none; ON/NS/AB/BC/QC rates, the NS date change, and a $0.01 and $0.99 fee rounding.

### Phase 2 — The credit record
- [ ] The credit trigger above, plus code that captures Stripe's application-fee refund id when it settles the late-payment refund (`lib/club-event-card-server.ts` settle step), and never sets `fee_returned_cents` from anything but a succeeded refund.
- [x] **Returned debit — ruled A by `/accounting` 2026-12-05.** Nothing is written for a pre-clearing failure (no fee record ever existed) and a guard test says so. Option B is dropped.
- [ ] Guard unit test: only the late-payment refund passes `refundApplicationFee`; every other refund call fails the build if it starts to (the existing "our fee is kept" comment becomes a test).

### Phase 3 — The owner's read, and the safety count
- [ ] A **read-only Platform admin → Money report**: by month and province, fee, tax inside, fee less tax (the amounts for return lines 101/103), credits in their own month, and a live-versus-test switch; CSV export for the accountant. Owner-only; no club or coach screen changes. → Open question 5 (in this item or later).
- [ ] A **report-only count**: "paid live online payments with a fee and no fee record" must read 0 (`/accounting` ask 12 point 3). Lives in the Platform admin report; adding it to `npm run health` edits a **watched automation file** and needs the owner's ask → Open question 4, its own commit.
- [ ] **Monthly reconciliation**: the same report lists Stripe's application-fee list (and refunds) for the month beside our rows and names any difference (`/accounting` ask 12 point 5). Read-only, owner-run, never automatic.
- [ ] Update `docs/agents/accounting/RECORDS_RETENTION_AND_LOCATION.md`: add both tables to the yearly export list (six years from the end of the calendar year of the charge, kept in Canada) — the `/accounting` review noted it was not edited when the shape was written.

### Phase 4 — Release
- [ ] Owner browser walk is one page (the report) plus a short scripted dev payment per source kind; the Artifact walk follows the house style (checkable, one action per step). Fixture logins `UATPassword2026!`.
- [ ] Production: migration 604 with the promote. Safe to apply early: production has 0 payments, the trigger only fires on a paid transition.
- [ ] Help docs: none (nothing a club or coach reads). `/docs` skipped. `/marketing`: no customer words. `/strategy`: the fee-record's status moves on the board (Question 6).
- [ ] After the build: `/accounting` re-check (handing off is blocked on it, CLAUDE.md), then `/review`; `/simplify` only if a new shared abstraction appears (the rate function is the candidate).

## Architectural Decisions
- **Decision:** a trigger on `online_payments`, not edits to each landing function. **Rationale:** five landing paths (four flows + the failed-landing fallback) and a sixth coming (camp); a trigger is the only way to make "a paid payment with no record" structurally impossible, and it is written in the same transaction as the paid stamp by construction. The cost is one more thing the landing runs; the benefit is that Stage 7 and any later flow cannot forget.
- **Decision:** the fee is recorded **when the payment lands**, not when the Checkout opens (`application_fee_amount` is written at open; an expired Checkout never kept a fee). **Rationale:** `/accounting` ask 12 point 5.
- **Decision:** source names follow `online_payments.flow` (`sponsorship`, not `sponsor`), plus a reserved `camp`. **Rationale:** a translation table between two spellings of the same kind is a bug waiting to happen.
- **Decision:** no flagged backfill machinery is built now; the `how_recorded = 'reconstructed'` value exists so a future repair can be honest. **Rationale:** 0 payments on production; `/accounting` allows a flagged reconstruction ("reconstructed from the address on file on {date}") and refuses an unflagged guess.
- **Decision:** no change to any club-, coach- or family-facing screen, email, receipt or policy sentence in this item. The fee-tax wording in the Payments Terms draft already matches R1 (`/accounting` S5 round review 2026-12-04).

## Not in this plan (named so they are not forgotten)
- **D1/R2** — whether the fee is taxable at all is the accountant's call; the record is needed either way and writes tax inside the fee as R1 says. If the accountant rules it exempt, the `tax_cents` column is the thing a later migration zeroes, not a redesign.
- **The information-only fee statement to clubs** and the **January CRA platform-reporting check** — the other two Club Stage 12 pre-switch items from the 2026-11-22 rulings. Question 7 asks whether they also hold the first club.
- **PST/QST on our fee** in BC, MB, SK and QC (the rate table says GST only); a `/accounting` question, not built.
- **Bookkeeping import** of the fee as revenue net of tax (the platform owner's own books). The report's CSV is the hand-off until the owner asks.
- Camps (Stage 7), a US club's first payment (zero-rating evidence per `ZERO_RATED_SALES_TO_US_CUSTOMERS.md`).

## Words for /marketing
None. The record is internal; no customer-visible wording is written in this item.

## Open Questions
The owner's questions, each with my recommendation. They are written in `/plan`'s chat reply too.
- [ ] **Q1 — A bank debit that fails before it clears: what do we record?** *(I am asking this differently than the brief did.)* The brief and the 2026-11-30 review both list a failed debit as a place we "give back our fee" and say it needs a credit record. In the code, a debit that fails **never lands and never gets a paid stamp**, so under "write the record in the transaction that lands the payment" there is **no fee row to credit**. Two honest options: **A (recommended):** record the fee only when the money lands; a pre-clearing failure writes nothing (no fee, no tax, no credit — net zero), a guard test proves it, and the monthly Stripe check is told to expect a fee-and-return pair with no row of ours. **B:** also write a fee row when the debit **starts** (R1's "tax point when the fee is taken", since a debit's fee shows on our balance at the start) and a credit when it fails. B is more literal to R1 and costs a second kind of row, an "is it really ours yet" state, and a tax point days before the money. `/accounting` rules on it; I recommend A unless it says otherwise. Evidence needed first: the Phase 0 probe.
- [ ] **Q2 — The late-payment refund: a fee row plus a credit row, or neither?** The fee was taken and given back. Recommend **both rows** (every fee taken has a row; every fee given back has a credit) so our books match Stripe's list line for line.
- [ ] **Q3 — If our record can't be written (no address on file, or a fault), does the family's payment still go through?** Recommend **yes**: the money is already taken, and blocking the landing would strand a registration. The row is written flagged "needs review" and the owner's count shows it. The opposite — refuse to land — is stricter but can lose a family's spot.
- [ ] **Q4 — May I add the "paid payments with no fee record" line to `npm run health`?** It is a watched automation file; your explicit yes, its own commit. Without it the count lives only on the new owner report.
- [ ] **Q5 — Build the owner's report (monthly by province, with CSV and the Stripe comparison) in this item, or later?** Recommend **now**: the record is "the only source for the return", and a table nobody can read is not usable. About one small page.
- [ ] **Q6 — Give this item its own line on the board?** Recommend **yes** (it was ruled "its own item, not Part 4"). Today the Board Ready line only carries it as a gate in its text.
- [ ] **Q7 — What holds the first real club?** Only this record, or also the information-only fee statement, the accountant's D1 answer and the January CRA check? Not built here; you set the line.

## `/accounting` review of this plan (2026-12-05, before any code)
Review: [OUR_FEE_RECORD_PLAN_REVIEW.md](../../agents/accounting/OUR_FEE_RECORD_PLAN_REVIEW.md) (indexed in `ACCOUNTING_INDEX.md`). **Verdict: build as planned, with seven changes carried below; Q1–Q3 ruled as recommended.** These **override** anything above that disagrees (the plan text above is left as first written so the change is visible).
- **Q1 ruled A:** fee recorded only at landing; a pre-clearing failed debit writes nothing and gets **no credit record** (no fee was ever in net tax). Guard test: a `returned` payment never has a fee record. The credit record's only kind today is `late_payment_refund`; `returned_debit` is **not built** (so the Phase 2 option B branch is dropped).
- **Q2 both rows. Q3 never block the landing**, but see M3/M4.
- **M1** — store the bank debit's start day (a copy of `clearing_at`) beside `paid_at` on the fee record; the report flags any fee whose two days fall in different calendar years (Dec/Jan straddle) for the accountant.
- **M2** — the credit record carries the credit-note fields (our name and GST/HST number, the club's name, date issued, fee and tax adjusted, "includes tax at {rate}"), and **the club is told** (the information-only fee statement, or a one-line notice to the club's owners when the credit is written). Until one exists, **no line 107 adjustment is claimed for it.** Build: the notice is a small email to the club's owners — a family-facing or club-facing email, so it goes through `/legal` and `/marketing` for its words; or it waits for the statement (Question 7 / Not in this plan).
- **M3** — prove by test that a payout account cannot connect without a billing address; `needs_review` is a backstop and any such row on production is a defect.
- **M4** — unresolved `needs_review` rows block the report's "figures for the return" export; a repair writes resolution columns and never overwrites the first record; the failed-insert case sends one platform-admin alert email (the `tax_record_alert` pattern).
- **M5** — reconciliation is monthly and **once for the whole year before the return**, matched on the charge id, naming every one-sided row; "paid live, fee > 0, no record" count in the report.
- **M6** — `currency` column; a non-CAD row carries a CAD valuation (`lib/charge-tax-record.ts` pattern) or is `needs_review`. Québec returns `needs_review`, never a guessed 5%.
- **M7** — `stripe_charge_id` and `stripe_payment_intent_id` on both tables.
- **Correction to the credit math above:** tax reversed on a credit = cumulative fee returned × **rate ÷ (100 + rate)**, using the rate stored on the fee record (never today's), minus tax already credited; the last credit takes the remaining cents; never above the recorded tax.
- **Evidence copy:** province, country, postal code and `confirmed_at`; copying the full street address is a `/legal` call (a club's address can be a volunteer's home).
- **Standing questions for the accountant (not gates):** tax point of a debit (settles vs starts); PST/RST/QST on our fee in BC, MB, SK, QC; whether a notice to the club is enough for line 107; D1.
- **Phase 0 probe is not optional:** it must answer whether Stripe returns our fee on a failed debit (if **not**, stop and ask: we would be keeping a fee on a payment that never settled) and on a debit reversed after it cleared (assume kept until read).
- **`/accounting` after-build re-check** is required before hand-off (CLAUDE.md); `/legal` on the evidence copy and the credit notice's words.

## Build record (2026-12-05, owner "go"; dev only, uncommitted)
**Taken as ruled by "go" (the plan's recommendations):** Q1 A, Q2 both rows, Q3 never block, Q5 the report in this item. **Not done, because each needs its own yes:** Q4 (the line in `npm run health`, a watched automation file), Q6 (its own board line), Q7 (what holds the first club).
- **Phase 0 probe** (test mode, `.probe/fee-record-phase0.cjs`): (a) a card refund with `refund_application_fee` returned the whole fee with an application-fee refund id; (b) a bank debit that FAILS: Stripe created our fee about 200 seconds in while the debit was pending and returned it whole at about 380 seconds, so Q1 A holds and the Stripe comparison counts such pairs apart; (c) a disputed debit kept our fee (not returned). /accounting's tax-point question (a) is sharper: the fee sits on our balance from the start of a debit.
- **Migration 604** (dev): `online_payment_fee_records`, `online_payment_fee_credit_records`, `online_payment_fee_rate`, `online_payment_fee_tax`, the trigger on the paid stamp, the credit trigger on `club_event_refunds`, the guards, `online_payment_fee_record_resolve`, `online_payment_fee_records_missing`. Declared in MANUAL_PROD_STEPS as pending. Dictionary and snapshots updated.
- **Code:** `lib/our-fee-record.ts` (figures, CSV), `lib/our-fee-record-server.ts` (reads, post-landing check and alert, Stripe comparison), the landing wrapper in `lib/online-payment-landing.ts`, the late-refund step in `lib/club-event-card-server.ts` (reads what Stripe returned, stores its fee-refund id, re-reads once), `readApplicationFeeReturn` in `lib/stripe-connect.ts`, the owner page `/platform-admin/online-payments/fees` and its export route, linked from Online payments.
- **Tests:** `tests/sql/our-fee-record-fixture.sql` 10/10 on dev; `tests/unit/our-fee-record-guard.test.ts` 14/14; the existing payment, club-event and 12d1 fixtures and 360 related unit tests still green. One existing test's function name changed (`online-payments-paid-twice` now reads `landCheckoutSessionInner`).
- **/accounting after-build re-check:** migration and tax maths right; nothing blocks the first live payment; F1–F4 fixed the same day (credits in their own export columns and only told credits shown as claimable; a live paid fee with no record or a returned fee with no credit closes the export; the late refund's Stripe read retries once and a gap is listed on the page; the club's name and Stripe account copied onto the fee record).
- **Still open (named, not built):** the club notice or fee statement that sets a credit's told day (no code can set it yet; until it exists claim nothing on line 107 for a credit); Stripe comparison notes for pending and year-edge debits (words); a fixture for the not-CAD path; `/legal` on the evidence copy (province, postal code and club name kept; street address not copied); `/review`; the owner's browser check of the new page; production migration with the promote.

## /review record (2026-12-05; high-risk tier, four lenses: correctness and tax, security, concurrency, regression and report logic; check:layout skipped, no dev server)
About 35 raw findings from four finders; no Critical. **Fixed the same day** (fixture 10/10 with two new cases, 522 related unit tests, typecheck clean for these files, existing payment fixtures green): the export route now uses the console's standard access check (an existing guard test was red on it); the page's read order is stable across 1,000-row pages; a resolution can never be erased or changed, and its columns are all-or-none; a credit whose fee is still unresolved closes the export; the "refund with no credit" list now includes a recorded return that got no credit; a non-CAD row can't be resolved to a province; two credits for one fee can't race (row lock); the guard functions' execute rights revoked; the late refund now reads Stripe BEFORE it is marked done (a process that stops mid-way leaves it pending for the sweep) and records only what Stripe confirms, never the stored figure, with the note cleared when the figure is recorded; a zero-fee late refund writes 0 and isn't a gap; a failed check read closes the export instead of opening it; the credits table's column label; a payment's day no longer shows a day late in the evening; earlier-year fees read in chunks; the Stripe comparison says which differences are expected.
**Left, named (owner or later):** who may read the page (it sits in the Online payments area, so Super admin, Billing and Support; the sibling Bookkeeping area is owner-only; an owner call); a US billing address with a Canadian payout account or a flagged review still writes "zero-rated" (unreachable on production while US billing can't be saved; re-verify before the US launch); a credit made while its fee needed review stays at tax 0 after the fee is resolved (the export is closed meanwhile and the fix is by hand); a late refund Stripe never confirms is listed but has no repair button; the Stripe comparison runs from a plain link and in the request (owner-run, can be slow); payments paid before migration 604 show as "no record" (none on production); the resolve function records no actor and a table TRUNCATE by the database owner isn't guarded; credit tax assumes whole-percent rates.
