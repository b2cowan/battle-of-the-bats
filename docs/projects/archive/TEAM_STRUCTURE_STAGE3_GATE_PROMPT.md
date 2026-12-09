# Team Structure — gate prompt, Stage 3: every admin screen that lists teams, as one set

**Where things stand (2026-12-05):** Stage 0 ruled (21 asks, all A, plan §7). Stage 1 built, committed and walked (§623, 42 of 42).
Stage 2a built, committed `1d9b0f200`, walked (§624, 30 of 30). Stage 2b built, committed `4a75256df`, walked (§628, 33 of 33,
both calls ruled). **Stage 3 has not been drawn.** Nothing is built for it and no migration is written.
**Plan of record:** [TEAM_STRUCTURE_PLAN.md](TEAM_STRUCTURE_PLAN.md): read §6 Stage 3, §7 (asks a to u), §8 (AD-1 to AD-3) and
§9 (the open census items marked Stage 3) before anything else. **PM brief:** [TEAM_STRUCTURE_PM_BRIEF.md](TEAM_STRUCTURE_PM_BRIEF.md).
**Stage 0's drawing** (the end state of every team list, phone first): https://claude.ai/artifact/NdkBpSVh8uTAQabfaGmv8c
(source `.probe/team-structure/src.html`; the built HTML is 2.3 MB, never read it whole).

**This is a GATE session, not a build.** It ends with one drawing and a list of asks for the owner. The build prompt is written
only after he rules them (the way Stages 1 and 2 went: gate, rulings, then build).

## What every session here keeps to

- **Settled rulings are not re-asked.** A ruling the code makes impossible is an owner question: stop, say what you found,
  with a recommendation. **Disagree out loud**, and **argue from the code**, never from what this prompt or the plan says it does.
- **A deep dive = the walk first, then the stages** (memory: feedback_deep_dive_is_walk_then_stages): walk today's screens as they
  are on dev, then draw. An old QA walk is never a gate.
- **One spelling:** "level", "age group", "label". A team list says the age group ONCE beside its teams (ask c). `npm run check:spelling`.
- **Drawings are Claude Artifacts** (an HTML page, never the canvas), drawn from the SHIPPED components at true size, **phone first**,
  and `/design` and `/ux` run on them BEFORE hand-off. Every new sentence goes through `/marketing`.
- **A new artifact comes with the five cleanup candidates** from `docs/agents/ops/ARTIFACT_CLEANUP_QUEUE.md` (CLAUDE.md).
- **One shared working copy.** Stage explicit paths; ask before any commit. **No production rows**: counts and schema only.
- **Records in the same unit of work:** the board line `team-structure` (replace its text, never add), the plan's Stage 3 section.

## What the person should see and do differently (for the owner; confirm or correct it in the drawing)

A club with levels and age groups reads its teams the **same way on every admin screen**: level as a band, the age group said once
beside its teams, then one row per team with its label. Today each screen sorts its own way (the Rep Teams board and its groups
panel, Accounting's Teams filter, the budget report, the dome bill, Families, the club schedule, permits, tryouts), so the same
club reads differently from one screen to the next. After Stage 3 it does not. A team with no level reads "No group" worded as
the plan rules; "limited" (a member limited to some levels) becomes its own fact, no longer folded into other words. Words that
still say "group" on Accounting's and the club schedule's lists are renamed WITH this stage (owner call 5 on walk §623).

## What to do (one session, in this order)

1. **Walk today's screens on dev** (the fixture below), phone and computer, and capture each one as it is now.
2. **Census from code, not from §2 or §6** (they are leads): every admin reader that lists or orders teams. Per row: file:line, what
   it orders by today, what it shows (age group, Division, label), and whether it reads the checked mark. Confirm or correct §6's
   list: the plan itself says there is **no club-wide admin tryouts list and no budget group column**, so say what really exists.
   Count the ten hand-made "checked ? age group : Division" choices and the copies of `boardBands()` the shared helper replaces.
3. **Draw the end state** of each screen once, as one set: the Rep Teams board as a grid (level, then age group, then teams; ask a),
   then Accounting's filter, the budget report, the dome bill, Families, the club schedule, permits and tryouts in the SAME order.
   A club with two levels (Milton) AND one with four levels and a boys/girls split. Show the unchecked club (before "Check your age
   groups") and a team with no live season ("No live season" chip) and a spanning birth year.
4. **Bring the asks**, each with a recommendation: the one shared order and where it lives; "No group" and "limited" wording;
   what a label does to the order; the Accounting A-to-Z order that is today the odd one out (`teamsByGroup`, `lib/club-team-needs.ts`
   ~75); whether the phone shows level bands or a filter; what happens to a list with 40 teams.
5. **Check what a level lead sees** on each redrawn screen (Stage 2 rules: a lead sees their own level only, never another level's
   team, a 404 not a 403). Every list must be right for a limited member before it is drawn for the owner.
6. **`/legal` only if** a screen starts to show something about a person it did not (a lead's name, a family). Likely not.

## The dev fixture (Milton Bats Softball Association, `milton-bats`)

Reseeded 2026-12-05 (`npm run demo:milton`, then the photos and News scripts). **Milton now has the age list (U11, U13, U15, U17,
U19, two years each), labels Purple then White, every team's label set and the checked mark on.** 20 teams: 10 Rep and 10 Select,
named `Milton Bats U15 Rep Purple` and so on. U15 Rep Purple is the dressed team; U13 Rep Purple is stocked too.
Owner: `b2cowan+owner@gmail.com` (the Milton demo password, `MILTON_DEMO_PASSWORD` in `.env.local`). A level lead:
`b2cowan+selectlead@gmail.com` (Dana Whitfield, Staff, runs Select; `UATPassword2026!`, a private window). Dev server: `npm run dev`,
never restart it for routine edits; a whole-product layout sweep never runs on dev.

**Read before drawing:** `lib/team-age-group.ts` and `lib/team-age-group-server.ts` (the one age read), `lib/club-team-needs.ts`,
`lib/club-team-access.ts`, the Levels and age groups window under `components/admin/kit/club/team-structure/`, and the
Stage 0 drawing's tab 5 (its corrected Stage 3 list) and the tabs that draw each team list.
