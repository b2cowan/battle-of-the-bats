# Team Structure — build prompt, Stage 1: the structure itself

**Rulings:** the owner ruled all 21 Stage 0 asks (a to u) **A, as recommended**, on 2026-12-03. Session A ran Stage 1's
gate on 2026-12-04; the owner ruled its three asks (4, v, w) **A** the same day by pasting the drawing's answers, and asked
to "go ahead and get me the build prompt". **That is the go for Session B below, the build.** Stages 2 to 4 have no go.
**Plan of record:** [TEAM_STRUCTURE_PLAN.md](TEAM_STRUCTURE_PLAN.md). Read §2, §3, §7 (all 24 rulings, written out),
§8 (AD-1 as revised), §6 Stage 1 and §9 before anything else. **PM brief:** [TEAM_STRUCTURE_PM_BRIEF.md](TEAM_STRUCTURE_PM_BRIEF.md).
**Drawings (binding as far as they go):**
- **Stage 1's gate drawings, the screens this build draws from:** https://claude.ai/artifact/3XT1akTWCDyxP5F8HBDDV8. Read
  the SOURCE, `.probe/team-structure-s1/src.html` (built by `node .probe/team-structure-s1/build.cjs` into
  `TEAM_STRUCTURE_STAGE1_GATE_DRAWINGS.html` beside this file, 523 KB with captures inlined; do not read that whole).
  Tabs 1 Rep teams, 2 Check your age groups, 3 Levels and age groups, 4 Add team (option A ruled), 5 coach Team settings.
- **Stage 0:** https://claude.ai/artifact/NdkBpSVh8uTAQabfaGmv8c, source `.probe/team-structure/src.html` (+ `extra.css`,
  `build.cjs`, `gen2.cjs`); the built `TEAM_STRUCTURE_STAGE0_DRAWINGS.html` is 2.3 MB, never read it whole. Tab 2 (the
  model) and tab 4's "Starting the next season" and "A team's details" are still Stage 1's; tab 9 is the census.

## What every session here keeps to

- **The 21 rulings are settled.** Do not re-ask them. A ruling the code makes impossible is an owner question: stop and
  say what you found, with a recommendation.
- **Argue from the code.** Every citation here was opened on 2026-12-04 unless marked otherwise; code moves, so open
  each one you build on first. If the code disagrees with this prompt, say so before building.
- **Nothing is read out of a team's name, ever** (AD-3). Not its age, not its level, not its label.
- **One spelling:** "Level", "age group" (two words, never hyphenated, also as an adjective: "the age group row"),
  "label". Grep for variants before introducing any; `npm run check:spelling` runs in `verify:changed`.
- **Every new sentence goes through `/marketing`.** The words on the drawings are placeholders.
- **One shared working copy.** Other sessions commit on `dev`. Stage explicit paths; check whose lines are in a shared
  file before staging it; ask the owner before any commit.
- **Schema = dictionary, same unit of work.** Migration on dev only; `DATA_DICTIONARY.md` and `npm run refresh:snapshots`
  in the same change. Production gets the migration with the promote, never before.
- **Records in the same commit as the work:** the board line (`team-structure`, replace its text, never append), the
  plan's Stage 1 section (what was built, the commit, the date), the help articles, the walk's entry in the QA ledger.
- **Re-read this file before you publish or hand off.** Another session may have edited it.

---

## Session B — Stage 1 build: levels, the club's age list, labels

Session A (2026-12-04) ran the gate: items 1–6 settled in code, `/db` on the migration, the gate drawings ruled. Its
evidence, with file and line for every claim, is the **Gate record** below; this section is what to build from it. Open
each cited line you build on before you build on it.

### What the person sees and does differently (for the owner; update it if the build changes anything)

**An owner or admin** of a club with rep teams opens Rep teams after this ships and sees one quiet line, "Check your age
groups" (gate drawing tab 1). It opens a window (tab 2) that proposes the club's age list from the birth years its teams
already carry: two-year age groups named by the older age (U11 is 10 and 11, and so on), with one-year age groups one tap
away. A club whose teams have no birth years picks a start instead: two-year, one-year, or an empty list. "Looks right"
saves it; "Change the list" opens Levels and age groups. Closing with × leaves it unchecked and the line stays. Until it
is checked, every list keeps today's order.

