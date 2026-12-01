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
- **Terms "Public pages" (:75):** add "and photos", then: "You are responsible for who is in a photo you publish, for having the right to publish it, and for taking down what you posted on your own social media pages when a family withdraws its yes." *(The social-media half of this sentence was removed 2026-11-29: §14.)*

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

## 11. Session 3D build read: the coach's send (2026-11-28)
Read the built, uncommitted code (`lib/club-photos-coach.ts`, `lib/club-photos-coach-chip.ts`, the `COACH_PHOTO_WORDS` block and `PHOTO_SENDER_TICK` in `lib/club-photo-words.ts`, `lib/org-image-resave.ts`, the four routes under `app/api/coaches/[orgSlug]/teams/[teamId]/photos/`, `components/coaches/photos/*`, the staff sheet / game / tournament diffs, `lib/coach-capabilities.ts` `sendPhotos`, migration 563) against the frozen, unserved 2027-01-11 Privacy (`:176-211`, `:341-347`, `:371-372`, `:424-425`), Data Terms (`:38-45`, `:91`, `:135-138`, `:153-157`) and Terms (`:75-83`), and §5, §8, §9 above. No law re-researched (no §1 trigger fired). The package licence was read from `node_modules/.pnpm/libheif-js@1.23.5/.../package.json`. Not legal advice; no lawyer gate. The owner's seven 3D calls are taken as given.

**Verdict: nothing in the words or behaviour needs to stop the build.** One non-legal MUST-FIX (the migration does not parse), the rest SHOULD or flag.

**MUST-FIX (not a legal point; it blocks the migration)**
- M1 `supabase/migrations/563_a_club_hears_when_its_photo_shelf_is_full.sql:45` opens the append-only trigger function with `AS $` (one dollar sign) and closes it with `END $$;` at `:56`. Postgres rejects it, so the table is never created and the full-shelf record can never be written (the writer is best-effort, so the coach would see no error, only a club that is never told). Fix: `AS $$` on line 45. Route to `/db`; I did not edit it.

