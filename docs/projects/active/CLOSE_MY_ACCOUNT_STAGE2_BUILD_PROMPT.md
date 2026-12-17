# Close my account — Stage 2 build: the close engine

Written 2026-12-14 for a fresh session. Plan of record: [CLOSE_MY_ACCOUNT_PLAN.md](../archive/CLOSE_MY_ACCOUNT_PLAN.md) (read §4, §6, §8,
§9.1, §9.3, §10 and §13 whole; §5 is the table this stage acts on). PM brief: [CLOSE_MY_ACCOUNT_PM_BRIEF.md](../archive/CLOSE_MY_ACCOUNT_PM_BRIEF.md).
Approved drawing (the words and screens of later stages): https://claude.ai/artifact/F6TcVYaNjU9LHhDSnjXtkr.
Stage 1 is commit `a85d042da` (2026-12-14): `lib/account-close-plan.ts` (every link's verdict, `END_STATE_LINKS`,
`STATUS_AT_CLOSE`, `SCRUB_COPIES`, the `AccountClosureSnapshot` type, `wipeEndState`), its guard test, and migration 645
(`account_closures`, on dev; read its header and the dictionary entry for the state rules).

## What Stage 2 is

The server engine, and no screen and no route a person can reach (the in-app route is Stage 4, the public page Stage 5,
the nightly route Stage 6). Three functions — **close, undo, wipe** — that act only from Stage 1's verdicts, plus the
name-keeping change Stage 1 found and the census of senders that must skip a closed account. Everything is testable without
a database: pure decisions plus injected dependencies, the way `lib/plan-ending.ts` takes `EndingDeps`.

## The work, in plan §13 order

