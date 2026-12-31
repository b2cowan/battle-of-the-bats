# Club seats and navigation — drawing prompt, Stage 5: words and look

**Where things stand (2026-12-30):** Stages 1 to 4 are built on dev, walked and closed (Stage 4's walk §739 passed 38 of 38 on
2026-12-30). Stage 5 is not drawn. **Plan of record:** [CLUB_SEATS_AND_NAVIGATION_PLAN.md](CLUB_SEATS_AND_NAVIGATION_PLAN.md):
read §5 (the Kept list), §6 Stage 5, §7 (the nine rows below), §8 (what every stage runs), §9 (open questions), §11 (the words; the
unticked rows are this stage's). **PM brief:** [CLUB_SEATS_AND_NAVIGATION_PM_BRIEF.md](CLUB_SEATS_AND_NAVIGATION_PM_BRIEF.md).
**For the frame and the look:** Stage 4's drawing, https://claude.ai/artifact/V4Wb1oPg22Tvbh1TnXCBRs (saved copy
[CLUB_SEATS_STAGE4_DRAWING.html](CLUB_SEATS_STAGE4_DRAWING.html)).

**This is a RULING session, not a build.** It ends with **one page in two parts**: a list of names to rule on, and true-size drawings
of the few older screens that need one. The build prompt is written only after the owner rules, and agreeing the page is not a go to
build (memory: feedback_agreement_is_not_a_build_go).

## ⚠ Disagree out loud: the plan's Stage 5 needs four corrections. Say them first, in the hand-off.

1. **Most of this stage is not a drawing.** Plan §6's own table says "No drawing for the renames: a list of names, ruled once. A
   drawing only where an older screen cannot simply take the standard." Do not draw screens to show a changed word.
2. **Seven of the words already carry an owner ruling the plan's Stage 5 does not quote.** This project was caught by that once (three
   of his own rulings were reopened without the page saying so). Every row of the list shows its earlier ruling, with the
   date, beside the proposal. The table below has them.
3. **The older-screens list is out of date.** The board (once Members) and the Audit log are already on the standard. Past seasons
   moved most of the way on 2026-12-25 and needs only a swap of parts. The plan also missed two: a rep team's History, and one past season.
4. **"The same on the coach's Money row" is wrong.** The coach's row has one tab, **Club**, not Allocations and Payment requests. A
   rename of those two tabs has nothing to match on the coach's side; what must agree is the sentences.

## What every session here keeps to

- **Argue from the code.** The census below was read on 2026-12-30 at `654a402ff` by helpers and spot-checked; open a line before you
  build an ask on it. Line numbers move. A helper's summary is a lead, not evidence.
- **Prose only.** No identifier, column, route, enum value or CSS class changes. A proposal that needs one is a different piece of work.
- **Settled rulings are not re-asked** unless a proposal truly needs it: then quote the ruling, say what it cost to have two
  words, and recommend. "Keep today's word" is a good answer, and the list should be shorter than the plan's.
- **Lean flexible** (owner 2026-12-07). **No plan gate or price changes.** No place moves in the sidebar.
- **Search the artifacts before making one** (`list_artifacts` by title; update, never twin). Drawings are Claude Artifacts (an HTML
  page, never the canvas), from the SHIPPED components, true size, computer and phone. The coaches portal is the formatting
  benchmark. `/marketing` writes every proposed name; `/design` and `/ux` run on the page BEFORE hand-off.
