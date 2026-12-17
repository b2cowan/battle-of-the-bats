# Online payments, one standard — build prompt, Stage 5: shared pieces and the parity test

**Paste into a fresh chat, one session at a time:**
"Execute docs/projects/active/ONLINE_PAYMENTS_DEEP_DIVE_STAGE5_BUILD_PROMPT.md, Session A" (gate, Stripe's page, the return),
then B (after a landing, a won dispute, the leads), then C (words, tests, the parity test, the staff error report, close).
**Sessions A (`2ed19dec1`) and B (`2ad264194`) are committed; C was built 2026-12-16 (ledger §682). Stage 5 is built.**

**Where this starts (written 2026-12-15).** Stages 0 to 4 are built on dev. Stage 4's walk (§677) passed 50 of 50 and its
follow-up walk is with the owner; **its work is still uncommitted in the shared working copy** (see "Keep clear of" below).
Paid events are on production (job 304, 10 Dec); what is still in flight is Board Ready Part 5, team sign-ups and the team
bill. Stage 5 starts now because it touches the landing, the pay routes, the gates, the word files and the tests, not the
team-bill screens. **Internal: no change a customer sees**, with the three exceptions named below, each of which stops for an
owner call or is a rare-race fix.

**Plan of record:** [ONLINE_PAYMENTS_DEEP_DIVE_PLAN.md](../archive/ONLINE_PAYMENTS_DEEP_DIVE_PLAN.md) §2 Stage 5, §3.2 (L3, L7), §3.4 (the
two "reported, not re-checked" items), §3.5 (the parity rows), §3.6 (C1 to C10, "the shape of the fix"), §4 Fact 4.
Board: `payments-one-standard`.

## What every session keeps to

- One shared `dev` working copy: `git log -5 --oneline` and `git status --short` first; stage **only your own hunks**, explicit
  paths; after a commit, `git show --stat HEAD`. **Re-open every `file:line` below** (read 2026-12-15 by a helper, two of them
  by the main session) before relying on it: other sessions commit daily.
- **Keep clear of the uncommitted Stage 4 follow-up files** until the owner has committed them: `TeamPayments.tsx`,
  `TeamRecord.tsx`, the tournament payments route, `lib/hand-refund-words.ts`, `lib/club-event-team-bill-words.ts`,
  `PaymentWindow.tsx`, `PaymentsList.tsx`, `PayoutsList.tsx`, the Ledger page. Where a Stage 5 item touches one, **leave that
  one hunk and list it** in the close note (it is a two-minute follow-up after the commit).
- Ask before any commit. Board line in the same commit as the work (replace its text; never add to it).
- No production rows (counts and schema only). A migration takes **the next free number at build time** (654 is the highest on
  2026-12-15; sessions hold numbers uncommitted) and gets a `MANUAL_PROD_STEPS.json` entry; dictionary and snapshots in the
  same unit of work. Release order: production still needs 631, 632, 634, 635, 637, 640, then 646, 647, 654, with the new
  Payments Terms. Do not push anything to fix it.
- **Disagree out loud.** Every item below was written from the plan; two of the plan's premises are already wrong (see
  "Corrections"). If the code says a row is not needed, say so and drop it rather than building it.
- **A lead that turns out true is reported to the owner as a finding before anything is built for it** (plan §3.2).
- Money paths: **`/accounting` reads Session B's migration and C7 before they are built.** `/review` at the high-risk tier
  after each session; offer `/simplify` after A (new shared pieces) and before `/review`.

## Corrections to the plan (found 2026-12-15; build to these)

1. **C5's missing check is already there.** The events return page checks that the family's own link made the payment
   (`app/[orgSlug]/events/[eventSlug]/your-sign-up/[token]/page.tsx` ~:54–63, Stage 0 B17; read by the main session). C5 is now
   only "three copies of the same return logic, one home".
2. **C9 is mostly done.** Stage 2 unified D7 to D11 (plan ~:367, :412–441). What is left is lifting ~6 re-typed literals into
   one block (see Session C), not a vocabulary change. Nothing customer-visible moves.
3. **"An old fee-collection path kept for dev accounts" is a deliberate keep.** `oldFeeSetting()`
   (`lib/online-payment-account.ts` ~:51–53, "dev only, production never had one") feeds `takesPayments` and the
   replace-account logic and is pinned by `tests/unit/online-payments-guard.test.ts` ~:244–259. **Do not remove it;** record
   "checked, kept" in the plan.
