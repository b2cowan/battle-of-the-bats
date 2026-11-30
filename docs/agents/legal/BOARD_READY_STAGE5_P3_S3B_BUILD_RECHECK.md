# Board Ready Stage 5 Part 3, Session 3 (all of it: 3A committed, 3B on dev) — the club event's free sign-up — /legal build re-check
**Last verified:** 2026-11-30 (code read on dev; 3B uncommitted and being edited by another session during this read, so lines are as of about 00:08 that day; Events still held on production by `lib/events-open.ts`; no outside source opened; no database queried, so the 25/25 probe on 569 is the plan's record, not this check's)
**Re-verify by:** Session 4's flip, help and policy version; any new reader of the sign-up tables; any new email or export from Events
**Depends on facts:** `BOARD_READY_STAGE5_P3_S3A_BUILD_RECHECK.md`, `BOARD_READY_STAGE5_P3_DRAWING_REVIEW.md` (asks 5, 6, 9, Q-a, Q-b); plan `BOARD_READY_PLAN.md` §5 Stage 5, Part 3 rulings 5, 6, 11, Session 3's calls, 3B's five questions; CASL s.1(2) as read in `CASL_LATE_BILL_EMAIL.md`. Report only; not legal advice.

## Question
Does the whole of Session 3 keep the drawing review's conditions, and are 3A's carried items done?

## Verdict
The carried items hold, including the one that had to hold before Events opens (health answers open only with Registrations). **One MUST-FIX before Events opens:** a past event can still be cancelled or put back, and that emails everyone signed up. Two owner questions. Events stays held.

## 3A's carried items
| Item | Verdict |
|---|---|
| Health answers readable only by those who also open Registrations | **Holds**, server-side (below) |
| Take off the list | **Holds** (checked against club and event; people, contact and answers removed; no email) |
| Delete question says the sign-ups go | **Holds**, and says no email is sent |
| Events access sentence | **Holds** (`member-summary.ts:103`, "see who has signed up") |
| Cancel no longer says "Nobody is emailed" with sign-ups | **Holds** (also when the count hasn't loaded) |
| The club's clean-up line on Who's coming | **Holds** |
| Resend a lost link; privacy link on Your sign-up | **Done** (3B questions 3 and 5) |
| Policy text; help | **Still owed** (Session 4) |

## (a) Contact names and emails, and a member limited to some teams
`opensEvents` (`lib/club-events-place.ts`) has no limit check, so a limited member who opens Events reads every sign-up's names, contact email and non-health answers, and can export them, email notices (by cancelling) and take sign-ups off. A team limit does not narrow house league either (its access is the `module_house_league` capability, `lib/house-league-access.ts:110`). No published promise limits it: the club controls who sees what, and the access sentence now says it. Acceptable; owner question 1. The same file's header still says an event "holds neither" before correcting itself (a comment, tidy at any time).

## (b) Health and the files: holds
- The list read never carries a health answer (`readWhosComing` reads `health: false`, `lib/club-event-signup-server.ts:414-419`).
- The only health reader is `.../signups/health`: 403 without Events **and** Registrations (route line 30); the export is logged first and refused with 503 if the line can't be written (44-47); `no-store`. The log row holds the event's id only.
- Plain Excel, CSV and PDF drop health columns and the contact email (`WhosComing.tsx:314-319`; CSV formula-safe). The health menu row appears only for a reader.
- Family page: "Answered" only (`:235`). No email carries an answer. No other reader of the sign-up tables or of event answers exists (searched `app`, `lib`, `components`).
- An Events-only member can't unmark an answered health question to read it (`lib/club-form.ts:261`). Archived questions are not read. Observability: no answer logged by this code.
- The one-sign-up window read is not logged, as house league's record. No published sentence promises it is.
- **Advisory:** the plain files, PDF included, carry the contact's full name ("Sign-up" column); house league keeps the guardian's name out of its plain files. "No contact details" is true; "nothing about the contact" is not. As the table shows it: leave.

## (c) Cancel, put-back, Send the link again
- Fixed words, no names, no club message, one button (the Your sign-up link), the account-notice footer, one per sign-up still coming, sent only on the press that changed the event. Most likely not a commercial electronic message (s.1(2)), only while nothing promotional is added. Family kind, so not in our email log; the sending provider handles it as it does other family mail.
- Send the link again: club-checked, coming sign-ups only, refused on a cancelled event or a stopped link, three an hour (`signups/[signupId]/route.ts:21,35`). **Advisory:** that limit lives in one server instance's memory, and cancel and put-back have none (each press emails everyone).
- **MUST-FIX: no ended-event check.** The drawing review's condition was "never for an ended event". `sendEventNotices` (`lib/club-event-signup-server.ts:494`) and the cancel route have no date check, and the page offers Cancel on a past event (`EventPage.tsx:181`). A club tidying up last month's banquet would email families that it is cancelled, or back on, possibly after their link has stopped. Change:
  1. First line of `sendEventNotices`: `if (tournamentToday() > event.endsOn) return { sent: 0, failed: 0 };`
  2. `EventPage.tsx:108`: `mayEmail` is false when the club's day is after `e.endsOn`, so the questions don't promise an email.
  3. A unit test for both directions.

## (d) Privacy link on Your sign-up: holds
The form's own component, the club's link only when set, http(s) only. No referrer policy is set in the app, so a browser's default sends another site the origin only, not the private link. The "taken off" state shows no link (it shows no information either).

## (e) The help note is now untrue
`lib/help-content/org.tsx:2674`: "…because an event holds no one's contact details." Held with the article (`lib/help-content/held.ts`), so no customer reads it today. **It must not reach them: fix it in the same release that flips `EVENTS_OPEN`, or sooner.** Suggested: "A member limited to some teams still gets it, and sees the names and contact emails of the people signed up. Health answers open only for someone who also opens Registrations." The delete topic should also say the sign-ups go with the event and no email is sent.

## Everything else in 3B
- **Clean-up still covers it.** 3B stores nothing new about a family; the only new row is the export's log line (event id, no person). 569's change is the all-day closing time; the sweep is as 3A recorded, and the six-hourly job runs it as its own part.
- Public box and Open now show a day and a spot count, never a person.
- All-day closing, "Sign up by" with a time, and the Club-staff refusal words change nothing collected.
- **Advisory:** switching an event to Club staff when only "Can't come anymore" sign-ups remain keeps their names and contact until the clean-up while the card and the family link are both gone.

## Owed to Session 4 (policy text and help)
Name the cancel and put-back emails and the resent link; contact name and email readable by anyone who opens Events; health answers never shown on the family's link page; the (e) help fix. §9 publishes only after the clean-up has run on production (read the job's own count of the sign-ups part).

