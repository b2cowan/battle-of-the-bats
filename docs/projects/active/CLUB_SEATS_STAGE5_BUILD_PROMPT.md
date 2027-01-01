# Club seats and navigation — Stage 5 build prompt (words and look)

> Written 2026-12-30, after the owner ruled all 17 names and 12 asks on the Stage 5 drawing as recommended.
> **Agreeing the page was not a go to build. Start a session only when the owner says so.**
> **Two sessions, in order**, each pasted into a fresh chat (`/clear` first):
> - **5A** The names, with their help pages: *"Read and follow docs/projects/active/CLUB_SEATS_STAGE5_BUILD_PROMPT.md — Session 5A"*
> - **5B** The screens (and the three names whose tabs change there), the Stage 5 close: *"Read and follow
>   docs/projects/active/CLUB_SEATS_STAGE5_BUILD_PROMPT.md — Session 5B"*
>
> Plan of record: [CLUB_SEATS_AND_NAVIGATION_PLAN.md](CLUB_SEATS_AND_NAVIGATION_PLAN.md), §6 Stage 5 (the rulings, and what
> the drawing session found), §5 (earlier rulings changed and kept), §8 and §11. Status lives on the board (`club-seats`).
> **The drawing is the spec:** [CLUB_SEATS_STAGE5_DRAWING.html](CLUB_SEATS_STAGE5_DRAWING.html), the saved copy of
> https://claude.ai/artifact/QsecBp9w3Qqpxb71sbKSkG. Tabs: Summary, The names, Rep teams, Shared library, PDF settings,
> Standings, One past season, No drawing needed, Your answers. **The frames are the look; the shipped admin kit is the truth.**
> Where they differ the shipped code wins: say so. The older drawing prompt
> ([CLUB_SEATS_STAGE5_DRAWING_PROMPT.md](CLUB_SEATS_STAGE5_DRAWING_PROMPT.md)) holds the earlier rulings word by word.
> Where this prompt and the plan differ, the plan wins. Where the plan and the CODE differ, the code wins, said out loud first.
> **Every code reference below is a lead from 2026-12-30, not evidence:** open the lines before relying on them.

## ⛔ Start conditions (both sessions)

