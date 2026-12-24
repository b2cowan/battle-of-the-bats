# Club seats Stage 4, Session 4A as-built re-read (legal check on the working tree, code read only, report only)
**Last verified:** 2026-12-23 (uncommitted tree on `dev`; code and migration files only, no production rows; no statute re-read, nothing here turns on a changed provision)
**Re-verify by:** 4B and 4C builds (their MUSTs 3-4, 10-13 are still open), the next dated Privacy / Data Terms version, any edit to `lib/access-asks-server.ts`, first Québec club
**Depends on facts:** `LEGAL_FACTS.md` § FieldLogicHQ's two privacy roles; the pre-build review `CLUB_SEATS_STAGE4_HANDOFFS_REVIEW.md` (14 MUSTs); published `lib/legal-documents/privacy/2026-12-21.md` (:285, :397, :570)

## Question(s) this answers
Does the built 4A (ask for access on a page wall, its notices, Leave it, answer on a change, removal and account close, the closed-on-purpose walls, the tournament wall) meet the MUSTs that apply to it, and does any served policy sentence become false?

## Verdict
**Pass. No MUST-FIX. No served sentence becomes false. No new Privacy / Data Terms / Terms version is needed to ship 4A.** The shape is Ask for time's with the two differences the pre-build review named (asker's name shown to answerers; an outer state), and each is handled. Lawyer's eye: no.

## MUSTs that apply to 4A
| MUST | Result | Where |
|---|---|---|
| 1 Own table, server-only, no free text | **Pass.** RLS on, `revoke all` from anon/authenticated, service_role only. Columns: org, asker, fixed `access` key (CHECK list), `asked_at`, `left_at`. No message, reason, IP, device or family data. | `supabase/migrations/675_a_member_asks_for_access.sql:29-44`; server-only module `lib/access-asks-server.ts:1`. Dictionary row present (`DATA_DICTIONARY.md:10484`). |
| 2 Fixed words; bell only, email off, plain phone line | **Pass.** Title/body built only from the asker's display name plus `accessLabel()` (the Manage row's fixed label). `access_asked` is not in `PUSH_DEFAULT_ON_EVENTS`; `systemDefaults` gives email on for `payment_failed` only, so bell only by default. Phone alert for `access_asked` is the plain line "Someone asked for access to a page"; `access_given` names only a page. Browser push stays encrypted (Privacy :397). | `lib/access-asks.ts:97-134`; `lib/notify.ts:87-95`; `lib/phone-alert-words.ts:35-36`; `lib/notification-labels.ts:29,160,294,517` |
| 3 Server decides who may ask | **Pass.** POST refuses any key not in `ASKABLE_ACCESS` (403 `not_askable`), then `askState` as the gates read the member (level limit applied: Families, Accounting, Members, Sponsorships, Fields and permits read Off for a limited member, so `closed` and 403; owner 409 `held`; coach `closed`). Settings, Plan & billing, Audit log, Calendar, Organization, Season email, PDF settings are not askable at all. The DB CHECK holds the same 12 keys. | `app/api/admin/access-asks/route.ts:44-46`; `lib/access-asks.ts:31-35,76-88`; `lib/member-access.ts:145-148,164-166` |
| 4 Who is told and who sees | **Pass.** Recipients computed on the server: owners plus `manage_members` holders, never the asker, never a level-limited member. List, card and Leave it all require `answersAsks`; the brief reads asks only for them and drops the viewer's own. The asker's GET returns only their own row. | `lib/access-asks-server.ts:62-78,160-174,188-212`; `route.ts:30-38,54`; `lib/club-brief.ts` (accessAsks read, `answersAsks` guard) |
| 5 A clock for every state | **Pass.** Given: `answerAsksFor` in the member PATCH after role / capability / status / rep-group changes (`route.ts:883-885`), deletes row and notices, one "you can open it now" notice. Leave it: `left_at`, notices deleted, row kept as the 7-day remnant (asker, wall, `asked_at`). Removed from club: `deleteAsksOf` in both removal branches. Account closed: FK cascade, `org_access_asks.asked_by` classified `delete-at-close`, plus `deleteAskNoticesNaming` for the colleagues' notices. Org deleted: FK cascade. Readers require active member and still-askable wall and delete what fails. | `access-asks-server.ts:226-273,275-279`; `members/[memberId]/route.ts:318-320,883-885`; `lib/member-removal-server.ts:25-26`; `lib/account-close-plan.ts` (`org_access_asks.asked_by`); `lib/account-close-server.ts:283-285` |
| 6 7-day rule on the server, no Audit line | **Pass.** Insert, else update only where `asked_at <= cutoff`; per asker and wall. No audit write for an ask; the access change keeps its own line. | `access-asks-server.ts:146-157` |
| 7 Words promise only what is true | **Pass.** "The owners and the people who manage members see it on their Overview" is what the code does. After Leave it the asker sees only "Asked Dec 23." (no refusal implied, `AskForAccess.tsx:53-55`). The given notice names the page, not who gave it. The Manage hint says Leave it does not tell the person. | `lib/access-asks.ts:102,126,130-133`; `AskForAccess.tsx:17,53-55` |
| 8 Owner named only on signed-in same-club pages; no other person named, Families holders never listed | **Pass.** `ownerName` comes from the club's own board read inside the admin; the sentences name the owner, then roles ("anyone who manages members", "the club's admins and the people who hold Fields and permits", "the owner, an admin or the treasurer"). `familiesLimited` names only the owner as the one who can look a family up. | `lib/not-yours-words.ts` (`notYoursWhoSentence`, `instead`); `lib/not-yours-server.ts:21`; `components/admin/kit/club/NotYoursScreen.tsx:34-46` |
| 9 Tournament wall decided on the server | **Pass (rendering).** The new `tournaments/layout.tsx` renders the wall in place of every tournament page for a club member with neither the Tournaments area nor any control; the header, tab title, sidebar and phone bar drop the event name for them. Routes keep refusing on their own. See SHOULD 4 for the page payload. | `app/[orgSlug]/admin/tournaments/layout.tsx:53-67`; `lib/tournament-wall.ts:24-34`; `AdminChrome.tsx` (`tournamentWall`), `AdminTitleManager.tsx` (`walled`), `useAdminKitNav.ts` (`walledFromTournaments`) |
| 14 /marketing words through /legal | **Pass for 4A's words** (read above: wall sentences, card, bell, Manage line, hint, given notice). Closed-on-purpose sentences state a fact (who can help), no promise. | `lib/not-yours-words.ts`; `lib/access-asks.ts` |

