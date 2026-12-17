# PM Brief — Close my account

> Plan: [CLOSE_MY_ACCOUNT_PLAN.md](CLOSE_MY_ACCOUNT_PLAN.md) · Status: on the board (`close-my-account`) · Written 2026-12-14 ·
> The owner ruled four calls the same day (below). No code until he has drawn and approved the screens.

**What it does.** Anyone with a FieldLogicHQ account can close it themselves, from the app or the website, and a person who
can no longer sign in can ask on a public page. Closing ends their sign-in and every club or team membership straight away.
They get an email with a link to undo it for 14 days. After that their contact details are deleted for good. Where a club's own
record needs to say who did something (a money entry, a document, a sent email), only a bare name stays.

**Why it matters.** Both app stores refuse an app that cannot delete an account from inside it, and Google also wants a public
web page for it. Our privacy policy already promises "ask us to close your account", and today we cannot keep that promise:
nobody can close their own account, and the records that name staff block a plain delete. This is the one store requirement
with a long lead, so it is built before the first Google Play test upload.

**Who benefits.**
- **Families, fans and coaches:** a clear way out, with what is removed and what is kept said in plain words.
- **Club staff:** the same, with their name kept only on the club's records that need it.
- **Club owners:** an owner who is the club's only owner cannot just vanish. They make one of their admins a co-owner
  (confirmed with their two-step code, like adding an admin), or ask us to delete the club. This is a new power for owners:
  until now only our own staff could hand over a club. A Premium coach team's owner may hand the team to another coach on it,
  but never has to: closing without handing over simply stops the team's plan renewing (it stays paid through its date, no
  refund), and reopening within 14 days keeps it. Nobody is blocked or sent to the web, and nobody is charged after closing.
- **Us:** the stores accept the app, and a mistaken or hijacked close can be undone.

**The four calls the owner made (2026-12-14).**
1. A sole owner **hands over in the product** (make an admin a co-owner) or asks to delete the club.
2. Closing is **immediate, with 14 days to undo**; then the contact details are wiped for good.
3. **Money owed warns, it never blocks** (like the coaches portal).
4. (Next piece of work) Plan & billing inside the app shows the plan as a fact, with no link.

**What a person sees.** A quiet "Close account" row on their Account page. A screen listing what ends and what stays and why,
plus warnings (live season, money owing, a plan that is not cancelled by closing). A "type your password" or "type your
code" step. A "closed, you have 14 days to undo" screen and an email with the undo link. Anyone who cannot sign in uses a
public page: type your email, get a link, confirm. The page never says whether an account exists.

**Role differences.** Families, followers and free coaches: nothing stays. Staff and coaches who touched money or documents:
a bare name stays on those records. A club's only owner: make an admin a co-owner, or ask us to delete the club, first. A Premium team's owner: may hand over;
if not, the team's plan stops renewing.

**Found at Stage 3 (2026-12-14).** Making a co-owner is built: an owner opens an active admin on Members, picks Make co-owner,
types their code; the person is told by email and nobody is demoted, and the club's other owners are told too.
Handing a paid coach team over is built: the owner opens a coach on the Staff page, picks Hand the team over…, types their code;
the coach becomes the owner and the old owner stays on staff as a coach. The plan runs to its paid date and is not renewed (no
refund); the new owner takes it up then with their own card. When a team's only owner closes their account, its longest-serving
head coach becomes the owner. A team's card and invoices are only ever seen or changed by the person who paid.

**Closed before production (S3-6 to S3-8, built 2026-12-14).** The person who paid finds the team under Account › Plans you pay
for: a card per team with where the plan stands and who owns it now, their invoices and card on Stripe's page (no cancel, renew
or plan buttons), and Stop renewing on a plan that would still charge them, which tells the owners by email. The new owner gets
no second free trial when they take the plan up. When our support team makes someone else the owner of a coach team, it works
the way an owner's hand-over does: the plan stops renewing on the old owner's card and they stay on as a coach.

**Ruled before Stage 4 (owner 2026-12-15).** Closing also stops every other coach team plan that still renews on the person's
card, on a team they handed over or share with another owner, the same way Stop renewing does: the team's owners are emailed,
the plan stays paid through its date, nothing is refunded. The close screen lists each one, and undoing the close puts them back
to renewing. Nobody's card is charged after they close. **Also ruled:** the email that confirms the close, with its
one-time "Reopen my account" button, and the page that button opens are built in Stage 4, not Stage 5, because a close from the
app cannot happen without them.

