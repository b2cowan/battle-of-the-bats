# Online payments, one standard — Stage 1 Session B: review and commit, then B2 (the four ruled follow-ups)

**Paste into a fresh session, one part at a time:**
1. "Execute docs/projects/active/ONLINE_PAYMENTS_DEEP_DIVE_STAGE1_SESSION_B_FINISH_PROMPT.md, part 1" — review and commit.
   **The owner's paste is the go to commit to `dev` (never push).**
2. "Execute docs/projects/active/ONLINE_PAYMENTS_DEEP_DIVE_STAGE1_SESSION_B_FINISH_PROMPT.md, part 2" — build B2. Its own commit
   is asked for at its end.

Plan of record: [ONLINE_PAYMENTS_DEEP_DIVE_PLAN.md](../archive/ONLINE_PAYMENTS_DEEP_DIVE_PLAN.md), Stage 1, the "Session B built on dev
2026-12-11" block (and its RULED 2026-12-12 line). Build prompt that produced the work:
[ONLINE_PAYMENTS_DEEP_DIVE_STAGE1_BUILD_PART2_PROMPT.md](ONLINE_PAYMENTS_DEEP_DIVE_STAGE1_BUILD_PART2_PROMPT.md), Session B.

## What every part keeps to

- **One shared working copy, other sessions active.** Branch must be `dev` (`git rev-parse --abbrev-ref HEAD`). Stage
  **explicit paths only**; never `git add -A`. Several files below also carry ANOTHER session's uncommitted hunks (a club event
  team bill: `TEAM_BILL_WORDS`, `BILL_RW`, `ReceivedSay`, `club-event-team-bill-*`, `club-fiscal-reads`, migration 633). In
  those files stage only this session's hunks (`git diff <file>` first; stage with a patch file and `git apply --cached`, since
  `git add -p` is interactive and not available). After the commit, `git show --stat HEAD` and read the diff of each shared file
  to confirm nothing foreign landed; if it did, `git reset --soft HEAD~1`, unstage, and redo.
- **No `Co-Authored-By` line** (owner rule). Never push.
- **No production rows**, counts and schema only. Dev checks: `node scripts/db-query.mjs --dev -f <file>`.
- Type check: `NODE_OPTIONS=--max-old-space-size=8192 npx tsc --noEmit --pretty false` (plain `npm run typecheck` runs out of
  memory). Two errors in `lib/club-event-team-bill-coach.ts` and one census failure in `tests/unit/paid-events-switch-guard.test.ts`
  (team-bill files) belong to the other session: report them, do not fix them.
- Words through `/marketing`, family emails and notices through `/legal`. One spelling (`npm run check:spelling`).

---

## Part 1 — `/review`, then commit Session B

### What is on dev, uncommitted (2026-12-11)

Cancel goes ahead while a card payment is disputed; that family's refund waits for the decision. Checked: the type check (only
the other session's errors), 830 related unit tests, focused lint, the spelling and dictionary gates, and
`scripts/online-payments-stage1-dispute-check.sql` (passes on dev; failed at T1 before mig 634). Reviews: `/marketing` (three
words changed), `/legal` (`docs/agents/legal/ONLINE_PAYMENTS_STAGE1_SESSION_B_REVIEW.md`, no MUST, its wordings applied),
`/accounting` (`docs/agents/accounting/ONLINE_PAYMENTS_STAGE1_SESSION_B_REVIEW.md`, no MUST, its lock-order SHOULD applied).

### 1. `/review`
Run `.claude/commands/review.md` on this session's files (list in step 2). Where the risk sits:
- **Migration 634** re-creates three money functions from their live bodies. `online_payment_dispute_apply` must differ from
  the live dev body (584) ONLY by the added sign-up lock: diff it against
  `select pg_get_functiondef(oid) from pg_proc where proname='online_payment_dispute_apply'` on PROD (schema read) to prove it.
  `online_payment_reverse` must differ from 597 only by the lock and the void block.
- The void set: pending with no Stripe id, waiting, by_hand; never succeeded, never a pending one Stripe holds, never
  late_payment. A voided cancel/take-off ends its sign-up; a withdrawal's does not.
- Won after lost reopens only a refund the loss voided (`voided_at >= reversed_at`), once.
- Cancel: the held family gets the held email, and its refund's `emailed_at` stays unclaimed, so a win's send tells them
  "refunded" (`emailIfOwed`); the press's figure and balance line exclude the held amount.
- `sendWaitingRefunds` after a dispute stops blocking: never sends while one is open (`makeClubRefund` asks itself).
- The screens read the dispute without breaking: a failed dispute read shows "on its way", never an error.
- Take off and a withdrawal's yes still refuse over a dispute.
Apply confirmed findings; a change to mig 634 is re-applied on dev and the check re-run. Rerun the type check, the related tests,
`npm run lint:focused -- <files>` and the spelling gate.

