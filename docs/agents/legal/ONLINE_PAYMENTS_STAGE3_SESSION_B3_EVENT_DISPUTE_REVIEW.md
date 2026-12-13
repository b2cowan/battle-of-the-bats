# Online payments, one standard — Stage 3 Session B3: "Copy the facts" for a club event (review BEFORE the build)
**Last verified:** 2026-12-13
**Re-verify by:** the event dispute block is built (check the shipped text against the rules below), or a change to Data Terms §12
**Depends on facts:** `LEGAL_FACTS.md` (sole proprietor, Ontario; Stripe on the subprocessor list and in Privacy §6; no lawyer gate, owner rulings 2026-10-31 and 2026-11-04)

Research and recommendation, not legal advice.

## Question(s) this answers
What may the "Copy the facts" text contain for a disputed club event payment (plan Ask 1, ruled 2026-12-12)? (1) The
contact's name and email to Stripe; (2) the people coming; (3) the cancel-or-move line beside the refund words; (4) anything
else. Also: does the session email a family?

## Finding
**Who is disclosing to whom.** The text is not sent by FieldLogicHQ. A club staff member presses Copy and pastes it into the
club's own Stripe account to defend the club's own charge. The club is the organization disclosing, to its own payment
processor, for a purpose tied to the payment (PIPEDA Principle 4.5: use and disclosure for the purpose collected, which
includes collecting and defending the payment). FieldLogicHQ, as the club's service provider, gives its staff a reading of
records they can already open. This is the same position as the tournament and house league buttons (12d copy §1.3).

**Who gets it.** On events: whoever opens Events (`canRefundEventOnline` = `opensEvents`), plus the owner. Data Terms §12
(`lib/legal-documents/data-terms/2026-12-11.md:191`) already lets those people read "the names, the contact's name and
email address". So the text gives no reader anything new.

**What §12 covers.** It governs emails, notices and public pages ("none [of the emails] names anyone coming…"; "a notice
names at most the sign-up's contact"). A clipboard text is neither, so §12 is not breached either way. Its spirit, and
PIPEDA Principle 4.4 (limit to what the purpose needs), still point the same way on the people coming.

**What the event page showed.** `components/public/ClubEventSignupForm.tsx:313`–`:361`: the check step shows the club's
refund policy open, then its fixed cancel-or-move line (`fixedRefundLine`), then the acceptance sentence, all above the pay
buttons. The press re-checks the words (`refund_changed`). Both are kept on the record (`club_event_payments.refund_policy`,
`refund_fixed_line`, mig 580). "Shown before payment" is therefore true of an event, provided the text quotes the record's
words.

## Answers
1. **The contact's name and email: fine**, as on the other paths. One accuracy point (SHOULD 1): the contact signed up, but
   is not proven to be the cardholder.
2. **The people coming: leave the names out. The count is fine.** A bank deciding a dispute needs what was bought, not who
   the children are. The 12d copy already flagged the child's name in the house league text as something "the build may
   drop". For a new path, start without it. A count taken from the payment record ("for 3 people", or "2 adults, 1 child"
   when the price was per adult and child) explains the amount and names no one.
3. **Yes: quote `refund_fixed_line` with the policy**, right after it, when the record kept one. The family read them
   together (M4), and a bank weighing "the club cancelled and didn't refund" needs the cancel-or-move promise most of all.
   If the record kept none (held before mig 580), quote the policy alone. Never build the line fresh, because that would be
   words the payer may not have seen (M3's rule).
4. **No family email.** The session adds no send: the block is a read, Copy writes to the clipboard, and the owner's dispute
   email is unchanged. The guard test should hold "no send in the new code".

## MUST
1. **Quote the record's own words, never today's.** Use `club_event_payments.refund_policy` (and `refund_fixed_line`) from
   the event record. Never use the event's or club's current policy, and never `online_payments.refund_policy` unless it is
   the same kept text. A line whose fact is missing drops (§1.3's rule). Nothing is guessed.
2. **A refund the screen knows about must not be left out.** Event refunds live in `club_event_refunds`. They set
   `online_payments.status` (mig 584:251) but write no `online_payment_refunds` row, which is the only table the shared read
   asks. Read the event's refunds from its own table, or the block's "This payment was refunded on {day}. Tell Stripe that
   in your answer." never shows on an event. A club would then answer the bank as if nothing went back. The same holds for
   the facts text (SHOULD 2).
3. **No word "receipt" for an event** (Stage 1 Session A rule, row 6): it has a sign-up reference. The receipt line becomes
   the family's copy: "emailed to {contact email} on {day}", from `copy_emailed_at`, and only when stamped.
4. **No name of anyone coming** in the text (answer 2).

## SHOULD
1. **Say "signed up by", not "paid by", for the contact.** The tournament and house league texts say "Paid by {name}
   ({payer email})", using Stripe's payer email. For an event, the facts on hand are who signed up and the address the copy
   went to. One line, "Signed up {day} by {contact name} ({contact email})", is true. "Paid by" asserts who held the card,
   and that is not known. The other two paths' wording is a parked, lower-risk version of the same point: note it for a
   later pass, and do not change it in this session.
2. **List what already went back**, one line per succeeded refund on the record (a withdrawal, a part refund, a whole refund):
   "{amount} refunded on {day}." These are facts on hand, and they bear directly on a "refund never arrived" reason.
3. **The event and its day as bought**: `event_name`, `event_starts_on` (as at sign-up) and the club. If the event was later
   cancelled or moved, the text need not narrate it; the refund lines carry what money went back.

## What the product does today
Not built. Checked: `lib/online-dispute-read.ts` handles `tournament_team` and `league_signup` only; an event payment would
fall into the house league branch (wrong). `lib/online-payment-landing.ts` `eventDisputeFacts` / `afterEventDispute` email
the owner in event words, with no name of anyone coming, and the link opens the sign-up (`eventNoticeHref`, `?signup=`).
The words go to `/marketing`.

## Recommendation
Build to the MUSTs and SHOULDs above. No policy change is needed: Privacy §6 names Stripe, Data Terms §5 and §12 hold, and
nothing new is emailed. CASL does not apply (no message is sent).

## Sources
- PIPEDA, Schedule 1, Principles 4.4 and 4.5 — https://laws-lois.justice.gc.ca/eng/acts/P-8.6/page-11.html — accessed 2026-12-13 (unchanged since `PIPEDA` topic file)
- Product texts: `lib/legal-documents/data-terms/2026-12-11.md` §5 and §12; `docs/projects/active/CLUB_TIER_STAGE12D_COPY.md` §1.3

## Lawyer's eye needed?
No. It is a staff tool reading records the staff already see, and the text is pasted by the club to its own processor.
Worth one line on a later privacy pass: whether the house league text should also drop the child's name (12d §1.3 left it
open).