4. **"Lead 3" is two different things in the plan.** The Stage 4 prompt's "Lead 3" is the **Session B review lead** (a won
   dispute leaves a part-refunded event payment reading `paid`, plan ~:290). **L3 in §3.2** is a different lead (a Stripe page
   created just before a crash can be paid with no record on our side). Both are Stage 5's; they are separate items below.

## Session A — the gate, Stripe's page, the return (C1, C4, C5)

| # | Item | Where (read 2026-12-15) | Notes |
|---|---|---|---|
| A1 | **C1: one gate** | new `lib/club-takes-payments.ts`: `clubCanTakePayments(org, account, { needsTerms?, needsPlanFeature? })` returning `null` or a reason (`switch_off`, `not_taking_payments`, `plan`, `cancelled`, `terms`) | Today, per path: T `loadTeamPayFacts` `lib/team-pay-facts.ts` ~:123–138, `takesCards` ~:161; H `loadLeaguePayFacts` `lib/league-pay-facts.ts` ~:483–497 and the desk's `clubTakesCards` ~:372–376; E `readEventCardClub` `lib/club-event-card-server.ts` ~:64–80; S `sponsorCardFacts` `lib/sponsor-card-server.ts` ~:41–50, with the cancelled and module checks outside it in `publicClubRefusal` (`lib/public-club-access.ts` ~:93–104). T and H check switch, account, plan feature `online_payments` and cancelled (`isOrgBillingSuspended`, `lib/org-billing-access.ts` ~:41); **E skips cancelled; S skips the `online_payments` plan feature** (it checks only the `sponsorship` module); E adds a terms check. T's probe `lib/tournament-online-payments.ts` ~:33–48 and H's desk check also skip cancelled. Events need the org's subscription status, which `effectiveOrgFactsForId` may not carry: fetch the org as `loadTeamPayFacts` does. **Owner call, do not build silently:** making S require the `online_payments` plan feature would refuse sponsorship payments for a club that has the sponsorship module but not that feature. Lean flexible: **keep S on its module check**, make the shared function take it as an option, and put the question to the owner. Making E refuse a **cancelled** club is a correctness fix; first check whether a cancelled club's events page is already refused upstream (`publicClubRefusal`) and say which. |
| A2 | **C4: one close-and-undo for Stripe's page** | extend `lib/online-pay-pages.ts` (page-life constants and close helpers already live there; `closeOne` ~:102–110); copies: T `app/api/pay/team/[token]/route.ts` `openSessionFor` ~:32–58 and create/save/undo ~:117–168; H `app/api/pay/league/[token]/route.ts` the same ~:34–60, ~:127–183; E `openEventPage` `lib/club-event-card-server.ts` ~:115–169; S `openSponsorCheckout` / `openPageFor` / `closeSponsorCheckout` `lib/sponsor-card-server.ts` ~:77–179; `createCheckout` / `expireCheckout` `lib/stripe-connect.ts` ~:144–191, ~:236–242 | One helper `closeOpenPage(account, sessionId)` returning `'closed' | 'paid' | 'busy'` on the **sponsor path's logic** (it re-reads the session and answers "paid" on `complete`). **The divergence it fixes:** on T and H, a session that completes between the first read and the close (T ~:50–54, H ~:52–56) answers 503 "couldn't open" instead of 409 "already paid", because `expireCheckout` swallows Stripe's refusal and the re-read sees `complete`. A rare race; the family sees "already paid" instead of "try again". Also: events' `leaveEventPage` (`club-event-card-server.ts` ~:182–183) catches an `expireCheckout` throw as "paid meanwhile", but `expireCheckout` never throws, so that catch is dead. **Check the `club_event_online_unpaid` guard** for a page paid meanwhile before relying on the fall-through. The page lives (2 hours T/H, 32 minutes E, 24 hours S) **stay as ruled (D20)**: a shared helper takes the expiry as an argument. A second helper for "open, save, undo on conflict" only if the four copies share enough to make it smaller; otherwise leave the create/save halves and share the close. |
| A3 | **C5: one return** | new `lib/pay-return.ts` `confirmReturnedPayment({ op, linkOwns, afterMs })`; T `app/api/pay/team/[token]/status/route.ts` ~:19–38; H `app/api/pay/league/[token]/status/route.ts` ~:20–43; E the page above ~:43–74 | One home for the status list that counts as paid (paid, partly_refunded, refunded, clearing, returned, reversed), the `expired` to `not_finished` answer, and the 8-second wait before landing it. T and H call it; E keeps its own ownership check (it is a page, not a poll) and reuses only the outcome mapping. Not a rewrite. |

