# Camps and clinics Session 4 BUILD review: camps' money (migs 668, 669; the camp arms of the shared online-payment functions)
**Last verified:** 2026-12-21 (code and migrations read, nothing run; report only; the S1 and S2 camps files read first)
**Re-verify by:** the fixes below; the first live camp payment; a Québec, BC, MB or SK venue or club; CRA reissues GI-037 or Memo 21-1
**Depends on facts:** registered for GST/HST, regular method; R1 (tax inside OUR application fee, per-fee record); Stage 0 (our fee is never returned on any refund); card 3.5% + $1.50, bank debit 2.5% + $1.00

## Question(s) this answers
- Are the Session 1 MUSTs met? Is our fee on a camp payment recorded, taxed and reported like an event's, and what happens to it on a camp refund?
- Does tax inside the price, the receipt, the credit note, a dispute and a closed fiscal year come out right?

## Finding
**Our side: right.** `online_payment_fee_record_write` (mig 604:233-300) fires on any payment that becomes paid and takes `source = NEW.flow`; 'camp' is already in its CHECK (604:65); `camp_online_land` sets status paid with `application_fee_amount` set at open (668:743-753, 813). One record per landed payment, tax on OUR fee at the club's billing province (R1). A club's camp refund is a plain Stripe refund with no `refund_application_fee` (`lib/stripe-connect.ts:259-265`, Stage 0), so on a cancel the family gets the whole charge including the card-fee line and the club carries Stripe's cost and ours; the fee record stands and no credit record is owed (604's credit trigger is on `club_event_refunds` only, and a camp has no late-payment refund). Lists checked: `FeeSource`, payouts, platform Payments list, receipts, overdue debits (`'all'`), page close, `online_payment_cost_out`, lock, reverse, dispute apply all carry camp.
**Tax inside:** rounding is per payment (68:522, 523), a refund's tax is the payment's running total (669:46), a whole refund returns exactly the tax held. Deposit 500 + rest 500 at 13% books 58 + 58 = 116 against 115 on 1000: each payment is its own total, as S1 MUST 5 asked. Exempt and unregistered: class `exempt`/`none`, no tax lines, no credit note (669:155), footer "No GST/HST was charged".
**Dispute and closed year:** a lost dispute takes back only what the books still hold (668:925-931), the family's fee follows 501(f) (668:1512-1514), won restores the same lines (668:955-972); landing, refunds and Mark received book on `club_sponsor_book_day`, reversals and credit notes on today, so no line lands in a closed year.

## Session 1 MUSTs
1 met (fee shown per press, `CampPayPrice`; hand payments carry no fee: 668:526, 613). 2 met in substance (footer words differ, no banned words: `club-camp-money-words.ts:470`). 3 met (frozen on the record 668:459-464; class locked once money exists, ES099 668:1022). 4 met (received not prices, "replaces version N": words 465). 5 met (668:524-525). 6 drawings only.

## Defects
1. **MEDIUM. The receipt's tax figure leaves out the tax inside a family-paid card fee.** `club_camp_receipt_issue` sums `payment_shares.tax_cents`, which hold only the camp fees' tax (668:522-524, 639); the fee's tax (`fee_tax_cents`, 668:523) is on no share. The books' GST/HST line, the "payment received" email (`club-camp-money-server.ts:306`) and the credit note all include it. $400 camp at 13% plus a $15.50 fee: books and email $47.80, receipt "Includes HST $46.02", and the fee line reads "not part of the camp fees" though it is taxed. Fix: carry the fee's tax into the receipt (a `fee_tax_cents` on shares and refund shares, split like the fee) and label the fee line "includes HST".
2. **MEDIUM. An unpaid camp pay page keeps the family's email for ever.** `club_camp_online_open` copies `contact_email` to `online_payments.payer_email` (668:747-753); mig 606's sweep clears only `flow = 'event'` (606:44). `club_camp_signup_leaves_record` (668:1052-1055) promises "nothing personal stays" but the online payment row keeps it. Fix: a new migration adding 'camp' to the sweep; the Data Dictionary line (`payer_email`) says "every other flow" keeps it, update it. Route to `/legal`.
3. **LOW. Credit note number can repeat.** `club_camp_refund_finish` numbers by count of other notes (669:156). If a settled part later fails (`part_failed` clears the note, 669:251) and settles again, the count can equal a later refund's number (C1 sent, C2 issued, first redone as C2). Fix: number from the highest suffix, and keep a voided number reserved.
4. **LOW. Fee tax on a part refund is rounded per part, not by running total** (669:53). Two parts of an odd fee tax (57c) return 29 + 29, one cent more than collected. Fix: use the running-total method as for the camp fees.
5. **LOW. "Mark refunded" accepts a day before the money** (669:276 checks only "not future"; mig 654 does this for event refunds).
6. **LOW. A Taxable camp whose venue is in QC, BC, MB or SK gets 5% GST** (`gst-hst-rates.ts` GST_ONLY) with no QST/PST: the receipt would state a rate that is not the whole tax. Refuse or warn Taxable there until researched.

## Questions for the owner
- Defect 2: clear camp pay-page emails at 90 days like events (recommended), or keep them as paid payments do?
- Defect 6: refuse Taxable for a Québec venue now?
- Camp cancel returns the whole charge while our fee stays: is that the intended cost to the club (it matches events)? The refund window says so (`feeKept`); confirm the cancel confirmation does too (not read).

## Sources
- Existing files only: `BOARD_READY_STAGE7_CAMPS_S1_REVIEW.md`, `BOARD_READY_STAGE5_P4_SESSION3_CARD_REVIEW.md`, `OUR_FEE_RECORD_PLAN_REVIEW.md`, `ONLINE_PAYMENTS_STAGE0_REVIEW.md`. No new web research.

## Professional sign-off needed?
No for our books. A club's accountant: whether the fee line's tax belongs on the receipt as tax inside (events do it the same way), and QST/PST on a camp.

## Handled in the build session (2026-12-21)
- **1 fixed.** `fee_tax_cents` on payment shares and refund shares (668), split by the fee shares; the receipt body carries `feeTax` and the fee line reads "Card fee, paid by {payer}, includes $x HST" on a taxable camp. Probe: every payment's fee tax sits wholly on its shares; a receipt states it.
- **2 fixed differently, no change to mig 606.** `club_camp_signup_leaves_record` (668) empties `payer_email` on that sign-up's camp pay pages that never took money, when the sign-up goes with no money moved: the camp's own "nothing personal stays" promise, kept in the step that makes it. Owner question 1 is therefore narrower: a pay page abandoned while the sign-up stands keeps the address only as long as the sign-up (which holds it anyway).
- **3 fixed.** A refund keeps the number it was first given (a part that fails after settling empties the note's day and body, never its number); a new number is the next after the highest on the record. The club's record and the receipts show a note only while its body is set.
- **4 fixed.** A part's fee tax is the running total over the payment's parts.
- **5 fixed.** "Mark refunded" refuses a day before the payment's `paid_on` (ES037), with its own words: "Choose a date from the day the money was received to today, and how it was sent." Probe checks it.
- **Question 3 answered: it did not.** The camp cancel confirmation now adds "Stripe's fee and FieldLogicHQ's fee on them aren't returned to you, so you carry the card fees families paid", matching a paid event's cancel.
- **6 left to the owner.** Paid events and sponsorships read the same rate table.
- 668 and 669 re-run on dev 2026-12-21 under the owner's yes for faults found in testing.
