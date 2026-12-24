# The "FieldLogicHQ … is not part of the sale" sentence removed (owner 2026-12-24)
**Last verified:** 2026-12-24 (words and published Payments Terms 2026-12-16 read; code read on `dev`; Ontario statute text NOT opened, as in the earlier reviews)
**Re-verify by:** a platform-branded footer or "Powered by" line added to a pay page or receipt; first Québec club; CPA 2023 proclaimed; a dispute or regulator question that cites who the seller was
**Depends on facts:** Payments Terms 2026-12-16 §2, §6, §8; `BOARD_READY_STAGE5_PAID_EVENTS_REVIEW.md` (the line was in "minimum family-facing words"); `/accounting` `BOARD_READY_STAGE7_CAMPS_S1_REVIEW.md` (g)

## Question
The owner removed "FieldLogicHQ provides this page and is not part of the sale." (and its receipt and service variants) from the camp sign-up box, the camp receipt, the paid-event sign-up page and the paid-event receipt footer. What stays: "Sold by {club}[, address]." Is that safe, is a replacement needed, and does any published text rely on the line?

## Verdict: PASS with SHOULDs. No MUST, no new Terms, Privacy, Data Terms or Payments Terms version.

## Finding
- **The sentence was a courtesy, not a duty.** The legal position that FieldLogicHQ is not the seller lives in the Payments Terms, which the club agrees to: §2 "Your organization is the seller … We are not a party to the sale, we do not sell anything to the payer, and we do not receive or hold the payment"; §6 and §8 make the club answer for refunds and what it sold. The family never reads those terms, so the sentence told the family something the contract already settles between us and the club. A family's rights run against whoever is the seller; "Sold by {club}" plus the club's name on the card statement and the receipt identifies that seller without our help.
- **Nothing published relies on it.** No Terms, Privacy, Data Terms, Subprocessor list or Payments Terms text quotes or points at the sentence (search of `lib/legal-documents/` found none). Payments Terms §2 says "Receipts … show your organization's name"; still true. §8 says receipts send questions to the club; unchanged by this edit (the club's contact line is separate).
- **Consumer protection (Ontario internet-agreement rules, partly read earlier):** what a buyer must be told is the supplier's name and address, the price, the refund policy and a copy of the agreement. A platform disclaimer is not in that list. If anything, saying less about FieldLogicHQ is safer: the page never suggests we share in the sale. Primary text of the Act and O. Reg. 17/05 still unread (ontario.ca refuses the fetch); this rests on the earlier reviews' reading.
- **Money-services position:** unchanged. It rests on the money going to the club's own Stripe account and our never holding it (Payments Terms §3), not on a sentence in the page.
- **Why it is now more important that the seller line is complete:** it is the only statement on the page of who the family is dealing with. The camp seller line carries the club's address only when the club has one (`seller(club, address)` prints it only `address ? … : ''`); the S4 camps review already asked that a missing seller address be warned about before payment. The paid-event page seller line has no address at all (the event receipt footer does).
- **Accounting's earlier note (g)** called the sentence "right" and, in its MUST 1, offered it as the footer credit line that replaces the receipt's old "issued by {club} through FieldLogicHQ". That replacement was done in the build already: no receipt names FieldLogicHQ as an issuer now, and after this edit no family-facing sentence names us in the sale at all. That is consistent with the club being the seller. No tax consequence (we have no GST/HST number on any family copy).

## What the product does today
Code read after the edit: `lib/club-camp-money-words.ts` seller line and receipt line end at "Sold by …."; `lib/club-event-paid-words.ts` seller line is "Sold by {club}." and the receipt foot is "Reference {ref}. Sold by {club}[, address]." Words files only; no other string carries the sentence. Not run: the word tests and `npm run check:spelling`.

## Recommendation
1. **Ship as is.** No replacement sentence and no link to the terms is needed on the family's side.
2. **SHOULD (not a gate):** keep Payments Terms §2 exactly as is; it now carries all of this. Do not shorten it in a later version without a new `/legal` look.
3. **DONE 2026-12-24 (owner asked):** the paid-event check step now reads "Sold by {club}, {mailing address}." from the club's public mailing address, as the camp line does; no address, no comma. Still owed: the warn-the-club-before-switch-on rule for a missing address (pre-existing; `/plan`).
4. **SHOULD:** the earlier reviews and drawings that quote the sentence as "minimum words" are superseded on this point. The Paid Events review's list now carries a pointer here; the old drawings and walk sheets (camps S4 and S5B walks, paid-events walk) still quote it and will not match the screen when re-run.
5. **Condition to revisit:** if a "Powered by FieldLogicHQ" mark or any FieldLogicHQ branding is later added to a pay page or receipt, re-read this; a branded page beside a silent seller line is the case where a family could mistake us for the seller.

## Sources
- Payments Terms 2026-12-16 (`lib/legal-documents/payments/2026-12-16.md`) §2, §3, §6, §8 — read 2026-12-24
- `BOARD_READY_STAGE5_PAID_EVENTS_REVIEW.md`, `docs/agents/accounting/BOARD_READY_STAGE7_CAMPS_S1_REVIEW.md` — read 2026-12-24
- Ontario Consumer Protection Act, 2002 / O. Reg. 17/05: not opened (403); see `ONTARIO_CONSUMER_INTERNET_AGREEMENTS.md`

## Lawyer's eye needed?
No gate. Optional: whether a volunteer club that sells a ticket or camp spot is a "supplier" for the internet-agreement rules (flagged before), which decides how much the seller line has to carry.