### 2. Commit (to `dev`, no push)
**Files** (★ = shared with another session's hunks: stage only this session's):
```
supabase/migrations/634_a_lost_dispute_voids_an_event_refund_not_sent.sql
scripts/online-payments-stage1-dispute-check.sql
supabase/migrations/MANUAL_PROD_STEPS.json            ★ (only the 634 entry; 633 is the other session's)
docs/agents/db/DATA_DICTIONARY.md                     ★ (only the club_event_refunds "since mig 634" sentence)
docs/agents/db/schema-snapshots/*                     (refreshed 2026-12-11; they include the other session's 633 columns: say so in the message, or leave them to that session if it has not applied 633's snapshot yet — check its status first)
lib/club-event-refund-server.ts
lib/club-event-money-server.ts                        ★ (not the team-bill BILL_RW / ReceivedSay / moneyRefusal hunks)
lib/club-event-refund.ts
lib/club-event-refund-words.ts
lib/club-events-words.ts
lib/club-event-signup-views.ts
lib/club-event-signup-server.ts
lib/online-payment-landing.ts
components/admin/kit/club/events/WhosComing.tsx
components/admin/kit/club/events/RefundByHand.tsx
components/admin/kit/club/events/EventPage.tsx
components/admin/kit/club/events/api.ts
components/public/YourEventSignup.tsx
tests/unit/online-payments-stage0.test.ts
tests/unit/board-ready-stage5-p4-refund.test.ts
tests/unit/paid-events-switch-guard.test.ts           ★ (only the EVENT_TICKETS_TERMS_VERSION 2026-12-11 hunk)
tests/unit/public-tournament-sponsors-page.test.ts
tests/unit/team-structure-stage3a.test.ts
docs/agents/legal/ONLINE_PAYMENTS_STAGE1_SESSION_B_REVIEW.md
docs/agents/legal/LEGAL_INDEX.md                      ★ (only its Session B row)
docs/agents/accounting/ONLINE_PAYMENTS_STAGE1_SESSION_B_REVIEW.md
docs/agents/accounting/ACCOUNTING_INDEX.md            ★ (only its Session B row)
docs/projects/archive/ONLINE_PAYMENTS_DEEP_DIVE_PLAN.md
docs/projects/active/ONLINE_PAYMENTS_DEEP_DIVE_STAGE1_SESSION_B_FINISH_PROMPT.md
docs/agents/strategy/OWNER_BRIEF_PROJECTS.json        ★ (only the payments-one-standard line; hand-edited, never re-stringified)
```
Plus any file step 1 changed, named. **Message:** "Online payments, one standard, Stage 1 Session B: Cancel goes ahead while one
payment is disputed" — say what a club and a family see, the mig 634 ORDER (before this code, in the one promote with Stage 0,
Session A and the 2026-12-11 policy versions), the reviews, and that three tests Session A's helper move left failing were
repointed. Then tell the owner the commit hash and hand over part 2.

---

## Part 2 — Session B2: the four follow-ups ruled 2026-12-12

All four were ruled "as recommended" (plan Stage 1, the RULED 2026-12-12 line). Re-open each `file:line` before building.

1. **Payments Terms 2026-12-11 (`/legal` Session B SHOULD 1–3).** The version is frozen but not served, so it is edited in place
   and its sha256 recomputed in `PAYMENTS_TERMS_VERSIONS` (`lib/legal-documents.ts`); no new version. Three passages
   (`lib/legal-documents/payments/2026-12-11.md`, about lines 128, 136-137, 169-171; find them by text): cancelling refunds
   everything the payer paid, except a payment in dispute, whose refund waits for the decision and doesn't go if the payer's
   bank decides for them; a lost event dispute leaves the sign-up on the list, except when a refund was already waiting (the
   sign-up has ended); "no refund while disputed" gains: for an event, Cancel still goes ahead and holds that one refund.
   `/legal` writes the sentences. Update the addendum draft (`docs/agents/legal/drafts/ONLINE_PAYMENTS_STAGE1_ADDENDUM.md`) and
   the `LEGAL_INDEX.md` row; run `tests/unit/legal-*`. **Never touch `2026-12-10.md`** (production's served text).
2. **Lost → cancelled → won reopens the refund (`/accounting` SHOULD 1).** In `club_event_dispute_won` (new migration, next free
   number), also open a `cancel` refund when the event is cancelled, the sign-up is `ended`, no live cancel/take-off refund
   exists, and something is left to refund. A sign-up the club took off after the loss gets no automatic refund: raise a staff
   notice on the win instead ("the payment is back; this sign-up is off the list; refund it if you mean to"; `/marketing`
   words), opening the sign-up. Extend the rolled-back check with both cases.
3. **A withdrawal's refund the loss voided (`/accounting` SHOULD 2).** No automatic reopen (`club_event_refund_open` would refund
   everything left). On the win, a staff notice naming the amount the withdrawal would have refunded, opening the sign-up.
4. **Cancel window balance line (`/accounting` NOTE).** When the window has a disputed row, one line: if you win the dispute,
   that refund also comes out of your Stripe balance. `/marketing` words.

**Also from part 1's `/review` (2026-12-12; plan Session B block, items 5–9; not ruled: put 5 and 8 to the owner as asks at the
start of B2, flexible recommended):** 5. a staff notice when a refund's answer comes back void after Stripe made the refund;
6. the held cancel email's "your payment of $X … in full" (X is the refund, less than the payment after a part refund);
7. check-script cases (voided `waiting`, `late_payment` untouched, a voided withdrawal keeps its sign-up, take-off reopened);
8. the "event still cancelled" rule for the win's reopen, decided once for item 2 and the existing reopen; 9. a
`waits_for_dispute` row in `tests/unit/event-signup-views.test.ts`.

Then: `/accounting` on items 2 and 3, `/legal` on item 1 and the notices, type check, related tests, lint, spelling, dictionary +
`npm run refresh:snapshots` + `MANUAL_PROD_STEPS.json` for the migration. Record B2 in the plan's Session B block, replace the
board line (replace the text, never add to it), and **ask the owner before committing** (same shared-file care as part 1).

**After B2:** Session C of the part 2 build prompt (the refund door on a tournament team's record, the payer line; P2 is still
open and is asked there), then closing Stage 1.