**Still open, not built:** 4B (ask for field time; MUST 4 field-time recipients, 5-7 for the rep-side ask), 4C (MUST 10 Owed to the club totals only, 11 the email row composes nothing, 12 the tick is derived, 13 volunteer's card). Re-read each when built.

## Served policy sentences
Nothing becomes false. Privacy :570 says an in-app note is kept until the person deletes it or the account or club goes; the ask notices are deleted sooner (stronger than the sentence). Privacy §3 audit promise is untouched (an ask is not a change). Privacy :285 two-step sentence is not shown on any new screen. CASL: in-app, no offer, no email added; unchanged position. **A new Privacy / Data Terms version is not needed.** The one clarifying sentence (SHOULD 1 of the pre-build review) still rides the next dated version.

## MUST-FIX
None.

## SHOULDs
1. **Still owed:** one sentence in the next dated Privacy version (we keep who asked, which page and when, until answered or they leave; owners and people who manage members can see it).
2. **Lazy sweep of Leave it remnants.** `sweepLeft` runs only on an ask or an Overview card read in that club (`access-asks-server.ts:106-110`), so a club where nobody asks or opens the Overview keeps a left row past 7 days. Low sensitivity (a person, a page, a date) and gone on removal, account close and club delete; add the cutoff delete to an existing daily job if one is cheap.
3. **Daily cap is soft.** It counts rows that still exist (answered or swept asks drop out) and is a read-then-insert, so concurrent requests can pass 5 (`access-asks-server.ts:141-144`). Fine for its purpose (bell flooding).
4. **Tournament wall payload.** For a walled person who manages members or holds Accounting, the admin layout still reads the `names` view (event id, name, year, status) into the first-paint seed (`app/[orgSlug]/admin/layout.tsx:153`, `lib/admin-tournament-list.ts`). Nothing renders and they can already read that list through the route, but MUST 9 literally says no tournament name beyond the wall; skip the seed when `tournamentWalled` is true.
5. **Failed notice delete.** If `deleteNotices` fails the bell notice keeps the colleague's name until the resolver files it as "This ask is no longer waiting." (`access-asks-server.ts:93-103`, `needs-attention.ts` `accessAsked`); rare, logged, but the name then lives under All. Acceptable; worth a retry on read.
6. The Notifications "Access" section is offered to every club member (`notification-labels.ts:290-295`) although only answerers receive `access_asked`; a recipient who switches email on gets the asker's name in an email, their own choice inside the club. No change needed; note for /docs.

## Known owner-overridable calls (as reported by the build session; all acceptable)
Notices are deleted rather than filed when an ask ends (the stricter reading of MUST 5); no expiry for an unanswered ask (ruled; it dies with the membership and the wall); the wall names only the first owner; a daily cap of 5 asks per person was added (the pre-build SHOULD 2, not a ruling).

## Sources
- Code read 2026-12-23: files named in the table above, plus `lib/notify.ts`, `lib/member-access.ts`, `lib/legal-documents/privacy/2026-12-21.md` (:285, :397, :570).
- `CLUB_SEATS_STAGE4_HANDOFFS_REVIEW.md` (the 14 MUSTs); `IN_CLUB_VISIBILITY_PROMISES.md`.

## Lawyer's eye needed?
No.
