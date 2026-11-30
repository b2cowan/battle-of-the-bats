# Board Ready Stage 5 Part 4, Session 2: paid club events, the club records payment (build review)
**Last verified:** 2026-11-30
**Re-verify by:** before Session 3 (card) or Session 4 (refunds, receipt) is built; a club event outside the club's province; Québec, BC, MB or SK opens; the owner rules on a registration day measured by payment rather than sign-up
**Depends on facts:** the PRODUCT's customer-club bookkeeping (not FieldLogicHQ's own books); `BOARD_READY_STAGE5_PAID_EVENTS_REVIEW.md` and `BOARD_READY_STAGE5_P4_SESSION1_ASKS_REVIEW.md` read first

## Question(s) this answers
- Does mig 578 and its libraries book a club-recorded event payment correctly (tax inside the total, the club's registration day, two ledger lines, no person in a line, undo by void)?
- Does Budget vs. Actual keep the new GST/HST lines out the way sponsorship's are kept out?

## Finding
No must-fix. Verified in the code:
- `club_event_tax_inside` (mig 578 line 320) rounds `total x bp / (10000 + bp)` half up; `taxInside` in `lib/club-event-price.ts` is `floor((2*T*bp + d) / 2d)`, the same half-up on integers. Equal for every non-negative input.
- Tax is worked once on the total, frozen on the sign-up with its rate, name, amount, the club's number and the seller's name. A change of people on a held sign-up works it again on the new total with the frozen rate. Registration needs a number (mig 525 constraint), so a taxed row can never lack one.
- Held spots, released spots and a $0.00 sign-up write nothing to `accounting_entries`. Only `club_event_payment_received` does.
- Mark received posts income net of tax (`total - tax`) under Club events > Event tickets, and the tax as `gst_hst_collected`, both `source_module = 'club_event'`, dated the day the money came (cash basis, the same as sponsorship). The two lines add to the total exactly. Descriptions are the event and its day; the person appears nowhere. Undo voids both lines with a reason and appends an `undone` mark.
- Budget vs. Actual: `countsAsActual` / `isPassedOnTax` test only `category === 'gst_hst_collected'` (`lib/club-money-figures.ts` 792), and the new tax line carries that key, so it is out of every figure and still in cash on hand and the month balance. Nothing is missing there. `fileLine` (`lib/club-ledger.ts` 202) files it under "GST/HST collected" by the same key.

## Recommendation (the numbered list returned to the caller)
SHOULD
1. `lib/club-ledger.ts` 206: `byItsSource` is true only for `sponsorshipDeal`. Add `|| l.sourceModule === SOURCE_MODULE.clubEvent`, and add a `club_event` branch beside `lib/club-ledger-read.ts` 321 and `components/admin/kit/club/money/LedgerWindows.tsx` 743 ("This line was written when an event payment was marked received. To change it, undo it on Who's coming."). Today the line is locked (sourced) but gives no reason and no way back.
2. mig 578 line 691: the tax line sets `budget_category_id = v_cat`; sponsorship's (mig 528, 212) sets none. Drop `v_cat` from the tax insert so the passed-on tax is never half-filed (category with no item).
3. `lib/club-event-signup-server.ts` 164: `expectTotal` compares the total only, yet the message says "price or tax changed". Also send and compare the tax cents (or the tax class), so a Taxable-to-Exempt flip between "Check" and "Hold" is shown again, not silently held.
4. `components/admin/kit/club/events/PriceBlock.tsx` 133: the hint "Includes $X HST on each person" works the tax per ticket; the books work it once on the total, so a party can differ by a cent. Word it as "about" or show it on the adult price only.
OWED-LATER
5. Session 4's receipt: every field it needs is frozen (seller, number, rate, name, tax amount, payer, counts, unit prices, paid day and method; the reference sits on the mark). Still to add: a receipt version, cumulative `refunded_cents` and `credited_tax_cents` (credit note tax from the cumulative amount), and the over-$100 set on a taxable ticket.
6. The registration day is judged at SIGN-UP (`v_from <= v_today`). A sign-up held before the day and paid after it stays untaxed although the payment (the tax point with no earlier invoice) falls after registration. Owner ruling 10 chose this; put it to the accountant.
7. Rate is the club's billing province on the sign-up day; no guard exists for an event in another province (events have no province field). Ruling 10 says such an event waits for `/accounting`. Add one sentence in the window's tax note; reread CRA Memo 3-3-5 / Schedule IX before it matters.
8. GST-only provinces (BC, MB, SK, QC) charge 5% with no PST/QST; fine while those clubs are not open, an accountant question before then.
9. Organization deletion cascades `club_event_payments`; the six-year promise (ask 1) needs the club to be offered its records first.

## Sources
- Code read 2026-11-30: mig 578, `lib/club-event-price.ts`, `lib/club-event-money-server.ts`, `lib/club-money-settings-server.ts`, `lib/club-event-signup-server.ts`, `lib/club-ledger.ts`, `lib/club-money-figures.ts`, `lib/club-money-words.ts`.

## Professional sign-off needed?
No for the build. Yes (the club's accountant) for item 6 and for taxing a dinner as Taxable by default, as already flagged in the paid-events review.
