# Camps release: the one policy version, its wording

| | |
|---|---|
| **Version** | draft 1.0 |
| **Status** | **Owner-approved 2027-01-01, all 37 pieces as written. Not frozen, not registered, nothing served: it is frozen on the promote day.** |
| **Effective date** | the promote day |
| **Last reviewed** | 2026-12-31 (`/legal`; each sentence checked against the code on `dev` at `97472442d`. Code read, not run; no production rows read) |
| **Starts from** | `privacy/2026-12-21.md`, `data-terms/2026-12-21.md`, `payments/2026-12-16.md` (the versions production serves; never edit them) |
| **Merges** | `CAMPS_S5_INSTRUCTORS_POLICY_VERSION_DRAFT.md` (0.4); the wording owed by the camps reviews S3 (list B), S4, S6A and Answers S2; `PEOPLE_UNDER_18_REVIEW.md` §2; and five items owed from other work (A1, A2's first paragraph, A9, A10, A15 with B2, C9 and C10) |
| **Change log** | 1.0 (2026-12-31): first merged draft, corrected the same day after a second read against the code and the `/accounting` opening review |

**Terms of Service:** no change. The same text is registered again at the new date, because a Data Terms version exists only at a Terms date. **List of companies:** no change.

## What was ruled

**The camp wording is needed before camps open.** Everything else in the tables is a correction that can ride with it.

### Privacy Policy (A)

| | Where | Why |
|---|---|---|
| **A1** | §3, the two-step table row after "two-step sign-in" | Someone without two-step gets an emailed code for three steps. You agreed to this sentence on 2026-12-23; its last words now match how the clean-up runs. |
| **A2** | §3, after "We keep records of changes made in an organization's space" | Two new paragraphs: what we keep when someone asks their club for access or field time, and what we keep about a camp instructor. |
| **A3** | §5, "About the people who help run a club", the person's details | A helper can be under 18. Ruled 2026-12-21 to ship with the same release. |
| **A4** | §5, the end of the same bullet | As A3. |
| **A5** | §5, "About a club's own sign-up questions and documents" | Points to the camp rules. |
| **A6** | §5, "About a club's events", its first words | The events bullet says we ask for no date of birth and that one letter of a last name is enough. Neither is true of a camp. |
| **A7** | §5, two new points after "About a club's events" | What a camp sign-up holds and who reads it; and what an instructor and a helper see. |
| **A8** | §5, two new paragraphs after "Paid event sign-ups" | Which emails a camp family gets, what the private link opens, and how an opened health answer is recorded. |
| **A9** | §5, "Emails a club sends through FieldLogicHQ", last sentence | The Website and announcements role can read every-family emails, as counts. The sentence left that reader out. |
| **A10** | §5, the coach's Remind, two sentences | A parent who paused notifications now gets neither the note nor the email. The policy says they do. |
| **A11** | §5, Photos, "A family's yes or no", three places | A camp asks for photos too, and staff who open Events can record a written No. |
| **A12** | §5, Photos, a new point after it | A camp's No does not take a website photo down, because website photos are filed under teams. A family should not think it does. |
| **A13** | §5, Photos, "Who sees the answers" | More people see a camp answer than a team one. |
| **A14** | §6, "When a club takes payments online" | What Stripe gets for a camp. No child's name goes to it. |
| **A15** | §9, people who help run a club | "Seat" now means a paid sign-in only. |
| **A16** | §9, three new points after "Event sign-ups" | How long a camp sign-up, its payment record, and its instructors' records are kept. |
| **A17** | §9, "Unpaid payment pages" | The line says leaving a pay page deletes what you typed. A camp family signed up before paying, so the sign-up stays. |
| **A18** | §9, "The answers to the photo question" | A camp answer goes with the child's other camp answers. |
| **A19** | §11, asking a club to delete a paid sign-up | A paid camp keeps a child's name on the receipt; the events sentence does not cover that. |

### Data Terms, for clubs (B)

| | Where | Why |
|---|---|---|
| **B1** | §11, a new point after "Event sign-ups" | The same camp clocks, as a promise to the club. |
| **B2** | §11, documents about the people who help | As A15. |
| **B3** | §12, who reads the photo answers | As A11 and A13. |
| **B4** | §12, who reads the sign-up answers | Names the two camp exceptions. |
| **B5** | §12, two new paragraphs before "Which questions to ask…" | Who reads a camp sign-up, and what you let an instructor see. |
| **B6** | §12, its last sentences | A helper under 18. Ruled with A3. |

### Payments Terms, for clubs that take payments online (C)

| | Where | Why |
|---|---|---|
| **C1** | §2, who sells | Camps added to what a payer pays for. |
| **C2** | §4, spots held while a payer pays | A camp does not hold a spot because someone opened the pay page. |
| **C3** | §4, who pays the fee | The same choice covers camp fees. |
| **C11** | §4, GST/HST on a fee the payer pays | A camp fee works as an event's does; the sentence named events only. |
| **C12** | §6, a refund made in your own Stripe account | The same: camps are recorded the same way. |
| **C4** | §6, its first point | There is a second case where a refund is made for you: a cancelled camp. |
| **C5** | §6, a new point after "A payment for spots that are no longer held" | How a camp refund works. |
| **C6** | §7, a bank debit that fails | For a camp the amount is owed again; for an event it is not. |
| **C7** | §7, a new point after "An event payment taken back" | The same, for money taken back after it cleared. |
| **C8** | §9, what you may take payments for | Without this, camp fees are not on the list of what a club may charge online. |
| **C9** | §6, where the refund policy is written | The sentence names a screen that has moved. Already wrong on the live site. |
| **C10** | Ten places that say "Payouts card" or "set up payouts" | The screen is now called Online payments. Same meaning, current name. Already wrong on the live site. |

## The exact wording: Privacy Policy

### A1. §3, the two-step table row after "two-step sign-in"

Someone without two-step gets an emailed code for three steps. You agreed to this sentence on 2026-12-23; its last words now match how the clean-up runs.

After:

> The secret your authenticator app uses is held by our sign-in provider; we do not keep it. |

Add after it:

> | If you make someone an Admin or an owner, or step down as an owner, **without two-step sign-in**: a one-way (hashed) record that the code we emailed you was used | To make sure each code works only once. It is of no use after a few minutes, and is cleared the next time a code is sent or entered after that. |

### A2. §3, after "We keep records of changes made in an organization's space"

Two new paragraphs: what we keep when someone asks their club for access or field time, and what we keep about a camp instructor.

After:

> We do not use advertising trackers or third-party analytics tools.

Add after it:

> **Asking your club for something.** When you ask your club for access to a page, or for field time for a team, we keep who asked, what was asked for and when, until it is answered or cleared. The people at your club who can answer it see your name. We may keep the date of the ask a little longer, so the same ask isn't sent again right away.
>
> **If you are invited to instruct a camp.** A club can invite a person to be an instructor on its camp or clinic. We email the address the club gives us; the link works for 7 days, and the club can send it again. To accept, you sign in with an account at that address and tick that you are 18 or older. Accepting does not make you a member of the club. We keep that you accepted and when. While you are an instructor, we record each time you tick a child as here, each time you open a child's health answer (you, the time and the session, and the club's list of who opened that sign-up shows your name), and, as far as we can, each time you tap a child's name to show a guardian's phone number. The club can see these records. If the club removes you from the camp, your access to it ends at once; your own account, and any club of your own, are not touched.

