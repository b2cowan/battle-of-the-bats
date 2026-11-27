# DRAFT — FieldLogicHQ Data Terms for organizations, the version after 2026-11-28 (club photos)

| | |
|---|---|
| **Version** | next after 2026-11-28, **draft 0.1** (Club Website Stage 3, club photos: changes DH1–DH4 below) |
| **Status** | **owner-approved 2026-11-27** ("words approved"); minor under Terms §18 (owner 2026-11-27). Not frozen on purpose: it publishes with the Terms and Privacy Policy of the same date, after the §13 email (see the Privacy draft's status). Not published; not reviewed by a lawyer |
| **Effective date** | — (a Data Terms version exists only at a Terms version date: the same promote day as the Terms and Privacy Policy) |
| **Last reviewed** | 2026-11-27 |
| **Starts from** | `lib/legal-documents/data-terms/2026-11-28.md`, word for word, with the changes in the log |

**Change log**
- **Draft 0.1 (2026-11-27, Club Website Stage 3 Session 3A)** — **DH1** §4's "never show" gains the photo exception and
  its conditions, and a bullet on what a photo never carries. **DH2** §8 gains the photo-serving bullet. **DH3** §11 gains the
  photo clocks. **DH4** §12's "never shown on public pages" gains the exception, and says who in the organization reads the
  answers. All four add duties to us and none to an organization.

**How to read this draft.** Customer text is everything after the first `---` line, up to "Before this can be
published". Owner notes are in blockquotes that start `> NOTE`. The Data Terms have no dev preview (they are not a door
document); the owner reads this file, or the side-by-side page.

---

## 1. What these terms are

These Data Terms are **part of our Terms of Service**. They set out, as a commitment from FieldLogicHQ to your
organization, how we handle the information your organization keeps in FieldLogicHQ about its people — what the Terms
call **Customer Data** (Terms §4): rosters, players and families, registrations and tryouts, documents, schedules,
messages and money records.

They apply to every organization that keeps Customer Data in FieldLogicHQ: a club, league or tournament, and a coach who
runs a team's own Coaches Portal. "You" means that organization. Where these Data Terms and the rest of the Terms say
different things about Customer Data, these Data Terms apply.

