# Club Website Enhancements — Stage 3 build prompt (club photos)

> Written 2026-11-27, after the Stage 3 drawing and its rulings (owner: "Stage 3 asks: all as recommended", then "write
> the Stage 3 build prompt"). **Six sessions, in order**, each pasted into a fresh chat (`/clear` first):
> - **3A** (Opus): *"Read and follow docs/projects/active/CLUB_WEBSITE_STAGE3_BUILD_PROMPT.md — Session 3A"*
> - **3A2** (added 2026-11-27, runs beside 3B), **3B**, **3C**, **3D**, **3E**, **3F** the same way.
>
> Plan: `CLUB_WEBSITE_ENHANCEMENTS_PLAN.md` (§6 Stage 3 and the standing rules under the ladder; §7's Stage 0 rulings, E9
> with P1–P5, "Stage 3's three tensions" T1–T3 and "Stage 3 (photos) — 25 asks"; §9's photo findings; §10's Stage 3
> words; the four Stage 3 Progress entries of 2026-11-27: Part 1's census, the source of every code citation below, the
> location fix, the drawing with its five reviews, and the rulings). Status lives on the board (project `club-website`).
> **The drawing is the spec:** `CLUB_WEBSITE_STAGE3_DRAWINGS.html`, https://claude.ai/artifact/5Ru27Gr32MnaQ5vde4BGuH.
> Tabs 2–10 are what each person sees; tab 11 is the engineering half. `/legal`'s two reads are
> `docs/agents/legal/CLUB_WEBSITE_STAGE3_PHOTO_DRAWING_REVIEW.md` (§1–§7 before the drawing, §8 on the finished drawing).
> `/strategy`'s ruling is `BUSINESS_DECISIONS.md` 2026-11-27 ("The club's photo shelf rides the public site's plans…").
> Where this prompt and the plan differ, the plan wins; where the plan and the CODE differ, the code wins — say so out
> loud before building on it.

## ⛔ Start conditions (every session)

1. The 25 rulings are in plan §7, ticked ("Stage 3 (photos) — 25 asks, RULED 2026-11-27"). If not, stop and tell the
   owner.
2. **Other sessions share this working copy and the dev branch** (at writing: Board Ready Stage 5's club events, the
   schedules work, public tournament sponsors). Commit your lines through a private index
   (`reference_partial_commit_shared_tree.md` in auto-memory), never `git add -A`. The plan and the board line are shared
   files: commit only your hunks.
3. **Milton Bats' three answers** (`CLUB_WEBSITE_STAGE0_PROMPT.md`'s feedback slot). Re-read it. If they are in and one
   bears on a ruled ask (most likely who sends, W2, or who picks, Q5), tell the owner before building that piece. Do not
   re-rule it.
