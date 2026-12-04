# Board Ready Stage 5 Part 4, Session 5, section A (the five small gaps): /legal read of the new customer wording and of gap 3
**Last verified:** 2026-12-03 (code read on dev, uncommitted; paid events still closed on production by `paidEventsOpen()`; no database queried, no test run, no email sent, no outside source opened). Report only; not legal advice; no lawyer gate (owner rulings 2026-10-31 and 2026-11-04). **Nothing was written into the product.**
**Re-verify by:** the owner's pick on gap 3; Session 5's policy round; first production club connects; Bill C-36; first Québec club
**Depends on facts:** `BOARD_READY_STAGE5_P4_SESSION4B_REVIEW.md` (M1, M2, M3, the fixed line); `BOARD_READY_STAGE5_P4_S4B_SESSION2_BUILD_RECHECK.md`; `ONTARIO_CONSUMER_INTERNET_AGREEMENTS.md` (§ "Amending an agreement", partly verified); `CASL_LATE_BILL_EMAIL.md`.

## Verdict
**No must-fix on the two new sentences.** Both are true to the code. Two small wording SHOULDs. **Gap 3: the move email plus the check step is NOT enough for the family on Stripe's page; recommend marking their record "moved" at the Move and one line in their copy email (owner call 1).** One more SHOULD found while reading gap 2's code (a clamped hold is not told).

## The two new sentences
**1. `PW.checkStep.eventMoved`** (`lib/club-event-paid-words.ts:119`): "The club moved this event to {when}, {where} while you were signing up. Nothing has been held or charged. Check the details, then go on if the new time works for you."
- **True.** The server compares the stamp before anything (`club-event-signup-server.ts:204`) and the database again inside the event's lock (ES016, mig 594 `:48-50`), so "nothing held or charged" holds on both paths. `{when}` carries day and time (`:316`), `{where}` the venue.
- **It is the right kind of sentence for Ontario's internet-agreement rules**: the new day, time and place are put in front of the buyer before the agreement completes, and the buyer can walk away at no cost. It promises nothing about refunds, which is correct before a payment exists.
- **SHOULD (wording):** "the new time" is wrong when only the venue moved (a move is day, start time or venue). Say "if the new details work for you". Optional: name the club ("{Club} moved this event") like the seller line; the other check-step sentences name it.

**2. `MV.locked.cancelledNotice`** (`lib/club-event-move-words.ts:21-23`): "This event is cancelled and {n} sign-ups are still paid or held, so its day, start time and venue can't change."
- **True and staff-facing only.** The database guard counts any event with a priced sign-up standing, cancelled or not (mig 592 `:121-128`, the trigger carries no cancelled test), and the window's count is sign-ups (`readMoveStanding` `priced`). No family, no name, no promise to a customer; no privacy, CASL or consumer-law point.
- **SHOULD (usability, not legal):** it says what is locked but not how it unlocks. Add "It can change again once they are refunded or taken off."

## Gap 3: a family already on Stripe's page at the Move

**What the code does (read, not assumed).**
- The family has a sign-up (state coming) and a payment record in state held with a rail, with a Stripe page open for up to 32 minutes (`club-event-card-server.ts:144`).
- `club_event_move()` leaves it out of the move email (`594:241`, `readMoveStanding` `:460`) and sets its record's day to the new day (`594:222-224`) but **not `moved_at`** (`:217-219` touches only paid and clearing). So when the family pays it is an **ordinary** request: the club may Say no.
- The check step can't catch it (the press already happened). Stripe's page shows the event name and counts only, no day (`stripeLine`, `:123`; `lines`, `:131-134`).
- When it pays, its copy email prints the **new** day and place from the live event (`:271-290`) with the club's refund policy and the **fixed line** `If {Club} cancels or moves this event, it refunds what you paid.` (`:298`). The email never says the event moved.
- The family's Your sign-up page does show "Moved from {day}." (`readMovedSince`, signed-up time before the move). That is the only notice, and only if they open it.

