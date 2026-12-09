# Team Structure — build prompt, Stage 2a: people who run a level

**Rulings:** Stage 0's asks j to n (2026-12-03) and AD-2 set what a level lead is. Stage 2's gate ran on 2026-12-04; the
owner ruled its eight asks (x, y, z, aa, ab, ac, ad, af) **A** the same day by pasting the drawing's answers, and asked to
"get me the build prompt". **That is the go for this build, Stage 2a.** Stage 2b (email a level) has no go yet: its
prompt is written after 2a, and `/legal` re-reads it.
**Plan of record:** [TEAM_STRUCTURE_PLAN.md](TEAM_STRUCTURE_PLAN.md). Read §3, §7 (Stage 0's j to n and the Stage 2 gate
rulings, written out), §8 (AD-2), §6 Stage 2 and §9 (the Stage 2 gate findings) before anything else.
**PM brief:** [TEAM_STRUCTURE_PM_BRIEF.md](TEAM_STRUCTURE_PM_BRIEF.md).
**Drawing (binding as far as it goes):** https://claude.ai/artifact/AE3jjHuf7HcgGLzouB7MAk. Read the SOURCE,
`.probe/team-structure-s2/body.html` (built by `node .probe/team-structure-s2/build.cjs` into
`TEAM_STRUCTURE_STAGE2_GATE_DRAWINGS.html` beside this file, ~800 KB with captures inlined; do not read that whole).
Tabs: 2 the rights table (the spec for every refusal), 3 what a lead sees, 4 Manage member, 6 leaks, carried items and
edges, 7 `/legal`. Tab 5 (email a level) is 2b. **/legal's review:**
[TEAM_STRUCTURE_STAGE2_LEVEL_LEADS_REVIEW.md](../../agents/legal/TEAM_STRUCTURE_STAGE2_LEVEL_LEADS_REVIEW.md).

## What every session here keeps to

- **Settled rulings are not re-asked.** A ruling the code makes impossible is an owner question: stop and say what you
  found, with a recommendation.
- **Argue from the code.** Every citation here was opened on 2026-12-04 unless marked; open each one you build on first.
  If the code disagrees with this prompt, say so before building.
- **The server is the guard.** Every refusal in tab 2 is made by the route. A hidden button is a courtesy, never a guard.
- **One spelling:** "level", "age group", "label". "Level lead" is OUR word for the plan only; the product says "You run
  Select" and the club names the role in Title ("VP of Select"). `npm run check:spelling`.
- **Every new sentence goes through `/marketing`.** The drawing's words are placeholders.
- **One shared working copy.** Stage explicit paths; for a file with other sessions' lines, commit from the index. Ask
  the owner before any commit.
- **Schema = dictionary, same unit of work.** Migration on dev only; `DATA_DICTIONARY.md` (including
  `org_member_rep_group_scopes` gotcha 2, which must now say a limit can carry the right to change) and
  `npm run refresh:snapshots`. Production gets the migration with the promote.
- **No production rows.** Counts and schema only.
- **Records in the same commit as the work:** the board line (`team-structure`, replace its text), the plan's Stage 2
  section, the help articles, the walk's QA ledger entry.
- **Re-read this file before you publish or hand off.**

---

## Session B — Stage 2a build

### What the person sees and does differently (for the owner; update it if the build changes anything)

**An owner or admin** opens Manage member for a Staff member and, with Rep teams on, sees the levels without opening a
fold: "Every level" or "Only these levels" (ticks, each with its team count), and for a limited person, **Run the teams**
or **Look only**. Accounting and Members join Families and Sponsorships as "can't be given to a member limited to some
teams", with the reason. An admin's or treasurer's Rep teams row has no level picker at all. The Members row says "Runs
Select" (or "Sees Select").