**Team groups become Levels**: the same groups, the same order, called Level everywhere a club reads them. One window,
"Levels and age groups" (tab 3), replaces the Team groups panel: levels, the age list and the optional labels (Purple,
White). On a phone it covers the screen; each row opens a small form; levels and labels reorder by a grip (hold to drag,
or tap for Move up and Move down). Age groups are in age order, so they don't drag.

**A team's page** loses Division; "That's U11" shows under the birth years, or the reason it has no age group, in amber;
Label is a pick from the club's list. **Adding a team** (tab 4, option A) asks for its level, label and the birth years
for its first season; giving them starts that season, so the team lands in its age group at once. Left blank, the team is
added with no season, as today. **Starting the next season** says where the team lands ("plays U13 in 2028"), suggests
its label, and shows the name read-only with a door to rename it. Once the list is checked, a team that fits no age group
lists in an "Age not set" band at the end of its level, saying why.

**A coach** of a club team sees the age group, read-only, where the club's Division showed in Team settings, and the
Overview badge always shows it (tab 5). A coach's own team outside a club keeps its typed age. **Families** see nothing
new in kind: where a club team's public page or tryout form showed its Division, it shows the age group once the club
has checked its list.

What does NOT change yet: the Rep teams board's shape and toolbar, the Level pill, every other team list (Stage 3); level
leads and email to a level (Stage 2); the public Teams page, home and Tryouts layout (Stage 4). Nobody loses anything.

### The gate's rulings this build carries (owner, 2026-12-04, plan §7)

- **4 = A — Add team starts the first season.** Add team asks "Birth years for the {Y} season": Y = the `year` most of the
  club's live seasons carry, else this calendar year, changeable in the window. With birth years, it creates the team's
  first season exactly as "Start the first season" does (`program-years/route.ts` POST: "{Y} Season", `active`, tryouts
  closed, `projectMembershipsOntoProgramYear` with its delete-on-failure, the second check, `tellClubTeamStaff`) and saves
  the birth years on it. **Extract that path into one shared server function both routes call; never a copy.** Blank =
  no season, as today. If the team is created and its season then fails, keep the team and say so ("Added, but its
  season didn't start. Start it from its page."); never delete a team the club just made.
- **v = A — the proposal.** From each team's read season (item 1 below): a team whose pair spans two or more years
  proposes that span as one age group; one-year teams are grouped two years at a time, named by the older age, choosing
  the pairing that puts the most teams inside a group (tie: the older age odd, U11, U13 …). "One-year age groups instead"
  regroups the same ages one per group. Ages no team uses are left out; the club adds them later.
- **w = A — done 2026-12-04 as a chore**, apart from this build (`updateRepTeamGroup` / `deleteRepTeamGroup` scoped to the
  club). The new and rewritten routes keep that scope: every read and write `.eq('org_id', …)`.
- **Settled at the gate, not an ask:** the coach Overview badge on a club team ALWAYS shows the age group; it is never
  compared with the team's name (AD-3). Standalone teams keep today's Division badge and rule.

### Settled in code at the gate (the Gate record has the citations)

1. **Which season:** `liveSeasonOf` (newest-created live season), else `latestClosedSeasonOf` with "No live season" — the
   board's rule, the one Team details edits. Coach screens read it server-side, never through the client's
   `resolveLiveSeason` (highest year).
2. **The age rule, in `lib/born-years.ts`:** season `year` Y, cut-off c, pair (F, T): youngest age Y − T, oldest age
   Y − F − (c is January 1 ? 0 : 1). The team's age group is the list entry holding its OLDEST age (ruling s); a
   one-sided pair reads the side given; no years, an unshowable pair, or an oldest age outside the list → "Age not set"
   with its reason ("No birth years for the 2027 season", "Born 2006, older than U19"). The lookup is a pure module
   beside `born-years.ts`; every surface calls it.
3. **One list per club**, each team read with its own sport's cut-off; a two-sport club's window shows one "Born" line
   per sport.
4. *(ruled: 4 = A above)*
5. **Until the list is checked** (`organizations.age_groups_checked_at` is null): lists keep today's order, no "Age not
   set" band, tournament entry keeps the Division step (item 9 below). Only the check window and Levels and age groups
   read the proposal.
6. **The scheduler** orders by birth years, not names: `readClubTeams` adds the two birth-year columns to the season read
   it already does; a later oldest birth year is a younger team; no birth years sorts as today's "no age" (last).

### What to build

In the order a club meets them:

1. **The migration**, exactly as the Gate record's `/db` section settled it (re-check the next number; 596 on
   2026-12-04): `rep_age_groups` (no-overlap exclusion, no display order), `rep_team_labels`, `rep_teams.label_id`
   (RESTRICT) with the same-club guard on `group_id` and `label_id`, `organizations.age_groups_checked_at`, RLS on with no
   browser grants, `service_role` granted. Apply on dev only. `DATA_DICTIONARY.md` (everything the `/db` section lists,
   including the stale lines) and `npm run refresh:snapshots` in the same change. Before applying, check the ownership
   transfer adoption path (`lib/team-ownership-transfer.ts`) against the guard.
