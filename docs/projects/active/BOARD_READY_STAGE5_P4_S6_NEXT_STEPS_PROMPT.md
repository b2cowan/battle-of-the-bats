# Board Ready · Stage 5 · Part 4 · Session 6: the steps after the policy round (paid events, switch preparation)

> **Status (2026-12-10): done.** Paid events opened with the switch release, on production since 2026-12-10 (master job 304, `b52da1fbb`).
> Written 2026-12-06 at the end of Session 5's policy round. Paste this whole file into a NEW chat (the old one is deep).
> Plan of record: `BOARD_READY_PLAN.md` Stage 5; release list `BOARD_READY_STAGE5_P4_S5_RELEASE_LIST.md`; reviews
> `docs/agents/legal/BOARD_READY_STAGE5_P4_S5_POLICY_ROUND_REVIEW.md` (§ Third read) and
> `docs/agents/accounting/BOARD_READY_STAGE5_P4_S5_SWITCH_ROUND_REVIEW.md` (last section). **The plan's rulings beat this
> prompt; the code beats both.** Argue from what the code does. Disagree out loud before doing work you think is wrong.

## Where things stand (all read or proven on 2026-12-06; re-check anything you build on)

- **On production since the 2026-12-06 promote (HEAD `9732d5f72`, job 300):** all paid-events code and database changes 584 to 604, DARK
  (`PAID_EVENTS_OPEN = false` in `lib/paid-events-open.ts`). Includes the clean-up fix (mig 602) and **our fee record (mig 604)**.
- **Applied to production 2026-12-06 AFTER that promote: migration 606** (`club_event_unpaid_email_sweep`: an unpaid payment page's email
  address is emptied 90 days after the page opened). Verified, same checksum as dev. **Its caller, the sweep route's new step
  `unpaid-email-cleanup`, is committed on `dev` (`7c69af744`) but NOT on production**; it rides the next promote.