**Someone who runs a level** (Milton's VP of Select) signs in and lands on **Rep teams**: one quiet line ("You run Select…"),
"10 teams in Select", Select's teams with the club's Outstanding figure, no level pill, no Add team, no Shared library or
Bring in a coach's team. On a Select team they change the details (not archive), start the next season, close and
reopen, invite and remove coaches and approve assistants, run tryouts and documents, and read the club's one money figure
("With the club"). A Rep team opened from a link shows the "isn't one of your pages" card naming Rep. The Calendar and
the Overview hold Select only. They never move money, never open Families, Sponsorships, Accounting, Members or the Audit
log, never change levels, age groups or labels, and never reset a coach's two-step sign-in.

**Someone who only looks** keeps today's read-only access, gains the orientation line ("You see Select's teams…"), and
stops seeing other levels on the Calendar.

**The owner** finds every club-side team change in Members › Audit log, by whoever made it.

### The rulings this build carries (owner, 2026-12-04, plan §7)

- **j, AD-2:** a lead = a member limited to some levels who **runs** them; no new role. In practice Staff (owner, admin
  and treasurer are never limited: `GROUP_UNSCOPED_ROLES`, `lib/member-access.ts:31`; coaches never reach the club side).
- **m:** set on the person in Manage member: which levels, and Run or Look only (Stage 0 tab 6, drawn again on tab 4).
- **y = A:** a coach's two-step reset and the assistant-approval switch stay owner and admin.
- **z = A:** every club-side team change is audited, by anyone (details, seasons, coaches, tryouts, documents).
- **aa = A:** Accounting and Members are never given to anyone limited to some levels; refused on the server.
- **ab = A:** another level's team → the shipped "isn't one of your pages" card naming the team's level.
- **ac = A:** the consent IP comes out of the club's tryout list payload for everyone.
- **ad = A:** field time and permits are read-only for a lead (as today).
- **x = A:** email is Stage 2b; nothing in Communications changes here.

### What to build

1. **Run or Look only, stored on the person** (migration; `/db` first). Today `org_member_rep_group_scopes` rows mean
   "limited, reads only". Add one per-member fact "runs the levels I'm limited to" (the choice covers every level
   ticked, drawing tab 4 note 2). **Existing rows default to Look only**, so no one silently gains the right to change
   (production has 0 limit rows today; dev has Dana, below). Carry it into the auth context beside `repGroupIds`
   (`lib/api-auth.ts:375-390`), fail closed like the limit read (:384-386). Name it for what it means
   (e.g. `runsRepGroups`); a role list never decides it.
2. **One shared rule: "may change this team".** The owner, an admin, or a member who runs the team's level. Replace
   `lib/club-team-route.ts:39`'s role test in `resolveClubTeam` with it (12 per-team calls get it at once). Give the 9
   inline per-team copies the same rule through the shared helper (5 take the team from the URL; 4 find it from a body or
   record and need a variant): `program-years/[yearId]/route.ts:111`, `…/tryouts/route.ts:69`, `…/tryouts/[regId]/route.ts:73`,
   `players/[playerId]/documents/route.ts:72`, `…/documents/[docId]/route.ts:75`, `assistant-coaches/route.ts:79`,
   `document-templates/route.ts:43`, `document-templates/[templateId]/route.ts:72, :121`. The screen and server
   `canWrite` flags read the same rule (`coaches/route.ts:92`, `assistant-coaches/route.ts:69`, and the screen flags in
   `app/[orgSlug]/admin/rep-teams/**`: `teams/[teamId]/page.tsx:118`, `teams/[teamId]/tryouts/page.tsx:96`,
   `documents/page.tsx:38`, `assistant-coaches/page.tsx:84/101`). A treasurer still never writes (Club Tier Stage 2, Ask 1).
3. **What stays owner or admin, explicitly** (each keeps its own check; add a test that a lead is refused): add a team
   (`teams/route.ts:120`), archive and bring back (**split out of the details PATCH**, `teams/[teamId]/route.ts:164-169`,
   and out of the screen at `teams/[teamId]/page.tsx:475, :792`), bring in a coach's team (`org/team-links/route.ts:35`),
   levels, age groups and labels (`resolveClubRepTeams`, `club-team-route.ts:59`; `groups/route.ts:37, :65`;
   `groups/[groupId]/route.ts:19`), the shared library (7 `shared-*` routes), `org/coach-settings/route.ts:54`, the dues
   reminder wave (`dues/send-automated-reminders/route.ts:43`), a coach's two-step reset
   (`coaches/[membershipId]/two-step/route.ts:29`, `lib/two-step-club-reset.ts:59`; ruling y), and **club-wide document
   templates** (`document-templates/[templateId]/route.ts:17-20` lets a limited member reach a template with no team: a
   lead reads those, never changes them).
4. **Manage member** (`components/admin/kit/club/ManageMemberDialog.tsx`, `app/api/admin/members/[memberId]/route.ts`),
   drawn on tab 4. The Rep teams fold opens with the row when Rep teams is on; Every level / Only these levels; Run the
   teams / Look only. **Hide the fold for owner, admin and treasurer** (`:160`, `:528`) and **refuse on the server** a
   limit sent for those roles (`:302`, `:535-573`), and a role change into one of them clears the person's limit and
   Run (gate finding). **Refuse Accounting and Members to a limited member** exactly as Families and Sponsorships are
   refused (`:501-522`: both directions, granting it to a limited member and limiting a member who holds it), with the
   amber row reason on the screen. Saving a limit on someone who holds either says what turns off. Audited as today
   (`rep_group_scope_changed`), with the Run choice in the detail. The Members row shows "Runs Select" / "Sees Select"
   on its own line (no dotted cell).
5. **A lead's screens** (tab 3).
   - **Landing:** someone who runs a level lands on Rep teams (today Dana lands on the Overview). Find the landing
     rule for staff before changing it.
   - **The orientation line (journey J10)** at the top of Rep teams and the Overview, for anyone limited to some levels
     (run and look-only versions, drawing note 1), in the club's level names.
   - **Rep teams:** the count says "10 teams in Select · 2027 season" (no plan count); the level pill and its options are
     absent with one level and list only their levels with two; Shared library and Bring in a coach's team tabs are
     absent; no Add team; the Outstanding column for someone who runs a level (`rep-teams/page.tsx:96` gates it on
     Accounting today, while `canOpenRepMoney`, `lib/member-access.ts:58`, already lets the server answer).
   - **The team page:** the With the club figure for someone who runs the level (`teams/[teamId]/route.ts:38` gates it
     on Accounting), never a link to the team's account page; the write doors of rule 2; the footer "Only the club's
     owner and admins change a team's details" goes for a lead; Archive absent. **"What the club sees"** leaves out, for
     anyone who can't move money, "Allocations and payment-request decisions", the cash-on-hand and payees lines and
     "What each family owes and has paid (on Families)" (drawing note 5). Find its words before changing them.
   - **Another level's team (ruling ab):** the shipped "isn't one of your pages" card naming the team and its level,
     with "Back to Select's teams". The routes keep refusing (today 403, `club-team-route.ts:99-100`; the screen
     shows 403 and 404 alike, in `components/admin/kit/club/TeamFrame.tsx` per the leak sweep: line not confirmed, find it); the page needs the level's name, so the refusal carries it for a
     same-club team only. Another club's team stays a plain not found.
   - **Every team picker a lead opens** lists only their levels' teams (inviting a coach, a template's teams).
