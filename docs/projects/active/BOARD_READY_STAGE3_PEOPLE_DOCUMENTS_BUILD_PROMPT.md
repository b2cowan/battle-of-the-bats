# Board Ready · Stage 3 · People and their documents — build prompt

> **Written 2026-12-09**, after the drawing's 18 asks were ruled (owner: "agree with all recommendations"). Run each session
> in a fresh `/clear` chat: *"Read and follow `docs/projects/active/BOARD_READY_STAGE3_PEOPLE_DOCUMENTS_BUILD_PROMPT.md`,
> Session N."* **Four sessions, in order.** Plan of record: `BOARD_READY_PLAN.md` §5 Stage 3 (the census corrections and
> rulings 1–18 of 2026-12-09). **The plan beats this prompt; the code beats the plan.** Where either happens, say so.
> Model: Opus (new tables, a private bucket, a new grantable access, a plan gate, a scheduled sender, policy sentences).

## What a club gets

A **People** place beside Families: one list of everyone who helps run the club, filled by itself from the seats and
teams it already has, plus people it adds. Club-named document types with how long each lasts and which roles need it.
Each person's documents with dates, an optional saved file, and who recorded it. A Documents tab of who is Missing,
Expired or Due soon. Reminder emails to the person, an "Email everyone who needs a new one" window, and a warning (never a
block) when someone joins a team without what their role needs.

## The source of truth

