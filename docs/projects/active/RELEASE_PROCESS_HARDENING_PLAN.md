# Release process hardening — Implementation Plan

**Status:** on the board (Owner Morning Brief).
**History (not kept current):** PLAN written 2026-11-15, on the owner's word ("write a plan and give me the prompt to kick off stage 1").
Each stage records its own commit in the ladder below when it lands. Owner asks (§7): A3 ruled yes 2026-11-15; A2 ruled
yes and A4 re-confirmed off 2026-11-22; A1 and A5 answered yes 2026-11-22 as intent, confirmed in the 1B session.
§2.7 and Stages 4–6 (asks A7–A9) written 2026-12-09 on the owner's word ("yes, write 1–3 into the plan"), after he
asked why releases take all day; they are PROPOSED, not ruled.
Companion brief: `RELEASE_PROCESS_HARDENING_PM_BRIEF.md`.
Kickoff prompts: `RELEASE_PROCESS_HARDENING_STAGE1A_PROMPT.md`, `RELEASE_PROCESS_HARDENING_STAGE1B_PROMPT.md`.

## 1. The question this answers

> "I need you to do an evaluation of our release process focusing on security, efficiency, and stability. One
> glaring problem seems to be our layout sweep step, which has not happened the past few releases because it takes
> up too much resources to where it crashes the server, and when it does continue it takes 4-6 hours to complete."
> — owner, 2026-11-15

## 2. What the evaluation found (measured 2026-11-15, not felt)

**The checks are good. They hold only when the agent running the release remembers to run them, and every one of
them runs on the owner's PC beside whatever else is working.** Both halves of that sentence are the plan.

### 2.1 The layout sweep

- A healthy whole-product run on staging is under an hour. Recorded: 16 min warm + 8 dark at 4 workers
  (2026-10-13, 268 screens, `.claude/commands/release.md` §1d-5); 35–50 min warm and 18–24 dark at 2 workers
  (`.probe/release-2026-10-19`, `-10-20`, `-10-27`).
- The server is remote on staging. What runs out of memory is the PC: `scripts/memory-guard.mjs` reads the PC's
  free memory (floor 1,536 MB), and the browsers share it with other sessions' type-checks and dev servers.
- The hours come from fragility:
  - **An abort discards every finished screen.** `scripts/check-layout-invariants.mjs` exits on a memory trip
    (lines 1637–1640) before the dump is written (line 1646). There is no journal and no resume.
  - **A dead screen is waited on.** Navigation and the ready selector each get 150 s (lines 1479–1480), a budget
    sized for a dev server that compiles on first visit. On 2026-11-14, 35 `pubt-*` screens did not render; the
    run went 2 h 18 min (`.probe/release-2026-11-14/warm.log`) and wrote no result.
  - **Broken setups are found mid-run**: stale saved sign-ins, the free coach's test team (12 screens blocked).
  - **The job grew.** 268 screens on 2026-10-13; 361 screens, 1,479 warm pairs and 722 dark pairs counted by a
    helper on 2026-11-15 (re-count with `--list` before relying on these).
- Skipped on the 2026-10-30 and 2026-11-05 promotes (TODO.md, both "OWED" lines); the 2026-11-14 run never finished.
- Dark mode has no accepted list, so its findings are judged by hand each release. The warm accepted list holds
  2,593 entries, 1,924 without a reason (helper count).
- `--changed` reads `git diff --name-only HEAD` (line 336): the uncommitted tree only. It cannot answer "what
  changed since the last release", and a shared file widens it to nearly every screen. It is not a release gate.

### 2.2 Security

| # | Finding | Anchor |
|---|---|---|
| S1 | Pushing to `master` and applying a migration to production are pre-approved for agents. "Wait for the owner to type push" is an instruction, not a lock. | `.claude/settings.json` 238–239 and 47–59; `.claude/settings.local.json` 170–174 |
| S2 | The access-boundary tests are not in a release. 46 browser scenarios (`tests/uat/scenarios`) run by hand; `npm test` is never run by the release. The 2026-11-05 promote shipped with 7 known failing unit tests, 2026-10-27 with 6. | release-history record; `release.md` has no `npm test` |
| S3 | No dependency audit and no secret scan anywhere (hook, build, health, release). | helper census 2026-11-15 |
| S4 | Nothing asserts that every table keeps its access policies. Snapshots record row-level security on/off only. | `scripts/refresh-db-snapshots.mjs` |
| S5 | One access token reaches the dev and prod databases; prod-writing scripts are guarded by a flag, never a prompt. | `scripts/apply-migration-api.mjs` |

### 2.3 Stability

| # | Finding | Anchor |
|---|---|---|
| T1 | **No type check on the promote route.** The build's own type check is off on the promise that the release runs one; `/release promote` skips it. | `next.config.ts` 28–35; `release.md` 423 |
| T2 | Two routes to production with different checks. Promote, as written, runs one check (`check:migrations`). | `release.md` 375–423 |
| T3 | No backup step before a production database change, no way back from one, and the code rollback instruction reverts one commit of a many-commit release. | `release.md` 541–559 |
| T4 | Nothing checks production after a deploy: no smoke test, no outside uptime monitor; error alerts live in the database they report on. | helper census |
| T5 | The demo re-seed writes to the production database during the build, before the new code is live, and never fails the build. It failed silently on 2026-10-27. **Moot: the public demos are retired and the step is removed (`c5dc00592`, 2026-11-26); the live build carried it until the 2026-11-27 release (job 296) shipped the retirement.** | `amplify.yml` 126 |
| T6 | The release tag goes on the local HEAD, before the build has succeeded. | `release.md` 317–322, 419 |
| T7 | A migration that must be applied after the deploy has no status of its own, so the gate is passed by override. | `release.md` 154–157 |

### 2.4 Efficiency

- Everything runs on one shared PC. That is the cause of the sweep aborts and of gates turning red when another
  session changes the dev database mid-release.
- The sweep's fragility (§2.1) and the hand-judged dark findings.

### 2.5 What the Stage 1A runs found (2026-11-15)

- **The 35 dead `pubt-*` screens of 2026-11-14 were the clock, not the pages.** Their fixtures (the Stage 3 and Stage 4
  public tournament scripts) were dated 3–7 November. A game is live only from its start to 2 hours after it
  (`lib/game-status.ts` `isGameLive`), a bracket is "upcoming" only while its next game is ahead
  (`lib/public-playoffs.ts`), and the page's clock cannot be pinned (server and browser `new Date()`). The product was
  right. Fixed at the root: `scripts/refresh-layout-public-fixtures.mjs` re-dates both sets, and the sweep's first
  minute reads each needed state from the server-rendered page (`FIXTURE_CHECKS` in `scripts/layout-screens.mjs`).
- **The free coach's 12 screens were blocked by a portal that had already ended.** The support-console walks
  (§414–§416, walked 2026-10-30) linked the free team to a staff-given Premium portal; its free time ended 2026-10-30,
  so the product treated the team as free again, but the sweep's resolver refuses any linked team.
  `scripts/seed-free-coach-fixture.mjs` now clears a link to an ENDED portal (only the team's link; the portal and its
  history are kept) and stops if the portal is still running. Run 2026-11-15; resolver passes.
