# Close my account, Stage 7: the words, the §11 list, and the Stage 5 and 6 results

**Last verified:** 2026-12-15
**Re-verify by:** the promote day (release-day counts); the first Québec install or club; the store-app version (Firebase sentence); the do-not-email clearing build
**Depends on facts:** `LEGAL_FACTS.md` (Ontario sole proprietor, Canada only, Québec not offered); Terms, Privacy and Data Terms `2026-12-11` (the latest registered); plan `docs/projects/archive/CLOSE_MY_ACCOUNT_PLAN.md` §8, §9, §11, §16
**Status:** code read on `dev` (Stages 1 to 6), report and drafts only. Not reviewed by a lawyer. Nothing frozen, registered, or published.

## Question(s) this answers

1. What do the Privacy Policy and Terms have to say for Close my account to be true, and in which version?
2. The plan's §11 list for `/legal`, items (a) to (k).
3. The results of the Stage 5 and Stage 6 reviews, which ran in chat and have no file (recorded here from plan §8 and §16).

## What was written (drafts, `docs/agents/legal/drafts/`; the dev preview reads the first two)

| Draft | Holds | Version call |
|---|---|---|
| `PRIVACY_POLICY_CLOSE_ACCOUNT.md` | the 2026-12-11 Privacy text plus P-C1 "Emails about closing an account" (§3), P-C2 and P-C3 (§9's first and 365-day bullets), P-C4 the subsection "Closing your account" (anchor `#closing-your-account` comes from the heading), P-C5 (§11's rights bullet) | **Minor under §13**: no new use, no new kind of company, `oldestAccepted` stays 2026-11-22, no notice email. A small version of its own (owner ruling, ask 1). |
| `TERMS_OF_SERVICE_CLOSE_ACCOUNT.md` | the 2026-12-11 Terms plus T-C1 (§8, "If you close your account"), T-C2 (§3, the person whose card pays can stop it and keeps their invoices; Stage 3 reviews S3-6), T-C3 (§11, you can close your own account) | **Minor under §18**, on one release-day condition: the count (counts only) of paid coach teams with a single staff member. 0 means no notice. More than 0, ask the owner before the promote; a 30-day email is the cautious route. §18's test is a change that "reduces your rights or increases what you pay"; T-C1 describes the result of the customer's own act, shown in full on the close screen before the button and undoable for 14 days. Same class as the club-move sentence (T5). |
| `DATA_TERMS_CLOSE_ACCOUNT_ADDENDUM.md` | one §11 bullet: a paid team is deleted when its only coach closes | **Yes, one sentence, minor.** A coach team is "your organization" in these terms; a club is never reached this way (its only owner hands it over first). A Data Terms version exists only at the Terms date. |

Registry: `draftPath` is set for Terms and Privacy so the owner reads both on the dev preview (the filter output was checked: no owner note, no
forbidden marker, the closing section present). The Data Terms has no preview, so its sentence is in the addendum file.

## §11 items, one by one

- **(a) A club's own contact rows** (`club_helpers`, `league_team_coaches`, a family link's typed address). Default confirmed: the wipe scrubs only
  rows the closing person made themselves, and the address on the person's own family links; a club's own list of people it manages is the club's
  record (PIPEDA applies to the club for what it typed; we are its service provider). Said in the policy ("any list of people a club typed in itself").
- **(b) A bare name on a club's records after a deletion request, and whose authority.** May stay. The record is the club's (its books, its attendance,
  its audit trail), the name is the one the club knew the person by, no contact detail or sign-in sits behind it, and it ends with the club. Authority:
  the club's need for its own records (PIPEDA 4.5 retention while needed; 4.9 access and challenge go to the club). The person is told and told to ask the
  club. Lawyer's eye flagged (below); no gate.
- **(c) The requester email on `org_deletion_requests`.** Stays, as §9 already says ("Closing your account does not remove it"); the new text lists it.
- **(d) Our staff's notes about a person** (`platform_user_notes`). Deleted at the wipe (our choice, no law requires keeping them); the policy says so.
- **(e) CASL, the emails.** The close-link email, the closed email and the day-14 email are not CEMs: no purpose of encouraging commercial activity
  (s. 1(2)), no offer, price or plan name, our contact line named. Fallback if a regulator read them otherwise: s. 6(6)(d) (factual information about an
  ongoing account). No unsubscribe needed. The close-link email can reach a typed address that is not the requester's; it holds nothing but the link,
  needs the press to act, and is rate-limited (three limits, as a password reset). Same for the four team emails the earlier reviews cleared.
- **(f) The public page's retention line.** True as written: the typed address is not stored in any table; three in-memory limiters hold it up to an hour; the
  request is not logged by body. If an account uses the address, the sent-email log gets a row for about 90 days (named in the policy).
