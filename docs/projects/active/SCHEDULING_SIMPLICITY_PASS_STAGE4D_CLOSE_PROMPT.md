# Scheduling simplicity pass, stage 4d (plan §6c): the close

Paste into a fresh chat: **"Execute docs/projects/active/SCHEDULING_SIMPLICITY_PASS_STAGE4D_CLOSE_PROMPT.md."**

**The owner's go (2026-12-12): "give me the prompt to run simplify then review and commit".** This session runs
`/simplify`, then `/review`, then commits. The commit is approved by that sentence, with one exception: a review finding
that changes what a family or admin is told, or needs an owner call, stops the session before the commit. Ask the owner
first in that case. Commit locally. Push only if the owner asks and no release freeze is on (AGENCY_RULES "Release freeze").

**What is already done (2026-12-12), so do not redo it:** stage 4d-1 (words) and 4d-2 (one door) are **built on dev as
one session, no migration**. House league practice changes on a told team wait in the division's Changes to send beside
game changes, and one Send emails each household once. Also done:
- /legal read the words before and after the build, and its two built-read changes are applied;
- /docs updated the house league guide;
- /design read the built windows, and its one fix is applied (one list for game and practice rows) plus a style-order guard;
- the stage's tests pass, typecheck is clean in this stage's files, and focused lint is clean;
- probed on dev without a browser: the read, the combined sample, the send, and the refusal when a practice changes while
  the window is open.

Found and fixed on the way to the walk: the press first compared only which teams waited. It now compares the rows the
window showed (`sawKey` in `lib/league-practice-tell.ts`).

