# One app — Track C, stage C4 "Fan pages": the drawing session

**Paste into a fresh chat:** "Execute docs/projects/active/ONE_APP_C4_DESIGN_PROMPT.md"

**The go, and what it covers.** The owner asked for this prompt on 2026-12-30. Pasting it is his go for **the drawing
session only**: look at the screens, draw the proposal, publish it for him to rule. **No code is built in this session.**
The build brief is a second file, written after he rules. No commit, push or release without his yes.

**Where it sits.** Row 2 of "The order of what is left" (`ONE_APP_PLAN.md` §9). It may run beside Staff on a phone's S1-E:
this session changes no code, and S1-E changes the workspaces' top bar, which no fan page wears.

**Who it is for.** A parent or fan in the stands with a phone in one hand: when is the next game, where is it, what is the
score, who plays next in the bracket.

## Read this first: part of C4 is already built

The stage row and the evaluation behind it date from 2026-12-19. Mapped against the code on 2026-12-30 (from source, not
in a browser), several items are done. **Do not draw these as new.** Confirm each on the recapture, then say so on the
drawing's first tab.

| The stage row or evaluation says | What the code does today |
|---|---|
| The schedule "opens on its first day" | It opens on today, else the next day with games, else the last (`lib/public-schedule.ts:41-44`). Playoffs is picked when a playoff game is today or live. **What is left:** nothing takes you to the next game within a long day |
| Native pickers become chips or a sheet | Division and Pool are the house pill, which opens a sheet (`components/public/DivisionPill.tsx`). Native selects were found only in the register form (`RegisterContent.tsx`, three) and the sponsor form (one). Whether those are in C4 is an ask |
| The game page has "no directions, no calendar, no follow" | Directions is there when the place has a link. Share is there once there is a score. **Add to calendar and Follow are not there** |
| The house-league card's chevron wraps | Fixed 2026-12-21 (`652a53ea4`). Possible leftover, inferred from the stylesheet only: "Full table →" on a season's page may wrap under a long age-group name |
| The website footer takes 29 to 38% of a short page | Gone inside the app since C1-B (2026-12-19) |

**What is really left:** the game page's order and actions; the bracket on a phone; the Overview of a live and of a
finished event; the schedule's controls and its way to the next game; a look at the club team page and the house-league
pages.

## The pages today (from the code, 2026-12-30)

- **Schedule** (`components/public/PublicSchedule.tsx`). Above the first game: pinned notices; Division (and Pool); the
  search icon; Pool play / Playoffs; in the app with a followed team, My games and Calendar; the day buttons; the
  freshness line during the event.
- **Game page** (`PublicGameDetails.tsx`). When and where (the time at 28px, Directions, date and field, address,
  length); then the score card (round and division, state, teams, score or countdown, Share as a small symbol); in the
  app, the host row. Score alerts open this page.
- **Overview** (`TournamentOverview.tsx`). Three moments: before, game day, after. The app's first line is "Follow this
  tournament". Game day: Live now, Up next, the "not posted" note, Latest results, the bracket door, News, host. After:
  champions, the doors to standings and results, host.
- **Bracket** (`components/bracket/PublicBracket.tsx`, inside `PublicPlayoffs.tsx`). One tree at every width. A large one
  scrolls sideways in 180px columns, with zoom, fit and full screen. No phone version. The admin draws its own bracket.
- **Club team page** (`app/[orgSlug]/teams/[teamSlug]/page.tsx`), **house-league season rows** (`LeagueSeasonRows.tsx`)
  and a season's own pages (`app/[orgSlug]/league/`).
- **Shared parts to draw from:** `ScheduleMatchup` / `PublicGameRow`, `DirectionsLink`, `ShareScoreButton`,
  `SharePageButton`, `DivisionPill`, `PublicDoorRow`, `InAppFootRows`, the calendar helper `lib/export/ics.ts` (no
  one-game wrapper was seen).

## Ruled already (the words he ticked are in ONE_APP_PLAN.md §9)

