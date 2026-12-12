# Online payments, one standard, Stage 1 Session C: `/legal` read of the words (O0-4 refund door, P1 payer line), with the `/marketing` voice pass
**Last verified:** 2026-12-12
**Re-verify by:** the promote day; the next Payments Terms version
**Depends on facts:** Payments Terms `2026-12-11` (frozen provisional, not yet on production; production serves `payments/2026-12-10.md`, never touched); Privacy and Data Terms `2026-12-11`; `ONLINE_PAYMENTS_STAGE1_SESSION_B2_REVIEW.md`; plan `ONLINE_PAYMENTS_DEEP_DIVE_PLAN.md` §2 Stage 1 (P1 ruled as written 2026-12-11)

Not legal advice. Read against the uncommitted diff of `lib/online-payment-words.ts` (`UNRECORDED_WORDS`, `teamUnrecordedWhy`, `notRecordedNotice` + `teamGone`, `PAY_WORDS.error.unrecorded`, `PAY_LINK_LINE_WORDS.cause.unrecorded`), `lib/team-pay-facts.ts`, `lib/team-pay-refusal.ts`, `lib/team-pay-view.ts`, `lib/online-payment-landing.ts`, and the new `GET` in `app/api/admin/tournaments/[tournamentId]/registrations/online-payments/route.ts`. The reason strings were checked against what the landing really records as `land_error`: `online-payment-landing.ts:1109-1111` (the "Stripe took X, not the Y CAD the page asked for" mismatch), mig 382 `:704` ("The team is no longer in the tournament."), mig 345 ("Our team has no entry fee").

## Verdict
**No MUST.** P1 states what the product does for the payer (the money is in the club's Stripe balance, the club is told, the club's own record offers the refund), and it promises nothing FieldLogicHQ itself must do. One SHOULD (a Payments Terms sentence so "the organizer will refund it" is backed by the contract, not only by the screen). Four NOTEs. No CASL or consumer-protection change.

## LEGAL

### (1) Does P1's line promise anything the product doesn't do?
"{Club} will refund it." is a statement about the **club**, written by us. What the code does: Stripe's money sits in the club's balance; the landing raises the staff item (`raiseOnce`, `online_payment_not_recorded`) to the people who can refund; the record shows a "Not in the record" group with the refund door; the team list shows "To refund"; and the pay page blocks a second payment (`unrecorded_payment`) until it is refunded. Nothing **forces** the club to press the button. Exposure assessment:
- **Not a FieldLogicHQ promise.** Payments Terms §6 (`2026-12-11.md:109`): "Your organization decides refunds … We do not decide refunds or make them on your behalf, with one exception for event tickets." §1 (`:13`): "Your organization is the seller." The refund obligation to the payer is the club's. The sentence names the club as the one who refunds, which is what the Terms already say.
- **But the Terms do not yet describe this case.** The only "a payment we can't record" sentence (`:152-153`) sits in the event-ticket bullet, where **we** make the refund. A reader (or a club) could take it to cover a tournament team too. The Terms say nothing about the tournament-team case where **the club** refunds, and P1 now tells payers that is the arrangement. See SHOULD 1.
- **No contradiction** with `2026-12-10.md` (served): it has no sentence on a payment that could not be recorded for a tournament team at all. `2026-12-11.md` §4 and §6 on the fee (`:71-75`, `:115`) agree with the confirm's fee line: the fee goes back inside the refund and comes out of the club's balance.
- **The worst case is a club that never refunds.** The payer then reads "will refund it" and cannot pay again (a block that already existed; before, the line said "still being recorded", which was worse because it never would be). That is the club's breach of its own duty as seller, and the payer's route is the contact the line names. The screens give the club three prompts (notice, record group, list chip). Whether the staff item re-raises on a schedule I did not check.
- **Order of refusals:** `switch_off` and `not_taking_payments` still come before `unrecorded_payment` (`team-pay-facts.ts:120-125`). A payer whose money was taken while the club switched payments off reads "Online payments aren't available yet", not P1. True, not misleading, but it is not P1's promise (NOTE 3).

