# DRAFT — Online payments, one standard, Stage 1: who is told about event money (addendum)

| | |
|---|---|
| **Version** | 0.2 |
| **Status** | owner-approved (L1, 2026-12-11); **frozen as `2026-12-11`** (provisional) in Stage 1 Session A |
| **Effective date** | the promote day that carries Stage 1's notice code: frozen as `2026-12-11`, renamed (same text, same sha256) to the real promote day until production serves it |
| **Last reviewed** | 2026-12-11 |
| **Documents moved** | Privacy Policy, Data Terms (and a Terms carrier file, because a Data Terms version exists only at a Terms date), Payments Terms |
| **Base texts** | the 2026-12-10 versions **as production serves them** (master `b52da1fbb`, job 304) |

**Change log**
- 0.5 (2026-12-12, Online payments Stage 2 Session A, owner rulings A8 and W5, and the carried Session C SHOULD 1 ruled as
  recommended): two edits to §6 of the unserved Payments Terms `2026-12-11`. (1) The sponsor refund's "How long it takes"
  bullet: "It can take 5 to 10 business days to appear, depending on the card company; we cannot say exactly when." became
  "Its card company decides when it shows; we cannot say exactly when." (2) A new bullet after "A payment for spots that are
  no longer held": "A team payment we can't record" (the club refunds it, the payer's fee goes back inside the refund,
  neither part of the fee comes back to the club, §4). Edited in place, no new version, sha256 recomputed by the main
  session; `2026-12-10.md` untouched. Closes O-S7. Words and the old to new text:
  `ONLINE_PAYMENTS_STAGE2_SESSION_A_REVIEW.md`.
- 0.3 (2026-12-12, Stage 1 Session B2, owner ruled "as recommended"): three passages of the unserved Payments Terms
  `2026-12-11` gain the held-refund exception (Cancel goes ahead during a dispute and that one refund waits), and §7 gains a
  bullet for a lost dispute that is then won. Edited in place, no new version, sha256 recomputed by the main session;
  `2026-12-10.md` untouched. Words and the old to new text: `ONLINE_PAYMENTS_STAGE1_SESSION_B2_REVIEW.md`.
- 0.4 (2026-12-12, owner: "I agree with legal's recommendation", the Session A review's §10 question): §10's last bullet
  of the unserved `2026-12-11` Payments Terms now reads "an open dispute (including a bank's question about a payment), or a
  bank debit still clearing". True in the code already (deletion waits for an open inquiry too). Edited in place, sha256
  recomputed; `2026-12-10.md` untouched.
- 0.2 (2026-12-11, Stage 1 Session A): owner ruled L1 as recommended. The served 2026-12-10 Payments Terms restored to
  production's text (sha256 `802dc4f1…`). Frozen: Privacy, Data Terms, Terms (carrier) and Payments Terms `2026-12-11`. The
  Data Terms dispute sentence re-read against the built B14 (the NOTE): "who is also emailed and reminded" became "one of
  whom is also emailed and reminded", because only the lead answerer (who connected payouts, else the first owner) is
  emailed, not every owner. `/legal` reads the frozen texts before hand-off.
- 0.1 (2026-12-11): A1 sentences for the three documents; Stage 0's S2 (a refund waits while online payments are
  switched off); Stage 0's M1 moved out of the served 2026-12-10 file into this new version (finding F1 below).

Research and recommendation, not legal advice.

## F1 · The Payments Terms 2026-12-10 are on production, so Stage 0's in-place correction is not allowed

Stage 0's `/legal` review (`ONLINE_PAYMENTS_STAGE0_REVIEW.md` M1) approved correcting the 2026-12-10 file in place **on
the condition** that production had not served it. That condition was false when the correction was made:

- Production promote 2026-12-10, master job 304, HEAD `b52da1fbb`: "Privacy/Data Terms/Terms/Payments Terms 2026-12-10
  (frozen now; never rename)"; all four legal pages read "Effective December 10, 2026" after the promote
  (`reference_prod_release_history.md`).
- `git log origin/master -- lib/legal-documents/payments/2026-12-10.md` shows it on master at `42e8be365`.
- Stage 0's commit `039ee4f5a` (dev, not yet on `origin`) rewrote three passages of that file and changed its sha256 in
  `PAYMENTS_TERMS_VERSIONS` from `802dc4f1…` to `5e885507…`. Promoted as is, production would serve different words under
  the same version date, and a club that agreed on 2026-12-10 or later would hold a record of a version whose text moved.

