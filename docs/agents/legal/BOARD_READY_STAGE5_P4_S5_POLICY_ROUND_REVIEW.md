# Board Ready Stage 5 Part 4 Session 5 §B: the policy round before paid club events open
**Last verified:** 2026-12-04 (code on `dev` at `a67caf154` plus migration 597; production counts only)
**Re-verify by:** the switch commit (paid events keep changing on `dev`), or the first production club that connects payouts
**Depends on facts:** LEGAL_FACTS.md (seller, Ontario; production has no paying customers); PLAN_PRICING_FACTS.md (no price here)

## Question(s) this answers
What must the Privacy Policy, Data Terms, Terms and Payments Terms say before `paidEventsOpen()` is true on production; which
version carries it; is notice owed; and is anything a gate.

## Finding

**1. Migration 586's MUST is already met.** The frozen, unserved 2026-12-02 version carries the take-off sentences (Privacy
`2026-12-02.md:379-383`, Data Terms `:140-143`), so 586 can ship with the next release once that version is in force. The
build prompt's "Data Terms for 586's deleted-at-once version" is done.

**2. None of the paid-event sentences is in any frozen file** (census, 33 items, from the Session 1 asks, Session 3 card, 4A,
4B, 4B Sessions 1–2 and Session 5 §A reviews). Payments Terms 2026-11-28 already carries the club-as-seller sentence (§2) and
the fee-as-the-club-sees-it wording (§4, §6); everything else is owed.

**3. Two promises in force would be broken by paid events, found while checking the code:**
- Data Terms §12 "A sign-up is never put in a notification": a request to withdraw, its 7-day after-move reminder
  (`lib/club-event-move-server.ts:147-153`) and the refund notices name the sign-up's contact to club staff. Amended in the
  Data Terms addendum.
- Privacy §5 "none once the event has passed": untrue for a paid cancel and a withdrawal answer. Dropped in the addendum.

**4. The owner's 2026-12-04 Paying row conflicts with Session 3 card review MUST 6** ("read by the checkout flow alone: not
Who's coming"). Owner ruled 2026-12-04: keep the names, and say it in the policy. `/legal` reads it as defensible: the
family typed the names for the club, which would read them seconds later on payment; the row shows no answers and no email
address; the record goes within a day if unpaid.

**5. The "within a day" promise for an unpaid payment page is not yet supportable on production.** Counts 2026-12-04:
production's six-hourly clean-up (`club_form_files_sweep`) reported `"retention failed"` on **48 of 48 runs since
2026-11-23**. The retention function's definition is identical on dev and production (same md5), so the failure is in
production's data or settings. The audit row keeps only the FIRST error, so a failure of the held-spot release that runs
after it would be invisible. This also bears on the Privacy §9 retention promises in force today (sign-up files and health
answers). Route to `/debug`; not fixed here.

**6. Notice and agreement.** Production counts 2026-12-04: 0 Payments Terms agreements, 0 connected clubs (`org_payment_accounts`),
0 priced events, 0 event payments, and **0 policy notices ever sent** (`policy_notice_sends` empty: the 2026-12-01 notice was
never sent). No 30-day Payments Terms notice is owed while the count stays 0.

**7. The gate.** `eventTermsAgreed()` (`lib/club-event-card.ts:21-25`) refuses every connected club while
`EVENT_TICKETS_TERMS_VERSION` is null; it passes on the local dev server against the dev database only
(`lib/events-open.ts:52-59`: `NODE_ENV === 'development'` and not the production project), so staging and production stay
refused. Setting the constant to the new Payments Terms date is the switch release's job, with the frozen file.

## Owner rulings 2026-12-04 (this round)
- **Version:** the paid-event sentences get their **own version, dated the day paid events open**, never folded into
  2026-12-02 (which ships unchanged with the next release).
- **Paying row:** keep the names; the Privacy Policy says so (§5 "Paid event sign-ups").
- **Notice:** no notice email for the paid-events version (minor; nothing on production to tell).

## What the product does today
Read against the code (path:line in the finding). Second pass against every drafted sentence: see "Second pass" below.

