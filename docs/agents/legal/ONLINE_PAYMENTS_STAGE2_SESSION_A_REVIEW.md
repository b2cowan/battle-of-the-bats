# Online payments, one standard, Stage 2 Session A: A8 on every payer surface, W5 in the Payments Terms, and the Session C SHOULD 1 bullet
**Last verified:** 2026-12-12
**Re-verify by:** the promote day; the next Payments Terms version
**Depends on facts:** Payments Terms `2026-12-11` (frozen provisional, unserved; production serves `2026-12-10`, never touched); `ONLINE_PAYMENTS_STAGE1_SESSION_C_REVIEW.md` SHOULD 1; owner rulings 2026-12-12 A8 and W5

Not legal advice. Read against `lib/online-payment-words.ts`, `lib/league-pay-words.ts`, `lib/club-sponsorship-deal-words.ts` and `lib/stripe-connect.ts` as they stand today. No code file was edited; Session B does that.

## (a) Verdict on A8 for payer emails and pages
"Your card company decides when it shows." is **fine** on every payer email and page. It makes no promise, so it cannot be wrong; the card network's time is not ours to state, and the old "5 to 10 business days" was an estimate we presented as a range. A bank account keeps "about 3 business days" (Stripe's own figure); the bank clause may add "and your bank decides when it shows" as Session C NOTE 5 asked.

