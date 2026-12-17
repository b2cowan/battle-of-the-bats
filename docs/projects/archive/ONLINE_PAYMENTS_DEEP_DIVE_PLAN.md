# Online payments, one standard on every path — Implementation Plan

> **Closed by the owner 2026-12-16** (live on production). This plan is a record; anything left over is a Chores line in `TODO.md`.

> **Status:** on the board (project `payments-one-standard`). This file holds the rulings, the findings and the stage list.
> **Branch:** dev
> **Origin:** the owner's request of 2026-12-11 for a deep dive into how the product takes money for clubs, from set-up to
> payment to the club's books to a refund and back to the books.
> **Findings page (what the owner ruled on):** https://claude.ai/artifact/Dv2AwKvD25pTpsJjxCo5fj, saved copy
> [ONLINE_PAYMENTS_DEEP_DIVE.html](../active/ONLINE_PAYMENTS_DEEP_DIVE.html). This plan carries every finding and every ruling in
> words, so it reads on its own without the page.
> **PM brief:** [ONLINE_PAYMENTS_DEEP_DIVE_PM_BRIEF.md](ONLINE_PAYMENTS_DEEP_DIVE_PM_BRIEF.md)
> **Stage 0 build prompt:** [ONLINE_PAYMENTS_DEEP_DIVE_STAGE0_BUILD_PROMPT.md](../active/ONLINE_PAYMENTS_DEEP_DIVE_STAGE0_BUILD_PROMPT.md)

## 0. What was looked at

The request named three paths: tournament registrations, house league registrations and event registrations. The code has
**four** online paths on the same rails (`online_payments.flow`): `tournament_team`, `league_signup`, `event` and
`sponsorship`. Coach dues, and a team's bill for event tickets, are recorded by hand and never touch Stripe.

The short version, as the owner read it:

- The main road is sound on every path. Amounts are worked out on our side and re-checked against what Stripe took, a
  payment cannot land twice, Stripe's messages are verified, and nothing a browser sends is trusted for an amount. No way
  was found for an ordinary payment to go wrong.
- The weak spots are the edges, where something changes while a payment is in flight: a price is lowered, a team is
  rejected or deleted, a bank debit is still clearing, a connection drops mid-refund.
- Tournaments and house league are twins. Events were built later as their own stack, and almost every difference in
  words, alerts and safety nets is events against the other two.
- Events are still being built by other sessions. Four gaps there were already on that build's list (§3.3).
- The club's books receive every online payment automatically on all three paths. Refunds come back too, but they move
  different figures depending on the path.

**How the findings were made.** Seven read-only helper sessions each walked one area on a common lifecycle template. Every
item in §3.1 (B1 to B18) was then opened in the code by the audit session on 2026-12-11; the `file:line` evidence beside
each is what was read. Items in §3.2 (L1 to L8) are **leads**: a helper reported them and nobody re-checked. Other
sessions commit on `dev` every day, so every line number here is a lead to re-open, not a fact to build on.

## 1. Rulings (owner, 2026-12-11) — RULED

The owner answered the findings page's ten calls and six stages in one reply. Every answer is the option that was
recommended. The words below are the page's question and the chosen option, copied as written.

| Ask | Question | Ruled | The option not taken |
|---|---|---|---|
| A1 | Who is told about event money? | **Whoever runs Events, plus owners** | Owners only, as now |
| A2 | When a payment could not be recorded, does the family get its processing fee back? | **Always. The family got nothing for the fee** | Only when the club declined, as now |
| A3 | With the emergency switch off, do refunds still run? | **Refunds stop on every path, as the switch's rule says** | Refunds keep running on every path |
| A4 | What does a refund do to the club's figures? | **Every refund lowers Collected, as you ruled for house league** | Leave tournaments and events in Spent |
| A5 | Do events get a "Payment received" notice? | **Yes, the same quiet notice** | No, events would send too many |
| A6 | Can a team with money on it be deleted? | **No. Refuse, and point to Reject and Refund** | Yes, after a typed confirmation |
| A7 | How long does a tournament or house league pay page stay open? | **2 hours, and closed on any change to what is owed** | 24 hours, closed on any change to what is owed |
| A8 | What do we tell a payer about when a card refund shows? | **"Your card company decides when it shows", on every path** | "5 to 10 business days", on every path |
| A9 | Should a club be able to choose who pays the fee per tournament, season or event? | **Later, as its own drawing round** | Not wanted · Include it in this work |
| A10 | What happens with this audit next? | **Write it up as a plan of record with a board line, Stage 0 first** | Hand each fix to the project that owns that area · Stage 0 only for now, the rest waits |

**Stages:** S0 Money safety, S1 One set of alerts, S2 One vocabulary and format, S3 Set-up you can find, S4 The
treasurer's view, S5 Shared pieces and the parity test: each ruled **Go**.

**"Leave as they are": none ticked.** The page let the owner tick a difference to keep it as it is. None was ticked, so
every row of §3.5 marked "make the same" stands.

### 1.0 Stage 0's six owner calls (owner, 2026-12-11) — RULED

Asked by the Stage 0 session after reading the code; the first five as recommended, the sixth as the owner proposed.

| # | Call | Ruled |
|---|---|---|
| S0-1 | A6: what counts as "money on it" | **Any record of money, past or present**: any hand payment row (posted, removed or refunded) and any online payment that took money. A page opened and never paid does not count; an open page is closed first, and refused if the close finds it paid. No "confirm anyway" for money. Not "until refunded": a refunded team's book lines would point at nothing. |
| S0-2 | A6, wider than teams | **The division delete and the tournament delete refuse the same way**, naming the teams with money (the tournament points to archiving). House league has no such hole (no registration or child delete; a season only as an empty draft). Found on the way and recorded, not closed here: the tournament delete has no games guard and no completed lock at all. |
| S0-3 | A7: a tournament payment that lands for a team no longer accepted | **It "could not be recorded"**, as house league does for an ended child: the team cannot pay again, staff get the alert and the refund door, and the fee goes back (A2). |
| S0-4 | A3: refunds nobody presses, with the switch off | **They wait**, and go out by themselves when the switch is back on, through the daily check. Covers the event not-recorded and late-payment refunds and the tournament and house league refunds staff chose while a debit was clearing. |
| S0-5 | A2 on tournaments | **No tick box for a not-recorded payment**: the fee always goes back and the window says so. House league's reason reads "because this payment couldn't be recorded". |
| S0-6 | A2: who carries the returned fee | **The club's balance carries all of it, and FieldLogicHQ keeps its part, on every path — events changed to match tournaments and house league, including the late event payment.** The family is made whole either way (A2). A failure that was FieldLogicHQ's own fault is made right by hand, case by case, not by a rule. Our part is about a quarter to a third of a card fee and more than half of a bank-debit fee. Consequences: the Payments Terms 2026-12-10 events sentence (§6, and the §4 exception "except our fee on an event payment that arrived too late") changes — that version had not reached production on 2026-12-11, so `/legal` decides whether it is corrected before publishing or needs a new version; events stop asking Stripe to return the application fee (Part B); `/accounting` reads the books side; `/strategy` logs it. This reverses §1.1 point 7's recommendation. |

### 1.1 What the rulings did not say

These are open points the audit session noticed while writing the rulings down. They are **not ruled**. Each goes to the
owner from the stage that reaches it, with a recommendation (the flexible option unless a reason is stated).

1. **A2 and the other paths.** The evidence for A2 is house league (B15). The ruling's words are general. The stage reads
   what a tournament refund of a not-recorded payment does with the fee and reports it; events already refund in full by
   themselves (D29).
2. **A3 and refunds nobody presses.** The ruling is about refund doors. Events also refund by themselves (a payment that
   could not be recorded, a payment that arrived late). Whether those stop with the switch is not ruled. The switch's own
   written rule speaks of routes: "every connect, pay and refund route refuses" (`lib/online-payments-switch.ts` 14–16).
3. **A7 and a payment already in flight.** Closing the page on a change stops a later payment. A payment finished in the
   minutes before a team is rejected still lands, because the tournament landing reads no status (B3). What the landing
   should do with it is not ruled.
4. **A6 and "money on it".** The ask's finding (B1) reads "recorded or in-flight money": a hand payment, an online
   payment, or a bank debit still clearing. A team whose payments were all refunded or removed is the edge to bring back.
5. **Where the leads and the unplaced gaps go** (§3.2 and §3.4): the placements shown there are the audit session's
   proposal.

Found after the ruling, by the census in §4. The owner had not seen these when ruling:

6. **A1 moves three published documents.** The Privacy Policy, the Data Terms and the Payments Terms each say event
   money notices go to the club's owners (§4, fact 5). `/legal` had already written that widening it is a product
   decision and "then the policy moves". The findings page called B12 a bug; it is more exactly a gap between the build
   rule and what was built, which the published policies then described. The ruling stands. Its cost is new versions
   of those documents, drafted by `/legal` at the start of Stage 1.
7. **A2, and who carries the fee.** On the events path, when a payment could not be recorded, FieldLogicHQ gives back
   its part of the fee and the club carries Stripe's part. On the other two paths the published terms put the whole fee
   on the club's balance (§4, fact 7). Whether FieldLogicHQ gives back its part there too is not ruled, and it changes
   what we keep. Recommended by the audit session: yes, the events rule on every path. It goes through `/accounting`
   and `/strategy`, and a Payments Terms sentence if the answer is yes.
8. **A4 changes the figures, not the book lines** (§4, fact 3). Whether the tournament's own book page, which today
   reads "revenue less refunds less payment processing", changes with it is for Stage 4's drawing round.
9. **A8 and sponsorships.** Sponsorship words and one published Payments Terms sentence also say "5 to 10 business
   days" (§4, fact 2). Whether "every path" includes them goes to the owner in Stage 2; `/legal`'s open call O-S7 is
   the same question.

## 2. Stages

Status of each stage is on the board. A stage's box is ticked here when its work is committed, with the commit.

Every stage keeps to: one shared `dev` working copy and explicit staging; no production rows, counts and schema only; a
commit only on the owner's word; the rulings in §1 are settled, and a ruling the code makes impossible is an owner
question. Events files are being edited by the paid-events build (Board Ready stage 5): a stage that touches them checks
the working tree first, and stages only its own hunks.

### Stage 0 — Money safety

Server work, no drawing. Each fix arrives with a test, then `/review`. Build prompt:
[ONLINE_PAYMENTS_DEEP_DIVE_STAGE0_BUILD_PROMPT.md](../active/ONLINE_PAYMENTS_DEEP_DIVE_STAGE0_BUILD_PROMPT.md).

- [x] B1 with A6: a team with recorded or in-flight money cannot be deleted; the refusal points to Reject and Refund.
- [x] B2: the "a bank debit is still clearing" check moves into the one place that writes a hand payment, on both paths.
- [x] B3 with A7: a tournament or house league pay page lives 2 hours, and is closed on any change to what is owed, as
      one shared step.
- [x] B4: the daily sweep settles a stuck card refund on every path.
- [x] B5: the daily job re-checks an overdue bank debit on every path.
- [x] B6: house league uses the tournament's test for a payment that never landed, so the family cannot pay twice and
      staff get the refund door.
- [x] B7: an event refund is held back while the bank disputes the payment.
- [x] B8 with A3: with the switch off, refund doors stop on every path.
- [x] B9: the bank check matches every line of an event refund, and an event's taken-back lines, to its payout.
- [x] B11: a team's and a family's own page show a part refund, with the refund's own date. (D21 in Stage 2 is then the
      wording pass only.)
- [x] B15 with A2: the family's processing fee goes back whenever the payment could not be recorded. `/accounting`
      reviews this before hand-off.
- [x] B17: coming back from Stripe, the event page checks the payment belongs to the family's own link.
- [x] Shared pieces built with the fixes, not after them: one sweep for stuck refunds and overdue debits (C2, C8), and
      the hand-payment guards inside the writers with one "what is owed changed" step (C3).

B8 was not in the page's Stage 0 list by number; the page put its ask (A3) under Stage 0's needs, so it is built here.

**Built 2026-12-11.** Everything above, plus S0-3
(a team payment landing after the team stopped being accepted is not recorded), S0-4 (automatic refunds wait while the
switch is off; the daily job sends them), S0-6 on events (the late event refund keeps our fee; migration 631, applied to
dev, ORDER: before the code) and L8 (a refund to a bank account says so). One shared dispute check
(`lib/refund-guard.ts`) now serves every path. `/review` (4 lenses), `/accounting` and `/legal` ran; their files are
`docs/agents/accounting/ONLINE_PAYMENTS_STAGE0_REVIEW.md` and `docs/agents/legal/ONLINE_PAYMENTS_STAGE0_REVIEW.md`.

**Owner calls Stage 0 raised — RULED 2026-12-11, all four as recommended:**
- **O0-1. One open dispute refuses Cancel for the whole event.** **Ruled: keep.** Stage 1 builds "cancel, hold that
  family's refund until the dispute closes", which needs a database fix first: a lost dispute does not void a pending
  event refund, so Stripe refuses it and it lands on Refund by hand (a second payment by the club).
- **O0-2. Payments Terms 2026-12-10 promised our fee back on a late event payment (`/legal` M1).** **Ruled: corrected in
  place, built.** §4 now has one exception (a failed bank debit) and says the late event refund returns neither part; §6
  loses "except our fee…" and its last bullet says both parts come out of the club's balance. The hash and the addendum
  draft were updated with it. The version is not on production; count Payments Terms agreements on promote day (0
  expected) before it ships.
- **O0-3. A not-recorded tournament refund carried the fee, but the club's book got no processing line
  (`/accounting` MUST 1).** **Ruled: build now, built.** Migration 632 re-creates `online_payment_refund_land`: the
  "Payment processing" line books whenever the refund carries a fee, recorded or not; the "Refunds" line still waits for a
  recorded payment. Applied to dev; `scripts/online-payments-stage0-check.sql` passes there (and failed before 632).
  Production ORDER: 631, then 632, then the Stage 0 code.
- **O0-4.** A tournament payment that could not be recorded has no refund door on the team's record (the staff notice
  says to refund it there; only Stripe works today). S0-3 makes it more common. **Ruled: Stage 1, with a drawing.**

**Recorded, not fixed (from the reviews):**
- A payment that lands in the instant between the money check and a delete still slips through (only a database guard
  closes it); a page created at Stripe before its row is written is not seen by the check either.
- The hand-payment clearing check is in the server's writers, not the database (the old code had the same window).
- The delete refusal says "has payments" when Stripe was too slow to close an open page.
- Back from a late event payment while Stripe does not answer, the family sees its sign-up page, not the late message.
- A late event refund whose fee read fails leaves an empty figure: a false gap on the owner's fee record that closes the
  GST/HST export, and the fee-return door still tells the owner to return our fee (`/accounting` SHOULD; reword with
  Stage 2). A refund asked before the change and settling after it is read twice (4 seconds apart) to catch its return.
- A WON event dispute keeps no ids for its "Dispute won" lines, so the bank check cannot match them (`/accounting`).
- A by-hand return of our fee on a team or house league payment writes no credit record (only events have one).
- `/legal` SHOULD: a sentence in Payments Terms §6 that a refund waits while payments are switched off; the payer's
  "still being recorded" line for a team payment that will never be recorded (S0-3); a staff way to clear a contact on a
  team that can no longer be deleted.
- Leads checked: **L1** (a team's part refund emails "refunded" when Stripe accepts it) and **L2** (a house league price
  correction refunds against the newest card payment only, capped at it) are both real; left for Stage 2.
- The daily event sweep counts a late refund that waited as "asked" (counts only).

### Stage 1 — One set of alerts

Words through `/marketing`, emails through `/legal`. No drawing.

- [x] **First:** `/legal` drafts new versions of the Privacy Policy, the Data Terms and the Payments Terms sentence that
      say who is told about event money (§1.1 point 6; §4, fact 5). The wider recipients ship with those versions.
- [x] B12 with A1 and D6: event money notices go to whoever runs Events, plus owners.
- [x] B13 with D2: an event's bounced bank debit pins an item for staff.
- [x] B14 with D4: an event dispute gets the email, the 3-day reminder and the desk copy, in event words.
- [x] B16: a tournament team's contacts get the Payment recorded notice for an online payment too.
- [x] D1 with A5: events get the quiet "Payment received" notice.
- [x] D3: a refund that does not reach the card is pinned on every path.
- [x] D5: an alert opens the row it is about.
- [x] One notice helper with one rule for who is told (C6).
- [x] **O0-1 (ruled 2026-12-11):** an event Cancel while one payment is disputed cancels the event and holds that one
      family's refund until the dispute closes. Database fix first: a lost dispute voids a pending event refund.
- [x] **O0-4 (ruled 2026-12-11), drawn first:** a refund door on the team's record for a tournament payment that could
      not be recorded (the staff notice already says to refund it there).
- [x] From Stage 0's `/legal` review (SHOULD): Payments Terms §6 says a refund waits while payments are switched off
      (Session A); the payer's "still being recorded" line for a team payment that will never be recorded (S0-3; P1, Session C).
- [x] From the same review: a staff way to clear a contact on a team that can no longer be deleted (P2: ruled a staff
      action, drawn first; built in Stage 3 Session B2 as Clear personal details, walked §670 G 2026-12-14).

**Prepared 2026-12-11 (part 1, nothing built).** Research, `/legal`'s draft and the O0-4 drawing; the build is
[ONLINE_PAYMENTS_DEEP_DIVE_STAGE1_BUILD_PART2_PROMPT.md](../active/ONLINE_PAYMENTS_DEEP_DIVE_STAGE1_BUILD_PART2_PROMPT.md)
(Sessions A, B, C).

- **Finding F1 (`/legal`):** production has served Payments Terms 2026-12-10 since 2026-12-10 (master job 304). Stage 0's
  O0-2 "corrected in place" rested on the belief that it had not; its own review allowed the edit only on that
  condition. Draft and fix: `docs/agents/legal/drafts/ONLINE_PAYMENTS_STAGE1_ADDENDUM.md`. Consequence: Stage 0's code
  must not reach production before a new Payments Terms version.
- **The O0-4 drawing:** https://claude.ai/artifact/31Lv6xpHh4978bXTd2v5Yn, saved copy
  [ONLINE_PAYMENTS_STAGE1_O04_DRAWING.html](../active/ONLINE_PAYMENTS_STAGE1_O04_DRAWING.html).
- **RULED 2026-12-11 (owner: "I agree to the drawings as recommended"):** R1 the payment sits in its own group, "Not in
  the record", shown for a team no longer accepted too; R2 a quiet "To refund" chip on the team list until refunded;
  R3 the alert opens the record at the row with the confirm window open; R4 a deleted team's payment gets the same confirm
  from the item over the Teams list; R5 no "Note to the team" box; R6 the row, button and toast show what the card was
  charged, fee included. The refunded row stays as history, struck through (the shipped rule, not an ask).
- **RULED 2026-12-11 (owner, each "As recommended", at the start of part 2 Session A): L1, N1, H1, P1** as written
  below. **P2 is still open** (Session C asks it).
- **Brought with a recommendation (L1, N1, H1, P1 now ruled as written; P2 open):**
  - **L1:** restore the 2026-12-10 Payments Terms to production's text, and carry Stage 0's fee correction with A1's
    sentences and Stage 0's S2 in one new version of Privacy, Data Terms, Terms (carrier) and Payments Terms. On release
    day, count connected clubs: 0 means no notice; more than 0 means §13's 30-day email first.
  - **N1:** who is told = the people who can refund that path's money, plus owners. Tournaments and house league keep who
    they tell today. Events widen to the Events group (owner, admin, league admin, registrar, anyone given Events), not the
    treasurer. Payment received: a quiet notice. Refund made in Stripe: a quiet notice. Refund that did not reach the card
    and a bounced debit: pinned. Dispute: the answerer's item, an email and the 3-day reminder to the lead answerer, and a
    desk copy to the Events group. Withdraw request and its reminder: pinned. Each alert opens its sign-up. B16 skips the
    address that already got the receipt.
  - **H1:** the held refund's pill "Refund waits for the dispute", with "The payer's bank is disputing this payment. If you
    win, the refund goes out by itself. If you lose, the bank has already paid them back and no refund goes."
  - **P1:** the payer reads "Your payment of $X couldn't be added to {team}'s record. {Organizer} will refund it.
    Questions go to {organizer}."
  - **P2:** owners and admins get "Clear contact details" on a team that can no longer be deleted, also after the
    tournament is finished, drawn first; or we clear it on request. **RULED 2026-12-12 (owner, at the start of Session C):
    the staff action, drawn first.** Drawing https://claude.ai/artifact/ApgUGBc4AG2eqmXMMztbyH, saved copy
    [ONLINE_PAYMENTS_STAGE1_P2_DRAWING.html](../active/ONLINE_PAYMENTS_STAGE1_P2_DRAWING.html). **Its eight asks RULED 2026-12-12 (owner:
    "I agree with your recommendations"), each as the drawing recommends:** clear the coach, both emails, answers, files,
    roster players and the payer's email (card last four, notes, name and amounts stay; the field list goes to `/legal`
    before the build); a linked coach team is allowed with a line, "Our team" has no door; the team name is never cleared;
    owners and admins only; nothing is emailed; the door sits at the end of the body, above Delete; each cleared field reads
    "Cleared" with one line naming the day and who; a team that still owes gets a warning and its pay link closes. Built in Stage 3 Session B2 (2026-12-13, see "Session B2 built"), named "Clear personal details".