2. **The shared read** (settled items 1–3): ages of a pair, the team's age group or its "Age not set" reason, the
   proposal (ruling v). Unit tests first.
3. **The routes:** age groups and labels (list, add, rename, re-age, delete-if-unused, label reorder) and the check
   ("Looks right" stores the list and the mark in one call). Owner or admin only, the Rep Teams module and entitlement
   gate as the groups routes have, every write scoped to the club, `writeOrgAudit` on each change and on the check.
   Refusals name what blocks them ("U13 is used by 4 teams", "Purple is on U13 Rep Purple"). The groups routes keep their
   ask-w scope and gain audit.
4. **Check your age groups** (tab 2): the quiet line on Rep teams for an owner or admin while unchecked; the window,
   phone and computer, as drawn.
5. **Levels and age groups** (tab 3) replacing `TeamGroupsSection`: reuse `ReorderList` / `ReorderRow`
   (`components/admin/tournament/ReorderList.tsx`) and `ClubRow as="button"` doors (`RepKit.tsx` ~141; exemplar
   `SignupFormScreen.tsx` ~199), `KitDialog` forms, the shared Saved pill. The level form says what a level limits
   (parked S2-07). No "Run by" (Stage 2). The "Team groups" button becomes "Levels and age groups".
6. **Team details:** Group → Level; Division gone on a club team; "That's U11" or the amber reason under the birth
   years; Label ("None" first). A label already used in that level and age group is refused by name.
7. **Add team** (ruling 4): Level (absent in a one-level club), Label, birth years for the {Y} season with "That's
   U13"; Division gone; Description stays on the team page; the label clash refused by name; the team limit as today.
   The success message no longer tells the club to start the first season when it has.
8. **Start next season** (Stage 0 tab 4): where the team lands under each path, the label suggested by birth year
   (editable, a clash refused by name), the name read-only with "Rename it on the team page". The roll stops writing
   `division` for a club team (`lib/rep-season-rollover.ts` ~429–440; both seasons routes' `currentDivision`;
   `SeasonDialogs.tsx` ~107). Standalone teams keep today's roll, `StartNextSeasonModal` and `lib/season-roll-path.ts`.
9. **Tournament own-team entry** (`lib/own-team-division-match.ts`): the NAME step (a division name found inside the
   team's name) goes now, for every club (AD-3). Until the list is checked, the Division step stays. Once checked, a club
   team matches on its age group: a division whose name is the age group's name, else the one division whose `maxAge` is
   the age group's oldest age; anything else picks nothing. A team with no age group says "Set its birth years to enter".
10. **The scheduler** (settled item 6); `ageOf` deleted with its tests rewritten; `scripts/check-club-money-arithmetic.mjs`
    updated to match.
11. **Permits' `sortByAge`** (`PermitWindows.tsx` ~658) stops reading a "U11" out of booking names: a rep team's booking
    sorts by its birth years, anything else keeps today's place (last).
12. **"Age not set"** as the last band of its level on today's Rep teams board, once checked (tab 1).
13. **Coach Team settings and the Overview badge** on a club team (tab 5): the age group read-only, read server-side.
14. **Every other `division` reader on a club team** — show the age group (once checked) or nothing; standalone teams
    keep the text. The census, with the disposition to start from:
    Rep teams list sub-line (`rep-teams/page.tsx` ~320), Rename team URLs badge, Past seasons and team history (each
    season reads ITS OWN birth years), the public team page meta line (`lib/club-team-page.ts` ~42), public Teams
    (`teamRowDivision`, `lib/club-site-home.ts` ~188), the tryout form badge (`TryoutRegisterView.tsx` ~50), the
    tournament registrations rep-link picker (`registrations/page.tsx` ~417, 1728), `lib/team-org-links.ts`: the age
    group. The admin team POST and PATCH stop writing `division` for a club team. Standalone only, unchanged:
    `lib/basic-coach-teams.ts`, `lib/team-checkout.ts`, `lib/team-workspace-provisioning.ts`, the coach Team settings
    input. Migrations 536/540 (make a club for a meeting) still write `division`: harmless text, leave them. Report
    each one you changed and each you left, with the reason.
15. **The Milton seed** (`scripts/prospect-demo.milton.config.mjs`, `scripts/lib/prospect-demo-rep.mjs`): the age list
    U11–U19 two-year, labels Purple and White in that order, each team's `label_id` from its side, the checked mark set,
    and stop writing `division`. Names stay. (The riverdale demo is retired; nothing to do.) Run it on dev only with the
    owner's go, never mid-walk.

### Tests and checks

Unit tests: the age rule (January 1 and September 1, a one-year pair, a span, one-sided pairs, none, unshowable, outside
the list, older-of-two); the season choice (live, two live → newest created, none → latest closed); the proposal (Milton's
one-year teams → U11…U19; one-year switch; a spanning team; no birth years); the label clash; Add team with and without
birth years (season created through the shared path, staff told; blank = none). Guards: nothing reads an age or level out
of a team's name (`ageOf` gone, `sortByAge` and the own-team NAME step gone; a grep guard for `U\s*\d` / `\d+\s*U` regexes
over team names in `lib/`, `app/`, `components/`), the migration's grants and same-club guard, every new route scoped by
`org_id` and audited. Update the guards that pin `division` and group words: `club-schedule-engine`,
`club-schedule-parts`, `club-schedule-bill`, `club-stage7b-add-our-teams`, `club-stage4b2a`, `season-roll-path`,
`club-stage4c2-*`, `club-stage4b2b-guard`, `club-stage2-screens-guard`, `club-stage2-server-guard`.
`npm run verify:changed`; `npm run typecheck`; `npm run check:spelling` ("age group" never hyphenated).