- **Asks sit beside what they concern**, with a recommendation. **The answers must fit the question:** a name row offers "Use this
  name / Keep today's / Another word" with a box; a drawing offers Keep, Reshape, Not yet. Never a "Keep as built" on a row
  whose recommendation is to change something (Stage 4's walk had two of those, and the answer had to be read twice). Copy-summary
  button; tabs need the `[hidden]` rule and a Playwright check; open the page for the owner.
- **House rules for what is drawn:** "8:00 a.m."; no dotted joins in a cell or a list; on a phone figures are rows; one lime button per
  view; required fields starred; tab rows stay one line; "fiscal year" on the club side; "installment".
- **A new artifact comes with ONE cleanup candidate** from `docs/agents/ops/ARTIFACT_CLEANUP_QUEUE.md` (CLAUDE.md, since 2026-12-24).
- **One shared working copy.** Stage explicit paths; ask before any commit. **No production rows:** counts and schema only.
- **Records in the same unit of work:** the board line `club-seats` (replace, never add; hand-formatted, never re-stringify) and the
  plan's §6 Stage 5. `NAV_STANDARD.md` and the design decisions log change in the build, not here.
- **Re-read this file before you publish or hand off.**

## The nine rows this stage fixes (plan §7)

| Seat | Job | Plan's fix |
|---|---|---|
| Treasurer | Understand the figures | Plain words for the figures |
| Treasurer | Bill the teams for club fees | Names that say which is which |
| Treasurer | Report to the board | A button named for what it makes |
| House league | Find the season | The page is titled House league |
| House league | Build the schedule | One meaning for Schedules |
| Rep | Add a team, or bring in a team a coach already runs | One Add team button with both choices |
| Rep | Check the coaching staff across teams | One name, and the page brought up to standard |
| Rep | Share forms with every coach | A name that says what it holds |
| Permits | Follow the words | Two nouns only |

"Share forms with every coach" is two screens (the review page's note): **Document templates** does the job, and **Shared library**
sounds like it should but holds game tags, money tags, award types, drills and the opponent-book switch. The new name must stop
sending people looking for forms there.

## Part 1 — The names

### Settled: show once as settled, do not ask

- **The five sidebar headings, "Permits & venues", "Venues", "The board", "Setup", "Online payments"** (2026-12-18 and 12-19). §11's
  first two rows can be ticked. Tournaments keep "Members", one-team workspaces "Staff & access".
- **Venue is the word for the park; "Location" is retired** (2026-10-08). **The surface takes the sport's own word** (Diamond, Court, Field),
  and "Facility" when a venue mixes kinds.
- **A finished house league season is "Finished"; Archive is retired there** (9f·4, 2026-11-04). A live one past its end reads "Ended Aug 28".
- **Export is one button that opens the formats** (2026-10-01), and a menu says what its file holds in one line (2026-10-08).
- **Editing saves as you go; creating asks for a Save** (2026-09-24). Every setting is a row that opens a window (2026-12-19).
- **"Seat" is a counted plan sign-in, only** (2026-12-23). Which word replaces it elsewhere is open.
- **A club's FieldLogicHQ address is a read-only fact**, and no club screen says "ask us" about it (2026-12-19).

### To rule: today, the earlier ruling, and the lead to test

`@/` = `app/[orgSlug]/admin/`. Leads are for `/marketing` to beat, not names to adopt.

| # | What | On the screen today | Earlier ruling | Lead |
|---|---|---|---|---|
| 1 | House league's page | Sidebar "House league", page "Seasons" (`@/house-league/page.tsx:73`) with "House league" small above it | None on the title. `NAV_STANDARD.md` writes the way up as "← Seasons" | Title "House league"; a season's back arrow follows |
| 2 | Schedules | The sidebar place (hands out field time), a season's tab "Schedule", and a season Overview section "Schedules" (`lib/league-by-team-words.ts:105`) | The place sits under Where & when (2026-12-18) | Name the place for field time, or leave it and rename only the section. Bring both |
| 3 | Park and surface | Close a place says "places", "parks" and "diamonds", and "All our fields" (`lib/place-closure-window.ts:434`, `:461-477`); trades say "Field" | Venue, and the sport's word (above) | Fix the strays only. **"Two nouns only" cannot be met as written:** the surface has a word per sport by ruling |
| 4 | Close a place | Five doors, same words | One name on every door (owner, 2026-11-26) | Keep the name; one line in the window says what it is for |
| 5 | Allocations, Payment requests | Tabs of those names. "New allocation" sits beside "Bill {n} teams" and "Create allocation" (`lib/club-money-words.ts`) | The tab row is ruled and they are not joined (2026-10-18) | Say plainly which way the money is asked for. Renaming the tabs reopens 2026-10-18's row: quote it. One word for the act: bill or allocate |
| 6 | Headroom, Off-plan | Overview, Budget vs. Actual and the board report, **and the coach's Money** | Club and coach share the band Collected, Spent, Off-plan, Cash on hand (2026-10-01, 2026-10-06); Headroom has one definition | **A club-only rename splits a shared band.** Either both portals change or the word stays with a plain caption. Recommend the caption unless `/marketing` has a clearly better word for both |
| 7 | The board report | Button "Export"; only the file says "Board report" (`@/accounting/page.tsx:289`) | Export is one shared button | Name the report in the menu's one line ("Board report · 2026–27"); the button stays |
| 8 | Members, Staff | The non-owner's Overview row still says "Members" for The board (`components/admin/kit/club/ClubHubKit.tsx:628`), as do the access switch and the refusal page. "Staff" is a role, a coach's page and an event's audience ("Club staff") | "The board" (2026-12-19) | Finish the first. For "Staff", say which meaning keeps it |
| 9 | Shared library | Tags, award types, drills, a sharing switch | None | A name that says what it holds |
| 10 | Assistant coaches | A club tab listing assistants, managers, treasurers and helpers, not head coaches; the team's tab is "Coaches" | Ask 13h-2, open | Falls away if the tab goes (Part 2) |
| 11 | Bring in a coach's team | Its own Rep teams tab; "Add team" is a button on Teams, and neither points to the other | The page's name was left to `/marketing` (2026-09-28) | One Add team button with two choices. Say whether the tab then goes. ⚠ The move's words never mention a refund |
| 12 | Web address | Same label in Settings (the FieldLogicHQ address, read-only) and Public site (that and the club's own domain) | Above | One keeps the label; the other says which address |
| 13 | Ending things | Team, venue, package, question: Archive. Document type, award, drill: Retire. **One closed rep season reads "Closed" on its team's page and "Completed" or "Archived" in Past seasons** (`@/rep-teams/past/page.tsx:23`) | House league season "Finished"; "Archive this venue" (2026-10-09); "Retire this type" (`/marketing`, 2026-12-09); sponsor "Ended" (2026-10-23) | One word for a season in both programs; one for a thing no longer used. **"Two at most" is too few:** "Ended" for something that ran past its date is honest and ruled. Undo has three words (Bring back, Restore, Reopen): take it in the same ask |
| 14 | Deleting a club, closing an account | "Delete organization" opens "Ask us to delete {name}?"; Plan & billing says "Request deletion…"; a person has "Close my account" | The person's side is settled (2026-12-14); the club's words file changes only through `/legal` | One phrase for the club |
| 15 | The main button | Add team, Add a person, Add an event, New schedule, New allocation, New email, Create season, Invite, Upload template; the button "Add team" opens "Add a team" | "New email" and "Add a person" are ruled in place | One pattern and its exceptions, written once for `BUTTON_AND_COLOUR_STANDARD.md`, which has no rule for the words |
| 16 | "Seat" as a position | 10 lines on screens, in messages and a release note, 23 in visible help, 5 in help search text | Above | One replacement word. Leave the dated release note alone |

**Also from Club journeys 13h, not in §11.** Its scope line adds: Messages and Communications, the three billing verbs, two "PDF
report"s, one role's three names, books and ledgers, age groups and divisions, two Overviews; and Families' "Owes money". Check each in
the code. Add a row only where the club side still shows two words for one thing; name the ones that are already fixed.

## Part 2 — The older screens

Reference screens: a list, `@/rep-teams/documents/page.tsx`; people, `@/rep-teams/teams/[teamId]/coaches/page.tsx`; settings,
`components/admin/kit/club/SettingsKit.tsx`. Rules: `TABLE_AND_LIST_STANDARD.md` §3 and §6, `TABLE_EXCEPTION_REGISTER.md`,
`BUTTON_AND_COLOUR_STANDARD.md`, `PHONE_STANDARD.md`, `NAV_STANDARD.md` N6, N11, N13.

**Draw these four** (computer and phone, today beside proposed):

1. **Assistant coaches** (`@/rep-teams/assistant-coaches/page.tsx`): the open decision is whether it exists. Read ask 13h-2 in
   `CLUB_TIER_STAGE13_NAVIGATION_JOURNEYS_PLAN.md` (the 2026-12-15 entry). It holds the only Approve / Decline for a waiting
   invite and the only "Require admin approval" switch, which is off by default; the rest repeats each team's Coaches page.
   **Draw A, the tab goes:** the approval on that team's Coaches page, the switch in Rep teams' setup, and where the bell and Needs
   attention lead. **Draw B beside it, small:** "Staff approvals", the queue and the switch only. ⚠ Test A against the seat this row
   belongs to: a rep head asks "who coaches across my teams?", and A leaves no one list that answers it. Find what else does (People?),
   and say so plainly if nothing does.
2. **Shared library** (`@/rep-teams/shared-library/page.tsx`): four lists of cards, edited in the row with a tick and ×, and a sharing
   switch. Decide: one page of four sections, or one list with a picker; a row that opens a window; where Add sits; where
   the switch lives.
3. **PDF settings** (`@/org/settings/pdf/page.tsx`): one long form with Save in the header. Decide: rows that open windows and save as you go,
   like Settings above it, and where Preview PDF goes. ⚠ A tournament's Settings shows the same page, so the change lands there too.
4. **A season's Standings** (`@/house-league/seasons/[seasonId]/standings/page.tsx`): small. Eleven columns; the whole table slides on a
   phone with no pinned name. Draw the phone shape; the desk look is a swap.

**No drawing, one line each on the page:** Past seasons (its own chip, error line and empty state become the shared ones); a rep team's
History and one past season (`@/rep-teams/teams/[teamId]/history/`: older cards, tables and badges). If one turns out to hold a real
layout decision, say so and draw it.

**Two gaps in the standard itself** (one ask): the club side has two chip styles with different greens (`RepChip` and `ck.chip`) and
two ways of saying "done" (`PageNotice` and `NoticePill`), and no written rule for saving or for "done". The plan asks for one of
each. Recommend which stays, by where each is used, and that the rule is written down in the build.

**Beside Staff on a phone:** [STAFF_ON_A_PHONE_PLAN.md](STAFF_ON_A_PHONE_PLAN.md) §8 and Appendix A. It redraws The board for the phone (its S3),
marks the Audit log and PDF settings desk jobs, and fixes Standings (its S2) and the library (its S6). Draw to `PHONE_STANDARD.md` so
that work is not done twice, and do not redraw The board here.

## What a volunteer should see and do differently (confirm or correct it on the page)

A treasurer reads each figure without being told what it means, and finds the board report by name. A house league head taps House
league and lands on House league. A rep head presses Add team and is offered both ways to get one. A permits holder reads one
word for the park. A closed season says the same thing wherever it is listed. Nobody loses a control, nothing moves in the
sidebar, and an address someone saved still opens.

## What to do, in this order

1. **Walk the words and the screens** on dev, computer and phone, one login per seat: treasurer, house league head, rep head, a level
   head, fields holder, owner. Capture the old screens as they stand.
2. **Finish the census:** the 13h words; who opens each screen in Part 2 and who may change it; every help article that uses a word on
   the list, as a count per row (that is the build's size).
3. **`/marketing`** proposes one name per row, with where it would show. Grep every proposed word first: a new name that already means
   something else is a second defect.
4. **Draw** Part 2. **`/design` and `/ux`** on the whole page.
5. **One line each:** `/legal` (rows 14 and 16 touch account-close and deletion words, its files; the full pass follows the ruling),
   `/billing` and `/dba` (expected: nothing, prose only; 13h-1 would be the exception).
6. **Publish, open, hand off.**

## The asks to bring (beyond the name rows; add the ones the walk finds)

1. **Does this project take 13h from "Club, after launch"?** (plan §9; the owner said on 2026-12-15 he would start a new project for
   13h-1 and 13h-2). Recommend yes for the words and 13h-2, because the tab is one of this stage's nine rows.
2. **13h-1, one form shape for adding a coach.** Rep's invite asks for no name on purpose, so a team shows a bare email until the coach
   accepts. The recorded recommendation is name and email on both. It changes a form, so it is not a wording fix: ask whether it
   rides here or stays parked. Recommend parked, unless he wants it.
3. **Assistant coaches: A or B** (Part 2, 1).
4. **The Bring in tab** once Add team holds both choices: stays or goes.
5. **One chip and one "done"** (the standard's two gaps).
6. **One build or two.** Recommend two: the names with their help pages first, then the screens, so a rename is walked once and not
   mixed with new layouts.

## Hand-off (what you give the owner)

Lead with the four corrections. Then what a volunteer sees and does differently, by seat; the page link; the asks with a
recommendation each; the `/legal`, `/billing` and `/dba` lines; the cleanup candidate; and the build-or-not question. **Do not write
the build prompt** until he rules.

## Fixtures (check each exists; say so if one is missing)

Password `UATPassword2026!`, org `uat-rep-club` (all `@uat-rep-club.local`): `uat-club-owner`, `uat-club-admin`, `uat-club-treasurer`,
`uat-club-league-admin`, `uat-club-head-rep`, `uat-club-head-senior` (limited to Senior), `uat-club-fields`, `uat-club-website`. Re-run
`scripts/seed-club-seats-stage3.mjs`, then `scripts/seed-club-seats-stage4.mjs` (dev only). 16U AA has a closed season (`scripts/seed-club-fixture.mjs`).
Not checked: whether the club has an assistant's invite waiting for approval, or a retired library item; Part 2 needs both.

## Progress (tick as you go)

- [x] Walk of today's words and screens (2026-12-30; the waiting invites and retired items it needed were seeded on dev, `scripts/seed-club-seats-stage5.mjs`)
- [x] Census finished: the 13h words, who opens what, help articles per row (counts are on the page, row by row)
- [x] `/marketing` names; drawings; `/design` and `/ux` applied (17 findings); page opened for the owner, one cleanup candidate offered: https://claude.ai/artifact/QsecBp9w3Qqpxb71sbKSkG
- [x] `/legal` (three wordings changed), `/billing` and `/dba` (no change to price, limit or schema) lines
- [x] Asks handed to the owner; plan checklist and board line updated
- [x] Owner ruled all 17 names and 12 asks as recommended, 2026-12-30; recorded in the plan's Stage 5
- [x] Build prompt written 2026-12-30: [CLUB_SEATS_STAGE5_BUILD_PROMPT.md](CLUB_SEATS_STAGE5_BUILD_PROMPT.md)
