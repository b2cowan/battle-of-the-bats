# Phone standard

**Seeded 2026-12-24** (Staff on a phone, Session 0) from rules the owner had already ruled, gathered from the four places
they were scattered across: the One app plan's ten standing rules and Track C rulings (2026-12-19 to 12-23), the decisions
log (`memory/design_decisions.md`, too long for any review to read whole), the Claude memory notes, and the two standards
beside this one. **Nothing on this page was ruled by this page.** Each row's Status names the ruling that carries it, or
says **Proposed** and names the stage that will ask. Where this page and the code ever differ, the code is the fact: fix
this page, and tell the owner. Plan of record: `docs/projects/active/STAFF_ON_A_PHONE_PLAN.md`.

**Covers:** every screen at phone width that a person who works in the product uses: the Premium and free Coaches
Portals, the club admin, the tournament admin, and the staff tools (scorekeeper, gate, camp instructor). PH1 to PH10 were
first written "for anything shown inside the app", so they also bind the app's own pages and the public pages inside the
app, where One app Track C builds them (C3, C4).

**Binding for anything at phone width.** `/design` and `/ux` read this page before reviewing a screen, a drawing or a
flow that a phone will show. A new or changed staff screen is checked against every **Ruled** row, the way a nav row is
checked against `NAV_STANDARD.md` and a table against `TABLE_AND_LIST_STANDARD.md`. Breaking a Ruled row is a finding to
fix, never a question to ask again. A departure is written into the exceptions below when it is made, never discovered later.

**This page never restates another standard.** A navigation rule lives in `NAV_STANDARD.md` and is named here by its
N-number; a table or list rule lives in `TABLE_AND_LIST_STANDARD.md` and is named by its section. Two copies drift, which
is how the repo came to have four homes for phone rules.

**The widths, as the rulings and the code hold them today** (named here so a row can say which it means; this page does
not merge them):

| Name | Width | What changes there | Source |
|---|---|---|---|
| **Phone chrome** | 900px and under | The sidebar and strip hide; the phone bar and More sheet take over. A tablet (641 to 900) wears the phone's chrome | `NAV_STANDARD.md` (the 900/901 rule); coach conventions 2026-06-29 |
| **Touch** | 768px and under | The 44px target floor and the 16px field text | Owner 2026-08-19 and 2026-08-27; H1 2026-12-19 |
| **Phone content** | 640px and under | Tables become cards or rows, columns stack, a window becomes a sheet, figures become rows | Coach conventions 2026-06-29; `TABLE_AND_LIST_STANDARD.md` §3.8 |

**⚖ Ruled 2026-12-24 (owner, Session 0 ask P3): one width where the phone's frame starts, for the whole product: 900.**
The staff tools (scorekeeper, gate, camp instructor) take the phone's top bar, bottom bar and Account sheet at 900 and under,
as every workspace does; built in Stage 1, Session S1-B, which retired their own switch at 640. Their pages' layout still
changes at 640, the "Phone content" row above.

---

## How a theme becomes a rule

