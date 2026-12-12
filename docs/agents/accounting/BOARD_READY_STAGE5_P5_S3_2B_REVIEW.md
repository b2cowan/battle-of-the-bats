# Board Ready Stage 5 Part 5 Session 3 part 2b: the team's side of a club event bill (build review)
**Last verified:** 2026-12-11
**Re-verify by:** part 4 (a team's refund or a cancel of an event teams paid for); paid events open on production; any change to mig 633's season trigger
**Depends on facts:** none of FieldLogicHQ's own (this is the PRODUCT's customer books; report only, as the earlier Part 5 reviews)

## Question(s) this answers
- Is a team's bill counted once in the coach's figures (the 2a carry-over)?
- Does a club refund, take-off or cancel refuse a team's bill (the 2a carry-over)?
- May the unpaid bill document print the sign-up reference?
- Any concern with We've sent it, Confirm received's team line, filing, and the season the payment counts in?

## Finding
1. **Counted once: OK.** Every coach figure (Budget vs. Actual, Cash on hand, the register, the season's settlement, the money
   summary) reads the bill from `club_event_payments` as one installment, through the one club-bill reader. No coach read
   touches the `club_event_team_bill` line in the team's book. `check:register` held to the cent on the team holding a paid
   $210.00 bill and on the fixture team with all three derived sources.
2. **Refunds refuse a team bill: OK, sufficient.** Mig 633 refuses it in Refund and take off the list and in the paid cancel's
   function (ES068), the app refuses first in words, the online paths cannot reach it (a team bill has no rail, so no online
   payment), and the release job cannot (its hold is the far end of time). Proved by a rolled-back SQL run.
3. **The reference on the unpaid bill: YES, keep it (it already prints, labelled "Reference").** It is the document's own
   identifying number, the number a later credit note or version 2 must name to identify the invoice it changes (SOR/91-44
   s.3, as ruled for the family receipt in the Part 4 Session 4B review). It names no person.
4. **No concern.** Nothing is booked at We've sent it; the club's two lines and the team's one line are written only at Confirm
   received (mig 629). The team's line stays one tax-inclusive Event tickets expense (no tax split in a team's book, as the
   Session 1 review said: a team claims no input tax credit from it). Filing writes budget labels only, never an amount. The
   payment counts in the season the money left the team (mig 318's rule, the same as a club bill).

## Recommendation
Hand off as built. For part 4 (not now): a paid bill that moves to ended clears the season that carried it, so a team's
refund must keep that season, or the team's past figures move.

## Sources
- Code read 2026-12-11: `supabase/migrations/633_a_team_bill_belongs_to_a_season.sql`, `lib/club-event-team-bill-server.ts`,
  `lib/coach-club-bills.ts`, `lib/club-event-receipt-server.ts`; earlier reviews in this folder
  (`BOARD_READY_STAGE5_P5_S1_DRAWING_REVIEW.md`, `BOARD_READY_STAGE5_P4_SESSION4B_REVIEW.md`).

## Professional sign-off needed?
No.
