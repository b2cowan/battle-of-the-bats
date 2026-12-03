# Club Website Enhancements — Stage 5 build prompt (Sponsors that prove themselves)

> Written 2026-12-03, after the Stage 5 drawing and its rulings (owner: "Stage 5 asks: all as recommended, go ahead and
> write the build prompt"). **Four sessions, in order**, each pasted into a fresh chat (`/clear` first):
> - **5A** (Opus): *"Read and follow docs/projects/active/CLUB_WEBSITE_STAGE5_BUILD_PROMPT.md — Session 5A"*
> - **5B** (Pass 1 ends here: counting is live, nothing new in public), **5C**, **5D** the same way.
>
> Plan: `CLUB_WEBSITE_ENHANCEMENTS_PLAN.md` (§6 Stage 5, §7 "Stage 5 asks S1–S18, RULED 2026-12-03", §10's Stage 5 words, the
> two Stage 5 Progress entries of 2026-12-02: Part 1 the census, the source of every code citation below, and Part 2 and 3
> the drawing with its five reviews). Status lives on the board (project `club-website`).
> **The drawing is the spec:** `CLUB_WEBSITE_STAGE5_DRAWINGS.html`, https://claude.ai/artifact/DdBrezb7KNaB8pvXMD1mK2.
> Tab 3 is count-or-not, 4 where a sponsor shows, 5 the click, 6 the report, 7 the sponsor's page, 8 the club's side,
> 9 every case where a sponsor can't show, 10 what was heard first (the privacy sentence and the words), 11 the build's
> shape, 12 the asks. `/legal`'s read is `docs/agents/legal/SPONSOR_VISIT_COUNTING.md` (the law in it was NOT checked
> against primary sources). `/strategy`'s ruling is `BUSINESS_DECISIONS.md` 2026-12-03 ("The sponsor report rides…").
> Where this prompt and the plan differ, the plan wins; where the plan and the CODE differ, the code wins — say so out
> loud before building on it.

## ⛔ Start conditions (every session)

1. The 18 rulings are in plan §7, ticked ("Stage 5 asks S1–S18, RULED 2026-12-03"). If not, stop and tell the owner.
2. **Other sessions share this working copy and the dev branch.** Commit your lines through a private index
   (`reference_partial_commit_shared_tree.md` in auto-memory), never `git add -A`. The plan, the board, the dictionary,
   the legal index and `MANUAL_PROD_STEPS.json` are shared files: commit only your hunks. **No commit without the
   owner's word.**
3. **Milton Bats' three answers are still not in** (S17). The build ships the report on the Sponsorships permission as it
   is (owners, admins and treasurers by default; a club can give it to anyone). If the answers have arrived and the
   treasurer question changes it, tell the owner before building that piece; do not re-rule it.
4. **The division schedule page logs a React structure warning** from `ClubSponsoredBy` (a `<p>` holding a block). It was
   routed to `/debug`, not fixed in Stage 5. If `/debug` has fixed it, build on that; if not, do not fix it here, but make
   sure nothing you add to that component makes it worse.
5. **Counting must be proven before it ships.** Pass 1 is the thing the owner cares about most: a sponsor's proof only
   exists for the time counting was on, so a defect that loses a day of counts is worse than a late report screen.

## What the owner ruled (plan §7, 2026-12-03; build exactly this)

**Every ask = A**, in the drawing's wording:

- **S1** two passes: Pass 1 counts, adds the privacy sentence and one quiet admin line; Pass 2 adds the Report tab, the
  sponsor's page and the event line.
- **S2 (cannot change once counting starts)** record **all three** from day one: **page opens**, **"seen"** (the sponsor
  area scrolled into view, once per page load) and **clicks**. The report shows page opens and clicks now; the owner rules
  later whether "seen" replaces page opens. **Never a fourth kind, and never a "unique visitors" figure.**
- **S3** the link stays direct. A separate small note is sent when it is pressed. A failed note changes nothing, and the
  visitor always reaches the sponsor.
- **S4** previews never count. A signed-in club admin's page sends no note, and the help article says so. The page
  decides; the counting address never reads the sign-in cookie.
- **S5** no off switch. **S6** plain counts, "Counting since {date}", a dash with a reason where nothing is counted yet,
  no rates, no bare zero, a footnote saying what the numbers are and are not.
- **S7** no new start-date field: "Counting since" is the day the place was made, or the day counting began for the club
  if that is later. Known limit: a moved or reopened place restarts.