6. **Leaks (tab 6), for every limited member, run or look:** the Calendar (`lib/club-calendar.ts:158-166`,
   `app/api/admin/club-calendar/route.ts:31-42`) holds only their levels' teams, events and tryouts, and its Program,
   Team filters and Export follow; the attention summary's tryout count (`attention-summary/route.ts:58-79`) counts only
   their levels; the levels and labels GETs (`groups/route.ts:21-28`, `labels/route.ts:15`) return only their levels
   (labels are club-wide words; return them, they name no team). Check `lib/notify.ts:162-168` (sends to every member
   when no user ids are given) and list in the build notes which notices reach a lead: their level only (a coach
   accepts, an assistant waits, a tryout sign-up arrives, a document is signed).
7. **The Audit log (ruling z).** Every club-side team change writes `writeOrgAudit` with who, what and which team:
   details (and archive), seasons (start first, start next, close, reopen), coaches (invite, remove, resend, cancel,
   approve or decline an assistant), tryouts (add, status, notes, tryout contact), documents (player document add and
   remove, team template add, change, remove). Today none does (route census 2026-12-04; only levels, age groups and
   labels are audited). Add them to `AUDIT_LOG_ACTIONS` (`lib/member-audit.ts`) with sentences, the way Stage 1 listed
   its twelve, so they show in Members › Audit log (owner only, `members/audit/route.ts:82`).
8. **The consent IP (ruling ac).** Drop `consentIp` from the club's tryout list payload
   (`program-years/[yearId]/tryouts/route.ts:45-59`; `RepTryoutRegistration`, `lib/types.ts:1380`) for everyone. Keep
   it stored. Check no other club-side screen or export shows it.
9. **Edges (tab 6, from `/ux`):** deleting a level someone runs warns with their name (levels are deletable only when
   empty); someone whose levels are all gone sees "You don't run a level right now…"; a level with no teams shows an
   empty list with no Add team; a refused save mid-visit says "Your access changed" and reloads, keeping typed text.
10. **The silent count request** (carried; tournament limits, not levels): `components/admin/kit/club/ClubBriefProvider.tsx:113` asks for
    the "outside the permit" count for any owner or admin, and `app/api/admin/org/permits/route.ts:138` refuses an admin limited by tournament
    ticks; gate the request on `opensEveryTournament` (`org-context.tsx`) so it stops firing and failing.

### Tests and checks

