# A move is the club's choice — `/legal` review of the 2026-12-14 ruling
**Last verified:** 2026-12-14 (against the code and the frozen texts; the Ontario statute could NOT be re-read, see L-1)
**Re-verify by:** the build of this ruling (re-read every word drafted here against what it renders), or the Consumer
Protection Act, 2023 coming into force
**Depends on facts:** `LEGAL_FACTS.md` (the club is the seller of its event, Terms §4; FieldLogicHQ is not a party to the
payer's purchase); `ONTARIO_CONSUMER_INTERNET_AGREEMENTS.md` "Amending" (partly verified 2026-11-30)

Not legal advice: research and a recommendation. The lawyer's-eye items are at the end; none is a gate (owner 2026-11-04).

## The ruling under review
`docs/projects/active/BOARD_READY_PLAN.md`, "⚖ A move is the club's choice — RULED 2026-12-14". It amends Part 4 Session 4B
ruling 2, ruling 9's fixed line and the 2026-12-13 team move ruling:
1. Fixed line → "If {club} cancels this event, it refunds what you paid." (families and team bills). Cancel unchanged.
2. A move falls under the club's own refund policy; the Move window carries one choice, unticked by default, "Refund anyone who
   asks, in full, until the new day". Ticked = today's moved behaviour; unticked = a request after a move is an ordinary one.
3. A payment or team bill whose stored line reads "or moves" keeps no Say no.

## Verdict
**Sound, and it lowers FieldLogicHQ's own exposure.** The forced refund was never a legal requirement on FieldLogicHQ. It was
(a) a promise the product wrote in the club's name and the club could not edit, and (b) a promise FieldLogicHQ wrote to clubs in
the Payments Terms ("FieldLogicHQ does not let you say no"). The 4B review's M2 rested on (a): once the family has read "or
moves", refusing breaks it. Remove the words from new payments and M2's ground is gone for them; keep them for old payments
(ruling item 3) and M2 still holds there. The Ontario amendment point (4B review item 1) is the **club's** duty as seller, and
the Payments Terms §8 already puts it on the club ("refunding under your refund policy and the law when an event is cancelled,
changed, moved or not delivered"). The unticked path does not stop a club complying: it can still say yes, or Refund and take
off the list, at any time. What FieldLogicHQ must not do is print a promise the product then lets the club break, or tell a family
the club "will refund" when it may not. The MUSTs below are all about that.

No MUST against the ruling itself.

## What the product says today (checked)
- **Payments Terms on production (2026-12-10, job 304) and the upcoming 2026-12-11 text**, §7 bullet "If you move an event":
  the club "refunds what they paid … FieldLogicHQ does not let you say no to that request while there is money to refund."
  (`lib/legal-documents/payments/2026-12-11.md:144-147`). §8's "refunding under your refund policy and the law when an event is
  cancelled, changed, moved or not delivered" (`:197`) is already right for the new rule and stays.
- **The fixed line** is one helper for families (`lib/club-event-paid-words.ts:27`) and one for team bills
  (`lib/club-event-team-bill-words.ts:164`). It is **stored per payment** (`club_event_payments.refund_fixed_line`, mig 580) and
  **per team bill** (`refund_fixed_line`, migs 628–641) — so ruling item 3 is buildable from data already kept (the one
  rewrite path is cleared in the note under the MUSTs).
- **Every after-move sentence promises a refund unconditionally:** the family move email `paid` / `clearing`
  (`lib/club-event-move-words.ts:88-92`), the Move window body (`:43-46`), the family ask box and asked line
  (`lib/club-event-refund-words.ts:423, 428`), the club's answer window (`:455, 459, 479, 523`), the team move email, bell, room
  and request lines (`lib/club-event-team-bill-words.ts:166, 434-464, 482-508`) and the club's Move-window line `cantSayNo`
  (`:452`, the line in the owner's screenshot).
- **Privacy** mentions the 7-day reminder "for a request about a moved event that nobody has answered"
  (`lib/legal-documents/privacy/2026-12-11.md:191-192`). True whether the reminder covers every moved request or only ticked
  ones; see S2.
- Production holds **paid family events** (board: "Done on production: free events and paid events"); **team bills are not on
  production**. So families on production may already hold the "or moves" line; no team does outside dev.

## MUST
**M1. Terms and code ship in the same promote — a new Payments Terms version rewrites the move bullet.** Production's terms promise
clubs the product refuses a Say no after a move; the new code lets them say no. Ship either without the other and a published text
is false. Replace the §7 bullet with:

> - **If you move an event.** If your organization changes an event's day, start time or venue after a payer has paid, or while
>   they are on the payment page, it chooses when it moves the event whether to refund in full anyone who asks to withdraw before
>   the new day. If it chooses to, or if the payer's sign-up was made under words that promised a refund when the event moves,
>   your organization refunds what they paid for the people withdrawn, including their share of the processing fee (from its
>   Stripe balance for a card or bank payment), and FieldLogicHQ does not let you say no to that request while there is money to
>   refund. Otherwise the payer's request is answered under your refund policy, like any other. Either way, what the law
>   requires of your organization as the seller still applies (§8).

The same applies to a team's bill: if the Payments Terms' event-ticket text covers team bills by the same bullet, the words
"payer" and "withdraw" already reach a team's take-off; if a team-bill sentence exists elsewhere in the upcoming text, it takes the
same change. **Classification: MINOR** under Terms §18 — it reduces no right of the organization and adds nothing it pays; it
removes a restriction FieldLogicHQ placed on it. Posted with its date; `oldestAccepted` unchanged; no notice email. Because the
2026-12-11 version is still UPCOMING (provisional, not served), the release may carry this as the next provisional version rather
than editing a frozen file.

**M2. The words a family or team reads follow its own promise, sign-up by sign-up.** A sign-up or team bill is on the "refund"
side when the move was ticked **or** its stored fixed line reads "or moves". Every after-move surface (move email, Your sign-up,
the ask box, the asked line, the team's email, bell, room and request lines, the club's answer window, the 7-day reminder) picks
its wording by that one fact. One event can hold both kinds after this ships; a single per-event wording would tell an
old-promise family "the club decides", which breaks the promise it paid under.

**M3. Unticked, nothing a family or team reads says the club will refund.** The current lines say "{Club} will refund what you
paid" unconditionally. Drafted words for the unticked side (to `/marketing` for voice; the facts are fixed):
- **Family move email, paid:** `If you can’t come on the new day or at the new place, open Your sign-up and choose Ask to
  withdraw. {Club} decides under its refund policy and emails you its answer. You can ask until {Event} starts.`
- **Clearing:** as today's, with the same last two sentences swapped in.
- **Taken back and held:** unchanged (neither promised a refund).
- **Ask box after an unticked move:** today's pre-move box (the club's policy above the buttons, `{Club} decides under its refund
  policy…`). The moved box (`… so it refunds what you paid…`) only on the refund side.
- **Team move email, room and bell:** `If anyone can’t come on the new day, a head coach can ask to take them off in Our list
  until {day}. {Club} decides under its refund policy.` In place of "{Club} takes them off and lowers your bill."
- **Refund side (ticked or old promise):** today's words, which the 4B review (M1–M3) and the Part 4 review already cleared,
  including the M3 limit sentence ("You can ask until {Event} starts").

**M4. A ticked move's promise can't be withdrawn.** Once the move emails go, the tick is fixed for that move. A later move on the
same event can be ticked or not, but a sign-up or team told "the club refunds anyone who asks" keeps that until the event starts
(the 4B review's M3 limit), even if a later move is unticked. Rule: a sign-up is on the refund side if **any** move it was told
of was ticked. Test: tick, move again unticked, ask: no Say no.

**Note (was a candidate M5, checked and cleared).** The only path that rewrites a team bill's stored fixed line is the bill a
cancel ended being billed again as its next version after Put it back (mig 641, 86A): the old version was cancelled and credited
in full, and the head coach sends again and reads the new line, so the new version is fresh acceptance. No change. A future path
that rewrites the line on a **live** bill must keep the stronger of the two.

## SHOULD
**S1. Say before payment what happens on a move.** With "or moves" gone, a family or team reads nothing about moves unless the
club's own policy says it. Add one fixed clause after the cancel line, on the check step, the paid copy and the team's bill:
`If {club} moves it, {club} decides under the refund policy above.` It is true in every case (a ticked move only adds to it), it
stops a payer assuming a refund, and it is the kind of refund-terms disclosure Ontario expects before an internet agreement (4B
review S3's reasoning). Pair it with a hint in Settings → Refund policy: "Say what happens if you move an event."

**S2. Keep the 7-day reminder for every request after a move**, ticked or not. A family waiting on a moved event is the case most
worth a nudge, and the Privacy sentence stays true without a new version. If the build limits it to ticked moves, the Privacy
text is still accurate as written; no MUST either way.

**S3. Tell the club, in the Move window, what the tick does and what it doesn't.** Under the unticked choice: `Unticked, anyone
can still ask to withdraw until the new day, and you answer under your refund policy. If someone can’t come on the new day, the
law may still expect a refund; that is yours to judge.` Under the ticked choice: today's line ("Anyone who paid can ask to
withdraw until {Event} starts, and you refund what they paid, including the processing fee they paid…"). This replaces
`cantSayNo` and the 4B "your refund policy's fixed line" sentence. It is the one place FieldLogicHQ should point the club at its own
seller duty, because the product has just handed the call back to it.

**S4. "You moved this event, so this request can’t be refused"** (club side) appears only on the refund side; on the unticked side
the club's answer window reads as for any request, with a fact line `You moved this event on {day}.` so the club decides knowing it.

**S5. Help content** (`/docs`): the Club events articles that describe "after a move a family can withdraw and you refund" change
with the build.

## Owner asks
- **None required.** One optional call: the tick's default. The ruling says unticked (most flexible for the club). Legally either
  default is fine once M2–M4 hold; the unticked default puts the most weight on S1 and S3 being built, because the payer learns about
  moves only from the club's policy.

## What this does not change
- Cancel: still refunds everything, fee included; the fixed line still promises it; the Payments Terms bullet on cancelling stands.
- The 4B review's M1 (no move notice sends a family to a door that isn't there) and M3's limit sentence on the refund side.
- CASL: every move email stays a notice about the person's own purchase, not a CEM; the unticked words add no offer.
- Terms §4 seller sentence: unchanged and still right — the club sells, the club decides, FieldLogicHQ processes.

## L-1. The Ontario rule could not be re-read
ontario.ca and CanLII refused automated fetches on 2026-12-14 (both statute and O. Reg. 17/05). The amendment rule stays "partly
verified 2026-11-30". A further rule worth checking by hand: whether the Act lets a consumer cancel an internet agreement for
services when the supplier does not begin on the date in the agreement (a move later by weeks is that case). Either way it is a duty
of the club as seller, which the Payments Terms §8 already places on it; it does not change the verdict, only how strongly S3
should word "the law may still expect a refund".

## Lawyer's eye
- **The Payments Terms move bullet (M1)** — whether a MINOR classification holds for a club that priced events relying on "the
  product won't let you refuse" (low risk: that was a restriction on the club, not a right of it).
- **Ontario CPA for a club's event sold online to a family** — the amendment rule, the late-start cancellation rule, and whether a
  non-profit selling to its own members is in scope at all (untested, L-1). A team's bill bought by a head coach for a team is
  probably not a consumer purchase; untested.