## (f) Outside this work: confirmed, not changed
On a club's own web address the path is `/league/{season}/status/{token}`. `public/sw.js:99` looks for a private section in the second place only, and `/league` is not in `NEVER_CACHE_PREFIXES` (`:72`), so the page falls to `navigationHandler` and a successful copy is kept on the device (children's names; health reads "Answered"). Our own address is covered. Owner question 2.

## Owner questions (nothing built)
1. **Team-limited members and Who's coming.** A: leave as built (recommended: the club grants Events, the grant says what it opens, house league already works this way). B: show Who's coming only to members with no team limit.
2. **The offline copy of a house league family's sign-up page.** Recommend fixing now as its own small change: add the `league` + `status` shape without the club segment to `isNeverCache`, raise the cache version (which drops copies already kept), and extend the existing never-cached test. Route through `/plan`.

## Lawyer's eye needed?
No new item. The drawing review's list stands.

## Sources
Code read 2026-11-30: migration 569, `lib/club-event-signup*.ts`, `lib/club-event-whos-coming.ts`, `lib/club-events-place.ts`, `-server.ts`, `-words.ts`, the three `signups` routes, the cancel and public sign-up routes, `WhosComing.tsx`, `EventPage.tsx`, `ExportMenu.tsx`, `lib/club-form*.ts`, `lib/email.ts`, `lib/org-audit.ts`, `lib/club-host.ts`, `public/sw.js`, the six-hourly sweep route, `lib/help-content/org.tsx`; Privacy and Data Terms `2027-01-11`.

## Applied at the close (2026-11-30)

- **MUST-FIX (an ended event still emailed): fixed.** The sender returns without emailing once the event's last day has passed, and the
  cancel and put-back questions say nobody is emailed; both held by tests and the rendered probe.
- Since this review: the notices go through the batch sender (same words, same one link); "Can't come anymore" runs through an all-day
  event's first day (ruled); owner question 1 ruled A (as built). Owner question 2 (the offline copy) is closed below.

## Owner question 2 closed (2026-11-30)

- **Fixed, wider than asked** (owner "A, build it now"; plan `INSTALLED_APP_PRIVATE_COPIES_PLAN.md`): the same worker was
  also keeping club photos and a sponsor's invoice and credit note (every `/api/public/` answer, whatever it said), the
  volunteer evaluator's tryout link, and a house league coach's team page on a club's own address. All are now never
  kept; copies already on devices are deleted when the updated app is next reopened (checked in a real browser, local).
- **Policy text: nothing to change.** The upcoming Privacy Policy `2027-01-11` §10 says a photo that may not show "no
  longer opens, even for someone who saved its web address". The old worker broke that for a phone with no signal; this
  makes it true, so the fix must be on production before photos are switched on. §4's device sentence names preferences,
  not saved public pages: optional to add at a later version. Advisory.
- **No notice to anyone:** the copies sat on the viewer's own device; nothing left it or reached us.