Unit and guard tests: the "may change this team" rule (owner, admin, runs-level member on own team → yes; runs-level
member on another level's team, look-only member, unlimited Staff with Rep Teams, treasurer → no); every route in §3 refuses
a lead; archive refused through the details save; a limit refused for owner/admin/treasurer; Accounting and Members
refused both directions; the Calendar, attention summary and levels GET scoped; the consent IP absent from the tryout
list; each new audit action listed. Update the guards that pin the write rule (`tests/unit/club-stage2-server-guard.test.ts`,
`club-stage2-screens-guard`, and any that assert "owner or admin" text). `npm run verify:changed`; `npm run typecheck`;
`npm run check:spelling`.

### Not in this session

Email a level (Stage 2b, rulings k and af, `/legal` re-reads its prompt). The level grid, the Level pill and one order
everywhere (Stage 3). Public pages (Stage 4). Holding field time (ruling ad). The coach-money gaps for Accounting holders
(plan §9, not this project).

### Close

`/marketing` on every new sentence (record them in the plan's §10). `/simplify` (a new shared rule over ~21 places, a new
per-member fact), then `/review`. `/docs` for every help article whose screen changed (Members and Manage member, Rep
teams, the team page, the Calendar, the Audit log). `/legal`: confirm the audit rows make Privacy Policy §3's "who changed
a roster" true, and that nothing new is collected or shown about people (the review file says no policy version for 2a).
Restart the dev server (shared modules, auth context, migration). Write the owner's walk as a checkable artifact with exact
logins: the owner `b2cowan+owner@gmail.com` and the dev lead **Dana Whitfield, `b2cowan+selectlead@gmail.com`**, both
`UATPassword2026!`, on Milton Bats (Dana is limited to Select; set her to Run the teams in Manage member as the walk's
first step). Add its section to the QA ledger. Replace the board line, add Stage 2a's record to the plan. Hand off in the
owner's language and ask before committing. Prod: the migration goes with the promote.

### Gate record (Session A, 2026-12-04)

- **Who a lead is:** Staff + Rep Teams + a level limit. Role defaults `lib/roles.ts:55-118`; overrides `:176-188`; staff
  default holds only Tournaments (`:82-86`). Never limited: `lib/member-access.ts:31`, enforced only at sign-in
  (`lib/api-auth.ts:375-378`); the DB table has no role check. Who sets limits: owner or admin (`members/[memberId]/route.ts:302`;
  the comment at :299 says owner-only, stale).
- **Census:** 59 owner-or-admin copies: 2 shared definitions + 1 lib copy, 21 calls to the shared resolvers (12 per-team,
  9 club-wide), 23 inline route checks, 3 server `canWrite` flags, 9 screen flags. Every per-team route already checks the
  level (`clubTeamFor`, `club-team-route.ts:91-102`; inline `repGroupScopeGuard`); none of them has ever run for a writer.
  Unchecked if relaxed: add team, every level route, club-wide templates.
- **Money:** `canOpenRepMoney` (`lib/member-access.ts:58`) lets Rep Teams holders read the club ↔ team loop; every move
  needs `canMoveClubMoney` (`:78`, Accounting). As Dana on dev, `GET /api/admin/accounting/teams` answered 200 with
  Select's 10 teams only.
- **Captured as Dana on dev (2026-12-04), `.probe/team-structure-s2/lead-*.png`:** sidebar Overview, Calendar, Rep teams,
  Organization (board names only), Tournaments; Rep teams "10 teams in 2 levels · 10 of 40 on your plan", pill All
  levels / Rep / Select / No level; team page read-only with "Only the club's owner and admins change a team's details";
  a Rep team and the ungrouped Walk Juniors render the empty team page with "…isn't in Milton Bats… or belongs to a level
  you don't manage" (four 403s); the Calendar lists Rep's games and practices; Families, Sponsorships, Communications,
  Members, Accounting and Settings show "… isn't one of your pages".
- **Dev fixture:** `.probe/team-structure-s2/fixture.json` (auth user, member row, one scope row to Select). Made at the
  owner's yes; Terms accepted once by script at the owner's yes. Remove it (scope row, member row, auth user) when the
  project closes, or keep it as the walk login.

### Progress (tick as you go)

- [x] 1 Run or Look only (`/db`, migration 598, dictionary, snapshots) · [x] 2 the shared rule · [x] 3 owner/admin-only list
- [x] 4 Manage member · [x] 5 a lead's screens · [x] 6 leaks · [x] 7 audit · [x] 8 consent IP · [~] 9 edges · [x] 10 count request
- [x] tests · [x] `/marketing` · [x] `/simplify` · [x] `/review` · [x] `/docs` · [x] `/legal` · [x] walk + ledger (§624) · [x] board and plan

**Session B (2026-12-04), what differs from this prompt:** edge 9's level delete is REFUSED by name, not warned (deleting
it cascaded the person's limit rows, and no rows reads as every level), so "You don't run a level right now" can't happen
and wasn't built; "Your access changed" is the refusal's words, but the page doesn't reload itself keeping typed text. The
`/review` added an open-time bar: a limited member reads Accounting, Members, Families, Sponsorships and `manage_members` as
Off wherever a gate opens (`capabilitiesForLimited`). Details in the plan's Stage 2a record and ledger §624.