- The drawing: `BOARD_READY_STAGE3_PEOPLE_DOCUMENTS_DRAWINGS.html` (https://claude.ai/artifact/M5rzpXrPnpFrYTiHoxWeHv):
  tabs 1–9, with tab 9 (one person, three roles) as the worked example every session tests against.
- The rulings: `BOARD_READY_PLAN.md` §5 Stage 3, rulings 1–18. Add nothing to them; a difference the build needs is drawn
  and ruled first.
- `/legal`: `docs/agents/legal/BOARD_READY_STAGE3_PEOPLE_DOCUMENTS_REVIEW.md` ("Drawing constraints", "Defects and build
  items", "Wording"). The add-file notice, the reminder subject and body and the delete-person confirm are **its words,
  exactly**.
- Words: `docs/agents/brand/BOARD_READY_STAGE3_PEOPLE_WORDS.md` (the `/marketing` pass of 2026-12-09). Where it changes a
  word on the drawing, the words file wins.

## Start conditions (every session)

1. Read the plan's Stage 3 block in full, and this prompt's session.
2. `git log` for the 2026-12-09 rulings commit. If the rulings, the drawing source, the `/legal` review and the words file
   are still uncommitted, tell the owner before building.
3. `git status`. Shared files other sessions hold (the plan, the prompts index, the board JSON, the ledger,
   `DATA_DICTIONARY.md`, `MANUAL_PROD_STEPS.json`, `lib/roles.ts`, `lib/admin-kit-nav.ts`, `lib/plan-config.ts`): use a
   private index and stage explicit paths only.
4. Decide every column from the dev and prod snapshots / live `information_schema`, never from migration files. Take the
   next free migration number at build time; nothing is reserved.

## Facts read from the code (census 2026-12-09; re-check each before relying on it)

- **Sources of a person:** `organization_members` (role, `capabilities` overrides, free-text `title`, status), with the
  board seats in `BOARD_ROLES` (`lib/board-people.ts`); rep staff `rep_team_staff_memberships` (team-scoped, not
  season-scoped; every add is an email invite, `assistant_invite_tokens`; removal is a revoke); house-league coaches
  `league_team_coaches` (season-scoped, `email` required, `user_id` only after accepting, `removed_at` keeps the row); the
  Volunteer role is `official` with jobs in `lib/volunteer-jobs.ts`. No umpire/referee record exists.
- **The join rule to reuse:** `unionCoaches` (`lib/club-group-email-rules.ts`) joins by account, then trimmed lower-cased
  email. The families' "not the same" memory (`org_person_match_rejections`) is the pattern for Duplicates.
- **Grants:** per-member overrides beat role defaults (`hasCapability`, `lib/roles.ts`); `module_families` is the
  precedent for a sensitive grant; `MEMBER_PROGRAMS` (`lib/member-access.ts`) orders the Manage member rows; the fold is the
  Tournaments / Rep teams fold in `ManageMemberDialog.tsx`; `LIMIT_BARRED_PROGRAMS` bars a member limited to some teams.
- **Gate:** Board Ready places pair a plan module entitlement (`module_events`, `module_sponsorships` on league, club,
  club_large in `lib/plan-config.ts`) with a role capability. People follows them. Facts doc
  `docs/agents/strategy/PLAN_PRICING_FACTS.md` and `lib/plan-config.ts` change in the same unit of work (`/strategy` drift
  check).
- **Nav:** `clubPlaceGroups` (`lib/admin-kit-nav.ts`) splices Communications and Sponsorships into Club; People goes after
  Families. The place's name and tabs live in the pinned bar (`PlaceFrame.tsx`), never on the paper. The More sheet reads
  the same groups.
- **Files:** the permit route (`app/api/admin/org/permits/document/route.ts`) shows upload checks (`checkDocumentUpload`,
  10 MB, PDF/JPEG/PNG/.docx) and a 3600 s signed link, but **logs nothing**. Copy the open from the house-league sign-up
  file (`lib/club-form-staff.ts`: `writeOrgAuditFirst` then the link; no line, no link). `ORG_FILE_BUCKETS`
  (`lib/org-storage-purge.ts`) must list the new bucket (a build test fails otherwise); the removal queue pattern is
  `club_form_storage_removals`.
- **Audit log:** `org_audit_log`, helpers in `lib/org-audit.ts`, kinds in `lib/member-audit.ts` (`AUDIT_LOG_ACTIONS`), owner
  only, scope note per `AUDIT_LOG_SCOPE_WORDING.md`.
- **Colleague mail:** `EmailColleaguesWindow.tsx`, `lib/club-group-email*.ts`, sends recorded in `club_group_email_sends`;
  send parts in `SendParts.tsx`.
- **Scheduled jobs:** pg_cron + `app_cron_http_tick` (mig 183), routes guarded by `scheduledCall` (`lib/cron-auth.ts`);
  model `lib/dues-reminders.ts`; each new job is a manual production step in `MANUAL_PROD_STEPS.json`.
- **Spreadsheet import:** the club's `ImportWindow.tsx` (trophies) and `lib/import/*` parsers.
- **Team windows for the warning:** `TeamWindow.tsx` (house league; coaches as First/Last/Email rows, invited at ✓),
  `CoachDialogs.tsx` and the club's team Coaches page (rep). Not the coach portal's staff screens.

## Session 1 — the record and the list (migration first)

1. The PM-voice UX summary and the task list (`AGENCY_RULES.md`).
2. **Migration, applied to dev only at the owner's yes:** the person record and its roles (each role's source: a member
   seat, a rep seat, a house-league coach row, or club-added with role name, where, and an optional end with the season);
   the "not the same" answers; the club's own role names; the People settings (due-soon days, reminders on, file clock).
   RLS on; the API runs service-role with checks in the routes, as the rest. Dictionary and both snapshots in the same unit
   of work; a production step if the migration check can't see it.
3. Access: `module_people` (plan entitlement on league, club, club_large) and the two capabilities (People; Open saved
   files) with ruling 2's defaults; Manage member's People row and its fold; barred when limited to some teams.
4. Navigation: the place after Families, the pinned bar's tabs, the More sheet, the amber Duplicates count; absent below
   the gate (ruling 14).
5. The People tab (ruling 1, 15), the person's page with Roles and "＋ Add a role" (ruling 16), Add a person (joins an
   existing row by email), the spreadsheet import, Duplicates with Undo, ending a club-added role, Not helping now.
6. Guards and tests: nav, role defaults, member access, plan profile, the join rule, a person shown once across sources.

## Session 2 — document types, documents and the file

