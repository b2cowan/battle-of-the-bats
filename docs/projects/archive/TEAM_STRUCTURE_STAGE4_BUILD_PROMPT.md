# Team Structure — build prompt, Stage 4: the public Teams page, the club home's Teams section and Tryouts

**Rulings:** Stage 4 gate asks **S4-1 to S4-7** (2026-12-08, all A as recommended), standing on Stage 0's **a–u** (above
all b, c, p, r, s, t, u) and Stage 3's **ag–ao** (the one order, ruling an's "age group or Division"). Written out in the
plan's **§7b** — that entry is the record; this prompt is how to build it.
**The go:** the owner asked for this prompt on 2026-12-08 ("write the build prompt now"). **That is not a go to build.** A
build session starts only when the owner starts one; if you were not told to build, stop and ask.
**Plan of record:** [TEAM_STRUCTURE_PLAN.md](TEAM_STRUCTURE_PLAN.md) (§6 Stage 4 holds the gate record and census; §7b the
rulings). **PM brief:** [TEAM_STRUCTURE_PM_BRIEF.md](TEAM_STRUCTURE_PM_BRIEF.md).
**Drawing (binding for what is on a row and in what order; its words are placeholders):**
https://claude.ai/artifact/2HG1xkvStaEkXU4TTr56vr — tab 2 the Teams page (phone, computer, Born in 2014), tab 3 the home
(option A, Milton, Riverdale, Northside), tab 4 Tryouts (phone, Born in 2017, the computer table with When), tab 5 other
clubs (four levels, no levels, unchecked, the undated team, the five edge rows), tab 6 the census, tab 7 the Level pill.
Source `.probe/team-structure-s4/build.cjs` (the built HTML is ~640 KB of inlined pictures: never read it whole).

## What every session here keeps to

- **Settled rulings are not re-asked.** Something the code makes impossible, or something this prompt could not know, is
  an owner question: stop and say what you found, with a recommendation (lean flexible).
- **Argue from the code.** Lines marked ✔ were opened on 2026-12-08; the rest came from a helper's census and are leads.
  Open each one you build on first. If the code disagrees with this prompt, say so before building.
- **Draw from the shipped components**, never the drawing's pixels: the club-site list (`components/public/ClubKit.module.css`),
  the Born in pill, the club screens' Level pill. The club's colours come from `ClubFrame.module.css`'s `--club-*` roles.
- **Nothing changes before a club checks its age groups** (rulings r, ah): until `age_groups_checked_at` is set, the public
  pages keep today's order (level, then name with numbers in order), full names, the born line, and "Born in" keeps
  FILTERING (there is no age group to keep). The Level pill (S4-7) is the one exception: it reads levels, not ages, so an
  unchecked club with two or more levels gets it too.
- **No person on a list.** No player names, no coach names, no lead's name (ruling n). `/legal` is not needed for this stage;
  if a list starts showing anything about a person, stop: it is.
- **Every new sentence goes through `/marketing`** (record them in the plan's §10). One spelling: "level", "age group",
  "label". `npm run check:spelling`. A time reads "8:00 a.m." (`formatTime`).
- **No migration is expected.** The order is read each time. If one turns out to be needed, stop: it is an owner question.
- **One shared working copy.** The website project works in the same public files. Stage explicit paths; ask the owner
  before any commit. **No production rows**: counts and schema only.
- **Records in the same commit as the work:** the board line `team-structure` (replace its text, never add), the plan's
  Stage 4 record, the help articles (`/docs`), the walk's QA ledger entry. **Re-read this file before you publish or hand off.**

---

## What a family sees and does differently (for the owner; update it if the build changes anything)

**The Teams page reads the way the club reads its teams.** The level is a band ("REP"), the age group is said once beside
its teams with its birth years ("U11 · Born 2016–2017"), then one row per team reading its label ("Purple", "Born 2016").
A team with no label reads its full name. On a computer it is a table: Age group · Team · Tryouts.

**"Born in" keeps the age group and marks the team for that year**, instead of hiding its sister team. Under Born in 2014,
U13 Purple and U13 White both show in each level; Purple is tinted and its year is bold. A team with no birth years comes
after the matches under one plain line. A house league family who opens Teams with no year picked sees one line pointing
them to House league.

**A Level pill sits beside "Born in"** when the page holds two or more levels: tick one or several ("Girls AAA, Girls AA"),
the list narrows, and the address keeps the choice so a shared link opens the same way. On a phone the boxes rise in a
sheet, as on the club's own screens.

**Tryouts reads the same way**, with the tryout's day and place; on a computer it becomes a table with a When column.
*(As built, 2026-12-08: the When column, and the Age group column on both pages, are drawn only while some team on the
page fills them, so a club whose open teams have no days entered, or whose teams carry no birth years, gets no column of
empty cells.)*

**The home's Teams section** becomes one line per level ("Rep · 10 teams · born 2008–2017", a chip when that level's
tryouts are open) and an "All teams" link, instead of 20 tiles. Each line opens the Teams page at that level.

