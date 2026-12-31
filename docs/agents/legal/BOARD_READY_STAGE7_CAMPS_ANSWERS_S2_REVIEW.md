# Board Ready Stage 7, Camps answers Session 2: a family's own answers, the photo answer, Decline the whole sign-up (legal read of the build)
**Last verified:** 2026-12-30 (code read on `dev`, uncommitted, held off production by `CAMPS_OPEN`; report only; no test or database run; no statute re-fetched)
**Re-verify by:** the Session 6 version (the flip); any edit to `club_camp_family_answers`, the two camp clean-up functions or the photo words; a camp child becoming taggable in Club Photos or News; first Québec club; Bill C-36
**Depends on facts:** `BOARD_READY_STAGE7_CAMPS_S3_REVIEW.md` (A2, list B); `CLUB_WEBSITE_E9_PHOTO_QUESTION_REVIEW.md`; `BOARD_READY_STAGE7_CAMPS_S6A_REVIEW.md`; `drafts/CAMPS_S5_INSTRUCTORS_POLICY_VERSION_DRAFT.md`. Not legal advice; no lawyer gate (owner rulings 2026-10-31, 2026-11-04).

## Question(s) this answers
Must-fixes in the build before camps open; the exact sentences the next Privacy Policy and Data Terms version needs for it; whether the one decline email is a service message under CASL; anything promised that the product does not do.

## Finding
**Fixed the same session (2026-12-31):** the MUST in 1 and both SHOULD wordings in 2.

**1. One MUST, in the built words** (`lib/club-photo-words.ts`, `campPhotoSavedLine`, a No):
> "Saved. {Club}'s staff and the camp's instructors are told No for {child}. To ask for a photo that's already up to come down, email {email}."

Nobody is told. No email or notice goes out (ruled, question 5). Staff see it only if they open the sign-up. An instructor sees "No photos" (never "No"), only for an accepted child, only from the day before a session to the day after it, and a camp may have no instructor. A family could rely on this and believe the person with the camera knows (PIPEDA 4.3.2, 4.8: an accurate account of what happens with the answer). Use:
> "Saved. {Club}'s record for this camp now says No for {child}. To ask for a photo that's already up to come down, email {email}."

The Yes line is accurate.

**2. SHOULDs**
- **The withdrawal route ends with the link.** `photoFoot` ("You can change it on your sign-up page until 30 days after the camp.") and `PHOTO_YOUR_SIGNUP.windowCamp` ("You can change these until 30 days after the camp.") are true, but the answer is held to day 90 and consent can be withdrawn at any time (4.3.8; E9 point 3). The words this build replaced named writing to the club. Add to both: "After that, write to {club}."
- **"A freed spot goes to the next family in line"** (`CAMP_SIGNUP_WORDS.list.declineAll.body`) is true only when the camp accepts while there are spots, or an offer ended (`club_camp_spot_freed`, mig 666). Not a legal point; say "A freed spot may be offered to the next family in line." The single Decline window ("a freed spot goes to the next child") has the same older gap.

**3. CASL: pass.** The whole-sign-up decline email answers a sign-up the recipient made, has no offer or promotion, names no child and gives no reason. Most likely not a commercial electronic message. If it were read as one, s.6(6) lifts consent only; the club's name, mailing address, reason and reply line are in the shared camp footer, as for every camp email (S3 §4). Sending none is allowed: no law requires the email, and the family's page shows each child's state. "Nothing is owed for it" is true for the rows the press ends: a row holding money is never ended.

**4. Promised against built.** Apart from item 1, nothing:
- Changes close at the end of the camp's last day and never on a cancelled camp: page, server and database agree.
- A held health answer's words are not sent to the page (`familyAnswerShown`).
- The instructor payload carries only whether to show the mark; a failed read marks every child.
- A Yes needs an owner or admin, refused on the server.
- "Changed / Answered / Cleared by the family" on a health question reaches only health readers on the club side.
- The camp's photo answer takes no website photo down and lets none up (website photos are filed under teams). The built words do not claim it does. **The published photo words do not say so**: see P-C4.

