# Online payments, one standard — build prompt, Stage 5 follow-up: the seven calls

**Paste into a fresh chat, one session at a time:**
"Execute docs/projects/active/ONLINE_PAYMENTS_DEEP_DIVE_STAGE5_FOLLOWUP_BUILD_PROMPT.md, Session A" (money safety and one
alert link), then B (the sponsor deal's words). **Both are built:** Session A on dev 2026-12-16 (`8e8bbd29a`, records `79dc71a5b`, walk §683), Session B on dev 2026-12-16 (walk §684).

**Where this starts (written 2026-12-16).** Stage 5 is built and committed (Sessions A `2ed19dec1`, B `2ad264194`, C
`4a9ce69b9`). Session C found seven gaps and put them to the owner, who ruled the same day, all as recommended (ledger §682,
plan §2 Stage 5 "Session C findings"):

| Call | What | Ruling | Here |
|---|---|---|---|
| 1 | The sponsor refund retry asks Stripe again with no check of the switch or an open dispute | Build: wait on both, as the other three paths do | Session A |
| 2 | A sponsor refund Stripe accepted is never read again a day on | Build: the day-on re-read the other three have | Session A |
| 3 | A tournament "refund didn't reach the card" alert opens the teams list | Build: open the team | Session A |
| 4 | A sponsor's dispute sends no email or 3-day reminder | **Leave** (a sponsor is a business; the deal page is enough) | done: parity cell `exempt` |
| 5 | The sponsor deal's staff words were never ruled into the standard | Build: bring them in, words chosen by `/marketing` | Session B |
| 6 | No Payouts pointer on the Sponsorships screens | **Leave** | done: parity cell `exempt` |
| 7 | A database blip while a payment lands loses it silently | Build: let Stripe send it again | Session A |

**Plan of record:** [ONLINE_PAYMENTS_DEEP_DIVE_PLAN.md](../archive/ONLINE_PAYMENTS_DEEP_DIVE_PLAN.md) §2 Stage 5, §3.5 (D4, D7 to D11,
D13, D19, D22, D23, D28). Board: `payments-one-standard`. **The parity test** (`tests/unit/online-payments-parity.test.ts`)
already holds each of calls 1, 2, 3 and 5 as a `gap` cell whose probe fails the day the gap closes: when a call is built, that
test goes red and asks for the cell to become `kept` with a probe. That is the definition of done for each.

## What every session keeps to

- One shared `dev` working copy: `git log -5 --oneline` and `git status --short` first; stage **only your own hunks**, explicit
  paths; after a commit, `git show --stat HEAD`. **Re-open every `file:line` below** (read 2026-12-16) before relying on it.
- **Keep clear of other sessions' uncommitted files.** On 2026-12-16 these included the Stage 4 follow-up set
  (`TeamPayments.tsx`, `TeamRecord.tsx`, the tournament payments route, `lib/hand-refund-words.ts`,
  `lib/club-event-team-bill-words.ts`, `PaymentWindow.tsx`, `PaymentsList.tsx`, `PayoutsList.tsx`, the Ledger page), a line in
  `lib/online-payment-words.ts` (`LEAVING_WORDS.cancelled`, account closing) and `components/public/SponsorDealContent.tsx`. Where
  an item touches one, leave that hunk and list it in the close note. Files shared with another session's lines (the plan, the
  ledger, the board, `lib/online-payment-words.ts`): build the commit copy from `git show HEAD:<file>` plus your change
  (`git hash-object -w` + `git update-index --cacheinfo`), and rebuild it right before committing (HEAD moves). The board JSON
  is hand-formatted: string edits, never re-stringify.
- Ask before any commit. Board line in the same commit as the work (replace its text). No Co-Authored-By line.
- No production rows (counts and schema only). Nothing here should need a migration; if one does, take the next free number
  at build time, a `MANUAL_PROD_STEPS.json` entry, dictionary and snapshots in the same unit of work.
- **Disagree out loud.** If the code says a call is wrong or already done, say so and stop before building it.
- Money paths: **`/accounting` reads call 2 and call 7 before they are built** (call 2 books a refund; call 7 changes what
  the webhook answers). `/review` at the high-risk tier after Session A; standard after Session B.
- Traps the last three sessions hit: the full unit suite fails on other sessions' uncommitted work (on 16 Dec:
  `online-payments-stage1-o04`'s TeamRecord pin and `board-ready-stage6-p3b`'s SponsorDealContent pin), so `verify:changed`
  stops at `npm test`: run its other steps directly and confirm each failure names none of your files. `check-dot-joins`
  fails an edited dotted line even when its output is unchanged. **`functionBody` in `tests/unit/_source-code.ts` runs an
  exported function's body on into the next function**: read an exported function with
  `between(code, 'function NAME(', '\n}\n')` (the parity test's `bodyOf`, stage5-shared's `ownBody`).

## Session A — money safety and one alert link (calls 7, 1, 2, 3)

