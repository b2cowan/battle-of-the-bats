# A move is the club's choice — `/legal` read of the BUILD (against M1 to M4 and S1 to S5)
**Last verified:** 2026-12-15 (code and the unserved Payments Terms read on `dev`, uncommitted; nothing run, the SQL fixture was read, not re-run; the Ontario statute still not re-read, see L-1 of the pre-build review)
**Re-verify by:** the promote day (the file freezes then), or any later edit to the words listed below
**Depends on facts:** `LEGAL_FACTS.md` (the club is the seller of its event; FieldLogicHQ is not a party to the payer's purchase); the pre-build review `BOARD_READY_MOVE_IS_THE_CLUBS_CHOICE_REVIEW.md`

Not legal advice: research and a recommendation. No lawyer gate (owner 2026-11-04).

## Verdict
**No MUST. M1 to M4 are met in the built words and the SQL; S1 to S5 are built.** Three SHOULDs, one of them a replacement
sentence for the "What changed" line. All three are cheap while the 2026-12-11 Payments Terms are still editable; after the
promote the file freezes.

## M1 — the Payments Terms bullet: met, and editing in place is acceptable
- **Where it is.** The bullet is in **§6 "Refunds"** (`lib/legal-documents/payments/2026-12-11.md:144-151`), not §7 as the
  pre-build review said (the numbering moved; §7 is now "Disputes"). My drafted text is carried with one small change in
  order, and it adds a closing clause that points to §8. Content matches the code: a ticked move, or a sign-up made under
  words that promised a refund on a move, refunds and has no Say no; otherwise the request is answered under the club's
  refund policy.
- **In place is fine; the pre-build "next provisional version" was the cautious route, not the only one.** Checked: the file
  is not on production (`origin/master`, last commit 2026-12-10, carries `2026-11-24`, `2026-11-28` and `2026-12-10` only);
  the registry sha in `lib/legal-documents.ts` (`02be96f8…`) equals the file's sha256 today; the registry comment above the
  entry records the edit and says it was re-hashed, in the same form as the three earlier in-place edits. No production club
  can have agreed to this text. Two conditions, both already true or already written: (1) the edit stops at the promote (the
  build test freezes it; the comment says "never apart" from migration 648's code); (2) a dev or staging agreement to
  "2026-12-11" made before this edit read the older words of the same version string. That is test data only, and I would not
  add a version for it.
- **Classification: MINOR, and the right clause is the Payments Terms' own §13, not Terms §18** (my pre-build text said
  Terms §18; that was a slip). §13 requires 30 days' email only for "a change that reduces your organization's rights or
  increases what it pays". This one removes a restriction the product placed on the club. A new version still asks every
  connected club to agree again, as for any version (already recorded in the registry comments).
- **Team bills.** The bullet says "payer" and "withdraw"; a head coach asks to take people off a team's list. No other §6
  passage describes a team take-off, and the old bullet did not either. Not a defect; see SHOULD 1 for one optional phrase.

## "What changed" line (`PAYMENTS_TERMS_SUMMARY`, `lib/online-payment-words.ts:93`)
It does not mention the move change, and the move change is the only edit in this version that changes what a club promises
its payers. A club asked to agree again should read it. Replacement (my text; the product never writes it):

> Sections 4 and 6 now say who at your organization is told about event money, that a refund we make waits while online payments are switched off, that neither part of the processing fee comes back on the refund we make for a late event payment, and that when you move an event you choose whether to refund in full anyone who asks to withdraw; if you don't, their request is answered under your refund policy.

Also update the comment above it (`// 2026-12-11: …`) to name the move change.

## M2 — the words follow each sign-up's own promise: met
- Family promise is `move_promised_at` (stamped by `club_event_move` for a ticked move or an old stored line; never cleared).
  Every after-move surface reads it: the move email (`lib/club-event-move-server.ts:100-102` through
  `promisedOrPolicy`, `lib/club-event-move-words.ts:136-141`), the copy email for a family on Stripe's page
  (`lib/club-event-card-server.ts:313`, `lib/club-event-paid-words.ts:315-316`), Your sign-up
  (`components/public/YourEventSignup.tsx:122-123, 234, 300, 311`), the club's card, answer window and desk line
  (`WhosComing.tsx:795-796, 1181-1198`; `lib/club-event-refund-server.ts:1013-1017`), the reminder
  (`club-event-move-server.ts:167-173`).
- Team promise is derived the same way in TypeScript (`lib/club-event-move.ts:108-111`, word for word the SQL
  `club_event_team_move_promised`) and read by the move email, bell, room, the coach's window, the club's answer window and the
  reminder (`lib/club-event-team-notice-server.ts:105-119`, `TeamListWindow.tsx:168, 280-281, 395-396, 456`, `panel.tsx:2154,
  2190-2208`, `TeamLists.tsx:419-420`, `club-event-team-list-server.ts:1068-1072, 1116-1124`).
- A grep of `lib`, `components` and `app` for the refund-promise phrases ("will refund what", "you refund what", "can't be
  refused", "can't say no", "takes them off and lowers") finds every remaining use behind the promised branch. None is left
  unconditional. The only `cancels or moves` strings are the old-line constants, the comments and the help keywords.

## M3 — nothing says the club will refund when the move was not ticked: met
Family move email, clearing email, copy email, ask box, asked line, club desk line and answer window, team email, bell, room,
request line and list-open line all have a policy side whose words are my drafted ones or a close variant. "Taken back" and
"held" are unchanged. `fixedRefundLine` carries the second sentence ("If {club} moves it, {club} decides under the refund
policy above."), stored per payment and per team bill; an empty stored line reads as the old line, which is right for pre-580
payments and is what the SQL does (`club_event_line_promises_move`).

## M4 — a ticked move's promise cannot be withdrawn: met
`move_promised_at` is written once (`case when m.move_promised_at is not null then m.move_promised_at …`,
`648_a_move_is_the_clubs_choice.sql`) and nothing clears it, including Mark received being undone (migration 592's trigger
clears `moved_at`, not this). The team promise is derived from "any move after the list was sent that was ticked" and the
list's `sent_at` is kept on a re-send while the sign-up is still coming (`641…sql:831`), so a later unticked move cannot undo
it. The fixture's section M (tick, then an unticked move, then undo and redo of Mark received) covers exactly this. I read it;
I did not run it.

## S1 to S5
- **S1 met.** The fixed line's second sentence is on the check step (`ClubEventSignupForm.tsx:360`), the paid copy and held
  email, the team's Send window and the stored record. The Settings hint (`RefundPolicyCard.tsx`, `eventHint`) ends "Say what
  happens if you move an event." as recommended.
- **S2 met.** The reminder SQL is unchanged and runs for every request after a move; only the words differ
  (`reminderTitlePolicy`, `reminderBodyPolicy`, and the team's `reminderBody(…, promised)`). **The Privacy sentence stays true**
  ("once more, seven days later, for a request about a moved event that nobody has answered", `privacy/2026-12-11.md:191-192`):
  it says nothing about a tick. No new Privacy version. No new personal data: the two new columns are a timestamp and a
  boolean on records that already exist.
- **S3 met, with a wording gap (SHOULD 2).** The window carries one tick, unticked by default; the ticked line is today's and the
  unticked line is mine word for word, including "the law may still expect a refund; that is yours to judge", plus a line for
  sign-ups that keep an earlier promise (`keptPromise`).
- **S4 met.** Unticked, the club's answer window and the desk line say "You moved this event on {day}." and keep Say no.
- **S5 met.** Help (`lib/help-content/org.tsx`) describes ticked, unticked and the old-line case, the fixed line's new words,
  the answer window's fact line, "Say no" and the reminder. It repeats the "until the new day" wording from SHOULD 2.
- **CASL: no change.** Every move email stays a notice about the person's own purchase; the unticked words add no offer.

## SHOULD
1. **Say "until the event starts" where the product means it (Terms bullet, Move window, help).** What the product enforces for
   a family is `club_event_family_until` (the event's start; the end of the day for an all-day event), and every family email
   promises "You can ask until {Event} starts" (`club-event-move-words.ts:99-103`). Three places say "until the new day":
   the Payments Terms bullet ("anyone who asks to withdraw before the new day", `:145-146`), the Move window's unticked line
   (`MV.window.yourPolicy`, "Anyone can still ask to withdraw until the new day") and the help bullets (`org.tsx:3823-3824`).
   The ticked line directly under the tick already says "until {Event} starts", so the window contradicts itself when the tick
   is switched. For the Terms this matters most: it is the contract, and it describes the refusal FieldLogicHQ imposes as
   ending earlier than it does. Proposed Terms words (replaces "before the new day"): "anyone who asks to withdraw until the
   event starts (for a team's list, until the event's day)". If the owner wants the tick's label kept as ruled ("…until the new
   day"), the hint beneath it should still say "until {Event} starts" for families, and the Terms and help should follow the
   hint. This is the owner's call on one word; recommend the Terms and the hint say "starts".
2. **"What changed" sentence** (above). Not blocking, but do it in the same edit as SHOULD 1 so the file is re-hashed once.
3. **Help: the Settings row "What FieldLogicHQ does with it"** (`org.tsx:2225`) lists the move exception only for a ticked move.
   A sign-up made under the old "cancels or moves" line is also refunded whatever the policy says (the Say no article already
   says so). Add "or a sign-up made under the old cancels-or-moves words". Optional: one parenthesis in the Terms bullet for a
   team ("a team's request to take people off its list works the same way") if the owner wants teams named.

## Notes, not defects
- **Deploy window.** The check step shows the new fixed line, but the sign-up sends no "expected line", so a family who loaded
  the page before the deploy and presses Pay after it read the old promise and is stored with the new one. Only a sign-up
  that straddles the deploy (minutes) is affected; the consequence is small. A guard would need migration work; I would not
  build it. Recorded so nobody is surprised.
- `lib/online-payment-words.ts:1438` ("the cancel-or-move line shown before payment", Copy the facts): still accurate as a
  label for a line that now has a cancel sentence and a move sentence; the facts quote the stored line, which is right.
- The build also carries unrelated work from other sessions in the same files (the team room's `movedEnds`, the owed-back
  badge). I did not review those.

## Lawyer's eye
- Whether the unticked line "the law may still expect a refund; that is yours to judge" is enough of a pointer to the club's own
  seller duty (the Ontario amendment and late-start rules, L-1 of the pre-build review, still not re-read from the statute).
- The Payments Terms bullet's MINOR classification for a club that priced events relying on "the product won't let you refuse".
  Low risk: it was a restriction on the club.
