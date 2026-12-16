# Privacy Policy addendum: a team's list for a club's event (Board Ready Stage 5 Part 5, Session 2)

| | |
|---|---|
| **Version** | draft 0.2 |
| **Status** | **2026-12-16: T1 to T3 are registered, T1 reworded, in `lib/legal-documents/privacy/2026-12-16.md`, which is the only text: do not merge from this file again.** Kept for the build conditions the sentences stand on and "Not in this addendum" (the invited-team and offers sentences still wait). Not reviewed by a lawyer |
| **Effective date** | none yet |
| **Last reviewed** | 2026-12-09 (`/legal`, `BOARD_READY_STAGE5_P5_S1_DRAWING_REVIEW.md` M7, M5, S6, S9, S13; re-checked against the Session 2 build the same day) |
| **Starts from** | `lib/legal-documents/privacy/2026-12-09.md` (frozen; never edit it) |
| **Change log** | 0.1 (2026-12-09): the own-team sentences of /legal M7 for Session 2's release, word for word, with the build conditions they stand on. 0.2 (2026-12-09, /legal re-check of the build): T1 names the staff name, the sender and the time, the child-by-name rule and "pick-one question"; "no health question" in place of "no food allergy question"; T3 added (§5's "None of them shows who has signed up"). |

> NOTE — Do not publish, freeze or re-hash anything from this file. The Privacy Policy is one dated version for the whole
> release; the release session merges these sentences with the other open stages' sentences into one new dated file.
> **Zero-days rule (M7):** this file carries ONLY what Session 2 turns on — a club's own teams on a free event. The invited
> (another club's) team sentences wait for Session 5's release; the link-only clause for Session 4's. §12's offers-and-invitations
> rewrite (M6) waits for Session 5 too; Session 2 widens only the address-stop confirm page (S6), which is product copy.

## Privacy Policy

**T1 — §5, under "About a club's events", a new bullet after it:**

- **About a team's list for a club's event:** when a club offers an event to its own teams, a coach or other staff of the
  team can list who from the team is coming, and the head coach sends it. The list holds each person's name and whether
  they are an adult or a child, and, where the club asks one, an answer to a pick-one question about each person. A
  player's name comes from the team's roster, a parent's name from the contact the club already holds for that player, and
  a staff member's name from their account; nothing else is copied from any of them (no date of birth, health information,
  phone number or email address). A child added by name is listed by first name and the first letter of the last name. A
  team list asks no health question: each person tells the club their own food needs. We keep the name of the head coach
  who sent the list, and when. The club sees a team's list once it is sent.

**T3 — §5, "A club's events on team schedules", its last sentence becomes:**

> None of them shows who has signed up, except that a team's own staff see their own team's list.

**T2 — §9, the "Event sign-ups" bullet, one sentence at its end:**

> A team's list for a club's event is removed on the same dates.

## What the sentences stand on (build conditions, Session 2)

Each is true in the build as committed; a change that breaks one makes the sentence false.

| Sentence | Holds because |
|---|---|
| "a coach or other staff of the team can list … and the head coach sends it" | Any staff with the team's records saves a draft; only a head coach sends, answers "not coming", or changes a sent list (`saveCoachTeamList`). |
| "each person's name and whether they are an adult or a child, and … an answer to a pick-one question about each person" | A list row holds first name, last name, adult or child, and its source; the only answers are the event's pick-one per-person questions the club has not marked as health (`teamListQuestions`). |
| "a staff member's name from their account" | Staff are listed by their account's display name only; one with no name isn't offered (never their email address). |
| "A child added by name is listed by first name and the first letter of the last name" (S9) | A child added by name keeps only the first letter of the last name (server-side, whatever the window sends). Roster children keep their roster name. |
| "We keep the name of the head coach who sent the list, and when" | `sent_by`, `sent_by_name` (the account's display name, else "A head coach") and `sent_at`; Who's coming shows the name and the day. |
| "a parent's name from the contact the club already holds … nothing else is copied" | A family contact row copies the guardian's first and last name only. Family contacts show only to staff who see them on the roster (S13). |
| "A team list asks no health question" | A per-person question the club marked as health never rides a team list; the /legal M1 food note sits on every list, word for word, and Send waits while the club has no contact for food needs. ⚠ Holds only as far as the club marks its allergy question as health (owner question, Session 2 hand-off). |
| T3 "a team's own staff see their own team's list" | The list opens only to staff with the team's records (`resolveCoachTeamRead`, `hasRecordAccess`); another team's staff get a refusal. |
| "The club sees a team's list once it is sent" | Who's coming reads a team's names only from a sent list; a saved draft reads "saved, not sent". |
| "removed on the same dates" (M5) | Team lists, saved drafts and "not coming" answers are rows of the event's sign-ups, taken by the same 90-day / 30-day clean-up (`club_event_signup_sweep`). |

## Not in this addendum

- The one-sentence Data Terms line and the dated Terms file carrying the version: written at freeze, by the release that
  carries Session 2 (M7). Nothing here is published before it.

- The invited team (another club's team), its page, its link and its email: Session 5's release (M7).
- §12's sponsorship-offer and stop-list sentences for "offers and invitations": Session 5's release (M6). Session 2 makes every
  sponsor offer send honour the product-wide stop (ruling 59) and widens the address-stop confirm page so it stays true (S6);
  §12 understates nothing false meanwhile.
