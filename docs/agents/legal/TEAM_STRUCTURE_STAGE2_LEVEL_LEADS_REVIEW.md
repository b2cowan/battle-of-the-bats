# Team Structure Stage 2 — level leads and the level email, against Stage 0's conditions (gate, nothing built)
**Last verified:** 2026-12-04 (the gate, nothing built) · 2026-12-04, the Stage 2a build re-checked · **2026-12-05, the Stage 2b
build (the level email) re-checked against the code (last section)**
**Re-verify by:** ~~the Stage 2a build prompt~~ (done); ~~the Stage 2b build~~ (done, last section); the first production club with a
limited member; family accounts ship; any change to Privacy §10's "Emails a club sends" paragraph.
**Depends on facts:** `LEGAL_FACTS.md` § FieldLogicHQ's two privacy roles; § Who the customers are. Production on
2026-12-04 (counts only): 0 members limited to a level, 0 active staff.

## Question(s) this answers
Stage 0 (drawing tab 6, 2026-12-03) agreed with asks j, k, l and n on five written conditions. Do they hold against the
code today, what must the build add, and does Stage 2 need a new Privacy Policy or Data Terms version?

## Finding
Inside a club, who sees what is the club's own choice (`IN_CLUB_VISIBILITY_PROMISES.md`): a level lead is the club
reading its own records, not a disclosure. The exposure is a product promise that turns out false, not a statute.

