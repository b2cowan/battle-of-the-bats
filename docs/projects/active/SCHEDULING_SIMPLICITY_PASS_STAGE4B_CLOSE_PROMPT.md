# Scheduling simplicity pass, stage 4 follow-up (plan §6b): the close

Paste into a fresh chat: **"Execute docs/projects/active/SCHEDULING_SIMPLICITY_PASS_STAGE4B_CLOSE_PROMPT.md."**

**What is already done (2026-12-11), so do not redo it:** §6b, "families are told only for real changes, and the coach chooses", is **built on dev, no migration**. The build prompt's four owed items are done in order: the /legal read before the words, the silent-path check, the build, and the walk fixtures. These are also done:
- /design read at 1440 and 390, with its two fixes applied;
- /docs: the help lines that promised a notice on every change are reworded;
- the built words went back to /legal, and they are clear;
- `check:layout --only=coach-schedule,coach-schedule-attendance,coach-schedule-add`, with no new findings;
- typecheck and focused lint, both clean;
- the unit tests: 3 fail, all in other sessions' files.

The walk is **§660**, published and opened ([artifact](https://claude.ai/artifact/UjFSjgAMhLQUpCaQ5YxE1q), repo copy [SCHEDULING_SIMPLICITY_PASS_STAGE4B_WALK.html](SCHEDULING_SIMPLICITY_PASS_STAGE4B_WALK.html)). The records are written: plan §5 row 4 and §6b, the board line, ledger §660, and the memory note. **Nothing is committed.**

**Read first:** [SCHEDULING_SIMPLICITY_PASS_STAGE4B_BUILD_PROMPT.md](SCHEDULING_SIMPLICITY_PASS_STAGE4B_BUILD_PROMPT.md), then plan §6b, then ledger §660. The build prompt's rules hold here unchanged:
- Argue from the code.
- No production rows, counts and schema only. No migration.
- Times only through `formatTime()`. No dotted joins in a cell or list row.
- The legal conditions: "N connected families are notified that …"; never "will", "delivered" or "everyone"; name no child, coach, reason or money.
- **Ask before any commit. No commit footer naming an assistant. Stage explicit paths only.**
- Leave `scripts/uat-fixture-context.mjs` alone; it is another session's file.

## What the change is (for orientation)

These files are this change, nothing else:
- **The shared rule:** `lib/coach-event-real-change.ts` (new), with `tests/unit/coach-event-real-change.test.ts` (new, 15 tests).
- **The tick:** `components/coaches/TellFamiliesTick.tsx` (new), styled by `.tell` and `.tellFoot` in `components/coaches/ClubSlot.module.css`.
- **The events route:** `app/api/coaches/[orgSlug]/teams/[teamId]/events/[eventId]/route.ts`. Both the single save and the series read the rule; `notifyFamilies: false` means silent, and an absent value means on.
- **The series save:** `lib/db.ts` `updateRepTeamEventSeries` now returns `{ before, written }`.
- **The words:** `lib/club-time-coach-words.ts` (`tellTick`, `NO_ONE`, `NO_FAMILY`, `editFoot`, `formFoot`, `ownCancelBody`).
- **Opponent change removed:** `lib/family-notify.ts` and `lib/club-time-event.ts`.
- **The windows:** `components/coaches/ScheduleEventSheet.tsx` (Cancel and Put it back) and `components/coaches/ScheduleEventForm.tsx` (the pencil).
- **Old test pins changed, with comments:** `tests/unit/club-time-event.test.ts`, `scheduling-stage4.test.ts` and `coach-schedule-sheet-guard.test.ts`.
- **Help:** `lib/help-content/coaches.tsx` and `org.tsx`.
- **Legal:** `docs/agents/legal/REP_FAMILIES_TOLD_ONLY_REAL_CHANGES_REVIEW.md` (new), plus its row in `LEGAL_INDEX.md`.
- **The walk fixture:** `scripts/seed-tell-families-walk-fixture.mjs` (new).

## The close, in this order

1. **`/simplify`** on the change above: a new shared rule and a new component. Watch three spots:
   - the form's `formChange` and the route's `realChange` call must stay ONE rule, with no second copy of "what counts";
   - the tick should not grow a variant;
   - `editFoot` and `formFoot` overlap.

   Fix in place, keep the tests green, and name every change.
2. **`/review`** on the cleaned-up version. A finding that needs code is fixed in place, small and named. Anything bigger, or anything that changes what a family is told, is an owner question. A changed sentence goes back to `/legal`.
3. **Re-run what the fixes touched:**
   - the unit tests for these files;
   - typecheck (`NODE_OPTIONS=--max-old-space-size=8192`; the default heap runs out);
   - focused lint;
   - `check:layout --only=coach-schedule,coach-schedule-attendance,coach-schedule-add` if a screen changed.

   If files were added or deleted, restart the dev server once, at hand-off (AGENTS.md).
4. **Ask the owner for the commit** (see "Staging" below). Commit only on his yes.
5. **When the owner reports walk §660:**
   - write the result into ledger §660;
   - rule the four calls as he answers them;
   - change his board line (replace the text: next step ≤200 characters, other notes ≤400; hand-formatted, never re-stringify the JSON);
   - update the memory note `project_scheduling_end_to_end_walk.md` and its MEMORY.md index line.

   For each call:
   - **Calls 1 to 3** (Add on the club's time still tells; "the club's time" means a kind change; a place change includes the field and address): "as built" needs no code.
   - **Call 4** (the family settings line reads as if every change sends a notice): a reword is a family-read sentence. Run `/legal` on the new words before they go in, then `/docs` if help mentions it.
   - **A failed box:** fix it, name it, and re-walk only that box.
6. **After the walk passes**, tear the fixture down: `node --env-file=.env.local scripts/seed-tell-families-walk-fixture.mjs teardown`, then `status` to confirm. It is dev only and guarded; never point it at production.
7. **Release note:** no migration. The code ships with the next ordinary promote. Deployment state goes in the release-history record, not here.

## Staging: whose lines are in the shared files (checked 2026-12-11; re-check with `git diff -U0` before staging)

Stage the new files whole. For the files below, stage **only this change's hunks** (`git diff -U0 <file>` → keep this change's hunks → `git apply --cached --unidiff-zero`). Then run `git show --stat HEAD` to confirm.

| File | This change | Not this change (leave unstaged) |
|---|---|---|
| `lib/db.ts` | the `updateRepTeamEventSeries` hunks (around line 6300) | the line-5 import, the `renameRepTeam` hunks and the coaching-assignment hunks (Club Website Session 6) |
| `docs/projects/archive/SCHEDULING_SIMPLICITY_PASS_PLAN.md` | all of it: row 4 and §6b (the drawing session's §6b text belongs to this same project) | none found |
| `docs/projects/active/OWNER_QA_LEDGER.md` | §660, and §657's "calls ruled by §6b" line | the §651 "PASSED 45 of 45" line and the blank-line churn around §654 (ask whose; commit them only if they are this project's and the owner agrees) |
| `docs/agents/strategy/OWNER_BRIEF_PROJECTS.json` | line 430 (the files list) and line 433 (next) of `scheduling-end-to-end` | line 186 (the release-fit youOwe) and line 417 (Club Website Session 6) |
| `docs/agents/legal/LEGAL_INDEX.md` | the one new row for this review | the "FROZEN 2026-12-10" line and the other added row |
| `docs/agents/ops/ARTIFACT_CLEANUP_QUEUE.md` | the two 2026-12-11 scheduling notes, and the removal of the three deleted entries | the other sessions' notes and the refill |

The commit message says what the coach now sees, in plain words: families are told only for real changes; a "Tell connected families" tick, on by default, on Cancel, Put it back and the pencil; no notice for a new opponent. It names the walk §660.

## Hand-off

- Write to the owner in product-owner voice.
- Every NEW artifact comes with the first 5 "Queue" entries of `docs/agents/ops/ARTIFACT_CLEANUP_QUEUE.md`, each with a delete or keep recommendation. Deletes happen only on his yes.
- Offer `/docs` only if the review changed a user-facing flow.
