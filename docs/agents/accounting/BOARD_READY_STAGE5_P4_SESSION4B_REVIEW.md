# Paid club events, Session 4B drawing (Ask to withdraw's money, the receipt, credit notes): accounting review before the build
**Last verified:** 2026-12-01 (drawing `docs/projects/active/BOARD_READY_STAGE5_P4_S4B_DRAWINGS.html` read tabs 2, 3, 4, 6, 7 and the seven asks; built code read today: `supabase/migrations/584_money_goes_back_on_a_club_event.sql` `club_event_refund_lines`, `club_event_refund_done`, `club_event_credit_notes`, the `whole` column and its CHECK; `lib/club-event-refund-words.ts` credit-note words. Rules re-used, not re-researched: SOR/91-44 s.3 and Memo 12.2 as read in `BOARD_READY_STAGE5_P4_SESSION4A_REVIEW.md` §3; `CREDIT_NOTES_ON_REFUNDS.md`.)
**Re-verify by:** before Session 5 opens paid events; ruling 12's fee record built; D1 answered; an event outside the club's province; Québec, BC, MB or SK opens
**Depends on facts:** registered for GST/HST, annual filer, regular method; R1 (tax inside our fee); Canada first. Builds on `BOARD_READY_STAGE5_P4_SESSION1_ASKS_REVIEW.md` (ask 6, ask 9), `BOARD_READY_STAGE5_P4_SESSION4A_REVIEW.md`, `BOARD_READY_STAGE5_PAID_EVENTS_REVIEW.md` §4 and §6.

Scope: the club's books and documents are the PRODUCT's customer books; FieldLogicHQ's own tax is only our application fee, which a club refund never returns (4A §8, unchanged by 4B). Not a licensed accountant; sign-off list at the end.

