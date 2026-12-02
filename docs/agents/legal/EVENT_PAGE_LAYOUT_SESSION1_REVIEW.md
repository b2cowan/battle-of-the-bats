# A taken-off club-event sign-up keeps its names (migration 586) — /legal review
**Last verified:** 2026-12-02
**Re-verify by:** the build of "Remove now" (if ruled); the next Privacy / Data Terms version; first Québec club; Bill C-36
**Depends on facts:** `LEGAL_FACTS.md` (club event sign-ups, row "About anyone signed up for a club's event"; its "at once on delete or take-off" clause is now stale, see Finding 1); the 2026-12-01 Privacy, Terms and Data Terms versions are the ones in force (frozen files, shas at `lib/legal-documents.ts:95`, `:106`, `:144`)

## Question(s) this answers
The owner's rulings 3 and 7 ("Part 4 follow-up: the event page", `BOARD_READY_PLAN.md`; build prompt `EVENT_PAGE_LAYOUT_BUILD_PROMPT.md` Session 1) stop deleting the people and contact when a club takes a sign-up off the list. Migration `586_a_taken_off_signup_keeps_its_names.sql` keeps them until the ordinary clean-up (`club_event_signup_sweep`: 90 days after the event's last day, 30 days after a cancel, whatever the sign-up's state, mig 581:1248-1276), still deletes the answers (health included) at once (586:53, :101-103), and stores the display name of whoever pressed the plain Take off (`taken_off_by_name`, 586:29-30, :110). Does it break a promise, and is it defensible?

## Finding

### 1. MUST: Privacy 2026-12-01 §9 promises "deleted at once" for a take-off
`lib/legal-documents/privacy/2026-12-01.md:363-368`, the Event sign-ups bullet: "When the club takes a sign-up off its list, or deletes the event, the names, contact and answers are deleted at once." After 586 that is false for a take-off (true for an event delete, which still cascades). A policy that promises what the product does not do is a defect. The file is frozen and served, so the fix is a **new dated Privacy version**, not an edit.

Replace lines 365-367 ("When a family ends its sign-up … deleted at once.") with:

> When a family ends its sign-up, its answers are deleted at once, and the names and contact stay on the club's list until that date. When the club takes a sign-up off its list, its answers are deleted at once, and its names and contact stay under "Taken off" or "Refunded" until that date, so the club can tell a family why they are not on the list and keep its record of a refund; for a plain take-off the club also keeps the name of the staff member who pressed it, and that goes on the same date. When the club deletes the event, the names, contact and answers are deleted at once.

Everything else in the bullet (the 90/30 clock, the count the club keeps, the downloaded copy, backups within 7 days) stays true.

### 2. MUST: Data Terms 2026-12-01 §11 says the same
`lib/legal-documents/data-terms/2026-12-01.md:136-138`: "Event sign-ups are deleted 90 days after the event's last day, or 30 days after you cancel the event if that comes first, and at once when you take a sign-up off the list or delete the event." Replace with:

> Event sign-ups are deleted 90 days after the event's last day, or 30 days after you cancel the event if that comes first, and at once when you delete the event. When you take a sign-up off the list, its answers are deleted at once and its names and contact stay until that same date. After the deletion you keep only the count of people who were coming. Download what you need before then.

Data Terms have no version of their own (they move with the Terms), so the Terms get a new dated file too, text unchanged (precedent: the 2026-11-28 sponsorship version, index row "Sponsorship addenda").

### 3. Version mechanics (the build session's, not mine)
- New Terms, Privacy and Data Terms files under one date, copied from `2026-12-01.md`, edited as above, sha256 registered; the subprocessor list and the Payments Terms do not change (Payments Terms never mention a take-off).
- **The version must be in force on the day the build that carries 586 reaches production** (Privacy §13: "usually takes effect on the day the change it describes goes live"). The 2026-12-01 texts match production today, so nothing is false while 586 is dev-only.
- **Minor, in my reading:** §13 asks for an email and consent only when information is used "in a new way" or shared with "a new kind of company". Same data, same purpose, never longer than the clock every other sign-up already has. `oldestAccepted` stays 2026-11-22; no re-acceptance. The owner may still choose to tell clubs (owner call A).
- Nothing retroactive: a sign-up taken off before 586 had its names deleted then, which is what the 2026-12-01 text promised; the migration's own comment says so (586:35-37). Counts-only check on promote day is unnecessary.

### 4. SHOULD: the club's take-off windows say "names", the product keeps the contact too
- `lib/club-event-refund-words.ts:194-195` (`club.takeOff.names`): "The names stay under {where} until this event's sign-ups are removed." → "The names and contact details stay under {where} until this event's sign-ups are removed."
- `lib/club-events-words.ts:240` (`whosComing.window.takeOffBody`): "Their names stay under Taken off until this event's sign-ups are removed." → "Their names and contact details stay under Taken off, with the name of who took it off, until this event's sign-ups are removed."
- The help article already says "names and contact" (`lib/help-content/org.tsx:2977`); it should also say "with who took it off", which the view pill line (`:2974`) already does. Fine as is.

