# "Email me when it opens" — the Privacy + Data Terms version (MUST 13)

| | |
|---|---|
| **Version** | draft 0.1, for the dated version after `2026-12-16` (date it the promote day, never ahead of one) |
| **Status** | **draft for the owner; not frozen, not registered, not served.** Written by `/legal`; not reviewed by a lawyer |
| **Effective date** | none yet |
| **Last reviewed** | 2026-12-17 (the words read against the built code in Club Website Stage 9, Session 9B: `lib/opening-email-server.ts`, mig 656, 657) |
| **Starts from** | `lib/legal-documents/privacy/2026-12-16.md` and `lib/legal-documents/data-terms/2026-12-16.md` (the text quoted as "Before" below is those files, word for word) |

**Change log**
- 0.2 (2026-12-18): adds the followers' alerts words (Privacy §4, §9; Data Terms §11), owner-approved, from `ONE_APP_R1_FOLLOWER_INBOX_REVIEW.md`.
- 0.1 (2026-12-17): first draft. Privacy §4 (one example), §5 (one paragraph), §9 (one bullet), §12 (one paragraph). Data Terms §11 (one bullet). No Terms sentence; a Terms file under the same date is still needed (see "To put it in force").

**Why a minor version with no notice email.** Same ruling as the 2026-12-04 Instagram version (`CLUB_WEBSITE_INSTAGRAM_EMBED_REVIEW.md`: "no account-holder email while production has no customers; yes if any exists on the day") and the 2026-12-02 version (`LEGAL_INDEX.md`, "NO notice email"). Privacy §13 asks for an email only when we will use an **account holder's** information in a new way or share it with a new kind of company. This list holds a visitor's address for a club, as a club record we process for it (§5); no account holder's information is used differently, and no new company handles it (Resend already sends the club's email, §6). Terms §18: minor, `oldestAccepted` stays `2026-11-22`. **Release-day condition (counts only on production): paying subscriptions and account holders. If any exist, ask the owner before skipping the §13 email.**

**What the words stand on (checked in the code 2026-12-17):**
- Kept per sign-up: normalized address, time, the exact words shown and their version, club, page, season or program year by id. No IP column (mig 656). The throttle holds the device's address in memory only (`app/api/public/opening-email/sign-up/route.ts` header). The platform's server logs still hold it for 90 days like any request (§4 already says so).
- One email, claimed before sending (`sendClaimed`), foot per MUST 7, unsubscribe works with no end date (`lib/unsubscribe-token.ts`, `openingKey`).
- Clocks (`runOpeningEmailClocks`): unsent season rows go once `last_date_shown` is more than 60 days past; unsent tryout rows go once the last tryout day has passed; sent rows go 3 years after `sent_at`. A cleared date, a closed or deleted season leaves the last date shown (mig 657).
- A take-off, Remove an address or unsubscribe writes a stop and deletes the unclaimed unsent rows at once; a sent row stays as proof (`stopOpeningEmailAddress`).
- The stop table: server role has SELECT and INSERT only (mig 656), `ON DELETE CASCADE` from the organization. **No screen or route clears a stop.** (The owner can still change the database directly; the words say "no screen", not "nobody", so they stay true.)
- The email is not in `email_sends` (kind `club_opening_email` is unlogged), so it does not join the §5 "Emails a club sends" record.
- Nothing lists or exports the rows; the admin reads counts.

---

## Privacy Policy

### §4, first bullet ("Cookies") — one example added to the browser-storage sentence

**Before:**
> Your browser's own storage
> also holds a few preferences on your device (for example, teams you choose to follow on a tournament site, or, in a
> browser where you open a club's admin, a note that its visits to that club's public pages are not counted); they stay
> on your device, except that follows made while signed in are also saved to your account (below).

**After:**
> Your browser's own storage
> also holds a few preferences on your device (for example, teams you choose to follow on a tournament site, a note that you asked a club to email you when sign-ups open, or, in a
> browser where you open a club's admin, a note that its visits to that club's public pages are not counted); they stay
> on your device, except that follows made while signed in are also saved to your account (below).

### §5 — a new paragraph, placed after "**Sponsorship offers.**" (before "**A sponsor's page.**")

**Before:** (nothing; the paragraph that ends "…or published it for business use); … The club can't remove that." is followed directly by "**A sponsor's page.**")