- **S8** the privacy sentence plus a retention line, a minor new version dated the promote day, no notice email, ships
  with Pass 1. **S9** the words as drawn (tab 10 and plan §10): "Page opens · Clicked · Counting since", "Counted" and
  "Not counted" as the two groups, "fiscal year".
- **S10** by fiscal year through the Year pill, each sponsor's own run inside it. **S11** a "Report" tab on Sponsorships,
  between Sponsors and Setup. **S12** a one-page report per sponsor that the club prints or saves as a PDF and sends
  itself; **the product sends nothing, and there is no private link and no number on the sponsor's own deal page.**
- **S13** a "Sponsored by" line on a club event's page, counted, in Pass 2. **S14** a team's sponsor stays on About
  only (a team page can show the team photo, and the photo answer promises photos are "never used on … sponsor places",
  `lib/club-photo-words.ts:41`). **No line on a team's page.**
- **S15** the same plans as Sponsorships (League Plus, Club, Club · Association): no new key, price or limit; counts are
  never a gate; no copy sells it as a League Plus to Club reason. **S16** a tournament-only organizer: not in this stage
  (their strip is counted; the report is in Sponsorships). **S17** build as is. **S18** the report page does not carry
  "what the club delivered".

### Findings from the reviews that are build rules (not asks)

- **Nothing about a visitor is stored, logged or sent onward.** The tally is one row per sponsor, page (surface and
  target), kind and day, holding a count. No internet address, cookie, device, browser, referrer, time of day or account.
  A guard test holds it (no visitor column; the counting code stores and logs nothing about the request).
- **Never reuse `lib/no-login-token.ts`'s limiter**: it keys on a hash of the visitor's address. If the note needs abuse
  protection, propose a ceiling per sponsor, kind and day (and say so out loud); never an address.
- **Opens belong to the page, not the sponsor.** One page open is written once for every sponsor showing there (a
  fan-out), so every sponsor on a strip shares that page's opens. The report has **no page-open total** across sponsors
  (adding them counts each open several times) and a row says when its opens are shared.
- **Never "people", "views", "reach" or "impressions"** in any word the product shows. Say what the numbers are: a page
  open is not a count of people; the same person opening twice counts twice; search-engine robots, ad blockers and
  repeat visits can change the numbers (they can RAISE a count as well as lower it, so never "runs low, never high");
  the counts are not audited and are provided as counted. The footnote (`SPONSOR_VISIT_COUNTING.md`, Finding) is on every
  report page.
- **A report carries** that sponsor's own totals per page, the club's and the business's names, and the day counting
  began. **Never** another sponsor, a roster, a family or child, a time of day, or a visitor. The byline and contact come
  only from the club's own public contact, never from the person who pressed Print.
- **The day is the Toronto day**, stamped by the database, not by the browser.
- **`after()` drops on Amplify** (`reference_next_after_amplify.md`): the write is awaited inside the route, which answers
  204 after it. Never a fire-and-forget on the server.
- **C1 stands:** same-size tiles, no tiers. Counting changes nothing anyone sees in Pass 1.

## Read first (delegate broad reading to a helper; open the lines a conclusion turns on yourself)

- The drawing (all 12 tabs), `docs/agents/legal/SPONSOR_VISIT_COUNTING.md`, and plan Progress "Stage 5 Part 1" and "Part 2
  and 3" (every line number below is from there; re-open the ones you build on, the code may have moved).
- Sponsors as shipped: `supabase/migrations/525_*` (the places table, `kind` CHECK at ~82, packages `place_kind` ~123),
  `lib/club-sponsorships.ts` (`placeShowing` 113), `lib/club-sponsorships-server.ts` (`publicSponsorsFor` 352,
  `tournamentSponsorsFor` 366, `divisionSponsorsFor` 389, `targetsBelong` 100-116, `updateSponsor` 137-170),
  `lib/club-sponsorship-deals.ts` (`dealPlaceUp` 183), `lib/club-sponsorship-deals-server.ts` (the place delete and
  remake at ~610-621), `components/public/ClubSponsors.tsx` (`ClubSponsorStrip`, `ClubSponsoredBy`, `ClubSponsorList`;
  `Out`, the sponsor link, 28-37) and its module CSS, `lib/club-fiscal-year.ts` (`fiscalYearOf` 180),
  `lib/plan-config.ts` (`module_sponsorships` 103, 130, 158; the tournament side uses `advanced_tournament_branding`).