The review's own fallback applies: **"A served version could not do this: a change that increases what a club pays
needs 30 days' email and a new version, Payments Terms §13."** S0-6 (FieldLogicHQ keeps its fee on the late event
refund) increases what a club pays.

**Recommended fix (owner ask L1):**
1. Restore `lib/legal-documents/payments/2026-12-10.md` to the production text and its sha256 to `802dc4f1…` (the file
   is byte-for-byte `git show origin/master:lib/legal-documents/payments/2026-12-10.md`).
2. Carry Stage 0's three M1 edits in a **new** Payments Terms version, together with this addendum's sentences: one new
   version, one re-agreement.
3. **The Stage 0 code must not reach production before that new version.** Today production's code and production's
   text agree (our fee goes back on a late event refund). Stage 0's S0-6 code makes them disagree. So Stage 0 and Stage 1
   publish together, or Stage 0 ships with the new Payments Terms version and Stage 1's A1 sentences follow in a later
   version (two re-agreements instead of one).
4. **Release-day count, production (counts only):** connected clubs and Payments Terms 2026-12-10 agreements.
   - **0:** publish the new version with no notice email. Nobody is bound by the old text, so §13's 30 days protect no one.
   - **More than 0:** those clubs' owners get the §13 email at least 30 days before the new version takes effect, and
     until then a late event refund for them still returns our fee (or the owner returns it by hand, case by case).
     Stop and ask the owner before promoting.

## The new sentences

### Payments Terms, the next version (base: 2026-12-10 as served)

