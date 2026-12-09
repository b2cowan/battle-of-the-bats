# Coach Awards and Goals — build prompt, Stage 1: a goal names the test that shows it

**The go:** the owner ruled all 18 asks of the awards and goals deep dive as recommended on 2026-12-06, made it a board
project, and asked for "the prompt to kick it off". That is the go to build **Stage 1 only**. **Plan of record:**
[COACH_AWARDS_GOALS_PLAN.md](COACH_AWARDS_GOALS_PLAN.md): read §3 (the rules that bound it), §6 Stage 1 and §7 (asks
G1–G3) before anything else. **PM brief:** [COACH_AWARDS_GOALS_PM_BRIEF.md](COACH_AWARDS_GOALS_PM_BRIEF.md).
**Drawing (binding):** https://claude.ai/artifact/MU8iDdiiXMFLxHeSUziXkw, saved copy
[COACH_AWARDS_GOALS_DEEP_DIVE.html](COACH_AWARDS_GOALS_DEEP_DIVE.html), the Stage 1 tab. It is ~840 KB with pictures:
have a helper read the Stage 1 tab's text, then open the drawings yourself for layout.

One session, in a fresh chat. Stages 2–5 are NOT in it. Stage 3 later adds a Player field and a First review field to
the same Add a goal window, so build "Shown by" so a second field under More does not need a rework.

## What every session here keeps to

- **The rulings are settled.** A ruling the code makes impossible is an owner question: stop, say what you found, with a
  recommendation. **Disagree out loud** and **argue from the code**: every file:line below is a lead read on 2026-12-06;
  open it before you build on it.
- **One shared working copy.** Other sessions commit on `dev` while you work. Stage explicit paths, check whose lines are
  in a shared file (the board JSON, the plan, the ledger, the dictionary) before staging, and ask the owner before any
  commit.
- **No production rows**, only counts and schema.
- **Words:** the development vocabulary guard (`tests/unit/development-vocabulary-guard.test.ts`, retired-word list
  ~line 68) covers every file you will touch. Say test / skill / result / attempt, never "measurable" or "reading" in
  copy. Dates through the existing formatters. No dotted joins in a new cell or list row. One lime per window.
- **Re-read this file before you publish or hand off.** Another session may have edited it.
- Product Manager UX summary **before** any code (AGENCY_RULES). The section below is its starting point.

## What the person sees and does differently

A head coach adding or editing a goal (player page › Skills & goals › Goals › Add goal or Edit wording) finds a new
optional field under **More**: **Shown by**, opening on "No test or skill" and listing the team's own tests and skills
(retired ones left out). Helper: "Optional. A test or skill you already record. Its results then sit with this goal."
A goal that names a test then shows a **Shown by** block when opened. It has four facts:
- the test and its aim ("Exit velocity off the tee / Higher is the aim")
- **Latest** ("79 km/h Nov 22")
- **Change** ("4 km/h higher since Sep 10"; left out with one result)
- **Recorded** ("2 results 6 attempts")

Under it is the link "Ava's progress on this test →". A goal that names a skill shows the skill's latest rating word
and its date. On a phone the facts become label/value rows. A goal with no link looks exactly as it does today, with
no prompt to add one.

**Review the goal:** a quiet block with a left rule above "How it's going" shows the same latest result. The review
saves the result it showed, so the goal's history reads "Reviewed · Working on it" with "Exit velocity off the tee:
79 km/h on Nov 22". The footnote ends "…is added to the goal's history with the result above." The review date stays
on this sheet.

**Insights › Development › Player progress:** when a working goal names the test being read, one line sits between
the answer and the chart: "Goal this test shows / Stay through the ball / Status Working on it / Ava's goals →".

**Who:** anyone who can open Skills & goals reads all of it. Only the head coach and staff allowed to edit development
(goals need the notes grant too) can set Shown by. No plan gate changes.

**Never:** percent, target line, "on track", projected date, "faster"/"better". A result never changes a goal's status.
No target number (G3).

## Code leads (read 2026-12-06; open each before relying on it)

**Data**
- Goals: `rep_player_development_goals` (DATA_DICTIONARY ~5034). There is no column for a linked test or skill yet.
  Gotcha 5: the goal's status is always its latest review's.
- Reviews: `rep_development_goal_reviews` (~5161). `evidence_measurable_ids` / `evidence_observation_ids` (~5196) are id
  lists, deliberately not foreign keys (gotcha 2, ~5167): a deleted reading shows "no longer on record". The review
  window sends only observation ids today (`components/coaches/ReviewGoalDialog.tsx:44,79`).
- Tests and skills share `rep_team_measurable_types` (~4671): `kind` test|skill, `aim`, `is_active` = retired. Types
  are never deleted.
- Test results: `rep_player_measurables` (~4892), one row per attempt. The headline is computed, never stored
  (`lib/measurable-series.ts`).
