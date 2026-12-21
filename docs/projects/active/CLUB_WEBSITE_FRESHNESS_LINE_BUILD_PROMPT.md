# Club Website · the freshness line, and Walk A — build prompt for a fresh session

> **Written 2026-12-21** after the owner ruled ask 7 of the loose ends (all five recommendations in the drawing). This
> finishes **Session A** of [CLUB_WEBSITE_LOOSE_ENDS_BUILD_PROMPT.md](CLUB_WEBSITE_LOOSE_ENDS_BUILD_PROMPT.md): the rest
> of A is built and committed (`aa62f4433`, 2026-12-21). **Status lives on the board** (project `club-website`), never
> here. Plan of record: [CLUB_WEBSITE_ENHANCEMENTS_PLAN.md](CLUB_WEBSITE_ENHANCEMENTS_PLAN.md) §9 item 3912.

## In plain words (the PM brief)

**What it adds.** A quiet line on the two public pages families leave open on game day, the **tournament Schedule** and
the **club home's games**: "Updated 3:42 p.m.", right-aligned just above the games. If the page cannot reach the scores
twice in a row, the time turns amber and one sentence appears: "Showing the last scores we received. We keep trying." The
first good answer puts it back by itself.

**Why it matters.** Until `aa62f4433` a page that lost its connection kept old scores up with nothing on screen. It now
backs off and knows how long it has been since a good answer; this line is the part a family can see. A page that says
how old its scores are keeps trust that a silently stale page loses.

