# Alerts and emails that never leave — the build session

**Paste into a fresh chat:** "Execute docs/projects/active/HOSTING_DROPPED_SENDS_BUILD_PROMPT.md"

**The go:** on 2026-12-12 the owner moved this project to **now, ahead of the app** ("yes, move it to now"), and on
2026-12-13 he asked for this prompt. **Pasting it is his go for Phases 0 to 4 of the plan.** Phase 5 (the guard) is
built only if he says yes to it in this chat (see the asks). One app's sessions wait for this one; build nothing of the
app here.

**Plan of record, read before anything else:** [HOSTING_DROPPED_SENDS_FIX_PLAN.md](HOSTING_DROPPED_SENDS_FIX_PLAN.md)
(the evidence, the census, the phases, the decisions) and its brief
[HOSTING_DROPPED_SENDS_FIX_PM_BRIEF.md](HOSTING_DROPPED_SENDS_FIX_PM_BRIEF.md). Then the evidence at its source:
[ONE_APP_PLAN.md](ONE_APP_PLAN.md) §9 "A1 results, Android", gap 1, and the Claude memory note
`reference_next_after_amplify.md` (the standing rule: await side-writes; no `after()` until a `waitUntil` bridge is
proven on Amplify). The working notes of the test that found it: `C:\flhq-app\A1-session2-notes.md` (outside the repo:
which phone follows which team, the score probe, what was restored by hand).

**What this session is.** On staging, a score save sent **nothing**: no follower alert, no staff "Score submitted"
bell. The identical save through a local dev server, on the same database and key, reached the phone in a second. Our
host freezes work the code starts and does not wait for, once the reply has gone. A helper counted about 26 call sites
that start a send and do not wait (3 fan alerts, 19 staff alerts, 4 emails). Production is very likely the same:
Tournament Plus followers have been paying for score alerts that never arrive. This session makes every one of those
sends wait (never failing the request), proves it on staging the way it was found, and fixes the second defect found
in the same test (undoing a playoff score leaves the winner placed in the next game).

The session **opens with a short product-manager summary before any code** (in your own words, after reading the
plan and the code), carrying the asks below. No code before the owner has answered them.

## The asks to open with (one message, recommendation first)

1. **Phase 4: undoing a playoff score whose next game has already been played.** Read `revertTournamentScore`, the
   bracket advance and the owner's 2026-12-01 "who played next" rule (search the decisions log and memory for it)
   first, then put the choice to him with a recommendation. The case where the next game has NOT been played is not an
   ask: undoing a score takes its winner back out of every game it fed.
2. **Phase 5: the guard.** A unit test that fails when a known sender is called without being awaited on a request
   path (`app/api/**`, `lib/**`). Recommended **yes**: this defect cannot be seen on a local server and went unnoticed for months.
   It is a change to the shared checks, so per `AGENCY_RULES.md` (2026-09-26) it is built only on his yes **in this
   chat**, in its **own commit**, whose message says what behaviour it adds.
3. **Getting the fix onto staging (Phase 3 needs it).** Check before asking: `git fetch` and
   `git rev-list --left-right --count dev...origin/dev`. On 2026-12-13 local `dev` held **89 commits not on the
   remote** (many sessions' committed work) and the remote held **12 not local** (the 12-09 and 12-10 promote records,
   pushed from a clean worktree). Read `reference_prod_release_history.md` for a freeze in force: no session pushes to `dev` between a release
   note and its production build. If still diverged, offer:
   - **A (recommended):** merge `origin/dev` into local `dev` (a merge, not a rebase: other sessions' commits sit in
     it), resolve, run `npm run typecheck`, push. Staging then carries everyone's committed work; staging is the dev
     database and no customer sees it, and all of it reaches staging at the next push anyway.
   - **B:** a clean worktree off `origin/dev`, cherry-pick only this fix, push from there; local `dev` merges later.
     Use it if A turns up conflicts in other sessions' files that this session cannot judge.
   Either way it is his yes; never force-push.

## What this session keeps to

