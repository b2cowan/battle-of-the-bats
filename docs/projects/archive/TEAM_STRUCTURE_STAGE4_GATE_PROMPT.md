# Team Structure — gate prompt, Stage 4: the public Teams page, the club home's Teams section and Tryouts

**Where things stand (2026-12-08):** Stages 0 to 3 complete and walked. 1, 2a and 2b are live; 3a and 3b are committed on dev.
**Stage 4 has not been drawn** beyond Stage 0's one list (below). Nothing is built for it and no migration is written.
**Plan of record:** [TEAM_STRUCTURE_PLAN.md](TEAM_STRUCTURE_PLAN.md): read §6 Stage 4, §7 (asks a to u, ag to ai) and §8
(AD-1 to AD-3) first. **PM brief:** [TEAM_STRUCTURE_PM_BRIEF.md](TEAM_STRUCTURE_PM_BRIEF.md).
**Stage 0's drawing, tab 8, is the fixed input:** https://claude.ai/artifact/NdkBpSVh8uTAQabfaGmv8c (source
`.probe/team-structure/src.html` ~349; the built HTML is 2.3 MB, never read it whole).

**This is a GATE session, not a build.** It ends with one drawing and a list of asks for the owner. The build prompt is written
only after the owner rules them.

**It is its own session.** The plan used to say Stage 4 would be drawn inside the website project's whole-site pass. That
pass was ruled 2026-11-24, before this project's Stage 0, and left these three pages to Stage 0 here
([CLUB_WEBSITE_ENHANCEMENTS_PLAN.md](../active/CLUB_WEBSITE_ENHANCEMENTS_PLAN.md) §2, ~90-93). Its tab 13 holds placeholders.

## What every session here keeps to

- **Settled rulings are not re-asked** (list below). A ruling the code makes impossible is an owner question: stop, say what
  you found, with a recommendation. **Disagree out loud**, and **argue from the code**, never from this prompt or the plan.
- **Walk first, then draw** (memory: feedback_deep_dive_is_walk_then_stages): today's three pages on dev, then the end state,
  in one publish. An old walk is never a gate. Stage 0's captures date from 2026-12-03: recapture.
- **Lean flexible:** clubs run differently. A doubtful call goes to the owner as an ask, the flexible option recommended.
- **One spelling:** "level", "age group", "label". A time reads "8:00 a.m.".
- **Drawings are Claude Artifacts** (an HTML page, never the canvas), from the SHIPPED components at true size, **phone first**,
  in the club's own colours. Run `/design` and `/ux` BEFORE hand-off; every new sentence through `/marketing`. Open the link
  after publishing, and give the five cleanup candidates (CLAUDE.md).
- **One shared working copy.** The website project is working in the public site's files. Stage explicit paths; ask before
  any commit. **No production rows**: counts and schema only.
- **Records in the same unit of work:** the board line `team-structure` (replace its text, never add), the plan's Stage 4
  section, and a one-line pointer in the website plan.

## What the person should see differently (for the owner; confirm or correct it in the drawing)

A parent on a club's website reads the teams the same way the club reads them: level as a band, the age group said once with
its birth years, then one row per team. Today the public pages group by level but order teams by name, show no label, and the
home page and Tryouts show no age group.

## Already ruled (plan §7 unless said)

- **a** two layers: level, age group, teams. **c** one row per team on every list, public included; the age group said once.
- **b, s** the age group is read from the season's birth years; spanning years read as the older; no live season reads the
  latest. **t, AD-3** names and web addresses stay the club's words; nothing is read out of a name.
- **d, h** the word is "Level", the club names each; boys and girls go in the level's name. **i** house league keeps its own
  divisions. **o** one tryout for a whole age group is not this project.
- **n** the product never puts a level lead's name on the public site.
- **p** the public page keeps the same order; **"Born in" keeps the matching age group with both teams and marks the team
  that plays that year.**
