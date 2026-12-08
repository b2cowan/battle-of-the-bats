# Team Structure — build prompt, Stage 3b: every admin team list in one order

**Rulings:** Stage 3 gate asks **ag–ao** (2026-12-06, all A as recommended), standing on Stage 0's **a–u** (above all c,
e, f, g, r, s, u) and walk §623 call 5 (rename "No group" with Stage 3). Written out in the plan's §7. The owner asked for
this prompt on 2026-12-06 ("go ahead with the build prompt"); **that is the go for this build, Stage 3b, once Stage 3a
is committed** ([TEAM_STRUCTURE_STAGE3A_BUILD_PROMPT.md](TEAM_STRUCTURE_STAGE3A_BUILD_PROMPT.md)). If 3a is not
committed when you start, stop and say so.
**Plan of record:** [TEAM_STRUCTURE_PLAN.md](TEAM_STRUCTURE_PLAN.md) (§7 ag–ao; the Stage 3 gate record with the census).
**PM brief:** [TEAM_STRUCTURE_PM_BRIEF.md](TEAM_STRUCTURE_PM_BRIEF.md).
**Drawing (binding as far as it goes):** https://claude.ai/artifact/EAmzUZZVPvSodqMyBYcSSu — tab 2 the order, tab 3 Rep
teams (desktop, phone, the Level pill), tab 4 Accounting and New allocation, tab 5 schedules and the permit strip, tab 6
every other list (its table is this build's checklist), tab 7 Riverdale (four levels, spanning years, before checking, the
mid-season edges), tab 8 a level lead. Saved copy `TEAM_STRUCTURE_STAGE3_GATE_DRAWINGS.html` (1.1 MB of inlined
pictures: never read it whole; find a tab by `data-panel="board"` and read that section).

## What every session here keeps to

- **Settled rulings are not re-asked.** Something the code makes impossible, or something this prompt could not know, is
  an owner question: stop and say what you found, with a recommendation.
- **Argue from the code.** Lines marked ✔ were opened on 2026-12-05; the rest came from the gate's census and are leads.
  Open each one you build on first. If the code disagrees with this prompt, say so before building.
- **Draw from the shipped components**, never from the drawing's pixels. The drawing is binding for what is on a row and
  in what order; its words are placeholders.
- **Every new sentence goes through `/marketing`** (record them in the plan's §10). One spelling: "level", "age group",
  "label", "No level". Before adding a word, grep for its other spelling. `npm run check:spelling`.
- **Nothing new before a club checks its age groups** (rulings r and ah): until `age_groups_checked_at` is set, a list
  orders by level then name (numbers in order), shows Division as today, and has no Age column, no age line, no label step.
- **The server is the guard.** A lead's list is narrowed on the server before it is ordered (✔ "No level" never reaches a
  lead); the order never widens what anyone reads.
- **One shared working copy.** Stage explicit paths; ask the owner before any commit. Other sessions' files are in the tree.
- **No migration is expected.** The order is read each time; nothing is stored on a team. If one turns out to be needed,
  stop: it is an owner question.
- **No production rows.** Counts and schema only.
- **Records in the same commit as the work:** the board line (`team-structure`, replace its text), the plan's Stage 3b
  record, the help articles, the walk's QA ledger entry. **Re-read this file before you publish or hand off.**

---

## What the person sees and does differently (for the owner; update it if the build changes anything)

**Every list of teams on the club side reads the same way.** Levels in the club's order (the order set in Levels and age
groups), then age groups youngest first, then the club's labels in their order, then the name, so U9 comes before U17
everywhere. Today the same twenty teams come out nine different ways, all by the team's name.

**Rep teams:** one row per team. The level is a band ("Rep", with "Run by Chris Navarro, VP of Rep" when someone runs it);
the age group is said once beside its teams; the row is the label with its colour swatch, the coach, players, next event,
the record, and the money. The season is said once above the list; a team whose season differs carries a chip. Rows are
about half as tall. On a phone: the band, a short age line, then a row per team showing overdue in red, otherwise owing.
The Level pill narrows to the levels ticked (several since 2026-12-07), offers "No level" and "Archived" only when a team
has one, and remembers the ticked levels on that device.

