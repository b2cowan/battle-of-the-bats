# Club seats and navigation — Stage 2 build prompt (settings in the place they govern)

> Written 2026-12-19, after the owner ruled all ten asks on the Stage 2 drawing as recommended ("i agree with all of your
> recommendations"), and gave two rulings of his own while reviewing it (no pointer lines on Settings; a club can't change
> its FieldLogicHQ web address).
> **Three sessions, in order**, each pasted into a fresh chat (`/clear` first):
> - **2A** Organization: The board first, Settings as four groups of rows that open record windows, the web address read
>   only for clubs: *"Read and follow docs/projects/active/CLUB_SEATS_STAGE2_BUILD_PROMPT.md — Session 2A"*
> - **2B** Accounting › Setup (fiscal year, refund policy, GST/HST, online payments), GST/HST asked once, one name for online
>   payments; **2C** People › Setup and Permits & venues › Setup, every old link and help page, the records, and the Stage 2
>   close, the same way.
>
> Plan of record: [CLUB_SEATS_AND_NAVIGATION_PLAN.md](CLUB_SEATS_AND_NAVIGATION_PLAN.md). Read §5 (earlier rulings changed
> and kept) and §6 Stage 2, whose checklist holds the rulings in words. Status lives on the board (project `club-seats`).
> **The drawing is the spec:** [CLUB_SEATS_STAGE2_DRAWING.html](CLUB_SEATS_STAGE2_DRAWING.html), the Claude Artifact "Club
> seats Stage 2 drawing", https://claude.ai/artifact/3wbSDu7acqRFDgfKtSQAwi. Its tabs: Summary (with "What the walk and the
> code census found"), Organization, Accounting › Setup, Online payments, GST/HST asked once, People and Permits, One way
> of saving, Who reads who changes, Your answers. **The drawing's frames are the look; the shipped admin kit is the truth.**
> Where they differ, the shipped code wins: say so.
> Where this prompt and the plan differ, the plan wins. Where the plan and the CODE differ, the code wins. **Say so out loud
> before you build on a plan claim.** Every code citation below is a lead from the drawing session's census (2026-12-19),
> not evidence: open the lines before you rely on them.

## ⛔ Start conditions (every session)

1. The rulings are in the plan's §6 Stage 2 checklist, ticked ("The owner ruled all ten asks …"). If not, stop and tell the
   owner.
2. **Other sessions share this working copy and the dev branch.** Commit through a private index (auto-memory
   `reference_partial_commit_shared_tree.md`), never `git add -A`. The plan, the board, `NAV_STANDARD.md`, the design
   decisions log, the help files and the layout baseline are shared: commit only your hunks, then `git show --stat HEAD`.
   **No commit without the owner's word.** No Co-Authored-By line.
3. **Dev server:** check whether one is already running and healthy first. Start it only with `npm run dev` in its own
   window (AGENTS.md "Local Dev Server"), confirm the platform-admin login returns 200 and the log has no Supabase
   `EACCES`. These sessions add routes and change `lib/admin-kit-nav.ts` (a shared module): restart once near the hand-off.
4. **Product Manager UX summary first** (AGENCY_RULES): what a president, a treasurer, an Admin, whoever does sponsorships
   and a quiet club see and do differently after THIS session, and the session's plan. No code until it is said.
5. **Production is read as counts and schema only** (owner ruling 2026-11-18). Fixtures, probes and walks run on dev.
6. **No migration is expected** (`/dba`: nothing new is stored; GST/HST, the fiscal year, the refund policy and the payouts
   rows keep their tables and columns). If one turns out to be needed, stop and tell the owner what and why first.
