# Online payments, one standard, Stage 3 Session B: the terms notice when event sign-ups are closed (U4), the events staff line, and the refund-policy line (U5)
**Last verified:** 2026-12-12
**Re-verify by:** the promote day; the next Payments Terms version; any change to `eventTermsAgreed` or `EVENT_TICKETS_TERMS_VERSION`
**Depends on facts:** Payments Terms `2026-12-11` (frozen provisional, unserved; production serves `2026-12-10`); `lib/club-event-card.ts:21-30`, `lib/club-event-card-server.ts:64-80`; owner ruling 2026-12-12 (Stage 3 drawing, all five asks as recommended)

Not legal advice. Read against the code as it stands today; no code file was edited. Nothing here needs a Terms, Privacy or Data Terms version. One optional in-place edit to the unserved Payments Terms is recommended (SHOULD 1).

## What the code does (checked)
- A connected club whose agreed version fails `eventTermsAgreed()` has every card-priced event sign-up closed (`readEventCardClub`, `club-event-card-server.ts:78`, `why: 'terms'`). `paused` is checked first (`:77`), so the terms case only shows while the club is taking payments. A connected club never falls back to "Hold my spots" (`club-event-money-server.ts:114`, `readPublicPaidTerms` returns null).
- `eventTermsAgreed` returns **true** on the local dev server (`eventsOpenOnThisServer`, `club-event-card.ts:25`). So "sign-ups are closed" is false on that server, whatever the stored version says.
- Nothing else is gated by the event version. Tournament team fees, house league and sponsor payments follow `takesPayments` alone. What a stale club cannot do is set up payouts again, reconnect, or change who pays the fee (`app/api/admin/payouts/route.ts:198, 246, 326`).
- The daily terms notice (`sendTermsNotices`) goes to the owners only (`owners()`, `orgOwnerUserIds/Emails`), once at the day a club is found behind, once 14 days later. It is a notice of a change to the terms of an account the owner already holds, with no promotion in it: not a commercial message under CASL.

## L1 — U4: the terms notice, item, email and reminder
**When the variant applies:** the club's plan carries the Events module (`planCarriesModule(plan, 'module_events')`, which already asks `eventsOpen()`) **and** `!eventTermsAgreed(terms_version)`. Use the same function `readEventCardClub` uses, never a copy of its comparison: on the local dev server it returns true, and the words would then say sign-ups are closed when they are open. A Payments Terms version later than the event version does not trigger the variant on its own (a club on `2026-12-11` stays open). A club with no priced event gets the variant too; the sentence is a true state of the club, not a claim that it has one.

**Today's words stay for Tournament Plus** and for any League or Club whose events are not open or whose version covers them. Checked: for them "online payments stay on" is true (tournament team fees, house league and sponsors do not read the terms version).

Final strings (variant, `{...}` as in the existing functions):
- **L1-notice** `noticeBody`: `The payments terms changed on {date}. Other online payments stay on, but priced event sign-ups are closed until you agree. Agree to the new terms before you set up payouts again or change who pays the fee.`
- **L1-item** `itemBody`: `FieldLogicHQ’s payments terms changed on {date}. Priced event sign-ups are closed until you agree. Other online payments stay on.`
- **L1-lead** `emailLead`: `FieldLogicHQ’s payments terms changed on {date}. Until you agree, priced event sign-ups for {club} are closed. Other online payments for {club} stay on.`
- **L1-body** `emailBody`: `Please read and agree to open priced event sign-ups. You’ll also need the new terms to set up payouts again, to reconnect, or to change who pays the processing fee.`
- **L1-remind** `reminderLead`: `You haven’t agreed to the new payments terms yet. Priced event sign-ups for {club} are still closed. Other online payments for {club} are still on.`

Why these differ from the draft: (1) "stay closed" says they were open. A club that agreed to `2026-12-10` had them open and lost them; a club on `2026-11-28` never had them. "Are closed" is true for both. (2) "Online payments stay on, but event sign-ups are closed" reads against itself, because an event ticket is an online payment; "Other online payments" removes that. (3) The variant item drops "while you read them": closure is immediate, not something reading delays. (4) The reminder's "still closed" is true at 14 days only because the variant is re-decided when the reminder is built; build it that way (it is, since `termsEmail` takes the flag per call, but the flag must be re-read, not stored with the notice).

## L2 — the staff line on the Events list
Shown to anyone who opens Events and is not an owner, only while `readEventCardClub` answers `why: 'terms'` (so never while paused: the paused line wins, as in the code).

Final string:
- **L2** chip `Needs attention` + `Priced event sign-ups are closed until the owner agrees to the new payments terms in Settings › Payouts.`

Name where. The sibling treasurer line already does ("The owner fixes it in Settings › Payouts."), the staff reader can then tell the owner exactly where, and it matches `PayoutsStatusLine`'s `needsOwnerHint`. Events exist on League and Club only, so the path is always `Settings › Payouts`. It names no person and no amount.

