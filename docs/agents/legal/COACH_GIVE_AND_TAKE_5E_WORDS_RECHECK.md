# Coach give and take, Session 5E: the built words and family messages, rechecked
**Last verified:** 2026-11-30
**Re-verify by:** an amount, due date or person's name added to a notice title or body; a new fact in the give list, pick list or a refusal; a change to who receives a family schedule message
**Depends on facts:** `COACH_TRADES_4E_WORDS_RECHECK.md`; the Stage 5 build rules in `docs/projects/archive/SCHEDULE_FIELDS_SAME_TIME_TRADES_PLAN.md` (Sessions 5A to 5D); the CASL position in `CASL_PRIVACY_TEAM_CHANGE_EMAILS.md`

## Question(s) this answers
Do the built words and family messages of "a coach gives a practice or makes an uneven trade; the club bill follows" keep
the build rules set on the drawing, keep the published promises true, and what is the verdict on the four points a code
review raised on 2026-11-30?

## Finding

### MUST (before the release that carries Sessions 5C and 5D)
1. **Security page Coach row is incomplete.** Built: "Where the club turns on practice trades, the team, day, time and
   field of other teams' practices (and, for a coach who sees their team's money, what taking one would change on their
   own bill), and nothing else club-wide" (`lib/security-page-words.ts:136`). The give door also lists which other teams
   "are free then and can use this field" (`giveWhy`, `lib/club-schedule-trade-rules.ts:333-343`; caption in
   `GIVE_WORDS.teamCaption`), including teams with no practice there, and the second switch works with trades off.
   Change to: "Their own team in the Coaches Portal. Where the club lets teams trade or give practices, the team, day,
   time and field of other teams' practices, and which teams are free to take one of theirs (and, for a coach who can
   change their team's money, what taking or giving one would change on their own bill), and nothing else club-wide".
   The drawing-stage review missed the give list.
2. **A taking team's families get the first week's place for every week.** Body: "A practice has been added on {when} at
   {place}, and every week after, until {date}" (`lib/family-notify.ts:62-67`); `tellGiven` calls `tradeUntil` without
   `otherPlaces` (`lib/club-schedule-trade-coach.ts:306-319`). Pass it, as the trade path does (`:264-267`), so the
   message adds "; some weeks are at a different place, so check the schedule".

