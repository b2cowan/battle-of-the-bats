# Club Website Stage 3 (photo shelf, the family's photo question, the first public photo places): read BEFORE the drawing
**Last verified:** 2026-11-27
**Re-verify by:** 2027-11-27, or sooner on any of: the Stage 3 build prompt; the Supreme Court's judgment in file 41538; Bill C-36 passing second reading; the first Québec club; the guardian tier switched on; a player photo about to go public (re-read the published sentences below first).
**Depends on facts:** FieldLogicHQ is a service provider to the club for children's information; the club decides to publish; guardian tier off; no Québec customer; production serves Privacy / Terms / Data Terms **2026-11-24** (promoted 2026-11-23); the sponsorship versions **2026-11-28** are frozen in the working tree (owner approval 2026-11-27, commit `0e623ba54`) and not yet served.

Not legal advice and not reviewed by a lawyer. Builds on `MINORS_IMAGES_AND_CLUB_FEED.md`, `CLUB_WEBSITE_STAGE0_RULINGS_REVIEW.md`, `CLUB_WEBSITE_E9_PHOTO_QUESTION_REVIEW.md` (not re-researched). No professional review is a gate (owner 2026-10-31, 2026-11-04). Owner rulings C6, C8 (softened), A8, A12 (middle path), A14, A15, A16 and E9/P1-P5 are taken as given.

## 1. Did a re-verify trigger fire? (checked 2026-11-27)
- **Bill C-36:** LEGISinfo shows "At second reading in the House of Commons"; first reading 2026-06-15, no second-reading activity. Not fired.
- **SCC file 41538 (Facebook v. Privacy Commissioner):** docket shows hearing 2026-03-19, "Decision reserved", latest entry 2026-07-03 (lock-ups), no judgment. Not fired. A 2026-03/04 trade report says the bench sounded sympathetic to the Commissioner; that bears on meaningful consent for our words, not on this stage's shape.
- **OPC:** no new 2026 finding on photos; #2025-005 (2025-11-25) still the closest. Children's Privacy Code final report is 2026-10-20 (already read). Not fired.
- **Québec / guardian tier / Meta terms:** no Québec customer and tier off (`LEGAL_FACTS.md`); with A12's middle path nothing is loaded from Meta, so a Meta terms change cannot bite. Not fired.
- **Stage 3 build prompt:** not yet; the drawing is first. This file is the pre-drawing read; the build prompt re-reads it.
- **Published text:** re-read below. The 2026-11-27 approval and the 2026-11-28 files change nothing about photos.

## 2. Published and approved text
- **Served on production:** 2026-11-24 (Terms, Privacy, Data Terms; Payments Terms 2026-11-24). **Approved 2026-11-27** (`0e623ba54`): Payments Terms 0.4, Privacy 0.3, Terms 0.2, which became the four frozen `2026-11-28.md` files, **uncommitted, registered in `lib/legal-documents.ts` (`current` 2026-11-28), publishing with the sponsorship release**. They add sponsors, a sponsor's page and Stripe card words. A search of all four for "photo", "picture" and "image" finds nothing. **Verdict: not at all.** The 2026-11-28 Privacy only adds sponsors' "names, logos and websites" to the public list and a sentence that a logo "can still be opened by someone who has its web address after it comes off those pages" (`privacy/2026-11-28.md:181-183`). That sentence is a warning for photos too (see 3, item 1).

## 3. Sentences that block a public player photo (line numbers in the 2026-11-28 files; the 2026-11-24 files carry the same words at lines 221, 160, 138, 38)
| Where | Sentence | Blocks? |
|---|---|---|
| `privacy/2026-11-28.md:244` | children's information "is never shown on public pages" | **Yes** (a recognizable child's photo is children's information) |
| `data-terms/2026-11-28.md:141` | same words, §12 | **Yes** |
| `privacy/2026-11-28.md:180` | "does not show a player's name, date of birth or roster on any public page" | Probably (a full-team photo is arguably a roster); fix anyway |
| `data-terms/2026-11-28.md:38` | "We never show a player's name, date of birth or roster on a public page" | Same; it is a headline commitment |
| `terms/2026-11-28.md:75-77` | "Do not publish personal information about a child beyond what those features are designed to show" | No, but photos are not named; add them |
Also owed: Privacy §3/§5/§9 (the answer record, uploaded photos, the 12-month clock; `:80` "About players" bullet), Data Terms §12, Terms §4/§5 "your responsibilities". The sponsorship versions do not touch any of it.
**Notice:** Privacy §13 (`:376-380`) says a new use of information is emailed to account holders **before** it takes effect. A photo is a new use of children's information, so the email is owed; Terms §18 (fresh acceptance only for a change that cuts rights or raises price) does not require anyone to accept again. Data Terms change only with a Terms version.

