# Release wording: what the 2026-12-16 Privacy Policy and Data Terms still owe

| | |
|---|---|
| **Version** | draft 0.1 |
| **Status** | **2026-12-16: owner approved A1 to A12, B1 to B4 and C1 to C4 (no advance email) and they are registered** in `lib/legal-documents/{privacy,data-terms}/2026-12-16.md`, which are the only text: the paragraphs below are the record of the change, not a source. Kept for "Conditions these sentences stand on" and "For a lawyer's eye". Not reviewed by a lawyer |
| **Effective date** | the promote day (today's provisional 2026-12-16) |
| **Last reviewed** | 2026-12-16 (`/legal`, sentences checked against the code on `dev` at `880e0cbec`; code read, not run; no production rows read) |
| **Change log** | 0.1 (2026-12-16): merges `PRIVACY_POLICY_PEOPLE_DOCUMENTS_ADDENDUM.md` (0.4), `PRIVACY_POLICY_TEAM_LISTS_ADDENDUM.md` (0.2), the team-bill sentence of the Session 3 parts 3 and 4 reviews, and what this sweep added (the sealed record take-off, the follows and score alerts paragraphs, closing an account, clearing a tournament team) |

Terms of Service: **no change** (the 2026-12-16 Terms file stays as the carrier). Payments Terms: **no change**. Subprocessor list: **no change**. Store app and Firebase sentences: left out on purpose.

Applying it: edit the two 2026-12-16 files in place (production has never served them), recompute both sha256 values in `lib/legal-documents.ts`, and follow the registry instruction in `CLOSE_MY_ACCOUNT_STAGE7_REVIEW.md` (drop the three 2026-12-11 Terms, Privacy and Data Terms entries, rename only 2026-12-16 if the promote day differs). Paragraphs below are given unwrapped; wrap them like the file.

## A. Required with this release: Privacy Policy

### A1. §5, the club record of people who help (new bullet)

File `lib/legal-documents/privacy/2026-12-16.md`, lines 107 to 108.

Current paragraph (the new text goes after it):

> - **About parents and guardians:** name, email addresses, phone number, relationship to the player, registration and
>   consent records, payments and amounts owed, and messages.

New text:

> - **About the people who help run a club:** a record of its coaches, board members, staff and other helpers, including helpers who have no FieldLogicHQ account. FieldLogicHQ starts it from the people who already hold a place with the club, and the club can add others by hand or from a list. It holds the person's name and email address, the roles they have held and when, whether reminders to them are off, and, for each document the club asks for (for example a screening check or a training certificate), the document's name, the date the club received it, when it runs out, who at the club recorded it and, if the club saves one, the file itself. The club decides which documents to ask for and how long to keep the files. We store them for the club and do not read or check what is in them. A saved file can be opened only by the people the club gives access to saved files, and by the person it is about when signed in to their own FieldLogicHQ account. It opens through a private link that lasts an hour, and each opening is recorded in the club's audit log.

### A2. §5, a team's list for a club's event (new bullet)

File `lib/legal-documents/privacy/2026-12-16.md`, lines 117 to 128.

Current paragraph (the new text goes after it):

> - **About a club's events:** a club can give an event a page that anyone can open, showing its name, day, place, the
>   club's own description and, when it takes sign-ups, how many spots are left. Search engines may list the page while the
>   event is coming up. People can sign up without an account. A sign-up holds each person's first and last name (for a
>   child, the first letter of the last name is enough) and whether they are an adult or a child (we ask for no date of birth),
>   one contact's name and email address, and the answers to the club's own questions for the event (a club may mark some
>   as being about health). The page never shows who is coming. When an event has a price, a sign-up also holds how many
>   adults and children were paid for and at what price, and its payment: the amount and its tax, how and when it was paid
>   (for a card or bank payment, the last four digits of the card or account and a card's brand), any reference the club's
>   staff typed when they marked a payment received, each refund and how it was made, the receipt with each later version
>   of it, and any credit note. A family's request to withdraw records which people it named and when, and the club's
>   answer; the club also keeps the name of each staff member who marked a payment received, answered a request, refunded
>   a sign-up or moved the event.

New text:

> - **About a team's list for a club's event:** when a club offers an event to its own teams, a coach or other staff of the team can list who from the team is coming, and the head coach sends it, and any later changes. The list holds each person's name and whether they are an adult or a child, and, where the club asks one, an answer to a pick-one question about each person. A player's name comes from the team's roster, a parent's name from the contact the club already holds for that player, and a staff member's name from their account; nothing else is copied from any of them (no date of birth, health information, phone number or email address). A child added by name is listed by first name and the first letter of the last name. A team list never asks a question the club has marked as being about health: each person tells the club their own food needs. We keep the name of the head coach who last sent the list or changes to it, and when. The club sees a team's list once it is sent. When the event has a price, the team is billed for its list (§9 says what stays).

### A3. §5, events on team schedules (last sentence)

File `lib/legal-documents/privacy/2026-12-16.md`, lines 201 to 204.

Current paragraph (replace it):

> **A club's events on team schedules.** A club can list an event on its teams' schedules. An event the club shows only to
> its staff is then seen by those teams' staff and appears in their calendar feed addresses. An event the club shows to
> everyone also appears on those teams' families' schedules and calendar feed addresses, and, for a house-league season,
> on that season's public schedule. None of them shows who has signed up.

New paragraph (whole):

> **A club's events on team schedules.** A club can list an event on its teams' schedules. An event the club shows only to its staff is then seen by those teams' staff and appears in their calendar feed addresses. An event the club shows to everyone also appears on those teams' families' schedules and calendar feed addresses, and, for a house-league season, on that season's public schedule. None of them shows who has signed up, except that a team's own staff see their own team's list.

What changes inside it:
- "None of them shows who has signed up." becomes "None of them shows who has signed up, except that a team's own staff see their own team's list."

### A4. §5, paid event sign-ups ("or cancelled")

File `lib/legal-documents/privacy/2026-12-16.md`, lines 117 to 128.

Current paragraph (replace it):

> - **About a club's events:** a club can give an event a page that anyone can open, showing its name, day, place, the
>   club's own description and, when it takes sign-ups, how many spots are left. Search engines may list the page while the
>   event is coming up. People can sign up without an account. A sign-up holds each person's first and last name (for a
>   child, the first letter of the last name is enough) and whether they are an adult or a child (we ask for no date of birth),
>   one contact's name and email address, and the answers to the club's own questions for the event (a club may mark some
>   as being about health). The page never shows who is coming. When an event has a price, a sign-up also holds how many
>   adults and children were paid for and at what price, and its payment: the amount and its tax, how and when it was paid
>   (for a card or bank payment, the last four digits of the card or account and a card's brand), any reference the club's
>   staff typed when they marked a payment received, each refund and how it was made, the receipt with each later version
>   of it, and any credit note. A family's request to withdraw records which people it named and when, and the club's
>   answer; the club also keeps the name of each staff member who marked a payment received, answered a request, refunded
>   a sign-up or moved the event.

New paragraph (whole):

> - **About a club's events:** a club can give an event a page that anyone can open, showing its name, day, place, the club's own description and, when it takes sign-ups, how many spots are left. Search engines may list the page while the event is coming up. People can sign up without an account. A sign-up holds each person's first and last name (for a child, the first letter of the last name is enough) and whether they are an adult or a child (we ask for no date of birth), one contact's name and email address, and the answers to the club's own questions for the event (a club may mark some as being about health). The page never shows who is coming. When an event has a price, a sign-up also holds how many adults and children were paid for and at what price, and its payment: the amount and its tax, how and when it was paid (for a card or bank payment, the last four digits of the card or account and a card's brand), any reference the club's staff typed when they marked a payment received, each refund and how it was made, the receipt with each later version of it, and any credit note. A family's request to withdraw records which people it named and when, and the club's answer; the club also keeps the name of each staff member who marked a payment received, answered a request, refunded a sign-up, or moved or cancelled the event.

