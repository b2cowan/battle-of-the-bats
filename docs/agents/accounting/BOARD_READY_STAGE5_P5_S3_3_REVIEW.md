# Board Ready Stage 5 Part 5 Session 3 part 3: a team changes a billed list (build review)
**Last verified:** 2026-12-12
**Re-verify by:** part 4 (a team's refund or a cancel of an event teams paid for); paid events open on production; any change to mig 638's money functions (`club_event_team_bill_money`, `_lower`, `_excess`, `_received`, `club_event_team_refund_marked`)
**Depends on facts:** none of `ACCOUNTING_FACTS.md`. This is the PRODUCT's customer books (a club's tax documents and ledgers), report only, as the Part 5 Session 1 drawing review and the part 2b review were. The tax rules it checks against are researched in [BOARD_READY_STAGE5_P5_S1_DRAWING_REVIEW.md](BOARD_READY_STAGE5_P5_S1_DRAWING_REVIEW.md) (ETA s.232, SOR/91-44 s.3; verified 2026-12-09, its trigger "before the team bill is built" is this build).

## Question(s) this answers
- Does the build of part 3 (asks 76 to 81, migration 638) keep the S1 drawing review's MUSTs and SHOULDs?
- Is anything a club's accountant should look at?

## Finding
**No must-fix.** Checked against the code and a run on dev on 2026-12-12 (the SQL fixture 23/23; an end-to-end run through the product's own routes; `check:register` balanced on both teams that hold event bills).

| S1 item | As built |
|---|---|
| M1 credit note only where tax was charged | `club_event_team_bill_lower`: a taxable bill gets a note; an exempt or unregistered one is reissued as the next version, lower. The club's and the team's words drop "credit note" when there is none. |
| M2 a higher bill is a whole tax invoice that says it replaces | An add writes the next version (tax = 13/113 of its own total), printed on the receipt's full shell (seller, GST/HST number, buyer, date, terms) with "Replaces version n of {day} ({total})" and what was added. Never called a debit note. A later add subtracts what earlier notes took off before adding, so nobody is billed twice. |
| S1 a part-paid bill | Only what was received above the lowered bill goes back (`club_event_team_bill_excess`); the answer window says so when it applies. |
| S2 the team's book on a give-back | Mark refunded writes the club's two lines back (tickets, and GST/HST as an expense under `gst_hst_collected`, part 4's shape) and ONE line IN on the team's book for the amount, no tax split. A lowered unpaid bill writes nothing in either book. |
| S3 one rule for the cents | Every version's tax is T(total); a note carries T(owed before) − T(owed after); a Confirm received's tax is T(paid after) − T(paid before); a give-back's is T(kept before) − T(kept after). Fixture: bill tax less notes' tax = T(owed). Run on dev: version 2 $195.00 incl $22.43; note $40.00 incl $4.60 (2243 − 1783); $155.00 left. |
| S4 receipt state and contact | Receipt title once nothing is left and nothing waits; each confirmed amount is a dated row; the contact is whoever said the last confirmed amount was sent, else the list's sender. |
| S5 a price added later | A list sent while the event was free stays free (`team_priced`). |
| S6 retention | Requests (which name nobody; the names are the list's rows) go with the list; versions and notes hold counts and money only, and stay. |
| S7 double press | Confirm received carries the amount the window showed; a second press finds a different amount or none and writes nothing (ES070 / ES035). |

## Recommendation
Hand off as built. Three points, none blocking:

1. **SHOULD (carried; a club's accountant):** on a PAID bill that is lowered, the credit note is dated the day the club says yes, but the club's book reverses the tax only when the money is marked given back (the book counts tax on money in and out, which is how every club event line works). Under ETA s.232 the supplier adjusts its net tax in the period the credit note is issued, so across a quarter end the book's tax figure and the return differ by that note until the refund is marked. Same family of point as the carried "the ledger posts tax on payment, the tax point is the invoice date". Nothing to build now; it belongs in the accountant export's notes when that is written.
2. **SHOULD (product, not tax):** an add after a give-back was opened leaves both standing (the team owes more, and the club still owes the give-back). Correct on paper, and each has its document; part 4 may offer to settle one against the other.
3. **Part 4 must keep:** a give-back is credited off the pay line it came from, so it counts in the season that carried that payment. A give-back marked after that season closed still lands there (the 2b review's carrying-season point, now per line).

## Sources
- [BOARD_READY_STAGE5_P5_S1_DRAWING_REVIEW.md](BOARD_READY_STAGE5_P5_S1_DRAWING_REVIEW.md) — its sources (ETA s.232; SOR/91-44 s.3), accessed 2026-12-09
- Code read 2026-12-12: `supabase/migrations/638_a_team_changes_a_billed_list.sql`, `lib/club-event-team-bill-server.ts`, `lib/club-event-receipt-server.ts`, `lib/club-event-receipt-words.ts`, `lib/club-event-refund-server.ts`, `tests/sql/club-event-team-change-fixture.sql`

## Professional sign-off needed?
No for the build. Point 1 is for a club's own accountant when they reconcile a GST/HST return across a quarter end; FieldLogicHQ's own tax position is untouched.
