# Board Ready · Stage 7 · Camps: the release list for `/release`

> Written 2026-12-31 (build prompt `BOARD_READY_STAGE7_CAMPS_BUILD_PROMPT.md`, Session 6 step 5). Production state is from
> `supabase/migrations/MANUAL_PROD_STEPS.json` and the release history (production at `8697912bc`, job 306, 2026-12-21).
> **Re-read both on the day:** other projects add entries. Production reads are counts and schema only.
> Nothing here is applied, sent or switched on by this session. Each step is the owner's yes.

## One release, in this order

1. Database steps, each read back (a). 2. The camp clean-up runs clean once (b). 3. The policy version is frozen and the switch turned
on, in one commit (c). 4. Staging: build, the last walk, the layout sweep (d). 5. Promote. 6. After it (e).

Steps 1 and 2 can be done days ahead. Nothing in the camp steps breaks the code production runs today (checked 2026-12-31 against
`8697912bc`), none adds a scheduled job, and camps stay closed until step 3.

## (a) Database steps, on production

**Applied to production 2027-01-01, each read back: every step below except 673.** 673 goes on the promote day, before the policy commit is
pushed: the production build compares the committed snapshots and stops while 673 is only on dev, so refresh and commit them after it.

**Already applied 2026-12-21:** 660, 663, 666. **Left for camps, in number order, all before the code:**

| # | What it does | Watch for |
|---|---|---|
| 667 | A session has its own deposit; a venue has a province | |
| 668 | A camp is paid | **BEFORE:** compare `club_event_unpaid_email_sweep`'s body on production with md5 `a905c07acae6a30ed0522be6a94ccfe1`. If it moved, stop: 668's copy must be re-made from the live body. It also re-creates live online-payment functions |
| 669 | A camp gives money back | |
| 670 | A person under 18 is never matched by email | Had no entry in the steps file until 2026-12-31. The Privacy sentences about it (A3, A4, B6) ride this release |
| 671 | A camp has instructors and helpers | After 668, 669 and 670 |
| 672 | An instructor has no club age tick | Right after 671 |
| 677 | A kept sign-up loses its phone; a reminder goes once | **Read it back before 683.** 683 re-makes a function its read-back looks inside, so it reads false afterwards |
| 678 | Money to give back keeps a sign-up | |
| 679 | A camp takes sign-ups until its last session | Also re-makes the sign-up closing rule every event uses; other events behave as before |
| 683 | A moved child can pay, leave, or have it all back | |
| 684 | A family changes its answers; a whole sign-up is declined | |

Each read-back is in the steps file. **Never re-run an earlier one after a later one:** the old function comes back. If it happens,
re-run every later one.

**Other projects' steps in the same release:**

- 673 (just before the push), 674 (before the code), 680 (any time): in the steps file with their read-backs.
- 675, 676, 681 and 682 (Club seats), before the code: in the steps file with their read-backs since 2027-01-01. 676 after 675, **681 after
  676** (both re-make the same two notification indexes, and 676 run last drops 681's), 682 after 681. 676 is indexes only, so no drift
  check sees it: its read-back is the only proof.

## (b) Before the policy version is served

- **One clean run of the camp clean-up on production, after 684.** It already runs there every six hours, camps closed or not.
  Count: `select count(*) from platform_audit_log where action = 'club_form_files_sweep' and created_at > <the day 684 went on> and
  new_value::jsonb->>'error' is null` is at least 1.
- **Count connected clubs and agreements** (counts only): `select count(*) from payments_terms_agreements`. Zero: no club is asked to
  agree again. Any: each is asked, and its owners are emailed, when the version goes live.
- **`FCM_SERVICE_ACCOUNT_JSON` is unset on production.** If it is set, a company is missing from our list and 30 days' notice applies.

## (c) The policy version and the switch: one commit, on the owner's yes

1. Freeze the wording the owner ruled (`docs/agents/legal/drafts/CAMPS_RELEASE_POLICY_VERSION_WORDING.md`) as Privacy, Data Terms and
   Payments Terms files dated the promote day, with the Terms text re-registered at that date. Register them in `lib/legal-documents.ts`;
   `oldestAccepted` stays 2026-11-22. If the promote day moves, rename them; never rename one production has served.
   `.probe/camps-policy/build.mjs` makes the three files from the served ones (local, not in git; the draft holds the same text).
2. `PAYMENTS_TERMS_VERSION` and its "What changed" line move to the new date; `EVENT_TICKETS_TERMS_VERSION` too (ruled yes 2027-01-01).
3. `CAMPS_OPEN = true` in `lib/camps-open.ts`, its comments brought up to date. The camp help opens by itself.
4. `tests/unit/camps-switch-guard.test.ts` turns to prove "open": the constant is true with the go's date, the policy versions are
   registered, camps and clinics are offered and accepted, the help is not held. The list of doors stays as it is.
5. The release note (`lib/release-notes.ts`), words through `/marketing`; the roadmap's camps line to Live; the board line.

**The switch is one constant.** Once the commit reaches staging, camps open there too.

## (d) Staging

- **Before the layout sweep:** the sweep will measure the camp screens there for the first time. It needs the camp instructor's saved
  sign-in and a camp in the UAT rep club with sessions running that week. Both are leftovers of the walks, not seeded: check they
  exist, or the sweep stops before its first screen.
- **The last walk:** one family sign-up from the public page to a paid receipt (Stripe test mode), a refund, a session cancelled, the
  instructor's phone from My sessions back to Today, the receipts email from **Email me my link** on a cancelled camp whose sign-ups are
  gone, a lost test dispute's notice, and the new policies showing their date. Floor walk §749's Android part waits for
  staging too.

## (e) After the promote

- Live check; the new policy pages show the new date; an event window offers Camp and Clinic; `/help` shows the four camp articles.
- Release history, ledger, board and roadmap brought up to date (`.claude/commands/release.md`, Phase 2b).

## Gates, checked 2026-12-31

| Gate | State |
|---|---|
| A camp instructor on a phone gets back to Today and to Sign out (Staff on a phone, S1-A) | Built, walk §726 passed 35 of 35. Not on production; rides this release |
| Camp answers walk §747 | Passed 39 of 39 |
| Plan facts and plan config agree | Yes, test 4 of 4 |
| `/accounting` opening review | See `docs/agents/accounting/BOARD_READY_STAGE7_CAMPS_OPENING_REVIEW.md` |
| Policy wording ruled | Yes, all 37 pieces as written (owner 2027-01-01) |
| Notice email to account holders | None (owner 2027-01-01) |
| One payments agreement for events and camps | Yes: `EVENT_TICKETS_TERMS_VERSION` moves with `PAYMENTS_TERMS_VERSION` (owner 2027-01-01) |
| The switch | Stays after opening, as a way to close camps quickly (owner 2027-01-01) |
