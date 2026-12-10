# DRAFT — Data Terms for organizations: the paid club events addendum

| | |
|---|---|
| **Version** | 0.4 (an addendum to the frozen Data Terms version 2026-12-09; becomes a whole new frozen text) |
| **Status** | draft for the owner, 2026-12-04; third-read fixes applied 2026-12-09. Not reviewed by a lawyer. |
| **Effective date** | none yet: the same date as the paid-events Privacy Policy version (owner 2026-12-04, its own version at the switch). |
| **Last reviewed** | 2026-12-09 (`/legal` third read against the code on `dev`) |

**Change log**
- 0.4 (2026-12-09, `/legal` third read): rebased on 2026-12-09; §11's take-off sentence says a paid sign-up's contact stays
  with its payment record (mig 581 sweep 1267-1268); §11 gains the failed bank debit and the late payment (581:1151-1152,
  917, 1031-1051); §12's notice line says a card dispute's notices go to whoever can answer it in Stripe, a lost one to the
  owners too (`lib/online-payment-landing.ts` `disputeAnswerer` 536-542, 2254-2276); §12's books line says we write no names
  into them (`club_event_line_name` is the event's name and date) and a reference staff type is kept as typed.
- 0.3 (2026-12-05, `/legal` on the voice review): §11 says "the names of the people coming" (not "everyone else", which could
  read as including the person who paid), names the payer as the sign-up's contact, and adds the last four digits (Privacy
  §5 already says the club keeps them); §12 no longer says "none names a person coming" and then names the payer in the next
  sentence.
- 0.2 (2026-12-04, second pass): §11 adds the staff names on Mark received and the reference staff type; §12 says what the
  emails really carry, that notices go to your owners, and that a name in a notice stays with the notice.
- 0.1 (2026-12-04): first draft (Board Ready Stage 5 Part 4 Session 5 §B; census in
  `BOARD_READY_STAGE5_P4_S5_POLICY_ROUND_REVIEW.md`).

**How to read this.** "Replaces" changes the quoted part of the 2026-12-09 file; "Adds" is new text. Everything else stays.

---

## §11, the bullet "Event sign-ups" (replaces "its names and contact stay until that same date.")

its names and contact stay until that same date (the contact of a paid sign-up stays with its payment record, below).

## §11, the bullet "Event sign-ups" (adds three sentences before "Download what you need before then.")

When a sign-up was paid for, you also keep the payment record for as long as your organization exists: the name and
email address of the person who paid (the sign-up's contact), how many spots were paid for and their prices, the payment
with the last four digits of the card or bank account and any reference your staff typed, its refunds, receipts and
credit notes, and the names of your staff who marked, answered, refunded or moved it. The names of the people coming and
their answers are deleted on the dates above, and an event with any spots held or paid for can't be deleted (you cancel
it instead). A bank debit that fails before it clears, and a payment we refund because it arrived after its spots were
released or the event was cancelled, leave a payment record with the payer's email address and the last four digits of
the card or account (and, for the late payment, its receipt number and refund) after the sign-up is gone.

## §12, the passage on "An event's sign-ups" (replaces "A sign-up is never put in a notification or on a public page, and the emails we send about it name no one and hold none of the answers: they give the event, when it is, a reference and the link to the sign-up.")

A sign-up is never put on a public page. The emails we send about it say what happened to that sign-up; none holds an
answer, and none names anyone coming, except that for a paid event the copy of what was paid, the receipt and each credit
note name the person who paid, who may be one of the people coming. The emails can carry your refund policy and payment
instructions. A notice about a payment, a refund or a request to withdraw goes to your owners; a notice about a card
dispute goes to whoever at your organization can answer it in Stripe, and a lost dispute to your owners as well. A notice
names at most the sign-up's contact, and that name stays with the notice. Payment information (amounts, refunds,
receipts) is readable by the people you allow to open your Events. Your books show each payment and refund as a line
with the event's name and date; we write no one's name into them, and a reference your staff type when they mark a
payment received is kept as they typed it.

---

## Before this can be published

Freeze with the Privacy Policy and Terms addenda as one dated version (see the Privacy addendum's list).

## For a lawyer's eye

- §11 the open-ended keeping of a payer's name and email with the payment record (the club as controller decides; we keep
  it as its processor until the organization is deleted).
