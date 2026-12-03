# Club Website Enhancements — Stage 5 drawing prompt (Sponsors that prove themselves)

> Paste into a FRESH session: *"Read and follow docs/projects/active/CLUB_WEBSITE_STAGE5_DRAWING_PROMPT.md"*. Written
> 2026-12-02, after Stage 4 (News) closed on dev (walks §612 and §615 passed) and while it waits for its promote. Plan:
> `CLUB_WEBSITE_ENHANCEMENTS_PLAN.md` (read §3, §4 F5, §5 idea 5, §6 Stage 5 and Stage 7's dependence on it, the C1 and C2
> rulings, E8, and the Stage 0 words list that names the sponsor report). Status lives on the board (project `club-website`).
> Where this prompt and the plan differ, the plan wins; where the plan and the CODE differ, the code wins — say so out loud
> before drawing on it.
>
> **Other sessions share this working copy and the dev branch.** Re-read the plan and the board line before writing them,
> and commit only your own lines (`reference_partial_commit_shared_tree.md` in auto-memory), never `git add -A`.

## What this session is for

A club's site shows its sponsors, and a sponsor asks one question at renewal: *what did my name earn?* Today nobody can
answer. Stage 5 draws two things: **where a sponsor shows on the club's public pages**, and **the season report that
proves what the placement earned** (the plan's words: "Page opens · Clicked · Counting since"). It is the stage the owner
can put in front of a club president in a sales meeting, and Stage 7 (the Big Board's rotating sponsors) waits on it.

**Nothing is built here.** No code, no migration, no gate. The output is one published page and the owner's rulings.

## Say these out loud before drawing (push back by default — AGENCY_RULES)

1. **The report needs a measurement that does not exist.** The census below found no view counter, no click counter and no
   sponsor report anywhere. A sponsor's link today goes straight from the club's page to the sponsor's own site with nothing
   in between, so a click is invisible to us. Counting a click means putting a hop of ours in that path (a changed link,
   a new public address, a privacy sentence), and counting a page open means storing something per visit. **The honest
   first question is whether the report should count at all in this stage**, or open with what the product already knows
   (where each sponsor shows, for how long, the deal it came from). Draw both and recommend one; do not assume the counting.
2. **The word "season" does not exist on a sponsor.** A placement has an end date and no start date, no tier and no
   season; a paid deal ties to an invoice year and a place target. "A season report" must say what a season is for a
   club that runs a house league, rep teams and tournaments at once. Settle it on the asks tab; do not hide it in a join.
3. **Same-size tiles was ruled twice** (2026-10-19 and C1, 2026-11-24, "keep the ruling, lead with the report"). Do not
   draw tiers or larger tiles for bigger sponsors unless the report makes a case the owner has not heard.
4. **Do not draw the coaches' sponsor money** (a team's own fundraisers and invoices). It is a separate world with no
   website placement, and a closed-season rule governs it.

## What the code holds today (a helper's census 2026-12-02; every line below was spot-checked except where marked)

- **The record.** One sponsor row per business, owned by the club, up to 100, with name, logo, one `https` link and an order.
  **Where it shows** is a separate list of places: the whole club, one division, one team or one tournament, each with an
  END date and no start date. A place comes from a typed choice or from a paid deal. Logos are re-saved on arrival.
- **Who manages it.** Club admin › Sponsorships (sponsors, packages, deals, set-up), gated by the Sponsorships module:
  League Plus and both Club plans. A tournament's own sponsor page adds a business whose only place is that tournament and is
  gated by branding plus tournaments (so a tournament-only club has a display-only list). `SPONSORSHIPS_OPEN` is `true`.
- **Where families see a sponsor today (all through one component, same-size tiles):** the club home's strip (twenty at
  most), About (the only place a team's sponsor shows), a division's "Sponsored by" line on its schedule and standings, and
  the tournament Overview's strip. A business also has its own signed deal page and gets offer, invoice, receipt and refund
  emails. **No event page shows a sponsor yet** (its own code comment says "Sponsored by is E8's"); no team page, no
  tournament schedule or bracket page, no family email and no PDF other than an invoice shows one.
- **A sponsor link is a plain outbound link** that opens a new tab (`rel="noopener noreferrer sponsored"`), nothing between.
- **Counting: nothing.** No view, click or impression record, no tracking address, no analytics package in the main tree, no
  sponsor report or export. The only event store is the platform's own business log, read only by platform admin.
- **Money exists and is separate:** a sponsor deal moves offered → form received → invoiced → paid (or withdrawn), with a
  delivery checklist, payments, refunds and invoice numbers, and it reaches the club's ledger as "Club sponsorship". It has no
  season key. Delivery is computed, never stored.
- **Not confirmed (check before drawing):** whether the privacy policy and Data Terms already say anything about counting
  visits (the helper did not read them; `/legal` will), how the Deals tab decides a "fiscal year", and the drop of the old
  sponsor column (migration 538, written and held).

## Already ruled — do not re-open

- **C1:** same-size tiles, no tiers; lead with the report. **C2:** a house league team has no public page; its sponsor stays on About.
- **E8:** a club event is a sponsor place: a line on its page, counted in the season report.
- **F5 (plan §4):** one list per club, each sponsor says where it shows. Counts need no consent **if nothing about a visitor
  is kept** (Stage 0 `/legal`): the drawing must stay inside that, or say plainly that it leaves it.
- **Stage 0's words:** "Page opens · Clicked · Counting since" (no pill under a heading that already says it).
- **The Public tournament pages project owns sponsors on tournament pages** (its nine asks ruled A). Read its drawing side
  by side; do not redraw a tournament page's sponsor strip here, only say how the club's report counts it.
- No AI-written words and nothing about a person sent to an AI service. Times only "8:00 a.m." through `formatTime()`. No motion.
  Words go to `/marketing` in ONE pass before hand-off.

## Hear these before drawing

1. **`/legal`:** counting page opens and clicks (what counts as nothing about a visitor; a redirect hop and a `sponsored`
   link; what the policy and Data Terms say today; whether a new version and its 30-day notice are needed, which costs the owner
   a press), and what a report handed to a sponsor may carry (never a child's name or a family's detail).
2. **`/strategy`:** which plan the report belongs to (Sponsorships is League Plus and Club today) and whether a view count is a
   gate, against `PLAN_PRICING_FACTS.md`. Say whether the report is the reason to move from League Plus to Club (it must not be:
   "never an upgrade lever" is the standing line for the club site).
3. **Milton Bats' three answers.** The slot in `CLUB_WEBSITE_STAGE0_PROMPT.md` still reads "(not in yet)" at 2026-12-02. Ask
   the owner once. Question 2 ("what do families ask the board for that the site does not answer?") and 3 ("who updates it")
   bear on this stage: does the treasurer, not the webmaster, own the sponsor list? **If they are not in, say so on the asks
   tab and draw anyway; do not wait.**

## Read first (delegate the broad reading to helpers; open the lines a conclusion turns on yourself)

- The layout standard (`docs/agents/design/PUBLIC_PAGE_LAYOUT_STANDARD.md`), the club-site look rulings (in-repo
  `memory/design_decisions.md`) and the owner's UI conventions (auto-memory index) before drawing any control. **Draw every
  control from the shipped component, not from memory.**
- The shipped sponsor surfaces: `components/public/ClubSponsors.tsx`, the club home strip, About, the division line, the
  tournament Overview strip, and the admin's Sponsorships screens.
- The Public tournament pages sponsor drawing and its rulings: `PUBLIC_TOURNAMENT_SPONSORS_DRAWINGS.html`,
  `PUBLIC_TOURNAMENT_SPONSORS_BUILD_PROMPT.md`, and the review plan's §7a (it is in `docs/projects/archive/`).
- Board Ready's sponsorship drawings and plan, so the report and the money tell one story: `BOARD_READY_STAGE6_SPONSORSHIPS_DRAWINGS.html`,
  its round 2, and `BOARD_READY_PLAN.md` §5 Stage 6.
- Club events' public pages (where E8's line goes).