- The public surfaces that mount them: `components/public/ClubSiteHome.tsx`, `app/[orgSlug]/about/page.tsx`,
  `app/[orgSlug]/league/[seasonSlug]/schedule/page.tsx` and `standings/page.tsx`, `components/public/TournamentOverview.tsx`
  (organizer preview: links removed). `lib/site-edit-marks.ts` (how a public page already knows the viewer is an editor).
- The admin: `components/admin/kit/club/sponsorships/` (`SponsorshipsFrame.tsx` tabs, `SponsorsScreen.tsx` with its
  "Not showing" group and the foot line "Showing 2 of 20 places on your home page", `DealsScreen.tsx` with the Year pill,
  `SetupScreen.tsx`), `app/api/admin/sponsorships/deals/route.ts:54`.
- The policy: `lib/privacy-policy.ts`, `lib/legal-documents/privacy/2026-12-02.md` (§3, §4, §5, §9, §13), the version
  registry and `lib/policy-notice*.ts`. The latest frozen file is **2026-12-02**; frozen files are never edited.
- The database rules: `docs/agents/db/DATA_DICTIONARY.md`, a recent migration for the service-role-only pattern
  (RLS on, no policies, `REVOKE ALL FROM anon, authenticated`, `GRANT … TO service_role`; the migration-grants guard checks
  it), `supabase/migrations/MANUAL_PROD_STEPS.json`.

## Session 5A — the database and the counting route (nothing anyone sees)

1. **The migration**, numbered after the highest in `supabase/migrations/` at commit time (590 when written). From `/db`'s
   read of the drawing (re-verify each against the live schema, not the migration files):
   - **`club_sponsor_counts`**: `org_id`, `sponsor_id` (foreign key, cascade), `surface` (a CHECKed code: `home`, `about`,
     `division`, `tournament`), `target_id` (nullable: the division or tournament), `day` (date, Toronto), `kind` (CHECK
     `open | seen | click`), `n` (integer, default 0). One row per (sponsor, surface, target, day, kind); a unique index
     for it (use `NULLS NOT DISTINCT` or a coalesce, so a null target cannot duplicate). **No visitor column of any kind.**
     Index every foreign key. Deleted with the sponsor and with the organization (cascade); say so in the dictionary
     because the privacy retention line promises it.
   - **`club_sponsor_counting`**, one row per club: `org_id` (primary key) and `began_on` (the Toronto day the first note was
     counted for the club). Written by the counting function with `INSERT … ON CONFLICT DO NOTHING`, so a club's go-live is
     the day its first counted note arrived, never a guess made in a migration. "Counting since" for a place is
     `max(place.created_at as a Toronto day, began_on)`.
   - **The write function** (`SECURITY DEFINER`, pinned `search_path`, revoked from PUBLIC, anon and authenticated,
     granted to service_role): takes the club, surface, target and kind (and, for a click, the sponsor), checks that every
     sponsor it will credit really shows there now (`placeShowing`'s rule, and the tournament gate), and upserts
     `n = n + 1`. A page open or "seen" **fans out** to every sponsor showing on that page; a click credits one sponsor.
     An unknown, ended or not-showing sponsor, or a surface the club does not have, is a silent no-op (the route still
     answers 204). It stamps the day itself (`(now() AT TIME ZONE 'America/Toronto')::date`).
   - **No event kind yet.** Widening the place-kind CHECKs for events is Session 5D, not this one.
   - In the same unit: `DATA_DICTIONARY.md` entries, `npm run refresh:snapshots`, `npm run check:dictionary`. **Applying to
     dev needs the owner's word in this session**; add the production step to `supabase/migrations/MANUAL_PROD_STEPS.json`.
     `/db` reads the migration before it is applied, with a rolled-back dry run on dev proving the fan-out, the no-op
     cases, the Toronto day and the unique key.
2. **The counting route** (one public POST route, under the existing public API layout): body carries only the kind, the
   surface, the target and, for a click, the sponsor; it resolves the club from the page, never from a cookie. **It reads
   no cookie and no address header, writes no log line about the request, and returns 204 whatever happens** (a bad body,
   an unknown club and a database error included; an error report may be raised for a database failure, with nothing
   about the visitor in it). Robot filter: drop a request whose browser type identifies a robot or a link preview and keep
   nothing about it. Methods other than POST answer 405 with no body.
3. **The sends' pure helpers** (one home, with tests): the page-open note's body builder, the once-per-load rule for "seen",
   and the robot test. No React in them.
4. **Guard tests, the database and route half:** the tally table has no column outside the five named and no visitor
   column; the route imports nothing that reads a cookie, session or address; the route never calls
   `lib/no-login-token.ts`; a page open credits every sponsor showing and only those; a click credits one; an ended
   sponsor and an unknown sponsor credit nothing; the Toronto day; deleting a sponsor removes its counts.

## Session 5B — the page sends, the privacy sentence, the quiet admin line (Pass 1 ends here)

1. **The three sends**, from one small client component mounted inside the shipped sponsor components (the components
   stay server-rendered; the sender is a leaf): a **page open** after load, **"seen"** once per page load when the sponsor
   area first scrolls into view (an `IntersectionObserver`; no timer, no scroll listener), and a **click** note on the
   sponsor link. The link itself does not change at all: the same address, `target="_blank"`, `rel="noopener noreferrer
   sponsored"`, the same "opens in a new tab" for a screen reader. The click note must never delay, replace or cancel the
   navigation (`sendBeacon` or a `keepalive` request; no `preventDefault`). A failed send is swallowed. No send when
   scripts are off; that is part of the footnote.
2. **Four places send**, each with its own surface and target: the home strip, the About list, a division's "Sponsored
   by" line (target = the division), a tournament's Overview strip (target = the tournament, same plan gate as the strip).
   **No team page and no event page in this session** (S14; the event line is 5D). The organizer's preview (links
   removed) and a signed-in editor of that club (the `siteEdit` pattern) send nothing. Test both with the sender's own
   test, not by hand.
