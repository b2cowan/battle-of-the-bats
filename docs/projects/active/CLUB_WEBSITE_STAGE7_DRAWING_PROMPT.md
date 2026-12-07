# Club Website Enhancements — Stage 7 drawing prompt (The Big Board)

> Paste into a FRESH session: *"Read and follow docs/projects/active/CLUB_WEBSITE_STAGE7_DRAWING_PROMPT.md"*. Written
> 2026-12-06, after Stage 6 Session 6D was committed (walk §631 closed on the owner's word). Plan:
> `CLUB_WEBSITE_ENHANCEMENTS_PLAN.md` (read §3 F2, F3, F5, F6; §5 idea 6; §6 Stage 7; §7's rulings; the `/design` line in
> §10 that names the Big Board as an exception to the type scale; and the Progress entries for Stages 1, 2, 5 and 6, which
> built everything this stage stands on). Backlog entry: `docs/projects/IDEAS_BACKLOG.md`, "The Big Board". Status lives on
> the board (project `club-website`).
> Where this prompt and the plan differ, the plan wins; where the plan and the CODE differ, the code wins — say so out
> loud before drawing on it.
>
> **Other sessions share this working copy and the dev branch.** Re-read the plan and the board line before writing
> them, and commit only your own lines (`reference_partial_commit_shared_tree.md` in auto-memory), never `git add -A`.

## What this session is for

A TV or tablet is propped at the gate, the concession stand or the coaches' tent. Someone opens one address on it, once.
From then on it shows the day on its own, readable from thirty feet: live scores field by field, who plays next and when,
a sponsor, and any delay notice. Nobody signs in on it and nobody touches it again. It is the club's loudest public
surface and the one nobody is standing next to when it goes wrong.

**Nothing is built here.** No code, no migration, no gate. The output is one published page and the owner's rulings.

## Say this out loud before drawing (push back, argue from the code)

- **The failure that matters is a screen that is quietly wrong, not one that is plain.** A TV that froze at 2:10 p.m. and
  still shows a score from then looks exactly like a working one. The first thing to draw is what the board does when its
  own data stops arriving, not the pretty frame. My expectation, to test: a visible "last updated" the viewer can read from
  across the field, and a plain "Reconnecting" state that replaces the scores rather than leaving old ones standing.
- **"Biggest moments" and the staff ops toggle were cut to fast-follows in the backlog; test that cut.** The backlog
  says both are the large parts. A "biggest moment" detector is an editorial judgement made by code about a child's game;
  a staff toggle on a screen with no sign-in is a door on a public address. My expectation: v1 ships neither, and the
  board is one screen with no staff mode. If the evidence says the board is not worth building without them, say so.
- **No sign-in on the display means the address itself is the only gate.** Decide what it may show as if the address were
  on a poster, because it will be. Read each field of what it shows against the public rules that already exist (published
  schedules only, the Stage 0 D1 lesson that a draft schedule once reached a public page, a team whose schedule is not
  public, a player's name next to a score). Argue from the games read's code, not from the plan.
- **The shared games read was built for this** (Stage 1's F2). Using a second read for the board would be the mistake;
  say if the board cannot be served by it.

## Already ruled — do not re-open

- **The Big Board is a named exception to the type scale** (`/design`, plan §10): the club's fill as the ground, white
  cards, double scale. Everything else about its look is open.
- **Reduced motion is global and honoured.** The quiet-motion pass (Stage 6D) is the vocabulary: a number rolls up only,
  a corrected score swaps, a changed card rings, nothing slides. The board uses those same pieces; it does not invent a
  second motion language. A rotating board under reduced motion changes screens with no transition.
- **No sound, no haptics, no confetti, no push, no follow control.** A score the staff corrected reads as the corrected
  score; it never animates as though a team scored.
- **Which rep teams count on a club surface** was ruled in Stage 1; read that ruling, do not redraw it.
- **Sponsors:** Stage 5's rules stand (where a sponsor may show, what is counted, the report). Whether the board's showing
  of a sponsor is counted is a NEW question for `/legal` (below), not a settled one.
- Times only "8:00 a.m." through `formatTime()`. Words go to `/marketing` in ONE pass before hand-off. The board shows
  very few words; each one should be defended.

## Hear these before drawing

1. **`/strategy`:** is the Big Board a gate (which plan, or free)? Against `PLAN_PRICING_FACTS.md`. Say what a free
   tournament loses if it is gated, and whether a screen the club hangs at its own gate is part of what the club already
   pays for. Do not write a number into the record; the owner decides, then `/strategy` logs it.
2. **`/design`:** the board, once, before the owner sees it. Thirty-foot legibility, contrast on a sunlit tablet, burn-in on
   a TV left on all day, a card that is too long for its place (a long team name at double scale).
3. **`/legal`:** a standing screen showing children's games with no sign-in; whether counting a sponsor's showing on the
   board is a count of a person (it should not be: nobody is identified, but say it from the Stage 5 position, not from
   memory); whether anything is stored about the display. Say "not applicable" for any of these that is.
4. **`/db`:** only if the board needs a read the shared games read does not give (a field name, a field closure). Say
   what the open read would add and whether the existing grants cover it.
5. **`/marketing`:** the few words, once.

## Read first (delegate the broad reading to helpers; open the lines a conclusion turns on yourself)

- The shared games read (Stage 1's F2) and how Stages 6A to 6C changed its check: interval while live and idle, the
  merged check, the hidden-tab rule (a TV tab is always visible, so say what the rule does for it), and what happens to
  a page that stays open for twelve hours (memory, timers, a cached answer that never expires).
- Field status (Stage 2's F3): how a closed field reaches a game row, so the board can say a field is closed without a
  second source.
- Stage 5: sponsor places, what a sponsor may show, and how a visit is counted, so the board's rotating sponsor uses
  the same record.
- The ticker and the My Team dock (existing broadcast-style surfaces): what they already show, so the board does not
  repeat a thing that exists.
- The public pages for a tournament and a house league night, to see what the board adds that a phone does not.
- `docs/agents/design/PUBLIC_PAGE_LAYOUT_STANDARD.md`, the club-site look rulings in in-repo `memory/design_decisions.md`
  and the owner's UI conventions (auto-memory index) before drawing any control.

## Part 1 — The walk and the census (answer from code, with file and line)

1. **What a TV would show today.** Capture, at true size, the club home's game day, a tournament's schedule and a house
   league night on dev, then say what each lacks to be read from thirty feet (size, density, what needs a tap).
2. **The data the board needs, field by field.** For each thing named in the idea (live scores, up-next call times,
   field names, a delay notice, a sponsor), where it comes from today, whether the shared read already carries it, and
   whether it passes the public-visibility rules. Mark each: have, derive, or missing.
3. **What stays on all day.** What the page does after four, eight and twelve hours open: request count, memory, a
   timer that stacks, a token or cache that expires. Measure on dev with a headless browser held open; do not guess.
4. **When the data stops.** Network drops, the host is slow, the read errors, the club's schedule is unpublished
   mid-day. What each looks like on the board today's surfaces, and what it should look like on this one.
5. **How a person opens it.** The address (what it contains, whether it can be guessed or shared), whether the display
   needs a code, a QR from the club's staff kit, or only a link; whether it can be set to one tournament, one field,
   or the whole club. Say what each choice exposes. Read how the staff kit's QR works today.
6. **Which games, in what order, for how long.** A tournament day with 24 games across four fields: what is on the
   board at 9:00, at noon, when two games end together, when no game is on, and when the day is over. The empty states
   are the part most likely to be wrong; draw them from the code's real states, not from imagination.
7. **What a build would need that does not exist** (for `/db` and `/plan`): a board route, its read, its guard that no
   field is shown that a public page would not show, a build check on legibility, and a test that the board uses the
   one games read.

Put the findings in the plan's Progress block, then stop and tell the owner what the walk found in a few plain lines
before drawing. A `/clear` between Part 1 and Part 2 is fine.

## Part 2 — The drawing

True size for a 1920 × 1080 TV and a 1280 × 800 tablet, club-coloured, with a real club's name and real long team names.
Owed:
- **The board with a game on:** live scores by field, up next, the sponsor.
- **The same board, busy:** every field live, two games ending together, a long team name, a score in double digits.
- **Quiet:** nothing on right now (between games, before the first game, the day finished). Say what it shows and when it
  stops being the board and becomes a plain "Back at 1:00 p.m." line.
- **When the data stops:** "last updated" going stale, the reconnecting state, and what it looks like when it recovers.
- **A delay or a closed field:** how the notice reads from thirty feet, and that it cannot be missed or confused with a score.
- **A score landing:** frame by frame, using the 6D vocabulary only.
- **Reduced motion:** the same board changing screens with no transition and a steady marker for a changed score.
- **How it is opened:** the one step on the TV, from the staff side (where the address or QR lives) to the board running.
- **A house league night,** not only a tournament: one field, one team's games, a different rhythm.
- **Burn-in and brightness:** what moves slowly over the day so a static frame is not left in the same place, drawn
  quietly or ruled out with a reason.

Hard limits: no sign-in on the display and no staff mode on it in v1 unless the owner rules otherwise; nothing shown that
a public page would not show; no standing connection or stored visitor signal without `/legal` saying so first; one
games read, no second data path; no sound; no word on it that has not had the `/marketing` pass.

## Part 3 — Reviews, then hand off

1. `/design` on the drawing before the owner sees it; `/strategy` on the gate; `/legal` on the standing screen and the
   sponsor count; `/db` only if a new read appears; `/marketing` once on the words.
2. **Publish ONE page** (a Claude Artifact, an HTML page, the house layout; never the canvas): the walk, the data table,
   the all-day measurement, the drawings and the asks. Every highlighted thing is clickable to its ask. **The page must
   give the owner a way to copy his answers back into the chat (a Copy summary button that includes every ask and its
   answer, one checkbox per option); start from the newest page that has it, e.g. `CLUB_WEBSITE_STAGE3_3E_WALK.html`, and
   before publishing grep your file for `clipboard` and for `callsSummary()` inside `allSummary`** (owner, 2026-12-06: a
   page without it is not finished). After handing it over, list the first five entries of the artifact cleanup queue
   (`docs/agents/ops/ARTIFACT_CLEANUP_QUEUE.md`) with a delete or keep recommendation each.
3. **The asks,** a recommendation on each, option A first. Expected at least: the gate (plan or free); whether v1 has
   the "biggest moments" and the staff mode at all (recommend no); how the display is opened (a link, a code, or a QR);
   whether the board is one tournament, one field or the whole club; the stale-data behaviour; what is shown when
   nothing is on; whether the sponsor rotation counts as a showing; the rotation pace; the burn-in answer. Do not ask what
   to do first; recommend an order. **Recommend splitting the build** if the census agrees: a first pass that is the
   board for one tournament on one screen with the honest stale state, then the club-wide and house league views.
4. **The build's shape,** written for the build prompt: the route and its read first, the passes, the guard tests (the
   board shows nothing a public page would not, uses the one games read, honours reduced motion, and has the stale
   state), what the help articles gain (`/docs`, the tournament director's and the club admin's), and what a walk checks
   on a real TV or tablet left on for an hour.
5. Records: the plan's Progress block and §7 (the asks), the PM brief if scope moved, the board line (phase and next).
   No commit without the owner's word.

## Done means

One published page the owner can rule from; every datum the board shows traced to its source and its visibility rule;
the all-day behaviour measured; the stale and empty states drawn from the code's real states; the board drawn at TV and
tablet size, busy and quiet, with and without reduced motion; `/strategy` and `/legal` heard; the asks waiting with a
way to copy the answers back; nothing built.
