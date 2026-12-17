# Scheduling, end to end — PM brief

**Plan:** [SCHEDULING_END_TO_END_PLAN.md](SCHEDULING_END_TO_END_PLAN.md) · **Walk and drawings:**
[SCHEDULING_END_TO_END_WALK.html](../active/SCHEDULING_END_TO_END_WALK.html) (https://claude.ai/artifact/BJDG47ant8E6a2VLHkfa7G)
· owner rulings 2026-11-27.

## What changes

**For the volunteer who builds a house league schedule.**

- **Generate games asks their questions.** How many games does each team play, which week do games start, and does a team
  play at most once a week. The choices are worked out from the time the division has, so "13 games, one a week" is one
  of them. Today the only choice is every team once or twice.
- **They choose between three drafts.** Each has a score and a short list of what it does well and what it does not. The
  schedule's health score now counts whether start times and diamonds are shared fairly, and the generator shares out
  diamonds as it already shares out times, so a saved season's score can move where either is uneven. They can read the
  chosen draft by team, by week, or as a grid of who plays whom, before anything is saved. Today there is one draft, the
  same every time.
- **They can see the schedule by team.** A By team view on the Schedule tab: each team's games, home and away, how many
  of its opponents it meets, late games, practices and next game. A Team filter shows one team's whole season. Four
  figures sit above the schedule: games, games each, open game slots, practices.
- **They see each team's practices before handing them out,** and practices are counted afterwards. Practice time shows a
  row for each team under its answer: how many practices it gets, how many at each start time, the weeks it misses when
  time is short (in amber, as By team marks it), and its night and place when teams differ. It changes as each setting
  changes, so a short week the one-line answer hides is visible before anything goes out.
- **When a game has to move, the open times are listed** in the game's own window, with the ones where both teams are
  free first.
- **They can change their mind.** "Start over" clears a division that is still a draft, never its practices. "Generate
  the rest" fills time that arrives mid-season with the games still to be played; on a published division they wait in
  Changes to send.
- **They can build outside a permit.** A league that books its own school field adds that time itself and builds the same
  way. On a place the club holds a permit for, they still use only the time the club gave them.
- **Every division is on one page,** with what is still to do in amber.

**For the club admin.**

- Empty pages name the next step: venues before permits, permits before a schedule, and what happens after a schedule is
  saved.
- The club's setup page gains three steps: add your venues, add your permits, hand out the time.
- The club's schedule says what house league did with the time it was given.
- A club one person runs gives a season its time from the season, without a detour.

**Later, each with its own drawing.** A game length for each division: drawn and ruled 2026-12-06 (a league admin picks
"Each game" in Generate games, and a slot holds as many games of that length as fit, so a U9 division on 90-minute slots
plays 45-minute games two to a slot; no club changes until it picks a length); built on dev 2026-12-06. A rep coach marking a club-given slot as a home
game. A Schedules permission for a field scheduler who is not a club admin. A rep team's families told when the club
changes a practice.

## Why it matters

Building the schedule is the hardest job a house league volunteer does in the product, and today it gives them the least
help. The club's scheduler and the tournament's scheduler both show several drafts and explain each one. House league's
makes one, fills the earliest dates, leaves the end of the season empty without saying so, and offers no way to start
again. The only table of each team's numbers is folded inside another window, and it does not count opponents or
practices.

Around that, nothing tells a first-time club that venues, permits, the club's schedule and the house league schedule are
one job done in that order. Each step is found by running into it.

## Who sees what

- **League admins, and the owner or an admin running a league,** get everything in the first list.
- **The steps and the doors that change things** show only to someone who runs the season. Anyone who can read the season
  reads By team, the figures and the Overview table.
- **"Give this season time"** shows to an owner or admin. A league admin keeps "Ask for time".
- **Coaches and families** see no change in the first seven stages. The four later items reach them.
- **Plans:** no change. Everything shows wherever house league and the club's schedule already do.

## Priority

High. It is the product's weakest step for the house league customer, and the owner named it as the part that matters
most. The recommended start is the two stages with nothing to redo later: the dead ends and wrong sentences, then seeing
the schedule by team.

## Success looks like

- A convenor with 13 Tuesdays and six teams gets 13 games each, one a week, in one pass, and no game is added by hand.
- Before saving, they can say how many games each team has, how many are at home, and how often each pair meets.
- After saving, "when do the Twins play" and "how many practices do the Rays have" are each one press.
- A draft they do not like is gone in one step.
- A rained-out game gets a new date from a list, without a refusal.
- A new club reaches a first schedule without help, because each empty page names the next step.
- A league admin on a town permit still cannot take time the club has not given.

## What is still open

- Stages 1, 2 and 3 are built and walked. Stage 3 (Generate games asks how many games, three scored drafts, Start over and
  Generate the rest) passed its walk (§588, 31 of 31) on 28 November. Stage 1's last two pieces, built the same day,
  passed theirs (§592, 23 of 23) on 28 November. Stage 4 (each team's practices in Practice time) was drawn, its three
  asks ruled as recommended, built on 29 November, and passed its walk (§594, 26 of 26) the same day. Stage 5 (open
  times listed when a game moves) was drawn, its five asks ruled as recommended, built and closed on 29 and 30 November,
  and passed its walk (§598, 35 of 35) on 30 November. Stage 6 (a league adding its own time) was drawn on
  30 November and its nine asks ruled as recommended the same day, which is the go to build it. What it adds: a league
  admin adds time at a place the club holds no permit for, such as a school field, and builds from it like the club's
  time; a place on one of the club's permits stays the club's, with Ask for time offered instead; only an owner or an
  admin manages permits; an owner gives a season time from the season itself, on a phone too. It passed its walk (§604,
  50 of 50) on 1 December. Stages 7 and 8 each need their own go.
- How Milton's rep teams get their home-game diamonds today, which the home-game item waits on.
- The smaller call listed in the plan (§2.2) was ruled with the Stage 6 drawing on 30 November.
