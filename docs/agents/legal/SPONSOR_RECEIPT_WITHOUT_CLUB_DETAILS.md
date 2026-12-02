# A sponsor's card receipt when the club has no mailing address or sponsorship contact
**Last verified:** 2026-12-01 (CASL s.6(6) text read 2026-11-23 for the Part 3b review; not re-fetched today; PIPEDA not re-fetched)
**Re-verify by:** Bill C-36 passes second reading; first Québec club; the receipt gains any offer or link beyond the deal page
**Depends on facts:** `LEGAL_FACTS.md` § Sponsor card payments; the club is the sender, FieldLogicHQ has no mailing address of its own on a club's mail

## Question(s) this answers
Walk §607 owner call 1 ruled that every sponsor card payment sends a receipt with the kept refund words. Today the receipt
goes only when the club has set a **mailing address** and a **sponsorship contact email** (`clubCanEmailInvoice`). May it go
without them, under FieldLogicHQ's identification or the club's name alone?

## Finding
- The existing position (`BOARD_READY_STAGE6_PART3B_CARD_REVIEW.md` §3): the "Paid in full" receipt is **most likely not a
  CEM** (it confirms a transaction the business itself made, with no offer). On that reading CASL's identification rules do
  not apply, and the two club settings are a product choice, not a statute.
- The **fallback reading** (a regulator calls it a CEM): s.6(6) opens "Paragraph (1)(a) does not apply", so it lifts the
  consent requirement only. The form rules in s.6(1)(b) and 6(2) (sender, the person on whose behalf, a way to contact them,
  mailing address) and an unsubscribe would still bind. A receipt with no mailing address would fail on that reading.
- So the two settings are what make the fallback reading survivable. Dropping them removes the only protection if the
  "not a CEM" reading fails. FieldLogicHQ cannot stand in: it has no mailing address on a club's mail and is not the sender.
- Privacy (PIPEDA): the receipt adds no new data kind; the address is the business's own contact information, given to pay.
  Nothing here moves the Data Terms.

## What the product does today
`lib/sponsor-invoice-email.ts` `emailDealInvoice` returns false without the two settings; the sponsor page says so before it
promises an email (owner call 4, walk §562).

## Recommendation
**Keep the rule; do not send without the two settings.** Instead make the gap visible to the club: tell the owner, where the
card button is turned on for sponsorships (and on a sponsorship's own screen), that a sponsor's receipt will not be emailed
until the mailing address and a contact for sponsors are set. That is a `/plan` item, not a legal gate. A receipt-only
fallback with no mailing address is not recommended.

**Case 2 (built the same day):** a receipt may go to the address the business typed on Stripe's card page when its link has
none. Same purpose (this payment's receipt), the business supplied it to pay, no new data kind. The Privacy Policy
(version 2026-11-28) says "the email typed on its sponsor form"; wording to add at the next version: "or on the card page".
Not checked against the policy text today.

## Sources
- [Canada's Anti-spam Legislation, s.1(2), 6(1), 6(2), 6(6), 11](https://laws-lois.justice.gc.ca/eng/acts/E-1.6/FullText.html) — accessed 2026-11-23

## Lawyer's eye needed?
Same flag as Part 3a: whether FieldLogicHQ is the sender or only the club's service provider, and the "not a CEM" reading of a
receipt sent in the club's name. No gate; the owner decides when.
