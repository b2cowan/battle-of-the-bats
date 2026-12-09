# Coach Awards and Goals — build prompt, Stage 5: past awards keep their promise

**The go:** the owner asked for this prompt on 2026-12-09, after Stage 4 was committed (`c7119ff0d`, walk §647 passed 45/45).
Pasting it into a fresh chat is the go for **Part 1 (a short check of the drawing) and the owner calls below**, and for
**Part 2 only after the owner answers them**. It is not a go to push, promote, or touch production.

**Plan of record:** [COACH_AWARDS_GOALS_PLAN.md](COACH_AWARDS_GOALS_PLAN.md): read §3 (rules that bound it), §6 "Stage 5"
and §7 (asks P1–P3). **Closed-season rules:** the CLAUDE.md section "A SEASON IS LIVE UNTIL IT IS CLOSED, AND A CLOSED
SEASON IS ONE PAGE" and [COACH_SEASON_CLOSE_AND_ARCHIVE_PLAN.md](../active/COACH_SEASON_CLOSE_AND_ARCHIVE_PLAN.md). **Drawing already
made:** [COACH_AWARDS_GOALS_DEEP_DIVE.html](COACH_AWARDS_GOALS_DEEP_DIVE.html), the tab `id="past-awards"` (drawings `d-s5-1`
and `d-s5-2`, asks `ask-P1`..`ask-P3`). The file is ~840 KB: have a helper read the tab's text; open the drawings yourself.

One session. Stage 5 is the last stage of the project. **No migration is expected:** an award already scopes to a season
through its player's roster row.

## Why this stage is more than a shelf (read first; every line below was read on 2026-12-09, open it before building)

1. **A closed season's awards can't be printed today, and the Help article says they can.** `components/coaches/CoachTeamSeasonGate.tsx`
   (the `RECORD_PATHS` list, ~line 56) lets a team with no live season reach exactly two paths: the closed-season page and
   the read-only practice plan. The certificate page (`history/awards/certificate`) is not one of them, and it fetches
   `/awards` with no year anyway, so it only ever sees the working season. The sentence in `lib/help-content/coaches.tsx`
   (~6993, and its twin in `answerText` ~6985) "you can still print a certificate, and it names the season" is untrue for a
   season that has been closed. The shelf is therefore not "list the rows"; it needs a way to print.
2. **`/awards` reads the working season only** (`resolveCoachTeamRead`, no `?year=`) and also carries POST/PATCH. The guard
   `tests/unit/coach-history-endpoint-guard.test.ts` forbids a write route from reading a year, so the read must be a **new
   GET-only route** (the `season-roster` route is the model), added to `HISTORY_ENDPOINTS` with the three answers written
   beside it (the `season-roster` entry is the template).
3. **Awards carry no year column.** A season's awards are the awards whose player is on that season's roster:
   `scopeAwardsToSeasonRoster(awards, roster)` in `lib/db.ts` (~7867), with `getRepRosterPlayers(programYear.id)`.
   `lib/rep-season-wrapped.ts` (~96) does it for Wrapped. A player who has since left still holds their award (the awards
   route calls them `formerPlayers`); the shelf must show them too.

## Owner calls: ask before writing code

