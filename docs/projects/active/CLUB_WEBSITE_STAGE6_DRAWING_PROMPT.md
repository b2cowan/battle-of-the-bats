# Club Website Enhancements — Stage 6 drawing prompt (Scores that land faster)

> Paste into a FRESH session: *"Read and follow docs/projects/active/CLUB_WEBSITE_STAGE6_DRAWING_PROMPT.md"*. Written
> 2026-12-04, after Stages 4 and 5 closed on dev. Plan: `CLUB_WEBSITE_ENHANCEMENTS_PLAN.md` (read §3, §4 F6 and F2, §5
> idea 9, §6 Stage 6 and the Stage 1 line that says the games read was built so Stage 6 can change how fast it arrives,
> §7's Stage 0 rulings, and §9's open items that name Stage 6: the three-polls-per-tick item, the games check's window
> ending too early for a long final, and the stale dictionary lines). Status lives on the board (project `club-website`).
> Where this prompt and the plan differ, the plan wins; where the plan and the CODE differ, the code wins — say so out
> loud before drawing on it.
>
> **Other sessions share this working copy and the dev branch.** Re-read the plan and the board line before writing
> them, and commit only your own lines (`reference_partial_commit_shared_tree.md` in auto-memory), never `git add -A`.

## What this session is for

A coach or volunteer enters a score on a phone. A parent in the stands is looking at the club's page. Today the parent
sees it up to 30 seconds later, and only if the page is open and the tab is showing. Stage 6 decides **how fast a score
lands** and **what the page does when it lands** (the number flips, a standings row slides to its new place), once, the
same way on every public score surface.

It is two questions, and they should not be answered as one:

1. **Speed (a choice, with exposure).** Faster checking while a game is live, or instant updates over the open games
   read. Stage 0 found this is NOT a wait on `/db` (the old fast path was deleted and a test stops it coming back), but
   it is a real choice, and the instant option leans on a database read that anyone can make.
2. **Motion (a drawing).** What changes on screen when a score lands, and what never moves.

**Nothing is built here.** No code, no migration, no gate. The output is one published page and the owner's rulings.

## Say this out loud before drawing (push back, argue from the code)

- **My expectation, to test not assume:** the right answer to question 1 is *faster checking while a game is live,
  slower when nothing is*, because it adds no exposure and no new moving part, and a parent will not tell 8 seconds from
  2. Instant updates earn their place only if the census shows faster checking costs more than it saves or cannot get
  close enough. **If the evidence says otherwise, say so plainly.** Do not draw the instant path as the default because
  it sounds better.
- **Faster checking multiplies today's waste.** Stage 1 found the tournament schedule is fetched up to three times per
  tick (the page, the My Team dock, the ticker). Making each of them faster triples a bigger number. **Merging them into
  one shared check is probably the first piece of the build, not an afterthought**; price it.
- **The motion half is the part that can make a page worse.** A row that slides inside a table with a sticky first
  column, or a flip on every refresh when nothing changed, is noise. The default is that a thing moves only when its
  own value changed since the last check, and never while the visitor is touching or reading that row.

## Already ruled — do not re-open

- **F6 is a choice, not a wait on `/db`** (Stage 0, Part 1 item 4). Faster polling adds no exposure. A realtime path
  needs `/db` to say what the open read exposes first (27 columns are granted to anyone; see the data dictionary).
- **Stage 1's one games read is the place speed changes**, so no page changes to get faster (that was its point).
- **The champs page counts as a score surface** for the 30-second refresh and for the motion (Stage 0, tab 9).
- **Reduced motion is global and honoured.** A flip, a wash and a slide are all off when the visitor asks for less motion.
- **No haptics, no sound, no push notification, no follow or alert control in a browser** (Stage 0's rulings; "following"
  is the installed app only).
- **A score the staff corrected** reads as the corrected score; it never animates as though a team scored.
- Times only "8:00 a.m." through `formatTime()`. Words go to `/marketing` in ONE pass before hand-off.

## Hear these before drawing

1. **`/db`.** What does the open games read expose to anyone, today, column by column, and what would a realtime channel
   over it add (a subscription is a standing connection per visitor: cost, and a visitor who stays all day)? Is there a
   way to make instant updates safe (a narrower view, a signal with no data in it that only says "check now")? The
   third option is probably the interesting one: **a "something changed" nudge that carries no score**, so the page
   still reads through the ordinary read. Price it; do not assume it is cheap.
2. **`/strategy`:** is a faster score a gate (does a free tournament get 30 seconds and a paid one 10)? Against
   `PLAN_PRICING_FACTS.md`; say if the cost of a faster check argues for one.
3. **`/design`:** the motion (below), once, before the owner sees it.
4. **`/legal`:** only if a new standing connection or a stored visitor signal appears. Say "not applicable" if not.

## Read first (delegate the broad reading to helpers; open the lines a conclusion turns on yourself)

- Every public place a score or a standings row can appear, by code: the club home's games part, a tournament's schedule,
  results, standings and bracket pages, a game's own page and its live refresher, My Team dock and the ticker, a public
  team page, the champs page, and the house league pages. For each: how it fetches, how often, whether it pauses when
  the tab is hidden, whether it refreshes at all (Stage 1 was to give the house league pages the 30-second refresh;
  verify it landed), and what moves today. The standing flip ("odometer") primitive already exists on several score
  surfaces: name every one that uses it.
- The one games read from Stage 1 and the games check's window (it ends too early for a long final).
- The layout standard (`docs/agents/design/PUBLIC_PAGE_LAYOUT_STANDARD.md`), the club-site look rulings (in-repo
  `memory/design_decisions.md`) and the owner's UI conventions (auto-memory index) before drawing any control.
