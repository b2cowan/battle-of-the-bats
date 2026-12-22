# Club seats Stage 3 — Seats (legal check BEFORE the drawing)
**Last verified:** 2026-12-21
**Re-verify by:** the Stage 3 drawing's rulings (re-read this against what is ruled), then the build (as-built recheck); or any
change to the published Privacy Policy, Data Terms or Terms
**Depends on facts:** `LEGAL_FACTS.md` § FieldLogicHQ's two privacy roles (service provider for club records); § Consent and
email mechanics; the published documents `lib/legal-documents/{privacy,data-terms,terms}/2026-12-21.md`

## Question(s) this answers
Stage 3 of `docs/projects/active/CLUB_SEATS_AND_NAVIGATION_PLAN.md` (§6; asks A1, A2, H1, §4) changes who inside a club can
reach people's information: invite by seat, a head of a level opening their own coaches' People documents, a website and
announcements volunteer emailing every family, Admins/member managers setting access, an owner stepping down. Does any of it
conflict with what we publish, with CASL, or with how we hold children's information? What must the drawing carry?

## Finding
**No gate and no policy version needed for the stage as such.** All three published documents defer the in-club question to
the club: Terms 2026-12-21:33-35 ("owner and administrators can invite … and decide what they can see and do. The
organization is responsible for the people it invites"), :45-46; Data Terms :17, :27-28, :97 ("limited to the people you
authorize"); Privacy :33, :373 ("The club controls which of its people can see which records"), :666. A seat is the club
authorizing someone; our role (service provider for club records) does not change. `IN_CLUB_VISIBILITY_PROMISES.md`
:62-64 holds: in-club boundaries are product features, not privacy commitments. The exposure is the usual one: **a specific
sentence we publish that a build makes false.** Those sentences, and the conditions that keep them true, are below.

### 1. Head of a level opens their own coaches' documents (reverses the 2026-12-09 bar)
- Published words allow it: a saved file "can be opened only by the people the club gives access to saved files" (Privacy
  :124-127; Data Terms :101-103). The 2026-12-09 bar exists only as a ruling and a met condition
  (`BOARD_READY_STAGE3_PEOPLE_DOCUMENTS_REVIEW.md` :148), not as a published promise. Lifting it is the owner's call.
- **MUST (keeps the published sentences true):** every file open by a level head is still recorded first, no record no link
  (today's audit-first open holds: `lib/club-people-documents-server.ts:351-352`).
- **MUST (product honesty):** it is the club giving it. The invite's "opens" line names the documents when the seat carries
  them, and the files switch stays visible and removable in Manage. Pre-ticked in the seat is fine if the line says so.
- **MUST (scope, server side):** "their own level's coaches" is decided on the server for every door, not only the file
  open: the People list itself (today barred outright for a limited member: `lib/member-access.ts:126-137`, so lifting it
  opens the list too), the export (today needs People only, not files: `documents/export/route.ts:16-20`), reminders, the
  "needs a new one" group and the assignment warning. Lifting the bar for files while the list or export reads the whole
  register is the leak.
- **Drawing asks:** who counts as "their level's coaches" (a person on staff of a team in the level; a person who also sits
  on the board or coaches in a second level); list only vs files too (the plan already offers both); whether a level head
  may delete a file or a person (the open owner call from 2026-12-09, review :153, :166).

### 2. The website and announcements seat emails every family
- Today only owner or admin may press Send to all families (`lib/club-communications-place.ts:55-63`;
  `CLUB_COMMUNICATIONS_STAGE1.md` :229 refuses staff and volunteers). Widening who presses Send changes no CASL position: the
  email goes as the club, in the family envelope, with the family's unsubscribe, the opt-out suppression and "Sent by {club}"
  (`lib/family-email.ts:151-168`; topic :170 "none of those depend on who pressed it").
- **MUST:** the same send path. No new door. The shared 3-in-24-hours allowance and the suppression apply unchanged.
- **MUST (A1 "No seat opens family records"):** the sent record and "who it reached" show this seat counts, not family
  names: the registrar rule (topic :244 gives an admin without the Families book surnames; this seat is not an admin). Lists
  built from Families ("Families from a list") stay refused (topic :230).
- **MUST (Privacy :241-243):** the seat reads only the family emails, never a board email (the published sentence limits
  board email to sender, recipients, owner and admins). The "who can read this" line under the send window gains this reader.
- **SHOULD:** if the email's Reply-To is the sender's own address, the window says so before Send (topic :16): a volunteer's
  personal address would go to every family.
- **Photo answers:** the published words already name "the people you allow to manage your news and photos" as readers of the
  families' photo answers (Data Terms :218-220; Privacy :328). If this seat carries news and photos, it reads every team's
  answers: allowed by the words, but it is a family record, so the invite's "opens" line must say it, against A1's "No seat
  opens family records". Drawing ask.
- A volunteer's free text can still make the email a club's commercial message (a fundraiser, a sponsor): the club's
  message, unsubscribe already present; the existing line in the window covers it.

### 3. Who sets access (A2), as ruled since
- **Plan drift, not a legal point:** the plan's A2 text ("never beyond what they can open themselves … the president still
  sets Admins and the money seats") was overtaken by the owner's 2026-12-19 ruling (ledger §697): whoever manages members
  gives ANY access in Manage, even access they lack, below the owner, never their own row or an owner's; risk accepted that a
  member manager can make a second account of their own a full admin. The code matches 12-19: any `manage_members` holder may
  make someone an Admin, with a fresh code (`app/api/admin/members/[memberId]/route.ts:323`, :436-443). The drawing must put
  12-19 beside A2, not the 12-18 words. Terms :33-35 fits either.
- **SHOULD (Privacy §3 :43-44 "records of changes … a member's role"; :631 "who invited or removed a member"):** role and
  access changes are written to the audit log best-effort, after the change (`route.ts` ~:742-755), unlike People file
  opens. With more people granting access, a lost line makes the published sentence false for that change. Write it first,
  or alarm on failure.
- **MUST (Privacy :285 "owners and admins (no other role)" see two-step status):** no seat, and no member manager below
  admin, sees whether two-step is on. Check in the build which screens a non-admin `manage_members` holder sees (not checked
  here).
- `AUDIT_LOG_SCOPE_WORDING.md`'s trigger fires: the screen gains kinds (the seat at invite, a level, a step-down). The note
  keeps "isn't listed here".

### 4. A president steps down (H1)
- Consistent with Terms :227-228 and Privacy :608 (the only owner hands over first). The zero-owner guard exists today on
  demote and remove (`route.ts` :373-378; DELETE :192-197).
- **SHOULD (security, not law):** "the same code check" is empty for an owner with no two-step: the fresh-code check passes
  without a code when no factor is set (`lib/two-step-fresh.ts:27-30`). For handing a club on (the co-owner step), a hijacked
  session needs no code today. Owner question: ask an emailed code when the owner has no two-step.
- **SHOULD:** tell the remaining owners when an owner steps down, as the co-owner step does today.
- **Owner question → `/billing`:** whose card and email the plan bills after the paying owner steps down. If the departing
  president's own card stays on the subscription, they keep paying for a club they no longer run (a consumer complaint, and
  Terms :36-37 says owners control billing). Not checked in the code here.

### 5. Invitations by seat (CASL)
- Still not commercial electronic messages: no plan, price, promo or sign-up link (`lib/email.ts:1770-1831`;
  `CASL_MEMBER_INVITE_EMAILS.md` :35-37). A seat is a role; the "people with no role" trigger does not fire.
- **MUST (topic :48):** the "opens / does not open" lines are true at send time, including a house-league seat invited
  before any season exists and a level seat (names the level).

### 6. Children's information
- No seat opens the Families book (limited members are refused it in code: `lib/member-access.ts:126-137`). Two exceptions to
  rule on at the drawing: photo answers (above) and **"Head of rep teams … its families"** (plan §6): if "its families" means
  the Families book, it contradicts A1. Tryout lists are children's records; the earlier owner question (drop the consent IP
  from the club-side tryout list, `TEAM_STRUCTURE_STAGE2_LEVEL_LEADS_REVIEW.md`) still stands if this seat opens tryouts.