### Not in this session

The board as one row per team, the Level pill, Tools, the season said once, money on the phone, the pickers (Stage 3).
Level leads, "A level" email, Manage member (Stage 2, `/legal` again on its prompt). The public Teams page, home and
Tryouts layout (Stage 4, with Club Website Enhancements). Playing up (ruling b took A, not D). One tryout per age group
(ruling o, backlog). Undoing a roll (not built, by ruling).

### Close

`/marketing` on every new sentence (record them in the plan's §10). `/simplify` (a new shared read, two new windows, a
shared first-season path), then `/review`. `/docs` for every help article whose screen changed (Rep teams, the team page,
Add team, Start next season, coach Team settings). `/legal`: not needed unless the build changes what is collected about
people or what a family sees; Add team starting a season sends the staff the same notice "Start the first season" sends
today, so say so and confirm. `npm run verify:changed`; `npm run typecheck`. Restart the dev server (new files, shared
modules, migration). Write the owner's walk as a checkable artifact: exact logins, Milton on dev for the checked state,
and a second dev club still unchecked with one team that has no birth years (choose it from dev data and name it), and
add its section to the QA ledger. Replace the board line, add Stage 1's record to the plan (what was built, the commit,
the date). Hand off in the owner's language and ask before committing. Prod: the migration goes with the promote.

### Gate record (Session A, 2026-12-04; every line opened in code unless marked)

**Corrections to this prompt, found in code:**
- "Two seasons open in the autumn" is not today's behaviour. Start next season inserts the new season live and closes
  the old one in the same call (`lib/rep-season-rollover.ts` ~284, ~549); a club team that already has two open is
  refused (`decideStrayOpenSeasons`, `lib/season-live.ts:69`); the first-season POST refuses once any season exists
  (`program-years/route.ts:47`). Two live seasons exist only as residue (an old Draft, a roll whose last step failed).
- A season has a `year` column (`UNIQUE(team_id, year)`) and no start or end date. "The season's year" is `year`.
- `rep_teams.age_group` does not exist on dev or prod (mig 093 renamed it to `division`); the migration file misleads.
- The riverdale demo was retired 2026-11-26 (`2c8ead6b7`); item 12 is the Milton seed only.
- Milton's teams each carry ONE birth year (Purple 2016, White 2017; `prospect-demo-rep.mjs:307`). Production's two
  clubs' live seasons carry none. Birth years alone cannot tell "U11 = 10 and 11" from one-year groups: see item 2.
- Name parsing the census missed (all against AD-3): tournament entry's second step looks for a division name INSIDE
  the team name (`lib/own-team-division-match.ts:18`); Permits sorts bookings by a "U11" in the booking's name
  (`PermitWindows.tsx:658`, `sortByAge`); `lib/season-roll-path.ts:114` `nextAgeDivision` parses `division` (stays for
  standalone teams only once rollover stops writing `division` on club teams).