## What the product does today (what is stored; mig 684, `lib/club-camp-family-edit.ts`)
- **A changed answer or phone:** overwritten in place; the earlier value is not kept. The row keeps the date of the change (`updated_at`, `guardian_phone_changed_at`).
- **A cleared answer:** the answer row is deleted; only the question, sign-up, child and date are kept (`club_form_answer_clears`).
- **A replaced or cleared file:** the stored file is deleted at once (`dropReplacedFiles`); a row marked removed, with the family's file name wiped, stays until the clean-up. A failed storage delete leaves it to the club purge.
- **All of it** goes with the child's answers: at once on withdrawal, 30 days after a decline, 90 days after the camp (30 after a cancel). Database backups: 7 days.
- **Photo answers:** append-only (every answer kept, with the sentence, version, time, who recorded it, and for a written one the guardian's name, optional email and date); all deleted with the child's answers. No exception like the team-place No applies to a camp.
- **Audit log:** a club-recorded photo answer and a whole decline write a line with ids (and Yes or No), no child's name, kept as long as the organization. A family's own change writes no audit line.

## Recommendation
Fix item 1 before this is handed over; take the two SHOULDs in the same pass. Carry the sentences below into the one Session 6 version with S3 list B, S4 and the instructor draft. **Camps cannot open on the published 2026-12-21 words.**

### Sentences for the next Privacy Policy
**P-C1 · §5, "About a club's own sign-up questions and documents"**
Old: "The club's staff who can open its registrations can read the answers and open the files (for a club's event, see About a club's events, below)."
New: "The club's staff who can open its registrations can read the answers and open the files (for a club's event, camp or clinic, see About a club's events and About a club's camps and clinics, below)."

**P-C2 · §5, a new bullet after the events bullets, "About a club's camps and clinics"** (no old sentence; merge with S3 list B's camp bullet):
> "A family signs up without an account, and can read and change its sign-up by a private link. Everyone the club allows to open its Events can read the guardian's name, email address and phone number, each child's full name and age, the answers that are not about health, and the files attached to them. Answers and files marked as being about health open only for someone who can also open the club's registrations. Until the end of the camp's last day, the family can change its answers, files and the guardian's phone number on its sign-up page, unless the camp is cancelled. It cannot take the phone number away. We keep the new answer, not the old one. A replaced or cleared file is deleted at once. The club sees the date an answer was changed, first given or cleared, and the date the phone number was changed; nobody is emailed about it."

**P-C3 · §5, Photos, "A family's yes or no"**
Old: "Families answer on the house-league sign-up, on their own sign-up page afterwards, or on a rep tryout form, where the answer counts only if the player is accepted onto that team."
New: "Families answer on the house-league sign-up, on a camp or clinic sign-up, on their own sign-up page afterwards, or on a rep tryout form, where the answer counts only if the player is accepted onto that team."
Old: "A club's owners and admins can also record an answer, a change, or a written request not to show photos for a player on one of its rep teams or counted in one of its photos, that a parent or guardian gave the club in writing."
Add after it: "For a camp or clinic, anyone the club allows to open its Events can record a written No for a child on a sign-up, and only an owner or admin can record a written Yes."
Old: "Families are asked again each season."
New: "Families are asked again each season, and at each camp or clinic."

**P-C4 · §5, Photos, a new point after "A family's yes or no"**
> "**A camp or clinic answer is for that camp only.** It tells the club and its instructors whether the family has said yes. Website photos are filed under teams, so a camp answer neither puts a photo on the website nor takes one down. To have a camp photo taken down, email the club."

**P-C5 · §5, "Who sees the answers"**
Old: "The club's owners and admins, and the people the club allows to manage its news and photos, see which players' families have said yes or no, for every team."
New: "The club's owners and admins, and the people the club allows to manage its news and photos, see which players' families have said yes or no, for every team. A camp or clinic answer is different: everyone the club allows to open its Events sees each child's Yes, No or No answer, with the day and who gave or recorded it, and the camp's instructors see only a \"No photos\" mark unless the answer is Yes. A blank answer counts as no."

**P-C6 · §9, "The answers to the photo question"**
Old: "are kept with the sign-up, tryout sign-up or team place they belong to, and deleted with it or with the organization."
New: "are kept with the sign-up, tryout sign-up or team place they belong to, and deleted with it or with the organization. A camp or clinic answer is deleted with that child's other camp answers."

**P-C7 · §9, the camp bullet Session 6 writes** (add):
> "A child's answers, files, document ticks and photo answer, and the dates of any answer the family cleared, are deleted at once when the family withdraws the child, 30 days after the club declines them, and otherwise on the camp's usual day. Our routine database backups keep a copy for up to 7 days. The club's audit log keeps a line when someone at the club records a photo answer or declines a sign-up, with no child's name."

**P-C8 · camp emails** (with S3's reword of "only when someone presses a button" and S6A's move sentence):
> "If the club declines your whole sign-up, it can send one email for all of it, or none. Your sign-up page shows each child's sessions either way."

**Instructor draft (next version of `CAMPS_S5_INSTRUCTORS_POLICY_VERSION_DRAFT.md`), P-I2 and D-I1**
Old (P-I2): "whether the child has a health answer other than \"no\","
New: "whether the child has a health answer other than \"no\", or one the family has changed or cleared, a \"No photos\" mark unless the family has said yes to photos (never which answer, or who gave it),"
D-I1, after "the answers you mark \"An instructor may see this answer\"": "and a \"No photos\" mark unless the family has said yes".

### Sentences for the next Data Terms
**D-C1 · §12**
Old: "The answers families give to the photo question are readable inside your organization only by its owners and admins and the people you allow to manage your news and photos."
New: "The answers families give to the photo question are readable inside your organization only by its owners and admins and the people you allow to manage your news and photos, except a camp or clinic's: everyone you allow to open your Events can read each child's answer on the sign-up, and the camp's instructors see a \"No photos\" mark unless the answer is Yes. Anyone who can open your Events can record a written No for a camp child; only an owner or admin can record a Yes. Record only what a parent or guardian gave you in writing, and keep the writing."

**D-C2 · §12**
Old: "inside your organization they are readable only by the people who can open its registrations, except an event's sign-ups (below)"
New: "inside your organization they are readable only by the people who can open its registrations, except an event's sign-ups and a camp or clinic's (below)"
New paragraph after "An event's sign-ups…":
> "**A camp or clinic's sign-ups** are readable by the people you allow to open your Events: the guardian's name, email address and phone number, each child's name and age, and the answers and files that are not about health. Health answers and files open only for those who can also open your registrations. A family can change its answers, files and phone number until the camp's last day ends. The earlier value is not kept, and the sign-up shows the date of the change. If your organization needs what a family said before, note it in your own records."

**D-C3 · §11**, the camp bullet Session 6 writes: the same clocks as P-C7.

## Sources
- Code: the Session 2 diff (mig 684, `lib/club-camp-family-edit.ts`, `club-camp-admin-server.ts`, `club-camp-instructor-server.ts`, `club-photo-answers.ts`, the three words files) read 2026-12-30.
- `lib/legal-documents/privacy/2026-12-21.md` §5, §9; `data-terms/2026-12-21.md` §11, §12.
- PIPEDA Schedule 1 and CASL s.6 points rest on `PRIVACY_POLICY_REQUIREMENTS_PIPEDA.md`, the E9 review and S3 §4 (not re-fetched).

## Lawyer's eye needed?
Flag only, no gate: one Yes on a camp sign-up with no place the product enforces it (the club's own honouring is all there is); a team-limited person with Events reading every camp child's photo answer and phone; Québec, before the first Québec club.
