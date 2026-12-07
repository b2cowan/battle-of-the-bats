# Club Website Enhancements — Stage 8 drawing prompt (The Trophy Case)

> Paste into a FRESH session: *"Read and follow docs/projects/active/CLUB_WEBSITE_STAGE8_DRAWING_PROMPT.md"*. Written
> 2026-12-06, after Stage 7 (the Big Board) was closed without a build and after the 2026-12-06 promote (job 300) put
> Stages 4, 5, 6A–6C and the Instagram post on production. Plan: `CLUB_WEBSITE_ENHANCEMENTS_PLAN.md` (read §3; §5 idea 8
> (the table row "Trophy case and club history") and idea 11's photo shelf, "Where the pictures live" and "What it
> changes in the other ideas"; §6 Stage 8; §7's Stage 0 rulings A8, A10, A11 and calls C8 (softened) and C2; and the
> Stage 4 Progress entries, whose census already traced where a win is recorded). The Stage 0 drawing's Trophy case tab
> (`CLUB_WEBSITE_STAGE0_DRAWINGS.html`, artifact `QuKPkzWBcLFLxgreaLVzvB`) is the first sketch; it is a starting point,
> not a ruling. Status lives on the board (project `club-website`).
> Where this prompt and the plan differ, the plan wins; where the plan and the CODE differ, the code wins — say so out
> loud before drawing on it.
>
> **Other sessions share this working copy and the dev branch.** Re-read the plan and the board line before writing
> them, and commit only your own lines (`reference_partial_commit_shared_tree.md` in auto-memory), never `git add -A`.

## What this session is for

A parent thinking about the club, a sponsor deciding whether to renew, and a grandparent looking for last summer's win
all ask the same thing: *what has this club done?* Today the answer is scattered across finished tournaments, closed
house league seasons and coaches' memories, and none of it reaches the club's public site. The trophy case is one page,
`/{club}/trophies`, reached from About, listing every championship the club's teams have won, year by year, **team level
only**.

**Nothing is built here.** No code, no migration, no gate. The output is one published page and the owner's rulings.

## Say this out loud before drawing (push back, argue from the code)

- **The hard part is not the page; it is what counts as a win, and who says so.** The product records some wins as
  facts and knows nothing of others. Stage 4's census found:
  - a division won at a tournament the club ran has a fact: champions are derived and `champions_crowned_at` is stamped
    once;
  - a house league season's first place is derived from `league_games` (completed, both scores in), and **a score
    corrected in place leaves no history**;
  - a rep team's result lives in `rep_team_events.result`, and is final only when End game saves one;
  - scrimmages must be skipped (`lib/family-view.ts:381` maps every row, scrimmage or not);
  - **a win at a tournament the club did not host has no fact at all** (a coach-typed `external_tournament` event).

  Rep teams win most of their trophies away from home. If the recorded rows alone are thin for a real club, say so
  plainly: the page will be mostly "added by the club" rows, and the drawing must make that honest rather than hide it.
- **A derived row can change after it is shown.** A tournament result reverted or a house league score corrected after
  the season closed moves a "first place". Decide from the code whether a recorded row is a snapshot taken once (like
  `champions_crowned_at`) or recomputed every read. My expectation, to test: a recorded row is fixed the moment it
  first qualifies, and a later correction changes it only through a deliberate act the admin sees. Say if the code
  makes that impossible without a new table.
- **"Team level only" has to survive the photo.** A11 keeps names of players off the case. The plan says the case "can
  show the shelf's photo of the win", which puts recognizable children on the page. That photo is bound by A8 and the
  softened C8 (it shows only while every player on that team's roster has said yes; anyone else is in the background,
  not the subject; withdrawal hides it at once). A trophy row lives for years; a roster's consent is asked every season
  (C9). Say what happens to a 2024 win photo in 2027, when half that roster has left the club. My expectation: the photo
  is optional, the row never depends on it, and a photo whose answers have lapsed simply stops showing.
- **A team keeps the name it had that year.** Already in the Stage 0 sketch. Check in the code whether a team's name
  is stored per season or overwritten (a rep team renamed, a house league team re-used next year). If it is
  overwritten, the case would rewrite history, and that is a `/db` finding, not a drawing detail.