**The eight checks**
1. **Tick (flag only).** Built and versioned: "I took these or may send them. The players in them are from this team; anyone else is in the background, not the subject." Against §5.3's "took these, or have the right to send them" it keeps the two promises that matter (who took it; who is in it) and adds §5.8's "not the subject", which is right. Two small gaps with the policy text: (a) **"may send" is looser than "have the right to send"**, and Privacy `:177` and Terms `:81` say "have the right"; (b) both documents leave out the second half of the tick (players from this team, others in the background), so the policy under-describes what the coach confirms. Neither makes a promise false, and Terms `:79-80` keeps the club responsible for the right to publish, so ship the tick as drawn. The cheapest alignment is on the **document side**: Privacy `:177` and Terms `:81` are frozen but unserved (the §10 precedent), so they can say "confirm that they took the photos or may send them, and that the players in them are from the team" with the file's sha moved. Changing the tick itself is a new `PHOTO_SENDER_TICK_VERSION`.
2. **Any staff member sees the team's photos, held ones included.** Verified: the list and file routes need only a live seat on the team (`resolveCoachTeamAssignment`), no grant; the `sendPhotos` default is on for assistant, manager, treasurer and helper (`coach-capabilities.ts:288, 308, 314, 337`). Policy: `:195-196` says "the coach who sent it sees only that the club is holding it", which is true but implies only the sender sees; `:209` says "A team's coaches can take a photo off", while any staff member can. Neither promise breaks. **S1:** reword both to "the team's coaches and staff" (in place, unserved). Observation, **not re-opened**: the helper preset exists to hand a one-day parent volunteer names, numbers and positions only (`coach-capabilities.ts:316-332`); a season's photos of every child on the team, including photos the club is holding, is more than that, and the treasurer preset is "keeps the books, nothing else". The exposure is viewing, not sending. The owner's ruling stands as made; this is the one place it reaches further than the presets do.
3. **Chips never reveal why. Pass.** `coachChipFor(state, placement, showing)` takes three inputs and the module imports neither the answers nor the subjects (no `photo_answers`, `photo_subjects` or player in any select). "Held" is every placed photo the rule refuses, whatever the cause. `clear_after` is the 12-month clock only (the 90-day no-clock is worked out by the clear-out from answers, mig 559 comment), so the date a coach sees does not leak a No. `placedAt` is the placement's start, so a change from "On the site" to "Held" carries no time. "**Taken off by {coach name}**" names a team staff member's own action to the team's other staff (`takenOffBy` via `getOrgMemberDisplayNames`, fallback "a coach"); it says nothing about a family and is the coach's own decision, so it reveals no reason. `taken_off` wins over `held` (`club-photos-coach-chip.ts:18`), correct. Soft spot, no change needed: "The club is holding this photo" (`PHOTO_HELD_LINE`, matching Privacy `:195`) is not literally true when a family's No is the cause (the club did nothing); the policy says the same words, so they agree. If the owner wants it exact, "Not on the site right now." alone is true in every case.
4. **Nothing emailed. Pass.** No email, notification, bell or push call anywhere in the module, routes or `components/coaches/photos`; the staff-sheet switch and the game and tournament rows add buttons only. Matches Privacy `:424`. The club's full-shelf callout is 3E, on screen.
5. **Storage. Pass, with two SHOULDs.** The photo is re-encoded to a JPEG with no metadata before upload (`savePhotoFile` calls `resaveImage` with `format: 'jpeg', acceptHeic: true`); the HEIC path decodes to raw pixels and writes a fresh JPEG, so no original and no phone metadata survive; the browser shrink (canvas, `CoachPhotoSend.tsx:29-45`) happens on the phone before Send. The 12-month clock after a take-off: `takeTeamPhotoOff` moves `clear_after` to now plus 12 months only if later (`.lt`), which is Privacy `:341`'s "sent or last shown, whichever is later" and never conflicts with the 90-day no-clock (computed separately). **S2:** the server lets a take-off through on any live placement, not only a showing one (the screen offers it only on "On the site"); a held photo that never showed would get a clock from the take-off day, longer than "sent or last shown". Add `showing` to the take-off, or accept it as "last shown". **S3:** if the row insert fails and `discardPhotoFile` also fails (`club-photos-coach.ts:389-392`) a child's photo sits in the private bucket with no row, so no clock and no "gone" ever reaches it. Rare and logged only; 3F's clear-out should also sweep bucket files with no row.
6. **LGPL dependency. No obligation from server use.** `heic-decode@2.1.0` is ISC; it pulls `libheif-js@1.23.5`, **LGPL-3.0** (a WebAssembly build of libheif, with its HEVC decoder). LGPL-3.0's duties (offer source, allow replacement, carry the notices) attach to **conveying** the library to someone else; running it on our own server and returning only a JPEG conveys nothing, and unlike the AGPL the LGPL has no network clause. So: no source offer, no notice in the Terms or Privacy, and no new company for the Subprocessor List (it is our own server, not a supplier). It becomes an obligation only if the library reaches a browser. Today nothing under `app/` or `components/` imports `org-image-resave` (only routes and server libs do), and `next.config.ts:61` keeps it external to the server chunks. **S4:** add one build-guard line that `heic-decode` and `libheif-js` are imported only from server files, so a later client import fails the build instead of quietly conveying an LGPL work. **Flag for a lawyer's eye, not researched here:** HEVC is a patented codec with licensing pools; the LGPL grants no patent comfort for the decoder, and whether a small Canadian service that decodes an uploaded iPhone photo on the server needs any licence is a question I have not verified. Practical exposure looks low (it decodes only a customer's own upload and keeps nothing); the owner decides.
7. **Event labels. No child-name risk beyond what exists.** "{opponent} game" comes from `rep_team_events.opponent`, a coach-typed field for the other team; a tournament label is the organizer's public name; "No game" is fixed. The typed event name is deliberately not used (`gameLabel`, `:190-191`). The label is stored on the photo and today shown only to team staff. A coach who types a person's name as the "opponent" is a freak case, and the label never reaches a public page (Privacy `:201` already says no name in a description). **S5 (a bug with a privacy edge):** `gameLabel` does not cap length while the column allows 1 to 120 characters, so a long opponent makes the insert fail and the coach sees "didn't send" with the file discarded; slice to 120 as the tournament branch does (`:294`). **S6:** add to 3F's guard test that `event_label` is never read by a public page, alt text or share image.
8. **The refusal record (mig 563) and the policy.** It holds the club, team, the coach's **account id**, a count (1 to 20) and a time; no photo, file name or player. It is personal information about an account holder (a coach's attempted action), small and in the club's own interest. The "Your use of the product" paragraph (`privacy:44-46`) covers "records of changes made in an organization's space" loosely, and no new kind of information is collected from families, so **no new-use notice is owed and nothing blocks the build**. What is missing is a retention: the migration says only that 3F "owns pruning", and Privacy §9 lists none (PIPEDA 4.5). The callout the club will see names no coach ("Coaches tried to send 6 photos..."); the account id exists only for the ten-minute de-duplication. **S7:** decide the time in 3F (recommend 90 days after it was written, or 30 days after the club has seen it, whichever is first) and add one §9 line beside the Photos bullet (`:341-347`): "A record that a coach's send met a full photo shelf (the club, the team, the coach's account, how many, when) is deleted after 90 days." Unserved, so in place.

