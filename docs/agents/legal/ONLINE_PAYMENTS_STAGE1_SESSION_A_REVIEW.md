# Online payments, one standard, Stage 1 Session A: `/legal` read of the built work

**Last verified:** 2026-12-11
**Re-verify by:** the promote day (rename + the connected-club count); the next Privacy / Data Terms / Payments Terms version
**Depends on facts:** `LEGAL_FACTS.md` (sole proprietor, Ontario; no lawyer gate, owner rulings 2026-10-31 and 2026-11-04)
**Read:** the working tree, uncommitted, 2026-12-11. Draft read against: `drafts/ONLINE_PAYMENTS_STAGE1_ADDENDUM.md` 0.2. Not legal advice.

## Verdict

**No MUST. Four SHOULDs. The frozen texts say what the code does**, with one place where an email does more than the Data Terms
say (SHOULD 1). The release-day count has two gaps worth closing (SHOULD 3, 4). Owner decision on the folded-in §10 sentence below.

## Findings

| # | Check | Result |
|---|---|---|
| 1 | `payments/2026-12-10.md` equals production | **Clear.** sha256 of `git show origin/master:lib/legal-documents/payments/2026-12-10.md` and of the working file are both `802dc4f1835cba303de341d53b2c621914a621d533fb946747d03342b26fc3fc`, which is the sha the registry now holds for 2026-12-10. `git diff HEAD` on that file is exactly Stage 0's three M1 edits being undone. |
| 2 | Terms `2026-12-11` | **Clear.** `git diff --no-index` against 2026-12-10 is empty; the registry reuses sha `ee7fef25…`. A carrier, as intended. |
| 3 | Privacy withdraw sentence ("the club's staff who open Events and its owners are told in their Needs attention, naming only the contact") | **Clear.** `askToWithdraw` (`lib/club-event-refund-server.ts`) and the seven-day `remindMovedRequests` (`lib/club-event-move-server.ts`) both read `eventMoneyPeople`, the events group with owners; `event_withdraw_request` is an `act` (pinned) kind; both bodies name the contact only. The reminder used to say "owners and those who open Events" while reading owners only; now true. |
| 4 | Data Terms §12 notices sentence | **Clear on recipients, SHOULD 1 on the email.** Payment, refund and withdraw notices: `moneyNoticePeople(org,'event')` = owners plus `opensEvents` (the people the club allows to open Events), which is the sentence's own phrase. Dispute: the answerer copy goes to every owner (`disputeAnswerer.ids`, `canConnectPayouts` = owner), the desk copy to the events group less the answerers, a lost dispute to answerers plus the group (so "owners as well" is true, if now redundant). "One of whom is also emailed and reminded": only `disputeAnswerer().email` (the connecting owner, else the first) is emailed, in `sendDisputeOpenedEmail` and `sendDisputeReminders`. The reminder runs 3 days out, only while unanswered, once. The 0.2 change ("one of whom") is right. |
| 5 | Payments Terms §4 and §6 | **Clear.** `refundToCard` passes no `refund_application_fee` (the Stage 0 S0-6 code), so "neither part of that fee comes back" is what happens. The late refund waits while `onlinePaymentsOn()` is false (and while a dispute is open, which the bullet does not claim; an omission, not a false statement); the daily sweep sends it later, so "is sent once they are back on" is true, to within a day. Payer emailed and the group told only once Stripe accepts it (`tellPayerOnce`, `tellOwnersOnce`); a refusal is pinned to the same group. The "failed bank debit" exception in §4 and §7 is unchanged and still true. |
| 6 | New staff notices (event path) | **Clear under the ticket rules.** Payment received: title the event, body the amount and card or bank, no name. Returned debit: title names the contact only, body has amount, day, the bank's reason, no account digits (the tournament notice shows the last four; this one does not). Refund not reached: pinned `card_refund_failed`, its resolver reads `clubEventRefundId`. Dispute copies: `DISPUTE_WORDS.item` with no payer. No word "receipt" in any event notice or email (the event email uses "reference"); "Stripe" appears only in staff text. No family email was added or changed. |
| 7 | CASL | **Clear.** The new emails go to a club owner about the club's own account and a dispute they must answer, with no promotion: not a commercial electronic message, so s.6 consent and unsubscribe do not apply (s.6(6) would exempt it anyway). The quiet "Payment received" email goes only to whoever turned that notice's email on. |
| 8 | B16 (coach's bell and "Payment Recorded" email on an online payment that completes the fee) | **Clear.** Goes to the team's registered contact, an existing transactional email behind the organizer's own `payment` email setting (`coachEmailBlock`), not marketing. The receipt is claimed first (`sendOnlineReceiptOnce` runs before `announceOnlineTeamPaid`), so `receipt_emailed_at` is set when the skip is decided and the same address is never emailed twice; if the receipt failed and was un-claimed, the contact gets only the recorded notice. No new data, no new recipient class. No second host bell (`if (online) return`). |

## SHOULD

1. **An email names the contact; the Data Terms say no email does.** `lib/online-payment-words.ts:1454` and `:1456` put "(`Ana's` sign-up, reference …)"
   into the dispute-opened email, and the Data Terms §12 say "none [of the emails] names anyone coming, except … the copy of what was paid, the receipt
   and each credit note", and "a notice names at most the sign-up's contact, and that name stays with the notice" (an email sits in an
   inbox the club cannot clear). The contact may be one of the people coming. Cheapest fix, no policy change: drop the name from both
   lead lines, `(${contact ? \`${possessive(contact)} sign-up, \` : ''}reference ${ref}, ${day})` becomes `(sign-up reference ${ref}, ${day})`;
   the button already opens the sign-up. (The alternative is a Data Terms exception; not worth a re-hash.)