**Customer impact.** Visitors (no sign-in) see the line on those two pages while they check for scores. Club admins and
coaches see nothing new (the coaches portal's live schedule is not a public page and gets no line). No plan, price, gate,
collection or email changes, so no `/accounting` or `/legal` review is owed (`/legal` already ruled freshness words "not
applicable": nothing is stored, `docs/agents/legal/CLUB_WEBSITE_STAGE7_BIG_BOARD_REVIEW.md` §4).

**Priority.** The last piece of loose ends Session A; Walk A (all of Session A) follows it in this same session.

**Success.** The line shows exactly as drawn in its three states on both pages, phone and computer; Walk A passes on
UAT Rep Club; §9 item 3912 (and 3987, 4010's midnight half) ticked with the walk's section number.

## Read first

1. `AGENTS.md`, `AGENCY_RULES.md` (this Next.js is not the one you know; read the guide in `node_modules/next/dist/docs/`
   before writing code). One branch, `dev`. Several sessions share the working copy and its git index: stage explicit
   paths only; for a shared file (the plan, the QA ledger, the board) stage only your own lines, commit with no path
   arguments, and check `git show --stat HEAD`. **No commit or push without the owner's yes for that change.**
2. **The drawing (binding):** https://claude.ai/artifact/Q2g5V9Am5q7wwj9HFuEENg, source
   `docs/projects/active/CLUB_WEBSITE_FRESHNESS_LINE_DRAWINGS.html` (version 2: the desk note was corrected; the club home's
   heading needs no change). The ruling in words: `memory/design_decisions.md`, 2026-12-21 "A LIVE PUBLIC PAGE SAYS WHEN IT
   LAST GOT ITS SCORES…". Build to it; a difference you find necessary goes back to the owner, drawn.
3. What `aa62f4433` built, so you build on it rather than beside it: the shared tournament check
   (`lib/hooks/usePublicTournamentLive.ts`) already keeps `lastGoodAt` and `failures` per check and backs off; the client
   read (`lib/public-tournament-client.ts`) answers `data | gone | failed`; the club home's check
   (`lib/hooks/useClubGamesCheck.ts`) reads once at the club day's turn and waits 30 seconds per check. Tests:
   `tests/unit/club-website-stage6c-check.test.ts` ("one shared check per tab"), `tests/unit/club-website-loose-ends-a.test.ts`.

## Rules that bind this work

- **Product-owner summary before code** (AGENCY_RULES, blocking): what a visitor sees differently, and that admins and
  coaches see nothing new. Short; the PM brief above is most of it.
- **One clock:** a time a customer reads is `formatTime()`; an instant becomes club wall-clock with
  `formatTime(utcToZonedInputs(iso).time)` and its club day with `orgDayKey(iso)` (`lib/timezone.ts`), as
  `lib/calendar-recipe.ts:87` does. Eastern until loose ends ask 1 rules a club time zone; use the shared helpers so it
  follows.
- **One spelling:** the words live in ONE words object used by both pages; `npm run check:spelling`.
- **No new timing numbers outside `lib/public-score-check.ts`** (a guard test fails a `_000` number in the hooks).
- **No new polling loop and no extra request.** The line reads the checks that already run.
- **Build to the shipped parts:** the line is the shipped heading note's look (`PublicParts.module.css` `.headNote`:
  400 0.875rem/1.25, soft ink); amber is the existing warn ink (`#8A5300`, the Unofficial pill's). No new CSS custom
  property; if one seems needed, flag it as a design-system extension first.

## What to build (as ruled)

1. **One small pure module for the words and the line** (a new file such as `lib/public-freshness.ts`; a new file means a
   dev-server restart at hand-off): the words (`updated`, the amber sentence) and one function that turns the last good
   answer's instant, today's club day and the failure count into what to show: `{ text, warn, say }`.
   - All well: "Updated 3:42 p.m."
   - From another club day: "Updated Sat, Dec 21 at 11:58 p.m." (`formatShortWeekdayDate` + `formatTime`).
   - **Two or more failures in a row:** `warn: true` (the time in amber) and `say` = "Showing the last scores we received. We
     keep trying." One failure changes nothing.
2. **The tournament Schedule** (`components/public/PublicSchedule.tsx`):
   - Reads the shared check's state for its own section (`schedule-preview`), so it adds no request. Give the shared check
     a way to tell a part its `lastGoodAt` and `failures` on every outcome (a status listener beside the data and gone
     listeners); keep it inside `usePublicTournamentLive.ts` and test it in the 6C file's "one shared check per tab" block.
   - Before the first check answers, the time is when the page's own data arrived (the initial read), so the line never
     starts empty.
   - Shown only while the page checks (`enabled: !isPreview && isTournamentInProgress(...)`): never in the admin preview,
     never outside the event's dates.
   - Placement: a row of its own at the end of `parts.tools`, under the day buttons, right-aligned; on a computer the right
     end of the 560 px controls column (drawing tab 3). The amber sentence sits under it, left-aligned, above the games.
3. **The club home's games** (`components/public/ClubGamesPart.tsx`, `lib/hooks/useClubGamesCheck.ts`):
   - The time is the shown read's `asOf` (the moment the scores were read).
   - The check counts failed checks in a row (a null read) and resets on a good one; the part reads that count.
   - Placement: the right end of the games heading (`PublicSectionHead`), where a heading's link would sit; the heading
     already spans the games column at every width (540 px beside About, 960 without), so no layout change. The amber
     sentence sits between the heading and the list. Check `PublicSectionHead` can take a right-end note that is not a
     link; add the smallest prop it needs, and keep `headLink` as it is.
   - Shown only on a day that checks (`read.checkWindow` set); when the day's checks stop it keeps its last time; after the
     club day turns and the new day has no window it goes away. Never on the failed-first-read face ("Games" + Try again).
4. **Screen readers:** the time line is plain text, never a live region. The amber sentence is `role="status"` (polite),
   rendered only while failing, so it is announced once when it appears.
5. **Not in scope:** the other tournament tabs (Overview, Standings, Playoffs, a team's page, a game's page) — ruled for
   later, each drawn first; the house league pages; the coaches portal.

## Tests (each fails without the change)

- The pure module: the three states, the one-failure case, a time from yesterday, the club day across midnight, and that
  every time goes through `formatTime`.
- The shared check: a status listener hears `lastGoodAt` and `failures` on data, on failure and resets on recovery; it
  never adds a request (the harness counts requests).
- The two pages, rendered with the real TSX (the repo's render tests use `componentLoader`, e.g.
  `tests/unit/public-*-render.test.ts`): the line's words and place in each state; absent in the admin preview, on a page
  that does not check, and on the club home's failed-first-read face; the sentence carries `role="status"`.
- Keep the existing guards green, notably `public-tournament-stage3-guard.test.ts` (the Schedule shows no field, by the
  2026-10-29 ruling) and the 6B/6C check tests.

## Walk A (this session, after the build)

**Search `list_artifacts` for "Walk A" and "loose ends" first; update a match rather than making a twin.** A checkable
Artifact, **20–50 boxes, one action per step, exact logins** (fixture password `UATPassword2026!`; find the UAT Rep Club
tournament admin, a coach and the public addresses in the fixtures, e.g. `scripts/layout-screens.mjs`), a **Copy summary**
button, and a QA ledger section. Each step's words are traced to the render branch that draws them. It covers all of
Session A, built in `aa62f4433` and here:

1. **The freshness line:** both pages, phone and computer: the quiet line; then the browser's offline switch, wait for the
   amber time and sentence (about 30 seconds), back online, wait for it to clear by itself.
2. **A take-down:** the Schedule open in one window, unpublish the tournament as its admin in another; the open page
   reloads once and shows "not found". Republish afterwards.
3. **The midnight turn:** the club home left open across the club day's turn (a phone left open past midnight, or the
   computer's clock set to 11:59 p.m.): "Today" moves to the new day without a reload.
4. **The house league schedule** opens on the first published division that has games when the first division is a draft
   or empty (set one up on dev if no fixture has it; say how in the step).
5. **A rep team's copied tournament game:** as the tournament admin, move one of the rep team's tournament games to a new
   time; open the rep team's public page **without opening the coaches portal**; it shows the new time.

The tournament Schedule's missing field is NOT a walk step: it is the owner's 2026-10-29 ruling (location leaves the
Schedule list; a game's page has it).

## Done means

- `npm run verify:changed -- <files>`; `npm run typecheck` (a shared hook and a shared component change; run it **on its
  own**, not beside the full test suite: on 2026-12-21 it ran out of memory when the two overlapped, and passed alone with
  `NODE_OPTIONS=--max-old-space-size=8192`); `npm run check:layout -- --changed` on the two screens (never a whole-product
  sweep on the dev server).
- Offer `/review` (substantive: a shared hook and component) and `/simplify` if a new shared helper appeared; offer
  `/docs` (a visitor sees a new line; check whether a help article describes the public live scores).
- Restart the dev server before hand-off (a new file and a shared module).
- Plan §9: tick 3912 (all parts; part 4's field half "leave it" by the 2026-10-29 ruling), 3987, and 4010's midnight half,
  each with the date and the walk's ledger section. The board line for `club-website` **replaced, not appended** (next
  step ≤ 200 characters), in the same commit as the work.
- A new Artifact (Walk A) comes with the next 5 entries of `docs/agents/ops/ARTIFACT_CLEANUP_QUEUE.md` under "Queue", each
  with delete or keep and a reason (CLAUDE.md).
