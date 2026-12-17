# Close my account — Stage 6: the nightly wipe (the 14 days end)

Written 2026-12-15 for a fresh session. Plan of record: [CLOSE_MY_ACCOUNT_PLAN.md](../archive/CLOSE_MY_ACCOUNT_PLAN.md). Read §5 (the per-table
classification), §6.2 and §6.4 (the end states), §7 (data model: the `(state, purge_after)` index is already in mig 645),
**§8 (the 14 days: undo and the nightly wipe)**, §11 (/legal), the §13 Stage 2, 4, 5 and 6 lines, and in §16: the Stage 2 asks
(**S2-1** is this stage's), ask 7 (the day-14 email: yes), and "Carried from the review to later stages" (two Stage 6 items).
Also [CLOSE_MY_ACCOUNT_STAGE4_REVIEW.md](../../agents/legal/CLOSE_MY_ACCOUNT_STAGE4_REVIEW.md) (its open MUST and its CASL NOTE).
PM brief: [CLOSE_MY_ACCOUNT_PM_BRIEF.md](../archive/CLOSE_MY_ACCOUNT_PM_BRIEF.md).

**The approved drawing:** [Close my account · drawing brief](https://claude.ai/artifact/F6TcVYaNjU9LHhDSnjXtkr) (source
[CLOSE_MY_ACCOUNT_DRAWING_BRIEF.html](CLOSE_MY_ACCOUNT_DRAWING_BRIEF.html)). Stage 6 builds **email 13b** (day 14: closed for good;
same envelope as 13a, no button) and nothing else on screen, except support's plain line (below).

Commits so far: Stage 1 `a85d042da`, Stage 2 `a60e722b0`, Stage 3 `c33ec54a3` / `20d6f707d` / `05eb78386`, Stage 4 `41514a18c` +
`05d1f652e`, **Stage 5 `b977dac06`**. Copy their shapes.

## What the code already says (verified 2026-12-15; open the lines before you build on them)
- **The wipe engine is built (Stage 2) and tested.** `wipeClosure` (`lib/account-close.ts:632`): skips a row not `closed` or not
  due (`purge_after` + `WIPE_GRACE_MS`, 1 hour); claims then sends the day-14 email once, best effort; counts the records that
  name the person BEFORE anything permanent (a failed count throws); then `kept_as_who` (keep club names, delete solo free
  teams, suspended rows, delete-at-wipe rows, scrub copies, clear owner seats, placeholder address, ban for good, end sessions)
  or `deleted` (the auth user removed); `finishWipe` sets `wiped` conditionally (`lost_race`). Every dep is implemented in
  `lib/account-close-server.ts` (`wipeClosureNow`, :629). Tests: `tests/unit/account-close.test.ts` "wipe: …" (:889).
- **Nothing calls it.** No route, no schedule. **There is no "list the due closures" read** yet.
- **The day-14 email is the only throwing piece:** `CLOSE_EMAILS.sendFinalEmail` (`lib/account-close-emails.ts:88`). No email
  kind for it in `lib/email-kinds.ts` yet.
- **The nightly-route pattern** is `app/api/platform-admin/invitation-sweep-nightly/route.ts`: `scheduledCall(req)` first, else
  `requirePlatformPower('run_jobs')` (the manual run a walk uses on dev), the job in try/catch, one `writePlatformAuditLog` line,
  200 or 207, `maxDuration = 120`. It is scheduled by **pg_cron in a migration**: mig 504 is one `cron.schedule(…)` calling
  `public.app_cron_http_tick(<tick>, <path>)` (mig 502). Guards: `cron-receipt-guard`, `platform-audit-reason-guard`.
- **S2-1 is not built, and there is no reusable club-deletion function.** Staff's path is inline in
  `app/api/platform-admin/orgs/[id]/delete/route.ts` (DELETE, :104-333): it refuses an active subscription and money in flight,
  writes the audit line, deletes schedules/blocks/facilities/retention rows, stops the domain, deletes the organization,
  optionally the Stripe customer, purges stored files. `deleteSoloFreeTeams` skips a free team that is a paid team's base and
  names S2-1 (`lib/account-close-server.ts:520`).
- **Support:** "Delete this person" already refuses an open closure (`app/api/platform-admin/users/[id]/delete/route.ts:55`,
  `hasOpenClosure`). The person's page does **not** show the closure (§8's plain line is unbuilt).
- **Kept names** (`lib/kept-names-server.ts`) have keep functions only, no remove.

## Step 1 — owner asks before code (in chat, flexible option recommended, per AGENCY_RULES 2026-12-07)
1. **Email 13b's words.** The drawing says "We have deleted your email address…" and "with a bare name only", but the email goes
   BEFORE the deletion (it is the last thing sent to the address), and Stage 4's /legal struck "bare name" and "deleted for good"
   as overpromising. Draft through `/marketing`, check through `/legal`, show the owner: subject, heading, "your 14 days are over,
   so we are deleting your sign-in and contact details now", what stays (the closed email's own words), "you can sign up again
   with a new account", "this is the last email to this address". No button, no offer. New logged kind (Story: owner's call).
2. **Addresses inside club history rows** (/legal MUST, open since Stage 2): the club's member history log and any history row
   that copies an address keep the closing person's address after the wipe, which the policy's "a bare name, no address" does not
   allow. *Recommended:* a census of history rows that copy an address (helper; dev counts only), then the wipe clears this
   person's address from them, leaving the kept name. *Alternative:* the policy says those rows keep it. Decide before A6 is
   frozen.