**Accounting › Teams, the money exports and the board report** follow the same order, with Level and Age group columns.
**New allocation** gains a tick for a whole age group beside the level's. **Schedules, permits, email pickers, filters,
templates, past seasons and tournament registrations** all list teams the same way. "No group" and "Not in a group" become
"No level"; every "group" that means a level says "level".
**Picking a team looks the same everywhere** (session 2 item 4): level headings in every team dropdown and tick list, and
a tick on a heading takes the level.

**Before a club checks its age groups:** the same lists in level then name order, with today's Division. Nothing else new.
**A level lead** sees the same, narrowed to their levels, with nothing on their own band.

---

## Session 1 — the one order, Rep teams, Accounting and the exports

### What to build

1. **The one order, written once (ruling ag).** One function on the server (beside `lib/team-age-group.ts`, ✔
   `teamAgeGroup`) that takes teams and the club's levels, age list, labels and checked state, and returns them ordered and
   banded: level (club's `display_order`; ties by name; No level last), age group (youngest first; "Age not set" last in its
   level; spanning years read as the older, ruling s), label (club order; none last), name (numbers in order). Before the
   club checks: level, then name. It replaces the copies: ✔ `lib/club-board-view.ts:110-136` `boardBands`; ✔
   `lib/club-team-needs.ts:75` `teamsByGroup` (level A to Z today); ✔ `lib/club-schedule-server.ts:247-272` `readClubTeams`
   (computes `age`, never sorts on it, against its own comment at `:255`); ✔ `lib/db.ts:3126` `getRepTeams` `.order('name')`
   (text order: the reason U9 follows U17). The census found about ten copies of the banding: find the rest (a helper's
   census) and list them in the plan's record. The browser calls the same function (it must be importable by both), so a
   screen cannot disagree with the server.
2. **The build guard.** A unit test that fails when a team list sorts teams on its own (in the manner of
   `tests/unit/coach-history-endpoint-guard.test.ts`): `.order('name')` on `rep_teams` outside the one order, a
   `localeCompare` over team names in an admin list, a hand-made banding. Session 2's lists start in its exceptions list
   and leave it as they are done; it ends empty except for the worklists ruled to keep their own order (Gaps by date, the
   money worklists by shortfall, Coming due, Reminders, Payees, year-close, Payment requests) and the lists of people.
3. **One "age group or Division" answer (ruling an).** Ten places decide by hand whether a team shows its age group or the
   typed Division (census leads): the Rep teams board page (~`:408-410`), the teams route (~`:81-108`), the past route,
   registrations (~`:418-421`), `club-own-teams-entry` (~`:105-130`), `club-public-teams` (~`:55-68`), the public team
   page, `public-tryout` (~`:61-62`), the coach route (~`:123-149`), the coach team page (~`:2057-2060`). One shared answer
   for all ten, the coach and public ones included, **with no visible change** on those (the same words come out; a test
   per place pins the words before and after).