## Recommendation
- Drafts: `drafts/PRIVACY_POLICY_PAID_EVENTS_ADDENDUM.md`, `drafts/DATA_TERMS_PAID_EVENTS_ADDENDUM.md`,
  `drafts/TERMS_PAID_EVENTS_ADDENDUM.md`, `drafts/PAYMENTS_TERMS_EVENTS_ADDENDUM.md`. They are frozen into one dated version
  (Privacy + Data Terms + Terms) and one Payments Terms version at the switch's release, with `PAYMENTS_TERMS_VERSION` and
  `EVENT_TICKETS_TERMS_VERSION` set to that date in the same commit.
- Before freezing: production's clean-up runs clean once (finding 5), `/accounting` reads the Payments Terms tax and
  late-refund bullets, and `/legal` re-reads the drafts against the code at the switch commit.
- Not owed by this round: the 2026-12-01 notice (the owner's own call; its late-send window is in `lib/policy-notice.ts`).

## Second pass (2026-12-04, every drafted sentence against the code on `dev`, by an independent read; key claims re-opened)
Mostly true. Applied in drafts 0.2:
- **Camps dropped from the Payments Terms** (ruling 11 named them): `lib/club-events.ts:27` offers banquet, AGM and other
  only. A camp, once built, is a club event, so "event ticket" covers it. A departure from ruling 11's words, said to the owner.
- **An unpaid page's email stays.** `online_payments.payer_email` is written at the page's opening (mig 581:914-917) and
  nothing clears it (Session 3 card review item 12, SHOULD 5 unbuilt, an owner call). The §9 bullet now says so; the
  worst case for the typed names is about a day and a half (36-minute hold, a lost Stripe expiry waits for the job's
  one-day window).
- **No tool deletes a paid sign-up's names on request.** §11 now says what the club can do (Take off the list: answers at
  once, names on the sign-up's date; the payment record stays).
- **No refund reason is typed** (`club_event_refunds.reason` is a fixed kind, mig 584:92); the staff-typed reference on Mark
  received and the staff name on a mark are kept, and now said. A bank account's last four digits sit beside a card's.
- **The emails:** 17 kinds (`lib/email-kinds.ts:166-197`). Several are automatic (Stripe and the six-hourly job), so the
  button list and the automatic list are now separate sentences; held, released, taken-off and taken-back emails added.
  No email names a person coming; the paid copy, the receipt and every credit note name the payer; some carry the club's
  refund policy and payment instructions; none carries a free message from the club.
- **Needs attention notices go to active owners only** (`lib/club-event-card-server.ts:209-213`,
  `lib/club-event-refund-server.ts:754`, `lib/club-event-move-server.ts:145`), naming the contact at most; nothing clears a
  bell notice, so the name stays with it (Data Terms §12 says so).
- **Stripe receives the private sign-up link** as the page's return address (`lib/club-event-card-server.ts:127, 140-141`);
  §6 says so.
- **Payments Terms:** a bank debit holds spots until it goes through or fails (no five-day cap, `lib/bank-debit.ts:9`
  only asks Stripe after 7 days); a refund Stripe refuses, or of a by-hand payment, goes by hand; the late refund emails the
  payer after Stripe accepts and tells owners by a bell notice naming no one; an unrecordable landing is refunded the same way.
- Terms §4 now points at the one refund we make for a club (the late payment), so "FieldLogicHQ is not a party" stays true.
- **Confirmed true:** Email me my link (one email to the typed address, every sign-up under it but a taken-off one, the same
  screen answer, 404 while the switch is closed); the Paying row (contact's name, first names, people, amount, a Paying
  pill; no email, no answers); Stripe gets the event, counts and contact email, no names; the clean-up keeps a paid or
  marked-received payer; an event with any held or paid spot can't be deleted; a part withdrawal deletes answers at once.

**Still owed before freezing:** the clean production run (finding 5); `/accounting` on the Payments Terms tax and late-refund
bullets; a third `/legal` read at the switch commit.

**Owner call carried (Session 3 SHOULD 5):** clear an unpaid page's email after 90 days, or keep the §9 sentence as drafted.
Recommendation: build the clean-up before the switch (one small migration), and change the sentence to "is deleted 90 days later".

## Sources
- The product code and frozen policy files cited above (no new law researched: the reviews this round rests on carry it).

## Lawyer's eye needed?
Advisable, not a gate (owner 2026-11-04): the open-ended keeping of a payer's record, the Paying row, the deletion request
that leaves a payment record, the duty to refund after a move, and the one refund we make on a club's Stripe account.
