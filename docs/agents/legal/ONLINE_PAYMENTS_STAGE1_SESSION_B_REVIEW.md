# Online payments, one standard, Stage 1 Session B: `/legal` read of the words
**Last verified:** 2026-12-11
**Re-verify by:** the promote day; the next Payments Terms version
**Depends on facts:** Payments Terms, Privacy and Data Terms `2026-12-11` (frozen provisional, not yet on production); `BOARD_READY_STAGE5_P4_SESSION4A_REVIEW.md` item j (no family email for a lost dispute)

Not legal advice. Read against `lib/club-event-refund-words.ts`, `lib/club-event-refund-server.ts` (`cancelPaidEvent`, `sendWaitingRefunds`, `refundVoidedByLoss`), `lib/online-payment-landing.ts` `afterEventDispute`, `supabase/migrations/634_*`.

## Verdict
No MUST. The held-refund design is lawful and consistent with rule j. Three SHOULDs on the policy text, one on a stale family email, and tightened wording for the three strings.

## The bearer-link and rule j questions
- **Rule j** said no family email *for the dispute*, because an unprompted message from the club's software about a contested charge reads as pressure. The held email is not that: the family is emailed because the club cancelled, and silence would leave them told either "refunded" (false) or nothing about their money. The email must therefore only say where the refund stands, and must never name a reason, a deadline, evidence or a status, urge a withdrawal, or suggest what to do about the dispute. The drafts pass; the wording below keeps it that way.
- **The bearer-link page** already shows "Payment taken back" (rule f), so the page already tells whoever holds the link that the bank acted on the payment. A line that a dispute is open adds the same kind of fact, with no reason, reference or date. Acceptable. Keep it to rail, amount and club name; never add the dispute's reason, deadline, reference or Stripe's words.
- "Your card company is disputing your payment" is slightly off (the payer opened it; the card company is deciding it). "A dispute of your payment is open with your card company" is accurate and does not make the issuer the family's adversary.
- "Decided for the club / for you" reads as win and lose against the family. Use "goes the club's way / goes your way".
- CASL: a transactional message about an existing sign-up (s.6(6)); no unsubscribe or consent point. Privacy: no new data, no new recipient; the cancel email is already listed in Privacy §5. No new policy version is needed for the email itself.

## Final wording (paste-ready; `rail` words: card company / bank; place: card / bank account)
1. `email.cancelled.waitsForDispute` (then the questions line, as built):
   `${club} has cancelled ${event} (${when}). A dispute of your payment of ${money(amount)} is open with your ${railCompany(rail)}, so your refund waits until it is decided. That can take weeks. If the decision goes ${club}’s way, ${club} will refund your payment in full, ${backTo(rail)} If it goes your way, you keep the money your ${railCompany(rail)} returned, and no refund follows.`
   (`backTo` ends "Your card company decides when it shows." / the bank line: the timing rule holds. No "receipt", no "Stripe".)
2. `mine.waitsForDispute`:
   `A dispute of this payment is open with your ${railCompany(rail)}, so your refund of ${money(amount)} waits until it is decided. If the decision goes ${club}’s way, the refund goes back to your ${railPlace(rail)}. If it goes your way, you keep the money your ${railCompany(rail)} returned, and no refund follows.`
3. `notice.disputeLostWaitedBody`:
   `The bank took back ${amount} on ${day} (reference ${ref}). The payment is reversed in your books. The refund that was waiting for the dispute didn’t go, because the bank has already paid the payer back. ${name ? `${possessive(name)} sign-up` : 'The sign-up'} is off the list. If you later win the dispute, the payment is put back and the refund goes out by itself. The processing fee isn’t returned, and Stripe’s dispute fee comes out of your Stripe balance.`
   The added "if you later win" sentence is true: mig 634 reopens the voided refund and `afterEventDispute` sends it. Without it the notice says "won't go" and a later win does the opposite.
4. Staff pill and line (H1): approved as ruled, no legal defect.

## SHOULD
1. **Payments Terms `2026-12-11.md:136-137`** says cancelling the event "refunds everything the payer paid". A disputed payment's refund now waits and may never go. Add (before the promote, the file is not yet served): "A card payment the payer's card company is disputing is refunded when the dispute is decided in your organization's favour; the refund goes out by itself. If your organization loses, the card company has already returned the money and no refund follows."
2. **Payments Terms `:169-171`** says a lost event dispute "leaves the sign-up on your list for your organization to decide". When a cancel's refund waited, the loss voids it and the sign-up ends by itself (mig 634 lines 12-13, 129-138). Add "except a sign-up whose cancelled event's refund was waiting, which ends".
3. **Payments Terms `:128`** "No refund while the card is disputed" sits in the sponsor bullets. It is true for events too, but a club reading it may think Cancel is blocked. Add "for an event, Cancel still goes ahead and holds that refund".
   Items 1 to 3 are owner-called edits to the unfrozen 2026-12-11 text (recompute the sha); no new version, and the promote-day connected-club rule from the Session A review is unchanged.
4. **`email.takenBack.body` (`lib/club-event-refund-words.ts:131`) and `tellTakenBack` (`lib/club-event-refund-server.ts:715-730`)**: when the event is already cancelled (a cleared bank debit reversed afterward, its waiting refund voided by mig 634 and the sign-up ended), "decides what happens to your sign-up. Until then, it stays as it is" is false. Rare (bank debits only), but untrue. It needs a variant when the event is cancelled: `Your bank took back your ${amount} payment to ${club} for ${event} on ${day}. ${club} has cancelled the event, so there’s nothing for ${club} to refund. If you have questions, ${askLine(contact)}.` The staff `notice.takenBackBody` ("The sign-up stays on the list ... Press Take off the list", `:294`) has the same problem and needs a cancelled-event variant.

## Policy contradiction check
- Nothing in Privacy or Data Terms `2026-12-11` promises a refund always goes on cancel or that a dispute disables Cancel. Data Terms `:192-198` (emails name no one coming; a notice names at most the contact) holds for all three strings. `ONLINE_PAYMENTS_STAGE1_ADDENDUM.md` has no such promise either.
- Payments Terms §7 `:156-168` (payer wins: money stays with them; Stripe's fees) is consistent with the new words.
- Spelling: no variant word used; the clock is not touched.

## Lawyer's eye
No new gate. Advisable only: how the Payments Terms describe a refund that depends on an outside decision, with the other limits.