**A club that hasn't checked its age groups** sees nothing new on Teams and Tryouts except the Level pill. *(As built,
2026-12-08, per S4-1: its home DOES get the level lines when it has levels; only a club with neither levels nor checked
age groups keeps the tiles. Walk §643 question 1 asks the owner to confirm.)* Also as built: a Level tick hides the House
league band that a Born in year adds (§643 question 2); the address spells a level by name (`?level=girls-aaa,girls-aa`,
"other" for Other teams). Back undoes a pick on a computer only (owner ruled 2026-12-08, plan §7b):
on a phone the address is replaced.

---

## Session 1 — the one order on the public site, and the Teams page

### What to build

1. **The public readers move onto the one order (ruling ag).** ✔ `lib/club-site-home.ts:163-181` `clubTeamBands` bands by
   the club's level order and then sorts each band by NAME (`byName` ~:172); its callers are ✔ `lib/club-public-teams.ts:77`
   `readClubTeams` (the home and the Teams page), `app/[orgSlug]/tryouts/page.tsx:106`, and `lib/club-open-now.ts:68` (the
   band names in the home's Open now row). Replace the name sort with the one order: `lib/team-order.ts` (`compareTeamPlaces`
   ~:65, `bandTeams` ~:118) fed by `lib/team-order-server.ts:59` `readTeamPlaces` (server-only; `PlaceTeam` needs `id`,
   `name`, `groupId`, `labelId`). So the public readers must carry each team's **id and label id** (Tryouts does not today,
   see Session 2). Before the club checks, the one order already reads level then name (ruling ah): Milton's visible order
   should not move, only the shape. "Other teams" stays the public word for no level (**S4-2**): ✔ `bandTeams` leaves that band
   unnamed (`level: null`, key `LEVEL_NONE`) and each screen words it, so the public pages say "Other teams" where the
   club's screens say "No level". Likewise its "age not set" age band draws an EMPTY age cell here, never the words.
   Open now's line keeps its day ranges grouped by level; only its source changes.
2. **The guard reaches the public site.** ✔ `tests/unit/team-order-guard.test.ts:42` scans only `app/[orgSlug]/admin`,
   `app/api/admin`, `components/admin` and `lib`, so a public page could sort teams on its own unseen. Add the public pages
   (`app/[orgSlug]` outside `admin`) and `components/public` to the roots, and remove the exception at ✔ ~:91
   (`lib/club-site-home.ts`, "the public site (Stage 4)") once its `byName` is gone. Keep `lib/directory.ts` (the sitemap's
   addresses, "notAList"). `lib/family-view.ts` (~:70, "a family's own view (Stage 4)") is the signed-in family's view, not
   these pages: leave its exception, re-worded so it no longer says Stage 4, and tell the owner it is still open.