- **The legal pages 404 on staging by design** (dark until GST/HST Stage 6 step 6.7; dev shows them with
  `LEGAL_PAGES_PREVIEW`). Marked `onlyWhereServed`: taken out of a staging run by name and listed on every run.
- ⚠ **PRODUCT FINDING for the owner — the coach Overview re-requests two pages about three times a second for as long
  as it is open.** Measured on staging 2026-11-15 (`.probe/stage1a/idle-probe.mjs`): the Overview's "Take attendance"
  door (`/schedule?event=…&tab=attendance`, `app/[orgSlug]/coaches/teams/[teamId]/page.tsx` ~1829) and its money-report
  door (`/accounting?section=budget-vs-actual`) are link-prefetched every ~300 ms without end. Each answer is a 200,
  ~4 KB, `cache-control: no-store`; the other door prefetches (Announcements, Tryouts, Staff), which carry no query,
  are fetched once. Cost: a coach's phone data and battery while the Overview is open, and a server render (with its
  database reads) for every request from every open Overview. It also means those pages never go network-idle, so they
  wait out the sweep's 30 s network-idle cap: in the 2026-11-15 slices about half the coach pairs (the Overview and team
  hub, Roster, the practice plan, the money report, an event's attendance) took ~31 s each, against a median of 1–5 s
  for every other kind of screen — the largest single share of the sweep's time. Which other coach pages carry a looping
  door was not traced. Not fixed here (Stage 1A changes no product code); the sweep's waits are left as they
  are, because they decide what is measured.
  - **FIXED — committed `a5c429130` 2026-11-15** (`COACH_PREFETCH_LOOP_FIX_PROMPT.md`; owner go for `next.config.ts` the
    same day). **Cause:** Next 16.3's *optimistic routing* (on by default, still experimental) predicts a link's route
    tree from a sibling it already knows. The coaches layout's `@stripFacts` slot (navigation Phase 4, `dcddf7c80`
    2026-11-11) matches every team page with a catch-all `[...rest]`, the documented way to blank a slot. For an
    address with a query whose plain twin is known (or the reverse), the prediction leaves the catch-all's param
    unresolved (`reifyRouteTree`, a "should never happen" TODO still present in 16.4.6), and the link re-prefetches
    every ~300 ms. **Since:** staging 2026-11-11; **production since the 2026-11-15 promote** (the public coach demo
    looped each door ~7×/s; the 11-05 promote predates the slot). **Reach:** coach team pages only (~100 links: money and
    insights tabs, a player's tabs, back-to-event links, the doors); the strip is the app's only parallel slot. Proved
    by controls: admin pages with a query on the same Next fetch once; blocking the plain twin's prefetch stops it;
    `next dev` never prefetches on sight, so it cannot show it either way. **Fix:** `experimental.optimisticRouting:
    false` (the pre-16.3 behaviour: a route's first prefetch asks the server for its tree), with a guard
    (`tests/unit/prefetch-loop-guard.test.ts`) that keeps it off while any slot has a catch-all. **After, on a local
    production build:** Overview, Roster, practice plan, money report and an event's attendance each prefetch every
    address once, nothing in flight after 12 s; taps through the query doors land soft with the strip's facts;
    `check:layout` slice @361 p95 **3.8 s** (staging before: 33.6 s), the same 13 findings as sets. A coach notices
    nothing on screen. The next whole-product sweep's cost line is the measure on the release.

### 2.6 The fix pass on the accepted findings (2026-11-25, not Stage 1B)

Source: the 23 Nov staging dump against `scripts/.layout-baseline.json`: **310 new** (the 22 Nov release record said
301). By area: staff console 210, club and house league admin 52, tournament admin 32, public demo 14, coaches 2. The
two sideways spills were the CLUB admin's rep-team season history, not the coaches portal's. None was a coaches portal
dialog-footer button.

**Owner rulings (2026-11-25):** admin and staff-console controls are 44px at ≤768, replacing the 38px touch value
(A-08 / K-18 retired); console table names are 44px tall at 641–768; the bracket editor opens full size on a phone and
scrolls sideways; links inside sentences stay; the demo tour bar is drawn first
(`DEMO_TOUR_BAR_44_MOCKUPS.html`, not ruled).

**Built and committed 2026-11-25:** the control-height token (the coaches portal keeps 38 by an explicit
exception, since the admin also wears its theme marker); the console's own controls and strip; the help callout; the
borrowed toolbar menu in the admin; small admin links; registration and friend-request tick boxes (a 44px tap area
around the same box); the history tabs scroll; the bracket editor (full size, a sideways-scrolling frame, 260px
rounds, natural-height cards, and back to full size when a tablet turns upright).

**Measured on dev** (63 screens at 361 / 768 / 1440, before and after): 292 new findings before, 238 fixed; element
sizes at 769 and 1440 unchanged (data-driven rows aside); no toolbar gained a line from the taller controls. Still
showing, all expected: 26 tick boxes (the sweep measures the box; its label or tap area is 44), 14 demo tour bar, 15
links inside sentences (one of them, "See why" on a club schedule, shipped after the 23 Nov run).

**Demo tour bar: option B ruled and built on 2026-11-25.** Same look, a 44px tap area at ≤768 in both coats; on a
tablet a tour longer than four steps narrows its circles (44px tall) and drops the "Guided tour" words. The sweep's
`pubt-overview` reads 0 findings at 361 / 768 / 1440 on dev.

**Accepted list, ruled 2026-11-25:** at the release's full staging run, remove the entries that no longer happen and
accept, with a written reason, the tick boxes whose tap area or label is 44px and the links inside sentences. The demo
bar is not accepted (it is fixed). `--init` records everything a run finds, so the owner sees the full new list before
anything is recorded. Making the sweep measure a tick box's real tap area is a change to a check: not ruled.

**The accepted list was not touched.** It still holds old 38px admin entries (97 by its own wording) that this change
should stop producing; clearing them is `--prune`, on the owner's word only.

**Wrong or awkward in the sweep (reported, not changed):** `UAT_BASE_URL=http://localhost:3000` in `.env.local` makes
it treat the dev server as a production build (four pages at once, 30 s budgets), so a dev run needs `--workers=1` and
`LAYOUT_BUDGET_S=150`; findings are keyed by control wording and by data names, so console rows rotate in and out and a
wording change re-raises an accepted entry; a tick box is reported even when its label or tap area meets the floor; the
`admin-sponsorships-form` ready marker is stale.

### 2.7 Why a release takes all day (measured 2026-12-09)

> "why is our release process taking so long now? sometimes all day or bleeding into a second day" — owner, 2026-12-09

**The machine steps are not the cause.** Measured: the gate 7–11 min (12-09 419 s, 12-01 9 min 14 s, 12-02 11 min 07 s);
a staging build ~8 min (job 452, 12-09 19:34 → 19:42); a whole-product sweep 23–33 min (Run cost lines in
`.probe/release-2026-11-2*/`, `.probe/release-2026-12-0*/`: 24:17, 27:43, 23:21, 25:54). Sources: tag times, Amplify jobs,
`.probe` file times, and the release sessions' own timestamps (idle time before each message, split by whether a sweep/build
or the owner ended it). Transcripts before ~11-10 are gone, so October wall-clock is not measurable.

| Release | Commits | Prod migrations | Span | Waiting on the owner | Sweep/build waits |
|---|---|---|---|---|---|
| 11-15 | 431 | ~70 | two days (11-14 13:43 → 11-15 16:51) | one 9 h gap | sweep ran 2 h 18 min, wrote nothing, skipped |
| 11-22 | 283 | ~35 | 2.9 h | 1.3 h | — |
| 11-27 | 148 | ~25 | 3.9 h | 1.5 h | 1.1 h |
| 12-01 | 166 | 28 | 5.1 h + failed prod build | 3.6 h | 0.7 h |
| 12-06 | 141 | 21 | ~5 h, ended 00:10 | ~2.0 h | 1.6 h (two full sweeps) |
| 12-09 | 121 | 20 | 7.5 h and still open at 22:07 | 3.9 h | 1.7 h (two full sweeps) |

Commits per release by month: Jul ~20, Aug ~39, Sep ~47, Oct ~115, Nov ~177, Dec ~100–140. Production migrations per
release: 1–5 in mid-October, 20–70 since 10-27. Days between releases: Jul 1.5, Oct 2.3, Nov 4.0.

**The three causes, largest first:**
1. **The release parks at each owner decision.** Accept/fix sweep findings, release-note wording, legal-version wording,
   "apply the migrations", "push": four or five separate stops, each answered whenever the owner is next free. 2–4 h of
   idle per release, ~14 h across the last six (measured idle; the reason for each gap is not known).
2. **Release day is fix day.** The sweep finds real problems almost every time (nine tap-floor regressions 12-06; more
   12-09). A finding costs fix → commit → staging rebuild → a full re-sweep (the gate requires the sweep's build id to
   equal the build staging serves, §5.2 review point 3) → the gate again: about an hour a loop, two loops on 12-06 and
   12-09. Gate fixes, legal-version renames, records and snapshot refreshes land in the release window too (12-06: 14 of
   31 commits in the window were prep or fix commits).
3. **Batches got large.** The bigger the batch, the more the release-day checks find and the more migrations to apply and
   read back. Build failures (12-01 job 297 schema parity, 12-02 the size cap, 11-22 job 400) each add 30–60 min.

What this is not: the gate's speed, and the sweep's speed. Making either faster saves minutes; the hours are in 1 and 2.
Stages 4–6 (§6.3–6.5) answer them. Stage 2 (the cloud runner, its own project) is the full answer to 2; Stage 5 is the
cheap version that needs no new machinery.

## 3. The shape of the fix

1. **Make the checks code, not prose.** One command runs the gate for both routes and prints one table. A waiver
   is typed with a reason and shows in the release summary. Nothing is skipped silently.
2. **Make the sweep finish.** Keep what it measures; change how it fails: first-minute checks, short budgets on
   a production build, progress kept, low memory pauses before it quits.
3. **Take the heavy checks off the PC.** A cloud runner checks every staging build. The release reads the result
   for that exact commit.
4. **Add the net under the release.** A way back for the database, a look at production after the deploy.

Not chosen: sweeping only the changed screens as the release gate. The map from a file to its screens is
hand-kept and widens to the whole product whenever a shared file changes, which is most releases.

## 4. Stage ladder

Ordered by dependency and rework risk. 1A before 2, because the cloud runner runs the same tool. 1B before 2,
because the runner calls the same gate steps. 3 is independent of 2.

| Stage | Covers | Shared automation touched | State |
|---|---|---|---|
| **1A · The sweep finishes** | §5.1 | none | items 1–10 BUILT 2026-11-15; COMMITTED 2026-11-18 on the owner's approval ("Yes, commit it (Recommended)", in conversation, after the 15 unit tests passed and every script loaded); slice acceptance tests passed (§5.1 "Measured"); the whole-product sweep now runs in every release (`/release` §1d-5), so nothing is owed |
| **1B · One gate, both routes** | §5.2 | `.claude/settings.json` (A1), `.githooks/pre-commit` (A5) | gate committed `f78f53a79` 2026-12-01; A1 push lock committed `e47c4353e` 2026-12-01; A5 commit-time secret scan committed `bae299d13` 2026-12-01; used in every release since. **CLOSED by the owner's word 2026-12-17** ("yes to all three") |
| **2 · The checks leave the PC** | §6.1 | none expected; new workflow files | needs A2. **Owner ruling 2026-12-02 (his words: "stage 2 should not hold the canadian launch"): Stage 2 does not hold the Canadian launch.** It moved to its own board project, "Release checks on GitHub", under Ongoing quality only; Release safety (1A, 1B, the gate green, Stage 3) stays under the launch goal |
| **3 · The safety net** | §6.2 | `check-manual-prod-migrations.mjs`, `refresh-db-snapshots.mjs`, `check-schema-parity.mjs`, `stack-health.mjs`, the release gate, `check-agent-automation.mjs`; new `check-access-rules.mjs`, `release-restore-point.mjs`, `check-live-site.mjs` (owner yes to all four groups in the session, 2026-12-16) | BUILT 2026-12-16 in four commits, one per yes (§6.2 "Built"). Review fixes 2026-12-17 in six commits (§6.2). The live-check test account exists; the live check, signed-in read included, passed on production 2026-12-17. First real release to use it: 2026-12-21 (job 306), restore point taken, the after-deploy step (658) applied, live check green with the signed-in read. The outside monitor is set up at the first paying club (owner ruling 2026-12-17, A10) |
| **4 · Smaller releases** | §6.3 | none (a release-agent habit) | A7 RULED 2026-12-16; written into the release instructions and the brief method the same day |
| **5 · Release day starts clean** | §6.4 | none if run by a session; a scheduled run would be shared automation and needs its own yes | A8 RULED 2026-12-16; written in as `/release prepare` |
| **7 · One key per database** | §6.6 | every script that reads the access token (18), `.claude/settings.json` (the prod ask), the daily health check, the hosted status page's token | BUILT 2026-12-17 in three commits (owner "build it now", A12). The changeover fallback stays on until the owner's new keys exist. Owed: the owner's keys (§6.6 "Your steps"), then the fallback goes off and `npm run check:keys` passes. Answers S5, which no stage held |
| **6 · Your answers in one sitting** | §6.5 | none (`.claude/commands/release.md` only; the A1 push lock stays) | A9 RULED 2026-12-16; written in as the release sheet |

Stages 4–6 are independent of 2 and 3 and cost no machinery. Order among them: 5 before 6, because a sheet asked at the
start cannot hold sweep findings that are only found mid-release. 4 can start at any release.

## 5. Stage 1

### 5.1 Stage 1A — the sweep finishes

Files: `scripts/check-layout-invariants.mjs`, `scripts/memory-guard.mjs`, `scripts/layout-screens.mjs` (fixtures
only), `.claude/commands/release.md` §1d-5, new unit tests. None is a watched path.

**What it measures does not change.** Every item below changes how a run starts, fails, and reports.

1. **Fail in the first minute.** Before the first unit: the target answers 200 (a sweep once started the second
   the build reported SUCCEED and died with "No server reachable"); every session in the run is signed in (the
   role-summary pre-check exists; keep it); every fixture the selected screens need resolves; one canary screen
   per session loads inside a short budget. All failures print together with their repair line.
2. **Budgets fit the target.** When `UAT_BASE_URL` is set the target is a production build and nothing compiles
   on first visit: navigation and ready-selector budgets drop from 150 s to a measured figure (start at 30 s;
   set it from the healthy p95 the timing line reports, about three times it, never under 20 s). The dev server
   keeps 150 s. Leave the network-idle and no-loading waits alone until the timing data says otherwise: they
   decide what is measured.
3. **A dead screen costs seconds, once.** A screen that does not render is queued and retried once, in a fresh
   context, after every unit has finished. Three failures in a row inside one unit trigger a re-check of that
   session's sign-in and the target; if the session is dead the rest of the unit is recorded unmeasured under
   one cause line.
4. **Progress is kept.** Each finished pair appends to a journal under `.probe/layout-run/`, keyed by commit,
   target host, theme, sidebar mode and a hash of the screen list. `--resume` skips journalled pairs; the dump
   and the NEW comparison read journal plus this run. A journal from another commit, host or list is refused.
   **Unchanged:** an abort still exits non-zero, and `--init` / `--prune` still refuse anything but a complete set.
5. **Low memory pauses before it quits.** On a trip: stop handing out pairs, wait (default 10 min, polling), and
   continue at one worker once free memory is back above the floor plus a margin. Abort as today when the wait
   runs out; the journal makes the re-run cheap. Add this beside `check()`; do not change `check()` for the
   other callers. The repair text stops telling a staging run to restart the dev server.
6. **One page does not live for 124 navigations.** Recycle the page every 25 screens in a unit. Prove on a slice
   that the findings are identical.
7. **The run reports its own cost.** The dump and the last line carry wall-clock, per-pair p50/p95, the ten
   slowest pairs, retries, workers and the memory low-water mark, so the release record holds real numbers.
8. **The setups that block it today, fixed at the root.** The free coach's test team (12 screens; detail in the
   two "OWED" lines in TODO.md). The 35 `pubt-*` screens that did not render on staging on 2026-11-14: find out
   whether that is a fixture, an address, or a real defect on the public tournament pages. A real defect is a
   product finding for the owner, not something to route around.
