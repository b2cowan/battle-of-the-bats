# Online payments, one standard, Stage 4 Session A: every refund lowers Collected, S1, L5, the kept fee (product bookkeeping review)
**Last verified:** 2026-12-14 (code and migrations read before the build; counts only on both databases: production holds **0** tournament online money-out lines, dev holds 9, of which 4 are refund lines, none in a closed year)
**Re-verify by:** the Session A commit; any edit to `isFeeRefund`, `online_payment_post_out`, `online_payment_refund_land`, `online_payment_cost_out`, or the by-hand fee-return door
**Depends on facts:** product review (a club's own books), not FieldLogicHQ's own tax. Rulings S0-6 (our fee and Stripe's are kept on every refund), S1 (a) 2026-12-12, Stage 4 asks all A 2026-12-14. Earlier reviews: `ONLINE_PAYMENTS_STAGE1_SESSION_C_REVIEW.md` (M1, S1), `ONLINE_PAYMENTS_STAGE0_REVIEW.md`.

## Question(s) this answers
1. A4: which refund lines net against the income they return (lower Collected), and which stay spending? How is a tournament refund line recognised?
2. S1: the never-recorded, club-paid fee line at the refund.
3. L5: what test keeps a Stripe cost out of a book that never held the payment?
4. A4 (ours): recording "kept" on the late event fee-return door.

## Verdict
The reading is right: **the book lines don't change, the figures do.** One principle decides every case: **a refund line nets only the income that was booked.** Money the book never counted as income, given back, is the club's cost. Cash on hand is untouched (it reads movements, not figures), and the year's net cannot move (a line moved from money out to negative money in changes in − out by zero). No MUST. Two SHOULDs, one note.

## Answers
1. **The netting set (confirmed as proposed):**
   - Nets (lowers Collected, leaves Spent): house league `league_registration` expenses (refund and bank reversal, as today); `sponsorship_deal` expenses filed `club_sponsorship` (as today, including the Stripe-dashboard refund's fee line, which returns fee income the sponsor was charged); **events**: `club_event` expenses with category `event_tickets` (the ticket refund, "Processing fee refunded" where that fee was booked as income at landing (mig 584:900, only when the fee carries tax), a team bill's refund on the club's book, and a reversal); **tournaments**: the refund lines (full, part, "refunded another way", all filed "Refunds") and the reversal (filed "Returned by the bank").
   - Stays spending: every "Payment processing" line (landing cost, Stripe extras, dispute and returned-debit fees, the late-payment fee line of mig 631, an event's untaxed fee given back through `club_event_cost_out`), and **the open one, ruled: the tournament and house league "Processing fee refunded" line stays spending.** That fee was never income on the book (the landing books `base_amount` only, mig 382:725; house league books the child's fee only), so giving it back is the club's processing cost under S0-6, not returned income. Same principle as the event case, opposite facts.
   - GST/HST back counts nowhere (`countsAsActual`), as before.
   - **Recognising a tournament refund: option (a), a category stamped as the line is written** (`tournament_refund` for "Refunds", `tournament_returned` for "Returned by the bank"), set inside `online_payment_post_out` so every caller (and Session C's hand refund, which writes the same "Refunds" line) gets it. Option (b) (matching the item's name) fails on a renamed item and on the NULL item `club_tournament_out_word` leaves when an income word has that name. The closed-year limit of (a) is moot today: production holds no such lines, dev's four are in open years, and from now on every line is stamped at write time. Backfill the open-year lines in the same migration.
   - Events re-reading closed years: acceptable. Collected and Spent of a closed year shift by the same amount, the closing balance and net do not.
2. **S1 confirmed as proposed.** Never landed (no team-payment row), club paid the fee, `fee_amount > 0`, the tournament keeps a book now → one "Payment processing" line for `fee_amount`, dated the refund day (N2 of the Stage 1 review), as `processing_cost_entry_id`. Book off → nothing, no shelf, no ledger. It cannot coincide with the family-paid line (`fee_refunded` is 0 when the club pays).
3. **L5: the build prompt's test is wrong; the proposal is right.** `receipt OR book on now` lets a payment that **landed while the book was off** (its team-payment row exists with no receipt line) post a Stripe cost once Accounting is added: that is L5 itself. The rule, in one helper used everywhere a tournament payment's cost or fee-back is booked: **landed → only when its receipt line is in the book; never landed → only when the book is kept now.** Applied to 637's fee-back line too, it changes one case: a landed-while-off, family-paid payment refunded after Accounting is added books no fee-back line (there is no income beside it to set it against). Correct.
4. **The kept fee: confirmed.** Recording `fee_returned_cents = 0` is what the automatic settle records for the same Stripe answer (`club-event-card-server.ts` ~542); mig 604's trigger writes a credit only above 0; the fee record keeps the fee as earned, which S0-6 says it is. Nothing else is owed.

## SHOULD
- **S-A1. A planned "Refunds" spending line stops collecting actuals.** A tournament refund now files on the revenue side under its own "Refunds" row (a visible contra-revenue row, the standing "visible lines" position), so a club that planned refunds as spending sees that budget line read $0 actual. Rare, not wrong; say it in the help (`/docs`, Session D) rather than move the line's word.
- **S-A2. Keep the independent arithmetic check in step.** `scripts/check-club-money-arithmetic.mjs` re-implements the rule (league only today, already missing sponsorships). Widen it with the same set so the check proves the new figure rather than disagreeing with it.

## NOTE
- N1. The refund window's confirm for S1's case says the fee goes in the book as one line (words through `/marketing`); its condition must be the same helper's answer, never `tournament_fee_book_on` alone.

## Sources
- Read 2026-12-14: `lib/club-money-figures.ts` 645–655, 797–853; `lib/club-budget-report.ts` 652–706; `lib/club-year-compare.ts` 70–90; migs 318 (fiscal lock, label columns), 358:281 (`club_tournament_out_word`), 382:394 and :725, 390, 501, 581:315, 584:893–915, 589:260–302, 604:344, 631, 634, 637; the line census of every online writer (Session A's build notes).

## Professional sign-off needed?
No.

## What the session did with it (2026-12-14)
- (1)–(4) built as ruled: mig 646 (dev), `isFeeRefund`, the by-hand door. Fixture `scripts/online-payments-stage4-books-check.sql` 7/7 on dev.
- S-A1: owed to Session D's help. S-A2: done (the arithmetic check carries the same rule and event, tournament and sponsor refund lines).
- N1: the window's condition is `tournament_fee_book_on`, which is the helper's answer for a never-landed payment.