3. **The privacy sentence, as a minor new version** (`/legal` MUST, `/marketing` words it once): a new frozen file in
   `lib/legal-documents/privacy/` named for the **promote day**, so **ask the owner for the day before naming it**; copy
   the 2026-12-02 text, add the sentence to §4 and a retention line (counts are kept with the sponsor's record and
   deleted with it or with the organization), and register the version. **Zero-day lead, no §13 notice email, no
   acceptance step** (S8 A; registry: zero days, owner 2026-11-30). The proposed sentence is in
   `SPONSOR_VISIT_COUNTING.md` (Recommendation); keep its two honest edges (host logs hold an address for 90 days, an
   error report for 30) and **never write "nothing is logged" or "nothing is sent"**. Update `LEGAL_FACTS.md` if a fact
   changes, and the `/legal` index row.
4. **The one quiet admin line** at the foot of the Sponsors tab, under the existing "Showing 2 of 20 places on your home
   page": "Counting started {date}. {n} clicks so far." Before the first counted note: "Counting starts with the next visit
   to your site." (`/marketing` words it.) It is a read of `club_sponsor_counting` and the click total for the club's
   current fiscal year; nothing else changes on the tab. The existing "Not showing" group is kept as is.
5. **Fix the stale comment** in `components/public/ClubSponsors.tsx:61-63` (a rep team's public page does exist; a team's
   sponsor still shows on About only, by ruling S14). Comment only.
6. **Help drafts for `/docs`**, written in this session's close (not here): one short article, "Do sponsors get counted?",
   saying what is counted, that nothing about a visitor is kept, that your own signed-in visits and previews are not
   counted, and that robots and ad blockers can change a number.
7. **Guard tests, the page half:** the sponsor link's attributes are unchanged; a sender mounts on exactly the four
   surfaces; the preview and an editor's page send nothing; no sender on a team page; no counting code reads a cookie;
   no "people", "views", "reach" or "impressions" in any new customer word.

## Session 5B close — /simplify, /review, /legal, /marketing, /docs, then the commit

`/simplify` (the sender beside the shipped components), `/review` (high-risk: a new public write route, a database
function, a public promise), `/legal` on the privacy version and the admin line (do NOT draft any other policy text),
`/marketing` once on every new word, `/docs` the article above. Apply, then commit at the owner's word. **Restart the dev
server first** (new files, a new route, a shared module). `check:layout --changed` on the Sponsors tab.
**Walk owed:** on dev, open the home, About, a division page and a tournament Overview in a private window, scroll to the
sponsors, press one link; the Sponsors tab line reads "{n} clicks so far"; the same pages signed in as the club's admin
add nothing; the organizer's preview adds nothing; a sponsor link still opens in a new tab with ad blocking on.
**Promote note:** migration (591 or the next number) goes to production **before** the promote, with the privacy version
in the same release; counting is on from the first visit after it. Tell the owner the day counting will begin.

## Session 5C — Pass 2: the Report tab and the sponsor's one-page report