- **Production is read as counts and schema only** (owner ruling 2026-11-18, binding; it backs the Data Terms'
  promise that a club's information never reaches an AI service). `node scripts/db-query.mjs --prod -q "select
  count(*) …"` and nothing that returns a row, a name, an email, an endpoint or a per-person grouping. A question that
  needs a row is answered on dev (`--dev`). Do not change `db-query.mjs` (it is a watched path).
- **The fix is the repo's proven pattern on this host:** wait for the send inside the request, wrapped so it can never
  fail the request (look at the sites already commented "AWAITED, Amplify has no waitUntil": `app/api/admin/teams/route.ts`,
  the registrations bulk route, `lib/playoffs-set.ts`, `lib/team-coach-notices.ts`, `lib/observability/capture.ts`,
  `lib/no-tell-floor.ts`). **No `after()`, no fire-and-forget, no new queue.** If Phase 0's fan-out count says
  parallel sending still makes a save slow (more than a few seconds), stop and bring the plan's conditional decision
  (an outbox table and a scheduled job) to the owner: it needs a migration and his ask.
- **No wording changes.** Every alert and email keeps its words; nothing new is shown. No screen changes, so no layout
  check and no `/docs`.
- **The billing webhook:** Stripe retries a webhook that answers slowly or with an error. Keep the payment-failed
  notice never-throw and confirm its added time stays well inside Stripe's timeout.
- **A shared working copy.** Several sessions work in this folder at once. Before editing a census file run
  `git diff -- <file>`; if another session has uncommitted changes in it, commit only your hunks (the memory note
  `reference_partial_commit_shared_tree.md`). Re-check the branch is `dev` before every commit; stage explicit
  paths only; after each commit `git show --stat HEAD` and confirm only your files landed.
- **Commits only on the owner's yes**, no `Co-Authored-By` line (his standing rule). Suggested units: Phase 1; Phase 2;
  Phase 4; the guard alone; the records.
- **Disagree out loud.** The census is a helper's count with approximate lines: argue from the code, not from the
  plan. A site the census got wrong (already awaited, or not on a request path) is reported, not "fixed".

## The work, in this order

**Phase 0 — confirm the scope (no code).** As the plan says: re-verify every census row by hand and search for what it
missed (`void ` before an async call; un-awaited calls to `notify`, `say.notify`, `sendEmail`, `sendWebPush`,
`notifyFansFor*`, `send*Notice`, `announce*`; `.then(` into a sender; `.catch(` on an un-awaited call; un-awaited
`Promise.all`/`allSettled`; `after(`). A helper may do the sweep; open every line it cites before you count it. Then the
production counts: `score_submitted` bell rows in the last 90 days against games given a score in the same window; fan
devices whose last use moved in the last 90 days; the largest number of follower devices on one team and on one game.
Record the counts and the corrected census in the plan.

**Phase 1 — the score path.** `onScored` becomes something `submit`, `forfeit` and `finalize` wait for (or the routes
do); `sendScoreNotice` awaited at the two admin sites and the scorekeeper site; both sends in `lib/champions-notify.ts`
awaited (the fan one drops even when its callers wait); `sendToTargets` in `lib/fan-notify.ts` sends to many devices
**in parallel with a cap** (about 10 at a time), each device never-throw, dead devices still cleaned up, duplicates
still removed. Unit tests in `tests/unit/` as the plan lists them.

**Phase 2 — the other staff alerts and emails.** Every remaining census site awaited, never-throw. A shared helper only
if three or more sites would otherwise repeat the same wrapper (then offer `/simplify` before `/review`).

**Phase 4 — the playoff undo** (before Phase 3, so the staging test's undo leaves the bracket clean). Built to the
owner's answer to ask 1, with a unit test for both cases.

**Phase 5 — the guard**, only on his yes, in its own commit.

**`/review`** on Phases 1, 2 and 4 together (it runs the deterministic gate first). `npm run verify:changed` and
`npm run typecheck` (shared modules change). Run the unit tests you added and the existing scoring, fan-notify and
champions tests.

**Phase 3 — prove it on staging**, after the push agreed in ask 3 and staging's build has finished. Repeat the
original test: the owner's Pixel 9 follows a team on A2 Walk Classic U13 (Tournament Plus, published; check the notes
file for which team and which app holds the follow); score a game from the computer (the dev-only probe
`C:\flhq-app\score-game.mjs`, or the admin Results screen as `uat-owner@uat-test-org.local`, password
`UATPassword2026!`). Check on dev: the follower device's last use moves, the staff `score_submitted` bell rows appear,
and the owner confirms the alert arrived with the app closed. Then undo the score and confirm the bracket is clean.
One check for each other group: a check-in notice, a team added, the feedback confirmation email. Time a score save on
the biggest dev fan-out, before and after. Restart the dev server first if it is used locally: shared modules changed.

## Before hand-off

- **`/legal` light read** (the plan's Reviews section): the door refund email and the feedback confirmation start
  arriving. Check whether a policy or terms page promises a notice or alert we have not been delivering; a broken promise
  is recorded as a defect, not softened. `/accounting` is not needed (nothing we charge, collect or record changes).
- **The owner's walk:** a checkable Artifact, 20 to 50 boxes, one action per step, exact logins, a Copy-summary button,
  run through `/design`, opened for him after publishing (`Start-Process` the link). Mostly on the phone and the
  computer against staging: a score alert arrives, a playoff score and its undo, the staff bells, a check-in notice, the
  feedback email. New ledger § in `OWNER_QA_LEDGER.md` (grep the last number; never sort). A new artifact comes with
  the first 5 entries of `docs/agents/ops/ARTIFACT_CLEANUP_QUEUE.md` (CLAUDE.md, owner 2026-11-30).
- **Records:** the plan's phases ticked with commits; the board line `dropped-sends` in
  `docs/agents/strategy/OWNER_BRIEF_PROJECTS.json` replaced, not added to (next step at most 200 characters; the board
  JSON is hand-formatted, never re-stringify it); the One app board line's "Next" names alerts as unblocked once this is
  on staging; the memory note `reference_next_after_amplify.md` updated with what was fixed.
- **Release note for whoever promotes:** people will start getting alerts and emails they were promised and never
  received. Tell `/marketing` before the promote; after it, re-run Phase 0's production counts for a week and record
  that score alerts and staff notices now move.
- **Offer `/review`** if any substantive change came after the last review.
