# Board Ready Stage 7 · Camps Session 5 second half — accounting review
**Last verified:** 2026-12-23
**Re-verify by:** 2027-12-23, or sooner if: a club holds a Taxable camp in Québec, Saskatchewan, British Columbia or
Manitoba; someone reads Saskatchewan bulletin PST-76 in full; the first live camp payment lands; a later session
proposes collecting QST or a provincial sales tax.
**Depends on facts:** FieldLogicHQ is GST/HST-registered and is not the seller of a camp (the club is). Camps are
behind the held switch `campsOpen()`, so production is held. This is the PRODUCT's customer books; our own books are
unchanged by this half.

## Question(s) this answers
- Is the own-sales-tax warning for a Taxable camp in QC, BC, MB or SK true, and is it strong enough?
- Are the public camp page's fee, currency and seller lines true before a family signs up?
- Does the rest-due reminder email, the clean-up that keeps a sign-up owed money back (mig 671), the cancellable
  receipts link, or the audit log money sentences change any receipt, credit note or book entry?
- Does the help section `club-events-camp-money` say what the product does?

## Finding
**MEDIUM: the own-sales-tax warning understates the risk in Québec and Saskatchewan.** The words live in
`lib/club-event-camp-words.ts` as `CW.tax.ownSalesTax`, and the help note "Québec, British Columbia, Manitoba and
Saskatchewan" in `lib/help-content/org.tsx` says the same. Today it says only "if it applies". The four provinces are
not alike for a camp fee:
- **Québec:** QST mirrors GST. Programs for children 14 and under are exempt under both taxes, and a camp that is
  taxable for GST is generally taxable for QST at 9.975%. QST is a separate registration with Revenu Québec. A
  QST-registered club that marks a camp Taxable owes QST, and because the prices include tax, that QST comes out of the
  price the family already paid. The receipt shows GST only.
- **Saskatchewan:** since 2022-10-01, PST on admissions, entertainment and recreation has generally followed the GST
  treatment. It has a similar exemption for children's programs and the same small-supplier relief. Bulletin PST-76 is
  the authority. Its text was not retrieved, so this rests on two law-firm summaries.
- **British Columbia:** PST does not apply to admissions or to class and workshop fees with no goods, so a camp fee is
  usually not subject to PST.
- **Manitoba:** RST applies to goods and to listed services. No bulletin was found that taxes camp admission. It is
  likely not taxable, but this is not confirmed.

The province rule (`heldIn`: the venue's province, else the club's billing province) is correct and is the same rule
that picks the rate. The warning never refuses, as the owner ruled on 2026-12-21.

**LOW: the warning shows only in the camp's edit window.** The camp page's read-only GST/HST fact does not repeat
it. Since a club sees the warning when it picks Taxable, this is acceptable.

**Fine as built:**
- **Public page lines.** `MW.pay.feeBefore` is true: the processing fee shows under each button on Your sign-up
  before paying, and the line shows only when the club passes the fee to families. The term "processing fee" matches
  Your sign-up's buttons. `MW.pay.cad` is true. `MW.pay.seller` names the club as seller and says FieldLogicHQ is not
  part of the sale, which matches our position and Your sign-up's wording. A priced camp with no address is already
  shut, so the seller line never runs without one.
- **Rest-due reminder (C21).** It carries no amount, so it creates no receipt, invoice or book entry. It points to the
  sign-up page, which shows the live balance. Nothing can go stale.
- **Clean-up, mig 671.** `club_camp_owes_back` keeps a sign-up while a refund is pending, waiting or by hand, or while
  a request to withdraw is unanswered. The money record, receipts and credit notes were never in the sweep, so the
  books are unaffected. One side effect: a refund to send by hand that is never marked refunded keeps the sign-up, and
  its name clearing, indefinitely. The Needs attention line for refunds to send yourself already surfaces it. The
  retention side belongs to /legal.
- **Receipts link.** `link_version` invalidates the old link only. Receipt numbers and versions are unchanged.
- **Audit log sentences.** Amounts are taken from the stored cents through `money()`, so they read as dollars and
  match the payment and refund records. Wording only: "withdraw request" in `audit.signup.withdrawYes`, where the
  product elsewhere says "request to withdraw". That is a /marketing consistency point, not money.
- **Help, the rest.** What a family owes, how they pay, marking money received, refunds (our fee and the card fee
  kept, except on a cancel), receipts and credit notes, and the clean-up section all match the code.

## Recommendation
1. Give the warning a province-specific second sentence: stronger in QC and SK, softer in BC and MB. Make the same
   change to the help note. The exact words are in the session report, and the owner chooses (see the owner
   questions).
2. Keep collecting QST and SK PST out of scope for now. Collecting them would need the club's QST or PST number on the
   receipt and a second tax line in the books, which belongs in a later session if a Québec or Saskatchewan club asks.
3. No change for the fee, seller, reminder, clean-up, link or audit amounts.

## Owner rulings (2026-12-23)
- **Q1: keep** the province-specific warning as built. No revert.
- **Q2: keep collecting QST and SK PST out of scope**, as recommended. The product collects GST/HST only.

