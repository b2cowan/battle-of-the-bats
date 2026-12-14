# DRAFT — Payments Terms: the event tickets addendum

| | |
|---|---|
| **Version** | 0.5 (an addendum to the published Payments Terms version 2026-11-28; becomes a whole new frozen text) |
| **Status** | draft for the owner, 2026-12-04. Not reviewed by a lawyer. `PAYMENTS_TERMS_VERSION` and `EVENT_TICKETS_TERMS_VERSION` are untouched. |
| **Effective date** | none yet: the day paid events open (owner 2026-12-04, its own version at the switch), the same date as the paid-events Privacy Policy version. |
| **Last reviewed** | 2026-12-09 (`/legal`'s third read against the code on `dev`; `/accounting` read the tax and late-refund bullets 2026-12-06, no must-fix) |
| **Agreement** | Every connected club agrees again: the Payouts card's "Read and agree" asks for it, and a card-priced event is refused until the club has agreed to this version (`EVENT_TICKETS_TERMS_VERSION`). §13's deemed acceptance can't add a new kind of sale. |
| **Notice** | **None owed.** Production count 2026-12-04: 0 Payments Terms agreements, 0 connected clubs, 0 priced events. If any club agrees to 2026-11-28 on production before this version is in force, it gets 30 days' email notice first (ruling 11). `/release` counts again on the day. |

**Change log**
- 0.6 (2026-12-09, `/review` of the switch commit): §6's "Neither part of the processing fee comes back on a refund" names
  the late-payment exception, which §4 and the new §6 bullet already make (the code asks Stripe to return our fee,
  `refund_application_fee`); the frozen 2026-12-10 file was re-frozen before any server served it.
- 0.5 (2026-12-09, `/legal` third read, each item opened in the code): §6 "Your refund policy" says Settings, or the Payouts
  card on a tournament plan (`lib/refund-words.ts` `refundCardShows`: the Settings card is for a non-tournament plan with
  online payments); §7's base "fails before it clears" bullet says an event's spots are released and nothing is owed
  (mig 581 `club_event_online_returned` 1151-1152); "Our record of each fee" says "at least six years" (mig 604 deletes
  none, and the Privacy Policy says at least); the header's version matches the change log; "Before" item 1 is done.
- 0.4 (2026-12-06, owner ruling "soften it" on `/accounting`'s read, `BOARD_READY_STAGE5_P4_S5_SWITCH_ROUND_REVIEW.md` last
  section): the late-payment refund says "we ask Stripe to return our fee" in §4 and §6, not "we return", because the code
  asks Stripe (`refund_application_fee`) and records only what Stripe shows come back. The owner then said "add both" the same
  day: the clarity line under §4's GST/HST bullet ("not tax on our fee") and a new §4 bullet, "Our record of each fee" (kept six
  years, names the organization and its billing province or country, survives the organization's deletion; facts from mig 604,
  `/accounting`'s read; the wording is /legal's to place).
- 0.3 (2026-12-05, `/legal` on the voice review, every claim opened in the code): A3 to A6 in plainer words (the hold
  sentence split card from bank debit; the refund bullet split into one sentence each; "venue" for "place", the word the
  product uses; "does not let you say no" (the code refuses a no on a moved event's request while the payment stands, so
  this is the stronger and truer line); "less" for "net of"); "beside the Pay button" is gone because a paid event's
  sign-up page shows the refund policy above its pay buttons ("Sign up and pay"), not beside a "Pay" button.
- 0.2 (2026-12-04, `/legal` second pass against the code): **camps dropped** (ruling 11 named them, but the product offers no
  camp to create; a camp, once built, is a club event, so "event ticket" covers it without a promise the product can't keep
  today); a bank debit holds spots until it goes through or fails (no five-day cap in the product); a refund Stripe can't
  send, or of a payment made to the club directly, is sent another way and marked refunded; the late-payment refund emails
  the payer once Stripe accepts it and tells the owners, and a payment we can't record is refunded the same way.
