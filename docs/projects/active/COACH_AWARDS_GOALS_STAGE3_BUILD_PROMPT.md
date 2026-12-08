# Coach Awards and Goals — build prompt, Stage 3: goals that cannot go quiet

**The go:** the owner ruled asks L1–L4 as recommended on 2026-12-06 and asked for this prompt on 2026-12-08, after
Stage 2 passed its walk (§639). Pasting it into a fresh chat is the go to build **Stage 3 only**. **Plan of record:**
[COACH_AWARDS_GOALS_PLAN.md](COACH_AWARDS_GOALS_PLAN.md): read §3 (the rules that bound it), §6 Stage 3 and §7 (asks
L1–L4) before anything else. **PM brief:** [COACH_AWARDS_GOALS_PM_BRIEF.md](COACH_AWARDS_GOALS_PM_BRIEF.md).
**Drawing (binding):** https://claude.ai/artifact/MU8iDdiiXMFLxHeSUziXkw, saved copy
[COACH_AWARDS_GOALS_DEEP_DIVE.html](COACH_AWARDS_GOALS_DEEP_DIVE.html), the tab `id="goals-alive"` (drawings
`d-s3-1` overview, `d-s3-2` Add a goal, `d-s3-3` Coverage; each has desktop and phone). It is ~840 KB with pictures:
have a helper read the tab's text, then open the drawings yourself for layout.

One session. Stages 4 and 5 are NOT in it. **No migration is expected:** a goal already holds a review date and the
create route already accepts one.

## Three owner calls: ask before writing code (unless an answer is recorded here)

1. **A team with no session yet has no Goals card.** With no test defined, or no session run, the overview shows only a
   getting-started card, so the new button and the amber line never appear and the home tile "Set a focus for each
   player" still leads nowhere a goal can be added. *Recommend:* a quiet "+ Add goal" on both getting-started cards,
   opening the same window.
2. **The overview already uses words this stage forbids or makes untrue.** The Goals card reads "Overdue: <name>"
   (the plan says never "overdue"), and the all-clear line says "every goal is reviewed", untrue for a dated goal
   nobody has reviewed. *Recommend:* "Due: <name> and N more", and "…no review is due, every player has a result,
   every session is complete."
3. **A player with two working goals gets one "Last reviewed" cell.** *Recommend:* "Not reviewed yet" if any of their
   working goals has never been reviewed; otherwise the oldest of the goals' latest review dates, so a fresh review
   cannot hide a quiet goal. A status change already counts as a review in the record; keep it counting.

**Answers (owner, 2026-12-08, all three as recommended):** 1. a quiet "+ Add goal" on both getting-started cards,
opening the same window. 2. "Due: <name> and N more"; all-clear "Nothing waiting — no review is due, every player has a
result, every session is complete." 3. "Not reviewed yet" if any working goal has never been reviewed, otherwise the
oldest of the goals' latest review dates; a status change keeps counting as a review.

## What every session here keeps to

- **The rulings are settled.** A ruling the code makes impossible is an owner question: stop, say what you found, with a
  recommendation. **Disagree out loud** and **argue from the code**: every file:line below is a lead read on 2026-12-08;
  open it before you build on it.
- **One shared working copy.** Other sessions have unsaved work on `dev`, some of it in files named here (the plan, the
  board JSON, the ledger, help). Stage explicit paths, check whose lines are in a shared file, and ask the owner before
  any commit.
- **No production rows**, only counts and schema.
- **Words:** `tests/unit/development-vocabulary-guard.test.ts` covers the files you will touch. Test / skill / result /
  attempt, never "measurable" or "reading" in copy. Never "stale", "overdue", "on track", a percent on a goal. No dotted
  joins in a new cell or list row. No sorting on Coverage. Dates through the existing formatters.
- **Re-read this file before you publish or hand off.** Another session may have edited it.
- Product Manager UX summary **before** any code (AGENCY_RULES). The section below is its starting point.

## What the person sees and does differently

**Skills & goals overview, Goals card.** The green "no reviews due" label shows only when at least one working goal has
a review date (nothing replaces it otherwise); a due review still shows red. The card's foot has "Coverage →" on the
left and a small **white** "+ Add goal" on the right. The screen's one lime button stays "+ Start session".

**Needs attention.** One amber line: "10 goals have no review date / Ava Mendoza, Chloe Tremblay, Maya Okafor, Harper
Lindqvist and 6 more / Coverage →". It counts **working** goals; up to 4 players in roster order; gone at zero; it is
counted in the section's number; drawn after the unfinished-session lines.