4. **Rep teams, on a computer (tab 3, rulings c, e).** One row per team: the colour swatch and label (the team's full name
   when the club has not checked, or the team has no label), coach, players, next event, Record column, money. The age group
   said once (a spanning cell); the season said once above the list ("2027 season", and "20 teams in 2 levels · 20 of 40 on
   your plan"); a row whose season differs carries its own chip, "No live season" included (ruling b). Documents only when
   something waits. The layers button for Levels and age groups stays. The level band carries **Run by** (ruling ao):
   "Run by Chris Navarro, VP of Rep" from the members who run that level (Stage 2a's `runs_rep_groups`, accepted members
   only, Title from the member) — two names both said, three or more "and 2 others", no Title = the name, someone who only
   looks or whose invite waits never named, nobody = nothing, and a lead sees nothing on their own band. Shown to anyone
   who can open Rep teams; read on the server (a lead's page never receives another level's runners, which it does not
   show anyway).
5. **Rep teams, on a phone (tab 3, rulings f, aj).** The band, a short age line, then a row per team: swatch and label,
   coach, players and next event, and overdue in red when any, otherwise owing. Bands as on a computer; nothing folds or
   pages (ruling ak).
6. **The Level pill (tab 3 note 5, rulings aj, ak).** ✔ Today's pill shows when `limited ? groups.length > 1 || hasArchived
   : groups.length > 0 || hasArchived` and has an Archived choice (`app/[orgSlug]/admin/rep-teams/page.tsx:237`, `:248`).
   After: levels in the club's order; "No level" only when a team has none; "Archived" only when a team is archived (still
   the way back to Bring back, in the same order); no pill for a club with one level and nothing archived; a club with no
   levels has no band, no pill, and starts at the age group. The same pill on Rep teams, Accounting › Teams and a schedule.
   **Remembered** per club and per person, on that device, each screen its own; a remembered level that has gone shows All
   levels without a word; No level and Archived are never remembered; the count line says the list is narrowed ("Select,
   10 of 20 teams"); Add team starts in the pill's level.
   ⚠ **Amended 2026-12-07 (plan §7, "aj amended"): the pill takes SEVERAL.** Built in
   `components/admin/kit/club/LevelPill.tsx`; Session 2's schedule uses `useLevelFilter` and `LevelPill` as they are.
7. **Accounting › Teams (tab 4).** The one order instead of A to Z, the Level filter as the pill, the team pill's list in
   the order, Accounting's "held by the team" lock kept. **The Teams export and the board report (ruling al):** the
   screen's order, "Level" and "Age group" columns (✔ the export headings today say "Group": `lib/club-budget-report.ts`
   ~`:1047`), full names, the Owing and Overdue columns kept.

### Tests and checks (session 1)

The order on Milton (two levels × five ages × two labels), Riverdale (four levels, spanning years, a team with no live
season, a team with no level, an unlabelled team) and an unchecked club; ties; the guard fails on a planted
`.order('name')`; the ten places give the same words as before; Run by's cases; the pill's remembering rules; a lead's
list never holds No level or another level's team. `npm run verify:changed`; `npm run typecheck` (a shared module);
`npm run check:spelling`; `npm run check:layout --changed` on Rep teams and Accounting › Teams (never a full sweep on dev).

## Session 2 — every other list, and the word "level"

### What to build

1. **Every list in tab 6's table** onto the one order, each leaving the guard's exceptions list: New allocation (a tick
   for a whole age group beside the level's, ruling g; the season said once, ruling e); Fair shares and the bill, By team,
   New schedule, Gaps (keeps its date order), the schedule export; a permit's use strip (the level heads its chips); Email
   families · Some rep teams (bands, age groups, labels, whole-level and whole-age ticks); Document templates · Applies to
   (ruling am: order only, the level as a heading, full names; "a template for a whole level or age group" goes to
   `docs/projects/IDEAS_BACKLOG.md`); Permits held for, Calendar's and Payment requests' Team filters (the level as a
   heading, full names); Families' "no family" worklist; Past seasons (newest year, then the one order); tournament
   registrations' link a rep team and Add our teams (Add our teams still matches on the age group, Stage 1). Unchanged by
   ruling: the worklists by date or state, the lists of people (Assistant coaches; Bring in a coach's team), the Overview
   band, the brief and the attention count. The public pages are Stage 4 (they will call this order; do not change them).
2. **"No level", and "level" for every "group" that means one (ruling ai).** ✔ "No group" (Accounting) and "Not in a
   group" (schedules) today; about 30 strings, mostly `lib/club-money-words.ts` and `lib/club-schedule-words.ts`, the
   schedule document (`lib/club-schedule-document.ts`), the help articles and their `keywords`/`searchText`. Through
   `/marketing`. **Prose only:** identifiers, columns, routes, CSS classes and ids keep "group" (that would be a migration).
   Leave "group" where it means something else (a house-league group, an email group, a group of people): read each.
3. **The mid-season edges (tab 7 table):** every list re-reads the order each time, so a reorder, a team moving level, a
   changed birth year, a deleted label or an archived team takes effect on the next load; an open window or a pick is held
   by the team, not its place in a list.

### Tests and checks (session 2)

Each converted list on the same three clubs; the age-group tick picks exactly that age group's teams in that level; the
guard's exceptions list holds only the ruled worklists and lists of people; the words gate (`check:spelling`) and a grep
that no customer-facing "No group"/"Not in a group" is left. `npm run verify:changed`; `npm run check:layout --changed`.

4. **One standard for team pickers (owner 2026-12-07: "yes, add it to session 2 and draw both shapes").** Asked from the
   trophy case window, whose team list is the browser's own with no headings.
   **Drawing:** https://claude.ai/artifact/3jGnorh76tXHBAATT94gD1 (source `TEAM_PICKER_STANDARD_DRAWINGS.html`, builder
   `.probe/team-picker/build.cjs`): tab 1 the standard, 2 pick one, 3 pick several, 4 edge cases, 5 every list (its table
   is this item's checklist, 22 lists), 6 four calls.
   **The four calls — RULED 2026-12-07, all A as recommended** (owner pasted the page's summary, no change asked to the
   drawings). Settled; do not re-ask:
   - **Type to find** in every team list longer than 7 choices, both shapes, computer and phone (✔ `PickField`'s
     `PICK_SEARCH_FROM = 7` already does this; tournament entry's "link to a rep team" has its own search).
   - **The level heading stays at the top of the list while you scroll.**
   - **A whole level ticked reads as the level's name** on the closed box or filter ("Select"); it counts as one name in
     the "up to three names, then N selected" rule (✔ `lib/filter-summary.ts`).
   - **Age group ticks stay in the long lists only** (Email families, New allocation, as ruling g). Short lists tick
     levels and teams.
   - **Pick one team** (field or filter): our dropdown, never a browser `<select>`; level headings; the one order; full
     names. The filter face already ships (Accounting › Teams' Team pill, `SingleSelectDropdown` option `group`).
   - **Pick several** (field, filter or long list): a tick list with the same headings, and a tick on each heading that
     takes the level (a dash when only some are). Long lists keep ruling g's age group ticks.
   - **Both:** no headings for a club with no levels; "No level" last; "All / Every / No team" first, above the headings;
     "Type a name" last below a line; headings lose their tick while someone is typing; on a phone the choices rise in the
     portal's sheet, over an open window too (✔ `usePhonePillSheet`).
   - **A heading tick must not change what is saved.** New schedule's rules that offer levels store the LEVEL
     (`whoOptions`, `g:` ids ✔): there the heading's tick is that level and its teams show as covered. Everywhere else it
     ticks the teams there now.
   - **Build notes:** one shared piece for headings and ticks, composed by the faces that ship (✔ `SingleSelectDropdown`,
     `MultiSelectDropdown`, `PickField` in `PermitWindows.tsx`, `FormTable`); `MultiSelectDropdown` has no headings today.
     A field that stops being a `<select>` keeps arrows, Enter, Escape (the list only, not the window) and type-ahead.
     House league keeps its divisions; the coaches portal and public pages are out.
   - ⚠ Another session was editing `TrophyWindows.tsx`, `MultiSelectDropdown.tsx` and `lib/panel-fit.ts` on 2026-12-07.
     Re-open them before building.
   - **If the session runs long**, split here: items 1 to 3 close on their own; item 4 follows as its own session.
   - **Added by the owner (2026-12-07, "start the pickers session with the goal window"):** the coaches portal's goal
     window, "Shown by" (Tests / Skills headings), joins as the first coach-side caller. The rest of the coaches portal
     stays out.
   - **Item 4 progress (first sitting, 2026-12-07):**
     - ✔ The pick-one FIELD: `SingleSelectDropdown` `face="field"` (`fieldClassName` = the portal's own select class,
       `labelledBy`, `placeholder`, `disabled`), `findable` (search row past `PICK_FIND_FROM`, shared with `PickField`
       through `lib/pick-find.ts`), headings pinned under the search row (FilterPill.module.css), and a select's keys on
       every face (↓/↑ open and walk, Enter, a letter jumps or types into the search, Escape closes the list only via
       `claimEscape`, Tab out closes). `teamPickOptions()` in `lib/team-order.ts` turns `TeamPicks` into its options.
     - ✔ Converted: the goal window's Shown by; a permit's Held for › Team.
     - **Next, pick one:** Accounting's Team pill gains `findable`; photos upload "File under" and the photos answers filter
       (their read, `clubPhotoTeams`, carries no level yet — `teamPicksByIds`); document templates "Applies to"; New
       schedule "Day off"; a schedule slot's "Change team" (levels replace its one "Rep teams" heading, other headings
       stay); tournament entry's link to a rep team (its own search: order + headings only); the trophy case's add one /
       add several LAST (Club Website 8B's work was open in `TrophyWindows.tsx`, uncommitted, on 2026-12-07).
     - **Then pick several** (`MultiSelectDropdown` headings + heading ticks, one shared piece with `PickField`), then
       the long lists.
   - **Item 4 progress (second sitting, 2026-12-07):**
     - ✔ **Pick one, all but the trophy case:** Accounting's Team pill `findable`; photos "File under" (our field, "No
       team" first) and the Answers pill (`clubPhotoTeams` now carries `levelId`/`level`); templates "Applies to" (our
       field; "Every team" first, or the "Choose a team" placeholder for a lead); New schedule "Day off"; the slot's "Give
       it to" (in `scheduleBands` order; levels replace the one "Rep teams" heading, which stays only for a club with no
       levels beside Programs / Club events; Share with keeps its heading; the shared-slot form is our field too);
       tournament entry's rep-team link (its own search kept; `pickSections` headings, sticky). New: `describedBy` on
       the field face; `picksFromLevels` and `inPickGroups` in `lib/team-order.ts`.
     - ✔ **Pick several, all seven:** `lib/pick-headings.ts` (tested) is the one shared piece — runs, the heading's tick
       (on / some = dash / off), `tickHeading`, a covered choice under a `headId`, and `headedNames`/`headedSummary` (a
       whole level reads as its name, counts as one of three). `MultiSelectDropdown` gains `group`/`headId` options,
       `findable` and `headCount` (TW.levelTeamCount, "11 teams"); `PickField` gains `group`/`headId`. Converted:
       Calendar and Payment requests (`inPickGroups`), a schedule's grid Team filter, News's photo picker (its read now
       in the one order, `newsPickTeamsInOrder`), a club event's listing (the window's GET orders it with the reader's
       level scope; the save path unchanged), New schedule's Windows rule and its levels-or-teams rules (a heading IS the
       level, `g:` — nothing saved changes). Guards: `team-order-guard` pins all 15 (two "Item 4" tests).
     - **Next (third sitting): the long lists** — Email families · Some rep teams, New allocation, New schedule's "Who,
       and how much", Schedule send, Add our teams: the level and age group ticks they already have or are ruled (g),
       read through `lib/pick-headings.ts` where the shape allows. **Then the trophy case** (add one / add several), once
       `TrophyWindows.tsx` is no longer open in another session (it was modified, uncommitted, on 2026-12-07 again).
     - **Found, not built:** `PickField` still opens its own floating list on a phone, not the portal's sheet the
       standard asks for ("on a phone the choices rise in the portal's sheet, over an open window too"). Build it with
       the long lists or ask the owner. New words this sitting, for `/marketing` at the close: the heading count
       ("11 teams"). The permit field's "Loading…" placeholder became "Choose a team" (the loading-state guard).
   - **Item 4 progress (third sitting, 2026-12-07): all 22 lists done.**
     - ✔ **The long lists:** `tickOf`/`tickBox` in `lib/pick-headings.ts` are the heading tick for every list that draws
       its own rows (`FormTable`'s group `state` is a `HeadTick`): Email families · Some rep teams and New allocation keep
       their level and age group ticks (ruling g); New schedule's "Who, and how much" and Close a place read through it;
       Schedule send lists its rep teams in `scheduleBands` with a tick on each level row (`setKeys` in
       `lib/toggle-key.ts`); Add our teams splits "Your teams" by level (`pickSections`), a level row ticks its teams and
       never picks a division (`OwnTeamOption` carries `levelId`/`level`). No age ticks on Schedule send or Add our teams
       (not ruled there). No type-to-find on the long lists (the drawing shows none).
     - ✔ **PickField on a phone** rises in the portal's sheet (`usePhonePillSheet` + `SheetFrame`), over a window too;
       ⚠ that is every `PickField`, so a permit block's Days and New schedule's Facilities rise in it as well.
     - ✔ **The trophy case:** Add a trophy's team and Add several's per-row team are our pick-one field (levels, type to
       find), "Type a name" last below a line (`apart` on `SingleSelectDropdown`). `TrophyTeamOption` carries `levelId`.
     - ✔ **From `/review`:** a lead reads Photos, News's photo picker and an event's team list with no level names
       (`clubPhotoTeams(org, { levels })`, the listing's `limited`); Enter in a search skips a team its level covers
       (`firstUncovered`); a tick-box filter's Escape closes only its list; two levels of one name stay two headings.
     - Accepted, not built: a trophy row's team cannot go back to blank (remove the row or use "Type a name"); the
       permit Team field shows no loading cue beyond its grey. Not done from `/simplify`: Add our teams onto `FormTable`.

---

## Not in this build

The public Teams page, the home's Teams and public Tryouts (Stage 4). A template for a whole level or age group (ideas
backlog). Folding or paging long lists (ruling ak: revisit with a real 40-team club). Anything a lead may open or change
(Stage 2 stands). "Limited" (Stage 3a). House-league divisions (ruling i). Production.

## Close (after session 2; session 1 hands off its own record and asks before committing)

`/marketing` on every new sentence. `/simplify` (a new shared module replacing about ten copies), then `/review` (ask it
for a list that still sorts on its own, a lead who receives another level's runner or team, and the unchecked club showing
anything new). `/docs` for the articles whose screens changed (Rep teams, Accounting › Teams, the exports, New allocation,
schedules, permits, Email families, Document templates). **`/legal`:** not needed. Ruling ao shows a member's name and
Title, inside the club, to people who can open Rep teams, a screen that already names every head coach; the gate's
condition for asking ("every member") was not the ruling. If the build ends up showing Run by anywhere else, ask it.
Restart the dev server (new files, shared modules). **The walk** (a checkable artifact, 20 to 50 boxes, one action per
step, exact logins): owner `b2cowan+owner@gmail.com` (the Milton demo password) on Milton Bats, and the dev lead Dana
Whitfield `b2cowan+selectlead@gmail.com` (`UATPassword2026!`, a private window). ⚠ Milton's two-digit ages hide the old
bug (U11 to U19 sort right as text); the walk needs a club with a U9 or a single-digit age group, or says how the owner
sees the difference. Check the Milton seed first; it is not run mid-walk and only on the owner's go. QA ledger section
(next free number; never sort the section numbers). Replace the board line; add Stage 3b's record to the plan. Hand off in
the owner's language and ask before committing.

### Progress (tick as you go)

- [ ] S1: 1 the order · [ ] 2 the guard · [ ] 3 the ten choices · [ ] 4 Rep teams desktop · [ ] 5 phone · [ ] 6 the pill
- [ ] S1: 7 Accounting and exports · [ ] tests · [ ] record and hand-off
- [x] S2: 1 every other list · [x] 2 the words · [x] 3 the edges · [x] 4 the pickers (three sittings, 22 of 22 lists; walk §638) · [x] tests
- [x] `/marketing` · [x] `/simplify` · [x] `/review` · [x] `/docs` · [x] walk + ledger (§636) · [x] board and plan (items 1–3, 2026-12-07)