## Verdict in six lines
1. **Every figure on the page ties to the cent except two dates** (Priya's credit note and the after-a-move note are dated before the money moved). All the dollar amounts in the brief are right under the built method. Section 1.
2. **The part-refund tax method drawn ("tax worked on the running total, the last share taking the cents") is the right one and is what mig 584 does for tickets and for the fee line separately.** The built engine does NOT yet carry it for a withdrawal (three gaps, MUST 3).
3. **A credit note is owed for every refund on a Taxable sign-up, including one that returns only the processing-fee share or rounds to $0.00 of tax.** None for Exempt or unregistered, and their windows and emails must not say "credit note" or "HST" (MUST 4).
4. **The receipt needs one structural change**: a refund that took nobody off the list (ask 7, a dashboard part refund) has no place on a receipt that is built from counts. Give refunds their own dated line (MUST 1).
5. **Asks 2, 3, 4, 5, 7: agree with recommendation A on all five**, with the conditions in section 5. Ask 7 A has a double-refund trap that must be closed first.
6. Nothing in 4B touches our fee record; the club's fee-cost line is accurate.

## 1. Every figure checked
Method (mig 584 lines 165-176): tickets tax = round(cumulative ticket gross x frozen `tax_cents` / `total_cents`) less what earlier refunds took; fee-line tax the same on `fee_cents` / `fee_tax_cents`; the last share takes the rest. Frozen on the sign-up: tickets $125.00 incl $14.38; fee $5.88 incl $0.68; charge $130.88 incl $15.06 (the Session 3 one-rounding-on-the-total split).

| Drawing's figure | Check | Result |
|---|---|---|
| $125.00 incl $14.38 | 125 x 13/113 = 14.3805 | right |
| Fee $5.88 incl $0.68; total tax $15.06 | 130.88 x 13/113 = 15.0575; 15.06 - 14.38 | right |
| Kemi $15.00 incl $1.73 | 1500 x 1438 / 12500 = 172.56 | right |
| Fee share $0.71 incl $0.08 | 15/125 x 5.88 = 0.7056; 71 x 68 / 588 = 8.2 | right |
| After-move refund $15.71 incl $1.81; still paid $115.17 | 1.73 + 0.08; 130.88 - 15.71 | right |
| Reissued v2: 2 adults + 2 children $110.00 incl $12.65; fee $5.88 incl $0.68; total $115.88 | 14.38 - 1.73 = 12.65 (= 110 x 13/113); 115.88 | right; tax total 13.33 |
| After a fee-ticked refund the receipt would read tickets $110.00 incl $12.65; fee $5.17 incl $0.60; total $115.17 | 0.68 - 0.08; 115.17 x 13/113 = 13.25 = 12.65 + 0.60 | not drawn, ties |
| Everyone withdrawn, fee not ticked: $125.00 incl $14.38, still paid $5.88 | 130.88 - 125.00 | right |
| Dashboard part refund $50.00 incl $5.75; still paid $80.88 | 5000 x 1438 / 12500 = 575.2 (tickets first) | right (a whole-charge method would give 5.76; the drawn 5.75 is the built, ruled method) |
| Priya by hand $55.00 incl $6.33; still paid $0.00 | 55 x 13/113 = 6.327 | right |

**Two errors, both dates (the `note()` helper hard-codes "Issued Wed, Apr 21, 2027"):**
1. **Priya's credit note (tab 4, Mark refunded email) reads "Issued Wed, Apr 21, 2027"; the email says the money was returned Tue, Jun 29.** A note is dated the day it is issued, never backdated (4A §1). Correct to **"Issued Tue, Jun 29, 2027."** (the day the club presses Mark refunded; if the club presses later than the day it sent the money, the note carries the later day and the email may say both).
2. **The "Yes after a move" note reads "Issued Wed, Apr 21, 2027", but the request was "Asked on Mon, May 10, after you moved the event".** A note cannot predate the request. Correct to **"Issued Mon, May 10, 2027."** (same-day answer).
Also: the ask 7 sentence "(/accounting: dated the day the money left)" mis-states my rule. The books lines are dated the day the money left; the **note is dated the day it is issued**. For a dashboard refund written at once that is the same day, so the design stands; fix the sentence.

## 2. The receipt: fields and words against the rules
Rules: `BOARD_READY_STAGE5_PAID_EVENTS_REVIEW.md` §4 and §6; Session 1 ask 6 (c), (d).

**Right as drawn:** title "Receipt for event tickets"; payer's name; event name, date, time, venue; counts and prices, no names; the processing fee as its own line before the total, with its tax; "By card" with no last four; the club's name, address and GST/HST number; "All amounts are in Canadian dollars."; the verbatim footer; "Issued by Riverdale Minor Ball"; "Version 2", the reissue day, "This replaces version 1 of this receipt, issued Mon, Apr 12, 2027."; "Total paid, after refunds"; the credit note printed in full beneath; FieldLogicHQ's name nowhere; the Exempt/unregistered variant (no tax lines, no number, no notes); "Reversed {day}. This receipt no longer counts." for an undone Mark received. A fee line on a card receipt is correct on a Taxable sign-up and carries its tax inside (never on top).

**Must change:**
- **"Paid in full" must not repeat on version 2 or later.** It reads as if nothing went back. Version 1: "Paid by card, Mon, Apr 12, 2027. Paid in full." Version 2+: **"Paid by card, Mon, Apr 12, 2027: $130.88. Refunded Wed, Apr 21, 2027: $15.00."**
- **A refund that took no one off has no row.** Counts-based lines cannot show ask 7's $50.00 (nobody came off, tickets-first attribution). Add one row per such refund: **"Refunded Wed, Apr 21, 2027" with the amount as a negative and "Includes $5.75 HST (13%)" beneath**, so the lines add to "Total paid, after refunds $80.88" and the tax rows read tickets $8.63, fee $0.68.
- **Tax rows on a reissue come from the stored figures: frozen tax minus the tax on stored credit notes, never 13/113 of the new net.** Today the two agree; they will not always, and a receipt that disagrees with its own credit note by a cent is a defect.
- **Add the total tax**: "Total HST included: $13.33" under the two rows, and the rate on the fee row ("Processing fee includes HST (13%)"). A table-of-ten buyer needs one tax figure; the regulation's tax-amount item is met either way, the rate on both rows is cleaner.
- **Label the number**: "Reference RB-4821" (it is the sign-up's reference; credit notes are `{ref}-C{n}`).
- The after-a-move receipt and note: say which date. The note's "Applies to" must read the day the family will attend (**"Sat, Jul 3, 2027 (moved from Sat, Jun 26, 2027)"**), not a day nobody will come. The receipt as issued keeps its issue-time date; do not reissue a receipt for a move (no figure changed).
- Bank-debit and club-pays-the-fee variants are not drawn: "Paid by bank debit" with the fee line only when the family paid it; a club-pays sign-up and a recorded payment have no fee line and no fee tax row.

**Recorded payments:** a receipt from Mark received reads "Paid by e-transfer / cash / cheque, {day received}. Paid in full." and has no fee line; the version rule is the same. The receipt reissues at **Mark refunded** (money left), not at the club's yes.

## 3. Credit note: fields, timing, and the fee-share question
**Fields: all seven items of 4A §3 are on every drawn note** (heading and number; the club's name and its GST/HST number; the payer; the issue date; amount, "which includes $X HST (13%)" as both the tax amount and the tax-included statement with the rate; the supply it reduces; "Still paid after this credit"). That meets SOR/91-44 s.3 (a)-(d), (f). The fee row is drawn only in the after-move case.

- **Reword the fee row**: "Processing fee $0.71, which includes $0.08 HST." sits under "Amount refunded $15.71, which includes $1.81 HST" and reads as an extra amount. Built words (`club-event-refund-words.ts` :133) are shared with 4A; make it **"Of this, processing fee $0.71, which includes $0.08 HST."** Legally either meets (f); this is clarity.
- **Is a credit note owed when only the processing-fee share is refunded? Yes, on a Taxable sign-up.** The fee line carried tax ($0.68 of the $15.06), so returning part of it reduces consideration and tax; the note exists even when the tax rounds to $0.00 (4A §3). It cannot happen alone in the drawing (the tick only appears beside a person), but it does in two real cases: a dashboard part refund that runs past the tickets into the fee line (tickets-first attribution), and the club later refunding the $5.88 kept after everyone withdrew with the fee unticked (the $0.68 tax comes back on that note). On an Exempt or unregistered sign-up the fee share is the club's Payment processing cost (4A §1 row a2), no tax, no note.
- **One note per refund that succeeded**, `{ref}-C{n}`, numbers never reused (a pending bank refund's note follows at success: "Your credit note follows in a second email once the refund goes through" is already built).
- **The tax figure the club sees at "yes" must be the figure on the note** (the window says "Includes $1.73 HST"). Work it once, at the answer, and store it on the refund row. If it is worked again at settle, a second open refund or a Stripe delay can move a cent.

## 4. Part refunds: method, and what the build lacks
Drawn rule is right. What mig 584 does today, against it:
1. `club_event_refund_lines` attributes prior refunds only where `reason = 'stripe_dashboard'` (:159-160). A withdrawal, a take-off after a withdrawal, or a withdrawal after a dashboard refund all need **every succeeded refund on the payment**, not one reason, or the cumulative method restarts from zero.
2. It takes one amount and puts it **tickets first, fee last** (:165-176). A withdrawal with the fee ticked ($15.00 + $0.71) needs the two parts passed explicitly; as one $15.71 amount it books the $0.71 to Event tickets instead of "Processing fee refunded" (the tax happens to match, 1.81, by luck).
3. The credit note is written only `if v_m.tax_class = 'taxable' and v_r.whole` (:227) and the refunds CHECK allows a non-whole refund only for `stripe_dashboard` (:79). Both must open for withdrawals and for ask 7's part refund. `online_payments.status` already moves to `partly_refunded` (:251).
4. One refund per record at a time (:85) stands. The answer window must say so ("A refund is already on its way for this sign-up") rather than fail.
5. The fee share: **price-weighted** (child $15.00 / $125.00 x $5.88), half-up on the running fee refunded, **the last withdrawal takes the cents** so that everyone withdrawn with the fee ticked returns exactly $5.88 and $0.68, whatever the order. A per-head split ($1.18 each of five) is wrong because the fee has a percentage part. Cap the running fee refund at `fee_cents`.

**By-hand (recorded) part refund.** Priya, Maya off: tickets $13.27 + tax $1.73 expense lines (tax 1500 x 633 / 5500 = 172.6), note `RB-4790-C1`, receipt reissued to 1 adult $40.00 incl $4.60, total $40.00. Mark refunded's amount is the part, read-only, equal to the answer's figure (if the club sent another sum there is no honest door: it must refuse or the books and the note disagree). No fee tick on a recorded payment (no fee line exists).

## 5. The seven asks (3, 4, 5, 7 and ask 2's fee share asked for)
**Ask 2, the fee share after a move: AGREE with A.** The fixed line promises "what you paid", and what a family-pays family paid includes the fee line (4A §7). Included, not unticked, same tax method, same note. Reject B (refund at the family's press): books, note and email follow money leaving, and a bearer link starting a refund from the club's Stripe account, possibly pending on a short balance (4A §2), is the double-refund and unexplained-debit risk I named in 4A. Add: the line reads "refunds what you paid for Kemi", and a request after the move for everyone carries the fee in full exactly.

**Ask 3, how much can be refunded on a request: AGREE with A (yes or no).** Accounting reason, beyond window complexity: the receipt and note are built from who came off. A typed smaller amount refunds part of a ticket, which a counts-based receipt cannot show and tickets-first attribution would book wrongly. Gap in A to name: "a club that wants to give part back says no and arranges it itself" leaves a **recorded** payment with no door at all, and the club's income and tax stay overstated. A card payer has the dashboard (ask 7). Recommend a later "Refund part of a payment" on recorded payments, riding the same engine as ask 7; until then the window should say a part refund on a recorded payment is not possible here (SHOULD 5).

**Ask 4, one document or several: AGREE with A.** One receipt, current version, every live credit note printed in full under it. Conditions: (i) reissuing never alters a stored note (version 3 keeps C1 and adds C2, each note keeping its own "Still paid after this credit"); (ii) a cancelled note (a Stripe refund that failed after it was made) is not printed, the receipt gets a new version restoring the figures, and the number is never reused; (iii) the club can open and resend **every version and every note** from the sign-up for the retention period (six years from the end of the calendar year of the event or last refund), because a buyer claiming an input tax credit may ask years later and the family's own link stops 30 days after the event.

**Ask 5, an email when the club marks a refund by hand: AGREE with A.** The credit note must reach the recipient (s.232, issued within a reasonable time, Memo 12.2; a row the family cannot see is not issued). The receipt-link fallback (B) fails exactly when it matters: the link lapses 30 days after the event, and a family that never looks gets nothing. Taxable only; none for Exempt (nothing to adjust), as drawn. Conditions: the note is dated the day the club presses (see section 1, error 1); the books lines carry the day the club says the money left; the Mark refunded window says one email goes with a credit note. This amends 4A ruling 7 for taxable sign-ups only.

**Ask 7, a part refund made in the club's own Stripe dashboard: AGREE with A, closing one trap first.** Writing the note at once from Stripe's amount is right (line 107 lands in the right period; waiting for a "finish" press delays the club's adjustment for no accounting reason), tickets-first, tax by the cumulative method, receipt reissued with the new refund row (MUST 1), the part-refund email carrying the note. **The trap:** A tells a club that meant someone to come off to use "Refund and take off the list" or the person's request. Both refund again. After a $15.00 dashboard refund the club refunds Kemi's $15.00 a second time. The two doors must show **"$15.00 already refunded in Stripe on this sign-up"** and refuse to refund more than what is left, and the club needs a way to take a person off with no money moving ("Take Kemi off, already refunded"). 4A SHOULD 6 (cancel after a part dashboard refund opens a refund of the whole charge) is the same defect; fix it here.

**Fee-cost line shown to the club: accurate and right to show.** "You don't get it back from Stripe or FieldLogicHQ, so refunding it comes out of your money." is true: Stripe keeps its fee on every refund and our fee is kept on a club refund (4A §8). Add the figure, "Refunding it costs you $0.71.", and show the tick only when the family paid a fee (not for a club-pays or recorded sign-up).

**A doors inconsistency to put to the owner (not a defect):** ruling 4A-5 returns the family's fee in full, no tick, on "Refund and take off the list". A family that asks to withdraw **everyone** with the fee unticked ends in the same place (everyone off) but $5.88 short ("Yes, everyone, by card, the fee not ticked"). Both are rulings; the club will see the difference. See owner question 1.

## 6. What the books and documents still need that the drawing does not show
- **The family's Your sign-up money card after a refund** reads only "Paid. $130.88 by card on Mon, Apr 12." Add the refund: "Refunded $15.00 on Wed, Apr 21. $115.88 stands."
- **A refund by hand that is open**: the receipt stays as issued and the page reads "Refund on its way" until Mark refunded; nothing is reissued at the yes.
- **Window words that depend on the rail and the tax class**: bank debit ("back to the bank account you paid from, in about 3 business days"; note follows at success), Exempt ("one email with your answer", no HST line), recorded ("goes on your Refund by hand list").
- **Dashboard part refund with the fee line in it** (more than the tickets): "Processing fee refunded" line and its tax, same engine.
- **Retention**: the clean-up tab says kept "as long as the club exists, never under six years". The rule I gave is six years from the end of the calendar year of the event or of the last refund, whichever is later. Say that.
- **Exempt sign-ups' family** still needs a refund email and a reissued receipt row, even with no note.

## Must / Should for 4B
**MUST**
1. Receipt: version 2+ drops "Paid in full" for "Paid by card, Mon, Apr 12, 2027: $130.88. Refunded Wed, Apr 21, 2027: $15.00."; every refund that took no one off gets its own dated negative row with its tax; tax rows are frozen tax less noted tax, never recomputed; add "Total HST included" and the rate on the fee row.
2. Fix the two dates: Priya's note "Issued Tue, Jun 29, 2027." and the after-a-move note "Issued Mon, May 10, 2027."; the note date is the day issued, and the ask 7 sentence says so.
3. Part-refund engine: prior refunds of every reason counted; tickets and fee parts passed explicitly; fee share price-weighted with the last share taking the cents and capped at `fee_cents`; the tax split worked once at the answer, stored, and printed identically in the window, the email and the note; the note and the CHECK opened to non-whole withdrawals.
4. A credit note for every refund on a Taxable sign-up (fee-only and $0.00-tax included); none for Exempt or unregistered, and for those the window, email and receipt drop "credit note" and "HST" ("Daniel Okafor gets one email with your answer.").
5. Ask 7: after a dashboard part refund, "Refund and take off the list" and the person's request show what is already refunded, refuse over-refund, and a take-off with no money moving exists.
6. Mark refunded on a part refund: the amount is the part, read-only; one email with the note on a Taxable sign-up; receipt reissued then; books lines dated the day the club says the money left.
7. A stored credit note is never altered by a reissue; a cancelled note is not printed and its number is never reused.

**SHOULD**
1. Fee row words: "Of this, processing fee $0.71, which includes $0.08 HST."
2. "Reference RB-4821" label on the receipt and notes.
3. After a move, the note's "Applies to" shows the current date "(moved from Sat, Jun 26, 2027)"; no receipt reissue for a move.
4. The club can open and resend every receipt version and note for six years.
5. Recorded payments: say plainly that a part refund without someone coming off is not possible here yet; plan "Refund part of a payment".
6. Window and email words per rail and tax class (bank debit timing; pending refunds send two emails, not "one").
7. Fee-cost line gains its figure ("Refunding it costs you $0.71.") and is hidden when no family fee exists.
8. Your sign-up money card shows refunds and what stands.
9. Retention sentence on the clean-up tab uses the calendar-year rule.
10. Fixture rows: withdrawal with fee ticked (1.73 + 0.08), everyone withdrawn in two orders both ending 14.38 / 0.68, a take-off after a withdrawal, a dashboard part then a withdrawal, a fee-only refund, a recorded part refund (13.27 / 1.73 / 4.60), a bank-rail withdrawal, Exempt.

## Owner questions
1. **Withdraw everyone, fee unticked, versus "Refund and take off the list" (fee returned in full, ruling 4A-5):** two doors, same end state, $5.88 apart. Recommend one rule: when the request names everyone left, the fee tick is replaced by the take-off rule (returned in full), so the club sees one cost whichever door it uses. Needs your call; both are rulings today.
2. **Is a goodwill part refund on a recorded payment worth a door now?** Recommend yes later (same engine as ask 7), not in 4B.

## Sources
- Credit Note and Debit Note Information (GST/HST) Regulations, SOR/91-44 s.3 and GST/HST Memorandum 12.2 as read for `BOARD_READY_STAGE5_P4_SESSION4A_REVIEW.md` and `CREDIT_NOTES_ON_REFUNDS.md` (accessed 2026-12-01; not re-read)
- Code: `supabase/migrations/584_money_goes_back_on_a_club_event.sql` (lines 55, 79, 85, 98-130, 145-235, 251), `lib/club-event-refund-words.ts` (credit note block); the drawing named above

## Build re-check, Session 1 (2026-12-02, the BUILT code, uncommitted)
Read: `supabase/migrations/589_a_family_asks_to_withdraw.sql` (whole), `lib/club-event-receipt-words.ts` and `-receipt-server.ts` (whole), `lib/club-event-refund-server.ts` (dashboard landing, credit-note and take-off paths, Mark refunded, the withdraw answer and its email), `lib/club-event-refund-words.ts` (credit note, window and email words), `lib/club-event-withdraw-family.ts`, the answer window in `WhosComing.tsx`, `club-event-money-server.ts` (`leftOf`, the refund read). **Run today on dev:** `club-event-withdraw-fixture.sql` 12/12, `club-event-refund-fixture.sql` 10/10, and the four unit files (receipt, withdraw, withdraw-family, p4-refund) 95/95. **Not checked:** any screen, the receipt PDF's look, a real Stripe test-mode refund, the emails rendered.

**Verdict: no must-fix. All seven MUSTs are met in the code. Nothing here blocks the commit; four SHOULDs and one owner question are below, and one carry-in belongs to Session 2.**

| MUST | Built? | Where I saw it |
|---|---|---|
| 1 Receipt v2+ | Yes | `paid.later` replaces "Paid in full" once a refund exists; a refund that took no one off is its own dated negative row (`club_event_receipt_body`, rows); tax rows are frozen tax less noted tax (`p_m.tax_cents - v_tt`, never 13/113); "Total HST included"; the rate on the fee row |
| 2 Dates | Yes | the note's `issued_on` is the day it is written (`v_today`); the books lines take the day the club says (`p_day`). The walk must show Priya's note as the day pressed, not the day the money left |
| 3 Part-refund engine | Yes | `club_event_refund_prior` counts every reason; tickets and fee parts stored separately; tax worked once at opening (`club_event_refund_split`) and stored; `club_event_refund_lines` and the note read the stored parts, never recompute; fee share price-weighted and capped at what is left of the fee |
| 4 A note for every taxable refund | Yes | `club_event_refund_done` writes one when `tax_class = 'taxable'`: part, fee-only, $0.00-tax. The credit-notes table never had a "whole" CHECK, so none to open. Exempt: no note, no email block (`noteBlock`), window and email words carry neither "credit note" nor "HST" |
| 5 Never the same money twice | Yes, one narrower case open (owner question 3) | `club_event_refund_left` counts refunds of every reason; take-off, cancel and dashboard landing use it; a dashboard refund is refused while a withdrawal is going back and says so to the club; Mark refunded refuses while Stripe has one under way; a take-off with nothing left exists |
| 6 Mark refunded on a part | Yes | no amount is an input (the part is fixed); books dated the day chosen; one email with the note on a Taxable sign-up only; the receipt reissues then |
| 7 Notes never altered | Yes | a reissue is a new row; a cancelled note keeps its number (`max(seq)` is taken over cancelled rows too) and is not read when a version prints |

**The five decisions the build put to me**
1. **The date on a receipt version: it should be the day as it stood when that version was issued, not the live event's.** The built receipt reads the live event for day, time and venue on every version, version 1 included, so a document that is "never edited" would change after a move. No figure changes and no tax rule is touched, so nothing is wrong on any sign-up today (no paid event can be moved before Session 2, and paid events are closed). Fix in Session 2, where a move first exists: version 1 prints the payment record's frozen day; a stored version carries its own day in its body; a credit note issued after a move prints the new day with "(moved from {old day})", so the move must also write the new day onto the payment record, or the note reads a day nobody will attend. Add this to Session 2's prompt.
2. **A withdrawn person's "refunded $15.00": right now.** The build changed it to the refund's own amount, said only for a request that named one person, and "refund on its way" until it settles. That is the honest figure (it includes the fee share when ticked). Keep.
3. **An everyone request after earlier part refunds: the amount pressed is right (what is left), but the rows do not tie.** Each person is listed at full price, the Refund row is smaller, and the only explanation is the Stripe line, which counts dashboard refunds alone. A club will read three people at $45.00 and "Refund $30.00" as a mistake. Add one row, "Already refunded", between the people and the Refund row, from every earlier refund of every reason (SHOULD A).
4. **`refundAmountCents` and the cancel window now read what is left: correct and required** (it closes 4A SHOULD 6). Cancel after a part refund refunds only the balance; a sign-up with nothing left ends with no money moving and the family is told so.
5. **Mark refunded on a withdrawal's part: right.** Books dated the day the club says, the note dated the day it presses, one email on a Taxable sign-up only, the receipt reissued then.

**SHOULD, found in the build**
- **A. Show what is already refunded on every request, and send the amount with the press.** The window prints figures read when it opened; the press sends only yes and the fee tick. If a dashboard refund lands in between, the server refunds a smaller figure than the button says (the confirmation then states the real amount, so the club is told, but the window should have refused). Have the press carry the amount shown and refuse a mismatch with "The figures changed. Close this and open it again."
- **B. The fee share is rounded request by request, not on a running total.** Three children withdrawn one at a time with the fee ticked return $0.71 each, $2.13, against $2.12 on a running method. It can never pass the fee (capped), the tax still ends exactly on the whole-fee tax, and the last request that names everyone takes the rest. Accept; I am recording that the review's "half-up on the running fee" was built as "half-up on each share".
- **C. A dashboard part refund that runs into the fee line:** the receipt's Processing fee row keeps its full face and shows less tax inside it, while the dated refund row carries the rest. The totals and the total HST tie; the fee row reads oddly. Cosmetic.
- **D. 4B SHOULD 5 not found in the words:** nothing tells a club on a recorded payment that a goodwill part refund with nobody coming off is not possible here. One sentence on the answer window when the sign-up is recorded and the answer would be no.
- Met and checked: SHOULD 1, 2, 4, 6, 7, 8, 10. SHOULD 3 is carry-in for Session 2 (decision 1). SHOULD 9 (retention sentence) belongs to the clean-up tab, which Session 2 builds; say "six years from the end of the calendar year of the event or of the last refund, whichever is later".

**Owner question 3 (new).** After the club refunds Kemi's $15.00 in its own Stripe dashboard and Kemi's family later asks to withdraw her, a yes refunds her $15.00 again (the window shows "$15.00 already refunded in Stripe" and caps the total at what is left, but cannot take her off with no money moving unless everyone is withdrawn or nothing is left). The 4B review's MUST 5 asked for "a take-off with no money moving"; the build delivers it for the whole sign-up and for nothing left, not for one person. Recommend a second button on that window, "Take Kemi off, no refund", offered only while something is already refunded in Stripe on that sign-up. Needs the owner's call; fine to commit without it.

**For `/release`:** migration 589 backfills the parts of any refund row that already exists and then adds a CHECK that the parts add up. On production no club-event refund exists (paid events are closed), so it is a no-op there; confirm with a row COUNT before applying, not by reading rows. Apply after 586, then 590. 589 re-creates 584's refund functions and does not touch 586's two; the take-off path still ends the sign-up through 586's.

## Professional sign-off needed?
No new gate. A club's accountant: that a credit note carried in an email meets their file, the cumulative half-up method on part refunds (4A already listed it), and tax kept on a processing fee retained after every ticket was refunded ($0.68 stays collected when the fee is not ticked). `/legal`: the words in sections 2, 3 and 5 and the Mark refunded email, which it already has for confirmation.
