# Coach Awards and Goals — walk prompt, Stage 3: goals that cannot go quiet

**The go:** pasting this into a fresh chat is the owner's go (2026-12-08) to **make the walk page** for Stage 3 and its
records. It is not a go to change product code, commit, release, walk it yourself (`/prewalk` only on the owner's word)
or start Stage 4. A defect found while preparing it is reported, not fixed.

**Read first:** [COACH_AWARDS_GOALS_STAGE3_BUILD_PROMPT.md](COACH_AWARDS_GOALS_STAGE3_BUILD_PROMPT.md) (what the person
sees, the owner's three answers, how a review date behaves) and the last two Stage 3 entries under Progress in
[COACH_AWARDS_GOALS_PLAN.md](COACH_AWARDS_GOALS_PLAN.md) (what was built, what review changed, three owner questions,
what was left as built). The build is committed `c0fdb74a5`. Another session may have changed these screens since: trace
every word and state in the walk to the code that draws it now, not to either document.

## The walk page

A checkable Claude artifact with a Copy-summary button, 20–50 boxes, **one action per step**, exact logins on the page,
questions at the end. Saved copy `docs/projects/active/COACH_AWARDS_GOALS_STAGE3_WALK.html`; the Stage 2 walk beside it
is the shape to follow. Take the next free §number in the Owner QA Ledger **at the time you write it** (§643 was taken
on 2026-12-08). After publishing, open the link (Start-Process), and offer the five artifact-cleanup candidates.

**Logins:** the Stage 2 walk used `uat-coach@uat-test-org.local` and `uat-asst-treasurer@uat-test-org.local` on UAT Test
Org / UAT Test Team, password `UATPassword2026!`. Confirm each opens these screens before naming it (there are two "UAT
Test Team"s, one plan-walled). **Never reset a password or re-run a seed that does:** it signs every session out.

**Fixtures to find or make on dev** (look first; say in the walk which you added, and give a tidy-up step for each):
1. A team with a session run and several working goals **with no review date**, held by more than four players.
2. A player with two working goals, one reviewed and one never; another with two reviewed on different days.
3. A team with **no session** (and, if cheap, one with no test): the two getting-started cards.
4. An assistant with Skills & goals (Development) but **no Internal notes**.

## What the walk must cover

- **Overview, Goals card:** the small white "+ Add goal" beside "Coverage →"; the green "no reviews due" only when a
  working goal has a date, red when one is due, nothing when none is dated; "Due: <name> and N more".
- **Needs attention:** the amber "N goals have no review date" line (up to four names, counted in the section's number,
  "Coverage →" lands on Current focus, shrinks as goals get dates); the all-clear words if reachable.
- **Add a goal from the overview:** Player first with each player's working-goal line, First review with "In a month"
  chosen and the day it means, "No date" with no helper; the card and the line move after "Add it".
- **From a player's page:** the same window without Player; **Edit wording** shows no First review and **keeps the
  goal's date** (have the owner check the date before and after).
- **Getting-started card:** "+ Add goal", then "Goal added for <name>. Open it →". ⚠ This line was added by review and
  is **not in the drawing**: ask whether to keep it as it reads.
- **Coverage › Current focus:** "Last reviewed" as a column; a date, "Not reviewed yet", a dash; the two-goal rules.
- **Phone:** the full-sheet window, the second line under the name, and that tapping that line still opens the player.
- **No Internal notes:** no "+ Add goal", no amber line, no Last reviewed column.

**Say plainly in the walk, so none reads as a bug:** the Review sheet opens with "Next review" blank, and saving it
blank clears the date; editing or removing a past review can change or clear a goal's date, including its first one; a
new goal's date prints on the family handout.

## Questions at the end (each with its recommendation and a place to answer)

1. A coach without Internal notes reads "No goals set yet" and "no review is due" about goals hidden from them.
   *Recommend:* say the goals are hidden and drop the review wording.
2. Did the amber line's "Coverage →" show which goals lack a date? *Recommend:* if not, add the next review date to
   Coverage.
3. The "no result" line lists names without "and". *Recommend:* match the amber line.
4. Keep "Goal added for <name>. Open it →" on the getting-started cards? *Recommend:* keep.

## Same unit of work

The ledger entry; the plan's Progress entry; the board line `coach-awards-goals` (phase Walk owed; replace the text,
never add to it; the JSON is hand-formatted, edit text only) with the walk and this prompt in its `files`. One shared
working copy: other sessions have unsaved lines in the ledger and the board. **Ask before committing**, and stage only
your own lines. The owner's certificate-link change (Stage 2) may still be uncommitted: it is not part of this walk.
Check `http://localhost:3000/platform-admin/login?next=%2Fplatform-admin` returns 200 before handing over; start the
server with `npm run dev` (network access) if it does not.
