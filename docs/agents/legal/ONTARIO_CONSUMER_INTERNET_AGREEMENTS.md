# Selling a plan online to an individual in Ontario (Consumer Protection Act)
**Last verified:** 2026-11-08 for O. Reg. 17/05 s. 32 items 1–2 and the Business Names Act search right (primary text); the
rest 2026-11-05, partly (see Sources)
**Re-verify by:** **the Consumer Protection Act, 2023 being proclaimed in force** (passed 2023-12-06; not confirmed in force
as of 2026-11-05) — re-check on ontario.ca/laws before any coach plan's terms are published; otherwise 2027-11-05
**Depends on facts:** `LEGAL_FACTS.md` § who the customers are (coaches buy as individuals — *unconfirmed* whether always)

## Question(s) this answers
What Ontario requires when a coach (a consumer, not an organization) buys a subscription online; what that means for
the Terms, checkout and the purchase email. (Backlog L8; drafted into `drafts/TERMS_OF_SERVICE.md` §16.)

## Finding
Under the **Consumer Protection Act, 2002** (Part IV, internet agreements; O. Reg. 17/05), for an internet agreement where
the consumer's total potential payment is **over $50**:
1. **Disclose before purchase**, clearly and prominently, in a form the consumer can keep and print: supplier's name (and
   operating name), **telephone number, business address**, other contact method; a fair description of the service and
   its technical requirements; itemized price and taxes; extra charges; the total, or **for an ongoing supply the amount
   and frequency of periodic payments**; payment terms; start date; cancellation, refund and return policies; currency if
   not Canadian; any other restrictions.
2. **An express opportunity to accept or decline, and to correct errors**, immediately before the agreement is made.
3. **Deliver a copy within 15 days** (email is fine) containing those items, the consumer's name and the date.
- **Remedies:** miss 1 or 2 → the consumer may cancel until 7 days after receiving the copy; miss 3 → cancel within 30 days
  of the agreement. A consumer's statutory rights can't be waived by the Terms.
- **CPA 2023:** replaces the 2002 Act on proclamation; commentary expects stronger rules on subscriptions (renewal and
  easy online cancellation). Its regulations were under consultation in 2025; in-force status not confirmed.