What changes inside it:
- "answered a request, refunded a sign-up or moved the event." becomes "answered a request, refunded a sign-up, or moved or cancelled the event."

A2 is inserted after this same bullet.

### A5. §5, reminders and emails about documents (two new paragraphs after "Emails a club sends")

File `lib/legal-documents/privacy/2026-12-16.md`, lines 206 to 213.

Current paragraph (the new text goes after it):

> **Emails a club sends through FieldLogicHQ.** When a club emails its families, its coaches or its board through
> FieldLogicHQ, we keep a record of the email in the club's account: who sent it, when, which group it went to, its subject and
> message, and how many people it reached. For an email to coaches or to the board the record also keeps the name and role (or
> team) of each person it went to, as they were when it was sent; for an email to families it keeps the last name of each
> family it was sent to and whether it reached them or they had opted out. The record does not keep the addresses an email was sent to (our email provider holds
> addresses to deliver the email: §6); the message is kept as the sender wrote it. Only the club's people the club has allowed to use Communications can read it, and what
> each can read depends on their role: someone who runs one program sees only the emails that reached that program's people,
> and an email to the board can be read only by the person who sent it, the people it went to, and the club's owner and admins.

New text:

> **Reminders about a person's documents.** Unless the club turns reminders off, we email a person at the address the club holds for them when a document of theirs is coming up to its expiry date (30, 60 or 90 days ahead, as the club sets) and again on the day it expires. Nothing is sent unless the club has an address people can reply to. A person gets at most one reminder email a day from a club: if several documents reach those moments on the same day, one email lists them. The subject says only that it is a reminder from the club. The email names the document and its date, never what is in it.
> 
> A club may also email the people who need a document, one email each, with the sender's own words and only that person's own documents listed. As for other emails to a club's people, the record keeps the subject and message; for each person it keeps their name and how many of their documents needed attention, not the documents' names or an address (§9 says for how long). To stop these emails a person asks the club, which turns their reminders off; that also leaves them out of the club's emails about documents.