- Other `division` readers the census missed: Rep teams list sub-line (`rep-teams/page.tsx:320`), the tournament
  registrations rep-link picker (`admin/tournaments/registrations/page.tsx:417, 1728`), the team POST/PATCH, both seasons
  routes (`currentDivision`), `SeasonDialogs.tsx:107`, `StartNextSeasonModal.tsx:186` (standalone).
- ⚠ Defect (pre-existing, owner question): renaming or deleting a team group checks only its id, not its club
  (`lib/db.ts:3164-3192` via `groups/[groupId]/route.ts`): an owner or admin of any club can rename another club's group,
  or delete an empty one. Same class as ask q.

**Items 1–6, settled:**
1. **Which season:** the board's rule, `liveSeasonOf` (newest-created live season), else `latestClosedSeasonOf` ("No live
   season"). The board (`lib/club-team-board.ts:269`), Team details' birth-year boxes (`page.tsx:200`), the season PATCH
   guard, Start next season (`seasons/route.ts:130`) and the scheduler (`club-schedule-server.ts:260`) all use it, so
   the age group always reads the season whose birth years Team details edits. Not an owner question. The coach
   client's `resolveLiveSeason` picks the highest `year` (`lib/coach-season-view.ts:69`) and differs only on residue;
   coach Team settings will read the age group SERVER-side with the board's rule.
