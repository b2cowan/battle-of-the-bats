# Online payments, one standard, Stage 0: legal review (2026-12-11)
**Last verified:** 2026-12-11
**Re-verify by:** Stage 2 (the unified refund words), the next Payments Terms version, first Québec club
**Depends on facts:** Payments Terms 2026-12-10 not yet served on production (production on 2026-12-10: 0 connected clubs, 0 agreements, per `PAYMENTS_TERMS_EVENTS_ADDENDUM.md` item 4); sender is the owner trading as FieldLogicHQ.

Research and recommendation, not legal advice. Read against the working tree (uncommitted Stage 0 diff), plan
`docs/projects/archive/ONLINE_PAYMENTS_DEEP_DIVE_PLAN.md` §1.0, rulings S0-1..S0-6. No law re-read at primary sources:
nothing here turns on a statute, it turns on the published text matching what the code does.

## Must-fix

**M1 · Payments Terms 2026-12-10 promises a fee return the code no longer makes (S0-6).** The text says we ask Stripe to
return our fee on a late event payment's refund; `lib/stripe-connect.ts` `refundToCard` no longer sends
`refund_application_fee` on any path, so the club's balance carries our fee. A club that agrees to this text is told the
opposite of what happens. Not yet served on production, so **correct in place, no new version**: edit
`lib/legal-documents/payments/2026-12-10.md`, recompute its sha256 in `PAYMENTS_TERMS_VERSIONS`
(`lib/legal-documents.ts`), and make the same edit in `drafts/PAYMENTS_TERMS_EVENTS_ADDENDUM.md`. (A served version could
not do this: a change that increases what a club pays needs 30 days' email and a new version, Payments Terms §13.)

Three edits in the file:

1. §4, bullet "Neither part is refunded": replace
   "Two exceptions: when a bank debit fails before it clears, our fee on that payment comes back to your organization
   automatically; and when we refund an event payment that arrived too late (§6), we ask Stripe to return our fee on it.
   Stripe returns or keeps its own fee under its pricing, and may charge a separate fee for the failed debit (§5)."
   with
   "One exception: when a bank debit fails before it clears, our fee on that payment comes back to your organization
   automatically. Stripe returns or keeps its own fee under its pricing, and may charge a separate fee for the failed
   debit (§5). This includes the refund we make for an event payment that arrived too late (§6): neither part of the
   processing fee comes back to your organization."
2. §6, bullet "Neither part of the processing fee comes back on a refund": delete ", except our fee on an event payment
   that arrived too late (below)". It then reads "Neither part of the processing fee comes back on a refund (§4). When you
   include the processing fee in a refund, the whole of it comes out of your organization's balance."
3. §6, last bullet ("A payment for spots that are no longer held"): replace the final sentence
   "We ask Stripe to return FieldLogicHQ's part of that fee; Stripe's part is not returned and comes out of your
   organization's balance."
   with
   "Neither part of that fee comes back to your organization (§4): Stripe's part and FieldLogicHQ's part both come out of
   your organization's balance."

`PAYMENTS_TERMS_SUMMARY` ("Section 6 explains event refunds, including the refund we make when a payment arrives too
late") stays true. Terms, Privacy and Data Terms 2026-12-10 say nothing about a fee return on this refund: no edit.
Release-day check stays: count Payments Terms agreements on production (0 means no notice).

## Should

- **S1 · The owners' late-payment notice** (`lib/club-event-paid-words.ts` `lateNotice.body` and `cancelledBody`) says
  Stripe's fee is not returned and is silent on ours (it adds "FieldLogicHQ's fee was returned" only when `feeBack`,
  which is now never). Add: "FieldLogicHQ's fee isn't returned either." It matches the staff refund lines
  (`club-event-refund-words.ts` line 197) and the corrected §6, so the club reads the cost in the notice and not only in the
  terms. Then the `feeBack` branch is dead words: remove it with the Stage 2 unification.
- **S2 · Refund timing under the switch (S0-4).** §6 says we refund a late or unrecordable event payment "in full" with no
  timing, and the payer email goes only once Stripe accepts it, so nothing said is false. Add one sentence to §6 so the
  club is not surprised: "If online payments are switched off when it arrives, the refund waits and is sent once they are
  back on." Same re-hash as M1, same file.
- **S3 · A team's payment that lands for a team no longer accepted (S0-3).** Staff side is clear ("could not be recorded",
  money in the club's Stripe balance, refund door). Payments Terms §6 already covers it: the club decides and makes
  tournament and house league refunds, and our automatic refund is the event one only. But the payer-side sentence
  `PAY_WORDS` `unrecorded` ("A payment for {team} is still being recorded by the organizer. Check back later before
  paying again", `lib/online-payment-words.ts` line 850) was written for a different case: this payment will never be
  recorded. Check what the paying team actually sees after S0-3 (that line, the "ended" line, or the receipt email from
  `sendOnlineReceiptOnce`), and that none tells a team who paid that it will be recorded. Say instead that the organizer
  will refund it; no promise of a day. Consumer exposure is small (a club, not a consumer, pays; the money is in the club's
  hands), but a payer told to wait for a record that will not come is the "promise the code can't keep" shape.
- **S4 · Delete refusals (S0-1, S0-2).** Words are plain and true: a team, division or tournament with money on it is not
  deleted; Reject, refund and Archive are the paths. No published text promises a club it can delete a team or tournament,
  and the Data Terms line 165 already says the record is kept while the organization exists "even if you later delete the
  tournament". One gap to know: a coach or parent who asks the club to erase a team contact that sits on a team with
  payments can now only be answered by us scrubbing the contact fields and keeping the amounts. Confirm that scrub exists
  as a staff path before the first such request; no wording change.

## No change needed

- **Payer sentences.** "Refunded $X on {day}. Still paid after this refund: $Y." is factual, drawn only from refunds
  Stripe finished (`lib/pay-receipt-refunds.ts`), and includes the processing fee in what stands, which is correct. "Refunded
  to card / to the bank account, {date}" is accurate (lead L8: a bank debit goes back to the bank account). Neither
  promises a time; the existing emails carry "your card company decides when it shows", and the bank line says about 3
  business days. Optional: say the same on the receipt line, since "Refunded" on the day Stripe finishes it can read as
  "already in my account".
- **Staff refusals** (`switchOff`, `switchOffCancel`, `disputed`, `disputedCancel`): internal, accurate (a refund on a
  disputed payment would pay the payer twice), and tell staff the way out ("Refund it in Stripe", "Cancel the event once the
  dispute is closed"). No policy is touched.
- **House league fee line** ("Any processing fee the family paid goes back too, because this payment couldn't be
  recorded"): "any" keeps it true whoever paid the fee. §6 says a fee included in a refund comes out of the club's balance.
- **B17.** The event return page now reads a payment only on the family's own link: this narrows what a stranger holding a
  session id could see (a payer's refund state). A privacy improvement, no policy words involved. A family that forwards
  its link still works (the link is the key); one that opens the return from a different link sees the ordinary page.
- **Privacy, consumer protection, CASL.** No new data collected, no new email, no email's purpose changed. Privacy
  2026-12-10 already describes the late-payment refund and what is kept of it. The payer emails stay transactional.

## Owner questions

1. **Approve M1 in place (no new version)?** Recommended yes. It relies on production not having served 2026-12-10 and no
   club having agreed to it; the promote session should confirm both by count before the promote.
2. **Is it right that FieldLogicHQ keeps its fee on a refund we make ourselves because our own hold failed?** Ruling 13
   returned it because the failure was ours; S0-6 reverses that and says a FieldLogicHQ-fault failure is made right by hand.
   Legally fine once the text says so (the club is told and agrees), but a club that loses a fee on a refund it did not
   choose may read it as unfair, and the late payment is exactly the case where the club did nothing. The ruling is the
   owner's; the exposure is a complaint and a goodwill refund, not a legal defect.
3. `/accounting` reads the books side (fee kept on a refunded payment; the fee-credit record mig 604 is no longer written for
   late refunds). Not this review's.

## Sources
Code read, working tree 2026-12-11: `lib/stripe-connect.ts`, `lib/club-event-card-server.ts`,
`lib/club-event-refund-server.ts`, `lib/online-payment-landing.ts`, `lib/online-payment-words.ts`,
`lib/club-event-refund-words.ts`, `lib/club-event-paid-words.ts`, `lib/registration-words.ts`,
`lib/house-league-money-words.ts`, `components/public/PayBlock.tsx`, `lib/pay-receipt-refunds.ts`,
`app/[orgSlug]/events/[eventSlug]/your-sign-up/[token]/page.tsx`; `lib/legal-documents/payments/2026-12-10.md` §4, §6, §13.

## Lawyer's eye needed?
No gate. Payments Terms §6 and §4 are the clauses that carry money exposure (who bears each fee on a refund); the owner
decides when a lawyer reads them.