3. **The Teams page's rows (tab 2, ruling c).** `app/[orgSlug]/teams/page.tsx`: phone list ~:110-138, desk table ~:141-181.
   For a checked club: the level band; the age group said once (phone: a short "U11 · Born 2016–2017" line under the band;
   computer: a spanning Age group cell, 136px, not a door); each row the team's **label** with its own born line; a team with
   no label reads its full name. **The full name stays on the row** for find-in-page and a screen reader (visually hidden
   beside the label, or the row's accessible name), and stays the title of the team's own page. The Tryouts column shows the
   chip only on an open team, no dash (tab 8 of Stage 0). The row's line today is `joinSub([t.born.line, t.division])` (~:90)
   with `division` from ✔ `lib/club-public-teams.ts:56-72` (`ageOrDivision`): for a checked club the age moves to the age
   cell and leaves the row's line.
4. **The edge rows (tab 5's five pins).** No label → full name. Spanning years → the older age group (ruling s, already in
   the read). **No live season (S4-5):** listed in its place, read from its latest season (ruling b), with no born line and
   no chip. **No birth years at all:** last in its level, an empty age cell, never the admin's "Age not set". **No level:**
   "Other teams" (S4-2).
5. **"Born in" marks instead of filtering (ruling p).** Today ✔ `bornPickOf` ~:81-85 and the filter ~:87-91 drop every team
   that doesn't fit the year (`keepsBornYear`, `lib/club-born-public.ts:45`). For a checked club: keep each AGE GROUP that has
   a team fitting the year, with all its teams; mark the fitting team(s) (the row tinted with the club's edge wash,
   `color-mix(in srgb, var(--club-edge) 15%, var(--club-card))`, its year bold, `aria-current="true"`). The count line
   (~:105, `bornPlacesSentence`) still counts only the teams that fit, plus the house league division. **S4-6:** a team with
   no birth years shows AFTER the matches, under one plain line ("The club hasn't listed birth years for these teams yet."),
   in its own level band, not counted as a place. An unchecked club keeps today's filter.
6. **House league (S4-4).** Under a Born in pick, the house league division stays a last band, as today (phone ~:125-137,
   desk ~:165-179). With no pick, one quiet line under the count: "Looking for house league? See House league." linking to
   the club's House league tab, only when the club has house league on its site.
7. **Anchors for the home.** Each level band gets a stable anchor (from the level's id, not its name) so the home's level
   lines can open the page at that band (Session 2).
8. **Tests:** the shape per state (checked / unchecked / no levels / one level), the five edge rows, Born in marking with
   the count, S4-6's line, S4-4's line present only without a pick, and the guard. Pin today's unchecked output before
   changing anything, so "nothing changes" is proved, not claimed.

---

## Session 2 — Tryouts and the home's Teams section

### What to build

1. **Tryouts carries the team (S4-3).** ✔ `lib/club-tryouts.ts:124-134` `ClubTryoutTeam` has no team id (the season row
   has `team_id`, ~:25, :46); `readClubTryouts` ~:166-169 via `tryoutTeamsOf` ~:137-159. Carry the team's id and label id
   through, read the places with `readTeamPlaces`, and band with the one order. Tryouts reads no age group today; the single
   team's tryout page already does (`lib/public-tryout.ts:65`, `ageOrDivision`) — use the same answer.
2. **Tryouts rows (tab 4).** The same shape as the Teams page. The level band keeps its day range ("REP · SEP 7–9",
   `bandHeading` ~:126). Phone rows: the label, then "Born 2016", then the day and place. **Computer:** a table, Age group ·
   Team · When (the day over the place) · Tryouts, so no row carries three facts on one line; "Not open yet" is a neutral
   chip. **The season said once:** when every team on the page recruits for the same season, the line under Born in says
   it ("Rep teams for the 2027 season") and the rows drop it; when two seasons are open at once, the page line has no year
   and each row keeps its own. **No visible page title** (it is screen-reader only today, ✔ ~:115; the lit tab names the
   page). "Nothing open" keeps today's sentence.
3. **Born in on Tryouts marks (S4-3 = ruling p)**, exactly as on the Teams page (the sign-up never checks the birth year,
   so the sister team is a real choice). Born in today ~:103-105.
4. **The home's Teams section (S4-1).** ✔ `components/public/ClubSiteHome.tsx:143-162` draws every team as a tile (DC-01,
   ruled 2026-10-19), and its comment at ~:146-147 rules out an "All teams" link. **S4-1 replaces that ruling:** rewrite the
   comment to cite S4-1. The section becomes one line per level, in the club's level order: the level's name; "N teams ·
   born YYYY–YYYY" (the youngest to oldest birth year of its teams' live seasons); a chip naming the age group when exactly
   one of the level's age groups has tryouts open ("U11 tryouts open"), "Tryouts open" when several, none otherwise; the
   whole line a door to the Teams page at that level's anchor. "All teams" in the section head (the head link News uses),
   opening the Teams page at the top. **A club with no levels:** one line per age group ("U11 · 2 teams · born
   2016–2017"). **Neither levels nor checked age groups:** today's short list of its teams. The prop today is
   `teamBands: TeamBand<HomeTeam>[]` (~:82) from `lib/club-home-data.ts:106,168`; give the section what its lines need
   (counts, birth-year range, open age groups) from the server, not worked out in the component. The home's ORDER of
   sections is the website project's and does not move.
5. **Tests:** the line per level with each chip case, no levels, neither, the anchor link, Tryouts' shape and When column,
   the season said once vs two seasons, Born in marking on Tryouts.

---

## Session 3 — the Level pill (S4-7)

### What to build

1. **One pill, the club screens' own.** The admin Level pill is `components/admin/kit/club/LevelPill.tsx` over
   `components/coaches/MultiSelectDropdown.tsx` (several at once, quiet at rest, names up to three then "N selected",
   "Type to find" past seven, its phone sheet via `usePhonePillSheet` and `SheetFrame`). The helper's census found it
   portable to the public site: the filter-group context defaults to none, and `ClubFrame.module.css` already sets the
   sheet's variables (`--coach-foot-clear: 0px` ~:99, `--home-card`, `--home-line-strong`); `--sheet-dim` is global.
   **Verify that on a phone before building on it.** Reuse `levelChoices` / `rowsForLevels` / `offeredTicks` /
   `nextLevelPick` (`lib/team-order.ts` ~:285-331, safe in the browser). Do not fork a public copy of the pill.
2. **Where it shows.** Teams and Tryouts, beside Born in, only when the teams on THAT page span two or more levels (or
   some in a level and some in none). Choices: the club's levels with teams on the page, in the club's order, each with its
   count; "Other teams" (the public word, S4-2) when a team has no level; **never** House league (not a level) or Archived
   (never public). Checked and unchecked clubs alike.
3. **In the address, not on the device.** The admin pill remembers per person on the device; the public pill does not
   remember at all. The choice rides in the address beside `?born=` (✔ `components/public/BornInPill.tsx:35`,
   `bornPickHref` `lib/club-born-public.ts:92`), so a shared link opens filtered and Back undoes a pick. A level renamed or
   removed must not break a shared link: an unknown value is dropped and the rest stand (nothing left → All levels). Choose
   the value's spelling in the build (the level's id is stable; a readable one is nicer) and say which you chose.
   ⚠ **The sheet trap:** MultiSelectDropdown's own note says a tick lands while the sheet's Back step still stands, so
   `onChange` must not navigate (`router.replace` there can be lost when the sheet closes; SingleSelectDropdown holds its
   pick for that reason). Narrow the list in the browser as ticks land, and write the address when the sheet closes or
   on the computer's panel closing. Test Back on a real phone width.
4. **Both pills apply together.** Level narrows first; Born in then keeps and marks within what is left (ruling p still
   marks). The count line, narrowed: the club screens' wording ✔ `lib/team-list-words.ts:32` `narrowed` ("Girls AAA and
   Girls AA, 5 of 9 teams"); with a year as well: "1 place in Girls AA for a player born in 2016" (placeholder, through
   `/marketing`). **Nothing left** (new: Born in alone offers only years some team plays, so it never empties a page): one
   line saying so and "Show all levels", which clears the Level pick and keeps the year.