9. **Dark gets an accepted list — only on A3.** `--theme=dark --init` writes its own baseline file, on the
   owner's word only.
10. **The release instructions say the new commands.** §1d-5: `--resume`, what an abort now means, the new
    timings. The numbers' single home stays the tool's header.

**Acceptance, measured on staging:**

- Warm and dark complete for the whole product from the PC; wall-clock recorded. Target: 45 min combined. If it
  misses, report the timing table and the cause; do not tune silently.
- Kill test: stop a run midway, `--resume` finishes it, and on a 40-screen slice the resumed dump equals a
  straight-through dump as a set.
- Dead-screen test: a slice with an unreachable screen family fails fast (35 dead screens under 5 min in total).
- First-minute test: a stale session file stops the run inside 60 s and names the session.
- Same findings: a slice run with the tool at HEAD and with the changed tool produces identical finding keys.
- Unit tests cover the journal key, resume selection and the pause decision (pure functions).
- The acceptance run is the sweep owed since 2026-10-30. Clean, or every NEW finding ruled by the owner, closes
  both "OWED" lines in TODO.md with the run's date and the commit it measured.

**Measured 2026-11-15 (staging; the figures' single home is the header of `scripts/check-layout-invariants.mjs`,
"MEASURED"):** same findings ✅ (75 pairs), kill test ✅ (165 pairs, 70 + 95 resumed), dead screens ✅ (35 pairs in
3 min 19 s), first minute ✅ (3 s), unit tests ✅ (15). The whole-product run was STOPPED by the owner at 734 of 1,469
pairs: ~3/4 of the coach pairs took ~31 s each because of the coach Overview's prefetch loop (§2.5), so the 45-minute
target cannot be judged until that fix is on staging. Expected after it: about 20 min warm with dark in place.