The walk is **§666**, published and opened ([artifact](https://claude.ai/artifact/4bT9MiBucAnqp3ZgMQSvGg), repo copy
[SCHEDULING_SIMPLICITY_PASS_STAGE4D_WALK.html](SCHEDULING_SIMPLICITY_PASS_STAGE4D_WALK.html), 35 boxes, two owner calls).
The records are written: plan §5 row 4 and §6c, the board line, ledger §663 (built) and §666, and the Claude memory note.
**Nothing is committed.**

**Not run: `check:layout`.** `--changed` reaches 389 screens through other sessions' shared style edits, and its sign-in
sessions (`repClubOwner`, `coach`) have expired. Re-signing (`npx playwright test --config playwright.config.ts
--project=auth-setup`) signs every other session out. **Ask the owner before running it.** With his yes, run
`npm run check:layout -- --only=admin-hl-schedule` plus any house league schedule window ids in `scripts/layout-screens.mjs`.

**Read first:** [SCHEDULING_SIMPLICITY_PASS_STAGE4D_BUILD_PROMPT.md](SCHEDULING_SIMPLICITY_PASS_STAGE4D_BUILD_PROMPT.md),
then plan §6c (its "Built 2026-12-12" paragraph), then ledger §663 and §666. The build prompt's rules hold here unchanged:
- Argue from the code.
- No production rows, counts and schema only. **No migration.** If a fix seems to need one, stop and ask.
- Times only through `formatTime()` / `formatTimeRange()`; possessives through `possessive()`; one lime button per window;
  a foot sentence at the left of a KitDialog foot; no dotted joins in a cell beyond the game rows' shipped "·" pattern.
- The legal conditions: "N families registered on these teams are notified …"; never "will", "delivered" or "everyone";
  a family's email names team, day, time and place at most; house league notices stay on the service sender.
- **No commit footer naming an assistant. Stage explicit paths only.**
- Other sessions' uncommitted work is in the tree (club events, online payments, a coach form, Board Ready). Leave it
  alone. Its failing tests and typecheck errors are not this stage's: `tests/unit/scheduling-stage4.test.ts` "4b … the
  sentences sit where drawn" fails on `components/coaches/ScheduleEventForm.tsx`, which is another session's.

## What the change is (for orientation)

These files are this change, nothing else:
- **Words:** `lib/league-schedule-words.ts` (`CHANGES_TO_SEND_WORDS.foot` with family and coach teams, `practiceRow`,
  `practiceWho`, `practiceBack`, `practicesLeft`; `SCHEDULE_EMAIL_WORDS.bothSubject`, `seeGamesSchedule`);
  `lib/league-practice-time.ts` (`PRACTICE_WINDOW_WORDS.hear`, `practiceHearOf`, `practiceHearWords`; the hand-out `foot`
  reworded); `lib/league-practice-tell.ts` (`practiceTrayRows`, `practiceChangeWaits`, `clockMinutes`, `PracticeSaw` +
  `sawKey`; the retired change-window words removed).
- **The email:** `lib/league-schedule-email.ts` `combinedScheduleEmailWords`.
- **Server:** `lib/league-practice-tell-server.ts` (`readPracticeSeason`, `readPracticeChanges`, `claimPracticeChanges`,
  and the send split into prepare / message / record helpers); `lib/league-schedule-mail.ts` (`sendChangesAndPractices`,
  `sendCombinedNotices`, `finishCombined`, `prepareGameEmails`, `copyCoaches` with practice lines, `combinedSample`).
- **Routes:** `app/api/admin/house-league/seasons/[seasonId]/schedule/changes/route.ts` (GET practices and the union
  count; POST `practices: [{ teamId, saw, rows }]`); `.../practice-tell/route.ts` (`reminders=1` → `readPracticeSeason`).
- **Screens:** `components/admin/kit/club/league/schedule/ChangesToSendWindow.tsx` + `ChangesToSend.module.css`;
  `app/[orgSlug]/admin/house-league/seasons/[seasonId]/schedule/page.tsx` (door count, `hearWords`, `hearLine`);
  `components/admin/kit/club/league/practices/PracticeFormWindow.tsx` (`hearLine`);
  `components/admin/kit/club/league/time/PracticeTellWindow.tsx` + `PracticeTime.module.css` (change mode removed).
- **Tests:** `tests/unit/scheduling-stage4d.test.ts` (new); `scheduling-stage4.test.ts`, `league-practice-tell.test.ts`,
  `league-practice-time.test.ts`, `house-league-9d3-coach.test.ts` (pins moved, with comments).
- **Help:** `lib/help-content/house-league.tsx`.
- **Legal:** `docs/agents/legal/HOUSE_LEAGUE_PRACTICES_ONE_DOOR_REVIEW.md` (new), plus its row in `LEGAL_INDEX.md`.
- **The walk fixture:** `scripts/seed-changes-to-send-walk.mjs` (new). A scratch probe sits in
  `.probe/stage4d-probe.mjs`, which is never committed. Run with `--send` and `--send --mid` after re-seeding, with the dev
  server up.
- **This project's drawing session files, also uncommitted:** `SCHEDULING_SIMPLICITY_PASS_STAGE4D_DRAWING_PROMPT.md`,
  `..._STAGE4D_DRAWINGS.html`, `..._STAGE4D_BUILD_PROMPT.md`, this prompt, and `..._STAGE4D_WALK.html`.

## The close, in this order

1. **`/simplify`** on the change above (new shared helpers, new words, a refactored send). Watch these spots:
   - **One "what waits" rule.** `readPracticeSeason` (the door count) and `readPracticeChanges` (the window) both decide
     which teams wait and count their rows. Keep them one rule, so the door and Send can never disagree.
   - **The two senders.** `sendCombinedNotices` and the single-kind `sendClaimed` paths in both mail modules overlap
     (claim, prepare, batch, record, second-parent copies). Remove duplication only where it stays readable.
   - **Dead fields.** `TellRead.toldHouseholds` / `freshHouseholds` are always 0 now that the Tell step is first emails
     only. Remove them if nothing reads them (grep the window and tests).
   - **The route's household and union-count block.** It is long; see whether `familiesFor` / `teamsHearing` already
     cover it.
   - **No second copy of "what counts".** House league's rule stays in `teamChange` / `tellStateOf` (call 9).

   Fix in place, keep the tests green, and name every change.
2. **`/review`** on the cleaned-up version. A finding that needs code is fixed in place, small and named. Anything bigger,
   or anything that changes what a family or admin is told, is an owner question: stop before the commit and ask. A
   changed sentence goes back to `/legal`; a changed user-facing flow gets `/docs`.
3. **Re-run what the fixes touched:**
   - the unit tests: `node --import ./tests/ts-resolver.mjs --test tests/unit/scheduling-stage4d.test.ts
     tests/unit/scheduling-stage4.test.ts tests/unit/league-practice-tell.test.ts tests/unit/league-practice-time.test.ts
     tests/unit/house-league-9d3-coach.test.ts tests/unit/house-league-9d2b-closeout.test.ts
     tests/unit/house-league-parts.test.ts tests/unit/league-second-parent-fanout.test.ts
     tests/unit/club-stage13a-yours-guard.test.ts`;
   - typecheck (`NODE_OPTIONS=--max-old-space-size=8192 npx tsc --noEmit --pretty false`; the default heap runs out).
     Judge only this stage's files; other sessions' errors are theirs;
   - focused lint on the touched files, and `node scripts/check-spelling-consistency.mjs`;
   - if a server path changed, re-seed (`node --env-file=.env.local scripts/seed-changes-to-send-walk.mjs`) and re-run the
     probe both ways, then **re-seed once more** so the walk starts clean.

   If the review adds a NEW export to a shared module, restart the dev server once at hand-off. A new export not seen by
   a running dev server shows as "is not a function": that is a stale cache, not a code bug (stop, `rm -rf .next`,
   `npm run dev`; AGENTS.md).
4. **Commit** (approved, see the top), staged as below. Then `git show --stat HEAD` and confirm only this stage's files
   landed. Record the hash in plan §6c's Built paragraph, ledger §663 and the board line (replace text, never append;
   hand-formatted JSON, never re-stringify).