1. The rulings are ticked in the plan's §6 Stage 5. If not, stop and tell the owner. 5B also needs 5A committed and walked.
2. **Other sessions share this working copy and `dev`.** Commit only your own hunks through a private index (auto-memory
   `reference_partial_commit_shared_tree.md`), explicit paths, then `git show --stat HEAD`. Never `git add -A`. The help files,
   the board, the ledger, the standards, the decisions log and the layout baseline are shared. **No commit or push without the
   owner's word.** No Co-Authored-By line. Respect a release freeze.
   **Check first whether "Staff on a phone" (the floor) or "Practice plans" is mid-build in the same files** (admin row controls,
   the shared library's drills). If so, say so and agree who goes first.
3. **Dev server:** use the running one if it is healthy. Otherwise start it only as AGENTS.md says (own window, `npm run dev`).
   Shared modules and new or deleted files mean one restart near the hand-off.
4. **Product Manager UX summary first**, before any code: what each role sees and does differently after THIS session.
5. **Production is read as counts and schema only.** Fixtures, probes and walks run on dev.
6. **No migration, price, plan gate or plan limit changes in this stage.** If one seems needed, stop and ask.
7. **Prose only for names:** no identifier, column, enum value, route, CSS class or `id` is renamed. Grep for every spelling
   of a word before changing it, including `data-label`, empty states, toasts, API errors, emails, exports, tab titles, help
   `keywords` / `searchText`, and unit tests that pin the old words (update the test's words, never weaken what it guards).
8. **Not in Stage 5:**
   - 13h-1, one form for adding a coach (ask 2: parked with "Club, after launch").
   - Renaming the places Schedules, Allocations, Payment requests or "Close a place"; one word across both programs for a
     finished season; "Web address"; "The club's books" with each one a ledger (names 2, 4, 5, 12, 13, 17: kept).
   - Bring in a coach's team for anyone but the owner and admins (ask 5).
   - Policy and terms texts (frozen versions) and dated release notes. They keep the words they were published with.
   - The practice library itself. Drills stay on this page until that project moves them.
   - PDFs that print notes about players (ask 8: the switches go, nothing is built in their place).

## What the owner ruled (2026-12-30)

**The names.** Where a name goes back on an earlier ruling it is marked ↩; the design decisions log says so when it ships.

| # | Thing | Ruled | Session |
|---|---|---|---|
| 1 ↩ | House league's page (was "Seasons", 2026-11-08) | Title **House league**; a season's way back **← House league** | 5A |
| 2 | Schedules | The place keeps its name; the list on a season's Overview is **Division schedules** | 5A |
| 3 | The park and the surface | **Venue** for the park everywhere; the surface takes the sport's own word; the schedule's Excel column **Venue** (was Location) | 5A |
| 4 | Close a place | Name kept; the window gains **"For rain or a closed park. You see who gets an email before anything changes."** | 5A |
| 5 | Allocate, or bill | The act is **bill**; the tabs Allocations and Payment requests stay, and "allocated" stays as a figure | 5A |
| 6 | Headroom, Off-plan | **Left in the budget**, both portals; Off-plan keeps its name and never stands without **"nobody budgeted this"** | 5A |
| 7 | Export | Button kept; its menu opens with **"Board report, {year}"** or **"Budget vs. Actual, {year}"** | 5A |
| 8 | Members, where it means the page | **The board**; "Invite and manage people". Tournaments keep Members | 5A |
| 9 | Shared library | **Tags, awards and drills** ("Tags and awards" once drills move) | 5B |
| 10 | Assistant coaches | A waiting invite: **"Not emailed until you approve."** to someone who can approve, **"Waiting for the club's approval."** to anyone else; the switch **Approve new team staff** | 5B |
| 11 | Add a team | Button **Add a team**; choices **Start a new team** and **Bring in a coach's team** | 5B |
| 12 | Web address | Kept, both places | — |
| 13 | A closed rep season | **Closed** (was Completed or Archived); house league keeps Finished | 5A |
| 14 ↩ | Deleting the club (was "Delete organization", 2026-11-20) | **Delete {club name}**; the window's button and "Close my account" unchanged | 5A |
| 15 | The main button | **Add a** (a thing that exists), **New** (something you write here), **Upload a** (a file), **Invite** (someone who gets a sign-in) | 5A |
| 16 ↩ | "Seat" as a position (was "Seats and groups", 2026-12-13) | **Roles and groups; Your club role; Your team role; "Only your role on the team ends."; "is added here automatically"** | 5A |
| 17 | Books and ledgers | Kept | — |

**The asks.** 1 This project takes Club journeys 13h: its words and 13h-2. · 2 13h-1 stays parked. · 3 A: the Assistant
coaches tab goes. · 4 The Bring in tab goes; its page opens from Add a team. · 5 Start a new team opens to whoever runs every
level. · 6 Shared library as drawn. · 7 PDF settings as drawn. · 8 The two dead PDF switches go. · 9 Standings as drawn.
· 10 One past season as drawn, no Documents tab. · 11 One chip, one "done". · 12 Two builds.
**Ruled the same day, from the drawing:** no option to turn off "Generated by FieldLogicHQ" on an exported document, on any
plan or portal (`BUSINESS_DECISIONS.md` 2026-12-30).

## Session 5A — the names, with their help pages

Work one name at a time: grep, change the product, change its help, move on.

1. **House league.** `house-league/page.tsx:73`; the back arrow and tab titles in `lib/admin-kit-nav.ts` (~156, 1308, 1318);
   `lib/admin-page-help.ts:84`; NAV_STANDARD N11. "Season" stays the word for one season.
2. **Division schedules.** `lib/league-by-team-words.ts:105`.
3. **Venue.** `lib/place-closure-window.ts` (~434 to 700) and `lib/place-closure-mail-words.ts`: All our venues; Choose venues,
   Other venues, Find a venue; "Up to 10 venues or {surfaces}"; in the email, every venue and all its {surfaces}. The surface
   word comes from `facilityWordAt` (`lib/sports.ts:372`), never typed. The Excel column: a season's schedule
   (`house-league/seasons/[seasonId]/schedule/page.tsx:95`) and a tournament's schedule export. **Not the coach's export.**
4. **Close a place.** The one new line under the window's title, wherever that window opens. It must stay true on every door.
   Don't write that nothing is played that day: practices, events and tournaments carry on.
5. **Bill.** `lib/club-money-words.ts` (~477, 509–510, 525, 1070, 1127) and `BudgetWindows.tsx:474`: "Bill $4,000 to teams",
   "Bill teams from {line}", "Billed $4,000 to 5 teams", "No team is charged until you bill it.", "the club pays it
   unless you bill it to teams". The figure "allocated" takes off credits, so it is not the billed total: leave it.
6. **Left in the budget.** `SUMMARY_WORDS.headroom` and `phoneYear` (`lib/club-money-words.ts:548–566`), the board report's
   row (`accounting/page.tsx:255`), and the coach's Money: `MoneyRail.tsx:223`, `OverviewDashboard.tsx:225` and `:234`,
   `SetupOverview.tsx:175`. Over budget reads "Spending is $300 over the year's plan.", and a finished year keeps its past
   tense. Names in code stay `headroom`. Off-plan: find each place it stands without its caption and add it.
7. **Export's first line.** `accounting/page.tsx:290` and Budget vs. Actual pass a heading only for a closed year. Give both a
   heading in a live year too, and keep the closed year's.
8. **The board.** `ClubHubKit.tsx:628`, `lib/member-access.ts:231`, `lib/level-lead-words.ts:73`, `lib/email.ts` (~2174, 2232),
   `lib/admin-page-help.ts:109`, `lib/admin-tab-title.ts:18`, plus "Open Members" and "Reload Members". A tournament
   organizer keeps Members: go through `peoplePlaceWord`, don't hard-code. "Staff" stays in its four uses.
9. **Closed.** `rep-teams/past/page.tsx`, a team's `history/page.tsx` and `history/[yearId]/page.tsx`. Both stored states
   (completed, archived) read Closed. Stored values don't change.
10. **Delete {club name}.** `lib/org-settings-words.ts:16` and `:73`. A long name must wrap on a phone. Help is wrong today
    (`lib/help-content/org.tsx` ~2515, 2590: a button that no longer exists). Final words go to `/legal`.
11. **The main button.** Every club-side main button to the pattern, its window's title repeating it. Write the pattern once in
    `docs/agents/design/BUTTON_AND_COLOUR_STANDARD.md`. Coach portal and tournament buttons are not part of this ruling: list
    any that differ for the owner, don't change them. "Add team" waits for 5B.
12. **Seat.** `lib/club-people-words.ts:41`, `:51`, `:241`; `lib/account-close-words.ts` (~70, 73, 114); `CoachChatView.tsx:269`;
    then grep `seat` again across screens and help. A counted plan sign-in keeps "seat" (Plan & billing, invites, limits).
    The account-close lines go to `/legal`.
13. **Help, through `/docs`:** every article and its search terms in the same session. Rough line counts from the census: 1: 3 ·
    2: 1 · 3: 6 · 5: 8 · 6: 11 · 7: 5 · 8: 58 · 13: 6 · 14: 3 · 15: 25 · 16: 23 and 5 search terms.
14. **Checks:** `npm run check:spelling`, `npm run typecheck`, the unit tests that pin words, `npm run verify:changed`,
    `npm run check:layout -- --changed`, `/marketing` confirms the words as built, `/legal` re-reads 10 and 12, `/review`.
15. **Walk 5A:** its own ledger section, 20 to 50 boxes, one action each, exact logins, a Copy-summary button, and a "Settled
    elsewhere" answer on each call. Search the artifacts for an existing one first; open it for the owner.

**5A done means:** each thing has one name on every club screen, email, export and help page; nothing moved; nobody's access
changed; the three ↩ names are in the design decisions log beside the rulings they replace.

## Session 5B — the screens

**1. Rep teams: five tabs, and who approves (asks 3, 4, 5; names 10, 11).**
- **The Assistant coaches tab goes.** Approve and Decline move to the invite's row on that team's Coaches page. Decline asks
  first (today it doesn't).
- **"Waiting on you" band at the top of Teams:** waiting coach invites and a coach asking to bring a team in ("Robin Vance
  wants to bring this team into the club"). Each person sees only what they can answer. It never shows an email address.
- **Setup tab** holds the two switches: Approve new team staff, and the shared library's sharing switch. Owner and admins
  change them; whoever else can open it reads them.
- **The count follows whoever can approve.** Today a head who can approve gets the bell but no count or card
  (`ACTING_ROLES.assistantCoaches`, `lib/club-brief.ts:106`). Use the server's own approve rule for the count, the card and the
  band, scoped to the levels that head runs. Archived teams are left out of all of them.
- **Old links still land.** `lib/assistant-invites.ts:104` → that team's Coaches page; `lib/club-morning-doors.ts:56` → Teams;
  the old tab address → Teams; the Bring in address keeps opening its page (billing returns to it, `lib/team-org-billing.ts:824`,
  and so do the transfer notices, `lib/team-ownership-transfer.ts:459` and `:799`). Update `lib/admin-page-help.ts:60` and `:64`,
  `lib/admin-kit-nav.ts` (~119, 125, 1005), `ClubBriefProvider.tsx:248`, `lib/notification-view.ts:428` and the tests that pin them.
- **Add a team:** a menu of two for owner and admins. Someone with only the first choice gets the window directly, no menu.
  No refund is mentioned. "Its history comes with it" shows only while Club is on sale. The Bring in page sits one level down.
- **Ask 5 is an access change.** `POST` in `app/api/admin/rep-teams/teams/route.ts:131` allows owner and admin only: also
  allow `runsEveryLevel` (`lib/club-team-access.ts:52`). A head limited to one level, a treasurer and a plain member still get
  refused by the server. The plan's team limit runs exactly as now, and its refusal must read right for someone who can't
  change the plan. Test each role against the route.
- **People gains "All team staff"** in its Role filter, and Teams links to it for whoever has People.

**2. Tags, awards and drills (ask 6, name 9).** One list in four groups, one Add menu, a row opens its window and saves as
you go, a retired fold with Restore. Read-only, with no Add and no windows, for the head of rep teams. **Renaming a drill must
not blank its other details** (it does today). The usage count on a tag is a new read: scope it to this club. The Drills
group must lift out on its own.

**3. PDF settings (asks 7, 8, the branding ruling).**
- Rows with windows, saving as you go; Preview PDF an outlined button. **The save route replaces the whole object**
  (`app/api/admin/org/pdf-settings/route.ts`): merge on the server before any row saves alone, and test that saving one row leaves
  the others. A failed load says so and offers a retry; today it shows defaults that a save would then write.
- Remove "Include player notes", "Include internal admin notes" and the per-export override line. Nothing reads them.
- Remove the FieldLogicHQ branding switch here and the coach's "FieldLogicHQ mark" (`lib/team-print-options.ts:60`, `:72–75`;
  `TeamDocumentsLookCard.tsx:407`). `showBranding` resolves to true whatever is stored, and neither route takes it. **A
  receipt still turns it off itself** (`lib/export/pdf.ts:3349`): keep that, and test both.
- Guardian contacts reads "On the coach's Roster with contacts PDF", and is hidden where the organization has no rep teams.
- The same page shows in a tournament's Settings. The free plan's note keeps its upgrade button and drops "and suppress
  FieldLogicHQ branding".
- Help: `exports.tsx` (~48, 206–207, 257, 277) and `coaches.tsx` (~6930).

**4. A season's Standings (ask 9).** Figures right-aligned. On a phone the place and team stay still while the figures slide,
W L T Pts RD first. "Level with …" under a name. A failed load says so.

**5. One past season (ask 10).** A facts band and three folds: Roster, Schedule, Coaches. No Documents tab (it held one link).
Keep the Change control for the team's name and the shipped header lines. **Past seasons** keeps one framed table per
team (ruled 2026-12-25, design decisions log) and only swaps its chip, error line and empty message for the shared ones; a
team's **History** gets the same table, and rows on a phone.

**6. One chip, one "done" (ask 11).** `RepChip` replaces `ck.chip` (about 13 files) and `.badge`. `PageNotice` replaces the
floating `NoticePill` (about 48 files use it today, club-wide: sort them first, and tell the owner if some sit where a line at
the top of the page would be out of sight, such as inside a window). The small "Saved" in a save-as-you-go window stays. Write
both rules, and the one way of saving, into the standards. Do this last, in its own commit.

**7. Records and close.** `NAV_STANDARD.md` (N9, N11 and the Rep teams tab list), the design decisions log, help through
`/docs` (Assistant coaches and Bring in articles rewritten; names 9, 10 and 11: about 10, 12 and 8 lines), the plan's
checklist with commits, the board line moved to Stage 6.

**8. Checks:** as 5A, plus `/simplify` first if a shared part was added, `/review` **with its security pass** (ask 5, the
approve count, the PDF save), `/legal` on anything newly shown about a person in the band, and `npm run check:layout -- --changed`
at both widths. Then a combined Stage 5 walk, by the rules in 5A step 15.

**5B done means:** Rep teams has five tabs and nobody hunts for an approval; a head of rep teams can start a team and is
stopped by the plan like anyone else; the last older screens look and save like their neighbours; every old address still opens.

## Logins and test data (dev)

Org `uat-rep-club`, all `@uat-rep-club.local`, password `UATPassword2026!`: `uat-club-owner`, `uat-club-admin`,
`uat-club-treasurer`, `uat-club-league-admin`, `uat-club-head-rep` (runs every level), `uat-club-head-senior` (one level),
`uat-club-fields`, `uat-club-website`. Re-run `scripts/seed-club-seats-stage3.mjs`, then `scripts/seed-club-seats-stage5.mjs`
(two waiting invites, shared tags, awards and drills). Kestrel Bay (`kestrel-bay`) is the club with no levels. **Check before the
walk:** a coach's request to bring a team in, a club at its team limit, and a tournament on the free plan.

## Progress (tick as you go)

- [x] 5A built 2026-12-30, committed `39de04ff1`; walk §745 passed 34 of 34, 2026-12-31
- [x] 5B items 1 to 5, 7 and 8 built 2026-12-31, committed `a951f31c9` (the approval bell now reaches only people who can approve)
- [x] 5B item 6, one chip and one "done", built 2026-12-31, committed `2cec71827` (the scorekeeper keeps its pill, on purpose)
- [ ] Combined Stage 5 walk passed (written 2026-12-31, ledger §750)