- **Committed on `dev`, not pushed:** `7c69af744` (606, the route step, the tests, the privacy draft 0.4, the third legal read, the board line).
- **UNCOMMITTED from the last hour (yours to commit, explicit paths, owner's yes first):**
  `docs/agents/legal/drafts/PAYMENTS_TERMS_EVENTS_ADDENDUM.md` (0.4: "we ask Stripe to return our fee" in §4 and §6, the clarity line under the
  GST/HST bullet, the new §4 bullet "Our record of each fee"), `docs/agents/accounting/BOARD_READY_STAGE5_P4_S5_SWITCH_ROUND_REVIEW.md`,
  `docs/agents/legal/BOARD_READY_STAGE5_P4_S5_POLICY_ROUND_REVIEW.md` (its item 3 corrected), and ONLY the 606 entry in
  `supabase/migrations/MANUAL_PROD_STEPS.json` (marked applied). **That file, `OWNER_BRIEF_PROJECTS.json`, `DATA_DICTIONARY.md` and the
  schema snapshots also hold ANOTHER session's uncommitted hunks (Team Structure, migration 605 and others): stage exact hunks through a
  private index (HEAD blob plus your edit), never `git add` the whole file. The snapshots are not yours to commit.**
- **Owner rulings of 2026-12-06 that bind this work:** build the 90-day email clean-up first (done); the Payments Terms SOFTEN the fee return
  ("we ask Stripe to return our fee"); add the clarity line and the six-year record bullet (done in the draft); no notice email for the paid-events
  policy version (owner 2026-12-04); the paid-events policy gets its OWN version dated the day paid events open (never folded into 2026-12-02 or
  2026-12-06); never rename 2026-12-06 again.

## Do in this order. Stop and ask at each owner step; nothing here applies, sends, publishes or flips anything on its own.

### 1. Commit the uncommitted records (small; the owner's yes first)
Show `git status --short`, state which hunks are yours, and wait for "commit". No Co-Authored-By line. Branch `dev`. After the commit run
`git show --stat HEAD` and confirm only your paths landed.

### 2. Build "Record a fee returned by hand" (the one build in this session)
**Why (`/accounting`, 2026-12-06):** a late event payment is refunded in full; we ask Stripe to return our own fee with it
(`refund_application_fee: true`, `lib/club-event-card-server.ts` `readFeeReturn` / `settleFromStripe`). If Stripe shows none returned, the code stores
`fee_return_error` and writes NO credit record; the owner then returns the fee from Stripe's dashboard, and **nothing records that**: the Fees page keeps
listing the late refund ("returned our fee but has no credit record", `readLateRefundsWithoutCredit`, `lib/our-fee-record-server.ts`), and the CSV
export stays closed (409, `app/api/platform-admin/online-payments/fees/export/route.ts`). `settleFromStripe`'s own update is `.is('fee_returned_cents', null)`.
**What to build:** one owner-only action on the platform-admin Fees page (`app/platform-admin/online-payments/fees/page.tsx`) for each listed late
refund: read Stripe's application-fee refund for the charge (`readApplicationFeeReturn`, `lib/stripe-connect.ts`), then set `fee_returned_cents` and
`stripe_fee_refund_id` exactly as `settleFromStripe` does, so the mig 604 trigger (`club_event_refunds_fee_credit`) writes the credit record. It must:
refuse if Stripe shows nothing returned (say so, change nothing); never set a figure Stripe did not show (M7: only what STRIPE says came back); be
idempotent (the update stays `.is('fee_returned_cents', null)`); write one line to the platform audit log (counts and ids, no person); use the
platform-admin power the Fees page's other writes use (read `lib/platform-auth.ts`; do not invent a new power without asking); and live behind a
production-safe confirm. Platform admin is the owner's own tool: **no customer-facing screen, no help article.**
**Rules:** present the Product Manager UX summary BEFORE any code (AGENCY_RULES). Unit guard plus a SQL fixture on dev (rolled back): a succeeded late
refund with a null `fee_returned_cents` gets exactly one credit row after the action, a second press does nothing, a refund Stripe shows nothing for
changes nothing. The Management API has no `safeupdate`; ALSO call any new database function through the API as the service role (a probe in `.probe/`,
dev only, host-guarded) because the API login refuses a bare UPDATE or DELETE (SQLSTATE 21000; `tests/unit/migration-bare-write-guard.test.ts`).
Run `/accounting` on it before hand-off (it changes what we record); then `/review`. Apply any migration to DEV only, on the owner's word; production is
a separate yes. **If you can do it with no migration, do** (this is a route plus a page action).

### 3. Prepare the next promote (report and checklist only; the promote is the owner's word)
The next promote is what makes 606 live. Use `/release`. Read `BOARD_READY_STAGE5_P4_S5_RELEASE_LIST.md` first and re-read
`supabase/migrations/MANUAL_PROD_STEPS.json` and the prod release history (`memory/reference_prod_release_history.md`): other projects add entries
(605 is pending and must reach production BEFORE the code that selects `organization_members.limited_to_levels`). After the promote: read the
latest `club_form_files_sweep` audit rows on production, counts and fields only (never a row holding a person's information): `error` null, `errors`
empty, and `unpaidEmails` present (0 is right while nothing is priced). **That one clean run is a precondition to freeze the policies.**

### 4. NOT in this session: the switch-day work (the owner sets the day)
Freeze the paid-events policy from the NEWEST frozen base (2026-12-06 files, not 2026-12-02): Privacy + Data Terms + Terms as one version, Payments
Terms as one version, all dated the switch day (never 2026-12-06); change the 90-day sign-up sentence to carry the paid exception ("the contact except the
person who paid for a paid sign-up"); set `PAYMENTS_TERMS_VERSION`, `PAYMENTS_TERMS_SUMMARY` and `EVENT_TICKETS_TERMS_VERSION`; rewrite
`tests/unit/paid-events-switch-guard.test.ts` (it asserts the constant is null); then the switch commit (`PAID_EVENTS_OPEN = true`), the layout check on
staging, and a count of `payments_terms_agreements` that day (0 means no 30-day notice). Full list: the release list § (c), (d), and the third read's
"What the freeze touches". **Do not start it; prepare nothing that edits a frozen text.**

## Standing rules for this session
- Branch `dev`. Explicit pathspecs only. Another session may edit shared files mid-session: re-read before editing, and verify the file's state from
  `git show` rather than a snapshot.
- AI assistant sessions read production only as counts and schema, never rows that hold a person's information (owner 2026-11-18).
- Broad reading goes to a helper agent (`Explore`); open the cited lines yourself before relying on a helper's claim.
- `/legal` and `/accounting` run BEFORE hand-off for anything that changes what the product collects, records, emails or promises.
- Product-owner voice in every message to the owner; say plainly what was and was not verified.
- Do not restart the dev server for routine edits; a new route or shared module means restart before handing off for browser testing.