5. **The home's level lines still scroll**, they do not tick the pill (tab 7 note 10, not objected to).
6. **Tests:** pill absent at one level, present at two; choices and counts; Other teams; no House league; the address
   round-trip (shared link, unknown value dropped, Back); both pills; nothing left.

---

## After the build (every session)

- `npm run verify:changed`; `npm run typecheck` (shared modules change); the guard test.
- `check:layout --changed` on the touched public screens (never a whole-product sweep on the dev server).
- `/review` (offer it), `/simplify` only if a new abstraction appears.
- `/docs`: the help articles that describe the public Teams page, Tryouts or the home's Teams section (search
  `lib/help-content` for "Teams page", "Born in", "tryouts").
- **One walk for the stage** (a checkable Artifact with a Copy summary, 20–50 boxes, one action per step, exact logins):
  Milton (checked, two levels, Rep U11 tryouts open), Lakeshore (`uat-rep-only`, unchecked: nothing changes but the Level
  pill), UAT Rep Club (checked, "Other teams"), phone 390px and computer; Born in on both pages; the Level pill with a
  shared link; the home's lines. Add the QA ledger entry.
- Records: the board line, the plan's Stage 4 record (built, the commit, the walk), the PM brief if the outcome moved.

**Not in this stage:** lead names (n), a whole-age-group tryout (o), past seasons on a team page (DC-07), the trophy case,
photos, the website's tryout poster, the signed-in family's own view (`lib/family-view.ts`).

## The dev fixtures

- **Milton Bats** (`/milton-bats`): checked, labels Purple/White, 20 teams (10 Rep, 10 Select; the §636 U9 walk team was
  archived 2026-12-08). Rep U11 tryouts open. Owner `b2cowan+owner@gmail.com` (`MILTON_DEMO_PASSWORD` in `.env.local`).
- **`uat-rep-only`** (UAT Lakeshore Lynx): unchecked, public site on, its undated "10U Development" team.
- **`uat-rep-club`**: checked, a team with no level ("Other teams"), no born lines (no season gives birth years), nothing open.
- No fixture has three or more levels; the Level pill's walk at two levels (Milton) is enough to prove it, or add a level
  on dev through the app as the owner (audited), never by hand in the database.
- Dev server: `npm run dev`; never restart it for routine edits.
