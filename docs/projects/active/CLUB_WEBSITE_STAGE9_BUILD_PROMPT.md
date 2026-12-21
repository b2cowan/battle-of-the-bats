# Club Website Enhancements — Stage 9 build prompt (The share kit)

> Written 2026-12-16, after the Stage 9 drawing was ruled: the owner, *"i agree with your recommendations in the drawings, get me
> the build prompt"* — all ten asks q1–q10 = A, no notes.
> **Four sessions, in order**, each pasted into a fresh chat (`/clear` first):
> - **9A** the sign-up record and "Email me when it opens": *"Read and follow docs/projects/active/CLUB_WEBSITE_STAGE9_BUILD_PROMPT.md — Session 9A"*
> - **9B** the two sends, the email, the unsubscribe and the clocks; **9C** the poster and the picture; **9D** the win picture and
>   the Stage 9 close, the same way.
>
> Plan: `CLUB_WEBSITE_ENHANCEMENTS_PLAN.md`. Read §6 Stage 9 and §7 "Stage 9 (Share kit) … RULED 2026-12-16". Status lives on the
> board (project `club-website`).
> **The drawing is the spec:** `CLUB_WEBSITE_STAGE9_DRAWINGS.html`, https://claude.ai/artifact/4bdSc811LsNupvBT2rvZvm. Tabs: 1 what
> already exists, 2 the fence poster, 3 the picture and where the admin gets it, 4 "Email me when it opens", 5 the win picture, 6 the
> asks. **The drawing's frames are the look; the shipped CSS and the shipped admin kit are the truth.** Where they differ, the shipped
> code wins; say so.
> Where this prompt and the plan differ, the plan wins. Where the plan and the CODE differ, the code wins. **Say so out loud before
> you build on a plan claim.** The 24 Nov drawing was wrong three times (tab 1); this prompt's code citations come from a census run
> 2026-12-16 and are leads, not evidence: open the lines before you rely on them.

## ⛔ Start conditions (every session)

1. The ten rulings are in plan §7, ticked ("Stage 9 (Share kit) … RULED 2026-12-16"). If not, stop and tell the owner.
2. **Other sessions share this working copy and the dev branch.** Commit through a private index (auto-memory
   `reference_partial_commit_shared_tree.md`), never `git add -A`. The plan, the board, the dictionary, `MANUAL_PROD_STEPS.json`,
   the help files and the cleanup queue are shared: commit only your hunks, then `git show --stat HEAD`. **No commit without the
   owner's word.** No Co-Authored-By line.
3. **Dev server:** check whether one is already running and healthy first. Start it only with `npm run dev` in its own window
   (AGENTS.md "Local Dev Server"), confirm the platform-admin login returns 200 and the log has no Supabase `EACCES`. Restart once
   near the hand-off (these sessions add files and migrations).
4. **Product Manager UX summary first** (AGENCY_RULES): what a club admin, a coach and a parent see and do differently after THIS
   session, and the session's plan. No code until it is said.
5. **Production is read as counts and schema only** (owner ruling 2026-11-18). Fixtures, probes and walks run on dev.
6. **Shared automation needs the owner's word IN the session** (AGENCY_RULES 2026-09-26). Session 9B adds a scheduled job: ask
   before writing it, and commit it on its own with a message that says what runs and how often.
7. **Not in Stage 9, however tempting:**
   - **Posting straight to Instagram** (parked with option C). The admin saves the picture and posts it themselves.
   - **Any photo, player name or number** on a poster, a picture or the email. The templates never read a photo.
   - **A confirmation email** (A10 = A, 2026-11-24).
   - **"Email me" for a standalone coach's team** (q9 = A).
   - **A list or export of the waiting addresses** (q4 = A).
   - **A tournament poster or picture for the tournament plans** (out of scope, /strategy 2026-12-16).
   - **A loss, any final score, or a house league result as a picture** (q7 = A).
   - **A plan gate or an upgrade prompt.** It rides the existing modules (q2 = A).
   - **A scan count, a tracking tag on the QR code, or any count of who opened the email.**
   - **Changing the four square pictures already built** (score, award, Season Wrapped, keepsake).

