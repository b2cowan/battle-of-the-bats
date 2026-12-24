# The Audit log screen's scope note, and "recorded in the audit log" promises
**Last verified:** 2026-11-20 (re-verified when the screen gained the family-file and health-export actions, Board Ready Stage 4 Part 3; before that 2026-11-19, the pay-link actions, P8c; wording against the code, no outside sources)
**Re-verify by:** the day the Audit log screen gains or loses an event kind (the 2026-11-12 "no expansion" was superseded by two ruled widenings: the pay-link actions 2026-11-19 and the form's file opening and health export 2026-11-20, owner only), or when the club data-processing terms are drafted
**Depends on facts:** `LEGAL_FACTS.md` § Personal information the product holds; the screen reads `AUDIT_LOG_ACTIONS` only (`MEMBER_AUDIT_ACTIONS` + `PAY_LINK_AUDIT_ACTIONS` + `FORM_AUDIT_ACTIONS`, `lib/member-audit.ts`)

## Question(s) this answers
Does the scope note on the Audit log screen (club and tournament-side), and the help copy around it, say what a user will actually find? Can the Families help article say "every export is recorded in the club's audit log"?

## Finding
- The table behind the screen (`org_audit_log`) holds more than the screen shows. The screen filters to member and access changes
  (invites, removals, role, access, suspensions, Rep Teams groups, two-step settings) and, since 2026-11-19, a team's pay link
  emailed, replaced or stopped (who, when, the team and its tournament; never an address). Family actions (family exported, emailed,
  merged, note deleted, payment recorded) and house-league sign-up contact edits are written to the table and **never shown**.
- So "it doesn't **record** families or money" would be false. The honest verb is **"isn't listed here."** Shipped that way.
- Families help said "Every export is recorded in the club's audit log." True of the table, untrue of what an owner can open:
  an owner looking for it finds nothing. That is a promise the product's screen does not keep (same class as the "club will email
  you" finding in `CASL_PRIVACY_TEAM_CHANGE_EMAILS.md`).
- Privacy angle (PIPEDA accountability and safeguards, plain terms): the law asks the organization to be able to account for who
  handled personal information and to protect it; it does not require showing the club a log. The product keeping the record is
  good practice. Telling the club it can check the record, when it cannot, is the problem.

- **2026-11-19 re-verify (pay-link actions, P8c):** the scope note ("It also lists each time a team’s pay link is emailed,
  replaced or stopped … payments and refunds … isn’t listed here"), the Organization help answer, the Tournaments help
  ("Each email of the pay link, each new link and each stop is listed on the owner’s Audit log … Only the owner can open it")
  and the export's catalog summary say what the owner finds: owner only (the route refuses anyone else), the team and
  tournament named at read time, no team address read or returned (the actor's own email stays in the export's "Actor
  Email" column, as for every row). No over-promise, with one caveat: a line whose write fails reaches only the server log
  (leftover call 17, ruled "fix it", queue row 9b), so "each time" is true once 9b lands; the Organization help's "not
  seeing it doesn’t mean it didn’t happen" already covers it. No wording change. Who reads it (owner only, admins not)
  was the owner's need-to-know call, ruled 2026-11-19; the privacy draft's "Your use of the product" paragraph covers an
  admin's actions shown to the club's owner. Pay-link sends before 2026-11-19 were never written, so the log starts then.

- **2026-11-20 re-verify (Board Ready Stage 4 Part 3, the screen gained two event kinds):** `AUDIT_LOG_ACTIONS` now also holds
  `club_form_file_opened` ("Opened a file a family attached") and `club_form_health_exported` ("Exported registrations with
  health answers"), `lib/member-audit.ts` `FORM_AUDIT_ACTIONS`; ids only, the child and season are named at read time
  (`app/api/admin/members/audit/route.ts` `nameFormRows`), still owner only. The scope note said "family records … isn't
  listed here", which now misleads (a family's file opening is listed). **Corrected sentence, applied in
  `components/admin/kit/club/AuditLogKit.tsx` (words only):** "It also lists each time a team’s pay link is emailed,
  replaced or stopped, each time a family’s file is opened, and each export that carries health answers. Other activity
  (schedule and score edits, payments and refunds, changes to family records, other exports, sign-ins) isn’t listed here."
  "Other exports" is deliberate: the plain Registrations and Families exports are NOT logged, so no sentence may say every
  export is recorded (the Families help line was the open item; closed 2026-12-23, see Recommendation 2). The record's file note "Each opening is recorded in
  the audit log." is true by design; a failed log write is swallowed and reported to us (`lib/org-audit.ts`), the same caveat as
  the pay-link lines, owner call F2 in `BOARD_READY_STAGE4_PART3_BUILT_REVIEW.md`. Still stale for `/docs`: the Organization help
  (`lib/help-content/org.tsx:905`) and the Audit log export's catalog summary (`lib/export/catalog.ts:985`) name only pay-link
  actions beside the member changes.

## What the product does today
Screen: `app/api/admin/members/audit/route.ts` (`scope=members` = `AUDIT_LOG_ACTIONS`; pay-link rows named by `namePayLinkTeams`, this
organization's tournaments only), `lib/member-audit.ts`. Pay-link writes: `app/api/admin/tournaments/[tournamentId]/registrations/online-payments/route.ts:65,85`. Family export write:
`app/api/admin/families/[personId]/export/route.ts:31`. Promise: `lib/help-content/families.tsx:588`. Not checked: whether any
FieldLogicHQ staff screen reads the family rows.

## Recommendation
1. Scope note and member-audit help: reworded to "lists … isn't listed here" (done 2026-11-12).
2. Families help: replace "Every export is recorded in the club's audit log." with a sentence that is true today — e.g. "We keep a
   record of every export (who made it and when). It isn't shown on the Audit log screen." — or delete the sentence. **DONE 2026-12-23** (owner said yes): the Families help now reads "We keep a record of each export (who made it and when), but it isn’t shown on the Audit log page." (`lib/help-content/families.tsx`).
3. If the owner later wants clubs to see family activity, that is a screen build (route to `/plan`), not wording.

## Sources
Code only (paths above). No statute text was fetched for this note.

## Lawyer's eye needed?
No for the wording. A lawyer would only matter if the club data-processing terms promise the club access to activity records.

## Re-verify 2026-12-12 — People documents (Board Ready Stage 3, Session 2)
New logged kinds, all written by `lib/club-people-documents-server.ts` / the People routes and listed by `AUDIT_LOG_ACTIONS` in
`lib/member-audit.ts`: `people_file_opened` (written BEFORE the link is made; no line = no link), `people_file_added`,
`people_file_deleted`, `people_deleted`, `people_exported`, `people_joined`, `people_join_undone`, `people_not_same`. The payload holds
ids only; the audit route names the person at read time. **Scope note applied (words only, `AuditLogKit.tsx`):** "…and each time a
document file for a person who helps the club is opened, added or deleted, a person is joined, deleted or exported." Still true:
the note does not claim every export is recorded. Owner only, like the family rows. The Audit log export catalog summary (`lib/export/catalog.ts` org-member-audit) now names them too (2026-12-12). Still stale for `/docs`: the Organization help only.

## Re-verify 2026-12-15 — People, Session 4 (the clock, reminders, the email)
The screen's scope note, the Audit log export catalog summary and the Organization help now name every People kind the log writes (`AUDIT_LOG_ACTIONS`): a file opened, added, deleted by hand or **deleted when its time ran out** (`people_file_deleted` with `by: clock`, written by the retention sweep BEFORE the file is cleared), two people joined / split / kept apart, a person deleted or exported, reminders turned on or off (`people_reminders_set`) and people emailed about their documents (`people_emailed`). Scope-note words: "…is opened, added or deleted (by hand, or when its time runs out), when two people are joined, split again or kept apart, when a person is deleted or exported, when their document reminders are turned on or off, and when people are emailed about their documents." The Organization help is current (the People section and the Audit log sub-topic, 2026-12-15). Still true: the note does not claim every export is recorded.

## Re-verify 2026-12-23 — the scope note became a window (owner request)
The paragraph above the table is gone; the same information is a "What’s listed here" button beside Export, opening a short grouped list (`lib/audit-log-scope.ts`). It now names every kind in `AUDIT_LOG_ACTIONS`, including those the paragraph had stopped naming (teams, levels/age groups/labels, seasons, tryouts, GST/HST, club time, camps), and a guard test (`tests/unit/audit-log-scope-guard.test.ts`) fails when a kind has no line. Still true: no sentence claims every export is recorded ("Not listed here" says other exports aren’t), and the page stays owner only. Words only; no new promise.

## Re-verify 2026-12-23 — Club seats Stage 3C (stepping down as owner)
Two new sentences on existing actions, no new kind: `role_changed` + `steppedDown` "Stepped down as owner: now an Admin" (and `stepDownPutBack` "Step-down put back: another owner stepped down at the same moment"), and `member_removed` + `steppedDown` "Stepped down as owner and left the club" (`lib/member-audit.ts`). The window's two lines already name them ("an owner who left the club"; "co-owners made and owners who stepped down", `lib/audit-log-scope.ts`); ids only, written before the change; still owner only; "isn't listed here" holds. Words only, no new promise. Source: `CLUB_SEATS_STAGE3C_ASBUILT_REVIEW.md`.

## Re-verify 2026-12-23 — camps Session 5 second half (Sessions 3 and 4's camp lines, the reminder)
New camp kinds now listed in the window (`lib/audit-log-scope.ts:83-95`): a child accepted, declined, waitlisted, offered a spot or moved, an offer given more time or taken back; a sign-up added by hand or its link sent again; a session cancelled or put back; a payment marked received or undone, or a reminder sent to families still owing (`camp_rest_reminder_sent`, payload `{eventId, families, failed}`); a refund, a withdraw request answered, or a refund marked sent; the staff line widened to "or given other sessions". The sentences carry ids, cents, counts and the camp, never a child's name or an answer. The guard test holds every kind to a line; the page stays owner only; "isn't listed here" holds. Words only, no new promise. Source: `BOARD_READY_STAGE7_CAMPS_S5B_REVIEW.md` finding 8.
