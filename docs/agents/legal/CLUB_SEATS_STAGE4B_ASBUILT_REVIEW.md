# Club seats Stage 4, Session 4B as-built re-read (legal check on the working tree, code read only, report only)
**Last verified:** 2026-12-25 (uncommitted tree on `dev`, scope `.probe/s4b-scope.txt`; code, migration and published documents only; no tests run, no database, no production rows; no statute re-read, nothing here turns on a changed provision)
**Re-verify by:** the 4C build (its MUSTs 11-13 are still open), the next dated Privacy / Data Terms version, any edit to `lib/team-time-asks-server.ts` or `lib/club-owed-list.ts`, a new way for the club to give a team time, first Québec club
**Depends on facts:** `LEGAL_FACTS.md` § FieldLogicHQ's two privacy roles; `CLUB_SEATS_STAGE4_HANDOFFS_REVIEW.md` (MUSTs 1-7, 10, 14 and the addendum 2026-12-25, A1-A8); published `lib/legal-documents/{privacy,data-terms,terms}/2026-12-21.md`

## Question(s) this answers
Does the built 4B (Ask for this time, its card, list, bell and Leave it; Owed to the club; who refunds) meet the MUSTs that apply to it, and does any published sentence become false?

## Verdict
**Pass. No MUST-FIX. No published sentence becomes false. No new Privacy / Data Terms / Terms version is needed to ship 4B.** No email by default, no offer: not a commercial electronic message. Lawyer's eye: no.