- 0.1 (2026-12-04): first draft. Part 4 ruling 11 (event tickets named; the late-payment refund we make ourselves,
  our fee returned, ruling 13; the club-as-seller sentence already stands in §2) and the event items of `/legal`'s 4A, 4B,
  Session 1 asks and Session 3 card reviews. Census in `BOARD_READY_STAGE5_P4_S5_POLICY_ROUND_REVIEW.md`.

**How to read this.** "Replaces" changes the quoted part of the 2026-11-28 file; "Adds" is new text. Everything else stays.

---

## §2, first bullet (replaces "your registration, program, team fee, tournament entry or sponsorship")

your registration, program, team fee, tournament entry, event ticket or sponsorship

## §4, "Who pays it in the end is your choice" (replaces "for registrations, team fees and tournament entries")

for registrations, team fees, tournament entries and event tickets

## §4, after "This setting is not the tax on our fee." (adds one bullet)

- **An event that charges GST/HST.** When the payer pays the processing fee on an event that charges GST/HST, the fee
  carries your organization's GST/HST inside it, worked out once on the whole payment; nothing is added on top. That is your
  organization's tax on the fee line it charges the payer, not tax on our fee.

## §4, "Neither part is refunded" (replaces "The one exception: when a bank debit fails before it clears, our fee on that payment comes back to your organization automatically.")

One exception: when a bank debit fails before it clears, our fee on that payment comes back to your organization
automatically. Stripe returns or keeps its own fee under its pricing, and may charge a separate fee for the failed debit
(§5). This includes the refund we make for an event payment that arrived too late (§6): neither part of the processing
fee comes back to your organization. *(Corrected in place 2026-12-11, before any club agreed: owner ruling S0-6 keeps our
fee on the late event refund too; /legal Stage 0 review M1.)*

## §4, after the "Neither part is refunded" bullet (adds one bullet)

- **Our record of each fee.** We keep a record of each fee we take and of any fee we return, for at least six years, so we can show it
  on our own tax return. It names your organization and the province or country of its billing address. Deleting your
  organization does not remove it.

## §5 or §4, holds (adds one bullet after "How it is paid.")

- **Spots held while a payer pays.** For an event, the spots are held for about half an hour while the payer is on the
  card page. For a bank debit, they are held while it clears, until it goes through or fails; the bank usually takes up
  to five business days. If the debit fails, the spots are released.

## §6, first bullet (replaces "We do not decide refunds or make them on your behalf.")

We do not decide refunds or make them on your behalf, with one exception for event tickets (below).

## §6, "Your refund policy" (replaces the bullet)

- **Your refund policy.** Your owners write your refund policy in Settings (on a tournament plan, on the Payouts card),
  before online payments start, and payers can read it on the page where they pay, before they pay.

## §6, "Neither part of the processing fee comes back on a refund" (replaces "(§4). When you include")

(§4). When you include
*(Corrected in place 2026-12-11: the late-payment exception is gone, owner ruling S0-6.)*

## §6 (adds four bullets after "Refunding a sponsor" and its bullets)

- **Refunding an event ticket.** Your organization decides each refund of an event payment. It makes the refund in
  FieldLogicHQ (taking a sign-up off the list, cancelling the event, or saying yes to a payer's request to withdraw some
  or all of their people) or in its own Stripe account.
  - A refund of a card or bank payment goes back to the card or bank account that paid.
  - If Stripe can't send it there, or the payer paid your organization directly, your organization sends it another way
    and marks it refunded.
  - Taking a whole sign-up off the list, or cancelling the event, refunds everything the payer paid, the processing fee
    included.
  - For a request to withdraw some of the people, you choose whether their share of the processing fee goes back.
  - Either way, neither part of the processing fee comes back to your organization (§4).
- **If you move an event.** If your organization changes an event's day, start time or venue after a payer has paid, or
  while they are on the payment page, and the payer then asks to withdraw, your organization refunds what they paid for
  the people withdrawn, including their share of the processing fee (from its Stripe balance for a card or bank payment).
  FieldLogicHQ does not let you say no to that request while there is money to refund.
- **A refund made in your Stripe account for an event** is recorded on the sign-up and in your books when Stripe confirms
  it, and we email the payer; when your organization charges GST/HST, we issue a credit note in your organization's name.
