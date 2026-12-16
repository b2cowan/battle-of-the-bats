# DRAFT — Privacy Policy: closing your own account (Close my account Stage 7)

| | |
|---|---|
| **Version** | 0.1 (the 2026-12-11 Privacy Policy with five additions; becomes a whole new frozen text) |
| **Status** | draft for the owner, 2026-12-15. Not reviewed by a lawyer. Nothing frozen, nothing registered. |
| **Effective date** | none yet. Same date as the Terms draft's version (`TERMS_OF_SERVICE_CLOSE_ACCOUNT.md`); the Privacy version in force can never be older than the Terms in force. |
| **Last reviewed** | 2026-12-15 (`/legal`, Close my account Stage 7; every claim opened in the code on `dev`, census in `CLOSE_MY_ACCOUNT_STAGE7_REVIEW.md`) |
| **Seller** | the owner, trading as FieldLogicHQ, Ontario (`docs/agents/accounting/ACCOUNTING_FACTS.md`) |

**Change log**
- 0.1 (2026-12-15): starts from `lib/legal-documents/privacy/2026-12-11.md` word for word (owner ruling 2026-12-15, plan §16 "Stage 7 asks" 1:
  a small version of its own that adds only the closing words; the store-app draft `PRIVACY_POLICY_STORE_APP.md` is reconciled with it
  afterwards, and its A6 bullet is replaced by this one). Five additions:
  **P-C1** §3 "Our emails to you", a paragraph "Emails about closing an account";
  **P-C2** §9 first bullet: the deletion happens 14 days later, except the records named below;
  **P-C3** §9 the 365-day bullet gains the one-person paid team exception;
  **P-C4** §9 a new subsection "Closing your account" (the anchor `#closing-your-account` comes from the heading itself);
  **P-C5** §11 the last rights bullet.

**How to read.** Everything not listed stays word for word.

> NOTE — **Minor under §13, no notice email.** No new use of information and no new kind of company: it describes the deletion and
> the records kept, which the product already does. Firebase (the phone app's alert service) is a new company and is NOT in this
> version (see the held sentence below), so the list of companies does not change. `oldestAccepted` stays 2026-11-22.

> NOTE — **HELD for the store-app version (not customer text here).** The phone app's alerts are not on production, so nothing may
> promise them yet. When the app version is served, add to the first bullet of "When an account is closed": "The app's alert address is
> removed with the sign-in, and we ask Google to delete the Firebase installation ID, which Google says it clears from its live and
> backup systems within 180 days." (Close already deletes the phone's alert rows and calls Firebase's delete; `lib/account-alert-addresses.ts`.)
> This is plan §9.3 and Part B2's item; the store-app draft's A6 bullet is replaced by the bullet above when that draft is reconciled.

> NOTE — **HELD until built (ruled 2026-12-15, ask 4b).** When a fresh opt-in to promotional email by someone on the do-not-email list
> clears their address stop, add to that bullet: "If you sign up again later and choose to get our promotional email, that choice
> removes the address from the list." Not true today (no clearing path, mig 652), so it is not in the text.

> NOTE — **Findings, in `CLOSE_MY_ACCOUNT_STAGE7_REVIEW.md`:** the sign-in service's identity row may still hold the address after the
> wipe (prove on dev before "no email address" ships: the policy says the address on the account is replaced, which holds either way);
> the close link says "1 hour" and the code allows up to about two; four record kinds have no clock (closure record, staff and
> security logs, acceptance record is "at least six years"); the sent-email log is trimmed only when a new email is logged.

> NOTE — A6's other placeholders: "[address of the request page]" is `/auth/close-account`; "[what happens to a club's only owner, and to
> money owed]" is the two last sentences of the intro and the "does not cancel what a club owes" bullet. The request page's "Read more
> in our Privacy Policy" link must point at `/legal/privacy#closing-your-account` (a one-line product change; owed, below).

---

## 1. About this policy

This policy explains how **FieldLogicHQ** (a business registered in Ontario, Canada — "we", "us") handles personal
information.

FieldLogicHQ is software that sports clubs, leagues, tournaments and coaches use to run their organizations. That means
we hold personal information in **two different roles**, and this policy keeps them apart:

| | **We decide** (we are responsible) | **The club decides** (we are its service provider) |
|---|---|---|
| **Whose information** | People who have a FieldLogicHQ account, buy a plan, contact us, or visit our website | Players, parents and guardians, registrants, members, sponsors and other businesses that a club, league, tournament or coach puts into FieldLogicHQ |
| **Who to ask about it** | Us | The organization that collected it — and us, if you can't reach them |
| **Covered in** | §3, §4 | §5 |

## 2. Our privacy contact

The **Privacy Officer, FieldLogicHQ** is responsible for this policy and for how we handle personal information.

- Email: **privacy@fieldlogichq.ca**

Questions, requests and complaints go here (see §11).

## 3. Information about account holders

**Who:** people who sign up to run an organization or a team, people a club invites (administrators, coaches, staff,
officials, treasurers, volunteers), and people who buy a plan. Everyone who holds an account confirms they are 18 or older
(§8).

| What we collect | Why |
|---|---|
| Name, email address and password | To create your account, sign you in and contact you about it. Your password is stored by our sign-in provider in a protected (hashed) form; we never see it. |
| Which version of our Terms of Service and this policy you accepted (and, for an owner who sets up online payments for a club, which version of our Payments Terms you agreed to for it), the exact words you ticked, the email address you used, when, and where (for example at sign-up or at checkout) | To show what you agreed to. We keep it for at least six years after your account closes (§9). We don't record your internet (IP) address for this. |
| The organizations and teams you belong to, your role and title | To show you the right screens and let the club control who sees what. |
| For the account owner who buys a plan, or who turns on online payments for a club: the billing address, and (when a card is used) the card's brand, last four digits and country | To bill you for your plan, to work out the sales tax that applies to your plan and, where it applies, to the fee FieldLogicHQ takes from a club's online payments, and to show you which card is on file. Your full card number goes to Stripe, never to us. |
| **For each sale, our tax record of it:** the name on the invoice, the full billing address it was taxed on (including the postal code — **for a coach buying as a person, that is usually a home address**), the card's country, the country of a club's payout account, and, where a buyer declares where they are, which version of that declaration they gave and when | The tax law requires us to keep evidence of where each sale was taxed. It is kept apart from your account, so closing the account does not remove it (§9). Our staff can see it to answer tax questions, and can add a note to a sale that needs a second look. |
| Purchase, plan and invoice history | To run your subscription and keep the business and tax records the law requires. |
| If you use **two-step sign-in**: your backup codes, kept only in a one-way (hashed) form, with when each was used and which sign-in it let in; a short-lived record of codes recently accepted; and the time your account turned two-step on | To check your codes, keep a sign-in that used a backup code working, and show you your own settings. The secret your authenticator app uses is held by our sign-in provider; we do not keep it. |
| If an organization **requires** two-step sign-in for your role: the time your set-up period started in that organization, and the dates we last emailed you about it | To give you your set-up time, and to send each email only once. |
| If you ask us to **reset your two-step sign-in**: the request — which of our staff made it, how you asked, a note of why, when each step happened (you confirming, the reset running, being held or cancelled) — and a one-way (hashed) form of the confirmation link | To confirm it is you, to carry out the reset, and to keep a record in case it is questioned later. |
| Settings you choose (for example light or dark display, reminders you have dismissed) | To remember your preferences. |
| Work you save for later (for example, a bank check you haven't finished): what you typed and which lines you marked, kept for you alone; someone else who can do the same work sees only your name (or email), the date it's for and the day you last changed it | So you can leave and come back to it. |
| What you send us — support emails, feedback you submit in the product, a request to delete your organization | To answer you and improve FieldLogicHQ. Feedback submitted in the product is stored with your name, email address, role and organization, the page you were on, your internet (IP) address and your browser type, so we can find and fix the problem. Email addresses you type into the message itself are removed. |

**Your use of the product.** We keep records of changes made in an organization's space (for example, who changed a
team's seasons or coaches, or a member's role) so clubs can see what happened and we can support them. We do not use advertising trackers or
third-party analytics tools.