2. **The age rule** (in `lib/born-years.ts`, beside `bornFitsDate`): with season year Y and cut-off c, a pair (F, T)
   holds ages **Y − T (youngest) to Y − F − (c is Jan 1 ? 0 : 1) (oldest)** — the age each cohort reaches on the day
   before the cut-off in year Y. Checked: Jan 1, 2027, born 2016 → 11 (U11, matching Milton's seed); Sep 1, 2027,
   Sep 1 2015 – Aug 31 2016 → 11. The team's age group = the entry holding its OLDEST age (ruling s); a one-sided pair
   reads the side given; no years, an unshowable pair, or an oldest age outside the list → "Age not set" with the reason.
   **The proposal** ("Check your age groups") cannot read pairing from one-year teams, so it proposes **two-year
   groups named by the older age** (U11 = 10 and 11), covering the ages the teams use, with one-year groups one tap
   away; a team whose own pair already spans two years proposes that span. New ask for the owner (v).
3. **One list per club:** holds. 0 production clubs run rep teams in two sports (dev: 1 test club). Each team reads its
   own sport's cut-off; the list stores ages, not years, so one list serves both. In a two-sport club the window's
   "Born" column shows one line per sport.
4. **Add team and the first season — OWNER QUESTION (asked with the drawings).** A first season is not just a
   container: it writes the team's coach rows from its memberships and tells the staff (`program-years/route.ts:84,114`),
   opens the coach portal for them, and turns on roster, schedule, tryouts and birth years (each shows "No season yet"
   without one). It creates no budget, fee, tryout or money records and does not touch the team limit. For a NEW team
   none of that reaches anyone (no staff yet, tryouts start closed). Recommended A: Add team asks "Birth years for the
   {Y} season" (Y = the year most of the club's live seasons carry, else this year, changeable) and, when given, creates
   the same record "Start its first season" creates ("{Y} Season", active, tryouts closed); blank = no season, as today.
   B: Add team keeps Level and Label; the first-season window gains the birth years.
5. **Until the list is checked:** marked by `organizations.age_groups_checked_at` (an empty list is a valid choice).
   Every list keeps today's order, no "Age not set" band, tournament entry keeps today's match. Only Check your age
   groups and Levels and age groups read the proposal. Closing the check with × leaves it unchecked; it does not reopen
   by itself, and Levels and age groups says the list is not checked yet.
6. **Scheduler ages:** `ageOf` is used only to order (tie-breaks youngest first, "Youngest earliest", the younger half);
   nothing needs a named age group. `readClubTeams` already loads the live season: add the two birth-year columns and
   order by the oldest birth year (later = younger). House league never went through it (`age: null`).

**`/db` (2026-12-04), migration design — accepted with changes:**
- `rep_age_groups` (id, org_id → organizations CASCADE, name trimmed 1–20, youngest_age, oldest_age smallint, CHECK
  `youngest_age BETWEEN 1 AND 30 AND oldest_age BETWEEN youngest_age AND 30`, created_at). UNIQUE (org_id, lower(name)).
  No overlap, in the database: `EXCLUDE USING gist (org_id WITH =, int4range(youngest_age, oldest_age, '[]') WITH &&)`
  (btree_gist is on dev and prod). **No display_order**: the ages are the order (youngest first).
- `rep_team_labels` (id, org_id → organizations CASCADE, name trimmed 1–20, display_order int NOT NULL DEFAULT 0,
  created_at). UNIQUE (org_id, lower(name)).
- `rep_teams.label_id` → rep_team_labels ON DELETE RESTRICT (named constraint) + index. One BEFORE INSERT OR UPDATE OF
  org_id, group_id, label_id trigger refusing a level or label from another club (0 cross-club group links on dev 43/81
  or prod 0/2, 2026-12-04). Check the ownership-transfer adoption path against it when building.
- `organizations.age_groups_checked_at timestamptz NULL`.
- RLS on, **no policies, no anon/authenticated grants**, `service_role` granted (all reads and writes are server
  routes scoped by `org_id`). Not a copy of `rep_team_groups`' member policy, which ignores member status (dictionary ~272).
- "In use" for an age group is derived, refused in the API with the team names. A label in use: refused by name, RESTRICT
  as the backstop.
- Audit: `writeOrgAudit` on every create, rename, delete and reorder of levels, age groups and labels, and on the check.
- Dictionary: both tables; `label_id`; the guard; the checked mark; `rep_team_groups` as levels; `division` as a
  standalone team's text; the naming trap (`age_groups` → `divisions`, `rep_teams.age_group` → `division`, both mig 093);
  stale lines ~3494 (`getActiveRepTeamCount` is gone), ~3564 (line ref), ~3610 (tryout gate = `publicTryoutSeasonOf`),
  ~327 (a group limit grants reading only). Next migration number 596 at the time of writing; re-check before writing.

**Gate drawings (2026-12-04):** https://claude.ai/artifact/3XT1akTWCDyxP5F8HBDDV8, built page
`TEAM_STRUCTURE_STAGE1_GATE_DRAWINGS.html` beside this file, source `.probe/team-structure-s1/` (`node
.probe/team-structure-s1/build.cjs`). Tabs: 1 Rep teams in Stage 1 (before the check / once checked), 2 Check your age
groups, 3 Levels and age groups, 4 Add team (A and B), 5 coach Team settings, 6 Asks (4, v, w). `/design` run and
applied before hand-off (reorder = a 44px grip on the phone, held to drag or tapped for Move up / Move down; "Age not
set" an ordinary band with amber reasons; no resting "Changes save as you go" line; the toolbar unchanged until Stage 3).
- Settled here, not an ask: the coach Overview badge today hides the Division when the name already says it
  (`coaches/teams/[teamId]/page.tsx:932`). On a club team the age-group badge ALWAYS shows; it is never compared with
  the name (AD-3). Standalone teams keep today's Division badge and its rule.
- **Ruled A, all three, 2026-12-04:** 4 (Add team starts the first season), v (the two-year proposal), w (the cross-club
  group rename/delete fixed now as a chore; done the same day). Written out in the plan's §7 and in Session B above.

### Progress (tick as you go)

Session A (the gate):
- [x] Plan, rulings and drawing source read; every lead built on opened (2026-12-04)
- [x] Items 1–6 settled in code (2026-12-04, Gate record)
- [x] `/db` on the migration design (2026-12-04, Gate record)
- [x] Gate drawings published through `/design`; asks 4, v, w ruled A (2026-12-04)
- [x] Ask w's chore done (2026-12-04): group rename and delete scoped to the club, guard test added

Session B (the build):
- [x] This prompt, the plan's §7 and the gate drawings' source read; every citation built on opened (2026-12-04)
- [x] Migration on dev, dictionary, snapshots (596, applied to dev 2026-12-04; label link deferred after `/review`)
- [x] Built (items 1–15; item 15 the Milton seed updated, NOT run: owner's go)
- [x] `/marketing`, `/simplify`, `/review`, `/docs` (2026-12-04; `/review` found one Critical, fixed)
- [x] Checks run; dev server restarted (typecheck clean; unit suite green but 4 other-session failures; `check:layout` skipped: stale fixtures)
- [x] Walk written and in the ledger (§623, https://claude.ai/artifact/AfXMeq4ZaQCbGAALcc3twx)
- [x] Board line and plan record updated
- [x] Owner's word to commit; committed 2cf6acb96 (2026-12-04)