**After (new paragraph):**
> **"Email me when it opens".** A club's public page for a house-league season, or for one of its teams' tryouts, can let a
> visitor leave an email address to be emailed once, when registration or tryout sign-ups open. The visitor types only the
> address: no name, no child, no phone number. We keep, for the club, the address, the time, the exact words the visitor was
> shown, the page, and the season or team it was for. We do not keep the visitor's internet (IP) address with it; our server
> holds that address in memory for a short time only, to limit repeated attempts. The address is used for that one email and
> for nothing else. The email says who it is from and why the person got it, and has an unsubscribe link. The club sees how
> many addresses are waiting and how many the email went to; FieldLogicHQ does not show or export the addresses. Our email
> provider holds the address to deliver the email (§6), and the email is not added to the club's record of emails it sent
> (above). The visitor's browser also remembers, on that device only, that they asked. If the visitor takes their address off
> on the page, uses the unsubscribe link, or the club uses "Remove an address", the address is not emailed, and we keep a
> stop entry: the address, the club it is for, the date and how it happened. No screen lets the club or FieldLogicHQ remove a
> stop entry, so the address is not added to that club's list again.

### §9 — a new bullet, placed after "**Emails a club sends** (§5)…" (the bullet that ends "Copies in our routine database backups are gone within 7 days.", before "**Error reports**")

**Before:** (nothing)

**After (new bullet):**
> - **"Email me when it opens" lists** (§5). An address waiting for its email is deleted **60 days** after the last
>   registration-opening date the club's page showed for the season, or, for a team's tryouts, once the team's last tryout day
>   has passed. If the club clears the date, closes the season or deletes it, the 60 days count from the last date the page
>   showed. A waiting address is deleted at once when the visitor takes it off, unsubscribes, or the club removes it. The
>   record of an email that went (the address, the time, the words shown, the page, the season or team, and when it was sent)
>   is kept **3 years** after it was sent, then deleted, so we can show what the person asked for; unsubscribing does not
>   delete it. The stop entry is kept while the organization exists and is deleted with it. Deleting an organization deletes
>   all of this with it. Copies in our routine database backups are gone within 7 days.

### §12 — a new paragraph, placed after the sponsorship paragraph (the one ending "…has unsubscribed from its emails to families.") and before "**Photos.**"

**Unchanged and kept true (the sentence this must not break):**
> Every promotional email from us, and every non-essential email a club sends to its families through FieldLogicHQ, has an
> unsubscribe link. You unsubscribe from one organization at a time.

The opening email has an unsubscribe link, so the sentence stays true as written. The new paragraph says what that link does and does not stop, including the owner's ruling of 2026-12-17 that an earlier unsubscribe from a club's family emails does not block the one email a person later asks for.

**After (new paragraph):**
> A club's **"Email me when it opens"** email has its own unsubscribe link. It takes your address off that club's "Email me"
> lists, for this and any later season or team; it does not stop the club's emails to its families. In the same way, if you
> once unsubscribed from a club's emails to families, that does not stop the one email you later ask for on its page. An
> address that has stopped every promotional email from FieldLogicHQ is not sent it either.

(§11 "Your rights", §13 and §3 need no change. §11's "ask us to delete" covers information we are responsible for; this list is §5, "contact the club first". The club's "Remove an address" is that route.)

---

## Data Terms for Organizations

### §11 "Getting your information out, and deleting it" — a new bullet, placed after the "**Photos**" bullet (before "**Documents about the people who help run your organization**")

**Before:** (nothing)