### (2) The payer's email in the staff confirm; the club's contact on the pay page
- **"We email {address} that it was refunded."** The address is the one the shipped `sendRefundEmail` already sends to; it is shown only to staff who can refund online (`canRefundOnline`, same doors as the refund), on a screen that already shows the team's contact. Data Terms §12 (`data-terms/2026-12-11.md:198`, "A notice names at most the sign-up's contact") is about **notices**; the confirm is a staff screen and the address is the payer's, i.e. the contact. Nothing new is collected, stored or sent. Passes.
- **The club's public contact on the pay page.** `clubContact` was already read and shown on that page (`team-pay-view.ts`, before the diff); the change only reads it once and reuses it in the line. It is the address the club chose to publish on its public site; the club decides whether it is a person's. Passes. When the club has no public contact the line names the club only, and a payer cannot write to a name (NOTE 2).
- **Staff notice content:** `payer: null` is passed, so the notice names no one (Data Terms §12 holds; the title carries the contact as every notice does). `forWhat` is the payment's description (entry fee and team), a team name, not a person.
- **A deleted team's refund sends no email** (the confirm says so). The payer then hears only from the coach, who is told by the club. No privacy issue; a service gap (NOTE 4).

### (3) CASL and consumer protection
- **CASL:** no new email. The refund email is the shipped one and stays a transactional message that completes a payment the payer made (s.6(6)); no consent or unsubscribe line is needed, as in the B2 review. The pay-page line and the pay-link refusal are on-screen text, not messages. No change.
- **Consumer protection:** the seller (the club) owes the payer a refund of a charge it cannot honour; our words state that plainly, give the contact, and promise no timing. The payer is a team (a coach paying for a team), usually a business purchase; if the coach is an individual, Ontario's internet-agreement rules bind the **seller**, not us, and nothing in the line restricts a right. The card refund's timing stays "Your card company decides when it shows." in the confirm (house rule held). No change.

## SHOULD
**1. Payments Terms `2026-12-11` §6: one bullet for the tournament-team case** (edited in place, unserved, no new version; sha recomputed by the main session; `2026-12-10.md` untouched). Insert directly after the "A payment for spots that are no longer held" bullet (after `:157`):
```
- **A team or league payment we can't record.** If a card or bank payment for a tournament team or a house league
  registration arrives and we can't put it on the record, for example because the team was removed from the
  tournament after the payment page opened, the money stays in your organization's Stripe balance and we tell your owners
  and the people who can refund it. Your organization refunds it, from the team's record or in Stripe; we do not refund
  it for you. The payer is told on the payment page that your organization will refund it. The refund includes the
  processing fee the payer paid, and neither part of that fee comes back to your organization (§4).
```
Why: it makes P1's "the organizer will refund it" a statement of the contract rather than only of the screen, keeps the line between the event-ticket exception (we refund) and everything else (the club refunds), and says who bears the fee, which the confirm already does. It describes only built behaviour (house league's "being checked by {club}" page is its own, shorter wording of the same state). `PAYMENTS_TERMS_SUMMARY` needs no change; Privacy and Data Terms `2026-12-11` need none (the refund email is already a listed email, no new data).

## NOTE
1. **"Your payment of $X" can be a sum.** `loadTeamPayFacts` adds every unrecorded row for the team; with two the line reads as one payment. Rare (the first one blocks a second), harmless in effect. Fix only if the code is touched: pass the count and say "Your payments of $X".
2. **P1's contact falls back to the club's name** when it has no public contact, which gives the payer nothing to write to. A product call, not a legal one; nothing to change in the words.
3. **P1 does not show when payments are off** (above). Fine as built; recorded so nobody expects P1 on a switched-off club.
4. **A deleted team's payer is told by no one but the coach.** The confirm's "Tell the coach yourself." covers it. Consider a one-line help-article mention (`/docs`).
5. **Bank refunds:** the opening says "arrives in about 3 business days" with no "your bank decides when it shows". The card rule is held; the bank clause should match the event words (`club-event-refund-words.ts:29`). Below, as a `/marketing` string.

