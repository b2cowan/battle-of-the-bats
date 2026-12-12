# Board Ready Stage 5 Part 5 Session 3 part 2b: the team's side of a club event bill (build review)
**Last verified:** 2026-12-11
**Re-verify by:** the release that carries 2a + 2b; part 3 (a bill changed after it was sent); team emails (ask 75 lifted)
**Depends on facts:** the published Privacy 2026-12-10 §9 and Data Terms §11; walk 659 calls 1 to 3 (ruled 2026-12-11)

## Question(s) this answers
- What We've sent it keeps about a team's money person, and whether the ruled Privacy sentence covers it.
- Whether anything is emailed; what the coach's bill document shows; whether mig 633 changes the 2a + 2b release gate.

## Finding
- **(a) We've sent it: one MUST-FIX, applied the same day.** The bill keeps the presser's name as it is now
  (`team_sent_by_name`, the club's display name for them, at most 120 characters), their account id, the day, How (optional)
  and a reference (at most 60 characters); Take it back clears all of it (`club_event_team_bill_take_back`). The name is the
  one walk 659 call 1 ruled is kept for the life of the organization ("whoever says We've sent it"). **The coach's reference box
  had no "Don't type a person's name" line** while the club's box for the same bill has one, and the reference is kept with the
  club's payment records past the 90-day clean-up: the team bill's window now says "The e-transfer reference or cheque number,
  so the club can match it. Don't type a person's name." (A club bill's installment window keeps its old hint; its reference
  is not under the new sentence.)
- **The ruled Privacy sentence is not yet in a dated version.** It is 2a's MUST-FIX 2, unchanged by 2b: one sentence in the
  dated Privacy version and the matching Data Terms §11 that ship with the 2a + 2b release ("When a team was billed, the bill
  stays with the club's payment records while the organization exists: the team's name, the counts and prices, the payment,
  any reference typed, and the names of the head coach who sent the list and of whoever said it was sent."). The upcoming
  2026-12-11 versions (Online payments Stage 1) do not carry it; whichever version ships with 2a + 2b must.
- **(b) No email or notice: OK.** Nothing is sent (ask 75), so CASL does not arise.
- **(c) The coach's bill document: OK.** It shows the team's name, the head coach who sent the list (or, once received, who
  said it was sent), the counts and prices, and the club's seller details. No family's information reaches it; a family's
  record is refused (the bill reader takes team bills only).
- **(d) The release gate: OK, unchanged.** Mig 633 adds no new kind of personal information beyond the name already ruled
  (its other columns are seasons and budget words). 628, 629, 633, the 2a and 2b code and the Privacy + Data Terms sentence go
  to production together, never 2a alone.

## What the product does today
Checked against the code 2026-12-11: `lib/club-event-team-bill-coach.ts` (the name from `resolveCoachUserIdentities`),
`supabase/migrations/633_a_team_bill_belongs_to_a_season.sql` (sections 7 and 8), `lib/club-event-receipt-server.ts`
(`teamBillPdf`), `app/[orgSlug]/coaches/teams/[teamId]/accounting/club/panel.tsx` (the send window's hint).

## Recommendation
Hand off. At the release: write the sentence into the dated Privacy version and Data Terms §11 that ship with 2a + 2b.

## Sources
- Code read 2026-12-11 (above); `docs/projects/active/BOARD_READY_STAGE5_P5_BUILD_PROMPT.md` (2a's MUST-FIX 1 and 2, walk 659
  calls).

## Lawyer's eye needed?
No.
