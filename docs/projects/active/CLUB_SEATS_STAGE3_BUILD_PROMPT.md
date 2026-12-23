# Club seats and navigation — Stage 3 build prompt (seats)

> Written 2026-12-21, after the owner ruled all thirteen asks on the Stage 3 drawing as recommended ("i agree with all
> recommendations in the drawing, go ahead with the build prompt").
> **Three sessions, in order**, each pasted into a fresh chat (`/clear` first):
> - **3A** The two new switches and every door behind them, People for a head of a level, the wider email rule, Manage:
>   *"Read and follow docs/projects/active/CLUB_SEATS_STAGE3_BUILD_PROMPT.md — Session 3A"*
> - **3B** Invite by what they will do, Title on the board, the role guide, the four sidebars, help (**built on dev
>   2026-12-22; walk §718**); **3C** the emailed code,
>   stepping down as owner, the Stage 3 close, the same way.
>
> Plan of record: [CLUB_SEATS_AND_NAVIGATION_PLAN.md](CLUB_SEATS_AND_NAVIGATION_PLAN.md). Read §5 (earlier rulings changed
> and kept) and §6 Stage 3, whose checklist holds the thirteen rulings in words. Status lives on the board (project
> `club-seats`). **The drawing is the spec:** [CLUB_SEATS_STAGE3_DRAWING.html](CLUB_SEATS_STAGE3_DRAWING.html) (the saved
> copy, which carries the `/design`, `/ux` and walk corrections; the Claude Artifact "Club seats Stage 3 drawing",
> https://claude.ai/artifact/BmEQwhr1QhoxHMTH51Wb4z, shows the version before them: **where they differ, the saved copy
> wins**). Its tabs: Summary, Invite, Manage, Four new sidebars, People for a level head, Email every family, Stepping down,
> Role guide, Your answers. **The drawing's frames are the look; the shipped admin kit is the truth.** Where they differ,
> the shipped code wins: say so.
> The legal check: [CLUB_SEATS_STAGE3_SEATS_REVIEW.md](../../agents/legal/CLUB_SEATS_STAGE3_SEATS_REVIEW.md). Its MUSTs are
> build rules below.
> Where this prompt and the plan differ, the plan wins. Where the plan and the CODE differ, the code wins. **Say so out loud
> before you build on a plan claim.** Every code citation below is a lead from the drawing session's census and a helper's
> census (2026-12-21), not evidence: open the lines before you rely on them.

## ⛔ Start conditions (every session)

1. The rulings are in the plan's §6 Stage 3 checklist, ticked ("The owner ruled all 13 asks as recommended …"). If not,
   stop and tell the owner.
2. **Other sessions share this working copy and the dev branch.** Commit through a private index (auto-memory
   `reference_partial_commit_shared_tree.md`), never `git add -A`. The plan, the board, `NAV_STANDARD.md`, the design
   decisions log, the help files, the data dictionary and the layout baseline are shared: commit only your hunks, then
   `git show --stat HEAD`. **No commit without the owner's word.** No Co-Authored-By line. Respect a release freeze if one
   is called (no push between the release note and the production build).
3. **Dev server:** check whether one is already running and healthy first. Start it only with `npm run dev` in its own
   window (AGENTS.md "Local Dev Server"), confirm the platform-admin login returns 200 and the log has no Supabase
   `EACCES`. These sessions change `lib/roles.ts` and `lib/admin-kit-nav.ts` (shared modules): restart once near the
   hand-off.
4. **Product Manager UX summary first** (AGENCY_RULES): what a president, an Admin, a head of rep teams, a head of a level,
   a fields volunteer and a website volunteer see and do differently after THIS session, and the session's plan. No code
   until it is said.
5. **Production is read as counts and schema only** (owner ruling 2026-11-18). Fixtures, probes and walks run on dev.
6. **No migration is expected for the switches** (`/dba`, 2026-12-21: the two new keys live in the per-member access
   overrides, `organization_members.capabilities`, a jsonb with no database check; decide from the schema snapshots, not
   from migration files). **3C's emailed code** is the one place storage might be wanted: prefer a way that stores nothing
   new (below). If a table or column turns out to be needed, stop and tell the owner what and why first; then the
   migration, `docs/agents/db/DATA_DICTIONARY.md` and `npm run refresh:snapshots` go in one unit of work.
7. **This is security work.** Every change to who can open what is made on the server for every door (route, page, server
   action, export, email, notice), not only the sidebar link or the button. A read that is gated in one place and open in
   another is the defect this repo has met before. `/review` with its security pass runs on every session's diff.
8. **Not in Stage 3, however tempting:**
   - **A reader-only Accounting seat** (ask 8: ideas backlog). Opening Accounting stays reading and writing together.
   - **A new kind of member or a stored "choice"** (ask 12): the ten choices are starting sets of today's six roles and
     switches. Nothing records which choice someone was invited by.
   - **The Families book for any choice below Admin**, Plan & billing, the club's settings, the site's web address and its
     on/off switch, and recording a family's photo answer (ask 3: never with any choice).
   - **Hand-offs, "who can do this" and a one-click way to ask the owner from a wall** (Stage 4); **renames beyond the words
     ruled here** (Stage 5).
   - **Undoing a step-down from a link.** The remaining owner can make the person an owner again, as today.
   - **A plan gate or a price.** Every place keeps the entitlement it rides today (`PLAN_PRICING_FACTS.md`). Each choice
     counts against the member limit exactly as its role does; the four new ones count as Staff (`/billing`, 2026-12-21).
   - **A new Privacy policy or Data Terms version.** None is needed if the MUSTs hold (`/legal`). If the build makes a
     published sentence false, stop and route it (`/legal`), never soften the words.

## What the owner ruled (2026-12-21; the plan's Stage 3 checklist is the full text, the drawing's ask cards the reasons)

1. **Who may make an Admin: December 19 kept.** Whoever manages members sets roles and access below the owner, Admin
   included, never on their own row or an owner's (ledger §697). The plan's A2 words of December 18 ("the president still
   sets Admins and the money seats") are superseded. The protection is ruling 5's code. **The code already works this way:
   do not narrow it.**
2. **People for a head of a level: B.** Their level's coaches and those coaches' document dates and statuses. Opening saved
   files is **off by default and switchable in Manage** (the existing `people_files` layer). A level head may change dates
   and add a renewal; **never deletes a file or a person** (that stays with whoever opens saved files: today the owner and
   Admins). Changes the 2026-12-09 bar (§5).
3. **What each choice opens, as drawn** (the drawing's `REACH` lines are the words; every line is a starting switch,
   changeable in Manage):
   - **Admin, Treasurer, Staff, League admin, League registrar, Volunteer:** today's role defaults, unchanged (Volunteer is
     the customer word; the role underneath is `official`).
   - **Head of rep teams:** Staff; Rep teams at every level, running the teams; People (rep coaches, no saved files);
     Communications to rep families and coaches; Fields and permits. Tournaments off.
   - **Head of a level:** Staff limited to one level (the "Which level?" field), running its teams; People (that level's
     coaches, no saved files); Communications to that level's families and coaches. Tournaments off.
   - **Fields and permits:** Staff with the fields switch. Tournaments off.
   - **Website and announcements:** Staff with Public site, the website switch, News and photos, Communications and
     Sponsorships. Tournaments off.
   - "Its families" means emailing the rep families through Communications, **never the Families book**.
   - **The fields switch and the website switch are barred for a member limited to some levels**, as Accounting is: both
     reach the whole club.
4. **News and photos on by default for Website and announcements**, and its Opens line says it includes every family's
   answer about photos of their children. Recording an answer stays with the owner and Admins.
5. **An emailed code for anyone without two-step**, on the three steps that ask for a code: making an Admin, making a
   co-owner, stepping down. With two-step on, nothing changes.
6. **When an owner steps down, every other owner gets an email**, and the one stepping down gets a copy.
7. **The payer on step-down: say it, move the email, warn.** The window says who the plan is billed to, that they can't
   open Plan & billing afterwards, and offers **Open Plan & billing** to change the card first. The billing email moves to
   the remaining owner, as closing an account already does. **Never blocks.**
8. **No reader-only Accounting seat in this stage.**
9. **The four sidebars as drawn:** Head of rep teams gains Permits & venues (it comes with Fields and permits); **the fields
   switch opens the Calendar** (closures and bookings are what they look after); the website volunteer keeps Sponsorships
   (invoice details stay changeable only by the owner, Admins and the treasurer). Every sidebar keeps Organization (The
   board, names and roles).
10. **The words, as `/marketing` proposed** (the drawing's `W` table and `SEATS` list): the field is the question **"What
    will they do for the club?"** ("Role" leaves the invite; it stays in Manage and on The board); the ten names in five
    groups with their short hints; **"Which level?"**; **"Title on the board"** with *"Shown under their name on the board.
    It doesn't change what they can open."*; **Opens** / **Doesn't open**; **Step down as owner**. "Seat" is never shown
    (it already means a counted sign-in).
11. **Widen the level-lead rule:** whoever runs every level (Rep teams, run the teams, no level limit) writes to every
    level's families and coaches, as a level lead writes to their own; the website switch opens Communications for its
    every-family email. No new switch. `/legal` re-reads it in 3A.
12. **Title on the board is filled with the choice's name** ("Head of Select" for a level) unless the president types
    another; The board's Role column shows the role underneath (Staff); Manage keeps today's six roles. Nothing new is
    stored.
13. **The fields switch adds its holder to all three rules** (change permits; change venues; close a place) and takes
    nothing away: the league admin keeps venues and Close a place, tournament organizers keep venues. **Its holder also
    gets the "asked for time" notices** (the bell and the Overview's Today card).

## Build rules from `/legal` (MUSTs; the review's numbers in brackets)

- **[1] Every saved-file open by a level head is recorded first; no record, no link** (today's audit-first open holds).
- **[1] "Their own level's coaches" is decided on the server for every door:** the People list, the person page, the
  export, reminders ("Email everyone who needs a document"), the "needs a new one" group, the Documents tab and the
  assignment warning. Lifting the bar for the list while the export reads the whole register is the leak.
- **[1] The Opens line names the documents when the choice carries them**, and the files switch stays visible and
  removable in Manage.
- **[2] The every-family send uses the same path.** No new door; the shared three-in-24-hours allowance and the
  unsubscribe suppression apply unchanged.
- **[2] Counts, not names:** for a sender who doesn't open the Families book, the sent record and "who it reached" show
  counts; "Families from a list" stays refused (the drawing's "Email every family" tab: *"Didn't reach: 7 families. Their
  address bounced or was refused."* and *"An Admin can see who it missed and fix their addresses."*).
- **[2] The website volunteer reads only family emails, never a board email.** The "who can read this" line under the send
  window gains this reader.
- **[2] SHOULD → built:** when the sender picks "Replies come to me", the window says before Send that every family will
  see their own address (the shipped window already offers the choice).
- **[3] Two-step status:** no one below Admin sees whether two-step is on, including a member manager below Admin. Check
  every screen a non-Admin member manager reaches.
- **[3] SHOULD → built:** role and access changes are written to the audit log **before** the change takes effect, or a
  failure raises an alarm (today the write is best-effort, after). The audit log's scope note keeps "isn't listed here"
  and gains the new kinds (invited as a choice, a level, a step-down).
- **[5] The Opens / Doesn't open lines are true at send time,** including a house league choice before any season exists
  (it says the season list stays empty until the club makes its first season) and a level choice (it names the level).
- **[6] No choice opens the Families book.** If Head of rep teams opens tryouts, the earlier open question about the
  consent IP on the club-side tryout list still stands: do not widen who reads it without saying so.

## Findings that are build rules (not asks)

The door census (a helper, 2026-12-21; the lines marked opened were opened by the prompt's author). **Open every line
before you build on it.**

- **⚠ One open question for the owner, asked with this prompt (2026-12-21), decides one gate in 3A:** permits are changed
  by the owner and Admins only because *"a permit is what limits where a league admin places house league's games and
  practices, so the person it limits never changes it"* (Scheduling end to end S6·5, owner 2026-11-30; the comment at
  `lib/venue-library.ts:34-39`, opened). Ruling 13 adds the fields switch's holder to the permit rule; ruling 3 bars the
  switch only for a level-limited member, so an Admin could give it to a League admin. **Recommended: the fields switch is
  not offered to a League admin or a League registrar** (Manage shows it barred with the reason). Build what the owner
  answers; if there is no answer when 3A starts, ask before building the permit gate.
- **The fields switch (ruling 13):**
  - Permits: `canChangePermits` `lib/venue-library.ts:40-42` (opened; role only, owner/admin), used by
    `app/api/admin/org/permits/route.ts` :228 (POST, every action) and :96 (GET's `canSave`), and the file upload
    `org/permits/document/route.ts:80`. The page shows its buttons from `canSave` (`admin/permits/page.tsx` :246, :393,
    :396). The signature takes a role only: it gains the member's switches.
  - Venues: `canSaveVenueLibrary` `lib/venue-library.ts:28-32` (opened; owner, admin, league_admin, `create_tournaments`),
    used by `app/api/admin/org/venues/route.ts` :183 and :159, and the venue pages (`permits/venues/page.tsx` :139,
    :154; `venues/[venueId]/page.tsx` :130-131, :408). Tournament venues (`app/api/admin/venues/route.ts:314`) are
    `create_tournaments` and stay so.
  - Close a place: `canClosePlace` (`LEAGUE_RUNNER_ROLES`) `lib/place-closure-window.ts:33`, `mayCloseEveryPlace` :47,
    `placeClosureGate` `lib/place-closure-route.ts:18`; routes `org/place-closures/route.ts` :57, :113 (closing every
    place or rep games :70, :100, :138, :141) and `place-closures/reopen/route.ts` :29, :37; the UI at
    `calendar/page.tsx:115`, `ClubHubKit.tsx:210`, `venues/page.tsx:93`, `venues/[venueId]/page.tsx:132`. The holder
    closes **every** place (they look after all of them), as owner and Admin do.
  - **Schedules is the hard one.** `isScheduleBuilder` `lib/club-schedule-gate.ts:21` (opened) takes a **role only**
    (owner/admin) and `canOpenClubSchedules` :24 adds the plan. It is read in about twenty places: the server gate
    `resolveScheduler` (`lib/club-schedule-server.ts:166`, called by every `app/api/admin/schedules/**` route), the
    permits route :184, the club-time route and server, `lib/house-league-access.ts:120-122` (`askForTime` /
    `giveTime`), `lib/place-setup.ts:20`, `lib/club-hand-back.ts:205`, `lib/club-schedule-send.ts:1614-1619`,
    `lib/club-brief.ts:305`, `lib/club-calendar.ts:235`, `lib/permit-dates-off.ts:220`,
    `accounting/being-billed/route.ts:24`, `AdminBarPlace.tsx:98`, `PermitWindows.tsx:689`, `HouseLeagueTimeLine.tsx:26`,
    and the link `kitSchedulesLink` `lib/admin-kit-nav.ts:342-351`. **Change the rule in its one home to take the
    member's switches, then walk every caller and decide it on purpose:** a caller that means "builds schedules" widens
    (the gate, the link, giving time, the brief's Today card, hand-backs, the calendar's From link); a caller that means
    "an owner or an Admin" for another reason (check `being-billed`, `place-setup`, club time's write) keeps owner/Admin
    and says why in a comment. **The Schedules pages carry no gate of their own** (`app/[orgSlug]/admin/schedules/layout.tsx:14`
    only sends away a workspace with no program; the API refuses): keep it that way, but the walk checks a refused
    member meets the place's refusal, not a broken page.
  - The "asked for time" bell goes to **owners only** today (`lib/league-time-handoff-server.ts:245-251`, opened:
    `orgOwnerUserIds`); Admins never get it though they give time. Ruling 13 adds the fields holders. Adding Admins too is
    not ruled: leave it, and say so in the hand-off. The Today card reads `canOpenClubSchedules`
    (`lib/club-brief.ts:305-307`; query `league-time-handoff-server.ts:265`), so it follows the widened rule.
  - The Calendar: `canOpenCalendar` `lib/admin-kit-nav.ts:313-319` (a program), `kitCalendarLink` :321, the header bar
    :1093; the server twin `lib/club-calendar.ts:81` `calendarPrograms` and `app/api/admin/club-calendar/route.ts:40`.
    Both learn the fields switch (ruling 9), or the link opens onto a refusal.
- **The website switch (rulings 3, 4, 11):**
  - `CLUB_LOOK_ROLES` `lib/public-site-builder.ts:36` (owner, admin) feeds only `mayWriteSite` `lib/public-site-rules.ts:17`
    (`mayOpenSiteEditor` :13), used by `lib/public-site-access.ts:37`, `lib/club-trophies-rules.ts:31`,
    `public-site/preview/page.tsx:41`, `tournaments/branding/page.tsx:352`. `clubLookEditor`
    (`lib/public-site-access.ts:18-24`, owner or Admin with the editor) guards `org-settings/route.ts:67`, the logo
    (`org-logo` :15, :86; `org-logo-stock` :11) and the banner (`org-hero-banner` :51, :119, :188). `publicSiteEditor`
    guards `public-site/route.ts:41`, the notice (:25, :57), the trophy case (:38, :77) **and the own address**
    (`own-address` :27, `own-address/retry` :13).
  - **The own address, the web address and the site's on/off switch stay owner-only (ruling 3).** `org-settings/route.ts:73`
    already keeps the on/off, the listing, the name and the slug to the owner. The own-address routes ride
    `publicSiteEditor`: split them out so the website switch never reaches them.
  - News and photos: `news_photos` (`lib/roles.ts:23`, defaults :70, :79); `opensClubPhotos` `lib/club-photos-access.ts:20`;
    `recordsPhotoAnswers` :23-24 (opened) already needs owner or Admin **and** `news_photos` ("never the holder alone",
    /legal S2), so ruling 4's "recording stays with the owner and Admins" holds today: keep it (`photos/answers/route.ts`
    :24 read, :48 record; `photos/written-no` :25, :41). The website volunteer reads the answers through
    `opensClubPhotos`; the Opens line says so.
  - The every-family email: `familyDoor` `lib/club-communications-place.ts:55-63` (club audience: owner/admin with
    Families on the plan; season: `LEAGUE_DESK` :48), the `module_communications` switch :108, :115,
    `requireClubFamilyEmail` `lib/club-communications-auth.ts:35-41` (used by `families/email/route.ts` :35, :54). The
    window's "who can read this" line is `EmailFamiliesWindow.tsx:399`, the Reply-To choice :401-402.
- **The wider email rule (ruling 11):** `seatOf` `lib/club-group-email-rules.ts:92-107` (opened in the drawing session):
  Staff never get a seat; a level lead is a team-limited member with running levels, the plan's rep teams and families
  and the rep module. Add: a member who runs every level with no limit writes to every level.
- **People (ruling 2):** the limited-member bars `lib/member-access.ts:126-137`; `requirePeople`
  `lib/club-people-auth.ts:14` refuses any limited member at :18 (`ctx.repGroupIds`); `opensPeople`
  `lib/club-people-access.ts:20`. Every route that must learn the level scope: the list `people/route.ts` :14, :20; the
  person `[personId]/route.ts` :19, :29 (reminders PATCH :43, **delete :60**); the person's documents
  `[personId]/documents/route.ts` :20, :29; the Documents tab `documents/route.ts:18`; **the export
  `documents/export/route.ts:16`**; a document `documents/[documentId]/route.ts` (dates :18, **delete :32, :43**); the
  file open `documents/[documentId]/file/route.ts:18` (audit first: `lib/club-people-documents-server.ts:351`); **document
  types** `document-types/route.ts` :15, :21 and `[typeId]` :17, :32 (owner/Admin only before a level head opens
  People); the held page `[personId]/held:16`; settings :19, :27 (owner/Admin at :29); check :20; email :21, :27; import
  :23; duplicates :15, :22; `roles/[roleId]` :16, :33. A level head: **no import, no duplicates merge, no settings, no
  adding a role on another level's team** unless the route is scoped too. Page and nav: `people/layout.tsx:29`,
  `useAdminKitNav.ts:127`. The level of a person: `club_helper_roles.rep_team_id` (`lib/club-people-server.ts:40, :56`)
  → `rep_teams.group_id` (as `lib/club-group-email-people.ts:42` does) against `ctx.repGroupIds`
  (`lib/api-auth.ts:416, :429-436`).
- **Members:** `app/api/admin/members/[memberId]/route.ts`: PATCH needs `manage_members` :323; making an Admin asks for a
  code :440-443; the last owner can't be demoted :373-378 or removed :192-197 (DELETE gate :146); nobody below owner
  changes their own role :400 (**an owner can today, while another owner exists: 3C makes the step-down the only way**);
  the role must be assignable :409; the audit write :742-755 (after the change). Co-owner `lib/co-owner.ts` :51, :62,
  `co-owner/route.ts` :40, :52, :65. Two-step status only for owner/Admin `app/api/admin/members/route.ts:51`. Invite
  `invite/route.ts` :33, :40, :103. Closing an account moves the Stripe customer's email to another owner
  `lib/account-close-server.ts:501-537` (called at `lib/account-close.ts:786`): 3C reuses it.
- **House league before the first season:** `orgRunsHouseLeague` `lib/board-roles.ts:56` adds the two house league roles
  at :80-81, read by `isAssignableRole` (`invite/route.ts:40`, `[memberId]/route.ts:409`) and `members/roles/route.ts:22`;
  also `lib/club-shape-read.ts:24`. 3B offers them whenever the plan carries house league.
- **The role defaults guard** `tests/unit/role-defaults-guard.test.ts` pins: an Admin gets every module the plan carries
  except Families; billing and org settings are the owner's; Staff and scorekeepers hold no programs; the treasurer's
  money defaults; `news_photos` is an owner/Admin default only. The new switches join it (owner and Admin by role; no
  other role by default; the starting sets are invite-time switches, not role defaults).

## Read first (delegate broad reading to a helper; open the lines a conclusion turns on yourself)

The drawing's Summary (with "What the census found"), Manage, People for a level head and Stepping down tabs;
`lib/roles.ts`; `lib/member-access.ts`; `lib/board-roles.ts`; `lib/club-group-email-rules.ts`; `lib/two-step-fresh.ts`;
`lib/co-owner.ts`; `lib/code-again.ts`; `lib/nav-tiles.ts` (`clubPhoneNav`); `lib/admin-kit-nav.ts`;
`app/api/admin/members/route.ts` and `[memberId]/route.ts`; the member windows (`InviteMemberDialog.tsx`,
`ManageMemberDialog.tsx`, `RoleGuide.tsx`); `docs/agents/design/NAV_STANDARD.md`; the design decisions log entries for
Team Structure (level leads, rulings aa and af), Board Ready Stage 3 (People, 2026-12-09) and Admin role parity.

**Logins (dev):** the rep club (`uat-rep-club`): `uat-club-admin@uat-rep-club.local` (Admin),
`uat-club-treasurer@uat-rep-club.local` (Treasurer). Kestrel Bay Softball Association (`kestrel-bay`):
`president@kestrel-bay.example.test` (owner; no levels there). Password `UATPassword2026!`. **What the fixtures lack, and
3A adds** (`scripts/seed-club-fixture.mjs` or a walk seed beside it; standard password; Terms accepted so no login stops
at the Terms gate): on `uat-rep-club`, a **head of rep teams**, a **head of a level** (Senior, with at least one coach who
also coaches in a second level, and one coach with a saved file), a **fields volunteer**, a **website volunteer**, a
**member manager below Admin** (Staff with Members), and a **second owner** (for 3C). The level-limited login that exists
today stops at the Terms gate: accept the Terms in the seed.

## Session 3A — the two switches, every door behind them, People for a level head, the wider email rule (drawing tabs: Manage, People for a level head, Email every family)

1. **The two switches** in `lib/roles.ts` (`Capability`, `ALL_CAPABILITY_KEYS`, `ROLE_DEFAULTS`: off for every role but
   owner and Admin, who hold both by role; `hasCapability`). Names in code are yours (`fields_permits`,
   `website_announcements` or similar); the customer words are "Fields and permits" and "Website and announcements".
   Both join the barred list for a member limited to some levels (`LIMIT_BARRED_CAPS`). The data dictionary's entry for
   the access overrides names the two keys (`npm run check:dictionary`).
2. **Fields and permits, every door** (ruling 13: add, never take away): permit writes; venue writes; close a place;
   Schedules, **reads included** (the Schedules link and every Schedules page and route); handing out time (approving a
   team's or the house league's ask); the "asked for time" bell notice and the Overview's Today card; the Calendar link
   (ruling 9: the switch opens it even with no program).
3. **Website and announcements, every door:** Public site writes (pages, look, notice), **never** the web address, the own
   address or the site's on/off switch; News and photos is its own existing switch (ruling 4 sets it on in the starting
   set, 3B); the every-family email (ruling 11): the switch alone grants writing to every family, and turning Public site
   off does not take it.
4. **The wider email rule** (ruling 11) in the seat rule (`seatOf`): a member who runs every level with no level limit
   writes to every level's families and coaches. The website switch writes to every family. Staff otherwise still never
   open Communications. `/legal` re-reads the as-built rule and the send window's words (Privacy :241-243).
5. **People for a head of a level** (ruling 2 and the MUSTs): lift the bar for a level-limited member who holds People,
   scoped to their levels' coaches on every door; **document types become owner-and-Admin only before a level head can open
   People** (today anyone with People edits them, a club-wide setting); deleting a file or a person needs saved files
   (`people_files`), which a level head lacks by default. Decide "their level's coaches" in one helper: a person with a
   staff role on a team in the level (a coach in two levels appears to both heads, with all their documents: documents
   belong to the person, accepted at the drawing). A board member with no team role is not "their coach".
6. **Manage** (`ManageMemberDialog.tsx`): the two new switches in the switch list, with the drawing's words; barred and
   explained for a level-limited member; People shows "their level's coaches" for a level-limited member; Open saved
   files stays visible and removable. A member manager below Admin sees no two-step status anywhere ([3]).
7. **Audit before the change** ([3] SHOULD): role and access changes write their line first, or alarm on failure.
8. **Tests in the same change:** `tests/unit/role-defaults-guard.test.ts` (it pins the role defaults), the People scope
   (a level head reads their level only, on every route listed in the findings), the fields and website doors (each
   refuses without the switch and accepts with it), the email rule (`tests/unit/club-group-email-guard.test.ts`).
9. **Fixtures** (above).
10. **Checks:** `npm run verify:changed`, `npm run typecheck` (shared modules, auth), `npm run check:layout -- --changed`
    on Manage and People at desktop, phone and 1366 × 768, `/review` with the security pass, `/legal` re-read (rulings 2,
    4, 11). A 3A walk (20 to 50 boxes, one action each, exact logins, a Copy-summary button) handed to the owner and
    opened.

**3A done means:** an Admin can give anyone below Admin the fields switch or the website switch in Manage, and each opens
exactly its doors and nothing more, on the server; a level head with People reads their own level's coaches and their
document dates and nothing else, on every door, and opens a saved file only when switched on, each open recorded first;
a head of rep teams over every level can email every rep family; no one below Admin edits document types or sees two-step
status.

## Session 3B — invite by what they will do, Title on the board, the role guide, the four sidebars (drawing tabs: Invite, Four new sidebars, Role guide)

1. **The ten choices as starting sets** (`lib/board-roles.ts` or beside it): each choice maps to a role, a level limit
   where needed, and the switches of ruling 3. One table, read by the invite window, the Opens lines and the role guide,
   so the three can't drift.
2. **The invite window** (`InviteMemberDialog.tsx`): the field is the question, the list in five groups with the short
   hints (`SEATS`), "Which level?" for Head of a level (the club's levels; Kestrel Bay has none, so the choice is hidden
   there, not dead-ended), "Title on the board" filled with the choice's name ("Head of Select" for a level) and editable,
   the Opens / Doesn't open box (`REACH`, true at send time: [5]). **House league choices are offered whenever the plan
   carries house league,** before the club's first season (today `orgRunsHouseLeague` hides them); their Opens line says
   the season list stays empty until the first season. The invite route stores the role, the level limit, the switches and
   the title as today's columns already allow (no new column).
3. **The board** (ruling 12): the Role column shows the role underneath; the title shows under the name.
4. **The role guide** (`RoleGuide.tsx`): one column per choice the drawing shows (including Coach), every place the
   sidebar now holds, a Sign-in and privacy row, the drawing's footnotes; inside the page width.
5. **The four sidebars and the phone** (ruling 9): no new sidebar code is expected beyond the Calendar rule (3A) if the
   switches gate the places; check each of the four new choices' sidebar against the drawing, and the phone against
   `clubPhoneNav` (bar: Overview, then Calendar, Rep teams and Accounting when held, filled by programs, then More; More
   follows the sidebar's groups). A place added to the sidebar never takes a bar slot (N8, N10).
6. **Help, via `/docs`:** the members and invite articles, the role guide's help, People (a level head), Communications
   (who may email every family), permits, venues, Schedules and Public site (who may change them), with `keywords` /
   `searchText`. One spelling rule: grep each new word's variants first.
7. **Records:** `NAV_STANDARD.md` if a sidebar rule changed (the Calendar for the fields switch); a design decisions log
   entry (invite by choice, the title rule, the role guide's columns).
8. **Checks** as 3A; `check:layout -- --changed` on the invite window, The board and the role guide; the invite email is
   still not a commercial message (no plan, price or promo: [5], CASL). A 3B walk handed to the owner and opened.

**3B done means:** a president invites someone by what they will do, picks a level where one is needed, reads what that
person will and won't open before sending, and finds them on The board under the title they chose; a house league helper
can be invited before the first season; the role guide tells the truth for every choice.

## Session 3C — the emailed code, stepping down as owner, the Stage 3 close (drawing tab: Stepping down)

1. **The emailed code** (ruling 5): for an owner, member manager or Admin with no two-step factor, the three code steps
   (making an Admin, making a co-owner, stepping down) email a 6-digit code to the person's sign-in address and ask for it
   in the shipped code window (`lib/code-again.ts`: "Type your code to continue", "Code", "6-digit code", Continue), with
   the drawing's one new line (*"You don't use two-step sign-in, so we emailed a 6-digit code to m•••••@example.com. It
   works for 10 minutes."*) and **Email a new code**. With two-step on, the window reads as today. **Prefer a way that
   stores nothing new** (for example the auth provider's own email one-time code, verified on the server without replacing
   the session); if a table is needed, start condition 6. The code is single-use, expires in 10 minutes, is bound to the
   person and the step, and is rate-limited. **Only these three steps change.** The shared fresh-code check
   (`lib/two-step-fresh.ts` `hasFreshCode` :27-31, "a person with two-step OFF is never asked") also guards other doors
   (`tests/unit/two-step-part2.test.ts` `FRESH_CODE_DOORS`: turning two-step off, deleting the club and more); do not change
   its answer for them. Add the emailed-code proof as a separate check the three doors call. The help line that says "no emailed codes" changes (`/docs`). The email is a
   transactional message (no plan, price or promo).
2. **Step down as owner** (H1, rulings 6 and 7; the drawing's frames): on The board, the owner's own Manage window shows
   "Step down as owner…" once another active owner exists; with none, the window says *"You're the only owner. Make an
   Admin a co-owner first, then you can step down."* with **Make co-owner…** (and the no-Admin variant drawn). The window:
   two choices, **Become an Admin** / **Leave the club**; the plan callout (*"Plan & billing is billed to {email} and
   charged to the card you entered. After you step down you can't open Plan & billing; {other owner} can. The billing
   email moves to {other owner}. If the card is yours, change it first."* + **Open Plan & billing**); a danger **Step
   down** button; the code step. Phone: the same window as a sheet.
3. **On the server, at the moment of the change:** re-check that another **active** owner exists (a suspended or pending
   one doesn't count); **no door may leave a club with no owner** (the zero-owner guards on demote and remove stay); the
   owner's own role change is allowed only through this door; the billing email moves to the remaining owner (reuse what
   closing an account does; with two or more remaining owners, pick one rule and say it in the window, for example the
   longest-standing); the card is never touched; every other owner gets an email and the one stepping down gets a copy
   (as making a co-owner emails today); the audit line is written first.
4. **After:** the drawing's two endings (The board's notice for Become an Admin; the Home page notice for Leave the club).
5. **`/billing`** reads 3C's diff (the billing email move, no card change, nothing charged); **`/legal`** reads the as-built
   step-down and code emails against Terms :227-228 and Privacy :608.
6. **Stage 3 close:** `/marketing` confirms no "seat" on a customer surface and the ruled words everywhere; the plan's §6
   Stage 3 checklist ticked with commits; §5's two Stage 3 rows corrected in the written records they name (the design
   decisions log, `NAV_STANDARD.md`); the ideas backlog's "change a club's owner without writing to us" and "a Schedules
   permission the owner can give a member" closed as built; the board line moved to Stage 4's drawing; a combined Stage 3
   walk (20 to 50 boxes, one action each, exact logins, a Copy-summary button) handed to the owner and opened.
7. **Checks** as 3A; `/review` with the security pass on the whole stage's diff.

**3C done means:** a club's owner with no authenticator app still proves it's them by an emailed code before handing out
Admin or ownership; a president hands the club on and steps down from The board, warned about the plan's card, with the
other owners told; no club can be left without an owner.

## Progress (tick as you go)

- [x] 3A built, committed `27998a91b`, walked 38 of 38 (§716, owner 2026-12-22)
- [x] 3B built, committed `e1a887591` (review fixes `ed057203f`), walked 32 of 32 (§718, owner 2026-12-23); both on local dev, not pushed (ahead of origin at 2026-12-23)
- [ ] 3C built, committed; combined Stage 3 walk passed; Stage 3 closed on the board — built on dev 2026-12-23 (/billing and /legal as-built: pass, their fixes applied; help via /docs); combined Stage 3 walk §720
