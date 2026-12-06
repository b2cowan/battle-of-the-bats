# Board Ready Stage 5 Part 4 Session 5 §C3: /accounting read before the paid-events switch (migration 597, the Payments Terms draft, what is owed)
**Last verified:** 2026-12-06 (re-read of Payments Terms addendum 0.3 against the built fee record, last section; first review 2026-12-04, code on `dev` at `a67caf154` plus migration 597; production counts only)
**Re-verify by:** the switch commit; ruling 12's per-fee record built; D1 answered; the first production club that connects payouts
**Depends on facts:** ACCOUNTING_FACTS.md (GST/HST registered, annual filer; nothing sold through online payments yet)

## Question(s) this answers
- Is migration 597's dispute reversal right for a club's books and GST/HST?
- Do the Payments Terms draft's tax and late-refund bullets say what the books do?
- What do earlier `/accounting` reviews leave owed before paid events open on production, and does any of it block?

## Finding

**1. Migration 597: no must-fix.** Before it, a lost card dispute (or a bank debit returned after clearing) on an event
payment that was already PART refunded reversed the whole original amount, so the refunded share left the club's books
twice (tickets, the family-paid fee income and the GST/HST line). Now the reversal is the payment's posted lines less the
posted lines of every refund of it, floored at zero (`597_a_lost_dispute_after_a_part_refund.sql`, event arm). Checked by
`tests/sql/club-event-a2-review-fixture.sql` (6/6; cases 1 and 2 net the money-in lines to $0.00 after the loss, a win
puts back exactly what the loss took; case 3 leaves the ordinary loss at $130.88 = $115.82 + $15.06, as 581).
- **GST/HST:** the tax line reversed is the tax collected less the tax already reversed by the part refunds' lines, which
  is the tax their credit notes stated. So collected-less-credited-less-reversed nets to zero on a lost dispute, as it does
  for a payment with no refund. The treatment of a chargeback itself (a "GST/HST back" line with no credit note, because
  the club refunded no one) is 581's, unchanged here; a club's accountant decides any bad-debt adjustment (as for sponsors,
  Payments Terms §7).
- **Credit notes:** none is issued or cancelled by a dispute; the part refunds' notes stand (they were real refunds).
- **Our processing cost (mig 501):** does not run for events (`processing_cost_entry_id` is set at landing), so nothing
  doubles there.
