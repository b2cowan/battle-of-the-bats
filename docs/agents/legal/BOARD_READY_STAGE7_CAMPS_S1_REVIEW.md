# Board Ready Stage 7, Session 1 drawing: camps and clinics (asks C1 to C18), read against the law and our published words
**Last verified:** 2026-12-17 (drawing `docs/projects/active/BOARD_READY_STAGE7_CAMPS_S1_DRAWINGS.html` read in full, including the ASKS block; published Privacy, Data Terms and Terms `2026-12-16` read at the cited lines; `lib/legal-acceptance-rules.ts` read; no statute re-fetched, CASL and PIPEDA points rest on the earlier reviews named below; nothing is built)
**Re-verify by:** the Stage 7 build prompt; the owner's rulings on C5, C12c and C13; the first Québec club; Bill C-36; the first production run of the camp clean-up
**Depends on facts:** `BOARD_READY_STAGE5_7_EVENTS_CAMPS_REVIEW.md` (F1 to F8), `BOARD_READY_STAGE5_P4_SESSION4B_REVIEW.md` (no attendee name in a family email), `CASL_LATE_BILL_EMAIL.md`, `CASL_MEMBER_INVITE_EMAILS.md`, `MINORS_IMAGES_AND_CLUB_FEED.md`, `BOARD_READY_STAGE3_PEOPLE_DOCUMENTS_REVIEW.md`, `docs/agents/accounting/RECORDS_RETENTION_AND_LOCATION.md`

## Age (ask C12a)
Terms 2026-12-16 §3 and Privacy §8: every account holder confirms 18 or older (or the age of majority where they live) and "we do not knowingly let a child create an account". The confirmation is one tick at every account door, stored word for word (`lib/legal-acceptance-rules.ts:56`, `ACCEPTANCE_BOX_TEXT`); coach invitations post to the coach sign-up door, so an invited instructor who makes an account goes through it. Nothing verifies age. C12a (club ticks "is 18 or older"; instructor ticks "I am 18 or older") is consistent with that and is the same strength as the account's own tick, no more. It protects us only while no club types a known under-18 as 18+. A 16 or 17-year-old junior leader stays out; that is the right v1 and the Terms need no change.

## MUST-FIX on the drawing
1. **The offer and lapse emails name the child, and the offer email lacks the club's contact line.** Privacy §5 and Data Terms §12 say no email names anyone coming; Session 4B's MUST was "no attendee's name in a family email". Subject becomes "A spot opened in Week 1 of Summer skills camp"; body "A spot opened for a child on your sign-up in Week 1" (the sign-up page says which child). Lapse: "The spot you were offered in Week 1 was given to the next child" (no name). Add the club's contact line and a Reply-To to the club (CASL s.6(6) lifts consent only, not the identification duty; `CASL_LATE_BILL_EMAIL.md`). The offer is still a service message (it completes a waitlist the family asked to join) while it carries nothing else.
2. **Question editor: "Health: Only people who open Events read it."** The published sentence is "readable only by those who can also open your registrations". Change to "Only people who open both Events and Registrations read it."
3. **Instructor roster and "never sees" list.** Add "children still to review, waitlisted, offered, declined or withdrawn, and any file". The roster frame shows Theo Grant and Zoe Marsh, who tab 5 has on the Week 1 waitlist; the roster is accepted children of that session only.
4. **Health question helper line tells the family too little.** "Riverdale Minor Ball's camp staff can read it" must follow the per-question switch. Marked: "A health answer. Riverdale Minor Ball's staff, and your child's instructor on the days of the camp, can read it." Not marked: "A health answer. Only the staff at Riverdale Minor Ball who run sign-ups can read it."
5. **Photo line: "you can change it later on your sign-up page" is false** once the link ends (30 days after the camp) and the answer is deleted with the sign-up (90 days), while Privacy §9 keeps a placed photo while it stays on its page. Words: "…and you can change it any time by writing to Riverdale Minor Ball." (the club-records-a-No-from-writing path exists, Privacy §9). The ruling in ask O4 below decides what the cleared answer does to a placed photo.
6. **Receipt sentence breaks tab 7's own banned words** ("income tax receipt", "child care claim"). Use "This is a receipt for camp fees. It is not a donation receipt." and take any further sentence from `/accounting`.
7. **The receipts-only page ("Your receipts") lists a child's full name with no stated link life.** It lasts 30 days like Your sign-up, is re-sent by Email me my link (email names no one), no name in the URL, nothing cached.