**Our emails to you.** We send account holders emails about their account, their organization and their plan — for
example sign-in links, invitations, renewal and payment notices, notices when two-step sign-in is turned on or off, or your password is
changed, and, where an organization requires two-step sign-in for your role, an email when your set-up time
starts and a reminder three days before it ends. These are part of the service. If an organization has more than one owner,
each owner receives the emails about its plan — including, when a plan is bought or moved up, the name or email address of
the owner who did it. We only send promotional emails (news about features or offers) in line with Canada's anti-spam
law, and every one has an unsubscribe link.

**Emails about closing an account.** Closing an account (§9, "Closing your account") has its own emails, and they are part of
the service. If someone types your address on our close-your-account page and an account uses it, we email you a link that
works once, for about an hour; nothing closes unless you use it. When an account is closed we email its address to say so,
with a link that undoes it for 14 days, and 14 days later we email once more, if we can, to say we are deleting the sign-in.
When a closing changes a team's plan or owner, the team's other owners, and the coach who becomes its owner, get a short
email that names the person who closed their account.

## 4. Information about website visitors and the public

- **Cookies.** We use only the cookies needed to run FieldLogicHQ: keeping you signed in, remembering a choice such as
  which division you were looking at, and noting for a day that you opened a document you are asked to agree to.
  **We do not use advertising or tracking cookies**, and we do not use third-party analytics on our own pages (see "Instagram posts a club shows" below for the one thing you choose to load). Your browser's own storage
  also holds a few preferences on your device (for example, teams you choose to follow on a tournament site, or, in a
  browser where you open a club's admin, a note that its visits to that club's public pages are not counted); they stay
  on your device.
- **Tournament score alerts.** If you turn on alerts on a public tournament site, your browser gives us a notification
  address so we can send them. We don't ask for your name or email. You can turn alerts off at any time in your browser.
- **Early-access and contact forms.** If you fill in a form on our website, we keep what you entered and your browser type,
  to reply to you.
- **Error reports.** If a page fails, we record technical details to fix it, which can include the page's web address,
  your browser type, your internet (IP) address and, if you are signed in, your account and its email address. These
  reports are deleted automatically after 30 days; a short entry for each kind of error is kept longer (§9).
- **Server logs.** Like any website, our hosting keeps technical logs that can include internet (IP) addresses, for
  security and to keep the service running. They are deleted after 90 days.
- **Sponsor counts.** When a club's page that shows a sponsor is opened, when the club's sponsors come into view on it,
  or when a sponsor's link is clicked, we add one to a daily count for that sponsor, that page and that kind. The count
  holds no name, internet address, device or cookie and is not tied to a person; we use it only to show the club its own
  totals. The request itself is still recorded like any other: server logs can include an internet
  address for 90 days, and an error report, if the count fails, for 30 days (above).
- **Instagram posts a club shows.** A club can show one of its own Instagram posts on a news post. Nothing is loaded from
  Instagram until you press "Show this Instagram post". When you do, Instagram's own code runs in your browser: Instagram
  can see that you opened the page, can set its own cookies, and handles that under its own policy. We do not receive
  anything from it, we do not count it, and we do not store the post. Instagram is not one of the companies that handle
  information for us. A club's administrator who is adding the post can press "Check how it looks", which loads it the
  same way. To ask for an Instagram post a club shows to be taken down, email the club. The club can take it off its news post or off
  Instagram. If you write to us instead, we pass it to the club, and if the club has not acted within **10 days**, our staff
  stop the club's news post from showing it. The news post may still link to it on Instagram, and we cannot take anything
  off Instagram itself.

## 5. Information that clubs put into FieldLogicHQ

Clubs, leagues, tournaments and coaches use FieldLogicHQ to manage their members and sponsors. **They decide what to collect** —
through their registration and tryout forms, rosters and records — and they are responsible for it under privacy law. **We
process it for them, as their service provider**, and only to provide FieldLogicHQ to them.

**What a club may keep in FieldLogicHQ**, depending on the features it uses:
- **About players, many of whom are children:** name, date of birth, team and roster details, jersey size and position,
  medical notes and health confirmations, emergency contacts, tryout results and evaluations, attendance, development
  notes, awards, documents the club asks for (for example signed waivers, medical consent forms and codes of conduct),
  photos of a team that its coaches send to the club, a parent's or guardian's yes or no to photos (see Photos below),
  and whether a head coach has left the player out of share pictures.
- **About parents and guardians:** name, email addresses, phone number, relationship to the player, registration and
  consent records, payments and amounts owed, and messages.
- **About registrants:** what the registration or tryout form asks for, and a record of the consents given, including
  when. For a tryout registration, that record also includes the internet (IP) address the consent was given from.
- **About a club's own sign-up questions and documents:** the answers a family gives to a club's own sign-up questions
  (a club may mark some of them as being about a child's health), the files a family attaches (for example a doctor's
  note), and, for each document a parent ticks to agree to, the exact words ticked, which version of the document it was,
  who ticked it and when. We do not record an internet (IP) address for these ticks. The club's staff who can open its
  registrations can read the answers and open the files (for a club's event, see About a club's events, below). A family's
  file opens only through a private link that lasts an hour, and each opening is recorded in the club's audit log.