**Owner rulings made during the build (2026-11-15):**
- **390 is on demand, not default.** 785 baseline entries ever recorded at 390, every one also at 361; the half-product
  run found the same 105 at both. A release sweep measures 361, 768, 1440 (+320 on marketing). `--width=390` still
  sweeps every screen there, and its baseline entries are kept.
- **Dark is read in place (`--with-dark`)**, on the warm run's own page at 361 + 1440, by flipping the theme attribute
  by the product's own rule. Proven identical to a real `--theme=dark` run: 38 pairs, 67 dark finding keys each. A real
  dark run still writes dark's accepted list (A3).
- Also built on the run's evidence: the journal is keyed by the TARGET's build id on staging (another session's commit
  no longer blocks a resume), a paused run returns to full speed after 2 minutes of healthy memory, and the legal pages
  (dark on staging by design) are taken out of a staging run by name (`onlyWhereServed`).

**Standing rules for the session:** never the whole product on the dev server; no type-check while a sweep
runs; never `--init` or a baseline edit to make a finding pass; never seed mid-sweep; `auth-setup` signs every
other session out, so ask the owner first.

### 5.2 Stage 1B — one gate, both routes

Files: new `scripts/release-gate.mjs` and its `package.json` script, `.claude/commands/release.md`,
`RELEASE_CONFIG.md`, a new secret-scan script, unit tests, and whatever the failing tests need. Watched paths
only on A1 and A5, each in its own commit.

1. **Measure first.** On the tree as it stands: `npm test`, `npx tsc --noEmit --skipLibCheck`,
   `pnpm audit --prod`. Record the counts here. Separate failures caused by another session's uncommitted files.
2. **A green unit suite.** Each failing test fixed at the root: decide from the code whether the test or the
   product is wrong. A test that cannot be fixed in the session is an owner question, never a silent skip.
   Known: tests that match `\n` fail on a fresh checkout with CRLF line endings (release history, 11 tests).
3. **`npm run release:gate`.** Serial, one table, non-zero on any hard failure, result written to
   `.probe/release-<date>/gate.json`:
   1. what is being promoted (`origin/master..origin/dev`), and local HEAD against `origin/dev`
   2. the staging build of that exact commit succeeded ("cannot verify" is a failure, as in the migration check)
   3. type check
   4. unit tests
   5. document check (`check:pdf`)
   6. database: `check:migrations`, then the manual-steps check with `--promote` (both called unchanged)
   7. dependency audit: high and critical fail; an accepted advisory lives in a small file with a reason, a date
      and the owner's word
   8. secret scan over the lines the promote adds: service keys, live payment keys, webhook secrets, cloud
      access keys, access tokens, private-key headers
   9. the layout sweep's result for this commit: complete and nothing NEW passes; missing, partial or another
      commit's reads "sweep owed"
   - `--skip=<step> --reason="…"` records a waiver in the table. A waiver is always visible in the summary.
   - The type check takes several GB; the gate never runs while a sweep is running.
