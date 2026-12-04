# Board Ready Stage 5 Part 4 Session 5 §C3: /accounting read before the paid-events switch (migration 597, the Payments Terms draft, what is owed)
**Last verified:** 2026-12-04 (code on `dev` at `a67caf154` plus migration 597; production counts only)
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