### A3. §5, "About the people who help run a club", the person's details

A helper can be under 18. Ruled 2026-12-21 to ship with the same release.

Now:

> It holds the person's name and email address, the roles they have held and when,

Becomes:

> It holds the person's name and email address (for a person under 18, a parent's or guardian's address if the club enters one, and no address of their own), the roles they have held and when,

### A4. §5, the end of the same bullet

As A3.

After:

> It opens through a private link that lasts an hour, and each opening is recorded in the club's audit log.

Add after it:

> Some of these people may be under 18, for example a high school student who helps at a camp. A person under 18 is not given a FieldLogicHQ account and is never matched with anyone by email address. A club may enter a parent's or guardian's email address for them; FieldLogicHQ does not send anything to it.

### A5. §5, "About a club's own sign-up questions and documents"

Points to the camp rules.

Now:

> can read the answers and open the files (for a club's event, see About a club's events, below).

Becomes:

> can read the answers and open the files (for a club's event, camp or clinic, see About a club's events and About a club's camps and clinics, below).

### A6. §5, "About a club's events", its first words

The events bullet says we ask for no date of birth and that one letter of a last name is enough. Neither is true of a camp.

Now:

> - **About a club's events:** a club can give an event a page

Becomes:

> - **About a club's events** (camps and clinics work differently, and have their own points below)**:** a club can give an event a page

### A7. §5, two new points after "About a club's events"

What a camp sign-up holds and who reads it; and what an instructor and a helper see.

After:

> or moved or cancelled the event.

Add after it:

> - **About a club's camps and clinics:** a camp or clinic can have a page that anyone can open, like an event's. It shows the sessions, their dates and times, the ages they are for, the prices and how many spots are left. It never shows who has signed up, or who instructs or helps. A parent or guardian signs up without an account. A sign-up holds the guardian's name, email address and phone number; each child's full name and year of birth, which the club sees as an age; the sessions asked for, and what happened with each (waiting, accepted, offered a spot, declined, taken off or withdrawn); the answers to the club's own questions (a club may mark some as being about health) and any files attached; the yes or no to photos, if the club asks; the exact words the guardian ticked to say they are the child's parent or guardian, their version and when, with no internet (IP) address; and the documents agreed to, recorded as above. The club's staff can add a sign-up by hand for a family. When a camp has a price, a sign-up also holds the price of each session as it stood when the family signed up (or the new session's, if the child is moved), and its payments, in the same detail as a paid event's (above), with a receipt for each child. The club also keeps the name of each staff member who marked a payment received, refunded one, or answered a request to withdraw.
>
>   Everyone the club allows to open its Events can read the guardian's name, email address and phone number, each child's full name and age, the answers that are not about health, and the files attached to them. Answers and files marked as being about health open only for someone who can also open the club's registrations. Until the end of the camp's last day, the family can change its answers, files and the guardian's phone number on its sign-up page, unless the camp is cancelled. It cannot take the phone number away. We keep the new answer, not the old one, and a replaced or cleared file is deleted at once. The club sees the date an answer was changed, first given or cleared, and the date the phone number was changed; nobody is emailed about it.
> - **About a camp's instructors and helpers:** a club can put two kinds of people on a camp's sessions. An **instructor** is a person from the club's People list who is 18 or older. On their phone they see, for the children accepted into their own sessions and only from the day before a session's first day to the day after its last, each child's full name, age this year, whether the child has an answer about health that the club has marked for instructors and that says something other than "no", or that the family has changed or cleared, a "No photos" mark unless the family has said yes to photos (never which answer, or who gave it), the guardian's name and phone number, and any answer the club has marked "An instructor may see this answer". They tick each child as here each day. They never see a payment, an email address, a postal address, a file, a child who is waiting, declined or withdrawn, or another session. A **helper** is a name on a session, of any age, with no sign-in and no information about children; the club's staff and that session's instructors see the name, and nobody else does. A helper's name is never on a public page.

