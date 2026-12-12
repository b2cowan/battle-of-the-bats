# Online payments, one standard, Stage 1 Session B2: `/legal` read of the words and the three Payments Terms passages
**Last verified:** 2026-12-12
**Re-verify by:** the promote day; the next Payments Terms version
**Depends on facts:** Payments Terms, Privacy and Data Terms `2026-12-11` (frozen provisional, not yet on production; production serves `payments/2026-12-10.md`, never touched); `ONLINE_PAYMENTS_STAGE1_SESSION_B_REVIEW.md` (SHOULD 1 to 3); `BOARD_READY_STAGE5_P4_SESSION4A_REVIEW.md` item j (no family email for the dispute itself)

Not legal advice. Read against `lib/club-event-refund-words.ts` (the strings marked "Session B2"), `lib/club-event-refund-server.ts` (`emailIfOwed`, `tellWonUnrefunded`, `tellVoidRefundMade`), `lib/online-payment-landing.ts` `afterEventDispute`, `supabase/migrations/635_*` (and 584's `club_event_paid_cancel`, `club_event_put_back`, `club_event_signup_end`; 589's `club_event_refund_from_stripe`, the newest definition).

## Verdict
**No MUST.** Every new string is true of the code, passes Data Terms §12 (a notice names at most the contact; a family email names no one coming), rule j (no family email about the dispute itself) and CASL (transactional, about the family's own sign-up, s.6(6)). One SHOULD (the three Payments Terms passages, written below, plus one new sentence for the win). Two NOTEs.

## The two questions asked
**Is "it is added to your books here by itself" true?** Yes, for both, read against `club_event_refund_from_stripe` (589, newest):
- (a) A sign-up the club took off after the loss, then the dispute won. `club_event_signup_end` leaves the payment record `state = 'paid'` (only a held record becomes `ended`), and the win (635) clears `reversed_at`. The function's refusals are `state <> 'paid'`, `reversed_at` set, a live cancel / take-off / late-payment refund, a pending or by-hand withdrawal refund, or an amount above what is left. None holds, so a whole refund made in the club's own Stripe account is booked, and the family is emailed (`tellFromStripe`, "Your sign-up is off the list and your spots went back", true: it already is). `tellWonUnrefunded` is only told on the call that put the lines back, so the notice is sent once and only after `reversed_at` is clear.
- (b) A part refund for people who withdrew, voided by the loss. The voided row has `status = 'void'`, which neither the `already_refunding` test nor `club_event_refund_left` counts. A part refund up to the amount left is booked, tickets first, and "The sign-up stays on the list" (`fromStripe.part`) is true because the sign-up never ended.
- The one case where "by itself" fails: the club refunds in Stripe **before** the win lands (the record still reads taken back, so the function answers `taken_back`, unbooked, and the existing "A refund made in Stripe wasn't added to your books" notice says so). The two B2 notices go out only after the win, so their own sentence holds.

**Is each sentence true of the code?** Checked: `waitsForDispute` (the refund is the amount left, so "your refund of $X" is right after a part refund; the old "your payment of $X in full" was the defect); the put-back variants (`emailIfOwed`: `putBack = !event.cancelledAt`; the only cancel refunds that survive a put-back are those of sign-ups Cancel already ended, because `club_event_put_back` voids a not-yet-sent cancel refund of a sign-up still coming and leaves the rest, so "Your sign-up ended with the cancel" is true wherever the variant is chosen); `disputedBalance` (a won dispute sends the refund from the club's Stripe balance, same as the balance line above it); `wonTakenOffBody` (635 refunds only a sign-up in state `ended`, taken off is left to the club, and `tellWonUnrefunded` tests `taken_off` strictly after the loss); `wonWithdrawnBody` (the amount is the withdrawal refunds voided at or after the loss; never reopened, said by the code's own comment); `voidMadeBody` (`answerMade` raises it only when Stripe made a refund the answer found void).

## Strings: all approved as built
1. `email.cancelled.waitsForDispute`: approved. "will send the refund back to the card you paid with. Your card company decides when it shows." keeps the timing rule; no Stripe, no "receipt", no reason, deadline or evidence (rule j).
2. `email.cancelled.putBackSubject / putBackHeading / refundedPutBack / refusedPutBack / directPutBack`: approved. They name the club, the event, its day and an amount, never a person coming; the credit note rides the same block as the ordinary refund email (Data Terms §12 already covers it). Not a dispute email: it does not mention a dispute, so rule j holds. Optional (a product call, not a legal one): a family told "your sign-up ended" and "the event is back on" may think they are signed up again; "If you still want to come, sign up again." would pre-empt that.
3. `club.cancel.disputedBalance`: approved. Says the refund "comes out of your Stripe balance" if won, true, and promises nothing about whether it will be sent beyond what the cancel rows already say.
4. `notice.wonWithdrawnBody`, `wonTakenOffBody`: approved as built. They name no one (the title carries the contact, as every other notice does), tell the club what to do in its own Stripe account and that the refund is booked by itself.
5. `notice.voidMadeBody`, `voidMadeTitle`: approved. The put-back sentence "the sign-up is still on the list" is true (a put-back voids refunds only for sign-ups still coming).
6. **NOTE 1, `notice.wonTitle`** ("…is back after the dispute") can read as money returned to the payer. Optional clearer title, parallel to the lost one ("A dispute over a payment for X was lost"): `${name ? `${possessive(name)} payment` : 'A payment'} for ${event}: you won the dispute`. Not a legal point; `/marketing`'s call.
7. **NOTE 2, `tellVoidRefundMade` picks "taken back" or "put back" from `reversed_at`.** If the event was put back first and the payment is lost afterwards (or the loss was won again before Stripe's answer reached us), the club is told the wrong cause. Narrow and harmless to the books (nothing is booked either way), but the sentence would then be false. Fix: compare the refund's `voided_at` with `reversed_at` (taken back only when `voided_at >= reversed_at`). Route to `/plan` if the owner wants it; not a wording change.
8. **Observation, not a B2 string (unverified, route to `/plan` if it holds):** a withdrawal the club approved just before a dispute, whose refund the loss then voids, tells the club nothing at the loss (`refundVoidedByLoss` reads cancel and take-off only), and I did not check what the family's page then says. The win's notice covers the club later. Worth one look that the family is not left reading "refund on its way".

## SHOULD (the Payments Terms, edited in place, no new version, sha recomputed by the main session)
Three passages of `lib/legal-documents/payments/2026-12-11.md`, plus one new sentence for the win. `2026-12-10.md` is untouched. Nothing in Privacy or Data Terms `2026-12-11` promises that Cancel refunds everyone or that a dispute disables Cancel, so neither moves; the put-back email is a refund email and Privacy already lists refund emails. No new notice, no new version, and the promote-day connected-club rule from the Session A review is unchanged. `PAYMENTS_TERMS_SUMMARY` needs no change (a held-refund exception is not a change a club must be told of beyond the version already announced).

**1. Line 128 (sponsor bullets; "No refund while the card is disputed")**
OLD:
`- **No refund while the card is disputed.** We will not make a refund of a card payment while the business's card company is disputing it (§7).`
NEW:
`- **No refund while the card is disputed.** We will not make a refund of a card payment while the business's card company is disputing it (§7). For an event, taking that sign-up off the list, or saying yes to a request to withdraw, is not available while the dispute is open. Cancelling the event still goes ahead: that one refund waits, and goes out by itself if your organization wins the dispute (see "Refunding an event ticket" below).`

**2. Lines 136-137 ("Refunding an event ticket", the sub-bullet)**
OLD:
```
  - Taking a whole sign-up off the list, or cancelling the event, refunds everything the payer paid, the processing fee
    included.
```
NEW:
```
  - Taking a whole sign-up off the list, or cancelling the event, refunds everything the payer paid, the processing fee
    included, except for a card payment that is being disputed.
  - A card payment the payer's card company is disputing is refunded only if your organization wins the dispute.
    Cancelling the event goes ahead and that one refund waits until the dispute is decided. If your organization wins,
    we send the refund by itself. If your organization loses, the card company has already returned the money to the
    payer and no refund follows.
```

**3. Lines 169-171 (§7, "An event payment taken back"), plus one new bullet**
OLD:
```
- **An event payment taken back.** An event has no pay link, so a payment the payer's bank takes back after it cleared,
  or a card dispute your organization loses, leaves the sign-up on your list for your organization to decide what to do.
  We take the money out of your books once, less anything already refunded.
```
NEW:
```
- **An event payment taken back.** An event has no pay link, so a payment the payer's bank takes back after it cleared,
  or a card dispute your organization loses, leaves the sign-up on your list for your organization to decide what to do.
  The exception is a sign-up whose refund was waiting, for a cancelled event or because your organization had taken it
  off the list: that refund does not go out, because the payer has already been paid back, and the sign-up ends. If your
  organization cancels the event after the payment was taken back, the sign-up ends with nothing to refund. We take the
  money out of your books once, less anything already refunded.
- **A dispute your organization loses and then wins.** The payment goes back into your books. If a refund had been
  waiting for it, or the sign-up ended when the event was cancelled, we send the refund of everything left by itself,
  even if you have since put the event back on. A sign-up your organization took off the list after the loss, and a
  part refund for people who withdrew that the loss cancelled, are not refunded by itself: we tell your organization,
  which can refund it in its own Stripe account, and we record that refund.
```
Why the added bullet: without it the text still says nothing about a win, and a club reading "the sign-up ends" would not know the money can come back by itself. It describes only built behaviour (mig 635, `tellWonUnrefunded`, `club_event_refund_from_stripe`). It does not mention the rare refund Stripe made in the moment a loss voided it (the club is told, the books do not change): too small for a contract.

## Policy contradiction check
- Data Terms `2026-12-11` §12 "A notice names at most the sign-up's contact … none names anyone coming": holds for all B2 notices and emails.
- Payments Terms §7 "If the payer wins, the disputed amount stays with them" is the club's loss; the new bullet is the club's win and does not contradict it.
- Spelling: no variant word; "organization" throughout; no clock written.

## Lawyer's eye
No new gate. Advisable as before: how the Payments Terms describe a refund that depends on an outside decision, alongside the other limits.

## Re-check (2026-12-12, after /accounting's B2 review SHOULD 1-3 and /marketing's voice edits)
**Approved, no replacement text.** Read against `lib/club-event-refund-words.ts` and `tellWonUnrefunded` (`lib/club-event-refund-server.ts`, the new `made` branch) and mig 635's header.
- **`notice.wonMadeBody`:** true. It is raised only when a void cancel or take-off row carries Stripe's id (`tellVoidRefundMade` keeps it), mig 635 then reopens nothing, and the payer is paid once (the card company's reversal is undone by the win, the Stripe refund stands). It names no one beyond the title's contact, says nothing to the family, and the "ask your accountant whether a credit note is owed" clause points at a professional without stating a tax rule (that stays `/accounting`'s). "Record it as a refund" is the club's own bookkeeping instruction; accepted as `/accounting` wrote it.
- **`notice.voidMadeBody`, both branches:** true and still passes. The added clause is the same advice, club-facing only. "If the payer was paid back twice, ask them to return it" leaves the decision with the club. NOTE 2 above (the cause picked from `reversed_at`) still stands, unchanged by these edits.
- **One narrow edge, no change asked:** `made` counts any void cancel or take-off row with a Stripe id, including one a put-back voided. Only a later loss and then a win would raise the notice, and its "went out … when the dispute was lost" would then be wrong about the moment. Rare enough to leave; fix if the same code is touched (test that the row was voided at or after `reversed_at`).
- **`wonTitle` ("A dispute over a payment for X was won"), `wonTakenOffBody`, `wonWithdrawnBody`:** still pass. The title now matches the lost one and clears NOTE 1. "We add it to your books here by itself" is still true (same `club_event_refund_from_stripe` analysis as above).
- **The put-back family emails (`refundedPutBack`, `refusedPutBack`, `directPutBack`):** still pass. "Your sign-up ended when it was cancelled, so you're not on the list" is true and answers the optional note above about a family thinking it is signed up again. No dispute is mentioned (rule j), no one named.