| | Ruled |
|---|---|
| C1 | A tournament's schedule opens on today, or the next game when today has none, **with one row of controls** |
| C2 | The bracket on a phone: **one round at a time, as cards; the tree kept for wide screens.** Drawn in its own session: this one |
| P3 | The game page: **the score leads; a place row with Directions; three worded actions, Add to calendar, Follow, Share.** Drawn again here before it is built |
| P4 | A club's pages inside the app wear the app's bar. Shipped; do not redraw the bar |
| 2026-07-14 | One day at a time on the Schedule; the All chip and the Pool play / Playoffs switch stay |
| 2026-10-28 | **Follow is in the installed app only.** The Overview carries "Follow this tournament"; a team is followed on its own page only. "We don't need too many stars scattered around our app." |
| 2026-10-29 | No place and no map on the schedule's rows; Directions is on the game page |
| 2026-12-24 | A past game with no score reads **"No score yet"** everywhere. The plan's C3 table still shows the older "Score not in yet": do not copy it |
| 2026-12-24 | Main button lime, chosen switch or pill pale olive (`BUTTON_AND_COLOUR_STANDARD.md`) |
| Standing | 44px targets, 16px fields, no read text under 12px; a row is a door; nothing in the app names a plan or a price; nothing public names a child beyond what the product already allows |

## Rulings that disagree with each other: put each to him, do not pick silently

1. **Score first, or when and where first?** P3 (2026-12-19) says the score leads. The public page layout standard's A11
   (2026-11-04) says when and where come first on a phone, and the shipped page cites it. Suggested: by moment. Before the
   game, when and where lead, because that is the question then; once there is a score, the score leads.
2. **Worded actions, or symbols?** P3 names three worded actions. PH16 (2026-10-20, standing) makes a secondary action its
   symbol alone at 640 and under, unless a reason is stated. If the words stay, write the reason down.
3. **Follow on the game page.** P3 puts it there; 2026-10-28 keeps team follow on the team's own page. Say what would be
   followed (this game, a team, which of the two), and that a browser shows nothing.
4. **Share.** The band above already has one (2026-10-28, "Share once"), but it shares the tournament, not the game.
5. **The bracket.** C2 replaces the layout standard's exception that a bracket of three or more rounds scrolls sideways on
   a phone. If he confirms the drawing, the build brief amends the standard.

## What belongs to C6, not here