## What the owner ruled (plan §7, 2026-12-16; build exactly this)

All ten were A:

- **q1 shape:** every picture this stage makes is **portrait, 1080 × 1350**. The 1200 × 630 link preview stays automatic and unchanged.
- **q2 plans:** part of the club website as sold, **no new key**. House league items follow `module_public_site` + `module_house_league`
  (League Plus, Club, Club · Association); tryout items and the rep-win picture follow `module_rep_teams` (Club, Club · Association);
  the championship picture follows the trophy case (`module_public_site`). A standalone Premium coach team gets the tryout poster and
  picture where its public tryout page exists (`publicClubRefusal` lets a team workspace through for team pages).
- **q3 legal:** take /legal's fixes as drawn, and a new dated Privacy + Data Terms version before the first production use (below).
- **q4 waiting list:** the admin sees a **count only**, before and after it goes. No names, no export.
- **q5 poster sponsors:** the sponsors **the page the code opens already shows**, first three, same-size tiles; no foot when there are none.
- **q6 credit:** the plain "Made with FieldLogicHQ" line, never a link, address, code or offer; on the poster under the sponsor tiles.
- **q7 results:** a rep team's win from News, and any trophy case row. Nothing else.
- **q8 coach's door:** a club team's coach gets "Poster and picture" for their tryouts too (coaches portal, Tryouts › Set up).
- **q9 standalone "Email me":** not in this stage.
- **q10 parent's own take-off:** a quiet "Take my address off" on the same public card.

## Findings that are build rules (not asks)

1. **The registration-opens date is the season's existing Form opens** (`registration_open_at`; admin block
   `components/admin/kit/club/league/SeasonRecordBlocks.tsx` ~:228-285; public line `publicRegistrationLine` in
   `lib/league-registration-state.ts` ~:119-122). **No new date field.**
2. **Tryouts have no opening date.** Sign-ups are a switch (`rep_program_years.tryout_open`). **Only the club admin opens them**:
   the PATCH in `app/api/admin/rep-teams/teams/[teamId]/program-years/[yearId]/route.ts` (~:146-151, ~:191). The coaches portal only
   reads it (`tryout-sessions/route.ts:65`); rollover and provisioning write `false` only. The tryout email therefore sends from that
   one writer, on a false→true change. If you find another writer, say so and cover it.
3. **The shipped Sign-ups section** (`app/[orgSlug]/admin/rep-teams/teams/[teamId]/tryouts/page.tsx` ~:360-380): Copy link (ghost)
   shows only while open; Open/Close sign-ups is `btn btn-outline`, never lime. "Poster and picture" is another outline button. The
   waiting count sits **after** the address and the "While sign-ups are closed…" note.
4. **House league header** (`app/[orgSlug]/admin/house-league/seasons/[seasonId]/page.tsx` ~:130-145): "View season page" is an
   outline button with an icon, icon-only on a phone, hidden while the season is a draft. "Poster and picture" matches it exactly,
   including the phone and draft behaviour.
5. **News wins are rep-only** (house league never posts, N17). The win window is `WinWindow` in
   `components/admin/kit/club/news/NewsWindows.tsx` (~:662). The picture block is its **last** block, below "Add a line" and the
   game's photos.
