# Online payments, one standard, Stage 1 Session B: a club event cancelled over a disputed payment (product bookkeeping review)
**Last verified:** 2026-12-11
**Re-verify by:** the Session B commit; any edit to mig 634, `club_event_refund_done`, `club_event_paid_cancel` or `online_payment_dispute_apply`
**Depends on facts:** product review (a club's own books for a club event), not FieldLogicHQ's own tax. Code read on dev, schema only.

## Question(s) this answers
- Are the club's books right when a lost dispute voids a held cancel refund, when a win after a loss reopens it, and when a win comes with no loss?
- Is the cancel window's treatment of the disputed row right? Are the two gaps the builder flagged real?

## Finding
Books are right in all three paths. A refund row that is pending (no Stripe id), waiting or by hand has booked nothing: lines and the credit note are written only in `club_event_refund_done` at success (answer function), so voiding such a row leaves the books as the loss left them. Nothing double counts and no credit note is issued wrongly.
- **Lost, refund held:** `online_payment_reverse` takes back posted tickets+fee less lines of succeeded refunds, plus tax (mig 634 lines 93-128); the void at 129-140 books nothing. No credit note (none was owed: nothing was refunded).
- **Won after lost, reopened:** `club_event_dispute_won` restores the same lines, clears `reversed_at`, then opens one refund for everything left (211-217). At success `refund_done` books its lines and its credit note then, because `reversed_at` is null again. No double count.
- **Won, no loss:** `d.won_back_at` is null so `dispute_won` never runs; the held row is simply sent by `sendWaitingRefunds`; lines and credit note at success.
- **Processing fee:** 597's fee block counts only succeeded refunds' `fee_back_cents`; a voided or pending row returned no fee, so counting it would be wrong. Right.
- **Won-branch status drift:** confirmed (`online_payment_dispute_apply` recomputes from `online_payment_refunds`, empty for events). No amount reads it; amounts come from `club_event_refunds`. Side effect: a payment refunded in part reads `paid`, so `onlineRefundRefusal` (`lib/club-event-refund-server.ts:194-197`) counts a fully refunded one as "holding" and may refuse for switch-off or dispute with nothing to send. It self-heals at the next `refund_done` (`status in ('paid','partly_refunded')`).

## Recommendation
MUST: none.

SHOULD
1. **Gap (a) is real; reopen on a win.** Lost, then Cancel (kind `taken_back`, `club_event_paid_cancel`), then won: lines return, no refund opens (`club_event_dispute_won` needs a voided cancel/take_off row, mig 634:206-208). The club keeps a family's money, and GST/HST, for an event it cancelled. Fix: also reopen a cancel refund when the event has `cancelled_at` set, the sign-up is `ended`, and no live cancel/take_off refund exists. This is O0-1's own rule (everyone is refunded). A take-off after a loss is the same shape but the club chose it; raise a staff notice on the win ("this family was taken off; refund it?") rather than refunding automatically.
2. **Gap (b) is real; do not reopen it with `club_event_refund_open`.** That is "everything left" and would refund the people still coming. Reopen only through `club_event_refund_open_parts` with the voided row's own parts, or raise the staff notice. A withdraw can only reach this by being pending before the dispute opened (the yes now refuses over a dispute), so it is rare; the notice is enough.
3. **Lock order.** `online_payment_reverse` now locks the payment record, then updates the sign-up (`ends_signup`, line 138); `club_event_paid_cancel` locks sign-up then record. Cancel is now allowed during a dispute, so a Cancel racing a loss can deadlock (one aborts: cancel errors, the webhook retries). Fix: in `reverse`, lock the event and sign-up before the record.

NOTE
- **Cancel window is right.** Leaving the disputed row out of "Cancel and refund $X" and the balance line is correct: nothing is asked of Stripe now (`cancelPreview`, `lib/club-event-refund.ts:63-64`). Add one line to the window (not the fees figure) saying the held amount needs balance cover when a win sends it. `feesCents` stays as is: it counts fees on refunds sent now; a disputed row's fee is kept either way and the window already says fees are never returned.
- A club that refunded by hand and marked it, then loses the dispute, is out twice; the 584 skip (`mig 634:93-96`) books one outflow. Pre-existing, outside this session.
- Credit note is issued only at success, never on pending, void or a loss: correct.

## Sources
- Code and live function definitions read on dev 2026-12-11: `club_event_refund_done`, `_answer`, `_open`, `_left`, `_ends_signup`, `club_event_paid_cancel`, `club_event_put_back`, `online_payment_dispute_apply`, mig 634.

## Professional sign-off needed?
No for the code findings. Whether a club must refund GST/HST on a cancelled event it keeps money for is the owner's accountant's call; the product should not make it silent.