## Part 1 — The walk and the census (answer from code, with file and line)

1. **Capture today at true size** (390 and 1280, DPR 1) on a dev club that has sponsors in every place (a club place, a
   division, a team, a tournament; check `.probe/club-website-stage0/` for the fixture that has them): the club home, About, a
   division schedule, a tournament Overview, the Sponsorships admin (Sponsors, Deals, a deal), a club event page. Reuse earlier
   captures where a screen has not changed; say which. A handful of screens, not a sweep (AGENTS.md for the dev server).
2. **What a report could say from facts we already hold,** with no new counting: sponsors by place, how long each has shown
   (needs a start date; say how to get one), the deal each came from, money in and its delivery checklist. Put it in a table:
   fact, where it is known, how fresh, whether a sponsor would call it proof.
3. **What counting would add and cost:** for page opens and for clicks — what is stored per event, what identifies a visitor
   (nothing, if the drawing holds), what a bot does to the number, what an ad-blocker does, what a link hop does to a
   sponsor's own analytics, and what a sponsor reads when the number is small (a club of 40 families). **Recommend, with the
   smallest honest number.**
4. **What a season is** for each kind of place (club, division, team, tournament, event) and for a club with no season at
   all. Name the join the report would need; do not build it.
5. **Where a sponsor could show that it does not yet** (an event page, E8; a team page; the News page's foot; the tournament
   schedule), and which of those the Public tournament pages project already ruled.