1. **Is the deep-dive drawing the shelf's mockup session?** CLAUDE.md says every history shelf gets its own owner mockup
   session. The plan says P1 was ruled "build as drawn" from the deep dive's Stage 5 tab, which may already be that
   session. But it was drawn before two facts above were known (the print door can't work as drawn; former players).
   *Recommend:* a short **Part 1**, not a full session: redraw only the open shelf, true size, desktop and phone, from the
   shipped `CoachCollapseSection` and the roster shelf, with the print door and a "left the roster" row; `/design` on it;
   publish, open, stop for answers. If he says the deep dive counts, skip Part 1.
2. **How a closed season prints a certificate.** (a) *A third allowed path* in the gate for the certificate page, reading
   the year from the new route (record reached from the closed page, no way to act on it, which is the gate's own test for a
   third path; the page joins `HISTORY_PAGES` in the guard with its three answers, and the gate's two tests that pin the
   path list change). (b) *Print from the shelf with no new page*. *Recommend (a)*: the certificate page already names the
   season from `page.programYearName` and has a tested layout; (b) means a second certificate layout.
3. **What "one award at a time" means.** Plan §6 draws one button per award **kind** with its count ("Player of the Game
   (4)"), printing that kind's certificates, as Stage 2's "Print N certificates" does; P2's wording says "one award at a
   time". *Recommend:* per kind, as drawn (one kind at a time, one certificate per recipient).
4. **Who sees the shelf.** The page's own comment (~248) says a fifth shelf must state which of its gates it belongs to.
   *Recommend:* `canManageAwards` (`lib/coach-capabilities.ts` ~661), the same gate as the Awards report. **Not**
   `hasRecordAccess`: a money-only treasurer passes that but cannot open Awards today. The route repeats the gate.
5. **Names on the shelf.** The page is coach-only and the Awards report already shows the full roster name.
   *Recommend:* the same name the report shows; a player who left the roster reads "left the roster" beside the name.

## Part 1: the drawing (only if call 1 says so)

Draw the open shelf only: its name and count when shut, the summary line ("What you gave: 4 Player of the Game · 2 Hustle
Award" as the plan words it; check it against the dot-join rule in `docs/agents/design/TABLE_AND_LIST_STANDARD.md`), the flat
table (Date, Player, Award with its occasion), a former player's row, and the print door. Quiet, below the live content,
never default-open (CLAUDE.md's binding constraint for history shelves). Build it from the shipped component, not from
memory. Follow the standing drawing rules (memory: portal is the benchmark, true size, Claude Artifact not the canvas, `/design`
before hand-off, open the link after publishing, a Copy-summary button). **Then list the first 5 entries of the artifact
cleanup queue** (CLAUDE.md, "Every new artifact comes with 5 cleanup candidates"). Stop and wait for answers.

## Part 2: the build

- **Route:** a new GET-only route under `app/api/coaches/[orgSlug]/teams/[teamId]/` (name it for what it returns), built on
  `resolveCoachHistoryReadFromRequest` like `season-roster/route.ts`. It returns that season's awards, hydrated with the
  award type and occasion (`getRepTeamPlayerAwardsHydrated`, then `scopeAwardsToSeasonRoster` over that year's roster,
  active and inactive), gated server-side by `canManageAwards`. Add it to `HISTORY_ENDPOINTS` with the three answers
  (record, instrument; the whole subtree carries the year; the coach can tell which season, because the page is titled by
  the season's name).
- **Shelf:** inline in `app/[orgSlug]/coaches/teams/[teamId]/season-end/page.tsx`, after "The roster" (~line 829, before
  Practices), a `CoachCollapseSection` with `defaultOpen={false}` and its count in `meta`; **no awards, no shelf**. Fetch
  with the same `?year=` effect pattern as the other shelves (`cancelled` flag, quiet failure). Add `mayReadAwards` beside
  the others (~347–373) and name the gate in the page's "four gates" comment. Nothing in the rows opens or links.
- **Print:** per call 2. If (a): add the certificate path to `RECORD_PATHS` and update the tests that pin it
  (`tests/unit/coach-finished-season-surfaces.test.ts` ~926, ~944), make the certificate page read the year from the new
  route when `?year=` is present, name the season from the season on screen (the existing `page.programYearName` rule, with
  its test at ~108–123), and add the page to `HISTORY_PAGES`.
- **Tests that will trip, on purpose:** that file's collapsed-by-default loop (~612–622: add the awards shelf), and the
  roster shelf's slice (~632–650) which runs from `sectionId="season-roster"` to the next shelf marker and forbids `<Link`,
  `href=` and `onClick` inside it: an Awards shelf placed after the roster falls inside that slice, so re-point the slice
  and put the awards shelf under its own no-link check (the print door is the one allowed exception, stated in the test).
  Also keep the page free of the strings the test at ~706 forbids.
- **The sentences (P3):** `components/coaches/StartNextSeasonModal.tsx` ~552 ("Awards stay on the team's all-time record —
  nothing to carry") becomes "Awards stay with the season they were given in. Read and print them from that season's
  page."; the Help Awards article's post-season paragraph (`lib/help-content/coaches.tsx` ~6993, `answerText` ~6985,
  keywords ~6986) names the shelf and tells the truth about printing; `season-end/page.tsx` ~557–559 adds "the awards";
  and keep every list of what the closed page holds in step: help ~1733, ~1848 ("Awards never need carrying — they live on
  the team's all-time record"), ~6910 ("four shut shelves"), `CloseSeasonModal.tsx` ~145, `lib/club-season-words.ts` ~102
  (check whether it is the coaches' wording before touching it), `lib/walkthrough-content.ts` ~438. Run the spelling check.
- **Help docs:** run `/docs` for the Awards article and the Season's End article.
- **Verify:** `npm run verify:changed`, `npm run typecheck` (`NODE_OPTIONS=--max-old-space-size=8192`); known failures in
  other sessions' files (club schedule parts, house league permit window, Stripe-mode allow-list) are reported, not fixed.
  `check:layout` needs a signed-in coach session; the saved one expired on 2026-12-09 and repairing it signs every other
  session out, so **ask the owner first** and say plainly if it was skipped.
- **Walk:** publish an interactive walk the usual way (checkable boxes, Copy-summary, exact logins, one action per step,
  20–50 boxes, the closed-season fixtures `UAT Between Seasons` on `uat-rep-club`; check the fixture has awards in a closed
  season, add them through the app's routes and write the tidy-up script), a ledger entry under the next free §number
  (read the ledger's tail first; never sort the numbers), and open the link. Then `/review`, and offer `/simplify`
  only if a new shared helper appeared.

## Owed from the Stage 4 review (2026-12-09), so this session knows the ground

The `/review` of `c7119ff0d` found two things that touch this page. Treat them as owner questions, not part of Stage 5, unless
he says to fold them in: (1) the "Leave out of share pictures" mark is stored on a season's own roster row, and a closed
season's rows are read-only, so a mark set after the close never reaches that season's Wrapped picture (the picture sits on
this very page); (2) the player page autosaves the whole form, so a stale tab can switch the mark off.

## What every session here keeps to

- **The rulings are settled.** A ruling the code makes impossible is an owner question: stop, say what you found, with a
  recommendation. **Disagree out loud** and argue from the code.
- **One shared working copy.** Other sessions have unsaved work on `dev`, some of it in files named here (the plan, the board
  JSON, the ledger, the help content, `coaches.module.css`). Stage explicit paths, check whose lines are in a shared file,
  and ask before committing. **No Co-Authored-By line. Never push without being asked.**
- **No production rows**, only counts and schema. Dev fixture writes only through a tidy file you write and name.
- **The board line `coach-awards-goals` changes in the same commit as the work**, replacing its text (next step ≤ 200
  characters, other notes ≤ 400); the plan's Progress gets one line. Reply to the owner in product-owner voice.
