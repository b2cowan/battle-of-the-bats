# PM Brief — Team Structure

> Plan: [TEAM_STRUCTURE_PLAN.md](TEAM_STRUCTURE_PLAN.md) · Status: on the board (`team-structure`) · Created 2026-11-24

**What it does:** A club sets up its rep teams the way it really runs them: its levels (Milton: Rep and Select), the
age groups inside each level, and the teams in each age group (Milton: Purple and White). Every team list in the
product, and on the club's public site, then reads level, then age group, then team, with each age group said once
instead of in every team's name. Nobody types an age: it is read from the birth years the club already enters each
season, so it moves up with the players by itself (owner rulings, 2026-12-03). A club can also
name the person who runs each level, such as a VP of Select, and that person can run their own teams without being
handed the whole club.

**Why it matters:**
- **Lists:** today a club gets one heading and then every team underneath it. Milton's Rep heading alone holds ten
  teams. A club with four levels gets a wall of names.
- **Ages:** age is only a free-text label, so the product can't line teams up by age.
- **Level leads:** the VP of Select can be limited to Select's teams, but then they can only look, not change
  anything. Clubs work around that by making every VP a full club admin. That gives the VP the money, the families and
  every other level.

**Who benefits:**
- Club owners and admins: setup and the lists they work in every day.
- Level leads, such as the VP of Rep or VP of Select: they get the right tools for their level and no more.
- Families: they can find their child's team on the public site.
- No change for coaches.
- Available wherever Rep Teams is included (the Club plans), with no new plan gate.

**Expected impact:**
- Rep Teams, the money filters, schedules, permits, tryouts and the public Teams page all show the same order: level,
  then age, then the teams side by side.
- A club can email one level.
- A VP runs their level without being given everyone else's.
- Tournament entry matches a team by its real age group, not by matching typed text.

**Priority:** Medium. It came straight from a prospect's demo and shows on the first screen a club president looks
at. Nothing launches on it, and it doesn't block the Canadian launch. Club Website Enhancements waits on it for its
Teams section, so it should be drawn before that project draws the Teams page.

**Success criteria:**
- Milton's 20 teams read as two levels × five ages × two sides on every team list, on a phone and a computer.
- A four-level club looks just as tidy.
- A VP of Select can edit a Select team and gets "not yours" on a Rep team.
- A VP never sees Families or club money beyond what the club side already allows them.
- No team list anywhere still shows the old single heading followed by a stacked list.

**How it will be built** (Stage 0 drawn and ruled 2026-12-03: all 21 calls as recommended):
1. **The walk and drawing (Stage 0).** Done: https://claude.ai/artifact/NdkBpSVh8uTAQabfaGmv8c.
2. **The structure itself (Stage 1).** Levels, the club's age list, labels; a one-time "check your age groups" for clubs
   that already have teams. Built on dev 2026-12-04: a club checks one age list, proposed from its teams' birth years, and
   every team then shows its age group (never read from its name); Add team can start the first season; Start next season
   says where a team lands. The owner's walk (§623) comes before it is committed.
3. **Level leads (Stage 2).** `/legal` looks first. **2a built on dev (4 Dec):** the owner sets, on the person, which levels
   they are limited to and whether they run those teams or only look; someone who runs Select lands on Rep teams, sees only
   Select and changes Select's teams; money, Families, Accounting, Members and club-wide settings stay with the owner and
   admins; every club-side team change is in the Audit log. The owner's walk (§624) comes before it is committed. **2b**
   (email a level) follows.
4. **Every admin list (Stage 3).** Drawn and ruled 2026-12-06 (all ten calls as recommended). Today the club's lists
   sort teams nine different ways, all by the team's name, so U9 lands after U17. After: one order everywhere (level,
   age group youngest first, label, name), "No level" and "level" in place of "group", the age group said once, the
   season said once, "Run by" on each level's band, exports in the same order. Built in two parts: **3a** makes
   "limited to some levels" a fact the club sets rather than one the product guesses (no visible change, safer), then
   **3b** the lists.
5. **The public pages (Stage 4).** Drawn and ruled in its own session (2026-12-08, seven calls as recommended), built on
   dev the same day. Once a club has checked its age groups, its public Teams page and Tryouts read the club's way: the
   age group said once with its birth years, each team by its label, and Born in marks the team for a year instead of
   hiding its sister team. A new Level pill narrows either page and keeps the choice in the link, so a family can share a
   filtered list. The home's Teams section becomes one line per level instead of a tile per team. Success: a family finds
   their child's team, and its sister team, in one look. Committed 2026-12-08; walk §643 passed 34 of 34 the same day.

The owner's 21 calls are recorded in the plan (§7). The main ones: a level is called "Level"; boys and girls go in a
level's name; one row per team on every list (teams side by side was drawn and declined, because money and coaches read
down columns); a level lead changes their own level's teams, reads the club's money figure, emails their level as the
club, and never opens the Families book.