1. **`lib/account-close.ts`** (server; a pure core beside it if that keeps the tests honest):
   - **close(userId, via)** — plan §4 moment 1 and §8's order: **checks, record, act, then await the email.**
     - *Checks first* (nothing changes on a refusal): the sole-owner rule of §6.1 for **clubs only**. ⚠ A coach team's own
       organization (`team_workspace`) is skipped: its coach is always its only owner, and ruling 6 says closing never blocks
       (§6.2 "what this changes", item 1). A person who owns several clubs gets every unresolved one listed.
     - *Record:* read the current status of every row in `STATUS_AT_CLOSE`'s tables, generate the undo token (store only its
       SHA-256), write the `account_closures` row with the whole snapshot (`rows`; `plansSetNotToRenew` for each coach-paid
       plan it is about to end). A second close of the same account loses on the one-open index: return the open one.
     - *Act:* flip the statuses; ban (the existing lever) and end every session (`signOutEverywhere`,
       `lib/two-step-reset.ts`, through `sign_out_everywhere`, migration 474: the SDK cannot do it by user id); remove alert
       addresses (`removeAccountAlertAddresses`, below) and the other `delete-at-close` rows; end each **coach-paid** plan
       the person owns through the plan page's own path (`readEndingAccount` → `scheduleEnding(..., { door: 'system' })`,
       plus what the cancel route does around it: the free-time refusal, `writeOrgBillingAudit`, the immediate end when the
       outcome is `ended`). ⚠ Never a club-paid portal (`billing_mode` `org_team_addon` / `org_owned`: its subscription id is
       the club's add-on, §6.2 item 3), never a club's plan.
     - *Email:* await an injected `sendClosedEmail` (Stage 5 writes the real one; the test asserts it is awaited and comes
       last). A failure part-way leaves a closed row that undo or the wipe can finish.
   - **undo(token, now)** — plan §8. Hash the token; find the row. No row → invalid; `reopened` → **"already used"** (the
     row keeps its hash for this); `wiped` or past `purge_after` → expired. Otherwise **one conditional update**
     (`… WHERE id = $1 AND state = 'closed'`) to `reopened`, then restore from the snapshot — only rows still in the status
     the close set them to, so a change the club made meanwhile is not undone — unban, and `keepEnding` (door `system`) for
     each plan in `plansSetNotToRenew`. A plan whose date has already passed is not restored, and the result says so (§6.2).
     ⚠ A revoked family link restored over a re-invitation would hit `family_links_live_child_uniq`: skip it and report it.
   - **wipe(closureId, now)** — plan §4 moment 2, resumable and idempotent. Only `state = 'closed' AND purge_after <= now`,
     moved to `wiped` by one conditional update at the very end. In order:
     1. the day-14 email (injected `sendFinalEmail`), only if `final_email_at` is null, then set it (Ask 7);
     2. **the end state**: count every `END_STATE_LINKS` link (58: the 18 keep-as-who + the 40 money and coaching
        records) the way `accountHasRecords` counts — a failed or empty count throws, a doubt never deletes;
     3. **kept as who:** first copy each club's display name for the person onto the account (`user_metadata`, keyed by
        organization: Ask 3, the name each club's records already show), **then** delete memberships, seats, revoked family
        links and `delete-at-wipe` rows, clear `SCRUB_COPIES` and the two `owner-seat` columns, replace the email with
        `closed-<id>@closed.invalid` (`email_confirm: true`), set a random password, delete the MFA factors and the
        `two_step_*` rows, end sessions, ban for good;
     4. **deleted:** clear `SCRUB_COPIES` and the solo free teams (`cleanupBasicCoachTeamsForUserDeletion`; also a paid team
        with no other staff, §6.2), then `deleteUser` (the cascades and blanks do the rest);
     5. at Stripe, a customer whose email is the wiped address gets an active owner's address, or none (§6.1);
     6. `wiped`, `wiped_at`, `end_state`; snapshot and token cleared.
     The `org_deletion_requests` requester email (Ask 5) is not in any scrub list: leave it.
2. **The name fix** (§6.4, ruled 2026-12-14). `resolveCoachUserIdentities` (`lib/db.ts:3851`, behind `resolvePersonNamer`)
   and `getOrgMemberDisplayNames` (`lib/db.ts:10365`) must, for a person with no membership row, show the kept name for that
   club — **never the email**. This covers a closed placeholder **and a removed member** (the owner's ruling): Remove member
   (the member route's DELETE, when the account is kept) stores the club's name the same way before deleting the row. A person
   removed before this change has no stored name: show their own account name, else the caller's words ("a former member" or
   the caller's existing fallback), never the address. Have a helper census the other name readers that fall back to an email
   (`memberDisplayName` in `lib/member-names.ts`, `getUserDisplayName` in `lib/user-display.ts`) and say which ever render a
   club record's "who"; fix those the same way. Test: no resolver prints an address for a person with no membership.
3. **The sender census** (test 11, plan §17's last open item). A helper finds every place that builds a recipient list from
   accounts (email, the bell, push) and answers, per sender: does a suspended membership / revoked seat / revoked family link
   already drop a closed person, or does it resolve by account id and need a closed-account filter? Fix the second kind with
   one shared check, write the answers into §17, and make the census a test that fails on a new sender that resolves by id.
4. **`removeAccountAlertAddresses(userId)`** (§9.3) with only the web part today (`push_subscriptions`, all of them), and a
   guard test that fails when a table with an alert-address-shaped column (endpoint, token, device, installation) appears
   without being named in it.
5. **Staff "Delete this person" refuses an account with an open closure** (it would race the wipe; plan §8): a test.
6. **Tests** (plan §10): 3 (close never deletes an account a record names; records checked before anything permanent),
   4 (undo restores exactly the snapshot; expired, used and invalid tokens refuse; injected clock), 5 (no un-awaited send),
   9, the close/undo half of 10 (a coach-paid plan ends at renewal through the existing path and undo runs Keep my plan, the
   Stripe calls injected; a club-paid portal is never touched), 11, and the name test of item 2.

Tick Stage 2 in plan §13 as each part is done and write the census answers in the sections that asked them (replace the open
wording; never a second copy). Update the board's `close-my-account` line in `docs/agents/strategy/OWNER_BRIEF_PROJECTS.json`
(hand-formatted: targeted replace, never re-stringify; `next` ≤200 characters, others ≤400; replace, never add).

## Database

No migration is expected. If one is needed (an exact wipe of `auth.identities`, say), it is a small service-role function in
the style of migration 474, a `/dba` call, the next free number, **dev only**, with the dictionary and
`npm run refresh:snapshots` in the same change. Nothing to production: that is the release step. The "has a password" function
belongs to Stage 4, not here.

## Standing rules

- **Production data: counts and schema only, never rows that hold a person's information** (AGENCY_RULES 2026-11-18). Any
  row-level question is answered on dev.
- **No commit without the owner's yes.** Ask once, at the end, naming the files. Explicit pathspecs; re-check the branch is
  `dev`; `git show --stat HEAD` after. Another session may be committing in the same working copy.
- **Pushing:** ask the owner whether the One App A2 walk on staging is done before any push (Stage 1's commit was held back
  for it); if it is not, commit locally only.
- Leave the dev server alone.
- Broad reading goes to helpers (CLAUDE.md): the name-reader census, the sender census and "every place that calls the member
  removal" are helper jobs; open the cited lines yourself before relying on them.
- Checks: `npm run verify:changed` and `NODE_OPTIONS=--max-old-space-size=8192 npx tsc --noEmit`. At Stage 1 the unrelated
  baseline was three failing unit tests (online-payment reversal, schedule parts, a Stage 2 screen) and several style checks
  failing on other sessions' files (admin and public lettering, CSS selectors, "·" joins, an index on
  `platform_account_emails`); schema parity fails while 645 and other sessions' tables are dev-only. Compare against that;
  anything naming your files is yours.
- **Before hand-off** (CLAUDE.md, not optional): `/review` (high-risk: auth, money, a shared module); **`/accounting`**,
  because closing now ends a coach's paid plan (what FieldLogicHQ charges); **`/legal`** on the two kept-data choices this
  stage makes real (each club's name kept on a closed placeholder; a removed member's name kept for their club's records).
  Apply what they find or record it as an owner question.
- Shared automation and database checks change only on the owner's ask in this conversation; adding a test is not changing one.
- Product-owner language in every message to the owner.

## Hand-off

In product-owner language:
- what closing, undoing and the day-14 wipe now do, end to end, and what still waits for a screen;
- the census answers (which senders already skip a closed person, which needed the new check) and the name fix;
- anything found that changes a later stage;
- the checks run and their results, and the `/review`, `/accounting` and `/legal` outcomes;
- the files not yet committed;
- the owner questions, if any;
- the offer of `/simplify` if the close engine duplicates the member-removal or plan-ending code.