- **Skills have no numeric rating.** A skill result is a `rep_player_observations` row (~5117) with a `descriptor`
  word and/or a note. "Latest rating" = the latest descriptor and its date.
- Types: `lib/types.ts` ~2347 (test/skill type), ~2549 (result), ~2688 (review), ~2729 (goal). DB helpers in
  `lib/db.ts`: goals ~8398–8453, reviews ~9955–10073.

**⚠ The one design decision to settle with `/db` before the migration: how a review "saves the result it showed".**
- *Option 1, the existing id list:* fill `evidence_measurable_ids` with the result rows shown. No new column. But if a
  result is corrected or deleted, the history turns into "no longer on record", so the review loses its number.
- *Option 2, a stored copy (my lean):* add a snapshot on the review: test id, headline value, unit, date. This matches
  the ruled words "a review keeps the number it looked at" even after a result is corrected.
- For a skill, linking the observation through the existing `evidence_observation_ids` may be enough. Confirm with
  `/db`.

The goal's link itself is one new nullable column pointing at the test/skill type. A retired type still shows on a
goal that already names it; only the picker hides retired types.

**Screens**
- `components/coaches/GoalSheet.tsx`: Add a goal / Edit the goal. More ~87, success ~93, focus tag ~104, values type
  ~14.
- `components/coaches/PlayerDevelopmentSection.tsx`: the Goals/Results switch ~624–682, goal row ~698–727, the open
  goal body ~731–744 (the Shown by block goes about here), history ~747–757, `HistoryRow` ~1006, `saveGoal` ~278,
  review save ~345.
- `components/coaches/ReviewGoalDialog.tsx`: fields ~83–98, footnote ~114.
- `lib/development-goal-history.ts`: `goalTimeline` ~82 (history = reviews + observations; the saved result renders
  here).
- `app/[orgSlug]/coaches/teams/[teamId]/history/development/panel.tsx`: `ProgressReport` ~705, the test answer line
  ~894–899 (the render pattern to copy), `scopeLine` ~900. The skill view ~768–824 already links goals ("Evidence
  for" ~802–818) and is precedent for the progress line.

**Reuse, don't re-derive**
- `lib/development-report.ts`: `progressSeries` ~125 (latest + change), `statedChange` ~171 ("4 km/h higher since
  Sep 10", range wording included), `scopeLine` ~335.
- `lib/measurable-definition.ts:81`: `aimSentence`.
- `lib/measurable-format.ts:28`: `formatShortDate`.
- Already reused by `lib/player-season-recap.ts:195`.

**Routes** (folder `app/api/coaches/[orgSlug]/teams/[teamId]/roster/[playerId]/development/`)
- `goals/route.ts`: POST ~43.
- `goals/[goalId]/route.ts`: PATCH ~43.
- `goals/[goalId]/reviews/route.ts`: POST ~15. Evidence is checked with `assertEvidenceBelongsToPlayer`
  (`lib/development-player-route.ts:71`).
- The player route GET (~83) serves Player progress and the player tab.
- Input readers: `lib/development-input.ts` ~332, ~362, ~407; `lib/development-goal-input.ts:62`.
- **The linked test/skill must belong to this team.** Check it server-side the way evidence is checked.

**Permission**
- `lib/coach-capabilities.ts:672` `canWriteDevelopment`; `:680` `canWriteDevelopmentGoals` (grant AND notes).
- `lib/development-player-route.ts:23,40`.
- Tests: `tests/unit/development-grant.test.ts:80`, `tests/unit/development-trust.test.ts:147` (every write route
  applies the gate; extend it if you add a route).

**Tests to extend:** `tests/unit/development-record.test.ts` (input readers ~133–157, `goalTimeline` ~302–329). Add a
guard that the new goal surfaces never say "on track", "%", "faster" or "better": today only a comment at
`development/page.tsx:702` holds that on goal screens, and the ruling is `BUSINESS_DECISIONS.md` 2026-09-16 (G7).

## Same unit of work

- **Migration on dev only:** take the next free number (check `supabase/migrations/` and other sessions' work first).
  Then update `DATA_DICTIONARY.md` and refresh the snapshots (`npm run refresh:snapshots`), and add the migration to
  the production-steps list. It goes to production before the code.
- **Help:** `lib/help-content/coaches.tsx`: `premium-development-player` ~5482 (the goal rows ~5488),
  `-review` ~5464, `-progress` ~5536. Offer `/docs`, or update them in the same change.
- `npm run verify:changed`, then `npm run typecheck` (shared types and routes change).
- Offer `/review` before calling it done.
- Then a walk page (checkable, exact logins, Copy-summary button) and its §number in the Owner QA Ledger.
- **Board line `coach-awards-goals`:** phase Building, then Walk owed. Replace the text, never add to it.
- **Plan's Progress section:** what was built, and the commit once the owner says commit.