**Close Session A:** guard tests (below, in C10's file); the existing guards that read the touched routes stay green (grep
`tests/unit` for the touched files first: about 25 read the landing as source); `npm run verify:changed`;
`NODE_OPTIONS=--max-old-space-size=8192 npx tsc --noEmit`; `/simplify`, then `/review`. Record "Session A built" in the plan;
board line. Ask before committing.

## Session B — after a landing, a won dispute, the leads (C7, the dispute lead, L3, the dead branches)

| # | Item | Where (read 2026-12-15) | Notes |
|---|---|---|---|
| B1 | **C7 / L7: events re-check for a refund made in Stripe** | `landEvent` `lib/online-payment-landing.ts` ~:2286–2319; T has the call at ~:1177 inside `landCheckoutSessionInner`, H at ~:1500 in `landLeague`, S at ~:2274 in `landSponsorship` (guarded by `!landed.already`, with a `.catch`); `reconcileDashboardRefunds` ~:2026–2036 | Add the call after the event landing on the sponsor pattern (`if (!res.already) await reconcileDashboardRefunds(op.stripe_account_id, op.id).catch(...)`). `applyRefundEvent` already routes `flow === 'event'` to the event settle and `club_event_refund_from_stripe` (`lib/club-event-refund-server.ts` ~:356–375), which skips a payment that already has a cancel, take-off or late-payment refund, which is right for the late paths that return early. **Check first:** the reconcile needs `stripe_payment_intent_id` already written on the row when it runs (`club_event_online_land` receives `p_payment_intent`); say what you read. **Through `/accounting` before building** (it books a refund). A fixture case: a refund made in Stripe before the payment lands is booked once after it, and a replay books nothing twice. |
| B2 | **The dispute lead: a won dispute resets a part-refunded event payment to `paid`** | the faulty recompute is `supabase/migrations/634_a_lost_dispute_voids_an_event_refund_not_sent.sql` ~:397–404 inside `online_payment_dispute_apply` (starts ~:228; no later migration redefines it; read by the main session); an event branch already exists in the same function ~:164–166 for the fee-back case | **Confirmed true** by the main session (events keep their refunds in `club_event_refunds`, not `online_payment_refunds`, so the sum is 0). One new migration re-creating the function as a dated copy of 634 with an event branch: sum `club_event_refunds` where `payment_id = v_op.club_event_payment_id`, `status = 'succeeded'` and `reason <> 'late_payment'`, using `amount_cents`, then the same `refunded / partly_refunded / paid` case. Do not edit 534 or 584's older copies. Fixture case first (a part-refunded event payment, a lost then won dispute, status stays `partly_refunded`); `/accounting` reads it; `MANUAL_PROD_STEPS.json` entry ordered after 634; dictionary, snapshots. |
| B3 | **L3 (§3.2): a Stripe page created just before a crash** | the webhook `app/api/payments/connect-webhook/route.ts`; the landing | **Check first and report, build nothing yet.** Does a `checkout.session.completed` for a session with no `online_payments` row answer "unknown", and does anyone hear? Report the finding to the owner with a recommendation (an alert to platform staff, or a re-find by metadata) and wait. |
| B4 | **The "withdrawn" team branches** (§3.4, reported not re-checked) | `OnlinePaymentWindows.tsx` ~:402, `TeamPayments.tsx` ~:195 and ~:610, `lib/online-payment-landing.ts` ~:977 (`'team_left'`) | Helper check: a tournament team's status is `pending / accepted / waitlist / rejected` (`lib/types.ts` ~:619, `lib/team-update-allowlist.ts` ~:49) and nothing sets `'withdrawn'`, so these read a state that cannot happen (house league's `withdrawn` is real: leave it). **Before removing anything**, read the words that go with `team_left` (it may be a second dead branch) and re-run the check yourself. `TeamPayments.tsx` is in the uncommitted set: **change only `online-payment-landing.ts`'s and `OnlinePaymentWindows.tsx`'s share, and list the `TeamPayments.tsx` hunks** for after the commit. |
| B5 | **The two stale code comments** (§3.4) | not pinned in the plan | Fact 4's comment (`lib/online-payments-switch.ts` ~:14–18) already reads correctly; the 24-hour comments are fixed. Check the Fact 3 "a house-league refund" comments (`lib/club-money-figures.ts` ~:645, 652, 822, 835, 845, 857; `lib/club-budget-report.ts` ~:678) and the Fact 5 "owners" comments (`lib/club-event-card-server.ts` ~:15, 209, 455) and fix those that describe what Stages 0 and 4 changed. Comments only. |