### A8. §5, two new paragraphs after "Paid event sign-ups"

Which emails a camp family gets, what the private link opens, and how an opened health answer is recorded.

After:

> for a request about a moved event that nobody has answered).

Add after it:

> **Camp and clinic sign-ups.** The guardian gets one email that says the sign-up arrived, with a reference and a private link (for a sign-up the club adds by hand, only if the club chooses to send it). Anyone with that link can open the sign-up, change its answers, take a child off, pay, and open each child's receipt, which names the child. The page shows children's first names only, and for a health question only that it was answered, never the answer. The link stops working 30 days after the camp, or when the sign-up is deleted if that is sooner. We email the guardian again when something happens to the sign-up: the club accepts, declines or takes off a child; a spot is offered, or an offer runs out; the club moves, cancels or puts back a session or the camp; or someone asks for the link again. We also email you if the club moves your child to another session or puts them on the waitlist. The club can choose not to send it, except when you will owe more, or when the move ends a full refund it promised you. If the club declines your whole sign-up, it can send one email for all of it, or none; your sign-up page shows each child's sessions either way. When a camp has a price, we also email about the money: an online payment received, clearing or returned; a bank payment taken back after it cleared; a refund or a credit note; the club's answer to a request to withdraw; and, when the club sends it, a reminder that a balance is still owed. Most of these follow a press by the family or the club; the rest are sent when an offer runs out, or when Stripe tells us something happened. **We put no child's name and no answer in any of these emails.** An answer to a request to withdraw can carry a short note typed by the club. The guardian's address is used only for that sign-up and is never added to the club's email lists. The notices the club's own staff get about camp money name the camp and the amount, never a child or a family.
>
> **When a child's health answer is opened at a camp.** A club may let a child's instructor read an answer it has marked as being about health. The sign-up form tells a family when an instructor may read an answer. The instructor's list shows only that the child has such an answer; the answer opens when the instructor taps it, only on the days described above, and **each opening is recorded before the answer is shown. If it cannot be recorded, the answer does not open.** When club staff who may read health answers open a camp sign-up that holds one, that is recorded the same way (once for each person in any half hour).