## Session 6 step 1 (2026-12-24, code and mig 677 read, report only)
**Pass, no must-fix.** Nothing FieldLogicHQ charges, collects, invoices, records or reports changes; the club's camp record, lines,
payments, receipts, credit notes and book entries are untouched (mig 677 clears a phone, keeps rows longer, and closes a settled request).
The "Finished camps" count is right for a club's books: `by_hand` is money the club still owes a family, a refund that failed online
is in it, and one on its way or waiting on a debit or a dispute is rightly left out.
- **RULED 2026-12-24, yes, and BUILT the same day (MEDIUM, older gap; mig 678):** money "to give back" with no refund started (a paid child moved to a cheaper session, or a
  payment that landed after the child left) is neither counted on the card nor protected from the clean-up. Recommended: count it, and
  keep the sign-up until it is refunded, before the first live camp payment. As built: the figure is the list's own rule (over the
  price for a child still in, everything held for one who left, nothing once the club closed the line); a refund started leaves this count and
  joins "refunds to send", so nothing is counted twice. Refund now starts on the difference for a child still in, not on the whole fee.
  **"Nothing back" (owner ruling 2026-12-24)** for money held for a child who left closes the line as a take-off with nothing back does: no refund, credit note
  or book entry, the fee stays income as recorded; the Audit log says the amount kept. Not while the family's
  bank debit is still clearing (/review).
- **Known gap (rare):** a refund that fails at the bank after the clean-up took the sign-up turns into one to send by hand with no screen to
  mark it on; the card counts it (the money is owed) but Sign-ups can't show it. Needs a Mark refunded from the money record.

## Sources
- [Revenu Québec — Recreational programs (public service bodies, GST/HST and QST)](https://www.revenuquebec.ca/en/businesses/consumption-taxes/gsthst-and-qst/special-cases-gsthst-and-qst/public-service-bodies-gsthst-and-qst/special-cases-regarding-public-service-bodies/recreational-programs/) — accessed 2026-12-23
- [Revenu Québec — Products and services for children (GST and QST)](https://www.revenuquebec.ca/en/citizens/consumption-taxes/taxable-zero-rated-or-tax-exempt-goods-and-services/gst-and-qst/other-situations/products-and-services-for-children/) — accessed 2026-12-23
- [CRA GI-037 — Children's camps operated by public sector bodies](https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/gi-037/childrens-camps-operated-public-sector-bodies.html) — accessed 2026-12-23
- [Miller Thomson — New PST on admission and entertainment charges in Saskatchewan](https://millerthomson.com/en/insights/tax-notes/new-pst-admission-entertainment-charges-saskatchewan) — pointer to PST-76, not primary; accessed 2026-12-23
- [Ryan — Exemptions from Saskatchewan PST on admissions and entertainment](https://ryan.com/canada/about-ryan/news-and-insights/2022/exemptions-from-saskatchewan-pst-on-admissions-entertainment/) — pointer, not primary; accessed 2026-12-23
- [Government of BC — PST frequently asked questions](https://www2.gov.bc.ca/gov/content/taxes/sales-taxes/pst/faqs) — accessed 2026-12-23
- [Government of BC — PST on conferences, trade shows and other events](https://www2.gov.bc.ca/gov/content/taxes/sales-taxes/pst/publications/conferences-trade-shows-other-events) — accessed 2026-12-23
- [Manitoba Finance — RST Bulletin 001](https://www.gov.mb.ca/finance/taxation/pubs/bulletins/001.pdf) — accessed 2026-12-23

## Professional sign-off needed?
Not for FieldLogicHQ's own books. A club holding a Taxable camp in Québec or Saskatchewan needs its own accountant to
confirm whether it owes QST or PST. The warning should tell it so. Read PST-76 itself before relying on the
Saskatchewan line.

---

## Camps answers, Session 1 (2026-12-25): what a family is told they owe after a move

- **Pass:** the club is the seller, prices include tax, "owes you the difference" (a credit note follows when the refund settles on a
  Taxable camp), receipts reissued on a move (they show money received, not prices).
- **Fixed from this review:** while a bank debit is clearing, the difference is compared with all of the family's payments, not only the
  debit, and nothing is called owed back until it clears; a child approved after the rest-due day is late from the day they were
  accepted, not from a day before they were in.
- **Owner question, open: a sign-up made only for free sessions keeps no payment record.** Its child, moved to a priced session, owes a
  price the family can't pay online and the club can't mark received; put on that session's waitlist and offered a spot, they can't keep
  it either, so the offer runs out. Older than this session. Fix (a migration): make the record when a move first puts the sign-up on a
  price, freezing the terms `club_camp_signup_on_terms` freezes (seller, tax class, rate and number, refund policy), refuse when a
  Taxable camp's rate or number can't be established, and show the family the refund policy before they pay (/legal). Until then the
  emails say the club will tell them how to pay.

## The four calls of walk §735 and the refund rule (2026-12-30, code and migration 683 read; the PRODUCT's customer books, ours unchanged)

- **Pass, no must-fix. The owner question above is closed:** a move that first puts a free-only sign-up on a price makes its payment
  record on that day's seller, tax class, rate, number and refund policy, and is refused in words when any is missing.
- **A full refund the move promised:** each payment's own tax comes back with it, the card fee and its tax too, and the credit note
  carries both, as a cancelled session's does. FieldLogicHQ's fee is still not returned, so the club carries it and the card fee.
- **The difference owed again after moving back up:** the first refund keeps its credit note; the later payment is taxed as its own
  payment, at the rate frozen on the record. Nothing is taxed twice.
- **Take off, unpaid:** no money moved, so no receipt, no credit note and no book entry.
- **Fixed from this review:** a cheque the club received before the move but recorded after it no longer counts as the family paying more
  (it would have ended the full-refund promise).
- FieldLogicHQ's own fee, tax and Bookkeeping: untouched.