## MUSTs that apply to 4B
| MUST | Result | Where |
|---|---|---|
| 1 (as amended) Own table, server-only, no free text | **Pass.** RLS on, `revoke all` from anon/authenticated, service_role only. Team, org, asker, two dates of the ask, venue and field ids, three timestamps and a whole number. No typed text, no browser label, no family data. A database check holds the two shapes (waiting; emptied). | `supabase/migrations/681_a_team_asks_for_field_time.sql` |
| 2 Fixed words; bell only; plain phone line | **Pass.** Names come from the server (asker's display name, team, place); nothing typed. `team_time_asked` adds no email or push default; phone alert is "Someone asked for field time for a team". | `lib/team-time-asks.ts:45-75`; `lib/phone-alert-words.ts:37`; `lib/notification-labels.ts` |
| 3 / A1 Server decides who may ask | **Pass.** The route needs a live coaching assignment on that team, `canManageSchedule`, not able to give time, and a plan with the scheduler. It also checks the place is the club's and reads each date again (`not_needed` unless still to come and not given). | `app/api/coaches/[orgSlug]/teams/[teamId]/time-ask/route.ts:36,41,60`; `lib/team-time-asks-server.ts:49` |
| 4 / A2 Who is told and who sees | **Pass.** Bell to owners and Fields and permits holders, computed on the server, never the asker. Card and Schedules list only for schedule builders who hand rep teams time (owner, admin, holder; never level-limited). Leave it is behind the same gate. The team's coaches get the date and "still waiting" only. | `team-time-asks-server.ts:105-124`; `lib/club-brief.ts` (card read); `app/api/admin/schedules/route.ts`; `.../time-asks/route.ts`; `lib/club-schedule-gate.ts`; `.../venue-clashes/route.ts` |
| 5 A clock for every state | **Pass.** Sent time: row and notices deleted. Asker removed from the club: deleted at once. Account closed: `delete-at-close` plus the notices naming them. Team, club or place deleted: cascade. Asker off the team or team archived: deleted on the next list read. | `lib/club-schedule-send.ts:1260`; `lib/member-removal-server.ts`; `lib/account-close-plan.ts:80`; `lib/account-close-server.ts`; `team-time-asks-server.ts:191-213` |
| A3 Leave it | **Pass.** Asker and everything asked are cleared (org, team, `asked_at`, `left_at` stay); notices deleted. The remnant holds no person at all, so it is less than 4A's remnant. | `team-time-asks-server.ts:147-163` |
| A4 Passed date | **Pass, cleared on the next read** (point (b) below). | `team-time-asks-server.ts:183-185` |
| 6 7 days on the server, no Audit line | **Pass.** One row per team: insert, else update only where `asked_at` is 7 days old; counted in the 5-a-day cap across both kinds of ask. No audit write. | `team-time-asks-server.ts:78-103`; `lib/ask-cap-server.ts` |
| 7 / A5 / A6 Words | **Pass.** "until the club sends the team time"; the after-sentence names owners, admins and holders; no promise of an answer. SHOULD 2: two sentences leave out the passed date. | `lib/team-time-asks.ts:45,55,74` |
| 10 Owed to the club is totals only | **Pass.** The route returns only the built list: a row per team (name, owed, overdue) and per live season (name, owed, count of players). No player, family or payer. A season row opens its Money page on Still owing, never Registrations or Families. | `lib/club-owed-list.ts`; `app/api/admin/accounting/owed/route.ts` |
| 14 Words through /legal | **Pass for 4B's words** (read below and above). | |
| A7 Schedules wall sentence | **Pass.** No longer says "your team's page". SHOULD 3. | `lib/not-yours-words.ts:100` |
| A8 Close my account and dictionary | **Pass.** `rep_team_time_asks.asked_by` is `delete-at-close`; the table is in the dictionary. | `lib/account-close-plan.ts:80`; `docs/agents/db/DATA_DICTIONARY.md` § `rep_team_time_asks` |

## The points put to this read
- **(a) `last_ends_at`: within MUST 1 as amended.** It is one more timestamp about the field booking (the end of the last date asked for), needed to run A4's clock, and it is cleared with the rest. It adds nothing about a person.
- **(b) A passed ask ends on the next read: acceptable.** Every reader already treats it as over: the coach's line shows it as not waiting, the list leaves it out, the bell resolver files its notice as no longer waiting. What is held meanwhile is the asker's id and a place and time, in a server-only table nobody is shown. What sweeps it: a read of the Schedules list or the Overview card by someone who gives time (ends it, deletes the notices, and deletes emptied rows past 7 days), a club send to that team, removal or account close of the asker, or deletion of the team, place or club. **Nothing runs on a timer**, so a club that stops opening those two screens (or drops the plan) keeps the row until the team or club goes. No served sentence promises a date for it. SHOULD 1.
- **(c) The comma in the sentence: no legal effect.** The content is the name, place, time, number of dates and team, all from the server.
- **(d) A review send not counting: fine, and the words stay true.** A time sent for review is not yet given, so keeping the ask is accurate. Only a final send, or landed changes that add a practice, answers it (A5).
- **(e) The asker is reached: yes, by bell.** `tellTeams` notifies every active staff member of the team who sees the schedule, and asking needs the schedule's edit level (`scheduleUserIds`, `lib/club-schedule-send.ts:290`, called at `:1294`). The sender cannot be the asker. Email goes to the same people on their own switches. A person who paused notifications or turned that notice off gets less by their own choice. No separate "given" notice is owed.
- **(f) The Money line naming the owner to a treasurer: fine.** A signed-in, same-club page, sent only to a reader who cannot open Registrations; it names the owner, then roles (admins, league admins, league registrars, which matches the desk roles in `lib/house-league-access.ts:47-49`), never another person (MUST 8's rule).
- **(g) The export file: totals and counts only.** Who owes (team or season name), program, detail (overdue amount or number of players), owed, total. No child's or family's name; same content as the screen (`owedListExport`). A season with one player owing shows that one balance without a name, to people who can already read that season's Money page. A plain export is not logged, as the other plain exports are not.
- **(h) Published documents: nothing becomes false.** Privacy §9 ("an in-app note is kept until the person it was sent to deletes it, or until their account or the club is deleted", about :570): the ask notices are deleted sooner, as ruled for 4A. A note "can hold a name" holds. Privacy :373 and Data Terms :97 (the club controls who sees which records) hold: all three new readers are gated on the server.

## MUST-FIX
None.

## SHOULDs
1. **One daily pass for both ask tables** (with 4A's SHOULD 2): end passed time asks and delete emptied or left rows past 7 days, in an existing daily job.
2. **Name the third ending.** "It waits on your Overview until the club sends the team time or someone leaves it" (bell, `lib/team-time-asks.ts:45`) and the list's hint (`:74`) leave out "or the last date asked for passes". It errs toward keeping longer than we do, and the bell is deleted when the date passes, so it is not a MUST.
3. "A team's coaches can ask for field time" (`lib/not-yours-words.ts:100`) is slightly wide: only coaches who can add to the schedule get the button.
4. A bell the resolver files before the list is read keeps the colleague's name until `endAsk` deletes it (4A's SHOULD 5, same shape).

## Owed to the next Privacy version
The sentence in the pre-build review's addendum still applies as written ("When you ask your club for access to a page, or for field time for a team, we keep who asked, what was asked for and when, until it is answered or cleared…"). No notice email; no version of its own.

## Not checked
No test run, browser or database. Not censused: whether a club has another way to give a team time besides a schedule send (if one is added it should clear the ask too).

## Lawyer's eye needed?
No.