## Marketing: voice and plainness
**Verdict: on voice.** Plain, short, no "Stripe" or "receipt" in anything the payer or a family reads (Stripe appears only on staff screens, which the rule allows), "installment" is not touched, no clock, no superlatives, one spelling ("organizer" is the payer-facing word, "club" the staff-facing, as the drawing had it). The drawing's words survive almost verbatim; drift matters in three places, all below.

**Confirmed as built (the two you asked about):**
- **"the processing fee the team paid"** (drawing: "the family paid"): **confirm the build.** The tournament's payer is the team, so "the team paid" is true; "family" would be wrong for a tournament and right only for house league. (`UNRECORDED_WORDS.fee`.)
- **"Stripe took a different amount from what the pay page asked for."** replacing "The amount didn't match what the team owed.": **confirm the build.** The refusal is `session.amount_total !== expected` (`online-payment-landing.ts:1109-1111`): Stripe's figure against the figure the payment was opened for, not the team's balance. The drawing's sentence would blame the balance; the build's is true. It is staff-facing, so "Stripe" is allowed. No edit.
- **P1** (`PAY_WORDS.error.unrecorded`): **keep exactly as ruled.** "Your payment of $X couldn’t be added to {team}’s record. {Club} will refund it. Questions go to {contact or club}." Three short sentences, the money, the owner of the fix, where to ask. No timing promised, correct.
- **`PAY_LINK_LINE_WORDS.cause.unrecorded`** ("A payment that couldn’t go on the record is waiting to be refunded", used as "{cause}, so no new link goes out."): keep. Reads clearly in both frames.
- **`notRecordedNotice` last line** ("Refund it to the card from the tournament’s teams or in Stripe."): keep.

**Replacements (old → new):**
1. `teamUnrecordedWhy` fallback (also what staff read when the reason is not one of the four):
   - OLD: `Something went wrong on our side.`
   - NEW: `We couldn’t work out why.`
   - Why: it is shown after "Couldn’t be added to the team’s record." and may not be our side (a team change, a removed row); it reads as an admission of fault we cannot back, and "We couldn’t work out why" is true in every case.
2. `UNRECORDED_WORDS.emailGone`:
   - OLD: `No email goes out, because the team is gone. Tell the coach yourself.`
   - NEW: `No email goes out, because the team has been removed. Tell the coach yourself.`
   - Why: "the team is gone" reads like the team vanished; "removed" is the word the opening already uses ("the team has since been removed from {tournament}").
3. `UNRECORDED_WORDS.opening`, bank branch (a bank's timing clause, matching the event words):
   - OLD: `It goes back to the bank account ending 1234, and arrives in about 3 business days.`
   - NEW: `It goes back to the bank account ending 1234. It takes about 3 business days, and your bank decides when it shows.`
   - (No-last-four variant: `It goes back to the bank account. It takes about 3 business days, and your bank decides when it shows.`) The card branch stays `Your card company decides when it shows.`
4. **Optional, not asked to change:** the record row shows three phrasings of one state ("Not in record" the tag, "Not in the record" the group, "couldn’t go on the record" the menu hint). They are each short and right for their space; if one is unified, make the tag `Not in the record` where it fits.

## Policy contradiction check
- Data Terms `2026-12-11` §12 (a notice names at most the contact; no email names anyone coming): holds, `payer: null`.
- Payments Terms `2026-12-11` §6 "Your organization decides refunds": consistent with P1; made explicit by SHOULD 1. §4 fee: consistent with the confirm's fee line.
- House rules: no "receipt" or "Stripe" in a family or payer line; card timing as "Your card company decides when it shows."; no "5 to 10 business days" in the new words (the old sponsorship line is not part of this change).
- Spelling: no variant word; no clock written; "organization" in the Terms text, "organizer" the payer word as shipped.

## Lawyer's eye
No new gate. Advisable as before: how the Payments Terms describe a refund the organization owes when a payment could not be recorded, next to the limits in §6 and §8.