4. **The guardian tier.** If `GUARDIAN_TIER_ENABLED` is on in production when you start, the rep door changes (R3's
   recorded change gives way to the family's own account). Stop and tell the owner; do not build R3 around it silently.
5. **Club events (Board Ready Stage 5).** Camps and clinics ask this stage's question in the same words (E9). If camp
   sign-ups exist when you reach Session 3C, the camp card is built there (tab 2's camp frame). If not, record that the
   camp card rides with whichever of the two lands second, and do not invent a camp form.

## What the owner ruled (plan §7, 2026-11-27; build exactly this)

**A9 = B; every other ask = A.** In the drawing's wording:

- **The site's face (Pass 2).** **A9 B** the banner shows on phones too, as a 130px band under the club bar (the same
  photo and crop as a computer) · **F1** a rep team's photo sits under the team's name on a phone and tops the side
  column on a computer · **F2** only a photo filed under no team (nobody recognizable) may be the banner · **F3** one
  team photo per team per season; choosing another replaces it (the old one goes back to Kept).
- **The family's question.** **W5** families who signed up before the question existed answer on Your sign-up; we send
  nothing · **H1** the house league card goes on the form in Pass 1.
- **The rep door.** **R1** a tryout answer counts for that season only if the player is accepted onto that team; anyone
  else gets an answer only when an owner or admin records a written one ("Copy the question" gives the fixed words;
  "Recorded by {name} on {date}"); owners and admins also record a family's written change, and a No takes photos off at
  once · **R2** the Answers view lists rep teams only in Stage 3 · **R3** a rep family changes its answer by writing to
  the club, which records it (no change link is sent: BD 2026-10-29 stands).
- **Sending and choosing.** **W1** the club says who is in a photo at the pick: the whole team, call-ups included,
  counts until someone unticks a player who isn't in it, and every untick keeps who and when · **W2** every staff member
  sends by default; "Send photos to the club" is a standard row on the staff sheet the head coach can turn off · **W3**
  four labels: A team photo, A win, A tournament trip, A club event · **W4** waiting photos show by the sidebar count
  and oldest first; nothing is emailed.
- **Take-down.** **D1** the club takes down (keeps in Photos) or deletes; a team's coaches take a photo off but can't
  put it back (it lands in the club's Photos as "needs your decision"); a parent emails the club or changes their own
  answer · **D2** the parent's line under every team photo with the club's email; a club that shows no families' email
  shows no photos.
- **Storage (`/strategy`).** **S1** the shelf rides `module_public_site` (League Plus, Club, Club · Association), no new
  key · **S2** the team photo place also needs `module_rep_teams` · **S3** 2,000 photos per club on every plan · **S4**
  full refuses new photos with a plain line and never removes one that shows; a lapsed plan keeps the 12-month clock.
- **Legal.** **Q1** new Privacy, Data Terms and Terms versions, with the Privacy §13 email, before any photo shows; the
  photo features stay behind a switch until then · **Q2** private storage, served only after a check on every request
  · **Q3** a photo held by a No clears after 90 days · **Q4** adults are background only unless they chose to show
  themselves · **Q5** owners, admins and the News and Photos holder see which player holds a photo back; coaches never
  do · **Q6** a parent who writes to us is forwarded to the club, and our staff take the photo off if the club hasn't
  acted in 10 days.

Earlier rulings this stage must hold (do not re-open): T1 (two passes, nothing new in public in Pass 1), T2 (no Photos
page, no album; a post is the unit and posts are Stage 4's), T3 (News and Photos drawn here), C6, C8 softened, A8, A13,
A14 (asked every season), A15, A16, C9, E9 and P1–P5, A12's middle path (Stage 4 draws it). The location-data fix is
committed (`9e751cbcb`); build on its one re-save (`lib/org-image-resave.ts`), do not fork it.

### Findings from the reviews that are now build rules (not asks)

- **A coach never learns why a photo is held.** One chip, "Held", line "Not on the site right now. The club is holding
  this photo." for every reason (`/ux`: on a two-player photo, any cause names the family). No coach route returns an
  answer, a blocking player's name or the reason.
- **The tryout answer never reaches the evaluators' scorecards or a coach's screen**, and the tryout card says so
  (`/legal` MUST-FIX 1).
- **The News and Photos holder sees answers by name but does not record them** (`/legal` S2): only owners and admins
  record.
- **"Nobody in these photos can be recognized: no player, no other child, no adult."** is the no-team tick, and the
  banner's "Upload a photo" files the picture on the shelf under no team with that tick (`/legal` MUST-FIX 5). The
  banner no longer uploads straight to the public bucket.
- **The clock:** 12 months after a photo was sent or last shown, whichever is later; a photo on a page never clears;
  a photo held by a No clears 90 days after that No unless it is chosen again (it never comes back by itself).

## Read first (delegate broad reading to a helper; open the lines a conclusion turns on yourself)

- The drawing, all 12 tabs, and `/db`'s read as recorded in the drawing's tab 11 and the plan's Progress
  ("Stage 3 Part 2 drawn").
- The legal registry `lib/legal-documents.ts` (header: how a version is drafted, frozen and registered; why a version is
  named for the promote day), `lib/legal-draft-preview.ts`, and the four 2026-11-28 files (the sponsorship versions,
  frozen in the working tree, publishing with the sponsorship release).
- Part 1's census lines: the banner route, the private document route that signs links (`roster/[playerId]/documents/
  [docId]/route.ts:53`, the pattern NOT to copy for photos), `lib/club-form-family.ts` (document ticks, the sign-up
  write), `components/league/SignupFormFields.tsx` (`QuestionField` yes_no), `YourSignup.tsx` / `YourSignupForm.tsx`,
  `components/rep-teams/TryoutRegisterForm.tsx`, `lib/coach-capabilities.ts` and `CoachStaffSheet.tsx`, `lib/roles.ts`
  and `ManageMemberDialog.tsx`, `lib/admin-kit-nav.ts` (Public site's places), `components/public/ClubSiteHome.tsx` and
  its CSS (the banner strip), `app/[orgSlug]/teams/[teamSlug]/page.tsx`, `lib/club-share.ts` (the "never a player" share
  guard), `LookPanel.tsx`.
- The form-files sweep (`app/api/platform-admin/club-form-files-sweep/route.ts`) and the `club_form_storage_removals`
  queue: the pattern for the clear-out and for file removal on delete.

## Session 3A — the policy wording (drafts for the owner; nothing anyone sees)

Q1 makes this the long pole: answers only come in at sign-up, and the question cannot go live until the new wording is
served. Start it first; the build sessions can run while the owner reads it.

1. Run `/legal` to draft the new versions from the review's §4 (draft wording) and §8 (the finished drawing's
   conditions): Privacy (the exception at the "never shown on public pages" and "roster" sentences; a **Photos**
   paragraph: coaches send, location and device details are taken out, nothing public until the club chooses, the answer
   record with its sentence, version, time and who recorded it, the 12-month and 90-day clocks, no backup copy), Data
   Terms (:38 and §12, the same exception), Terms ("Public pages" gains "and photos" and the club's responsibilities:
   who is in a photo, the right to publish it, taking down its own social media posts). Start each draft from the
   **2026-11-28** text (the newest), in `docs/agents/legal/drafts/`, with `draftPath` set so the dev preview reads it.
2. **The Privacy §13 email** ("a new use … emailed to account holders before it takes effect"). Find whether a policy
   change email exists. If it does, write this one's words with `/legal` and `/marketing`. If it does not, stop and
   route its build to `/plan` as a Stage 3 item; it must send before the version is current.
3. Publish the three drafts side by side with today's text as one Artifact for the owner, changed sentences marked. **The
   owner approves the words; nothing is frozen without that approval.** If the owner wants the sponsorship release and
   this one to ship together, that is his call (Q1 A keeps them separate).
   **DONE 2026-11-27:** drafts in `docs/agents/legal/drafts/` (`PRIVACY_POLICY.md` PH1–PH7, `DATA_TERMS_FOR_ORGANIZATIONS.md`
   DH1–DH4, `TERMS_OF_SERVICE.md` TH1), side by side at https://claude.ai/artifact/EGiWGkKbCc5NScnBrzhjG3; owner: "words
   approved, Terms minor". **Not frozen, on purpose** (a change from this step as first written): freezing moves `current`,
   and the next promote would serve the photo text before the §13 email. The freeze moves to Session 3A2.
4. `/accounting` has nothing here. Record the versions and the email in the plan's Progress and in
   `docs/agents/legal/PUBLISHED_CLUB_RELEASE_DOCUMENTS_NOTES.md` (or its successor).

## Session 3A2 — the policy notice (added by `/plan` 2026-11-27; runs beside 3B, needs nothing from it)

Privacy §13: "If a change means we will use your information in a new way … we will tell account holders by email
**before** it takes effect." 3A found no such email anywhere in the product; no version has ever sent one. This session
builds it, then freezes the three approved versions. It is the long pole: the version can take effect only 30 days after
the send, and the family's question waits for that.

1. **A version with a future effective date (the registry's deferred `upcoming`, `lib/legal-documents.ts` header
   :30-32).** **RULED A by the owner 2026-11-27** ("3A2 is A"); build A, B is recorded for the reasoning only. **A** `current` is computed: the newest registered version whose
   date is today or earlier (Toronto day). A version frozen with a later date is served at its own address
   (`/legal/privacy/<date>` and the others) with "Takes effect {date}" under the title, and the page in force carries one
   line, "A new version takes effect on {date}. Read it.", so it takes effect on the date the email names without a
   release landing that day. **B** a second promote on the effective day moves `current` by hand (no code change to the
   acceptance contract, but a slipped promote makes the email's date untrue). Under A: `oldestAccepted` is untouched (all
   three are minor), a door records the version in force on the day of the tick, and the frozen-file and never-rename
   rules hold (the date is fixed the day production first serves it). The Data Terms in force stay "the newest at or
   before the Terms in force". The tests that pin `current` to the newest file change with it; `/legal` reads the page
   lines.
2. **The notice email.** One email per account holder naming all three documents: the date they take effect (at least
   30 days after the send), the one new use in a sentence, a link to each new version's own address, no offer, plan or
   price line, our contact. Words by `/legal` then `/marketing` in one pass, from the Privacy draft's "Before this can be
   published" item 2; `/legal` also says how CASL treats it (identification, and whether it carries an unsubscribe).
   **Who:** every account with a confirmed email, not platform staff, not fixture or demo users, and none whose only org
   is a preview club (Track P's mark). Families without an account are not account holders: their consent is the photo
   question itself.
3. **The send.** A platform-admin action, "Send the notice", that the owner presses (it emails every account holder;
   never automatic). **Migration-first:** a record of one row per account per notice (the documents, the version, the
   user, when sent; unique on account and notice) so a second press sends only to accounts not yet sent, and a send that
   stops part way resumes. Batches within the email provider's limits; each email with an idempotency key (the Payments
   Terms notice job, `lib/online-payment-owner-notices.ts` `sendTermsNotices`, is the pattern). A count before the press
   ("This sends to N account holders"), a count after. `DATA_DICTIONARY.md`, `refresh:snapshots`, `check:dictionary` in
   the same unit; dev apply on the owner's word; the production step in `MANUAL_PROD_STEPS.json`.
4. **Freeze the three versions** once the effective date is set (the first promote day after the send plus 30 days, or
   later): `lib/legal-documents/{privacy,terms,data-terms}/<date>.md`, the customer text exactly as approved, each sha256
   registered, `draftPath` back to null, the drafts deleted. A word that changes after the 2026-11-27 approval needs the
   owner again.
5. **Guard tests:** the email names every document whose version is upcoming; nothing sends without the press; a second
   press sends nobody twice; an upcoming version is readable at its address and is not `current` until its date.
6. Records: `PUBLISHED_CLUB_RELEASE_DOCUMENTS_NOTES.md` (the versions, the send's date and count), the plan's Progress.

**BUILT and COMMITTED 2026-11-27 (the email's words owner-approved):** items 1–6 as written, with two owner rulings asked before the build: a missed send
moves the upcoming version LATER (a new notice), and the date is PROVISIONAL (`2027-01-11`) until the release that carries
it sets that promote day + 35 days. Plan Progress has the record. **For 3B/3C:** the email promises "the photo features stay
off until after {date}", so the photo switch needs a guard test that it cannot go on before the day after the versions'
date (add it to Release order step 5).

Widening, NOT this session's scope: the Data Terms §6 promise ("Before a new company starts handling Customer Data, we
email your organization's owners at least 30 days ahead") has no code either, and Terms §18's 30-day email for a
significant change is the same machine. Build 3A2's send so a second audience (owners only) is a small later change; do
not build that audience now.

## Session 3B — the database, private storage and the one rule (nothing anyone sees)

1. **The migration**, numbered after the highest in `supabase/migrations/` at commit time (556 when written). From
   `/db`'s read:
   - **`photo_answers`**, append-only: the club, exactly one subject (a house league sign-up, a tryout application, or
     a rep roster place, each its own nullable reference with a check that one is set, the continuity-link table's
     pattern), the answer (yes or no), the words' version and the exact sentence shown, who recorded it (family or club,
     and the user for a club record), the guardian's name and the date for a written one, the guardian email, when.
     The current answer is the subject's latest row; a change or withdrawal is a new row. **Never keyed to the child's
     family record** (`org_children_join` deletes the absorbed child and its cascades). **Not `family_consents`** (its
     scope and basis checks, yes-only rows, no version, no recorder). The effective answer for a roster place is its
     latest club-recorded row, else its source tryout's answer (P3), read at query time, never copied.
   - **`photos`**: the club, team and season together or neither (a check), an optional rep game and an optional
     tournament registration (both set to null if deleted) with a name-free event label and date kept on the photo,
     the sender and their staff membership (set null), the sender's tick (time and words' version), the private storage
     path (ours, never the phone's name), the state, the label, who chose it and when, `clear_after`. Season comes from
     the game's season when a game is given, else the team's working year at send, frozen at insert.
   - **`photo_subjects`**: the photo and the roster place, written at the pick; **set null on delete, and a null
     subject keeps holding the photo back until the club clears it** (a removed player can never release a photo).
     Every untick of a held-back player keeps who and when.
   - **`photo_placements`**: the photo, the place (team page or banner), who chose it and when, taken down (who, when),
     taken off by a coach (who, when). One team photo per team and season, one banner per club (partial unique
     indexes). The club's banner pointer, if one is kept, is set null on delete and the home falls back to no banner.
   - **`photo_storage_removals`**: a queue filled by a delete trigger, the form-files pattern, so a cascade never
     orphans a file.
   - The "News and Photos" capability key on members (owner and admin on by default; `lib/roles.ts` and the
     role-defaults guard).
   - RLS on with no policies and no grants to anon or authenticated (the house posture); every new table gets its
     service-role grant.
   In the same unit: `DATA_DICTIONARY.md` entries, `npm run refresh:snapshots`, `check:dictionary`. **Applying to dev
   needs the owner's word in this session**; add the production step where the release reads it
   (`supabase/migrations/MANUAL_PROD_STEPS.json`). `/db` reads the migration before it is applied.
2. **Private storage.** A new private bucket, the shape of migration 513's. Path `{org_id}/{photo_id}.jpg`.
3. **The one rule**, in two halves that every caller uses and nothing else: a service-role SQL function for the data
   (placed, not taken down, not taken off by a coach, every counted subject's effective answer is yes, a blank counts
   as no) and one server helper for the rest (the club shows a families' email, `module_public_site` and, for a team
   photo, `module_rep_teams`, the photo switch is on, the org is not a test or preview club). Computed at read time;
   never a stored "showable" flag.
4. **The photo route.** Streams the bytes after the rule passes; **no signed links** (a link made before a No still
   opens after it). Sends `Cache-Control: no-store` and `X-Robots-Tag: noindex`; uploads with a zero cache time. One
   "not found" for missing and not allowed. Check how the host's CDN treats `no-store` on dev or staging and say what you
   found. The page that embeds a photo reads the same rule.
5. **The photo switch.** Off by default; on only where the new versions from 3A are current. Every photo surface,
   including the family's question, reads it.
6. **Guard tests, the database half:** the route and every page call only the rule; a photo that may not show returns
   not found; a removed roster place keeps holding; a new season starts with no answers; a withdrawal hides at once; no
   coach route imports the answers module; the answers' words have one home with a version.

## Session 3C — the family's question (Pass 1, behind the switch)

**Gate before code:** tab 2 (house league card, computer and phone), tab 3 (the tryout card) and tab 4 (Your sign-up)
are the spec. The camp card only if camp sign-ups exist (start condition 5).

1. **The words** live in one module with their version (P5), exactly as plan §10 "Stage 3 (drawing)". The card's
   fixed words sit once at its top; one question per child below them (a deliberate change from `QuestionField`'s
   per-question help, named on tab 2).
2. **House league sign-up:** a "Photos · optional" card after "Documents and agreement" (the club-email box stays
   inside that card), one `QuestionField`-style Yes/No per child, neither picked, "Clear my answer" under a picked one,
   "A blank answer counts as No." The answer is written by the route, fail-closed blank, with its own write path: the
   sign-up's own answers lock when teams are made and this one must not (`/db` trap 4).
3. **Your sign-up:** a Photos block per child that stays changeable after the lock ("You can change these any time this
   season."), "No answer yet, so it counts as No" with Answer for an older sign-up (W5), the change window, and the
   saved line in §10's words. A No hides at once.
4. **The tryout form:** its own "Photos · optional" card after "Before you submit, please confirm", the question
   "Photos that include this player, if they make the {team} for {year}", "Your answer has no effect on whether this
   player makes the team. The coaches and evaluators never see it.", the change line naming the club's email. Guard
   test: the answer never reaches a scorecard, the evaluators' screens or a coach.
5. **Help (`/docs`):** remove the house league help's "a photo release" suggestion and its search words
   (`lib/help-content/house-league.tsx` ~:335, :266-267, :1389); a family line for Your sign-up.

## Session 3D — the coach's send

**Gate before code:** tab 5 is the spec (the glance row, the team's Photos page, the game row, the tournament button on
a computer and a phone, the send window, sending and part failure, the chips table). Rep staff only; no house league
door (the note on tab 5).

1. **The shared re-save gains HEIC**: extend `lib/org-image-resave.ts` (do not fork it) to read an iPhone photo, apply
   the turn, fit one large web size, write no metadata, keep no original. Prove it on a real HEIC file. A file it still
   can't read gives tab 10's words; a video is refused ("Videos can't be sent here.").
2. **"Send photos to the club"** on the staff sheet: a standard grant, on in every kind's preset, a switch that saves as
   tapped (`CoachStaffSheet`); the server checks it on every send.
3. **The doors:** the "Photos" row in "Your team at a glance" (figure: how many are on the site), the team's Photos page
   (lime "Send photos to the club", the sent list with chips), the "Photos" row in a game's "On this event" list, and
   "Send photos" in a tournament record's header. The game and tournament doors open straight into the phone's photos
   with the event filled in.
4. **The send window** (KitDialog form: full screen on a phone): thumbnails with a 44px remove, "+ Add more photos", up
   to 20, "From" picked for you, the required tick in C8's words, "Sending publishes nothing. {Club} chooses what
   shows.", "Send N photos"; "Sending 3 of 4…"; a part failure keeps what arrived and "Try again" sends the rest; full
   storage keeps the photos picked and tells the club (S4).
5. **Chips (RepChip):** Awaiting the club · Kept · On the site · Held · Taken off · Passed on · Removed, with §10's lines.
6. **Taking a photo off:** from the photo's own screen, a question window, "Take it off"; it lands at the top of the
   club's To look at as "needs your decision". A coach never puts it back or deletes it.

## Session 3E — the club's side

**Gate before code:** tabs 3, 6, 7, 9 and 10 are the spec. **Draw first, before code, and show the owner:** the Answers
table and Record a written answer at 390, and the platform-admin door for Q6 (none is drawn).

1. **Photos, a second tab on the Public site page** (the rail has no sub-rows; `familiesTabs` is the pattern), with one
   view switch: To look at · Answers · On the site. The Public site row's count includes photos waiting. A News and
   Photos holder without the site editor sees the page with the Photos tab only.
2. **To look at:** groups oldest first, a band per team with a count, a door row per game or tournament (thumbnails,
   sender and age, the team's exception only), the coach's take-offs first, the full-storage line. No lime in the list.
3. **Look at these** (800 wide; full screen on a phone): who is in it (W1, with the untick record), the held line naming
   who and why, "Record {name}'s written answer" for owners and admins, where it shows (in Pass 1 "Keep it for later"
   only; Pass 2 adds the team photo), the label, "Pass on this one", "Choose this photo", "Pass on all N from this game".
4. **Answers** (a table: Player · Answer · How it came · Date, bands No answer / No / Yes, rows open the player),
   "Copy the question", **Record a written answer** and **Record a change** (owners and admins only; the tick in §10's
   words; a No takes photos off at once), the new-season line.
5. **On the site:** door rows, the photo's own window ("Choose it again", the held reason, "Delete this photo" at the
   bottom with its own confirm, `btn-danger`), the take-down question window, the withdrawn-answer callout naming the
   player and the social-media reminder (kept on the photo until it is deleted).
6. **Upload photos** (the club's own): filed under a team and event, or under no team with the required tick.
7. **News and Photos** in the member window, folded under Public site with its one-line sentence (`ManageMemberDialog`).
   Help: a rep coach given it sees every team's answers.
8. **Q6:** the platform-admin door to find a club's photo and take it off, with the 10-day rule written down.

**DRAWN and RULED 2026-11-28** (owner: "Stage 3E asks: all as recommended"): the gate's drawings are
`CLUB_WEBSITE_STAGE3E_DRAWINGS.html`, https://claude.ai/artifact/Y4BFCvBZm3KuM9kgsHfEyJ, and are the spec beside tabs 3, 6,
7, 9 and 10 of the Stage 3 page; the 14 rulings (A1–A7, T1, Q6a–Q6f) are in plan §7 and override this list where they
differ. In short: phone rows "{date} · {how it came}" under the answer bands, no chip, and the computer table drops its
Answer column; one team at a time by the team pill; "How it came" only from what the record backs (left blank on the tryout
form, no tryout this season, call-up); an optional email box; neither answer picked; "Copy the question" copies the roster
question with /legal's optional paragraph, stored with the version; **T1 and Q6f each change an unserved legal text** (the
tryout note "…while the team is being picked" with a new question version and Privacy :195; Privacy §9's 90 days gains "or
a parent asked us to take it down"), sha and notice key moved in the same unit and `/legal` reading the words; **Q6 tells
the club on its Photos screen, never by email** (Privacy :427 stands), two steps on the club record's Access tab (telling
starts the clock; the take-off opens after the 10th day), the urgent tick, the club can't put it back and our staff can from
the Story. /legal's read is §12 of the photo review file.

**BUILT on dev 2026-11-28; CLOSED and committed 2026-11-29** (plan Progress, "Session 3E closed"). As first built: (plan Progress, "Session 3E built"): mig 566 written, /db read (no blockers; its lock-order, LEAST and starts-open fixes applied), applied to dev 2026-11-28 at the owner's word (fixture 21/21); /legal build read = §13 of the photo review file (one MUST-FIX is an owner call: the upcoming Privacy :176-178 sentence about who confirms a photo's tick, now that the club's own upload under a team carries it). The walk follows the apply.

## Session 3E close — /simplify, /review, /docs, /marketing, then the commit (owner 2026-11-28: "give me the prompt")

Paste into a fresh chat: *"Read and follow docs/projects/active/CLUB_WEBSITE_STAGE3_BUILD_PROMPT.md — Session 3E close"*.

**What 3E left (read the plan's Progress entry "Session 3E built" first):** the club's side is built on dev and NOT committed;
mig 566 is applied to dev (fixture `tests/sql/club-photos-fixture.sql` 21/21); `club-photos-guard` 55/55; typecheck clean on the
3E files. Nothing has been tried in a browser. **Open owner call, ask it first, do not apply it unasked:** /legal §13's MUST-FIX
(the upcoming Privacy 2027-01-11 :176-178 sentence on who confirms a photo's tick; the recommended words are in §13; an edit
moves the privacy sha in `lib/legal-documents.ts` and `lib/policy-notice-words.ts` together, and the walk §586 / §590 texts
are unaffected). Two console choices the helper made are the owner's to keep or change (the urgent button red; the club's full
name in the window titles).

**The 3E files** (commit ONLY these, through a private index — `reference_partial_commit_shared_tree.md` in auto-memory — never
`git add -A`; re-check the branch is `dev`):
- New: `supabase/migrations/566_a_club_looks_at_its_photos.sql`, `lib/club-photos-club.ts`, `lib/club-photos-access.ts`,
  `lib/club-photos-route.ts`, `lib/club-photos-staff.ts`, `app/api/admin/photos/` (5 routes), `app/[orgSlug]/admin/public-site/
  photos/page.tsx`, `components/admin/kit/club/photos/` (5 files), `app/api/platform-admin/orgs/[id]/photos/` (2 routes),
  `app/platform-admin/orgs/[id]/PhotoTakedownWindow.tsx` + its CSS module, and the drawing step's
  `docs/projects/active/CLUB_WEBSITE_STAGE3E_DRAWINGS.html`.
- Changed (whole-file ours unless noted): `lib/club-photo-words.ts`, `lib/club-photo-answers.ts`, `lib/club-photos-coach.ts`
  (two exports), `components/coaches/photos/CoachPhotoSend.tsx` (two exports), `lib/admin-kit-nav.ts`, `lib/admin-page-help.ts`,
  `components/admin/kit/useAdminKitNav.ts`, `components/admin/AdminBarPlace.tsx`, `components/admin/kit/club/ClubBriefProvider.tsx`,
  `app/api/admin/club-brief/route.ts`, `app/[orgSlug]/admin/public-site/page.tsx`, `components/admin/kit/club/ManageMemberDialog.tsx`,
  `app/platform-admin/orgs/[id]/ClubRecord.tsx`, `lib/platform-story.ts`, `lib/legal-documents/privacy/2027-01-11.md`,
  `lib/legal-documents.ts`, `lib/policy-notice-words.ts`, `tests/unit/club-photos-guard.test.ts`, `tests/sql/club-photos-fixture.sql`.
- Shared — ONLY this work's hunks: `docs/agents/db/DATA_DICTIONARY.md` (the photo sections), `supabase/migrations/
  MANUAL_PROD_STEPS.json` (the 566 entry; the 565 entry is ANOTHER session's), the dev snapshots (this change's rows only; filter
  out other sessions' uncommitted tables as 3C did), `docs/projects/active/CLUB_WEBSITE_ENHANCEMENTS_PLAN.md` (§7's 3E rulings
  and the two 3E Progress entries), this file, `docs/agents/legal/CLUB_WEBSITE_STAGE3_PHOTO_DRAWING_REVIEW.md` (§12, §13), the
  board line `club-website` in `docs/agents/strategy/OWNER_BRIEF_PROJECTS.json`. After the commit, `git show --stat HEAD` and
  grep HEAD for a duplicate of every shared-file hunk (another session's commit can carry yours).

**The close, in this order:**
1. **`/simplify`** on the 3E diff. Known candidates: the console door imports `staffDeadline` from the club module, which pulls
   the answers module in (move the 10-day rule to a tiny module both read); `fitForSending`/`fromText` now exported from the
   coach's send component for the club's upload (a shared photo helper instead?); `clubPhotoDetail` reads twice for Choose it
   again; the Answers route reads every team's list for the pill's counts (fine at a handful of teams — say so or slim it).
2. **`/review`** (high-risk: auth, a migration, legal words). Lenses that matter: no coach route reaches `lib/club-photos-club.ts`
   or the answers (it reads names and reasons); the holder never receives a guardian's name or email; recording is owners and
   admins only; the photo routes answer one not-found; a No takes photos down and a Yes never brings one back; our staff can't
   act past the 10 days or twice; the club can't put back what our staff took off; `photo_place`'s F3 replace never pushes a
   held photo onto a page; the brief's `clubPhotos` count is present exactly where the routes open (the nav reads it).
3. **`/docs`**: three club articles from tab 11 — "Photos on your club's site", "Recording a family's written answer",
   "Taking a photo down" — plus a line that a rep coach given News and Photos sees every team's answers; point
   `lib/admin-page-help.ts`'s `public-site/photos` topic at the new article (it points at the editor's for now). The site
   editor's banner entry and the fourth article ("Sending photos to your club") are 3D/3F's, check whether 3D wrote it.
4. **`/marketing`**: one pass over `CLUB_PHOTO_WORDS` in `lib/club-photo-words.ts`, the roster question (A7: "/marketing reads
   the new words once before the walk" — a change to the question's words is a NEW version and a new pin), and the console
   window's words. Apply what it finds; no AI-written words.
5. **The checks again**: `club-photos-guard`, the nav, page-help, role-defaults, legal and policy-notice tests, the fixture on
   dev, `npm run verify:changed`, typecheck on the touched files.
6. **Commit at the owner's word**, in two commits if the review's fixes are large (the migration and its records may go in their
   own). The message says what the club sees, the five calls, mig 566 on dev, and the owner's words.
7. **Restart the dev server** (new files, shared modules): stop it, clear `.next`, `npm run dev`, check the login page returns
   200 — then write the walk (Owner QA Ledger, one purpose per walk: the club's pick and Answers; take-down and our staff's door
   need a placed photo, so the walk's setup places one by hand on dev and says so), with exact logins (`UATPassword2026!`),
   published as a checkable Artifact.

## Session 3F — Pass 2: the public places, then the close

> **2026-11-30, part 1 built on dev and committed the same day** (plan Progress, same date): items 1, 2, 3, 4 (the route, no schedule),
> 4d, 4e, 4f, 4g, plus the pick's "Where it shows" (the pick put nothing on a page) and Put it on the team page. Three owner
> calls the same day: a held team photo's choice is greyed with a reason; an old banner keeps showing (phones too) until
> replaced or removed; switch off = exactly today. **Still owed:** 4b and 4c (draw, then build), the schedule (owner's word),
> the close (item 5), the walks.

**Gate before code:** tab 8 is the spec (the team page on a phone and on the capture's computer geometry, the banner
band on a phone, the banner field and its chooser).

1. **A rep team's photo:** under the name on a phone, top of the side column on a computer (F1), one per team and season
   (F3), the take-down line under it with the club's email (D2; the email opens with the team's name in its subject).
   Alt text "Team photo", never a name. Absent, not greyed, when it may not show.
2. **The banner on phones (A9 B):** a 130px band under the club bar, a plain centre crop (no face detection), and the
   Look panel's words in §10 ("on computers and phones"). The banner chooser lists only photos under no team (F2);
   "Upload a photo" files to the shelf under no team. The banner's existing public address is retired for photos from
   the shelf: the banner is served through the photo route.
3. **Guard tests, the leak half:** no photo in a share card, link preview, `og:image`, email, PDF, calendar feed,
   sitemap or manifest (widen `lib/club-share.ts`'s "never a player" guard to name the team photo and the banner); no
   name in alt text, file name or label; no photo or caption reaches any AI service.
4. **The clear-out:** the sweep route (12 months; 90 days after a No) and its removal queue are built; it also deletes
   `photo_send_refusals` rows **90 days after they were made** (3D, mig 563: the upcoming Privacy Policy §9 promises it, owner
   2026-11-28) and bucket files with no `photos` row (/legal 3D S3); **the schedule is
   its own migration and is created only on the owner's word in that session** (shared automation, AGENCY_RULES). Until
   it runs, nothing clears; say so in the release notes.
4b. **A written No for a player who has left, or a past season (owner 2026-11-28, from 3E's /review: "Before switch-on").**
   Today a written answer is recorded only for a player on a team's working-season roster, so a family whose child left or
   whose season rolled over has nowhere to have its No recorded, though the upcoming Privacy Policy says a family can change
   its answer at any time (the club can only take the photos down by hand). Draw the door first, then build it; **the photo
   switch does not go on without it.**
4c. **A way to untick after the pick (3E close).** A counted player whose roster place was deleted holds the photo for good:
   `photo_place` refuses it and no screen unticks once the photo is chosen, though the build rule says it holds "until the
   club clears it". Draw where the club clears it (the photo's window), then build it.
4d. **The Overview's Public site card shows both (walk §595 call 1, ruled A 2026-11-29; the ruling named no session).**
   Online or Offline **and** the waiting number. Today the number replaces the chip (the program cards in
   `components/admin/kit/club/ClubHubKit.tsx`).
4e. **The access-change email for someone who keeps Photos (walk §595 call 2, ruled A 2026-11-29: "Fix in 3F").** When
   Public site is turned off and News and Photos stays on, the email says **"You can no longer open Public site."**
   (`describeAccessChange`, `lib/member-access.ts`), though they still open its Photos tab. It says instead that the
   site editor is gone and Photos stays; the words go through the close's `/marketing` pass.
5. **The close:** `/simplify`, `/review`, `/legal` (the built words against the frozen versions), `/docs` (the four new
   articles: photos on your club's site, sending photos to your club, recording a family's written answer, taking a
   photo down; the site editor's banner entry), `/marketing` (one pass over the shipped words), `/design` against the
   drawing. Then the walks (Owner QA Ledger; one purpose per walk: the family's question, the coach's send, the club's
   pick and take-down, the public places), with exact logins. Demos follow the product through `/demos`: drawn or
   licensed pictures of fields and crowds from behind, never a real club's photos, never a child.

## Hard limits (every session)

- No AI-written words; no photo or caption sent to an AI service (the Data Terms); no face detection anywhere.
- No child named in any public place, alt text, file name, label or caption. Names appear only on the club's private
  screens, and never on a coach's.
- No player photo in posters, share images, previews, downloads, emails or push. Nothing is emailed about photos to
  anyone (W4, W5, legal CASL note); statuses live on the screen of the person they are for.
- Every picture re-saved through the one helper without location data; no original kept beyond one large web size; no
  video stored.
- Photos are never in a public bucket and never served by a signed link.
- Times only "8:00 a.m." through `formatTime()`; dates through the project's date helpers.
- No motion; no follow, alert or share control in a browser.
- Words come from §10; anything new goes to `/marketing` in one pass before the walk.
- No commit without the owner's word; no push.

## Release order (for `/release`; no dates)

1. The notice (3A2) on production with the three versions frozen as upcoming: **before that promote, rename the three
   `2027-01-11` files and registry entries to the promote day + 35 days** (same text, same sha256; owner 2026-11-27), and
   apply mig 558 to production first; then the owner presses "Send the notice" (Records › Policy notice) before its "Send
   by" day; the versions take effect by themselves on their date (3A2 ruled A, 2026-11-27).
2. The migration on production (3B), then the clear-out schedule only with the owner's yes (3F). **The schedule is mig 571
   (`club-photos-sweep`, 09:13 GMT = 4:13 a.m. Toronto in winter), on dev since 2026-11-30 (cron job 24); on production
   it waits for 559, 563, 566 and the 3F code serving there** (`MANUAL_PROD_STEPS.json`, pending).
3. The code, with the photo switch off.
4. The location fix's one-time pass (`scripts/resave-org-images.mjs --prod --write`), with the owner's yes.
5. The switch on, **only when both hold**: the new versions are current (step 1) — and, by the notice's own words, not
   before the day after their date — and the clear-out schedule exists
   (step 2; 3A's finding: the 90-day promise can fall due 90 days after the first No, and nothing clears until it runs).

## Done means

Pass 1 and Pass 2 built to the drawing, every ruling above held, the guard tests in place, the help and words
settled, the walks passed, and nothing public until the new policy versions are served. Records: the plan's Progress
and §6, §10 if words changed, the PM brief if scope moved, the board line (phase and next), the Owner QA Ledger.
