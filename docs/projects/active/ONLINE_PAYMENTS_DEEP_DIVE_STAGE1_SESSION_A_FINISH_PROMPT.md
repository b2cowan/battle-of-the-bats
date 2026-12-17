# Online payments, one standard — Stage 1 Session A: simplify, review, docs, commit

> Paste this into a fresh session. **The owner's paste is the go to commit to `dev` (never push).** Plan of record:
> [ONLINE_PAYMENTS_DEEP_DIVE_PLAN.md](../archive/ONLINE_PAYMENTS_DEEP_DIVE_PLAN.md), Stage 1, the "Session A built on dev 2026-12-11"
> block. Build prompt that produced the work: [ONLINE_PAYMENTS_DEEP_DIVE_STAGE1_BUILD_PART2_PROMPT.md](ONLINE_PAYMENTS_DEEP_DIVE_STAGE1_BUILD_PART2_PROMPT.md).

## What is on dev, uncommitted (2026-12-11)

Session A of Stage 1 is built and checked: the type check, 1,446 related unit tests, focused lint and the spelling gate all
pass, and the work has had a `/marketing` read and a `/legal` read
(`docs/agents/legal/ONLINE_PAYMENTS_STAGE1_SESSION_A_REVIEW.md`; no MUST; its four SHOULDs applied). In short:

- **C6:** one helper, `lib/money-notice-people.ts`, decides who hears about money on every path (owners + whoever can refund
  that path; events = whoever opens Events).
- **Event alerts:** Payment received (quiet); a refund that didn't reach the family uses the shared pinned
  `card_refund_failed` item (a `clubEventRefundId` branch in `lib/needs-attention.ts`, no new kind, no migration); a bounced
  debit pins `debit_returned`; disputes get the desk copy, the email and the 3-day reminder in event words; withdraw requests
  and their reminder go to the events group.
- **D5:** event alerts open the sign-up (`?signup=`, read by `WhosComing.tsx`); tournament alerts open the team (`&team=`).
- **B16:** an online payment that completes a tournament team's fee calls `announceTeamPaid` (no second host bell, no double
  email to a coach who is also the payer).
- **L1:** the served 2026-12-10 Payments Terms restored byte-for-byte to production's text; Terms, Privacy, Data Terms and
  Payments Terms frozen as `2026-12-11` (provisional) and registered in `lib/legal-documents.ts`.

## Do these in order

### 1. `/simplify`
Run the built-in `/simplify` on this session's files only (list below). Its focus: the new shared helper
`lib/money-notice-people.ts` and the people-lists in `lib/online-payment-landing.ts` that now call it. Also check that
`lib/club-event-card-server.ts`, `lib/club-event-refund-server.ts` and `lib/club-event-move-server.ts` don't each carry their
own copy of "events group + link". **Never change** the frozen files under `lib/legal-documents/*/2026-12-11.md` or
`2026-12-10.md`, or the sha256 values; a change there is a legal change, not a cleanup. Rerun the tests after it.

### 2. `/review`
Run `.claude/commands/review.md` on the same files. Where the risk sits:
- who receives each alert. N1 said: owners + the path's refunders. For events, a failed read must fall back to owners, never
  to nobody;
- the "raised once ever" behaviour of the bounced-debit item and its "emailed / couldn't be sent / no address" line;
- the dispute email must never name a person (Data Terms §12 promise);
- B16 must not send a second receipt or a second host bell;
- `WhosComing.tsx` opening the sign-up from the link exactly once.
Apply its confirmed findings. Rerun the type check (`NODE_OPTIONS=--max-old-space-size=8192 npx tsc --noEmit`; plain
`npm run typecheck` runs out of memory), the related tests, `npm run lint:focused -- <files>`, and
`node scripts/check-spelling-consistency.mjs`.

### 3. `/docs`
Two help passages name who is told about event money: `lib/help-content/org.tsx` around lines 3632 and 3676 (find them
by text, the lines may have moved). They must now say: the club's owners **and** the people the club lets open Events. That
covers payment received, a refund that didn't reach the family, a bounced bank payment, a card dispute and a withdrawal
request. A dispute also goes to whoever can answer it in Stripe. Add nothing the code doesn't do. If `/docs` finds other help that
names "owners only" for event money, fix it in the same pass.

### 4. Commit (to `dev`, no push)
- `git rev-parse --abbrev-ref HEAD` must be `dev`. Stage **explicit paths only**. After committing, run `git show --stat HEAD`
  and confirm only these files landed.