- **Session A built on dev 2026-12-11** (its commit names "Stage 1 Session A"). C6: one helper,
  `lib/money-notice-people.ts` (the people who can refund the path, plus owners); tournaments and house league tell exactly
  who they told; events widen to whoever opens Events. Event alerts: Payment received (quiet); a refund that didn't reach the
  family is the shared pinned `card_refund_failed` item on every path (no new kind, so no migration); a bounced debit pins
  `debit_returned` (waits for Done: the spots are already released); disputes get the desk copy, the email and the 3-day
  reminder in event words; withdraw requests and their reminder go to the group. D5: event items open the sign-up
  (`?signup=`, read by Who's coming), tournament items open the team (`team=`). B16: the landing calls `announceTeamPaid`
  when the payment completes the fee, skipping the receipt's address and the second host bell. L1: the served 2026-12-10
  Payments Terms restored; Privacy, Data Terms, Terms (carrier) and Payments Terms frozen as `2026-12-11` (provisional).
  **Release order:** Stage 0's code (`039ee4f5a`), Stage 1's wider recipients and the `2026-12-11` versions reach production
  in ONE promote, renamed to its day, after the connected-club count (addendum, Before item 4).
  - **L4 checked: TRUE.** `sendOnlineReceiptOnce` (`lib/online-payment-receipt.ts:65-78`) claims `receipt_emailed_at`
    before it reads `payer_email`, and returns without releasing the claim when there is none, so the payment reads
    "receipt sent" and is never retried. The same claim also stamps a sponsorship payment it never sends (its receipt is the
    deal's). Not built (report only); a fix is a small reorder, for Stage 2 or the owner.
  - Stage 0 `/legal` S1 (the late-payment notice's "FieldLogicHQ's fee isn't returned either.") was already in.
  - **Reviews:** `/marketing` (three words changed) and `/legal`
    (`docs/agents/legal/ONLINE_PAYMENTS_STAGE1_SESSION_A_REVIEW.md`: no MUST; frozen texts match the code). Its SHOULDs
    applied: the event dispute email names no one (Data Terms: no email names anyone coming); the bounced-debit notice says
    "emailed" only when the send went, with a third line when it failed; the summary says "Sections 4 and 6"; the release-day
    count checks live accounts only, and a count above 0 also switches off card-priced event sign-ups for those clubs until
    they agree again (stop and ask).
  - **RULED 2026-12-12 (owner: "I agree with legal's recommendation"):** the §10 sentence is folded into the unserved
    `2026-12-11` Payments Terms ("an open dispute (including a bank's question about a payment), or a bank debit still
    clearing"), sha recomputed. It was already true in the code and costs no second agreement.
- **Session B built on dev 2026-12-11 (O0-1, H1).** Cancel goes ahead while a card payment is disputed: everyone else is
  refunded, that family's refund waits (never asked of Stripe while the dispute blocks refunds), and its family gets the
  cancellation email in `/legal`'s held words. Take off and a withdrawal's yes still refuse. **Mig 634** (applied to dev;
  `scripts/online-payments-stage1-dispute-check.sql` passes, failed at T1 before): a lost dispute (or a cleared debit taken back)
  voids the payment's refunds not yet sent (pending without a Stripe id, waiting, Refund by hand; never succeeded, never one
  Stripe holds) and ends a voided cancel or take-off's sign-up; a win after the loss opens that refund again; the dispute and
  the reversal lock the sign-up before the record (Cancel's order). A win, or an inquiry closing, sends the waiting refund at
  once (`sendWaitingRefunds`; the sweep is the net). Screens: "Refund waits for the dispute" with H1's line on Who's coming,
  the sign-up window, Refund by hand and the family's page; the cancel window's own row (out of "Cancel and refund $X" and the
  balance line) and the after-press line. The lost-dispute notice, and a cleared debit taken back after a cancel (family email
  and notice), say the waiting refund didn't go. Words: `/marketing` (three changed), `/legal`
  (`docs/agents/legal/ONLINE_PAYMENTS_STAGE1_SESSION_B_REVIEW.md`, no MUST), `/accounting`
  (`docs/agents/accounting/ONLINE_PAYMENTS_STAGE1_SESSION_B_REVIEW.md`, no MUST: the books are right on every path; its lock
  order SHOULD applied). Also repointed three source-reading tests Session A's helper move had left failing.
  - **Lead 3 checked: TRUE, not fixed.** A won dispute recomputes an event payment's status from the tournament/league refund
    table, so a part-refunded event payment reads `paid` (`/accounting`: no amount reads it; at worst a refund press refuses
    over the switch or a dispute with nothing to send, until the next refund settles it).
  - **RULED 2026-12-12 (owner: "I agree with your recommendations"), all four as recommended; built in Session B2**
    ([ONLINE_PAYMENTS_DEEP_DIVE_STAGE1_SESSION_B_FINISH_PROMPT.md](../active/ONLINE_PAYMENTS_DEEP_DIVE_STAGE1_SESSION_B_FINISH_PROMPT.md)):
    (1) `/legal` SHOULD 1–3: three sentences of the unserved `2026-12-11` Payments Terms (Cancel
    refunds everything; a lost event dispute leaves the sign-up on the list; "no refund while disputed" without the Cancel
    exception) need the held-refund exception, sha recomputed, no new version. (2) `/accounting` SHOULD 1: a dispute LOST, then
    the event cancelled, then WON: the club keeps the family's money for a cancelled event; recommended: reopen the cancel
    refund on the win (a take-off after a loss: a staff notice only). (3) `/accounting` SHOULD 2: a withdrawal's part refund the
    loss voided is not reopened on a win; recommended: a staff notice. (4) `/accounting` NOTE: one line in the cancel window
    that the held amount needs balance cover if a win sends it.
  - **`/review` 2026-12-12 (part 1 of the finish prompt), four lenses; nothing Critical or High.** Proved against PROD's live
    bodies (schema read): `online_payment_dispute_apply` differs only by the sign-up lock; `online_payment_reverse` only by
    that lock, the void block and `refundsVoided` in its reply. **Fixed:** (a) after a win, a refund Stripe refuses (by hand)
    now still emails the held family, as the sweep does (`sendWaitingRefunds` calls `emailIfOwed`); (b) the dispute read
    (`disputedPayments`, `lib/refund-guard.ts`, shared by every refund path) is chunked and paged, so a large event's Who's
    coming and cancel window never lose it to a too-long request; (c) Cancel's swallowed dispute read now logs; (d) the check
    gained T8 (a replayed loss changes nothing). **Left for B2 (not ruled; to the owner with B2):** (5) a refund Stripe
    accepted in the moment a lost dispute (or a put-back) voided its row stays void with no record; narrow (the dispute's
    own open notice must have been missed) and older than Session B through put-back; recommended: a staff notice when an
    answer comes back void after Stripe made the refund; (6) the held cancel email says "your payment of $X … in full" where
    $X is the refund, which is less than the payment after a part refund (`/legal`, `/marketing`); (7) the check does not yet
    cover a voided `waiting` refund, `late_payment` left alone, a voided withdrawal leaving its sign-up, a take-off reopened on
    a win; (8) the win's reopen does not ask that the event is still cancelled: after a put-back the sign-up is still ended,
    so the refund is consistent, but B2 item 2's "event cancelled" rule should be decided for both paths together; (9) no
    unit row for the `waits_for_dispute` status in `tests/unit/event-signup-views.test.ts`.
  - **Session B2 committed `56bf627c3` 2026-12-12.** Owner asks at its start, both as recommended: **(5) a staff notice**
    (books unchanged) and **(8) refund anyway** (no reopen asks that the event is still cancelled). Built: (1) Payments Terms
    `2026-12-11` edited in place while unserved, sha recomputed: Cancel during a dispute holds that one refund; a lost event
    dispute ends a sign-up whose refund waited; a new §7 bullet on lost-then-won (`/legal`'s words; addendum draft 0.3).
    (2) **Mig 635** (applied to dev): `club_event_dispute_won` also opens a cancel refund for a sign-up Cancel ended after the
    loss, locks the sign-up first, and never reopens a void refund that carries Stripe's id; a sign-up taken off after the loss
    gets a staff notice. (3) A withdrawal's refund the loss voided: a staff notice with its amount, never while a cancel or
    take-off refund covers it. (4) The cancel window's balance line for held refunds. (5) A refund Stripe made just as it was
    voided keeps Stripe's id on the void row and tells the events group (the cause read by the void's own moment); a win after
    it tells the club to book it. (6) The held email names the refund, not "your payment … in full". (7) The check covers
    T6 after a put-back and T9–T18. (8) The family's refund email after a put-back has its own subject and words (it no longer
    goes silent: `emailIfOwed` asked for a cancelled event). (9) Two `waits_for_dispute` rows. **Also fixed (`/accounting`
    B2 SHOULD 2, older than B2):** a void refund's answer no longer emails the family "couldn't send your refund". Reviews:
    `/marketing` (voice edits taken), `/legal` (`docs/agents/legal/ONLINE_PAYMENTS_STAGE1_SESSION_B2_REVIEW.md`, no MUST,
    re-check approved), `/accounting` (`docs/agents/accounting/ONLINE_PAYMENTS_STAGE1_SESSION_B2_REVIEW.md`, no MUST, three
    SHOULDs applied; books right on every path, run on dev with a taxed event). **Left (reported, not built):** a refund that
    lands during the loss books no lines and the win restores the loss's lines in full, so income reads high by that refund
    (older than B2); the check asserts no ledger totals yet; a cancelled sign-up the club then takes off gets the "taken off
    after the loss" notice; a dashboard refund made while the payment reads taken back is not booked; a withdrawal voided by
    a loss tells the club nothing at the loss itself (`/legal`, the family's page unchecked).
- **Session C built on dev 2026-12-12 (O0-4 to the drawing, R1–R6; P1).** The team's record gains a "Not in the record"
  group between Received and Still due, shown for a team no longer accepted too (the Payment section now opens for one with
  such a payment, without Still due or Record a payment). Each row says why it couldn't be recorded (from the stored
  failure), what the card was charged, fee included, and offers "Refund the card payment" from its menu; the confirm says the
  amount, the bank or card, the fee going back, whether the book takes a line, and who is emailed (no note box). A refunded
  row stays, struck through. The team list carries an amber "To refund" chip until it is refunded. The staff notice opens the
  record at the row with the confirm open; for a removed team it opens the same confirm over the Teams list, and says no
  email goes (tell the coach). The payer's pay page reads P1's line, checked before "not accepted". **Mig 637** (applied to
  dev; `scripts/online-payments-stage1-o04-check.sql` failed at T1 before, passes after; the Stage 0 check still passes):
  a never-recorded team payment's fee refund books its "Processing fee refunded" line only where the tournament keeps a book
  (`/accounting` M1); prod after 632. A payment Stripe took a different amount for offers no door and says to refund it in
  Stripe (`/accounting` S2). Reviews: `/marketing` (three changed), `/legal`
  (`docs/agents/legal/ONLINE_PAYMENTS_STAGE1_SESSION_C_REVIEW.md`, no MUST), `/accounting`
  (`docs/agents/accounting/ONLINE_PAYMENTS_STAGE1_SESSION_C_REVIEW.md`, M1 and S2 applied).
  - **RULED 2026-12-12 (owner: "I agree with your recommendations"), not built:** `/legal` SHOULD 1, a §6 bullet in the
    unserved `2026-12-11` Payments Terms for a team payment we can't record (the club refunds it; the fee follows §4),
    edited in place, sha recomputed. `/accounting` S1: when the club paid the fee, a never-recorded payment's refund books
    one "Payment processing" line for the fee (with mig 637's book test), and the confirm says so.
  - **Left:** `/accounting` S3 (unverified): a payment refunded in Stripe's dashboard first may still read "to refund".
    Staff confirm's refund-timing line says "Their card company" / "their bank" (the drawing's "Your" was the payer's
    sentence, read by staff).
- **Found on the way:** a refund made while a dispute is open already waits and goes out once the dispute closes, so the
  flexible Cancel needs only the lost-dispute database fix and a removed refusal. The team's record hides its Payment
  section for a team no longer accepted, the very case that makes an unrecorded payment. A deleted team's refund sends no
  email. A lead: a won event dispute may set the payment's status from the wrong table.

### Stage 2 — One vocabulary and format

`/marketing` first, then the mechanical changes, then `/docs`.

- [x] D7 to D19 as listed in §3.5, each to the kept form (D17 narrowed by W1: no change).
- [x] D12 with A8: "Your card company decides when it shows" on every path. `/legal` set the events wording; it confirms
      the sentence for tournaments and house league.
- [x] D21: the part-refund sentence on the two payer pages, after B11.
- [x] Help brought to the tournament standard on house league and events (U9), and the three stale help claims fixed
      (§3.4). Session C, 2026-12-12; see "Session C built".
- [x] Unused words removed from the events word file (§3.4).

Build prompt: [ONLINE_PAYMENTS_DEEP_DIVE_STAGE2_BUILD_PROMPT.md](../active/ONLINE_PAYMENTS_DEEP_DIVE_STAGE2_BUILD_PROMPT.md) (Sessions A, B, C).

- **RULED 2026-12-12 (owner, Session A, all as recommended):**
  - **W1 (D17):** house league keeps "Your sign-up" (the button opens the whole sign-up, which can hold several children;
    the signed-in-family drawing ruled one such button); tournament emails keep "Pay now". D17 is narrowed to that.
  - **W2 (D10):** the one word for money still owed is **"Still owing"**. Accounting's "Outstanding" column is not a
    payment-path word and stays.
  - **W3 (D19):** a paid, refunded, started, returned or marked-received day shows **the year only when it is not this
    year**, through one shared helper (the rule exists today as three copies: `regDay`, `PayBlock`'s `clubDay` and
    `league-registration-state`'s `clubDay`). Events' record days and the tournament team record move to it; the moment of
    payment keeps its full stamp.
  - **W4 (D18):** an amount on a payment or refund **row or its window** (the confirm, the receipt line, the toast) always
    shows cents; list cells, summaries, prices and totals keep "$150" when whole.
  - **W5 (D12):** A8 covers every path, sponsorships included, and the sponsor-refund sentence of the unserved `2026-12-11`
    Payments Terms (edited in place by `/legal`, closing O-S7).
  - **W6 (D13 against P1):** D13 wins everywhere. P1's last sentence takes the events form; a page with no contact names the
    club or organizer instead of going silent.
  - **Stage 1's carried items:** L4 rides Session B as its one small code fix. The owner also put **L1** (check first,
    report, then a wording or timing fix), the **late event fee-return words** and **L2** into Session B. L2 is a money
    rule (which payment a price correction refunds), not vocabulary: it goes last in Session B as its own item and through
    `/accounting` before it is built. P2 keeps its own session; `/accounting` S1 goes to Stage 4; S3 stays a report-only
    check; Lead 3 goes to Stage 5.
  - **Also ruled 2026-12-12, from the `/marketing` pass (all as recommended):** (i) the no-contact questions line is
    **"Questions? Contact {club}."** on every path, events included: "Questions? Reply to this email." is false there (with
    no contact the email has no Reply-To and its own footer says "Replies to this email won't reach anyone",
    `lib/email-club-identity.ts:250`-`:257`; events say both today). (ii) D9 narrowed: tournament check-in's one-tap
    "Mark paid" and house league's family "Record a payment" stay (each is a different act). (iii) "pay online by card"
    drops "by card" where the pay page may also offer bank debit.

#### Stage 2 kept sentences (Session A, 2026-12-12; Session B copies them verbatim)

`/marketing` wrote them (working notes: none kept; this table is the record); `/legal` read every payer row
(`docs/agents/legal/ONLINE_PAYMENTS_STAGE2_SESSION_A_REVIEW.md`, Parts 1 and 2: no MUST). Line numbers opened 2026-12-12.
Identifiers never change. "P" = a payer reads it, "S" = staff only.

| Item | Where (file:line) | Today | Kept |
|---|---|---|---|
| D7 S | `house-league-money-words.ts:736` `CARD_REFUND_WORDS.record.pill.pending` | Pending | Refund on its way |
| D7 S | `:711` `cell.pending` (tail after "· ") | pending | refund on its way |
| D7 S | `:728` `cell.correctedPending` | … · pending | … · refund on its way |
| D7 S | `:804` `history.pending` (line begins "Refunded {booked}") | … · pending | … · on its way |
| D7 S | `:850` `money.toTargetPending` (missing from the prompt) | … · pending | `${bank ? 'To the bank account' : 'To the card'} · refund on its way` |
| D7 S | `online-payment-words.ts:944` `TEAM_ROW_WORDS.refundPending` | Refunding to card… / Refunding to the bank account… | Refund on its way to the card / Refund on its way to the bank account |
| D7 S | `:949` `refundPendingPart` | Refunding {amount} to card… | Refund of {amount} on its way to the card (… to the bank account) |
| D8 S | `club-event-refund-words.ts:273` `pills.takenBack` (keyed on the rail) | Taken back | bank debit: Returned by the bank · card: Taken back by the bank |
| D8 S | `:277` `takenBack.line` (keyed on the rail) | The bank or card company took this payment back. It’s reversed in your books. | bank debit: The bank returned this payment after it cleared. It’s reversed in your books. · card: The bank took this payment back, and the club lost the dispute. It’s reversed in your books. |
| D8 S | `:311` `takenBackTitle` (bank debits) | …bank payment for {event} was taken back after it cleared | `${possessive(name)} bank payment for ${event} was returned after it cleared` |
| D8 S | `:313` `takenBackBody` | The bank took back … | The bank returned {amount} on {day}. The payment is reversed in your books. … (rest unchanged) |
| D8 P | `:371` `mine.takenBackTitle` (keyed on the rail) | Payment taken back | bank debit: Returned by the bank · card: **Taken back by your card company** (`/legal` SHOULD) |
| D8 P | `:372` `mine.takenBack` (bank debit only; card keeps today's) | … | Your bank returned {amount} on {day}, after it cleared. Your sign-up stays as it is while {club} decides what happens to it. If you have questions, contact {club}. |
| D8 P | `:140`-`:146` the family's email, and its `cancelled` variant (bank debit only) | … taken back … | subject: Your bank returned your payment: {event} · body: Your bank returned your {amount} payment to {club} for {event} on {day}, after it cleared. {club} has been told … (rest unchanged) |
| D8 P | `online-payment-words.ts:1157` `reversedBody` | Your bank reversed … | Your bank returned the {total} debit after it cleared, on {day}{reasonFull}. Receipt {receiptNo} no longer counts, so {owesAgain}. |
| D8 P | `:1160` `receiptReversedLine` (title "Returned by the bank" stays) | Reversed {day} … | Returned {day}. This receipt no longer counts. |
| D8 P | `:1562` `reversedLead` | Your bank reversed … | Your bank returned a {total} payment to {club} after it cleared, on {day}. |
| D8 S | `:1206` staff notice body | … The bank took it back on {day}. | {receiptLead}. The bank returned it on {day}, after it cleared. |
| D9 S | `registration-words.ts:236` `record` | Record | Mark received |
| D9 S | `:237` `recordOther` | + Record a different amount | + Mark a different amount received |
| D9 S | `:238` `recordTitle(what)` | Record the {what} / Record a payment | `Mark the ${what.toLowerCase()} received` / Mark a payment received |
| D9 S | `:240` `paidOn` | Paid on | Date received |
| D9 S | `:241` `how` | How it arrived | How |
| D9 S | same file `dateError` / `futureError` | Choose the date the payment arrived. / A payment can’t be dated in the future. | Choose the date received. / A payment can’t be received after today. |
| D9 S | `TeamPayments.tsx:730` aria-label | `${W.record} ${label}` | `W.recordTitle(label)` |
| D9 | left | check-in "Mark paid", bulk "Mark … paid?", H family "Record a payment"; coach dues "How it arrived" (coach money) | unchanged (ruling ii) |
| D10 S | `registration-words.ts:235` `stillDue` (heads `TeamPayments.tsx:722`) | Still due | Still owing |
| D10 S | `club-event-team-bill-words.ts:31` `outstanding` | Outstanding | Still owing |
| D10 | left | H email "There’s still a payment due on your sign-up." (`league-pay-words.ts:135`); Accounting's "Outstanding" | unchanged |
| D11 S | `club-event-paid-words.ts` new `whosComing.howCell = { ...how, card: 'Online, card', bank_debit: 'Online, bank debit' }` | Card / Bank debit | Online, card / Online, bank debit, read by `WhosComing.tsx:434`, `:471` and `RefundByHand.tsx:49` only. `how` stays for the sentence at `WhosComing.tsx:740`-`:742` and the `<select>` at `:1013` |
| D12 P | `online-payment-words.ts:294` `REFUND_BLOCK_WORDS.arrives`, card branch (bank unchanged) | It can take 5 to 10 business days … | Your card company decides when it shows. |
| D12 P | `:377` `ONLINE_EMAIL_WORDS.refundAmount` (no reader found: reword or delete) | … 5 to 10 business days … | {amount} refunded to {card} on {date}. Your card company decides when it shows. |
| D12 P | `league-pay-words.ts:62` `refundEmail.amount` (no reader found: reword or delete) | … | {amount} is on its way back to the card. Your card company decides when it shows. |
| D12 S | `online-payment-words.ts:1072` `REFUND_WORDS.goesToCard` | … and can take 5 to 10 business days … | `${both ? 'Either way it' : 'It'} goes back to the card, ${card}. The team’s card company decides when it shows.` |
| D12 S | `:1019` `UNRECORDED_WORDS.opening` (already "Their", not "your": the prompt was stale) | Their card company … / their bank … | The team’s card company decides when it shows. / the team’s bank decides when it shows |
| D12 S | `house-league-money-words.ts:486` `cardArrives`, `:563` `lowerCardSub` (sub-labels, no full stop) | Can take 5 to 10 business days | The family’s card company decides when it shows |
| D12 S | `:761` `reachedSub`, card branch | … | The family’s card company decides when it shows. |
| D12 S | `club-sponsorship-deal-words.ts:725` `refundTarget` | … | Either way it goes back to the card, {card}. The sponsor’s card company decides when it shows. |
| D12 S | `:748` `doneBody` (drop its `// DRAFT`) | … | {amount} is on its way to the card.{ We emailed {email}.} The sponsor’s card company decides when it shows. |
| D12 S | `:755` `reachedSub` | … | The sponsor’s card company decides when it shows. |
| D12 | help (`house-league.tsx` ~`:1841`, `:1887`, `:2067`; `tournaments.tsx` ~`:1304`) | 5 to 10 business days | Session C (`/docs`), same rule; missing from the prompt's list |
| D13 P | new `payerQuestions(club, contact)` in `online-payment-words.ts` | — | contact: `Questions? Write to ${contact}.` · none: `Questions? Contact ${club}.` (page and email alike) |
| D13 P | `online-payment-words.ts:372` `ONLINE_EMAIL_WORDS.questions` | Questions about this payment or a refund go to {club}: {contact}. | `payerQuestions` |
| D13 P | `:381` `refundQuestions`, `:383` `refundQuestionsClub` | Questions: {contact}. / Questions go to {club}. | deleted; `online-payment-receipt.ts:215` and `online-refund-email.ts:216` call `payerQuestions` |
| D13 P | `online-payment-receipt.ts:399` inline `Questions: ${face.contact}.` | … | `payerQuestions` with a contact; `null` with none (the footer already speaks) |
| D13 P | `online-payment-words.ts:802` `PAY_WORDS.questions` (label over the address row) | Questions about this payment? | Questions? Write to |
| D13 P | tournament pay page with no contact (`TeamPayContent.tsx`, silent today) | — | Questions? Contact {organizer}. |
| D13 P | `league-pay-words.ts:26` `endedQuestions`, `:122` `finishedQuestions` | Questions go to {club}: {contact}(.) | `payerQuestions` |
| D13 P | `league-pay-words.ts:63` `refundEmail.questions` (no reader found) | Questions: {contact}. | delete, or `payerQuestions` |
| D13 P | `online-payment-words.ts:875` P1 `unrecorded` | … {club} will refund it. Questions go to {contact or club}. | … {club} will refund it. {payerQuestions(club, contact)} |
| D13 P | events `club-event-refund-words.ts:33` `questionsLine`, `:35` `askLine` (ruling i; callers have `org.name`) | none: Questions? Reply to this email. / … | none: `Questions? Contact ${club}.` / `contact ${club}` (signature gains `club`) |
| D14 P | `online-payment-words.ts:865` `PAY_WORDS.error.linkInvalid` | This payment link doesn’t work. Ask the organizer … | This link no longer works. Ask the organizer to email you a new one. |
| D14 P | `league-pay-words.ts:42` `LEAGUE_PAY_WORDS.error.linkInvalid` | This payment link doesn’t work. Ask {club} … | This link no longer works. Ask {club or "the club"} to email you a new one. |
| D14 P | `club-sponsorship-deal-words.ts:619` `DEAL_WORDS.page.notFound` (drop `// DRAFT`) | This link doesn’t work. Ask the club for a new one. | This link no longer works. Ask the club for a new one. |
| D15 S | `online-payment-words.ts:915` `cause.notTaking`; `online-payment-receipt.ts:377` toast | … isn’t taking card payments right now | … isn’t taking online payments right now(.) |
| D15 P | "pay online by card" → "pay online" (ruling iii): `email.ts:370`, `:406`, `:576`; `RegisterContent.tsx:231`-`:232`; `league-pay-words.ts:88`-`:89`; staff tiles `online-payment-words.ts:414`, `:573` | … pay online by card … | … pay online … |
| D15 | left (each means a card): dispute and bank-question lines, "per card payment · per bank debit", "A card payment for X couldn’t be recorded" (bank twin beside it), sponsorship card lines (sponsors pay by card only), comments | — | unchanged. Session B checks `house-league-money-words.ts:169` ("A card payment comes off only by a refund"): if the undo guard also stops a bank debit, it reads "An online payment comes off only by a refund." |
| D16 S | `online-payment-words.ts:477` `PAYOUTS_WORDS.before.whoLabel` | Who pays it | Who pays the processing fee (as `record.feeEditLabel`, `:513`) |
| D17 | — | — | Narrowed by W1: no change |
| D21 P | new `REFUND_STANDS_WORDS.refunded(amount, day, stands)` in `online-payment-words.ts`; `WITHDRAW_WORDS.mine.refunded` wraps it; `PayBlock.tsx:108`-`:118` imports it (no import cycle) | Refunded $X on {day}. Still paid after this refund: $Y. | the same sentence, moved. Whole-refund title "Refunded to card, {day}" reads the same way: left |
| Fee return S | `our-fee-record.ts:262` `creditsNoRecord` | A late refund returned our fee but has no credit record | A late event refund has no fee-return figure |
| Fee return S | `:263` `creditsNoRecordWhy` | … | We keep our fee on a late event refund now, so this is a refund made before that change, or one where Stripe could not be read when it settled. If our fee came back at Stripe, press Record from Stripe to write its credit. |
| Fee return S | `feeReturnWords('nothing_returned')` (~`:318`; **retired by Stage 4 A4, 2026-12-14**: none returned is now recorded as kept, `recorded_kept`) | … | Stripe shows none of our fee returned on this refund. Nothing was changed. If it was meant to go back, return it in Stripe’s dashboard, then press this again. If it was not, nothing is owed. |
| Fee return S | `feeReturnWords('partial_return')` | … | Stripe shows only part of our fee returned on this refund. Nothing was changed: a recorded figure cannot be topped up later. If the rest was meant to go back, return it in Stripe’s dashboard, then press this again. |

- **Session B built on dev 2026-12-12** (its commit names "Stage 2 Session B"): every row of the table above except D17 (narrowed,
  no change), plus L4 (a payment with no address gives its receipt claim back) and the late-event fee-return words. Notes from
  the build, each against the code: D12's two unread words (`ONLINE_EMAIL_WORDS.refundAmount`, `LEAGUE_PAY_WORDS.refundEmail.amount`
  and `.questions`) were deleted, not reworded. D13: `payerQuestions` is the one line; the events' `questionsLine`/`askLine` take
  `club` and say the same sentence; ruling i also reached two events lines the table did not list, `releasedEmail.body` and
  `cancelHeld` (now "If you have already paid, contact {club}."), and `failedEmail.questions`. D15: house league's undo refusal
  reads "An online payment comes off only by a refund." (the guard, migration 387 `club_league_money`, refuses any line linked to
  an online payment, bank debit included). D8: the staff `takenBackCancelledBody` also says "returned" (a bank debit only). The
  event receipt's "Reversed {day}" line (`club-event-receipt-words.ts`) was left: not in the table, and it may name a lost card
  dispute. Two pre-existing hand-built possessives in the events refund words were fixed in passing (the possessive guard).
  Guard: `tests/unit/online-payments-stage2-words.test.ts`, every block green but Session C's help block.
  **Not run:** `check:layout -- --changed` (the shared tree's other sessions' CSS widened it to 389 screens, and the coach and
  club sessions had expired; renewing them signs everyone out, an owner ask). Session B's screens are named in the prompt.
- **Session B2 built on dev 2026-12-12** (its commit names "Stage 2 Session B2"), each against the code:
  - **L1:** a tournament team's part refund emails the team only once Stripe says succeeded (`bookTeamRefund` sends only with
    `succeeded`; the pending booking sends nothing; Stripe's event or the sweep's day-old re-read settles and sends, once,
    claimed). A failure after a pending booking now leaves the team with no wrong email. The staff toast already said "on its
    way" at pending. The record's "Team emailed" reads "—" while it is on its way (as a whole refund always did). A refund the
    club made in Stripe's dashboard as a part refund waits the same way. **House league: RULED 2026-12-12 (owner, as
    recommended): it keeps its own moment** (ruling 6; its refund rides inside the ending and price emails, and waiting would
    split each into two). Recorded as known and decided.
  - **D19 (W3):** one helper, `formatRecordDay` (`lib/timezone.ts`); `regDay`, `PayBlock`'s `clubDay` and
    `league-registration-state`'s `clubDay` read it. Moved to it: the tournament team record (row days, refund tags, the
    lowered-entry line, the pay-link line, dispute days) and its payment windows (started and cleared had always shown the
    year, now only when not this year); events' family payment path (Who's coming list and record, Refund by hand, the
    family's page, the event payment emails and notices: paid, started, returned, released, marked received, refunded, taken
    back, refund started). Events lose the weekday on those days. **Left, on purpose:** receipts, credit notes and team-bill
    documents (a document prints its full date), event team bills (club-to-team money, not this project's three paths), event
    and deadline days, and days that are not money (asked, signed up, withdrawn, list sent). Who's coming's list `day` moved
    whole, so its deadline cells gain a year only when it is not this year.
  - **D18 (W4):** the tournament record's `formatPaymentMoney` always shows cents (payment and refund rows, the remove
    confirm, the not-recorded row); the entry fee, its lowered line and the Still owing rows moved to `formatMoney` ("$475").
    House league's `formatLeagueMoney` takes `{ record: true }`: every amount in the End, Receive, Undo, Whose and card-refund
    windows, the refund confirms and toasts, the row menu's refund hints, the record's history lines, the price window's
    refund (never the price), and the route's refund messages. Left: list cells, the season and money pages' figures, prices,
    pay-link emails, the Fee cell and its tips.
  - **L2:** through `/accounting` first (`docs/agents/accounting/ONLINE_PAYMENTS_STAGE2_L2_REVIEW.md`: books right, newest
    first, mixed rails fine; MUST built: cap and spend from one read, each refund keeps its database cap). A price correction
    spreads its difference across the child's online payments, newest first, each capped at what is left; it waits while a
    refund for the child is still on its way (found in the build: otherwise a reopen took the in-flight amount again from an
    older payment); the family gets one email per payment refunded, including a refund an earlier stopped run booked (the
    refund email is one payment's). The ending's part refund keeps the newest payment only. **Open (SHOULD, words):** the price
    window names one target (the newest line's card or bank); with a card and a bank debit both refunded it names one.
  - Guard: `tests/unit/online-payments-stage2-words.test.ts` gains L1, L2 and W3/W4 rows; every block green but Session C's
    help block. **Pre-existing, not B2's:** `board-ready-stage5-p4-s5-a2.test.ts` "no later migration re-creates the reversal"
    fails on migration 634 (Stage 1 Session B). **Not run:** `check:layout -- --changed` (owner ask: the coach and club test
    sessions had expired and renewing them signs everyone out). **Found, not fixed:** the family refund emails here are sent
    without waiting (`void`), the pattern `HOSTING_DROPPED_SENDS_FIX_PLAN.md` covers; an ending refunded across two payments
    may hit the same one-payment email limit (not checked).
- **Session C built on dev 2026-12-12** (help only; no code, no migration; the commit names "Stage 2 Session C"):
  - **The three stale claims, each read against the code.** (1) "Must be switched on for your organization" is gone from the
    tournament FAQ (answer and `answerText`) **and** from its second copy, the "Don't see Payouts?" note. (2) The Refund policy
    article lists **Club events** (shown once paid events are open, as `refundSourceShows` says). (3) The treasurer: the
    sentence that was wrong is the tournament topic's "The treasurer doesn't open Payouts"; the code lets the treasurer read
    the Payouts card state and Accounting › Payouts (`canSeePayouts`), never connect or change it. Reworded there and in the
    Settings Payouts paragraph (`org.tsx`); that paragraph now also names paid event tickets under what the fee choice covers.
  - **Stage 2's words in the existing help:** tournament record (Still owing, Mark received, Date received, How), refund
    timing on all three paths (the card company decides when it shows), "Refund on its way", "Returned by the bank",
    "This link no longer works", "pay online" without "by card", the part-refund email now waiting for Stripe (L1), a lowered
    price spreading across a child's payments (L2).
  - **New topics.** House league: *Turning on online payments: Payouts, the fee and the terms*, *A card payment that couldn't be
    recorded*, *When a refund doesn't reach the card*, plus the who-does-what line and the fee-on-refund rule on the refund topic.
    Events: *When a card payment is disputed*, *The processing fee when you refund*, *Payouts, and where event money shows in
    your books*. Tournaments: the "Not in the record" group and its refund door, in the refund-trouble topic and a pointer from
    paid twice; the delete-a-team answer (a team with money is rejected, never deleted; the same for its division).
  - **Fee on a refund, said once per path.** Tournament and house league: the family's fee goes back when the club ends it
    (box on for a decline or release, off when the family asked to leave) and **always** for a payment that couldn't be recorded
    (A2). Events: whole refund includes it; a withdrawal's share is a box, off by default; a late or unrecordable payment
    refunds it all. FieldLogicHQ's own fee is never returned on any path.
  - **Corrected against the code:** the house league line saying a declined card could leave a payment unrecorded (a declined
    card creates no payment; the real reasons are listed now); the events line saying a dispute has an **Answer in Stripe**
    button on the sign-up (it has none: the answer is made in Stripe and the sign-up keeps reading paid).
  - **Found, not fixed (words and screens, for Stage 3 or 5):** (a) the event dispute email says "The sign-up has the facts to
    copy" (`online-payment-words.ts` ~:1531, button "Open the sign-up") and nothing on an event sign-up has facts to copy: a
    `/marketing` fix, or events get the dispute block (a screen: Stage 3). (b) The house league price window names one refund
    target and says nothing of the spread across two payments (the SHOULD already recorded under L2). (c) Platform-admin's own
    plan-refund lines keep "5 to 10 business days" on purpose (our own refunds, not A8).
  - **Not run:** `check:layout -- --changed` (renewing the test sessions signs everyone out: owner ask; help text is not a
    screen change, so the risk is the Stage 2 words, which Session B named). `/legal`: no email or notice sentence changed in
    this session. Typecheck: clean (run with a raised heap; the default heap runs out on this repo). Guard: `online-payments-stage2-words.test.ts` now holds the help (33 of 33).
- **L1, checked 2026-12-12 (report, not built; owner call):** TRUE for a tournament team's **part** refund. `applyStripeRefund`
  books it and emails the payer while Stripe still shows it pending (`online-payment-landing.ts:1892`-`:1898` → `bookTeamRefund`
  → `sendRefundEmail`), and the email reads as done ("… was refunded", block label "Refunded"). A later failure raises only a staff
  notice (`teamPartRefundFailed`); the payer is never told. A team's **whole** refund emails only once Stripe says succeeded
  (`:1900`). House league sends at the same pending point and never tells the family of a failure, by its own ruling 6. Events
  also send at pending but follow up with "About your payment for {event}" on a failure (`tellRefundFailedOnce`).
  **RULED 2026-12-12 (owner, as recommended):** the team part refund's email waits for Stripe's succeeded, as the team's whole
  refund on the same path does. Built in Session B2. House league keeps its moment (ruled 2026-12-12, see "Session B2 built").
- **Found, not Stage 2's (recorded for `/accounting` and a later stage):** the late-event fee-return door can never record
  "kept". When Stripe shows none of our fee returned, it refuses and writes nothing, so a refund whose Stripe read failed
  at settle time stays on the owner's list and keeps the return export closed. Under S0-6 the answer is "0, kept": a code
  change. `/legal`'s SHOULD 1 bullet is tournament teams only, because house league's unrecorded line tells the family only
  that the club is checking it; widen it if house league gets the same refund door. A `/design` note: the team record now
  has "Mark paid · $475" and "Mark received" close together.

### Stage 3 — Set-up you can find

Visible changes, so `/design` draws them first and the owner rules the drawing.

- [x] U1 to U8 as listed in §3.7 (Sessions B, B2, B3; help in Session C).
- [x] D28: a pointer to Payouts on the Events screens (Session B).

Build prompt: [ONLINE_PAYMENTS_DEEP_DIVE_STAGE3_BUILD_PROMPT.md](../active/ONLINE_PAYMENTS_DEEP_DIVE_STAGE3_BUILD_PROMPT.md) (Session A draws first).

- **Session A drawn 2026-12-12** (no code): https://claude.ai/artifact/4pQxntAj462Re83DDFzBVu, saved copy
  [ONLINE_PAYMENTS_STAGE3_DRAWING.html](../active/ONLINE_PAYMENTS_STAGE3_DRAWING.html). Nine tabs; `/design` pass applied (one chip in
  place of Paid on a disputed sign-up; specimens re-laid so none clips). Every new sentence is a DRAFT owed to `/marketing`,
  and the terms notice (U4) and the events-terms staff line to `/legal`, at the start of Session B.
  - **What the drawing proposes, in words** (so this plan reads without the page):
    - **U1 / D28:** no card moves. A club sees one Payouts card (Organization › Settings on League/Club; Settings & access ›
      Payouts on Tournament Plus); Accounting › Payouts is the list of money sent to the bank, a different thing. The owner's
      quiet line (`PayoutsStatusLine`, same words) is added to the **Events list**, owner only, while payouts are not set up
      and priced events are open.
    - **U2:** (a) the event price section, payouts not set up, owner only: one hint "Set up payouts and families pay by card or
      bank debit when they sign up, instead of holding spots. Set up payouts"; (b) payouts connected, everyone who edits events:
      "Families can't hold spots and pay you later while payouts are connected."; (c) the set-up window gains a "Priced events"
      section (club home, priced events open); (d) the Disconnect question says priced events go back to Hold my spots.
    - **U4:** the event window's foot already names the event-ticket terms (`paidNotReady`). Only the Payouts card's terms
      notice, its item and its email change: "Online payments stay on, but priced event sign-ups stay closed until you agree."
      Club home with priced events open only; Tournament Plus keeps today's sentence.
    - **U3:** the treasurer's line, same component and words, shown to whoever can refund in that program, on its working
      screen (Teams, house league Money, the Events list), only while cards are off (paused, refund-policy pause,
      disconnected, plan ended; on Events also "Priced event sign-ups are closed until the owner agrees to the new payments
      terms."). Not shown when taking payments, when still on with a deadline, or when not set up. Build note: the payouts
      route answers 403 to these readers today, so a state-only read is needed.
    - **U7:** a "Who does what" disclosure, closed by default, at the foot of the Payouts card, written by job (the owner;
      refunds; seeing the state; alerts), corrected per Stage 2 Session C; the same lines in the Payouts help.
    - **U5:** one line on the Refund policy card, the set-up window's Refunds section and the Tournament Plus policy box:
      "FieldLogicHQ shows your policy to payers. It doesn't apply it: you decide each refund." The refund-policy pause notice
      goes to the owner only.
    - **U6:** a hint under the tournament Fees & payments card's Fee model, worded by Payouts state and by owner/non-owner;
      absent for "Not tracked here".
    - **U8:** five of the seven words already sit beside their plain line (Payouts, Held by Stripe, Bank asking, Entry lowered
      — not in the product — and Not tracked here). Two change: a line under **Refund by hand** ("Money the club sends back
      itself, by e-transfer, cash or cheque. Send it, then open the row and press Mark refunded."), and the team-bill books
      row loses the coaches-portal word "Club tab".
    - **Carried in:** the event dispute block (Ask 1), P2 (Ask 4), the team record's "Mark paid · $475" beside the Still owing
      rows' "Mark received" (Ask 5). The house league price window's L2 words go to `/marketing` in Session B (words only).
- **RULED 2026-12-12 (owner, "all 5 as recommended"; the drawing's other proposals stand as drawn and described above):**
  - **Ruled — Ask 1, the event dispute block:** the shipped dispute block and its chip on the event sign-up (Who's coming),
    as on tournaments and house league. The chip takes the Paid pill's place while open; the list's Payment column shows it.
    A build: the dispute read gains the event flow. The owner's dispute email keeps its words; its button opens that sign-up.
  - **Ruled — Ask 2, Who does what:** a disclosure at the foot of the Payouts card, closed by default, with the four lines
    by job; the same lines in the Payouts help topic (Session C).
  - **Ruled — Ask 3, the staff line:** only on each program's working screen (Teams, house league Money, the Events list),
    only while cards are off, for whoever can refund in that program. Nothing new on a working day.
  - **Ruled — Ask 4, P2:** keeps its own session, written as **Stage 3 Session B2**, after Session B.
  - **Ruled — Ask 5, the team record:** "Mark paid · $475" is removed from the Payment head wherever the Still owing rows
    show; it stays for a team with no fee schedule; tournament check-in's one-tap Mark paid is untouched.
  - **Ruled — the Stage 2 walk:** folded into the Stage 3 walk (owner 2026-12-12, "fold the Stage 2 walk into Stage 3").
    Session C's one owner walk carries the Stage 2 steps (the words, days and amounts on all three paths, the part-refund email
    waiting for Stripe, a price correction across payments) beside Stage 3's.
- **Session B built 2026-12-12** (dev, uncommitted until the owner's yes; guard `tests/unit/online-payments-stage3-setup.test.ts`, 16 checks):
  - **D28 / U1:** the owner's quiet line (`PayoutsStatusLine`, same words) on the Events list, under the header, only while paid
    events are open and payouts are not set up.
  - **U3:** the same component gains a staff audience (`program`: tournament, league, event) on Teams, house league Money and the
    Events list, shown only while cards are off (paused, refund-policy pause, disconnected, plan ended; on Events also the
    event-terms state). It reads a NEW state-only route, `GET /api/admin/payouts/state` (state, isOwner, the disconnect day,
    where the policy is written; nothing else), open to whoever refunds in that program and to the owner and treasurer. The card's
    route is unchanged (still 403 to them). Pure reading: `lib/online-payment-staff-state.ts`. Judgement call: the disconnect
    DAY rides the read because the treasurer's ruled words name it; no bank, terms, names or deadline.
  - **U2:** the price section's owner hint with a "Set up payouts" link (opens a NEW TAB so the event being written is not
    lost: a deviation from the drawing, which drew a plain link), the connected line, the set-up window's Priced events section,
    the Disconnect sentence. "Priced events open" = League/Club plan with Events and `paidEventsOpen()` (`pricedEvents` on the
    payouts read).
  - **U4:** the terms notice, item, email and reminder take the events variants when the club's priced event sign-ups wait on
    the terms (`eventTermsAgreed()`, never a copy of the comparison: /legal MUST 2); Tournament Plus keeps today's.
  - **U7:** "Who does what" in the payouts list's disclosure, closed, above Disconnect, both homes.
  - **U5:** the refund-policy line on the Refund policy card, the set-up window and the Tournament Plus box; the events version
    where the club has Events open (/legal MUST 1). The refund-policy pause item now goes to owners only; Stripe's still to the
    owner and the treasurer (one open copy per person and subject, as before).
  - **U6:** the tournament Fees & payments hint, from the same state read; points at Settings › Refund policy when that is
    what needs writing; absent for Not tracked here and on a plan without online payments.
  - **U8:** Refund by hand's line; the team-bill window's three "Club tab" strings.
  - **Ask 5:** the team record's head Mark paid needs a team with no fee line; Mark unpaid likewise; check-in untouched.
  - **L2 words:** the house league price window names both targets when the refund reaches a card and a bank account, and says
    when it spreads across payments (`priceRefundReach` in `lib/league-money.ts`: words only, never the amount).
  - Guards updated with reasons: `paid-events-switch-guard` census (+4 askers, each with its check), `online-payments-12c-review-fixes`
    (`toBankHere`).
  - **Not done in Session B:** `check:layout` (the test sessions have expired; renewing signs everyone out, so it waits for the
    owner's yes). **Left, not drawn:** the club-bill windows (`components/admin/kit/club/money/BillWindows.tsx` :271, :307) say
    "Club page" for the coaches' Club tab (/marketing note: a third name); /legal SHOULD 1, Payments Terms `2026-12-11` §13
    "Online payments stay on in the meantime" has no event exception (unserved: an in-place edit and a sha recompute, owner's call).

#### Stage 3 kept sentences (Session B, 2026-12-12)

`/marketing` wrote them (no working notes kept; this table is the record); `/legal` worded U4, the events-terms staff line and the
refund-policy line (`docs/agents/legal/ONLINE_PAYMENTS_STAGE3_SESSION_B_REVIEW.md`: two MUSTs, both built; no Terms or Privacy
change). "P" = a payer reads it, "S" = staff, "O" = the owner.

| Item | Where | Kept |
|---|---|---|
| U2 A O | event price section, not connected | Set up payouts and families can pay by card or bank debit when they sign up, instead of holding their spots. · link: Set up payouts |
| U2 B S | event price section, connected | While payouts are connected, families can’t use Hold my spots and pay you later. |
| U2 C O | set-up window | Priced events · Once payouts are connected, families pay for a priced event when they sign up. Hold my spots and paying the club directly are no longer offered. |
| U2 E O | Disconnect question | Priced events go back to Hold my spots: families sign up and pay the club directly. |
| U4 O | card notice (events variant) | The payments terms changed on {date}. Other online payments stay on, but priced event sign-ups are closed until you agree. Agree to the new terms before you set up payouts again or change who pays the fee. |
| U4 O | item (events variant) | FieldLogicHQ’s payments terms changed on {date}. Priced event sign-ups are closed until you agree. Other online payments stay on. |
| U4 O | email lead (events variant) | FieldLogicHQ’s payments terms changed on {date}. Until you agree, priced event sign-ups for {club} are closed. Other online payments for {club} stay on. |
| U4 O | email body (events variant) | Please read and agree to open priced event sign-ups. You’ll also need the new terms to set up payouts again, to reconnect, or to change who pays the processing fee. |
| U4 O | reminder lead (events variant) | You haven’t agreed to the new payments terms yet. Priced event sign-ups for {club} are still closed. Other online payments for {club} are still on. |
| U3 S | Events list staff line | [Needs attention] Priced event sign-ups are closed until the owner agrees to the new payments terms in Settings › Payouts. |
| U7 O | Who does what (League/Club) | The owner: Sets up payouts, chooses who pays the processing fee, writes the refund policy and answers disputes in Stripe. Only the person who set up payouts can sign in to Stripe. · Refunds: The owner, and whoever runs the program the payment was for: tournament staff for tournaments, the registration desk for house league, whoever has Events for events. The treasurer can refund events only if the owner has given them Events, and never tournaments or house league. · Seeing the state: The treasurer and anyone with Accounting see this card’s state and the payouts list. Anyone who takes payments sees one line on their own screen when cards are off. · Alerts: Stripe asking for something goes to the owner and the treasurer, except the reminder to write a refund policy, which goes to the owner alone. A payment or refund that needs a hand goes to the owner and whoever runs the program it was for. (The owner added to the last sentence by this session: `lib/money-notice-people.ts` tells the owners on every path.) |
| U7 O | Who does what (Tournament Plus) | The owner: as above · Refunds: The owner and whoever runs tournaments. The treasurer never refunds. · Seeing the state: The treasurer sees this card’s state. Without Accounting, only the owner sees the payouts list. · Alerts: Stripe asking for something goes to the owner and the treasurer, except the reminder to write a refund policy, which goes to the owner alone. A payment or refund that needs a hand goes to the owner and whoever runs tournaments. |
| U5 O | refund-policy line | FieldLogicHQ shows your policy to payers. It doesn’t apply it: you decide each refund. |
| U5 O | the same, Events open | FieldLogicHQ shows your policy to payers. It doesn’t apply it: you decide each refund, except for events. A cancelled event, a payer who withdraws after you move an event, and a payment that arrives after its spots are gone are refunded whatever your policy says. |
| U6 O/S | Fees & payments hint | not set up, owner: Teams can pay online once payouts are set up. {path} · not set up: Teams can pay online once the owner sets up payouts in {path}. · on: Teams can pay this fee online, from their pay link or Pay now. · off, owner: Online payments are off, so teams see your “How to pay” text instead of Pay now. {path} says what to fix. · off: Online payments are off, so teams see the “How to pay” text instead of Pay now. The owner fixes it in {path}. · plan ended, owner: Your plan no longer includes online payments, so teams see your “How to pay” text instead of Pay now. · plan ended: The plan no longer includes online payments, so teams see the “How to pay” text instead of Pay now. |
| U8 S | Refund by hand | Money the club sends back itself, by e-transfer, cash or cheque. Send it, then open the row and choose Mark refunded. |
| U8 S | team bill, books row / reference hint / coaches row | One line, {amount} out. It shows as Not filed in their books until one of their coaches who handle money files it. · The e-transfer reference or cheque number. It prints on the club’s ledger line and in {team}’s books. Don’t type a person’s name. · They see it as received in the team’s books |
| L2 S | house league price window | {Name}’s family paid {paid} online, some by card and some by bank debit. {diff} goes back to them the way each payment was made. · Refund {diff} to the card and the bank account · The card company decides when its part shows. The bank part arrives in about 3 business days. · {Name}’s price is now {price}. Refunded {diff} to the card and the bank account. · It comes back as separate refunds, newest payment first. The family gets an email for each. |

- **Session B2 built 2026-12-13** (on dev; guard
  `tests/unit/online-payments-stage3-clear-details.test.ts`). P2, "Clear personal details", to the ruled drawing:
  - **Owner calls at the build (2026-12-13, all as recommended):** (1) the door is on **every team that can't be deleted**:
    money on its record, OR any team of a finished tournament (the drawing's "no payments = it can be deleted" is false once a
    tournament is finished: every delete is refused there); (2) migration 640 applied to dev; (3) the closed-year books lock
    lets **only** a line's payer name be cleared (nothing else may change with it; setting a name stays refused); (4) a queued
    game-day reminder that can't be confirmed cancelled **stops the clear** (nothing has changed yet; staff try again).
  - **/legal** (`docs/agents/legal/ONLINE_PAYMENTS_STAGE3_SESSION_B2_CLEAR_DETAILS_REVIEW.md`): two MUSTs, both built: the coach's
    name on the club's ledger lines (`accounting_entries.payee_payer`, written by the landing as who paid) is cleared, open and
    closed years; our send log (`email_sends`) **stays** and the window says so (clearing it by address would stop a later
    rejection of the same coach's other team cancelling its reminder). Also built from it: the roster's submitted/confirmed dates
    reset; reminders cancelled for both addresses. Stays: `check_in_notes` (named in the window), `score_submitted_by_email` (a
    staff seat's address), the legacy claim email (0 rows on prod), the coach-link rows (Ask 2). No policy change to ship; one
    Privacy §9 and one Data Terms §10 sentence for the NEXT version.
  - **/marketing** renamed it **"Clear personal details"** (not "contact details": children's names, birth dates and answers go
    too; /legal finding 2). Words in `CLEAR_DETAILS_WORDS` (`lib/registration-words.ts`), every claim matched to the code.
  - **Built:** migration 640 (three `teams` columns for who and when; the lock exemption; `tournament_team_clear_details`, one
    transaction, service_role only); its own route `…/registrations/[regId]/clear-details` (GET = the door, POST = the clear;
    owners and unlimited admins only, `lib/team-clear-details.ts`): cancel queued reminders → the log line first (ids only) →
    close pay pages and stop the pay link → delete the team's stored files → the clear. Nothing is emailed. The record: the door
    above Delete in its own section; each cleared value reads "Cleared" (never "Email not provided"); "Cleared {day} by {name}."
    under the Team facts; the Delete refusal gains one sentence for whoever sees the door; the owner's activity log reads
    "Cleared personal details" with the team and tournament as its "To". `cancelQueuedEmailsFor` (`lib/email-sender.ts`)
    asks Resend each send's state first, because the log keeps a `sent` row for a delivered email too.
  - **Proven on dev, in rolled-back transactions:** the clear empties every listed field, stamps who and when, and refuses a
    second press (TC002); on a line in dev's closed fiscal year, clearing the payer's name is allowed and clearing it with an
    amount change is refused; a payment's payer email clears under the payment guard.
  - **Not done in Session B2:** `check:layout` (the test sessions have expired; renewing signs everyone out, so it waits for the
    owner's yes). Help is Session C's. **Release:** migration 640 goes to production after 637 and before this code.
  - **/simplify, then /review (5 lenses), 2026-12-13.** Fixed from the review: the reminder cancel reads only the last 31 days
    of sends (Resend schedules at most 30 days ahead; an old delivered send no longer blocks the clear for ever), a send Resend
    no longer holds counts as nothing queued, an answer naming no state fails closed; the Delete refusal points at the door only
    for a team not already cleared and not Our team, and a failed read leaves the sentence off instead of a 500; the door is
    tied to the team it was asked for (no flash on the next record); a second staff member pressing after a clear sees the
    record catch up, not an error; `admin-reads-capability-guard` knows `mayClearTeamDetails` as a gate; the dictionary's
    `teams.email` and `online_payments.payer_email` name the exception. Refuted: the record never got the stamp (it does, from
    `/api/registrations`' raw row); a reserve under the door on a finished tournament (no save pill there). **Owner calls
    from the review, RULED 2026-12-13 as recommended; migration 640 revised and re-applied to dev:** (1) every ledger line an
    online payment of this team landed on loses its typed payer (the landing wrote the coach's name as it stood that day, so a
    coach renamed since still leaves); by hand, only the coach's current name, compared trimmed of every kind of space; a linked
    payee never; (2) the closed-year exemption answers only the clear (a transaction-local flag set around its one ledger update).
    Proven on dev, in rolled-back transactions. **Accepted as known:** a schedule publish or a pay
    page finishing in the seconds a clear takes can queue a reminder or re-save a payer's email; a roster a coach submits after
    the clear adds names back; a coach with two teams in the club under one address loses the other team's queued reminder until
    the next publish; a clear that fails partway leaves its activity log line (the log is written first, house rule).
  - **Known limits, as built:** an answer to a question no longer asked disappears from the record once cleared (the record already
    hides an empty archived answer); "Cleared" shows on Coach and Email even if one was blank before (the record keeps no
    before-state).
- **Session B3 built 2026-12-13** (committed on dev that day, its commit names "Stage 3 Session B3"; guard
  `tests/unit/online-payments-stage3-event-dispute.test.ts`). Ask 1, the event dispute block:
  - **Found at the start (said out loud):** the owner's event dispute email already said "Open the sign-up" and already opened that
    sign-up (`eventNoticeHref`, `?signup=`, Stage 1 Session A). Step 4 was a guard, not a change; what the email promised and the
    sign-up lacked was the facts, which this session adds.
  - **/legal** (`docs/agents/legal/ONLINE_PAYMENTS_STAGE3_SESSION_B3_EVENT_DISPUTE_REVIEW.md`): no policy change, nothing emailed.
    MUSTs, all built: the record's own kept refund words, with its cancel-or-move line when kept (never today's); the event's
    refunds from `club_event_refunds` (the shared read asked only `online_payment_refunds`); never "receipt" (the family's copy
    instead); never a name of anyone coming (a count in the price's units). SHOULDs, built: "Signed up {day} by {contact}"
    (never "Paid by"); one line per refund made; the event and its day as bought.
  - **/marketing** (2026-12-13): the facts text and its fragments (`eventDisputeFactsText`, `factPolicyEvent`, `factCopy`,
    `factRefunds`); the tip's event ending ("The payment stays in your books until then."); the lost line `lostLineEvent` with
    the event's own "Taken back by the bank" pill and no "Owing again"; the phone caption in two words ("2 people, disputed" /
    "bank asking"); "family" kept in the open state's lines. Choices taken as recommended, open to the owner: the count in the
    price's units; "by hand" on a hand refund; the loss said once (the block, not the payment facts too).
  - **Built:** `readDisputes` gains the event flow (one record builder for every flow, so the reader rule lives once);
    `readSignupDisputes` (one event's disputes by sign-up, from the club's disputes, read beside the list); Who's coming's route
    attaches them behind the Events door, Copy for `canRefundEventOnline` and the answerer; the window mounts `DisputeBlock`
    (`team={false}`); the Payment pill and column show the chip in Paid's place while open, its sentence on tap (`disputeTip`,
    now shared with house league); a win reads Paid; a loss keeps the D8 pill and the block says it once. The "Signed up" day is
    the payment record's (made by the sign-up's own press), so the read never opens `club_event_signups` (the mig 586 guard).
  - **/simplify, then /review (4 lenses), 2026-12-13.** Fixed from the review: a payment refunded in full through part refunds
    names its newest refund's day (not only a "whole" one); a lost payment the club marked received again drops the pill and
    the "no longer marked paid" clause; "by hand" only when staff marked it; house league's chip sentence keeps whole dollars
    (the shared helper takes each path's format); the event reads carry the club's id. Accepted as known: the club's dispute
    list is read whole (as house league's), and the event page's cancel questions read the same route.
  - **Not done in Session B3:** `check:layout` (the test sessions have expired; renewing signs everyone out). Help is Session C's
    (the events help's dispute paragraph says today the sign-up has no block). No migration. Shared modules changed, so the dev
    server needs a restart before the browser test.
- **Session C built 2026-12-13** (help and the walk; no code, no migration; the commit names "Stage 3 Session C"):
  - **Help, each line read against the code** (`/docs` pattern, `keywords` and `searchText` for each). Events (`org.tsx`):
    *When a card payment is disputed* rewritten for B3 (the chip in Paid's place and its sentence, the phone caption, the block
    under the payment facts, Answer in Stripe for the person who set up payouts, Copy the facts for whoever opens Events and the
    owner, what the facts hold and never hold, the lost line); the old "the sign-up has no block" sentence and its search words
    are gone. The Refund by hand card's line. Tournaments (`tournaments.tsx`): "Mark paid … in one tap" corrected in four places
    (the head’s Mark paid is only for a team with no fee set for its division or tournament, with Mark unpaid; check-in’s untouched); a new
    question, *Removing a team's personal details* (`faq-clear-team-details`), with what is cleared and what stays copied from
    `CLEAR_DETAILS_WORDS`, and pointers from the record's section list and the delete answer; the Tournament Plus Payouts topic
    gains *Who does what* (the Tournament Plus words) and the refund-policy line. Session B's help commit (`d90fa9be5`) already
    covered the staff line, the Events door, the price-section words, the events terms, the League/Club Who does what and the
    refund-policy reminder going to the owner alone: checked, not repeated.
  - **Checks:** help, words and Stage 3 guards 321 of 321; spelling clean; typecheck clean with a raised heap. `verify:changed`
    fails only on another session's uncommitted coaches schedule form (`scheduling-stage4` guard), not on these files.
    **Layout check, run 2026-12-13 on the owner's yes** (test sign-ins renewed): the Events list, a new event, Who's coming,
    Settings, the tournament Teams page, Event settings and the house league ledger, at 361, 768 and 1440. One new finding, fixed:
    the Fees & payments hint's Payouts door was 15px tall at 361 (Session B, U6); it now takes the status line's 44px rule on a
    phone and a tablet. Re-run clean.
  - **Walk §670** ([ONLINE_PAYMENTS_STAGE3_WALK.html](../active/ONLINE_PAYMENTS_STAGE3_WALK.html), https://claude.ai/artifact/8M57rA8APN71ZLWPD27gUP):
    41 boxes in seven walks, carrying Stage 2's steps as ruled. Before writing it, the staff state read was probed on dev as nine
    logins (the disconnected, never-set-up and taking clubs answer as the walk says) and every login was signed in. Three calls:
    (1) Stage 2's part-refund email and the price correction across payments are proven by the tests, not walked (no club on dev
    takes house league payments online; the refundable team has no address); (2) the Set up payouts link's new tab; (3) B3's
    three wording choices.
  - **Walked 2026-12-14: 45 of 45, all seven walks pass** (the walk as published counted 45). E3 skipped: no Refund walk
    banquet event carried a Refund by hand card, so that card's top line is proven by the tests only. **Calls, all A:** (1) accept
    the tests and the accounting review; (2) keep the new tab; (3) B3's wording as built.
  - **Stage 3 CLOSED 2026-12-14** on the owner's word.

### Stage 4 — The treasurer's view

Books and one new screen. A drawing round first. Build prompt:
[ONLINE_PAYMENTS_DEEP_DIVE_STAGE4_BUILD_PROMPT.md](../active/ONLINE_PAYMENTS_DEEP_DIVE_STAGE4_BUILD_PROMPT.md).

- [x] B10 with A4 and D25: every refund lowers Collected (Session A).
- [x] B18: the Overview's "owed by teams" and Coming due agree. Hand to the session building team bills if it is still
      open (handed to the Board Ready team sign-ups section, Session A).
- [x] D26: in the ledger's Type filter a refund sits with its receipt, and events get their own type (Session A).
- [x] D27: one behaviour for a hand refund dated in a closed year, and it says what it did (Session C).
- [x] The missing list of online payments across the paths, with the payer, what it was for, the fee, and any refund or
      dispute; totals of fees and refunds; an export (Session B).
- [x] Carried in: `/accounting` S1 (ruled (a) 2026-12-12: a never-recorded payment's club-paid fee goes in the book as one
      "Payment processing" line, and the refund window says so; a migration); L5 (checked true below); L6 (checked true
      below); the late event fee-return door can record "kept" (platform admin only). (Session A.)

- **Drawing round, 2026-12-14 (no code):** https://claude.ai/artifact/8edP3LVSSPr9rkv35Nuiwg, saved copy
  [ONLINE_PAYMENTS_STAGE4_DRAWING.html](../active/ONLINE_PAYMENTS_STAGE4_DRAWING.html). Nine tabs; `/design` pass applied (the Type
  pill's shipped label, the date pill's "This month", a wider payment window). New words are drafts for `/marketing`; the
  books changes go through `/accounting` before the build.
  - **Two premises corrected from the code.** (1) Collected · Spent · Off-plan · Cash on hand is the **Budget vs.
    Actual** band; the Overview's band is Cash on hand · Owed to the club · Waiting on you. A4 therefore moves the BvA band,
    the Overview's "against the budget" table (Revenue and Expenses lower, the Off-plan row shrinks) and every other reader
    of `isFeeRefund` (`lib/club-money-figures.ts:650`); Cash on hand and the year's net do not move. (2) **No tournament
    book page exists**: "revenue less refunds less payment processing" is help text (`lib/help-content/tournaments.tsx:1182`);
    a tournament's book is the Ledger with that tournament picked. §1.1 point 8 needs no screen decision: book lines stay,
    three help sentences change (`tournaments.tsx:1182`, `:1341`; `accounting.tsx:112`).
  - **Leads checked (2026-12-14).** **L5 true:** `online_payment_cost_out` tests `tournament_fee_book_on()` as it is now,
    not whether this payment's income was booked (mig 581:336, first 501:193); fix = 637's test (`v_receipt IS NOT NULL
    OR tournament_fee_book_on(...)`). **L6 true:** the ledger entries route refuses only team books
    (`app/api/admin/accounting/ledgers/[ledgerId]/entries/route.ts:74`); nothing cross-checks hand income against the
    automatic line. **D27 today:** house league refuses (`lib/league-fee-paid.ts:107-112`); events book on today silently
    through `club_sponsor_book_day` (mig 530:258-265), so the route's `year_closed` branch never fires; tournaments have no
    hand refund; the Ledger's own Add an entry refuses a closed day (`ClosedDayField`).
  - **What the drawing proposes, in words:**
    - *Online payments list (tab 2):* Accounting's Payouts tab renamed **Online payments**, with a view pill **Payments**
      (new, first) · **Payouts** (today's list). Same clubs (ever connected) and people (owner, admin, treasurer). Joined
      band above the toolbar: Received (n payments) · Refunded (n refunds) · Processing fees (the club's share; families'
      share in the caption) · Net to the club (received − refunded − club fees); it follows Date and Program, not Search or
      Status. Toolbar: Search payments… · Program · Status · Date (This month) · Export (Excel, CSV). Columns: Paid on ·
      Payer · For (program as caption) · Amount · Refunded · Fee · Status (one chip, Stage 2 words) · Receipt · chevron.
      Payer reads as the Payouts list's Who: the team, the children, the sponsor, and for an event "Sign-up, N people",
      never a name (`/legal`). Phone: two-up band, view pill + Filter, rows with what and when in the caption and the
      amount and chip at the end. Export: one row per payment with Program, How, Who paid the fee and both payout dates.
    - *The payment window (tab 3):* facts (For with a door to the record for people who can open it, Paid on, How, Amount,
      Processing fee and who paid it, Refunded with date and who, Status), then **In payouts** (each payout the payment and
      its refund went out in, a door to it) and **In the books** (each line it wrote, a door to the Ledger line). No refund
      door for anyone; a disputed payment carries the dispute block read-only. Doors back: an automatic Ledger line's read
      window gains "Online payment: Receipt N, Open the payment", and the Ledger's search finds a receipt number; an opened
      payout's lines gain a chevron that opens the payment.
    - *Refunds and Collected (tab 4):* as A4 above; drawn with a sample where the whole Off-plan was refunds, so the tile hides.
    - *Ledger types (tab 5):* everything a program's online money writes (receipt, refund, processing fee, fee given back,
      Stripe extras, an event's GST/HST back) under that program's type; new types **Event tickets** and **Sponsorships**;
      Expenses means the club's own spending. A narrowed type drops Balance, as today.
    - *Hand refunds (tab 6):* where a separate record holds the day (a sign-up's refund, a child's registration, a team's
      payment) the record keeps the real day and the book line goes on today, said under the date before saving: "The
      2025–26 fiscal year is closed. This sign-up keeps Aug 28, 2026 as the day it was sent. The refund goes in the book on
      today's date, Dec 14, 2026." The book line's caption reads "Sent {day}". The Ledger's Add an entry keeps refusing. A
      tournament hand payment's edit form gains **Refund…** (Amount up to what was paid, Sent on, How; a Refunds line in the
      book); Remove stays for a payment typed in by mistake.
    - *Typed in twice (tab 7):* in Add an entry, Money in on a tournament's or season's book filed under the item the program
      writes by itself, one line under Filed under: "Payments recorded on this tournament's Teams page, and online payments,
      are already in this book. Add one here only if it isn't on Teams." No refusal, no confirm, no amount matching.
    - *Owed to the club (tab 8):* the teams half counts event-ticket bills as Coming due does; caption words unchanged.
  - **RULED 2026-12-14 (owner): all seven as recommended (A)** — *"i agree with all of your recommendations in the stage 4
    drawing"*. So: the tab is renamed Online payments with Payments · Payouts views; the tie runs both ways; a program's
    type holds every line its online money writes, with Event tickets and Sponsorships added; a closed-year hand refund keeps
    its day on the record and books on today, said first; tournaments get a hand refund in Stage 4; hand income gets one
    line, no refusal; B18 goes to the team sign-ups session with tab 8 as the agreed figure. The words drawn are still
    drafts for `/marketing`.
  - **The seven asks as drawn (recommended first):** (1) where the list lives — A rename Payouts to Online payments with two views · B a
    new tab beside Payouts · C keep the name Payouts and add the view; (2) the tie — A both ways · B the payment window
    only; (3) what a program's type holds — A every line its online money writes, plus Event tickets and Sponsorships · B
    the plan's minimum (refunds with receipts, events get a type); (4) closed-year hand refund — A the record keeps the day,
    book line on today, said first · B refuse on every path; (5) tournament hand refund — A build it in Stage 4 · B leave
    Remove only; (6) hand income beside the automatic line — A one line in the window · B refuse it · C leave; (7) B18 — A
    hand to the team sign-ups session (Board Ready, still open) with tab 8 as the agreed figure · B build it here.
  - **Owed before the build:** `/accounting` confirms A4's reading (§4 Fact 3) and reads the S1 and L5
    migrations; `/marketing` the new words; `/docs` the help after.
  - **Session A built 2026-12-14 (the books; mig 646 applied to dev).** `/accounting`
    first (`docs/agents/accounting/ONLINE_PAYMENTS_STAGE4_SESSION_A_REVIEW.md`, no MUST): **a refund line nets only the
    income that was booked.** So (A2) `isFeeRefund` now nets an event's `club_event` lines out filed Event tickets and a
    tournament's refund and bank-return lines, beside house league and sponsors; a processing fee given back to a family on a
    tournament or house league payment stays spending (it was never income). Cash on hand and the year's net do not move
    (test over a fixture year). A tournament refund is recognised by a category **stamped as it is written** (mig 646:
    `tournament_refund`, `tournament_returned`), not by its item's name; production held no such line, dev's open-year ones
    were backfilled. **A premise of the build prompt was wrong and is corrected:** "637's test" for L5 (receipt OR book on
    now) still lets a payment taken while the book was off post once Accounting is added — L5 itself. Mig 646 adds one test,
    `online_payment_in_tournament_book`: landed → only when its receipt line is in the book; never landed → the book as kept
    now. It is used by `online_payment_cost_out` (L5), 637's fee-back line, and **S1** (a never-recorded payment whose fee
    the club paid books one "Payment processing" line at the refund, where the book is kept; the refund window says so).
    (A3) `lineType` gives a program's type to everything its money writes: `club_event` → **Event tickets**,
    `sponsorship_deal` → **Sponsorships**, an `online_payment` line by its book (tournament → Tournament fees, season →
    House league fees); filing and the line's wording still read the source, so no line is refiled. The census found one
    kind of line that cannot tell its program from its own columns (`online_payment`: category NULL, the same module on
    both programs); its book says it, a fact of the row's ledger. The Ledger export's Type column follows. C1's filter part
    is done here (the two types list only with lines in the dates on screen); its balance rule needed no change. (A4) the
    late event fee-return door records **0, kept** when Stripe shows none of our fee returned (no credit, the row leaves the
    list), no migration. **B18** handed to `BOARD_READY_PLAN.md` (Part 5's section, tab 8 as the agreed figure).
    **Checks:** `scripts/online-payments-stage4-books-check.sql` on dev (failed at T1 before 646, passes after; the Stage 0
    and Stage 1 O04 checks still pass); `tests/unit/online-payments-stage4-books.test.ts` 17/17; the related guards 214/214;
    the whole unit suite 23,230 of 23,244 with 8 failures in other sessions' files (accounts, invites, sign-up, schedules,
    terms; the one online-payments one is an older guard tripping over mig 634); `check:club-money-arithmetic` (widened to the
    same rule, /accounting S-A2) passes; focused lint 0 errors; `check:spelling` clean; dictionary and snapshots refreshed;
    `MANUAL_PROD_STEPS.json` 646 (after 631, 632, 634, 635, 637, 640). Owed to Session D's help: a club that planned
    "Refunds" as spending sees that budget line read $0 (/accounting S-A1).
    **`/review` (high-risk, four lenses, no Critical/High):** fixed — the one test answers false for a missing payment and
    counts a payment as landed by its landing time or its team-payment row (a removed team can no longer make a landed payment
    read as never landed and book its fee twice); the fixture gained T6 (a landed club-paid payment refunded books no second fee
    line) and T7 (a never-landed payment's Stripe cost still books on a kept book), 7/7 on dev after re-applying 646; the
    Ledger's "was:" hint shows a category in words, never a raw key; the arithmetic check now carries event, tournament and
    sponsor refund lines (it had none, so its new branches were untested). Kept as ruled and noted: a closed year re-reads its
    event refunds into Collected (net and closing unchanged; a board pack reprinted from a closed year reads differently); a
    tournament refund shows as its own negative "Refunds" row on the revenue side, not inside "Entry fees" (S-A1); Expenses
    and Income no longer list event or sponsor lines (D26 as ruled); the tournament card's "In the club's book: $X in" is now
    net of refunds. Lead, not investigated: the arithmetic walk has never modelled GST/HST passed on (an event tax line made
    Months' "other books" row disagree), so it carries no tax line.
  - **Session B built 2026-12-14 (the Online payments list and the payment window; no migration).** `/marketing` first (kept
    below). (B1) Accounting's Payouts tab reads **Online payments**, its id and address still `payouts`; the olive view pill
    (`ViewPills`, as the drawing: Coming due actually uses a View dropdown, so the prompt's "as Coming due uses it" was
    inaccurate) picks **Payments** (first) or **Payouts** (today's list, its lines gaining a chevron, B5); `?view=payouts`
    opens Payouts (the bank check's two links now say so), `&from=&to=&payout=` opens one payout. (B2) One read
    (`lib/online-payments-list.ts`) over `online_payments` in the listed states (clearing, paid, partly refunded, refunded,
    reversed: a debit the bank refused before it cleared took nothing and is not listed), all four programs, behind one gate
    (`lib/online-payments-route.ts`: Accounting, a club that connected payouts, the switch). **One "who" rule:** the payout
    read's naming was lifted into `namePayments` (its own module, lib/online-payment-names.ts, so the list never reaches the
    Stripe read), which both lists call; an event's payer is
    "Sign-up (2 adults, 1 child)", never a person, and the read selects no contact or email. Statuses: one pure rule
    (`paymentStatusKey`, lib/online-payments-list-shape.ts) over the Stage 2 words, plus the two existing words the drawing
    left out (**Bank asking**, **Refund didn’t reach the card / bank account**, or those payments would read Paid).
    **The band's figures, as built:** Received = the payment's own amount (`base_amount`) over paid, partly refunded and
    refunded payments; Refunded = the payment's own money given back (a fee given back excluded: tournament and house league
    `amount − fee_refunded`, events `amount − fee_back`, sponsors `amount − fee_part + fee_tax_part`, checked on dev's
    refunds: every refunded payment matches except one sponsor refund that kept the payer's fee, which honestly reads short);
    Processing fees = club-paid fees over received and taken-back payments, **plus a payer's fee the club gave back with a
    refund** (Stripe kept it, so it is the club's from then on, as the books post it: /review's money lens found Net would
    otherwise overstate by every fee given back), the payers' remaining share in the caption; Net = Received − Refunded − the
    club's fees. An event refund's own states read as the others' (waiting = on its way, put back = called off, by hand =
    didn't reach the card); a late event payment reads as FieldLogicHQ's refund, never "Couldn't be recorded". (B3) The list to the drawing; Export (Excel, CSV) reads each payment's payout dates from
    Stripe at the press and refuses with a sentence when Stripe doesn't answer. (B4) The window: facts, refunds with who made
    each ("Made in Stripe", or "To the card" for our own late-event refund), the dispute block read only, "Open the …" only
    for someone who can open that record, **In payouts** (its own read from Stripe through `readPayouts`; each payout line now
    carries its `paymentId`), **In the books** (the bank check's index lifted into `paymentEntryIds`, asked by payment; each
    line opens the Ledger at that line through a new `?line=` the Ledger reads once). No refund door for anyone.
    **Checks:** the guard test (tests/unit/online-payments-stage4-list.test.ts, 30 tests: the gate, an event never named, the
    band ignoring Search and Status, every flow, the late status, the fee given back) and the related suites 174/174; full
    raised-heap `tsc` clean; focused lint clean; `check:layout` on both views (two new screen entries) clean at 361, 768 and
    1440 (the payout chevrons now meet the tap floor on a tablet). `verify:changed`: `npm test` carries 4 failures in other
    sessions' files, one of them this project's own from Stage 1 (board-ready-stage5-p4-s5-a2 says no migration after 598 may
    re-create `online_payment_reverse`, and 634 does; the test needs 634 named as keeping 597's body); its later steps fail
    only on other sessions' files. `/simplify` (the naming moved to its own module; overlapping Stripe windows read once; the
    window's payouts and the export read only dates) and `/review` (high-risk, four lenses) fixed: a disputed payment's
    window carrying the payer's contact details to the payouts owner; export cells as live formulas; the team door's gate
    (now the tournaments area's own); malformed ids; the event refund states; the late status; Net missing fees given back;
    the window staying open over the payout it opened; the child-name order. Left for the owner: the bare tab address now
    opens Payments (bookmarks; by the ruling); the export's totals are the band's (Date and Program) while its rows follow
    Search and Status; the in-app help still says the Payouts tab (Session D).
  - **Session C built 2026-12-14 (the Ledger and the refund windows; mig 647 applied to dev).** `/accounting` first
    ([ONLINE_PAYMENTS_STAGE4_SESSION_C_REVIEW.md](../../agents/accounting/ONLINE_PAYMENTS_STAGE4_SESSION_C_REVIEW.md): two
    MUSTs, both built), `/marketing` first (kept below). **C1** was already done in Session A (no work). **C2:** a line an
    online payment wrote reads "Online payment: Receipt N" with **Open the payment** (Session B's window, in place); the search
    finds a receipt number through the line's detail (one search rule). The index (`lib/online-payment-of-line.ts`) is the
    bank check's `entryIndex` read the other way, a dispute's JSON-only lines left out by choice; asked only while the payment
    window can open (switch on, payouts connected), and a failed read gives no doors rather than failing the Ledger.
    **C3 (Ask 4 A):** new `accounting_entries.sent_on`; a hand refund dated in a closed year keeps its real day on the record,
    its book line goes on today with "Sent {day}" (house league, events, tournaments), and all three windows say so under the
    date (one rule, `closedYearRefundSentence`, over a new staff read of the fiscal years without the closings). Add an entry
    still refuses. **Two premises corrected from the code:** a house league refund has no record apart from its book line (the
    line IS the record, so the real day lives in `sent_on` and the registration's history reads it); events had moved
    `refunded_on` to the book day as well, so the event record now keeps the real day too. Receive and Undo on a closed day
    still refuse. **C4 (Ask 5 A):** **Refund…** in a hand payment's edit form (Remove kept); window Amount (up to paid less
    earlier refunds), Sent on, How (card included, /accounting S4); new `tournament_team_payment_refunds`; one "Refunds"
    expense line (Tournament fees type, nets Collected) only when the payment's receipt line is in the book and posted; the
    team owes its fee less what it kept. /accounting M1: the guard re-created with its own flag. M2: an edit can't go below what
    was refunded, nor date the payment after a refund was sent (shared transfers counted); Remove voids the refund lines.
    **C5 (Ask 6 A):** one line under Filed under, for money in on a tournament's or season's book filed under the program's own
    item, and only when a tournament's fees post to its book. No refusal, no confirm.
    **Checks:** the dev fixture `scripts/online-payments-stage4-hand-refund-check.sql` (T1–T9: the part refund and its line,
    the refusals, the guard, change and remove, no book, closed-year tournament and house league lines on today, the CHECK)
    passes, rerun after /review's lock change; **the events half is not in the fixture** (its setup is too large) and is
    covered only by the guard test reading the migration. Guard test `tests/unit/online-payments-stage4-ledger.test.ts` (25
    tests); the Stage 1 dispute guard now names 647 as `club_event_refund_done`'s successor carrying 597's skip; the
    admin-reads guard passes (the fiscal-years read is gated to house league, Events, tournaments or Accounting). Raised-heap
    `tsc` clean; focused lint clean; spelling clean; the money-arithmetic walk gains a hand refund line. `verify:changed`:
    `npm test` carries failures only in other sessions' files plus this project's own from Stage 1 (634 re-creates
    `online_payment_reverse`; the test needs 634 named, as Session B noted). `check:layout --changed` widened to the whole
    product (a shared kit file), which the rule keeps off the dev server; `--only=` the Ledger, Online payments, house league
    Registrations, Events and Who's coming at 361, 768 and 1440: no new findings. No sweep screen opens the refund windows
    themselves. `/review` (high-risk, four lenses; nothing Critical or High) fixed: a lock-order deadlock between a hand
    refund and a Remove on a shared transfer; a stale "below what was refunded" check on edit; the constraint added without a
    full-table hold; the index missing an event's taken-back lines and a house league line returned by the bank; the door shown
    when its window can't open; a failed door read failing the whole Ledger; the hint on a tournament whose fees don't post; a
    crafted impossible day or non-number amount. **Left, for the owner or later:** Undo for a hand refund (/accounting S1:
    removing the payment is today's only way back); /accounting S6's extra window words (the bank check's "Off by" moving, the
    open year's Collected, "the team owes again"); the Ledger export's Detail column now carries "receipt N" and "Sent {day}"
    (S3 asked for the sent day; the receipt came with it); no retry key on a hand refund (a lost answer then a second press
    records a second refund, within what is left); a fiscal-year close landing between a refund's check and its write fails
    the refund loudly. **Release:** 647 goes to production after 646, before this code (`MANUAL_PROD_STEPS.json`).
  - **Stage 4 kept sentences** (`/marketing` 2026-12-14, copied verbatim):
    - Ledger types: "Event tickets" · "Sponsorships"
    - Tournament refund window, a never-recorded payment whose fee the club paid: "The {fee} processing fee came out of your
      balance and none of it comes back. In the tournament’s book, it goes in as one “Payment processing” expense line."
    - Platform admin, the fee-return door: "Stripe shows none of our {fee} fee returned, so we kept it. Recording it marks the
      fee as kept, writes no credit record and takes the refund off this list. It cannot be changed afterwards." · answer
      "Recorded" / "Our fee is recorded as kept, with nothing returned. The refund leaves the list."
    - **Session B** (`/marketing` 2026-12-14; in code `ONLINE_PAYMENTS_WORDS`, lib/online-payment-words.ts). Changes from the
      drawing's drafts: **"Partly refunded"** (the club side's shipped chip, never "Part refunded"); the sponsorship door is
      **"Open the deal"** (the product's noun); two existing chips added. Tab "Online payments"; views "Payments" · "Payouts",
      group label "Show payments or payouts". Band "Received" ("{n} payments" / "1 payment") · "Refunded" ("{n} refunds" /
      "1 refund" / "No refunds") · "Processing fees" ("the club’s share; payers paid {x} on top" / "the club paid all of it";
      phone "the club’s share") · "Net to the club" ("received, less refunds and the club’s fees"; phone "after refunds and
      fees"); band label "Totals for the dates and program shown". "Search payments…" · "Program" (Tournaments · House league
      · Events · Sponsorships) · "Status". Columns Paid on · Payer · For · Amount · Refunded · Fee · Status · Receipt. Chips:
      Paid · Clearing · Partly refunded · Refunded · Refund on its way · Disputed · Bank asking · Returned by the bank · Taken
      back by the bank · Refund didn’t reach the card / the bank account · Couldn’t be recorded. Event payer "Sign-up
      ({people})". "{n} of {m} shown" · "Show more". Empty: "No online payments yet. Each one shows here, with its fee and any
      refund, as soon as it’s paid." · "No online payments in these dates." · "No payments match." Loading "Loading
      payments…"; failed "The payments didn’t load. Try again." Export columns Paid on, Payer, Program, For, How, Who paid the
      fee, Amount, Refunded, Fee, Status, Receipt, Payout sent, Payout arrives; "The club" / "The payer"; "Not paid out yet";
      "Totals"; "Stripe didn’t answer, so the export didn’t finish. Try again." Window: "Online payment · receipt {n}" /
      "Online payment · clearing"; facts For · Paid on (a clearing debit "Started on", caption "Up to 5 business days to
      clear") · How · Amount · Processing fee ("Paid by the club" / "Paid by the family" / "…the team" / "…the sponsor") ·
      Refunded ("{amount} on {day}", caption "By {name}, to the card" / "Made in Stripe, to the card" / "By {name}. On its way
      to the card.", bank-account forms alike) · Status; doors "Open the team" · "Open the registration" / "Open the first
      registration" · "Open the sign-up" · "Open the deal". "In payouts" (Sent · Arrives · What · Amount; "The payment, less its
      fee" · "The refund"; "Not paid out yet. Stripe sends it in its next payout."; "Not in a payout yet. A bank debit joins one
      after it clears."; "Stripe didn’t answer. Try again."). "In the books" (Date · Line · Book · Money out · Money in; "Not in
      a book. This tournament doesn’t keep one." · "Not in a book. No lines were written for this payment." · "Not in a book.
      Stripe took this payment, but it couldn’t be recorded, so no lines were written yet." · "Not in a book yet. A bank debit
      goes in the book when it clears."). Footnotes: "Refunds are made from the team’s record by tournament staff." · "…from
      the child’s registration by the registration desk." · "…from the sign-up by whoever has Events." · "…from the deal by
      whoever has Sponsorships." "Open the payment". **Derived in the build, owed to `/marketing` at Session D:** the pills'
      "Every program" / "Every status" (the Ledger's "Every type" pattern) and "To the card" / "To the bank account" for our
      own late-event refund (the shipped house-league words); "Not in a book. This season doesn’t keep one." was kept but is
      unused (a season's online money always books).
    - **Session C** (`/marketing` 2026-12-14; in code lib/hand-refund-words.ts). Under a hand refund's date in a closed
      year: "The {year} fiscal year is closed. This {sign-up | registration | payment} keeps {day} as the day it was sent. The
      refund goes in the book on today’s date, {today}." The line's caption "Sent {day}"; its window's fact "Sent". Tournament
      refund: button "Refund…"; title "Refund this payment"; "Amount" ("Up to {max}") · "Sent on" · "How"; "Save refund" /
      "Saving…"; "Posts one “Refunds” line to the tournament’s book, dated the day you pick."; "After this refund, the team owes
      {owes}."; "Enter an amount above $0." · "That’s more than can go back. The most is {max}." · "Choose the date sent." · "A
      refund can’t be sent after today." · "A refund can’t be sent before the payment was received on {day}."; the row "Refunded
      {amount} on {day}" · "Refunded in full on {day}" · "Refunded {amount} in {n} refunds, the last on {day}"; "Refund saved.";
      edit "{refunded} of this payment has been refunded, so its amount can’t go below that."; Remove "Its {refunded} in refunds
      comes off too. Remove a payment only if it was typed in by mistake; to give money back, use Refund…" · "The team’s total
      goes down by {kept}." · "Its ledger line and its refund lines are voided and stay in the book, with your name and the
      time."; "The refund didn’t save. Try again." Typed in twice: "Payments recorded on this tournament’s Teams page, and
      online payments, are already in this book. Add one here only if it isn’t on Teams." · "Payments marked received on this
      season’s Registrations page, and online payments, are already in this book. Add one here only if it isn’t on
      Registrations." The Ledger line: "Online payment" · "Receipt {n}" · "Open the payment". **Derived in the build, owed to
      `/marketing` at Session D:** "Choose how it was sent." and "A refund of this payment was sent on {day}, so it can’t have
      arrived after that."

  - **Session D built 2026-12-14 (help, checks, the walk; no migration).** Guides: the Online payments tab under its new
    name everywhere, the Payments view and payment window, "a refund lowers Collected", Event tickets and Sponsorships on
    the Ledger's Type filter, the Ledger line's door, the closed-year hand refund, the tournament Refund…, the typed-in-twice
    line. `/marketing` settled the words the build had written itself: "Every program" / "Every status", "To the card" /
    "To the bank account" and "Choose how it was sent." stay; a refunded payment's date refusal now reads "…, so the payment
    can’t be dated after that."; the Bank tab's stale "Payouts tab" link reads **"Open Payouts"**. **Found and fixed:** a
    team's event refund said "This sign-up keeps…" in a closed year (now "This payment keeps…"); two tests Session C had left
    failing (the team move did not classify `tournament_team_payment_refunds`: it stays with the hosting org, as its payment
    does; the account-close link count moved 58 → 60) and Stage 1's (634 re-creates the reversal, keeping 597's body). The
    notes in Sessions B and C that only other sessions' tests were failing were wrong on those. An older help sentence told a
    treasurer to reject a team and then refund it, which the record doesn't offer.
    **Checks:** `/review` (help fact-check; nine findings, all applied); the three fixed test files and the Stage 4 guard
    pass; spelling and focused lint clean. Left failing in other sessions' files: three unit tests, the admin and public
    lettering checks, css selectors, dot joins, index coverage, and a typecheck error in the coach hand-over route (another
    session's uncommitted work at the time). Schema parity lists `tournament_team_payment_refunds` as dev-only until 647
    reaches production. `check:layout` NOT run: the test sign-ins had expired and renewing them signs everyone out.
    **Walk** §677 (50 boxes, 3 calls): https://claude.ai/artifact/6KDt6LJMbABd7CkenXQ9Sr, saved copy
    [ONLINE_PAYMENTS_STAGE4_WALK.html](../active/ONLINE_PAYMENTS_STAGE4_WALK.html). Writing it turned up one more wrong sentence, fixed: an
    online payment’s Ledger line said it was marked received (or to void it on the deal); it now says an online payment wrote it
    and to open the payment. **Left, small:** the closed-year sentence also shows under a date that Save then refuses as earlier
    than the payment (house league, events).

  - **Walked 2026-12-15 (owner paste-back): §677 passed 50 of 50, no failures.** Three owner calls, all as recommended,
    **ruled, then (1) and (3) built on dev the same day (mig 654; ledger §677 has the checks and the walk):** (1) Refund… on a hand-recorded tournament payment also works once the tournament is
    finished (today the door is live-tournament only); (2) the tournament closed-year refund stays covered by the database
    test alone; (3) a team's event refund refuses a sent date from before the team was charged, like the other paths
    (the refusal is the family sign-up's, the earliest day any of the team's money was received).
  - **Follow-up walk passed 2026-12-15 (owner paste-back): 14 of 14.** Two calls, both as recommended, **ruled, not built:**
    (1) on a finished tournament Refund… also opens for any team whose typed-in payment has money left, fee set or not,
    including a withdrawn or declined team (a later build); (2) a team paid in two parts keeps the first-day check, no
    sharper refusal. **Call 1 built on dev 2026-12-15** (screens only; ledger §677 has the checks). **Its walk passed 2026-12-16 (owner paste-back): 10 of 10.** `/review` the same day found and fixed one defect the walk could not reach (a full refund hid the team's Payment section); ledger §677 has the list.

### Stage 5 — Shared pieces and the parity test

Internal. No change a customer sees. Starts after the paid-events build has finished. Paid events are on production since
10 Dec; what is still in flight (Board Ready Part 5, the team bill) is not this stage's files.
Build prompt: [ONLINE_PAYMENTS_DEEP_DIVE_STAGE5_BUILD_PROMPT.md](../active/ONLINE_PAYMENTS_DEEP_DIVE_STAGE5_BUILD_PROMPT.md)
(Sessions A, B, C; written 2026-12-15). It corrects three of this stage's premises: C5's missing check already exists (Stage 0
B17), C9 is mostly done by Stage 2, and the dev-account fee setting is a deliberate keep.
**Stage 5 built on dev 2026-12-15 to 16 (Sessions A, B, C; ledger §682).** No owner walk: nothing a customer reaches changed (the
gate's new cancel refusals sit behind `publicClubRefusal`, checked by Session A); the proof is the SQL checks and the tests.

- [x] C1: one "can this club take payments right now" gate. Session A built 2026-12-15: `lib/club-takes-payments.ts`
      (`clubCanTakePayments`, its plan step `planRefusal`), asked by the team and house-league facts, the desk's "Email the pay
      link", the tournament's yes/no, the events and the sponsor card. Team and house league keep reading the plan and a cancel
      LAST (12d-2 ask 4). Events, the tournament's yes/no and the desk now read a cancel, and the sponsor card too: invisible, as
      `publicClubRefusal` already refuses a cancelled club's events and sponsorship pages (checked). Sponsorships still skip the
      plan's `online_payments` feature (`feature: false`), an **owner question** (below).
- [x] C4: one "close Stripe's page" step. Session A built 2026-12-15: `lib/stripe-page-close.ts` (`closeOpenPage`,
      `settleOpenPage`, `markPageExpired`), apart from `lib/online-pay-pages.ts` because that module imports the landing and the
      landing imports the events (a loop). Fixes the rare race: a page paid during the close answers "already paid" on the team
      and house-league routes (was "couldn't open"), and an event's Back button no longer gives the spots up for a page paid in
      that moment (`club_event_online_unpaid` reads only `held`, so it was no guard; the late-refund path made the money right
      but turned the family away). `expireCheckout` now returns Stripe's answer, so a close that works is one Stripe call. The
      "open, save, undo" halves stay per path (they share too little); page lives stay as ruled (D20).
- [x] C5: one "coming back from Stripe" check. Session A built 2026-12-15: `lib/pay-return.ts` (`confirmReturnedPayment`),
      used by the team and house-league polls. The events' return is a page, not a poll, and reads its own record, so it shares
      the landing only (the prompt's "reuse the outcome mapping" had nothing to share). The sponsor's poll stays separate on
      purpose (it re-lands a paid payment that never landed, owner walk 2026-11-24): the parity test lists it as an exemption.
- Checked, kept (correction 3): `oldFeeSetting()` (dev-only accounts under the old fee setting) is a deliberate keep, pinned
  by `tests/unit/online-payments-guard.test.ts`.
- Session A follow-ups (not built): four more places still read the plan or a cancel by hand (`staffPayoutsState`, the events
  paid-setup route, `closePagesIfPaymentsEnded`, Needs attention) — for Session C's parity test to list or convert; a losing
  double press whose own page fails to close leaves a payable page with no record (as before) — Session B's L3 check.
  **Owner ruling 2026-12-16 (as recommended):** a sponsor's card payment does NOT also need the plan's online payments; the
  sponsorship module alone opens it, as today (flexible). Nothing to build.
- [x] C7: events re-check for a refund made in Stripe after a payment lands. Session B built 2026-12-16: `landEvent` calls
      `reconcileDashboardRefunds` after a fresh in-time landing (the sponsor pattern), before a dispute lost before landing is
      booked (a payment already taken back refuses the booking: /accounting B1 MUST). Checked first: `club_event_online_land`
      writes `stripe_payment_intent_id` before it returns, and `club_event_refund_from_stripe` is idempotent on Stripe's id.
      /accounting B1 MUST 1 also built: the "refund matches no payment" notice now resolves on a `club_event_refunds` row (it
      read team, league and sponsor refunds only, so it would have stood for good). Not built (/accounting SHOULD, disagreed): a
      re-read on every replay; a replay of a landed event returns before `landEvent`, as on every path, and the unmatched notice
      stands for a person until the refund is booked. `/review` (high, 2026-12-16): no Critical/High/Medium; applied: an event's
      Stripe refunds are read oldest first, as a sponsor's (each books against what was left, so credit-note numbers and `whole`
      follow the club's order), a tighter prod read-back, the dictionary clause. **Owner ruling 2026-12-16 (as recommended): leave
      it.** A crash after a payment lands but before the re-read leaves an early dashboard refund to the unmatched notice on every
      path; closing it would mean a Stripe read on every replay (each return-page visit). The notice holds; nothing to build.
- Session B, the dispute lead (built 2026-12-16, mig 655): a won dispute put a part-refunded event payment back to `paid`,
  because the recompute read `online_payment_refunds` only. 655 re-creates `online_payment_dispute_apply` from 634 with an event
  branch that decides the status exactly as `club_event_refund_done` does (the club's succeeded refunds against the charge).
  Status only: no book line moves (/accounting: GO). Known, left (same flaw in `club_event_refund_done`, so the two agree): after
  a hand receipt clears the family-paid fee from the charge, a refund of tickets plus fee can read `refunded` with tickets left.
- Session B, L3 checked (reported to the owner 2026-12-16, nothing built): a Stripe page with no record behind it (a crash
  between opening and saving it, or a losing double press whose close fails on any of the four paths) is real but cannot be
  paid in practice: every path writes the record before it hands the page's address to anyone, so no browser ever holds it,
  and it dies at its expiry. If one were ever paid, the webhook answers "unknown" and nobody hears it. **Owner ruling
  2026-12-16 (as recommended):** a platform-staff error report when a completed page carries our `online_payment_id` and has
  no record (a few lines); no re-find. Ruled, not yet built: folded into Session C (owner 2026-12-16; build prompt C4).
- Session B, the dead branches (built): a tournament team is never `withdrawn` (no status check on `teams`, but nothing in the
  code or the database sets it; dev holds none), so the landing's carried-out answer always reads `organizer_ended` and the
  pay-link sentence lost its "The team withdrew". `team_left` is NOT dead: the desk picks it in the refund window. Left for
  after the Stage 4 follow-up commit: `TeamPayments.tsx` ~:195 (`setClearFeeOn(data.teamStatus !== 'withdrawn')`) and ~:610
  (`feeOffWhy` for a withdrawn team), then `feeOffWhy` in `lib/online-payment-words.ts` ~:1024 if nothing else reads it.
- Session B, the stale comments: Fact 3's and Fact 5's were already right (Stages 1 and 4 fixed them). Two more in `landEvent`'s
  own notes fixed: our fee is kept on a late payment since S0-6, and the events group is told, not the owners.
- [x] C9: one word file for the states staff read. Session C built 2026-12-16: `lib/pay-state-words.ts` (`PAY_STATE_WORDS`:
      Refund on its way, Returned by the bank, Taken back by the bank, Still owing, Online, card, Online, bank debit), passed on
      by `lib/online-payment-words.ts` and read by the house-league, tournament-team, event refund, event paid and sponsor deal
      word files. A file of its own with no imports, so `registration-words` (read by seven staff screens) does not pull in the
      whole vocabulary. No word changed (`online-payments-stage2-words` passes untouched). A dot-joined record line ("Online,
      card · receipt 1042") keeps its typed text: the dot-join baseline holds each as typed.
- [x] C10: the guard tests read the current landing functions and include the events' functions; tests for Stripe's
      message door, the gate on each path, and a stuck refund. Session C built 2026-12-16: `LAND_RPCS` gains the six
      event/dashboard functions; `club_event_refund_from_stripe` and `club_event_late_refund_settle` each have ONE allowed
      caller; a new guard fails when the landing calls a database function the list lacks (and counts every `.rpc` call).
      `online-payments-stage5-shared` holds the message door (signature refused first, an unknown event answered, never the
      switch), the gate under each path's options (run), and each path's stuck-refund sweep in the daily job (source-read).
- [x] One parity test that lists every path against every row of §3.5 and fails when a path is missing. Session C built
      2026-12-16: `tests/unit/online-payments-parity.test.ts`. Paths are discovered from the `online_payments_flow_chk` check
      (both snapshots and the newest migration); rows are D1–D29, Stage 5's shared pieces (S1–S9) and the ten "different on
      purpose" items (P1–P10). Each cell is `kept` (probes), `exempt` (a reason), `accepted` (S8, the after-crash refund gap,
      owner 2026-12-16) or `gap` (put to the owner; its probe fails the day the gap closes, asking for `kept`). A new flow fails
      every row, naming the row, the kept form and where it lives. Refund read order (S7): team and house league exempt (each
      Stripe refund books on its own against what is left, so order changes nothing booked); events and sponsors oldest first.
- [x] L3, the staff error report (owner ruling 2026-12-16). Session C built 2026-12-16: the Connect webhook reports a
      completed Stripe page carrying our `online_payment_id` with no record on that account (`lib/paid-page-no-record.ts`),
      ids only, the flow told by our own metadata keys (never copied text), one error group per page so a second one alerts;
      still answers received. `/review` (high, 2026-12-16): no Critical/High; applied: the flow allowlist, the per-page group,
      "completed" not "paid" (a bank debit completes before it clears), named context fields, the shared words in their own
      file, and five test tightenings (strict function bodies, discovery must find the four flows, every `.rpc` counted, the
      report can never throw, env restore).
- Session C, checked and kept: the four places Session A left reading the plan or a cancel by hand (`staffPayoutsState`, the
  events paid-setup route, `closePagesIfPaymentsEnded`, Needs attention) are readers, not pay paths: they pick a staff line,
  offer set-up to a club with no account (the gate needs one), or close pages (the switch and the account must not decide
  that). Two copy `planRefusal` exactly; left as written.
- **Session C findings, put to the owner 2026-12-16, nothing built** (each is a `gap` cell in the parity test):
  (1) the sponsor refund sweep re-asks Stripe with no check of the switch or an open dispute (team, house league and events
  wait on both); (2) a sponsor refund Stripe accepted is never read again a day on (the other three are); (3) a tournament
  "refund didn't reach the card" alert opens the teams list, not the team; (4) a sponsor's dispute raises the item only, no
  email or 3-day reminder; (5) the sponsor deal's staff words were never ruled into Stage 2 (chip "Pending", "Taken back",
  "Record a payment" / "How it was paid", "Card, Visa •••• 4242", the questions line, record days without
  `formatRecordDay`); (6) no Payouts pointer on the Sponsorships screens. Also (7), a pre-existing landing flaw:
  `landCheckoutSessionInner` ignores a database error on its first read, so a blip answers `unknown`, the webhook says
  received and Stripe never retries (the payment never lands; the new report would at least name it).
  **Owner rulings 2026-12-16, all as recommended:** build (7) let Stripe send it again, (1) the sponsor retry waits on the
  switch and an open dispute, (2) the sponsor day-on re-read, (3) the tournament alert opens the team (Session A of the
  follow-up); build (5) the sponsor deal's words, chosen by `/marketing` (Session B); leave (4) no sponsor dispute email or
  reminder, and (6) no Payouts pointer on Sponsorships (both now `exempt` in the parity test). Build prompt:
  [ONLINE_PAYMENTS_DEEP_DIVE_STAGE5_FOLLOWUP_BUILD_PROMPT.md](../active/ONLINE_PAYMENTS_DEEP_DIVE_STAGE5_FOLLOWUP_BUILD_PROMPT.md).
  - **Follow-up Session A built on dev 2026-12-16 (calls 7, 1, 2, 3; no migration).** (7) A failed read on the Connect
    webhook's path throws, so the webhook answers 500 and Stripe sends the event again: the landing's payment read, and the
    census found the same flaw in `returnDebit`, `reverseDebit`, `applyCardDispute`, `bookDisputeFee`, `expireCheckoutSession`,
    `applyRefundEvent` ("which of ours", where a blip fell through to recording the club's own refund as a dashboard one),
    both dashboard-refund writers and the two event refund doors; `landLeague`, `landEvent`, `landSponsorship` had none.
    `/review` (high) found the tournament and house-league landings ran the Stripe-refund read-back unguarded after the
    landing, which a redelivery never revisits: now logged, as the sponsor and event landings. (1) The sponsor sweep's re-ask
    waits on the switch and our own dispute rows (a sponsor's dispute uses the same writer; the press asks Stripe live),
    counted `waiting`. (2) It re-reads the app's pending sponsor refunds a day old and settles through `settleSponsorRefund`
    (books once: the book function answers "already", the email claims its stamp), counted `reread`; `/accounting` GO on 7
    and 2 (`docs/agents/accounting/ONLINE_PAYMENTS_STAGE5_FOLLOWUP_A_REVIEW.md`). (3) Both tournament "refund didn't reach
    the card" alerts open the team through `recordHref` (a team that is gone keeps the list). Parity cells D5, S4, S5 now
    `kept`; walk §683 passed 5 of 5 on staging (owner 2026-12-16). **Left for later:** `club_sponsor_card_refund_book` answers
    "already" only for a succeeded row, so a refund failed in the instant between a re-read and its booking would be booked
    (a migration, not this follow-up's); `disputedPayments` does not block a lost dispute on any path (Stripe refuses the
    refund then). Session B (call 5, the sponsor deal's words) is next.
  - **Follow-up Session B built on dev 2026-12-16 (call 5; no migration).** Words by `/marketing` (one helper pass). The
    deal's staff chips read the shared words: "Refund on its way" (was "Pending") and "Taken back by the bank" (was "Taken
    back"; the line under it stays the deal's own consequence). The hand payment is the per-fee form of a tournament team's
    record: "Mark received", window "Mark a payment received", "Amount", "Date received", "How", and the invoiced callout's
    "Mark it received when the cheque or e-transfer arrives." (the Families and Ledger windows keep "Record a payment": they
    place one amount across several fees, a different act). An online card payment on a staff row (the deal's payments, its
    Paid figure, the Deals list) reads "Online, card" (`staffPaymentHow`; a card taken by hand stays "Card"); `/marketing`
    proposed the card after a dot, but the row already joins its day with one and a third item breaks the two-item rule, so
    the window names the card (owner call 2 on walk §684). The invoice PDF keeps `paymentHow`'s "Card, Visa •••• 4242" (a
    paper the sponsor files). Staff record days use `formatRecordDay` (W3); due days stay year-less (`deadline`: a deadline
    is not a record day); the sponsor's page, invoice and emails keep the year always (owner call 1). The email's questions
    line keeps "Reply to this email" (its Reply-To is the club's contact) and reads "or write to {name} at {email}" (no
    `/legal`: the promise is unchanged). Also the two drifting "by card" lines: the house-league pay-link hint reads "to pay
    online", and the Tournaments help article is now "Let teams pay online" (hub links and its three cross-references,
    `/docs`). Parity cells D7, D8, D9, D11, D13, D19 (sponsorship) now `kept`; walk §684 passed 8 of 8 on the owner's
    computer (2026-12-16); both calls ruled A, as built (the sponsor's side keeps the year; the row stays "Online, card").
    `/review` (standard): nothing above Low. **Not in it:** the deal's "Returned twice" chip (a refund made in Stripe that
    the bank already had back) keeps its word; a sponsor payment's Void is not "Undo".
- Follow-up hunks for after the Stage 4 follow-up commit (not Session C's to touch): `TeamPayments.tsx` ~:195 and ~:610 (the two
  dead `'withdrawn'` branches), then `feeOffWhy` in `lib/online-payment-words.ts` if nothing else reads it; an event team bill's
  "Still due" row label (`lib/club-event-team-bill-words.ts` ~:225; `/marketing` glance). The house-league pay-link hint and
  the help hub's "Let teams pay online by card" were fixed in follow-up Session B.
- Test helper note: `functionBody` (`tests/unit/_source-code.ts`) runs an exported function's body on into the next one;
  Session C's tests read their own bodies; Session A's and older guards still use it (a separate tidy-up).

### Ruled for later

- **A9:** a club choosing who pays the fee per tournament, season or event. Its own drawing round, later. Nothing in
  Stages 0 to 5 builds toward it or against it.

## 3. Findings

Paths: **T** tournaments, **H** house league, **E** events.

### 3.1 Bugs (each opened in the code on 2026-12-11)

| # | Path | What is wrong | Fix | Evidence |
|---|---|---|---|---|
| B1 | T | **Deleting a team that has paid wipes its payment record.** Delete asks only about games. A team that has paid, by hand or online, can be deleted with no warning. Its payment rows go with it, and an online payment is left attached to no team. *Reported by a helper, not re-checked:* the income line stays in the tournament's book, a later refund has nothing to book against, and a bank debit still clearing can no longer land. | Refuse; point to Reject and to the refund door. A6. | `app/api/admin/teams/route.ts` DELETE (769–852) guards games only. Mig 345:59 `tournament_team_payments … ON DELETE CASCADE`. Mig 358:120 `online_payments.team_id … ON DELETE SET NULL`. No `BEFORE DELETE` trigger on `teams`. |
| B2 | T, H | **Four "record a payment" doors ignore a bank debit that is still clearing.** Record a payment on a team, and Mark received on a child, both refuse. Check-in, bulk Mark paid and Shared payment (T), and Record a payment on the family record (H), do not. The debit then clears and lands as paid twice. | Put the check in the one place that writes a hand payment. | `lib/families-payment.ts` 242–267 has no clearing check; `house-league/seasons/[seasonId]/registrations/[regId]/route.ts:408` has it. `app/api/admin/check-in/route.ts`, `registrations/bulk/route.ts` and `registrations/shared-payment/route.ts` never read a clearing debit; `registrations/payments/route.ts:168` and `app/api/admin/teams/route.ts:559` do. |
| B3 | T, H | **A pay page stays open for 24 hours after what it was for has changed.** It is closed only when staff record a payment by hand. It stays open when a price is corrected down, a child is withdrawn or declined, a team is rejected, or a fee is lowered. H: the family pays the old amount, the whole payment is refused as over or ended, the registration still shows owing, and the club refunds and asks again. T: the landing never looks at the team's status, so a rejected team's payment is booked as received. | Close open pay pages on every act that changes what is owed, as one shared step; shorten the page's life. A7. | `closeChildPayPages` and `closeTeamPayPages` (`lib/online-pay-pages.ts`) are called from hand-record doors only. `club_league_money` refuses the whole share as ended (mig 387:95) or over (387:100). `online_payment_land` locks the team row and reads no status (mig 390:141). `createCheckout` sets `expires_at` only when passed (`lib/stripe-connect.ts:186`); events pass 32 minutes (`lib/club-event-card-server.ts:148`). |
| B4 | T, H | **A card refund that never reached Stripe stays on its way for good.** A dropped connection saves the refund as on its way. If Stripe never received it, nothing confirms it, and a second try is refused as already being refunded. Events and sponsorships have a daily sweep that settles these. | The same daily sweep on every path. | `lib/online-payment-landing.ts` 1586–1591 and 1620–1624 return pending on a connection error, as does the league runner. `app/api/platform-admin/stripe-fees-daily/route.ts` runs `sponsor_refunds` (92) and `event_refunds` (99) only. |
| B5 | T, H | **A bank debit with a missed result is re-checked only if someone opens that pay page.** While a debit reads Clearing, new payments and hand records for that team or child are blocked. | The daily job checks every path. | `lib/bank-debit-overdue.ts`; the daily job calls `settleOverdueDebits({ eventId: null })` only (`stripe-fees-daily/route.ts:96`). |
| B6 | H | **A whole payment that fails to record leaves a family able to pay again.** A tournament team is blocked from paying again until staff sort it out. House league's block and its refund door both look for a mark on each child's share, and this case never writes one. The family's page shows the fee owing again, and the staff notice opens the list with no refund door. | Use the tournament's test: a paid payment that never landed. | `landLeague` calls `online_payment_land_failed` on a mismatch (`lib/online-payment-landing.ts` 1349–1362); that function updates `online_payments` only (mig 382:748–764). `hasUnrecorded` reads `online_payment_items.land_error` (`lib/league-pay-facts.ts` 335–348). The team test is status paid with `landed_at` null (`lib/team-pay-facts.ts:90`). |
| B7 | E | **An event refund is not held back while the bank disputes the payment.** Stripe refuses it, and it drops onto the Refund by hand list. If staff then send the money another way and press Mark refunded, and the bank also takes the payment back, the family is paid twice. | The same check for events, with words that say to answer the dispute first. | `refuseWhileDisputed` is called only inside `lib/online-payment-landing.ts` (1567, 1606, 1683, 2099). `lib/club-event-refund-server.ts` never calls it. |
| B8 | all | **The emergency off switch stops refunds on two paths and not the third.** | One rule. A3. | T: `registrations/online-payments/route.ts:49`. H: `registrations/[regId]/route.ts:343`. Nothing under `app/api/admin/events` reads `onlinePaymentsOn()`; the events refunds route checks only `paidEventsOpen()` (line 23). |
| B9 | books | **The bank check never matches an event refund to the payout it left in.** It reads one of the four lines a refund writes. The ticket, fee and tax lines stay on their way after Stripe has paid out, so the Difference is off by the refund. A lost event dispute's lines are not matched either. | Read every line of an event refund, and an event's taken-back lines. | `lib/online-payouts.ts` 185–187 selects `cost_entry_id` only and 204 maps it; reversals at 205–207 cover team and league lines. `club_event_refunds` also carries `tickets_entry_id`, `fee_entry_id`, `tax_entry_id` (mig 589:326). |
| B10 | books | **The same refund moves different figures depending on the path.** A house league or sponsorship refund lowers Collected. A tournament or event refund leaves Collected at the full amount and raises Spent and Off-plan. | One rule. A4. | `isFeeRefund` in `lib/club-money-figures.ts` 650–655 covers `league_registration` and sponsorship lines only. |
| B11 | T, H | **The payer's own page hides a part refund.** It still reads "Paid, thank you" at the full amount. Events show "Refunded $X on {day}. Still paid after this refund: $Y." On the tournament page the date beside a full refund is the row's last-changed time. | Show part refunds on both pages with the events wording, and use the refund's own date. | `lib/team-pay-view.ts` 155–156: refunded only when status is `refunded`, and `refundedAt` is `updated_at`. `lib/league-pay-view.ts:119`. |
| B12 | E | **Event money notices reach owners only.** A request to withdraw, the 7-day reminder that a refund is still owed, a refund that did not reach the card, a late payment refunded. Admins, league admins and registrars open Events by default and make the refunds. | Whoever runs Events, plus owners. A1. | `eventOwnerIds` filters `role = 'owner'` (`lib/club-event-card-server.ts` 209–214); `notifyEventPeople` uses it (`lib/club-event-refund-server.ts` 314–323). The build rule reads "event money follows Events" (`BOARD_READY_STAGE5_P4_BUILD_PROMPT.md:225`). **The published policies say "owners"; see §1.1 point 6.** |
| B13 | E | **An event's bounced bank debit tells nobody at the club.** The family is emailed and the spots are released. | Raise the same pinned item as the other paths. | `markReturned` returns before `afterDebitBack` for an event payment (`lib/online-payment-landing.ts` 388–396). |
| B14 | E | **An event dispute gets no email, no reminder, and one person is told.** The bell item opens the general Events page. A missed deadline loses the ticket money and the dispute fee. | The same email and reminder with event words, and a link to the sign-up. | `afterEventDispute` sends no email (`lib/online-payment-landing.ts` 2242–2267); `sendDisputeReminders` skips flow `event` (line 810). |
| B15 | H | **A family keeps paying the fee on a payment the club could not accept.** The refund returns the processing fee only if the child was declined. In the usual causes the child is still active. | Return the fee whenever the payment could not be recorded. A2. | `house-league … registrations/[regId]/route.ts:349`: `feeIncluded` is `reg.status === 'declined'`. |
| B16 | T | **A team hears about a hand-recorded payment and not an online one.** | The same notice for an online payment. | `announceTeamPaid` is called from the hand-record routes only (teams, payments, import commit), never from the landing. |
| B17 | E | **Coming back from Stripe, the event page checks the event and not the family's own link.** Someone holding another family's Stripe session id for the same event could read that payment's refund state. The id is long and cannot be guessed. | Add the check the other pages have. | `app/[orgSlug]/events/[eventSlug]/your-sign-up/[token]/page.tsx` 36–57; compare `app/api/pay/league/[token]/status/route.ts:32`. |
| B18 | books | **The Overview's "owed by teams" leaves out event-ticket bills that Coming due lists.** | Hand to the session building team bills. | `lib/club-budget-report.ts` 952–954 reads installments only; `app/api/admin/accounting/coming-due/route.ts` adds team bills. |

### 3.2 Leads (reported by a helper, not re-checked)

The stage shown is the audit session's proposal for who checks it. A lead that turns out true is reported to the owner
as a finding before anything is built for it.

| # | Path | Lead | Checked by |
|---|---|---|---|
| L1 | T | A part refund's email says refunded when Stripe accepts it. If the refund then fails, the team has already been told. | Stage 0 |
| L2 | H | A price correction can refund to the newest card payment only. A child paid for in two card payments needs the rest done by hand. | Stage 0 |
| L3 | all | A Stripe page created just before a crash can be paid with no record on our side. Stripe's message is answered as unknown and nobody is alerted. | Stage 5 (C4) |
| L4 | T, H | A payment with no receipt address is marked as receipt sent and never retried. | Stage 1 |
| L5 | books | A club that adds Accounting later can get Stripe cost lines for payments whose income was never booked. | Stage 4 |
| L6 | books | A treasurer can type income by hand into a tournament or season book beside the automatic line. Nothing cross-checks the two. | Stage 4 |
| L7 | E | A refund made in Stripe before the payment lands is never booked. The other paths re-check for this after landing. | Stage 5 (C7) |
| L8 | T | A refund to a bank account is labelled "Refunded to card" on the payer's page. | Stage 2 |

### 3.3 Already on the paid-events build's list (not this project's work)

- Removing a name from a billed team list leaves the bill unchanged.
- An event with a team bill can be neither cancelled nor deleted.
- Moving an event does not tell the teams that were billed.
- The coach's side does not show the team's event bill yet, and has no "We've sent it".

### 3.4 Gaps

**Missing.** The stage shown is where the page's stage list put it; "not placed" means no ruled stage names it, and the
note beside it is the audit session's proposal.

| Gap | Where it goes |
|---|---|
| No single list of online payments across the paths, with the payer, what it was for, the fee, and any refund or dispute. The Payouts tab reads Stripe one payout at a time. | Stage 4 |
| No total of processing fees paid or refunds given, and no export of either. | Stage 4 |
| Book lines carry no receipt number, and a payout line does not open its book line. The tie exists only inside the bank check. | Not placed. Proposal: Stage 4's drawing round. |
| Events: no "Payment received" notice for staff. | Stage 1 (A5) |
| Tournaments: no scheduled balance reminder. Staff press the reminder each time. | Not placed. Proposal: an idea for the backlog, not this project. |
| Tournaments: no way to record a refund of a hand-recorded payment, only Remove. House league and events both have one. | Not placed. Proposal: Stage 4's drawing round, beside D27. |
| A payment that could not be recorded has one exit, refund and pay again. Staff cannot record it once the cause is fixed. | Not placed. Proposal: leave; the exit works and A2 makes it fair. |
| Who pays the fee, and bank debit, are one club-wide choice. | A9: later, its own drawing round |
| The refund policy is words only. Nothing enforces a deadline or a non-refundable deposit, and no screen says so. | Stage 3 (U5 says so on the card) |
| The Payments Terms promise an email 30 days before a rate goes up. Nothing sends it or reminds us to. | Not placed. Proposal: `/legal` and `/strategy` add it to the pricing-change checklist. |
| Every payment day is worked in Eastern time, a known first-version rule. A club further west gets evening payments dated the next day. | Not placed. Known rule; no proposal. |
| House league help has no article on turning card payments on. Events help is thin on payouts and the books. | Stage 2 (U9) |

**There and should not be.**

| Item | Where it goes |
|---|---|
| Unused words in the events word file: a second "dispute lost" title and a "Reversed" pill marked as not drawn (`club-event-paid-words.ts:343`, `:187`). | Stage 2 |
| "Your spots are held for 30 minutes" while the hold is 36 minutes and the page closes at 32 (`club-event-paid-words.ts:233`, mig 594:181). | Harmless; the page said fine to leave. |
| Three help claims the product no longer matches: online payments "switched on for your organization", the refund policy article leaving out club events, and the treasurer being unable to open Payouts. | Stage 2 |
| Code comments that describe behaviour the code no longer has, in two places found. | Stage 5 |
| *Reported, not re-checked:* branches for a withdrawn team status that nothing sets, and an old fee-collection path kept for dev accounts. | Stage 5 checks first |

### 3.5 Differences between the paths

"Kept" is the form every path moves to. Rows marked *fine* stay different on purpose.

**Alerts to staff**

| # | What | Tournaments | House league | Events | Kept |
|---|---|---|---|---|---|
| D1 | A payment arrives | "Payment received: {team}" to tournament staff | "Payment received: house league" to the registration desk | Nothing | Events get the same quiet notice (A5) |
| D2 | A bank debit bounces | Pinned item to act on | Pinned item to act on | Nothing for staff | Pin it for events too |
| D3 | A refund does not reach the card | Pinned, act on it | Pinned, act on it | For-your-information notice, owners only | Pinned on every path |
| D4 | A dispute opens | Item, email, 3-day reminder, desk copy | The same | Item to one person | Email and reminder for events |
| D5 | Where an alert opens | The whole teams list | The child's registration | The general Events page | Open the row it is about |
| D6 | Who is told | People who run tournaments | The registration desk | Owners only | Whoever runs that part of the club (A1) |

**Words**

| # | What | Tournaments | House league | Events | Kept |
|---|---|---|---|---|---|
| D7 | A refund in progress | "Refunding to card…" | "Pending" | "Refund on its way" | "Refund on its way" |
| D8 | The bank took the money back | "Returned by the bank", "Taken back by the bank" | "Returned by the bank" | "Reversed" and "Taken back" | "Returned by the bank" for a debit, "Taken back by the bank" for a lost dispute |
| D9 | Recording a hand payment | "Record", "Paid on", "How it arrived" | "Mark received", "Date received", "How" | "Mark received", "Date received", "How" | "Mark received", "Date received", "How" |
| D10 | Money still owed | "Still due" | "Still owing" | "Outstanding" on a team bill | One word. "Held, unpaid" stays for held spots |
| D11 | An online payment on a staff row | "Online, card" | "Online, card" | "Card" | "Online, card" and "Online, bank debit" |
| D12 | How long a card refund takes | "It can take 5 to 10 business days to appear" | The same | "Your card company decides when it shows." | "Your card company decides when it shows" (A8) |
| D13 | The questions line | "Questions about this payment or a refund go to {club}" | "Questions go to {club}" | "Questions? Write to {contact}." | The events form, the shortest |
| D14 | A dead link | "This payment link doesn't work." | Both forms | "This link no longer works." | "This link no longer works." |
| D15 | The umbrella word | "card payments" and "online payments" | Both | Neither | "online payments", since bank debit exists |
| D16 | The fee setting's label | "Who pays it" in the set-up window, "Who pays the processing fee" on the card | The same card | The same card | "Who pays the processing fee" in both places |
| D17 | The button in a pay-link email | "Pay now" | "Your sign-up" | No pay link | "Pay now" for the first two |

D10's one word was not chosen on the page. Stage 2 brings the choice to the owner through `/marketing`.

**Formats**

| # | What | Tournaments | House league | Events | Kept |
|---|---|---|---|---|---|
| D18 | Money | "$450" on the team record, "$450.00" on pay pages | "$150" for staff, "$150.00" for families | Always with cents | Cents wherever the amount is a record of money |
| D19 | Paid and refund days | "Oct 24, 2026" | "Oct 24, 2026" | "Fri, Jun 12", no year | A record carries the year |

**Behaviour**

| # | What | Tournaments | House league | Events | Kept |
|---|---|---|---|---|---|
| D20 | How long Stripe's page stays open | 24 hours | 24 hours | 32 minutes | *Fine* for events, where spots are held. The other two: 2 hours (A7) |
| D21 | The payer sees a part refund | No | No | Yes | Yes on every path (B11) |
| D22 | A refund is held back during a dispute | Yes | Yes | No | Yes on every path (B7) |
| D23 | A refund while the switch is off | Refused | Refused | Allowed | Refused on every path (A3) |
| D24 | When a refund reaches the books | Part refund when Stripe accepts it, full refund when it succeeds | When Stripe accepts it | When it succeeds | *Fine.* Ruled per path. Leave, unless failed refunds become common |
| D25 | What a refund does to the figures | Raises Spent | Lowers Collected | Raises Spent | Lowers Collected (A4) |
| D26 | The Type filter in the ledger | Receipt under Tournament fees, refund under Expenses | Both under House league fees | Both under plain Income and Expenses | A refund sits with its receipt, and events get their own type |
| D27 | A hand refund dated in a closed year | No hand refund exists | Refused | Moved to today without saying | One behaviour, and it says what it did |
| D28 | A pointer to Payouts on the working screen | On the Teams page | On the Money page | None | On the Events screens too |
| D29 | After a payment fails to record | The team cannot pay again | The family can, in the whole-payment case | Refunded in full automatically | House league matches tournaments (B6). Events stay as they are |

**Different on purpose (leave):**

- The events button reads "Sign up and pay", because the same press signs the family up.
- Events have no pay link and no part payment. A family pays at sign-up, and the spots are released if the payment fails.
- Event emails avoid the words "receipt" and "Stripe". Those are `/legal`'s rules for ticket sales.
- Tournaments say "organizer" and the others say "club". A tournament host is not always a club.
- Three separate books: the tournament's, the season's, and the general ledger for events.
- Events show GST/HST and book a family-paid fee both ways when the sign-up is taxable. Ticket sales carry tax.
- Who can refund differs: tournament staff, the registration desk, Events staff, and never the treasurer. An owner
  ruling; it follows the module.
- A payout line names the team or the children, and never a person for an event. `/legal`'s rule.
- Whether the family's fee goes back with a refund differs by path and by who ended it. Each was ruled. One help line per
  path saying what to expect would help staff (Stage 2).

### 3.6 Is the code in one place where it should be?

**Shared, and right to be:** one door to Stripe and one builder for the pay page, used by all four paths
(`lib/stripe-connect.ts`); one place receives Stripe's messages and hands each to its path
(`app/api/payments/connect-webhook/route.ts`, `lib/online-payment-landing.ts`); one fee formula
(`lib/online-payment-fee.ts`); one source for the refund-policy words (`lib/refund-words.ts`); one module that closes open
pay pages (`lib/online-pay-pages.ts`); one core for disputes; guard tests that fail the build when a new door skips the
main rules.

**Separate, and right to be:** how a payment lands in each path's own record and book; the family emails for events,
which follow `/legal`'s ticket rules; who may refund, which follows each module.

**Separate, and drifting:**

| # | What | How it drifted | Bugs it caused |
|---|---|---|---|
| C1 | "Can this club take payments right now" | Assembled separately per path. Events skip the cancelled-club check (`readEventCardClub`, `lib/club-event-card-server.ts` 62–78), sponsorships skip the plan check (`sponsorCardFacts`, `lib/sponsor-card-server.ts` 41–50), and events add a terms check the others lack. | |
| C2 | Running a refund | Five separate runners, two different ideas of which Stripe errors mean refused, and a clean-up sweep that covers two paths of four. | B4, B7, B8 |
| C3 | Guards on a hand payment | The clearing check and the closing of the pay page sit at each door, so some doors lack them. | B2, B3 |
| C4 | Opening Stripe's page | "Open, save, undo on conflict" is copied four times, and "reuse an open page" three times with different answers when the page was paid meanwhile. | L3 |
| C5 | Coming back from Stripe | Three versions. The events one lacks a check the others have. | B17 |
| C6 | Who gets told | Five separate lists of people. Events send through a different notice path, which is why theirs are not pinned. | B12, B13, B14 |
| C7 | After a payment lands | Three paths re-check for refunds made in Stripe. Events do not. | L7 |
| C8 | The safety sweeps | The daily job checks overdue debits and stuck refunds for some paths only. | B4, B5 |
| C9 | State words staff read | Tournaments and house league share a word file. Events have their own. | D7 to D11 |
| C10 | Tests | The guards check the first version of the landing functions, and they were rewritten since. The events' functions are missing from the "only the landing may call these" list. Nothing tests Stripe's message door, the gate on each path, or a stuck refund. | |

**The shape of the fix (no rewrite):** four small shared pieces: one gate; one refund runner with one sweep; one "what is
owed changed" step with the guards inside the writers; one notice helper with one rule for who is told. Then one parity
test that lists every path against every row of §3.5 and fails when a path is missing, which is what stops the next path
(camps, clinics) drifting the same way. The refund sweep and the hand-payment guards are built in Stage 0, and the notice
helper in Stage 1, where the fix and the shared piece are the same work. The rest waits for the paid-events build.

### 3.7 Can the people using it follow it?

| # | What | Fix |
|---|---|---|
| U1 | **Payouts has three homes and no door from Events.** A League or Club plan finds it under Organization, Settings. A Tournament Plus plan finds it under Settings and access. Accounting has a third, read-only list. The Teams page and the house league Money page carry a quiet line that points the owner to it (`PayoutsStatusLine`). No Events screen does, and an event's price section never says cards are possible (`components/admin/kit/club/events/PriceBlock.tsx` 162–208). | One name and one path wording, and the same quiet line on Events. |
| U2 | **Connecting payouts quietly changes every priced event.** Once a club connects, families pay at sign-up, and Hold my spots and pay-the-club-directly disappear from priced events (an owner ruling, `lib/club-event-card.ts`). Nothing says so when the owner connects, or in the event window. | Say it in the set-up window and in the event's price section. |
| U3 | **The people doing the work cannot see why cards are off.** The quiet line shows for the owner, and a status line for the treasurer. A registrar, a tournament director or an event organizer sees nothing. | A read-only one-line state for anyone who can take fees or refund. |
| U4 | **The terms notice says payments stay on while event sign-ups are closed.** When the Payments Terms change, the notice, the email and the reminder say "Online payments stay on." (`lib/online-payment-words.ts` 120, 122, 129). Priced event sign-ups close until an owner agrees to the 10 December terms. | Name events in the notice and in the event window. Wording through `/legal`. |
| U5 | **The refund policy is clear to the payer and unclear to the club.** One club policy, with optional words per path; only the owner writes it; required before payments start; the payer sees it before paying; the receipt keeps the words they saw. But nothing tells the club the product will not enforce it, and the treasurer is sent "Write a refund policy" for a card they cannot open. | One line on the card: you decide each refund. Send that notice to the owner only. |
| U6 | **The tournament's Fees and payments card never mentions cards.** | One hint under the fee model that points to Payouts. |
| U7 | **Who can do what is hard to predict.** Each rule has a reason, and nobody is shown the whole picture. | A short "who does what" block in the Payouts help and on the card. |
| U8 | **Words a volunteer will not know:** Payouts. Held by Stripe. Bank asking. Refund by hand, beside Mark refunded. Entry lowered. Not tracked here. Not filed on their Club tab. | A plain second line where each first appears, written with `/marketing`. |
| U9 | **Help covers tournaments fully and the others in part.** Tournaments have seventeen topics on online payments. House league has nothing on turning cards on. Events have little on payouts and the books. | Bring all three to the tournament standard, through `/docs` (Stage 2). |

**Who can do what today** (the picture U7 asks for):

| Role | Set up payouts | See payout status | Refund | Gets the alerts |
|---|---|---|---|---|
| Owner | Yes | Yes | Yes, on every path | Everything |
| Admin | No | Yes on League and Club plans | Yes | Tournament and house league alerts. No event money alerts |
| Treasurer | No | Yes | No, by owner ruling | Stripe needs something, and refund policy missing |
| Registrar | No | No | House league only | House league alerts |
| Tournament staff | No | No | Tournaments only | Tournament alerts |
| Events staff | No | No | Events | None |

Stage 1 changes the last column for events (A1).

## 4. Records that state the old rule

A ruling that changes a fact changes every record that states the old one. The stage that builds a ruling updates these
in the same unit of work. List made 2026-12-11; re-run the search at build time.

**Stage 0 (2026-12-11) updated** the code comments and words of facts 1, 4, 6 and 7, the dictionary line, and the two
`CLUB_TIER_STAGE12_PAYMENTS_PLAN.md` pointers, and corrected the unpublished Payments Terms 2026-12-10 (O0-2), so the
fact 7 quotation below is the old text. **Owed to `/docs`:** the help lines of fact 6 (`tournaments.tsx` 984–989, 367,
828, 868) and fact 7 (`house-league.tsx:1988`).

Lines marked **(opened)** were read by the audit session; the rest are a helper's census and are leads. The helper
searched words files, email builders, help content, the legal documents, components, the active plans, `docs/agents/`,
`memory/`, `TODO.md` and the rule files, and skipped the archive and the migrations. About 70 further internal lines
(walks, drawings, copy decks of finished stages) repeat these facts and are history: leave them.

### Fact 1 — a pay page stays open 24 hours (A7)

Nothing a customer reads states it. No help article, words file, email or legal document changes.

- Code comments: `lib/stripe-connect.ts:156`, `app/api/pay/team/[token]/route.ts:22`,
  `app/api/pay/league/[token]/route.ts:23`, `lib/online-pay-pages.ts:155`.
- Plan: `CLUB_TIER_STAGE12_PAYMENTS_PLAN.md` 428 and 459 (builder's facts; add a pointer to this plan, do not rewrite).
- Not ruled: a sponsor's pay page has the same 24 hours (`lib/sponsor-card-server.ts:29`). A7 names tournaments and
  house league.

### Fact 2 — "5 to 10 business days" (A8)

- Tournaments: `lib/online-payment-words.ts` 273, 356, 1000; help `lib/help-content/tournaments.tsx:1304`.
- House league: `lib/league-pay-words.ts:64`; `lib/house-league-money-words.ts` 485, 562, 760; help
  `lib/help-content/house-league.tsx` 1841, 1887 (search text), 2067.
- Sponsorships, the fourth path: `lib/club-sponsorship-deal-words.ts` 725, 748, 755. The page compared three paths, so
  whether "every path" takes sponsorships with it goes to the owner in Stage 2 (recommended: yes, one sentence).
- **The published Payments Terms say it** for a sponsor refund: `lib/legal-documents/payments/2026-12-10.md:128`, "It can
  take 5 to 10 business days to appear, depending on the card company; we cannot say exactly when." **(opened)** A
  published version is never edited; changing the sentence is a new version, and `/legal` decides whether it must change.
- `/legal` already holds an open owner call on this: **O-S7, "sweep the remaining flat '5 to 10 business days' lines"**
  (`docs/agents/legal/LEGAL_INDEX.md:98`, **opened**). A8 answers it. Stage 2 tells `/legal` so the call is closed there.
- Not this ruling: the platform admin's own lines about refunds of **our** plan fees (`MoneyTab.tsx:904`,
  `lib/help-content/platform-admin.tsx` 255, 323).

### Fact 3 — a tournament or event refund counts as spending (A4)

- **The book lines do not change.** `/accounting`'s standing position is that a refund is "visible expense lines under
  the landing's own items (never contra-income or a void …)" (`docs/agents/accounting/ACCOUNTING_INDEX.md:49`,
  **opened**), and house league follows it too: its refund is an expense line that the **figures** net against the fees
  row (`isFeeRefund`). A4 is therefore a change to the figures, on the house league pattern. `/accounting` confirms this
  reading before Stage 4 builds.
- Help that states the old figure: `lib/help-content/tournaments.tsx` 1161 ("The tournament's net is its revenue less
  refunds less payment processing") and 1319; `lib/help-content/accounting.tsx:112`. Help that names house league only
  and stays true: `accounting.tsx:819`, `house-league.tsx:2340`.
- Code comments that state "a house-league refund" as the one case: `lib/club-money-figures.ts` 645, 652, 822, 835, 845,
  857; `lib/club-budget-report.ts:678`.
- Dictionary: `docs/agents/db/DATA_DICTIONARY.md` 2504, 10721, 11287, 11542, 11574.
- Decisions: `memory/design_decisions.md:1138`; `CLUB_TIER_STAGE12_PAYMENTS_PLAN.md:548`.

### Fact 4 — refunds and the switch (A3)

- The rule: `lib/online-payments-switch.ts` 14–16 **(opened)**. Its line 15 also says a test "proves production is
  off", which stopped being true on 2026-11-23: fix the comment in the same change.
- Refusal sentences in use, three different ones: house league `registrations/[regId]/route.ts` 185 ("Refund another
  way.") and 343 ("Refund it in Stripe."); `card-refunds/whose/[unassignedId]/route.ts:108` ("Try again later."),
  **(opened)**; sponsorships `lib/club-sponsorship-deal-words.ts:745`.
- Events: `lib/paid-events-open.ts:16` describes its own off switch; the event refund doors read that one only.
- Stale, found on the way, not this project's rulings: `docs/agents/strategy/PLAN_PRICING_FACTS.md:12` still says the
  switch "keeps live payments off until counsel signs off" **(opened)**; the same stale claim sits in
  `GST_HST_STAGE6_TERMS_PLAN.md:239` and `docs/agents/legal/MILTON_PRESENTATION_SECURITY_BRIEF_REVIEW.md:33`. The Facts
  doc line is drift for `/strategy`.

### Fact 5 — event money notices go to owners (A1)

**This one moves published policy.** Three published documents state that owners are told:

- Privacy Policy `lib/legal-documents/privacy/2026-12-10.md` 190–192: "A family's request to withdraw shows on that
  list, and the club's owners are told in their Needs attention, naming only the contact". **(opened)**
- Data Terms `lib/legal-documents/data-terms/2026-12-10.md` 195–197: "A notice about a payment, a refund or a request to
  withdraw goes to your owners". **(opened)**
- Payments Terms `lib/legal-documents/payments/2026-12-10.md:149`: "tell your owners in FieldLogicHQ". **(opened)**

`/legal` saw the same gap between the comment and the query and wrote: "Policy and Data Terms are right … (Product
decision for /plan if the owner wants staff who open Events to see them: then the policy moves, not the other way
round.)" (`docs/agents/legal/BOARD_READY_STAGE5_P4_S5_VOICE_REVIEW_HANDOFF.md` 76–78, **opened**; also
`BOARD_READY_STAGE5_P4_S5_POLICY_ROUND_REVIEW.md` 81–83). A1 is that product decision. So Stage 1 starts with `/legal`
drafting new versions of the three documents, and the wider recipients ship with them, not before.

- Help: `lib/help-content/org.tsx` 3632 and 3676 ("The owner is told …"); 3708 and 3749 name no recipient.
- Code comments: `lib/club-event-card-server.ts` 15, 209, 455; `lib/club-event-refund-server.ts` 203, 314, 638;
  `lib/club-event-money-server.ts:5`; `lib/club-event-paid-words.ts` 326, 339; `lib/club-event-refund-words.ts:261`;
  `lib/online-payment-landing.ts:2201`.
- Plans and reviews that record "owners": `BOARD_READY_PLAN.md:2135`, `BOARD_READY_STAGE5_P4_BUILD_PROMPT.md:225`, the
  `/legal` reviews named above and `BOARD_READY_STAGE5_P4_SESSION3_CARD_REVIEW.md:53`,
  `…_SESSION4B_REVIEW.md:81`.

### Fact 6 — when a tournament team can be deleted (A6)

- Help: `lib/help-content/tournaments.tsx` 984–989 ("Can I delete a team that already has games?"), 367, 828 (search
  text), 868.
- Words: `lib/registration-words.ts` 195–197; the games warning in `app/api/admin/teams/route.ts:832`; the dialog in
  `app/[orgSlug]/admin/tournaments/registrations/page.tsx:640`.
- Dictionary: `docs/agents/db/DATA_DICTIONARY.md:1359`.
- **An earlier review already asked for this.** "Team and tournament deletes of paid online payments should be refused
  in the delete routes, `app/api/admin/teams/route.ts` … and `lib/db.ts` ~343, until refunded."
  (`CLUB_TIER_STAGE12A_SCHEMA_REVIEW.md` 135–137, **opened**.) It names deleting a whole tournament too, and "until
  refunded" is that review's answer to §1.1 point 4.

### Fact 7 — when the family's processing fee goes back (A2)

- The code and its words: `registrations/[regId]/route.ts` 340 and 349; `lib/house-league-money-words.ts` 303–304
  ("The processing fee goes back too, because the club declined this registration."), 744;
  `components/admin/kit/club/league/registrations/RegistrationsScreen.tsx:1223`.
- Help: `lib/help-content/house-league.tsx:1988`.
- A different case, an earlier ruling that stands: when a registration **ends**, the fee follows who ended it, and the
  convenor can change it each time (`CLUB_TIER_STAGE12_PAYMENTS_PLAN.md` 492–493, **opened**; help `house-league.tsx`
  2062, 2148; words `house-league-money-words.ts:516`, `online-payment-words.ts:951`). A2 is about a payment that could
  not be recorded, and does not touch it.
- **Who carries the fee, per the published Payments Terms** (`lib/legal-documents/payments/2026-12-10.md`, **opened**):
  115–117, "Neither part of the processing fee comes back on a refund (§4), except our fee on an event payment that
  arrived too late … When you include the processing fee in a refund, the whole of it comes out of your organization's
  balance." And for events, 149–151: "A payment we can't record is refunded the same way. The refund includes the
  processing fee the payer paid. We ask Stripe to return FieldLogicHQ's part of that fee; Stripe's part is not returned
  and comes out of your organization's balance." So events already return our part when a payment could not be recorded,
  and the other two paths do not. See §1.1 point 7.

## 5. Routes each stage takes

| Stage | `/accounting` | `/legal` | `/marketing` | `/design` | `/docs` |
|---|---|---|---|---|---|
| 0 | Yes, for A2 (who carries the returned fee, and what stays with us) and B9 | Yes: A2 against the published Payments Terms; the refusal words and the two payer-page sentences | | | |
| 1 | | Yes, first: new versions of three published documents (A1); then every new email and notice | Yes: the notice words | | Offer |
| 2 | | Yes: the A8 sentence on two more paths | Yes: first | | Yes |
| 3 | | Yes: U4's notice | Yes: U8 | Yes: first | Offer |
| 4 | Yes: A4 changes what the club's figures say | | | Yes: first | Yes |
| 5 | | | | | |

- **Database.** Stage 0 expects none or little. A stage that needs a migration updates the data dictionary and the
  snapshots in the same unit of work.
- **The daily job.** B4 and B5 change what a job does when it runs by itself
  (`app/api/platform-admin/stripe-fees-daily/route.ts`, scheduled by migration 395). Read 2026-12-11: the route is not on
  the watched list (`WATCHED_PATHS` in `scripts/check-agent-automation.mjs`), so it is product code; the schedule is not
  touched, and the commit message says what the job now does.
- **Business decisions.** A2 (when a family's processing fee goes back) and A9 (a per-tournament, per-season or
  per-event fee payer, deferred) are offered to `/strategy` for the Business Decisions Log.