- **A payment for spots that are no longer held.** If a card or bank payment for an event arrives after the spots it paid
  for were released, or after the event was cancelled, we refund it in full to the card or bank account that paid, from
  your organization's Stripe balance; we email the payer once Stripe accepts it and tell your owners in FieldLogicHQ. A
  payment we can't record is refunded the same way. The refund includes the processing fee
  the payer paid. Neither part of that fee comes back to your organization (§4): Stripe's part and FieldLogicHQ's
  part both come out of your organization's balance.

## §7, "If a bank debit fails before it clears" (replaces "it is marked returned and the payer owes the amount again.")

it is marked returned and the payer owes the amount again (for an event, the spots are released and nothing is owed).

## §7, "If a bank debit fails before it clears" (replaces "it is marked returned and the payer owes the amount again.")

it is marked returned and the payer owes the amount again (for an event, the spots are released and nothing is owed).

## §7 (adds one bullet after "If the payer's bank takes back a bank debit after it has cleared")

- **An event payment taken back.** An event has no pay link, so a payment the payer's bank takes back after it cleared,
  or a card dispute your organization loses, leaves the sign-up on your list for your organization to decide what to do.
  We take the money out of your books once, less anything already refunded.

## §8, second bullet (replaces "when an event is cancelled, changed or not delivered")

when an event is cancelled, changed, moved or not delivered

## §9, second bullet (replaces "registrations, programs, team fees, tournament entries and sponsorships")

registrations, programs, team fees, tournament entries, event tickets and sponsorships

---

## Before this can be published

1. *(Done 2026-12-06: `/accounting` read §4's GST/HST bullet and §6's late-payment refund, no must-fix; its D1 on the fee's
   tax is an accountant's question, not a gate.)*
2. Freeze as `lib/legal-documents/payments/<the switch's promote day>.md`; set `PAYMENTS_TERMS_VERSION` and
   `EVENT_TICKETS_TERMS_VERSION` to that date in the same commit, and `PAYMENTS_TERMS_SUMMARY` to a short "What changed"
   (`/legal` writes it: "Event tickets can now be paid online, once you agree to these terms. Section 6 explains event refunds, including the
   refund we make when a payment arrives too late.").
3. `/release` counts Payments Terms agreements on production that day (0 → no notice).
4. *(Done 2026-12-10, `/legal` delta read at the switch commit: **no must-fix, no re-freeze.** The re-agree refusal is not a
   broken promise: §13 promises nothing about event tickets, a club on 2026-11-28 never had them, and the price box tells the
   club why ("you agree to the Payments Terms for event tickets on the Payouts card"). The "What changed" line (code, not
   frozen) now adds "once you agree to these terms" (owner yes 2026-12-10). The three Low items stay as accepted. Production
   on 2026-12-10: 0 connected clubs, 0 agreements, so no club is affected and the re-agree email reaches no one.)* The
   questions as raised by `/review` 2026-12-09:
   - The owners' notice, the Needs attention item and the email (`TERMS_WORDS` in `lib/online-payment-words.ts`) say the new
     terms are needed "to set up payouts again, to reconnect, or to change who pays the processing fee", but a connected club
     not on 2026-12-10 is also refused card-priced event sign-ups (`lib/club-event-card-server.ts` `why: 'terms'`). Those
     words serve every version, so an event line there would be wrong for the next one; the version's own "What changed"
     line is the place, or accept it. §13's "keeps taking online payments … accepts that version" sits beside that refusal
     (the header's "§13's deemed acceptance can't add a new kind of sale").
   - Low: §4's "Stripe returns or keeps its own fee under its pricing" trails both exceptions while §6 says the late
     refund's Stripe part "is not returned"; Privacy §9's "the club keeps only the number of people" precedes its paid
     exception by several lines; Data Terms "What we keep after that" names "our own tax records", not the fee record.

## For a lawyer's eye

- §6 "If you move an event": a contractual duty on the club to refund on request after a change, stated by us.
- §6 the late-payment refund: we act on the club's Stripe account without its press (the one place we do).
- §4 the fee's GST/HST inside the payer-paid fee (the club's charge; card-network surcharge rules apply to it).