5. **When the owner reports walk §666:**
   - write the result into ledger §666;
   - rule the two calls as he answers them. Call 1 is the mid-window refusal: "as built" needs no code, and B means
     sending the games and leaving the practices. Call 2 is the hand-out foot words: other words are admin-read, so no
     /legal is needed unless they promise delivery;
   - change his board line and update the memory note `project_scheduling_end_to_end_walk.md` and its MEMORY.md line;
   - for a failed box: fix it, name it, and re-walk only that box.
6. **After the walk passes**, tear the fixture down: `node --env-file=.env.local scripts/seed-changes-to-send-walk.mjs
   --teardown`, then `--counts` to confirm. It is dev only and guarded; never point it at production.
7. **Release note:** no migration. The code ships with the next ordinary promote. Deployment state goes in the
   release-history record, not here.

## Staging: whose lines are in the shared files (checked 2026-12-12; re-check with `git diff -U0` before staging)

Stage the new files whole, and the code, test and help files listed above whole: no other session's hunks were found in
them. For the files below, stage **only this change's hunks** (`git diff -U0 <file>` → keep this change's hunks →
`git apply --cached --unidiff-zero`).

| File | This change | Not this change (leave unstaged) |
|---|---|---|
| `docs/projects/archive/SCHEDULING_SIMPLICITY_PASS_PLAN.md` | all of it: lines 122 and 129 and the new §6c (the drawing session's text is this same project) | none found |
| `docs/projects/active/OWNER_QA_LEDGER.md` | the whole §663 entry (drawn, ruled and built: it is uncommitted in full) and the new §666 entry at the end | the §651 "PASSED 45 of 45" line, the blank-line churn around §654, and the "PASSED 34 of 34 on 2026-12-11" entry with its owner-calls line (other projects) |
| `docs/agents/strategy/OWNER_BRIEF_PROJECTS.json` | the `scheduling-end-to-end` hunks (files list ~437, stage/next/remains ~439-441) | line ~193 (release-fit youOwe), ~461-462 (online payments), the two new closed coach-money projects (~472) |
| `docs/agents/legal/LEGAL_INDEX.md` | the one new row "House league practice changes join Changes to send" | the changed "Online payments, one standard, Stage 1 Session A read" row |
| `docs/agents/ops/ARTIFACT_CLEANUP_QUEUE.md` | all of it: the four deletions, the Lineups hub moved to Kept, and the 2026-12-12 stage 4d note | none found |

The commit message says what the league admin now sees, in plain words:
- a practice change on a team whose families were told waits in Changes to send beside game changes, with no Undo and the
  line that says how to take one back;
- one Send emails each family once, games then practices, and the coaches' copy carries practices;
- the Tell the families reminder covers a team's first email only;
- Cancel, Put it back and the edit form say who is notified;
- a practice changed while the window is open stops the press.

It names ledger §663 and walk §666, and says "no migration".

## Hand-off

- Write to the owner in product-owner voice.
- Every NEW artifact comes with the first 5 "Queue" entries of `docs/agents/ops/ARTIFACT_CLEANUP_QUEUE.md`, each with a
  delete or keep recommendation. Deletes happen only on his yes.
- Offer `/docs` only if the review changed a user-facing flow.