7. **Not in Stage 2, however tempting:**
   - **Who may CHANGE a setting** changes for no one (ask 3). Only reads widen, as listed below.
   - **What a club or a family is charged.** GST/HST moves where it is asked, never what it charges; the per-item choices
     (an event's Taxable / Exempt, a camp's, a deal's "Charge HST") stay where they are.
   - **A plan gate.** Every place keeps the entitlement it rides today (`PLAN_PRICING_FACTS.md`).
   - **The Online payments tab's rule:** still hidden until the club has connected (12d-2 Q6). Only the turn-on moves.
   - **The Year pill and the closed fiscal year read in place** (owner ruling 2026-10-07): only the door to the fiscal year
     window moves.
   - **Seats, invites, the Manage window, the role guide beyond its one wrong row** (Stage 3); **a "way to ask" the owner
     from a wall** (Stage 4: this stage names the person and the place, no button); **renames beyond the words ruled here**
     (Stage 5).
   - **A new Payments Terms version for this alone** (`/legal`: fold location-neutral wording into the next version that is
     needed anyway; see 2C).
   - **The web address for a tournament organizer or a coach's team workspace** (ask 10: they keep changing theirs).

## What the owner ruled (2026-12-19; the plan's Stage 2 checklist is the full text)

1. **The two reopened rulings (ask 1 = A, as drawn).** The one online payments card moves to Accounting › Setup (it is
   still one card; the 2026-12-12 ruling's purpose, no copies on program screens, holds). Setup is Accounting's last tab
   and Online payments second-last (the 2026-12-14 ruling's purpose, the money lists in one tab, holds). Ten tabs measured
   on the drawing end about 1,250 px of 1,334 at 1366 × 768: one line.
2. **Words (ask 2, as proposed by /marketing):**
   - Organization's first tab: **The board**, for the owner's tab AND the read-only tab others see in its place (one name;
     the two never share a row). The owner's page gets one line under its head: *"Everyone who can sign in to run {club},
     and what each can open."*
   - **Setup** for a place's own tab (Accounting, People, Permits & venues, Sponsorships already); **Settings** only for
     Organization's, the club itself.
   - **Online payments**, one name everywhere: card eyebrow, card title, Accounting's tab, every notice. Button **"Turn on
     online payments"** (today "Set up payouts"). Notices point to **"Accounting › Setup"** (today "Settings › Payouts").
     "Payouts" stays only for money sent to the bank (the tab's Payouts view).
   - A non-owner on the online payments card: *"Only {Name}, the club's owner, can turn this on. Ask them to open
     Accounting › Setup."* (fallback without a name: *"Only the club's owner, usually the President, can turn this on."*).
   - The GST/HST read line: label **GST/HST**, value *"Registered. Number 81234 5678 RT0001, since March 1, 2026."* or *"Not
     registered."*, hint *"Set in Accounting › Setup"* as a link; for someone who can't open Accounting the hint reads
     *"Set by whoever manages the club's money."* No middots.
   - The Club details window's Public site line: *"Your logo, colours and whether your site is online are set in Public
     site."* + **Open Public site**.
3. **Who reads, who changes (ask 3, as drawn, the edge accepted).** Every change stays with whoever makes it today. Reads
   widen: **anyone who opens Accounting reads the refund policy and the online payments card.** An Admin the owner has kept
   out of Accounting loses reading the refund policy and reading and changing GST/HST: accepted. The full table is the
   drawing's "Who reads, who changes" tab.
4. **One way of saving (ask 4).** Every setting is a row showing its saved answer **in its own column** (new: it extends
   Sponsorships' Setup row, and Sponsorships' two Setup rows gain the column too), and the row opens a **record window**
   (KitDialog's `edit` prop: opens to read, a pencil turns the whole window into its form, ✓ in the same spot turns it back,
   saves as you go with the inline SavePill; **no Done foot**, as Done left every record window on 2026-10-09). One fact
   per answer cell. Kept questions: turning two-step off still asks for a fresh code; a birthday date still asks Keep /
   Change; delete stays a window confirmed by email; online payments' one lime button goes to Stripe.
5. **The board (ask 5).** One name for both views; no new entrance (The board already keeps Organization in the sidebar of
   anyone with no other Organization tab: `kitOrgPlace`, `showsOrgBoard`).
6. **GST/HST asked once (ask 6).** Set only in Accounting › Setup. Sponsorships' Invoice details shows the read line (no
   switch, no number field). An event's price shows one line for a **registered** club only, above its Taxable / Exempt
   choice: *"Your club is registered for {HST|GST} since March 1, 2026. Set in Accounting › Setup"*. Setup's GST/HST shows
   **whenever the club has Sponsorships or paid events are open** (today the card shows only while paid events are open).
   Turning Registered on is held, and said, until the number and the day are filled in.
7. **The fiscal year (ask 7).** The whole fiscal year window (start month, this year's and next year's names, closed years)
   lives in Setup. Budget › Tools keeps its Fiscal year row and Budget's empty plan keeps "Set the fiscal year": **both open
   the same window in place.** Categories and Words your teams use stay in Budget › Tools.
8. **Old addresses (ask 8).** No club is live (owner, 2026-12-19): **rewrite every link in the product and in help** to the
   new place with the right window open; **no forwarding** for old addresses. The tournament side's payouts address that
   forwards a club to Settings today is pointed at Setup.
9. **Permits & venues gets a Setup tab (ask 9)**, third and last, shown only once the club holds a permit (today's card
   rule), holding "Booking on the club's time". People keeps Document types as its own tab; People › Setup is last.
10. **The web address (ask 10, and the owner's own ruling).** **A club can no longer change its FieldLogicHQ web address.**
    The Club details window shows it as a fact: *"Made from the club's name when it joined. To use the club's own web
    address, connect it in Public site."* (Amended 2026-12-19: nothing a club reads offers a change by us.) Tournament organizers (no own-address option) and
    coaches' team workspaces keep changing theirs through `WebAddressWindow` as today. Platform staff keep changing any
    organization's address (`ClubRecord.tsx`, with a logged reason).
11. **No pointer lines on Settings** (the owner's own ruling): Settings carries its four groups of rows and nothing between
    them; no "moved" line anywhere.

## Findings that are build rules (not asks)

- **The board and Members never share a tab row** (`orgTabs`, `showsOrgBoard` in `lib/admin-kit-nav.ts`): renaming
  `membersLabel` (`lib/member-access.ts`) to "The board" and keeping `ORG_BOARD_TAB_LABEL` the same word is the whole
  rename. A one-team workspace keeps its own staff label (`membersLabel(isTeamWorkspace)`): check what it returns and keep
  it.
- **Settings is rendered in three branches today** (`components/admin/kit/club/SettingsKit.tsx`: owner, admin, treasurer
  while paid events are open). After the move: the owner sees club details, two-step, privacy, birthdays (when they
  apply), delete; an Admin sees two-step (read) and privacy (change); **a treasurer has no Settings tab** (its only card
  moved), so `kitOrgLinks` drops the treasurer clause. Re-derive every branch from the code; the header comments there are
  stale (they say the Admin changes privacy alone).
- **Saving is five ways today** (page-wide Save for details, own Save for privacy, switches for two-step / club time /
  documents, autosave pill for refund and GST/HST, a pencil for payouts). All become record windows.
- **The role guide's last row is wrong today:** "Plan & billing (default access) · Settings · Audit log: Owner only", while
  Admins open Settings. Redraw it as two rows: "Settings (the club's details, rules and delete)" Owner only; "Sign-in and
  privacy" Owner and Admin. The money settings already sit under Accounting's row.
- **The GST/HST route refuses while paid events are closed** (`app/api/admin/org-settings/gst-hst/route.ts`, `paidEventsOpen()`
  at about :46 and :57). Open it to a club with Sponsorships too, with the same role check (owner, admin, treasurer).
- **Sponsorships stops writing GST/HST:** `saveSettings` (`lib/club-sponsorships-server.ts`) drops `gst_hst_registered`
  and `gst_hst_number`; `parseSettingsPatch` (`lib/club-sponsorships.ts`) stops copying them back (this also ends a rare
  overwrite of a Setup change); the route's GST/HST audit branch (`app/api/admin/sponsorships/settings/route.ts` about
  :31-34) goes. The table's defaults satisfy its checks for a new row (`/dba`, mig 525 and 578).
- **Payouts data is open to more than its card shows:** `GET /api/admin/payouts` already answers the owner and anyone who
  opens Accounting (`canSeePayouts`, `lib/online-payment-access.ts`); only Settings' owner branch loads it. Setup loads it
  for every reader; `canConnectPayouts` (owner) still decides every write.
- **The refund policy route** (`app/api/admin/org-settings/refund-policy/route.ts`) reads for owner and Admin and writes
  for the owner. Widen the read to anyone who opens Accounting; the write stays the owner's. The policy's words, version
  and what payers read are untouched (`/legal`).
- **Paid sign-up's promise** "you can change it later" (`StartPaidDoorForm.tsx` about :36) comes out for clubs (the slug is
  made from the name, `app/api/org/create/route.ts`; it was never chosen).
- **Public site's own-address panel** points to Settings for the web address (`OwnAddressPanel.tsx` about :225): it stops.

## Read first (delegate broad reading to a helper; open the lines a conclusion turns on yourself)

The drawing's Summary and "Who reads, who changes" tabs; `components/admin/kit/club/SettingsKit.tsx`;
`lib/admin-kit-nav.ts` (`kitOrgLinks`, `orgTabs`, `showsOrgBoard`, `kitOrgPlace`, `accountingTabs`, `peopleTabs`,
`permitsTabs`, `sponsorshipsTabs`); `components/shared/KitDialog.tsx` (`edit`, `status`); the shipped record windows to copy
(`components/admin/kit/club/money/FiscalYearParts.tsx` `FiscalYearWindow`, `components/admin/kit/club/sponsorships/InvoiceDetailsWindow.tsx`,
`SetupScreen.tsx`); `docs/agents/design/NAV_STANDARD.md` (N11); the design decisions log entries of 2026-10-01 (the
record standard), 2026-10-09 (Done left), 2026-12-12 and 2026-12-14 (the two rulings this stage changes).

**Logins (dev):** Kestrel Bay Softball Association (`kestrel-bay`): `president@kestrel-bay.example.test` (owner; no Admin
or Treasurer there). The rep club (`uat-rep-club`): `uat-club-admin@uat-rep-club.local` (Admin, online payments
connected), `uat-club-treasurer@uat-rep-club.local` (Treasurer). The quiet club `uat-rep-only`:
`uat-rep-only-owner@uat-rep-club.local`. Password `UATPassword2026!`.

## Session 2A — Organization: The board first, and Settings as rows that open windows (drawing tabs: Organization, One way of saving)

1. **The tab row** (`kitOrgLinks`): The board, Settings, PDF settings, Audit log (ruling 2; O2). The owner's The board page
   gains its one line under the head. `/org` lands on the first tab held (`OrgDoor.tsx`), so a president clicking
   Organization now opens The board: intended.
2. **The setting row and the record window, built once.** A shared row (name + caption, the saved answer in its own column,
   chevron; one fact per cell; a phone stacks name over answer) and record windows on KitDialog's `edit` prop. Sponsorships'
   Setup rows gain the answer column (ruling 4). No Done foot.
3. **Settings, four groups** (`SettingsKit.tsx`): *The club* (Club details), *Sign-in and privacy* (Two-step sign-in, Your
   privacy policy), *Club rules* (When birthdays count from, when it applies), *Delete organization*. Nothing between the
   groups (ruling 11). Club details' window: the name (editable, owner), the web address as a fact with its line (ruling
   10), the Public site line (ruling 2). Two-step's window keeps its fresh-code question on turning off; birthdays keeps
   Keep / Change. The refund, GST/HST, payouts, people and club time cards are **not** moved in 2A: they keep rendering
   where they are until 2B and 2C give them their homes, so no setting is ever unreachable between sessions.
4. **The web address, clubs only** (ruling 10): the club Settings no longer sends `slug`, and the org-settings route
   refuses a slug change from a club owner (a tournament-tier org and a team workspace keep it: `WebAddressWindow`, its
   two callers). The paid sign-up's "change it later" and Public site's own-address pointer change (findings).
5. **The role guide's Settings row** redrawn (findings).
6. **Records:** `NAV_STANDARD.md` N11 (Organization's tabs: The board, Settings, PDF settings, Audit log); a design
   decisions log entry (settings rows and record windows; no pointer lines; web address read only for clubs).
7. **Checks:** `npm run verify:changed`, `npm run typecheck` (shared module), `npm run check:layout -- --changed` at
   desktop, phone and 1366 × 768, `/review`. A 2A walk (20 to 50 boxes, one action each, exact logins, Copy summary)
   handed to the owner and opened.

**2A done means:** a president's Organization opens on The board; Settings is one screen of rows that open windows, each
reading first; the web address can't be changed by a club and says how to get another; an Admin still changes the privacy
link; the role guide tells the truth; every setting not yet moved still works where it was.

## Session 2B — Accounting › Setup, GST/HST asked once, one name for online payments (drawing tabs: Accounting › Setup, Online payments, GST/HST)

1. **The tab** (`accountingTabs`): Setup last; Online payments (when connected) second-last. A new page under
   `app/[orgSlug]/admin/accounting/setup/`, gated as Accounting is (`module_accounting`).
2. **Four rows, four windows:** *Fiscal year* (the shipped `FiscalYearWindow`, whole; its date line on two lines, no dotted
   join; Budget › Tools' row and Budget's "Set the fiscal year" open the same window in place, ruling 7); *Refund policy*
   (the card's content in a record window; the owner sees the pencil; reads widen, ruling 3); *GST/HST* (shown with
   Sponsorships or paid events; held until number and day are complete, ruling 6); *Online payments* (today's
   `PayoutsCard` in a window, renamed, read by anyone who opens Accounting, the non-owner line, the one lime "Turn on online
   payments" to Stripe, "Who does what" kept folded at its foot).
3. **GST/HST asked once:** Sponsorships' Invoice details becomes the read line (ruling 2's words; the pencil still edits
   the address, ways to pay and contact); Sponsorships stops writing GST/HST (findings); the GST/HST route opens to a club
   with Sponsorships (findings); an event's price gains its one line for a registered club (`PriceBlock.tsx`; camps'
   `CampTaxField` the same).
4. **One name, Online payments** (ruling 2): `lib/online-payment-words.ts` (eyebrow, titles, button, the "Settings ›
   Payouts" path), the Overview's "Let them pay online · Settings › Payouts" line, `PayoutsStatusLine`, the payouts fee
   hint. Prose only: identifiers, routes and columns keep their names (one spelling rule: grep the old words first).
5. **Settings loses** the refund, GST/HST and payouts cards in the same commit that Setup gains them; the treasurer's
   Settings tab goes (findings).
6. **Records:** the design decisions log (Online payments second-last; the 2026-12-12 and 2026-12-14 records changed as
   ruled, quoted); `/accounting` is **not** needed (nothing changes how FieldLogicHQ's own fee or tax shows) unless the
   build finds otherwise; `/legal` only if a word a payer reads changes (it should not).
7. **Checks** as 2A, plus the GST/HST, payouts and sponsorship unit tests; the tab row measured at 1366 × 768 with ten tabs
   (`uat-rep-club`).

**2B done means:** a treasurer finds every money setting in Accounting › Setup and reads the refund policy and why cards are
off; the president turns online payments on from there; GST/HST is answered once and Sponsorships and an event read it; the
fiscal year opens from Setup and from Budget alike; "Payouts" names only the bank list.

## Session 2C — People › Setup, Permits & venues › Setup, every link and help page, the Stage 2 close (drawing tabs: People and Permits, Who reads who changes)

1. **People › Setup** (`peopleTabs`, last; `PeopleSettingsCard` in a record window, owner and Admin as today).
2. **Permits & venues › Setup** (`permitsTabs`, third, shown only once the club holds a permit; `ClubTimeCard` in a record
   window, owner and Admin as today, ruling 9). Settings loses both cards.
3. **Every link rewritten** (ruling 8; the drawing's "Old addresses" table is the census): `payoutsPath()`
   (`lib/online-payment-account.ts`, used by the owner's email button, two notices, paid-event setup, the landing, the
   status line, the event shut card), `paidShutHref('policy')` (`lib/club-event-shut.ts`: the Overview band and the paid
   shut card), `PayoutsFeesHint`, `PriceBlock`'s refund link, `PermitWindows.tsx`'s club-time link, the tournament side's
   payouts page forward (`app/[orgSlug]/admin/tournaments/settings/payouts/page.tsx`), `lib/admin-page-help.ts`, and the
   sentences in `club-event-paid-words.ts`, `club-time-words.ts`, `club-people-words.ts`. A link is shown only to someone
   who can open where it goes; anyone else reads the plain line in its place (ruling 2's words). Settings' moved anchors
   (`#settings-refund`, `#payouts`, `#booking-on-club-time`) are removed, not forwarded.
4. **Help, via `/docs`:** 19 articles in five help files and 9 links to Settings' sections (the drawing session's census:
   `org.tsx` settings article and its sub-anchors, `club-events-paid`, `club-sponsorships`, `club-people`, `permits`,
   `club-calendar`, `recipe-set-up-your-club`, `leaving-online-payments`; `accounting.tsx` `fiscal-year-set`,
   `payouts-tab`, `ledgers`; `house-league.tsx` four; `tournaments.tsx` `online-payments`; `rep-teams.tsx` one), with
   their `keywords` / `searchText`.
5. **The Payments Terms:** record in `docs/agents/legal/` (the `/legal` index) that the next Payments Terms version words
   the refund-policy sentence and the six "Payouts card" mentions without naming a screen (*"Your owners write your refund
   policy before online payments start, and payers can read it where they pay."*). No version is published for this
   alone. Before the next promote, count connected organizations on production (tournament plans included): at none, a
   version costs nothing, and the owner may choose to publish it then.
6. **Stage 2 close:** `/marketing` confirms no stray "Payouts" as the feature's name, "Settings ›" for a moved setting or
   "Members" for The board on a customer surface; the plan's §5 rows and §6 Stage 2 checklist ticked with commits;
   `NAV_STANDARD.md` and the design decisions log current; the board line moved to Stage 3's drawing; a combined Stage 2
   walk (20 to 50 boxes, one action each, exact logins, a Copy-summary button) handed to the owner and opened.
7. **Checks** as 2A; `/review` on the whole stage's diff.

**2C done means:** document rules and club time sit in their places' Setup tabs; no product link, email, notice or help page
sends anyone to a setting's old place; a seat that can't open a setting's home reads who sets it instead of a link; the
legal follow-up is recorded; the walk is handed over.

## Progress (tick as you go)

- [x] 2A built, committed, walked — built 2026-12-19, `4bd62b2c1`; passed 35/35, no issues, 2026-12-19 (ledger §705); walk: the Claude Artifact "Club seats Stage 2A walk", https://claude.ai/artifact/72fyevVW2MGe44mUTv9Wzp
- [x] 2B built, committed, walked — built 2026-12-19, committed 2026-12-21; passed 41/41, no issues, 2026-12-21 (ledger §707); walk: the Claude Artifact "Club seats Stage 2B walk", https://claude.ai/artifact/UR8gF68mkceooeESoLuHvw
- [x] 2C built, committed; combined Stage 2 walk passed; Stage 2 closed on the board — built 2026-12-21; walk passed 44 of 44 on 2026-12-21 (ledger §711): the Claude Artifact "Club seats Stage 2 walk", https://claude.ai/artifact/Jx5X913VWhxxGQPWj6W1wW; board line moved to the walk, then Stage 3's drawing
