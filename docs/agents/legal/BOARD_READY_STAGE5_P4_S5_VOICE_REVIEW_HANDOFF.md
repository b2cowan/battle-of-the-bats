# Paid events policy round: what the voice review found, for /legal to decide

**Written:** 2026-12-05, from a `/marketing` read of the paid-events help and the four policy drafts (voice and plain language only).
**Status:** hand-off. Nothing here has been applied to a draft. The drafts are /legal's to change.
**Reads with:** `BOARD_READY_STAGE5_P4_S5_POLICY_ROUND_REVIEW.md` (the two checks of every sentence against the code).

How to read it: **A** is wording that is shorter or plainer with, as far as the reviewer can tell, the same meaning (/legal confirms
that, since only /legal may call a meaning unchanged). **B** is where the texts disagree with each other or with the product, so
nothing was reworded. Each B item cites lines for /legal to open; the reviewer's reading of them is a lead, not a finding.

## Already settled (for the record)

- **Does the receipt name the person who paid? Yes.** The receipt prints a "Paid by" row with the payer's name, and each credit note
  a "To" line (`lib/club-event-receipt-words.ts:222` and `:155`; the name is the sign-up's contact, `lib/club-event-receipt-server.ts:173`).
  The names of the people coming never reach either document (`lib/export/pdf.ts:3122`). The Privacy §5 and Data Terms §12 sentences
  are right as written. The **help** said "never names" and was wrong; fixed in the commit that follows this round.

## A. Plainer wording to approve or refuse (no fact moves, if /legal agrees)

| # | Where | Before | After | Why |
|---|---|---|---|---|
| A1 | Privacy §6 (lines 62-63) | "…and the sign-up's private link as the address to return to; we send no one's name." | "…and the sign-up's private link, so Stripe can send the payer back to it; we send no one's name." | "Address to return to" reads as an email address. The "so Stripe can…" part states the link's purpose; /legal to confirm it is exactly what the link does. |
| A2 | Privacy §9, Event sign-ups (lines 68-73) | One 90-word sentence ending "…with the names of the staff members who marked, answered, refunded or moved it; the names of the people coming and their answers are deleted on the same days as for any other sign-up." | "When a sign-up was paid for, these stay with the club's payment records for as long as the organization exists: the name and email address of the person who paid; how many spots were paid for and their prices; the payment (the amount, how and when it was paid, each refund, the receipt and its versions, and any credit note); and the names of the staff members who marked, answered, refunded or moved it. The names of the people coming and their answers are deleted on the same days as for any other sign-up." | Subject first, then the list. Same items, same retention condition. |
| A3 | Payments Terms, holds (lines 46-49) | "…the spots are held for about half an hour while the payer is on the card page, and while a bank debit clears, until it goes through or fails (the bank usually takes up to five business days). If the debit fails, the spots are released." | "…the spots are held for about half an hour while the payer is on the card page. For a bank debit, they are held while it clears, until it goes through or fails; the bank usually takes up to five business days. If the debit fails, the spots are released." | Separates the card hold from the bank-debit hold. |
| A4 | Payments Terms, Refunding an event ticket (lines 61-68) | "Your organization decides each refund of an event payment, and makes it in FieldLogicHQ (…) or in its own Stripe account; …" (one 120-word bullet) | Split without changing a word: "Your organization decides each refund of an event payment. It makes the refund in FieldLogicHQ (…) or in its own Stripe account." Then one sentence each for: where a card or bank refund goes back to; what happens when Stripe can't send it or the payer paid the club directly; a whole sign-up taken off or an event cancelled refunds everything including the processing fee; a request to withdraw some people lets the club choose whether their fee share goes back; "Either way, neither part of the processing fee comes back to your organization (§4)." | Sentence-splitting only. |
| A5 | Payments Terms, If you move an event (lines 69-73) | "…changes an event's day, start time or place after a payer has paid…" and "FieldLogicHQ does not offer a no to that request while there is money to refund." | "…day, start time or venue…" and "FieldLogicHQ does not let you say no to that request while there is money to refund." | The product and help say "venue". The second change is plainer; /legal to confirm "does not let you say no" is the same promise as "does not offer a no". |
| A6 | Payments Terms §7 (lines 85-87) | "We take the money out of your books once, net of anything already refunded." | "We take the money out of your books once, less anything already refunded." | "Net of" is accounting jargon. |

The Terms and Data Terms addenda had no edit the reviewer judged safe.

## B. For /legal to decide (nothing reworded)

1. **Privacy §5, "only" dropped (lines 35-41).** The "Replaces" line quotes the old sentence as "We email the contact again **only** when",
   and the new text begins "We email the contact again when". If "only" was a promise, it is gone. Also, the lead-in "when someone presses a
   button about their own sign-up" does not fit "the club cancelling or moving the event" or "answering a request", which are club actions.
2. **Privacy §5, credit notes (lines 47-52).** Does "each with a credit note when the club charges GST/HST" apply to every refund in the list, or to some?
3. **Seven-day reminder.** Privacy §5 (lines 56-58) limits it to "a request nobody answered after the club moved the event". The help says
   "A request nobody has answered for seven days puts one reminder in Needs attention" (`lib/help-content/org.tsx` near line 3535), which reads as any request.
   Which is right? If the policy is, the help needs narrowing (back to /docs).
4. **Who sees Needs attention.** Privacy and Data Terms say the club's owners. The help near line 3494 says "You see the request in Needs attention" with no owner limit;
   near line 3418 it does say "The owner". Make the help match whichever is true.
5. **"The sign-up's own date" / "the sign-up's date" (Privacy §9 lines 72-73, §11 line 86).** Nowhere in these addenda does it say which date this is, so a reader cannot tell when
   names go. The product's clean-up removes a sign-up 90 days after the event ends, or 30 days after a cancellation not put back (`DATA_DICTIONARY.md`, club_event_signups gotcha 2).
   Define the date in the policy, or point to that rule.
6. **Privacy §9 list is shorter than §5 and §11.** §9 leaves out the reference staff typed and the last four digits of the card or account, which §5 says the club keeps;
   Data Terms §11 includes the reference. Should §9 list them?
7. **Data Terms §11, "Everyone else's names and answers are deleted on the dates above".** Does the payer's name, kept in the payment record, count as "everyone else"? Privacy §9 says "the names of the people coming" instead.
8. **Data Terms §12, "none names a person coming".** The next sentence says the copy, receipt and credit note name the person who paid, and a payer may also be coming.
   Privacy's "never anyone else coming" is more exact. Consider matching it.
9. **Three names for one person.** Privacy and Data Terms say "the person who paid", Payments Terms "the payer", Privacy §5 "the contact"; the help says "family". Are the payer and the contact always the same person? If so, pick one term.
10. **Button names.** Privacy §5 names **Email the receipt**, but the button reads **Email the receipt to the family** (`lib/club-event-refund-words.ts:381`). Payments Terms §6 (line 56) says "beside the Pay button", but a paid
    event's sign-up button reads **Sign up and pay** (`lib/club-event-paid-words.ts:216`); the code's "Pay button" is the one in the bank-debit email, so check which one the sentence means.
11. **Number style and strength.** The help writes "5 business days" and "clears in up to 5 business days"; the policy writes "five" and "usually takes up to five". The facts are close; the strength ("usually") differs.
12. **Terms §4 (the one refund we make).** The parenthesis interrupts the sentence and "for it" is vague. Leave it unless /legal wants it recast.

## Decided by /legal, 2026-12-05 (every claim opened in the code; edits applied to the four drafts, now 0.3)

**A (all six approved, none changes a fact).** A1: the private link is Stripe's success and cancel address
(`lib/club-event-card-server.ts:127-141`), so "so Stripe can send the payer back to it" is exact. A2: approved, and it now also lists the
last four digits and the staff reference (B6). A3: approved; the code holds a card page 32 to 36 minutes ("about half an hour") and a bank
debit with no timer until Stripe says it went through or failed. A4: approved, one sentence per bullet. A5: "venue" is the product's word
(`lib/club-event-move-words.ts:18`); "does not let you say no" is **truer** than "does not offer a no", because the Say no button exists and the
server refuses it on a moved event's request while the payment stands (`club_event_withdraw_answer`, migs 592/597, ES046). A6: approved.

**B.**
1. **"Only" restored** for an event with no price (code: free-event emails are Send the link again, cancel/put back, Email me my link; a
   move, a take-off and an answer to a request email nobody on a free event). The old "none once the event has passed" is restored too (true for
   cancel/put back: `eventStillEmails`). The paid emails got their own paragraph, listed by press.
2. **Credit note: the draft over-promised.** Code (mig 597, `club_event_refund_done`): a note exists only for a taxable sign-up (club registered
   AND event marked taxable), never for the late-payment refund we make (`refund_answer` rejects it), and not for a refund Stripe couldn't send
   until the club presses Mark refunded. Mark refunded emails only when it carries a note. Sentence rewritten to say exactly that.
3. **Seven-day reminder: the policy is right, the help is wrong.** Only a request asked after a move (`kind = 'moved'`) is reminded, once, seven
   days after the later of the ask and the move (mig 592:237-256). The policy now says "a request about a moved event that nobody has answered".
   The help (`lib/help-content/org.tsx` near 3535) needs narrowing: back to /docs.
4. **Needs attention: owners only.** `eventOwnerIds` takes `role = 'owner'` (`lib/club-event-card-server.ts:209-213`); the code's own comments say
   "and whoever opens Events", which the query does not do. Policy and Data Terms are right; help near 3494 needs "owner": /docs. (Product
   decision for /plan if the owner wants staff who open Events to see them: then the policy moves, not the other way round.)
5. **The date, defined by pointing.** There is no sign-up date: the clock is the event's (90 days after its last day, or 30 days after a cancel
   not put back, `club_event_signup_sweep`, mig 581:1259-1260), and the frozen §9 already says so. The addenda now say "the same days as for any
   other sign-up" and "the days in §9".