- **r, u** a club that has not checked its age groups keeps today's order; within an age group, label order then name.
- **Tab 8** decides the list; the website project keeps the page's frame. "Tryouts open" shows only on open teams, no dash.
  The team's full name stays on its own page and title.
- **Website:** the home's order is fixed (its ask A1: Open now, games, News). Automatic "Tryouts open" posts open the club
  Tryouts page, which Open now also reads.

## What exists today (checked 2026-12-08; check again)

All three pages are built (Club Tier Stages 4b and 4c).

- **Order:** `lib/club-site-home.ts` ~169-181: levels by the club's order, teams by NAME; teams with no level go under
  **"Other teams"**. `tests/unit/team-order-guard.test.ts` holds public pages out of scope until this stage.
- **Home:** `components/public/ClubSiteHome.tsx` ~143-150: every team as a grid of doors, no "All teams" link (Club Tier
  DC-01, ruled 2026-10-19).
- **Teams:** `app/[orgSlug]/teams/page.tsx`: a phone list and a desk table. **"Born in" FILTERS to the matching teams**
  (~87-89), which is not what ruling p says, and adds a "House league" band (~125).
- **Team page** (`teams/[teamSlug]/`): no past seasons (DC-07). **Tryouts:** `app/[orgSlug]/tryouts/page.tsx`,
  `lib/club-tryouts.ts`; team sign-up under `teams/[teamSlug]/tryouts/`.

## What to do (one session, in this order)

1. **Walk today's pages on dev**, phone and computer, and capture: home, Teams, a team page, Tryouts, one team's tryout page,
   each with and without a "Born in" year.
2. **Census from code:** every public reader that lists or orders teams (include the Open now tryouts row, the footer or
   menus, the sitemap, News's team pickers if public). Per row: file:line, order, what it shows, whether it reads the checked
   mark. Say which move onto `lib/team-order.ts`.
3. **Draw the end state** of the home's Teams section, the Teams page and Tryouts: Milton (2 levels, 20 teams) and a club
   with 4 levels and a boys/girls split; a club with no levels; an unchecked club; a team with no level, no label, no live
   season; a spanning birth year; no tryouts open; "Born in" chosen.
4. **Bring the asks**, each with a recommendation. At least:
   - **The home:** keep every team as a door (DC-01, built), or a short summary that opens the Teams page? The website
     drawing's tab 13 states the need ("not 20 tiles"); no ask ruled it.
   - **"Other teams" or "No level"** on public pages (ask ai says "No level" everywhere; ask ag's order is worded for admin).
   - **Does ruling p cover Tryouts** as well as the Teams page?
   - A club that keeps house league and rep side by side: where the house league band sits.
   - A team with no live season on the public list (today: listed, with no chip and no born line).
5. **`/legal` before hand-off** if any list starts showing something about a person. No player names, ever. No coach names on
   a team list.
6. Put the two open Milton questions in the drawing's feedback slot: how the VP of Rep and VP of Select split the work, and
   whether a team keeps its players and moves up each season.

**Not in this stage:** lead names (n), a whole-age-group tryout (o), past seasons on the team page (DC-07), the trophy case,
photos, the website's tryout poster.

**Separate, found while writing this (not Stage 4's to fix):** the club's coach-names setting can list head coaches (and
assistants) without their own switch (`lib/coach-names-policy.ts` ~15-20), while Privacy 2026-12-06 ~268 says clubs can
publish "the names of coaches who choose to show theirs". No legal note on it was found. It wants `/legal`.

## The dev fixtures

- **Milton Bats** (`/milton-bats`): age list, labels and the checked mark on; 20 teams, 10 Rep and 10 Select. Owner login
  `b2cowan+owner@gmail.com` (the Milton demo password, `MILTON_DEMO_PASSWORD` in `.env.local`).
- **Unchecked club:** `uat-rep-only`. **`uat-rep-club`** is checked. Confirm which has a public site and tryouts open.
- Dev server: `npm run dev`; never restart it for routine edits.
