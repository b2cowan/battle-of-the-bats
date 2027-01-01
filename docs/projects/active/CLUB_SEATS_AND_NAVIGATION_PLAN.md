# Club seats and navigation — Plan of record

> **Status:** on the board (`club-seats`). **The owner ruled every ask on 2026-12-18** (§4): the nine shape asks as
> recommended (option A), and all fourteen feature gaps into the plan. Stage 1 (Sessions 1A to 1C) and Stage 2
> Sessions 2A and 2B are on prod 2026-12-21 (job 306). **Three of those answers reopen rulings of his own from this month that the review page did not show as
> reversals** (§5); each goes back to him at its stage's drawing.
> **Created:** 2026-12-18 · **Branch:** dev
> **PM brief:** [CLUB_SEATS_AND_NAVIGATION_PM_BRIEF.md](CLUB_SEATS_AND_NAVIGATION_PM_BRIEF.md)
> **Owner page (the findings, the structure drawings, the asks as put):** source
> [CLUB_SEATS_REVIEW.html](CLUB_SEATS_REVIEW.html) with its pictures in [club-seats-review/](club-seats-review/), shown
> as the Claude Artifact "Club seats review" (https://claude.ai/artifact/QhuhCz5Haa8U3nsAAFSJqo).
> **What this plan is:** the record of that review's rulings and the stage list that carries them out. It is written
> to stand without the page: §4 holds every ruling in words, §7 holds every row the review marked. **The page's
> drawings are structure drawings, not mockups.** No stage is built from them: each stage opens with its own true-size
> drawing session, `/design`, and its own asks (§8).

## 1. Goal

A club's volunteer board can be set up the way it is really organized, and each volunteer finds their own job without
being handed the whole club. Three things get there: people are invited by the job they hold; the sidebar, the venues
and the settings are arranged by the job being done; and where one volunteer's job stops and another's starts, the
screen says so.

## 2. What the review found

The review (2026-12-18) walked eight board seats through the club side as it stands: president, treasurer, Admin, head
of house league, head of rep, head of select, head of permits, head of marketing (social media and website). The lens
was a volunteer who is not a technology person.

- **72 everyday jobs across the eight seats. 20 work cleanly today.** Of the other 52, Stages 1 to 5 fix 39. The
  remaining 13 rows are features the product lacks or has only in part; they are the fourteen gaps of Stage 6. Every
  row is in §7.
- **The widest finding is the way in, not the screens.** Head of rep, head of permits and head of marketing have no
  role that fits: each can only do the job as an Admin, which opens thirteen places and the books. Head of select fits
  in part (Staff, then limited to a level afterwards, in another window, by the president only).
- **The sidebar** held ten places when its two headings were chosen (2026-11-06) and holds fourteen for a president
  now: four with no heading, three under Programs, seven under "Club". On a 1366 × 768 laptop it needs 788 pixels of
  height in 675, so the foot is cut off (measured on staging).
- **Venues** are the fourth tab of Organization. Adding a venue while adding a permit works. Everything after that
  first time does not: nothing about "Organization" says fields, venue names are plain text, and no screen shows one
  venue whole.
- **Organization › Settings** is ten cards and 3.4 screens long for a president, in the order the features were built.
  Money settings are in four places: Settings (refund policy, GST/HST, the online payments turn-on), Accounting ›
  Budget › Tools (the fiscal year's start), and the sidebar foot (Plan & billing, which is a different kind of money
  and stays there).
- **Walls without a sign.** A treasurer cannot refund and cannot turn on online payments; an Admin cannot open
  Families; a level head cannot hand out time. Each rule is reasonable. The screens do not say who can. House league's
  **Ask for time** button is the model to copy.
- **Names have drifted** (§11). The look is mostly one system, with a short list of older screens.

**The correction that matters for Stage 6.** The first version of the review listed fifteen features as missing on one
search each. A second check found eleven of them wholly or partly in the product. Truly absent are five: house league
playoffs, umpire assigning, house league attendance, moving a player between rep teams from the club side, and drafts,
saved wording and send later for club email. A sibling discount was ruled out by the owner on 2026-10-19
(`CLUB_FAMILIES_BOOK_PM_BRIEF.md`) and is not a gap. **Lesson for every stage: a "missing" claim is checked twice, and
each Stage 6 item opens by re-reading what exists.**

**How it was done, and its limits.** Role rules read in the code; 19 desktop screens, the phone and a short-laptop size
captured on staging signed in as the demo club's president and its house league head; nine focused reads, then a
second check of the fifteen "missing" claims and nine others. The treasurer's and Admin's sidebars were worked out from
the rules, not captured. **No real volunteer has been watched using any of this.** Head of rep, select, permits and
marketing had never been walked before this review.

## 3. What exists today (read in the code, 2026-12-18)

Anchors for the stages. Each stage re-reads its own before drawing; a plan's file list is a lead, not evidence.

| Subject | Where |
|---|---|
| The club sidebar's single source: groups, headings, the phone More sheet, each place's link and tabs | `lib/admin-kit-nav.ts` (`clubPlaceGroups`, `placeGroupHeading`, `clubSheetGroups`, `kitPermitsLink`, `kitSchedulesLink`, `kitOrgLinks`, `accountingTabs`, `peopleTabs`, `clubPlaceAt`) |
| The sidebar and the phone bar | `components/admin/kit/AdminKitRail.tsx`, `components/admin/kit/AdminKitBottomNav.tsx` |
| The written sidebar standard, and the tests that hold it | `docs/agents/design/NAV_STANDARD.md`; `tests/unit/nav-standard-guard.test.ts`, `tests/unit/admin-kit-nav.test.ts`, `tests/unit/sidebar-strip-guard.test.ts` |
| The Overview's "Your programs" block | `components/admin/kit/club/ClubHubKit.tsx` |
| Organization's pages | `app/[orgSlug]/admin/org/` (`members`, `members/audit`, `settings`, `settings/pdf`, `venues`, `board`) |
| The Settings cards | `components/admin/kit/club/` (`SettingsKit.tsx`, `RefundPolicyCard.tsx`, `GstHstCard.tsx`, `PayoutsCard.tsx`, `PeopleSettingsCard.tsx`, `ClubTimeCard.tsx`, `BirthdayCutoffCard.tsx`, `PrivacyPolicyCard.tsx`, `TwoStepRequirementCard.tsx`) |
| Permits and the venue library | `app/[orgSlug]/admin/permits/`, `app/[orgSlug]/admin/org/venues/`, `components/admin/kit/club/PermitsFrame.tsx`, `PermitWindows.tsx`, `VenueLibraryWindows.tsx`, `lib/venue-library.ts` (`canReadVenueLibrary`) |
| Venue pickers (about sixteen places pick a venue; five can add one on the spot) | among them `components/venue/WhereField.tsx`, `components/admin/kit/club/events/VenuePicker.tsx`, `PickField.tsx`, `schedules/NewScheduleWindow.tsx`, `league/time/OwnTimeLevel.tsx` |
| Accounting's pages | `app/[orgSlug]/admin/accounting/` (`budget`, `teams`, `ledger`, `bank`, `allocations`, `payment-requests`, `budget-vs-actual`, `payouts`) |
| Roles and what each opens by default | `lib/roles.ts` (`Capability`, `ROLE_DEFAULTS`, `hasCapability`); `tests/unit/role-defaults-guard.test.ts` |
| The roles a club may invite, and their one-line hints | `lib/board-roles.ts` (`assignableRolesForOrg`, `orgRunsHouseLeague`) |
| The invite, manage and co-owner windows, and the role guide | `components/admin/kit/club/InviteMemberDialog.tsx`, `ManageMemberDialog.tsx`, `MakeCoOwnerDialog.tsx`, `RoleGuide.tsx`, `MembersKit.tsx` |
| The club's GST/HST answer and where event tax reads it | `lib/club-sponsorships-server.ts` (`saveSettings`), `lib/club-event-money-server.ts` (`gstRegisteredOn`) |
| Help pages | `lib/help-content/org.tsx`, `lib/help-content/house-league.tsx` and the hub arrays in the `help/page.tsx` shells |

Facts the stages lean on:

- **Admin** holds every program, Accounting, Public site, Sponsorships, Events, People and saved files by default; it
  never holds Families, Plan & billing or organization settings. **Treasurer** holds Accounting, Members,
  Communications and Sponsorships. **League admin** holds house league, Members, Communications, Events and People.
- **Families is off by default for every role** (owner 2026-08-17). **Plan & billing and organization settings are the
  owner's alone** (owner 2026-10-29): no role default and no stored grant can give them.
- **Schedules** opens for the owner and Admins only. **Permits** and the **Venue library** open by one shared rule, so
  the same people read both.
- **Invite** today is one window: an email and one grouped list of roles (Runs the club: Admin, Treasurer, Staff ·
  House league: League admin, League registrar · Volunteers: Official), with one line under the list saying what the
  chosen role opens. The house league roles are offered only once the club runs a house league.
- **A member already has a title.** It is free text on the member's record, set in the Manage window, and shown in the
  Role column and on a level's "Run by" line (Team Structure ruling ao, 2026-12-06; Board Ready Stage 3 ruling 15).
  **A level can already have a head** (Team Structure rulings j and m): a level lead changes their level's teams,
  seasons, coaches, tryouts and documents, and is set in the Manage window. Neither is offered at invite.
- **"The board" is already the name of a tab:** a read-only list shown in Members' place to people who cannot open
  Members (Club journeys 13b). It has no entrance for someone with no other Organization tab.
- **"Seat" already has a meaning in the product:** a counted sign-in against a plan's member limit
  (`countsAsSeat` in `lib/roles.ts`; coaches never count, officials do not on some plans). In this plan "seat" is the
  working word for a position on the board. The customer-facing word is a `/marketing` call (§11).
- **The club's GST/HST answer is one stored answer asked on two screens.** Only Organization › Settings asks for the
  start date. Sponsorships › Setup saves the registered switch and the number, and the database fills the date with that
  day (mig 578's trigger, with a check that registered always has a date), so event tickets are taxed from that save on.
  **Checked 2026-12-19: not a defect** (§9). What Sponsorships can't do is record an EARLIER date, or keep the old one
  after its switch goes off and on again; only Settings can.

## 4. The asks, as ruled (owner, 2026-12-18)

Each row is the option the owner chose, in the words of the ask. Where the review's drawing shows more than the option
says, the extra is a proposal for the stage's own drawing session, not a ruling.

| Ask | Ruled | The option as put |
|---|---|---|
| **N1** How should the sidebar be grouped? | **A** | "Regroup by job. Five small groups as drawn: where and when, programs, people, getting the word out, club office." |
| **V1** Where should venues live? | **A** | "With permits. One place, two tabs, as drawn. No new row." |
| **O1** Where should settings live? | **A** | "In the place it governs. Money settings in Accounting › Setup, document rules in People, booking rules with permits. Settings keeps the club itself." |
| **O2** "Members" becomes "Board and access"? | **A** | "Rename it, with the final words from the brand voice, and put it first in the tab row." |
| **A1** Invite by seat? | **A** | "Seats, with the two new switches. As drawn." |
| **A2** Who may set what a member can open? | **A** | "Admins too, for seats below their own and never beyond what they can open themselves. The president still sets Admins and the money seats." |
| **H1** Can a president step down themselves? | **A** | "Yes, once another owner exists, with the same code check. They become an Admin or leave the club." |
| **W1** Settle these names in one pass? | **A** | "Yes. The brand voice proposes one name for each row, you rule on the list once, and one stage applies them with the help pages." |
| **P1** What goes first? | **A** | "As drawn. Sidebar and venues, then settings, then seats." |
| **G1** Which gaps go into the plan? | **All fourteen** | Listed in §6, Stage 6. |

What the drawings behind those options show (the starting point for each stage's true-size drawings):

- **N1, the five groups and what sits in each, as drawn for a president.** Overview stays alone at the top. *Where and
  when:* Calendar, Schedules, Permits & venues. *Programs:* Rep teams, House league, Events, as today, then the quiet
  "Also on your plan" group. *People:* Families, People. *Getting the word out:* Public site, Communications,
  Sponsorships. *Club office:* Accounting, Organization. Foot: Plan & billing, Tournaments, Collapse. The same fourteen
  places as today (four with no heading, three programs, seven under "Club"). **The heading names are placeholders in
  plain words;** the final words are the brand voice's. The order inside each group is settled at the true-size
  drawing.
- **V1.** One place, "Permits & venues", with two tabs: Permits, Venues. A new page for one venue, one level down, with
  a back arrow and no tab row: its week, its permits, its details. The Venues list keeps the shape ruled on
  2026-11-26 and gains a Permits column.
- **O1.** Organization › Settings keeps four cards: club details, sign-in and privacy, club rules (when birthdays count
  from), delete organization. Accounting gains a last tab, **Setup**: the fiscal year's start, the online payments
  turn-on, the refund policy, GST/HST (asked once). People gains **Setup** for its document rules. "Booking on the
  club's time" moves to Permits & venues. "Your public site" becomes one line in the club's details.
- **O2.** The drawing's "Board and access" is a placeholder. The ruling is the rename and the first position; the words
  come from `/marketing`. Drawn tab order: the renamed Members tab, Settings, PDF settings, Audit log.
- **A1, the list as drawn.** *Runs the club:* Admin, Treasurer, Staff. *Rep teams (new):* Head of rep teams, Head of a
  level (with a Level field). *House league:* League admin, League registrar. *Fields and website (new):* Fields and
  permits; Website and announcements. *Volunteers:* Official. A "Title on the board" field. Two lines before sending:
  what the person opens, and what they do not. **A seat is a starting set of today's switches, not a new kind of
  member:** the Manage window keeps every switch it has. The two new switches: **fields and permits** (change permits
  and venues, hand out time) and **website and announcements** (edit the site, email every family). House league seats
  can be invited before a first season exists. **No seat opens family records.** The sidebars drawn for the new seats
  (starting points for Stage 3's asks, not rulings line by line): *Head of rep teams:* Overview, Calendar, Schedules,
  Rep teams, People, Communications. *Head of a level:* Overview, Calendar, Rep teams, People (their own coaches),
  Communications. *Fields and permits:* Overview, Calendar, Schedules, Permits & venues. *Website and announcements:*
  Overview, Public site, Communications, Sponsorships. The "Title on the board" field is today's member title, offered
  at invite.

## 5. Earlier rulings this plan changes, and the ones it keeps

**Changes** (each is changed by a ruling of 2026-12-18; the written record is corrected in the stage that builds it,
not before, so the standards keep describing the product as it is). The last column says whether the review page told
the owner it was changing an earlier ruling of his.

| Earlier ruling, and where it is written | Changed by | To | Shown as a change when ruled? |
|---|---|---|---|
| Two sidebar headings, Programs and Club, and a sidebar that "never grows: the owner sees the same 10 rows" (Club journeys 13i Ask 5, 2026-11-06, amended 2026-11-09; `NAV_STANDARD.md` N2) | N1 | Five headings | Yes |
| Permits is its own place; the Venue library stays a tab of Organization and the Venues / Permits switch is gone (13c C1 and Ask 1, 2026-11-08; 13i Ask 3; `NAV_STANDARD.md` N2, N11) | V1 | Venues join Permits: one place, two tabs. A two-tab switch returns, in the permits place | Yes |
| Organization's tabs: Members, Audit log, Settings, Venue library, PDF settings (`NAV_STANDARD.md` N11) | O1, O2 | The renamed Members tab first, Settings, PDF settings, Audit log; no Venue library | Yes |
| The refund policy is "its own card in Settings that the owner changes" (Board Ready Stage 5 Part 4, ruling 4, 2026-11-30) | O1 | A card in Accounting › Setup. Who changes it stays as ruled | Yes, as a row of the table |
| "Registered for GST/HST" is a card in Settings, and Sponsorships keeps its own switch (Board Ready Stage 5 ruling 10, 2026-11-30, and Stage 6 ruling 9, 2026-11-22) | O1 | Asked once, in Accounting › Setup; Sponsorships reads it | Yes, as a row of the table |
| The fiscal year is set at Budget › Tools › Fiscal year (design decisions, 2026-10-07) | O1 | Accounting › Setup | Yes |
| "People and documents" is a card in Settings (Board Ready Stage 3) | O1 | People › Setup | Yes |
| "No Payouts card moves (a club sees one card)", in Organization › Settings (Online payments Stage 3, 2026-12-12; deep-dive plan U1 / D28) | O1 | The one card moves to Accounting › Setup. Still one card | **No.** The page showed the move, not that a ruling six days old kept the card where it was  **Put back squarely at the Stage 2 drawing (ask 1, the ruling quoted beside it) and ruled 2026-12-19: changed as drawn.** |
| Online payments is the LAST tab of Accounting (12d-2 ask 5), and "one home for online money avoids a tenth tab" (design decisions, 2026-12-14) | O1 | Second-last; Setup is the tenth tab for a club with rep teams and online payments | **In part.** The page showed second-last and said ten tabs fit a 1366 laptop; it did not cite the 14 December reason  **Put back squarely at the Stage 2 drawing (ask 1, the ruling quoted beside it) and ruled 2026-12-19: changed as drawn.** |
| The owner keeps "suspend, capability overrides, audit log, ownership"; Admins invite, change roles and remove (Admin role parity, 2026-06-09) | A2, then the owner's 2026-12-19 ruling (ledger §697) | Whoever manages members sets roles and access below the owner, Admin included, never their own row or an owner's | Yes. **A2's December 18 words were overtaken on December 19; put squarely at the Stage 3 drawing (ask 1) and ruled 2026-12-21: December 19 kept**, with an emailed code for anyone without two-step (ask 5) |
| People, and its saved files, are "barred for a member limited to some teams" (Board Ready Stage 3 ruling 2, 2026-12-09) | A1, as drawn | A head of a level reads their own level's coaches and their document dates; saved files only when switched on in Manage; no delete | **No.** The page showed the wall and proposed opening it; it did not say the wall was a ruling nine days old. **Put back squarely at the Stage 3 drawing (ask 2, the ruling quoted beside it) and ruled 2026-12-21: B** |
| Schedules is the owner's and Admins' alone; "a Schedules permission the owner can give a member" was ruled in principle and never drawn (ideas backlog) | A1 | The fields and permits switch | Yes |
| Ownership "can't be changed here. Contact support" for an owner who wants out (the Manage window; ideas backlog "Change a club's owner without writing to us") | H1 | An owner steps down once another owner exists | Yes |
| The sidebar's foot is "the last rows of the one scrolling list", not pinned, in the club, tournament and Premium Coaches Portal sidebars (navigation Phase 1, owner 2026-11-09; `NAV_STANDARD.md` N4; a guard pins "NOT pinned") | Stage 1 task "pin the foot" (not a ruling) | **Kept, not changed:** the owner ruled ask 15 "No" (2026-12-18). The foot stays the last rows of the scrolling list; the pinning task is struck | Found by the Stage 1 drawing session (2026-12-18); ruled there as ask 15 |
| Anyone who opens Events may add a venue from the event window, adding only (Board Ready Stage 5, Part 1 ask 10, 2026-11-27) | Stage 1 ask 9 (ruled 2026-12-18) | **Widened, not narrowed:** anyone who can save the form a venue picker sits in may add a venue from it, adding only | Found by the Stage 1 drawing session; ruled there as ask 9 |
| A house league game, a house league practice and a rep team's tryout day accept a typed place, saved as words marked "isn't checked" | Stage 1 ask 16 (ruled 2026-12-18) | Library venues only on the club side; places already typed stay as they are; the coaches portal keeps typed places and a coach's own. **A rep team's tryout day keeps typed places** (it is a coaches portal screen; owner 2026-12-19) | Yes: put to the owner as a new ask from his own question |
| The Look autosaves; no draft (Public site builder A6, 2026-10-21) | G1 item 9 | Reopened. The shape is decided at that item's drawing (§6) | Yes |
| "Open or click tracking … send later" must not ship (the legal review of Club Communications Stage 1, item 11); the Privacy policy promises no third-party analytics and no tracking cookies | G1 items 10 and 11 | Reopened, each behind its own legal review (§6) | **In part.** The page gave a privacy warning for item 11; it did not cite the legal review's list, and said nothing of it for item 10 |

**Stage 2 corrected the O1 and O2 rows' written records as it built them** (2026-12-19 to 2026-12-21: Session 2A
committed `4bd62b2c1`, 2B `a417132ad`, 2C built 2026-12-21): Organization's tabs and The board in `NAV_STANDARD.md` N11;
the refund policy, GST/HST, the fiscal year and the online payments card in Accounting › Setup (design decisions
2026-12-19); People and documents in People › Setup, and Booking on the club’s time in Permits & venues › Setup (design
decisions 2026-12-21). The two O1 rows marked "No" and "In part" were put back at the Stage 2 drawing and ruled there.

**The three marked "No" or "In part" go back to the owner squarely, each at its stage's drawing, with the earlier
ruling quoted beside the ask.** They are recorded here as ruled on 2026-12-18; a past ruling is reference, not
authority, and the owner decides which stands.

**Keeps** (a stage that finds itself breaking one of these stops and asks):

- The sidebar holds places only; every group wears its heading; nothing folds; Plan & billing stays in the foot; Help
  stays in the account menu; the phone's bottom bar is unchanged and its More sheet follows the sidebar's groups.
- "Also on your plan" stays a quiet group after Programs.
- Permits is not put inside Schedules (rejected earlier: some people who read permits cannot open Schedules).
- The Online payments tab stays hidden until a club has connected (12d-2 Q6). Only the turn-on moves.
- The Accounting tab row keeps the shape it shares with the coach's Money row (2026-10-18): Allocations and Payment
  requests are not joined. Tab rows stay one line and scroll sideways.
- A record page one level down has a back arrow and no tab row.
- The Venues list keeps its ruled shape (2026-11-26): a count with the names under it, a column for each kind of
  booking, four names then "and N more". No dotted lines in cells or lists.
- Families stays off by default for every role. Plan & billing and organization settings stay the owner's alone. Who
  may change each moved setting stays as it is today unless Stage 2's asks say otherwise.
- Coach books stay the team's (2026-11-06, Business Decisions ruling 3; "the club never writes a team's book"): the
  club sees each team's standing with the club and one cash figure of a team's books.
- Accounting and Members are never given to anyone limited to some levels, as Families and Sponsorships are not (Team
  Structure ruling aa, 2026-12-04).
- An Admin cannot demote or remove a co-owner, and nobody changes their own role (2026-09-26).
- The club's email allowance: three sends in any rolling 24 hours for the whole club, shared by everyone who can send
  (2026-10-22; shared with level leads by Team Structure ruling af).
- The phone's bottom bar and its three tiles are filled by the programs' own order, and a place added to the sidebar
  never takes a bar slot (`NAV_STANDARD.md` N8, N10).
- Household money is cancelled (2026-10-19): no sibling discount.
- Plan gates and prices are untouched. Every place keeps the entitlement it rides today
  (`docs/agents/strategy/PLAN_PRICING_FACTS.md` is the only home for those facts).

**A standing rule for new places (ruled yes, Stage 1 ask 3, 2026-12-18):** a new place names the group it joins and
the seat that uses it before it gets a sidebar row. Four places were added in six weeks, each "its own row", and nobody
was asked to look at the whole. It goes into `NAV_STANDARD.md` in the Stage 1 build.

## 6. Stages

Order as ruled (P1 A). Each stage is useful on its own. Sizes are rough. No stage has a date.

**What each stage takes from the review's drawings, and what it draws new.** The review holds four structure drawings
(the sidebar; Permits & venues with a venue page; Organization's Settings with Accounting's Setup tab; the invite
window). They cover parts of Stages 1 to 3 and nothing of Stages 4 to 6. What is taken as ruled is shown once at true
size, tagged, and not asked again.

| Stage | Taken from the review as ruled | Drawn new at true size |
|---|---|---|
| 1 | The five groups and what sits in each; one place with two tabs | The venue's own page; the Venues list with its Permits column; the phone's More sheet; Close a place on Permits and the Calendar; the one venue picker; the Overview's block. One session, smaller than usual |
| 2 | Where each card goes; Settings' four cards; Accounting's Setup tab | A light drawing: Setup and the short Settings page, the online payments card for a president and for anyone else, one way of saving. Needed mostly to put the two reopened rulings beside it |
| 3 | The list of seats and the two new switches | All of it: the invite window, the Manage window, the role guide, the step-down. The largest drawing |
| 4 | Nothing: the review did not draw it | All of it: the wall message and its ask, the one who-owes list, the tell-families step |
| 5 | Nothing | **No drawing for the renames:** a list of names, ruled once. A drawing only where an older screen cannot simply take the standard |
| 6 | Nothing | Each item on its own. The small ones (search and a filter on Permits, start next season for all teams) need little |

### Stage 1 — The sidebar, and venues beside permits

**What a volunteer sees.** Five named groups instead of two uneven ones. Calendar, Schedules and the fields are under
one heading. One place for permits and venues; a venue's name is a link everywhere; one page shows a park whole. The
sidebar's foot stays the last rows of the list, as today (ask 15). The Overview's block lists every place the person can open.

**Fixes 8 of the 52 rows:** president 1, Admin 2, house league 1, permits 3, marketing 1. **Asks behind it:** N1, V1.
**Size:** small to medium. The venue's own page is the new work; the rest is moving and linking.

- [x] **Kick-off:** [CLUB_SEATS_STAGE1_DRAWING_PROMPT.md](CLUB_SEATS_STAGE1_DRAWING_PROMPT.md) (a drawing session; the
  build prompt is written after the owner rules its asks).
- [x] True-size drawing session (2026-12-18): [CLUB_SEATS_STAGE1_DRAWING.html](CLUB_SEATS_STAGE1_DRAWING.html), the Claude Artifact "Club seats Stage 1 drawing", https://claude.ai/artifact/PEpzto9AwEiWX7B9XUCC4z. 18 asks with the owner (ask 16, typed places on the club side, added from his question); `/design` and `/ux` applied. Drawn: the sidebar for a president and for two narrower seats, desktop and the phone's More
  sheet; Permits & venues with both tabs; the venue page; Close a place offered from Permits and the Calendar. `/design`
  before hand-off. Asks include the standing rule in §5 and where the four word-out places sit.
- [x] **The owner ruled all 18 asks "Keep as recommended" (2026-12-18, pasted back from the drawing).** In words:
  1. **Words:** Where & when, Programs, Community, Get the word out, Club office, Also on your plan; "Permits & venues";
     "Venues" for "Venue library" (also in the about eight other messages that say it); "Around your club" for the
     Overview block. The tournament side's own page named Venues stays as it is.
  2. **Order:** Calendar, Schedules, Permits & venues; Public site first in its group.
  3. **Standing rule:** yes (§5).
  4. **Venue page vs today's window:** the page is where a venue is read; Edit opens today's window; the list's row
     opens the page; the window's Previous / Next go. Archived venue: chip + Bring back; no facilities: said in
     Facilities; no access: no link, old address answers as today's no-access page.
  5. **This week:** up to about eight rows with week arrows, then "and N more" and a door to the Calendar set to that
     venue; a link from a booking in another week opens that week.
  6. **Bookings from a program the reader cannot open:** teams and seasons named as today's venue window names them,
     plain text, never a link, with day and time; club events in the Calendar's masked words ("a club event").
  7. **Venue name for someone who cannot open venues:** plain text, same words.
  8. **Close a place on the Calendar:** yes, a cloud on each day's head, owner, Admins and league admins only.
  8a. **Close a place on the Permits tab:** no. It stays on the Venues tab's toolbar and on each venue's page.
  9. **Add a venue from a picker:** anyone who can save the form the picker sits in; adding only (§5).
  10. **Permits column / "Permits here":** this fiscal year's count, a dash when none; opens Permits set to that venue
      and that year.
  11. **Phone More sheet:** Permits & venues inside its group.
  12. **Search and a Venue pill on Permits:** in this stage, shown only when the club has permits.
  12b. **Print this week on the venue page:** in this stage, reusing the schedule Export PDF for one venue's week.
  13. **Overview block:** every place the person can open, as one quiet map in the sidebar's groups, each with its
      waiting count; two columns on a phone.
  14. **Old Venue library address:** redirects to the Venues tab; `/docs` changes the eight help passages.
  15. **Pin the foot:** no. The 2026-11-09 N4 ruling stands; the foot rides the list (§5).
  16. **Typed places:** library venues only on the club side; places already typed stay; the coaches portal unchanged
      (§5).
- [x] Stage 1 build prompt (2026-12-18): [CLUB_SEATS_STAGE1_BUILD_PROMPT.md](CLUB_SEATS_STAGE1_BUILD_PROMPT.md), three
  sessions (1A sidebar, two tabs, Overview map; 1B the venue page and Permits; 1C links, one picker, Calendar cloud, close).
  Found while writing it: the tryout day is a coaches portal screen, so under ask 16's own words it keeps typed places;
  put to the owner 2026-12-18; **ruled 2026-12-19: the tryout day keeps typed places.**
- [x] `/marketing`: the words, ruled as ask 1 above (2026-12-18).
- [x] Regroup the sidebar and the phone More sheet from the single source (`lib/admin-kit-nav.ts`: `clubPlaceGroups`,
  `placeGroupHeading`, `clubSheetGroups`). No place is added, removed or regated. **Built 2026-12-18 (Session 1A):** five
  headings from `CLUB_PLACE_HEADINGS`; Calendar, Schedules and Permits & venues are rows of Where & when, not unheaded rows;
  the president's More sheet is 18 entries (the prompt's 19 counted one twice).
- ~~Pin the sidebar's foot~~: struck by ask 15 (2026-12-18). The foot stays as ruled on 2026-11-09; the build checks the
  taller president's list at 1366 × 768 scrolls as today.
- [x] Move the Venues tab from Organization to the permits place (`app/[orgSlug]/admin/org/venues/` →
  under `app/[orgSlug]/admin/permits/`; `PermitsFrame.tsx`, `kitPermitsLink`, `kitOrgLinks`, `clubPlaceAt`). The old
  address redirects. Who can open it does not change: both already answer to `canReadVenueLibrary`. **Built 2026-12-18
  (Session 1A):** `/admin/permits/venues`; `proxy.ts` forwards `/admin/org/venues` (and its `?view=permits` to `/admin/permits`);
  "Venue library" retired from every customer-read word. Someone whose only Organization tab was the Venue library now has
  no Organization row.
- [x] The venue's own page: this week, its permits, its details. A Permits column on the Venues list. Built 2026-12-19 (Session 1B), committed `5f2083d98`, walk §698 passed 34 of 34.
- [x] A venue name is a link wherever it appears on the club side: Calendar, Schedules, Permits, a team's week, a house
  league schedule. **Built 2026-12-19 (Session 1C):** one shared name (`VenueName`, gated as Permits & venues is) at
  thirteen read places: the Calendar's week card (the place on its own line, as drawn) and booking window, a schedule's
  Place fact, grid rows and slot window, the Schedules list (computer), Permits (computer) and a permit's window, an
  event's page and window, a house league game's and practice's window, a rep team's schedule window, house league's view
  of a club schedule. A booking's link opens the page at its week. **Left plain, put to the owner:** rows that are one
  button or link (the Calendar's phone and List rows, a season's list rows, Events rows, Schedules phone rows), the
  Overview's two closure cards, Find the time's ticks, a tournament day, the clash line and sentences.
- [x] One venue picker used everywhere, which can always add a venue on the spot (census 2026-12-18: eleven pickers on the club side, three add today: Events, Add permit, house league's own time; who may add: ask 9; the earlier "about sixteen, five" was a first read). On the club side it no longer takes a typed place (ask 16). **Built 2026-12-19 (Session 1C):** re-counted eight club
  forms in seven places (the drawing's eleven held the tryout day, the coaches portal and the Close a place ticks); Add a
  venue added to Move this event, Edit permit, New schedule and the house league game and practice. Those two take
  library venues only through the shared field's new club-only setting; a coach's schedule, a tryout day (owner
  2026-12-19) and tournaments are unchanged and pinned by a test. No access change: every form but Events is saved only by
  the library's savers already.
- [x] "Close a place" offered from the Calendar's day heads as well (ask 8); not on the Permits tab (ask 8a). **Built
  2026-12-19 (Session 1C):** the Week view's day heads, computer and phone, today through the last day a closure can
  start; owner, Admins and league admins. List and Month carry none (List is not drawn; a Month day is already a button).
- [x] The Overview's "Your programs" block (`ClubHubKit.tsx`): today it lists Accounting, Families and Public site,
  which are not programs, and leaves out Events, People, Communications, Sponsorships, Permits and Schedules. **Built
  2026-12-18 (Session 1A):** replaced by "Around your club", the sidebar's groups side by side with each place's waiting
  count; a league not running is one quiet row with Start a season. Calls made in the build: the public site keeps its
  Online/Offline chip; no captions.
- [x] Riders from Stage 6, kept in this stage by asks 12 and 12b (2026-12-18), built 2026-12-19 (Session 1B, walk §698 passed 34 of 34): **print a park's week from the venue
  page** (item 3) and **search and a Venue pill on Permits** (item 4). Stage 6 drops both.
- [x] Records: `docs/agents/design/NAV_STANDARD.md` rewritten to the five groups (it is already out of date: it does
  not list People, Sponsorships or Events); the nav guard tests; the design decisions log; help pages via `/docs`. **Done
  2026-12-18 (Session 1A):** N2, N7, N10 and N11 and the standing rule; the guards; the log entry; help in six guides (the
  old name "venue library" kept only as a search word on the "Where did Permits and Venues go?" answer).
- [x] `npm run check:layout -- --changed` at desktop and phone, and at 1366 × 768 for the foot. `/review`. **Done
  2026-12-19 (Session 1C):** `/review` high-risk, four lenses, every finding fixed; the layout recheck found nothing new on
  the Calendar (Week, List) and house league's schedule at 361, 768 and 1440, and on a booking's window at 361. The
  window's pairs at 768 and 1440 were not measured: its probe pressed the middle of a card, where the venue link lies, so it
  now presses the card's corner (checked by hand to open the window at 768, 1024 and 1440). The release sweep measures them.
- [x] The combined Stage 1 walk (§701): passed 35 of 35, no issues, 2026-12-19.

### Stage 2 — Settings in the place they govern

**What a volunteer sees.** Organization › Settings is about one screen: the club, sign-in and privacy, the club's rules,
delete. A treasurer finds every money setting in Accounting › Setup, including where online payments is turned on and
who turns it on. GST/HST is asked once. People holds its own document rules.

**Fixes 7 of the 52 rows:** president 3, treasurer 3, Admin 1. **Asks behind it:** O1, O2. **Size:** medium. It moves
screens; it does not change what a club or a family is charged (the GST/HST question it removes was checked
2026-12-19 and charges correctly today, §9).

- [x] **Put two earlier rulings beside this stage's asks** (§5) — done 2026-12-19 as the drawing's ask 1, each ruling quoted with what it protected (12-12: one card, not copies on program screens; 12-14: the payments list inside the Online payments tab, not its own tab); ten tabs measured at 1366 end about 1,250 px of 1,334. Not yet ruled: the online payments card was ruled to stay where it is
  on 2026-12-12, and a tenth Accounting tab was something the 2026-12-14 ruling avoided. If the owner keeps O1 as
  ruled, both records change here. If not, the card stays in Settings and Setup holds three settings.
- [x] True-size drawing session (prompt: [CLUB_SEATS_STAGE2_DRAWING_PROMPT.md](CLUB_SEATS_STAGE2_DRAWING_PROMPT.md), 2026-12-19) — **drawn 2026-12-19:** [CLUB_SEATS_STAGE2_DRAWING.html](CLUB_SEATS_STAGE2_DRAWING.html), the Claude Artifact "Club seats Stage 2 drawing", https://claude.ai/artifact/3wbSDu7acqRFDgfKtSQAwi; `/design` and `/ux` applied; nine asks with the owner, not yet ruled. Found: The board and Members never share a row; Settings saves five ways; the fiscal year moves as one window; GST/HST must show in Setup for a club with Sponsorships; the role guide wrongly says Admins can't open Settings; the payments terms name "Settings" and "the Payouts card" (/legal: fix in their next version, not one of its own); no database change (/dba). Original scope: Organization's tab row and the four-card Settings page; Accounting › Setup; People ›
  Setup; the online payments card as a president and as anyone else. `/design`. Asks include who may read and who may
  change each moved setting (kept as today unless ruled), and one way of saving (today one page mixes a page-wide Save,
  a card's own Save, and switches that save at once).
- [x] **Owner rulings during the drawing (2026-12-19), binding for the build:** (1) Settings carries no pointer lines between its groups: no club is live, so nobody needs to be told a setting moved; the one Public site line lives inside the Club details window (O1's "one line in the club's details"). (2) A club can no longer change its FieldLogicHQ web address: it connects its own in Public site, or asks support (platform staff can already change it, with a logged reason). **Amended the same day, after seeing it built:** a change by us is the exception and the product never offers it, so no club screen or refusal says "ask us" about the address. The address is made from the name at sign-up, so the paid start page's "you can change it later" comes out for clubs, and Public site's own-address panel stops pointing to Settings. Whether tournament organizers and coaches' team workspaces keep changing theirs is the drawing's ask 10 (recommended: they keep it; neither can connect its own address). With no club live, old addresses are rewritten, not forwarded (ask 8).
- [x] The renamed Members tab and the existing read-only "The board" tab are drawn together: the placeholder "Board
  and access" would sit beside a tab already called "The board". The stage also gives that tab an entrance for someone
  with no other Organization tab, or says why not. **Resolved at the drawing (2026-12-19):** one tab, The board, for both
  views (ask 2), and no new entrance (ask 5); built in Session 2A.
- [x] **The owner ruled all ten asks of the Stage 2 drawing as recommended (2026-12-19, "i agree with all of your recommendations")**, plus his two own rulings above; the build prompt is [CLUB_SEATS_STAGE2_BUILD_PROMPT.md](CLUB_SEATS_STAGE2_BUILD_PROMPT.md) (three sessions, 2A to 2C), whose "What the owner ruled" holds each in words: the card moves and Setup is last (ask 1); The board for both views, Setup / Settings, Online payments with "Turn on online payments" (ask 2); changes as today, reads widen to anyone who opens Accounting, the Admin-without-Accounting edge accepted (ask 3); rows with the answer in its own column opening record windows, no Done (ask 4); no new entrance for The board (ask 5); GST/HST a read line in Sponsorships and Events, shown in Setup with Sponsorships or paid events (ask 6); the fiscal year window opened in place from Budget too (ask 7); links rewritten, not forwarded (ask 8); a Setup tab on Permits & venues (ask 9); the web address read only for clubs, tournaments and team workspaces keep theirs (ask 10).
- [x] `/marketing` (words ruled with ask 2): the new name for Members (O2), "Setup" against "Settings", one name for online payments (today
  "Payouts", "Online payments" and "Let families and teams pay online").
- [x] Organization: tab order and the renamed Members tab (`kitOrgLinks`); Settings reduced to four cards
  (`SettingsKit.tsx`); "Your public site" becomes one line in the club's details. **Built 2026-12-19 (Session 2A):** The board
  first, Audit log last (tournaments keep Members, team workspaces Staff & access); Settings as four groups of rows that
  show their answer and open record windows; the club web address a fact, refused by the server for a club; the Settings
  cards bound for Accounting and People stay on the page until 2B and 2C move them. Walk: the Claude Artifact "Club seats
  Stage 2A walk", https://claude.ai/artifact/72fyevVW2MGe44mUTv9Wzp ([CLUB_SEATS_S2A_WALK.html](CLUB_SEATS_S2A_WALK.html)); **passed 35/35, no issues, 2026-12-19** (ledger §705).
- [x] **Ruled 2026-12-19 in Session 2B (ask 2B-1, "Settings for them", as recommended):** League Plus carries online payments,
  the refund policy, Sponsorships and paid events but not Accounting (`lib/plan-config.ts`), which neither this plan nor the
  drawing had caught. A club whose plan has no Accounting finds the refund policy, GST/HST and online payments rows and windows
  on Organization › Settings, in a "Money" group; a club with Accounting finds them only in Accounting › Setup. Never both;
  every pointer names the home the club has (`lib/money-setup.ts`); the home is the plan's shape, never the seat. No plan
  gate changes.
- [x] Accounting › Setup, a new last tab (`accountingTabs`, a new page under `app/[orgSlug]/admin/accounting/`): the
  fiscal year's start (moved from Budget › Tools), the online payments turn-on (`PayoutsCard.tsx`), the refund policy
  (`RefundPolicyCard.tsx`), GST/HST (`GstHstCard.tsx`). The Online payments tab keeps its rule: hidden until connected.
  **Built 2026-12-19 (Session 2B):** four rows opening record windows (`MoneySettings.tsx`, shared with Settings' Money
  group); the fiscal year window whole (its year and dates on two lines, no Done foot), still opened in place from Budget ›
  Tools and Budget's empty plan; the online payments card as a record window, its pencil the window's, the non-owner line
  naming the owner; refund policy read by anyone who opens Accounting (route widened; write stays the owner's); `?open=`
  opens a row's window. Settings lost the three cards and the treasurer's tab. One name, Online payments, across ~40
  sentences (the Tournament plan's tab too: "Settings & access › Online payments"). The money links (`payoutsPath`,
  `paidShutHref`, the fees hint, an event's refund door, the tournament side's payouts forward) were rewritten in 2B, not
  2C: Settings losing the cards would otherwise strand them.
- [x] GST/HST asked once: Sponsorships › Setup and Events read the one answer and point to where it is set. **This is
  a question of where it is asked, not what is charged:** the check of 2026-12-19 (§9) found the date fills itself
  when Sponsorships switches it on. The task removes Sponsorships' second question; an earlier date is set in Setup.
  **Built 2026-12-19 (Session 2B):** Invoice details reads the line (no switch, no number; the pencil edits the rest);
  Sponsorships no longer writes or audits GST/HST; the route answers with Sponsorships or paid events (`gstHstShows`); an
  event's and a camp's Taxable / Exempt choice gain the one line for a registered club, a link only for someone who can open
  where it is set.
- [x] **Session 2B walked:** the Claude Artifact "Club seats Stage 2B walk", https://claude.ai/artifact/UR8gF68mkceooeESoLuHvw
  ([CLUB_SEATS_S2B_WALK.html](CLUB_SEATS_S2B_WALK.html)); **passed 41/41, no issues, 2026-12-21** (ledger §707).
- [x] People › Setup (`peopleTabs`, `PeopleSettingsCard.tsx`). "Booking on the club's time" moves to Permits & venues
  (`ClubTimeCard.tsx`). **Built 2026-12-21 (Session 2C):** People › Setup, People's last tab for the owner and Admins,
  holds one row, People and documents, opening a record window (Due soon, Send reminders, Keep saved files); Permits &
  venues › Setup, its third tab for the owner and Admins once the club holds a permit, holds Booking on the club’s time the
  same way (`lib/place-setup.ts` decides both; the page's own server gate sends anyone else to the place's front page).
  ⚖ The permit fact is read beside the brief, never inside it (the 13c measured gate), and only while the reader is in
  Permits & venues; the first permit grows the tab and the last takes it away. Settings lost both cards; the two card
  files are deleted. The add-document note and the first permit's pointer name the new places.
- [x] Old addresses redirect. Help pages via `/docs`. The design decisions log records the Online payments tab as
  second-last. **Ruled otherwise at the drawing (ask 8): links are rewritten, not forwarded,** so no old address is kept.
  Done 2026-12-21: every link to a moved setting opens its new place, the two birthday links open Settings' window with
  `?open=birthdays` (the Session 2A anchor they pointed at no longer existed), and help names the new places in every
  guide (`/docs`: Organization's Settings article rewritten, a new Accounting › Setup article, the club-time answer moved
  to Permits & venues, the Members-page lines for a club now The board). The decisions log recorded the Online payments
  tab as second-last in 2B (2026-12-19) and the Setup rule in 2C (2026-12-21).
- [x] Payments Terms follow-up: recorded in the `/legal` index (2026-12-21) — the next version names no screen; no version
  is published for this alone.
- [x] `npm run check:layout -- --changed`. `/review`. **Layout done 2026-12-21:** the four new Setup screens (each page and its
  window) joined the sweep's list and passed at 361, 768, 1366 and 1440 with the Settings, People and Permits screens; no
  new findings. `/review` of 2C (2A and 2B were reviewed in their sessions), 2026-12-21: three lenses; one Medium (a direct load of Permits & venues › Setup drew the tab row without its Setup tab until a second read) and four Low fixed, no Critical or High.
- [x] **Stage 2 walk** (passed 2026-12-21, 44 of 44, ledger §711) (the whole stage, 2C in full): the Claude Artifact "Club seats Stage 2 walk",
  https://claude.ai/artifact/Jx5X913VWhxxGQPWj6W1wW ([CLUB_SEATS_STAGE2_WALK.html](CLUB_SEATS_STAGE2_WALK.html)), 44 steps.

### Stage 3 — Seats

**What a volunteer sees.** A president invites someone by what they will do for the club, picks a level where one is
needed, and reads what that person will and will not reach before sending. A head of rep, a fields volunteer and a
website volunteer each get a way in that is not the whole club. A head of a level sees their own coaches' documents. An
Admin can set access for people below them. A president can hand the club on and step down.

**Fixes 8 of the 52 rows:** president 2, Admin 1, house league 1, rep 2, select 1, marketing 1. **Asks behind it:** A1,
A2, H1. **Size:** large.

- [x] **`/legal` done 2026-12-21, before the drawing:** `docs/agents/legal/CLUB_SEATS_STAGE3_SEATS_REVIEW.md`. No gate and
  no policy version if its MUSTs hold; the drawing carries its build rules and five asks, and puts the owner's 2026-12-19
  ruling (whoever manages members gives any access, ledger §697) beside A2, whose wording below it overtook.
  **`/legal` before the drawing is ruled, not after the build.** The stage changes who can reach people's
  information: a level head reading their coaches' documents, a website volunteer emailing every family, an Admin
  granting access. Check it against the Privacy policy and the Data Terms as published; a policy that promises what the
  product does not do is a defect to route, not wording to soften.
- [x] **Put the 2026-12-09 ruling beside this stage's asks** (§5): drawn as ask 2, the ruling quoted beside it; ruled
  2026-12-21 (B, below).
- [x] Held by earlier rulings and not reopened: a level head is never given Accounting or Members (Team Structure aa); an
  Admin cannot demote or remove a co-owner; nobody changes their own role. (Who may make an Admin: ask 1, below.)
- [x] Already in the ideas backlog, and answered or carried here: "a Schedules permission the owner can give a member"
  (the fields and permits switch); "change a club's owner without writing to us" (H1, the step-down); "a reader-only
  Accounting seat for a board member" (ask 8: not in this stage, stays in the ideas backlog).
- [x] `/billing` check, 2026-12-21: each invite choice counts against the plan's member limit exactly as its role does
  today; the four new choices count as Staff. Nothing to ask.
- [x] **The owner ruled all 13 asks as recommended, 2026-12-21** ("i agree with all recommendations in the drawing"). In
  words (the drawing's ask cards are the full text):
  1. **Who may make an Admin: December 19 kept.** Whoever manages members sets roles and access below the owner, Admin
     included, never on their own row or an owner's (ledger §697). A2's December 18 words ("the president still sets
     Admins and the money seats") are superseded. The protection is ask 5's code.
  2. **People for a head of a level: B.** Their level's coaches and those coaches' document dates and statuses; opening
     saved files is off by default and switchable in Manage; a level head may change dates and add a renewal but never
     deletes a file or a person. This changes the 2026-12-09 bar (§5).
  3. **What each choice opens, as drawn.** Head of rep teams: Staff, Rep teams (every level, run the teams), People (rep
     coaches, no saved files), Communications, Fields and permits; Tournaments off. Head of a level: Staff limited to one
     level, run the teams, People (that level's coaches), Communications; Tournaments off. Fields and permits: Staff with
     the fields switch; Tournaments off. Website and announcements: Staff with Public site, the website switch, News and
     photos, Communications, Sponsorships; Tournaments off. "Its families" means emailing the rep families through
     Communications, never the Families book. The fields and website switches are barred for a member limited to some
     levels. Never with any choice: the Families book, Plan & billing, the club's settings, the site's web address and
     on/off switch, recording a family's photo answer.
  4. **News and photos on by default for Website and announcements**, and its Opens line says it includes every family's
     answer about photos of their children. Recording an answer stays with the owner and Admins.
  5. **An emailed code for anyone without two-step**, on all three steps that ask for a code: making an Admin, making a
     co-owner, stepping down. With two-step on, nothing changes.
  6. **When an owner steps down, every other owner gets an email**, and the one stepping down gets a copy.
  7. **The payer on step-down: say it, move the email, warn.** The window says who the plan is billed to and that they
     can't open Plan & billing afterwards, and offers Open Plan & billing; the billing email moves to the remaining owner,
     as closing an account does. Never blocks.
  8. **No reader-only Accounting seat in this stage** (ideas backlog).
  9. **The four sidebars as drawn:** Head of rep teams gains Permits & venues; the fields switch opens the Calendar; the
     website volunteer keeps Sponsorships (invoice details stay with owner, Admins and the treasurer).
  10. **The words as `/marketing` proposed** (the drawing's blue underlines): the question as the field, the ten names,
      "Which level?", "Title on the board", Opens / Doesn't open, Step down as owner; hints in the shipped short form.
      "Seat" is never shown.
  11. **Widen the level-lead rule:** whoever runs every level writes to every level's families and coaches; the website
      switch opens Communications for its every-family email. No new switch. `/legal` re-reads it in the build.
  12. **Title on the board is filled with the choice's name** ("Head of Select" for a level) unless the president types
      another; the Role column shows the role underneath; Manage keeps today's six roles. Nothing new is stored.
  13. **The fields switch adds its holder to all three rules** (permits; venues; close a place) and takes nothing away;
      its holder also gets the "asked for time" notices.
  Build prompt: [CLUB_SEATS_STAGE3_BUILD_PROMPT.md](CLUB_SEATS_STAGE3_BUILD_PROMPT.md) (written 2026-12-21).
- [x] **Owner question found writing the build prompt, RULED 2026-12-21 (Session 3A start): not offered.** May a League
  admin or League registrar be given the fields switch? Permits are owner-and-Admin only because "the person it limits
  never changes it" (Scheduling end to end S6·5, 2026-11-30), and ruling 13 adds the switch's holder to permits. The owner
  chose the recommendation: the fields switch is not offered to those two roles (Manage shows it barred with the reason;
  the server refuses it and the gates ignore a stray grant).
- [x] **Found at 3A, RULED 2026-12-21: "runs every level" lives in the person's access, no database change.** The code
  had no way for anyone below Admin to RUN teams at every level: "Run the teams" exists only for a member limited to some
  levels (`runs_rep_groups`, which the database refuses without a limit, mig 605's CHECK), and a Staff member with Rep
  teams and no limit reads every level and changes none. Rulings 3 (Head of rep teams: every level, running the teams)
  and 11 (whoever runs every level writes to every level's families) assumed it existed. The owner chose: a per-member
  access key (`runs_every_level`, in `organization_members.capabilities`), shown in Manage as "Run the teams / Look only"
  under "Every level"; the one rule for changing a club team (`mayChangeClubTeam`) reads it. No migration.
- [x] **Drawn 2026-12-21:** the Claude Artifact "Club seats Stage 3 drawing",
  https://claude.ai/artifact/BmEQwhr1QhoxHMTH51Wb4z, saved copy [CLUB_SEATS_STAGE3_DRAWING.html](CLUB_SEATS_STAGE3_DRAWING.html);
  `/design`, `/ux` and `/marketing` applied; 13 asks. The census found four things the plan did not know, each now an
  ask: Staff never open Communications, so a head of rep teams over every level cannot email a rep family on today's
  switches (ask 11); a person's documents belong to the person, so a level head sees every document of a coach who also
  coaches elsewhere (ask 2); the fields switch joins three rules that differ today (ask 13); the club's plan stays on the
  first paying owner's card and email when they step down (ask 7). Also found: document types are editable by anyone who
  opens People (a build rule before a level head opens People), and the code check asks nothing of anyone without
  two-step (ask 5). `/billing`: each choice counts exactly as its role, the new four as Staff. `/dba`: no migration.
- [x] True-size drawing session (prompt [CLUB_SEATS_STAGE3_DRAWING_PROMPT.md](CLUB_SEATS_STAGE3_DRAWING_PROMPT.md)),
  2026-12-21, `/design` applied: the invite window, the Manage window with the two new switches, the role guide, the
  step-down, the four sidebars, People for a level head, the every-family email. What an Admin may grant: ask 1 (above).
- [x] `/marketing`, 2026-12-21: the words of ask 10.
- [x] No column or stored value (`/dba`, 2026-12-21): the two new switch keys live in the existing per-member access
  overrides, which carry no database check. The data dictionary entry for those overrides names the two keys in the
  build.
- [x] The two new switches in `lib/roles.ts` (`Capability`, `ROLE_DEFAULTS`, `hasCapability`), each paired with the
  entitlement its place already rides: **fields and permits** (change permits and venues, hand out time: today the
  owner and Admins only, `kitSchedulesLink` and the permits write rules) and **website and announcements** (edit the
  site, email every family: today the owner and Admins only). Every door behind each switch is gated, not only the
  sidebar link: a read that is gated in one place and open in another is the defect this repo has met before.
  **Built 2026-12-22 (Session 3A, committed `27998a91b`, walk §716 passed 38 of 38).**
- [x] Seats as starting sets (`lib/board-roles.ts`), the invite window (`InviteMemberDialog.tsx`), the Manage window
  (`ManageMemberDialog.tsx`), the role guide (`RoleGuide.tsx`) covering every place the sidebar now holds. **Built
  2026-12-22 (Session 3B, walk §718):** the ten choices and their starting sets, Opens lines and guide cells live in one
  table (`lib/invite-choices.ts`), checked against the gates by test; the server writes the choice's set, level and
  title; nothing stores the choice but the Audit log line. Manage's switches came in 3A.
- [x] A level head reads their own level's coaches and those coaches' document dates and statuses, and no one else's, on
  every door (list, person page, export, reminders, "needs a new one", the assignment warning); opening saved files only
  when switched on in Manage, each open recorded first; no deleting a file or a person (ask 2). **Built 2026-12-22
  (Session 3A, committed `27998a91b`, walk §716).**
- [x] House league seats can be invited before the club's first season exists (`orgRunsHouseLeague` is the gate today).
  **Built 2026-12-22 (3B):** offered whenever the plan carries house league, in the invite and Manage; their Opens line
  says the season list stays empty until the first season.
- [x] A2 as ruled 2026-12-19 and kept 2026-12-21 (ask 1): whoever manages members sets roles and access below the owner,
  Admin included, never on their own row or an owner's; making an Admin asks for a code (an emailed one without
  two-step, ask 5). Every change stays on the Audit log, written before the change takes effect or alarmed on failure
  (`/legal` SHOULD). **Built:** the roles and access in 3A (`27998a91b`); the emailed code 2026-12-23 (Session 3C, walk
  §720): Making an Admin in Manage, inviting someone as an Admin and making a co-owner ask a person with no two-step for
  a 6-digit code emailed to them (one use, 10 minutes, bound to the person, the sign-in and the one step). Every change
  is written to the Audit log first, and a failed write raises an alarm (`writeOrReport`).
- [x] H1: an owner steps down once another owner exists, with the same code check as today's owner changes; they become
  an Admin or leave the club. **No door may leave a club with no owner.** **Built 2026-12-23 (Session 3C, walk §720):**
  the door is on the owner's own row in Manage; Become an Admin or Leave the club (the account stays); the plan
  callout; the other owners emailed. The server refuses the last owner, re-counts after the change and puts it back if
  two owners stepped down at once; an owner can no longer change their own role in Manage. `/billing` and `/legal` read
  the as-built (`docs/agents/legal/CLUB_SEATS_STAGE3C_ASBUILT_REVIEW.md`).
- [x] `tests/unit/role-defaults-guard.test.ts` and the gate tests updated in the same change (3A, 3B; 3C adds
  `tests/unit/club-seats-stage3c.test.ts`). Help pages via `/docs` in each session.
- [x] `npm run typecheck` (shared modules and auth). `npm run check:layout -- --changed`. `/review`, with the security
  pass. **3C, 2026-12-23:** typecheck clean; layout clean on Manage, the co-owner window and the new step-down window
  (desktop, tablet, phone); `/review` high-risk, four lenses, no Critical or High, its fixes applied (ledger §720).
- [x] **3C hand-off questions, RULED 2026-12-23 (owner: "agree with all recommendations").** Committed `785dbe336`.
  1. **The emailed code shows in the window on staging too,** only for an undeliverable test address and only where the
     database is not production (staging is a production build on the dev database). Today it shows on the dev
     server only.
  2. **One owner cannot demote or remove another owner.** The server refuses it, which also closes the race where two
     owners act on each other at once. An owner still leaves only by stepping down.
  3. **The ~25 older strings where "seat" means a position in the club** (People setup, communications help, the
     account-close words, coach staff chat) are fixed in Stage 5, not now.
  4. **Privacy, next dated version:** one sentence that a person without two-step gets an emailed one-time code, of
     which only a one-way record of use is kept for a few minutes. It rides the next version, with no notice email
     (`docs/agents/legal/CLUB_SEATS_STAGE3C_ASBUILT_REVIEW.md` finding 2).
- [x] Rulings 1 and 2 built on dev 2026-12-23, after §720 passed (no migration): the emailed code shows in the window for a reserved test address on any non-production database (dev server and staging; production or an unknown database never), and the server refuses one owner demoting or removing another (`owner_row_peer`, before anything is written). Tests in `club-seats-stage3c.test.ts`; `/review` 2026-12-23 (high-risk): one hardening applied, the window's test is a positive match on the dev project's own address (a custom database address could have hidden production). No walk raised.

### Stage 4 — Hand-offs

**What a volunteer sees.** At each wall the screen names who can do the thing and offers to ask them. Every "owed to the
club" figure opens one list. When registration opens, one short checklist offers the site, the email, the poster and the
social picture.

**Fixes 7 of the 52 rows:** treasurer 2, Admin 1, house league 1, select 2, marketing 1. **Size:** medium.

**Builds on:** Club journeys 13d, "hand-offs between people" (built and closed), and the standing rule "a row the club
cannot fix says who can" (2026-10-17). 13f, "actions that reach a family say so", is still parked under the board's
"Club, after launch" and is not taken by this stage.

- [x] True-size drawing session (prompt written 2026-12-23, [CLUB_SEATS_STAGE4_DRAWING_PROMPT.md](CLUB_SEATS_STAGE4_DRAWING_PROMPT.md); it corrects this stage's premise: the page walls already name the owner, so the gaps are the ask, a sign where a control is absent, and the tell-families step): the wall message and its ask at each wall the review found (a treasurer refunding a
  family; an Admin opening Families; a level head handing out time; a level head looking up a family, which stays
  closed by design); the one who-owes list; the tell-families step. `/design`. Asks include what an ask sends and to
  whom (house league's Ask for time is the model), and whether the list replaces or sits over the three lists of today
  (by team, by what is coming due, inside each house league season).
  **Drawn 2026-12-23** (artifact https://claude.ai/artifact/V4Wb1oPg22Tvbh1TnXCBRs, saved copy
  [CLUB_SEATS_STAGE4_DRAWING.html](CLUB_SEATS_STAGE4_DRAWING.html)); walk of today's walls on dev, code census, `/design`
  and `/ux` applied. **14 asks with the owner, unruled.** What the census and the walk found, in words:
  (1) every page wall already names the owner; its second sentence is out of date since the 12-19 member-manager ruling
  (it says only the owner gives access), and only the first-invited owner is ever named; (2) Accounting and Members tell
  a member limited to some teams that the owner can give access, which can never happen, and the Schedules wall omits
  the Fields and permits holders (ask 5, a correction); (3) Ask for time stores one row per season, tells owners and
  Fields holders by bell (never plain admins, never the asker), shows admins its Overview card, sends no email and
  writes no Audit log line; nothing lists who manages members today; (4) a treasurer never stands at a Refund button
  (Registrations, tournament registrations and Events are each closed whole; the payment window already says who
  refunds); the one dead end is the season Money footer "Fees are marked received, refunded and corrected on
  Registrations" (ask 7); (5) walked: a treasurer who opens a tournament's pages from a link gets the whole tournament
  frame with Add team and a bare "Forbidden · Try again" (ask 13); a staff member's wall reads "can give a staff
  access" (a word missing); (6) the owed figure is the same on both screens, and the band already reads each live
  season's still-owing total and player count, so a list with a row per team and per season needs no new read (ask 8);
  (7) opening registration emails no family, puts the season on the site by itself, there is no Website switch on a
  season, the season email reaches only registered families, poster and picture are one window (owner, admins,
  league admins), and the every-family email is the owner's, the admins' and the website volunteer's only (ask 10);
  rep tryouts open the same way (ask 11). Fixtures missing for the build's walk: an Admin with Families off, a season
  with no field time.
- [x] **The owner ruled all 14 asks as recommended (2026-12-23: "i agree with all recommendations in the drawing go ahead
  with the build prompt").** In words:
  (1) a page wall whose access can be switched on gets **Ask for access**: one in-app notice and a card on the Overview,
  once per 7 days, no email, exactly like Ask for time; (2) the ask tells the **owners and anyone who manages members**,
  never the asker; an ask for field time tells the owners and the Fields and permits holders; (3) only walls whose access
  can be switched on for that person get the button; walls decided by role (Season email, PDF settings) or the owner's
  alone (Settings, Plan & billing, the Audit log) get none and keep naming who opens them; (4) the card and the notice
  open The board with that person's Manage window open and the page marked; giving the access (the switch, or a role that
  opens the page) answers it: the card and every copy of the notice clear for everyone, and the asker gets one notice;
  **Leave it** clears them too and tells no one; an ask never expires; no Audit log line for the ask itself; (5) Accounting
  and Members get the closed-on-purpose wording for a member limited to some teams (as Families and Sponsorships), the
  Schedules wall names the Fields and permits holders, and the staff wall's missing word is restored; (6) a level head's
  closed walls (Families, Accounting, Members, Sponsorships) get no button and a sentence saying who can help and what
  they can do instead; on Families it names the owner as the one who can look a family up and lists no other holder (a
  privacy reason); (7) a season's Money page, for anyone who can't open Registrations, replaces its footer with one fixed
  sentence: the owner by name, then the roles who refund (the payment window's words); (8) a new page, **Accounting ›
  Owed to the club**: a band, one row per team and one row per live house league season (totals the band already reads,
  so the figures agree to the cent), each row opening where the detail lives; the three lists of today stay; a treasurer
  sees the house league rows read-only; (9) the "Owed to the club" tile opens that page for the treasurer and the owner
  alike; (10) a **Tell families it's open** card on a house league season's Overview while registration is open, three
  rows (the site, already done; an email to every family, which opens the existing every-family window and ticks when
  any every-family email went out after registration opened, saying only that; the poster and picture, which never
  ticks), each marked by what the viewer can do or naming who can; plus a short card on the website volunteer's Overview;
  no gate moves; (11) house league only now, rep tryouts next as the same pattern (its own small drawing); (12) the words
  from `/marketing`, one pass over every placeholder before the build; (13) a tournament's pages, for someone who holds
  none of the tournament controls, show the page wall with the ask, and the tournament sidebar collapses to the way back;
  (14) a level head gets **Ask for this time** on the practice booking line they already read ("The club hasn't given …
  at this time"), answered by the owners and the Fields and permits holders, once per 7 days per team; the practice still
  saves. **Re-ruled 2026-12-25, both as recommended:** a level head reads that line only where they also coach the team, so
  the button goes to **the team's coaches too** (anyone who can add to that team's schedule and can't give field time); and
  it shows on **both lines**, the told (amber) one and the refused (red) one, where the practice can't save until the club
  gives the time. Build prompt: [CLUB_SEATS_STAGE4_BUILD_PROMPT.md](CLUB_SEATS_STAGE4_BUILD_PROMPT.md) (three sessions, 4A to 4C).
- [x] `/legal` on the ask if it sends an email, and on the tell-families email (anti-spam rules for what the platform
  sends). **Full pass 2026-12-23 after the rulings:**
  [CLUB_SEATS_STAGE4_HANDOFFS_REVIEW.md](../../agents/legal/CLUB_SEATS_STAGE4_HANDOFFS_REVIEW.md): no gate, no new policy
  version; 14 MUSTs, now build rules in the build prompt. Every ask
  is an in-app notice (no email, no anti-spam question); the ask names a person and a page, never a family; "Write the
  email" opens the existing every-family window, composing nothing.
- [x] **Session 4A built 2026-12-23** (migrations 675 and 676 applied to dev; walk [CLUB_SEATS_S4A_WALK.html](CLUB_SEATS_S4A_WALK.html), 36 steps, ledger §725, **passed 36 of 36, 0 issues, 2026-12-25**; fixtures `scripts/seed-club-seats-stage4.mjs`). In words: a page wall that one switch would open shows **Ask for access** beside Back (asked, the seen line while it waits, Ask again after 7 days, at most 5 asks a day per person); the owners and everyone who manages members get one bell notice (Needs attention) and one Overview card, never the asker; the card and the notice open The board with that person's Manage window open and the row tinted; a change to the member that opens the page answers it (the notices are deleted for everyone and the asker gets "You can open {page} now", naming no one); **Leave it** deletes them and tells no one. Walls with no ask: Calendar and Organization (no single switch opens them), the owner's pages, role-decided pages, and every wall a member limited to some teams can never be given; those say what to do instead (Families, Accounting, Members, Sponsorships, Schedules). The grant sentence is the 12-19 wording; Schedules names the Fields and permits holders; "a staff member" restored. A tournament page, for a club member with neither Tournaments nor any tournament control, is the wall with its ask (decided on the server by a new tournaments layout; the event header, sidebar and tab name collapse too). **Found while building:** Families is never an admin default (an explicit grant), so on a new club every admin but the owner meets the Families wall and can now ask; Season money asks for House league; with several asks the card opens the oldest; an ask is removed with the member and at account close; the ask table follows the club, never a team.
- [x] **Session 4B built 2026-12-25** (migration 681 applied to dev; walk [CLUB_SEATS_S4B_WALK.html](CLUB_SEATS_S4B_WALK.html), 37 steps, ledger §730, **passed 37 of 37, 0 issues, 2026-12-30; its four calls all ruled "keep as built"**). In words: a season's Money page tells someone who can't open Registrations who refunds, the owner by name; its way back for a treasurer is Accounting. **Accounting › Owed to the club** is one list (a row per rep team and per live house league season that owes, largest first, totals only, no names), adds up to the tile to the cent, and both "Owed to the club" tiles open it. **Ask for this time** sits on the booking line, told or refused, for the team's coaches; the owners, admins and Fields and permits holders see "Teams ask for field time" on the Overview and at the top of Schedules, with Leave it; any time the club sends the team clears it, and so does the last asked date passing. **Differs from the drawing:** no Year pill on the list (the figure is today's in every year); the short list on Schedules is new (the card needed somewhere to show what was asked for).
- [x] The treasurer's home figure "Owed to the club" opens the list (4B).
  **Follow-up, owner 2026-12-31:** the "House league money: {season} · … still owing" links under Accounting › Overview’s books are removed; this list replaces them (it retires that part of Stage 13d-5 and 13e-11 A). A season owing nothing has no link from the Overview, by choice.
- [x] **Session 4C built 2026-12-30** (migration 682 applied to dev; the combined Stage 4 walk [CLUB_SEATS_S4_WALK.html](CLUB_SEATS_S4_WALK.html), 38 steps, ledger §739). In words: while registration is open, a house league season's Overview carries **Tell families it's open**: the site row (done by itself, with View season page; says so when the site is off or the form opens later), the every-family email (Write the email for whoever may send it, opening the usual window blank; otherwise who can; ticked by the date of any every-family email since registration was last opened), and the poster and picture (never ticks; otherwise who can). The page's own two buttons step aside while it shows. A member with Website and announcements who can't open house league reads "{season} registration is open" on their Overview, with Write the email, until an email to every family has gone out or registration closes. A club with no house league sees nothing new. No gate moved, no email added. **Differs from the drawing:** the email row and the volunteer's card gained words (§11); the tick needed a stored moment, so a season now remembers when registration was last opened (682).
- [x] The tell-families step: one checklist at the moment registration opens (4C).
- [x] Help pages via `/docs` (4C: the ask and the closed walls, answering an ask, who refunds, Owed to the club, Ask for this time, Tell families it's open). `/review` with a security pass over the whole stage: no Critical, High or Medium left. `/legal` as built: pass. Layout checked on the touched screens (§739).
- [x] The combined Stage 4 walk passed 38 of 38, 0 issues, 2026-12-30 (§739). **Stage 4 is closed; Stage 5's drawing is next.** Four calls ruled "keep as built" by the owner that day: (1) reopening registration starts the email row and the volunteer's card again; (2) any email to every family clears the volunteer's card; (3) an email to a finished season's families goes on not reading their "may email me about future seasons" answer; (4) the help front page goes on finding guides, not topics. 3 and 4 are older than this stage. The fix for 3 went on the ideas list the same day (owner; `docs/projects/IDEAS_BACKLOG.md`, "Emailing a finished season's families"); 4 went against the recommendation and has no follow-up.

### Stage 5 — Words and look

**What a volunteer sees.** One name for each thing, in the screens and in the help pages. The last older screens look
and save like their neighbours. Buttons say what they make.

**Fixes 9 of the 52 rows:** treasurer 3, house league 2, rep 3, permits 1. **Ask behind it:** W1. **Size:** medium.

**This is the same work as Club journeys 13h, "one name per thing",** which was never started and sits under the
board's "Club, after launch", with two asks the owner raised on 2026-12-15 that are open and not ruled: 13h-1 (one form
shape for adding a coach) and 13h-2 (retire the club's Assistant coaches tab). W1's list carries both to the owner.
Whether this project takes 13h off "Club, after launch" is the owner's call (§9).

- [x] Drawing prompt written 2026-12-30: [CLUB_SEATS_STAGE5_DRAWING_PROMPT.md](CLUB_SEATS_STAGE5_DRAWING_PROMPT.md). **It corrects this section
  from the code and the record of that day; where they differ, follow it:** seven of the words already carry an owner ruling
  (quoted there); The board and the Audit log are already on the standard and Past seasons needs only a swap; a rep team's
  History and one past season were missed; the coach's Money row has one Club tab, not Allocations and Payment requests.
- [x] **Drawn 2026-12-30, for the owner to rule:** https://claude.ai/artifact/QsecBp9w3Qqpxb71sbKSkG (saved copy
  [CLUB_SEATS_STAGE5_DRAWING.html](CLUB_SEATS_STAGE5_DRAWING.html)): 17 names (15 change, 2 kept) and 12 asks. `/marketing`, `/design`,
  `/ux`, `/legal`, `/billing` and `/dba` ran on it. Three names go back on a ruling and say so: "Seasons" (2026-11-08), "Delete
  organization" (2026-11-20), "Seats and groups" (2026-12-13). One past season got a drawing too.
  **Found, for the build:** heads who can approve a coach's invite get the bell but no count or card (owner and admins only); the head of
  rep teams can't add a team (ask 5, an access change); two PDF switches (player notes, internal admin notes) have no reader, and guardian
  contacts reaches one coach PDF only; the PDF settings save replaces the whole object, so row-by-row saving must merge on the server; a
  failed load of PDF settings shows the defaults; renaming a shared drill blanks its other details; the approval notice and the Overview
  card link to the Assistant coaches address, so it must go on opening; Decline asks nothing today. Test data: `scripts/seed-club-seats-stage5.mjs` (dev only).
- [x] **Ruled 2026-12-30, from the drawing: no option to turn off "Generated by FieldLogicHQ" on exported documents**
  (`BUSINESS_DECISIONS.md` 2026-12-30). For the screens build: the switch leaves club PDF settings and the coach's print settings
  (`PW.mark` in `lib/team-print-options.ts`, `TeamDocumentsLookCard.tsx`); `showBranding` resolves to true whatever is stored, both routes
  stop taking it, and a document that forces it off for its own reason (a receipt, `lib/export/pdf.ts`) stays as is. The free plan's note
  on PDF settings drops "and suppress FieldLogicHQ branding". Help: `exports.tsx` ("left off when your branding setting turns it off"),
  `coaches.tsx` (the "FieldLogicHQ mark" line). No migration.
- [x] **The owner ruled all 17 names and all 12 asks as recommended, 2026-12-30.** Build prompt, two sessions:
  [CLUB_SEATS_STAGE5_BUILD_PROMPT.md](CLUB_SEATS_STAGE5_BUILD_PROMPT.md). Agreeing the page was not a go to build.
  **Names:** (1) House league's page is titled "House league", going back on "Seasons" (2026-11-08); (2) the place stays
  "Schedules", a season's list is "Division schedules"; (3) "venue" for the park everywhere, the sport's own word for the
  surface, "Venue" for the Excel column; (4) "Close a place" stays and gains "For rain or a closed park. You see who gets an
  email before anything changes."; (5) the act is "bill", the tabs Allocations and Payment requests stay; (6) "Left in the
  budget" for Headroom in both portals, Off-plan always with "nobody budgeted this"; (7) Export stays, its menu opens with the
  report's name; (8) "The board" wherever Members meant that page; (9) "Tags, awards and drills" for Shared library, "Tags and
  awards" once drills move; (10) "Not emailed until you approve." / "Waiting for the club's approval." and the switch "Approve
  new team staff"; (11) "Add a team", holding "Start a new team" and "Bring in a coach's team"; (12) "Web address" stays in
  both places; (13) a finished rep season is "Closed", house league keeps "Finished"; (14) "Delete {club name}", going back on
  "Delete organization" (2026-11-20); (15) main buttons read Add a, New, Upload a, or Invite; (16) "Roles and groups", "Your club
  role", "Your team role", going back on "Seats and groups" (2026-12-13); (17) "The club's books", each one a ledger, stays.
  **Asks:** (1) this project takes 13h's words and 13h-2; (2) 13h-1 stays parked; (3) the Assistant coaches tab goes: approve on
  the team's Coaches page, a "Waiting on you" band on Teams, the switches under a Setup tab, "All team staff" in People; (4) the
  Bring in tab goes, its page opens from Add a team; (5) "Start a new team" opens to whoever runs every level, bringing one in
  stays with the owner and admins, the plan's team limit unchanged; (6) Shared library, (7) PDF settings, (9) Standings and (10)
  one past season as drawn, the last with no Documents tab; (8) the two PDF switches nothing reads go, with the per-export
  line; (11) one chip and one "done" line, written into the standards; (12) two builds: names and help first, then the screens
  with names 9, 10 and 11.
- [x] **5A, the names with their help pages.** Built 2026-12-30 on `dev`, committed `39de04ff1`; walk §745 passed 34 of 34, 2026-12-31 (one sentence changed: "No team is charged until you bill it."): names 1 to 8 and 13 to 16 on every club screen, email, export and help page; the three that go back on a ruling are in `memory/design_decisions.md` 2026-12-30, the button words in `BUTTON_AND_COLOUR_STANDARD.md` 1b. One stage applies the names: screens, column headings and their phone labels, empty states, buttons, toasts, API
  errors, help articles and their keywords. Grep for the other spelling of every word first; `npm run check:spelling`.
  **Prose only:** no identifier, column, route, enum value or CSS class is renamed (that is a migration, and not this
  stage).
- [x] (Answered by the rulings above.) Named in the review's rows: the house league place's page is titled House league, not "Seasons"; one meaning for
  "Schedules"; plain words for the treasurer's figures ("Headroom", "Off-plan"); names for Allocations and Payment
  requests that say who is asking whom, **the same on the coach's Money row, which shares the shape**; the board report
  button says what it makes (today "Export"); one Add team button holding "Bring in a coach's team"; one name for
  "Assistant coaches" (club tab) and "Coaches" (team tab), where a question left open by Club journeys already asks to
  retire the club tab; a name for "Shared library" that says what it holds; two nouns only for where a game is played.
- [x] (5A, built 2026-12-30) **"Seat" means one thing (ruled 2026-12-23, Stage 3C ask 3):** a counted plan sign-in. The ~25 older strings where
  it means a position in the club (People setup, communications help, the account-close words, coach staff chat) get
  another word. `/marketing` found them in the 3C pass; grep `seat` across screens and `lib/help-content` again first.
- [x] **5B, the screens** (built 2026-12-31, items 1 to 5 of the build prompt). Rep teams has five tabs (Teams, Document
  templates, Tags, awards and drills, Past seasons, Setup): what waits on you sits above the teams, an invite is approved on
  that team's Coaches page, and whoever runs every level can start a team. Tags, awards and drills, PDF settings and Setup
  save each answer on its own; a season's Standings, Past seasons, a team's History and one past season are on the standard.
  (The board and the Audit log already were.) Help, NAV_STANDARD and the design log with it. `/simplify`, `/review` (three
  reviewers, no Critical), `/legal` and the words check done.
- [x] **5B, the last piece: one style of status chip, one way of saying "done"** (item 6, built 2026-12-31, `2cec71827`;
  items 1 to 5 are `a951f31c9`). The coloured chip replaces the olive one in 14 files, and the shared notice replaces the
  floating pill on about 45 screens. A plain "done" fades. A failure is red, and a save that only half worked says so; both stay until closed.
  Undo works inside a window. **One screen keeps the brief pill on purpose:** the scorekeeper, where a full-width notice would
  cover the next game to score. Rules: `BUTTON_AND_COLOUR_STANDARD.md` §3b; held by `tests/unit/one-chip-one-done.test.ts`.
- [ ] The combined Stage 5 walk: written 2026-12-31, ledger §750 (47 steps, 3 calls), waiting for the owner.

### Stage 6 — The fourteen gaps

All fourteen are in the plan by the owner's ruling. **Each is sized and drawn on its own, and each opens by re-reading
what exists** (§2). Four carry a condition. The order below is a recommendation by dependency and rework risk; the
owner sets it.

| # | Gap | Seat | What is there today | Before it is drawn |
|---|---|---|---|---|
| 1 | A page for the whole club, for the board | President, treasurer | The money half exists as the board report, behind Export on Accounting › Overview, with a section for teams. Nothing covers sign-ups, people or the season's activity. | Its own drawing session. Two seats, every board meeting. Not called a "board pack": that name is taken by the trust and security pack. |
| 2 | Start next season for all rep teams at once | Rep | The club starts and closes each team's season from that team's page, one at a time. | Small. The two doors out of a coach's season stay head-coach-and-standalone-only on the coach side; this is the club side's own start. |
| 3 | Print a park's schedule from the venue | Permits | A PDF with a section per day and venue exists inside one schedule's Export. The Calendar has no PDF. | **Moved to Stage 1** (ask 12b, 2026-12-18). |
| 4 | Search and a venue filter on Permits | Permits | The list is banded by in use now, starts later and ended, with a fiscal year pill. | **Moved to Stage 1** (ask 12, 2026-12-18). |
| 5 | Tryouts across teams, or for a whole level | Rep, select | Each team has its own Tryouts tab on the club side. A set-up shared across a level was left as an idea. | Its own drawing session. Tryouts is an instrument: it stays on the working season. |
| 6 | Move a player between rep teams from the club side | Rep | Nothing. The club's view of a roster is read-only. | Its own drawing session. It writes to a coach's roster from the club side, so the coach's side of it is drawn too. |
| 7 | A money total for one level | Select, treasurer | Accounting groups teams by level and can bill a whole level at once. There is no level total, and a level head cannot open Accounting. | **Condition:** stays inside "coach books stay the team's". The total is built from what the club already sees (what it billed and collected, and each team's one cash figure), never from a team's own book lines. Who may read it is an ask. |
| 8 | Send a notice when a permit changes | Permits | The permit window lists the bookings left outside it, and the Overview and Calendar point at them. Nothing is sent. | `/legal` on the email. Who is told (coaches, families, both) is an ask. |
| 9 | A draft for look and home page edits | Marketing | An Online and Offline switch, a preview, and drafts for news. Look and home page edits go live as typed, by an earlier ruling. | **Condition:** this reopens that ruling. The drawing shows both shapes (save live as today; draft, then publish) so the owner rules the change once, with the cost of a second saved copy of a site in view. |
| 10 | Saved wording, drafts and send later for club email | Marketing, house league | Nothing. Send later was parked in the Communications plan as its own later decision. | **Condition:** `/legal` first. "Send later" is on the list the legal review of Club Communications Stage 1 said must not ship (item 11, with saved lists and attachments). Saved wording and drafts are not on that list and can be drawn apart from it. The club's three sends in 24 hours, shared by everyone who can send, is part of the drawing. |
| 11 | Counts of site visits and opened emails | Marketing | Sponsors' page opens and clicks are counted. The website plan says no analytics package. | **Condition:** `/legal` first. Open and click tracking of email is on the same must-not-ship list (item 11), and the Privacy policy promises no third-party analytics and no tracking cookies; counting who opened an email probably needs a new Privacy policy version and a line in the Data Terms before anything is drawn. Site visits are a different and smaller thing with a precedent: the sponsors' page is counted as a daily tally with no person attached, which `/legal` found is not personal information. The two are separate asks. The review's own view was to leave this one; the owner ruled it in. |
| 12 | House league playoffs | House league | Nothing. Tournaments draw brackets. | A project's worth of work. Its own plan and brief when it starts. |
| 13 | Umpire assigning | House league | Nothing. An earlier review suggested it be its own project. | A project's worth of work. Its own plan and brief when it starts. |
| 14 | House league attendance | House league | Nothing. Coaches of rep teams have it. | A project's worth of work. Reads the one attendance record the rep side already uses, if that fits. |

**Where an item already has a home** (each is cited by its own drawing session, and the backlog entry is closed when
the item is built or dropped):

- Item 1: the club's summary layer, handed to `/plan` on 2026-11-06 and never planned (a whole-club board summary, a
  player count against last season, each team's standing with the club, a free-time view across permits; sequenced
  after the Club release by that ruling; never a view into a coach's own books).
- Item 2: ideas backlog, "A club-level 'next season' door and roll-all for rep teams" (F-XR-7; no plan owns it). A
  level lead may already start, close and reopen their own level's teams' seasons (Team Structure ruling j).
- Item 3: ideas backlog, fridge printables (deferred).
- Item 5: ideas backlog, "One tryout for a whole age group" (Team Structure ruling o).
- Item 7: Team Structure ruling j (a level lead reads the club's one money figure per team) and its open question O5,
  raised and not answered.
- Item 8: Club journeys 13c named the risk and did not propose a fix: "coaches are not told directly if no admin acts".
- Item 10: the Communications plan's Stage 5, "each its own decision, later".
- Item 12: Board Ready Stage 5 ruling 5 (2026-11-24) said house league playoffs "stay a separate project in the ideas
  backlog". The entry was never written. This row is now its home.
- Item 13: no umpire or referee record exists anywhere (Board Ready census, 2026-12-09).
- Item 14: the one attendance record covers rep teams and coaches' events only.

**Recommended order:** 3 and 4 with Stage 1; then 2 (small, once a year, easy to forget how); 1; 6; 5; 8; 10; 7; 12;
14; 13; 9; 11 last, behind its check. Items 12, 13 and 14 each become their own project on the board when the owner
starts them; this plan keeps the pointer.

## 7. The rows, by seat

"Today" is the review's verdict after the second check: **Clear** (finds it and does it), **Awkward** (can do it, but
has to know something), **Wall** (not allowed, and the screen does not say who is), **Missing** (not in the product).

| Seat | Job | Today | Fixed by |
|---|---|---|---|
| President | See how the club is doing | Clear | Works today |
| President | Get from the Overview to a place | Awkward | Stage 1: the block lists every place they can open |
| President | Invite a board member | Awkward | Stage 3: invite by seat |
| President | Hand the club to the next president | Awkward | Stage 3: a president can step down |
| President | Set the club's rules | Awkward | Stage 2: four cards on about one screen |
| President | Turn on online payments | Awkward | Stage 2: in Accounting, under one name |
| President | Change the logo or colours | Awkward | Stage 2: one line pointing to Public site |
| President | See who changed something | Clear | Works today |
| President | Bring one page to the board meeting | Awkward | Stage 6, item 1 |
| Treasurer | See where the club stands | Clear | Works today |
| Treasurer | Understand the figures | Awkward | Stage 5: plain words for the figures |
| Treasurer | Chase what is owed | Awkward | Stage 4: one list behind every owed figure |
| Treasurer | Bill the teams for club fees | Awkward | Stage 5: names that say which is which |
| Treasurer | Set the fiscal year | Awkward | Stage 2: Accounting › Setup |
| Treasurer | Set GST/HST | Awkward | Stage 2: asked once, in Accounting › Setup |
| Treasurer | Turn on online payments | Wall | Stage 2: the card says who turns it on |
| Treasurer | Refund a family | Wall | Stage 4: the screen says who refunds |
| Treasurer | See house league prices and sign-up money | Clear | Works today |
| Treasurer | Report to the board | Awkward | Stage 5: a button named for what it makes |
| Admin | Run day-to-day work across programs | Clear | Works today |
| Admin | Find anything in the sidebar | Awkward | Stage 1: five named groups |
| Admin | Help a parent who calls | Wall | Stage 4: the screen says who can open Families |
| Admin | Onboard a new volunteer | Awkward | Stage 3: Admins set access below their own seat |
| Admin | Look something up in Settings | Awkward | Stage 2: a shorter page, each card in its place |
| Admin | Manage fields | Awkward | Stage 1: Permits & venues in one place |
| House league | Set up a season | Clear | Works today |
| House league | Find the season | Awkward | Stage 5: the page is titled House league |
| House league | Open registration and take sign-ups | Clear | Works today |
| House league | Tell families it is open | Awkward | Stage 4: the tell-families step |
| House league | Make the teams | Clear | Works today |
| House league | Get field time for the season | Clear | Works today (Ask for time) |
| House league | Build the schedule | Awkward | Stage 5: one meaning for Schedules |
| House league | Call off games for rain | Awkward | Stage 1: offered from the Calendar and Permits |
| House league | Standings | Clear | Works today |
| House league | End the season | Clear | Works today (Complete the season) |
| House league | Playoffs, umpire assigning, attendance | Missing | Stage 6, items 12, 13, 14 |
| House league | Print the team lists | Clear | Works today |
| House league | Be invited before the first season exists | Wall | Stage 3: invited before a first season |
| Rep | See every rep team and who coaches it | Clear | Works today |
| Rep | Add a team, or bring in a team a coach already runs | Awkward | Stage 5: one Add team button with both choices |
| Rep | Check the coaching staff across teams | Awkward | Stage 5: one name, and the page brought up to standard |
| Rep | Check that every coach's paperwork is in | Awkward | Stage 3: the seat opens their coaches' documents |
| Rep | Share forms with every coach | Awkward | Stage 5: a name that says what it holds |
| Rep | Give teams their practice time | Awkward | Stage 3: the seat includes Schedules |
| Rep | Start next season for every team | Awkward | Stage 6, item 2 |
| Rep | See tryouts across the club | Awkward | Stage 6, item 5 |
| Rep | Move a player from one team to another | Missing | Stage 6, item 6 |
| Select | See and run the Select teams | Clear | Works today |
| Select | Email the Select families | Clear | Works today |
| Select | Check their coaches' paperwork | Wall | Stage 3: the seat opens their own coaches' documents |
| Select | Give their teams practice time | Wall | Stage 4: stays with the president and Admins; the screen says who to ask |
| Select | Look up a Select family | Wall | Stage 4: stays closed by design; the screen says who to ask |
| Select | Set a fee for the level, or see the level's money | Awkward | Stage 6, item 7 |
| Select | Run Select tryouts as one event | Missing | Stage 6, item 5 |
| Permits | Record a permit from the city | Clear | Works today |
| Permits | Fix a venue's details or add a field | Awkward | Stage 1: the Venues tab beside Permits |
| Permits | Hand the time out to teams and house league | Clear | Works today |
| Permits | See what is on at one park this week | Missing | Stage 1: the venue's own page |
| Permits | Close a field for rain | Awkward | Stage 1: offered from Permits and the Calendar |
| Permits | Tell teams when a permit changes | Awkward | Stage 6, item 8 |
| Permits | Print a park's schedule for the city or the gate | Awkward | Stage 1 (was Stage 6 item 3) |
| Permits | Find one permit in a long list | Awkward | Stage 1 (was Stage 6 item 4) |
| Permits | Follow the words | Awkward | Stage 5: two nouns only |
| Marketing | Edit the home page | Awkward | Stage 6, item 9 |
| Marketing | Post news and photos | Clear | Works today |
| Marketing | Announce that registration is open | Awkward | Stage 4: the tell-families step |
| Marketing | Email every family | Awkward | Stage 3: the website and announcements seat |
| Marketing | Look after sponsors on the site | Clear | Works today |
| Marketing | Keep the club's contact details right | Clear | Works today |
| Marketing | Plan a post for later | Missing | Stage 6, item 10 |
| Marketing | See whether anyone read it | Awkward | Stage 6, item 11 |
| Marketing | Find the website in the sidebar | Awkward | Stage 1: in the word-out group, beside the email |

Counts: 72 rows; 20 work today; Stage 1 fixes 8, Stage 2 fixes 7, Stage 3 fixes 8, Stage 4 fixes 7, Stage 5 fixes 9;
13 rows wait on Stage 6 (its fourteen items; item 5 answers two rows and items 12 to 14 share one).

## 8. What every stage runs

1. **A plain-language summary for the owner before any code** (what the volunteer sees and does differently, by seat).
2. **A true-size drawing session**, drawn from the shipped components, with the asks beside the drawing each one
   concerns; `/design` before hand-off; the owner rules; then the build. The stage before is ruled before the next is
   drawn.
3. **`/legal`** where the stage is marked (Stage 3 always; Stage 4 and Stage 6 items 8, 10 and 11 as marked), before
   the drawing is ruled.
4. **`/marketing`**, one pass per stage, for every customer-visible word the stage writes (§11).
5. **`/docs`** in the same stage: a moved place or a renamed thing with stale help is the same defect.
6. `npm run check:layout -- --changed` before the commit; `npm run typecheck` when shared modules, auth or routes
   change; `/review` (with `/simplify` first where the stage adds a shared helper).
7. **The board line changes in the same commit as the work.** A walk goes in the QA ledger; the walk names exact
   logins for each seat it checks.
8. A change to a schema is migration first, with the data dictionary and the snapshots in the same unit of work.

## 9. Open questions, routed

- [x] **The club GST/HST start date** (§3): **checked 2026-12-19, not a defect.** Sponsorships' save leaves the date
  out, but mig 578's trigger fills it with the day of the save and a check forbids registered without a date (dev: 0
  such rows of 2; prod: no club has answered yet). Event tickets and camps tax a sale on or after that day; sponsorship
  deals read the switch alone, which is right for an invoice issued now. Stage 2 removes the second question.
- [x] **The customer word for "seat"**: "role", ruled 2026-12-30 (Stage 5, name 16). "Seat" means a counted sign-in only.
- [ ] **Are the new invite choices counted as today's roles are?** → `/billing` at Stage 3. Expected: yes, unchanged.
- [ ] **Tournaments keep their own copy of a venue.** Whether they should read the club's list was left out of the
  review. Not in this project unless the owner adds it.
- [x] **The standing rule for new sidebar places** (§5): ruled 2026-12-18, Stage 1 ask 3.
- [x] **Retire the club's "Assistant coaches" tab?** Yes, ruled 2026-12-30 (Stage 5, ask 3).
- [x] **Does this project take 13h ("one name per thing") from "Club, after launch"?** Yes, ruled 2026-12-30 (Stage 5, asks 1
  and 2): its words and 13h-2. 13h-1, one form for adding a coach, stays parked under "Club, after launch".
- [ ] **Item 1 against the earlier sequencing.** The club's summary layer was ruled to follow the Club release. Does a
  whole-club page for the board wait for that, or go ahead here?
- [ ] **Watching a real volunteer.** The review's best next evidence. Not owed by any stage; worth doing with the first
  club that will let us.

## 10. Risks

- **A gate changed in one place and not another.** Stage 3 adds two switches over doors that are owner-and-Admin today.
  Every read and write behind them is listed and tested before the sidebar link is shown, and the security review is
  part of the stage.
- **A club with no owner.** H1 must fail closed: the last owner cannot step down.
- **Standards that describe a product that does not exist yet.** The sidebar standard and the decisions log change in
  the stage that builds the change, never ahead of it.
- **Renames that reach identifiers.** Stage 5 is prose only.
- **Stage 6 swallowing the project.** Three of its items are projects. Stages 1 to 5 close without them; each large
  item gets its own line on the board when it starts.
- **The first check was wrong about what is missing.** Every Stage 6 item re-reads the product before it is sized.

## 11. Words for /marketing

> Settled in one `/marketing` pass per stage, before that stage's walk. W1 (ruled A): the brand voice proposes one name
> for each row below, the owner rules on the list once, Stage 5 applies them with the help pages. Words a stage needs
> earlier (the sidebar headings in Stage 1, the Members tab and "Setup" in Stage 2, the seat names in Stage 3) are
> settled in that stage's pass and are not reopened in Stage 5.

- [x] (Settled in Stage 1, §6.) The five sidebar headings (placeholders: where and when, programs, people, getting the word out, club office) —
  the sidebar and the phone More sheet — every club volunteer. Stage 1.
- [x] (Settled in Stage 1, §6.) "Permits & venues", and "Venues" for today's "Venue library" — the sidebar and its tabs. Stage 1.
- [x] The new name for "Members" (placeholder "Board and access") — Organization's first tab. Stage 2. **Ruled 2026-12-19: "The board", for both views.**
- [x] "Setup" for a place, "Settings" for the club — Accounting, People, Sponsorships, Organization. Stage 2. **Ruled 2026-12-19 as written** (Permits & venues too).
- [x] One name for online payments (today "Payouts", "Online payments", "Let families and teams pay online"). Stage 2. **Ruled 2026-12-19: "Online payments"; button "Turn on online payments"; "Payouts" only for money sent to the bank.**
- [x] The invite window's question (placeholder "What will they do for the club?"), each seat's name and hint, the
  customer word for "seat", "Title on the board", and the "Opens / Does not open" lines. Stage 3. **Built 2026-12-22
  (3B) as drawn: the question is the field's label, "Choose what they’ll do" its empty choice, "Doesn’t open" the
  heading; "seat" is never shown.**
- [x] The wall message and its ask ("Your president turns this on", and a way to ask). Stage 4. **Settled 2026-12-23 (4A step
  1): one `/marketing` pass for 4A to 4C, then `/legal` (MUST 14), whose four changes are applied below.** {owner} is
  "Morgan Ashby (owner)" or "The club’s owner" (sentence start) / "the club’s owner"; the wall keeps naming the first owner
  only. Nobody but the owner is named on a wall or footer; "seat" is never shown.
  - *Wall button* (4A): Ask for access · Asking… · "Asked {date}." + "The owners and the people who manage members see it
    on their Overview." (the second sentence only while the ask waits: after Leave it the wall shows "Asked {date}." alone
    until the 7 days pass, /legal 1) · Ask again · "The ask didn’t go. Try again." · daily cap (5 a day across all walls):
    "That’s today’s limit for asks. Try again later."
  - *Who-sentence, grant walls* (4A): "{owner}, or anyone who manages members, can give {a role} access." Staff reads "a
    staff member" (the missing word restored).
  - *Closed on purpose* (4A, a member limited to some teams; first sentence kept: "It opens only for people who aren’t
    limited to certain teams."): Families "{owner} can look a family up for you. You can email the families on your teams
    from Communications." · Accounting "For questions about the club’s money, ask the owner, an admin or the treasurer." ·
    Members "You can see who is on the club’s board under Organization › The board." · Sponsorships "Sponsors belong to the
    whole club. If you have one in mind for your team, tell the owner or an admin."
  - *Schedules* (4A): "{owner}, the club’s admins and the people who hold Fields and permits open it."; a limited member
    adds "A team’s coaches can ask for field time: they add the practice on the team’s page, and ask there if the club
    hasn’t given the team that time." (4B, after the 2026-12-25 re-ruling)
  - *Tournament wall* (4A): title Tournaments; "It’s where the club runs its tournaments: teams, schedules, results and
    their payments." + the grant who-sentence + Ask for access.
  - *Overview card* (4A): "Asks for access"; the figure counts people; "{name} asked for {page} on {date}" · "{name} asked
    for {n} pages, the oldest on {date}" · "{n} people, the oldest asked {date}".
  - *Bell to owners and member managers* (4A, bell only, email off by default): "{name} asks for {page}" / "{name} asked for
    access to {page}. It waits on your Overview until someone gives it or leaves it." Phone alert: "Someone asked for access
    to a page." The notices are DELETED (not filed under All) when the ask is answered, left, or the asker leaves the club
    or closes their account (/legal 4: a note naming a colleague gets the ask's clock).
  - *Manage window* (4A): "{first name} asked for {page} on {date}." · Leave it · "Turn it on and Save to give it. Leave it
    clears the ask without telling {first name}."
  - *To the asker once given* (4A): "You can open {page} now" / "{page} is now one of your pages." (never who gave it).
  - *Settings* (4A): "Someone asks for access" — "A member of the club asks for access to a page you can give them." ·
    "You were given access to a page" — "The club gives you access to a page you asked for." (4B) "A team asks for field
    time" — "A team’s coach asks the club for field time for a practice."
  - *Ask for this time* (4B): button "Ask for this time", states as the wall's; after-sentence "The owners, admins and the people
    who hold Fields and permits see it on their Overview." (only while it waits). Bell "{name} asks for field time" / "{name}
    asked for {place} on {day}, {time} for {team}. It waits on your Overview until the club sends the team time or someone
    leaves it."; weekly "… asked for {place} at {time} on {n} dates from {day}, for {team}." (/legal 2026-12-25); phone
    "Someone asked for field time for a team"; card "Teams ask for field time", "{team}, asked {date}" / "{n} teams, the
    oldest asked {date}". List on Schedules: "{name} asked on {date} for {place} on {day}, {time}." + Leave it; "An ask
    clears once the club sends the team time. Leave it clears it without telling the team."
  - *Refund footer* (4B, viewer can't open Registrations): "Refunds are made from the child’s registration by the
    registration desk: {owner}, the club’s admins, league admins and league registrars." (lowercase "the club’s owner"
    after the colon). Builder confirms those roles refund.
  - *Owed to the club* (4B): title Owed to the club; "**{amount}** owed to the club."; tiles "Owed by the teams" ({n}
    teams) · "House league still owing" ({n} players, {n} live seasons) · "Overdue (teams)" ("See what’s coming due");
    columns Who owes · Program · Detail · Owed; Rep team / House league; detail "{amount} overdue" / "{n} players"; empty
    "Nothing is owed to the club right now. A team or a live house league season shows here while it owes."; foot "Largest
    first. Live seasons only: a finished season’s money is read on its own Money page."
  - *Tell families it’s open* (4C): foot "Only families who asked are emailed when registration opens. These are the ways to
    tell the rest." (builder confirms the opening email goes only to families who asked) · "On your public site" — "{season}
    shows under Open now and on its own page." + View season page (opened ahead: "{season} has its own page now, and shows
    under Open now from {date}."; site off: "The club’s public site is off, so families can’t see {season} or sign up. The
    owner can turn it on.") · "Email the club’s families" — can send, **as built
    2026-12-30**: "You write one email, from Communications. It goes to families with a child on a team or in a season now.
    Families who unsubscribed aren’t sent it. Families from a finished season aren’t included." + Write the email; can't: "{owner}, the club’s
    admins and anyone with Website and announcements can send it."; ticked: "An email to families went out on {date}."
    (/legal 3) · "Poster and picture" — "A letter poster to print and a picture for social media, each with a code to the
    sign-up page." + Poster and picture; can't: "{owner}, the club’s admins and league admins can make them."
  - *Website volunteer's card* (4C): "{season} registration is open" / "Families can sign up until {date}. You can tell the
    club’s families by email from Communications. {owner}, the club’s admins and league admins can make the poster and
    picture." + Write the email. Two seasons are each named; three or more read "House league registration is open" / "{n}
    seasons are taking sign-ups."; no close date reads "Families can sign up now." /legal SHOULD 4 (a note that the club chooses what to
    send) was not taken: it can't be said plainly without advice.
- [x] Members, People, The board, Coaching staff, Staff — "Staff" means one thing. **Ruled 2026-12-30: "The board" wherever Members meant that page; "Staff" keeps its four uses, each right where it sits.**
- [x] Schedules (sidebar place), Schedule (season tab), Schedules (season section) — the sidebar place is about handing
  out field time. **Ruled 2026-12-30: the place and the tab stay; the section is "Division schedules".**
- [x] House league (sidebar) against its page title "Seasons". **Ruled 2026-12-30: "House league" for both.**
- [x] Venue, facility, field, place — two nouns only: one for the park, one for the surface inside it ("field" will not
  fit a gym or a rink). **Ruled 2026-12-30: "venue" for the park, the sport's own word for the surface.**
- [x] "Close a place" — say what it is for. **Ruled 2026-12-30: the name stays, with "For rain or a closed park. You see who
  gets an email before anything changes."** ("Nothing is played there" was untrue.)
- [x] Allocations, Payment requests, fee, bill — names that say who is asking whom. **Ruled 2026-12-30: the act is "bill"; both
  tabs keep their names, and the coach's Money row has nothing to match.**
- [x] Headroom, Off-plan — a treasurer's words. **Ruled 2026-12-30: "Left in the budget"; Off-plan always with "nobody budgeted this".**
- [x] Shared library — it holds tags, award types and drills. **Ruled 2026-12-30: "Tags, awards and drills".**
- [x] Assistant coaches (club tab), Coaches (team tab) — one name. **Ruled 2026-12-30: the club tab goes; the team's stays "Coaches".**
- [x] "Bring in a coach's team" — an option under Add team. **Ruled 2026-12-30: yes, under "Add a team".**
- [x] Web address (Settings) and Web address (Public site) — one is the club's address on FieldLogicHQ, the other the
  club's own domain. **Ruled 2026-12-30: both stay.**
- [x] Delete organization, Request account deletion, Close my account — one phrase for the club, one for a person. **Ruled
  2026-12-30: "Delete {club name}"; "Close my account".**
- [x] Archive, Retire, Finished, Past, Close, Ended — two at most. **Ruled 2026-12-30: a rep season is "Closed", a house league
  season "Finished"; Archive is for a thing you had, Retire for a choice on a list.**
- [x] Add permit, Add venue, Add team, Add a person, Add an event, New schedule, New email, Create season, Invite — one
  pattern for the main button. **Ruled 2026-12-30: Add a, New, Upload a, Invite.**
- [x] The board report's button (today "Export"). **Ruled 2026-12-30: the button stays; its menu opens with the report's name.**

## 12. Records

- **Review page:** [CLUB_SEATS_REVIEW.html](CLUB_SEATS_REVIEW.html), pictures in [club-seats-review/](club-seats-review/);
  the Claude Artifact "Club seats review", https://claude.ai/artifact/QhuhCz5Haa8U3nsAAFSJqo. Ten tabs: Summary,
  Sidebar, Venues, Organization, Access, Seat by seat, Words and look, Gaps, Stages, Your answers.
- **The owner's answers** were pasted back on 2026-12-18 from the page's own summary: N1 A, V1 A, O1 A, O2 A, A1 A, A2
  A, H1 A, W1 A, P1 A, G1 all fourteen. §4 is their record.
- **Status** lives only on the board (`docs/agents/strategy/OWNER_BRIEF_PROJECTS.json`, project `club-seats`).
- **Walks** go in the Owner QA Ledger as each stage is built.