### A6. §5, the closing rights paragraph

File `lib/legal-documents/privacy/2026-12-16.md`, lines 321 to 323.

Current paragraph (replace it):

> **If you are a parent, guardian, member or sponsor** and have a question about information a club holds about you or
> your child — including asking to see, correct or delete it — **please contact the club first.** It decides what is collected and kept.
> If you can't reach the club, contact us (§2) and we will pass your request on and help.

New paragraph (whole):

> **If you are a parent, guardian, member, sponsor, coach or other helper** and have a question about information a club holds about you or your child — including asking to see, correct or delete it — **please contact the club first.** It decides what is collected and kept. If you can't reach the club, contact us (§2) and we will pass your request on and help.

What changes inside it:
- "**If you are a parent, guardian, member or sponsor**" becomes "**If you are a parent, guardian, member, sponsor, coach or other helper**"

### A7. §9, people who help run a club (new bullet after sign-up files)

File `lib/legal-documents/privacy/2026-12-16.md`, lines 428 to 433.

Current paragraph (the new text goes after it):

> - **Sign-up files and health answers** (§5). The files a family attaches to a club's sign-up form, and the answers to
>   questions the club marks as being about health, are removed 90 days after the club marks the season finished, or 120
>   days after its last day if it is never marked finished. A season that is reopened after being finished waits until it
>   is finished again. A file attached to a sign-up or sponsorship form but never sent in is deleted within about a day (a
>   sponsor's logo is kept with its sponsorship). Copies of the answers in our routine database backups are gone within 7
>   days.

New text:

> - **People who help run a club** (§5). A club's record of a person and their documents stays until the club deletes the person or its organization is deleted. Saved files have their own clock, set by the club: they are deleted 30 days, 12 months or 36 months after the person's last role at the club ends (or after the day the file was saved, if that is later), or only when the club deletes them. Unless the club changes it, it is 12 months. A person who holds a role again before that day keeps their files. Whatever the setting, when a club records a newer copy of a document, the older file is deleted 30 days later. A daily job does the deleting, and the clock keeps running if the club's plan ends: a file is still deleted on the day the setting gives, and the person's record is first brought up to date from the club's seats. A club can delete a file at any time, and can delete a person once they no longer hold a role, which deletes their record and files and takes their name off the club's record of its emails about documents. Files are not in our backups, so a deleted file is gone; copies of the record in our routine database backups are gone within 7 days. The club's audit log keeps a line each time a file was opened, holding no name or file name, for as long as the organization exists.

### A8. §9, event sign-ups: team lists, team bills and "cancelled"

File `lib/legal-documents/privacy/2026-12-16.md`, lines 434 to 455.

Current paragraph (replace it):

> - **Event sign-ups** (§5). A sign-up for a club's event (the names, every answer, and the contact except the person who paid for a paid sign-up) is deleted 90 days
>   after the event's last day, or 30 days after the club cancels the event if that comes first. An event the club puts
>   back before then keeps its sign-ups. When a family ends its sign-up, its answers are deleted at once, and the names
>   and contact stay on the club's list until that date. When the club takes a sign-up off its list, its answers are
>   deleted at once, and its names and contact stay under "Taken off" or "Refunded" until that date, so the club can tell a
>   family why they are not on the list and keep its record of a refund; for a plain take-off the club also keeps the name
>   of the staff member who pressed it, and that goes on the same date. When the club deletes the event, the names, contact
>   and answers are deleted at once. When sign-ups are deleted on the 90-day or
>   30-day date, the club keeps only the number of people who were coming; deleting the event removes that number too. When
>   a sign-up was paid for, these stay with the club's payment records for as long as the organization exists: the name
>   and email address of the person who paid; how many spots were paid for and their prices; the payment (the amount, how
>   and when it was paid, the last four digits of the card or bank account, any reference the club's staff typed when they
>   marked it received, each refund, the receipt and its versions, and any credit note); and the names of the staff
>   members who marked, answered, refunded or moved it. The names of the people coming and their answers are deleted on
>   the same days as for any other sign-up. When the club agrees to a request to withdraw some of the people on a sign-up,
>   their answers are deleted at once and their names stay until those same days; the request itself keeps only how many.
>   An event with any spots held or paid for can't be deleted; the club cancels it instead. If a bank debit fails before
>   it clears, the sign-up is released and its names and contact are deleted on those same days, but the club's payment
>   records keep the payer's email address and the last four digits of the account. If a payment arrives after the spots
>   it paid for were released, or after the event was cancelled, we refund it, and the club's payment records keep the
>   payer's email address, the last four digits of the card or account, a receipt number and the refund, after the
>   sign-up is gone. A copy the club downloaded is its own. Copies in our routine database backups are gone within 7 days.

New paragraph (whole):

> - **Event sign-ups** (§5). A sign-up for a club's event (the names, every answer, and the contact except the person who paid for a paid sign-up) is deleted 90 days after the event's last day, or 30 days after the club cancels the event if that comes first. An event the club puts back before then keeps its sign-ups. When a family ends its sign-up, its answers are deleted at once, and the names and contact stay on the club's list until that date. When the club takes a sign-up off its list, its answers are deleted at once, and its names and contact stay under "Taken off" or "Refunded" until that date, so the club can tell a family why they are not on the list and keep its record of a refund; for a plain take-off the club also keeps the name of the staff member who pressed it, and that goes on the same date. When the club deletes the event, the names, contact and answers are deleted at once. When sign-ups are deleted on the 90-day or 30-day date, the club keeps only the number of people who were coming; deleting the event removes that number too. When a sign-up was paid for, these stay with the club's payment records for as long as the organization exists: the name and email address of the person who paid; how many spots were paid for and their prices; the payment (the amount, how and when it was paid, the last four digits of the card or bank account, any reference the club's staff typed when they marked it received, each refund, the receipt and its versions, and any credit note); and the names of the staff members who marked, answered, refunded, moved or cancelled it. The names of the people coming and their answers are deleted on the same days as for any other sign-up. When the club agrees to a request to withdraw some of the people on a sign-up, their answers are deleted at once and their names stay until those same days; the request itself keeps only how many. An event with any spots held or paid for can't be deleted; the club cancels it instead. If a bank debit fails before it clears, the sign-up is released and its names and contact are deleted on those same days, but the club's payment records keep the payer's email address and the last four digits of the account. If a payment arrives after the spots it paid for were released, or after the event was cancelled, we refund it, and the club's payment records keep the payer's email address, the last four digits of the card or account, a receipt number and the refund, after the sign-up is gone. A team's list for a club's event is removed on the same dates. When a team was billed, the bill stays with the club's payment records for as long as the organization exists: the team's name; the counts and prices in each version of the bill; the payments and any reference typed; anything given back; any credit notes; and the names of the head coaches who sent the list or its changes, of whoever said a payment was sent, and of the club's staff who confirmed, changed, cancelled or gave back money on it. A copy the club downloaded is its own. Copies in our routine database backups are gone within 7 days.

What changes inside it:
- "members who marked, answered, refunded or moved it." becomes "members who marked, answered, refunded, moved or cancelled it."
- "A copy the club downloaded is its own. Copies in our routine database backups are gone within 7 days." becomes "A team's list for a club's event is removed on the same dates. When a team was billed, the bill stays with the club's payment records for as long as the organization exists: the team's name; the counts and prices in each version of the bill; the payments and any reference typed; anything given back; any credit notes; and the names of the head coaches who sent the list or its changes, of whoever said a payment was sent, and of the club's staff who confirmed, changed, cancelled or gave back money on it. A copy the club downloaded is its own. Copies in our routine database backups are gone within 7 days."

### A9. §9, a sealed tournament record (the take-off switch ships in this release)

File `lib/legal-documents/privacy/2026-12-16.md`, lines 502 to 504.

Current paragraph (replace it):

> - **A sealed tournament record.** A tournament a club seals keeps its results (team names, scores and champions) as a permanent
>   public record for as long as the club's organization exists, even if the club later deletes the tournament. We can't change it
>   from the screens; to have one corrected or removed, the club asks us.

New paragraph (whole):

> - **A sealed tournament record.** A tournament a club seals keeps its results (team names, scores and champions) as a permanent record for as long as the club's organization exists, even if the club later deletes the tournament. The club can take the record's page off its public website, and put it back. Taking it off hides it; it does not erase it. We can't change what the record says from the screens; to have one corrected or erased, the club asks us.

What changes inside it:
- "as a permanent public record for as long as the club's organization exists, even if the club later deletes the tournament. We can't change it from the screens; to have one corrected or removed, the club asks us." becomes "as a permanent record for as long as the club's organization exists, even if the club later deletes the tournament. The club can take the record's page off its public website, and put it back. Taking it off hides it; it does not erase it. We can't change what the record says from the screens; to have one corrected or erased, the club asks us."

### A10. §12, unsubscribing

File `lib/legal-documents/privacy/2026-12-16.md`, lines 619 to 626.

Current paragraph (replace it):

> Every promotional email from us, and every non-essential email a club sends to its families through FieldLogicHQ, has an
> unsubscribe link. You unsubscribe from one organization at a time. Emails needed to run your account or a
> registration you made (sign-in links, receipts, and house-league or tournament schedule emails) are sent regardless. A rep
> team's schedule-change emails to families are different: they have an unsubscribe link, and unsubscribing stops them. An
> email a club sends to its own coaches or board has no unsubscribe link: it says who sent it and why you got it, and you
> can reply to tell them it isn't right for you.
> A second parent whose address a parent typed on a sign-up has a **Stop these emails** link at the bottom of every sign-up
> email instead; it works for that club for every season (see §5).

New paragraph (whole):

> Every promotional email from us, and every non-essential email a club sends to its families through FieldLogicHQ, has an unsubscribe link. You unsubscribe from one organization at a time. Emails needed to run your account or a registration you made (sign-in links, receipts, and house-league or tournament schedule emails) are sent regardless. A rep team's schedule-change emails to families are different: they have an unsubscribe link, and unsubscribing stops them. An email a club sends to its own coaches or board has no unsubscribe link: it says who sent it and why you got it, and you can reply to tell them it isn't right for you. A club's reminder about a person's documents, and its email to the people who need a document (§5), are the same: neither has an unsubscribe link, each says who it is from and why you got it, and you can reply to ask for them to stop. A second parent whose address a parent typed on a sign-up has a **Stop these emails** link at the bottom of every sign-up email instead; it works for that club for every season (see §5).

What changes inside it:
- "can reply to tell them it isn't right for you." becomes "can reply to tell them it isn't right for you. A club's reminder about a person's documents, and its email to the people who need a document (§5), are the same: neither has an unsubscribe link, each says who it is from and why you got it, and you can reply to ask for them to stop."

### A11. §4, the cookies bullet: follows saved to an account (owed since 2026-12-13)

File `lib/legal-documents/privacy/2026-12-16.md`, lines 65 to 70.

Current paragraph (replace it):

> - **Cookies.** We use only the cookies needed to run FieldLogicHQ: keeping you signed in, remembering a choice such as
>   which division you were looking at, and noting for a day that you opened a document you are asked to agree to.
>   **We do not use advertising or tracking cookies**, and we do not use third-party analytics on our own pages (see "Instagram posts a club shows" below for the one thing you choose to load). Your browser's own storage
>   also holds a few preferences on your device (for example, teams you choose to follow on a tournament site, or, in a
>   browser where you open a club's admin, a note that its visits to that club's public pages are not counted); they stay
>   on your device.

New paragraph (whole):

> - **Cookies.** We use only the cookies needed to run FieldLogicHQ: keeping you signed in, remembering a choice such as which division you were looking at, and noting for a day that you opened a document you are asked to agree to. **We do not use advertising or tracking cookies**, and we do not use third-party analytics on our own pages (see "Instagram posts a club shows" below for the one thing you choose to load). Your browser's own storage also holds a few preferences on your device (for example, teams you choose to follow on a tournament site, or, in a browser where you open a club's admin, a note that its visits to that club's public pages are not counted); they stay on your device, except that follows made while signed in are also saved to your account (below).

What changes inside it:
- "they stay on your device." becomes "they stay on your device, except that follows made while signed in are also saved to your account (below)."

### A12. §4, score alerts: the current paragraph is untrue (alerts have needed an account since July)

File `lib/legal-documents/privacy/2026-12-16.md`, lines 71 to 72.

Current paragraph (replace it):

> - **Tournament score alerts.** If you turn on alerts on a public tournament site, your browser gives us a notification
>   address so we can send them. We don't ask for your name or email. You can turn alerts off at any time in your browser.

New paragraph (whole):

> - **Following and score alerts.** If you follow a team, tournament or club while signed in, or choose to add to your account the ones you had followed on a device, we save that to your account, so it is there on your other devices; it is deleted with your account. Score alerts need an account: when you turn notifications on, your browser gives us a notification address, and we send alerts for the teams you follow to it. You can turn alerts off in your account or in your browser. Alerts turned on before they needed an account keep arriving until they are turned off or the address stops working; for those we did not ask for a name or email.

What changes inside it:
- "**Tournament score alerts.** If you turn on alerts on a public tournament site, your browser gives us a notification address so we can send them. We don't ask for your name or email. You can turn alerts off at any time in your browser." becomes "**Following and score alerts.** If you follow a team, tournament or club while signed in, or choose to add to your account the ones you had followed on a device, we save that to your account, so it is there on your other devices; it is deleted with your account. Score alerts need an account: when you turn notifications on, your browser gives us a notification address, and we send alerts for the teams you follow to it. You can turn alerts off in your account or in your browser. Alerts turned on before they needed an account keep arriving until they are turned off or the address stops working; for those we did not ask for a name or email."

## B. Required with this release: Data Terms

### B1. §8, how documents about helpers are protected (new bullet)

File `lib/legal-documents/data-terms/2026-12-16.md`, lines 100 to 100.

Current paragraph (the new text goes after it):

> - Uploaded documents are private and open only through links that expire after one hour.

New text:

> - **Documents about the people who help run your organization** are never put on a public page, and their files are never attached to or linked from an email. A saved file opens only to the people you allow and to the person it is about when signed in, through a link that lasts an hour, and each opening is recorded in your audit log.

The addendum drafted this for §12 as "never in an email"; that was not true (reminder emails name the document and its date), and §12 is about children.

### B2. §11, event sign-ups: team lists, team bills and "cancelled"

File `lib/legal-documents/data-terms/2026-12-16.md`, lines 145 to 156.

Current paragraph (replace it):

> - **Event sign-ups** are deleted 90 days after the event's last day, or 30 days after you cancel the event if that comes
>   first, and at once when you delete the event. When you take a sign-up off the list, its answers are deleted at once and
>   its names and contact stay until that same date (the contact of a paid sign-up stays with its payment record, below). After the deletion you keep only the count of people who were coming.
>   When a sign-up was paid for, you also keep the payment record for as long as your organization exists: the name and
>   email address of the person who paid (the sign-up's contact), how many spots were paid for and their prices, the
>   payment with the last four digits of the card or bank account and any reference your staff typed, its refunds,
>   receipts and credit notes, and the names of your staff who marked, answered, refunded or moved it. The names of the
>   people coming and their answers are deleted on the dates above, and an event with any spots held or paid for can't be
>   deleted (you cancel it instead). A bank debit that fails before it clears, and a payment we refund because it arrived
>   after its spots were released or the event was cancelled, leave a payment record with the payer's email address and
>   the last four digits of the card or account (and, for the late payment, its receipt number and refund) after the
>   sign-up is gone. Download what you need before then.

New paragraph (whole):

> - **Event sign-ups** are deleted 90 days after the event's last day, or 30 days after you cancel the event if that comes first, and at once when you delete the event. When you take a sign-up off the list, its answers are deleted at once and its names and contact stay until that same date (the contact of a paid sign-up stays with its payment record, below). After the deletion you keep only the count of people who were coming. When a sign-up was paid for, you also keep the payment record for as long as your organization exists: the name and email address of the person who paid (the sign-up's contact), how many spots were paid for and their prices, the payment with the last four digits of the card or bank account and any reference your staff typed, its refunds, receipts and credit notes, and the names of your staff who marked, answered, refunded, moved or cancelled it. The names of the people coming and their answers are deleted on the dates above, and an event with any spots held or paid for can't be deleted (you cancel it instead). A bank debit that fails before it clears, and a payment we refund because it arrived after its spots were released or the event was cancelled, leave a payment record with the payer's email address and the last four digits of the card or account (and, for the late payment, its receipt number and refund) after the sign-up is gone. A team's list for your event is removed on the same dates. When a team was billed, you also keep the bill for as long as your organization exists: the team's name, the counts and prices in each version of it, the payments and any reference typed, anything given back, any credit notes, and the names of the head coaches who sent the list or its changes, of whoever said a payment was sent, and of your staff who confirmed, changed, cancelled or gave back money on it. Download what you need before then.

What changes inside it:
- "the names of your staff who marked, answered, refunded or moved it." becomes "the names of your staff who marked, answered, refunded, moved or cancelled it."
- "Download what you need before then." becomes "A team's list for your event is removed on the same dates. When a team was billed, you also keep the bill for as long as your organization exists: the team's name, the counts and prices in each version of it, the payments and any reference typed, anything given back, any credit notes, and the names of the head coaches who sent the list or its changes, of whoever said a payment was sent, and of your staff who confirmed, changed, cancelled or gave back money on it. Download what you need before then."

### B3. §11, documents about helpers (new bullet after Photos)

File `lib/legal-documents/data-terms/2026-12-16.md`, lines 157 to 161.

Current paragraph (the new text goes after it):

> - **Photos** you have put on a page of your website are not deleted while they stay on that page, even while we aren't
>   showing them (for example while your website is offline). Any other photo is deleted 12 months after it was sent or came
>   off its page, whichever is later. A photo taken off because a family said no is deleted 90 days after
>   that no, unless in that time the family says yes again or you say that player isn't in it, and you choose it again. You can delete a photo at any time.
>   Photo files are not in our backups.

New text:

> - **Documents about the people who help run your organization** (a screening check, a training certificate): saved files are deleted on the clock you set, 30 days, 12 months or 36 months after the person's last role ends (or after the day the file was saved, if that is later), or only when you delete them. Unless you change it, it is 12 months. A person who holds a role again before that day keeps their files. Whatever the setting, when you record a newer copy of a document, the older file is deleted 30 days later. The clock keeps running if your plan ends: a file is still deleted on the day your setting gives, and the person's record is first brought up to date from your seats. The record of the person, with each document's name and dates, stays until you delete the person or your organization is deleted. Files are in no backup. Download what you need before then.

### B4. §11, a sealed tournament

File `lib/legal-documents/data-terms/2026-12-16.md`, lines 164 to 166.

Current paragraph (replace it):

> - **A tournament your organization seals** keeps its results (team names, scores and champions) as a permanent public record for
>   as long as your organization exists, even if you later delete the tournament. We can't change it from the screens; to have one
>   corrected or removed, ask us.

New paragraph (whole):

> - **A tournament your organization seals** keeps its results (team names, scores and champions) as a permanent record for as long as your organization exists, even if you later delete the tournament. You can take the record's page off your public website, and put it back. Taking it off hides it; it does not erase it. We can't change what the record says from the screens; to have one corrected or erased, ask us.

What changes inside it:
- "as a permanent public record for as long as your organization exists, even if you later delete the tournament. We can't change it from the screens; to have one corrected or removed, ask us." becomes "as a permanent record for as long as your organization exists, even if you later delete the tournament. You can take the record's page off your public website, and put it back. Taking it off hides it; it does not erase it. We can't change what the record says from the screens; to have one corrected or erased, ask us."

## C. Recommended in the same edit (no review marked these MUST; the owner decides)

### C1. Privacy §9, closing an account: documents a club holds about the person

File `lib/legal-documents/privacy/2026-12-16.md`, lines 539 to 541.

Current paragraph (replace it):

> - **What a club keeps about a child or a family**, and any list of people a club typed in itself (such as helpers), are the
>   club's records (§5). Closing a parent's account does not delete a child's records or remove someone from a club's own list.
>   To have those deleted, ask the club.

New paragraph (whole):

> - **What a club keeps about a child or a family, its documents about the people who help run it**, and any list of people a club typed in itself (such as helpers), are the club's records (§5). Closing an account does not delete a child's records, delete a document a club keeps about you, or remove someone from a club's own list. Saved files about you follow the club's clock (above). To have any of these deleted, ask the club.

What changes inside it:
- "**What a club keeps about a child or a family**, and any list" becomes "**What a club keeps about a child or a family, its documents about the people who help run it**, and any list"
- "Closing a parent's account does not delete a child's records or remove someone from a club's own list. To have those deleted, ask the club." becomes "Closing an account does not delete a child's records, delete a document a club keeps about you, or remove someone from a club's own list. Saved files about you follow the club's clock (above). To have any of these deleted, ask the club."

This touches words the owner approved on 2026-12-16.

### C2. Privacy §1, the table row naming whose information the club decides

File `lib/legal-documents/privacy/2026-12-16.md`, lines 11 to 11.

Current paragraph (replace it):

> | **Whose information** | People who have a FieldLogicHQ account, buy a plan, contact us, or visit our website | Players, parents and guardians, registrants, members, sponsors and other businesses that a club, league, tournament or coach puts into FieldLogicHQ |

New paragraph (whole):

> | **Whose information** | People who have a FieldLogicHQ account, buy a plan, contact us, or visit our website | Players, parents and guardians, registrants, members, sponsors and other businesses, and the people who help run a club, that a club, league, tournament or coach puts into FieldLogicHQ |

What changes inside it:
- "members, sponsors and other businesses that a club, league, tournament or coach puts into FieldLogicHQ" becomes "members, sponsors and other businesses, and the people who help run a club, that a club, league, tournament or coach puts into FieldLogicHQ"

### C3. Privacy §9, clearing a tournament team's personal details (new)

File `lib/legal-documents/privacy/2026-12-16.md`, lines 399 to 405.

Current paragraph (the new text goes after it):

> - **Information a club keeps** stays while its organization exists; the club decides how long to keep its members'
>   information. A club can remove a player from a team, but a child's record (§5) is kept until we delete it at the club's
>   or a parent's request, or the organization is deleted. **When an organization is deleted, its information and the files
>   uploaded to it are deleted with it**, except our own tax records (above), the record of the Payments Terms its owners agreed to (above), and our record that
>   the deletion happened (the
>   organization's name and web address, who deleted it, when and why). Copies in our routine database backups are gone within
>   7 days.

New text:

> - **A tournament team's personal details.** For a team entry that can't be deleted (one with money on it, or in a finished tournament), the club's owner, or an administrator who is not limited to particular tournaments, can clear the coach's and players' details. The team's name and results, the club's own notes, amounts and receipts, the card brand and last four digits of each payment, the club's record of who cleared it and when, and our record of reminder emails stay. A coach's own FieldLogicHQ account and team records are not touched. Nothing can be removed from Stripe or from emails already sent. Copies in our routine database backups are gone within 7 days.

### C4. Data Terms §10, the same, for the club

File `lib/legal-documents/data-terms/2026-12-16.md`, lines 130 to 132.

Current paragraph (the new text goes after it):

> - **We help you answer.** Your people can correct most records on the screens that hold them. A child's record can't be
>   deleted from the screens today: your organization's owner asks us, and we delete the record and the documents
>   uploaded about the child.

New text:

> - **Clearing a tournament team.** For a team entry that can't be deleted (one with money on it, or in a finished tournament), your owner, or an administrator not limited to particular tournaments, can clear the coach's and players' details. The team's name and results, your own notes, amounts and receipts stay, and nothing can be removed from Stripe or from emails already sent.

## Conditions these sentences stand on (release day)

1. Migrations 643 (daily reminders) and 651 (daily file deletion) are applied to production after the code serves, and the file deletion has one clean run. Without 651, A7 and B3 are untrue.
2. `FCM_SERVICE_ACCOUNT_JSON` is not set on production and `amplify.yml` does not write it (true today). Setting it makes Google Firebase a new company handling information: it is not on the subprocessor list, and Data Terms §6 promises 30 days' notice.
3. Already recorded elsewhere and unchanged: the count of paid coach teams with one staff member (Close my account, Terms §18) and the count of connected clubs (the 2026-12-11 Payments Terms fee change). Counts only.

## Not part of this release

- The club website previews sentence (Privacy, and Terms §3) is still owed. `LEGAL_INDEX.md` ties it to setting the mailing address, not to this promote.
- Store app and Firebase sentences are held for the app publish.

## For a lawyer's eye

- A1: naming a screening check as an example, on a record of volunteers some of whom may be under 18.
- A7 and B3: whether stating the default 12-month file clock sets an expectation a club may not meet; which law, if any, binds a non-profit club's volunteer register.
- A9 and B4: whether a hide that is not an erase is enough for a family's request, once a Québec customer exists.
- A8 and B2: keeping staff and coach names on a team bill for as long as the organization exists.