## What the product does today
Checked on `dev` 2026-12-21 (code census by a helper; the role-change, fresh-code and zero-owner lines opened and read):
roles and defaults `lib/roles.ts:65-134`; Families is grant-only; People + `people_files` two layers; Permits, Schedules and
Public site writes are owner/admin by role, no switch; family send owner/admin; any `manage_members` holder changes roles
and access below the owner; co-owner exists, no step-down door (the server would accept an owner changing their own role
while another owner exists, `route.ts` :400); audit log read by the owner only (`app/api/admin/members/audit/route.ts:125`).

## Recommendation
Go to the drawing. Carry onto it: the MUSTs above as build rules; 12-19 beside A2; asks on the level-head scope and delete,
the website seat's photo answers, "its families", the emailed code for owners without two-step, and the payer on step-down
(`/billing`). No policy version for Stage 3 if the MUSTs hold; re-check the as-built screens' words against Privacy :241-243
and :285.

## Sources
- Published documents, read 2026-12-21: `lib/legal-documents/terms/2026-12-21.md`, `data-terms/2026-12-21.md`,
  `privacy/2026-12-21.md`.
- CASL (S.C. 2010, c. 23) s. 1(2), s. 6 — as recorded in `CASL_MEMBER_INVITE_EMAILS.md` and `CASL_COACH_GROUP_EMAIL.md`
  (not re-researched; those topics are within their window).

## Lawyer's eye needed?
No. Nothing here turns on a disputed reading of the law; the risks are product promises, which the conditions keep true.
