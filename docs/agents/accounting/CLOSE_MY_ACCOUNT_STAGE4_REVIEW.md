# Close my account Stage 4: closing stops the plans on the closer's card
**Last verified:** 2026-12-15
**Re-verify by:** Stage 6 (the wipe blanks a coach team's Stripe customer email); or if: the close's plan rules, `stopSubscriptionNow`, or Terms §8 change
**Depends on facts:** registered for GST/HST; coach plans are Stripe subscriptions on the buyer's own customer; Terms §8 "stays active until the end of the period you have paid for" (no refund)

## Question(s) this answers
- Any invoice, credit note, refund, tax or bookkeeping consequence of a close that sets plans not to renew (owned, and now plans paid for on others' teams, reason `payer_stopped`), an undo that resumes them, or a close that ends a non-paying subscription now?

## Finding (code read 2026-12-15, report only)
- **No must-fix.** Cancel at period end and its undo (clearing the cancel) raise no invoice, credit note or tax record; the next renewal is an ordinary taxed invoice. "Not refunded" matches Terms §8. A co-owner takes the plan up after the date on their own customer (checkout refuses before it, `plan_still_running`): a new taxed sale.
- **Applied in the build (2026-12-15):** a team the closer alone owns and pays for that the end rule skips (archived) is now stopped at its date instead of left charging; the undo words promise renewal only before the paid-through date (screen, email, reopen page); a plan ended now (payments not going through) is named on the closed screen and email, and the pre-close line says "aren't going through"; the closed email and the paid-for note tell the closer to keep Stripe's invoice emails.
- **SHOULD, built 2026-12-15 on the owner's yes:** the team's owners are emailed when an undo puts a payer-stopped plan back to renewing (`team_plan_renews_again`; no money change, the plan simply renews on the same card).
- **NOTE (pre-existing):** `stopSubscriptionNow` cancels without a final invoice. An `incomplete` subscription's first invoice is a supply not made and should be voided (Stripe voids it at `incomplete_expired`; a manual cancel may leave it payable): test-mode probe, then a best-effort void in that branch only. An `unpaid` one stays a bad debt, never voided. Bookkeeping records no Stripe income yet, so no receivable.
- **NOTE:** "Paid through" reads `current_period_end`, which during a trial or past-due period is not a paid date; harmless (no refund owed, no charge on that date). "Runs to" is the optional label.
