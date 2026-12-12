# Board Ready Stage 5 Part 5 Session 3 part 3: a team changes a billed list (build review)
**Last verified:** 2026-12-12
**Re-verify by:** the release that carries migration 638; part 4 (team refunds and cancel); the answer email gains a link, offer or promotional line; Bill C-36; first Québec club
**Depends on facts:** the 2a/2b ruled Privacy + Data Terms §11 sentence ([BOARD_READY_STAGE5_P5_S3_2B_REVIEW.md](BOARD_READY_STAGE5_P5_S3_2B_REVIEW.md)), still unwritten in a dated version; the CASL classing of club-to-staff service notices in [BOARD_READY_STAGE5_P5_S1_DRAWING_REVIEW.md](BOARD_READY_STAGE5_P5_S1_DRAWING_REVIEW.md) and `REP_FAMILIES_TOLD_CLUB_PRACTICE_CHANGE_REVIEW.md` (law not re-read; no trigger fired)

## Question(s) this answers
- Is the new answer email (`club_event_team_answer`) and the club's notice (`event_team_take_off_request`) within CASL and the privacy promises?
- What does part 3 keep about people, for how long, and does the owed Privacy / Data Terms sentence cover it?

## Finding
**One MUST, on the release; one SHOULD, applied.**

- **CASL: no change.** The answer email goes to the team's own head coaches and money people about their own request and their own bill (a yes, a no, or the club taking a name off; the credit note's lines on a lowering; the bill's own refund policy on a no). It carries no offer, price promotion or link but the team's Club tab: most likely not a commercial electronic message, with s.6(6) (factual information about a purchase the recipient is party to) as the fallback, the same class as the coach notices before it. It identifies the club as sender and why ("… because you are a head coach or money person of {team}") and gives a way to reach a person (the club's reply-to, else its contact line), which is what s.6(2) asks of a CEM anyway. The club's notice is in-product only (the bell and Needs attention), to the club's own staff. Keep it that way: adding any offer or promotion to either message re-opens this.
- **Privacy, names in messages: OK.** Neither the email nor either bell names an attendee (counts only: "taking 2 people off"). The club's notice names the head coach who asked, which is the club's own dealing with that coach (no attendee). The credit note in the email names the team only.
- **Retention.**
  - Kept with the list and gone at its 90-day / 30-day clean-up (FK CASCADE from the list): the request record (counts, money, the asking head coach's and the answering club member's names), the people rows' draft marks and asked day, and "{name} changed this list on {day}". OK: the same clock as the names they sit beside.
  - Kept with the club's payment records while the organization exists (tax records): every bill version (counts, prices, totals, and **the name of whoever made it**: the head coach who sent changes, or the club member whose yes or Remove a name lowered it), each pay line (who said it was sent, who confirmed it), credit notes (no person: the team's name only), and the give-back (who started and who marked it).
- **MUST (release): widen the owed sentence before it ships with 638.** The ruled 2a/2b sentence names "the head coach who sent the list and … whoever said it was sent". Part 3 adds versions and credit notes, and keeps the names of the head coaches who sent CHANGES (who may differ from the first sender). The sentence is not yet in any dated version, so the release that carries 638 (with or after 628, 629 and 633, never before) writes it once, widened:
  - Privacy (the dated version that ships with 638) and Data Terms §11, new words: "When a team was billed, the bill stays with the club's payment records while the organization exists: the team's name, the counts and prices of each version of the bill, the payments, any reference typed, any credit notes, and the names of the head coaches who sent the list or its changes and of whoever said a payment was sent."
  - If 2a + 2b reach production in an earlier release than 638, that release carries the 2b sentence as ruled and the 638 release changes it to the words above in its own dated version (each release carries only its own sentences, per the S1 review).
  - The club staff names on versions, confirmations and give-backs are already covered: Data Terms 2026-12-11 §11 keeps, with a paid record, "the names of your staff who marked, answered, refunded or moved it" (checked 2026-12-12). No further words needed.
- **SHOULD, applied 2026-12-12:** the email said "{club} gives back {amount} by hand.", a statement of an act the product cannot make happen. Now a fact the product records: "{amount} of what you paid is more than the new bill. {club} has it on its list to give back by hand." (`lib/club-event-team-bill-words.ts`, `told.giveBack`).

## What the product does today
Checked against the code 2026-12-12: `lib/club-event-team-list-server.ts` (`tellClubOfRequest`, `tellTeamAnswer`: recipients are the team's staff passing `isTeamMoneyMember`; one notify per request, checked by its id; the email's lines), `lib/club-event-team-bill-words.ts` (`told`, `notice`), `supabase/migrations/638_a_team_changes_a_billed_list.sql` (the request table's FK CASCADE from the list; versions' `by_name`; pay lines' names; credit notes hold no person).

## Recommendation
Hand off. At the release that carries 638: write the widened sentence above into the dated Privacy version and Data Terms §11 (once, if 2a + 2b go in the same release).

## Sources
- Earlier reviews cited above (CASL s.6(2), s.6(6) as read there); no new law read for this pass.

## Lawyer's eye needed?
No. Nothing new in kind; the sentence is a disclosure of records already ruled.