Our Privacy Policy explains the same commitments to the people themselves, and covers the information we hold for our
own purposes (for example, account holders' sign-in and billing details). These Data Terms do not change it.

## 2. Who is responsible for what

**You decide.** Your organization decides what to collect about its people, why, who in your organization can see it,
and how long to keep it. You are responsible under privacy law for that information, including getting the consent the
law requires — for a child, from a parent or guardian — and telling your members how you use their information
(Terms §4).

**We act for you.** For Customer Data, FieldLogicHQ is your **service provider**. We handle it only to provide
FieldLogicHQ to you, on your instructions, and as the law requires.

## 3. Your instructions

You give us instructions by how you set up and use FieldLogicHQ — the features you turn on, the settings you choose, who
you invite and what you let them see — and by a written request from your organization's owner to
privacy@fieldlogichq.ca. If we believe an instruction would break the law, we will tell you and need not carry it out.

## 4. What we never do

- We **never sell** Customer Data.
- We **never use it to advertise**, to you or to anyone, and never share it with advertisers.
- We **never use it for our own purposes**, such as marketing or building profiles of people.
- Customer Data is **never given to an AI service.**
- We **never join two organizations' records** of the same child; our system refuses it.
- We **never show** a player's name, date of birth or roster on a public page. One thing differs: a photo. Your
  organization may choose a photo of one of its teams for its website. We show it only while the parent or guardian of
  every player your organization says is in it has said yes for that team and season, we never put a player's name with
  it, and it comes off your website as soon as an answer changes to no. You choose what your organization publishes
  (schedules, standings, team names, the names of coaches who choose to show theirs, and those photos).
- A photo is **never** used in a share image or link preview, a poster, a sponsor's page, an email, a notification, a
  download or a calendar. We take the location and the phone or camera details out of every photo when it arrives, and we
  use **no face recognition**.


## 5. Confidentiality and our staff

We keep Customer Data confidential. Only FieldLogicHQ staff who need it can reach it, and only to support your
organization when you ask, investigate a problem or a payment dispute, or keep the service safe and running. Anyone who
works for us is bound to keep it confidential before they get access.

In our own support tools, every change our staff make is permanently recorded, and every club, person, sent email, feedback or early-access lead
record they open is recorded.
We have no way to sign in as one of your people. Direct access to the database, outside those tools, is kept for running
and repairing the service.


## 6. The companies that help us (sub-processors)

We use a small number of companies to run FieldLogicHQ. **Our list of them** — what each does, whose information
reaches it, where, and its own security pages — is at [fieldlogichq.ca/legal/subprocessors](/legal/subprocessors).

- Each one may handle Customer Data only to provide its part of FieldLogicHQ. Except our Gmail inbox, which receives only
  what people send us, each is bound by data-processing terms with us. **We stay responsible to you for them.**
- **Before a new company starts handling Customer Data, we email your organization's owners at least 30 days ahead**
  and update the list. If we must replace a company urgently to keep the service running or safe, we tell you as soon as
  we can, and why.
- If you object to a new company on reasonable grounds, tell us before the change takes effect. If we can't address your
  concern, you may end your plan on any day up to the day the change takes effect, and we will refund the unused part of
  the period you paid for, from the day your plan ends, including the tax on it, and send you a credit note showing it.


## 7. Where Customer Data is handled

Customer Data is stored in **the United States (Ohio)**, with our database host, Supabase, on Amazon Web Services. The
companies on our list handle it mainly in the United States; Stripe also in Canada and other countries, and mail sent to
our own addresses passes through France on its way to our inbox. While it is outside Canada it is protected by our
agreements with those companies, and it is also subject to the laws of the country it is in, whose courts and
authorities may be able to obtain it.

We will not move where Customer Data is stored without telling you first, as in §6.

## 8. How we protect it

- Access to your organization's information is limited to the people you authorize, and that is enforced on our
  servers, not in the browser.
- Sensitive records can be read only through our server, never directly from a browser.
- Uploaded documents are private and open only through links that expire after one hour.
- Photos are kept in private storage and shown only through our own server, which checks every time a photo is opened that
  it may still be shown.
- Links in our emails (unsubscribe, calendar feeds, pay links) are signed so they can't be guessed or altered, and
  sign-in-free links are stored only in a scrambled (hashed) form.
- Information is encrypted in transit, and our database host encrypts everything it stores (AES-256).
- **Two-step sign-in** is available to everyone, and your organization can require it of its people.
- **Our database is backed up daily, and each backup is kept for 7 days.** Backups cover the database only. We keep no
  backup copy of uploaded files, so a file that is deleted or replaced can't be restored; we recommend you keep your own
  copy of any document you can't replace.
- Card and bank details are entered on Stripe's own page and never reach us.


## 9. If something goes wrong (a breach)

If information your organization keeps in FieldLogicHQ is lost, or reached or disclosed without authorization, because
of a failure in our safeguards or a company on our list:
- we contain it straight away;
- **we email your organization's owners without delay, and within 72 hours of confirming that it touches your
  information**, with what we know: what happened and when, what information and about how many people, what we have
  done to reduce the harm, and who to contact — and we send more as we learn it;
- because the information is yours, **you decide** whether to report it to the Privacy Commissioner and tell the people
  affected; we give you what you need to decide and help you notify;
- we keep our own record of it, and fix what caused it.


## 10. Requests from your members and from authorities

- **A member's request** to see, correct or delete their information, or a child's, is yours to answer. If one reaches
  us, we pass it to you and help; we answer it ourselves only where the law requires us to.
- **We help you answer.** Your people can correct most records on the screens that hold them. A child's record can't be
  deleted from the screens today: your organization's owner asks us, and we delete the record and the documents
  uploaded about the child.
- **A demand from a court or authority** for Customer Data: we tell you before we answer, unless the law forbids it,
  and we give only what the law requires.


## 11. Getting your information out, and deleting it

- **While you use FieldLogicHQ**, you can download your records from the lists that offer it (for example members,
  registrations, payments). On a written request from your organization's owner, we will also give you a copy of your
  organization's information in a common format **within 30 days**.
- **Sign-up files and health answers** collected by your organization's sign-up form are removed 90 days after you mark
  the season finished, or 120 days after its last day if it is never marked finished (a reopened season waits until it is
  finished again). Download what you need to keep before then.
- **Photos** that are not on your website are deleted 12 months after they were sent or last shown, whichever is later; a
  photo on your website is not deleted while it shows. A photo taken off because a family said no is deleted 90 days after
  that no, unless in that time the family says yes again and you choose it again. You can delete a photo at any time.
  Photo files are not in our backups.
- **When a paid plan ends**, we keep your organization's information so you can come back: 90 days for an organization
  and 365 days for a Premium Coaches Portal (Terms §9). After that we may delete it, and we will delete it sooner if your
  owner asks.
- **When your organization is deleted**, its information and the files uploaded to it are deleted with it. Copies in our
  database backups are gone within 7 days.
- **What we keep after that:** our own tax records of what you bought; the record of the Terms and Payments Terms your
  owners agreed to; and a record that the deletion happened (the organization's name and web address, who deleted it,
  when and why). None of these holds your members' information.
- **Our server's technical logs**, which can hold internet (IP) addresses, are deleted after 90 days.


## 12. Children's information

FieldLogicHQ is built on the expectation that much of your information is about children. We treat it, and health
information about anyone, as sensitive: it is never shown on public pages, except a photo your organization chooses to
publish on the terms in §4, and uploaded documents open only through short-lived private links. The answers families give
to the photo question are readable inside your organization only by its owners and admins and the people you allow to
manage your news and photos. Coaching a team never shows a coach the answers (a coach you allow to manage your news and
photos sees them, for every team), and a tryout's evaluators never see the answer given on its form. That includes the answers a family gives to your organization's own sign-up questions
(including any you mark as being about a child's health) and the files a family attaches to a sign-up: they are never
put in an email, a notification or a public page, inside your organization they are readable only by the people who can open its
registrations, and a family's file opens only through a private link that lasts an hour, each opening recorded in your
organization's audit log. Which questions to ask, and whether to ask for health information at all, is your
organization's decision (§2). Children don't hold FieldLogicHQ accounts; everyone who does confirms they are 18 or older.
Getting a parent's or guardian's consent where the law requires it is your organization's responsibility (§2), and we
do not check it.

## 13. Checking our work

Once a year, on request, we will answer a reasonable written security questionnaire from your organization, and we will
tell you about anything that changes the commitments in these Data Terms. We do not offer on-site audits.

## 14. How long these Data Terms last

These Data Terms apply for as long as we hold Customer Data for your organization, including after your plan ends and
until it is deleted (§11). They change only with a new version of the Terms of Service, under Terms §18.

## 15. Contact

Privacy Officer, FieldLogicHQ · privacy@fieldlogichq.ca

## Before this can be published

1. **The owner approves the words** (DH1–DH4).
2. **Same promote as the Terms and the Privacy Policy of the same date** (a Data Terms version exists only at a Terms version
   date, and that Terms file names and links it). Freeze as `lib/legal-documents/data-terms/<date>.md`, register it in
   `DATA_TERMS_VERSIONS`; delete this draft.
3. **Minor under Terms §18**: DH1–DH4 add duties to us and none to an organization. The §13 email the Privacy draft owes
   names this change too. No change to the list of companies (photos are stored with Supabase, already listed for file
   storage).
4. The build promises in the Privacy draft's item 3 hold here too (DH1's "comes off your website as soon as an answer
   changes to no" needs the no-cache finding from 3B).

## For a lawyer's eye

- DH1 is a commitment to the club that rests on the club's own say-so about who is in a photo; whether a club can hold us
  to it when its own list was wrong.