## L3 — U5: one line on the refund policy
Checked against what the code does without a person choosing each refund:
- **Late event payment** (`refundLatePayment`, `club-event-card-server.ts:460`): we make the refund in full, for the club, whatever the policy says. Payments Terms §6 "A payment for spots that are no longer held".
- **A cancelled event** refunds everything paid (Terms §6, "Refunding an event ticket"); the payer is told so on the page and in the hold email (`fixedRefundLine`, `club-event-paid-words.ts:27`: "If {club} cancels or moves this event, it refunds what you paid.").
- **A payer who withdraws after the club moves an event**: "FieldLogicHQ does not let you say no to that request while there is money to refund" (§6).
- **A refund waiting on a dispute** is sent by itself if the club wins (§7).
- **House league "Correct the price"** records a refund but moves no money by itself; the club chooses whether it goes back to the card (help `house-league.tsx:2223`). The club decides. Tournaments (team removed, unrecorded payment) and sponsorships: the club decides each refund (§6).
- The Payments Terms' own opening bullet is "Your organization decides refunds ... with one exception for event tickets (below)." The unqualified line must carry the same exception on any surface a club with events reads.

Final strings:
- **L3** (Tournament Plus policy box on the Payouts card; also the League or Club card and window when events are not open): `FieldLogicHQ shows your policy to payers. It doesn’t apply it: you decide each refund.`
- **L3-events** (Settings "Refund policy" card and the "Before you set up payouts" Refunds section, when the plan carries Events and events are open): `FieldLogicHQ shows your policy to payers. It doesn’t apply it: you decide each refund, except for events. A cancelled event, a payer who withdraws after you move an event, and a payment that arrives after its spots are gone are refunded whatever your policy says.`

The line says only what the product does. It must not read as "the policy is optional": Terms §8 keeps the club responsible for "refunding under your refund policy and the law". Do not soften to "your policy is a guide".

**U5 routing, owner only for the refund-policy pause.** Checked: Payments Terms §6 says "Your owners write your refund policy" (it promises the owners nothing about a notice); no sentence in the Payments Terms, Privacy, Data Terms or Terms promises the treasurer a refund-policy notice or any Needs-attention item (the only treasurer mentions are role lists and the account-reset email). `payoutsPeople` (`online-payment-landing.ts:79`) keeps the treasurer for "Stripe needs something". Nothing legal depends on the change. Build note, not legal: the pause item and the Stripe item share `eventType 'payouts_need_attention'` and `subjectKey stripeAccountId`, so check the one-open-copy rule does not hide the later Stripe item from the treasurer.

## Findings
- **MUST 1 (L3):** the unqualified "you decide each refund" is false for events (late payment, cancelled event, withdraw after a move). Use L3-events wherever a club with Events reads the line; L3 only where events are not open.
- **MUST 2 (L1):** decide the variant with `eventTermsAgreed()` (and the Events module), never a new comparison. On the local dev server that function is true; a copy would print "closed" over open sign-ups.
- **SHOULD 1 (Terms):** Payments Terms §13 (`2026-12-11.md:255-258`, same text in `2026-12-10`) says "Online payments stay on in the meantime", with no event exception. The product now says plainly the opposite for events. Stage 0 read it as a Low (the price box tells the club). The file is unserved, so an in-place edit is free before the promote (recompute its sha256; the Privacy and Data Terms are untouched). Suggested: add after "pays the processing fee": `The one exception is a paid event sign-up, which stays closed until your organization has agreed to the version of these Payments Terms that names event tickets.` Owner's call; not a gate.
- **SHOULD 2 (L1):** use "are closed", not "stay closed" (a club on `2026-12-10` had them open).
- **SHOULD 3 (L2):** name where ("in Settings › Payouts"), as the sibling line does.
- **NOTE 1:** closing affects new sign-ups only. Sign-ups already paid and refunds keep working; staff may fear otherwise. The line does not say so and need not.
- **NOTE 2:** "the owner" in L2 is singular, as in the existing treasurer line; a club can have several owners. Harmless.
- **NOTE 3:** a card dispute makes any "refunded" wait (§6, §7). L3-events says "refunded", not "refunded at once"; fine.
- **NOTE 4:** no Terms, Privacy or Data Terms change is needed for L1, L2, L3 or the owner-only routing; SHOULD 1 is optional and in an unserved file only. No CASL change (a notice to the account's owners about a change to their terms; no promotion). No new data collected.

## For a lawyer's eye
- Payments Terms §13 "keeps taking online payments ... accepts that version" beside a club that cannot take event payments until it agrees: the deemed acceptance still works for the other payments, but it was written before a payment type could close by version.
- §6's "we do not decide refunds" with the event exception, against a club's own consumer-law duties to its payers (their own).