### A9. §5, "Emails a club sends through FieldLogicHQ", last sentence

The Website and announcements role can read every-family emails, as counts. The sentence left that reader out.

Now:

> someone who runs one program sees only the emails that reached that program's people, and an email to the board

Becomes:

> someone who runs one program sees only the emails that reached that program's people, someone the club gives Website and announcements can also read the club's every-family emails, as counts, and an email to the board

### A10. §5, the coach's Remind, two sentences

A parent who paused notifications now gets neither the note nor the email. The policy says they do.

Now:

> (a player the coach has already marked is not reminded).

Becomes:

> (a player the coach has already marked is not reminded), unless the parent has paused notifications.

Now:

> A parent who has unsubscribed from the club's emails still gets the in-app note.

Becomes:

> A parent who has unsubscribed from the club's emails still gets the in-app note; one who has paused notifications gets neither, and the coach is not told why.

### A11. §5, Photos, "A family's yes or no", three places

A camp asks for photos too, and staff who open Events can record a written No.

Now:

> Families answer on the house-league sign-up, on their own sign-up page afterwards,

Becomes:

> Families answer on the house-league sign-up, on a camp or clinic sign-up, on their own sign-up page afterwards,

After:

> that a parent or guardian gave the club in writing.

Add after it:

> For a camp or clinic, anyone the club allows to open its Events can record a written No for a child on a sign-up, and only an owner or admin can record a written Yes.

Now:

> Families are asked again each season.

Becomes:

> Families are asked again each season, and at each camp or clinic.

### A12. §5, Photos, a new point after it

A camp's No does not take a website photo down, because website photos are filed under teams. A family should not think it does.

After:

> and **a no takes the photo off the club's website at once**.

Add after it:

> - **A camp or clinic answer is for that camp only.** It tells the club and its instructors whether the family has said yes. Website photos are filed under teams, so a camp answer neither puts a photo on the website nor takes one down. To have a camp photo taken down, email the club.

### A13. §5, Photos, "Who sees the answers"

More people see a camp answer than a team one.

Now:

> see which players' families have said yes or no, for every team.

Becomes:

> see which players' families have said yes or no, for every team. A camp or clinic answer is different: everyone the club allows to open its Events sees each child's Yes, No or No answer, with the day and who gave or recorded it, and the camp's instructors see only a "No photos" mark unless the answer is Yes.

### A14. §6, "When a club takes payments online"

What Stripe gets for a camp. No child's name goes to it.

After:

> so Stripe can send the payer back to it; we send no one's name.

Add after it:

> For a camp or clinic, we send Stripe its name, the contact's email address and the sign-up's private link, never a child's name. Anyone who holds that link can open the sign-up, see and change its answers and phone number, and open its receipts, which name the child.

### A15. §9, people who help run a club

"Seat" now means a paid sign-in only.

Now:

> the person's record is first brought up to date from the club's seats.

Becomes:

> the person's record is first brought up to date from the roles people hold at the club.

### A16. §9, three new points after "Event sign-ups"

How long a camp sign-up, its payment record, and its instructors' records are kept.

After:

