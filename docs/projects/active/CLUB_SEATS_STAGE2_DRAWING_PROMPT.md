# Club seats and navigation — drawing prompt, Stage 2: settings in the place they govern

**Where things stand (2026-12-19):** Stage 1 (the sidebar in five groups, Permits & venues with a page for each venue,
venue names as links, one picker that adds, Close a place on the Calendar) is built, walked (§696, §698, §701, all
passed) and committed. Stage 2 is not drawn. **Plan of record:**
[CLUB_SEATS_AND_NAVIGATION_PLAN.md](CLUB_SEATS_AND_NAVIGATION_PLAN.md): read §4 (O1 and O2 as ruled), §5 (the rows marked
O1 and O2, two of them reopened), §6 Stage 2, §7 (the rows "Stage 2" fixes), §9 (the GST/HST check) and §11 (the words)
first. **PM brief:** [CLUB_SEATS_AND_NAVIGATION_PM_BRIEF.md](CLUB_SEATS_AND_NAVIGATION_PM_BRIEF.md). **The review page**
(structure drawings, not mockups): [CLUB_SEATS_REVIEW.html](CLUB_SEATS_REVIEW.html), its Settings tab; shown as the Claude
Artifact "Club seats review", https://claude.ai/artifact/QhuhCz5Haa8U3nsAAFSJqo. **Stage 1's drawing, for the frame and
the look:** https://claude.ai/artifact/PEpzto9AwEiWX7B9XUCC4z.

**This is a DRAWING session, not a build.** It ends with one drawing (computer and phone) and a list of asks for the
owner, each with a recommendation. The build prompt is written only after he rules them, and agreeing the drawing is not
a go to build (memory: feedback_agreement_is_not_a_build_go). The plan sizes this as a **light** drawing (§6's table): a
few screens, drawn to put two reopened rulings beside O1 and to settle one way of saving.

## What every session here keeps to

- **Settled rulings are not re-asked.** O1 and O2 below are settled, except for the two earlier rulings the plan marks
  reopened (ask 1). A ruling the code makes impossible is an owner question: stop and say what you found, with a
  recommendation. **Disagree out loud, argue from the code:** every lead below was read on 2026-12-18 or 2026-12-19; open
  it before you act on it.
- **A "missing" claim is checked twice.** The review's first pass called fifteen features missing and eleven were in the
  product (plan §2), and the plan's own GST/HST "defect" was refuted on 2026-12-19 by a database rule nobody had read
  (§9). Read the screen's render, its server route AND the database rule behind it before the drawing says something
  does not exist or does not work.
- **Lean flexible** (owner ruling 2026-12-07, `AGENCY_RULES.md`): a restrictive-or-flexible call is an ask, flexible
  recommended unless you state a reason (a plan gate, legal/privacy, money correctness, data integrity). A club that never
  turned on online payments, has no rep teams and never set GST/HST must see nothing heavier than today.
- **Search the artifacts before making a new one** (`list_artifacts` by title; update, never twin). **Drawings are Claude
  Artifacts** (an HTML page, never the canvas), drawn from the SHIPPED components at true size, computer and phone; the
  coaches portal is the formatting benchmark; `/design` and `/ux` run on the drawing BEFORE hand-off; every new sentence
  is a placeholder for `/marketing`. Asks sit beside the drawing each one concerns (Keep, Reshape, Not yet, with a
  recommendation). Tags on a drawing are clickable and open what they stand for. Tabs need the `[hidden]` rule and a
  Playwright check. A Copy-summary button. Open the page for the owner after you make it.
- **House rules for what is drawn:** times read "8:00 a.m."; no dotted joins in a cell or a list; a record page one level
  down has a back arrow and no tab row; one lime button per window; required fields are starred, never "(optional)";
  tab rows stay one line and scroll sideways; "fiscal year" on the club side; money figures in one joined band.
- **A new artifact comes with the five cleanup candidates** from `docs/agents/ops/ARTIFACT_CLEANUP_QUEUE.md` (CLAUDE.md).
- **One shared working copy.** Stage explicit paths; ask before any commit. **No production rows:** counts and schema only.
- **Records in the same unit of work:** the board line `club-seats` (replace its text, never add; next step up to 200
  characters; the file is hand-formatted, never re-stringify it) and the plan's §6 Stage 2 checklist. The design
  decisions log and `docs/agents/design/NAV_STANDARD.md` are **not** changed here: they change in the build.
- **Re-read this file before you publish or hand off.** Another session may have edited it.

## What is settled (owner, 2026-12-18; the plan's §4 is the full text)

- **O1 = A.** "In the place it governs. Money settings in Accounting › Setup, document rules in People, booking rules with
  permits. Settings keeps the club itself." As planned: Organization › Settings keeps four cards (club details, sign-in
  and privacy, club rules such as when birthdays count from, delete organization). Accounting gains a last tab,
  **Setup**: the fiscal year's start (from Budget › Tools), the online payments turn-on, the refund policy, GST/HST asked
  once. People gains **Setup** for its document rules. "Booking on the club's time" moves to Permits & venues. "Your
  public site" becomes one line in the club's details, pointing to Public site.
