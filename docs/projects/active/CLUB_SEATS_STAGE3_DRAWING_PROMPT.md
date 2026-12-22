# Club seats and navigation — drawing prompt, Stage 3: seats

**Where things stand (2026-12-21):** Stages 1 and 2 are built, walked and closed (Stage 2's whole-stage walk §711 passed 44
of 44 on 2026-12-21). Stage 3 is not drawn. **`/legal` ran BEFORE the drawing, as the plan requires:**
[CLUB_SEATS_STAGE3_SEATS_REVIEW.md](../../agents/legal/CLUB_SEATS_STAGE3_SEATS_REVIEW.md) (2026-12-21): no gate and no policy
version if its MUSTs hold; read it first, all of it. **Plan of record:**
[CLUB_SEATS_AND_NAVIGATION_PLAN.md](CLUB_SEATS_AND_NAVIGATION_PLAN.md): read §4 (A1, A2, H1 as ruled, and what the A1
drawing shows), §5 (the rows marked A1, A2, H1, and the People row marked "No"), §6 Stage 3, §7 (the rows "Stage 3" fixes),
§9 (the `/billing` and "seat" word questions) and §11 (the words). **PM brief:**
[CLUB_SEATS_AND_NAVIGATION_PM_BRIEF.md](CLUB_SEATS_AND_NAVIGATION_PM_BRIEF.md). **The review page** (structure drawings, not
mockups): [CLUB_SEATS_REVIEW.html](CLUB_SEATS_REVIEW.html), its access tab; the Claude Artifact "Club seats review",
https://claude.ai/artifact/QhuhCz5Haa8U3nsAAFSJqo. **Stage 2's drawing, for the frame and the look:**
https://claude.ai/artifact/3wbSDu7acqRFDgfKtSQAwi.

**This is a DRAWING session, not a build.** It ends with one drawing (computer and phone) and a list of asks for the
owner, each with a recommendation. The build prompt is written only after he rules them, and agreeing the drawing is not
a go to build (memory: feedback_agreement_is_not_a_build_go). The plan sizes Stage 3 as **large**: the invite window, the
Manage window with two new switches, the role guide, the step-down, and four new seats' sidebars.

## What every session here keeps to

- **Settled rulings are not re-asked**, except where a later ruling or the code contradicts the plan's words (the A2 row
  below): put both side by side as an ask, say which is newer, and recommend. A ruling the code makes impossible is an
  owner question: stop and say what you found. **Disagree out loud, argue from the code:** every lead below was read on
  2026-12-21; open it before you act on it.
- **A "missing" claim is checked twice.** The review's first pass called fifteen features missing and eleven were in the
  product (plan §2). Read the screen's render, its server route AND the database rule behind it before the drawing says
  something does not exist or is refused.
- **Lean flexible** (owner ruling 2026-12-07, `AGENCY_RULES.md`): a restrictive-or-flexible call is an ask, flexible
  recommended unless you state a reason (a plan gate, legal/privacy, money correctness, data integrity). Access to
  children's and families' records is a legal/privacy reason; say so where you use it.
- **Search the artifacts before making a new one** (`list_artifacts` by title; update, never twin). **Drawings are Claude
  Artifacts** (an HTML page, never the canvas), drawn from the SHIPPED components at true size, computer and phone; the
  coaches portal is the formatting benchmark; `/design` and `/ux` run on the drawing BEFORE hand-off; every new sentence
  is a placeholder for `/marketing`. Asks sit beside the drawing each one concerns (Keep, Reshape, Not yet, with a
  recommendation). Tags on a drawing are clickable and open what they stand for. Tabs need the `[hidden]` rule and a
  Playwright check. A Copy-summary button. Open the page for the owner after you make it.
- **House rules for what is drawn:** times read "8:00 a.m."; no dotted joins in a cell or a list; a record page one level
  down has a back arrow and no tab row; one lime button per window; required fields are starred, never "(optional)";
  tab rows stay one line and scroll sideways; "fiscal year" on the club side.
- **A new artifact comes with the five cleanup candidates** from `docs/agents/ops/ARTIFACT_CLEANUP_QUEUE.md` (CLAUDE.md).
- **One shared working copy.** Stage explicit paths; ask before any commit. **No production rows:** counts and schema only.
- **Records in the same unit of work:** the board line `club-seats` (replace its text, never add; next step up to 200
  characters; the file is hand-formatted, never re-stringify it) and the plan's §6 Stage 3 checklist. The design
  decisions log and `docs/agents/design/NAV_STANDARD.md` are **not** changed here: they change in the build.
- **Re-read this file before you publish or hand off.** Another session may have edited it.

## What is settled (the plan's §4 is the full text)