**Close Session B:** the SQL fixtures on dev (B1, B2), `online-payments-stage4-books-check.sql` and the Stage 1 dispute check
still green, guard tests, checks as Session A, `/review`. Record "Session B built"; board line. Ask before committing. B3's
finding goes to the owner in the reply.

## Session C — words, tests, the parity test, the staff error report, close (C9, C10, L3)

**Handoff from Session B (committed `2ad264194`, 2026-12-16; read it with `git show --stat 2ad264194`):**
- Built: C7 (events read back refunds made in Stripe before the payment landed, oldest first, before a dispute lost before
  landing is booked; the "refund matches no payment" notice now resolves on an event refund row); the dispute lead (mig 655:
  a won dispute sets an event payment's status from its own refunds); the dead "withdrawn" tournament-team branches; two stale
  comments. SQL check `scripts/online-payments-stage5-check.sql`; guards in `tests/unit/online-payments-stage5-shared.test.ts`
  (Session B describes at the end).
- **Owner rulings 2026-12-16** (all as recommended): (1) the L3 staff error report, folded into this session as C4 below;
  (2) the after-crash refund gap is LEFT on every path (a replay of a landed payment returns before the re-read; the unmatched
  notice holds): the parity test lists it as a shared, accepted gap, not a difference; (3) a sponsor's card payment keeps not
  needing the plan's `online_payments` feature: the parity test lists that as "different on purpose".
- For the parity test: an event's and a sponsor's Stripe refunds are read oldest first, team and house league newest first
  (`reconcileDashboardRefunds`): decide whether that is a row (team and house league book one refund at a time, so order may not
  matter there) and say which. The notice resolver counts any non-void event refund as recorded, as the team path counts any
  row: consistent, keep.
- Still in the uncommitted Stage 4 set, not yours: `TeamPayments.tsx` ~:195 and ~:610 (the two dead `'withdrawn'` team
  branches), then `feeOffWhy` in `lib/online-payment-words.ts` ~:1024 if nothing else reads it. Keep them on the follow-up list.
- Traps Sessions A and B hit: the full unit suite fails on other sessions' uncommitted work (on 16 Dec only the Stage 4
  TeamRecord pin in `online-payments-stage1-o04`), so `verify:changed` stops at `npm test`: run its other steps directly and
  confirm each failure names none of your files. The plan, the board and `MANUAL_PROD_STEPS.json` carry other sessions'
  uncommitted lines: build each one's commit copy from `git show HEAD:<file>` plus your change (`git hash-object -w` +
  `git update-index --cacheinfo`), and rebuild it right before committing (HEAD moved twice during Session B). The board JSON is
  hand-formatted: string edits, never re-stringify. Guard tests pin exact lines: after an edit, grep `tests/unit` for the line
  you changed (Session B moved two pins). This prompt file itself is untracked: commit it with Session C. No Co-Authored-By line.