**SHOULD (summary)**
S1 policy words for who sees a team's photos and who takes one off ("the team's coaches and staff", `privacy:195, :209`); S2 take-off only on a showing photo; S3 sweep a bucket file with no row in 3F; S4 guard test: the HEIC library is server-only; S5 cap `gameLabel` at 120; S6 guard test: `event_label` is never public; S7 refusal record retention and its §9 line. Plus the tick/document alignment (check 1), done on the document side.

**Owner questions (recommendation first)**
- **Q1. Align the two documents to the tick now?** A (recommend): edit Privacy `:177` and Terms `:81` in place (unserved, sha and registry moved together, as in §10) to "took the photos or may send them, and the players in them are from the team". B: leave, and word it at the next version.
- **Q2. Retention of a refused-send record.** A (recommend): 90 days from the write, and the §9 line in S7. B: 30 days after the club has seen it.
- **Q3. Reduce who sees the team's photos?** Not re-asking the ruling, only naming its reach: A (leave as ruled, with the S1 words so the policy matches); B: the page and photos open only to head coaches and anyone holding the send grant, with take-off still open to every staff member.

**Wrote into this file:** this section only. No code, migration or frozen legal text changed; the S1, S7 and Q1 wording edits wait for the owner's yes. `LEGAL_INDEX.md` not touched.

