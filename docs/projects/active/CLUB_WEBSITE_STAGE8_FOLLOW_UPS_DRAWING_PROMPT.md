# Trophy case follow-ups — walk, count and draw (prompt for a fresh session)

Read and follow this file. It is a **drawing session**: walk what exists, count, draw all four follow-ups with their end
state in ONE published page, and put the open questions to the owner. **No code, no migration, no commit unless the owner
says so.** The build prompt is written after the rulings.

## Read first
- `CLUB_WEBSITE_STAGE8_FOLLOW_UPS_PLAN.md` (what is true today, per phase, and the four open questions) and its
  `_PM_BRIEF.md`.
- `docs/agents/legal/CLUB_WEBSITE_STAGE8_TROPHY_REVIEW.md` (MUSTs, T17, the "8C-2 as built" section).
- `CLUB_WEBSITE_STAGE8_BUILD_PROMPT.md` only where the plan points at it.

The plan's file and line references were read on 2026-12-08. Check each one you lean on against today's code; argue from
the code, not from the plan.

## The four parts (letters are labels, not an order)
- **A. Champions on past tournaments:** sealed records name one champion (possibly the wrong team); finished unsealed ones
  show a dash.
- **B. A club's own win:** counts only if someone linked the team by hand.
- **C. A past season's team name:** a rename rewrites it, down to a child's record.
- **D. Staff take-down of a child's name in a club's own words** (News and trophy case; ruled A at ask T17).

## Standing rulings that bound the drawing
- 2026-07-22: linking a registration to a rep team is **passive, no match prompts anywhere**
  (`docs/projects/archive/TOURNAMENT_SEAM_P2_PLAN.md:72`). B may ask to narrow it; it may not assume it.
- 2026-11-20 C1: records keep the name they were made with.
- 2026-12-02: a club's own words may name a player; asked once, never refused.
- 2026-12-07: lean flexible; a doubtful call goes to the owner with the flexible option recommended.
- `/legal` MUST 16: a tournament result is offered only to the club the winning team is linked to, never about a visiting
  team to the host.
- No new plan gate. No public page names a child by our own doing. No AI-written text.
- The staff step is built before any policy or help sentence promises it.

## Steps
1. **Count** (dev, then production as **counts and schema only, never a row about a person**):
   sealed tournament records, and how many cover more than one division or tier; hosted tournament teams at clubs with rep
   teams, linked and not; rep team renames the change log holds. Say what each count settles (it may close open question 1).
2. **Walk** today's screens for each part, desk and phone, on the dev server: the club's Past tournaments and an archive
   page, a registration's "Link to rep team", a renamed team's past season and a child's record, the staff club record's
   Access tab with the photo and Instagram doors.
3. **Coordinate** on C with Team structure (`TEAM_STRUCTURE_PLAN.md`): do not draw against its rulings.
4. **Hear** `/ux`, `/db` (A's storage for several champions, C's per-season name and what cannot be backfilled, D's states),
   `/legal` (B's wording, D's flow) before drawing.
5. **Draw** one page as a Claude Artifact (an HTML page, never the canvas), saved in the repo as
   `CLUB_WEBSITE_STAGE8_FOLLOW_UPS_DRAWINGS.html`:
   - each part as "today" and "after", desk and phone at true size, drawn from the shipped components;
   - the build ladder and the end state in the same publish, with no release timing and no order imposed;
   - the open questions as numbered asks with a recommendation each, and a Copy-summary button;
   - no dotted lines in cells or lists; facts get columns.
   Run `/design` on it before handing over, `/marketing` once over the new words, then open the link.
6. **Cleanup rule:** a new artifact means listing the first 5 under "Queue" in
   `docs/agents/ops/ARTIFACT_CLEANUP_QUEUE.md`, each with delete or keep.
7. **Record:** rulings go in the follow-ups plan when the owner pastes them back. The board line
   (`OWNER_BRIEF_PROJECTS.json`, project `club-website`; hand-formatted, never re-stringify) changes with the work.

## Care
Other sessions share this working copy and the `dev` branch: stage explicit paths only, take only your own lines from
shared files (QA ledger, board, help content), and commit only on the owner's word, with no Co-Authored-By line.