- **About a club's events:** a club can give an event a page that anyone can open, showing its name, day, place, the
  club's own description and, when it takes sign-ups, how many spots are left. Search engines may list the page while the
  event is coming up. People can sign up without an account. A sign-up holds each person's first and last name (for a
  child, the first letter of the last name is enough) and whether they are an adult or a child (we ask for no date of birth),
  one contact's name and email address, and the answers to the club's own questions for the event (a club may mark some
  as being about health). The page never shows who is coming. When an event has a price, a sign-up also holds how many
  adults and children were paid for and at what price, and its payment: the amount and its tax, how and when it was paid
  (for a card or bank payment, the last four digits of the card or account and a card's brand), any reference the club's
  staff typed when they marked a payment received, each refund and how it was made, the receipt with each later version
  of it, and any credit note. A family's request to withdraw records which people it named and when, and the club's
  answer; the club also keeps the name of each staff member who marked a payment received, answered a request, refunded
  a sign-up or moved the event.
- **About sponsors and other businesses, including a person or family who sponsors a club:** the name to be shown, a
  contact's name, email address and phone number, invoice address, website, logo, the answers to the club's sponsorship
  questions and any files attached, a record of each document agreed to (the exact words, the version, who and when,
  with no internet (IP) address), and each sponsorship: what was offered, its price and tax, who at the club offered or
  withdrew it, its invoice, payments and refunds (with the reason the club gives for a refund), and, for a card payment,
  the card's brand and last four digits, Stripe's reference numbers (and, for a refund the club makes in its own Stripe
  account, when it was made and Stripe's reason code) and any dispute. For a sponsor shown on the club's website, daily
  counts of page opens, of its coming into view and of clicks on its link (§4), which say nothing about who did any of it.

**One record for each child, across seasons.** A club keeps one record for each child, which carries from season to
season. The child's current medical note and emergency contact sit on that record; each season's roster also keeps what it
held at the time. Two records become one only because of a fact (the club moved the team into a new season, or accepted the
child from a tryout) or because someone at the club said yes — a head coach, or club staff who can see the club's families.
FieldLogicHQ may **suggest** that two records look like the same child, from the name, date of birth and a parent's email
address; it never joins them on its own, and **never across two clubs** — our system refuses it. A child's record stays
even when the child is on no team. **A club can't delete a child's record itself today**: a request to delete one comes to
us (§11).

**Other people's email addresses.** A parent can type another person's email address on a sign-up — for example the
other parent's — and that person has not given it to us or to the club themselves. Every email we send to that address
about the sign-up carries a **Stop these emails** link at the bottom (a club's group emails to families carry their own
unsubscribe link instead), and the first email says who added them. The link opens a page with one button and needs no sign-in.
Pressing it takes the address off every sign-up that club has, for every season, and the club can no longer add it again.
To keep it stopped we keep that address on a short list for that club for as long as the club's account exists. Nobody is
emailed about the stop; the club's registrar can see that the address was stopped and when. Receipts and refunds go to the
person who paid, not to the second address.

**Friends a parent names on a house-league sign-up.** When a club turns it on, a house-league sign-up can ask which other
children a child would like to play with. The parent types the friend's first and last name (one of them is enough),
may add that child's parent's name, or enters the friend's **friend code** — a short code every sign-up is given, so one
family can name another's child without typing the name. The family of the child who is named did not give us that name:
the parent who signed up did, and the form asks them to name only a child whose family is happy for them to. Only the club's
staff who work on sign-ups and teams — the people the club has allowed to open its Registrations — see these names. They
check which sign-up each name means, and they may keep a short note when they cannot honour a request. The team draft then
puts friends on the same team (up to three children together), and the club can also use a request to keep two children on
different teams. **We use these names only to decide which team a child plays on.** A request is not emailed to the family
that is named, is not shown on a public page, and is not in the club's family or people lists; the one place the names are
written out is the Friend requests list the club can download.

**Event sign-ups.** The contact gets one email that says they're signed up. It names no one and holds none of the answers: it gives
the event, its day, time and place, a reference and a private link to the sign-up. Anyone with that link can open the sign-up, change the answers, take a person off, or end the whole
sign-up ("Can't come anymore"). The page shows first names only, and for a health question it shows only that it was
answered, never the answer. The link stops working 30 days after the event. Inside the club, everyone the club allows
to open its Events can read the names, the contact's name and email address and the answers, and download them.
Answers marked as being about health open only for someone who can also open the club's registrations, and each
download of them is recorded in the club's audit log. The contact's address is used only for that sign-up and is never
added to the club's email lists. For an event with no price, we email the contact again only when someone presses a button about
the sign-up: the club's **Send the link again** (the same link), or its **cancelling the event or putting it back** (one
email each time, naming no one coming, with no message typed by the club, and none once the event has passed); or the
contact's own **Email me my link** (the link to each sign-up under the address typed, sent only to that address, or a
note that the links have stopped; the same answer shows on screen whether or not that address has a sign-up). An event
with a price has more emails, below.

