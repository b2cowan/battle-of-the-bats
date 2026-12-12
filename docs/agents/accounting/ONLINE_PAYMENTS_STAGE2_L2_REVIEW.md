# Online payments, Stage 2 Session B2, L2: a house league price correction across several online payments
**Last verified:** 2026-12-12
**Re-verify by:** the L2 commit; any edit to `refundChildToCard` (house league registration route), `leagueCardShares`,
`online_payment_league_refund_book` (latest mig 382) or `club_league_money`'s `refund` move
**Depends on facts:** none in `ACCOUNTING_FACTS.md`. This is the PRODUCT's customer books (a club's house league season
book), reviewed here as the build prompt requires for a money rule. Code read on dev, not run.

## Question(s) this answers
- Lowering a child's price when the child paid in two or more online payments: can the difference be refunded across them,
  in what order, and does anything in the books change?

## Finding
- **Today** (`app/api/admin/house-league/seasons/[seasonId]/registrations/[regId]/route.ts` `refundChildToCard` ~:181-213,
  called ~:425): the whole difference comes off the NEWEST share only, and anything over its left amount is refused ("A
  refund to the card is at most $X."), so the club finishes by hand.
- **Each share books on its own.** `online_payment_league_refund_book` (mig 382) writes one `refund` line on the
  registration per refund, for `amount - fee_refunded`; a price correction opens with `feeIncluded: false`, so `fee_refunded`
  is 0 and no "Payment processing" line is written. Two shares → two "Refunds" lines, each matching one Stripe refund: right
  for the bank check (one line per money movement), and the season book's total is the same as one line.
- **Fee payer does not matter here.** Neither part of the fee comes back on a price correction on either share (same as
  today on the newest); a club-paid fee's cost line was written at landing and does not move; a family-paid fee stays kept.
- **The A2 fee box at a later ending is unchanged in effect:** it already needs EVERY share untouched
  (`EndWindow.tsx:100`-`:101`), so today's newest-only correction already turns it off for the child.
- **No double refund on a reopen:** the price is written only after every refund books; a reopen recomputes the difference
  from what the book now shows received (~:416-:417), and `leagueCardShares` counts pending and booked refunds as used.
- **Clearing:** the money writer refuses a bank debit still clearing only on `receive` (`lib/league-fee-paid.ts:101`), and a
  clearing debit has no `entry_id`, so it is not a share. No new exposure.
- **Mixed rails:** the ending loop already refunds a cleared bank debit to its bank account (12c). Nothing in the books
  differs by rail. The price window names ONE target, from the newest line's method (`PriceWindow.tsx:56`-`:57`, `:149`).

## Recommendation
- **Fine:** spread newest first, each refund capped at its share's left amount, one Stripe refund per share, fee never
  included, refuse only when the difference is more than all shares hold, stop at the first refusal or unbooked refund with
  today's "Refunded $X to the card, then: … Open it again to finish.", price written only when all are booked, one email
  with every refund.
- **(1) Order: newest first (fine).** It is today's order and the ending loop's; the newest card is the one most likely still
  open, so a refund is least likely to bounce. No books reason for oldest first; a club choice adds a question with no money
  effect.
- **(2) Fee payer: no consequence (fine).**
- **(3) Mixed rails: refund both (fine).** No reason to refuse. **SHOULD:** when the refund will reach both a card and a
  bank account, the window and its done sentence should not name only one; words through `/marketing` (or say it in the
  toast only). Not a books issue.
- **(4) MUST:** the cap check and the refusal must use the SUM of the shares' left amounts, computed from the same
  `leagueCardShares` read the loop spends (never a second read between check and spend), and each `refundLeagueToCard`
  call keeps its own database cap (`online_payment_refund_open`), so a race refuses rather than over-refunds.
- **SHOULD:** a test that a two-share child lowered by more than the newest share holds gets two refunds of the right
  amounts, newest first, and one email; and that a difference above both shares is refused before Stripe is asked.

## Sources
- Code read on dev 2026-12-12 (paths above). No external source: no tax rule is involved (no GST/HST on a house league
  registration in this product's model, and a refund here issues no credit note).

## Professional sign-off needed?
No.
