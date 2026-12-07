# A rep coach turns a club-given practice into a home game, and families are told (Scheduling end to end, Stage 8, ruling 15 widened 2026-12-07)
**Last verified:** 2026-12-07 (BEFORE the drawing; code read on dev; report only)
**Re-verify by:** the drawing's asks ruled; the build; the notice gains any link, line or field beyond team, day, time, place and opponent team name; Bill C-36; first Québec club
**Depends on facts:** `LEGAL_FACTS.md` (FieldLogicHQ is the service provider for the club's families' data); `REP_FAMILIES_TOLD_CLUB_PRACTICE_CHANGE_REVIEW.md` (the family sender, recipients and body rules this one carries over); `CASL_PRIVACY_TEAM_CHANGE_EMAILS.md` (service-notice reading, CASL s.1(2), s.6(6))

## Question(s) this answers
A rep coach turns a practice the club gave their team (time and place stay the club's) into a home game with an opponent, and back. Families need telling. Same CASL / PIPEDA class as the coach's existing notice? What may it contain? Sender, recipients, unsubscribe? Does Privacy §12 stay true? Is an opponent change on an existing game folded in? Anything published untrue? Any legal angle to the permit warn-or-refuse setting?

## Finding
**No MUST against the idea. Same message class as the coach's own move and the club's hand-out; nothing new is collected or disclosed.**

1. **Class (Q1).** "Your practice on {day, time} at {place} is now a home game vs {opponent}" (and the reverse) is a message about the family's own team's schedule, to a family connected to that team: most likely not a commercial electronic message; if called one, the s.6(6) existing-membership limb is the fallback. Who or what causes the change does not alter it.
2. **Content (Q1).** Team, day, time, place, game or practice, and the opponent's team name. An opponent team name is a club or team name, not a person's information: acceptable, and the same audience already reads it on the schedule. It is free text typed by the coach, so the Stage 4 news rule is the standing caution (a coach could type a person's name); the audience here is the team's own connected families who can already open the schedule, so no MUST, but the reverse message must carry no opponent. Never a child's or coach's name, a note, a reason, a tag or money.
3. **Sender, recipients, unsubscribe (Q2).** Carry over unchanged: `notifyFamiliesOfGameUpdate`, `sendFamilyEmail` (club's face, suppression, unsubscribe link), verified family links only, team schedule open to families, bell always. Privacy §12 ("a rep team's schedule-change emails to families ... have an unsubscribe link, and unsubscribing stops them", `privacy/2026-12-06.md:481-482`) stays true only while this notice uses the family sender. **No new Privacy version.**
4. **Silent today (code, 2026-12-07).** `events/[eventId]/route.ts:332-339` notifies only on status, startsAt or location; a change of event type or opponent alone tells nobody, for a coach's own game too. So a retype at the same time and place would tell families nothing unless built.

## What the product does today
`lib/family-notify.ts:33` kinds `schedule_change | cancelled | reinstated | added`; `describe()` :49-81 puts the opponent as "vs/at {opponent}" else the event name. Not checked: the club's hand-out summary (`club-schedule-family-words.ts`) for a slot a coach has retyped.

## Recommendation
**MUSTs:** none. Conditions that must stay true in the build:
- Notice goes through the existing family sender and recipients (not the service sender).
- Reverse ("a practice again") names no opponent; body is team, day, time, place and, for a game, the opponent team name only.

**SHOULDs:**
1. **Tell families the retype, accurately.** Reusing `schedule_change` renders "vs Oakville Owls is now {when} at {place}", which does not say it was a practice; a families-facing accuracy point, not law. A new kind (or wording) for "practice to home game" and "game to practice" is a product wording call for `/marketing`.
2. **Fold in an opponent change on an existing game** (Q3): **product scope, not a legal MUST.** A family told "vs Owls" and later silently moved to "vs Hawks" holds a wrong last message, the same reason `reinstated` exists. Recommend yes, one notice per save, still no email for a no-op re-save (the `changed()` guard). Fewer messages stays the lower-risk side: one message when a coach changes type, opponent and time in one save.
3. `lib/notification-labels.ts:150` (`family_game_update`) already says "or from the club". Add "or turns one into the other".
4. The club-side summary and the row "Only the club can move or remove this practice." must say "home game" while it is one: accuracy.

**Published text (Q4):** nothing in Privacy, Data Terms or Terms (`lib/legal-documents/`) mentions opponents or promises a notice for a retype; §12 stays true. No new version, no re-acceptance.

**Q5, permit warn-or-refuse setting:** no legal angle. The permit is the club's with its municipality, the setting is the club's operational choice, and nothing personal is collected. (The coach being an independent customer matters only for money, not for a field-time rule.)

**Release conditions:** none; production has no families (owner 2026-12-02), so no notice email is owed.

## Sources
Product files cited above, read 2026-12-07; CASL and PIPEDA positions applied from the earlier topic files, not re-fetched.

## Lawyer's eye needed?
No new item. The standing open one (does a service message count as a CEM, `CASL_SECOND_PARENT_EMAIL.md`) is unchanged.
