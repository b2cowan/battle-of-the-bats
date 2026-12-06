# "Record a fee returned by hand" (Board Ready Stage 5 Part 4 Session 6): accounting review before hand-off
**Last verified:** 2026-12-06 (code read on dev; nothing run by this agent; report only)
**Re-verify by:** the first live late-payment refund; the notice or statement build that sets `told_at`; any change to `club_event_refunds_fee_credit` (mig 604)
**Depends on facts:** GST/HST registered, annual filer, regular method, nothing sold yet; `OUR_FEE_RECORD_PLAN_REVIEW.md` (Q2, M2, M7, F3); `GST_HST_RETURN_LINES.md` §10 (a note lands by its own date, never moves a filed period)

## Question(s) this answers
- Does the owner-only door that records a fee Stripe returned (after the automatic read saw none) keep our record honest: only what Stripe says (M7), once, dated right, and without a figure of ours?

## Verdict
**No must-fix before hand-off.** The door does what the plan review asked of F3's follow-up: it never writes a figure Stripe did not show, writes only into an empty `fee_returned_cents`, changes nothing on a refusal, writes the change-log row first, and leaves the credit to the database's own trigger (mig 604), then looks for the credit and says so when none was written. **One MUST before the first by-hand record on a live refund (the credit's date), and three SHOULDs.** All the sums are pennies; the dates and the "can it be corrected later" question are what matter.

## MUST (before the first by-hand record on a LIVE refund)
- **M-A. The credit is dated the refund's day, not the day the fee actually came back.** The trigger sets `credited_at = coalesce(NEW.succeeded_at, now())`. On the automatic path the two moments are the same. On this door they are not: the owner returns the fee in Stripe's dashboard days or weeks AFTER the refund, so the record would say the fee came back on the refund's day. Across a month, and worse across New Year (annual filer), that puts the credit in a period before the adjustment existed. ETA s.232 lets us deduct in the period the credit was given and the note issued; `GST_HST_RETURN_LINES.md` §10: a note lands by its own date and never moves a filed period. Today nothing can be claimed from it anyway (no code sets `told_at`, M2), so nothing is overclaimed; but the page and the six-year file would show a wrong date, and a later claim could be taken in a filed year.
  - **Fix (recommended, needs an owner "yes" because it is a migration, dev first):** one nullable column on the refund, "the day Stripe returned our fee" (from the application-fee refund's own created time, which `readApplicationFeeReturn` can return), set by the door and by `settleFromStripe`; the trigger takes `coalesce(fee_returned_at, succeeded_at, now())`. The credit then carries the real day on either path.
  - **Cheaper acceptable alternative (no migration):** keep the refund's day as `credited_day`, and make the rule explicit and enforced where the claim is made: line 107 is claimed in the LATER of the credit's day and the day the club was told (`told_at`); the page's "Claimable on line 107" column buckets by that later day. Needed in any case for the notice build (a credit told in 2028 about a 2027 credit day must not show as claimable in 2027).

## SHOULD
- **S-A. Show the figure before it is written.** The door reads Stripe after the owner confirms, and the credit record cannot be edited (mig 604). The owner commits blind to a figure he cannot correct. Follow the replay window: read first (a GET that shows "Stripe shows $X of our $Y returned on this refund"), then record. Same reason a partial figure matters (next point).
- **S-B. A partial return can never be topped up.** If Stripe shows fewer cents than the fee (the door records it with a note), the update only fills an EMPTY figure and the credit is one per refund (`ON CONFLICT (source_refund_id) DO NOTHING`); a second, later return of the rest is never recorded. Direction of error is the safe one (we remit a few cents more), and recording Stripe's figure is right (M7). But the answer should say so ("the rest cannot be added later: return it all in Stripe first"), or the door should refuse a partial and say "return the rest, then press again". Recommend refuse-and-say, because this door is a recovery and the usual cause is a half-finished dashboard return.
- **S-C. "Recorded as nothing returned" trusts our own column, not Stripe.** When `application_fee_amount` is 0 or empty the reader returns 0 without asking Stripe (the automatic path does the same), and the door writes 0 and removes the row from the list. That is a figure of OURS standing in for Stripe's answer, on the one door that exists because something was off. Cross-check: if the payment has a fee record with `fee_cents` above 0 and the column says 0, refuse and say a developer should look (do not write 0).

## Checks the owner asked for
1. **M7 (only what Stripe says): holds.** The figure written is the reader's `returnedCents`, from `applicationFees.retrieve(...).amount_refunded`; the fee-refund id is the newest listed. Exception: S-C (the 0 case).
2. **The credit's date:** M-A above.
3. **Partial return recorded with a note:** sound as a record of what Stripe shows; see S-A and S-B.
4. **Refund day in a filed period:** M-A (the same point). Under the alternative, the claim goes on the first open return by the told day; an ITC-style catch-up is not available for a line 107 deduction, so "later return" is the only route and it needs the period rule above.
5. **A bookkeeper would also want:**
   - **One credit, immutable:** met (`ON CONFLICT` and the no-edit trigger; the fixture proves one credit, none on a second press).
   - **Change-log first:** met; the reason can name a customer, so it reads as a money entry (shown to Super admin, Billing and Support only); only Super admin can write it.
   - **The credit is "untold" until the club is told (M2):** unchanged; recording by hand does not make it claimable. The notice or statement build is still the step that does.
   - **The Stripe comparison:** a by-hand record makes ours equal Stripe's, so the "returned amount differs" line clears; a record that stays one-sided is a real difference.
   - **"Recorded, no credit" (a payment with no fee record):** the figure is now written and cannot be rewritten by the door (empty-only update), so the page marks it "needs a developer". Correct; the row keeps the export closed until a developer repairs it.
   - **Live only:** the door refuses a test-mode refund; correct (test rows never reach a return).

## Sources
- Read in this repo: `lib/our-fee-return-by-hand-server.ts`, `lib/club-event-card-server.ts` (`readFeeReturn`, `settleFromStripe`), `lib/stripe-connect.ts` (`readApplicationFeeReturn`), migration 604 (`online_payment_fee_credit_write`), the page and door, the fixture and unit guard.
- `OUR_FEE_RECORD_PLAN_REVIEW.md`, `GST_HST_RETURN_LINES.md` §10 (for s.232(3) and the filed-period rule; not re-fetched today).

## Professional sign-off needed?
No for the build. The accountant's list already holds the tax-point question; add: "a fee returned at Stripe after the refund's day: which date is the adjustment's, for line 107?" (answered by M-A's fix either way).

## Applied after this review (2026-12-06, same session)
- **S-A done:** the door reads Stripe first (GET, writes nothing) and the window shows "Stripe shows $X of our $Y fee returned"; the write refuses (`changed`) if Stripe's figure moved. **S-B done:** a part return is refused (`partial_return`), and so is a figure above our fee. **S-C done:** a 0 is recorded only when our fee record AND Stripe both say the charge carries no fee; otherwise `fee_unclear` (a developer looks).
- **M-A CLOSED (owner 2026-12-06: the recommended migration):** migration 608 adds `club_event_refunds.fee_returned_at` (Stripe's fee-refund created time) and the trigger dates the credit `coalesce(fee_returned_at, succeeded_at, now())`; set by the automatic settle and by the door, whose window names the day before anything is written. If Stripe gives no time for a real return, the door dates it the day it is recorded (it can only land later). Dev only until the next promote (`MANUAL_PROD_STEPS.json`).
- **Still true, small:** a fee returned in two parts over two dates is one credit dated the NEWEST return (the door refuses a part return, so this only arises when both parts are back before anyone records). The line 107 rule for the notice build (claim by the later of the credit day and the told day) still applies: no code sets `told_at` yet.
- `/review` (two lenses) also found and fixed: a read error must not read as "not a finished refund"; a missing charge is not "try again"; a lost answer re-reads the list when the window closes; the audit-first order is now in `platform-audit-money-first.test.ts`.
