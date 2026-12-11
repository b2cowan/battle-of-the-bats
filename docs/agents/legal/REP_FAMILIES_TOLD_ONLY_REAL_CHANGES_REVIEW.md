# A coach chooses whether families are told, and only real changes are told (Scheduling simplicity pass §6b)
**Last verified:** 2026-12-11 (pre-build read, before the words went into code)
**Re-verify by:** the built words (this file's "Built words" section, at hand-off); the notice gains any link or line; a club setting that forces the tick; Bill C-36; first Québec club
**Depends on facts:** LEGAL_FACTS.md (FieldLogicHQ is the club's service provider for family records; the family sender carries an unsubscribe); the 2026-12-04 conditions in `REP_FAMILIES_TOLD_CLUB_PRACTICE_CHANGE_REVIEW.md`; `REP_HOME_GAMES_FAMILIES_TOLD_REVIEW.md` (2026-12-07)

## Question(s) this answers
1. Are the tick's sentences safe as worded ("No one is notified." beside an unticked "Tell connected families (n)")?
2. Does a default-on tick, which a coach may untick, carry what the club or FieldLogicHQ owes families (CASL, privacy, consumer)?
3. Does a published policy or a product line promise families a notice that a silent save, or the narrower rule, now skips?

## Finding
- **No law requires the notice.** CASL governs sending a message, never withholding one; a schedule-change notice is not a CEM
  (s. 6(6) fallback, as on file), and not sending it raises nothing. PIPEDA: sending less is less disclosure. Consumer law does
  not reach it (families buy nothing from us here). Whether a club owes its families word of a cancellation is the club's own
  rule (out of scope); our only exposure is a promise in our own words.
- **"No one is notified." is true on every path this change covers** (code check 2026-12-11, read on dev): the only sender on
  a coach's cancel, put-back, single and series save is `notifyFamiliesOfGameUpdate` (`lib/family-notify.ts:140`), which sends
  the bell and the family email to connected families AND to the team's other coaches; there is no push (`:11-17`), no queue, no
  trigger on `rep_team_events` that notifies, and the club's schedulers are not told of a coach's cancel or put-back of a
  club-given practice. The calendar feed is pulled, not pushed ("The change shows on the schedule." covers it).
- **One exception:** a club-given practice made a home game while a trade, give or hand-back request waits on it ends that
  request, and its own notice tells the other team or the club (`events/[eventId]/route.ts` `endWaitingOnEvent`), whatever the
  tick says. "No one" would be false there.
- **No family-facing policy over-promises.** Privacy 2026-12-10 §12 says rep schedule-change emails carry an unsubscribe; it
  promises no email per change. Data Terms and Terms are silent. The family invitation ("You'll get emails about {team} either
  way") promises no per-change email. **No new policy version, no notice email.**
- **Product lines that now over-promise** (coach and club readers):
  - `lib/help-content/org.tsx` (club-schedules article, "Connected families are told each change.") — the club relies on it.
  - `lib/help-content/coaches.tsx` ~3411, ~3417, ~3421, ~7115 (keyword), ~7139, ~7154, ~7174, ~7349 — say telling is automatic,
    or name the opponent notice.
  - `components/coaches/ScheduleEventSheet.tsx` own-practice Cancel / Put it back bodies, and
    `lib/club-time-coach-words.ts` `formFoot` 'opponent' — replaced by this build.
  - `lib/notification-labels.ts:154` (family notification settings) reads as if every move or cancel sends one — mild; a
    family-read line, so plan §9 rule 5 makes it an owner ask.

## Recommendation (verdict per sentence)
| Sentence | Verdict |
|---|---|
| "3 connected families are notified that it's off. 15U AAA keeps the time." / unticked "No one is notified. 15U AAA keeps the time." | Safe |
| "It stays on the schedule, marked Cancelled. 3 connected families are notified that it's off." / "… No one is notified." | Safe |
| "3 connected families are notified that the practice is on again." / "No one is notified." | Safe (say "game" on a game) |
| "3 connected families are notified that it has changed." / "No one is notified. The change shows on the schedule." | Safe |
| Series: "… that they have changed." (one message) / same unticked line | Safe |
| No real change: "No one is notified." (no tick) | Safe — true: the server compares before and after and the form sends the choice off |
| Home game with a waiting request, unticked | **MUST:** "No family is notified." — never "No one" |
| Closed schedule / none connected: shipped lines, no tick | Safe (unchanged) |

- **MUST:** the club help line "Connected families are told each change." is reworded in this build (`/docs`).
- **SHOULD:** the coach help lines above say the coach chooses, and drop the opponent notice (`/docs`).
- **Owner ask:** the family settings line — recommend "When a coach tells families that a game or practice a team you follow
  as family moved, was cancelled or is back on, …" (keeps the list; makes it the coach's choice). Family-read, so not changed
  without the owner's yes.
- Default-on is the right default and needs no record of who chose silence (nothing owed; flexible per the 2026-12-07 rule).
- Superseded: the 2026-12-07 SHOULD (tell families of a new opponent alone) was product scope, not a legal point; §6b rules it out.

## Built words (re-read 2026-12-11, at hand-off)
- Every window sentence is built exactly as the table above (`lib/club-time-coach-words.ts`: `cancelBody`, `ownCancelBody`,
  `putBackBody`, `editFoot`, `formFoot`, `tellTick`), pinned by `tests/unit/scheduling-stage4.test.ts` and
  `club-time-event.test.ts`, which also assert none says will, delivered, sent or everyone. **The MUST holds:** the
  home-game-with-a-waiting-request case reads "No family is notified." (`formFoot` `endsWaiting`).
- The server matches the words: it tells no one when the request says `notifyFamilies: false`, or when the save changes nothing
  real (before and after compared); the form sends false where its foot says "No one is notified.", so the sentence cannot be
  contradicted by a date the form can't see.
- **The club help MUST is applied:** `org.tsx` now reads "When the team's schedule is open to families, the coach chooses, each
  time, whether connected families are notified of a cancel, a put-back, or a practice made a home game (or a practice again);
  a new opponent alone tells no one." The coach help (Rained out FAQ, the cancel and pencil bullets, the club-time article's
  "Who is told", Cancel, Put it back, the passed-on and given lines) now says the coach chooses; scanned: no will, delivered,
  everyone, always or every change.
- **Still an owner ask:** the family settings line (`lib/notification-labels.ts:154`), walk §660 call 4.
- Verdict: clear.

## Addendum 2026-12-11 (after /review): three wordings changed, re-read
`/review` found two places where a built line was false, and fixed them. Re-read here; no new law is engaged (the same
no-duty-to-notify finding above holds), so this is a read of truth and promise only.
1. **Home game with a waiting request, schedule closed or no family connected.** Before: "… so no one is notified." — **false**
   (the other team or the club is told by the request's own notice, whatever the families' state). Now: "This team’s schedule
   isn’t open to families, so no family is notified." / "No family is connected yet, so no family is notified." **Clear** —
   each is true of families and says nothing of the other team or the club, the same shape as the MUST in the table. (The
   waiting request's own sentence, `endsOnChange`, still names what ends and who it tells.)
2. **The family count could not be read** (a load failure; the schedule is open to families). Before: the Cancel question read
   "…isn’t open to families, so no one is notified." — **false** (the request still tells connected families). Now it **drops
   the notice sentence** and shows no tick: the team's own Cancel reads "It stays on the schedule, marked Cancelled."; the
   club-time Cancel "<Team> keeps the time."; Put it back "It comes off Cancelled." **Clear — saying nothing is acceptable.** A
   notice sentence is not owed (nothing here promises one), and the three lines assert nothing untrue. The cost is product, not
   legal: in that failure the coach cannot untick, so families are told as they always were (absent = on). Not worth a new
   sentence; the failure is rare and logged on the server.
- Still holds: none of the lines says will, delivered, sent or everyone; none names a child, coach, reason or money. Pinned in
  `tests/unit/club-time-event.test.ts`. Verdict: clear. Lawyer's eye: No.

## Sources
- CASL s. 6(6) and the prior reads on file (`REP_FAMILIES_TOLD_CLUB_PRACTICE_CHANGE_REVIEW.md`) — not re-read today
- Code read on dev 2026-12-11 (paths above)

## Lawyer's eye needed?
No.