| Stage 0 condition | Today | Verdict |
|---|---|---|
| Level email goes as the club, through the family envelope | Family sends go one message per address with a per-email unsubscribe, the suppression list (all of a person's addresses) and reply-to the club's public contact, refused when there is none (`lib/family-email.ts:147, 225, 241`; `lib/families-email.ts:259`) | **Holds if 2b uses this path.** A build rule, not a new send path |
| Families = guardians of this season's rostered players only | The `teams` audience already reads roster rows without call-ups, live rows, the active season and verified co-guardians (`lib/families-read.ts:290, 712-740`; `lib/families-audience.ts:47-49`) | **Needs a build rule:** the level audience is the `teams` audience over the level's teams, nothing wider |
| The lead's audience comes from their own limit, server-side | Recipients are always resolved server-side; a limited member is refused all email today (`lib/club-communications-place.ts:44-46`; `lib/club-group-email-rules.ts:45`) | **Needs a build rule:** the level list a lead may pick is their limit, rechecked on send |
| Tryout access never opens registration answers or family files | The admin tryout list returns the whole sign-up row, including the guardian's address and phone, the family's note, the club's note and the **IP address kept with the consent** (`app/api/admin/rep-teams/teams/[teamId]/program-years/[yearId]/tryouts/route.ts:45-59`; `lib/types.ts:1380`). The head coach's board gets a shaped row: the note, and only whether an email exists (`app/api/coaches/[orgSlug]/teams/[teamId]/tryout-decisions/route.ts:98-108`). No registration-form answers or files are in it | **Holds** for answers and files. **New:** the consent IP should not travel to any screen (owner question below) |
| Every lead edit audited | **Breaks today.** No club-side change to a team (details, seasons, coaches, tryouts, documents) writes the audit log; only levels, age groups and labels do (route census 2026-12-04). The published Privacy Policy §3 says we keep records of changes "for example, who changed a roster or a schedule" (`lib/legal-documents/privacy/2026-12-02.md:44`) | **Needs a build rule** in 2a, before any lead can write |

Also found, each a Stage 2a build rule (j as ruled already requires them; no new law question):
- **The Calendar shows every level** to anyone with Rep Teams, with head coaches' names (`lib/club-calendar.ts:158-166`).
  Stage 0's table, adopted by ruling j, says nothing about another level reaches a lead.
- **A limit saved on an admin or treasurer is silently ignored** (`app/api/admin/members/[memberId]/route.ts:302, 535-573`;
  `lib/api-auth.ts:375-378`). A club believing its VP is limited when they are not is the false-promise shape; refuse it.
- **Accounting and Members can still be given to a limited member** (only Families and Sponsorships are refused, route
  :501-522). With Accounting a limited member moves money on their level and reads bank and reconciliation club-wide.
- A club-wide count of tryout sign-ups is returned to a limited member, though not drawn (attention summary :58-79).

## Recommendation
1. Make the five conditions build rules in the 2a/2b prompts, word for word.
2. Audit every club-side team change (by anyone, not only a lead): it makes Privacy Policy §3 true as written.
3. **Owner question (suggested):** drop the consent IP and the guardian's phone from the club-side tryout list
   payload for a lead (the head coach never gets them). Recommend: drop the IP for everyone (it is kept as consent proof,
   not for reading); a lead sees the guardian contact as the club's admin does today, since running tryouts needs it.
4. **Policy versions:** **2a needs none** (§5 "display it to the people the club authorizes" covers a lead; the club
   authorizes them). **2b needs none** if the level email is a family send through the existing path: §3/§10's email
   record ("which group it went to", family last names, coaches' name and role) already describes it. Re-read at the 2b
   build prompt in case its record differs.
5. Ruling n holds: nothing in Stage 2 puts a lead's name on a public page.

## Sources
- PIPEDA Schedule 1 (4.1 accountability, 4.5 limiting use, 4.7 safeguards), as read in `PRIVACY_POLICY_REQUIREMENTS_PIPEDA.md`; not re-fetched.
- CASL for club emails: `CASL_LATE_BILL_EMAIL.md` (club family sends; not re-researched).

## Lawyer's eye needed?
No for Stage 2. The data-processing terms' description of in-club roles stays on the existing list.

## Stage 2a build re-check (2026-12-04)
Code read on dev, uncommitted; report only, nothing in the product changed by this review. Production counts (from the gate):
0 limited members, 0 active staff, so no one has relied on any of this yet.

### Verdicts
| # | Check | Verdict |
|---|---|---|
| 1 | Ruling z: every club-side team change audited, by anyone | **Holds for what the build lists; two small gaps (below). It makes Privacy §3 true for the club's TEAM changes, NOT for the sentence as written** (finding F1) |
| 1b | Audit payloads: no family or child name, email address or document contents | **Holds.** Nothing new is collected; no new kind of personal information is shown |
| 2 | Ruling ac: consent IP out of the club's tryout list payload and export | **Holds for the club's admin tryout routes and page** (`clubTryoutRow` on all 7 returns; export column removed). **Two other places still carry it: the Families file export (out of scope, keep, F3) and the Coaches Portal check-in routes (F2, a real gap against the gate's own premise)** |
| 3 | Leaks closed; Accounting and Members refused to a limited member; limit refused for owner/admin/treasurer; deleting a limited level refused | **Holds** (read in code, below). No legal exposure left in 3 |
| 4 | Another level's team answers a 403 naming the team and its level | **No conflict** with `IN_CLUB_VISIBILITY_PROMISES.md` or any policy sentence |
| 5 | Policy versions: none for 2a | **Confirmed: none.** Reasons below, and F1 recommends one wording fix for the NEXT version, not this one |

### 1. Ruling z: what the code does
- `auditClubTeam` (`lib/club-team-audit.ts:20-27`) writes `org_audit_log` through `writeOrgAudit`; 21 actions in
  `CLUB_TEAM_AUDIT_ACTIONS` (`lib/member-audit.ts:91-98`). Called from 15 club-side route files (25 call sites): team details
  and archive/restore, seasons (start, change, close, reopen), coaches (invite, remove, resend, withdraw, assistant
  approve/decline/remove), tryouts (add, change, accept, contact), player documents (add, remove), document templates
  (add, change, remove). The caller is whoever made the change (`ctx.user`); the routes do not branch on role.
- Read side: `GET /api/admin/members/audit` is `ctx.role !== 'owner'` then `forbidden()` (`app/api/admin/members/audit/route.ts:109`).
  A lead never reads it, as the gate required. `target_id` is the team's id and the route never looks it up as a person (`notAPerson`, `:16`).
- **Payloads, read at every call site:** `team` (the team's name), `changed` (field keys: name, level, label, sport,
  description, colour), `renamedFrom` (the old TEAM name), `season` (the season's name), `coachRole`, `coach` (a staff coach's
  display name, only on removal, `memberDisplayName`), `template` (the club's own template name), `status`/`notes: true` on a
  tryout change, `change: 'club'|'restored'`. **Never** a player's or guardian's name, an email address, a phone number, a note's
  text or a document's contents. A withdrawn coach invitation records the role only, not the address (the older invitation
  line in Privacy §9 `:359` keeps the address; this one does not).
- **New personal information?** No new kind. Each row holds who did it (an account holder already named in the log's other
  rows), when, and a team or season name. Two small notes, neither a defect: (a) a staff coach's display name is stored as
  text in the payload at removal, so it stays in the owner's log after that person's account closes (Privacy states "for as
  long as the organization exists" only for the invitation line, `:359`; it states no retention for the change record in
  general; that gap is old, not from this build); (b) the club now sees a lead's work recorded by name, which is the point of
  the ruling and is a record the policy already describes ("so clubs can see what happened").
- **Gaps in "every club-side team change":** (i) **creating a team** (`POST /api/admin/rep-teams/teams`, owner and admin only,
  `teams/route.ts:114-120`) writes no audit row; (ii) **New allocation** (`allocations/route.ts`) is money, not a team change,
  and sits with Accounting. Neither involves a lead (create is owner/admin only). Recommend (i) gets a `club_team_created` row
  so "every" is literal; route to `/plan` as a SHOULD, not a legal must.

**F1 (owner decision, drafting): Privacy §3 `:44` still reads "who changed a roster or a schedule" and the build does not make
that literally true.** The gate said z "makes §3 true as written". It makes it true for a club's team details, seasons,
coaches, tryouts and documents, but: **roster changes made by a coach in the Coaches Portal** (`app/api/coaches/.../roster/**`
POST/PATCH) write no `org_audit_log` row, and **no schedule change** (tournament or house league) is audited either
(`writeOrgAudit` appears in no schedule, game or roster route). §3's promise is worded "for example", so it is a general
statement with illustrations, and no family-facing text depends on it (the policy's reader is the account holder). It is a
promise the product only half keeps today, so the standing rule applies: do not soften it silently. **Recommend:** change the
example in the NEXT Privacy version to what is true ("for example, who changed a team's seasons or coaches, or a member's role"),
OR route the roster and schedule audit to `/plan` first. Either is the owner's call; it needs no notice (a narrowing of an
example, minor under §13). Do not change the frozen 2026-12-02 file.

### 2. Ruling ac: consent IP
- `clubTryoutRow` (`lib/club-team-audit.ts:31-34`) strips `consentIp`; it is applied on every return of the admin tryout list and
  single-registration routes (`tryouts/route.ts:61, 119`; `tryouts/[regId]/route.ts:64, 108, 112, 133, 164`). The tryouts page's
  export column is gone and the printed sheet already omitted it (`tryouts/page.tsx:90-91, 293`). The IP stays stored
  (`createRepTryoutRegistration`, `lib/db.ts:4523`). The policy describes the IP as part of the consent record (`:93`), never as
  something displayed, so removing a display makes no sentence false.
- Grep for `consentIp` / `consent_ip` in `app lib components`: stored by the public register route and the family claim route
  (`app/api/rep-teams/[orgSlug]/[teamSlug]/tryouts/[yearId]/register/route.ts:133`, `app/api/family/claim/[token]/route.ts`,
  `lib/family-invitation.ts`), mapped in `lib/db.ts:4410`, and read in two places that show it.
- **F2 (finding, a real gap): the Coaches Portal tryout check-in routes still return the whole registration row, IP
  included.** `GET .../tryout-candidates` returns `candidates` straight from `getRepTryoutCheckinList` (`tryout-candidates/route.ts:93-105`)
  and `PATCH .../tryout-candidates/[registrationId]` returns `{ registration }` from `updateRepTryoutCheckin`
  (`:52`), both un-shaped (`lib/db.ts:4410, 4797-4813`), so the head coach's browser receives `consentIp` and the guardian's
  contact and note fields. The gate's "the head coach never gets them" was true only of the decision board
  (`tryout-decisions/route.ts:98-108`). Whether the screen draws the IP is not the test; the payload carries it. Ruling ac
  said "for anyone" and "club-side"; the Coaches Portal is the same club's team. Recommend extending ruling ac to these two
  routes (strip with `clubTryoutRow`; the candidate list's other fields stay, a check-in desk needs them). Owner call: does
  ac reach the Coaches Portal payloads? My answer: yes, same reason. Not checked: the no-account evaluator link's reads
  (`lib/tryout-score-session.ts`) and `tryout-baselines`; ask the build to confirm none returns the raw row.
- **F3 (verdict: out of ruling ac's scope, keep it, fix the comment): the Families file export** (`lib/families-export.ts:52, 157`;
  `lib/family-file.ts:173` "given {date} from {ip}"; route gated by `requireFamiliesAccess`, so never a limited member). It
  is one family's own file, the answer to an access request for what the club holds about them. Dropping the IP there would
  make a PIPEDA access answer (Schedule 1, 4.9, a person's right to see what is held about them) incomplete, and the family is
  the person the address is about, not a browsing stranger. It is not "the club's tryout list payload". **Recommend keep.**
  The comments in `lib/club-team-audit.ts` ("never travels to a club screen, for anyone") and the tryouts page
  (`:90`, "never reaches a club screen or export") overstate it; reword to "the tryout list and its exports" so no later session
  removes it from the family file.

### 3. Leaks closed (read, no legal finding)
- Calendar and "This week": `lib/club-calendar.ts` takes `teamIdsInScope` (null = every team) and says nothing of an out-of-scope
  team's name or head coach (`:66-70, 331`); the route asks for the level limit (`app/api/admin/club-calendar/route.ts:42-50`).
- Attention count: a limited member's tryout count is `.in('group_id', ctx.repGroupIds)` (`attention-summary/route.ts:60-65`).
- Levels list: filtered to the member's levels (`groups/route.ts:28-30`). Permits "dates taken" notice reads the reader's
  scope (`org/permits/route.ts:98-114`).
- Members route: `LIMIT_BARRED_PROGRAMS` (`lib/member-access.ts:49`) now holds Accounting, Sponsorships, Families and Members, refused
  both when granting to a limited member and when limiting a holder (`members/[memberId]/route.ts:62-67, 523-535`), and **fails
  closed** on a failed read (`:46-53`). A limit on owner, admin or treasurer is refused with `limit_for_unscoped_role` (`:515-520`).
  Deleting a level that has people limited to it is refused by name with a 409; a failed read refuses (503)
  (`groups/[groupId]/route.ts:70-90`), so the cascade can no longer make someone unlimited.

### 4. The 403 that names another level's team
`clubTeamFor` returns a 404 for another club's team (it never learns it exists) and, for a same-club team outside the member's
levels, `notYourLevel` (`lib/club-team-route.ts:119-148`): team name, level name, the member's own levels, and whether they run
them. **No conflict.** `IN_CLUB_VISIBILITY_PROMISES.md` is about what the club sees of a coach's families and books; no sentence
promises a staff member that other levels' team names are hidden from them, and a team name is the club's own label, not a
person. The one caution is the club's own naming: a team called after a child would be disclosed to a staff member of the same
club, which is the club reading its own records. Nothing to change.

### Policy versions
**None for 2a, confirmed.** Why: Privacy §5 `:251` ("display it to the people the club authorizes") covers a lead; the club
chooses who runs what. The audit rows fall inside §3's record of changes. Removing the IP from screens narrows what is shown
and makes no sentence false (`:93` describes the IP as part of the record). Data Terms and Terms: no new use, no new data, no
new subprocessor. **F1 is the only drafting point and it rides the NEXT Privacy version (not blocking, not 2a).** 2b (the level
email) is not built and stays on the gate's conditions: a family send through the existing path, the `teams` audience over the
level's teams, the lead's list rechecked server-side on send; re-read at the 2b build prompt.

### Findings the owner decides
1. **F1** Privacy §3's "who changed a roster or a schedule" is only half true: reword the example in the next Privacy version, or build roster and schedule audit first. (Drafting, not blocking.)
2. **F2** Extend ruling ac to the Coaches Portal check-in routes (they still return the consent IP): recommend yes. A build fix, a few lines.
3. **F3** Keep the IP in the Families file export (an access answer): recommend yes; fix the two over-wide code comments.
4. Small: audit team creation (`club_team_created`) so "every club-side team change" is literal.

### Lawyer's eye needed?
No. Nothing here is a clause with real exposure: the audit log is the club's own record of its own staff's work, readable by the
owner only, and the IP point is a display choice, not a collection. The one legal-adjacent question (whether the IP belongs in
a family's access export) is answered by PIPEDA Schedule 1 principle 4.9 as already read in `PRIVACY_POLICY_REQUIREMENTS_PIPEDA.md`
(not re-fetched), and a lawyer could confirm it if the owner ever wants to drop it. Not a gate.

## Stage 2b build re-check (2026-12-05) — the level email
The build (uncommitted on dev at writing) read against the five conditions, CASL and the published Privacy Policy
(`lib/legal-documents/privacy/2026-12-05.md`). Owner calls ruled before the build (2026-12-04): a lead needs BOTH Run the teams
AND the Communications switch; a lead reads the sends to their own levels by anyone, as counts; the level's coaches email stays
outside the family allowance.

### Verdicts
| # | Condition | Verdict |
|---|---|---|
| 1 | Envelope: the club's family send | **Holds.** A level send is the existing family send: `sendFamilyEmailToClub` → `deliverFamilyEmail` → the unchanged `family_email_claim` and `sendFamilyEmailBatch` (`kind: 'family_club_email'`): one message per address, suppression across a person's addresses, the family unsubscribe footer. A lead's reply mode is forced to the club (`familyReplyChoice(ctx, { ...body, replyTo: 'club' })`), and with no public contact the send is refused 409, never sent as the lead (`lib/families-email.ts`, the lead branch). |
| 2 | Audience: this season's rostered guardians, the `teams` audience over the level's teams, nothing wider | **Holds.** `resolveLevelScope` turns a level into the `teams` scope over the level's LIVE, non-archived teams (`offeredEmailLevels`: `rep_teams` `is_archived = false`, `group_id` not null, this org). An unresolved level reaches nobody (`inScope` returns false). The `teams` audience is unchanged (current roster rows, no call-ups, verified co-guardians, opted-out counted not sent, the sender dropped). |
| 3 | The lead's level from their own limit, rechecked | **Holds.** Every route rebuilds the seat from `getAuthContextWithRole` on that request (`memberPlaceFacts`; the coach sender's `seatFor`); a level not offered is the same 403 whether it exists or not; a lead is refused every other family scope and every one-family send (the message route stays behind the Families book, which a limited member never holds). The empty-limit trap is closed: zero scope rows is an unlimited member, never a lead (`runsSomeLevel`). |
| 4 | No registration answers | **Holds.** Nothing new is read or shown. |
| 5 | Every change audited | **Holds.** The send writes `families_emailed` (counts, the level named, `lead`); the resend too; a coach send writes `club_coaches_emailed` with its group. Counts only, never words or addresses. |

**CASL:** unchanged. The email is the club's (the club's name, its public contact as the reply line, its unsubscribe); a
lead sends for the club as any staff member does. The club-email CASL position (`CASL_LATE_BILL_EMAIL.md`) applies as is.

**What a lead reads** (call 2): the club-wide rep-team sends whose teams are all in their levels, by anyone — date, sender,
subject, the message, counts. Never a family's name or address: the preview, the send and resend answers, the list and the
record all withhold them for a lead (`familyNamesShown` false; recipients read status-only). Their coach records name the
coaches, as any coach sender's do, each with their team line from that level only. This matches Privacy §10 as published:
"Only the club's people the club has allowed to use Communications can read it … someone who runs one program sees only the
emails that reached that program's people." A lead is exactly that.

### Policy versions
**None for 2b.** The record is the existing family-send record: "which group it went to" (the label "Families · Select"),
the last names kept (and never shown to a lead), the coaches' name and team. No new data, use, reader class or
subprocessor; the Data Terms and Terms are unaffected.

### Findings the owner decides
1. **A lead sees an owner's email to their level, words included.** As ruled (call 2), and inside Privacy §10. Said so the
   owner knows the VP of Select reads the owner's message to Select's families, not only the count.
2. **Visibility follows a team's current level.** A team moved into a lead's level brings its old level emails into their
   list (it "reached that program's people", so still inside §10). Recommend: keep; no wording change.
3. **The members' audit screen does not list family sends** (the rows are written; Members › Audit log shows member and team
   actions only). Not a legal gap: §3 promises a record, and the record exists. Whether to list it is a product call.

### Lawyer's eye needed?
No. The club reading its own email record inside the roles it chose is the club's choice; no new collection or disclosure.