**After (new bullet):**
> - **"Email me when it opens" lists.** A visitor's address, left on your public page to be emailed once when registration or
>   tryouts open, is kept for you and used only for that one email. You see how many are waiting and how many the email went
>   to; FieldLogicHQ does not show or export the addresses. A waiting address is deleted 60 days after the last
>   registration-opening date your page showed, or, for a team's tryouts, once its last tryout day has passed. The record of an
>   email that was sent is kept 3 years after it was sent, then deleted. The list of addresses that must not be emailed again
>   (the person's own request, the unsubscribe link, or your "Remove an address") is kept while your organization exists; no
>   screen lets you or us clear it, and it is deleted with your organization.

(§4 "What we never do" is unaffected: the address is used for the one email the visitor asked for, which is the service, not our own purpose.)

---

## Also in this version: followers' alerts kept in the Inbox (owner-approved 2026-12-18)

One app Release 1, Session 2 (`ONE_APP_R1_FOLLOWER_INBOX_REVIEW.md`, MUST 7: frozen before the feature serves on
production). A signed-in follower's alerts are kept for their Inbox (table `follower_alerts`, mig 661), 90 days, swept
nightly (mig 662); a club's delete of an announcement removes its copies, an edit rewrites them. The owner approved these
words as written on 2026-12-18.

- **Privacy §4**, appended to "Following and score alerts": *"If you are signed in, we also keep a copy of each alert in
  your Inbox, whether or not you have notifications on, with when you read it. The switches that stop alerts stop these
  copies too. A copy is deleted 90 days after it arrives (a newer score for the same game replaces it and starts the 90
  days again), or sooner if the club deletes the announcement it copies, or the tournament or club is deleted."*
- **Privacy §9**, one bullet: *"**Alerts in your Inbox** about teams you follow are deleted 90 days after they arrive, and
  with your account."*
- **Data Terms §11**, one bullet: *"**An announcement you send to followers** is also kept in each signed-in follower's
  Inbox, and is deleted from there when you delete the announcement, the tournament or your organization, or 90 days
  after it was sent."*

No notice email on its own account: it is account holders' own alerts kept for them, no new use and no new company
(the same release-day count above decides the §13 email). Order on production: migs 661 and 662 and this version before
the Session 2 code serves.

---

## To put it in force (a policy release; it has its own owner go)

1. Owner approves the words above (or edits them). **Owner questions are listed below; none blocks the words.**
2. Freeze three files under one date `<VERSION>` (the promote day): `lib/legal-documents/privacy/<VERSION>.md` (2026-12-16 plus the four edits), `data-terms/<VERSION>.md` (plus the one bullet), and **a `terms/<VERSION>.md` carrier with the Terms text unchanged**: the Data Terms in force is "the newest at or before the Terms in force" (`pageVersionInForce`), so without the Terms file the Data Terms sentence never takes effect and the switch below stays off (the 2026-12-02 precedent).
3. Register all three in `lib/legal-documents.ts` with their sha256 (the build fails on an edit to a frozen file). `oldestAccepted` stays `2026-11-22` (minor under Terms §18 and Privacy §13).
4. In `lib/opening-email-switch.ts` set `OPENING_EMAIL_POLICY_VERSION` to `'<VERSION>'`. The switch then opens by itself on that day, only if Privacy and Data Terms are both in force at or past it (the guard fails the build if the date is not a registered version).
5. Check against other drafts waiting for "the version after 2026-12-16" (`PRIVACY_POLICY_STORE_APP.md`, `DATA_TERMS_STORE_APP.md`, `PRIVACY_POLICY_PEOPLE_DOCUMENTS_ADDENDUM.md`, `PRIVACY_POLICY_TEAM_LISTS_ADDENDUM.md`): one release, one version (precedent 2026-11-30); whichever freezes second rebases on the first.
6. Run `legal-documents`, `legal-data-terms-and-list`, `tests/unit/legal-*`, `club-website-stage9-opening-email`, `npm run check:spelling`.
7. Release day: counts only (account holders, paying subscriptions; 0 means no §13 email). Cron job 658 and migrations 656 and 657 must already be on production, in that order, before the code.
8. After the promote: /legal/privacy and /legal/data-terms show the new text; a club with both identity facts shows the button on a coming season page; nothing else changes.

**Owner questions (none blocks the draft)**
- **Q1 — a by-hand full copy of the club's information.** Data Terms §11 promises a copy "of your organization's information" within 30 days. The draft says the product does not show or export the addresses (true), and says nothing about the by-hand copy. Does the copy include the waiting addresses? Recommend **yes if the club asks for it in writing** (the club is the one who published the page and collected the address; the count-only rule protects the list from casual view, not from the controller). If the owner prefers "never", add "and a copy we give you leaves it out" and keep that true.
- **Q2 — "no screen lets us clear it".** The stop list has no clearing path, and a person who typed the wrong address, or whose address someone else typed into "Take my address off", cannot be put back. Owner call 1 of the walk ruled "stays off for good". The words are written to stay true under it; if the owner ever adds a support path, change "no screen" to say who.

## For a lawyer's eye
- Whether the one email is outside CASL s. 6 by the Electronic Commerce Protection Regulations s. 3(b) (`OPENING_EMAIL_CONSENT_WORDS.md`: not read from the regulation itself). The sign-up is a typed address with no confirmation email (A10 = A), so a stranger can type another person's address; the email's foot and unsubscribe are the answer, the one-email cap limits the harm.
- Whether FieldLogicHQ also counts as a sender of the one email (the club is named as sender; the platform line is in the foot).
- Keeping a proof record for 3 years and a stop entry for as long as the club exists, as a suppression list, against PIPEDA's limits on retention.
- Québec: not offered there today (Privacy §14); French-language rules not read.