Sites still carrying "5 to 10 business days" (Session B's list):
| Site | Who reads it | Verdict |
|---|---|---|
| `online-payment-words.ts:294` (`arrives`, shared refund block, tournament and house league emails) | payer | change to A8; bank branch stays "about 3 business days" |
| `online-payment-words.ts:377` (`refundAmount`, tournament team email) | payer | change to A8 |
| `league-pay-words.ts:62` (`refundEmail.amount`, house league family email) | payer | change to A8 |
| `online-payment-words.ts:1072` (`goesToCard`) | **staff** (club refund window) | flag to `/marketing`; same rule |
| `club-sponsorship-deal-words.ts:725` (`refundTarget`) | **staff** (deal refund window) | flag to `/marketing` |
| `club-sponsorship-deal-words.ts:748` (`doneBody`, marked DRAFT) | **staff** (window the club closes) | flag to `/marketing` |
| `club-sponsorship-deal-words.ts:755` (`reachedSub`) | **staff** (payment window) | flag to `/marketing` |

Already A8: `UNRECORDED_WORDS.opening` (`online-payment-words.ts:1018-1019`, card and bank branches). `online-payment-words.ts:1073` (`goesToBank`) reads "arrives in about 3 business days" without the bank-decides clause; same NOTE 5, a `/marketing` string. Other "5 business days" lines (`:819`, `:968`, `:1142`, `:1543`) are bank-debit clearing times at sign-up, not refund timing; out of A8's scope.

## (b) W5: the sponsor-refund sentence in the unserved Payments Terms `2026-12-11` §6
The sentence is card-only, so no bank timing to keep. It is the only refund-timing claim in the file (grep of "days", "weeks", "arrive", "appear": the other hits are the 5-day bank-debit clearing at line 48 and 30-day notice periods).
- OLD: `- **How long it takes.** A refund goes back to the card the business paid with. It can take 5 to 10 business days to appear, depending on the card company; we cannot say exactly when.`
- NEW: `- **How long it takes.** A refund goes back to the card the business paid with. Its card company decides when it shows; we cannot say exactly when.`

("Its", not "Your": the reader is the club and the card is the business's.) **O-S7 is closed**: the sweep of the product's flat "5 to 10 business days" lines is now rule A8 (owner 2026-12-12) and the Terms agree.

## (c) SHOULD 1 from the Session C review, ruled as recommended
Behaviour verified before writing: the refund door always includes the payer's processing fee when a payment could not be recorded (`registrations/online-payments/route.ts:187-192`, `feeIncluded: notRecorded || ...`); FieldLogicHQ's application fee is never refunded and Stripe keeps its own (`lib/stripe-connect.ts:243-249`, no `refund_application_fee`), so the whole fee comes out of the club's balance. The payer line says the club will refund it (`online-payment-words.ts:874-875`). That matches the bullet.

Inserted in §6 directly after "A payment for spots that are no longer held":
```
- **A team payment we can't record.** If a card or bank payment for a tournament team arrives and we can't put it on the
  team's record, for example because the team was removed from the tournament after the payment page opened, the money
  stays in your organization's Stripe balance and we tell your owners and the people who can refund it. Your organization
  refunds it, from the team's record in FieldLogicHQ or in Stripe; we do not refund it for you. The payer is told on the
  payment page that your organization will refund it. The refund includes the processing fee the payer paid, and neither
  part of that fee comes back to your organization (§4).
```
**One narrowing from the Session C text:** I dropped "or a house league registration". House league's unrecorded state says only "A payment for this sign-up is being checked by {club}" (`league-pay-words.ts:44`); it never tells the payer the club will refund it, so "the payer is told ... your organization will refund it" would be false for it, and I did not verify a league refund door. If house league gets the same door and line, widen the bullet then (a minor edit in place before promote).

No change to `PAYMENTS_TERMS_SUMMARY`, Privacy or Data Terms. Edited in place, no new version; the main session recomputes the sha256. `2026-12-10.md` and `2026-11-28.md` untouched. The file's other uncommitted edit (§10, "including a bank's question about a payment") was left as it was.

## Part 2 — payer sentences (the `/marketing` Stage 2 kept words, read against the code)
Not legal advice. Read: `marketing-stage2.md` (scratchpad), `lib/email-club-identity.ts:240-262`, `lib/club-email-context.ts:153-176`, `lib/club-event-refund-words.ts`, `lib/club-event-refund-server.ts`, `lib/club-event-paid-words.ts:294-304`, `lib/online-payment-words.ts`, `lib/league-pay-words.ts`, `lib/team-pay-view.ts`, `lib/sponsor-deal-view.ts`. No CASL change anywhere (every email is the shipped transactional one; none gains promotion). No Terms or summary change.

**Verdict: no MUST. Three SHOULD, three OK, two NOTE.**

### D8 — "returned … after it cleared" — OK, with one SHOULD
- **T/H `reversedBody` (`:1157`), `receiptReversedLine` (`:1160`), `reversedLead` (`:1562`): OK.** True (the debit cleared, then the bank sent it back); keeps the two bank events apart ("didn't go through" = never cleared, "returned after it cleared" = it had cleared). "Reversed" was the retired word; none of the new lines promises a refund or a timing. The money-going-back reading is correct: a returned debit goes back to the payer's account.
- **E payer email (bank only; the lost card dispute emails no family) and the bank branch of the E page: OK.** The proposed subject "Your bank returned your payment: {event}" is distinct from the never-cleared subject ("Your bank payment didn’t go through: {event}", `club-event-paid-words.ts:300`), so the two emails cannot be mistaken in an inbox.
- **SHOULD (E page, card branch): title.** Marketing's `mine.takenBackTitle` for a card is "Taken back by the bank", under a body that says "Your card company took back …". The payer's card is not at "the bank". OLD (proposed) `'Taken back by the bank'` → NEW (payer page, card) `'Taken back by your card company'`. Staff pill keeps "Taken back by the bank".

### D12 payer sites — OK
`REFUND_BLOCK_WORDS.arrives` card branch, `refundAmount`, H `refundEmail.amount` all take "Your card company decides when it shows." (A8, confirmed in Part 1). The bank branch keeps "about 3 business days". `refundAmount` and H `refundEmail.amount` have no reader; deleting them is fine.

### D13 — the questions line
- **Disagreement 1: marketing is right, verified.** `familyReplyPlan` returns `replyTo: null` with the line "Replies to this email won't reach anyone. To get in touch, contact {club} directly." whenever the club has no usable contact (`email-club-identity.ts:250-257`); `MailFace.contact` is that same Reply-To (`club-email-context.ts:153-176`). So "Questions? Reply to this email." is a false instruction in that state. **OK:** T/H/P1 no-contact form `Questions? Contact {club}.`; with a contact `Questions? Write to {contact}.`. P1 reads "Acme will refund it. Questions? Contact Acme." Acceptable.
- **SHOULD: change events' no-contact forms the same way, in Stage 2.** The false instruction is already live: `sendEventMail` prints `face.replyLine` (`club-event-card-server.ts:245`) beside `questionsLine(null)`, and `club-event-signup-server.ts:971` passes `face.replyTo` (null in exactly that state). Replacement (both need the club name added as a parameter; every caller already has `org.name`):
  - `questionsLine(contact, club)`: no-contact `'Questions? Reply to this email.'` → `` `Questions? Contact ${club}.` ``
  - `askLine(contact, club)`: no-contact `'reply to this email'` → `` `contact ${club}` `` (reads "…or you want to sort it out, contact {club}.")
  - `questionsOnPage` (empty with no contact) can stay as is; silence on a page is not false.
  Not a MUST: before the fix the payer's reply still reaches the platform's sending address, nobody is misled about money, and no right is limited.
- **OK:** the page rows (`endedQuestions`, `finishedQuestions`, `PAY_WORDS.questions` label "Questions? Write to"), `online-payment-receipt.ts:399` staying `null` with no contact (the footer already carries the reply line), and the new T pay-page no-contact line `Questions? Contact {organizer}.` (a line where there was silence; nothing it says is untrue).
- **NOTE:** when the contact is missing the payer is told to "contact {club}" with no way given. That is the club's setup gap, not a wording gap; the existing events footer already says the same.

### D14 — dead links — SHOULD (accuracy), otherwise OK
All three are fine for liability (no promise). One accuracy point: the T and H `linkInvalid` fire for a link we never issued or one pointed at the wrong club (`team-pay-view.ts:180-185`, `/api/pay/*` 404s), and sponsorship `notFound` is "a forged or mangled token" (`:619` comment). "This link **no longer** works" says it once did; the shipped "doesn’t work" is true in every case, and a replaced or ended link already has its own lines (`replaced`, `ended`). If D14 is only wording, **SHOULD keep "doesn’t work"**: T `'This payment link doesn’t work. Ask the organizer to email you a new one.'` (already shipped, no change), H and sponsorship likewise. If the owner ruled "no longer works" as the one phrase, it is harmless; I'd not hold it.

### D15 — drop "by card" from payer lines — OK, recommended yes
"Pay online" is never false where any online method is offered; "by card" is an understatement beside a bank-debit button (bank debit is `acss_debit`, `stripe-connect.ts:164`). The fee is still shown before paying (`mail.feeShown`, unchanged), so dropping the word hides nothing. Replacements as marketing wrote them: `email.ts:370` "…we’ll email you a link to pay online." (and `:406`, `RegisterContent.tsx:231-232`), `:576` and `league-pay-words.ts:88-89` "Pay online, or pay another way below." / "Pay online.". **NOTE:** `online-payment-words.ts:414` and `:573` are the Payouts setup tiles ("Let teams pay online by card"), read by club staff, not payers, so they need no `/legal` pass.

### Summary of asks
1. SHOULD: events `questionsLine` / `askLine` no-contact form (replacement above).
2. SHOULD: E page card title `'Taken back by your card company'`.
3. SHOULD: keep "doesn’t work" in D14 unless "no longer works" is already ruled.
