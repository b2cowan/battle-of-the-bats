# Coach Awards and Goals — close prompt, Stage 3: clean-up, review, commit

**The go:** pasting this into a fresh chat is the owner's go (2026-12-08) to run `/simplify`, then `/review`, on the
Stage 3 build, fix what they find, and **commit** it. It is not a go to write the walk, release, or start Stage 4.

**Read first:** [COACH_AWARDS_GOALS_STAGE3_BUILD_PROMPT.md](COACH_AWARDS_GOALS_STAGE3_BUILD_PROMPT.md) (what was asked,
the owner's three answers recorded under "Answers"), and the last Progress entry of
[COACH_AWARDS_GOALS_PLAN.md](COACH_AWARDS_GOALS_PLAN.md) (what was built, 2026-12-08). The rules there still bind: never
"overdue", "stale", "on track", a percent, a sort or a threshold; Edit wording never sends a review date; "+ Add goal"
is gated on `canWriteDevelopmentGoals`, not the page's `canWrite`.

## What Stage 3 changed (the review's scope; nothing else)

| File | Change |
|---|---|
| `lib/development-goal-review-dates.ts` (new) | First review choices and date, the amber line, the green-label rule, the Last reviewed cell |
| `tests/unit/goal-first-review.test.ts` (new) | Guards for all of the above, plus source guards on the page, the window, the board and Coverage |
| `components/coaches/GoalSheet.tsx` | Player field (overview only), First review (adding only), `onSubmit(values, playerId)` |
| `app/[orgSlug]/coaches/teams/[teamId]/development/page.tsx` | "+ Add goal" on the Goals card and the getting-started cards, the window, the board re-read, the amber line, "Due:", the all-clear words, the green label |
| `app/[orgSlug]/coaches/teams/[teamId]/development/overview.module.css` | `.footAdd` |
| `app/[orgSlug]/coaches/teams/[teamId]/history/development/panel.tsx` | Coverage › Current focus "Last reviewed" column and the phone second line |
| `app/[orgSlug]/coaches/coaches.module.css` | `.cardsOneLineName` / `.cardsOneLineSub` (the phone second line) |
| `app/api/coaches/[orgSlug]/teams/[teamId]/development/board/route.ts` | `?plans=1` + goals gate → each goal's `lastReviewedOn`, and `showReviewDates` |
| `lib/db.ts` | `fetchAllIn` import; `getRepTeamLatestGoalReviewDates` (paged, team-scoped) |
| `lib/help-content/coaches.tsx` | Layout, player, Coverage articles, the popular development question, keywords, two `dot-join-ok` notes |
| `tests/unit/development-vocabulary-guard.test.ts` | The new lib file added to its surfaces |
| Docs | the build prompt (untracked, answers recorded), the plan's Progress entry, the board line `coach-awards-goals`, this file |

## Steps

1. `git rev-parse --abbrev-ref HEAD` must be `dev`. Read the diff of the files above (`git diff` on the tracked ones,
   Read the two new ones).
2. **`/simplify`** on that diff only. Likely places to look, not conclusions: does the overview's goal-window state
   (open, busy, error, the POST) duplicate the player page's `saveGoal` enough to share; is `goalPlayers` rebuilt every
   render worth a `useMemo`; does `.cardsOneLineName`/`.cardsOneLineSub` belong in the shared family or should it be
   Coverage's own. Apply what is worth it; say what you declined and why.
3. **`/review`** (`.claude/commands/review.md`) on the cleaned diff. Points a reviewer should test, not assume:
   - Edit wording can never send `reviewOn` (the player page PATCHes the whole values object).
   - Coverage: a team with no goals still shows the column (dashes); without the notes grant no dates are read or sent;
     the paged read cannot cap out and show "Not reviewed yet" for a reviewed goal.
   - The overview: a coach with the Development grant but no Internal notes sees no "+ Add goal" and no amber line;
     the board 404 (no live season) shows no button; adding a goal re-reads the board and moves the card and the line.
   - The amber line opens Current focus, is counted in Needs attention's number, and never names a player twice.
   - `todayLocal()` (the coach's day) drives First review; "In a month" from Jan 31 lands on Feb 28.
   Fix every finding that holds; record any owner question in the plan's Progress entry with a recommendation.
4. Checks, serially: the stage's tests (`node --import ./tests/ts-resolver.mjs --test tests/unit/goal-first-review.test.ts
   tests/unit/development-vocabulary-guard.test.ts tests/unit/goal-shown-by.test.ts tests/unit/development-record.test.ts
   tests/unit/development-grant.test.ts tests/unit/coach-overview.test.ts tests/unit/coach-reports-phone-guard.test.ts`),
   then `npm run verify:changed`, then `NODE_OPTIONS=--max-old-space-size=6144 npm run typecheck`.
   **Known failures that are NOT this stage's** (2026-12-08; confirm each still names only these files): `npm test` —
   2 from the untracked `scripts/seed-milton-followup-extras.mjs` (the stripe-mode prefix guard and the club schedules
   parts guard); the later checks — admin and public lettering (platform-admin and consumer claim CSS), schema parity
   (club trophy tables), index coverage, unused selectors (`statItem` and platform-admin), dot-joins in other files. Run
   the checks after a failing one individually so none is skipped, and grep each failure list for this stage's files.
5. Update the plan's Progress entry for Stage 3 in place (what /simplify and /review changed, test counts), and the
   board line's `stage`/`next` (replace the text, never add to it; the board JSON is hand-formatted, edit text, never
   re-stringify).

## Commit (the owner's go is this prompt)

- **Stage explicit paths only.** Two shared files hold other work; leave those hunks out (`git add -p`, or stage
  then `git restore --staged -p`):
  - `docs/agents/strategy/OWNER_BRIEF_PROJECTS.json`: the **Team structure** entry (~lines 422–426) is another
    session's — not this commit. The `coach-awards-goals` entry (its `files` list gaining the Stage 3 prompts, and
    `stage`/`next`) is this project's.
  - `lib/help-content/coaches.tsx`: the two hunks at ~3586 and ~3592 (the award certificates answer) are this project's
    **Stage 2 item (3)**, built on dev 2026-12-08. Check whether that item's code is already committed
    (`git log -S "only kind given"` or the awards print link); if its code is committed, its help may go in this commit
    and the message says so; if not, leave those two hunks out and tell the owner.
- Add `COACH_AWARDS_GOALS_STAGE3_CLOSE_PROMPT.md` and the build prompt to the board entry's `files` list.
- Message in the repo's style, e.g. `Skills & goals: goals that cannot go quiet — Add goal from the overview, a first
  review date, the no-review-date line, Last reviewed on Coverage (Coach Awards and Goals Stage 3, owner 2026-12-08)`,
  with a body listing the three owner calls and anything /review changed. **No Co-Authored-By line.**
- After the commit: `git show --stat HEAD`, confirm only these files landed (if foreign files slipped in:
  `git reset --soft HEAD~1`, unstage them, re-commit). Record the hash in the plan's Progress entry ("committed
  `<hash>` 2026-12-08") and on the board line, in a second small commit or amend only if the owner says so.
- **Restart the dev server** (`npm run dev`, with network access): this stage added files. Verify
  `http://localhost:3000/platform-admin/login?next=%2Fplatform-admin` returns 200.

## Hand-off

Tell the owner, in product words: what /simplify and /review changed, the commit, anything left as an owner question.
Board line → `next`: "Stage 3 walk". The walk page (checkable, exact logins, one action per step, Copy-summary button,
its §number in the Owner QA Ledger; a team with goals and no review dates, a team with no session, a coach without
Internal notes) is the **next** prompt, not this one. The help-docs, legal and accounting reviews are not owed (no new
data about people, no new email, no money).
