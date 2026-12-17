# Online payments, one standard — build prompt, Stage 1 part 2: the build

**Paste into a fresh chat, one session at a time:**
"Execute docs/projects/active/ONLINE_PAYMENTS_DEEP_DIVE_STAGE1_BUILD_PART2_PROMPT.md, Session A" (then B, then C).

**Where this starts.** Part 1 ([ONLINE_PAYMENTS_DEEP_DIVE_STAGE1_BUILD_PROMPT.md](ONLINE_PAYMENTS_DEEP_DIVE_STAGE1_BUILD_PROMPT.md))
ran on 2026-12-11. It did the research, `/legal`'s draft and the O0-4 drawing, and brought the owner's questions. Nothing
was built. Its results are recorded in the plan, §2 Stage 1, "Prepared 2026-12-11". **Read that block first.**

**Plan of record:** [ONLINE_PAYMENTS_DEEP_DIVE_PLAN.md](../archive/ONLINE_PAYMENTS_DEEP_DIVE_PLAN.md): §1 and §1.0 (rulings, binding),
§2 Stage 0 and Stage 1, §3.1 (B12, B13, B14, B16), §3.4 (D1 to D6), §3.6 (C6), §4 fact 5.

## Before any session builds: the rulings it needs

The owner ruled the drawing's six asks on 2026-12-11 (R1 to R6 below). **These five were brought with a recommendation
and are NOT yet ruled:** L1 (the legal versions), N1 (who is told), H1 (the held-refund words), P1 (the payer line), P2
(clearing a team's contact). Each session names the ones it needs. If the plan's "Prepared" block still shows them as
pending, ask the owner first (one message, the recommendation first) and record the answer there before building.

## What every session keeps to

- **The rulings are settled.** A ruling the code makes impossible is an owner question: stop, say what you found,
  recommend. **Disagree out loud, from the code.** Every `file:line` below was read on 2026-12-11 by a helper and many were
  opened by the part 1 session. Other sessions commit daily: re-open each before building on it.
- **One shared working copy.** Stage explicit paths. Check whose hunks are in a shared file (the board JSON, the plan, the
  ledger, the dictionary, `lib/online-payment-words.ts`, `docs/agents/legal/LEGAL_INDEX.md`) before staging. **Ask the
  owner before any commit.** No commit footer naming an assistant. Edit the board JSON by hand; never re-write it whole.
- **No production rows**, counts and schema only. A migration updates the data dictionary, the snapshots and
  `supabase/migrations/MANUAL_PROD_STEPS.json` in the same unit of work, with a rolled-back SQL check
  (`scripts/online-payments-stage0-check.sql` is the pattern: a `DO` block that ends `RAISE EXCEPTION '…_PASSED'`, run
  with `node scripts/db-query.mjs --dev -f …`).
- **Words through `/marketing`, emails and notices through `/legal`.** Reuse the sentence another path already shows for
  the same moment. One spelling (`npm run check:spelling`); dates through `formatStoredDate`, times through `formatTime()`.
  **A card refund's timing is "Your card company decides when it shows." (A8); never "5 to 10 business days" in new words.**
- **Dev server:** it is running; start nothing. New files mean one restart at hand-off.
- **Release order (from L1):** Stage 0's code (commit `039ee4f5a`, on dev) must not reach production before the new
  Payments Terms version. Say so in the hand-off and in the release notes record; do not push anything to fix it.

---

## Session A — one set of alerts, and the new policy versions

Needs: **L1** and **N1** ruled.

### A1. The legal versions (L1, recommended)

Draft and finding: [`docs/agents/legal/drafts/ONLINE_PAYMENTS_STAGE1_ADDENDUM.md`](../../agents/legal/drafts/ONLINE_PAYMENTS_STAGE1_ADDENDUM.md).

- **F1:** production has served Payments Terms `2026-12-10` since 2026-12-10 (master job 304). Stage 0's commit
  `039ee4f5a` rewrote three passages of that file on dev and moved its sha256 from `802dc4f1…` to `5e885507…`.
  **Restore** `lib/legal-documents/payments/2026-12-10.md` to `git show origin/master:lib/legal-documents/payments/2026-12-10.md`
  and its sha256 in `PAYMENTS_TERMS_VERSIONS` (`lib/legal-documents.ts`) to production's.
- Freeze **one new dated version** (provisional, the promote day; never ahead of a promote day) of Privacy, Data Terms,
  Terms (a carrier file, text unchanged) and Payments Terms, from the 2026-12-10 texts **as production serves them**, with
  the addendum's sentences: Stage 0's M1 fee correction, A1's wider recipients, Stage 0's S2 (a refund we make waits
  while online payments are switched off). Register each sha256; move `PAYMENTS_TERMS_VERSION` and
  `EVENT_TICKETS_TERMS_VERSION`; set `PAYMENTS_TERMS_SUMMARY` to the addendum's line. `oldestAccepted` stays.
- Re-read the Data Terms dispute sentence against what B14 builds (the addendum's NOTE) before freezing.
- Run `tests/unit/legal-*` and the release-day count note into the addendum's "Before this can be published".
- Update `LEGAL_INDEX.md` (a row for the new version; the 2026-12-10 row says production's text is the frozen one).

### A2. One notice helper (C6) with one rule (N1, recommended)

**Rule:** the people who can refund that path's money, plus owners. Tournaments and house league keep **exactly** who
they tell today; only events widen. The treasurer is not added (cannot refund, owner ruling).

The lists today (leads):
- `refundPeople` `lib/online-payment-landing.ts:86` — `canRefundOnline` = the `create_tournaments` capability (owner,
  admin, anyone granted it).
- `leagueRefundPeople` `:249` — `canRefundLeagueOnline` → `canHouseLeague(…,'takeFees')` (owner, admin, league admin,
  league registrar who open House league).
- `eventOwnerIds` `lib/club-event-card-server.ts:211` — **`role = 'owner'` only**; its caller's comment says "owners and
  whoever opens Events" (`lib/club-event-refund-server.ts:346`). Events access is `opensEvents`
  (`lib/club-events-place.ts:23`): by default owner, admin, league admin, league registrar, plus anyone given Events.
- `disputeAnswerer` `:539` (active owners; the lead, who connected payouts or else the first owner, is emailed);
  `sponsorshipPeople` `:2148`.
- Tournament "Payment received" calls `notify()` with **no userIds** (`:1332`, `lib/notify.ts:162-208`: every active
  member, staff limited to their tournaments). Leave its recipients as they are; record that in the helper's comment.

Notice paths: `raiseOnce` (`:96`) raises pinned items; `NOTIFICATION_CATEGORY` (`lib/notification-labels.ts:461`) decides
pinned ("act") or feed ("know"); resolvers in `NEEDS_ATTENTION_END` (`lib/needs-attention.ts:952`). Events send through
`notifyEventPeople` (`club-event-refund-server.ts:347`, kind `event_refund`, "know"), `notifyOwners`
(`club-event-card-server.ts:660`, `event_late_refund`, "know") and direct `notify()` for withdraw requests
(`event_withdraw_request`, "act"). A new "act" kind needs its resolver, or it never clears.

### A3. The alerts, on the helper (N1's table)

| Moment, events | Today | Build |
|---|---|---|
| D1/A5 Payment received | nothing (`landEvent` `:2222`, `afterEventLanding` `:2258` send the family copy only) | the quiet `payment_received` notice, email only for people who opted in |
| Refund made in Stripe | "know" to owners (`tellFromStripe` refund-srv `:365` → `:391`) | same, to the Events group |
| D3 Refund didn't reach the card | "know", owners (`afterAnswer` refund-srv `:237` → `:264`; late refund `tellRefundFailedOnce` card-srv `:572`) | pinned, to act on |
| B13/D2 Bank debit bounced | **nobody** (`markReturned` `:384-398` returns before `afterDebitBack` for an event) | pinned item; `raiseDebitNotice` (`:438`) finds no registration items for an event (`:463`): give events their own arm |
| B14/D4 Dispute opened | answerer copy only, no email, link `/admin/events` (`afterEventDispute` `:2281`, `:2290`) | as the other paths (`raiseDisputed` `:688`): answerer copy, **desk copy** (`:714`) to the Events group, `sendDisputeOpenedEmail` (`:770`) in event words |
| Dispute 3-day reminder | skipped (`sendDisputeReminders` `:796`, skip at `:813`) | sent for events |
| B12/A1 Request to withdraw, 7-day reminder | owners (`askToWithdraw` refund-srv `:789`/`:809`; `remindMovedRequests` `lib/club-event-move-server.ts:127`/`:150`) | Events group plus owners |
| D5 Where it opens | `/admin/events` or the event | the sign-up it is about (check the event page reads a sign-up deep link; add one if not). Tournament items open the team (`recordHref` `:239` has no `team=`); house league already opens the child |

Event words follow `/legal`'s ticket rules: no "receipt", no "Stripe" in a family email; a staff notice names at most the
sign-up's contact. When staff press Refund themselves, no notice (as the other paths).

### A4. B16 and the leads

- **B16:** `announceTeamPaid` runs from the hand-record routes only; call it from the tournament landing too. **Skip any
  address that already got the receipt** (owner, part 1 summary), so the payer is not emailed twice.
- **L4** (plan §3.2, Stage 1 checks it): a payment with no receipt address is marked as receipt sent and never retried.
  Report true or false with evidence before building anything for it.
- Optional, Stage 0 `/legal` SHOULD S1: the owners' late-payment notice adds "FieldLogicHQ's fee isn't returned either."
- The code comments of plan §4 fact 5 that say "owners" move with the change.

---

## Session B — Cancel while one payment is disputed (O0-1)

Needs: **H1** ruled. `/accounting` reviews before hand-off.

**What part 1 found (opened):**
- Cancel refuses the whole event: `onlineRefundRefusal(scope, cancel)` `lib/club-event-refund-server.ts:173-188` →
  `S.disputedCancel`; called by Cancel at `:563` (`cancel=true`), by take-off at `:441` and a withdraw yes at `:852`.
  "Disputed" = `disputedPayments` (`lib/refund-guard.ts:18-28`): `needs_response` or `under_review`, never an inquiry.
- **A refund made while a dispute is open already waits.** `makeClubRefund` (`:140-165`) returns early while the payment
  is disputed or the switch is off; the row stays `pending` with no Stripe id; `sweepClubRefunds` (`:676-719`, daily job
  `app/api/platform-admin/stripe-fees-daily/route.ts:107`) tries again and goes ahead once the dispute closes.
- **The bug:** a lost dispute calls `online_payment_reverse` (latest `597_a_lost_dispute_after_a_part_refund.sql:22-156`,
  event arm `:80-116`). It reverses the books and sets `reversed_at`, but **never touches `club_event_refunds`**. The
  pending refund is then asked of Stripe, refused, and moved to `by_hand` by `club_event_refund_answer` (mig 589
  `:488-555`): the club sees "Refund by hand" for money the bank already gave back.

**Build, in order:**
1. **Migration (next free number; 632 was the last on 2026-12-11):** re-create `online_payment_reverse` so the event arm
   voids that payment's refund rows that have not gone out: `pending` with no `stripe_refund_id`, `waiting`, and
   `by_hand` (never `succeeded`; a `pending` row Stripe already holds stays, and its answer settles it). Set `voided_at`.
   The same function runs for a bank debit taken back after it cleared, where voiding is equally right. Check the shape
   constraint (mig 589 `:154`) and that `club_event_refund_answer` ignores `void` (589 `:505`).
2. **Won after lost:** `club_event_dispute_won` (only definition `581_…:485-502`) restores the income. If the event was
   cancelled (or the sign-up taken off) and its refund was voided by the loss, open a new one
   (`club_event_refund_open`; the unique index allows one non-void cancel/take-off refund per payment, 584 `:86`).
3. **A lead to check, report before fixing:** `online_payment_dispute_apply`'s won branch (584 `:1245-1251`) recomputes
   `online_payments.status` from `online_payment_refunds`, which is empty for events, so an event payment with club
   refunds may read `paid`.
4. **The rolled-back check** covers: lost voids a pending refund; lost voids a by-hand refund; a succeeded refund is
   untouched; won-after-lost on a cancelled event opens a refund again.
5. **Then Cancel:** drop the `disputedCancel` refusal for Cancel only. Cancel ends the event, refunds everyone else, and
   leaves the disputed family's refund pending. **Keep the `disputed` refusal** for take-off and a withdraw yes.
6. **The words (H1, recommended):** the sign-up list pill **"Refund waits for the dispute"** and its line "The payer's
   bank is disputing this payment. If you win, the refund goes out by itself. If you lose, the bank has already paid them
   back and no refund goes." A held refund = `pending`, no Stripe id, and a blocking dispute. Places that today say "Refund
   on its way" for it: `refundPill` `components/admin/kit/club/events/WhosComing.tsx:921-932` (words
   `lib/club-event-refund-words.ts:242`), `refundWhy` in `RefundByHand.tsx:32-37`, the window line
   `lib/club-events-words.ts:252-256`. Cancel's confirm and its result count the held refund. The family's cancellation
   email (one per sign-up by refund status, refund-srv `:589-618`) needs a held variant: `/legal` writes it.

---

## Session C — the refund door on the team's record (O0-4), and the payer line

Needs: **P1** ruled (and **P2** if it is built here). `/accounting` reviews before hand-off.

**The approved drawing:** https://claude.ai/artifact/31Lv6xpHh4978bXTd2v5Yn, saved copy
[ONLINE_PAYMENTS_STAGE1_O04_DRAWING.html](ONLINE_PAYMENTS_STAGE1_O04_DRAWING.html). **Build only to it.** Its words are
drafts for `/marketing` (and the book line for `/accounting`).

**Ruled 2026-12-11 (owner: "I agree to the drawings as recommended"):**
- **R1** The payment sits in its own group, "Not in the record", between Received and Still due, and the group shows for
  a team no longer accepted too.
- **R2** The team list shows a quiet "To refund" chip until it is refunded.
- **R3** The alert opens the team's record at the row with the confirm window already open (as the "paid twice" item
  does with `overHref`).
- **R4** A deleted team's payment: the same confirm opens from the item over the Teams list, and the item's last line
  says so; the window says no email goes (`sendRefundEmail` returns early without a team).
- **R5** No "Note to the team" box.
- **R6** The row, button and toast show what the card was charged, fee included.
- Drawn without an ask (shipped rule): once refunded, the row stays as history with the amount struck through.

**What part 1 found:** the server already allows it. `app/api/admin/tournaments/[tournamentId]/registrations/online-payments/route.ts:130-181`
refunds an unrecorded payment in full and forces the fee back (`:155-156`, S0-5); a part refund is refused by the
database (mig 382 `:342`). **The screen is the gap:**
- The record reads only `tournament_team_payments` (`listTeamPaymentsForRecord`, `lib/team-payments-server.ts:220-320`;
  GET in `registrations/payments/route.ts:88-152`), so an unrecorded payment (status `paid`, `landed_at` null) never shows.
  Add those payments for the team (and refunded ones, for the history row).
- `TeamRecord.tsx` (~390) shows the Payment section only for an accepted team or a clearing debit: show it when an
  unrecorded payment exists.
- Rows `app/[orgSlug]/admin/tournaments/registrations/components/TeamPayments.tsx:551-620`; do not reuse `RefundWindow`
  (`OnlinePaymentWindows.tsx:144-296`, All/Part and a fee box). Mirror the house-league confirm
  (`components/admin/kit/club/league/registrations/RegistrationsScreen.tsx:1203-1226`, words
  `lib/house-league-money-words.ts:301-309`), **except** its "nothing changes in the season's book": mig 632 books a
  "Processing fee refunded" line in the tournament's book.
- The alert: raised at `lib/online-payment-landing.ts:1111-1117` with `recordHref` (`:239`); add `team=` and `refund=`.
  The page reads them at `page.tsx:1688-1700`, but `TeamPayments.tsx:358-365` opens a refund only for an overpaid row:
  extend it. The item today passes `day: null` (a one-line fix to give it its date). The Reason comes from the database's
  `land_error` text: map each cause to a plain sentence.
- The delete refusal already says "refund it from the team's payments" (`lib/registration-words.ts:209-213`); it becomes
  true.

**P1, the payer line (recommended):** "Your payment of $X couldn't be added to {team}'s record. {Organizer} will refund
it. Questions go to {organizer}." Today the payer reads `PAY_WORDS.error.unrecorded` ("still being recorded… check back
later", `lib/online-payment-words.ts:850`) or, for a team no longer accepted, `notAccepted`/`ended` (`:839`, `:840`), because
`lib/team-pay-facts.ts:115-124` checks not-accepted before unrecorded. Put unrecorded first (house league already does,
`lib/league-pay-facts.ts:486`). The payer's receipt list (`lib/team-pay-view.ts:141-169`) shows the payment as paid: say
what the refund line shows once refunded.

**P2, clearing a team's contact (recommended: a staff action, drawn first):** owners and admins get "Clear contact
details" on a team that can no longer be deleted, also after the tournament is finished; amounts and receipts stay; the
clearing is logged. Today staff can clear `coach` and `email` (`lib/team-update-allowlist.ts:24-33`), not `coach_email`,
the registration answers or the payer's email, and nothing once the tournament is completed (teams route `:477`). If the
owner rules it, **draw it first** (`/design`) and bring the drawing; do not build it from this prompt. The alternative: we
clear it ourselves on a club's request.

Run `npm run check:layout -- --changed` on the team record and the pay page.

---

## Closing Stage 1 (the last session)

1. `npm run verify:changed`, `npm run typecheck`, the unit tests for the files touched, `check:layout -- --changed`.
   Report anything skipped and why.
2. `/review` on the diff; `/legal` on every email and notice; `/accounting` on O0-1 and O0-4.
3. Offer `/docs` (help that names who is told: `lib/help-content/org.tsx` 3632 and 3676; plan §4 fact 5).
4. Offer a short walk of what a person can see; say which items are proven by tests only.
5. Ask before committing. In the same commit: tick the built items in plan §2 Stage 1 and replace the
   `payments-one-standard` board line (replace the text, never add to it).
6. Write the Stage 2 build prompt, or say what Stage 1 left that must come first.