2. **"The family was emailed" is said without checking.** `lib/online-payment-landing.ts:433` passes `!!rec.contact_email` as `emailed`, but
   `sendEventDebitFailed` (`lib/club-event-card-server.ts:413`) swallows a failure and the email may not have gone. A notice that says an
   email went when it did not sends the club's staff away from a family nobody told (the refund path took care over exactly this:
   "was emailed only when it was"). `sendEventMail` already returns a boolean: have `sendEventDebitFailed` return it and pass
   `emailed` = that result when this call sent it, else the old `!!rec.contact_email` for a redelivery.
3. **`PAYMENTS_TERMS_SUMMARY` omits §4** (`lib/online-payment-words.ts:86`). §4's exception also changed, and the fee change is the
   one that raises what a club pays. Replace "Section 6 now says" with "Sections 4 and 6 now say".
4. **Release-day count (addendum "Before this can be published" item 4).** The SQL runs: `org_payment_accounts` has `livemode`,
   `disconnected_at` and `terms_version` in `schema-dump-columns-prod.json` (confirmed 2026-12-11). Two additions. (a) Run the second
   count with `and livemode` too, so both counts mean the same clubs; and report a connected test-mode club separately (no money moves,
   but the text binds it if it goes live). (b) **`EVENT_TICKETS_TERMS_VERSION` now equals 2026-12-11** (`lib/club-event-card.ts`), so a
   connected club that agreed to 2026-12-10 is refused card-priced event sign-ups until an owner agrees again: a count above zero is
   not only a §13 email question, it switches off a feature that club was using. That belongs in the "stop and ask the owner" case.

## Minor or significant (item 4's classification and instruction): clear

- Privacy and Data Terms **minor**: the widened recipients are staff who already read the sign-ups and payment information (Data
  Terms §12), and the dispute email goes to an owner. No new use, kind of data or company; `oldestAccepted` 2026-11-22 stays; no email.
- Payments Terms **significant for one change** (our fee kept on the late event refund raises what a club pays, §13). Every new
  Payments Terms version asks every connected club to agree again and emails its owners, minor or not (product rule). **Count 0:** publish,
  no email (nobody is bound by the text it replaces). **Count above 0:** stop and ask the owner; §13's 30 days first. The instruction
  as written is right; SHOULD 4 completes it.
- Order: Stage 0's code (`039ee4f5a`) must not reach production before this version; one promote carries both (registry comment says so).

## Owner decision for the main session: fold in the §10 sentence now?

LEGAL_INDEX's open item: the next Payments Terms version's §10 should name "an open dispute (including a bank's question about a payment)"
(`/legal` 2026-11-26, left out of 0.4 because 0.4 said no §10 change).

**Recommend: yes, fold it in.** (1) This is the next Payments Terms version and it already asks every club to agree again, so the sentence
costs no extra re-agreement; leaving it waits for the next one. (2) It is true today: `readOutstanding` (`lib/online-payment-endings.ts:129`)
counts `warning_*` statuses as `openInquiries`, and `moneyInFlight` / `inFlightRefusal` refuse deletion for them ("This club can't be deleted
yet: …"). (3) The text currently says "an open dispute", which a club may read as excluding a bank's question, so the product is stricter than its
promise: the safe direction, but a clarification worth making. (4) Minor in effect (it narrows nothing; it describes a wait that exists).

Exact §10 replacement (last bullet, `payments/2026-12-11.md` line 209):

> - **Deleting your organization.** We will not delete an organization while money is still in motion: an open dispute
>   (including a bank's question about a payment), or a bank debit still clearing.

It changes the file's sha256: recompute it in `PAYMENTS_TERMS_VERSIONS` (allowed: 2026-12-11 is not served). The open item's other
three points (§4, §9, §11, in `PUBLISHED_CLUB_RELEASE_DOCUMENTS_NOTES.md`) were not re-read here. Owner call; record it as ruled either way.

## Lawyer's eye

No new exposure beyond the addendum's: §13 and whether "increases what it pays" reaches a fee kept on a refund FieldLogicHQ makes itself.
Advisable, no gate.
