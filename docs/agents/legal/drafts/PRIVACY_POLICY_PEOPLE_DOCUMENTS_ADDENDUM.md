# Privacy Policy and Data Terms addendum: the people who help run a club, and their documents (Board Ready Stage 3)

| | |
|---|---|
| **Version** | draft 0.1 |
| **Status** | draft, not owner-approved, not reviewed by a lawyer |
| **Effective date** | none yet |
| **Last reviewed** | 2026-12-09 (`/legal`, `BOARD_READY_STAGE3_PEOPLE_DOCUMENTS_REVIEW.md`) |
| **Starts from** | `lib/legal-documents/privacy/2026-12-09.md` and `data-terms/2026-12-09.md` (frozen; never edit them) |
| **Change log** | 0.1 (2026-12-09): P1-P5 and D1-D3 written before the drawing; every sentence describes what the product must do, conditions below. |

> NOTE — Do not publish, freeze or re-hash anything from this file. The Privacy Policy is one dated version for the whole
> release; the release session merges these sentences with the other open stage's sentences into one new dated file. A new
> use of information about a new group of people: new use under Privacy §13 (the account-holder email is the owner's call;
> recommended none while production has no customers). The Data Terms move with the Terms date (Terms §18).

## Privacy Policy

**P1 — §5, in the list "What a club may keep in FieldLogicHQ", a new bullet after "About parents and guardians":**

- **About the people who help run a club:** a club may keep a record of the coaches, board members, staff and other helpers
  who help run it, including helpers who have no FieldLogicHQ account. The record holds the person's name, email address,
  the roles they hold and the seasons they hold them, and, for each document the club asks them for (for example a
  screening check or a training certificate), the document's name, the date the club received it, when it runs out, who at the
  club recorded it and, if the club saves one, the file itself. The club decides which documents to ask for and how long to
  keep them. We store them for the club and never read, scan or share them. Only the people the club gives document access to
  can open a file. It opens through a private link that lasts an hour, and each opening is recorded in the club's audit log.

**P2 — §5, a new paragraph after "Emails a club sends through FieldLogicHQ":**

**Reminders about a person's documents.** When a club turns on reminders, we email a person at the address the club recorded
for them, before a document of theirs runs out and again on the day it does. The subject says only that it is a reminder
from the club. The email names the document and its date, never what is in it. The club sees which reminders were sent.

**P3 — §9, a new bullet after "Sign-up files and health answers":**

- **People who help run a club** (§5). A club's record of a person and their documents stays while the club keeps it. A
  file is deleted [12 months] after the person's last role at the club ends, or at the other time the club chose, or when the
  club deletes it. When a club replaces a file with a newer one, the earlier file is deleted 30 days later. A club can delete
  a person at any time, which deletes their record and files at once. Files are not in our backups, so a deleted file is
  gone at once; copies of the record in our routine database backups are gone within 7 days. When the organization is deleted,
  these are deleted with it. The club's audit log keeps a line for each time a file was opened, with no name in it, for as
  long as the organization exists.

**P4 — §5, the closing paragraph "If you are a parent, guardian, member or sponsor":** change the opening to "**If you are a
parent, guardian, member, sponsor, coach or other helper** and have a question about information a club holds about you or
your child". Nothing else in the paragraph changes.

**P5 — §12 "Unsubscribing from emails", after the sentence about coaches and the board:** "A club's reminder about a person's
documents (§5) is the same: it has no unsubscribe link, says who the club is and why you got it, and you can reply to the club
to stop it."

## Data Terms

**D1 — §11, a new bullet after "Photos":**

- **Documents about the people who help run your organization** (a screening check, a training certificate) are deleted on the
  clock you set for each, [12 months] after the person's last role ends unless you choose another time, and at once when you
  delete the person or the file. When you replace a file, the earlier one is deleted 30 days later. Files are in no backup.
  Download what you need before then.

**D2 — §12 "Children's information", after the sentence about sign-up files:** "Documents your organization keeps about the
people who help run it are treated the same way: never on a public page, never in an email, and open only to the people you
allow, through a link that lasts an hour, each opening recorded in your audit log."

**D3 — §8, no change.** "Uploaded documents are private and open only through links that expire after one hour" stays true if
the build holds to it.

> NOTE — D3 only holds if the bucket is private with no storage policy and the link is 3600 seconds.

## Before this can be published
1. The deletion path that removes a person's files, and the retention sweep, are on production and have run (build items B1 and
   B2 in the review). P3 and D1 name numbers: fill the bracket from the product's default and say nothing the sweep does not do.
2. The new bucket is in the purge list, and every file opening writes its audit line first (B3, B4).
3. Reminders exist and send as P2 says: neutral subject, no link, foot and reply route (B5). Otherwise cut P2 and P5.
4. No staff screen opens a person's file (B6), or the Data Terms §5 record sentence is widened first.
5. The audit screen's scope note and the Organization help name the new action kinds (B4).

## For a lawyer's eye
- P1 and P3: whether naming a screening check as an example is wise, or "a document" alone is enough (the owner ruled the product
  never says what a club may or may not keep; the example is plain, not a limit).
- P3: whether a default file clock stated in the policy sets an expectation the club may not meet; it describes our default.
- Whether a non-profit club's volunteer register is under PIPEDA or a provincial act at all (our commitments are the same).
- Helpers under 18: P1 says "helpers", not "adults", on purpose.