## What the product does today
From a code census 2026-11-05: checkout is Stripe Checkout (subscription mode; auto-renews; card on file); **no "I agree"
step anywhere at signup or checkout**; **no purchase email carrying the terms** (Stripe's receipt only); **no reminder
before an ordinary renewal**; trial lengths stated nowhere outside checkout; a cancel button exists (owner only). The ruled
"plan ends at the renewal date" is built on dev, not on production.
**Update 2026-11-09 (step 6.3, built dark):** the accept-the-Terms step now exists at every account door, the sign-in screen
and a window over any stopped purchase (version, sentence, door and time recorded); every priced paid button carries §20 (3)'s
renewal line, with a trial sentence where the plan has trial days (conditional where checkout decides). The purchase email
(item 3, the copy) is still 6.4.
**Update 2026-11-16 (6.6 review):** the purchase email is built (6.4 Part A, walked §525) and carries the item 1 list (less the
phone and address, still owed — O1′), the buyer's name and the date, and — once published — a link to the frozen page of the
version accepted. **Settled: that is the copy** ("a durable link to the accepted version plus the list", the recommendation
below). Not settled in primary text: s. 33 of O. Reg. 17/05 (e-Laws and CanLII refused the fetch again 2026-11-16). The cost if
wrong is the 30-day cancel for a consumer buyer, bounded at this scale; the fix would be attaching the Terms text to the email.

## Recommendation
- Checkout/signup: a required accept-the-Terms step recording version, person and time (reuse the payout-terms shape).
- A purchase-confirmation email carrying the item 1 list (or a durable link to the accepted version plus the list).
- A renewal reminder before a **yearly** plan renews — not required by the 2002 Act, but expected under CPA 2023 and
  Québec law, and the cheapest dispute insurance. Owner decision O2 in the Terms draft.
- Put a telephone number and business address in the Terms (owner O1).

## The seller's identity without personal details (owner question O1′, 2026-11-08)
**Primary text read 2026-11-08** (O. Reg. 17/05 s. 32, the list for s. 38(1) of the Act, from e-Laws' Word copy): item 1 —
"The name of the supplier and, if different, the name under which the supplier carries on business." Item 2 — "The telephone
number of the supplier, the address of the premises from which the supplier conducts business, information respecting other
ways, if any, in which the supplier can be contacted by the consumer, such as the fax number and e-mail address of the
supplier." For a sole proprietor, the supplier **is** the owner, so item 1 asks for the owner's name.

**What limits it:**
- It is owed only to a **consumer** (an individual buying for personal, family or household purposes), only for an internet
  agreement over $50, and only **before** the purchase and in the **copy** sent within 15 days. Clubs are not consumers. A
  public Terms page does not have to carry it.
- The remedy for a missing item is the consumer's right to **cancel** (until 7 days after receiving the copy) — a refund,
  bounded by what that buyer paid. *(These two points rest on the law-firm pointer below; the Act's s. 1 "consumer" and
  ss. 38–40 were not read this session.)*
- **The name is already public:** a business-name registration records the registrant, and "any person is entitled … to search
  and obtain copies" of the register (Business Names Act s. 1.1(4), read 2026-11-08). Whatever address was given at
  registration is public too; a change is filed as an amended registration within 15 days (s. 4(4)).
- The Business Names Act's duty to print both names on contracts and invoices (s. 2(6)) applies to corporations and "such other
  persons as are prescribed"; the regulation was not read, so whether it reaches a sole proprietor is unconfirmed.

**"Premises from which the supplier conducts business"** is a physical place of business. A mail service's address (a
mailbox store's street address with a unit number, or a "virtual office" provider) receives, scans and forwards mail; it is
not where the work is done, so it does not plainly meet the words. For a home business the literal answer is the home. A
virtual office or coworking plan the owner actually works from some days is the cleanest fit; a PO box is the weakest.

**Options, best first:**
1. **"FieldLogicHQ" on every public page; the owner's name only where the law asks** — in a disclosure line shown to a buyer
   just before paying and in the purchase email (6.4). A mail-service street address and a VoIP number everywhere. Meets item 1
   fully; nothing new becomes public (the name is on the register already). Residual: item 2's "premises" wording.
2. **The name nowhere.** "FieldLogicHQ" only, plus the mail-service address, phone and email. Exposure: a consumer buyer may
   cancel within 7 days of the copy (a refund of that plan). Small and bounded at this scale, but a deliberate gap.
3. **Incorporate.** The supplier becomes the corporation, so item 1 is its name, not the owner's. Costs, tax and the public
   record of directors and addresses to check first (backlog L14; tax side → `/accounting`).

**Recommendation was** option 1. **⚖ Owner ruled option 2, 2026-11-08** — no personal name anywhere, the consumer's
cancel-and-refund right accepted as the cost ("a small cost and an expectedly very rare occurance"). The cost is that whole
purchase (a yearly plan in full) if a coach cancels within the window, not a part-month. Revisit with L14 (incorporating
removes the gap) or if consumer sales grow.

## Email only, to start? (owner question 2026-11-17, walk part 3 — phone and mailing address)
**Asked:** can we launch with email as the only contact method, with the Stripe invoice address reading "Ontario, Canada"?
- **Only one rule in the stack actually asks for a phone and a premises address: O. Reg. 17/05 s. 32 item 2** (read in primary
  text 2026-11-08, above) — and only toward an **individual buyer** (a coach buying for themselves), on an internet agreement
  over $50, before the purchase and in the copy. It lists "the telephone number" and "the address of the premises" as separate
  items and "other ways … such as … e-mail" as a third; email alone covers only the third.
- **The remedy is the same bounded one the owner already accepted for the name (O1′):** the individual buyer may cancel until
  7 days after the copy and be refunded. A club is not a consumer. So email-only is the **same class of known gap**, not a
  new kind of exposure; it is a choice, not a breach that closes the business.
- **CASL sender identification** (mailing address + a contact) applies to commercial electronic messages. Every email we send
  today is treated as a service/transactional message (`CASL_PURCHASE_DETAILS_EMAIL.md`, `CASL_LATE_BILL_EMAIL.md`), so it is
  **not triggered by the accounts' emails**. It starts to apply the day we send anything promotional (a newsletter, a
  "new features" blast) — at which point a mailing address is mandatory, not optional.
- **PIPEDA** (privacy officer contact): Schedule 1, 4.8.2(a) asks for "name or title, and the address" of the accountable
  person; privacy@ is a defensible address; a mailing line is recommended, not required (privacy draft §2 note, P1).
- **GST/HST invoice rules** need name, date, total, and the registration number from $100 — **no address and no phone**
  (`docs/agents/accounting/GST_HST_RETURN_LINES.md` documentation tiers; `/accounting` owns it).
- **Stripe** (docs.stripe.com/receipts, read 2026-11-17 via search snippet, page itself not opened): receipts need a legal
  business name, a customer-support address, a support email and a privacy-policy URL; the phone is optional and can be left
  off invoices. The live account's current public address is only "Ontario, Canada", so whether that satisfies Stripe's
  "support address" is **unconfirmed** (the owner's dashboard shows it printing that way today).
- **CPA 2023 still not in force** as of 2026-11-17 (searched; no proclamation found) — so the 2002 Act's items above are the
  live rule. Re-check before any coach plan's terms are published.
- **Recommendation:** launching on email only is a reasonable, reversible owner call **if** the Terms and the purchase email
  stop promising a phone and mailing address they do not carry (today the Terms §1 draft has blank `[phone]` and
  `[mailing address]` lines, the privacy draft §2 a `[mailing address]` line; the purchase email already drops both lines).
  Cheapest fix when there is a first coach buyer: a VoIP number and a mailbox-store street address (prices not researched).

## Sources
- [O. Reg. 17/05, Word copy from e-Laws](https://www.ontario.ca/laws/docs/050017_e.doc) — s. 32 read 2026-11-08
- [Business Names Act, R.S.O. 1990, c. B.17, Word copy from e-Laws](https://www.ontario.ca/laws/docs/90b17_e.doc) — ss. 1.1(4), 2(2), 2(6), 4(4) read 2026-11-08 (the copy's text came through garbled; re-read before relying on exact words)
- O. Reg. 17/05 and CPA 2002 on [ontario.ca/laws](https://www.ontario.ca/laws/regulation/050017) — **fetch failed**
  (page renders by script; CanLII refused). The list above is from a law-firm pointer —
  [Mann Lawyers, "Internet Agreements with Ontario Consumers"](https://www.mannlawyers.com/resources/internet-agreements-with-ontario-consumers-consumer-protection-act-considerations-for-businesses/)
  — accessed 2026-11-05. **s. 32's items 1–2 were read in the primary text 2026-11-08 (above); the rest of the list and the
  Act's ss. 38–40 still rest on this pointer — read them before publishing the Terms.**
- CPA 2023 status: [Legislative Assembly, Bill 142](https://www.ola.org/en/legislative-business/bills/parliament-43/session-1/bill-142);
  [Fasken, 2025-01](https://www.fasken.com/en/knowledge/2025/01/ontario-government-actively-consulting-on-regulations-with-major-ramifications) — accessed 2026-11-05

## Lawyer's eye needed?
Yes, briefly — whether the planned confirmation email satisfies the copy rule, and the auto-renewal / no-refund wording
once CPA 2023 is in force.

## Addendum 2026-11-23 — Stripe Checkout's "I agree to the Terms" box (owner call R6, Stripe checklist)
**Question:** is our own acceptance enough that the Stripe tick-box (Q-L4 / C-L1 in `docs/projects/active/STRIPE_BRANDING_PASS.md`) can be dropped?
**Answer: yes, drop it.** Recommendation, not a legal opinion. Owner's conditional ruling ("drop it if our own acceptance is enough") applies.
- **Nothing to remove in code.** No Checkout session sets `consent_collection` or `custom_text` (searched the repo 2026-11-23); C-L1's box was planned, never built. Dropping it means striking it from C-L1 and the Stripe branding checklist, not a code change.
- **Our record is the better record.** Stripe records "accepted" but not which version (the branding pass said so). Ours stores the version, the exact box sentence, the door and the time (no IP), append-only, and every account door and every plan purchase route refuses without the current Terms (`requireAcceptance`, `app/api/billing/create-checkout/route.ts:108`).
- **Clubs and leagues:** an organization is not a consumer under the CPA; the account holder's tick plus the "allowed to agree on its behalf" sentence is the contract step. No Stripe box needed.
- **A coach buying as an individual:** the statute asks for "an express opportunity to accept or decline, and to correct errors" immediately before the agreement is made. A Terms tick-box is not what it names. The Checkout page's own Subscribe button, beside the price and the renewal line, is that opportunity. Our "By continuing, you agree to the Terms" line beside the paid button is implied agreement, which is enough for a contract that was already expressly accepted at the account door; it is not what satisfies the CPA step.
- **Caveats (the real exposure, none of it the tick-box):** (1) the phone number and business address still owed to the Terms (O1'); (2) the primary text of O. Reg. 17/05 for the "express opportunity" item was never read (only s. 32 was) — it rests on a law-firm pointer; (3) CPA 2023, once in force, may add subscription rules. The cost if wrong stays the bounded 7/30-day cancel and refund the owner already accepted.
- **Do keep:** Stripe's Terms of service URL on Public details pointing at www.fieldlogichq.ca/terms, so Stripe's own "you authorize ... according to the terms" line links somewhere (the branding pass found it linked to nothing before the pages were live; not re-read on the live account this session).
- **Lawyer's eye (when the owner chooses):** whether Checkout's Subscribe button alone is the "express opportunity" for a consumer coach, and whether an account-door acceptance given months earlier is enough for a later purchase.

## Amending an agreement after it is made (added 2026-11-30, partly verified)
- O. Reg. 17/05: to amend a consumer's internet or remote agreement, notice must go **at least 30 and not more than 90 days** before the change takes effect, with a no-cost way to respond and the consumer's right to end the agreement or keep the existing one; a change that doesn't comply is not effective against that consumer. **Source:** a search excerpt of ontario.ca's O. Reg. 17/05 and a Bennett Jones summary (2026-11-30); ontario.ca refused an automated fetch, and the section numbers vary between consolidations (ss. 41–42). **Re-verify on the current consolidation before relying on it.**
- **Our exposure:** Terms §18 lets "smaller changes" take effect when posted. For a paying individual, that may not bind them. Fix before the first individual pays (route to `/plan`). Clubs (organizations) and free accounts are outside the rule.
- Context: `BOARD_READY_STAGE5_P3_S4_POLICY_REVIEW.md` (the owner's zero-day ruling, 2026-11-30).