**Owner rulings, 2026-11-28** ("i agree with your recommendations, go ahead"), applied the same day in the 3D session:
- **MUST-FIX** (the migration's `AS $`): fixed; mig 563 applied to dev, `tests/sql/club-photos-fixture.sql` 19/19.
- **Q1 = A.** Privacy 2027-01-11 §5 now reads "A coach or staff member confirms when they send that they took the photos or
  may send them, and that the players in them are from the team." Terms 2027-01-11 reads "…confirm that they took them or
  may send them, and that the players in them are from the team." Both unserved; their sha256 moved together in
  `lib/legal-documents.ts` and `lib/policy-notice-words.ts` (the notice is not sent).
- **Q2 = A, with S7.** Privacy §9 gains: "A record that a coach tried to send photos while the club's photo storage was full
  (which team and coach, how many photos, and when) is deleted **90 days** after it was made." The 3F clear-out prunes it
  (owed with the clear-out; the switch already waits for the clear-out's schedule).
- **Q3 = B (the recommendation in the chat):** the "Send photos to the club" switch decides SEEING as well as sending. The
  team's Photos page, its count, each photo and a take-off need it; the head coach always holds it; a helper or treasurer
  whose switch is off sees none of the team's photos. So S1's rewording is not needed: "the coach who sent it" and "a team's
  coaches" stay true. Guarded in `tests/unit/club-photos-guard.test.ts`.
- **S4** (decoder server-only): guard added (`tests/unit/org-image-resave.test.ts`). **S5** (label cap): applied.
- **S2 not taken:** a coach may take off any of the team's PLACED photos, held or showing: a protective, one-way act; refusing
  it because the photo happens to be held right now helps nobody. **S3, S6** are 3F's (the orphan-file sweep; `event_label`
  never public).

## 12. Session 3E drawing read (2026-11-28)
Read `docs/projects/active/CLUB_WEBSITE_STAGE3E_DRAWINGS.html` (https://claude.ai/artifact/Y4BFCvBZm3KuM9kgsHfEyJ) against Privacy,
Terms and Data Terms 2027-01-11. Not legal advice; no lawyer gate. No re-verify trigger fired.
**MUST-FIX, each now drawn:** (1) Privacy :427 "Nobody is emailed about photos: not a family, not a coach and not the club" is
contradicted by a hand-sent staff email to the club. Two remedies, owner call **Q6e**: A (recommended in the drawing) the
club is told on its own Photos screen, no email, no policy word changes; B a by-hand exception added to :427 (unserved, edited
in place with the owner's yes; the sha and the notice key move together). (2) The urgent take-off (Q6c) needs its own club
line ("because we were told a child's safety was at risk") and a same-day "club told" record. (3) The roster question that
"Copy the question" copies needs the optional paragraph (no reply or No = not shown; no effect on the child's place; change any
time by writing to the club) inside the versioned stored words.
**SHOULD, drawn:** the notice says the website only (social media posts are the club's) and "contact us if a mistake"; the
take-off opens after the 10th day ("within 10 days"); the reason field says what was asked, never who or why (it is kept for
good); the change label says "written request"; both ticks say "in reply to the club's photo question"; the email box hints
"Leave it blank for a paper answer"; staff keep Put it back. Q6c: Terms §11 ("needed to protect children") is enough; the
Privacy 10-day sentence holds (it does not say "only"). Q6d: acceptable with the mistake line and the staff undo.
**OK as drawn:** roster-only Answers list; the holder's window without guardian name or email (Q5 condition); staff viewing the
photo (Data Terms §5, record opens logged); neither answer picked to start; a change to Yes never brings photos back by itself.
**Owner calls raised:** **Q6f** the 90-day clear-out for a photo our staff took off (adds "or asked us to take it down" to the
Privacy §9 line, unserved) vs the 12-month clock; **T1** the tryout note's absolute "the coaches and evaluators never see it"
(and Privacy :195) once a News and Photos coach's player is on the roster: "while the team is being picked" (new question
version) vs hiding a team's answers from its own staff.

## 13. Session 3E build read (2026-11-28)
Read the built words (lib/club-photo-words.ts CLUB_PHOTO_WORDS, the roster question, the console window) against Privacy 2027-01-11.
Not legal advice; no lawyer gate.
**OK:** T1 at Privacy :195-196 (matches the tryout note; the News and Photos coach parenthesis stands beside it); Q6f written as
its own §9 sentence ("A photo our staff took off because a parent asked us to take it down is deleted 90 days after it was taken
off.") is faithful to the ruling and the right drafting, since the first sentence's "the club chooses the photo again" cannot apply;
the code anchors the 90 days at the take-off. Staff notice, withdrawn callout, delete words, the record and change ticks, the stricter
no-team tick. The holder receives no guardian name or email (checked in code: the history route passes the recorder flag).
**Applied:** the staff take-off window now says "it's deleted 90 days after it was taken off" beside "Keep it".
**MUST-FIX, owner call (not applied):** Privacy :176-178 says only a coach or staff member confirms a photo's tick; the club's own
upload under a team now carries the same sender's tick. Recommended replacement: "**Photos.** When a club uses it, the coaches and
staff of a team can send the club photos of their own team, and the club can add its own. Whoever sends or adds a photo confirms
that they took it or may send it. For a photo filed under a team, they also confirm that the players in it are from that team and
that anyone else is in the background, not the subject. For a photo filed under no team, they confirm that nobody in it can be
recognized." (unserved; the sha and the notice key move with it).
**Applied 2026-11-28** at the owner's word (asked at the Session 3E close: "Apply it (Recommended)"): the recommended
paragraph is in Privacy 2027-01-11, with its sha moved in the registry and the notice key together. No other word changed.

## 14. The club's own social media pages: the Terms duty removed (2026-11-29)
Owner asked on the dev Photos screen for a softer line than "take those down too", then why our Terms set any rule for a club's
own social posts. **Answer given:** a club's social pages are outside FieldLogicHQ and nothing in these files makes them our
responsibility. The Terms duty backed the "{Club} will take down" wording (`CLUB_WEBSITE_E9_PHOTO_QUESTION_REVIEW.md` items 3
and 6), which §5's M2 and M3 removed from what families read. Not new research of the law; not legal advice; no lawyer gate.

**Ruled: "yes"** to the proposed changes. The screen wording was offered as either "those are yours to take down" (recommended)
or the owner's "consider taking those down too"; the yes named neither, and the recommended one was applied and said so.
- **Terms 2027-01-11 §4:** the duty to take down social posts is gone. Added: "What you post on your own social media pages is
  outside FieldLogicHQ: we don't control it and we're not responsible for it."
- **Privacy 2027-01-11 §5:** "…we don't control them, and the club takes them down." is now "…we don't control them. To have one
  removed, ask the club."
- **Photos screen** (the answer-changed callout, both off-the-site lines) **and the help article:** "yours to take down".
- **Unchanged:** the family's question and saved line, so no new question version.
- Both policy files changed in place (the §10 precedent): `origin/master` fetched the same day carries no 2027-01-11 file. Their
  sha256 moved in the registry and the notice key together.

**Supersedes** the Terms duty in E9 items 3 and 6, its lawyer's-eye flag 2 as to a promise in our words, and the second half of
this file's "Terms 'Public pages'" bullet.

## 15. The 3F close: the built words and behaviour against the upcoming 2027-01-11 versions (2026-11-30)
Checked from the code and the three files, not tried in a browser. Not new research of the law; not legal advice; no lawyer gate.

**Holds as built:** the take-down line under every team photo (Privacy §5, D2); alt text "Team photo" and no name anywhere
public; the banner's "nobody can be recognized" tick, and the banner chosen only from no-team photos; nothing emailed about
photos; the access email's two lines; a coach never learns why a photo is held; "Said no" on a photo reaches only the people
§5 already names; refusal records, stray files and the removal queue (§9); the new console refusal and the two new club lines.

**Was wrong, fixed this session (mig 573, owner "1A · 2A · 3A · 4A"):**
- §9's 90 days after a No or a staff take-off: a photo long on a page could be deleted that night. Now 90 days from then.
- §5 "a no takes the photo off the club's website at once": a written No now also reaches a photo counting the child through
  a removed roster place.
- §9's 12 months for a photo not on the website: last season's team photo stayed "placed" and never cleared. It now returns
  to Photos when its season stops being the working one.

**Owner questions, both ruled A the same day** ("1A · 2A"; with them the access email's second line kept, 3A, and the
banner's computer preview made the real crop, 4A). 1: both files changed in place, sha and notice key moved. 2: build prompt
item 4h, before the switch.
1. **A photo on a page that isn't showing never clears** (held; the site Offline; no families' email; a lapsed plan). §9 and
   Data Terms §9 say a photo not on the website is deleted 12 months after it was last shown, and S4 ruled that "a lapsed plan
   keeps the 12-month clock"; the clear-out keeps every placed photo. A: say in both unserved files that a photo the club has
   put on a page is kept while it stays on that page, even while we aren't showing it, and amend S4 (sha and notice key move
   together). B: build the clearing (needs a record of when each photo was last shown).
2. **A child whose only roster place was removed can't have a written No recorded** (§5 says an owner or admin can record
   one). Their photo is held, but someone may untick them. A: design and build the door before the switch goes on. B: narrow
   the sentence.

## 16. Item 4h drawing: a written No for a child no roster lists (2026-11-30)

Read the drawing `docs/projects/active/CLUB_WEBSITE_STAGE3_4H_DRAWINGS.html` against the unserved 2027-01-11 files; owner ruled
all five asks as recommended the same day (plan §7). **Contradiction found:** Privacy :382-384 says photo answers "are kept with
the sign-up, tryout sign-up or team place they belong to, and deleted with it or with the organization"; keeping a No on the
child after its place is removed (N2, N3) breaks it. **L1 A:** add "One exception: a No the club recorded from a family's
writing is kept on the child's own record when the team place it belonged to is removed while a photo still counts the child,
and when the club records one for a child whose place was removed. It covers only those photos, never a later season, and is
deleted when the last of those photos is deleted." and narrow :209-210 ("record … a written request not to show photos") with
"for a player on one of its teams or counted in one of its photos". Registry sha and notice key move with it. Data Terms
unchanged. **MUST-FIX applied to the drawing:** the tick's small line no longer says the No is recorded on each team and
season. **SHOULD applied:** the no-match line says why a removed player in no photo isn't listed; N3 A removes today's false
"no answer on file" untick warning. **Owner question (N4), ruled A:** the child-record No is deleted with the last photo it
covers (no purpose left after that; matches :380, where who-is-in-a-photo is deleted with the photo). **Noted, not changed:** a
child-record No has no on-screen withdrawal (only a No is recordable, B3); stated in N2 A.

## 17. Item 4h built: the words and the behaviour against the changed Privacy 2027-01-11 (2026-11-30)

Read the built words (`lib/club-photo-words.ts`) and mig 576 against the unserved Privacy 2027-01-11 as changed in place for L1.
Not a lawyer's review. **No MUST-FIX.**
- **The policy text is in as ruled:** §5 now reads "a written request not to show photos for a player on one of its teams or
  counted in one of its photos"; §9 carries the "One exception…" sentence word for word. The registry sha and the notice key
  moved together (both name the new file's sha; the legal-documents test checks the file against the registry).
- **The words match it.** The hint and the no-match line say the search finds a child a photo still counts and why a removed
  player in no photo isn't listed (the §16 SHOULD). The placeless tick's small line says the No goes on the child's own record,
  covers the photos listed and never a later season (the §16 MUST-FIX, as built). The opened-again line and the hold caption
  ("Said no · No longer on the roster") claim nothing the record doesn't hold.
- **New, not drawn, accurate:** the small line for a child with roster places AND photos from a removed place ("…on each team
  and season above that isn't already No, and on {first}'s own record for the photos from a roster {first} was removed from.
  That part doesn't count as an answer for any later season.") — the build writes exactly those two kinds of row. Without it
  the tick the club confirms would have described only the place rows (/review found it).
- **Kept after an untick, deliberately.** The child-record No stays while the photo exists even once the club unticks the child,
  and goes when the photo is deleted. That is the literal §9 promise ("deleted when the last of those photos is deleted") and it
  serves accountability exactly while a dispute could arise (a family said no, the club then said the child isn't in it). The
  stricter reading (gone at the untick) is defensible too; no change recommended. Retention stays bounded by the photo's own
  clock unless the photo is placed on a page.
- **Not copied when the place goes with its team, season, child or club** (the photos go in the same statement): nothing is
  kept that covers nothing.
- **Noted, not 4h's:** §5 lets owners and admins record a written request "for a player on one of its teams". The product's
  written-record doors cover rep rosters only; a house-league family answers on its own sign-up (W5). If "teams" is read to
  include house-league teams, a club has no door to record a house-league parent's written request. This predates 4h (the
  sentence was broader before L1). Owner question for the release reading, not a blocker: narrow to "rep teams", or accept that
  a house-league written request is passed to the family to answer on Your sign-up.
- **The §5 question, answered (2026-11-30, at the owner's "run legal"):** photos are filed under rep teams only, and the club
  records a written answer only for a rep roster place (`recordClubPhotoAnswer`; a house-league answer is the family's own, on
  the sign-up or Your sign-up). So a house-league parent's written request has no door AND nothing to cover today, and the
  sentence promises a capability the product doesn't have. **Recommendation: narrow §5 now, while 2027-01-11 is unserved, to
  "for a player on one of its rep teams or counted in one of its photos"** (sha and notice key move again; free before the
  promote). Widen it with the build that brings house-league photos, which will need its own policy reading anyway. Owner's
  call; not applied.
- **Ruled 2026-11-30 (owner: "yes, narrow it to rep teams and commit"):** §5 of the unserved Privacy 2027-01-11 now reads "for
  a player on one of its rep teams or counted in one of its photos"; sha and notice key moved together. Widen it with the build
  that brings house-league photos.

## 18. The walk §601 and §602 fixes, built: words and one date against 2027-01-11 (2026-11-30)
Read the built words and mig 579 against the unserved Privacy 2027-01-11 §5 and §9 and Terms §4. Not tried in a browser. Not
new research of the law; not a lawyer's review. **No MUST-FIX, no owner question, no policy change** (no sha or notice key
moves).
- **The coach's call-up Remove** ("…so no game record changes…"): drops a claim that was untrue (the photo counting them is
  held) and adds none. It says nothing about photos, matching §5 ("the coach who sent it sees only that the club is holding
  it, never why").
- **A replaced team or banner photo, no social media line:** neither document requires the window to say it (§5 "The club's own social
  media" and Terms §4 only say those posts are the club's), and a replacement is not a family's request. **Kept, rightly, on a
  photo a parent asked about:** the told sentence still carries the social media line.
- **The 90-day date:** now matches §9 ("deleted 90 days after that no") for a placed photo that isn't showing; a photo already
  off its page keeps its 12 months, as §9 says.
- **Change blanks the parent's name, email and date:** stops one parent's details being recorded against another child.
  (As built after /review: they clear when a different player is picked.)
- **Ruled the same day** (owner: "yes add the line back"): a replaced team photo carries the social media sentence once a
  player counted in it says No. It is the sentence the other off-the-site lines already use, shown only to the people §5
  lets see answers, naming nobody. No policy change.
