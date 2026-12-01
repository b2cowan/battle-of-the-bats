# Paid club events, Session 3 (card and bank debit at sign-up): accounting review before the code
**Last verified:** 2026-12-01 (code read today: `lib/online-payment-fee.ts`, `lib/plan-config.ts` rates, `lib/stripe-connect.ts` `createCheckout` / `refundToCard`, migrations 501 (cost line, reversal rule (f), stand-alone Stripe fee lines), 530 (sponsor landing and `club_sponsor_cost_out`), 532 (sponsor lost dispute), 374 (house league landing), 578 (`club_event_tax_inside`, Mark received); the prompt and plan rulings 1-13 and the Session 3 asks. No source re-read: GI-200 and Stripe's refund page were read 2026-11-23 and 2026-11-30 and are not stale.)
**Re-verify by:** before Session 5 opens paid events; the per-fee record (ruling 12) built; D1 answered; an event outside the club's province; Québec, BC, MB or SK opens
**Depends on facts:** registered for GST/HST, annual filer, regular method; R1 (tax inside our fee); Canada first. Builds on `BOARD_READY_STAGE5_PAID_EVENTS_REVIEW.md`, `BOARD_READY_STAGE5_P4_SESSION1_ASKS_REVIEW.md`, `CLUB_SPONSOR_INVOICE_REVIEW.md`, `PLATFORM_FEE_TAX_COLLECTION_METHOD.md`.

Scope: the club's books are the PRODUCT's customer books; FieldLogicHQ's own tax is on our application fee only. Not a licensed accountant; sign-off list at the end.

## Worked example (the drawing's: $125.00 of tickets, tax inside, Ontario 13%)
| | Card | Bank debit |
|---|---|---|
| Fee (`onlineFee`, on the tax-inclusive base, never grossed up) | 3.5% + $1.50 = 438 + 150 = **$5.88** | 2.5% + $1.00 = 313 + 100 = **$4.13** |
| Family pays: total | **$130.88** | **$129.13** |
| Stripe's standard cost on the total | 2.9% + $0.30 = $4.10 | 1% + $0.40 = $1.69 |
| Our application fee (fee less Stripe's cost) | $1.78 | $2.44 |
| Tax inside our fee (R1, 13/113) | $0.20 | $0.28 |
| Club receives (total less fee) | $125.00 | $125.00 |
| Tax on the whole total, once: round(total x 13/113) | **$15.06** | **$14.86** |
| of which tickets (frozen at sign-up, 12500 x 13/113) | $14.38 | $14.38 |
| of which the fee line (the remainder) | **$0.68** | **$0.48** |

## 1. Is the family's fee line taxable, inside or on top?
**Taxable on a Taxable event, INSIDE the fee, never added on top. Exempt event, or a club that is not registered: no tax on it, anywhere.**
- Why taxable: unchanged from `BOARD_READY_STAGE5_PAID_EVENTS_REVIEW.md` section 7 and the Session 1 review (the fee includes platform consideration, so it is not a GI-200 "true surcharge"; taxing it is the safe reading; the exposure if wrong is $0.68 on $130.88, remitted not lost). Do not reopen it in Session 3.
- Why inside: ruling 29 (typed prices include tax) and the drawing's totals ($130.88 and $129.13 have no tax on top). Adding tax on top, as sponsorship does ($41.05 + $5.34), would break the figure the family was shown.
- **Formula (one rounding, on the total):** `total_tax = club_event_tax_inside(total_with_fee, rate_bp)` = round(total x bp / (10000 + bp)), half up; `ticket_tax` = the figure already frozen on the sign-up (Session 2); **`fee_tax = total_tax - ticket_tax`** (the remainder, so the two parts always add to the one tax and the cents never drift; it cannot go negative). Freeze `fee_cents`, `fee_tax_cents`, `rail` and `fee_payer` on the event payment when Checkout opens, from the rate stored on the payment (`fee_pct`, `fee_flat`), never re-read.
- The check step's database lock (ES014) must check the fee and its tax too, with the same function, not just the tickets.
- Receipt and email words later: "Includes $15.06 HST (13%)" on the total, one number. Session 3's paid email carries the same single figure.
- Club-pays-fee: tax is on the tickets only ($14.38). The fee is the club's cost.

## 2. The club's books at landing (family: line 1 is house league's way; line 2 is sponsorship's)
**Which precedent:** the nearest sibling is **house league** (same families, same Payouts fee choice, same Stripe-owned pricing): when the family pays, the fee is a pass-through and the book shows only what the club's bank received; when the club pays, one "Payment processing" cost for the whole fee. **Sponsorship's** gross shape (fee income + fee cost) is used ONLY where the fee carries tax, because the tax needs somewhere to sit and the books still have to tie to the payout. The rule in one sentence: **fee lines appear only when they carry tax or the club bears the cost.** Every line is dated the landing day (the clearing day for a bank debit), in the club's general ledger under the "Club events" heading (made at first priced save, ruling §603 call 1), naming the event and its day, never a person.

"Payment processing" cost = **the whole fee_amount** ($5.88), i.e. our application fee plus Stripe's standard cost, exactly as house league (`v_op.fee_amount`, mig 374) and sponsorship (mig 530). Not Stripe's actual fee: Stripe's difference (a foreign card, a conversion) arrives later as the shipped "Stripe's extra" line (mig 501, `online_payment_stripe_fee_set`), in either payer mode.

| Case | Lines written | Check (what the club's bank receives: $125.00 when the family pays the fee, $119.12 when the club does) |
|---|---|---|
| (a1) Family pays, **Taxable**, card | Event tickets income **$110.62** (tickets net of ticket tax); Event tickets income **$5.20** "Processing fee charged · event" (fee net of its tax); GST/HST collected income **$15.06** (one line, as Mark received writes it); Payment processing cost **$5.88** | 110.62 + 5.20 + 15.06 - 5.88 = 125.00 |
| (a1) bank debit | $110.62; $3.65; $14.86; cost $4.13 | = 125.00 |
| (a2) Family pays, **Exempt or unregistered** | Event tickets income **$125.00**. NO fee lines | 125.00 |
| (b1) Club pays, **Taxable** | Event tickets income $110.62; GST/HST collected $14.38; Payment processing cost $5.88 | 110.62 + 14.38 - 5.88 = 119.12 = $125.00 charged less $5.88 |
| (b2) Club pays, **Exempt or unregistered** | Event tickets income $125.00; Payment processing cost $5.88 | 119.12 |
- Heading/items: the passed-on fee income goes under the Event tickets item (sponsorship's way; its soft point, a line reading above plan with the cost beside it, is the same open owner call (b) in `CLUB_SPONSOR_INVOICE_REVIEW.md`). The tax line carries no budget word, as Mark received (never filed under a heading). Payment processing is the heading's cost item, arriving here (ruling 30).
- `online_payments.processing_cost_entry_id` is set only when a cost line was written at landing (a1, b1, b2). In a2 it stays NULL on purpose, so the shipped reversal rule (501 (f)) books the fee as the club's cost if the payment is later reversed. Do not "tidy" a2 into writing a cost line.
- No ITC on the tax inside our fee is recorded (under-claim, the safe direction, as in the sponsor review).
- **Trap (silently books nothing):** `online_payment_cost_out` falls to `tournament_id IS NULL -> RETURN NULL` for an unknown flow; `online_payment_lock_for_cost` locks only known keys; `online_payment_reverse` falls into the tournament branch. Each needs an `event` branch (cost line into the club general ledger under Club events > Payment processing; lock order event -> signup -> event payment -> online payment), with a test that a Stripe extra, a returned-debit fee and a reversal on an event payment each write a line.

## 3. The late-payment automatic refund (rulings 7 and 13)
- **The club's book:** the payment never landed as a sign-up, so no ticket, tax or fee line was ever written and none is written now. The only real cost the club carries is **Stripe's kept fee**: one **Payment processing** cost line under Club events, dated the day the refund was made, amount = **Stripe's actual fee read from the charge's balance transaction** (`retrieveChargeWithFee`), falling back to `fee_amount - application_fee_amount` (the standard cost: $4.10 on the card example). Check: club receives $125.00, refunds $130.88, our fee $1.78 returned: net **-$4.10**. Words for `/marketing` (not a person's name; say it is a payment returned in full, not a sale).
  - **Trap:** `online_payment_stripe_fee_set` returns "skipped: not_landed" for a payment without `landed_at`, so Stripe's cost on a never-landed payment would never be read or booked. The refund path must read and book it itself, once.
  - No credit note and no receipt: no tax document was ever issued. Do not send "Receipt for event tickets" for it; the email says the payment was refunded.
- **The refund call:** `refundToCard` today deliberately omits `refund_application_fee` (a club refund never returns our fee). Ruling 13 needs a new argument, set to **true only for this one reason** (full refund, so our whole $1.78 comes back; a partial refund would return a proportional share). Refund the whole charge, including the family's fee line ($130.88). A club cancel or withdrawal must still never set it.
- **Our own record (the hook for ruling 12).** Our fee was taken at the charge and given back; net fee revenue and net tax are both zero, so nothing is owed on line 103 either way, **provided it is returned in full and recorded**. Session 3 must leave on the payment row, written by the refund path in one transaction: `refund_reason = 'late_payment'`, `refunded_at` and its Toronto day, `application_fee_refund_id` (Stripe's `fr_` id) and `application_fee_refunded_cents`, the charge's `paid_at` set from Stripe's charge time (the fee was taken then, though the payment never landed), `livemode`, and `landed_at` left NULL. Ruling 12's builder then writes a fee record plus a credit record pair from these, or a flagged nothing, without guessing. A guard test: no event payment reaches a refunded state with a refund of the charge but no recorded application-fee refund; if Stripe refuses the fee refund while the charge refund succeeds, store the error, raise a notice to the owner (our side) and make it visible in `npm run health`; never silently keep the fee.
- The monthly check "paid live online payments with no fee record" (Session 1 review, item 3) must count a late-refunded payment as explained, not as a miss.
- A refund that cannot complete (club balance short, pending up to 45 days, failed): the family is still owed it. Session 3 raises an owner/club notice and keeps the sign-up out of the books; the by-hand list is Session 4.

## 4. A failed bank debit
- **Books for the payment: nothing** (nothing landed, no receipt, no tax; spots released; no application fee was ever collected since the charge never succeeded, so no fee record and no credit).
- **The club bears Stripe's own failure fee.** The shipped stand-alone fee path (mig 501, `online_payment_stripe_fee_line_take`, kind `debit_failure`, "$5 Payment Failure" per that migration's probe notes; not re-checked at Stripe today) matches one returned bank-debit payment on the account near the day and books it through `online_payment_cost_out` as "Returned debit fee · description". That works for an event payment only once the `event` branch of `online_payment_cost_out` exists (else the line is recorded unmatched, "refused"). The line is a **Payment processing** cost under Club events, dated Stripe's day.
- The payer email and the spots release are `/legal` words, already drafted.

## 5. Bank debit clearing: no books until it clears. Confirmed.
Cash basis, as house league and sponsorship (a debit that has not cleared is not money). While clearing: the spots stay held (ruling 7), "Payment: Clearing", **no ledger line, no fee record, Mark received refused on that sign-up** (else a club that also marks it received double-books it; the landing and Mark received must share the one state gate, ES035). On clearing (`async_payment_succeeded`) the landing writes the section 2 lines dated that clearing day, the one-line "Payment cleared" email goes, and the card/bank landing path is one function.

## 6. Lost dispute, or a debit reversed after it cleared
Follow sponsorship's mig 532 and house league's reversal, **never void** (a void is only for a mistaken Mark received): on the reversal day write **visible reversing lines**, no credit note (the club refunded nobody; the money was taken; the buyer's tax comes back only through bad-debt relief on line 107, `GST_HST_RETURN_LINES.md` section 8).
- Reverse what the landing wrote, as expense lines under the same items: tickets income net **plus** the passed-on fee income (a1), and the **GST/HST collected** by the tax that was booked.
  - (a1) card: expense **$115.82** under Event tickets ("Dispute lost · receipt N · event"; for a debit "Returned by the bank · event") + expense **$15.06** GST/HST collected; the **$5.88** cost line stands. Net **-$5.88** = the club's real loss ($125.00 received, $130.88 taken).
  - (a2): expense $125.00; the **501 rule (f) cost line $5.88** writes itself because `processing_cost_entry_id` is NULL (see section 2). Net -$5.88.
  - (b1)/(b2): expense of the net tickets and the tax booked; the landing cost line stands. Net -$5.88.
- Stripe's dispute fee ($15 card) or returned-debit fee ($5): the shipped `online_payment_dispute_fee_book`, again only after the `event` branch exists. A won dispute puts the same lines back with "Dispute won".
- A part dispute (charge partly refunded first) books nothing and says so (a notice), as sponsorship; fine for Session 3.
- Sign-up state after a reversal (back to owing, ended) is Session 4's; Session 3 must at least stop showing it "Paid", raise the club's notice, and make the books right. Never a silent nothing.
- Our fee on a returned debit comes back (standing fact) and needs the credit record: store `reversed_at` (already stored) and the application-fee movement; the hook is the same fields as section 3.

## 7. What Stripe Checkout must honour
- **One charge per sign-up:** one Checkout session, one PaymentIntent, one `application_fee_amount` = `applicationFeeCents` (the flat part falls once, not per person). Idempotency key per payment, as shipped. A one-open-payment index per sign-up. "Add a person later" is a second sign-up and a second charge.
- **Line items:** the ticket lines at their **line totals** (quantity 1, `name` = the event and the counts, e.g. "Year-end banquet, 2 adults"), plus one fee line when the family pays ("Card processing fee" / "Bank debit processing fee", `/marketing`). Their sum must equal `totalCents`. **A $0 line is not sent to Stripe** (it is a line on our record and the email, not a charge); a sign-up whose tickets total $0 never opens a Checkout, has no payment, fee record or receipt. The shipped refusals stand: `canOpen` (fee below the total and margin above zero; with club-pays that fails for tickets below about $1.55) and Stripe's own minimum charge ($0.50); a card-priced event whose sign-up cannot open a Checkout must say so, not fail on Stripe's page.
- **No `automatic_tax`, no `tax_rates`, no tax lines on the session**, and our GST/HST number and name appear nowhere on a family or club document (the sponsor rule, unchanged). The club's tax sits inside the price and is stated by our own page and email, from the frozen figures.
- **Metadata and description:** ids and counts only: flow `event`, our payment id, the event id, the rail; description = event name and date and counts. **Never a name, meal, allergy, answer or the contact** (`/legal` must-have 5). `customer_email` is the one personal field the shipped flows send; keep as shipped and leave to `/legal`.
- **Rail:** `acss_debit` for bank debit (shipped: sporadic, personal, instant verification); fee and tax differ by rail, so each rail has its own total on the check step and its own frozen figures. One rail per session.
- **Landing:** the one landing transaction writes the ledger lines, the event payment's state, the `online_payments` landed fields and (ruling 12's seam) the per-fee record call. Mark received and the landing share one state gate so a sign-up cannot be income twice. `paid_method` gets `card` and `bank_debit`, and a card or bank payment is never "undone" like a recorded one.
- **Dated lines:** use the shipped closed-fiscal-year rule (a line in a closed year is dated today).

## Must / Should
**MUST:** (1) fee tax inside, remainder rule, frozen, checked in the database lock; none on exempt or unregistered; (2) the section 2 table, including NULL `processing_cost_entry_id` in a2; (3) the three `event` branches (`cost_out`, `lock_for_cost`, `reverse`) and a test per silent-nothing trap; (4) late refund: `refund_application_fee` true for that reason only, Stripe's kept fee booked once, never-landed payments covered; (5) the record fields of section 3 as the ruling 12 hook; (6) reversal lines, no void, no credit note; (7) no books while clearing and Mark received refused; (8) one charge, no `$0` line, no `automatic_tax`, ids-only metadata.
**SHOULD:** put the passed-on fee income under Event tickets and say the open owner call (b) applies; add the late-payment case to the health count's wording; say the failed-debit $5 in the club's help only after it is probed on an event; read Memo 3-3-5 before any event outside the club's province.

## Sources
- Code and migrations named in the header, read 2026-12-01
- Existing research: see "Depends on facts"; GI-200 (CRA, March 2023) read 2026-11-23; Stripe, Refund and cancel payments, read 2026-11-30

## Professional sign-off needed?
Our books: D1 (fee taxable or exempt) still open; whether a fee taken and refunded the same period needs any entry (expected: none); filing dates. A club's accountant: tax point of a debit (invoice or clearing), whether the passed-on fee is a GI-200 surcharge, bad-debt relief on a lost dispute, the credit on the tax inside our fee. `/legal`: the late-payment refund wording, the failure and release emails.

## Built books (2026-12-01, after the build)
**Read:** mig 581 (`club_event_signup_place`, `club_event_online_land`, `club_event_late_refund_settle`, `club_event_cost_out`, `online_payment_cost_out` / `lock_for_cost` / `reverse` event arms, `club_event_dispute_won`, `club_event_payment_received`), `tests/sql/club-event-card-fixture.sql` (its assertions), `lib/club-event-card.ts` `eventCharge`, `lib/club-event-card-server.ts` `openEventPage` and the refund steps, `lib/online-payment-landing.ts` `landEvent`. The fixture was read, not re-run (reported 13/13 on dev). Not a licensed accountant.

**Verdict: the books match the review.** No MUST-FIX in the books. Two MUST items from the review are only partly met and are gated to Session 4 below.

**Held to the review**
- **Fee tax (MUST 1):** `eventCharge` works one rounding on the whole charge and takes the tickets' frozen tax off it; the database works the same inside the lock and refuses a different button (ES014); none on Exempt, unregistered or club-pays. Frozen on the record. The fixture asserts $5.88 / $0.68 / $14.38 / $15.06 on the card.
- **Lines at landing (MUST 2):** tickets net $110.62, the fee net of its tax $5.20 (only when it carries tax), one GST/HST line $15.06, Payment processing $5.88 (only when the club pays or the fee was booked as income). Exempt with the family paying books $125.00 alone and leaves `processing_cost_entry_id` NULL, so the 501 (f) rule books the fee if the payment is ever reversed (fixture 11). Dated through the closed-year rule.
- **The three event arms (MUST 3):** present in `online_payment_cost_out`, `lock_for_cost` and `reverse`; the cost line goes under Club events > Payment processing naming the event, never a person.
- **Late refund (MUST 4):** `refund_application_fee: true` only on this refund (`refundToCard`); Stripe's kept fee read from the charge's balance transaction (`stripe_fee` plus tax details only; our application fee is not in it), fallback the stored standard part; booked once, only on `succeeded`, dated the refund day; no ticket, tax, credit note or receipt. The not-landed trap is avoided because the refund path reads and books the fee itself.
- **Reversal (MUST 6):** visible expense lines ($115.82 and $15.06) with the cost line standing, net -$5.88, never a void, no credit note; a won dispute puts the same lines back as income and clears `reversed_at` so a second loss reverses again (fixture 6).
- **Clearing (MUST 7):** no lines while clearing; Mark received refused on any card or bank record (ES038); the landing writes the lines on the clearing day.
- **One charge (MUST 8):** one line at the ticket total plus one fee line when the family pays, summing to the charge; no `$0` line (a $0 total never opens: ES039); no `automatic_tax` or tax rates; metadata is ids and the rail; one application fee, not per person; idempotency key per page.

### SHOULD
1. **The ruling-12 hook is half-written.** The late refund stores the reason, the Toronto day (`refunded_on`), the charge time as `paid_at`, `livemode`, and leaves `landed_at` NULL. Good. But `fee_returned_cents` is set from our stored application fee the moment Stripe returns the refund, before it is settled, and `stripe_fee_refund_id` and `fee_return_error` are never written. Ruling 12's builder needs Stripe's `fr_` id; write what Stripe says, or leave it NULL. The guard test I asked for ("no refunded event payment without a recorded fee refund") is not in the unit test; its owners' wording test only checks the sentence.
2. **A pending refund never books Stripe's kept fee if its refund event is missed.** There is no sweep for `club_event_refunds` in `pending` or with no Stripe id (the same gap `/legal` SHOULD 3 and MUST 4 name). Add one with the owners' by-hand notice after a day.
3. **Test gaps:** the fixture asserts the card figures only. Add the bank debit case ($110.62 / $3.65 / $14.86 / $4.13 cost) and a returned-debit fee line and a Stripe's-extra line on an event payment (my MUST 3 asked for a test per silent-nothing trap; the fixture covers the reversal and the late refund's cost line, not `lock_for_cost` or the stand-alone failure fee).
4. **The health count wording** (late-refunded payments counted as explained, not as a missing fee record) is not built. It belongs with ruling 12's record.
5. **The fee line's name is "Processing fee" on both rails**; I suggested "Card processing fee" / "Bank debit processing fee". Cosmetic, `/marketing`.
6. **A ticket under about $1.55 with the club paying the fee** cannot open a page and reads "Try again in a minute." (see `/legal` SHOULD 5). Refuse it at save in the window.

### The builder's known-left items: acceptable?
- **A club's dashboard refund on an event payment is logged, not booked: acceptable only until Session 5 opens Events.** Left alone, the income, the tax collected and our fee credit all stay overstated while the sign-up still reads "Paid". The late-refund-failed notice sends the club to exactly that screen. Session 4 must book it (credit with the tax, our fee credit under ruling 12) before Events opens.
- **A bank debit reversed after it cleared reverses the books but tells no one: books right, notice missing.** My Session 3 §6 asked for the club's notice as well; it is built for a lost card dispute (answerer and owners) and not for a bank reversal. Acceptable until Session 4; it gates Session 5. Also stop showing "Paid." on the family's page for a reversed record (`/legal` SHOULD 8).
- **A failed late refund tells owners, not the payer: acceptable books-wise** (nothing to book; our fee stays kept and the club refunds by hand, so Session 4's fee record must treat that case as a kept fee, not a credit).
- **Dispute notices to the answerer and owners: acceptable.**
- **No receipt link: confirmed.** No tax document exists for an event payment yet; Session 4's "Receipt for event tickets" carries the tax-inside figures.

### For Sessions 4 and 5
- **Session 4:** book a club refund (full and part) with its tax and, on a family-paid fee, the fee's tax and Stripe's non-returned fee; the fee record and credit pair for paid, late-refunded and returned-debit payments (ruling 12); a bank reversal's notice and family email; the sign-up's state after a reversal; the by-hand list; part-disputed payments (books nothing and says so).
- **Session 5 (what the books mean in the published words):** the processing fee on a taxable sign-up carries GST/HST inside it (D1 still open: if the fee is ruled exempt, the fee tax and its remittance change, the family's total does not); the club bears Stripe's returned-debit fee ($5 per mig 501's probe, not probed on an event) and its dispute fee; a late payment is refunded with our fee returned and Stripe's fee coming out of the club's balance; no receipt promise until Session 4 builds it.