- **(g) The §9 sentence from `ACCOUNT_DELETION_AND_RECORDS.md` recommendation 4:** in the draft, word for word, with "when the club is deleted, the
  names kept for it go with it" added (that is what the code does).
- **(h) Québec.** Exposure begins at the first open release or first Québec install or club, not a closed test. Privacy §14 ("not offered in Québec") stays
  true only while the store listings exclude Québec; if Google Play serves Québec, this stage's words are not enough (French, Law 25 rights). Trigger recorded.
- **(i) Ruling 6, no refund when closing ends a paid coach team.** T-C1 states it. The consumer-law reading (Ontario) was not re-read: the statute is not
  readable in this environment (L-1), and the Consumer Protection Act, 2023 is not in force. Position: ending a prepaid service at the customer's own request
  with no refund of the unused part is the existing §8 rule; here the plan ends sooner than the paid-through date, which the screen says before the button.
  Lawyer's eye, not a gate. `/accounting` runs next on the sentence (no refund, no credit note).
- **(j) The closure row keeps a bare account id and no contact detail, and nothing purges it.** Named in the policy as "no set end date today" (the same
  words the policy already uses for the staff pages list). Finding F3.
- **(k) `user_marketing_opt_outs` goes at the wipe.** The address is copied first to the do-not-email list (`email_address_stops`, migration 652) if the person had
  unsubscribed; the policy names it. The owner ruled (ask 4b) that a fresh opt-in later clears it; that is not built, so its sentence is HELD (NOTE in the draft).

## New findings from this stage's code read (routed; none changes the drafted words except as said)