> A copy the club downloaded is its own. Copies in our routine database backups are gone within 7 days.

Add after it:

> - **Camp and clinic sign-ups** (§5). A sign-up is deleted 90 days after the camp's last day, or 30 days after a cancelled camp was cancelled, unless the club has put it back. A child the club declined is deleted 30 days after the decline. A child still on a waitlist, or whose offer ran out, is deleted 30 days after the camp's last day. A child's answers, files, document ticks and photo answer, and the dates of any answer the family cleared, are deleted at once when the child comes off every session at the family's request (once money has been received for the child, when the club says yes); the child's name and year of birth stay on the club's list until the days above. A session that has already started stays on the sign-up, with its answers, until the usual day. Answers given once for the whole sign-up stay while another child on it is still in. A sign-up still owed money back (a refund the club has to send, a refund on its way, money the club still has to refund, or a request to withdraw the club hasn't answered) is kept until it is settled, and then deleted. What is kept is the guardian's name and email address, and each child's name, year of birth and sessions, including a child the club declined. The guardian's phone number, the answers, files and ticks are still deleted on the usual day (for a declined child, the answers, files and ticks 30 days after the decline, and the phone number too when every child on the sign-up was declined). Copies in our routine database backups are gone within 7 days. The club's audit log keeps a line when someone at the club records a photo answer or declines a sign-up, with no child's name.
> - **Camp and clinic payments** (§5). When a camp sign-up was paid for, the club's payment record keeps, for as long as the organization exists, the name and email address of the person who paid, the amounts, each payment and refund (with the last four digits of the card or account and any reference the club's staff typed), the receipts and any credit notes, and the names of the staff members who marked, refunded or answered something on it. It also keeps each paying child's full name, as the family typed it, until January 1 of the seventh year after the camp's year (a camp in 2027: until January 1, 2034). Then the name comes off every receipt and credit note. A camp that money was paid for can't be deleted; the club cancels it instead. Once the sign-up is deleted, **Email me my link** sends a link to the receipts, to the address typed and only if a payment was recorded under it. It works for 30 days. A new link stops the one before it.
> - **A camp's instructors and helpers** (§5). The list of who opened a sign-up's health answers (their name as it was then, whether they opened as an instructor or as club staff, and when) and each tick that a child was here are deleted with the sign-up (for a declined child, 30 days after the decline), or on the usual day if the sign-up is kept because money is still owed back. The club's audit log keeps one line for each opening for as long as the organization exists: who opened it, when, which session and the sign-up's reference, never a child's name or an answer. A person's place on a camp (their name, their email address if they are an instructor, the sessions, and when an instructor accepted) stays until the club deletes the camp or the person; it is the club's record. When an account is closed, a name in these records stays as it was typed (see "Where a club's own record needs to show who did something", below).

### A17. §9, "Unpaid payment pages"

The line says leaving a pay page deletes what you typed. A camp family signed up before paying, so the sign-up stays.

After:

> The email address the page was opened with is deleted 90 days after the page was opened.

Add after it:

> A camp or clinic is different: the family signed up before paying, so leaving the payment page changes nothing on the sign-up.

### A18. §9, "The answers to the photo question"

A camp answer goes with the child's other camp answers.

Now:

> are kept with the sign-up, tryout sign-up or team place they belong to, and deleted with it or with the organization.

Becomes:

> are kept with the sign-up, tryout sign-up or team place they belong to, and deleted with it or with the organization. A camp or clinic answer is deleted with that child's other camp answers.

### A19. §11, asking a club to delete a paid sign-up

A paid camp keeps a child's name on the receipt; the events sentence does not cover that.

After:

> the last four digits of the card or account and the reference) stays with its accounts.

Add after it:

> A camp or clinic is different: the club can't delete a sign-up before the days in §9. You can take your child off on your sign-up page (or ask to, once you have paid), which deletes their answers as §9 says. If you paid, the club's payment record also keeps your child's name on the receipt, until the day in §9.

## The exact wording: Data Terms

### B1. §11, a new point after "Event sign-ups"

The same camp clocks, as a promise to the club.

After:

> changed, cancelled or gave back money on it. Download what you need before then.

