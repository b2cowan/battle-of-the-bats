# Board Ready Stage 7, camps Session 6 step 1 — legal read of the build
**Last verified:** 2026-12-24 (code read on `dev`, working tree, held off production by `CAMPS_OPEN`; report only; no test or database run)
**Re-verify by:** the Session 6 version (the flip); any edit to `club_camp_sweep`, `club_camp_signup_clear_answers`, `club_camp_child_clear_if_out` or `club_camp_owes_back`; first Québec club; Bill C-36
**Depends on facts:** `BOARD_READY_STAGE7_CAMPS_S5B_REVIEW.md` (O-1, S2); `BOARD_READY_STAGE7_CAMPS_S1_REVIEW.md` (a decline waits 30 days); `drafts/CAMPS_S5_INSTRUCTORS_POLICY_VERSION_DRAFT.md`. Not legal advice; no lawyer gate (owner rulings 2026-10-31, 2026-11-04).

## Question(s) this answers
The as-built read of: migration 677 (a kept sign-up loses its guardian phone; a declined child's session row stays while the sign-up is owed money back), the "Finished camps" card, one reminder a day, and the held help section.

## Finding
- **No code MUST, for the walk or for the flip.** The served 2026-12-21 policies name no camp, so none is made false while camps are held.
- **The phone (S2) is built as ruled.** `club_camp_signup_clear_answers` nulls it and stamps `guardian_phone_cleared_at`; the sweep now asks every kept sign-up; the window says "No longer kept". The policy sentence must no longer say or imply the phone is kept.
- **The declined child's row is now kept while money is owed back.** Name, year of birth and session stay past day 30; answers, files, ticks and photo answer still go that day (`club_camp_child_clear_if_out`). Keeping what is needed to pay a person back is within purpose (PIPEDA 4.5). The test is the whole sign-up (`club_camp_owes_back`), so a declined child also stays while the money owed is for a sibling: the policy sentence is written to cover that.
- **The S1 sentence "a decline is deleted 30 days after" needs the exception.** Written into draft 0.3 as P-I6.
- **Finished camps (O-1): met.** Counts and a label only, no name or amount, shown to people who open Events. No outer limit, as ruled.
- **Reminder once a day:** `rest_reminded_on` is a date on the event, nothing about a person. CASL position (S5B finding 3) unchanged.
- **Help `club-events-camp-money-t-cleanup` is true**, with one omission: "removed 90 days after the camp" leaves out the cancelled camp's 30 days (SHOULD 2). "It stays, with its names and email" covers the declined child.

- **Added the same day (owner ruling 2026-12-24, mig 678): money to give back with no refund started also keeps the sign-up.** Same data, same purpose (paying a person back, PIPEDA 4.5), same clearing of the answers and phone. P-I6's list of reasons now names it (draft 0.4). There is no outer limit: a club that never refunds keeps the names and email, as ruled for O-1; the card is the nudge.
- **"Nothing back" for a child who left (owner ruling 2026-12-24).** The club decides under the refund policy the family was shown when it signed up, printed in the window; the family is emailed the amount, that nothing is refunded under that policy, and who to ask. FieldLogicHQ promises nothing about the outcome. No MUST.

## What the product does today
`supabase/migrations/677_a_kept_camp_sign_up_loses_its_phone_and_a_reminder_goes_once.sql`; `666_a_family_signs_up_for_a_camp.sql:474-495`; `671:222-230`; `lib/club-camp-money-club-server.ts` (`countFinishedCampsToSettle`); `lib/club-camp-reminder-server.ts`; `lib/club-camp-admin-server.ts` (`readCampRecord`); `lib/help-content/org.tsx:4466, 4553-4561`; `lib/help-content/held.ts:28`.

## Recommendation
- **Before the flip (release, not a new build):** draft 0.4's P-I6 goes in the Session 6 version; migrations 677 and 678 are on production before the camps code; one clean production clean-up run first (draft condition 3).
- **Built the same day (SHOULD 1, SHOULD 2 and the `/review` question below):** the club's window says "Their answers are removed."; the family's page says a child is withdrawn only when no session of theirs was declined; the help names the 30 days after a cancelled camp; the 30-day step keeps a waiting child's row too while money is owed back, ended as a decline, and on a kept declined child it now also deletes the Here ticks and health openings, and the phone when every child was declined.
- **SHOULD 1:** the sign-up window shows "Withdrawn from the camp. Their answers are removed." for any child whose answers were cleared (`withdrawn: !!c.answers_cleared_at`, `lib/club-camp-admin-server.ts`; words `lib/club-camp-signup.ts`, `record.withdrawn`). After this build that includes a declined child, and every child on a kept sign-up after the clean-up, who did not withdraw. An inaccurate record about a child (PIPEDA 4.6). Say "Their answers are removed." when the session state is not withdrawn.
- **SHOULD 2:** help cleanup section: "A sign-up is removed 90 days after the camp (30 days after a cancelled camp), unless …".
- **For `/review`, not verified:** the sweep's 30-day delete of `waitlist` and `lapsed` rows does not wait for `club_camp_owes_back`. If such a row can ever carry a refund still to send, it has the gap the declined fix closed.

## Sources
- Code and migrations as listed (read 2026-12-24).
- PIPEDA Schedule 1 principles 4.5, 4.6, via `PRIVACY_POLICY_REQUIREMENTS_PIPEDA.md` (not re-fetched).

## Lawyer's eye needed?
No.

---

## Camps answers, Session 1 (2026-12-25): sign-ups to the last session, approving after a start, two new family emails

Reviewed: the emails "A change to your sign-up" (a child moved; a child put on the waitlist), and approving once a session is under way.

- **CASL: pass.** Service notices about the family's own sign-up, from the club; no unsubscribe is missing. **Privacy: pass.** No child's
  name, year of birth or health detail; nothing for the Data Terms.
- **Fixed from this review:** a child approved after the session began: the email says it has already started and to contact the club
  before paying if they can't attend. A move to a dearer session: the email says to contact the club before paying if they don't want
  it, and that they can take the child off or ask to withdraw on their page.
- **Owner questions, open:** (1) a child approved after the start who owes money has no way off for the family or the club: a club
  "Take off"? (2) should the email always go when a move raises the price? (3) should the fixed refund line promise money back when the
  club moves a child to a dearer session the family doesn't want (needs a refund path)?
- **For the one policy version (Privacy §5, camp emails):** "We also email you if the club moves your child to another session or puts
  them on the waitlist, unless the club chooses not to send it." Drop the last clause for price rises if question 2 is a yes.
- Not verified: how Ontario's consumer law treats a price raised without the family's consent.

## The four calls of walk §735 (2026-12-30, code read on `dev`, held off production)

Closes owner questions 1 to 3 above, all ruled as recommended 2026-12-30.

- **CASL: pass.** "A change to your sign-up" and the new "taken off" email are service notices about the family's own sign-up, from the
  club. **Privacy: pass.** Neither names a child; no new information is collected (the club's tick "The family asked for this move" is
  kept with the ids on the audit log).
- **The promise is the club's, in the club's name** (email, family page), and the Move window says it to the club before the press. The
  product holds to it: a "no", or less than everything, is refused. FieldLogicHQ promises nothing.
- **Fixed from this review:** the email said "before you pay anything more", which a family could read as losing the promise by paying
  for a sibling. It now says "before you pay more for this child's place", which is what the product does.
- **No published text changes for this alone.** For the one camp policy version, the Privacy §5 sentence becomes: "We also email you if
  the club moves your child to another session or puts them on the waitlist. The club can choose not to send it, except when you will
  owe more, or when the move ends a full refund it promised you." (The second case: owner yes 2026-12-30, the email says the promise is over.) Optional line for the camp part of the Payments Terms: a club that moves a paid child to a session that costs more, unasked,
  agrees to give back everything if the family withdraws before paying more and before the session starts.
- **Open, for a lawyer's eye:** a family that never answers the email stays in the dearer session and is shown as owing the difference.
  Whether Ontario's consumer law lets a club claim a raised price the family never agreed to is **not verified**: the regulation's own
  page refused to be read on 2026-12-30 (O. Reg. 17/05, the sections on amending an agreement). The exposure is the club's.
