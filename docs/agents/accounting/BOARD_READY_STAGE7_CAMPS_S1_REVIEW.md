# Camps and clinics Session 1 drawings (tabs 6 and 7; asks C10, C11, C13 to C15): deposits, our fee, the books, the receipt
**Last verified:** 2026-12-17 (drawing read, report only; nothing built; the 2026-11-24 camps file and the Stage 5 event reviews read first)
**Re-verify by:** before camp card payments go live; when the receipt or the deposit rule is built; CRA reissues GI-037 or Memorandum 21-1; a Québec or US club opens
**Depends on facts:** registered for GST/HST, annual, regular method; R1 (tax inside our fee, our application fee only); R3 (Stripe-owned pricing); card 3.5% + $1.50, bank debit 2.5% + $1.00 (`ONLINE_PAYMENT_RATES`)

## Question(s) this answers
- Does a deposit then the rest change our own fee record or return? Is the family-paid fee right when it falls twice?
- Are early bird, the books lines, the receipt (numbers and words), refunds across two payments, the Exempt default and its warning words, and the supplier wording right?

## Finding
**(a) Our fee: no problem in the design, a gap in the drawing's numbers.** Each landed card or bank payment is its own fee record (source `camp`, already in mig 604's CHECK), rounded per record; two records for one sign-up are normal. Tax in our fee is 13/113 of OUR application fee (the fee less Stripe's standard cost) per record, never of the camp price. A cash or cheque "Mark received" of any amount touches Stripe never and writes no fee record. Only the FIXED part of the fee falls twice (3.5% + $1.50: $100 + $300 is $5.00 + $12.00 = $17.00; $400 at once is $15.50). Deposit-sized card payments therefore cost the family a visibly larger share (a $100 deposit carries 5%); the window must show the exact fee per press, not just "falls twice".
**The drawing's fee figures do not tie to the rule:** $3.20 on $100 is Stripe's own cost (2.9% + $0.30), not the fee; $12.80 on $400 is 3.2% flat. Under the club-pays choice the books line is the WHOLE fee (Session 3 file), $5.00 on a $100 card payment. And the books row shows a card-fee line on the same day as a window that records CASH: a cash receipt has no card fee.
**(b) Early bird:** right as the price on the sign-up day. Tax-wise it is simply the agreed consideration; no discount line anywhere, the receipt prints amounts received only. But with TWO payments the tax class and rate must be frozen with the price (see MUST 3), or a club that flips Exempt to Taxable between the deposit and the rest charges tax on half.
**(c) Books lines:** heading, item names and "names the camp and session, never a child" are right (the reference RS-1093 is not a child's name). A refund is a visible expense line under the same item (Session 4A shape), not contra-income. Taxable camp: GST/HST collected line as paid events; not drawn, fine.
**(d) Receipt:** one per child is right for a claim made per child, and still right with a deposit and the rest, as ONE document with versions (v1 after the deposit, v2 after the rest), each "this replaces version N". Fields match the CRA daycare list (payer, child, amount, from and to dates, provider name and address, overnight or day, issue date). A named issuer or signature stays a CRA/accountant question.
**(e) Taxable refunds across two payments:** one credit note per refund action, not per payment; its tax is 13/113 (the stored rate) of the amount refunded by the running-total method; the refund is spread newest payment first, each capped at what that payment holds (house league L2 rule); our fee is kept, so no credit note from us. A refund of a session's deposit is clean because the deposit is per session. Exempt: income lowered, receipt reissued, no credit note.
**(f) Exempt default and warnings:** the default matches ruling 28 and the prior file. The 15-and-older line and the 15+ words are right. The overnight line is too short (see SHOULD 2).
**(g) Supplier and child care:** the seller line on the public page ("Sold by Riverdale Minor Ball. FieldLogicHQ provides this page and is not part of the sale.") is right. No GST/HST number of ours anywhere. The receipt's "issued ... through FieldLogicHQ" is the only place we are named in the sentence that says who issued it. The footer says "child care claim" while the tab bans the words (see MUST 2).

## Recommendation
**MUST-FIX (words and rules, before build)**
1. Fee figures and the cash row: redraw with the real fee (card $100 = $5.00; two payments $100 + $300 = $17.00; the receipt's family-paid fee line is the sum of the fees on payments that landed), show the exact fee in the window before each press, and drop the card-fee books line from a cash or cheque record.
2. Receipt footer. Replace "No GST/HST was charged: this camp is exempt. This is a receipt for camp fees. It is not a donation receipt or an income tax receipt. Whether it counts toward a child care claim is up to you and the CRA." with: **"No GST/HST was charged on these fees. This is a receipt for camp fees, not a donation receipt. Whether it counts toward a child care claim is up to you and the CRA, who look at whether the camp mainly looks after children rather than teaches a skill."** Reasons: "this camp is exempt" asserts a legal result the club never checked (an unregistered club's camp is not exempt, it is just not charged; an overnight camp left on the default is likely taxable); "income tax receipt" contains the banned "tax receipt" and discourages a legitimate claim. Reword the banned list to "child care" and "tax receipt" as a title or label only.
3. Freeze price, tax class, rate and registration facts on each child's sign-up at the sign-up (early bird) and refuse changing the camp's tax class once any payment exists, as paid events do. Both payments, every refund and the receipt then use the frozen figures.
4. Receipt lines show **amounts received, not prices**. After a deposit only, each session shows its received part ($50.00), the total reads "received to date", and "This replaces version N" appears on later versions. Drawn today: both weeks at $200.00 on a receipt that implies full payment.
5. Per-child allocation: a payment covering several children and sessions is allocated by a fixed rule (each session's deposit first, then the rest, price-weighted), and the family-paid fee is split per child price-weighted, capped, the last share taking the cents, so per-child fee lines sum to the payments' fees. Taxable: the tax shown per payment, tax inside, worked once on each total.
6. Drawing contradictions to fix: the refund line −$225.00 for Week 1 (priced $200.00 per child; $100.00 paid on the day) and a receipt v1 issued Jul 17 for $400.00 with no refund though a Jun 18 refund is drawn; "ready once paid" against "issued Jul 17".

**SHOULD**
1. Replace "issued by Riverdale Minor Ball through FieldLogicHQ" with the club alone and the existing credit line in the footer ("FieldLogicHQ provides this page and is not part of the sale").
2. Overnight warning: "Camps with sleepovers are usually taxable, at any age. If the children sleep over for much of the camp, choose Taxable. One overnight trip inside a day camp may not be; ask your accountant." Add a clinic or single-session line: "A one-session clinic may not count as a series of classes; ask your accountant" (s.12 needs a "series"). Warn, never block; do not flip the default.
3. Mark received refuses (or caps) an amount that, with an in-flight bank debit and paid money, exceeds what is owed; a clearing debit refuses Mark received as for events.
4. A Taxable camp's tax point can be the "rest due by" date (an agreed due date), earlier than the money; the ledger posts on receipt. Say so in the club's hint; accountant for the edge (already carried for events).
5. Print the payment day(s) beside each line and the payer per payment; if two people paid, the receipt names the payer of that version's money.
6. Forfeited or non-refundable deposits are still consideration for a taxable camp; tell the club in the refund-policy words (club's policy, not ours).

**Another option:** none recommended against C10 A, C11 A, C13 A, C14 A, C15 A. C10 A is also better for our books than "the family types any amount" (one fixed fee per press, bounded presses).

## Owner asks
- Whether a family-paid deposit may carry the full fixed $1.50 (5% on $100): fee is ours by rate card, so this is a product call for `/strategy` (option: club-pays default already softens it; do not change rates).
- One receipt version per payment versus one receipt only when the child is fully paid (recommended: per payment, "received to date", replaces earlier).
- A named issuer or signature line on the receipt: CRA or the club's accountant.

## Sources
- Existing files: `BOARD_READY_STAGE7_CAMPS_REVIEW.md`, `BOARD_READY_STAGE5_P4_SESSION3_CARD_REVIEW.md`, `BOARD_READY_STAGE5_P4_SESSION4B_REVIEW.md`, `ONLINE_PAYMENTS_STAGE2_L2_REVIEW.md`, `OUR_FEE_RECORD_PLAN_REVIEW.md`, `PLATFORM_FEE_TAX_COLLECTION_METHOD.md`; `docs/agents/strategy/PLAN_PRICING_FACTS.md` (rates). No new web research; CRA pages not re-read (the 2026-11-24 file still stands).

## Professional sign-off needed?
No for our books. A club's accountant or CRA: the tax point on a due date, a one-session clinic, a mixed-age or overnight camp, and whether a generated receipt satisfies a family's claim.