- **Is this worth a stage?** The Big Board was closed because the owner saw little value in it. Test this one the
  same way: count, on dev and as counts only on production (no rows that hold a person's information), how many
  recorded wins a real club would show today. If the honest answer is "a handful, mostly typed by hand", say so before
  drawing, and offer the smaller version (a "Championships" block on About, no page) as option A or B.

## Already ruled — do not re-open

- **A11 (2026-11-24):** the trophy case holds the rows the product recorded **plus rows the club adds, marked**.
- **Team level only.** No player names on the case (§5 idea 8). A club's own words may name a player (the 2026-12-02
  ruling `decision_club_words_may_name_a_player.md` in auto-memory): read it, and say whether it reaches a trophy row the
  club types, rather than deciding it here.
- **A8 and C8 (softened):** a player photo shows only while everyone in it has said yes; a missing answer is no;
  withdrawal hides it at once; others are background, not subject.
- **C2:** there is no public house league team page. A house league win links nowhere a team page would be.
- **No AI-written words** on the club site (§3). A recorded row reads in a fixed sentence pattern.
- **The photo shelf** is the only source of a picture (idea 11). The case does not get its own upload.
- Times and dates through the house helpers (`formatTime()`, `formatStoredDate`); one spelling everywhere. Words go to
  `/marketing` in ONE pass before hand-off.

## Hear these before drawing

1. **`/legal`:** a page that stays up for years about children's teams. Team names that carry a family's surname or a
   sponsor; a typed row naming a player (in light of the 2026-12-02 ruling); a win photo whose consent has lapsed; a
   family who asks for a win to come down; and whether anything new is collected. Say "not applicable" where it is.
2. **`/strategy`:** the gate. Is the case part of the club site module as it is sold today, or a League or Club tier
   thing, against `PLAN_PRICING_FACTS.md`? Does a tournament-only club get its tournament champions on it? Do not write
   a number into the record; the owner decides, then `/strategy` logs it.
3. **`/db`:** where a row the club adds lives (a new table is likely: what it holds, who may write it, how it is marked
   as typed); whether a recorded row is stored once or derived each read; how a team's name for that year is kept;
   whether the public read's grants cover it. Answer from the schema snapshots and the dictionary, not migration files.
4. **`/design`:** the page, once, before the owner sees it: a club with 3 wins and a club with 60, a long team name, a
   marked row beside a recorded one, the year fold on a phone.
5. **`/marketing`:** the words, once (the page title, the counts line, the marks, the empty state, the admin door).

## Read first (delegate the broad reading to helpers; open the lines a conclusion turns on yourself)

- The Stage 4 census entries in the plan's Progress block (the win facts above, with their file and line). Re-check
  each claim in the code; it is two weeks old and Stage 4 has shipped since.
- How a tournament's champions are derived and when `champions_crowned_at` is stamped; what a revert does to it.
- How a house league season closes, and what "first place" is in the standings code (ties, a forfeit, a division with
  one team, a season closed early).
- `rep_team_events` results, `external_tournament` events and what a coach types there.
- The About page as built (Stage 3 and Stage 5 placed things on it), so the "Trophy case" row fits what exists.
- The photo shelf as built (Stage 4): its labels (a win is one), the consent check at render, and the removal of
  unused photos after 12 months (C9). Say what that removal does to a trophy row's photo.
- `docs/agents/design/PUBLIC_PAGE_LAYOUT_STANDARD.md`, the club-site look rulings in in-repo `memory/design_decisions.md`
  and the owner's UI conventions (auto-memory index) before drawing any control.

## Part 1 — The walk and the census (answer from code, with file and line)

1. **What a visitor sees of a club's wins today.** Capture, at true size on dev, the club's About, a finished
   tournament's public page and a closed house league season, and say where a win appears now, if anywhere.
2. **Every kind of win, as a table.** For each (hosted tournament division, house league first place, rep result,
   outside tournament, a provincial or league title, a playoff or cup), its source, whether it is a fact or typed, when
   it becomes final, what can change it afterwards, and whether it passes the public rules. Mark each: recorded,
   derived, typed, or missing.
3. **The count.** How many recorded wins a demo club and a real-shaped club would show today (dev rows; production as
   counts only). This decides whether the case is a page or a block.
4. **A team's name over time.** Where it is kept, whether it is per season, and what a rename or a re-used house
   league team does to an old win.