Add after it:

> - **Camp and clinic sign-ups** are deleted 90 days after the camp's last day, or 30 days after you cancel the camp, unless you put it back. A child you declined is deleted 30 days after the decline, and a child still on a waitlist, or whose offer ran out, 30 days after the camp's last day. When a child comes off every session at the family's request (once you have received money for the child, when you say yes), that child's answers, files, ticks and photo answer are deleted at once; a session that has already started stays, with its answers, until the usual day. The list of who opened a sign-up's health answers is deleted with the sign-up. A sign-up still owed money back is kept until you settle it, without its phone number, answers, files and ticks, which go on the usual day. When a sign-up was paid for, you keep the payment record for as long as your organization exists: the name and email address of the person who paid, the amounts, each payment and refund, the receipts, any credit notes, and the names of your staff who marked, refunded or answered something on it. Each paying child's name comes off the receipts and credit notes on January 1 of the seventh year after the camp's year. A camp that money was paid for can't be deleted (you cancel it instead). Download what you need before then.

### B2. §11, documents about the people who help

As A15.

Now:

> the person's record is first brought up to date from your seats.

Becomes:

> the person's record is first brought up to date from the roles people hold at your organization.

### B3. §12, who reads the photo answers

As A11 and A13.

Now:

> are readable inside your organization only by its owners and admins and the people you allow to manage your news and photos.

Becomes:

> are readable inside your organization only by its owners and admins and the people you allow to manage your news and photos, except a camp or clinic's: everyone you allow to open your Events can read each child's answer on the sign-up, and the camp's instructors see a "No photos" mark unless the answer is Yes. Anyone who can open your Events can record a written No for a camp child; only an owner or admin can record a Yes. Record only what a parent or guardian gave you in writing, and keep the writing.

### B4. §12, who reads the sign-up answers

Names the two camp exceptions.

Now:

> except an event's sign-ups (below), and a family's file

Becomes:

> except an event's sign-ups, a camp or clinic's sign-ups and a camp's instructors (all below), and a family's file

### B5. §12, two new paragraphs before "Which questions to ask…"

Who reads a camp sign-up, and what you let an instructor see.

After:

> and a reference your staff type when they mark a payment received is kept as they typed it.

Add after it:

> **A camp or clinic's sign-ups** are readable by the people you allow to open your Events: the guardian's name, email address and phone number, each child's name and age, and the answers and files that are not about health. Health answers and files open only for those who can also open your registrations. A family can change its answers, files and phone number until the camp's last day ends, unless the camp is cancelled, and only for a child still in it. The earlier value is not kept, and the sign-up shows the date of the change. If your organization needs what a family said before, note it in your own records. No email we send about a camp sign-up names a child or holds an answer. Your books show camp money by the camp's name, never a family's or a child's.
>
> **A camp's instructors.** If you name someone an instructor on a camp, they can read, for the children accepted into their own sessions and only from the day before a session's first day to the day after its last, each child's name and age, the guardian's name and phone number, the answers you mark "An instructor may see this answer", and a "No photos" mark unless the family has said yes. A health answer you mark that way is shown to the instructor only when they tap it. We record each opening, who and when, in your audit log before the answer is shown, and it does not open if the record cannot be written. We record the same way each time your staff open a camp sign-up's health answers (once for each person in any half hour). An instructor never sees a payment, an email address, a postal address or a file. Only your people who can also open your registrations can name an instructor or give one more sessions. A helper you add to a session is a name only, of any age. Which people to name, whether to let an instructor read a health answer, and getting the consent the law requires from a family are your organization's decisions and responsibility (§2). The sign-up form tells a family when an instructor may read an answer.

### B6. §12, its last sentences

A helper under 18. Ruled with A3.

After:

> is your organization's responsibility (§2), and we do not check it.

Add after it:

> If you list someone under 18 among the people who help run your organization, get a parent's or guardian's consent where the law requires it.

## The exact wording: Payments Terms

### C1. §2, who sells

Camps added to what a payer pays for.

Now:

> for your registration, program, team fee, tournament entry, event ticket or sponsorship.

Becomes:

> for your registration, program, team fee, tournament entry, event ticket, camp or clinic fee (a deposit, then the balance, or all at once) or sponsorship.