4. **The release instructions.** Both routes call the gate; the "promote skips the type check" note goes; one
   checklist both routes point at; the summary shows the gate table and any waiver; the tag is put on
   `origin/master` after the build reports success; undo covers a many-commit release (back to the previous
   release tag, or redeploy the previous build); the "you're done" / "not finished" contradiction; the stale
   model name in the commit trailer; the two missing lines in `RELEASE_CONFIG.md`'s access policy; the dead
   pointer to `memory/feedback_branch_policy.md`.
5. **A guard so the hole cannot reopen.** A unit test: while `next.config.ts` skips the build's type check, the
   gate must contain the type-check step and both routes in `release.md` must call the gate.
6. **The secret scan joins `verify:changed`.** The audit does not (it needs the network).
7. **The push lock — only on A1.** `ask` rules for a push whose target is `master` and for a migration applied
   with `--prod`, in both shell forms; the historic one-off `--prod` allow lines go; `git push origin HEAD:dev`
   stays allowed. Own commit; the message says what behaviour changes. `.claude/settings.local.json` is
   machine-local and is edited in the same sitting.
8. **The secret scan at commit time — only on A5.** `.githooks/pre-commit`. Own commit.

**Measured 2026-12-01 (item 1; the shared tree and a clean detached copy of `HEAD` f73d22593, no branch made):**