**Paid event sign-ups.** When an event has a price, the contact (the person who paid) also gets the emails about the
payment. Some follow a press: the family's **Hold my spots** (spots held for paying the club directly), or the club's
**Mark refunded** (an email only when it carries a credit note), **Email the receipt to the family**, cancelling the
event or putting it back, moving it (what changed, and how to withdraw), taking the sign-up off the list, answering a
request to withdraw, or **Send the link again**. The others are sent when Stripe or our clean-up tells us something
happened: a copy of what was paid, a bank debit clearing, going through, failing or being taken back after it cleared,
held spots released because they were not paid for, and each refund (including one the club makes in its own Stripe
account, a refund that did not reach the card or account, and the one we make for a payment that arrived too late,
which goes to the address typed on Stripe's page when there is one). When the sign-up charged GST/HST, a refund comes
with a credit note, except the refund we make for a late payment (it has none) and one that did not reach the card or
account (its note follows once the club marks it refunded). These emails can name the person who paid, never anyone
else coming, and hold none of the answers; they can carry the club's own refund policy and payment instructions. The
last four digits of the card or bank account appear only in the copy of what was paid. The private link also opens the
sign-up's receipt, which names the person who paid and shows the counts, amounts and tax. While a family is on the
payment page, the club's staff who open Events see that sign-up in the list, marked as paying, with the names typed and
the amount, but not its answers or email address. A family's request to withdraw shows on that list, and the club's
staff who open Events and its owners are told in their Needs attention, naming only the contact (and once more, seven days later, for a request about
a moved event that nobody has answered).

**A club's events on team schedules.** A club can list an event on its teams' schedules. An event the club shows only to
its staff is then seen by those teams' staff and appears in their calendar feed addresses. An event the club shows to
everyone also appears on those teams' families' schedules and calendar feed addresses, and, for a house-league season,
on that season's public schedule. None of them shows who has signed up.

**Emails a club sends through FieldLogicHQ.** When a club emails its families, its coaches or its board through
FieldLogicHQ, we keep a record of the email in the club's account: who sent it, when, which group it went to, its subject and
message, and how many people it reached. For an email to coaches or to the board the record also keeps the name and role (or
team) of each person it went to, as they were when it was sent; for an email to families it keeps the last name of each
family it was sent to and whether it reached them or they had opted out. The record does not keep the addresses an email was sent to (our email provider holds
addresses to deliver the email: §6); the message is kept as the sender wrote it. Only the club's people the club has allowed to use Communications can read it, and what
each can read depends on their role: someone who runs one program sees only the emails that reached that program's people,
and an email to the board can be read only by the person who sent it, the people it went to, and the club's owner and admins.

**Sponsorship offers.** When a club emails a business a sponsorship offer through FieldLogicHQ, we keep a record of the
offer in the club's account: the business's name and email address; the reason the club chose for why it may email them
(they paid the club in the last two years, asked about sponsoring in the last six months, gave the club the address, or
published it for business use); the date that reason rests on (when a club offers again to a past sponsor, the date of
its last payment); who at the club sent it; and when. When a business unsubscribes, or the club marks it "Do not offer
again", we keep the address, the date and how it happened. The club can't remove that.

**A sponsor's page.** A club gives a business a private link to its sponsorship page; no account is needed. What the
business enters there goes to the club's record of that business. Anyone who has the link can see the details entered
there and the sponsorship's invoice and payments, and can change the details while the page's form is open. The link
keeps working after the sponsorship is paid; the club can replace it at any time.

**Two-step sign-in, and what your club sees.** A club's owners and admins (no other role) can see, for each person in the
club, whether two-step sign-in is on and when it was set up. Where the club requires it for a role, they also see how many
days that person has left to set it up, or that the time has passed. The club's Overview shows its owners and admins a short
list of the people who still need to set it up (up to three names, with their role and the earliest date), and the members
list the club can download carries the same column. **The club never sees your codes, your authenticator app or your
devices.** If an owner or admin resets your two-step sign-in, it is only when your account is used for that club alone; if
your account reaches anywhere else, the club is told only that FieldLogicHQ support must do it, with no reason given.

**Parents saying whether a player is coming.** When a team's coach turns it on, a parent who has joined the team in the app can
say In, Late, Maybe or Out for each upcoming game or practice the coach has chosen, and may add one short note (up to 200 characters).
That answer **is the player's attendance for that event**: there is one answer per player and event, kept in the team's attendance
record, and the latest change wins, whether a parent or a coach who takes attendance made it. Parents can change it only until the
event starts. We store the answer, who set it (a parent's account, or "coach") and when, the answer before it if it changed, and the
parent's note. The coaches of that team who take attendance see the answer, who set it and when, the note and the parent's first
name; the coach's own private note about a player is never shown to a family. A parent sees, for their own child only, who set the
answer and when, including a coach's change ("Coach, today"), and never another child's answer. The child's other connected parent
sees the answer, the first name and the day, and that a note was left, but not what it says. Other families never see it, and other
staff of the team (those who open the lineup or the practice plan, but do not take attendance) see the answer and whether a family or a coach set it, never a parent's name or note. We do not send a parent a message when a coach changes an answer. A coach can also press
**Remind**. That sends an in-app note, and an email to the account's own address, to each connected parent of a player who has no
answer yet (a player the coach has already marked is not reminded). The email says an event is coming and the coach asked whether the player is coming; it has
no answer link, never goes to an address that has not joined, and has the club's unsubscribe link. A parent who has unsubscribed
from the club's emails still gets the in-app note. We ask parents not to put health details in a note.

**Photos.** When a club uses it, the coaches and staff of a team can send the club photos of their own team, and the club
can add its own. Whoever sends or adds a photo confirms that they took it or may send it. For a photo filed under a team,
they also confirm that the players in it are from that team and that anyone else is in the background, not the subject. For
a photo filed under no team, they confirm that nobody in it can be recognized. When a photo arrives we save it again as one
picture sized for the web, **without the location it was taken, the details of the phone
or camera, or the file's own name**, and we keep no other copy. **A photo is private until the club chooses it** for its
own website (for example a team's page, or the banner on its home page); sending a photo publishes nothing.

- **A family's yes or no.** A photo that shows players can be on the club's website only while the parent or guardian of
  every player the club says is in it has said **yes** to photos for that team and season. Families answer on the
  house-league sign-up, on their own sign-up page afterwards, or on a rep tryout form, where the answer counts only if the
  player is accepted onto that team. A club's owners and admins can also record an answer, a change, or a written request
  not to show photos for a player on one of its rep teams or counted in one of its photos, that a parent or guardian gave the
  club in writing. **A blank answer counts as no.** Families are asked again each season. A family can
  change its answer at any time, and **a no takes the photo off the club's website at once**.
- **What we keep of each answer:** the yes or no, the exact sentence the family was shown, or, for an answer the club
  records from a family's writing, the sentence the club confirmed, and its version, when it was given, and who recorded
  it: the family, or the person at the club who recorded it. For an answer given in writing we also keep the parent's or
  guardian's name and, if they gave one, email address and the date they gave it. A change is kept as a new answer;
  the earlier ones stay in the record.
- **Who sees the answers.** The club's owners and admins, and the people the club allows to manage its news and photos, see
  which players' families have said yes or no, for every team. **Coaching a team never shows a coach a family's
  answer** (only a coach the club also allows to manage its news and photos sees them), and a tryout's coaches and
  evaluators never see the answer given on the tryout form while the team is being picked. When a photo cannot show, the
  coach who sent it sees only that the club is holding it, never why.
- **Who is in a photo.** The club says who is in each photo: every player on the team counts until someone at the club
  says a player is not in it, and we keep who said so and when. Adults are in the background unless they chose to be shown.
  A photo the club files under no team is one in which nobody can be recognized (a field, the clubhouse, a crowd from
  behind); the club confirms that when it adds one, and only a photo like that can be the banner on its home page.
- **What a photo never carries.** FieldLogicHQ never adds a player's name to a photo, to its description or to its file
  name. A photo is never used in a share image or link preview, a poster, a sponsor's page,
  an email, a notification, a download or a calendar, and search engines are asked not to list it. We do not use face
  recognition, and **photos and their captions are never given to an AI service**.
- **What a club writes beside a photo.** A club's own words on its website, such as a news post, are the club's own. We
  ask clubs not to name a player in a post. When a post names someone on the club's roster, with photos or without, we warn
  the club and ask it to confirm before the post goes up, and what it confirms is its own choice. That check compares the
  words with the names on the club's rosters, so it can miss a nickname or a first name on its own. A name on the open web,
  with a photo or without one, can't be taken back.
- **The club's own social media.** A club may also post its photos on its own social media pages. Those posts are the
  club's: we don't control them. To have one removed, ask the club. Once a photo is public, copies other people save can't
  be taken back.
- **Taking a photo down.** A club shows a photo only if it shows an email address for families, and that address is under
  every team photo. A team's coaches can take a photo off the website, and the club decides what happens to it next. To ask
  for a photo of your child to be taken down, email the club, or change your answer. If you write to us instead, we pass it
  to the club, and if the club has not acted within **10 days**, our staff take the photo off the club's website.

**What we do with it:** store it, keep it secure, display it to the people the club authorizes, send the emails the club
asks us to send, and help the club when it asks for support. **We do not sell it, we do not use it for advertising, and
we do not use it for our own purposes.** Our Data Terms for organizations make these commitments to each club as part of
our Terms of Service.

**What we don't do:** FieldLogicHQ does not itself put a player's name, date of birth or roster on any public page: our
own pages and the posts we write for a club carry none. Two things differ. A photo the club chooses for its website can
show its players, only under the rules in Photos above. And a club's own words are the club's: it chooses what to write on
its pages, such as a news post, and we warn it, as Photos above says, when a post names a player on its roster. A club can publish its schedules, standings, team names, its teams' results and championships, the names of coaches who choose to show theirs, its
sponsors' names, logos and websites, its events, and those photos. A logo that has been on a club's pages can still be opened by someone who has its web address after
it comes off those pages. A coach can also make a picture of one award, showing the team, the season, the award, what it was
for, the day, the team's or the club's logo and the player's first name and number, never a surname, a date of birth or a
photo, and, only if the coach chooses, a note the coach writes. The coach makes it on their own device and sends it
themselves: we keep no copy, make no web address for it, and send nothing. What a coach sends, and where it is posted, is the
club's choice, not ours. The same rule holds for the picture of a team's season that a coach can make (Season Wrapped) and for
the keepsake card a family can make of its own child: each shows a first name and number, never a surname or a photo, is made
on the device of the person who sends it, and is not stored or sent by us. A player a head coach has left out of share
pictures is left off the Season Wrapped picture and off award pictures; the family's own keepsake card is the family's choice.

**Who can see it.** The club controls which of its people can see which records. A small number of FieldLogicHQ support
staff can view a club's records when it is needed to support the club, investigate a problem or a payment dispute, or
keep the platform safe. Our staff can also see which clubs and Coaches Portals have a plan coming up for renewal or a bill
unpaid, to run billing. Every change our staff make is permanently recorded, every club, person, sent email, feedback
or early-access lead record they open in our own tools is recorded, and every download of a billing list is recorded. We have no way to sign in as a customer.

**If you are a parent, guardian, member or sponsor** and have a question about information a club holds about you or
your child — including asking to see, correct or delete it — **please contact the club first.** It decides what is collected and kept.
If you can't reach the club, contact us (§2) and we will pass your request on and help.

## 6. Who we share personal information with

We share personal information only with the companies that run parts of FieldLogicHQ for us, and only what each one
needs. We do not sell personal information, and we do not share it with advertisers.

| Company | What it does for us | What it receives | Where it processes data |
|---|---|---|---|
| **Supabase** | Database, sign-in and file storage | Everything stored in FieldLogicHQ | United States (Ohio) |
| **Amazon Web Services (AWS)** | Hosts the website; holds our own business records (expenses and receipts, tax returns) | Everything that passes through the website. Our business records hold no customer's name or address | United States (Ohio) |
| **Resend** | Sends our emails, and the emails clubs send through FieldLogicHQ | Recipient's name and email address, and the message | United States |
| **ImprovMX** | Forwards email sent to our own addresses to our inbox | Messages people send us, which can include contact details | France (held only until delivered) and the United States |
| **Stripe** | Card payments for our plans; and, when a club takes payments online, the club's own payment account, from which Stripe also takes FieldLogicHQ's fee | For our plans and invoices: the owner's email, the billing name and address, the card, and a reference to the account that made the purchase. For club payments: the payer's email, card and what is being paid for, and, for a family's payment, the player names on the payment | Canada, the United States and other countries |
| **Google** (a Gmail account) | Our business email inbox — the addresses on this page arrive there, forwarded by ImprovMX | Messages people send us, which can include contact details | The United States and other countries |
| **Your browser's push service** (for example Google, Apple or Mozilla) | Delivers notifications you turn on | A notification address, and the alert, encrypted so that only your device can read it | Varies |

The full list, with each company's own security pages and how we tell organizations about a new one, is at
[fieldlogichq.ca/legal/subprocessors](/legal/subprocessors).

**How we hold them to it.** Supabase, AWS, Resend and Stripe each protect the personal information they handle for us under
their standard data-processing terms, which form part of our agreement with each of them. ImprovMX handles it under its
data-processing agreement. Our Gmail inbox is a free account,
which those business terms don't cover — so we keep what arrives there to what people send us.

**Professional advisers.** We may share our business records with professional advisers, such as an accountant, who must
keep them confidential. Those records name the club that bought each plan and the province it was taxed in; a coach who
bought as a person appears only as "Coach".

**When a club takes payments online,** the payment is between the payer (a family, or a business that sponsors the club)
and the club: the club is the merchant, and the payment is processed in the **club's own Stripe account**. Stripe handles
that information under its own terms with the club. For a paid club event, we send Stripe the event's name, the number of
adults and children, the contact's email address, and the sign-up's private link, so Stripe can send the payer back to
it; we send no one's name. The payer types their own name and card or bank details on Stripe's page, and Stripe keeps
its own record of it.

**Other reasons we may disclose information:** if the law requires it (for example a court order); to protect someone's
safety; or as part of selling or transferring FieldLogicHQ's business, in which case the buyer must continue to protect it
as this policy says, and we will tell account holders.

## 7. Information stored outside Canada

FieldLogicHQ is run from Ontario, but **the companies in §6 store and process personal information outside Canada,
mainly in the United States.** Email sent to our own addresses passes through France on its way to our inbox. While it is there, it is protected by our agreements with them, but it is also subject to
the laws of that country, and **the courts, law enforcement and national-security authorities there may be able to
obtain it** under those laws.

## 8. Children

FieldLogicHQ is not designed for children to use on their own. Everyone who holds a FieldLogicHQ account confirms they are
18 or older, or the age of majority where they live, and we do not knowingly let a child create an account. Children's
information comes into FieldLogicHQ **through a club** (§5), which is responsible for getting the consent of a parent or
guardian where the law requires it — generally for any child under 13.

We treat children's information, and health information about anyone, as **sensitive**: it is never shown on public pages by
FieldLogicHQ, except a photo a club chooses for its website under the rules in §5 (Photos) and what a club writes itself
(§5, "What we don't do"), uploaded documents open only through short-lived private links, and our error reports remove email addresses, and details
labelled as a date of birth or a phone number, from the technical details they capture (a report can still name the
signed-in account it happened to, §4).

## 9. How long we keep information

- **Your account** is kept while it is open. When it is closed, we delete your sign-in and contact details 14 days later,
  except the records named under "Closing your account" below and the other records in this section.
- **When a paid plan ends,** the organization's information is kept so the club can come back: **90 days** for an
  organization and **365 days** for a Premium Coaches Portal. We will try to email a warning before that period ends. After
  that, it **may be permanently deleted**. One exception: a paid team that only one person coached is deleted when that person's
  account is deleted after they close it, not after 365 days (see "Closing your account" below).
- **Billing, tax and invoice records** are kept for at least as long as Canadian tax law requires — generally **six years**
  after the end of the tax year they relate to. They include, for each sale, the name, billing address and card country it
  was taxed on. Closing your account, deleting an organization, or asking us to delete your information does not remove
  these records before that period ends.
- **The record of which version of our Terms of Service you accepted, and of which version of our Payments Terms an owner
  agreed to for a club** (§3), is kept for **at least six years** after your
  account closes, so we can show what was agreed if a question about it comes up later. It keeps the email address you used at the
  time; closing your account does not remove it before that period ends.
- **Information a club keeps** stays while its organization exists; the club decides how long to keep its members'
  information. A club can remove a player from a team, but a child's record (§5) is kept until we delete it at the club's
  or a parent's request, or the organization is deleted. **When an organization is deleted, its information and the files
  uploaded to it are deleted with it**, except our own tax records (above), the record of the Payments Terms its owners agreed to (above), and our record that
  the deletion happened (the
  organization's name and web address, who deleted it, when and why). Copies in our routine database backups are gone within
  7 days.
- **A request to delete an organization.** If you ask us to delete an organization, we keep your request (the email address
  you used, the reason you gave if any, when you asked, and when and how we answered) with the organization. After the
  organization is deleted we keep it as part of our record that the deletion happened. Closing your account does not remove it.
- **Work you save for later** (§3) is kept until the end of the 30th day after your last change, then deleted automatically,
  and sooner when you finish it, start over, or lose access to that work.
- **Invitations nobody accepts.** A club's invitation to join its organization stays open for 30 days from the day it
  was last sent (the club can send it again, which starts the 30 days again). After that it has run out: it can no longer be
  accepted, and the club sees it marked as run out. Thirty days after that, we remove it. If the invitation created a
  FieldLogicHQ account for the person, and nobody has ever confirmed that account or signed in to it, and it is used for
  nothing else (another club, a team, a family link), we delete that account too; any other account is kept. We do not
  email the person when this happens. The club's record of changes (§3) keeps one line saying the invitation was removed,
  with the email address it was sent to, for as long as the organization exists; the line a club's own Cancel writes is
  the same.
- **Two-step sign-in records** (§3) are kept while your account exists, or, for your set-up time in an organization, while
  that organization exists; they are deleted with the account or the organization. Your backup codes are removed when you
  turn two-step off or replace your phone; the record of codes recently accepted is cleared the next time you enter a code.
  A **support reset request** and the note of why are kept with your account or your organization, with no separate time
  limit.
- **Friend requests** (§5) are deleted when the club marks the season finished. If a club never does, they are deleted
  automatically 60 days after the season's last day, and the friend code on each sign-up is cleared at the same time. A
  copy of the Friend requests list that a club downloaded is the club's own, and copies in our routine database backups are gone within
  7 days. To have a friend request removed, ask the club: its registrar can delete a request at any time.
- **Sign-up files and health answers** (§5). The files a family attaches to a club's sign-up form, and the answers to
  questions the club marks as being about health, are removed 90 days after the club marks the season finished, or 120
  days after its last day if it is never marked finished. A season that is reopened after being finished waits until it
  is finished again. A file attached to a sign-up or sponsorship form but never sent in is deleted within about a day (a
  sponsor's logo is kept with its sponsorship). Copies of the answers in our routine database backups are gone within 7
  days.
- **Event sign-ups** (§5). A sign-up for a club's event (the names, every answer, and the contact except the person who paid for a paid sign-up) is deleted 90 days
  after the event's last day, or 30 days after the club cancels the event if that comes first. An event the club puts
  back before then keeps its sign-ups. When a family ends its sign-up, its answers are deleted at once, and the names
  and contact stay on the club's list until that date. When the club takes a sign-up off its list, its answers are
  deleted at once, and its names and contact stay under "Taken off" or "Refunded" until that date, so the club can tell a
  family why they are not on the list and keep its record of a refund; for a plain take-off the club also keeps the name
  of the staff member who pressed it, and that goes on the same date. When the club deletes the event, the names, contact
  and answers are deleted at once. When sign-ups are deleted on the 90-day or
  30-day date, the club keeps only the number of people who were coming; deleting the event removes that number too. When
  a sign-up was paid for, these stay with the club's payment records for as long as the organization exists: the name
  and email address of the person who paid; how many spots were paid for and their prices; the payment (the amount, how
  and when it was paid, the last four digits of the card or bank account, any reference the club's staff typed when they
  marked it received, each refund, the receipt and its versions, and any credit note); and the names of the staff
  members who marked, answered, refunded or moved it. The names of the people coming and their answers are deleted on
  the same days as for any other sign-up. When the club agrees to a request to withdraw some of the people on a sign-up,
  their answers are deleted at once and their names stay until those same days; the request itself keeps only how many.
  An event with any spots held or paid for can't be deleted; the club cancels it instead. If a bank debit fails before
  it clears, the sign-up is released and its names and contact are deleted on those same days, but the club's payment
  records keep the payer's email address and the last four digits of the account. If a payment arrives after the spots
  it paid for were released, or after the event was cancelled, we refund it, and the club's payment records keep the
  payer's email address, the last four digits of the card or account, a receipt number and the refund, after the
  sign-up is gone. A copy the club downloaded is its own. Copies in our routine database backups are gone within 7 days.
- **Unpaid payment pages.** If you leave a club's payment page, or its time runs out, we delete the names and answers you
  typed, usually within the hour and always within about a day and a half, and we send nothing to someone who did not
  finish. The email address the page was opened with is deleted 90 days after the page was opened. Stripe's own record of
  the page is Stripe's.
- **Sponsors** (§5). A club's records of its sponsors, their deals, answers, files and logos, the record of the offers it
  sent, and the list of businesses it must not offer again are kept while the organization exists, with no separate time
  limit, and deleted with the organization. A club can delete a sponsor's record only while it has no deal; the record of
  an offer sent, and of an unsubscribe, stays. A sponsor's daily counts (§4) are kept with the sponsor's record and deleted
  with it or with the organization.
- **Photos** (§5). A photo the club has put on a page of its website is not deleted while it stays on that page, even while
  we aren't showing it (for example while the website is offline). Any other photo is deleted **12 months** after it was
  sent or came off its page, whichever is later. A photo taken off because a family said no is
  deleted **90 days** after that no, unless in that time the family says yes again or the club says that player isn't in
  it, and the club chooses the photo again;
  it never goes back on the website by itself. A photo our staff took off because a parent asked us to take it down is
  deleted **90 days** after it was taken off. A club can delete a photo at any time. Photo files are not in our backups,
  so a deleted photo is gone at once. The record of who the club said is in a photo is deleted with the photo. A record
  that a coach tried to send photos while the club's photo storage was full (which team and coach, how many photos, and
  when) is deleted **90 days** after it was made. **The
  answers to the photo question** are kept with the sign-up, tryout sign-up or team place they belong to, and deleted with
  it or with the organization. One exception: a No the club recorded from a family's writing is kept on the child's own
  record when the team place it belonged to is removed while a photo still counts the child, and when the club records one
  for a child whose place was removed. It covers only those photos, never a later season, and is deleted when the last of
  those photos is deleted.
- **A parent's answers about whether a player is coming** (§5). The words of a note are deleted 30 days after the event. The answer
  itself is the player's attendance record, which is the club's: it is kept as the team's attendance, and this clean-up never deletes
  it. Who set the answer (a parent's account) and the answer before it are removed 60 days after the last event on the team's
  calendar for that season; this happens whether or not the club has closed the season, and a coach adding an event later moves the
  date. A parent who is no longer connected to a child (they left, the club removed them, or they stopped the emails) and has no other connection to that child has their notes
  about that child deleted at once, but their answers stay as the child's attendance, and their first name stays beside them until
  that date; a parent whose account is deleted loses their notes, and the answers stay without their name. If a club joins two records
  of the same child, the attendance goes with the child. If an event moves to a new day, its answers are kept, and parents and coaches
  update them by hand. The in-app notes the coach receives about answers are kept like any other in-app note. An in-app note is kept until the person it was sent to deletes it, or until their account or the club is deleted (no end date today). A note can hold a name, a child’s name, an email address and, for a request to withdraw a child, the words the family wrote.
- **Emails a club sends** (§5): the subject and message are deleted 12 months after the email is sent, and the names of the
  people it went to 24 months after; the date, sender, group and counts are kept while the organization exists. Deleting an
  organization deletes these records with it. Copies in our routine database backups are gone within 7 days.
- **Error reports**, including each error's technical details, are deleted after 30 days. We keep a short entry for each
  kind of error (its type, the page's address with any private link's secret removed, and how often and when it
  happened) to tell if it returns; some have no set end date. The detailed log of records our staff opened is deleted
  after 90 days; performance measurements, after one year. The list of pages our staff visit in our own tools is kept
  with no set end date today.
- **A coach's tournament finish.** A coach can tell their club how the team finished at a tournament, and the club can add it to
  its trophy case, a page of results and championships on its website. If the club neither adds it to its trophy case nor skips
  it, the answer and who sent it are removed 12 months after it was sent. If the club skips it, or later removes the trophy it
  made, they are removed 12 months after that. Putting a skipped answer back starts a new 12 months. An answer behind a trophy
  in the case is kept with it.
- **A sealed tournament record.** A tournament a club seals keeps its results (team names, scores and champions) as a permanent
  public record for as long as the club's organization exists, even if the club later deletes the tournament. We can't change it
  from the screens; to have one corrected or removed, the club asks us.

### Closing your account

Anyone who is signed in can close their own account, in the app or on our website (Account, then Sign-in & security, then
Close account). Someone who can't sign in can ask on our public page, [close your account](/auth/close-account), without
signing in: they type their email address, and if an account uses it, we email a link that works once, for about an hour.
Nothing closes until the person opens the link and presses Close on the page it opens (and types a code from their
authenticator app, if they use two-step sign-in). The page gives the same answer whether or not an account exists, and **we
do not store the address typed on it**: our server holds it in memory for up to an hour, only to limit repeated tries. A
person who is the only owner of a club must hand the club over, or ask us to delete it, first.

When an account is closed:
- **Sign-in ends at once, on every device, and so does the person's place in every club and team.** The address your browser
  gave us to send you alerts, and any calendar link, are removed at once, and reopening the account does not bring them back.
- **We email the address on the account to say it is closed.** The email has a link that undoes it. The link works once, for
  **14 days**. If we can't send that email, the account is not closed.
- **For 14 days nothing else is deleted**, so that closing can be undone. A closed account is not sent family, coach or club
  emails.
- **After 14 days, we delete the sign-in and contact details.** A nightly job does it, so it can run a day or so after the 14th
  day. We email the address once more first, if we can, to say we are deleting it; that is the last email about the account.
  Then the email address, password, name and settings on the account are deleted, with its notifications, saved billing
  address, work saved for later, and our staff's notes about the person. If no record in a club's books or ours still names
  the person, the account itself is deleted. If one does, the account stays as an empty shell with no email address, no
  password, no name and no way to sign in, and only the kept name described next. After the 14 days, closing can no longer
  be undone. Copies in our routine database backups are gone within 7 days.
- **Where a club's own record needs to show who did something**, for example who made a money entry or marked attendance,
  that record keeps a bare name: the name the club knew you by, with no email address, no phone number and no sign-in
  behind it. If a club's records name you as the person who did something, those records keep showing it was you after you
  leave or close your account. They are the club's records, and they stay while the club's organization exists (§5); when the
  club is deleted, the names kept for it go with it. A past season's list of a team's coaches keeps a coach's name too.
- **A club's history of changes** (for example, who invited or removed a member) can hold an email address. We remove the
  closed person's address from it, and the history shows the name the club knew them by.
- **What a club keeps about a child or a family**, and any list of people a club typed in itself (such as helpers), are the
  club's records (§5). Closing a parent's account does not delete a child's records or remove someone from a club's own list.
  To have those deleted, ask the club.
- **A paid team that only the person closing coached** is deleted when the account is deleted, and its plan ends that day
  with no refund of the unused time (Terms §8). If a payment on the team is still being settled, such as a dispute or a bank
  debit that has not cleared, the team waits and we try again each night; the person's own details are still deleted. A team
  that another person also coaches is not deleted: its plan is not renewed on the closed person's card, and runs to the date
  already paid. When a team had one owner who closed their account, its longest-serving head coach becomes its owner.
- **Closing does not cancel what a club owes or is owed**, and it does not delete a club.

**Records that stay after the 14 days.** These are kept on purpose, not by accident:
- our **tax record of each sale** and **Stripe's customer record** for a plan the person bought, with its invoices (§3, and the
  billing records above). Where Stripe's record carries the account's email address, we remove it, or move it to another owner of
  the organization; its name, billing address and invoices stay;
- the **record of the Terms and Payments Terms you agreed to**, with the email address you used then (above);
- a **record that the account was closed**: its number, whether it was closed in the app or by request, the dates, and what
  became of the account. It holds no name, email address or other contact detail, and has no set end date today;
- **our own staff and security records**: what our staff did and which pages and records they opened. They can hold the
  email addresses of the people those staff acted for, and they have no set end date today. The detailed log of records our
  staff opened is deleted after 90 days (above). A club's request that our staff take something down keeps the name of the
  staff member who did it;
- a **log of the emails we sent** (the address, the kind of email and whether it was delivered, never its words). It is cleared
  about 90 days after each email, and includes the emails about closing the account;
- a **do-not-email list**: if the person had unsubscribed from our promotional email, we keep their address on it, so the
  unsubscribe still holds;
- **feedback** the person sent keeps its message, without their name or email address, and **error reports** are deleted
  after 30 days (above);
- **a request to delete an organization** (above).

## 10. How we protect information

- Access to each organization's information is limited to the people it authorizes, and enforced on our servers.
- Sensitive records can only be read through our server, never directly from a browser.
- Uploaded documents are private and open only through links that expire after one hour.
- Photos are kept in private storage and shown only through our own server, which checks every time a photo is opened that
  it may still be shown. Once it may not, it no longer opens, even for someone who saved its web address.
- Links in our emails (unsubscribe, calendar feeds, pay links) are signed so they can't be guessed or altered, and
  sign-in-free links are stored only in a scrambled (hashed) form.
- Information is encrypted in transit (TLS), and our database provider encrypts all stored data at rest (AES-256).
- Our staff's changes are permanently recorded, and so is each club, person, sent email, feedback or early-access lead
  record they open.
- **Two-step sign-in.** You can protect your account with a second step, a code from an authenticator app; an organization
  can require it for its members. Backup codes are stored only in a one-way (hashed) form, not as readable codes. We email
  you when two-step sign-in is turned on or off, or when your password is changed, so a change you did not make is noticed.
- **If you lose your phone and your backup codes,** your club's owner or an admin can reset your two-step sign-in when your
  account is used only for that club. Otherwise, or if you own the club, FieldLogicHQ support resets it after you confirm by
  email; when you own a club, we also tell its other owners, admins and treasurer, and the reset waits 24 hours, during
  which signing in with a code cancels it.

No system is perfectly secure. We keep a written procedure for handling a breach of our safeguards and a record of every
one. If a breach creates a **real risk of significant harm** to you, we will tell you, and the Privacy Commissioner of
Canada, as soon as we can, and tell you what you can do to protect yourself. If the breach affects information a club
holds, we will tell the club straight away so it can notify its members.

## 11. Your rights and how to use them

For information **we** are responsible for (§3, §4), you can:
- **ask what we hold** about you, how we use it, and who we have shared it with, and get a copy;
- **ask us to correct** it if it's wrong — including your name or email address, which you can't change yourself in the
  product yet;
- **withdraw your consent** — for example, unsubscribe from promotional email, or close your account — subject to
  information we must keep by law or contract;
- **close your account yourself**, in the app or on our website, or **ask us to close it and delete your information**,
  except the records we keep (§9, [Closing your account](#closing-your-account)).

Email **privacy@fieldlogichq.ca**. We will answer within **30 days** and tell you if we need longer. We may need to confirm
who you are first. There is no charge.

For information **a club** holds about you or your child, see §5 — contact the club first. If you paid a club for an
event and ask it to delete your information, the club can take your sign-up off its list, which deletes the answers at
once; the names are deleted on the days in §9, and the club's payment record (your name and email address, how many
spots and their prices, the amounts, the date, the last four digits of the card or account and the reference) stays
with its accounts.

**If you're not satisfied** with our answer, you can complain to the **Office of the Privacy Commissioner of Canada**
(priv.gc.ca, 1-800-282-1376).

## 12. Unsubscribing from emails

Every promotional email from us, and every non-essential email a club sends to its families through FieldLogicHQ, has an
unsubscribe link. You unsubscribe from one organization at a time. Emails needed to run your account or a
registration you made (sign-in links, receipts, and house-league or tournament schedule emails) are sent regardless. A rep
team's schedule-change emails to families are different: they have an unsubscribe link, and unsubscribing stops them. An
email a club sends to its own coaches or board has no unsubscribe link: it says who sent it and why you got it, and you
can reply to tell them it isn't right for you.
A second parent whose address a parent typed on a sign-up has a **Stop these emails** link at the bottom of every sign-up
email instead; it works for that club for every season (see §5).

A club's **sponsorship offer** to a business has its own unsubscribe link. It stops that club's sponsorship offers to
that business, at every address the club has on its record of the business. Invoices, receipts and refund emails about a
sponsorship still come. A club also can't offer a sponsorship to an address that has unsubscribed from its emails to
families.

**Photos.** Nobody is emailed about photos: not a family, not a coach and not the club. Each person sees what concerns
them on their own screens in FieldLogicHQ.

## 13. Changes to this policy

We will post any change here with its effective date. A new version usually takes effect on the day the change it describes
goes live in FieldLogicHQ. If a change means we will use your information in a new way, or share it with a new kind of company,
we will also tell account holders by email when we post the new version, and ask for your consent where the law requires it. Before a
new company starts handling an organization's information, we tell the organization as our Data Terms (§6) say.

## 14. Where this policy applies

This policy is written for Canada. FieldLogicHQ is **not currently offered in Québec** (see our Terms of Service).

## 15. Contact

Privacy Officer, FieldLogicHQ · privacy@fieldlogichq.ca


## Before this can be published

1. The owner approves the exact words. Then freeze them (the draft filter's output) as the next dated file, register its sha256, and set
   `draftPath` back to null. The date is the release's, later than 2026-12-11, and the same as the Terms'.
2. **Production order:** Stages 4, 5 and 6 and this version go to production together (plan §16). This version is served before the first
   production close.
3. The request page's Privacy link points at `/legal/privacy#closing-your-account` (the page, `CloseRequestClient`, and the closed email's
   Privacy mention if any).
4. Release-day counts on production (counts only): see the Terms draft's NOTE (paid coach teams with a single staff member).
5. The held sentences above wait for the store-app version and for the do-not-email clearing build.
6. Prove on dev, by the walk, that the wiped placeholder account's sign-in identity holds no address (finding F1 in the review file).

## For a lawyer's eye

- "Bare name" kept on a club's records after a person closes their account: the club is the responsible party and we are its service
  provider; the name is the club's own record and bounded to the club's life. A lawyer could confirm PIPEDA 4.5 and 4.9 hold up this way.
- Hold-then-delete (14 days) against PIPEDA 4.3.8 (withdrawal of consent) and 4.5.3 (destroying when no longer needed).
- Staff and security records, the closure record: kept with no set end date today. PIPEDA 4.5.2 asks for retention limits; the honest
  text says "no set end date today", as the policy already does for the staff-pages list.
- Québec: Law 25's deletion and de-indexing rights from the first Québec install or club (§14 says not offered in Québec).
- The kept-name map sits in a field the account's holder cannot edit; whether that satisfies a correction request.