**Answer: "the move email to others, plus the check step" is not enough for this family.** The move email excludes them on purpose, the check step is after their press, and Stripe shows no day. They learn of the change only if they read the day in the copy email against the day they remember. Worse, they paid under a promise ("if the club moves this event, it refunds what you paid") that the club can then answer "no" to, because the record is not marked moved. A seller's own printed promise read against its own later conduct is the exact defect `AGENCY_RULES` warns of: product behaviour that contradicts what the family was told.

**Recommendation (owner call 1), two small pieces that go together:**
- **A. Mark the held card and bank record "moved" at the Move** (`moved_at = now()` for payment records in state held with a rail, still-coming sign-ups). Then, if the family pays, its withdrawal is the moved kind: no Say no, the processing fee share comes back, "until {Event} starts" applies, exactly as for someone who paid before. A record that never pays (the page expires, 32 minutes) carries a harmless date.
- **B. One line in that family's copy email, only when a move happened after their hold began** (nothing for anyone else), mirroring M1's paid variant. Proposed words (not in the product): `Before you paid, {Club} moved {Event}. It was {old day}. It is now {new day, time, place}. If that doesn't work for you, open Your sign-up and choose Ask to withdraw. {Club} will refund what you paid. You can ask until {Event} starts.` No names, no offer, no link beyond Your sign-up (already in the email). Most likely not a CEM (a notice about the person's own purchase, inside an email already sent); rest it on that, never on "transactional" alone.
- A right a family does not know about is a thin one, so A without B is not what I recommend; B without A would tell them a refund that the club may refuse.

**Other choices.** (C) Mark only at the moment of payment if the hold began before the move: same result for the family, more code; no reason to prefer it. (D) Expire the open Stripe page at the Move so no one pays across it (`expireCheckout` exists): the cleanest for consent, since the family returns to the new day and presses again; costs a Stripe call after the transaction, a race with a payment completing, and interrupts a family mid-payment. Reasonable if the owner wants no one paying across a move at all; I would not make it the first choice for a window of 32 minutes.

**What a professional should look at (flag only; the owner decides when).** (1) Whether a club's day, time or place change between the buyer's last disclosure and the completed payment, for an individual who buys, is an amendment under Ontario's internet-agreement rules (O. Reg. 17/05; `ONTARIO_CONSUMER_INTERNET_AGREEMENTS.md`, partly verified; section numbers not re-read) and whether the full refund on one tap is a sufficient remedy; whether a non-profit's event sales to its members are a consumer transaction at all (untested). (2) "Most likely not a CEM" for the copy-email line (carried).

**For `/accounting` (not decided here).** What marking a held record moved does to the receipt's "moved from" line (the receipt reads the move after `paid_at`, `club-event-receipt-server.ts:127`, so a family that held before the move and paid after it gets no line there while Your sign-up shows one), the credit-note day and the 7-day reminder.

## One more SHOULD, from gap 2 (a hold is never longer than the event)
Mig 594 `:210-214` shortens a by-hand hold that ran past the event's new closing moment, down to "now" at the earliest. The held move email still says `Your sign-up stays as it is, with the same spots and the same prices.` (`club-event-move-words.ts:77`, applied to the held variant in `club-event-move-server.ts:87`) and never says the hold date. A family told "held until {day}" at sign-up may lose its spots earlier than it was told, with an email saying nothing changed. Nothing is charged, so the exposure is small, but a sentence that is wrong is a defect. **Words (not in the product), held variant only, only for a hold that was shortened:** `Your spots are now held until {day and time}, because that is when {Event} starts.` and leave out the "stays as it is" line for that sign-up. Owner call 2, small.

## Data and policy
No new data kind and no new email trigger: the copy-email line sits in an email already sent. Session 5's policy list is unchanged by this section. The Payments Terms §6 sentence already planned (on a move the club refunds what the payer paid, the processing line included) covers option A.

## Owner calls
1. **Gap 3:** A + B (recommended), A only, B only (not advised), D, or leave as is (not advised: the club could say no against its own fixed line).
2. **The shortened hold:** tell the family (recommended) or leave it.
3. The two wording SHOULDs on the new sentences: say yes and `/marketing` + the build apply them.

## Lawyer's eye needed?
Yes, flag only: the amendment point and the CEM point above.