### SHOULD
1. **The notices on a request a give or trade raised** (point a). Paying it sends "{club} approved your {amount} request"
   (`lib/club-money-words.ts:286-291`, `lib/club-money-moves.ts:312-319`); undoing it sends "{club} reversed a {amount}
   approval" with "You can file a new request." The coach filed nothing, and the second is false: the request goes back
   to owed (mig 328 `club_request_reverse`), so a new filing would ask twice. For a request with
   `club_schedule_send_id`: "{club} recorded paying your team" / "{what}."; "{club} undid a payment to your team" /
   "{what}. The club still owes it. Reason: ..." No amount, which also meets the title rule. A `money` fact row cannot
   carry it: the read filter asks for the CLUB's money access, so it would be dropped for every coach. On the law alone
   the amount in the title is not a breach (the team's own figure, to its money-view staff); the title rule was written
   for the give-and-take notices, and the older club money notices keep amounts by design.
2. **Hand back's refusal** (point b). "This practice is in a trade offer. Withdraw it, or answer it, first."
   (`club-schedule-trade-words.ts:251`; `club-schedule-coach.ts:353`, `club-hand-back.ts:131`). A coach without money
   access sees no offer and can do neither; it also says "trade" for a give. No amount, bill or other team leaks, and the
   head coach is already told by ruling that such an offer waits, so not a MUST. Say: "This practice is in an offer, so it
   can't be handed back until the offer is answered, withdrawn or ends." (and the coach help article that quotes it).
3. **Family preference description over-promises.** "...or adds a practice." (`lib/notification-labels.ts:148`). Only a
   practice arriving from another team's give sends the message. Say "...or gets a practice from another team."
4. **Ruled and applied 2026-11-30 in the upcoming text** (found at the drawing review, not Stage 5's). Privacy §12 said
   "schedule changes for your team" are sent regardless of unsubscribe; the family sender suppresses an unsubscribed
   address. Owner, option A: "Correct the sentence in the upcoming policy, if it can still change; otherwise leave it
   for now." Record in "§12 correction" below.

### NIT
1. **Stored money rows** (point c). `withoutMoneyFacts` filters only `GET /api/notifications`; a signed-in user may
   select their own rows directly (mig 101:33, mig 310:77). The rows hold only what that person was sent while they had
   the access, and an organization's figure, not a person's. Accept and record: "checked again" means in the app, and
   must never be promised more widely. If the guarantee is ever wanted, don't store the figure; read it live from the
   request, as the coach's offer window does.
2. **Different code for a hidden offer.** The trade route answers `needs_money_access` (decline, withdraw, accept) where
   the practice-offers route answers `not_open`. Needs an offer id the coach is not shown (the head coach's notice
   carries it in metadata, and that person is already told). Make it `not_open`.
3. **"Had paid for" may be only "marked sent".** `club_credit_apply` skips payments marked sent as well as paid, so the
   amount can be owed before the club has received it ("You've paid your bill"; "They gave ... a practice they had paid
   for"). Say "paid or marked as sent", at least in the money people's notice.
4. Preference labels: `club_schedule_trade_owed` "for a practice it gave" also covers an uneven trade;
   `club_schedule_trade_declined` and `_withdrawn` descriptions say "trade" for a give too.

## What the product does today
Read 2026-11-30 from the working tree (another session's uncommitted edits to the trade files change no reviewed word).
Found as the rules ask:
- `TRADE_NEEDS_MONEY_NOTICE`: offering team, schedule, day; no amount, due date, note or bill; opens the schedule; sent
  only when no coach on the team can answer.
- `TRADE_OWED_NOTICE`: no amount in title or body; Amount row marked `money`; sent to Accounting holders (the same gate
  as `canMoveClubMoney`).
- `GIVE_NOTICES`: no amount, due date or note; offers and answers that move money reach money-write coaches only.
- Club builders' notice: Bills rows only to a builder who can move club money, filtered again on the app's read; facts
  are not in email or push; Trades "Moved" column sent only with club money access.
- Refusals about the other team's cap or season leave as the neutral `cant_trade`.
- Family messages: through `sendFamilyEmail` (suppression, unsubscribe, club's face), verified links reaching the team's
  live season, only where the schedule is open to families; own team's day, time and (when added) place; once per team
  per run; the "families are told" sentences are conditioned the same way. Operational notices; no CASL change.
- Terms, Data Terms, Payments Terms: no line made untrue (search of the current and upcoming texts). Privacy: only §12
  above, already open.

Not checked: any database (the production row policy rests on mig 310's note), a browser, the help articles.

## Recommendation
Fix the two MUSTs and SHOULDs 1 to 3 in Session 5E. SHOULD 4 is ruled and applied (below).

## §12 correction (2026-11-30)
**Could it change: yes.** `privacy/2027-01-11.md` is not on `origin/master` or `origin/dev` (both `fd6d17f7e`, read from
the remote that day), the last promote (2026-11-27) did not carry it, and the policy notice has no way to have gone from
production: neither its code nor migration 558 (`policy_notice_sends`) is there (`MANUAL_PROD_STEPS.json`: pending).
No production row was read. `lib/legal-documents.ts` allows a change until production serves a version.

**Old:** "Emails needed to run your account or a registration you made (sign-in links, receipts, schedule changes for
your team) are sent regardless."
**New:** "Emails needed to run your account or a registration you made (sign-in links, receipts, and house-league or
tournament schedule emails) are sent regardless. A rep team's schedule-change emails to families are different: they have
an unsubscribe link, and unsubscribing stops them."

**What it rests on (code read 2026-11-30):**
- Rep families: `notifyFamiliesOfGameUpdate` sends through `sendFamilyEmail` (`lib/family-notify.ts:219-257`), which
  drops an unsubscribed address and adds the link (`lib/family-email.ts:190-214`). The in-app notice is not affected.
- House league (schedule published, games changed and rainouts, practice times and changes): `sendFamilyServiceBatch`,
  no suppression list read, no unsubscribe link (`lib/family-email.ts:278-312`; callers `league-schedule-mail.ts:310`,
  `league-practice-tell-server.ts:536`, `club-schedule-league-mail.ts:113`). A second parent's copy carries Stop these
  emails (the §12 sentence that follows).
- Tournament: schedule published (`app/api/admin/schedule-publish/route.ts:196`, no opt-out read), game-day reminder
  (`skipOptOutCheck: true`, `:297` and `lib/game-day-reminders.ts:140`), organizer's announcement email
  (`app/api/admin/communications/route.ts:372-380`, no opt-out read). A moved game sends push and in-app only.

**Bookkeeping:** that one paragraph; sha256 now `d076cde7…fb8b7` in `lib/legal-documents.ts` and
`lib/policy-notice-words.ts` together. No new use, so the notice email's words are unchanged. Legal tests, the policy
notice test, the photo, events and payments-terms guards: 640 run, 634 pass, 6 skipped, 0 fail; `check:spelling` passes.
The live `2026-11-28.md` is untouched and keeps the old sentence until the new version takes effect.

**Same paragraph, narrowed (owner 2026-11-30):** "You can unsubscribe from one organization's emails or from all of
them." → "You unsubscribe from one organization at a time." The family unsubscribe writes one organization at a time
(`app/api/unsubscribe/route.ts:95-117`) and the unsubscribe page has no "all" control. Hashes moved again.

**The head coach's "nobody can answer" notice was removed** the same day (it could never be sent), so the
`TRADE_NEEDS_MONEY_NOTICE` finding below no longer has a notice to apply to.

## Sources
Product files above. No new legal research: the CASL and privacy positions are the unstale ones the Stage 4 reviews cite.

## Lawyer's eye needed?
No. Nothing new is collected about a person, and no customer document is changed by this stage.