- **O2 = A.** "Rename it, with the final words from the brand voice, and put it first in the tab row." The drawing's
  "Board and access" is a placeholder; the words come from `/marketing`. Drawn tab order: the renamed Members tab,
  Settings, PDF settings, Audit log (Venue library left Organization in Stage 1).
- **Kept** (plan §5 and the cross-stage rules): who may read and change each moved setting stays as today unless an ask
  here says otherwise; Plan & billing stays the owner's alone; the Online payments tab stays hidden until a club is
  connected; coach books stay the team's; no plan gate changes; nothing a club or family is charged changes (the GST/HST
  check of 2026-12-19 found the answer charges correctly today; this stage only stops asking it twice).
- **Ruled since the plan, and binding here:** whoever manages members gives ANY access in Manage, even access they do not
  hold themselves (owner 2026-12-19, commit `199624c1d`); draw the renamed Members tab with that, not an older rule.

## What the person should see and do differently (for the owner; confirm or correct it in the drawing)

**A president** opens Organization › Settings and reads about one screen: the club's details (with one line saying the
logo and colours live in Public site), sign-in and privacy, the club's rules, and delete. Today the page holds every
setting the club has, with three ways of saving. **A treasurer** finds every money setting in one place, Accounting › Setup: when the
fiscal year starts, the refund policy, GST/HST, and online payments. If the treasurer can't turn online payments on, the
card says who can, instead of being a wall. **GST/HST is asked once**; Sponsorships and Events read the answer and say
where it is set. **Whoever handles documents** finds the document rules in People › Setup. **Whoever books the fields**
finds "Booking on the club's time" beside permits. **The first Organization tab** is the renamed Members tab. **A club
that set none of this** sees the same short pages with today's defaults.

## What the code does today (read 2026-12-18 and 2026-12-19; re-verify before drawing, these are leads)

- **Settings is one page of cards:** `components/admin/kit/club/SettingsKit.tsx`, route
  `app/[orgSlug]/admin/org/settings/`. Cards: `RefundPolicyCard`, `GstHstCard`, `PayoutsCard`, `PeopleSettingsCard`,
  `ClubTimeCard`, `BirthdayCutoffCard`, `PrivacyPolicyCard`, `TwoStepRequirementCard`, plus the club details and delete.
  Several are rendered in two branches (count the real render per seat; do not trust this list).
- **Saving is mixed:** a page-wide Save, a card's own Save, and switches that save at once, on one page (plan §6 Stage 2).
  Census which card saves how, and who each one is open to (owner only, Admins, the money people).
- **Organization's tabs** come from `kitOrgLinks` in `lib/admin-kit-nav.ts`; pages under `app/[orgSlug]/admin/org/`
  (members, board, settings, the PDF settings, audit log, plus billing and others that may not be tabs: check).
  **"The board"** is an existing read-only tab, so the placeholder "Board and access" would sit beside a tab already
  called "The board". Who reaches The board with no other Organization tab today?
- **Accounting's tabs** come from `accountingTabs(base, opts)` (`lib/admin-kit-nav.ts`); the list depends on rep teams and
  on online payments being connected. Online payments is ruled the LAST tab (12d-2 ask 5). Count the tabs for a club with
  everything, and measure the row at 1366 × 768.
- **The fiscal year's start** is set today in Accounting › Budget › Tools (`app/[orgSlug]/admin/accounting/budget/`).
  The club's closed fiscal year is read in place through the Year pill (owner ruling 2026-10-07, CLAUDE.md): moving the
  START setting must not touch that.
- **GST/HST:** the Settings card writes the switch, the number and the day it took effect together
  (`lib/club-money-settings-server.ts`). Sponsorships' Invoice details window keeps its own switch and number
  (`lib/club-sponsorships-server.ts` `saveSettings`); the database stamps the day when that switch goes on (mig 578's
  trigger and check). Event tickets, camps and team bills tax a sale on or after that day; sponsor deals read the switch.
  Sponsorships can't record an earlier day or keep the old day across an off-and-on: only Settings can.
- **People** has tabs from `peopleTabs` (`lib/admin-kit-nav.ts`); its document rules are `PeopleSettingsCard` in Settings
  today. **Sponsorships** has a Setup tab (`sponsorshipsTabs`). "Setup" against "Settings" is a `/marketing` word.
- **Online payments** has three names today: "Payouts", "Online payments", "Let families and teams pay online" (§11).
  `PayoutsCard` is one card for every program (ruled 2026-12-12: "no Payouts card moves, a club sees one card").
- **Booking on the club's time** is `ClubTimeCard`; Permits & venues is the Stage 1 place (`app/[orgSlug]/admin/permits/`,
  `PermitsFrame.tsx`, tabs Permits and Venues).
- **Old addresses and help:** links to Settings' anchors, Budget › Tools › Fiscal year and Sponsorships' GST/HST appear in
  help (`lib/help-content/*.tsx`), emails and other screens. Census them; the build redirects or rewrites each.

