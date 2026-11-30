# Coach trades, Session 4E: the words pass, rechecked
**Last verified:** 2026-11-29
**Re-verify by:** a person's name added to a trade notice's title or body; a new fact in the pick list or a refusal; Stage 5 (give and take, the bill follows)
**Depends on facts:** the prior reviews `COACH_TRADES_4C_BUILT_REVIEW.md` and `COACH_TRADES_4D_BUILT_REVIEW.md`; the CASL position in `CASL_PRIVACY_TEAM_CHANGE_EMAILS.md` (unstale)

## Question(s) this answers
Does the Stage 4 words pass (`/marketing`, 2026-11-29), or the `/review` fix that narrowed what a coach learns about
another team, make a published promise untrue, add a new class of message, or change who learns what about a person?
Includes 4D's one-practice club notice, which names both days and was reworded after 4D's review without a recheck.

## Finding
- **The club's notice.** The body now reads "{schedule}: {n} practices each, from {day}." or "…one practice each, on
  {day} and {day}." Push and email still carry team names (title) and the schedule's name, the count and dates (body):
  no person's name and never the note. That holds 4D's line ("keep the push and email to team and schedule names"):
  a date is not information about a person.
- **Preference descriptions and the switch hint.** Reworded only. The hint keeps "and the club is told each time", the
  4D SHOULD.
- **What a coach learns about another team (T4; the Security page's Coach row: "the team, day, time and field of other
  teams' practices, and nothing else club-wide").** Before the fix, the weekly preview carried each left-out week's raw
  reason, and the refusals named the reason ("handed that time back earlier", "is in a hand-back ask", "has something
  else"). A coach could learn that another team had handed a time back, had a money-back request waiting, or had another
  commitment that day. **That made the Coach row less than true where trades are on.** After the fix, left-out weeks
  reach a coach only as their own team's reason or "the other team can't trade that week". The refusals say "{team}
  isn't free on {day}", "{team} can't take that time in a trade" or "One of these practices can't trade right now." The
  row is now true of the words and of the preview's data.
- **What remains.** The coach route's refusal still returns its machine `code` beside the words (`busy`,
  `handed_back`, `waiting_ask`, `in_a_trade`, `leftover`), so a coach who reads the network response can tell which
  reason applied. It is reachable only for the times their own pick list showed. It is not on any screen, push or email.
- **CASL.** No new class of message: the same operational notices to a club's own members, as in 4C and 4D.

## What the product does today
Checked 2026-11-29: `lib/club-schedule-trade-words.ts` (`TRADE_NOTICES.club`, `tradeRefusalWords`, `LEFT_OUT`,
`CLUB_TRADE_WORDS.switchHint`), `lib/club-schedule-trade-rules.ts` (`leftOutForCoach`), the coach trade route's `GET ?take=`
and `refuse()`, `lib/notification-labels.ts` (the two descriptions), `lib/security-page-words.ts` (the Coach row, unchanged).

## Recommendation
- **No MUST.** Nothing published changes; the fix makes the Security page's Coach row true where it was not.
- **SHOULD (a product promise) — APPLIED 2026-11-29 at the owner's word ("Fix now"):** the coach trade route now returns
  one neutral code (`cant_trade`) for `busy`, `leftover`, `handed_back`, `waiting_ask` and `in_a_trade`, so the response
  carries no more than the words. This was `/review` Low finding 2 of Session 4E.
- **NOTE:** "{team} isn't free on {day}" tells the asked coach that the other team has something on that day, which is
  the team and the day: inside T4. It does not say what.

## Sources
- Product files above, read 2026-11-29. No new legal research: the CASL and privacy positions are the unstale ones the 4C
  and 4D reviews cite.

## Lawyer's eye needed?
No. Nothing new is collected, kept or published, and no customer document changes.