- **No `Co-Authored-By` line** (owner rule).
- **Files to commit** (plus any file steps 1–3 changed, which must be named):
  ```
  lib/money-notice-people.ts
  lib/online-payment-landing.ts
  lib/online-payment-access.ts
  lib/online-payment-words.ts
  lib/online-dispute-email.ts
  lib/club-event-card.ts
  lib/club-event-card-server.ts
  lib/club-event-refund-server.ts
  lib/club-event-refund-words.ts
  lib/club-event-move-server.ts
  lib/club-event-paid-words.ts
  lib/needs-attention.ts
  lib/needs-attention-words.ts
  lib/notification-labels.ts
  lib/team-payment-notices.ts
  lib/legal-documents.ts
  lib/legal-documents/payments/2026-12-10.md
  lib/legal-documents/payments/2026-12-11.md
  lib/legal-documents/privacy/2026-12-11.md
  lib/legal-documents/data-terms/2026-12-11.md
  lib/legal-documents/terms/2026-12-11.md
  components/admin/kit/club/events/WhosComing.tsx
  tests/unit/online-payments-stage1-notices.test.ts
  tests/unit/board-ready-stage5-p4-card.test.ts
  tests/unit/board-ready-stage6-p3b.test.ts
  tests/unit/online-payments-card-dispute.test.ts
  tests/unit/online-payments-paid-twice.test.ts
  docs/agents/legal/LEGAL_INDEX.md
  docs/agents/legal/ONLINE_PAYMENTS_STAGE1_SESSION_A_REVIEW.md
  docs/agents/legal/drafts/ONLINE_PAYMENTS_STAGE1_ADDENDUM.md
  docs/projects/archive/ONLINE_PAYMENTS_DEEP_DIVE_PLAN.md
  docs/projects/active/ONLINE_PAYMENTS_DEEP_DIVE_STAGE1_BUILD_PROMPT.md
  docs/projects/active/ONLINE_PAYMENTS_DEEP_DIVE_STAGE1_BUILD_PART2_PROMPT.md
  docs/projects/active/ONLINE_PAYMENTS_DEEP_DIVE_STAGE1_SESSION_A_FINISH_PROMPT.md
  docs/projects/active/ONLINE_PAYMENTS_STAGE1_O04_DRAWING.html
  lib/help-content/org.tsx   (only if /docs changed it)
  ```
- **Leave out, they are other sessions' work:** `lib/club-event-team-words.ts` (the team sign-up "⋯" change) and
  `docs/agents/legal/drafts/PAYMENTS_TERMS_EVENTS_ADDENDUM.md` (the 12-10 paid-events note). ⚠ Before staging the shared
  files (`LEGAL_INDEX.md`, the plan, `lib/online-payment-words.ts`, `lib/notification-labels.ts`, `lib/help-content/org.tsx`),
  `git diff` each one. If a hunk isn't Online payments Stage 1, commit around it (`git apply --cached` of your hunks only).
  Never commit another session's hunk.
- **Board line:** change the Online payments project's line in `docs/agents/strategy/OWNER_BRIEF_PROJECTS.json` by hand
  (never re-stringify). Replace its old text: Stage 1 Session A committed `<hash>`; Session B next; the release order below.
  That file has other sessions' edits: commit only your line's hunk.
- Message subject: `Online payments, one standard, Stage 1 Session A: one set of alerts, and the new policy versions`. Write
  the body in plain words, as the recent commits do: who is told now, the event alerts, links that open the row,
  the coach's fee-paid message, the restored and new policy versions, the two reviews, the release order. Record
  positive facts only (no "not on prod").

## Carry into the hand-off, unchanged

- **Release order (binding):** Stage 0's code (`039ee4f5a`), this commit and the `2026-12-11` policy versions reach
  production in **one** promote, renamed to that day (same text, same sha256). Before it, count connected live clubs on
  production (counts only; the addendum's "Before this can be published" item 4). **Above 0: stop and ask the owner.**
  Those owners need the §13 email 30 days ahead, and card-priced event sign-ups switch off for them until they agree
  again.
- **Owner question, still open:** `/legal` recommends folding the §10 sentence into the `2026-12-11` Payments Terms: *"We will
  not delete an organization while money is still in motion: an open dispute (including a bank's question about a payment),
  or a bank debit still clearing."* It is true in the code today, and the version isn't served yet, so it costs no second
  agreement. **Do not fold it in without his yes.** If he says yes: edit the file, recompute its LF-normalised sha256,
  update `PAYMENTS_TERMS_VERSIONS`, and rerun `tests/unit/legal-*`.
- **L4 (report only):** a payer with no email is stamped "receipt sent" and never retried
  (`lib/online-payment-receipt.ts:65-78`). It is for Stage 2 or the owner; this session doesn't fix it.
- The dev server needs one restart for the new files. Ask the owner; stop only a server this session started.
- Nothing seen in a browser yet; every alert is proven by tests only. Next is **Session B** (part 2 prompt).

## Rules that hold
Production is read as counts and schema only. Words go through `/marketing`, emails and notices through `/legal`. Never write
"5 to 10 business days". Write the hand-off in product-owner voice.