1. Every stage's walk opens with **the standard check**: its screens against every Ruled row.
2. A new pattern a stage finds that should hold everywhere goes to the owner as its own ask (*"Make this a rule
   everywhere?"*), with a count of the screens it would change in the other portals, and a recommendation.
3. Once ruled, it is added here **in the same commit as the ruling's record**, with one dated line in
   `memory/design_decisions.md` that points at its PH number. Where it can be measured (targets, type, field size, tables
   wider than the screen, rows of controls above content), the stage's build adds it to the layout sweep, and the row's
   **Held by** names the check.
4. A later stage may propose changing a Ruled row only as an ask, with its reason. It never quietly works around one.

---

## The rules

**Status words.** **Ruled** = the owner ruled it; the date and the ask are given. **Ruled, for …** = ruled for the
screens named and no wider; the rest is Proposed. **Proposed** = not enforced; the stage named will ask it.
**Held by** = the sweep rule or guard test that fails when the row breaks, or "not yet held".

### PH1 to PH10: the ten standing rules (One app plan §9, Track C, 2026-12-19)

The rules were never put to the owner as a list. Each is in force only as far as an answered question carries it; the
questions that carry it are in the Status column, in the plan's own words.

| # | Rule | Status | Held by |
|---|---|---|---|
| **PH1 · One frame** | A top bar that names the place; on the app's own first-level pages the logo mark beside the name; a back arrow in its place one level down; no website footer. In a workspace the bar's recipe is `NAV_STANDARD.md` N3, N12 and N13. | **Ruled in full** (A1, A3, E1, P1 to P5, owner 2026-12-19). Built in One app C1-A to C1-C. **One part draws the bar in every workspace and the app** (`components/shared/PageBar`) since Staff on a phone S1-E, 2026-12-30 (finding G-1 closed) | the layout check's `one-top-bar` (every staff screen, exactly one), `staff-phone-s1e`, `consumer-page-bar`, `one-app-c1c-volunteer-bar`, `coach-nav-phase5`, `admin-header-bar-guard` |
| **PH2 · Many bars, one style** | Each workspace keeps its destinations; every bar looks and highlights the same way. The bars' contents are `NAV_STANDARD.md` N7, N8 and N10. | **Ruled, for the destinations** (A1) **and for the volunteer screens' style** (A3). One style across every bar: **Proposed**, Stage 1 | `nav-standard-guard`, `tap-answer-guard` (every bar answers the tap) |
| **PH3 · One row of controls** | At most one row of controls above the first row of content. | **Ruled, for** the app's Discover, Scores and Following (B1) and a tournament's public schedule (C1). Staff screens: **Proposed**, asked stage by stage (S2 first: the house-league schedule toolbar) | Not yet held. Session 0 measures it (the capture's "rows of controls" count) |
| **PH4 · A row is a door** | The whole row opens; at most one worded action on it; a table only where its columns fit ("does it fit?" is `TABLE_AND_LIST_STANDARD.md` §3.8). | **Ruled, for** B1, D1 (coach budget rows), D3 (the roster's List view), E1 (the free portal's rows), P6 (house-league sign-ups). D1, D3, E1's rows and P6 are not built. Every other staff list: **Proposed**, asked stage by stage | Not yet held as a rule. `list-ground` and `type-ladder` hold the row list's look |
| **PH5 · Every screen answers at once** | The tap is answered on the phone at once: the tab lights and the old screen gives way to the one loading line, on every bar. Every bar destination is read again after a minute away (not while someone is typing, has a window open or is saving). Pull down to refresh: not now. | **Ruled** (One app C2-A, owner 2026-12-21, all four asks). Built. Rows in the More sheet do not raise the loading line (an owner call still open in C2-A's walk) | `tap-answer-guard` |
| **PH6 · Touch first** | **(a) 44px targets** at touch width, icon-only controls 44px wide as well; a row's rule is `TABLE_AND_LIST_STANDARD.md` §3.1 and §3.6. **(b) 16px field text** on a phone in every portal; computers keep their size. **(c) A press shows**: the olive tint the bar's back arrow uses; the hover lift only where a device can hover. **(d) A save that worked buzzes** (an approval, a check-in, a score entry, an irreversible action once done); never on moving between screens; success only. **(e) A keyboard that matches the field.** | (a) **Ruled**: consumer 2026-07-13; a touch rule at 768 and under 2026-08-19; the 641 to 768 band 2026-08-27; admin and staff console 2026-11-25. (b) **Ruled** (H1, 2026-12-19); built 2026-12-21. (c) **Ruled** (C2-B, 2026-12-21). (d) **Ruled** (C2-C, 2026-12-23). (e) built in C2-B; never put as a question: **Proposed** | (a) `tap-floor`, `control-width` (768 and under; the baseline still accepts earlier debt, `COACH_TOUCH_TARGET_DEBT_PLAN.md`), `staff-phone-floor`. (b) `field-size`, `one-app-c2b-touch-guard`; `staff-phone-floor` reads every stylesheet, so a field in a window no sweep opens is held too. (c) to (e) not yet held |
| **PH7 · An empty screen offers the next step** | One sentence and one next step. | **Ruled** (B2, 2026-12-19), drawn for the app's own pages (C3, 2026-12-23). Staff empty screens: checked stage by stage | Not yet held |
| **PH8 · Desk work stays reachable** | A desk job stays reachable on a phone, carries one quiet line, **"Best on a computer"**, and is not redrawn for a phone. The line shows only where it is true, at 640 and under: the test and the 11 places are under "F1's three columns" below. It is the first thing under the tabs; it shares the row where a page opens with only buttons; in a window it is first in the body. One part draws it, `components/shared/BestOnAComputer.tsx`. | **Ruled** (F1, 2026-12-19; its four questions, 2026-12-31); built 2026-12-31 | `best-on-a-computer` in the layout check, `staff-phone-fb` |
| **PH9 · The phone's own tools** | Share, calendar and maps are one tap away where they save a step. | **Ruled, for** the game page (P3). Staff screens: **Proposed**, asked where a stage finds a step to save (S4: a place's directions; S7: a game's) | Not yet held |
| **PH10 · App words** | Nothing in the app says "click", "sidebar", "new tab" or "scan with your phone". | **Ruled, for** Help topics about a computer-only control (P5): such a topic is not offered on a phone. The word "click" itself: **Proposed** (it goes to the owner with `/marketing`, C2-B ruling 2 of 2026-12-21). Stage S10 | `app-hidden` help flags; not held for screen copy |

### PH11 to PH20: ruled before this page existed, with no standard to live in

| # | Rule | Status | Held by |
|---|---|---|---|
| **PH11 · Figures are rows on a phone** | At 640 and under a block of summary figures is figure rows: one frame, hairlines, the label and one fact as its caption (a fact or nothing), the figure at the right, a chevron when it opens something. A computer and a tablet keep tiles. | **Ruled, for** the Coaches Portal (owner 2026-11-12, with the Overview and Insights rulings of 2026-09 behind it). Other portals: **Proposed** (S5 club money, S7 the tournament Dashboard) | Not yet held |
| **PH12 · Money figures are one joined band** | Any strip of money figures is one band: one frame, a hairline between figures, two-up on a phone with the figure a step smaller. Separate figure cards with gaps are drift. The tile's own look is `TABLE_AND_LIST_STANDARD.md` §3.5. | **Ruled** (owner 2026-10-08, "the new standard is that they are connected"), club and coach money | Not yet held |
| **PH13 · A phone sheet is one of two layers** | One test: "would a stray tap on the bar lose something?" No: a **menu** sits on top of the bar, the bar stays live. Yes: a **form** covers the bar, needs an ×, and keeps the keyboard inside. Three heads: a small-capitals label for a menu, a sentence title and a 44px × for a form, a record's name for a sheet about one record. | **Ruled** (owner 2026-09-23 and 2026-10-05), the portals' phone sheets | `sheet-frame-guard` |
| **PH14 · A pick-one pill opens the phone sheet** | At 640 and under a standalone pick-one pill opens the menu sheet, never a floating panel. | **Ruled** (owner 2026-10-18), product-wide | Not yet held as its own check |
| **PH15 · A small card is only for a question** | On a phone a window is a form that fills the screen, or a question (Delete line?) that stays a small card. No third shape. A tap outside a form does nothing. A confirmation raised inside a window replaces the window's foot buttons (2026-09-03). | **Ruled, for** the coach windows (owner 2026-10-19, One window Stage 2, asks B and D). Admin and tournament windows: **Proposed**, with One window's later stages; each stage reports the small cards it finds | Not yet held |
| **PH16 · A secondary action is its symbol** | At 640 and under a secondary action with a familiar symbol is the symbol alone: no border, no fill, no word, still a 44px target with a spoken name. The page's main action keeps its words. An ambiguous symbol, or an action a word should confirm, stays labelled and says why. **Named exception:** a tournament game's own page (Directions, Add to calendar, Follow, Share), because they are what the visitor came to do and a star alone does not say who it follows. | **Ruled, standing** (owner 2026-10-20); the exception owner 2026-12-30 (One app C4 ask 3) | `phone-secondary-actions-guard` |
| **PH17 · The bottom of the screen is one budget** | Anything pinned to the bottom clears the bar by **both** the bar's height and the phone's inset, and every pinned bar declares its height. On a phone a record's status ends its body; the pinned foot keeps only the door (2026-10-13). | **Ruled** (owner 2026-07-31; 2026-10-13 for club sheets) | `hidden-behind-chrome` (sweep), `sheet-frame-guard` |
| **PH18 · Ticked rows get one docked bar** | Where a phone list has tick boxes, the actions for the ticked rows sit in one bar docked at the foot. | **Ruled, for** Events sign-ups (owner 2026-12-21). ⚠ P6 rules the opposite for house-league sign-ups ("approve one at a time on a phone; ticking several stays on a computer"): the two meet in Stage S2, as an ask | Not yet held |
| **PH19 · Staff tools get the coach and admin navigation** | The rule is `NAV_STANDARD.md` **N14** (the bars, the arrow back to Today, the one Account sheet). The phone's frame starts at 900 for them too (P3). | **Ruled** (owner 2026-12-22; amends A3; P1 to P3, owner 2026-12-24). P1 and P2 built (Session S1-A), P3 (Session S1-B) | `staff-phone-s1a`, `staff-phone-s1b`, `one-app-c1c-volunteer-bar`, `one-app-c1c-help-and-today`; the layout sweep at 768 wide fails when a staff tool's bottom bar is missing |
| **PH20 · The smallest words** | On the app's own pages no word is under 12px; the shared bar's 11px line and the bottom bar's 10px labels are kept. In the admin, text someone reads is never under 12px; a label over a figure is 11px; 10px is for badges only (2026-10-19, B3, "on the screens Stage 2 touches"). | **Ruled, for** the app's own pages (C3 ask 12, 2026-12-23) **and for every staff screen** (T1, owner 2026-12-24): words someone reads are never under 12px; a label over a figure may be 11px capitals; 10px is for badges and the bars' own labels. Each stage fixes the read text it finds under 12px | `app-floor` (inside the app's own pages, 900 and under), `one-app-c3a-floor`; `field-floor` on the three stand-up screens (game console, practice run mode, attendance). Nothing holds a floor across the portals |

---

## Rules that live in another standard (pointers only)

| The rule | Where it lives |
|---|---|
| The phone bar's small line is the door to switch team or event; one 44px target | `NAV_STANDARD.md` N3 |
| Help, Send feedback and Sign out sit in the More sheet's foot on a phone | N4 |
| The More sheet's one order; sheet rows 16px with 17px icons, a long label wraps | N7, N1 |
| Tiles: none or three; each label fits one line at 360px | N8 |
| The one club phone bar, its fill order and the two "only program" exceptions; the tournament bar follows the phase | N10 |
| A place's pages are tabs in one pinned row; a record one level down has an arrow and no tab row | N11 |
| The page's help "?" is the bar's last control on a phone | N12 |
| One level down: the arrow is the only back, the bar names the record, a typed name wraps and is never cut | N13 |
| A tablet (641 to 900) wears the phone's chrome | `NAV_STANDARD.md`, "One grammar, three portals" |
| A row with a control is at least 44px at touch width; an in-row link borrows a 44px box | `TABLE_AND_LIST_STANDARD.md` §3.1, §3.6, §3.10.3 |
| "Does it fit?" at 360; no fit: labelled records become cards, comparisons scroll with a pinned first column | §3.8 |
| A phone row list is one frame with hairlined rows; a form opens full screen | §3.10.8 |
| No dotted lines in a cell or a list; a dot only in a quiet caption, two items at most | the dot rule above §1 (`check:dot-joins`) |
| The phone week and the touch month of a calendar | C6, C13 |
| The page never scrolls sideways | §3.8 (`page-overflow`) |

---

## F1's three columns (the sort of staff jobs, owner 2026-12-19)

Every staff screen lands in one column. Moving a job between columns is an ask, with a reason. Session 0 sorted every
screen of the layout sweep's list into them (147 phone jobs, 166 fine on a phone, 40 desk jobs); the owner accepted it as
the working sort on 2026-12-24 (F1), and each stage opens with its own screens' columns. The sort is in the plan's
appendix A.

- **Phone job** (redrawn to the Coaches Portal's best): approve a sign-up; close a place and tell everyone; look up a
  family and message them; the calendar; who has paid and what is waiting; payment requests; members.
- **Fine on a phone** (fixed to this standard, not redrawn): a rep team's roster, schedule and coaches; tryouts;
  sponsors; a notice or a photo on the public site; teams and payouts in Accounting; the Tournaments list.
- **Desk job** ("Best on a computer", reachable, not redrawn): building a budget; Budget vs. Actual by line; the ledger;
  generating a schedule; the draft; permits; the public site's look; document templates; merging duplicates; the audit log.

**Which desk jobs carry the line (owner 2026-12-31).** Only where it is true: a phone **cuts the table off**, **leaves part of
the job out**, or **builds a schedule or bracket you need to see whole**, or the job **starts from a spreadsheet file**. A line on
a page that reads well on a phone teaches people to skip it. Eleven places pass: club Budget and Budget vs. Actual; coach Budget
and Budget vs. Actual; house league's Teams & draft and Generate games; the round-robin generator, the playoff generator, the
bracket editor, Import games and Import teams. The other desk jobs (the ledgers, permits, duplicates, the audit logs, PDF
settings, a site's look) stay in this column and carry none. A new place is the owner's call. When a stage makes a job fit a
phone, it takes the line off (Stage S9 for the coach's two, D1).

---

## Exceptions (different on purpose)

- **The shared bars keep their small lines** (owner 2026-12-23, C3 ask 12): the top bar's 11px line and the bottom bar's
  10px labels are not raised by PH20.
- **The game console does not buzz or sound** (its standing rule); PH6(d) leaves game-day attendance out (an owner call
  still open in C2-C's walk).
- **Platform admin and the support console** are desk tools: this page does not cover them, and the 16px field rule
  leaves them out on purpose.
- **A cancelled club** has no bottom bar (`NAV_STANDARD.md` N10, corrected 2026-12-25).

## Changes

- **2026-12-24** Seeded (Session 0). No rule added or changed by this page.
- **2026-12-24** The owner ruled Session 0's ten asks, all as recommended. Changed here: PH19 gains P1 to P3 (the arrow
  on staff tools, the Account sheet's rows, the frame at 900); PH20 is ruled for every staff screen (T1); the widths
  note records one switch at 900 (P3); F1's sort is the working sort. P4 (the three coach pages get the top bar) and P5
  (the free coach's You takes the one order) are navigation rules: they sit in `NAV_STANDARD.md` under "Ruled, not built
  yet". The record in words: `docs/projects/active/STAFF_ON_A_PHONE_PLAN.md` §2.4.
- **2026-12-24** Stage 1, Session S1-A built: PH19 is a pointer to `NAV_STANDARD.md` N14 for P1 (the arrow) and P2 (the
  Account sheet); P3 (900) stays here until Session S1-B.
- **2026-12-24** Stage 1, Session S1-B built: the staff tools' frame starts at 900 (P3), so the widths note has no exception
  left; PH19 names the checks that hold it.
- **2026-12-30** Stage 1, Session S1-C built: the coach's Notifications, Plan & billing and Join a club and the free coach's
  Notifications have the phone's top bar (P4), so every coach page has one. The rule is `NAV_STANDARD.md` N12, whose section
  "Ruled, not built yet" is gone with its last item. The coach's "Needs attention" number is 12px on a phone (PH20).
- **2026-12-30** Stage 1, Session S1-E built, and with it Stage 1: PH1's bar is one part in every workspace (G-1 closed), the
  back arrow is the coach portal's everywhere, the free coach's "?" is in the bar on every page (`NAV_STANDARD.md` N12), and
  the layout check holds "one top bar" on every staff screen.
- **2026-12-30** The floor, Session F-A built: PH6(a) and (b) reach every staff control and typed field the re-measure and the
  stylesheets found. No rule changed; the check `staff-phone-floor` is new. One reading of the rule was applied: a link inside a
  sentence ("See it by month", a help page's "Changing a playoff result") is not a control of its own and keeps its text height.
- **2026-12-31** F-A's part 4 built: PH6(a) reaches the foot of every older coach sheet and the portal tour, at 768 and under.
- **2026-12-31** The floor, Session F-B built: PH8's line is in the product, in the 11 places where it is true, on a phone only. F1's
  desk column keeps its jobs and gains the test for the line.