**Add a goal.** From the overview the window has, in order: **Player** ("Choose a player…", the two-line list the Give
an award window uses: "1 working goal" / "No goal being worked on", roster order), Focus area, Note, **First review**
(In two weeks / **In a month, preselected** / No date; helper such as "Review on Jan 6. Change it later from Review
goal."), More. Footer Cancel / "Add it". From a player's page it is the same window **without Player, with First
review**. Edit wording gets neither. Phone: a full sheet with a back arrow.

**Insights › Development › Coverage › Current focus.** Columns Player / Current focus / Status / **Last reviewed** / In
a plan. A date, "Not reviewed yet", or a dash with no working goal. Phone: the date is a second line under the name; a
player with no working goal has no second line.

**Who:** the overview and Coverage for anyone with Skills & goals. "+ Add goal" for the head coach and
development-edit staff who also hold the notes grant (what writing a goal already needs). No plan gate changes.

**Never:** a threshold for "quiet", a grade, a sort. Goals still do not carry into the next season. No family email.

## Code leads (read 2026-12-08; open each before relying on it)

`PAGE` = `app/[orgSlug]/coaches/teams/[teamId]/development/page.tsx`, `PDS` =
`components/coaches/PlayerDevelopmentSection.tsx`, `PANEL` =
`app/[orgSlug]/coaches/teams/[teamId]/history/development/panel.tsx`.

**Overview**
- Stage choice PAGE ~251; getting-started cards ~577 (`define`) and ~595 (`record`) return early (call 1).
- Goals card ~700–723: red/green label ~705–709, subline ~714–718 ("Overdue:" ~715), foot ~721.
- Needs attention ~726–774; `attentionCount` ~640 must include the new row; all-clear ~739. Amber dot:
  `development/overview.module.css` ~44. The no-result row ~762 already caps names at 4.
- The amber line's "Coverage →" must open **Current focus** (`focusHref`, ~622), not the default report.
- The board read (`…/development/board/route.ts`) already returns each goal's id, status and `reviewOn` (~248) and the
  active roster in order (~285). Its `canWrite` (~281) and PAGE's (~128) are **not** the goals permission: use
  `canWriteDevelopmentGoals` (`lib/coach-capabilities.ts` ~689). Without the notes grant goals are redacted, so the
  card already reads "No goals set yet" for that person (existing; do not widen what they read).
- The board is fetched only on `[apiBase, canSeeBoard]` (~187–199): a goal added from the overview needs a re-read.
- Team home tile "Set a focus for each player": team `page.tsx` ~1369, offer rule `lib/coach-overview.ts` ~452.

**The window**
- `components/coaches/GoalSheet.tsx`: values ~12, props ~43, More with "Shown by" ~112–143. Its only opener today is
  PDS (~961; save `saveGoal` ~282). The overview will also need the team's focus tags and the test/skill types.
- Player list: `components/coaches/SublinedChoice.tsx`, used by `GiveAwardModal.tsx` ~151 and ~332 (its `label` is
  the accessible name only; draw the heading).
- Create: `…/roster/[playerId]/development/goals/route.ts` POST already takes `reviewOn`; readers in
  `lib/development-input.ts` ~341.
- ⚠ **Send the date on create only.** PDS PATCHes the whole values object (~292); a `reviewOn: null` on Edit wording
  would clear a goal's date.
- Date arithmetic: `lib/timezone.ts` (`addCalendarDays`, `addCalendarMonths`), `todayLocal` / `formatShortDate`
  (`lib/measurable-format.ts`). The coach's local day, not the server's.

**Coverage**
- `PANEL` `CoverageReport` ~499; headers ~570–590; phone line ~599–609. The phone card is the one-line variant
  (`.cardsOneLine`, `app/[orgSlug]/coaches/coaches.module.css` ~271), so a second line needs a layout change.
- **Reviews are not fetched here.** `lib/db.ts` has only a per-player reader (~9985); add one batched read for the
  board (`?plans=1`), scoped to team and the season's roster rows, and mind the row cap. `reviewed_on` on
  `rep_development_goal_reviews`.

**How a review date behaves today (keep it; say it in the walk)**
- The Review sheet opens with "Next review" **blank**; saving it blank clears the goal's date (the latest review
  decides). The goal then rejoins the amber count, which is what the line is for.
- Editing or removing a review re-reads the date from the latest review left, or none
  (`recomputeRepPlayerDevelopmentGoalFromReviews`, `lib/db.ts` ~10047), so a first review date can go with it.
- Goals seeded from tryouts have no date and will be counted (`…/tryout-baselines/route.ts` ~222).
- A preselected "In a month" means the player handout will usually print a next review date
  (`components/coaches/DevelopmentHandoutPreview.tsx` ~263).

**Small build calls (take these; list them in the hand-off):** "1 goal has no review date" in the singular; four or
fewer players are all named; "and N more" counts **players**, the headline counts goals; no helper under "No date".

**Tests to look at:** `tests/unit/development-vocabulary-guard.test.ts`, `goal-shown-by.test.ts` (never-grades words),
`development-record.test.ts` (~159, `reviewOn` readers), `development-grant.test.ts`, `development-trust.test.ts`,
`coach-overview.test.ts`, `coach-reports-phone-guard.test.ts`, `coach-page-actions-guard.test.ts`. Add guards for: the
green label needs a dated goal; the amber line's count and names; Edit wording never sends a date.

## Same unit of work

- **Help** (`lib/help-content/coaches.tsx`): `premium-development-layout` ~5412 says the card reads "no reviews due"
  when none is, which becomes false; `premium-development-player` ~5506 and `faq-premium-player-development` ~1461
  (First review, adding from the overview); `premium-development-feeds` ~5542 (Last reviewed); keywords and search text.
- `npm run verify:changed`, then `npm run typecheck` (it needed `NODE_OPTIONS=--max-old-space-size=6144` on
  2026-12-08).
- Offer `/simplify`, then `/review`, before calling it done.
- Then a walk page (checkable, exact logins, one action per step, Copy-summary button) and its §number in the Owner QA
  Ledger. A team with several goals and no review dates shows the amber line; the walk must also cover a team with no
  session (call 1) and a coach without the notes grant.
- **Board line `coach-awards-goals`:** phase Building, then Walk owed. Replace the text, never add to it.
- **Plan's Progress section:** what was built, and the commit once the owner says commit.