## SHOULD
- A child the page refuses (Leo, born 2021): the date of birth typed is not kept.
- Date of birth never on Your sign-up or in any email; Stripe's description carries the camp name and the reference, no child's name.
- Family withdrawal clears health answers and files at once (what events promise today); a club decline waits 30 days (the club can undo). Say exactly that in the policy.
- The opening record: log the guardian-phone tap too, best effort, never blocking a call; give the opening record its own clock (it must not vanish with the sign-up at 90 days if a complaint comes later); record names the instructor, the time and the session, no child's name or health text.
- Failure frame: keep the phone tap working and add "If a child needs help now, call 911." Fail closed stays for the health answer.
- "H" appears only when an instructor-marked answer is not blank or "No". Roster and sheet sent no-store; a short sign-in session.
- Guardian line for several children: "I am the parent or legal guardian of each child on this sign-up, or have their authority", stored with its words, version, who and when, no IP.
- Waitlist words on the sign-up page: "If a spot opens we will email you. It is yours for 3 days." (puts the offer inside what the family asked for).
- The amber "screening missing" line shows only to people who can see People's status; Instructors count as a role for People's 12-month file clock; the invite email's words drawn before build (member-invite pattern).
- "Instructors must be 18 or older", not "adults".

## Asks where I would pick differently
- **C5: B (birth year only).** The check is a birth-year check; the instructor needs a rough age. Earlier review F3 said the same. A is lawful (house league asks it) but needs the Privacy sentence "we ask for no date of birth" cut for camps.
- **C13: A with a limit.** Policy says the payer's name stays for the life of the organization; a child's full name beside a camp, its dates and venue is a step past that. Keep the child's name for six years after the end of the camp's calendar year (the club's books period, `RECORDS_RETENTION_AND_LOCATION.md`), then clear the name; receipts after that carry the payer only. B is the minimum-data choice if the owner prefers.
- C12c A, C7 A (with MUSTs 2 and 4), C9, C10, C16 and C18 agree.

## What I cannot settle: owner asks
- O1 the child's-name clock on the paid record (six years proposed).
- O2 the instructor's sign-in strength (two-step required, as a club may require?) and a shared or lost phone.
- O3 where the opening record lives and how long it is kept.
- O4 a camp photo Yes or No: kept for the photo's life (as the team No exception is) or cleared with the sign-up and the placed photo comes down.
- O5 whether 16 and 17-year-old helpers ever get a limited view (would need Terms §3 and Privacy §8 rewritten; not recommended).
- O6 Québec: Law 25 for a child under 14 and the French rules; statute text not read; trigger is the first Québec club.

## Public page counts
"17 spots left" and "Full · waitlist open" are fine if computed live at read, never cached long. No waitlist length, no instructor name, no child on any public surface (drawn). The line "Riverdale Minor Ball accepts each child" keeps "spots left" honest while sign-ups await review.

## Policy sections owed
- **Sessions 2 to 4, one version dated the promote day, in force before camps open:** Privacy §5 (About a club's events: a camp sign-up holds a child's full name, birth year or date of birth, guardian phone, sessions, state, waitlist order and offer; strike "we ask for no date of birth" and "first letter of the last name" for camps; the offer and lapse emails; file questions and document ticks on a camp form; the camp photo question), §6 (Stripe row), §9 (a camp bullet: 90 days after the last day, a decline or withdrawal, a never-placed child 30 days after the last day, the paid record and its child's name and clock, receipts page, photo answers). Data Terms §11 and §12 to match. Payments Terms: a new version naming camps and events and a deposit (every connected club is asked to agree again; count them on release day). Terms: a carrier file only. Subprocessors: none. The retention sentence waits for one clean production run of the camp clean-up (counts only). Notice email per the release-day count of account holders (§13), as the 2026-12-04 precedent.
- **Session 5, its own version, in force before the first instructor signs in:** Privacy §3 and §5 (the instructor as an account holder, what they see, each opening recorded and its clock, attendance ticks), §9; Data Terms §12; the club's own openings recorded.

## Lawyer's eye needed?
Flag only, no gate: a parent's tick as a child's waiver; instructor access to a child's health answer; the child's name on a kept receipt; Québec. The owner decides when.

## Junior helpers (added 2026-12-17; tab 8, asks C12a and C12d; report only, nothing built)
**Finding.** A helper of any age as a drawn name on a session is lawful: the club collects, we store for it, the parent's consent is the club's to get (Privacy §8; Terms), and the reminders carry no offer (not CEMs). The fault is in what People does with a parent's email.

**What the code does.** People keeps one row per email per club (`supabase/migrations/626_a_club_lists_the_people_who_help_run_it.sql:66`) and has no age or under-18 field. Adding a second person at an address already listed adds the role to the first person's row (`lib/club-people-server.ts:512-520`). A seat that arrives at that address joins the row and attaches its account (`lib/club-people-model.ts:171-186`), and that account can then open the row's files in "Your documents" (`lib/club-people-own-server.ts:41-60`). So a teen entered with a coaching parent's email becomes the parent's row; a second sibling cannot be added; a parent who joins staff later takes on the teen's name and documents, screening status included. Reachable today through Add a person, whose hint already asks for a parent's email (`lib/club-people-words.ts:277`); not checked whether any club has done it (no production rows read).

**MUST**
- **H1 (before the helper is built; the People fault goes to `/plan` now).** An under-18 person is never matched by email: not merged on Add or import, never joined to a seat, never given an account. Add a person gains a tick "Under 18"; the email becomes "Parent’s email (optional)" with the hint "Used only for reminders about their documents." Drawing hint "For anyone under 18, People takes a parent’s email." becomes "For anyone under 18, tick “Under 18”. A parent’s email is optional."
- **H2 (words).** "Jake gets no email" is untrue once helpers owe a document: the daily reminder (`lib/club-people-reminders-server.ts:73`, `:147`) and "Email everyone who needs a document" reach the address in People. Window line: "Adding Jake here sends no invite and gives no sign-in or children’s information. If you ask helpers for a document, reminders about it go to the email in People. Jake’s name shows on Week 2 for your staff and its instructors." Explain bullet "**Gets nothing**" becomes "**No camp access**".

**SHOULD**
- The session assignment makes a People role that ends after the last session, so the file clock starts; "Delete this person" also takes the name off sessions.
- Drop "and passes on what a helper needs to know" (it invites passing a child's health answer to a teenager; no published words cover it): "The instructor ticks Here."
- C12a fourth choice: it also rewrites Data Terms §12 ("Children don’t hold FieldLogicHQ accounts"), not only Terms §3 and Privacy §8. Still not recommended.
- Do not use a police or Vulnerable sector check as the helper example; whether an under-18 can get one was not checked.

**Policy owed**
- **Next dated version (with Sessions 2 to 4; owed already, since People takes under-18s today),** Privacy §5 "About the people who help run a club": "Some of them may be under 18, for example a high school student who helps at a camp. A club may enter a parent’s or guardian’s email address for them, and any email about their documents goes to it." Data Terms §12: "If you list someone under 18 among the people who help run your organization, get a parent’s or guardian’s consent where the law requires it."
- **Session 5 version:** Privacy §5: "A club can put a helper’s name on a camp session. The club’s staff and that session’s instructors see it; it is never on a public page. A helper gets no access to the camp through it." Add "under 18 has no FieldLogicHQ account" only once H1 is built. §9: how long the name stays on the session (the build decides; write it then).