## What to do (one session, in this order)

1. **Walk today's screens** on dev, computer and phone and at 1366 × 768: Organization (every tab) and Settings top to
   bottom; Accounting's tab row and Budget › Tools; People; Sponsorships › Setup and its Invoice details; Permits & venues.
   As a president (`president@kestrel-bay.example.test`), the treasurer or a money seat if the fixture has one (check;
   say so if not), and an Admin. Password `UATPassword2026!`. Check a quiet club too (`uat-rep-only`, or one with no
   online payments and no rep teams), so the quiet case is drawn from a real screen.
2. **Census from code** (not from this list): every Settings card, which seat sees and changes it, and how it saves; every
   Accounting tab per club shape; every reader of the moved settings and every link to their old place (help, emails,
   other screens, redirects); every place that asks GST/HST.
3. **Draw the end state once, as one set**, computer and phone:
   - Organization's tab row with the renamed Members tab first, beside The board; the four-card Settings page;
   - Accounting › Setup with its four settings, for a club with everything and for a quiet club, and the tab row at
     1366 × 768 (with and without the Online payments tab);
   - the online payments card as a president and as someone who can't turn it on (it names who can);
   - People › Setup; "Booking on the club's time" in Permits & venues;
   - Sponsorships' Invoice details and an event's price window reading the one GST/HST answer, with the line saying
     where it is set;
   - one way of saving, drawn on every card (ask 4).
4. **`/marketing` placeholders:** the new name for Members (O2), "Setup" against "Settings", one name for online payments.
   Mark each as a placeholder; the owner rules the words with the drawing.
5. **`/design` and `/ux`** on the drawing before hand-off.
6. **Bring the asks**, each with a recommendation (below).
7. **`/dba`, `/legal`, `/accounting`, one line each.** Expected: nothing new stored (`/dba`: say so, or what is needed);
   `/legal`: the refund policy is the club's promise to families, and moving its card must not change its words, its
   version or who sees it; `/accounting`: not needed unless the drawing changes how FieldLogicHQ's own fee or tax shows.

## The asks to bring (add the ones the walk finds)

1. **The two reopened rulings, first.** (a) "No Payouts card moves (a club sees one card)", Online payments Stage 3,
   2026-12-12: O1 moves the one card to Accounting › Setup. (b) "One home for online money avoids a tenth tab", design
   decisions 2026-12-14: Setup is the tenth Accounting tab for a club with rep teams and online payments, and Online
   payments becomes second-last. Put each ruling's own words beside the drawing, with what it was protecting. Recommend
   from what the drawing shows (if ten tabs don't fit one line at 1366, say so plainly); if the owner keeps the old
   rulings, the card stays in Settings and Setup holds three settings.
2. **The words**, from `/marketing`: the Members tab's new name, Setup/Settings, one name for online payments. One ask.
3. **Who may read and who may change each moved setting.** Recommend today's rule for each, listed card by card.
4. **One way of saving.** Recommend one, from the shipped components (a card that reads first and edits whole, as
   elsewhere in the club side), and say which cards change.
5. **The Members tab beside The board**: the rename's words must not collide with "The board"; and does The board get an
   entrance for someone with no other Organization tab? Recommend from the walk.
6. **GST/HST in Sponsorships and Events:** a read-only line with a door to Accounting › Setup, or keep a switch that
   writes the same answer. Recommend the read-only line (asked once, and only Setup can set an earlier date).
7. **The fiscal year's start in two places or one:** Budget › Tools keeps a door to Setup, or loses the setting. Recommend
   the door.
8. **Old addresses** redirect (Settings anchors, Budget › Tools › Fiscal year), with help pages changed in the build.
   Recommend yes.

## Hand-off (what you give the owner)

What a volunteer sees and does differently, in plain words; the drawing link; the asks with a recommendation each; the
`/dba`, `/legal` and `/accounting` lines; the five cleanup candidates; and the build-or-not question. **Do not write the
build prompt** until he rules.

## Progress (tick as you go)

- [x] Walk of today’s screens (computer, phone, 1366 × 768; a club with everything and a quiet one) — 2026-12-19, president (Kestrel Bay), Admin and Treasurer (rep club: Kestrel Bay has neither), quiet club (uat-rep-only)
- [x] Census: Settings cards (who sees, who changes, how it saves), Accounting tabs per club shape, readers and old links
- [x] Drawing made, `/design` and `/ux` applied, opened for the owner, five cleanup candidates offered — https://claude.ai/artifact/3wbSDu7acqRFDgfKtSQAwi (2026-12-19)
- [x] `/dba`, `/legal`, `/accounting` lines
- [x] Asks handed to the owner; plan checklist and board line updated (nine asks, 2026-12-19)
- [x] Owner ruled; recorded in the plan's Stage 2 checklist and §5 (all ten as recommended, plus two own rulings, 2026-12-19)
- [x] Build prompt written: [CLUB_SEATS_STAGE2_BUILD_PROMPT.md](CLUB_SEATS_STAGE2_BUILD_PROMPT.md) (2026-12-19)