1. Migration (next free number, dev only at the owner's yes): document types (name, months or never, needed-by roles and
   groups, retired), documents (person, type, received, expires, recorded by, file path/name/size/type, superseded by), the
   file-removal queue rows; **the private bucket made by the migration**, no storage policy, listed in `ORG_FILE_BUCKETS`
   and labelled for the support console's counts. Dictionary and snapshots.
2. Document types tab, its record window (rulings 4, 5), the empty state.
3. Add a document, the document's record window, Add a new one (ruling 6), the "Needed for" column (ruling 18), "Their
   own" (ruling 17). /legal's notice under every file picker. No result field, no note, no thumbnail, no automatic
   reading of a file.
4. **Opening a file:** log first, no line no link, one-hour link; the new Audit log kinds (opened, added, replaced,
   deleted, deleted by the clock, person deleted, export) and the scope note sentence. Say "opened", never "viewed".
5. The Documents tab (ruling 8) with Export (logged), the phone rows (ruling 13), the Settings card (ruling 7).
6. Delete a person (ruling 9: refusal while a role is live; removes every file through the removal queue; a failed removal
   is shown, never swallowed) and "What the club holds about {name}".
7. **Carried from the Session 1 walk (§653 call 3, ruled 2026-12-12, owner: fold it into Session 2):** an admin who limits
   a member to some teams may turn People and its saved files off for them in the same save. Today the members route
   keeps every access change with the owner and the Members dialog says "ask the owner" (`limitNeedsOwner`). Widen it for
   People and its saved files only; an admin still changes nothing else about access. Guard it, and re-walk the
   registrar-limit steps (walks G and H).

## Session 3 — reminders, the bulk email, the warning, your own view

1. The scheduled reminder sweep (ruling 10): the two milestones per document, once each; stops on renewal, role end, the
   person's switch; nothing for a date already passed when recorded; none without a club contact (and the line on Settings
   and Documents). /legal's guards: zero links, the fixed foot, From "{Club} via FieldLogicHQ", Reply-To a person, the
   "added your address" line on the first email to a typed address, the reason line true for the roles that need it.
   The production step for the job.
2. "Email everyone who needs a new one" on the shipped colleague window: Who rows counting people, each email listing that
   person's own documents, readers line for People, the sent record on Communications for the sender and People openers,
   a generic stored reason.
3. The warning (ruling 11) in the house-league team window, the rep invite and the club's staff list, for People openers
   only; nothing in the coach portal.
4. "Your documents" in the account menu (ruling 12), read-only, including Missing; Open logged like any open.

## Session 4 — the legal close and the release list

1. The production retention sweep (the file clock, the 30-day earlier-copy removal) scheduled and its production step
   written; confirm it runs on dev.
2. The policy sentences: merge `drafts/PRIVACY_POLICY_PEOPLE_DOCUMENTS_ADDENDUM.md` (P1–P5, D1–D3) into the release's one
   dated version **with the release session**, never published from here; the breach-procedure line is the owner's document
   (flag it). Re-run `/legal` on what was built against "Drawing constraints".
3. `/docs` (an article for People and the Audit log scope line), help hub entries, the release list for this stage.

## Standing rules

- Branch `dev`. Explicit paths; a private index for shared files. No commit or push without the owner's yes; no
  Co-Authored-By footer.
- `npm run verify:changed` and `npm run typecheck`; restart the dev server before the owner tests (new files, shared
  modules). `npm run check:spelling`: one spelling per word, from the words file.
- Production: counts and schema only. Never read a person's row on production.
- Record each session's commit and walk number in the plan's Stage 3 block, the prompts index row and the board line, in
  the same commit; replace the board text, never add to it.

## Closing each session

`/legal` re-check of what was built, one `/marketing` pass, `/simplify` then `/review`, `/ux` at 390, a probe, then a
checkable Artifact walk (20–50 boxes, one action each, a Copy-summary button, exact logins with password
`UATPassword2026!`: an owner, a registrar with People and without files, a member given files by name, a coach, and a
plan without People). Walk tab 9's person (one person, three roles) every session. Commit at the owner's yes.