### 5. SHOULD: a way to answer "please delete us now" (owner call B)
After 586 a family the club took off keeps first names (a child's last initial only, per Privacy §5 :96-97), the contact's name and email for up to 90 days with no per-sign-up delete on screen. The only quicker route today is deleting the whole event. Data Terms §10 (`:119-123`) already routes a member's deletion request to the club, and for a child's record to "your organization's owner asks us". That is a stated route, so I do not call it a must-fix, but a one-press "Remove now" on a taken-off sign-up (club only, asks first, removes the row) would make the retention clearly proportionate. Without it, tell the club in the help article which route to use.

### 6. OK: the retention itself is defensible
- **PIPEDA Schedule 1** (statute text not re-opened this review; clauses 4.4, 4.5, 4.5.2-4.5.3 are the retention rules): keep personal information only as long as needed for the purposes identified, with a maximum period, then destroy it. Purposes: the club tells a family why they are not on the list, and keeps its refund record. Both are the club's own event administration, identified in the policy (§5, §9 above), reasonable under s. 5(3), and the club is the organization responsible; we are its service provider (`LEGAL_FACTS.md` roles).
- **Proportionality:** the worst case is no worse than a sign-up the club never touched, which the published 90/30-day clock already keeps. The sensitive part (health answers, every answer) still goes at once. No email reaches the contact (`tests/unit/event-signup-taken-off-readers.test.ts`; `lib/club-event-signup-server.ts:800`, `:839`), so the address is held, not used. Exports carry only sign-ups still coming (`lib/club-event-whos-coming.ts`, per that test).
- **The family's own page** carries no one: `lib/club-event-signup-server.ts:489-491` returns no people for a taken-off sign-up and `components/public/YourEventSignup.tsx:68-75` shows only "{club} took this sign-up off the list." (`lib/club-event-signup.ts:281`) and the club's address. No promise made there.
- **Québec Law 25:** not in play yet (Privacy §14: not offered in Québec). The same destroy-when-the-purpose-is-achieved idea applies when it is; this design is consistent with it, and a family's right to ask for deletion is where Finding 5 would bite first.
- **Paid events:** the payer's name and email already stay on the payment record (ruling 1, `lib/club-event-money-server.ts:8`), so the sign-up row's names add little for a refunded family; for a free event they are the only record. Both end at the same clock or later; the payment record's own life is a separate, older question (Session 5 list).

### 7. OK: the staff member's name
Keeping the display name of whoever pressed Take off is proportionate: it records who made a decision about a family, it is a staff member's name in the club's own record (not shown to the family; see Finding 6), and it is **bounded**, because the column lives on the sign-up row and goes with it at the clean-up. That is better than a refund's `started_by_name`, which stays with the payment. "Kept as written even if they leave the club" is therefore for 90 days at most. It adds one more place a person's name sits in club records, so it belongs on the list in `ACCOUNT_DELETION_AND_RECORDS.md` if the owner builds "close an account"; no action now. Privacy §5 :44 ("records of changes … who changed") covers it in general; the replacement sentence in Finding 1 names it.

### 8. OK: the family-facing words I checked
- Sign-up form notice: only the club's own privacy link (`components/public/ClubEventSignupForm.tsx:302`); no retention sentence to break.
- Paid form line `lib/club-event-paid-words.ts:99`: "The names and answers of the people coming are deleted 90 days after the event." Still true (answers may go sooner, never later).
- Take-off emails (`lib/club-event-refund-words.ts:79-92`) say nothing about data; no change.
- `lib/club-events-words.ts:57` (event delete takes its sign-ups with it at once): not changed by 586; not re-checked in the database this review.

## Recommendation
Ship 586 only with the new Terms, Privacy and Data Terms version in force (Findings 1-3), apply the two window sentences (Finding 4), rule on "Remove now" (Finding 5). No lawyer needed for any of this.

## Owner calls
- **A.** Minor version with no email to clubs (recommended), or tell clubs anyway.
- **B.** Build "Remove now" on a taken-off sign-up now, later, or never (and rely on the Data Terms §10 route).

## Sources
- Personal Information Protection and Electronic Documents Act, Schedule 1 (4.4, 4.5), s. 5(3): laws-lois.justice.gc.ca (cited from the index's earlier privacy topics; not re-opened 2026-12-02).
- The product's own texts and migration cited above, read 2026-12-02.

## Lawyer's eye needed?
No gate. If one is ever asked: whether keeping a taken-off family's names and contact for the clean-up window, rather than deleting on request, is reasonable for children's information.