6. **§9 now lists the last four digits and the staff reference.** True: stored on the payment and its marks, nothing deletes them. Data Terms §11
   gains the last four.
7. **"Everyone else" gone**; §11 says "the names of the people coming" (Privacy's words).
8. **Data Terms §12 reworded:** none holds an answer; none names anyone coming except the payer on the copy, receipt and credit note, who may be
   coming.
9. **One term:** the payer is always the sign-up's contact (`payerName: m.contact_name`; Stripe's typed name is never read,
   `lib/club-event-receipt-server.ts:173`). Privacy §5 says "the contact (the person who paid)" once; Payments Terms keeps "payer" (the frozen text's
   word); the help's "family" is /docs's.
10. **Buttons:** **Email the receipt to the family**. "Beside the Pay button" was wrong for an event (the form shows the refund policy above the
    "Sign up and pay" buttons, `ClubEventSignupForm.tsx:358-378`) and for a pay link the button reads "Pay now"; now "on the page where they pay,
    before they pay". The "didn't go through" email has no pay button at all.
11. **Left as written:** the policy's "usually takes up to five business days" is the safer hedge (the code itself checks a debit at seven days); the
    help may say "up to 5 business days" (copy, no promise of a limit).
12. **Left as written** (the parenthesis).

**Found while checking, not in the hand-off:** the late-payment refund email can go to the address typed on Stripe's page, not the contact's
(`lib/club-event-card-server.ts:456-465`); Privacy §5 now says so. A stale code comment says holds last "35 minutes" (`club-event-signup-server.ts:269`)
against 36 in the database and "30 minutes" in the words; harmless, for /plan.

**Still before freezing:** the carried list in each draft (clean production run of the clean-up, `/accounting` on the fee's tax, a third read at the
switch commit). Nothing here changes a version constant or a frozen file.

## Open on the help side (not /legal's)

- **Tax inside the processing fee.** The help says tax "is worked inside the fee on a taxable sign-up". A plainer line was held until the code is checked for how tax is applied; Payments Terms §4 has the policy's wording.