### C2. §4, spots held while a payer pays

A camp does not hold a spot because someone opened the pay page.

After:

> If the debit fails, the spots are released.

Add after it:

> A camp or clinic works differently: a family pays once you have accepted their child, or to keep a spot you have offered, so the payment page holds no spot of its own. If a bank debit for a camp fails, the child keeps the spot and the amount is owed again.

### C3. §4, who pays the fee

The same choice covers camp fees.

Now:

> one of two settings for registrations, team fees, tournament entries and event tickets (sponsorships have their own setting, below):

Becomes:

> one of two settings for registrations, team fees, tournament entries, event tickets and camp and clinic fees (sponsorships have their own setting, below):

### C11. §4, GST/HST on a fee the payer pays

A camp fee works as an event's does; the sentence named events only.

Now:

> - **An event that charges GST/HST.** When the payer pays the processing fee on an event that charges GST/HST, the fee carries

Becomes:

> - **An event, camp or clinic that charges GST/HST.** When the payer pays the processing fee on an event, camp or clinic that charges GST/HST, the fee carries

### C12. §6, a refund made in your own Stripe account

The same: camps are recorded the same way.

Now:

> - **A refund made in your Stripe account for an event** is recorded on the sign-up

Becomes:

> - **A refund made in your Stripe account for an event, camp or clinic** is recorded on the sign-up

### C4. §6, its first point

There is a second case where a refund is made for you: a cancelled camp.

Now:

> We do not decide refunds or make them on your behalf, with one exception for event tickets (below).

Becomes:

> We do not decide refunds or make them on your behalf, with two exceptions (below): an event payment for spots that are no longer held, and camp or clinic fees when you cancel the camp or a session.

### C5. §6, a new point after "A payment for spots that are no longer held"

How a camp refund works.

After:

> Stripe's part and FieldLogicHQ's part both come out of your organization's balance.

Add after it:

> - **Refunding a camp or clinic fee.** Your organization decides each refund and how much goes back, when it takes a child off, gives part of the money back, or says yes to a family's request to withdraw.
>   - **When you cancel a session or the whole camp,** everything you still hold for it is refunded, the processing fee the family paid on it included. Money you had already kept for a child who left stays kept. Card and bank payments go back by themselves, including one that arrives after you cancelled. If Stripe can't send one, or a family paid you directly, you send the money yourself and mark it refunded.
>   - **When you move a paid child to a session that costs more and the family didn't ask for it,** you agree to give back everything they paid for it, the processing fee included, if they ask to withdraw before paying more and before the session starts. You can't say no to that request. The promise ends if the family later asks you to move the child.
>   - **If a payment arrives for a child who has already left a session, or we can't record it,** we do not refund it for you. We tell the people at your organization who can open Events and your owners, and you decide.
>   - While a card payment is disputed, or online payments are switched off, you can't refund it here. One that is owed because you cancelled waits. It goes out by itself once your organization wins the dispute or online payments are back on; if your organization loses the dispute, the payer already has the money back and no refund follows. A refund of a bank debit that is still clearing goes out once it clears. Neither part of the processing fee comes back to your organization on any of these refunds (§4).

### C6. §7, a bank debit that fails

For a camp the amount is owed again; for an event it is not.

Now:

> (for an event, the spots are released and nothing is owed)

Becomes:

> (for an event, the spots are released and nothing is owed; for a camp or clinic, the child keeps the spot and the family owes it again)

### C7. §7, a new point after "An event payment taken back"

The same, for money taken back after it cleared.

After:

> We take the money out of your books once, less anything already refunded.

Add after it:

> - **A camp or clinic payment taken back.** A child still in a session that is going ahead owes the amount again, and a refund that was waiting on that payment does not go out. Your organization decides whether to ask for the money again or take the child off. If your organization later wins the dispute, the payment goes back into your books, and a refund owed because you cancelled goes out by itself. Any other refund the loss stopped is not sent again by itself: your organization decides, on the sign-up.

### C8. §9, what you may take payments for

Without this, camp fees are not on the list of what a club may charge online.

Now:

> tournament entries, event tickets and sponsorships;

