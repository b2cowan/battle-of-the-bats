# Club seats and navigation — Stage 4 build prompt (hand-offs)

> Written 2026-12-23, after the owner ruled all fourteen asks on the Stage 4 drawing as recommended ("i agree with all
> recommendations in the drawing go ahead with the build prompt").
> **Three sessions, in order**, each pasted into a fresh chat (`/clear` first):
> - **4A** The words pass, the ask on a page wall, who is told and how it is answered, the walls closed on purpose, the
>   tournament wall: *"Read and follow docs/projects/active/CLUB_SEATS_STAGE4_BUILD_PROMPT.md — Session 4A"*
> - **4B** Who refunds, the one who-owes list and its tile, Ask for this time on the practice booking line, the same way.
> - **4C** Tell families it's open, help, the Stage 4 close and the combined walk, the same way.
>
> Plan of record: [CLUB_SEATS_AND_NAVIGATION_PLAN.md](CLUB_SEATS_AND_NAVIGATION_PLAN.md). Read §5 (earlier rulings changed
> and kept), §6 Stage 4 (its checklist holds the fourteen rulings in words and what the census found) and §11 (the words).
> Status lives on the board (project `club-seats`). **The drawing is the spec:**
> [CLUB_SEATS_STAGE4_DRAWING.html](CLUB_SEATS_STAGE4_DRAWING.html) (the saved copy of the Claude Artifact "Club seats Stage
> 4 drawing", https://claude.ai/artifact/V4Wb1oPg22Tvbh1TnXCBRs; they are the same version). Its tabs: Summary, Ask for
> access, What the owner sees, Closed on purpose, Who refunds, Who owes the club, Tell families it's open, A club without
> house league, Your answers (each ask's reasons). **The drawing's frames are the look; the shipped admin kit is the
> truth.** Where they differ, the shipped code wins: say so.
> The legal check: [CLUB_SEATS_STAGE4_HANDOFFS_REVIEW.md](../../agents/legal/CLUB_SEATS_STAGE4_HANDOFFS_REVIEW.md). Its
> MUSTs are build rules below.
> Where this prompt and the plan differ, the plan wins. Where the plan and the CODE differ, the code wins. **Say so out loud
> before you build on a plan claim.** Every code citation below is a lead from the drawing session's walk and census
> (2026-12-23), not evidence: open the lines before you rely on them.

## ⛔ Start conditions (every session)

1. The rulings are in the plan's §6 Stage 4 checklist, ticked ("The owner ruled all 14 asks as recommended …"). If not,
   stop and tell the owner.
2. **Other sessions share this working copy and the dev branch.** Commit through a private index (auto-memory
   `reference_partial_commit_shared_tree.md`), never `git add -A`. The plan, the board, `NAV_STANDARD.md`, the design
   decisions log, the help files, the data dictionary, the schema snapshots and the layout baseline are shared: commit only
   your hunks, then `git show --stat HEAD`. **No commit without the owner's word.** No Co-Authored-By line. Respect a
   release freeze if one is called (no push between the release note and the production build).
3. **Dev server:** check whether one is already running and healthy first. Start it only with `npm run dev` in its own
   window (AGENTS.md "Local Dev Server"), confirm the platform-admin login returns 200 and the log has no Supabase
   `EACCES`. 4A adds files and touches shared modules (the wall, the notices, likely `lib/types.ts`): restart once near the
   hand-off.
4. **Product Manager UX summary first** (AGENCY_RULES): what an Admin, a treasurer, a head of a level, a league admin, a
   website volunteer and the owner see and do differently after THIS session, and the session's plan. No code until it is
   said.
5. **Production is read as counts and schema only** (owner ruling 2026-11-18). Fixtures, probes and walks run on dev.
6. **One migration is expected, in 4A** (`/dba`, drawing session): a small server-only table for asks, shaped like house
   league's `league_season_time_asks` (one row per thing asked for, the asker, when, no family data), read and written only
   by the server. Decide in 4A, with `/dba`, whether the same table also holds 4B's rep-side time ask (a row per team) or
   whether that gets its own; say which and why. Decide whether a column exists from the schema snapshots, never from
   migration files. The migration, `docs/agents/db/DATA_DICTIONARY.md` and `npm run refresh:snapshots` go in one unit of
   work; the production migration goes with the release (`/release`), not from this session.
7. **This is access work.** An ask, a wall and a list are only as honest as the server behind them. Every page that shows
   a wall refuses on the server too; the new list is gated on the server exactly as the tile is; the ask route checks that
   the asker really lacks the page and that the page really can be given to them. `/review` with its security pass runs on
   every session's diff.
8. **Not in Stage 4, however tempting:**
   - **An email for an ask** (ask 1 C was not chosen). Notices and cards only.
   - **A refund for a treasurer**, or any change to who refunds (owner ruling 2026-10-26 stands). Stage 4 only says who.
   - **Opening Families, Accounting, Members or Sponsorships to a member limited to some teams** (Team Structure ruling aa).
   - **A row per player in the who-owes list** (ask 8's alternative), and replacing any of the three lists of today.
   - **Moving the poster and picture** so a website volunteer can make it (ask 10 B), or any other gate.
   - **Tell families for rep tryouts, camps, events or tournaments** (ask 11: house league only; tryouts are a later small
     drawing). **"Actions that reach a family say so"** (13f) stays parked under "Club, after launch".
   - **A Hide button on the tell-families card** (needs a stored choice per person; not drawn).
   - **Renames beyond the words ruled here** (Stage 5).
   - **A plan gate or a price.** Every place keeps the entitlement it rides today (`PLAN_PRICING_FACTS.md`).
   - **A new Privacy policy or Data Terms version**, unless the legal review says one is needed. If the build makes a
     published sentence false, stop and route it (`/legal`), never soften the words.

## What the owner ruled (2026-12-23; the plan's Stage 4 checklist is the full text, the drawing's ask cards the reasons)

1. **Ask for access on a page wall:** one in-app notice and an Overview card, once per 7 days per person and page, no
   email. States, as Ask for time: *Ask for access* → *Asking…* → *"Asked Dec 23."* with the after-sentence → *Ask again*
   after 7 days; a failure reads *"The ask didn't go. Try again."*
2. **Who is told:** the owners and every member who manages members (by role default or by grant), never the asker. An
   ask for field time (4B) tells the owners and the Fields and permits holders, as Ask for time does.
3. **Which walls:** only where the page's access can be switched on for this person (the drawing's green rows). Walls
   decided by role (Season email, PDF settings) and the owner's own (Settings, Plan & billing, the Audit log) get no
   button; their sentence keeps naming who opens them.
4. **Answering:** the card and the notice open The board with that person's Manage window open and the page marked.
   Giving the access, by its switch or by a role that opens the page, answers the ask: the card and every copy of the notice
   clear for everyone, and the asker gets one notice. **Leave it** clears them too and tells no one. No expiry. No Audit log
   line for the ask (giving the access already writes one).
5. **Three walls corrected:** Accounting and Members get the closed-on-purpose wording for a member limited to some teams
   (as Families and Sponsorships already have); the Schedules wall names the Fields and permits holders; the staff wall's
   missing word ("can give a staff access") is restored. The second sentence everywhere reflects the 12-19 ruling (whoever
   manages members gives access, not only the owner).
6. **A level head's closed walls** (Families, Accounting, Members, Sponsorships): no button; a sentence saying who can help
   and what to do instead. On Families it names the owner as the one who can look a family up and lists no other holder.
7. **The refund line:** on a season's Money page, for anyone who can't open Registrations, the footer becomes one fixed
   sentence: the owner by name, then the roles who refund.
8. **Accounting › Owed to the club:** a band, a row per team and a row per live house league season, each opening where
   the detail lives. Same totals the band already reads. The three lists stay. A treasurer sees the house league rows
   read-only.
9. **The tile:** "Owed to the club" opens that page, for the treasurer and the owner alike.
10. **Tell families it's open:** a card on a house league season's Overview while registration is open, three rows, plus a
    short card on the website volunteer's Overview. No gate moves.
11. **House league only now.**
12. **The words from `/marketing`**, one pass over every placeholder, before any screen is built (4A step 1).
13. **A tournament's pages** for someone holding none of the tournament controls: the page wall with the ask; the
    tournament sidebar collapses to the way back.
14. **Ask for this time** for a level head, on the practice booking line, answered by the owners and the Fields and
    permits holders, once per 7 days per team. The practice still saves.

## Build rules from `/legal` (MUSTs; the review's numbers in brackets)

The review (2026-12-23) found no gate and **no new Privacy policy, Data Terms or Terms version needed** if these hold.
The review's own words win where this summary is shorter.

1. **[1] A table of its own, server-only** (row security on, no policies, nothing granted to signed-in or anonymous
   readers): the asker, a fixed page key (or a team, rep-side) and the date. No free text, no reason, no IP address, no
   family data.
2. **[2] Fixed words only.** A notice or card says the asker's name and the page's fixed name (rep-side, the team and the
   time). Bell only: the email copy is off by default, as Ask for time's notice is; a plain line on the phone.
3. **[3] The server decides who may ask.** The route refuses every wall that can't be switched on (closed on purpose, role
   decided, Settings, Plan & billing, the Audit log). Hiding the button is not the guard.
4. **[4] Who sees an ask:** the owners and the member managers (field time: the owners and the Fields holders), decided on
   the server. The asker never sees their ask in a list, and no list of asks exists anywhere else.
5. **[5] A clock for every state.** The row is deleted when the access is given, on Leave it, when the member is removed,
   when their account closes and when the club is deleted; only the 7-day remnant the throttle needs is kept, briefly.
   The asker column is classified `delete` in `lib/account-close-plan.ts`. A read shows an ask only while the asker is
   still a member and the wall still applies to them. ("No expiry" means no timer, not "kept forever".)
6. **[6] The 7-day rule on the server**, per asker and page (per team rep-side), as Ask for time does it. No Audit log line.
7. **[7] The words promise only what is true:** "the owners and people who manage members see it", never "will answer".
   The "you have access now" notice does not name who gave it.
8. **[8] The owner is named only on signed-in pages of the same club.** Walls and the refund footer name the owner, then
   roles; never a list of Families holders or other named people.
9. **[9] The tournament wall is decided on the server** and renders nothing of the tournament (no name, teams or controls
   behind the wall).
10. **[10] Owed to the club shows totals only:** the band, a row per team, a row per live season. No per-player row. A
    treasurer's season row opens the season's Money page, never Registrations.
11. **[11] The email row opens the existing every-family window and composes nothing:** no pre-filled subject, body or
    recipients; the card never calls the email an announcement to promote anything.
12. **[12] The tick is derived, not stored:** the date of the latest every-family email after registration opened, and
    nothing about what it said. No "hide" record.
13. **[13] The website volunteer's card shows only what the public season page shows**, only while registration is open,
    house league only.
14. **[14] Every `/marketing` sentence** that names a person, says who can see something, or says what an email is, comes
    back through `/legal` before it is built (4A step 1).

SHOULDs, taken unless a session says why not: a cap on asks per person per day across all walls (one account cannot fill
the owners' bell); an as-built `/legal` re-read before each walk; one sentence about ask records in the **next** dated
Privacy version (record it on the legal index's next-version list; it rides that version, not this stage).

## Findings that are build rules (not asks)

- **The wall already names the owner** (`components/admin/kit/club/NotYoursScreen.tsx`, words in
  `lib/not-yours-words.ts`; its who-sentence kinds are grant / owner / ownerOrAdmin / wholeClub / leagueDesk / board).
  The button belongs only to the kind whose access a switch gives (`grant` and any wall the census marks switchable); do
  not widen it to the others. It names only the first owner (`boardOwnerName`): keep that on the wall; the notice goes to
  every owner.
- **Nothing lists who manages members today.** Add one server helper (owners, members whose role gives `manage_members`
  unless switched off, members granted it), beside the Fields holders helper Ask for time uses
  (`lib/league-time-handoff-server.ts`). Suspended and pending members are never told.
- **Someone can always answer:** an owner never meets a wall and the last owner can't leave, so the list is never empty
  once the asker is taken out. Test it anyway (a club whose only member manager is the asker still reaches the owner).
- **Ask for time is the model, not a thing to change:** `components/admin/kit/club/league/time/AskForTime.tsx`, the route
  `app/api/admin/house-league/seasons/[seasonId]/time-ask/route.ts`, `lib/league-time-handoff.ts` (:95-122, its words and
  7-day rule) and its Overview card (`ClubHubKit.tsx`, `lib/club-brief.ts`). Reuse its shape; leave its behaviour alone.
- **Notices that clear when the thing is handled already exist** (the bell's Needs attention group,
  `components/notifications/NotificationDrawer.tsx:34`, "clears when it's handled"). Use it, so a second member manager
  never opens a stale ask.
- **"Answered" is a fact the server can check:** at the moment access changes in Manage (the member route), clear any
  open ask that the new access now answers. A role change counts. Do it in the same server step as the change, not on a
  later page load.
- **The tournament frame today** opens in full for a treasurer from a link, with Add team, Set up divisions and a bare
  "Forbidden · Try again" (walked 2026-12-23). There is no tournaments layout: each page gates its own writes on
  `create_tournaments` and friends. The tournament controls are listed in `ManageMemberDialog.tsx` (`TOURNAMENT_CONTROLS`).
  "Holds none of them" is the wall's test; anyone with any one keeps today's frame.
- **The refund footer** is `lib/house-league-money-words.ts:144` ("Fees are marked received, refunded and corrected on
  Registrations."). Who refunds: `lib/online-payment-access.ts` (house league: the desk, `takeFees`; :33-47 for the others).
  The payment window already says who refunds: reuse its words.
- **The owed figure:** `lib/club-band-view.ts:56-100` (`owedToTheClub()`, the teams' Owed plus house league's Still owing
  over live seasons; `leagueOwing` gives per-season totals). The treasurer's tile is plain text at
  `app/[orgSlug]/admin/accounting/page.tsx:305-316`; the owner's links at `components/admin/kit/club/ClubBand.tsx:88-109`.
  The new page reads the same numbers, so the band, the tile and the rows agree to the cent. A treasurer can't open House
  league's season list, so each season row opens what the treasurer already reads (the season's Money page) and never a
  page they lack.
- **Registration opening emails no family and puts the season on the site by itself** (`isPublicLeagueSeason` = not a
  draft; there is no Website switch on a season). The season's own email reaches only families with an active
  registration, so the email row is the **every-family** email, whose senders are the owner, the Admins and the website
  volunteer. Poster and picture is one window (`components/shared/ShareKitWindow.tsx`), shown on the season Overview
  (`app/[orgSlug]/admin/house-league/seasons/[seasonId]/page.tsx:134-155`) to whoever can run the season (route gate
  `'run'`: owner, Admin, league admin).
- **The rep booking line** a level head reads: `lib/club-time-words.ts:114-169` ("The club hasn't given {team} {place} at
  this time. You can still add the game."), shown in the practice form (`components/coaches/ScheduleEventForm.tsx`, and the
  club-side form if it differs: check). The Fields and permits switch is barred for a member limited to some teams
  (`lib/member-access.ts:129-143`), which is why the ask exists.

## Read first (delegate broad reading to a helper; open the lines a conclusion turns on yourself)

The drawing's Summary (with "What the census found") and the tabs your session builds; the files in the findings above;
`lib/roles.ts` (`hasCapability`, `ROLE_DEFAULTS`); `lib/member-access.ts`; `app/api/admin/members/[memberId]/route.ts`;
`ManageMemberDialog.tsx`; the notify helper Ask for time calls; `docs/agents/design/NAV_STANDARD.md`; the design decisions
log entries for Club Tier 13d (hand-offs, Ask for time), Team Structure (rulings aa and af) and the 12-19 member-access
ruling.

**Logins (dev):** org `uat-rep-club`, all `@uat-rep-club.local`, password `UATPassword2026!`: `uat-club-owner` (Morgan
Ellis), `uat-club-owner2`, `uat-club-admin`, `uat-club-treasurer`, `uat-club-league-admin`, `uat-club-registrar`,
`uat-club-head-senior` (the level head), `uat-club-head-rep`, `uat-club-fields`, `uat-club-website`, `uat-club-membership`.
Re-run `scripts/seed-club-seats-stage3.mjs` first (dev only, idempotent). **What the fixtures lack, and 4A adds** (a
`scripts/seed-club-seats-stage4.mjs` beside it; standard password; Terms accepted): an **Admin with Families switched off**
(the wall's main case), a **house league season with registration open and no field time given** (for Ask for time and the
tell-families card), and a tournament the treasurer can reach by link. Kestrel Bay (`kestrel-bay`,
`president@kestrel-bay.example.test`) is the club with no levels and no house league season to show nothing new appears.

## Session 4A — the words, the ask on a page wall, the closed walls, the tournament wall (drawing tabs: Ask for access, What the owner sees, Closed on purpose)

1. **The words, first** (ruling 12): `/marketing` writes every placeholder in the drawing in one pass, for all three
   sessions: Ask for access, Asking…, "Asked Dec 23." and the after-sentence, Ask again, the failure line, the reworded
   second sentence, the closed-on-purpose sentences, Ask for this time, the refund footer, Owed to the club and its
   columns, Tell families it's open with its rows and foot, the website volunteer's card, the Overview card "Asks for
   access", both notices, Leave it. Record them in the plan's §11 so 4B and 4C read them from there. "Seat" is never shown.
2. **The table** (start condition 6), its dictionary entry and the snapshots.
3. **The ask route:** the signed-in member asks for one page; the server checks they lack it, that it can be switched on
   for them (not role-decided, not the owner's, not barred for a limited member), and the 7-day rule; writes the row; sends
   one notice to each person the helper names, minus the asker; answers the states the button needs. Never names a family
   or a record. A repeat within 7 days answers "Asked {date}." and sends nothing.
4. **The button on the wall** (`NotYoursScreen`): only on walls ruling 3 allows; its four states; on a phone the shipped
   wrapping row. The wall's second sentence becomes the 12-19 wording. The staff wall's missing word is restored.
5. **The Overview card and the notice** for the owners and member managers: one card listing open asks (who, which page,
   when); each opens The board with that person's Manage window open and the page marked (a query on The board's link is
   enough; the window marks the row as the drawing shows, "Every other row as today"). **Leave it** clears the ask for
   everyone, quietly.
6. **Answered on the server:** the member route clears any open ask the new access answers (switch or role), clears every
   copy of the notice, and sends the asker one notice. No Audit log line for the ask.
7. **The closed walls** (rulings 5 and 6): Accounting, Members, Families and Sponsorships for a member limited to some
   teams read the closed-on-purpose wording with who can help, no button; Schedules names the Fields and permits holders.
8. **The tournament wall** (ruling 13): every tournament page, for a member holding none of the tournament controls,
   renders the page wall with the ask (the ask marks the Tournaments fold in Manage), the tournament sidebar collapsed to
   the way back, on the server before anything with a write control renders. Its routes already refuse; confirm each.
9. **Tests in the same change:** the ask route (refuses a page the asker holds, a role-decided page, an owner's page, a
   page barred for a limited member; the 7-day rule; never notifies the asker; tells owners and member managers only), the
   answer clearing (switch and role), Leave it, the tournament wall (a treasurer gets the wall on every tournament page; a
   member with one control keeps the frame), the wall words per kind.
10. **Checks:** `npm run verify:changed`, `npm run typecheck`, `npm run check:layout -- --changed` on the wall, The board
    with Manage open and the Overview at desktop, phone and 1366 × 768, `/review` with the security pass, `/legal` re-read
    of the as-built ask and notices. A 4A walk (20 to 50 boxes, one action each, exact logins, a Copy-summary button) handed
    to the owner and opened.

**4A done means:** an Admin who meets Families presses Ask for access and the owner and every member manager see one card
and one notice; giving the access clears it for everyone and tells the Admin; Leave it clears it quietly; a level head
meets no button that can never be answered; a treasurer who opens a tournament from a link meets the wall, not a frame
that says Forbidden.

## Session 4B — who refunds, the one who-owes list, Ask for this time (drawing tabs: Who refunds, Who owes the club, Closed on purpose › practice line)

1. **The refund line** (ruling 7): a season's Money page, for a viewer who can't open Registrations, shows the fixed
   sentence (the owner by name, then the roles); for one who can, today's footer stays.
2. **Accounting › Owed to the club** (ruling 8): a new Accounting page, the band (three tiles and the total as a sentence,
   as drawn), a row per team and a row per live house league season, each opening where the detail lives and never a page
   the viewer lacks; on a phone figures are rows. Gated on the server exactly as the tile is. Its place in Accounting's tab
   row and sidebar is the drawing's; `NAV_STANDARD.md` and the design decisions log record it.
3. **The tile** (ruling 9): the treasurer's and the owner's "Owed to the club" both open the new page.
4. **Ask for this time** (ruling 14): on the booking line a level head reads, the button and its states; the route checks
   the member is limited to some teams and holds the team, applies the 7-day rule per team, and tells the owners and the
   Fields and permits holders; the Overview card shows it beside house league's asks (one card or two: follow the drawing).
   The practice still saves. Answered when time is given to that team (or Leave it), as 4A.
5. **Tests:** the refund line per viewer; the list's totals equal the band's to the cent (teams and seasons); the list
   refuses whoever the tile refuses; a treasurer's season row opens the season's Money page; the time ask (limited member
   only, own team only, 7 days, who is told).
6. **Checks** as 4A; `/billing` reads the diff (no gate moves); `/accounting` is not needed (no FieldLogicHQ money). A 4B
   walk handed to the owner and opened.

**4B done means:** a treasurer stuck on a season's Money page reads who refunds; "Owed to the club" opens one list for both
the treasurer and the owner, agreeing to the cent; a level head without field time asks for it from the booking line.

## Session 4C — tell families it's open, help, the Stage 4 close (drawing tabs: Tell families it's open, A club without house league)

1. **The card** (ruling 10): on a house league season's Overview while registration is open, three rows: the site (done,
   with View season page); the every-family email (a button for whoever can send it, opening the existing every-family
   window and composing nothing; otherwise who can; ticked when any every-family email went out after registration opened,
   saying only that); the poster and picture (the button for whoever can run the season; otherwise who can; never ticks).
   Not shown on a draft or a closed season. Phone: buttons wrap under the text.
2. **The website volunteer's card:** a short card on their Overview while any season's registration is open, with the
   every-family email and who makes the poster.
3. **A club with no house league** sees nothing new (Kestrel Bay).
4. **Help, via `/docs`:** the wall and Ask for access, answering an ask (members article), the closed walls for a level
   head, who refunds (house league money), Owed to the club (accounting), Ask for this time (schedules / practice),
   Tell families it's open (house league), with `keywords` / `searchText`. One spelling rule: grep each new word's variants
   first.
5. **Stage 4 close:** `/marketing` confirms the ruled words everywhere and no "seat"; the plan's §6 Stage 4 checklist ticked
   with commits; the board line moved to Stage 5 (words and look) with its drawing next; the design decisions log entry
   (the ask on a wall, closed-on-purpose walls, the who-owes door); a combined Stage 4 walk (20 to 50 boxes, one action
   each, exact logins, a Copy-summary button) handed to the owner and opened.
6. **Checks** as 4A; `/review` with the security pass on the whole stage's diff; `/legal` re-reads the card's email row.

**4C done means:** whoever opens house league registration sees, in one card, what is done and what is left, and who can do
each; the website volunteer learns it from their own Overview; the help tells the truth for every piece of Stage 4.

## Progress (tick as you go)

- [x] 4A built, committed; 4A walk passed — built 2026-12-23 (migrations 675, 676 on dev); walk passed 36 of 36, 0 issues, 2026-12-25 (ledger §725)
- [x] 4B built, committed; 4B walk passed — built 2026-12-25, committed `89cad821a` (migration 681 on dev); walk passed 37 of 37, 0 issues, all four calls kept as built, 2026-12-30 (ledger §730). ⚖ Ruling 14 re-ruled by the owner 2026-12-25: the ask is the team's coaches' too, on both booking lines (plan §6)
- [x] 4C built 2026-12-30, committed `9661f6d84` (migration 682 on dev; it goes to production before the code); combined Stage 4 walk passed 38 of 38, 0 issues, all four calls kept as built, 2026-12-30 (ledger §739). Stage 4 closed on the board. (Kestrel Bay does have a house league season; the club with none is `uat-rep-only`, UAT Lakeshore Lynx.)