- **§4, "Neither part is refunded":** Stage 0's M1 edit 1, word for word (in `ONLINE_PAYMENTS_STAGE0_REVIEW.md`).
- **§6, "Neither part of the processing fee comes back on a refund":** M1 edit 2.
- **§6, "A payment for spots that are no longer held"**, whole bullet becomes:

  > **A payment for spots that are no longer held.** If a card or bank payment for an event arrives after the spots it
  > paid for were released, or after the event was cancelled, we refund it in full to the card or bank account that paid,
  > from your organization's Stripe balance; we email the payer once Stripe accepts it, and tell your owners and the
  > people at your organization who can open Events in FieldLogicHQ. A payment we can't record is refunded the same way.
  > If online payments are switched off when it arrives, the refund waits and is sent once they are back on. The refund
  > includes the processing fee the payer paid. Neither part of that fee comes back to your organization (§4): Stripe's
  > part and FieldLogicHQ's part both come out of your organization's balance.

  (M1 edit 3, A1, and Stage 0's S2, in one bullet.)
- **`PAYMENTS_TERMS_SUMMARY`** (code, `/legal`'s text): "Section 6 now says who at your organization is told about
  event money, that a refund we make waits while online payments are switched off, and that neither part of the
  processing fee comes back on the refund we make for a late event payment."

- **Held refund while a card payment is disputed (0.3, Session B2).** Three passages of `2026-12-11` (line numbers as of
  2026-12-12):
  - **§6 sponsor bullet "No refund while the card is disputed" (line 128)**, after "(§7).", add: "For an event, taking
    that sign-up off the list, or saying yes to a request to withdraw, is not available while the dispute is open.
    Cancelling the event still goes ahead: that one refund waits, and goes out by itself if your organization wins the
    dispute (see "Refunding an event ticket" below)."
  - **§6 "Refunding an event ticket", sub-bullet (lines 136-137)**: "…the processing fee included, except for a card
    payment that is being disputed." then a new sub-bullet: "A card payment the payer's card company is disputing is
    refunded only if your organization wins the dispute. Cancelling the event goes ahead and that one refund waits until
    the dispute is decided. If your organization wins, we send the refund by itself. If your organization loses, the card
    company has already returned the money to the payer and no refund follows."
  - **§7 "An event payment taken back" (lines 169-171)**, before "We take the money out of your books once…", add: "The
    exception is a sign-up whose refund was waiting, for a cancelled event or because your organization had taken it off
    the list: that refund does not go out, because the payer has already been paid back, and the sign-up ends. If your
    organization cancels the event after the payment was taken back, the sign-up ends with nothing to refund." Then a new
    bullet: "**A dispute your organization loses and then wins.** The payment goes back into your books. If a refund had
    been waiting for it, or the sign-up ended when the event was cancelled, we send the refund of everything left by
    itself, even if you have since put the event back on. A sign-up your organization took off the list after the loss,
    and a part refund for people who withdrew that the loss cancelled, are not refunded by itself: we tell your
    organization, which can refund it in its own Stripe account, and we record that refund."
  (Full old and new text in the Session B2 review. No change to `PAYMENTS_TERMS_SUMMARY`.)

### Privacy Policy, the next version (base: 2026-12-10, the paid-events paragraph, lines 190–192)

Replace "A family's request to withdraw shows on that list, and the club's owners are told in their Needs attention,
naming only the contact" with:

> A family's request to withdraw shows on that list, and the club's staff who open Events and its owners are told in
> their Needs attention, naming only the contact

(the parenthesis about the seven-day reminder stays as it is).

### Data Terms, the next version (base: 2026-12-10, §12 "An event's sign-ups", lines 195–197)

Replace "A notice about a payment, a refund or a request to withdraw goes to your owners; a notice about a card dispute
goes to whoever at your organization can answer it in Stripe, and a lost dispute to your owners as well." with:

> A notice about a payment, a refund or a request to withdraw goes to the people you allow to open your Events and to
> your owners; a notice about a card dispute goes to whoever at your organization can answer it in Stripe, one of whom is
> also emailed and reminded before the deadline, and to the people you allow to open your Events, and a lost dispute to
> your owners as well.

> NOTE (resolved 0.2: built as described; the lead answerer alone is emailed, hence "one of whom") — written to the recommended B14 build: the answerer's copy (owners; the lead answerer, who set up payouts or
> else the first owner, gets the email and the three-day reminder, as on the other paths), and a desk copy to the people
> who open Events. Re-read against the built code before freezing. Staff emails here are service messages to the
> club's own staff about its own account (CASL s.6(6)), not commercial messages.

### Terms of Service

A carrier file at the same date, text unchanged (a Data Terms version exists only at a Terms date).

## Minor or significant

- **Privacy and Data Terms: minor** (Privacy §13, Terms §18). The widened recipients are the club's own staff who can
  already open the sign-ups and the payment information (Data Terms §12: "Payment information … is readable by the people
  you allow to open your Events"). No new use, no new kind of data, no new company. `oldestAccepted` stays 2026-11-22, no
  notice email.
- **Payments Terms: significant for one change** (S0-6 increases what a club pays), handled by the release-day count
  above. A1 and S2 alone would be minor. Every new Payments Terms version asks every connected club to agree again and
  emails its owners (the product's own rule), minor or not.

## Before this can be published

1. ~~The owner approves L1 (restore the served file; one new version) and these sentences.~~ **Done 2026-12-11** (L1 as
   recommended).
2. ~~Stage 1's notice code is built and matches the Data Terms dispute sentence (the NOTE above).~~ **Done 2026-12-11,
   Session A** (one word changed, see 0.2).
3. ~~Freeze the four files; register their sha256; move `PAYMENTS_TERMS_VERSION` and `EVENT_TICKETS_TERMS_VERSION`; set
   `PAYMENTS_TERMS_SUMMARY`.~~ **Done 2026-12-11** as `2026-12-11` (provisional): Terms `ee7fef25…` (the 2026-12-10 text),
   Privacy `0cb678ce…`, Data Terms `18d6342f…`, Payments Terms `4f14c813…`; both constants `2026-12-11`; summary set;
   `oldestAccepted` 2026-11-22 unchanged; `tests/unit/legal-*` pass. **The promote renames all four to its own day** (same
   text, same sha256) and moves both constants with them.
4. **The release-day count (F1 point 4), on the promote day, production, counts only:** `select count(*) from
   org_payment_accounts where disconnected_at is null and livemode` (connected clubs; the release session confirms the
   columns against the production snapshot that day) and `select count(*) from org_payment_accounts where terms_version =
   '2026-12-10' and disconnected_at is null and livemode` (clubs that agreed to the served version). **0 connected clubs:**
   publish with no notice email. **More than 0:** stop and ask the owner; those clubs' owners get the §13 email at least 30
   days before the version takes effect, **and** card-priced event sign-ups switch off for each of them until their owner
   agrees again (the event ticket terms version moves with this one, Session A review SHOULD 4), so the count decides a
   feature as well as a notice. **Release order:** Stage 0's code (`039ee4f5a`) and the wider recipients (Stage 1) never reach production
   before this version; they ship in the same promote.
5. Help that names who is told (`lib/help-content/org.tsx` 3632 and 3676) moves in the same release (`/docs`).

## For a lawyer's eye

- §13 of the Payments Terms and the S0-6 fee change: whether "increases what it pays" reaches a fee kept on a refund
  FieldLogicHQ makes itself, and whether 30 days' notice is enough for a club that already agreed. Exposure is a
  complaint, not a regulator; advisable, no gate.