- **F1 (MUST verify before production; the draft's words hold either way).** The wipe replaces the account's email with a placeholder, but the sign-in service's
  separate identity row (`auth.identities.identity_data`) may keep the old address; the repo does not prove otherwise, and dev had no placeholder account left to
  read (count 0 on 2026-12-15). The draft says the address on the account is deleted or replaced, not that no trace remains. **Prove it in walk B** with a
  throwaway that a record names (the placeholder case), then read the identity row (a count query, dev). If it holds the address, fix the wipe (`/dba`) before release.
- **F2 (SHOULD).** The close link says "works for 1 hour". The link itself expires in an hour (the sign-in project's setting; it is not in the repo's config, so
  check the setting on dev and production), and then the confirm page acts for up to 60 more minutes after the link signs the browser in: up to about two hours
  from the email. The policy says "about an hour", true. Change the email and page words to "about an hour", or shorten the second window (`/marketing`, `/plan`).
- **F3 (SHOULD, owner's call).** Several records carry an address or a bare id with no clock: the closure record, the staff action log (`platform_events` can
  hold a customer's email from billing and import routes), the audit log, the staff pages list; the sent-email log is trimmed only when a new email is logged
  (so "about 90 days"). PIPEDA 4.5.2 asks for limits. The policy says "no set end date today", as it already does for one list. Recommend a small later job:
  closure record 6 years after the wipe (the acceptance record's period), a prune for the sent-email log, and a clock for customers' addresses in staff events.
- **F4 (no change).** No promotional sender exists in the code today (the Founding campaigns are gone), so "no promotional email to a closed account" needs no
  line; the sender guard test covers family, coach and club senders.
- **F5 (noted).** Stripe: only the customer record's email is removed or moved, and only where it equals the account's email; a customer whose email differs
  keeps it. The draft says "where Stripe's record carries the account's email address". The Stripe customer, name, billing address and invoices stay as tax records.
- **F6 (noted).** A feedback message keeps its text and the person's id; name and email are cleared. Whether the stored IP address and browser type on feedback are
  also cleared was not read; the draft does not promise it ("without their name or email address").
- **F7 (owner call, carried from Stage 5).** Who answers a message to privacy@ from a banned person or someone who lost their undo email is undecided.

## Stage 5 results (2026-12-15, `/legal` in chat; recorded here)

Applied in the build: the page names FieldLogicHQ and says a club's only owner hands it over first; the kept line says what stays as the closed email does; a fixed
"write to privacy@" line on Check your email (same for every address); the request email says "Nothing closes until you press Close there." **MUST, carried and
now met by this version: the closing section (A6) ships with or before Stages 4 and 5**, because the page's "Read more in our Privacy Policy" overpromises until it
is served. Part B2's items are all in the draft except two: the Firebase 180-day sentence (HELD for the store-app version, the app's alerts are not on production),
and the page's link target, which still points at the whole policy with no anchor (a one-line product change, owed: `/legal/privacy#closing-your-account`).

## Stage 6 results (2026-12-15, `/legal`; recorded here)

Applied in the build: 13b's "what stays" names the kept-by-choice records; history rows lose the closer's address and are found by the person too; the closing
policy MUSTs (plan §16 "Carried"), each now in the draft: "wiped for good / can no longer tell whose account" dropped; the kept records named; two emails "if we can"
(the closed email is not "if we can": a failed send undoes the close; the day-14 email is best effort); the paid-team placeholder filled (plan ended on deletion,
no refund, waits while money moves) with the 365-day exception; "except the records named below"; the do-not-email sentence; the staff-request tables keep the
staff member's name (our staff records). The two SHOULDs carried to Stage 7 are ruled (plan §16 "Stage 7 asks" 4): (a) a failed kept-names removal after a club
delete stays an audit line with no retry (club deletes are rare and staff-run); (b) a fresh opt-in clears the address stop (needs a small build; sentence HELD).

## `/accounting` on the Terms sentence (2026-12-15, from `GST_HST_ON_SUBSCRIPTIONS_CANADA.md`, verified 2026-11-05; not re-researched)

No new duty. No refund means no credit note and no GST/HST adjustment: the tax on the paid period stays collected and is remitted as usual, which is the
same treatment as the club move and the existing "no refund for part-periods" rule. The only way this would create a duty is if the owner later chose to
refund the unused time: that must go through a credit note (the rule in the GST topic file), never a bare refund on the charge. One thing to know: the wipe
records an unpaid invoice's id in the deletion record and never voids it, so an unpaid invoice on a deleted team stays open at Stripe; treat it as a bad debt
in the books when it is clearly not coming (bookkeeper's call). `LEGAL_FACTS`/`ACCOUNTING_FACTS` need no change. Professional sign-off: none needed.

## Release conditions (recorded, not done here)

1. Owner approves the exact words; then freeze, register the sha256, set `draftPath` null. Never freeze or move `oldestAccepted` without that yes.
2. Stages 4, 5, 6 and these versions go to production together; migrations 650 and 652 before the code, 653 after it serves.
3. Release-day count of paid coach teams with one staff member (counts only): 0 means no notice.
4. The request page's Privacy link gains the anchor.
5. The Play Data safety form answers "offers account deletion" with `/auth/close-account` only once the wipe is live.

## Whole-project `/review` (2026-12-15, high-risk; four lenses: races, security, blast radius, data/Stripe/teams)

**Fixed in this stage (uncommitted, tests added; 150 close tests pass, typecheck clean):**
- A close that is undone badly or rolled back badly can leave a working account on a `closed` row, which the nightly wipe
  would then delete. Now the wipe checks first: an account that can still sign in is marked reopened, never wiped (new reason `live_account`).
- A rollback that cannot put one row back no longer stops the unban and the abandon (a banned person with no undo link, wiped at day 14).
- `deletePaidTeam` counted "not found" as deleted even when the read had simply failed; it now confirms the team is really gone.
- The in-app close had no "banned" check (the emailed-link close did): a support-banned person with a live session could close and
  have the undo lift the ban. Now refused the same way.
- A paid team is no longer deleted while another person on it is inside their own 14 days (their undo would have found the team gone):
  the team waits until that closure ends.

**Carried — recorded, not fixed (owner's call or a later project line):**
- Support's "Keep" can put back a plan a closing payer's close had stopped, renewing it on that person's card (`team-payer.ts` door rules; test pins "support may keep it").
- A free team that is the base of a paid team waiting on money is left with no users after night 2; a free team that survives keeps the closer's coach name and email.
- Copies of a person's own address outside the scrub list: the club site notices (`posted_by_email`, `ended_by_email`), plan-change logs, accepted assistant invitations, and the sent-email log `email_sends` (no clock).
- A kept placeholder's sign-in identity row may keep the old address (walk B proves it on dev; no admin method removes it).
- The Stripe email move matches the account's current address only; a customer edited in Stripe's portal is not found.
- A past-due team's open invoice is left open at Stripe after its wipe-time cancel.
- A kept name could be email-shaped if the person's own name was their email.
- No lock on the nightly run; a coach mid-close is not counted as "another coach" for step-in; no backoff for a stuck closure; staff "Make owner" accepts a suspended target; staff "Delete this person" and the wipe re-check no last-owner rule; session-end results ignored; the close-request page rotates a victim's recovery token; the public page's global limiter can be spent by one caller; an emailed-link session counts as a close link for an hour (accepted); no `confirm: true` on the in-app two-step close.

Not covered: `check:layout` skipped (a link address changed; no layout). Four unrelated tests fail in `verify:changed` (the schedules and "?" strip groups, another session's work).

## Lawyer's eye needed?

Advisable, not a gate: the kept bare name (PIPEDA 4.5 and 4.9); hold-then-delete against 4.3.8 and 4.5.3; no refund when closing ends a paid plan early (Ontario
consumer rules); retention without limits for staff and security records; Québec at the first install; whether a head coach becoming owner automatically is an
automated decision under Law 25.

## Sources

- Code read on `dev` 2026-12-15: `lib/account-close*.ts`, `lib/account-close-words.ts`, `lib/account-reachable.ts`, `lib/org-audit.ts`, `app/api/account/close-request`.
- Plan §8, §9, §11, §16; Stage 3 B/C, S3-6 to S3-8 and Stage 4 reviews in this folder.
- CASL (S.C. 2010, c. 23) ss. 1(2), 6(6) and PIPEDA schedule 1 clauses 4.3.8, 4.5, 4.9: read for earlier reviews in this index, not re-read for this one.

## Approved and frozen (owner 2026-12-16)

The owner approved the words; Terms, Privacy and Data Terms are frozen on dev as version **2026-12-16** (upcoming until a release
carries it, renamed then to the promote day). The three drafts are retired. What they held that the frozen text does not:

- **Before the promote (counts only, production):** paid coach teams with a single staff member. 0: no notice, `oldestAccepted`
  stays. More than 0: ask the owner first (a 30-day email under Terms §18 is the cautious route).
  **Counted 2026-12-16: 1, its plan cancelled. Owner ruled 2026-12-16: no advance email.** Same day, for the online payments
  release condition: 0 clubs connected live, so no Payments Terms notice (count again if the promote slips far).
- **HELD for the store-app version**, to add to the first bullet of "When an account is closed": "The app's alert address is
  removed with the sign-in, and we ask Google to delete the Firebase installation ID, which Google says it clears from its live
  and backup systems within 180 days."
- **HELD until the do-not-email clearing is built** (ask 4b), to add to the do-not-email bullet: "If you sign up again later and
  choose to get our promotional email, that choice removes the address from the list."
- **The code stays as built:** at day 14 a paid team nobody else coaches is deleted and its plan ended with no refund. Terms §8
  says so; the two change together or not at all.
- **Lawyer's eye (advisable, not a gate):** the list above under "Lawyer's eye needed?", plus whether the kept-name field the
  account holder cannot edit meets a correction request.

## `/review` of the frozen words (2026-12-16): corrections, ruled and applied the same day

**Owner 2026-12-16: all as recommended. Applied to the three 2026-12-16 files in place and re-hashed (dev only; production has
never served them), so they no longer hold a promote.** One more of the same kind was found while applying row 3 and corrected
with it: Terms §8 said "you will not be charged for the plan again"; it now says "unless you reopen your account, you will not be
charged for a new period", and that a payment that had not gone through may still be taken. Row 1 took the wording, not the build.
Since the header above was written the drafts were retired and the words registered.

| # | Where | What the text says, against what the code does | Proposed |
|---|---|---|---|
| 1 | Privacy, "When an account is closed" | "A closed account is not sent family, coach or club emails." Senders that use an address a club or team typed (dues reminders, the house-league coach copy) do not check for a closure. | "A closed account is not sent emails because of the account. A club's or team's own lists may still hold your address and email it, for example a dues reminder; ask them to remove it." (Alternative: build the check.) |
| 2 | Terms §3 | "The person whose card pays for a plan can stop it…": built for coach teams only; a club's billing is its owners'. | "…for a coach team's plan…" |
| 3 | Terms §8 | "the plan carries on as before": not if its date passed during the 14 days or its payments had stopped, and a retried payment may still be taken. | Add those three conditions. |
| 4 | Privacy | "its longest-serving head coach becomes its owner": nobody does when no head coach qualifies. | Add "where one is able to; otherwise write to us". |
| 5 | Terms §9 | "365 days from the date the plan ended" has no exception for a paid team deleted at 14 days (Privacy and Data Terms have it). | Add the one-line exception. |
| 6 | Privacy, Terms | Precision: pending invitations and the app's alert address also go at close; the typed address is held "briefly" (no timed sweep); "if an open account uses it"; a co-owner who does not pay closing emails nobody; "close at any time" has the only-owner-of-a-club condition; a paid team's deletion also waits on money still moving. | Reword each. |

**Release instruction (registry):** Terms, Privacy and Data Terms each hold TWO versions production has not served (2026-12-11
and 2026-12-16; `master` stops at 2026-12-10). The 2026-12-16 text contains 2026-12-11's. On the promote day **drop the three
2026-12-11 entries and files and rename only 2026-12-16**; renaming both would put two entries on one date. The Payments Terms
2026-12-11 is a different document and stays.
**Done 2026-12-16:** the three 2026-12-11 entries and files are dropped; 2026-12-16 is the promote day, and the Payments Terms
2026-12-11 is renamed to 2026-12-16 (same text).