**Built in Stage 4 (2026-12-15, on dev).** A person opens Close account at the end of Sign-in & security and sees what ends,
what the club keeps and anything that has to happen first (a club they alone own, a paid team they own). They confirm with
their code, or their password when two-step is off; someone with no password is asked to set one first. Every session ends,
the email arrives, and its button reopens the account once within the 14 days. If the close had stopped a plan on their card
for a team they don't own, reopening puts it back to renewing and that team's owners get a short "renews again" email. Checked in Stage 7's owner walk.

**Ruled before Stage 5 (owner 2026-12-15).** The website path works like a password reset. A person types their email at
fieldlogichq.com/auth/close-account; the answer is the same whether or not there is an account. The emailed link (good for 1
hour, once) signs them in for this purpose and opens a page showing what closing does; nothing closes until they press Close,
and a person with two-step types their code there. Pressing Keep my account leaves them signed in, as a reset link does. A
club's only owner is sent to their account's close screen to hand the club over first. A banned account is sent nothing.

**Built in Stage 5 (2026-12-15, on dev).** The website page, its "check your email", the email, and the page the email opens:
a person sees what closing does (the same lists as in the app, with a paid team's plan rows) and presses Close; someone with
two-step types their code first; a club's only owner is sent to their account to hand the club over. An expired link says so
and offers a new one. Checked in Stage 7's owner walk.

**Ruled before Stage 6 (owner 2026-12-15).** When the 14 days end, a last short email goes out: "Your 14 days are over. We're
deleting your sign-in today." It says what stays, to keep their Stripe invoice emails, that they can sign up again with a new
account, and that it is the last email about this account. No button, nothing to sell. Then the nightly job deletes the
sign-in and contact details, and also clears the person's address from their clubs' history (the history shows the club's name
for them instead). A paid coach team whose only staff member closed is deleted then: its plan ends at once with no refund, as
the close screen already says (if money is still moving, it waits a night and tries again). A closed coach leaves this season's
coach list at the same moment; past seasons keep their name.

**Built in Stage 6 (2026-12-15, on dev).** The nightly job that ends the 14 days: the last email goes once, then the
sign-in and contact details are deleted (the account itself when nothing names the person), the address leaves the clubs'
history, a closed coach leaves this season's coach list, an unsubscribe is kept at the address, and a paid team nobody else
coaches is deleted with its plan ended. Support sees "closed on…, wiped after…" on the person's page, with no Ban or Delete
while it is open. Proved on dev with a throwaway account; the nightly schedule runs on dev since 2026-12-15. Checked in Stage 7's walk.
Ruled after the reviews (2026-12-15): the Terms promise a paid plan runs to its paid-through date, so the next Terms version gains
a sentence that closing your account ends a team only you coach, with no refund, served before it happens on production; and the
last email names every record we keep, including our security records and the do-not-email list.

**Ruled for Stage 7 (owner 2026-12-15).** The closing words go out as a small new Privacy version of their own, so the store app's
policy does not hold this back. The Terms sentence about a paid team goes out as a new version with notice only, unless the legal
review says it is a significant change. Two QA walks: one for handing a team over and the plans you pay for, one for closing, undo,
the public page, the wipe and support. A person who signs up again after unsubscribing and then opts in to promotional email has
that fresh choice clear their stop; a failed clean-up after a club delete stays a log line with no retry.

**Expected impact.** The app can go to Google Play's closed test. A parent or coach who leaves is gone in one step. Support
stops getting hand-made deletion requests.

**Priority.** **High.** It gates the first Google Play test upload, and the stores will not accept the app without it. It is
sequenced before the family release.

**Success criteria.**
- A person closes from the app in one screen and cannot sign in afterwards; every membership is off at once.
- The undo link restores everything exactly, for 14 days, once; after 14 days it is refused.
- After 14 days no email, password or alert address of theirs remains; a closed person never receives another family,
  coach or club email.
- A person the club's records name never causes an error; the records show a bare name only.
- The public page answers the same words for any address; it is rate-limited like the password reset.
- A club never loses its last owner by a close; a new database link to a person with no close rule fails the build.
- Google and Apple's account-deletion questions can be answered "yes" from the built app.