| Check | Shared tree (other sessions' files in) | Clean `HEAD` |
|---|---|---|
| Unit tests | 20,864 run: 20,852 pass, **6 fail**, 6 skipped (280 s) | 4 of the 6 failing test files still fail (see below) |
| Type check | **errors in one file**, `lib/club-event-card-server.ts` (another session's uncommitted paid-events work); 201 s | **clean**, 122 s |
| Dependency audit (`pnpm audit --prod`) | 59 advisories: **5 critical, 22 high**, 22 moderate, 10 low (2 s) | same (reads the lockfile) |

- **The type check needs a bigger heap.** `npm run typecheck` has no memory setting; a cold run on a clean checkout runs out
  of memory at Node's default (about 4 GB) in 52 s. It passes with `NODE_OPTIONS=--max-old-space-size=8192`. The gate sets it.
- **The 6 skipped tests are skipped by design**: each is conditional on a switch (legal pages, Events held, chat paused).
- **Failures caused by another session's uncommitted files (not `HEAD`):** the Stripe-mode prefix test, the coach labels
  test, the team-move coverage test (migration 584, `club_event_refunds`), and a new dev script
  (`seed-milton-followup-extras.mjs`) that the schedule-parts guard rejects.
- **Failures at `HEAD`, fixed at the root in this stage:** the house-league money guard matched a field's *type*
  (`fee_entry_id: string | null` in `lib/online-payouts.ts`, a read) as a write: the test was wrong, now ignores a type.
  The schedule-parts guard rejected three reads in `scripts/seed-generate-walk.mjs`: a dev walk fixture, now carries the
  guard's required `parts-ok:` reason.
- **Failures at `HEAD` that belong to the paid-events session (committed migration 581, guard entries missing):** the
  `budget_items` reference list lacks `club_event_money_words.processing_item_id` (that session's uncommitted edit adds it),
  and the team move does not say what happens to `club_event_refunds`. Left to that session; the gate stays red until both
  are committed.
- **Audit (owner ruling needed, not a 1B fix):** all 5 critical and 2 of the high advisories are in `next` itself; the
  installed 16.3.0 is older than every fix (16.3.3, 16.3.6, 16.3.8, 16.4.1). Public pages use `next/og` image generation,
  so the `next/og` finding is reachable. The Windows-host finding does not apply (Amplify runs Linux). The other highs are in
  `brace-expansion` (10, via `exceljs`), `ws` (2), `sharp` (2), `nanoid`, `tmp`, `browserslist` and `source-map-js`.

**Acceptance:** the gate's step runner, waiver handling and secret patterns are unit-tested with fakes; one real
run of the gate is recorded with per-step durations; a planted type error, a planted fake key and a failing test
each turn it red (planted in the working tree and removed, never committed); `/release promote` read end to end
names every check `/release master` names.

**Built and proven 2026-12-01 (the 1B session; commit hashes are added to the ladder when committed):**

- **Files:** `scripts/release-gate.mjs`, `scripts/lib/release-gate-core.mjs` (every decision, pure and unit-tested),
  `scripts/check-secrets.mjs`, `scripts/release-audit-accepted.json` (empty: nothing accepted),
  `tests/unit/release-gate.test.ts` (44 tests), `package.json` (`release:gate`, `check:secrets`, and the secret scan inside
  `verify:changed`), `.claude/commands/release.md`, `RELEASE_CONFIG.md`, plus the two item 2 test fixes.
- **Where this differs from the plan as written (reasoned from what the measuring showed):**
  1. **The gate checks the commit, not the shared working tree.** It makes a clean detached copy of `origin/dev` (no branch)
     and runs the type check, unit tests, document check and both database checks there. Reason: on 2026-12-01 other
     sessions' unfinished files made the shared tree fail for work that is not in the release.
  2. **`--ref=<commit>`** aims the gate at another commit. It exists so the acceptance plants can be committed to a throwaway
     local commit (no branch, never pushed) and still be seen by a gate that reads commits.
  3. **Each step's full output is saved** beside the record (`gate-<step>.log`), so a red step can be read without re-running it.
  4. **The release note comes before the staging build and the sweep** in the checklist, because anything that adds a commit
     after the sweep makes the sweep and the build older than the commit being judged.
  5. **The tag moves to after the build succeeds**, on `origin/master`, in Phase 2b step 0 (it was at push time, on local HEAD).
- **One real run (promote route, `origin/dev` 78e40991f, 2026-12-01): RED in 9 min 14 s.** scope 23 s · staging-build 33 s ·
  typecheck 237 s · tests 248 s · pdf 7.5 s · migrations 1.5 s · manual-steps 0.1 s · audit 1.7 s · secrets 0.2 s · sweep 0 s.
  Red steps and why: **tests** (17 failing, the paid-events guards and others, §5.2 "Measured"); **migrations** (the dev database
  is ahead of production with another session's in-flight club news changes); **audit** (27 unaccepted high/critical advisories, A6);
  **sweep** (the 1 Dec sweep is older than the staging build job that followed it). Type check, document check, manual steps and
  the secret scan passed.
- **The three plants, each aimed at a throwaway commit with every other step waived (the waivers also show in the table):**
  a fake live Stripe key turned **secrets** red (3 s run); a type error turned **typecheck** red (128 s, "1 type error(s)");
  a failing test turned **tests** red (252 s; 18 failures, the run's 17 plus the plant). No plant was committed to any branch
  or pushed.
- **A5 proof:** with a fake key staged in a private temporary index, `.githooks/pre-commit` exited 1 naming the file and line
  (never the key); with a clean file staged it exited 0. The shared index was never touched.
- **Guard (item 5):** `tests/unit/release-gate.test.ts` fails while `next.config.ts` skips the build's type check unless the
  gate has a type-check step and both routes in `release.md` call `npm run release:gate`.
- **Re-run 2026-12-02 (promote route, `origin/dev` 06c8d153d, after the Next.js upgrade went live): RED in 11 min 7 s, 4 of 10 steps.**
  Passed: scope, staging build (job 432), type check (316 s), document check, audit (0 critical, 0 high; was 5 critical and 22 high), secret scan.
  Red: **tests** (21,056 of 21,063 pass; the one failure is the Stripe-mode guard, which flags `scripts/seed-event-refund-walk.mjs` for
  reading a key prefix itself); **migrations** and **manual-steps** (production is behind dev by 584, 585, 586, 587: applied before the
  release that carries them, 586 only in the promote that dates the new privacy and data terms); **sweep** (the 1 Dec result is older
  than staging build 432). Record: `.probe/release-2026-12-02/gate.json`.
- **Adversarial review before the commit (2026-12-01, high-risk tier): three defects found and fixed, each with a test that says why; no check was loosened.**
  1. **The audit step could read a failed audit as a clean one.** `pnpm audit --json` prints `{"error":…}` with no advisories list
     when it cannot reach the registry; the old reader took "no list" as "no advisories" and passed. An answer without an
     `advisories` object is now "cannot verify" (red).
  2. **The release secret scan looked at the net difference.** A key one commit adds and a later commit removes is not in the net
     diff, but it is in the history production receives. The release scan now reads every commit's own additions (a 300-commit
     smoke over real history: 27 MB, 4 s, 0 hits). New kinds: Supabase secret API keys (`sb_secret_…`); an AWS secret key ending
     in `/`, `+` or `=` no longer slips past a word boundary.
  3. **The sweep verdict trusted the clock.** A sweep takes 24 to 33 minutes and is stamped when it ENDS, so a run that began on
     the previous build, or one against a local build, passed a time test. The verdict now requires the sweep's recorded build id
     to equal the build staging serves now (read from its page, the same way the sweep reads it; unreadable = "sweep owed"), and
     requires the `--with-dark` result beside it from the same run (a missing dark result used to pass).
  Also: the clean-copy removal was attacked (a refusing junction, a stale copy, a dangling link) and could not reach
  `node_modules`; two gates started at once would share one temporary folder, and the second would remove the first's copy (not fixed; do not run two at once).
- **Standing consequences for the next releases:** the gate is red until (a) the paid-events session commits its two guard
  entries, (b) Next is upgraded (A6), (c) the dev database and production are level, and (d) a fresh sweep is taken after the
  final staging build. A waiver needs the owner's quoted word.

## 6. Later stages (shape only; each gets its own detail when it is next)

### 6.1 Stage 2 — the checks leave the PC

- A GitHub Actions workflow on each push to `dev`: type check, unit tests, audit and secret scan at once; then,
  when staging serves that commit, the access-boundary browser scenarios and the layout sweep in shards.
- The tool needs `--shard=i/n` (a stable split of its units) and a merge of the shard dumps.
- The result is a status on the commit. Gate step 9 reads it, and steps 3, 4, 7 and 8 can read theirs.
- Open design questions: how the workflow learns that staging serves the commit; a sign-in for the runner that
  does not sign the PC's saved sessions out; two sweeps reading the dev database at once (the tool re-anchors
  one probe game); the account's included runner minutes.
- Needs A2.

### 6.2 Stage 3 — the safety net

Kick-off prompt: `RELEASE_PROCESS_HARDENING_STAGE3_PROMPT.md`. No public status page (owner 2026-12-16).

- Before any production database change: a confirmed restore point, and a written way back per release. Needs A4.
- A status for "apply after the deploy" in the manual-steps list, so that class passes the gate without an override.
- After each deploy: a smoke check of the live site against a short list of pages and one signed-in read; an
  outside uptime monitor.
- ~~The demo re-seed moves to after the deploy is live, and a failed re-seed is reported, not swallowed.~~ Dropped 2026-11-26: the public demos are retired.
- A check that every table keeps its access policies (the snapshots learn the policies, not only on/off).

**Built 2026-12-16** (owner yes to each shared-automation group in the session; one commit per group):
- **Measured first:** both databases hold 373 tables, every one with access rules switched on, 300 rules on 91 tables,
  dev and production identical. **282 tables are switched on with no rule** (only the server reads them, the tightest
  setting). So "a table lost a policy" mostly breaks a screen; the leaks are a table switched off and a rule added or
  widened. **Owner ruling 2026-12-16 ("All three"):** the check fails on all three: rules off, any rule added / removed /
  changed without `--accept`, and dev ≠ production. 14 tables are readable without signing in (public tournament and
  public-site data: games, schedules, rules, announcements); they are on the accepted list as they stand.
- **After-deploy status** (`check-manual-prod-migrations.mjs`, `scripts/lib/manual-steps-core.mjs`): passes the promote
  that ships it (its file not yet on `origin/master`), listed under "apply after the deploy"; blocks once overdue, and
  when `origin/master` cannot be read. Proved on the real list both ways.
- **Access rules:** the snapshots record every rule (`schema-dump-policies-{dev,prod}.json`, drift items `policy:*` the
  parity check ratchets on); `check-access-rules.mjs` (in `verify:changed`; `--live=prod` is the gate's new
  `access-rules` step; `--accept` writes `scripts/.access-rules-accepted.json`); the daily stack health reads both
  databases (production held to the list as of `origin/master`). **Proved failing** on doctored snapshot copies: a lost
  rule, a table switched off, a widened rule; a rule missing from production failed the parity check.
- **Restore point and way back** (`npm run release:restore-point`, `scripts/lib/restore-point-core.mjs`): reads the
  host's backup list (times only), confirms the newest finished backup is under 26 h old, writes one way-back line per
  migration (a dropped, renamed or newly-required column is flagged: old code cannot run on it) and the code way back.
  The gate's new `restore-point` step needs that record for any release that adds migrations. Replayed on the 12-10 →
  12-16 release (31 migrations; function bodies are set aside, or 21 read as data changes) and found 599's SET NOT NULL
  in the 12-09 → 12-10 release.
- **Live-site check** (`npm run check:live-site`, Phase 2b): the newest master build SUCCEEDED for `origin/master`;
  nine public pages answer 200; one signed-in read as the live-check test account (owner ruling 2026-12-16: a new plain
  account on a plus-address of the admin inbox, in no club), signing out only its own session. Ran on production
  2026-12-16: deploy (job 305) and nine pages pass; the signed-in read waits on the account. Passed on staging with a
  fixture login; a wrong password fails it.
- **Review fixes 2026-12-17** (`/review`, owner yes to each, one commit per behaviour): the way-back classifier reads
  `DO` blocks and every destructive form (24 of 655 migrations now "tighten", 48 in all that a code undo cannot reverse);
  an empty database answer is "cannot verify" in the access-rules check; the daily health check reads a release in
  progress as amber; an `after-deploy` step is judged by the newest release tag (never `origin/master`) and refused for
  an access-rule change; the gate takes only this release's restore-point record; the live check gives a slow page a
  second look and keeps its secrets from child programs; the morning brief counts `after-deploy` and `unverified`
  steps. Owner ruling the same day: the 781 layout-baseline entries at the retired 390 width were dropped.
- **The test account exists (2026-12-17)**, made through Get started → Join a team, in no club; the live check passed on
  production that day, signed-in read included.
- **"Done when", met 2026-12-21 (job 306):** a real release ran the restore point, its `after-deploy` step (658) and the
  live check. The outside monitor (the owner asked on 2026-12-16 what it buys; answered: between-release outages, low
  value before the first paying club). **RULED 2026-12-17 (A10): set it up when the first paying club signs up**, carried on
  the board's "First club, watched" line.

### 6.3 Stage 4 — smaller releases (A7 RULED 2026-12-16)

Answers §2.7 cause 3. No build: a habit of the release agent and the owner.
- **The ruling (2026-12-16): size only, no time trigger.** A release is recommended at **100 commits or 15 new
  migrations**, whichever first. The owner, on the proposed 3 days: "what if I have a quiet week? why even have the
  3 day part of it if our goal is just to have releases of certain sizes, frequency at that point is irrelevent." The
  proposal (~40 commits, ~8 migrations, 3 days) was also too small for the pace: 12-10 → 12-16 ran about 33 commits and
  5 migrations a day.
- **The nudge:** when a session runs `/release` or the morning brief is refreshed, it gives both numbers and recommends
  a release at the threshold. Nothing releases by itself. Work not ready stays dark behind its existing switch (paid
  events already work this way) instead of holding the batch.
- **Cost:** more releases, each with a fixed overhead (the gate, one sweep, a promote, records): ~1 h of machine time
  each when nothing is found. The trade is several short releases for one long one.
- **Done when:** three releases in a row carry no more than about 100 commits and 15 migrations each and finish within
  a sitting.

### 6.4 Stage 5 — release day starts clean (A8 RULED 2026-12-16, as written)

Answers §2.7 cause 2 without waiting for Stage 2's cloud runner.
- **A pre-release pass, the day before (or the morning of) a release:** a session runs the whole-product sweep and the
  gate against the current staging build, on the PC, and the findings are fixed as ordinary work with ordinary
  commits. Release-day records that can be done early (release-note draft, legal-version dating, the migrations list
  with its read-back plan, snapshot refresh) are drafted in the same pass.
- **Release day then runs one sweep** on the final build, which should find nothing new. The full re-sweep after any
  commit stays as it is (§5.2 review point 3 is a real defect it closed); the point is to make that one run clean.
- **Not proposed:** a scheduled or nightly sweep. Anything that runs by itself is shared automation under the agency
  rules and needs the owner's own ask; Stage 2 is that answer, done properly, off the PC.
- **Guard:** the pass never runs beside another sweep or on a busy PC (the existing memory guard holds).
- **Done when:** a release's own sweep finds zero new findings, and no fix commits land in the release window.

### 6.5 Stage 6 — your answers in one sitting (A9 RULED 2026-12-16, as written)

Answers §2.7 cause 1. A change to the release agent's procedure only.
- **One release sheet, asked once at the start:** the agent gathers every decision before it begins: findings to fix or
  accept (from the Stage 5 pass), the release-note wording and whether it is announced, any legal-version wording, the
  numbered list of production migrations to apply, and "push when everything is green". The owner answers the sheet in
  one sitting; the agent then runs to the end.
- **What still stops:** the A1 push lock still asks at the push and at each production database change (one click each,
  by design; it is not loosened). Anything new found after the sheet (a red gate step, a failed build) stops and asks,
  with the rest of the sheet still standing.
- **What the yes covers:** exactly the items on the sheet, by number. Anything not on it needs a fresh answer; the agent
  does not stretch an earlier yes.
- **Done when:** a release runs with at most one owner sitting plus the push-lock clicks, and idle time waiting on the
  owner falls under 30 min.

### 6.6 Stage 7 — one key per database (A12 RULED 2026-12-17, "build it now"; BUILT the same day)

Answers S5, which no stage held. **Measured 2026-12-17** (census of the repo, the host's documentation read the same
day; the two load-bearing claims checked in the code):
- **One account-wide access token** in `.env.local` reaches both databases. 18 scripts read it; whether one touches
  production is its own `--prod` flag. 6 can WRITE production with it (`apply-migration-api`, two image-aspect
  backfills, `backfill-card-on-file`, `resave-org-images`, `set-team-plan-gating`); only `apply-migration-api --prod`
  asks first (`.claude/settings.json` 323–324). `db-query --prod` refuses anything whose FIRST WORD is not a read, so
  `with … delete` or a `select` calling a writing function gets through. 11 read production, five of them with no flag.
- **The production service-role key** sits in `.env.production.local`. It is not a token the host can scope: it
  bypasses every access rule, and 4 one-off repair scripts write production with it (`--apply`).
- **The hosted status page** carries its own token (`STATUS_SUPABASE_TOKEN`, `amplify.yml` 92) and only reads with
  it. If it is a full-access ("Legacy") token, anyone who reads the hosting settings holds both databases.
- **The host now scopes tokens** (generally available 2026-10-06, supabase.com/changelog/scoped-personal-access-tokens-ga):
  per project, read or read-write per permission (Database, Backups, API keys, Migrations, …), an expiry up to a year.
  Existing tokens keep working ("Legacy"). No paid plan is named. With Database read-only, SQL runs read-only on the
  host's side.

**Proposed shape:**
1. **A dev key**, scoped to the dev project, read-write: the everyday key in `.env.local`.
2. **A production read key**, scoped to production, read-only (Database, Backups, API keys, logs): what the release
   checks, the daily health check and the live check use. The host refuses a write, whatever the script does.
3. **A production write key**, scoped to production, Migrations and Database read-write, short expiry, kept OUT of
   `.env.local` (a password manager) and supplied only for the production database change of a release, under the A1
   ask. Every prod-writing script takes it explicitly.
4. **The status page's token** replaced by a read-only scoped one.
5. **The production service-role key** off the PC: in the password manager, supplied only for a reviewed repair.
- **What it does not do:** a read key still reads rows. The ruling that an assistant reads production only as counts
  and schema (owner 2026-11-18) stays a rule of behaviour; the checks keep their fixed queries.
- **Cost:** the owner creates 3–4 tokens in the host's dashboard (~15 min) and stores two in a password manager; the
  build changes which key each script loads (shared automation, each group its own commit); the release steps gain
  "supply the write key" at the production database change.
- **Done when:** the legacy token is deleted, a dev-key run against production is refused by the host, and a release
  applies its migrations with the write key.

**Built 2026-12-17** (three commits, each its own behaviour):
- **The key-picker** (`scripts/lib/supabase-keys.mjs`): dev key `SUPABASE_ACCESS_TOKEN` (.env.local), production read key
  `SUPABASE_PROD_READ_TOKEN` (.env.local), production write key `SUPABASE_PROD_WRITE_TOKEN` (`.env.prod-write.local`, only
  during a release). The environment wins over the files. **Changeover fallback ON** (`OLD_KEY_FALLBACK`): a missing
  production key uses the old account-wide key with a warning, so sessions sharing the tree keep working.
- **Writers:** the six production writers take the write key; the five that did not ask first now do
  (`.claude/settings.json` ask list).
- **Readers:** every production read (db-query, the drift, parity, snapshot and access-rules checks, the daily health
  check, the live check, the restore point, the mirrors, the families report) uses the read key.
- **The proof:** `npm run check:keys` asks the host: dev key refused on production; read key reads production, is refused
  a write (`create temporary table`) and is refused on dev; no write key left; fallback off. A unit guard fails when a
  script that can reach production stops using the key-picker. The release steps gain the write key (release.md §1d item
  2 and Phase 2b); NEW_MACHINE_SETUP.md no longer copies `.env.production.local`.

**Fixed after review, 2026-12-17** (owner "go ahead and fix 2, 3 and 5"):
- **Ask first** matches the script's name and the production flag however the command is typed (`./scripts/…`,
  `--env-file=…`, `--env prod`), and `apply-migration-api` refuses `PROD` in capitals.
- **The structure snapshot** reads value rules from `pg_constraint`: the old view listed them only to the table's owner,
  so a read-only key would have got none. Same 1,686 rows in the same order on dev.
- **The keys check** also proves the dev key works on dev, counts only a read-only or permission refusal as a refused
  write, fails a read key that can reveal a secret key, and probes each cross-database key with a query too.
- **Still open from that review:** the master-key file (your step 4) is a production write route with no write key and no
  ask; `resave-org-images --prod` needs API-key-secrets permission that the release write key is not given (owner call).

**Your steps** (the owner, in the host's dashboard, Account → Access Tokens; about 15 minutes):
1. **Dev key:** a new token scoped to the DEV project only, every permission read and write, expiry one year. Replace the
   value of `SUPABASE_ACCESS_TOKEN` in `.env.local` with it.
2. **Production read key:** a new token scoped to the PRODUCTION project only, every permission READ ONLY, and NOT "API
   key secrets", expiry one year. Add `SUPABASE_PROD_READ_TOKEN=<key>` to `.env.local`.
3. **Status page key:** a new token scoped to BOTH projects, every permission read only, no "API key secrets". Put it in the
   hosting settings (Amplify → the app → Environment variables → `STATUS_SUPABASE_TOKEN`); it takes effect at the next
   production build.
4. **The master-key file:** copy `.env.production.local` into the password manager, then delete the file.
5. Then the session switches the fallback off and runs `npm run check:keys`. When it passes, **delete the old "Legacy"
   token** in the dashboard.
6. At each release: the write key, as release.md §1d item 2 says (production only, Database and Migrations read-write,
   expiring tomorrow; deleted after).

## 7. Owner asks

Answered on the Wave 1 owner checklist, pasted back 2026-11-22. A1 and A5 change shared agent automation, so under the
agency rules the yes counts only when given in the session that builds them: the 1B session asks both again when it opens.

| Ask | Question | Recommendation | Rides on it |
|---|---|---|---|
| **A1** | Should a push to production and a production database change always stop and ask you, whatever a session has been told? | Yes. **RULED yes 2026-12-01, confirmed in the 1B session ("Yes, build it (Recommended)")**; own commit | Stage 1B item 7 |
| **A2** | May the test sign-ins and a dev-database key be stored with GitHub so a cloud runner can check staging? Nothing from production goes there. | Yes. **RULED yes, 2026-11-22** | Stage 2 |
| **A3** | Accept today's dark-mode findings once, as a list, so later releases show only what is new? | **RULED yes, 2026-11-15** (owner, in the Stage 1A session: "Yes (Recommended)"; the list is written from a complete whole-product dark run, after the count and top screens are shown) | Stage 1A item 9 |
| **A4** | Confirm in the Supabase account whether point-in-time recovery is on for production. | **RULED off, 2026-11-16, re-confirmed 2026-11-22**: off ("daily is enough before a first customer"); the 2026-11-18 rehearsal found it off and restored from a daily backup. Stage 3's safety net leans on the daily backups (7 days kept). | Stage 3 |
| **A5** | Also run the secret scan at every commit, not only at release? | Yes. **RULED yes 2026-12-01, confirmed in the 1B session ("Yes, build it (Recommended)")**; own commit | Stage 1B item 8 |
| **A6** | The dependency audit found 5 critical and 22 high advisories (§5.2 "Measured"), 5 critical in `next` itself. Upgrade, or accept one by one? | **RULED 2026-12-01 (owner, in the 1B session: "A"): upgrade Next as its own project, soon.** Nothing is accepted, so the gate's audit step stays red until it lands. | Stage 1B item 3.7; a new project, not part of 1B |
| **A7** | Release smaller and more often: a promote every 2–3 days, with the agent recommending one past a threshold? Which numbers (proposed ~40 commits, ~8 production migrations or 3 days)? | **RULED 2026-12-16: size only, no days: 100 commits or 15 new migrations, whichever first** (owner: "yes, and write them in now") | Stage 4 |
| **A8** | Run the whole-product sweep and gate on staging the day before a release, and fix its findings as ordinary work, so release day starts clean? | **RULED yes, 2026-12-16**, as written: run by a session, the day before or the morning of, not scheduled ("the other 2 i agree as written") | Stage 5 |
| **A9** | Answer every release decision on one sheet at the start, then let the release run to the end (the push lock still asks at the push and each production database change)? | **RULED yes, 2026-12-16** ("the other 2 i agree as written") | Stage 6 |
| **A10** | An outside uptime monitor (a free service that checks the site every few minutes and emails when it is down), now or later? It covers outages between releases; the after-deploy live check covers release day. | **RULED 2026-12-17: at the first paying club** ("at the first paying club"); carried on the board's First club line | Stage 3 |
| **A11** | Drop the layout findings accepted at the retired 390 width? | **RULED yes, 2026-12-17** ("drop the 390 findings"): 781 dropped, 641 of them stale | Stage 1A follow-up |
| **A12** | Split the one access key into a dev key, a production read key and a production write key kept off the PC; replace the status page's token; move the production service-role key off the PC? Build now, or as a later stage? | **RULED 2026-12-17: yes to all five, "build it now"** | Stage 7 (§6.6) |

## 8. Risks

- **A resumed run measures differently from a straight one.** The tool already holds "what a screen measures
  must not depend on the screen before it". The kill test and the same-findings test are the proof.
- **A shorter budget reports a slow screen as dead.** The budget is set from measured p95, and the end-of-run
  retry gets the full budget.
- **Greening the unit suite finds real product defects.** Those are findings for the owner; the stage reports
  them and does not widen into fixing the product.
- **The audit's first run lists many advisories.** High and critical in what ships are the gate; the rest is a
  report.
- **Other sessions share the tree and the PC.** Explicit pathspecs, a check of `git show --stat HEAD` after each
  commit, and no heavy check beside a sweep.

## 9. How we will know it worked

- The whole-product sweep runs on every promote, with its wall-clock in the release record.
- No promote reaches production without a type check and a green unit suite, on either route.
- A waived step appears in the release summary with its reason.
- After Stage 2: the release's own checking time is minutes, and none of it loads the PC.
- After Stages 4–6: a release finishes within one sitting (under ~2 h from start to promote), with its span and its
  idle-waiting time in the release record, measured the way §2.7 measured them.