Build tabs 6 and 8 of the drawing, from the shipped Sponsorships components (the Year pill and the joined figures band from
Deals, the kit's table):

1. **The "Report" tab** on Sponsorships, between Sponsors and Setup, for whoever holds Sponsorships (S17). **Fiscal year**
   through the Year pill, as Deals reads it (a past year is locked; the current year carries the dot), each sponsor's own
   run inside it.
2. **The figures** at the top: a joined band of two figures (page opens and clicks across the club's sponsored pages,
   without adding opens across sponsors), then one line saying counting began for the whole club, then **one table**:
   Business · Shows on · Page opens · Clicked · Counting since, grouped **Counted** and **Not counted** (S9). A row whose
   opens are shared with other sponsors on a page says so. Phone figures are **rows**, not tiles
   (`feedback_phone_figures_are_rows.md`). A dash always carries its reason; **never a bare zero, never a rate** (S6).
3. **The states on tab 9**: nothing to report yet, a brand-new placement ("No page opens yet", with the date counting began
   for it), a fiscal year before counting began (locked, says so, points at the Sponsors tab), an ended placement (the row
   stays for that year with what it counted, dimmed, with its last day), no sponsor showing (a way to the Sponsors tab).
4. **The sponsor's one-page report**: opened from a row; the club's name and the business's name, that sponsor's own totals
   per page, the footnote, nothing else. **Print or save as a PDF** opens the browser's print layout (letter width; an
   `@media print` layout; on a phone the page is the preview and the button is full width and 44 px tall). Print is off
   when there is nothing to report. **The product emails nothing, offers no private link, and puts nothing on the
   sponsor's own deal page** (S12 A). The byline is the club's own public contact.
5. **The read** is one function with its tests: counts joined to places and deals by fiscal year (`fiscalYearOf`), the
   "Counting since" rule (S7 A), and the shared-opens flag. A tournament place on a plan without the branding gate still
   reads "Not showing anywhere yet" in Not counted.
6. **The Not showing group gains one reason** for a tournament place on a plan that does not include the strip
   (`/marketing` words it); nothing else on that tab changes.
7. **Guard tests:** the report never names another sponsor, a person or a time of day; a locked year offers no write; the
   word "season" does not appear club-side; no rate anywhere; Print is absent with nothing to report.

## Session 5C close — /simplify, /review, /legal, /marketing, /docs, /design, the walk

As 5B close, plus `/design` against the drawing at true size (390 and 1280) and `/docs`: a "Sponsor report" article (what it
shows, the footnote, how to send it, what a number is not). Publish the walk to the Owner QA Ledger (each step one action,
exact logins, `UATPassword2026!`).

## Session 5D — Pass 2: the event page line and the logo fallback

1. **The event as a place (E8, S13 A).** One migration widening **three** place-kind CHECKs (`club_sponsor_places.kind`, the
   packages' `place_kind`, and the deals', from the live schema) to add `event`; the dictionary and snapshots; the
   production step. **Close the tenant hole first:** `targetsBelong` (`lib/club-sponsorships-server.ts:100-116`) never
   checks an event target, so a club could name another club's event; add the check and a test that proves a
   cross-club event is refused. `targetExists` (`sponsor-deal-view.ts:156`) must stop reading an event deal as gone.
2. **The admin's place picker** gains "An event" (the club's public events), in the sponsor window and the package window.
3. **The event page line**: the shipped "Sponsored by" line inserted 24 px under the place card and above "Questions?"
   (`ClubEventPageView.tsx:19`'s comment, "Sponsored by is E8's"), absent with no sponsor, counted like the others (surface
   `event`, target = the event). An event page shows no photo, so the line is clean. **Still no line on a team's page.**
4. **A logo that fails to load** falls back to the sponsor's name as text in the tile's own type (the same as a sponsor
   with no logo), a small client-side swap; today the browser draws a broken-image mark (drawing p4 and p5).
5. **The division line's type** is 13 px, off the type scale: set `.by` to 14 (`/design`'s finding).
6. **Guard tests:** the event place round-trips; a cross-club event target is refused; a deal on an event is not read as
   gone; the event page sender is present and a team page's is not.

## Session 5D close — /simplify, /review, /legal, /docs, /design, the walk, and the close of Stage 5

Same as 5C close. Then tick Stage 5 on the plan's ladder, move the board's line (replace, never add), and offer to run
`/simplify` once across the whole stage's diff. Demos are curated with `/demos` afterwards, never as a build step.