- **A1 = A.** "Seats, with the two new switches. As drawn." Invite by what the person will do: *Runs the club:* Admin,
  Treasurer, Staff. *Rep teams (new):* Head of rep teams, Head of a level (with a Level field). *House league:* League
  admin, League registrar. *Fields and website (new):* Fields and permits; Website and announcements. *Volunteers:*
  Official. A "Title on the board" field (today's member title, offered at invite). Two lines before sending: what the
  person opens, and what they do not. **A seat is a starting set of today's switches, not a new kind of member:** the
  Manage window keeps every switch it has. Two new switches: **fields and permits** (change permits and venues, hand out
  time) and **website and announcements** (edit the site, email every family). House league seats can be invited before a
  first season exists. **No seat opens family records.** The four new seats' sidebars in §4 are starting points for asks,
  not rulings line by line.
- **H1 = A.** An owner steps down once another owner exists, with the same code check as today's owner changes; they
  become an Admin or leave the club. **No door may leave a club with no owner.**
- **A2, as ruled on 2026-12-18:** "Admins too, for seats below their own and never beyond what they can open themselves.
  The president still sets Admins and the money seats." **⚠ Overtaken in part by the owner's ruling of 2026-12-19**
  (ledger §697; commit `199624c1d`; memory `decision_member_access_is_managers_to_give`): whoever manages members gives ANY
  access in Manage, even access they do not hold, below the owner, never on their own row or an owner's; Plan & billing and
  organization settings are never handed out; Suspend stays the owner's. He accepted that a member manager can make a
  second account of their own a full Admin. **The code matches 12-19**, and today any member manager can make someone an
  Admin, with a fresh code. Draw 12-19. Bring "the president still sets Admins and the money seats" as ask 1, with both
  rulings' words beside it (see the asks).
- **Kept** (plan §5): a member limited to some levels is never given Accounting, Members, Families or Sponsorships (Team
  Structure ruling aa); an Admin cannot demote or remove a co-owner; nobody changes their own role or access; Families stays
  off by default for every role; Plan & billing and organization settings stay the owner's alone; the club's three family
  emails in any rolling 24 hours stay shared by everyone who can send; no plan gate or price changes.

## The legal check's conditions (binding on what is drawn; the topic file has the reasons and the lines)

Draw these as the product's behaviour, not as asks:

1. A level head's file opens are still recorded before the file opens (no record, no link), and the invite and Manage
   windows say plainly when a seat opens documents; the files switch stays visible and removable.
2. "Their own level" holds on every door of People, not only the file: the list itself (today barred outright for a
   limited member, so lifting the bar opens the list too), the export, reminders, the "needs a new one" group and the
   assignment warning.
3. The website and announcements seat sends through the same family send, with the family's unsubscribe, the opt-out
   suppression and the shared allowance. It sees counts, never family names, in the sent record and "who it reached"; it
   never reads an email to the board; "Families from a list" stays refused. The "who can read this" line under the send
   window names this reader.
4. The invite's "opens / does not open" lines are true when sent, including a house league seat invited before any season
   exists, and a level seat (it names the level). The invite email stays free of any plan, price, offer or sign-up link.
5. No seat, and no member manager below Admin, sees whether a person has two-step sign-in on (the Privacy Policy says owners
   and admins, no other role). Check what a non-admin member manager's Members list shows today, and draw it right.

## What the person should see and do differently (for the owner; confirm or correct it in the drawing)

**A president** invites someone by what they will do for the club, picks a level where one is needed, gives them a title
for the board, and reads what they will and will not reach before pressing Send. **A head of rep teams, a fields volunteer
and a website volunteer** each get a sidebar that is not the whole club. **A head of a level** checks their own coaches'
paperwork in People, and no one else's. **The website volunteer** emails every family without opening the Families book.
**A member manager** (an Admin, or anyone given Manage members) sets access for people below the owner. **A president
handing over** makes another owner, then steps down to Admin or leaves, after typing a code; the other owners are told. **A
club that invites no one new** sees no change but the invite window's list.

## What the code does today (read 2026-12-21; re-verify before drawing, these are leads)

- **Roles and their switches:** `lib/roles.ts:65-134` (`ROLE_DEFAULTS`); `hasCapability` :193-205 (the owner passes every
  check; billing and organization settings are owner-only). Roles: owner, admin, staff, official, league_admin,
  league_registrar, treasurer, coach. Families (`module_families`) is in no role's defaults. People is `module_people`, its
  files `people_files` (two layers). Board roles: `lib/board-roles.ts`.
- **No switch exists yet** for the two new ones: Permits and Schedules writes are owner or admin by role
  (`lib/venue-library.ts:40-42`, `lib/club-schedule-gate.ts:21`, `lib/club-schedule-server.ts:166`); Public site writes the
  same (`lib/public-site-rules.ts:17`, `lib/public-site-access.ts:37`); the family send is owner or admin with
  Communications on (`lib/club-communications-place.ts:55-63`). The census of every door behind each new switch is the
  build's, but the drawing must say what each switch opens, door by door, so the owner rules what the build gates.
- **Limited members:** stored as level scopes (`lib/api-auth.ts:424-433`); barred places `LIMIT_BARRED_PROGRAMS` /
  `LIMIT_BARRED_CAPS` (`lib/member-access.ts:126-137`, People and its files included); owner, admin and treasurer can never
  be limited (:33).
- **People's doors:** `lib/club-people-auth.ts:14-23`, `lib/club-people-access.ts:20-30`; the file open records first
  (`lib/club-people-documents-server.ts:351-352`); the export needs People only (`app/api/admin/people/documents/export/`).
  Nothing ties a person in the register to a level today as far as the census saw: **find how "their own level's coaches"
  would be worked out** (team staff on the level's teams?) before drawing it, and draw the person who coaches in two levels
  or also sits on the board.
- **Invite:** `components/.../InviteMemberDialog.tsx`; route `app/api/admin/members/invite/route.ts` (gate `manage_members`
  :33; an Admin invite asks a fresh code :102-105; the seat limit :80-96; every invite audited). Email `orgInviteHtml`
  (`lib/email.ts:1786-1831`, CASL note :1770-1772). House league roles are offered only when the club runs a house league
  (`orgRunsHouseLeague`).
- **Manage:** `ManageMemberDialog.tsx` (role changes hidden on owner rows and your own row, :183); route
  `app/api/admin/members/[memberId]/route.ts` (gate :323; own-row and owner-row refusals :361-405; last owner :373-378; an
  Admin role asks a fresh code :440-443; owner-only powers refused :469-477; seat limit on a role change :415-433). The
  role guide: `RoleGuide.tsx`.
- **Owners:** co-owner exists (`.../[memberId]/co-owner/route.ts`, rule `lib/co-owner.ts`; every other owner emailed). **No
  step-down door**: the dialog hides it, though the server would accept an owner changing their own role while another
  owner exists (`route.ts` :400). The fresh-code check passes with no code for an owner who has no two-step
  (`lib/two-step-fresh.ts:27-30`).
- **Audit log:** role, access, level, invite, removal and suspension lines exist (labels
  `app/api/admin/members/audit/route.ts:23-62`); read by the owner only (:125). Role and access lines are written after the
  change, best-effort (legal SHOULD: write first).
- **Seats counted:** pending invites hold a seat for 30 days; coaches (and volunteers on some plans) do not count
  (`lib/roles.ts:162-185`). Plan numbers live only in `docs/agents/strategy/PLAN_PRICING_FACTS.md`; never restate one.
- **Fixtures:** `president@kestrel-bay.example.test`, `uat-club-owner@uat-rep-club.local`, `uat-club-admin@uat-rep-club.local`,
  `uat-club-treasurer@uat-rep-club.local`, `uat-club-league-admin@uat-rep-club.local`,
  `uat-club-registrar@uat-rep-club.local`, and possibly a level-limited member, `uat-club-events-limited@uat-rep-club.local`
  (check what it is; say so if the fixture has no level-limited member or no second owner). Password `UATPassword2026!`.

## What to do (one session, in this order)

1. **Walk today's screens** on dev, computer and phone and at 1366 × 768: Organization's first tab (the members list),
   the invite window, the Manage window for each role, the role guide, the Audit log; People as an Admin and as a limited
   member; Communications' family send as an Admin and as a league seat; Permits & venues and Public site as an Admin.
2. **Census from code** (not from this list): every door each new switch must gate (pages, routes, sidebar links, the
   phone's More sheet); what "their own level's coaches" can be computed from; what a non-admin member manager sees in the
   members list (two-step status above all); who pays the plan, by whose card and email, and what happens to that when the
   paying owner stops being an owner (for ask 7).
3. **Draw the end state once, as one set**, computer and phone:
   - the invite window with the list of seats open, and with Head of a level chosen (the Level field), each with the two
     "opens / does not open" lines and the Title on the board field;
   - the Manage window with the two new switches, as a president and as a member manager below the owner (what they may
     and may not grant, drawn from 12-19);
   - the role guide covering every place the sidebar now holds;
   - the four new seats' sidebars (Head of rep teams, Head of a level, Fields and permits, Website and announcements),
     desktop and the phone's More sheet;
   - People as a head of a level: their own coaches only, list and files;
   - the family send as the website seat: the window, its "who can read this" line, and the sent record with counts only;
   - the step-down: making another owner, then stepping down to Admin or leaving, with the code step, and what the last
     owner sees (refused, with the way out);
   - a house league seat invited before any season exists.
4. **`/marketing` placeholders:** the question in the invite window, every seat's name and one-line hint, the customer word
   for "seat" ("seat" already means a counted plan sign-in, §9), the two "opens / does not open" lines.
5. **`/design` and `/ux`** on the drawing before hand-off.
6. **Bring the asks**, each with a recommendation (below).
7. **`/billing`, `/dba`, one line each.** `/billing`: each seat is a starting set of switches on an existing role, so it is
   counted against the plan's member limit exactly as that role is today; confirm, and say so in the asks if not (plan §9).
   `/dba`: a new stored value? (the Level field may be today's level scope; the two switches may be new capability keys,
   no column). Say so, or what is needed. `/legal` is done; re-read its file if the drawing changes what a seat reads.

## The asks to bring (add the ones the walk finds)

1. **A2 against 12-19, first.** The plan's A2 says "the president still sets Admins and the money seats" and "never beyond
   what they can open themselves". The owner's 12-19 ruling says whoever manages members gives any access, and the product
   lets a member manager make someone an Admin today. Put both rulings' words beside the Manage window and recommend. (My
   lean, to test against the drawing: keep 12-19 for access; ask separately whether making an Admin or a Treasurer stays the
   owner's, since an Admin can do everything a member manager can and more.)
2. **The 2026-12-09 People ruling, beside the head of a level.** "People and its saved files are barred for a member limited
   to some teams" (Board Ready Stage 3 ruling 2). A1 as drawn opens a level head to their own level's coaches' documents.
   Draw three options: barred as ruled; the list only; the list and files. `/legal`'s answer: any of the three is fine under
   the published words if conditions 1 and 2 hold. And: may a level head delete a coach's file, or a person (the open call
   from 2026-12-09)?
3. **What each seat opens by default, line by line**, for every seat on the list. Includes whether Head of rep teams
   includes Schedules (the review's rows say yes) and **what "its families" means for that seat**: if it means the Families
   book, it breaks A1's "no seat opens family records"; recommend not.
4. **The website seat and the families' photo answers.** A seat that manages news and photos reads every family's answer to
   the photo question (the published words already allow "the people you allow to manage your news and photos"). It is a
   family record. Does the seat carry news and photos by default, and if so does the "opens" line say so?
5. **The code for handing a club on.** "The same code check" asks nothing of an owner with no two-step sign-in, which is most
   owners. Ask an emailed code for adding an owner and for stepping down when the owner has no two-step? Recommend yes.
6. **Telling the others.** When an owner steps down, the other owners are told, as adding a co-owner tells them today.
   Recommend yes.
7. **Who pays after the paying owner steps down** (`/billing` first). If the plan stays on the departing president's own
   card, they keep paying for a club they no longer run. Draw what the step-down says about the plan and its card.
8. **A reader-only Accounting seat for a board member** (ideas backlog, from the bank check evaluation 2026-11-08): today
   anyone who opens Accounting can also write. Is it a seat in this list? Recommend from what the switches can express
   without a new kind of member (a seat is a starting set of today's switches).
9. **The new seats' sidebars** (§4's drawing: starting points, not rulings). One ask, seat by seat.
10. **The words**, from `/marketing`: one ask.

## Hand-off (what you give the owner)

What a volunteer sees and does differently, in plain words, by seat; the drawing link; the asks with a recommendation each;
the `/billing` and `/dba` lines; the five cleanup candidates; and the build-or-not question. **Do not write the build
prompt** until he rules.

## Progress (tick as you go)

- [x] Walk of today's screens (2026-12-21; president, Admin, a league seat; the level-limited fixture stops at a Terms gate, not accepted, so its screens were not captured)
- [x] Census: every door behind each new switch; "their own level's coaches"; what a non-admin member manager sees; who pays
- [x] Drawing made, `/design` and `/ux` applied, opened for the owner, five cleanup candidates offered (https://claude.ai/artifact/BmEQwhr1QhoxHMTH51Wb4z, saved copy CLUB_SEATS_STAGE3_DRAWING.html)
- [x] `/billing` and `/dba` lines
- [x] Asks handed to the owner; plan checklist and board line updated (2026-12-21)
- [x] Owner ruled; recorded in the plan's Stage 3 checklist and §5 — all 13 asks as recommended, 2026-12-21
- [x] Build prompt written — 2026-12-21, [CLUB_SEATS_STAGE3_BUILD_PROMPT.md](CLUB_SEATS_STAGE3_BUILD_PROMPT.md)