6. **Trophy case rows have no menu** (the drawing's tab 5 said "each row's menu"; wrong). Each row opens `TrophyWindow`
   (`components/admin/kit/club/trophies/TrophyWindows.tsx` ~:187). Put "Picture for Instagram" inside that window, as its last block.
7. **Pictures are client canvas, square-only today** (`lib/share-picture-look.ts`: `paintGround`, `drawLogoTile`, `drawCredit`,
   `canvasToPng`; size is one number, rule at y = 950). Portrait needs width and height split **without changing what the four built
   pictures draw**: add a guard that their output is unchanged. Save uses the shipped path: `canShareImageFiles` / `shareScoreImage`
   in `lib/share-card.ts`, falling back to `deliverFile`.
8. **The poster is a server-side PDF**, copying the public rules PDF route
   (`app/[orgSlug]/[tournamentSlug]/rules/pdf/route.ts`: rate limit, logo data URL, QR from `lib/export/rules-qr.ts`, `import('jspdf')`,
   letter, `output('arraybuffer')`). The Track P room card (`lib/preview-room-card.ts`) shows logo + colours + QR in jsPDF.
9. **Timed sends need a scheduled job.** No generic "send what's due" job exists; every pg_cron tick calls one sweep through
   `app_cron_http_tick` (migration 183) and a platform-admin route checked by `scheduledCall` (`lib/cron-auth.ts`). Follow the
   205/470 pattern: its own migration with `cron.schedule`, its own route, a `MANUAL_PROD_STEPS` entry (cron schedules are invisible to
   the drift check). Do not ride `schedule-change-notices`.
10. **Email envelope:** copy the sponsor offer (`lib/sponsor-offer-email.ts`): refuses with no mailing address or contact email,
    checks the address stops, builds a per-(org, email) unsubscribe token, sends in the club's name with Reply-To the club contact and
    the one-click headers. Add a **new token kind** (`lib/unsubscribe-token.ts`) and a new stops table, handled by
    `app/api/unsubscribe/route.ts` + `app/unsubscribe/page.tsx`. Close with `platformLineWords` ("Sent through FieldLogicHQ, the
    software {club} uses.").
11. **Club identity:** mailing address `org_public_site_content.mailing_address` and contact `org_public_site_content.contact_email`
    via `clubContactAndMailingAddress` / `clubPublicContact` (`lib/club-email-context.ts`), never `Organization.contactEmail`.
12. **Public form protection:** `FixedWindowRateLimiter` + `clientIpFrom` (`lib/rate-limit.ts`, per visitor and global) and the
    hidden `website` trap field answered with a quiet `{ok:true}` (`components/public/ClubEventSignupForm.tsx`, its sign-up route).
13. **Amplify drops un-awaited work** (auto-memory `reference_next_after_amplify.md`; a guard test fails a new `after()` send). Every
    send is awaited.
14. **One spelling:** clock via `formatTime()` ("8:00 a.m."), dates via the shared formatters; `npm run check:spelling`.

## The /legal MUSTs (binding; from the 2026-12-16 read of the drawing)

1. The "Email me" button shows only when the club has **both** a mailing address and a contact email, **and** only while something
   is known to be coming (a season with a future Form opens; a team with tryout days and sign-ups off).
2. The consent words (**amended by the owner 2026-12-17**, see `docs/agents/legal/OPENING_EMAIL_CONSENT_WORDS.md`): "{Club}, {mailing address}, will email this address once, when {2027 House League}
   registration opens / when sign-ups open for {U13 Ospreys} tryouts ({2027} season)." No "Nothing else", unsubscribe mention or
   how-to-withdraw in the window; the email itself still carries MUST 7's foot and unsubscribe. (/marketing may polish.)
3. The yes is the typed address plus the button: no box, nothing pre-ticked, no second purpose, no name, no child, no phone.
4. Store with each sign-up: the address (normalized), the time, **the exact words shown** (or a words version that reproduces them),
   the club, the page and the season or program year by id. **No IP address.**
5. The same answer every time (already waiting, new, trapped, rate-limited), so the window never tells a stranger who signed up.
6. **Send once per row.** Claim the row before sending (atomic), so a retry, a second tick or a re-opened switch never doubles it. The
   email names the same season or team the sign-up named.
7. The email foot: "You asked for this one email on our website on {date}. You won't get it again, and your address is used for
   nothing else." · club name · mailing address · contact · Unsubscribe · "Sent through FieldLogicHQ, the software {club} uses."
8. The unsubscribe works for at least 60 days after the send and is acted on at once; the stop entry **survives** deletion of the
   proof record and keeps the address from this list for as long as the club exists.
9. **Clocks:** proof kept 3 years after the send, then deleted; unsent: 60 days after the last Form opens date shown (season cleared,
   closed or deleted counts as cleared); tryout list unsent: once the last tryout day has passed.
10. **Remove an address** for the admin (types it; removed if waiting; same answer either way; kept as a stop), and **Take my address
    off** for the parent (q10; same rules).
11. The addresses are never shown, exported or reused. Platform staff reading the proof records is logged.
12. Templates never read a photo; the QR code is the plain page address with no tag; the poster claims no scan counts.
13. **A new dated Privacy + Data Terms version names this list and its clocks before the first production use** (minor, no notice
    email, per the 2026-12-04 precedent). /legal's suggested sentences are in plan §7's Stage 9 entry. Until that version is in force,
    production never renders the button: gate it on the registry (`lib/legal-documents.ts` `inForceAt`), as the Instagram post was.

## Read first (delegate broad reading to a helper; open the lines a conclusion turns on yourself)

The drawing (tabs 1–5), plan §6 Stage 9 + §7 Stage 9, this prompt's findings. For 9A/9B: `lib/sponsor-offer-email.ts`,
`lib/unsubscribe-token.ts`, `app/api/unsubscribe/route.ts`, `lib/family-email.ts` (send + optout re-check pattern), migration 205
and 470 (cron pattern), `lib/cron-auth.ts`. For 9C/9D: `lib/share-picture-look.ts`, `lib/award-share-picture.ts`,
`components/coaches/AwardShareWindow.tsx`, the rules PDF route, `lib/preview-room-card.ts`.

## Session 9A — the sign-up record and "Email me when it opens" (q4, q10; drawing tab 4)

1. **Migration 656** (check the number is still free): the sign-up table (org, kind season|tryout, season id or program year id,
   normalized email, words version + words shown, page, created_at, claimed_at, sent_at, removed_at) with RLS denying public reads,
   a unique (target, email) so a repeat is a no-op, and the stops table (org, normalized email, source, created_at). `/db` reads the
   migration before it is applied; apply to dev at the owner's word; dictionary + `npm run refresh:snapshots` in the same unit;
   `MANUAL_PROD_STEPS` entry (prod before the code).
2. **Public:** the button on the season page's "Registration opens {day}." card and on the tryout page's not-open-yet card (solid,
   the card's one action), the sign-up window (phone sheet / desktop window), the done line that replaces the button on that device
   ("We'll email you once, when registration opens."), and the quiet "Take my address off". One public route each for sign-up and
   take-off: rate limit, trap field, same answer, MUSTs 1–5.
3. **Admin:** the count under Form opens (house league Registration block) and after the address in tryout Sign-ups; **Remove an
   address** window. Count only. The "Sent to N on {day} at {time}" line reads from the table (it fills in 9B).
4. Guards: the button's show/hide rule (both identity facts, the coming states, the policy gate stub), same-answer responses, no IP
   column, no list endpoint, count only.
5. Close the session: `/simplify` if a new shared helper appeared, `/review`, `/legal` on what was built, `check:layout -- --changed`,
   the walk (checkable artifact, Owner QA Ledger section, exact fixture logins), commit at the owner's word.

### 9A built (2026-12-17) — what 9B inherits; read before 9B starts

Walk §687 (owner QA ledger), https://claude.ai/artifact/MS4VmPxkzZHZVHKAZK9x6K. Migration 656 on dev (2026-12-17); prod before the code.
- **Where 9A differs from item 1 above (said out loud in 9A):** no `removed_at` — a take-off or Remove an address DELETES the
  waiting (unclaimed, unsent) rows and writes a stop; sent rows stay as proof. The stops table's time column is `stopped_at`.
  Stop sources: `visitor` (Take my address off), `club` (Remove an address), `unsubscribe` (9B). No `MANUAL_PROD_STEPS` entry:
  `check:manual-migrations` does not ask for one for a table-only migration, and the drift gate sees the tables.
- **The shipped Registration block has no read-mode "Form opens" row:** the count sits under "Registration dates".
- **One helper owns both tables:** `lib/opening-email-server.ts` (a guard pins that no other file touches them). Words and the
  show rule: `lib/opening-email.ts` (`OPENING_EMAIL_WORDS_VERSION` is stored with each row). Policy switch:
  `lib/opening-email-switch.ts` (`OPENING_EMAIL_POLICY_VERSION = null`: on with a test Stripe key, off in production; the
  take-off and the admin Remove write nothing while it is off).
- **9B must (from /legal's and /review's 9A reads):**
  1. Claim the row atomically, then **re-check the stops after the claim** (a take-off can land between a sign-up's stop check
     and its insert, and take-off leaves claimed-but-unsent rows). Never send a claimed row whose address is stopped; clear
     claimed-never-sent rows by clock.
  2. Unsubscribe: a new token kind that works at least 60 days (the sponsor tokens never expire: copy that), acts at once and
     writes a stop with source `unsubscribe`. Foot per MUST 7, Reply-To the club contact, one-click headers, no offer.
  3. **Clock gaps in the schema:** an unsent row whose season or program year was deleted has a NULL target (delete it at once,
     or from `created_at`); a cleared Form opens leaves no "cleared at" stamp (add a column or a fixed fallback). Plus the 3-year
     proof clock and the tryout "last day passed" clock.
  4. The policy version (Privacy + Data Terms) says: the list and its clocks; the stop list kept while the club exists (the one
     thing kept after a take-off, and that neither the club nor we can clear it); the 3-year proof; no IP kept; "your browser
     remembers, on your device only, that you asked"; keep Privacy §12's unsubscribe sentence true. Then set
     `OPENING_EMAIL_POLICY_VERSION`.
  5. A platform-staff reader of the proof rows is logged; the tables stay out of every export.
  6. Fill the "Sent to N on {day} at {time}" line (it already reads `sent_at`); the admin "It goes to them…" line already hides
     once the opening has happened.
- **Owed outside Stage 9:** /legal SHOULD 3 → `/plan`: the public site's Mailing address box needs a hint that it is shown in
  sign-up words and emails ("a PO box is fine"). The house league season switcher overflows on a phone with a long row (found by
  the 9A layout check on the walk season; a shared control, not changed here).
- **Owner call open from the walk (call 1):** a taken-off address stays off for good, even typed in again (built that way, per
  MUST 8; /legal recommends keeping it).

## Session 9B — the sends, the email, the unsubscribe and the clocks (drawing tab 4)

1. **Ask the owner first** for the scheduled job (start condition 6): a new pg_cron tick every 5 minutes calling a new
   platform-admin route that (a) sends house league emails whose Form opens has passed and (b) runs the deletion clocks once a day
   (or a second, daily job: your call, said out loud). Own migration, own commit, `MANUAL_PROD_STEPS`.
2. **Tryout send:** in the program-years PATCH, on false→true only, claim and send that program year's waiting rows, awaited.
   Opening again later finds nothing unclaimed.
3. **The email** (drawing tab 4): club look, subject and body per kind, one button to the season page or the tryout page, the foot of
   MUST 7. New unsubscribe token kind + the unsubscribe page/route handling it into the stops table. Re-check the stops table at send.
4. **Clocks** (MUST 9) and the "Sent to N" line.
5. `/legal` drafts the dated Privacy + Data Terms wording in `docs/agents/legal/drafts/` (MUST 13). Freezing and registering it is a
   policy release with its own owner go; until it is in force in production, the button stays off there (the gate goes live here).
6. Close as 9A (walk includes a real email to a test inbox on dev, an unsubscribe, a re-open that sends nothing, a moved date).

### 9B built (2026-12-17) — what 9C inherits

Walk §689 (owner QA ledger). Migrations on dev 2026-12-17: 657 (`last_date_shown`, the clocks' date) and 658 (the job). Prod
order in `MANUAL_PROD_STEPS`: 657 before the code (the sign-up insert writes the column), 658 after the deploy.
- **The job (owner yes 2026-12-17, "every 5 minutes"):** ONE pg_cron job, `opening-emails`, every 5 minutes, calls
  `/api/platform-admin/opening-emails`: the house league sends whose Form opens has passed (plus a safety net for a team season
  whose sign-ups are open), then the clocks. The owner asked whether 5 minutes was heavy-handed; kept because the admin line
  promises the opening time and an idle run is a few small reads of the waiting rows. Logged only when it did something.
- **⚠ On dev the scheduled job calls STAGING**, which has no such route until staging is built (seven "not found" answers on
  2026-12-17, none reached the code). Dev walks run it by hand: `node --env-file=.env.local .probe/stage9b-run-job.mjs`
  (`.probe/` is not committed: on another computer, POST the route as the `run_jobs` platform login).
- **Send at most once over delivered:** claim a batch atomically, re-check both stop lists AFTER the claim (FieldLogicHQ's
  "no more email" list and the club's list; a list that can't be read gives the claim back), send in batches of 100, stamp
  `sent_at` only on "sent". A sure no (preview club, no mail key, too busy, never asked) gives the claim back; a refused batch
  is tried one address at a time (a refused address stays claimed, never re-sent); an unclear answer stays claimed, never
  re-sent. A time budget per run (20 s at Open sign-ups, 75 s for the job); what is left goes on the next run.
- **Owner ruling 2026-12-17:** a parent's earlier family-email unsubscribe does NOT block this email (the new yes wins);
  FieldLogicHQ's own "no more email" list still does.
- **The clocks (MUST 9):** `last_date_shown` follows the target while it shows a date (the season's Form opens day; the team's
  last tryout day); unsent season rows go 60 days after it, unsent tryout rows once it has passed; sent rows go after 3 years.
  A row claimed in the last hour is left alone. The stop list is never touched. A deleted season or team season leaves its
  last date, so its rows age out on the same clock (9A's item 3 gap).
- **Unsubscribe:** a new token kind (`:unsubscribe-opening`, never expires like the sponsor kind), the confirm page asks and
  writes nothing, the POST writes a stop with source `unsubscribe` and deletes the waiting rows.
- **9A's item 5:** no platform-staff reader of the proof rows was built, so there is nothing to log yet; the tables stay out of
  every export.
- **The policy release is NOT done:** /legal's draft is `docs/agents/legal/drafts/OPENING_EMAIL_POLICY_VERSION_DRAFT.md`
  (Privacy §4, §5, §9, §12 and Data Terms §11, plus a Terms carrier file under the same date). Freezing it is its own owner go;
  production stays off until then (`OPENING_EMAIL_POLICY_VERSION = null`).
- **Walked 2026-12-17, 33 of 33 (§689); the two walk calls ruled A:** an admin "could not be sent"
  count under the Sent line (BUILT 2026-12-17: rows claimed and never stamped, past an hour; a count only, never who); /legal Q1 (a by-hand full data copy
  includes the waiting addresses). Still open: /legal Q2 (the stop entry can't be cleared, said in the policy).

## Session 9C — the poster and the picture (q1, q2, q5, q6, q8; drawing tabs 2, 3)

1. **Poster PDF route** per kind (season, tryout): US letter; band in the club colour with the logo; the state headline ("Registration
   is open" / "Registration opens {day}" / "Tryouts are open" / "Tryouts are coming"); the page's own facts (19 px-equivalent, values
   bold); QR ~3 in to the exact page; "Scan to …" line; the club home address printed (or the club's own web address when set);
   sponsors per q5; credit per q6. Refuses for a Track P preview, a closed or offline site, a plan without the module, and a tryout
   with no days (greyed in the window with the reason).
2. **Portrait picture** (client canvas, 1080 × 1350) from the same words, no code, no sponsors, club address + credit at the foot;
   split width/height in the shared look with a no-change guard for the four square pictures.
3. **"Poster and picture" window** (drawing tab 3): both previews, Download poster (the one lime button), Save picture, the sponsors
   and "download again for new words" line. Doors: the house league season header, the club admin tryout Sign-ups, and the coaches
   portal Tryouts › Set up (q8; also the standalone team where its public tryout page is on, q2). Who sees it: whoever can already
   change that season or those tryouts.
4. Close as 9A.

### 9C built (2026-12-18) — what 9D inherits

Walk §690 (owner QA ledger), 31 boxes, 2 calls. No migration, no job. Sponsors: owner ruling 2026-12-18, **option B**: the house
league poster shows the season's own sponsors (its age groups' sponsor places, the ones the schedule and standings pages show),
first three in age-group order; a tryout poster shows none (team sponsors stay on About).
- **One set of words, three makers:** `lib/share-kit.ts` (pure words, refusals, `SHARE_KIT_WORDS`), `lib/share-kit-server.ts`
  (reads the page through the public page's own rules: `publicClubRefusal`, `registrationState`, `readTeamTryout`; a preview club is
  refused here because public pages DO render for one), `lib/share-kit-poster.ts` (jsPDF, Helvetica, one letter page; the body
  shrinks to fit above the code), `lib/share-kit-picture.ts` (canvas 1080 × 1350). The window is
  `components/shared/ShareKitWindow.tsx` (both portals); the routes are `share-kit` under the house league season, the admin rep
  team and the coaches team (GET = the words as JSON; `?format=pdf` = the file, rate-limited per person).
- **The gate question:** the poster and picture need no policy gate. Only the "not open yet" scan line follows the Email me button
  (`seasonOpeningPage` / `tryoutOpeningPage`); elsewhere it reads "Scan for the details" / "Scan for the tryout days".
- **Addresses:** the code opens the exact page, on the club's own web address only while it is connected; the printed address is the
  club home when the club has a public site, else the page's own address.
- **The shared look:** `paintGround(ctx, size, look, height = size)`; the four square pictures call it unchanged (guarded).
- **Departures from the drawing:** Helvetica; the season kicker is the season name (no "· ages 6 to 15": no age-span rule, walk
  call 2); the early bird reads as the page does ("Save $20 through Sun, Mar 21"); the picture's credit sits in the foot row; the
  credit grey is #6b6458 (the drawing's #8a8275 failed contrast on the sponsor foot); a preview club's reason was written here.
- **For 9D:** the win picture can reuse `share-kit-picture.ts`'s layout pieces and `paintGround`'s height; the credit words are
  `SHARE_KIT_CREDIT`. The standalone-team door shares the coach route; no quiet standalone fixture login exists for a walk.

### Before 9D: what changed after this prompt was written (added 2026-12-18)

Read this first. It overrides anything below that disagrees, and the code still wins over both.
- **9C walked 31 of 31 (§690), both calls ruled A.** The switcher rows for the two walk seasons are recorded as the known false
  alarm; the season poster keeps the season name with no age span.
- **9E (poster choices) was built and walked between 9C and 9D** (§693, 25 of 25; build prompt
  `CLUB_WEBSITE_POSTER_CHOICES_BUILD_PROMPT.md`; migration 664). A house league season's poster now has choices kept with the
  season, and the code steps down before the words. **9D must not change the poster, its choices or the portrait picture
  (ruled Ask 7: the choices change the poster only).** If the win picture shares a piece with them, the existing tests for
  them must still pass unchanged.
- **Out of 9D, by the owner's word 2026-12-18:** choices for a team's tryout poster. It moved to the ideas list
  (`docs/projects/IDEAS_BACKLOG.md`, "Club website: the share kit"). Stage 9 closes without it; do not build it.
- **Help already written:** the house league poster article (with its choices), the club team and coach tryout poster
  recipes, and "Email me" across the help files. The close's `/docs` adds the win picture and checks the rest against what
  shipped. It does not rewrite them.
- **The win picture's homes are confirmed:** `WinWindow` in `components/admin/kit/club/news/NewsWindows.tsx` and
  `TrophyWindow` in `components/admin/kit/club/trophies/TrophyWindows.tsx`. Neither has a picture block today. The coaches
  portal's own award picture (`faq-share-award-picture`) is a different, square picture: leave it alone.
- **The walk:** one walk for 9D's win and trophy pictures, plus a short close-out check that the poster and picture still
  download from all three doors. Owner calls go outside the count. Before writing it, list artifacts by title and update an
  existing walk rather than making a twin.
- **The close:** tick Stage 9 in plan §6 and replace the board's `club-website` next step, both only at the owner's word.
  What stays open after the close: the dated Privacy and Data Terms version ("Email me" stays off in production until it is
  in force), and the lawyer's-eye flag below.

## Session 9D — the win picture, then the Stage 9 close (q7; drawing tab 5)

1. "Picture for Instagram" as the last block of `WinWindow` (before or after posting) and of `TrophyWindow` (finding 6). Words: the
   win headline's own sentence split onto the picture (team, "beat", opponent, score, tournament or place, date); a championship:
   team, the finish, the event, the year. Never a photo, even when the post has photos; never a game whose headline is not written.
2. **Stage 9 close:** `/docs` (help for the poster and picture, "Email me", the win picture; keywords and searchText in one spelling),
   `/marketing` on every new word, `/design` on the built screens, `/review`, `/legal` final read, 
   `check:layout -- --changed`, the walk, then plan §6 tick and the board line at the owner's word.

## Follow-through owed outside these sessions (from the rulings)

- **Done 2026-12-16: /strategy logged** (q2, q6; BUSINESS_DECISIONS 2026-12-16, PLAN_PRICING_FACTS lines after Trophy case): "the share kit is part of the club website as sold; no new key; never an upgrade lever; a standalone
  team's public tryout page carries its poster and picture" and "club-made pictures and posters carry the plain Made with FieldLogicHQ
  credit". Add a PLAN_PRICING_FACTS line that the standalone team's public team/tryout page passes the public-page door.
- **Policy release** (MUST 13) before "Email me" is used in production.
- Lawyer's-eye flag, as with the sponsor emails: whether FieldLogicHQ also counts as a sender of the one email.

## Done means

- **9A:** a parent signs up on both pages on a phone; a repeat, a trap fill and a burst all get the same answer; the admin sees the
  count and removes an address; nothing is sent; the guards are green; the walk is handed over.
- **9B:** the tryout email goes once at Open sign-ups and never again; the house league email goes within five minutes of Form opens
  and follows a moved date; unsubscribe works; the clocks delete on time; the job was asked for and committed on its own.
- **9C:** a club admin and a coach download the poster and save the portrait picture for both kinds and both states; the four square
  pictures are unchanged; a preview, offline or no-days case is greyed with its reason.
- **9D:** a rep win and a trophy each give a portrait picture with no names or photos; help, words, design, review and legal are done.
- **Nothing in Stage 9:** shows a photo or a name on a poster or picture; lists or exports a waiting address; sends twice; counts a
  scan or an open; adds a gate.