- **Residual, named, not a blocker:** a refund still PENDING when the dispute is lost (a bank-debit refund can sit
  pending for days) posts its lines later, after the reversal took that share too. Stripe refuses a refund on a charge
  with an open dispute, so only a refund already in flight at the dispute can do this. SHOULD (later): a refund landing
  on a reversed event payment books nothing and tells the owners, as the sponsorship path does (Payments Terms §6 "A
  refund after the bank has taken the payment back").
- **ES049/ES050 on a yes for everyone:** books-neutral; it stops a take-off refund from opening while a withdrawal refund
  is still out (money that could have been stranded if that refund failed).

**2. The Payments Terms draft (`docs/agents/legal/drafts/PAYMENTS_TERMS_EVENTS_ADDENDUM.md` 0.2): no must-fix.**
- §4 "An event that charges GST/HST": matches the built method (`lib/club-event-card.ts:53-63`, the tax on the whole
  charge worked once, the fee's tax the remainder; my Session 3 card review). **D1 is a different question** (whether
  FieldLogicHQ's OWN application fee is taxable or exempt for us); it does not change this bullet, which is the club's tax
  on the fee line the club charges the payer.
- §4 and §6 the late-payment refund: refunded in full, fee included, our application fee returned
  (`refund_application_fee: true`), Stripe's part the club's cost (`stripe_kept_cents`). Matches ruling 13. Our own
  credit record of the fee we return waits for ruling 12's record (below).

**3. Owed before the switch, from earlier reviews.**
- **GATE: ruling 12's per-fee record does not exist.** No table holds FieldLogicHQ's application fee per payment with its
  province, rate and tax inside (dev schema 2026-12-04: only the invoice-keyed `platform_charge_tax_records` and
  `platform_credit_note_tax_records`). My Session 1 asks review (`BOARD_READY_STAGE5_P4_SESSION1_ASKS_REVIEW.md:19`):
  **"May paid events open before it exists? No."** The wider line is "before the first live payment on production" from
  any flow (the board's Plans & Stripe line: "our fee record before any club connects payouts live"). It is a Club Stage 12
  item, not this session's. Production today: 0 connected clubs, 0 online payments of any event, so nothing is wrong yet.
  If a payment slips through, it is repairable by a flagged backfill (that review, point 4). **The owner decides whether
  the switch waits for it** (no professional gate applies; this is our own record-keeping, not an accountant's sign-off).
- **D1** (our fee taxable or exempt): still the accountant's question; not a gate (owner 2026-10-31).
- **The receipt, credit notes, the books heading "Club events", Refund lines:** built and read in 4A, 4B and §A
  (`BOARD_READY_STAGE5_P4_SESSION4A_REVIEW.md`, `..._SESSION4B_REVIEW.md`, `..._S5_SECTION_A_REVIEW.md`), no must-fix
  left. Session 3's two "acceptable only until Session 5" items are met: a club's dashboard refund on an event payment is
  now booked (4A MUST 6), and a bank debit taken back after it cleared emails the family and tells the owners.
- 4A's SHOULD 3 probe (a dispute won after the record was received again) is still not run; not a blocker.

## Recommendation
- Keep 597; apply it to production in order after 594.
- The switch (E) waits for ruling 12's per-fee record unless the owner rules otherwise. Recommended order: the per-fee
  record (Club Stage 12) → the release carrying 584–597 → the switch.
- Later SHOULD: a refund landing on a reversed event payment books nothing and tells the owners.

## Sources
- The product code and migrations cited (no new tax law researched; the method rests on the reviews named above).

## Professional sign-off needed?
No for 597 and the drafts. D1 (our own fee's GST/HST status) remains the accountant's question, not a gate.

---

## Re-read 2026-12-06 (report only): Payments Terms addendum 0.3 against the built fee record (migration 604, on production 2026-12-05)
**Why:** the /legal third read listed "/accounting has not read the Payments Terms tax and late-refund bullets" as owed. That was wrong as a
fact: finding 2 above read them on 2026-12-04 (draft 0.2, no must-fix). Draft 0.3 only re-worded them (A3 to A6, plainer words), so this
re-read checks 0.3 against the code as built, and against what the fee record now does. Code facts by a helper; the late-refund read
(`lib/club-event-card-server.ts:498-547`, `notifyOwners` `:641-657`) and the absence of any `told_at` writer
(`lib/our-fee-record-server.ts:20`, `lib/our-fee-record.ts:59,159,231`: reads only) were opened here. I did not run anything.

**Verdict: no must-fix. Two wording changes (should-fix) and one sentence to consider.**

**1. §4 "An event that charges GST/HST" (draft line 41): matches the code.** The fee is worked on the tax-inclusive ticket total, the
tax is taken once on the whole charge and the fee's share is the remainder (`lib/club-event-card.ts:55-57`, mig 581:625), the receipt shows
the tax name, rate, amount and the club's own number, and nothing goes to Stripe as a tax line. Two true things the line does not say, neither
a defect: a fee the CLUB pays carries no tax (mig 581 CHECK line 70), and a non-taxable sign-up carries none. **SHOULD (clarity):** the bullet
sits right under "This setting is not the tax on our fee.", so a treasurer can read it as OUR tax. Replace with:
> **An event that charges GST/HST.** When the payer pays the processing fee on an event that charges GST/HST, the fee carries your
> organization's GST/HST inside it, worked out once on the whole payment; nothing is added on top. That is your organization's tax on the
> fee line it charges the payer, not tax on our fee.

**2. The late-payment refund ("we return our fee on it", line 47; "We return FieldLogicHQ's part of that fee", line 86): stated more firmly
than the code guarantees.** What the code does: the whole charge is refunded to the payer, processing fee included; our fee is returned only
if Stripe shows it coming back (`refund_application_fee: true`; Stripe is read twice, 4 seconds apart, `:506`); Stripe's own fee stays the club's
cost; the credit record is written only when Stripe shows a return (`:535-541`, mig 604 trigger). If Stripe shows none (or cannot be read), the
row keeps `fee_return_error`, our Fees page lists it, and the CSV export closes (409) until it is dealt with. **The club is not told either way
when it did not come back** (the owner notice says "FieldLogicHQ's fee was returned" only when it did, `:651-652`), so the club is never
misled by a false statement, but the contract sentence promises what only usually happens. Accounting is neutral on the tax (the tax inside our
fee is reversed only when the fee is returned, which is the credit record's own rule), so this is a promise-versus-process point, not a tax
one. Two ways to make it true; **I recommend the first** because the owner controls the second half:
> *Line 47:* …and when we refund an event payment that arrived too late (§6), we return our fee on it. If Stripe does not return it
> automatically, we return it ourselves.
> *Line 86:* …We return FieldLogicHQ's part of that fee, through Stripe or by hand; Stripe's part is not returned and comes out of your
> organization's balance.

The alternative is /legal's softer "we ask Stripe to return our part of the fee". **Carry with either: there is no tool that records a fee the
owner returns by hand.** The credit row is written only by Stripe's answer inside `settleFromStripe`, and its update is `.is('fee_returned_cents', null)`;
a fee returned later from Stripe's dashboard leaves our record with a late refund that "returned our fee but has no credit record", the export
closed, and no button to close it. Not a launch gate (production has 0 connected clubs, 0 priced events), but it must exist before the first
live late refund whose fee does not come back on its own: **SHOULD build:** one owner-only action on the Fees page, "Record the fee returned by hand" (reads
Stripe's application-fee refund, then sets `fee_returned_cents` and the fee-refund id exactly as `settleFromStripe` does). Until then: if the Fees
page ever lists a late refund without a credit, stop and ask `/accounting`; do not edit rows.

**3. The six-year record and the credit record: a sentence in §4 is cheap and I agree with /legal that it is worth adding; it is not
required by tax law to be in the contract.** Our duty to keep the records is CRA's (six years), already carried by Privacy §9. What the sentence
does is tell the club that a fee's record names its organization and survives the organization's deletion, so a deletion request is not a
surprise. Facts it must match (mig 604): the record holds the club's name, Stripe account, billing province or country and postal code, the
fee and the GST/HST inside it, Stripe's ids; a live row cannot be deleted and has no foreign key, so it outlives a deleted club. Wording for
/legal to place after "Neither part is refunded" (their call on words; mine only on facts):
> We keep a record of each fee we take and of any fee we return, for six years, so we can show it on our own tax return. It names your
> organization and the province or country of its billing address. Deleting your organization does not remove it.

**4. What our own tax and bookkeeping need at the switch (accounting view).**
- **Nothing blocks the switch.** The per-fee record, the credit record, the billing-address-before-payouts guard and the report are built and
  on production (mig 604, applied 2026-12-05). The 2026-12-04 GATE ("ruling 12's per-fee record does not exist") is CLOSED.
- **The 2026-12-05 re-check's F2, F3 and F4 are built** (export refused while a live fee has no record, route `fees/export/route.ts:25-31`; the
  second read of Stripe at `:506` plus the "late refund without a credit" list; the club's name and Stripe account copied onto the record). **F1
  (credits kept out of the 101 and 103 columns)** I did not re-read: the page now shows a "claimable (club told)" figure, which suggests it was
  addressed. **F1 still gates using any figure for a return, not the switch.**
- **New finding, not a switch gate: nothing sets `told_at`.** No code and no grant can write it, so the "claimable on line 107" figure is always
  $0.00 and the page says "claim nothing on line 107". That is the safe direction (we simply remit a few cents more) and it is what M2 said to
  do until the club is told. Before the FIRST return that would claim line 107, build the one function that sets it (the information-only monthly
  statement or a notice to the club's owners when the credit is written). Pennies per refund; annual filer; nothing falls due before the
  2026 return (filed by 2027-06-15 as a sole proprietor, payment by 2027-04-30; confirm with the accountant). **A fee landing before 2026-12-31
  is on that first return** (registered since 2026-09-26).
- **A Québec billing address on a club that already connected** keeps taking payments (the connect refusal is at setup only,
  `payouts/route.ts:258-265`), and its fees record `needs_review` (quebec) with tax 0; the one-time resolution refuses Québec, so such a row would
  close the export until the accountant answers QST on our fee. Edge case; production has 0 connected clubs. Standing question for the accountant list.
- **Unchanged:** D1 (our fee taxable or exempt) is still the accountant's, not a gate; the record writes tax inside either way and a later migration
  zeroes `tax_cents` if he rules exempt. No Stripe Tax on Checkout (keep the guard). The fee record is a ledger only: nothing feeds our
  Bookkeeping page or the GST/HST figures automatically (the Fees page and CSV are read-only inputs for lines 101, 103 and 107).
- **Credit notes:** a club's own refund of a taxable sign-up gets a credit note in the club's name (mig 589:319); the late-payment refund gets none
  and books no sale or tax, because the payment was never a sale. The draft's line 80-81 is true and §6 lines 82-87 correctly say nothing about one.
- **§7 line 93 (a payment taken back): unchanged since finding 1; no new read needed.**

**Must-fix: none. Should-fix: the two rewordings above (1 and 2), the sentence in 3, and the "record a fee returned by hand" action before the first live
late refund. Owner decision on 2: RULED 2026-12-06, SOFTEN ("we ask Stripe to return our fee"), applied in the Payments Terms draft 0.4. 1 and 3 await the
owner. With the promise softened the contract no longer depends on the hand-return, but the Fees page's list of a late refund with no credit still has no
way to be cleared, so the "record by hand" action stays a should-build before the first live late refund.**

**Sources:** the code and migrations cited above; the 2026-12-05 fee-record review; CRA time-of-liability pages as cited there. No new law researched.

**Professional sign-off needed?** No, for these. For the accountant's list as before: the tax point of a debit that straddles a year, QST/PST on our fee, and D1.