Becomes:

> tournament entries, event tickets, camp and clinic fees and sponsorships;

### C9. §6, where the refund policy is written

The sentence names a screen that has moved. Already wrong on the live site.

Now:

> Your owners write your refund policy in Settings (on a tournament plan, on the Payouts card), before online payments start, and payers can read it on the page where they pay, before they pay.

Becomes:

> Your owners write your refund policy before online payments start, and payers can read it on the page where they pay, before they pay.

### C10. Ten places that say "Payouts card" or "set up payouts"

The screen is now called Online payments. Same meaning, current name. Already wrong on the live site.

Now:

> payments terms" before setting up payouts.

Becomes:

> payments terms" before turning on online payments.

Now:

> The person who set up payouts signs in to it from the Payouts card,

Becomes:

> The person who turned on online payments signs in to it from your online payments settings,

Now:

> at the rates shown on your Payouts card and in "Before you set up payouts":

Becomes:

> at the rates shown in your online payments settings and in "Before you turn on online payments":

Now:

> On the Payouts card, your owners choose

Becomes:

> In your online payments settings, your owners choose

Now:

> the Payouts card has a second row,

Becomes:

> your online payments settings have a second row,

Now:

> The person who set up payouts signs in to Stripe to send the evidence.

Becomes:

> The person who turned on online payments signs in to Stripe to send the evidence.

Now:

> Your owners can disconnect payouts at any time from the Payouts card.

Becomes:

> Your owners can disconnect online payments at any time from your online payments settings.

Now:

> When a new version is published, your Payouts card asks your owners to agree to it.

Becomes:

> When a new version is published, your online payments settings ask your owners to agree to it.

Now:

> before setting up payouts again, reconnecting,

Becomes:

> before turning on online payments again, reconnecting,

Now:

> by ticking the box in "Before you set up payouts".

Becomes:

> by ticking the box in "Before you turn on online payments".

**"What changed", shown to an owner when they are asked to agree again:** *"You can now take camp and clinic fees online. Sections 4, 6 and 7 say how a camp payment works: what you still hold for a camp or session you cancel is refunded, a family you moved to a dearer session unasked can have everything back, and a payment for a child who has already left is yours to refund. The settings are now called Online payments."*

## Ruled (owner 2027-01-01, all as recommended)

1. **The wording:** all 37 pieces as written (A1 to A19, B1 to B6, C1 to C12).
2. **A notice email to account holders:** none. The change is minor under Terms §18: nothing new is done with an account holder's own information. Each connected club's owners are still asked to agree to the new Payments Terms, and emailed, automatically.
3. **A club has to agree to the new Payments Terms before it can charge for a banquet or other event:** yes, as now. One agreement covers events and camps, so the club is asked once. On 2026-12-16 no production club had connected; count again on release day.

## Conditions these sentences stand on

- Production holds migrations 666 to 672, 677, 678, 683 and 684 before the version is served. A16's "kept until it is settled" is true only with 677 and 678.
- **One clean run of the camp clean-up on production** before the version is served. It runs while camps are closed, so the run can come first.
- `PAYMENTS_TERMS_VERSION` moves to the new date in the same commit as the registry. `EVENT_TICKETS_TERMS_VERSION` moves with it (ruled yes).
- `FCM_SERVICE_ACCOUNT_JSON` is unset on production. If it is set, Firebase is a company missing from our list, and Data Terms §6's 30 days' notice applies.
- The count of connected clubs on production on release day (a count only).

## Left out on purpose

- **Not true yet:** the store app and Firebase, lists kept on a phone, a prospect's email from a meeting, a fresh opt-in.
- **True but not needed, and nothing served is false without them:** naming the tournament contact's address, a sponsor's receipt on the card page, development records by name, trophies beside posts, club website previews in the Terms.

## For a lawyer's eye (none holds the release)

- Whether the line on the sign-up form is enough consent for an instructor to read a child's health answer.
- A child's name kept on a receipt until the seventh year, when the child has no part in the payment.
- The full-refund promise after a club's own move (C5), as a term a club agrees to.
- A helper under 18 whose name is shown to instructors.
- Québec: the policy says the product is not offered there.