3. **A paid coach team at day 14 (S2-1, ruled: deleted then, through staff's path).** Staff's path refuses a live subscription,
   and at day 14 the plan usually still runs to its paid-through date (the close set it not to renew). The close screen already
   says "When your 14 days end, the team is deleted… The time already paid isn't refunded." *Recommended:* the job ends the
   subscription at once with no refund, then deletes the team (what the words promise; nobody is left to use it). *Alternative:*
   keep the team until its paid-through date, then delete (the screen's words change). `/accounting` checks either.

Record each ruling in §16 and the PM brief before building it.

## Step 2 — build Stage 6
- **The due list:** closures `state = 'closed'` and `purge_after + 1 hour < now()`, oldest first, a batch cap; each wiped in its
  own try/catch (one failure never stops the rest), counted in the report (wiped kept / wiped deleted / not due / lost race /
  failed).
- **The route** `POST /api/platform-admin/account-closures-nightly`, copied from the invitation sweep (scheduled call or
  `run_jobs`; one audit line with the report; 207 on any failure). Add it to the guards' lists.
- **Email 13b:** `sendFinalEmail` in `lib/account-close-emails.ts` beside 13a (read the address raw, as 13a does: the account is
  banned), words in `lib/account-close-words.ts`, HTML in `lib/email.ts`, awaited; the engine already sends it before the address
  goes and never lets it hold the wipe.
- **S2-1:** pull staff's organization deletion into one lib function (the route then calls it, unchanged in behaviour; its
  refusals stay for staff), and have the wipe delete a paid team with no other staff as ruled in ask 3. The kept names of a
  deleted organization go with it (`/legal`, §16 carried item), and a placeholder account left with no club name and no record
  naming it is then deleted.
- **History-row addresses:** as ruled in ask 2.
- **Support's plain line** (§8): the person's page in the support console says the account is closed, when, and the day it is
  wiped (or that it was wiped). Staff cannot reopen or delete from there.
- **CASL NOTE (Stage 4 review):** if the product keeps an address-level marketing opt-out list, copy the person's opt-out to it
  at the wipe so an unsubscribe outlives the account; if no such list exists, say so in the plan and skip.
- **The migration** `651` (check it is still the next free number): one `cron.schedule('account-closures-nightly', …)` copied
  from 504, at a free minute (taken daily: 8:05/10/15/20/25/35/45/55, 9:13/19/25, 11:15, 12:15, 13:30/41; every multiple of 5 by
  the five-minute jobs; check `cron.job` on dev). A `/dba` call, **dev only**, in **its own commit with the owner's go**; a
  `MANUAL_PROD_STEPS.json` entry (`prod: "pending"`, the note: order "after the route serves", the verify SQL). Refresh the
  snapshots and the data dictionary if the dictionary check asks.

## Checks and reviews (before hand-off)
- Unit tests: the due list and the batch (one failure does not stop the rest), the route's two doors, 13b's words (no button, no
  offer, no price), S2-1 (a paid team with no other staff deleted, one with staff kept), the history-row scrub, the kept name gone
  with its organization. Guards to run, not guess: `cron-receipt-guard`, `platform-audit-reason-guard`,
  `request-path-sends-awaited-guard`, `account-close-senders`, `support-console-stage5-guard` (the logged-kinds count, 70 today),
  `account-close-plan` (any newly classified column), `workspace-flip-guard`, `possessive-guard`.
- **Dev proof by a manual run** (no scheduler calls a local server): close a **throwaway** dev account made for the purpose (never
  a shared fixture: other sessions walk them), move its closure's `purge_after` into the past on dev, run the route with a
  `run_jobs` login, then check the end state (counts only) and that a second run does nothing. On dev the 13b email is skipped
  for a test address; log what it would send, as 13a does.
- `npm run typecheck` (8 GB heap), `npm run verify:changed`, `npm run lint:focused -- <files>`, `npm run check:spelling`,
  `npm run check:migrations`.
- `/review` (high-risk: a nightly job that deletes accounts and organizations), **`/legal`** (13b, the history rows, the policy's
  A6 against what the wipe now does), **`/accounting`** (S2-1's subscription end and the Stripe customer). Offer `/docs` (help is
  Stage 7's; say so).
- Plan: tick the §13 Stage 6 line with what was built; the asks in §16; the PM brief; the board's close-my-account line
  (targeted replace, never re-stringify; `next` ≤200 characters, others ≤400); add Stage 6 to the Stage 7 walk list (support's
  line; a wiped account's undo link says it can't be used; the 13b email).

## Standing rules
- ⚠ **Release condition (Stage 4 and Stage 5 /legal MUST):** Stage 6 ships with or before Stages 4 and 5, and the Privacy
  Policy's closing section (A6, Stage 7's draft) is served in the same release. Nothing here goes to production now.
- Production data: counts and schema only, never rows that hold a person's information (AGENCY_RULES 2026-11-18).
- Any migration is a `/dba` call, **dev only**, in its own commit with the owner's go.
- No commit without the owner's yes: ask once, at the end, naming the files. Explicit pathspecs; re-check the branch is `dev`;
  `git show --stat HEAD` after. Other sessions' files sit uncommitted in this working copy — never stage them; in a shared file
  (the board, the data dictionary, `MANUAL_PROD_STEPS.json`, the snapshots) stage only your own lines. No co-author footer.
- Pushing: check for a release freeze (AGENCY_RULES 2026-12-09) and ask; push only on the owner's yes.
- The dev server: leave it running; say a restart is needed if this adds files.
- Speak to the owner in product-owner language.