6. **Who sees the report and how it leaves the product:** the admin on screen, a PDF or a link for the sponsor, the sponsor's
   own signed deal page. What a sponsor may see of other sponsors (nothing).
7. **What a build would need that does not exist** (for `/db`): a start date on a place, any count store, a season key or the
   rule that stands in for one, the report's read, and the removal of the held old-column drop.

Counts on dev; production as counts only, never rows (the owner's 2026-11-18 ruling). Put the findings in the plan's Progress
block, then stop and tell the owner what the walk found in a few plain lines before drawing. A `/clear` between Part 1 and
Part 2 is fine.

## Part 2 — The drawing

Whole-screen before (the capture) beside after, true size, phone first, then the computer. Owed:
- **The public places:** the club home's strip, About, a division line, an event page's line (E8), each with 0, 1 and many
  sponsors, with and without a link, and a logo that fails to load. Same-size tiles throughout.
- **The report, on screen:** a club with a full season, a club with one sponsor, a club with a brand-new placement (nothing
  counted yet: say "Counting since {date}", never a zero that reads as failure), and the line when counting is off.
- **The report, handed to a sponsor:** the one page a treasurer sends, printed and on a phone. No family's or child's detail.
- **The admin's side:** where a place's start date is set (if the recommendation adds one), where a club sees which sponsors
  show nowhere, and what happens when a place ends.
- **A sponsor that cannot show:** an expired place, a link that stopped working, a withdrawn deal, a sponsor on a preview club.
- **If clicks are counted:** the link as a visitor and a screen reader meet it, and what a failed hop does (the visitor must
  still reach the sponsor).

Hard limits: nothing about a visitor is stored or sent anywhere; nothing in a report names a person; no AI-written words; no
motion; the club's money records are read, never changed, by the report.

## Part 3 — Reviews, then hand off

1. `/ux`, then `/design`, on the page before the owner sees it. `/db` reads what the report needs stored. `/legal` reads
   the finished drawing, `/marketing` reads the words once, `/strategy` has the gate. **Run `/design` on the mockup before
   handing it over** (standing rule).
2. **Publish ONE page** (a Claude Artifact, an HTML page, the house layout; never the canvas): the walk, the census, the
   drawings and the asks with a paste-back line. Every highlighted thing is clickable to its ask. A new artifact comes with
   five cleanup candidates from `docs/agents/ops/ARTIFACT_CLEANUP_QUEUE.md` in the same reply (CLAUDE.md).
3. **The asks,** a recommendation on each, option A first. Expected at least: count at all in this stage or not; if so, page
   opens, clicks or both; what a season is; the start date on a place; where else a sponsor shows (E8's line, a team page);
   who sees the report and how it leaves; whether the report is on every plan with Sponsorships; the privacy words and whether a
   new version is needed; the words. Do not ask what to do first; recommend an order, and say whether Stage 5 ships in one
   pass or two (the owner has liked a first pass that shows nothing new in public).
4. **The build's shape,** written for the build prompt: the migration first (with `DATA_DICTIONARY.md` and
   `npm run refresh:snapshots` in the same unit), the passes, the guard tests (no count stores a visitor; no report names a
   person), what the help articles gain (`/docs`), and what the demos will show.
5. Records: the plan's Progress block and §7 (the asks), §10 for the words, the PM brief if scope moved, the board line
   (phase and next). No commit without the owner's word.

## Done means

One published page the owner can rule from; the current sponsor surfaces captured at true size; what the product already knows
versus what counting would add traced to its code; "season" defined for every kind of place; `/legal` and `/strategy` heard;
every report state drawn at true size, phone and computer; the asks waiting with the counting question first; nothing built.