- The backlog entries "The Motion Pack" and "The Bracket Draws Itself" in `docs/projects/IDEAS_BACKLOG.md`; the second
  is described as mostly built, with one gap: winner-advancement rides the slow refresh.

## Part 1 — The walk and the census (answer from code, with file and line)

1. **The scoreboard of today.** One table: each score surface, its check interval, its pause rule, what it animates,
   what it does not, and its reduced-motion behaviour. Capture three of them at true size (390 wide, DPR 1) on dev with
   a game being entered, enough to see what a parent sees. A handful of screens, not a sweep (AGENTS.md for the dev server).
2. **A real latency measurement.** From a coach pressing Save to a second browser showing it, on dev: worst case,
   typical, and with the second tab hidden. Say what dominates (the interval, the save, the page's own cache). If the
   page is cached for longer than the interval, polling faster fixes nothing; check this first.
3. **What a faster check costs.** Requests per game per viewer at 30, 15 and 10 seconds, with the three-polls-per-tick
   merged and not merged, for a 24-game tournament day with a plausible crowd (use the platform's own counts for a
   realistic page-view number; counts only on production, never rows). Say what the database and the host see.
4. **The instant options, priced.** (a) Realtime over the open read; (b) the no-data "check now" nudge; (c) a hosted
   push service. For each: what a visitor can learn that they cannot today, the new supplier it adds (the subprocessor
   list and Privacy name every one), what breaks when it fails (it must fall back to ordinary checking), and cost.
5. **Where "feels fast" actually breaks.** The admin side too: how long a coach's own saved score takes to show on the
   coach's own screen, and on the tournament director's board. Is anything in that path slower than the public page?
6. **The motion inventory.** Every spot a visitor would notice a change: a score, a status ("Live" to "Final"), a
   standings row's rank, a bracket slot filling, a "next game" line. For each, the cheapest honest signal (a quiet
   change of weight or a brief wash), and the cases where moving would be wrong (a table with a sticky column, a
   row under the visitor's finger, many changes landing together).
7. **What a build would need that does not exist** (for `/db` and `/plan`): a shared check, a changed-since marker, a
   visibility rule, and a test that every score surface uses the one check.

Put the findings in the plan's Progress block, then stop and tell the owner what the walk found in a few plain lines
before drawing. A `/clear` between Part 1 and Part 2 is fine.

## Part 2 — The drawing

Whole-screen before (the capture) beside after, true size, phone first, then the computer. Owed:
- **The moment a score lands,** frame by frame (before, the instant, settled) on the club home's game, a tournament's
  schedule row, a game's own page and a standings table: what moves, for how long, and what stays still.
- **A standings row changing rank,** including inside a table with a sticky first column on a 390 px phone, and two
  rows swapping at once. If a slide cannot be made calm there, draw the quiet alternative and say so.
- **A bracket slot filling** when a winner advances.
- **What nothing changes looks like:** a check that finds nothing new must change nothing on screen.
- **The tab comes back after being hidden:** one catch-up, no replay of everything missed.
- **A corrected score, a game that goes back to "not started", a lost connection:** each reads honestly, none animates
  as a goal.
- **Reduced motion:** the same moments with the motion off. The information must still be noticeable (a change of
  weight, a marker) without it.
- **The admin's own view:** whether the coach who just saved sees any change on their own screen, and the director's board.

Hard limits: no sound, no haptics, no confetti; nothing moves unless its own value changed; nothing moves under a
finger; reduced motion is honoured; no new third party sees a visitor without the Privacy page and the subprocessor list
saying so first; no page-by-page speed settings (one check, every surface).

## Part 3 — Reviews, then hand off

1. `/design` on the drawing before the owner sees it; `/db` on the two instant options; `/strategy` on the gate;
   `/marketing` once on any word (there should be very few); `/legal` only if a new party or stored signal appears.
2. **Publish ONE page** (a Claude Artifact, an HTML page, the house layout; never the canvas): the walk, the
   scoreboard of today, the latency and cost tables, the drawings and the asks with a paste-back line. Every
   highlighted thing is clickable to its ask. After handing it over, list the first five entries of the artifact
   cleanup queue (`docs/agents/ops/ARTIFACT_CLEANUP_QUEUE.md`) with a delete or keep recommendation each.
3. **The asks,** a recommendation on each, option A first. Expected at least: the speed answer (faster checking, the
   nudge, or realtime) and the interval while live and while idle; merging the three checks first; whether the
   interval is the same for a free tournament; which of the motion moments ship in the first pass; the sticky-column
   alternative; whether the games check's window is widened for a long final in the same build. Do not ask what to
   do first; recommend an order. **Recommend splitting the build in two** if the census agrees: a first pass that is
   all speed and shows nothing new on a page (the owner has liked this shape), then the motion.
4. **The build's shape,** written for the build prompt: the shared check first, the passes, the guard tests (no score
   surface keeps its own timer; every surface honours the hidden-tab and reduced-motion rules), what the help articles
   gain (`/docs`, probably only the tournament director's), and what a walk would check on two real phones.
5. Records: the plan's Progress block and §7 (the asks), the PM brief if scope moved, the board line (phase and next).
   No commit without the owner's word.

## Done means

One published page the owner can rule from; every score surface traced to its code with its interval and motion; the
latency measured; the cost of faster checking priced with and without the merge; the instant options priced and
`/db` heard; every moment drawn at true size, phone and computer, with and without reduced motion; the asks waiting;
nothing built.