| # | Item | Where (read 2026-12-16) | Notes |
|---|---|---|---|
| A1 | **Call 7: a read that failed is not "no such payment"** | `landCheckoutSessionInner` `lib/online-payment-landing.ts` ~:1066–1073: `const { data } = await supabaseAdmin.from('online_payments')…maybeSingle()` ignores `error`, so a database blip answers `'unknown'`; the Connect webhook (`app/api/payments/connect-webhook/route.ts` ~:55) then answers received, marks the event processed, and Stripe never sends it again | Throw on `error` (a message that says the landing will retry, like `teamNoLongerAccepted`'s) so the webhook's catch answers 500 and Stripe retries. **Every other caller already catches** (read 2026-12-16): the sponsor poll `app/api/public/sponsorship/[token]/pay/route.ts` ~:96, ~:102; the events return page `app/[orgSlug]/events/[eventSlug]/your-sign-up/[token]/page.tsx` ~:64; `lib/bank-debit-overdue.ts` ~:49; `lib/pay-return.ts` ~:34; inside the landing ~:374 (the expired-page path, which the webhook's catch covers). Confirm each again. **Then census the same flaw on the webhook's other paths** with a helper (`applyRefundEvent`, `returnDebit`, `reverseDebit`, `applyCardDispute`, `bookDisputeFee`, `expireCheckoutSession`, and the first read of `landLeague`, `landEvent`, `landSponsorship`): a first read whose `error` is dropped so that a blip reads as "nothing to do". Fix those on the webhook path the same way; list the rest. The L3 staff report (`lib/paid-page-no-record.ts`) stays as built: after this, it fires only for a true "no record". Test: source pins that each fixed read throws on `error`, and the webhook still answers 500 from its catch. |
| A2 | **Call 1: the sponsor retry waits on the switch and an open dispute** | `sweepStuckSponsorRefunds` `lib/online-payment-landing.ts` ~:2937, the `refundToCard` re-ask ~:2963; the pattern to copy is `sweepStuckCardRefunds` ~:2862 (`const asking = onlinePaymentsOn();` and `if (!asking \|\| (await disputedPayments([op.id])).size) { waiting++; continue; }`); events do the same in `makeClubRefund` (`lib/club-event-refund-server.ts`, `if (!onlinePaymentsOn() \|\| (await disputedPayments([r.online_payment_id])).size) return null;`) | Only the re-ask waits; finding a refund Stripe already made and settling it does not (that is money already gone). **Check first:** a sponsor's card dispute is written by `applyCardDispute` → `afterSponsorDispute` (~:2794), so `disputedPayments` (`lib/refund-guard.ts`) should see it; confirm it reads the same rows for a sponsorship payment. The press itself asks Stripe live (`refundSponsorCard`: `refundBlockedByDispute(await listDisputes(…))`); say whether the sweep should use our rows or Stripe's, and why. Add `waiting` to the sweep's answer; the daily job's audit step records it. |
| A3 | **Call 2: a sponsor refund Stripe accepted is read again a day on** | the same sweep; the pattern is the second half of `sweepStuckCardRefunds` (~:2912–2925: pending, `stripe_refund_id` set, older than a day → `retrieveRefund` → settle when no longer pending); `settleSponsorRefund` ~:2515 is the sponsor's settle (once-only on its own stamps) | Read `club_sponsor_deal_refunds` with `status = 'pending'`, `stripe_refund_id` set, `created_at` over a day old, at most 50, oldest first; `retrieveRefund` on the payment's account; `settleSponsorRefund(row.org_id, row.id, refund)` only when Stripe's status is no longer `pending`; a read that fails waits for tomorrow. **`/accounting` reads it first** (a succeeded one books the refund and its credit note). Confirm a settle reached twice (the webhook's late event and this re-read) books once. `catchUpStripeSponsorRefunds` handles only refunds made in Stripe (`origin 'stripe'`): leave it. |
| A4 | **Call 3: the tournament "refund didn't reach the card" alert opens the team** | `refundFailed` ~:1645 (link ~:1656) and `teamPartRefundFailed` ~:1933 (link ~:1946) build `/{org}/admin/tournaments/registrations?tournamentId=…`; `teamRefundFailedWords` ~:1627 returns no `team_id`; `recordHref` ~:238 already builds the team's link (`&team=`) and is what the debit notice, "Payment received" and `raiseSendBackFailed` use | Return the team id from the words helper (or read it where the notice is raised) and link through `recordHref(org, { tournament_id, season_id: null, team_id })`. A payment whose team is gone keeps the list link. Staff-visible: one short walk box (below). |
| A5 | **The parity test and the guards** | `tests/unit/online-payments-parity.test.ts` rows D5 (tournament), S4 and S5 (sponsorship); `tests/unit/online-payments-stage5-shared.test.ts` C10 (c) (`assert.doesNotMatch(SWEEPS.sponsorship.body(), /retrieveRefund\(/)`) | Each turns red when its call is built: make each cell `kept` with a probe on the new code, and turn the stage5-shared line into the positive match its comment names. Add a pin for A1. |

**Close Session A:** guards green; `npm run verify:changed`'s steps; `NODE_OPTIONS=--max-old-space-size=8192 npx tsc --noEmit`;
`/review` (high). `/docs`: not needed (no step a customer follows changes). **Walk:** 3 to 5 boxes, as a Claude Artifact with
a Copy-summary button and exact logins (fixture password per memory): a tournament card refund that fails (Stripe's test card
for a refund that fails, `4000 0000 0000 5126`; check Stripe's test-card page first) raises the alert, and the alert opens
**that team**. Calls 1, 2 and 7 cannot be walked (they need a crash, a lost Stripe message or a database blip): the proof is
the tests, and the reply says so plainly. Record "follow-up Session A built" in the plan, the ledger (§682 or a new entry for
the walk) and the board line.

## Session B — the sponsor deal's words join the standard (call 5)

**`/marketing` first, before any code.** Give it the rows below and the kept forms; it returns the words (it may keep a
sponsor-specific form where the standard's word would be wrong for a business, and says why). Customer-visible: the club's
staff and the sponsor read these.

| Row | Today (sponsor deal) | Kept form elsewhere | Where (read 2026-12-16) |
|---|---|---|---|
| D7 refund in progress | staff chip "Pending" (the sponsor's own page already says "Refund on its way to the card") | "Refund on its way" (`PAY_STATE_WORDS.refundOnItsWay`, `lib/pay-state-words.ts`) | `lib/club-sponsorship-deal-words.ts` ~:686 `chipPending`; read at `components/admin/kit/club/sponsorships/DealPaymentWindows.tsx` ~:118 |
| D8 taken back | chip "Taken back"; line "The sponsor's bank took this payment back. The deal is owing again." | "Taken back by the bank" (`PAY_STATE_WORDS.takenBack`; a sponsor pays by card only, so no "Returned by the bank") | `club-sponsorship-deal-words.ts` ~:690–691; `DealPaymentWindows.tsx` ~:160, ~:210 |
| D9 recording a hand payment | "Record a payment", "Record payment", "How it was paid" ("Date received" is kept) | "Mark received", "Date received", "How" | `club-sponsorship-deal-words.ts` ~:404, ~:410, ~:415 |
| D11 an online payment on a staff row | "Card, Visa •••• 4242" | "Online, card" (the card after it, as the tournament row: "Online, card · receipt 1042") | `paymentHow` `lib/club-sponsor-invoice.ts` ~:255, read at `DealPaymentWindows.tsx` ~:151, ~:221. ⚠ `paymentHow` may also print on the sponsor's invoice (a tax document): check every caller and change **only the staff row** unless `/marketing` and `/accounting` both say the invoice should change too |
| D13 the questions line | emails: "Questions? Reply to this email, or write to {email}." / "…contact {name} at {email}."; page: "Questions? Contact {club} before you pay." | `payerQuestions` (`lib/online-payment-words.ts`): "Questions? Write to {contact}." | `club-sponsorship-deal-words.ts` ~:474 (`email.questions`), ~:579 (`owingSubOther`); sent from `lib/sponsor-invoice-email.ts` ~:53, ~:149 |
| D19 record days | staff rows never show the year; the sponsor page always does | `formatRecordDay` (`lib/timezone.ts`): the year when it is not this year (W3) | `club-sponsorship-deal-words.ts` ~:15–16 (`day`, `dayYear`); `DealPaymentWindows.tsx` ~:156, ~:206 |

Also for `/marketing`'s same glance (each a ruled word drifting, found 2026-12-16): the house-league pay-link hint "Opens their
sign-up page to pay by card" (`lib/house-league-money-words.ts` ~:284; ruling (iii) drops "by card" where the page may offer
bank debit) and the help hub's "Let teams pay online by card" (`app/[orgSlug]/admin/help/page.tsx` ~:192,
`app/platform-admin/help/page.tsx` ~:149); and, if the Stage 4 follow-up is committed by then, the event team bill's "Still
due" row label (`lib/club-event-team-bill-words.ts` ~:225).

Build: the words through the shared block where it is the same word (`PAY_STATE_WORDS`), the sponsor's own words file
otherwise; grep for the old spelling and its other uses first (one spelling everywhere, `npm run check:spelling`); a dotted line
edited needs its `dot-join-ok` reason or stays as typed. Turn the parity test's sponsorship cells for D7, D8, D9, D11, D13 and
D19 from `gap` to `kept` with value probes. **`/docs`**: the sponsorship help articles if any name the old words. **`/legal`**:
only if the email's questions line changes what a sponsor is told about replying. **Walk:** 6 to 8 boxes as a Claude Artifact
with a Copy-summary button and exact logins: a sponsor deal with a card payment, a refund on its way, a refund done, a hand
payment recorded, and the sponsor's email. `/review` (standard). Record "follow-up Session B built" in the plan, the ledger and
the board line.

## After both sessions

The project's remaining stage is A9 (who pays the fee per tournament, season or event), ruled for later with its own drawing
round. Production: 631, 632, 634, 635, 637, 640, 646, 647, 654, 655, then the code, with the new Payments Terms (nothing in this
follow-up should add to that list).