## 4. Draft replacement wording (DRAFT FOR THE OWNER; not approved, not in any frozen file)
- **Data Terms :38:** "We **never show** a player's name, date of birth or roster on a public page. One thing differs: a photo. Your organization may choose to publish a photo filed under a team or a camp. We show it only while the parent or guardian of everyone your organization says is in it has said yes for that team or camp, we never put a player's name beside it, and it comes off your website as soon as an answer changes."
- **Data Terms :141 and Privacy :244:** "...is never shown on public pages, except a photo your organization chooses to publish on the terms in §4 (Privacy: §5)." Privacy :180 gets the same exception sentence.
- **Privacy §5 / §9:** "**Photos.** A club's coaches can send photos of their own team to the club. We take the location and device details out of each picture when it arrives. Nothing is public until the club chooses it. A family's yes or no to photos is recorded with the sign-up (the sentence shown, its version, when, and whether the family or the club recorded it). We delete a photo that has not been shown on a page for 12 months, and a club can delete one at any time; we keep no backup copy of uploaded files."
- **Terms "Public pages" (:75):** add "and photos", then: "You are responsible for who is in a photo you publish, for having the right to publish it, and for taking down what you posted on your own social media pages when a family withdraws its yes."

## 5. What the drawing must show (new, beyond the earlier reviews)
1. **"Hides at once" is only true if the file is not public.** The banner and logos use a public bucket address (`getPublicUrl`, `app/api/admin/org-hero-banner/route.ts:69-70`); Privacy 11-28 already admits a hidden logo "can still be opened by someone who has its web address". For a child's photo that is not acceptable. Serve photos through a route that checks the rule on every request (private bucket, like uploaded documents), or the drawn words cannot say "right away". Also: no search-engine image indexing, filenames replaced (a name can sit in the original), alt text and captions never a child's name.
2. **Where a photo can go, said before the yes.** The E9 words cover the club's website and its own social pages. Add to the question's help line: "Once a photo is public, copies other people save can't be taken back." (4.3.8: the implications are told at the yes, not only at the no.) Never: sponsor places, posters, share previews (the banner and team photo stay out of `og:image`), downloads, any email or push.
3. **The sender's tick.** One required tick in the send window: "I took these, or have the right to send them, and the players in them are from this team; anyone else is in the background." No names in a caption. Sending publishes nothing.
4. **Who may take a photo down.** The club admin: deletes, acts at once. Any staff member of that team: a "Hide" (reversible, protective), never restore or delete. A family: the public line "Want a photo of your child taken down? Contact {Club}" works only if the club shows a public contact, so **no photo shows for a club with no public contact**. FieldLogicHQ staff keep the Terms line-191 power (needs a staff route; F2 in `MINORS_IMAGES_AND_CLUB_FEED.md`).
5. **Blocked, honestly.** The sender and the admin see "Not shown yet: someone in it hasn't said yes" and a count, never a family's name or answer on a screen coaches can all open. The admin may see which player blocks (the club already holds the answer). Nothing nags a family.
6. **Rep door.** Guardian tier off: a rep family can answer only on the tryout sign-up form; a coach-typed player has no answer, so no photo that includes them ever shows. The drawing says this on the shelf ("no answer on file") and does not hide the club-recorded written yes (marked "recorded by the club", who, when). Ship the rep photo only when families can answer, or accept an empty rep page.
7. **Photos under no team** show no recognizable player; the admin's tick says so. The banner follows the same rule: a banner is either a no-recognizable-player picture or tied to the teams or camp in it and then blocked like any other. It must have a plain fallback when blocked, and a phone crop can only remove people, never add.
8. **Adults.** Players carry the answer. An adult who is the subject (a coach holding the trophy) has no answer in our record. Recommend: adults are background-only unless the person chose to show themselves (the existing "coaches who choose to show theirs" model); no sponsor, parent or official as the subject.
9. **The 12-month clock.** Define "unused" as "not showing on any page"; show each shelf photo's "clears on {date}". Do not email anyone about it. A photo hidden by a family's no starts the same clock; ask the owner for a shorter one (Q3).
10. **No AI on photos.** Data Terms `:36` says Customer Data is "never given to an AI service": no automatic face tagging, captioning or sorting. No use of a club's photos in our own marketing or demos (Data Terms `:35`).
11. **CASL.** Telling a coach "On the site" (a status notice to the club's own staff about a photo they sent) is most likely not a CEM, and nothing is owed, as long as it carries no offer, plan or price line and no "share this on your account" prompt; in-app is simplest. Do not email families "your child's photo is up"; their sign-up row is the notice. No email at all to a visitor.

## 6. Owner questions (recommendation first)
- **Q1. Version before first public player photo.** A: ship the new Privacy and Data Terms (and Terms) version, with the Privacy §13 email, before any photo shows; the photo features stay behind a switch until then. B: bundle with the sponsorship release. (A: the sponsorship version is frozen and needs its own timing.)
- **Q2. Photos served through a checking route (private storage).** A: yes. B: public address plus the "can still be opened" sentence (not recommended for children).
- **Q3. Clock for a photo hidden by a family's no.** A: 90 days, then removed; B: the same 12 months.
- **Q4. Adults as subjects.** A: background only unless the person chose to show themselves. B: the sender's tick only.
- **Q5. Who sees which player blocks a photo.** A: admin only; B: everyone who can send.
- **Q6. A parent who writes to us, not the club.** A: we forward it to the club and, if the club does not act within 10 days, staff hide the photo under Terms line 191. B: forward only.

## 7. Lawyer's eye (flags only)
1. Whether "the club says who is in it" is enough where the club gets it wrong; what we owe a parent who writes to us.
2. A coach, not the club, as the photographer: ownership and the licence the club needs.
3. Adults as subjects and the sender's authority to hand over a photo.
4. A club-recorded paper yes (carried from earlier reviews).
5. Whether the pre-use email under Privacy §13 is enough for this change.

## Sources
- LEGISinfo, Bill C-36 (45-1) — accessed 2026-11-27
- SCC docket, file 41538 — accessed 2026-11-27
- OPC, PIPEDA Findings #2025-005 and Children's Privacy Code final report (2026-10-20), news and search listing — accessed 2026-11-27 (no new finding seen)
- The published files named above, read 2026-11-27; the rest as in the three earlier topic files.

## 8. The finished drawing (2026-11-27)
Read: `docs/projects/active/CLUB_WEBSITE_STAGE3_DRAWINGS.html`, all 12 tabs and the ASKS array, against §5 items 1-11, Q1-Q6 and E9/P1-P5. No law re-researched. Not legal advice; no lawyer gate. **Met as drawn:** 1 (private storage, check on every request, filenames ours, no name in alt text), 2 (the "can't be taken back" sentence is on every question), 3 (sender's tick, with C8's softened words), 4 (club deletes, coach hides one-way, parent line, staff route named in Q6), 5 (sender sees only "someone in it hasn't said yes"), 6 (rep door, "no answer on file", "Recorded by the club" with who and when), 9 (clock defined, "clears on" shown, nobody emailed), 10 (guard test: no AI; demos use drawn pictures), 11 (every status is on a screen; no email anywhere).
**MUST-FIX (blocks the build prompt):**
- M1 **Tryout form bundles the optional question into the required card.** Tab 3 puts it inside "Before you submit, please confirm", under two required ticks (the house league card was given its own card for exactly this reason). It also sits in a selection setting. Own card, titled "Photos, if this player makes the U13 Ospreys · optional", plus the line "Your answer has no effect on whether {player} makes the team." The coach and tryout evaluators must not receive the answer (guard test).
- M2 **"A name is never shown with a photo" is a promise about the club's own social pages.** We cannot keep it there. Replace the fixed words with: "{Club} may show team photos on its website and on its own social media pages. Anyone can see them. On the website a name is never shown with a photo, and photos are never used on posters, sponsor pages or share images. {Club} looks after its own social media posts. Once a photo is public, copies other people save can't be taken back."
- M3 **The saved line promises the club's behaviour.** "Kestrel Bay will take down any of its own social media posts that include Ava" becomes "Saved. {Club}'s website stops showing photos that include Ava right away. Posts {Club} already made on its own social media pages are the club's to take down. To ask for one, email {club email}."
- M4 **"Contact the club to change it" has no club-side control.** A tryout-form family has no Your sign-up page, and the Answers list shows no way to change a row. Every row (tryout, recorded, family) gets "Record a change", marked "Changed by the club at a family's written request"; a recorded No hides photos at once.
- M5 **"Nobody can be recognized as a player" leaves out a child who is not a player** (a sibling in the crowd) **and adults.** This is a gap in my own 5.7 wording. Replace the club's tick and the banner help with "Nobody in these photos can be recognized. A field, the clubhouse, a crowd from behind." The banner's "Upload a photo" button must file the picture on the shelf under no team with this tick and serve it through the checking route; no direct upload to the public bucket.
**SHOULD-FIX:** S1 a sender's chip "An answer changed" shows a coach that a family withdrew; use "Not on the site right now: someone in it hasn't said yes" (the same as a never-answered hold); the club still sees the name. S2 recording a written answer (R1 A) lets the person who picks photos also create the yes that unlocks them: owners and admins record, News and Photos holders see; log each record. S3 unticking a player who said no or has no answer: record who and when, and a confirm line "You are saying {name} is not in this photo." S4 add to the guard tests: noindex and no-store on the photo route; banner crop is a plain centre crop (no face detection). S5 clock wording: 12 months from sent or last shown, whichever is later; the coach's line "Photos that aren't on the site are cleared 12 months after they were sent or last shown." S6 the staff take-down route (Q6 A) is not in the build's shape (tab 11); add it or Q6 A promises a mechanism that does not exist. S7 the club's tick on recording: add "from this player's parent or legal guardian". S8 the house league question asks for a use that cannot occur until News (Stage 4); say so in the help line or hold that card until a place exists (owner call).
**Verdicts on the asks:** Q5 widened to owners, admins and News and Photos: acceptable (the club grants that permission and already holds the answers; coaches are the line that matters), provided the permission row says "and, by name, which players' families have said yes or no to photos" and the holder sees no family contact details. W1 A (the whole team counts until the club unticks): acceptable, fails closed; with S3. W3 A (drop the sponsor label): agree. F2 A (banner = no-team photos): agree, with M5. A9 B (banner on phones): legally neutral while F2 = A. W5 A (no email to earlier families): agree; an email from us would also be a new use of their addresses. D2 A: agree; the club's email must be a monitored one.

## 9. Session 3C build read (2026-11-27)
Read the built, uncommitted code (`lib/club-photo-words.ts`, `lib/club-photo-answers.ts`, `lib/club-photos.ts`, `components/public/PhotoQuestionCard.tsx`, `components/league/YourSignupPhotos.tsx`, `components/rep-teams/TryoutRegisterForm.tsx`, the three routes, the help lines in `lib/help-content/house-league.tsx`, the guard test) against the frozen provisional 2027-01-11 Privacy / Data Terms / Terms (`lib/legal-documents/*/2027-01-11.md`, the "Photos" paragraph, `privacy:176-211, :341-346, :424`) and migration 559 (`photo_effective_answer`, `photo_answers`). No law re-researched (no trigger fired today). Not legal advice; no lawyer gate. ⚠ `club-photo-words.ts` was edited while I read (the tryout foot lost its club name, "will record"); line numbers are as read.

**Design questions, answered first**
- **Optional, neither picked, blank = No: sound for a child's information.** The yes is its own optional card, never a condition of signing up (neither route refuses a blank), express (a picked Yes), the implications are told at the yes ("anyone can see them", "copies other people save can't be taken back"), and the default is the protective one. That is the #2025-005 fix. A blank is never stored; nothing is lost (the safe state is the absence of a Yes).
- **"Counts as No" + no clear-to-blank: acceptable for withdrawal.** Withdrawal is "change to No"; a No and a blank have the same effect (the rule reads the latest row at request time, so it is at once). The history is kept, which the policy says. Do not build a clear.
- **Tryout wording keeps MUST-FIX 1 / M1:** own card after the confirmations (`TryoutRegisterForm.tsx:379-384`), the "no effect" line, stored in `photo_answers`, never on the tryout row (`tryouts/.../register/route.ts:137-140`), guard test reaches the scorecard. Met, with one build rule for 3E (S-3 below).
- **Guardian email on the answer row: not proportionate for a family's own answer, and it contradicts the draft** (MUST-FIX 1).
- **Contact-email condition (`club-photos.ts:74-79`): sound.** Asked only where the family can change it; fails closed (no contact, no photo). Test clubs asked: fine.

**MUST-FIX (before the switch can go on)**
1. **The guardian's email is stored on every family row, but the draft says only a written answer keeps it.** Privacy `2027-01-11.md:188-191`: "For an answer given in writing we also keep the parent's or guardian's name and email address". Code stores it on each family row (`club-photo-answers.ts:78, :101`; `register/route.ts:310`; `tryouts/.../register/route.ts:139`; `photo-answer/route.ts:45`). It duplicates the sign-up's own email, which the row is deleted with (`ON DELETE CASCADE`, mig 559:80-81), so it adds no proof and one more copy to correct or erase. Fix in code: pass `guardianEmail: null` for `by: 'family'` rows (keep it for a club-recorded written answer). Then the policy list is true as written.
2. **Your sign-up closes when the season finishes, with no way left to change an answer, but the policy says "change its answer at any time" (`privacy:186-187`).** `YourSignupPhotos.tsx:37,79`: when `open` is false there is no button and no line. Add, under the Photos block when closed: **"This season has finished, so answers can't be changed here. To change one, email {club} at {email} and the club will record the change."** (email is already in `photos.email`). It needs 3E's "Record a change" (M4) to exist before the switch; list it as a switch-on gate.
3. **The saved No line over-promises.** `club-photo-words.ts:94`: "{club}'s website stops showing photos that include {child} right away". A house league sign-up is its own subject; the rule reads a roster place and its own source tryout only (`photo_effective_answer`), so a house league No does not hide the same child's photos on a rep roster place. Replacement (add `season` to the function): **"Saved. For the {season}, {club}'s website stops showing photos that include {child} right away. Posts {club} already made on its own social media pages are the club's to take down. To ask for one, email {email}."** (Same scope for the staff line at `house-league.tsx:1504`: "A No takes the photos that include that child off your site right away for that season.")

**SHOULD**
- S-1 **"and the club has been told" (`club-photo-words.ts:94`):** nothing tells the club until 3E, and no code stops the switch going on first (the switch test checks policy versions only). Not stored, so deleting costs nothing: remove the clause now (the line above already omits it); restore at 3E if wanted. If kept, record "3E built" as a switch-on gate.
- S-2 **House league card asks for a use that cannot occur** (plan line 1805: house league has no public team page; the answer feeds nothing). Collecting it early is weak against limiting collection and identified purpose (4.2, 4.4). Owner call: hold the card until a house league photo place exists (my recommendation; carries forward §8 S8), or keep it and say so in the help line.
- S-3 **3E build rule:** tryout-form answers must never appear to a coach, even one holding News and Photos, until the player is on the roster; otherwise the form's "coaches and evaluators never see it" (`club-photo-words.ts:46`) is untrue. Policy `:192-196` is ambiguous; same rule.
- S-4 The tryout foot's "the club will record the change" (`:71-72`) depends on M4 existing: a second switch-on gate.
- S-5 `PhotoQuestionCard.tsx:57-59` shows "Clear my answer" in Your sign-up's editor where Save refuses a blank. Hide it when `bare`.
- S-6 Draft `privacy:201` "A player's name is never shown with a photo" is wider than the form's "On the website"; narrow it (frozen-unserved, sha re-computed).
- S-7 Guard tests to add: closed block names the email; no "has been told" before 3E; tryout rows hidden from coach holders.

**Fine:** items 4, 5 (rows keep exact words and version), 6 ("Don't add a photo release" is right, `house-league.tsx:335`), 7 (guard tests). CASL: nothing emailed.

**Lawyer's-eye flags (not gates):** latest answer wins, so a second guardian holding the link can flip a No to a Yes without notice; the question speaks to "your child" (check for adult players).

## 10. S-6 applied to the upcoming Privacy Policy (2026-11-27)

**Owner-approved 2026-11-27** (walk §586 Call 2: "yes, go ahead with both and commit"). In `privacy/2027-01-11.md`, "What a
photo never carries": **"A player's name is never shown with a photo, and never used in its description or its file name."**
is now **"On the club's website, a player's name is never shown with a photo, and never used in its description or its file
name."** No other word changed (the paragraph was rewrapped).

- **Changed in place, no new version:** read on `origin/master` the same day, production carries no 2027-01-11 file, and the
  notes file records the notice as not sent. The file's sha256, the registry and the key of the notice's "what is new" sentence
  moved together; that sentence ("on their website … never with a child's name") already says no more than the policy and is
  unchanged.
- **Verdict: ship.** It now matches the family's card ("On the website a name is never shown with a photo"). The old line also
  reached the club's own social posts, which we cannot control, and the club's private screens, where Stage 3 shows who is in a
  photo. The Data Terms line ("we never put a player's name with it", about a photo on a public page) and the policy's "What we
  don't do" paragraph are already scoped that way and need no change.
- **Read of the comma:** "On the club's website" now also covers the description and file name. That promises less, not
  more; the paragraph above still says a photo is saved without its own file name, everywhere.
- **Holds 3E and 3F to:** no name in a public caption, label, alt text or file name (build prompt, Hard limits).