The plan lists share, calendar and directions under both C4 and C6. Suggested split, as an ask: **C4 owns the game page
whole**, with what a web page can do, so it is not redone; **C6 owns the same tools on Today's next event** and what needs
the app shell (the icon's count, shortcuts, the last schedule with no signal). Before drawing Add to calendar, check that
a calendar file opens inside the Android shell, not only in a browser.

## What to do

1. **Open with the plain-language summary** of what a fan sees and does differently, and say out loud anything you
   disagree with, before drawing. Read `ONE_APP_PLAN.md` §9 (the C4 row, the rulings table, the order), `PHONE_STANDARD.md`,
   `PUBLIC_PAGE_LAYOUT_STANDARD.md`, and search `memory/design_decisions.md` by page name. **Open the code or the capture
   before stating a fact about a screen.** This brief is a lead too.
2. **Recapture** with the existing instrument (`.probe/one-app-eval/capture.mjs`, run from the repo root; it is set up as
   the Android app at 412 by 880; use `--only=` and a new `--out=`). Do not write a second one. Cover:
   - Schedule: a day with many games, a live day, playoffs, a day with none, before anything is posted.
   - Game page: before, live, final, unofficial, cancelled, past with no score, no place set.
   - Overview: before, game day, finished with and without a champion.
   - Bracket: 4 teams, 8 teams, a multi-tier or double elimination one, not posted yet.
   - Club team page and teams list; the house-league list, a season's page, its schedule and standings.
   - The main ones again with a followed team, and in a phone browser, where Follow must be absent.
   The sweep already holds many of these states (`pubt-*` and `club-*` in `scripts/layout-screens.mjs`); start from those
   fixtures. No entry was found for a house-league season's own pages. If a state has no fixture, say so.
3. **Draw the END STATE** (owner 2026-10-17). One proposal per surface: before = the recapture, after = true size from the
   **shipped** parts, each changed part tagged NEW, RESTYLED or UNCHANGED, with its question beside it. Warm and Dark, and
   a club's own colours on the band. Phone width is the subject; **a computer is unchanged unless an ask says so.**
4. **Asks**, each with a recommendation, flexible by default. The five conflicts and the C6 split above, plus:
   - **Do these changes reach a phone browser too, or the app only?** Suggested: both, except Follow. Most fans arrive by
     a link or a code at the diamond.
   - **The schedule's next game:** on a long day, open scrolled to the live or next game, or offer a door to it.
   - **One row of controls:** what yields, given that the days, the All chip and the Pool play / Playoffs switch all stay.
   - **The bracket:** which round it opens on; how you move between rounds; how a card says who the winner plays next; tiers,
     consolation and a third-place game; whether the tree stays one tap away on a phone; what a followed team looks like.
   - **The finished Overview:** the evaluation called it "one card, a blank, and a footer". What a fan wants afterwards
     (champions, final standings, the bracket, their team's results).
   - **The live Overview:** the evaluation has no finding for it. Judge it from the recapture; "leave it" is a fair answer.
   - **The club team page and the house-league pages:** only what the recapture shows.
   - **The register and sponsor forms' native selects:** in or out. Suggested: out; a phone's own picker is fine in a form.
   - **The signed-in family pages' small text.** C3-A left it "for C4", but C4's row never listed it. Suggested: a small
     words-only fix in the build's first session, or it moves with My child's team (R2), which redraws those pages.
5. **Build order, stated and not built:** end with a short ladder (C4-A, C4-B …, one session each), the tests and layout
   checks each moves, and what rides on each ask. The public pages are pinned by many tests (`tests/unit/public-*.test.ts`,
   `house-league-public-seasons.test.ts`); name the ones each session changes.
6. **Publish as a Claude Artifact** (an HTML page, never the canvas). Read the artifacts `guide` first; search
   `list_artifacts` by title and update rather than twin. **Run `/design` on it before handing over.** Check that the tabs
   hide and the script runs. Every ask has a choice, a notes box and a place in the **Copy summary** button; highlights are
   clickable. Open the link for him. Save a copy under `docs/projects/active/one-app-c4-drawing/`, link it and this file
   from the plan's C4 row, and set the board line and its `mobile` row's state. The same reply offers **one** cleanup
   candidate from `docs/agents/ops/ARTIFACT_CLEANUP_QUEUE.md` for each new artifact.
7. **Stop there.** When he pastes his rulings back, record them in `ONE_APP_PLAN.md` §9 as ruled, then ask: build now, or
   in the project? Agreement is not a go to build. The build brief is then its own file, in the shape of
   `ONE_APP_C3_BUILD_PROMPT.md`.

## What the session keeps to

- Disagree out loud, before the work. Do not manufacture disagreement.
- One way to tell "inside the app": `lib/app-shell.ts` and `html[data-app-shell]`. No second detector.
- Tournament follow-ups (on hold) holds defects on these same pages: B1, D3, E1 and E2 in `TOURNAMENT_FOLLOW_UPS_PLAN.md`.
  Name any the drawing touches; do not absorb them silently. Its D1 is still unticked, though C1-B built it: check and say so.
- Times on a club's pages follow the club's own clock (Club time zone, 2026-12-24).
- Other sessions share this working copy, and the plan, the ledger and the board may hold their uncommitted edits: check
  you are on `dev`, stage explicit paths only, **ask before any commit or push**, no commit footer naming an assistant.
- No production rows holding a person's information (owner 2026-11-18). Product-owner voice in every message to him.