| # | Item | Where (read 2026-12-15) | Notes |
|---|---|---|---|
| C1 | **C9: one block for the shared state words** | `lib/online-payment-words.ts` (~:1748–1764 already holds a cross-program status and `how` vocabulary; its "Refund on its way", "Returned by the bank", "Taken back by the bank", "Online, card", "Online, bank debit" are re-typed literals); re-typed in `lib/house-league-money-words.ts` (~:13–15, :92, :123, :149, :268, :684, :718, :735, :743, :817, :857), `lib/registration-words.ts` (~:272, :280), `lib/club-event-refund-words.ts` (~:259–260, :277, :279, :515; it already imports `REFUND_STANDS_WORDS`), `lib/club-event-paid-words.ts` (~:214–217, :23), `lib/club-sponsorship-deal-words.ts` (~:300, :584, :668) | Lift ~6 constants (refund on its way, returned by the bank, taken back by the bank, still owing, online card, online bank debit) into one exported block; the other files import it. Events' pills are rail-keyed functions: import the strings, keep the rail logic. **No word changes**: `tests/unit/online-payments-stage2-words.test.ts` pins the wording and must pass untouched. **Leave `lib/club-event-team-bill-words.ts` alone** (uncommitted, Board Ready's team bill; its "Still owing" at ~:40 and a "Still due" at ~:225, a due-date row in "Bill goes up", go on the follow-up list; `/marketing` glance on the second). |
| C2 | **C10: the guard list and the missing tests** | `LAND_RPCS` `tests/unit/online-payments-guard.test.ts` ~:36–55 (used ~:63–71) lists 31 database functions | Add the events' landing-side functions it lacks: `club_event_online_land`, `club_event_online_refund_unrecorded`, `club_event_online_clearing`, `club_event_online_returned`, `club_event_dispute_won`, `online_payment_refund_record_dashboard`, and the two called from outside the landing, `club_event_refund_from_stripe` (`lib/club-event-refund-server.ts` ~:372) and `club_event_late_refund_settle` (`lib/club-event-card-server.ts` ~:592). Re-grep the landing for any other `rpc(` name the list does not hold. Then three new test groups, in their own file `tests/unit/online-payments-stage5-shared.test.ts`: **(a) Stripe's message door** (`connect-webhook/route.ts`: signature refused, unknown event answered, exempt from the launch switch; read what the existing regexes already pin first and add only what is not pinned); **(b) the gate on each path**: run `clubCanTakePayments` over the path facts (cancelled club, no plan feature, switch off, account not taking payments) for T, H, E, S, and assert each path asks it; **(c) a stuck refund**: each path's sweep is in the daily job (`app/api/platform-admin/stripe-fees-daily/route.ts`) and settles a refund left on its way. Source-reading is acceptable where nothing can be run; say which. |
| C3 | **The parity test** | new `tests/unit/online-payments-parity.test.ts` | One table: **paths** × **the rows of plan §3.5** (D1 to D29, with each row's "Kept" form and the "Different on purpose (leave)" list as `exempt` entries with their reason). The list of paths is **discovered, not typed**: the distinct `flow` values `online_payments` accepts (read from its check constraint or the `createCheckout` callers) plus the four named; a flow with no entry for every row **fails the build with the row name**, which is what stops the next path (camps, clinics) drifting the same way. Each cell is a cheap probe (an exported constant equals the kept word, a function is called from the landing, a file contains the call), not prose. Build it so adding a path is one new column. Write the test's failure message for the person who adds the path: which row, which path, and where the kept form lives. |
| C4 | **L3: a paid Stripe page with no record is reported to platform staff** (owner ruling 2026-12-16) | `app/api/payments/connect-webhook/route.ts` (the `checkout.session.completed` / `async_payment_succeeded` case ~:49–54 ignores `landCheckoutSession`'s answer); `landCheckoutSessionInner` answers `'unknown'` when no `online_payments` row has the session (`lib/online-payment-landing.ts` ~:1073); `captureError` (`lib/observability/capture.ts` ~:104, already imported by the route) | **Report only; no re-find, no new record, no notice to the club.** When the landing answers `'unknown'` AND the session's own `metadata.online_payment_id` (in the event payload: no Stripe call) is a real uuid, i.e. a page WE opened, send one `captureError` naming the session id, the connected account, our id and the flow from the metadata, and nothing about the payer (ids only: Data Terms, no person's information to a service). A club's own Checkout pages carry no such id and stay silent (a club may use Stripe for other things). The webhook still answers 200 (a retry would only report it again). Session B's finding: every path saves the record before it hands the page's address out, so this should never fire; it exists so a person hears it if it ever does. Test in C2's group (a): the report fires only for our uuid on an unknown answer, and the route still answers received. |

**Close Session C:** `npm run verify:changed`; the raised-heap typecheck; every test under `tests/unit/online-payments-*`
green; `/review`. Then:
- **`/docs`: not needed** (no screen or step a customer follows changes). Skip and say so.
- **No owner walk** unless Session A's gate began refusing something a customer could reach (the cancelled-club events page, or
  S if the owner rules it): in that case a short walk (6 to 8 boxes) with exact logins, as a Claude Artifact with a Copy-summary
  button. Otherwise the proof is the SQL fixtures and the tests, and the reply says so plainly.
- Record "Stage 5 built" in the plan (tick the seven boxes only for what is truly done; name the follow-up hunks left for the
  uncommitted files), the ledger (a short entry, no walk), and the board line (`payments-one-standard`: stage, next, remains;
  replace the text).

## Still open after Stage 5 (each has a home)

- The `/marketing` glance on the finished-tournament refund sentence and on events' "Still due" label.
- **A9:** who pays the fee per tournament, season or event: later, its own drawing round.
- C2, C3, C6 and C8 of §3.6 were built in Stages 0 and 1 (refund sweep, hand-payment guards, one notice helper); if the first
  read of the code says otherwise, report which and do not build them here without the owner.
- Production: 631, 632, 634, 635, 637, 640, 646, 647, 654, then 655 (Session B), with the new Payments Terms.