5. **A result that changes.** A tournament reverted after crowning, a house league score corrected after close, a
   season reopened. What each does to a derived row today, and what it should do on the case.
6. **The photo of the win.** How a shelf photo would attach to a row, what its consent check does over the years, and
   what the 12-month removal does to it.
7. **What a build would need that does not exist** (for `/db` and `/plan`): the table for typed rows, the snapshot (if
   any) for recorded ones, the admin door, the public read, the guard that no player is named by the product, and the
   test that a lapsed photo stops showing.

Put the findings in the plan's Progress block, then stop and tell the owner what the walk found in a few plain lines
before drawing (including the count from item 3). A `/clear` between Part 1 and Part 2 is fine.

## Part 2 — The drawing

True size, phone (390 wide) and computer (1280 wide), club-coloured, with a real club's name and real long team names.
Owed:
- **The page, full:** the count line, years newest first, a recorded row beside a marked one, the fold for older years.
- **The page, thin:** a club with two wins, and a club with none (the empty state: does the About row show at all?).
- **The door:** the "Trophy case" row on About, on a phone and in the computer's side column.
- **A row with its photo,** and the same row after the photo's consent lapsed (no gap, no placeholder that hints at a
  missing child).
- **A result that changed:** what the admin sees when a recorded row would move, and what the public sees before and
  after the admin acts.
- **The admin side:** "Add a trophy" (where it lives on the Public site page), the window (team as it was named that
  year, season or year, the title in the club's words, an optional photo from the shelf), editing and removing a typed
  row, and hiding a recorded one.
- **A team renamed,** showing the old name on the old win.
- **What the case never shows:** player names from the product, scores of the final unless ruled, a loss, a runner-up
  unless ruled (bronze in the Stage 0 sketch is a placing, not a championship: ask).

Hard limits: no player named by the product; no photo outside the shelf and its consent rule; no AI words; no new
data about a person collected without `/legal` saying so first; nothing a public page would not show.

## Part 3 — Reviews, then hand off

1. `/design` on the drawing before the owner sees it; `/legal` and `/strategy` as above; `/db` on the table and the
   snapshot question; `/marketing` once on the words.
2. **Publish ONE page** (a Claude Artifact, an HTML page, the house layout; never the canvas): the walk, the win table,
   the count, the drawings and the asks. Every highlighted thing is clickable to its ask. **The page must give the owner
   a way to copy his answers back into the chat (a Copy summary button that includes every ask and its answer, one
   checkbox per option); start from the newest page that has it, e.g. `CLUB_WEBSITE_STAGE7_DRAWINGS.html`, and before
   publishing grep your file for `clipboard` and for `callsSummary()` inside `allSummary`** (owner, 2026-12-06: a page
   without it is not finished). **Open the published link in the owner's browser** (`Start-Process "<url>"`) as well as
   giving it. Then list the first five entries of the artifact cleanup queue (`docs/agents/ops/ARTIFACT_CLEANUP_QUEUE.md`)
   with a delete or keep recommendation each.
3. **The asks,** a recommendation on each, option A first. Expected at least: page or a block on About (from the
   count); what counts (championship only, or placings too: the Stage 0 sketch shows a bronze); outside wins (typed
   only, or a coach's `external_tournament` result offered to the admin to confirm); a recorded row fixed once or
   recomputed; what a changed result does; the photo (optional, lapses with consent); a typed row naming a player; the
   gate; how far back a club may type. Recommend an order.
4. **The build's shape,** written for the build prompt: the table and the read first, then the admin door, then the
   public page; the guard tests (no product-named player, the lapsed photo, a team's name from its year, the marked
   row); what the help articles gain (`/docs`, the club admin's); and what a walk checks.
5. Records: the plan's Progress block and §7 (the asks), the PM brief if scope moved, the board line (stage and next,
   replacing the old text). No commit without the owner's word.

## Done means

One published page the owner can rule from; every kind of win traced to its source and marked recorded, derived,
typed or missing; the count taken; a team's name over time and a changed result answered from the code; the page drawn
full, thin and empty on phone and computer, with the admin door and the photo's lapse; `/legal`, `/strategy` and `/db`
heard; the asks waiting with a way to copy the answers back; nothing built.
