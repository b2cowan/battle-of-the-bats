# Online payments, one standard — build prompt, Stage 4: the treasurer's view

**Paste into a fresh chat, one session at a time:**
"Execute docs/projects/active/ONLINE_PAYMENTS_DEEP_DIVE_STAGE4_BUILD_PROMPT.md, Session A" (the books), then B (the Online
payments list and the payment window), then C (the Ledger and the refund windows), then D (help, walk, close).

**Where this starts (written 2026-12-14).** Stage 3 is closed (walk §670 passed 45 of 45). Stage 4 was drawn and **ruled the
same day: all seven asks as recommended** (owner: *"i agree with all of your recommendations in the stage 4 drawing"*).
Drawing: https://claude.ai/artifact/8edP3LVSSPr9rkv35Nuiwg, saved copy
[ONLINE_PAYMENTS_STAGE4_DRAWING.html](ONLINE_PAYMENTS_STAGE4_DRAWING.html). **Build to the drawing**: open its tab beside the
screen you are changing. The plan carries every proposal and ruling in words, so it reads without the page.

**Plan of record:** [ONLINE_PAYMENTS_DEEP_DIVE_PLAN.md](../archive/ONLINE_PAYMENTS_DEEP_DIVE_PLAN.md) §2 Stage 4 ("Drawing round" and
"RULED 2026-12-14"), §3.1 B10 and B18, §3.2 L5 and L6, §3.4 gaps, §3.5 D25 to D27, §4 Fact 3. Design decisions log entry
2026-12-14 ("The treasurer's view").

## What every session keeps to

- One shared `dev` working copy: `git log -5 --oneline` and `git status --short` first; stage **only your own hunks**, explicit
  paths; after a commit, `git show --stat HEAD`. Other sessions commit daily: **re-open every `file:line` below** (read
  2026-12-14) before relying on it.
- Ask before any commit. Change the board line in the same commit as the work (replace its text; never add to it).
- No production rows (counts and schema only). A migration takes **the next free number at build time** (645 was the
  highest on 2026-12-14, held uncommitted by another session) and gets a `MANUAL_PROD_STEPS.json` entry; dictionary and
  snapshots in the same unit of work (`docs/agents/db/DATA_DICTIONARY.md`, `npm run refresh:snapshots`).
- New customer words go through **`/marketing`** first (the drawing's sentences are drafts), and are copied verbatim into a
  "Stage 4 kept sentences" block in the plan. `npm run check:spelling` stays clean. Times via `formatTime()`; stored days via
  `formatStoredDate`; a record carries the year; a payment or refund amount shows cents (W4).
- **Books changes go through `/accounting` before they are built** (Session A step 1). Plan §4 Fact 3 says so for A4.
- **`/legal`:** the new list shows only what the Payouts list already shows (team, children's names, sponsor; an event is
  "Sign-up, N people", never a name). If a build wants to show anything more about a person (a payer's email, an event name),
  stop and take it to `/legal` first.
- Release order: production still needs **631, 632, 634, 635, 637, 640** in order, with the new Payments Terms. Stage 4's
  migrations go after them. Do not push anything to fix it.

## Session A — the books (one migration, figure and type rules, no new screens)

**Before you build**
1. Take to **`/accounting`**, in one message, and apply what it rules:
   - **A4 (B10, D25):** every refund lowers Collected. The reading is: the book lines do not change; the *figures* net a
     tournament's and an event's refund against the income it returns, on the house league pattern (`isFeeRefund`,
     `lib/club-money-figures.ts` ~:650–655, applied ~:828). Ask it to confirm exactly which lines net: the refund of the
     entry or ticket amount does; processing-fee lines stay spending; an event's GST/HST line back is counted nowhere (as the
     sponsor case); a "processing fee refunded" line to a family who paid the fee is the open one, ask.
   - **S1 (ruled (a) 2026-12-12):** `docs/agents/accounting/ONLINE_PAYMENTS_STAGE1_SESSION_C_REVIEW.md` ~:28. For a payment
     that never landed where the **club** paid the fee, the refund posts one "Payment processing" line for `fee_amount`,
     under M1's book test. Today `online_payment_refund_land` (latest in mig 637, ~:53–55) posts only when
     `fee_refunded > 0`, which is the family-paid case.
   - **L5:** `online_payment_cost_out` (latest mig 581 ~:336; first 501 ~:189–193) tests `tournament_fee_book_on()` as it is
     now. Use 637's test: book the cost only when the payment's receipt is in the book, or the book is on.
2. **B18 hand-off (Ask 7):** add one item to the Board Ready plan's team sign-ups list (find it from `BOARD_READY_PLAN.md`
   and the board line "team sign-ups"): *the Overview's Owed to the club adds the teams' event-ticket bills, as Coming due
   lists them* (`lib/club-band-view.ts` `owedToTheClub` ~:96–115 and `lib/club-budget-report.ts` ~:952–954 read
   installments only; `app/api/admin/accounting/coming-due/route.ts` adds team bills). Point it at drawing tab 8 as the
   agreed figure (same caption words, the teams half grows). Don't build it here.

**Build**

| # | Item | Where (read 2026-12-14) | Notes |
|---|---|---|---|
| A1 | **S1 + L5**, one migration | re-create `online_payment_refund_land` from mig 637 and `online_payment_cost_out` from mig 581 | Fixture cases in `scripts/online-payments-stage0-check.sql`: never landed + club pays + book on → one Payment processing line; book off → no line, no new ledger or shelf; a Stripe extra on a payment whose income was never booked → no line. The refund window's confirm line for that case takes `/marketing`'s version of "The {fee} processing fee comes out of your balance and goes in the book as one line" (`OnlinePaymentWindows.tsx` ~:378, gated on `postsToBook`). |
| A2 | **A4**, the figure rule | `isFeeRefund` in `lib/club-money-figures.ts` | One predicate, read by the BvA band, the Statement, Months, Against last year, the Overview year table, the Budget tab's Collected and the board export. Widen it to the tournament refund and the event refund lines `/accounting` names. Cash on hand and the year's net must not move: assert both in a test over a fixture year. |
| A3 | **D26**, the Type rule (Ask 3 A) | `lineType` and `LINE_TYPE_WORD` in `lib/club-ledger.ts` ~:63–113 | Everything a program's online money writes (receipt, refund, processing fee, fee given back, Stripe extras, an event's GST/HST back) takes that program's type. New types **Event tickets** and **Sponsorships** (words through `/marketing`). Find each line's source from the writers (tournament: mig 358 ~:358–457, 501; house league: mig 374 ~:265–377; events: mig 581 ~:298–324, 589 ~:276–300; sponsor: mig 530) — a line that can't tell its program from its row is a finding, not a guess. The Ledger export's Type column follows. |
| A4 | **The late event fee-return can record "kept"** | `lib/our-fee-record.ts` (`feeReturnWords` ~:305) and its platform-admin door | When Stripe shows none of our fee returned, record "0, kept" (ruled S0-6) instead of refusing, so the row leaves the owner's list and the return export opens. Platform admin only. |

**Close Session A:** guard test `tests/unit/online-payments-stage4-books.test.ts` (the figure rule per path, the Type rule per
line kind, Cash on hand unchanged); run the SQL fixture on dev; `npm run verify:changed`; `NODE_OPTIONS=--max-old-space-size=8192
npx tsc --noEmit`; `/review`. Record "Session A built" in the plan; board line in the same commit. Ask before committing.

## Session B — the Online payments list and the payment window (tabs 2 and 3)

**Before you start:** `/marketing` takes every new sentence in tabs 2 and 3 (the band's labels and captions, the status words
that are new, "Sign-up, N people", the window's section names, the footnote "Refunds are made from the team's record by
tournament staff" per program, "Open the payment"). Status words come from the Stage 2 vocabulary; don't invent one.

| # | Item | Where (read 2026-12-14) | Notes |
|---|---|---|---|
| B1 | **The tab** (Ask 1 A) | `lib/admin-kit-nav.ts` ~:803–805 (`payouts`, "Payouts", shown with `hasPayouts`); page `app/[orgSlug]/admin/accounting/payouts/page.tsx` | Label **Online payments**; keep the route and id (bookmarks and the bank check's link keep working). A view pill (`components/shared/ViewPills.tsx`, as Coming due uses it): **Payments** first, **Payouts** = today's `PayoutsList.tsx` unchanged. Same gate as today (ever connected, not suspended; `canOpenModule(module_accounting)`). |
| B2 | **The read** | new `lib/online-payments-list.ts` + an Accounting route | One read over `online_payments` for the org, all four flows, in the dates and Program on screen, with: payer (the Payouts list's Who rule: `childrenWho`, team name, sponsor; an event "Sign-up" with its count), what it was for, how, amount, refunded total, fee and who paid it, status, receipt number. Reuse `lib/online-payouts.ts` and `lib/online-payouts-map.ts` for payer and payout facts; reuse the Stage 2 status words; don't build a second "who" or "status" rule. `lib/platform-online-payments.ts` reads across payments for platform staff: borrow its shape, never its gate. |
| B3 | **The list** | new component beside `components/admin/kit/club/money/PayoutsList.tsx` | Drawing tab 2 exactly: joined band (`MoneySummaryBand`) above the toolbar, following Date and Program only; toolbar Search payments… · Program · Status · Date (the Ledger's date pill, opens on This month) · Export (`ExportMenu`, Excel then CSV); columns Paid on · Payer · For (program caption) · Amount · Refunded · Fee · Status (`RepChip`) · Receipt · chevron; pager under the table. Phone: two-up band, view pill + one Filter button, rows (what · when caption, amount and chip at the end). Export columns: Paid on, Payer, Program, For, How, Amount, Refunded, Fee, Who paid the fee, Status, Receipt, Payout sent, Payout arrives, totals under. |
| B4 | **The payment window** (tab 3) | `KitDialog` | Facts; **In payouts** (each payout the payment and its refund went out in; door to that payout in the Payouts view); **In the books** (each line it wrote; door to the Ledger at that line). The payout ↔ book-line index lives in `lib/online-payouts-map.ts` ~:57–93 ("Bank check only" today): lift it into a shared read rather than copying it. No refund button for anyone; "Open the {team/registration/sign-up}" only for people who can open that record; a disputed payment shows `DisputeBlock` read-only. A club whose book is off for that program reads "Not in a book" with the reason. |
| B5 | **Doors back** (Ask 2 A) | `PayoutsList.tsx` ~:260–286 (opened payout lines, plain today) | Each line gains one chevron and opens the payment window. (The Ledger's door is Session C.) |

**Close Session B:** guard test (the read's gate; an event payment never carries a person's name; the band ignores Search and
Status; every flow appears), checks as Session A, `npm run check:layout -- --changed` on the new view at 361, 768 and 1440 (if
the test sign-ins have expired, ask the owner before renewing them: it signs everyone out), `/simplify` (a new read and a lifted
index) then `/review`. Record "Session B built"; board line. Ask before committing.

## Session C — the Ledger and the refund windows (tabs 5, 6 and 7, and tab 3's Ledger door)

**Before you start:** `/marketing` takes the closed-year sentence (one sentence, the record's own word: this sign-up, this
registration, this team's payment), the book line's "Sent {day}" caption, "Refund…" and its window, and the typed-in-twice line
(tournament and house league versions).

| # | Item | Where (read 2026-12-14) | Notes |
|---|---|---|---|
| C1 | **Type filter** (tab 5) | `app/[orgSlug]/admin/accounting/ledger/page.tsx` (strip ~:336–372; types ~:77, 279–281) | Takes Session A's types. Event tickets and Sponsorships list only when they have lines in the dates on screen, as the program types do. Balance still leaves on a narrowed Type (~:269–275). |
| C2 | **The Ledger line's door** (tab 3) | `LineWindow` in `components/admin/kit/club/money/LedgerWindows.tsx` ~:467 | A line an online payment wrote gains "Online payment: Receipt N" with Open the payment (Session B's window). The Ledger's search finds a receipt number (`lib/ledger-format.ts` `ledgerSearchWords`). |
| C3 | **Closed-year hand refund** (Ask 4 A, tab 6) | house league `lib/league-fee-paid.ts` ~:107–112, :157–158 (refuses today) and its window `EndWindow.tsx` ~:150–167; events `RefundByHand.tsx` ~:117–164, `lib/club-event-refund-server.ts` `markRefunded` ~:655–672, book day via `club_sponsor_book_day` (mig 530 ~:258–265) | Rule: the record keeps the real day; the book line goes on today with "Sent {day}" in its detail; the window says so under the date as soon as the date falls in a closed year (`lib/club-fiscal-year-server.ts` and the client's closed-through read), button unchanged. House league stops refusing: its record and its book line must be able to carry different days (read the writer before deciding; a migration if the line's day is set in SQL). Events keep their book behaviour and gain the sentence. The Ledger's Add an entry keeps refusing (`ClosedDayField`). |
| C4 | **Tournament hand refund** (Ask 5 A, tab 6) | `app/[orgSlug]/admin/tournaments/registrations/components/TeamPayments.tsx` (hand row pencil and edit form ~:453–473; Remove ~:272–278), `lib/team-payments-server.ts` | **Refund…** in a hand payment's edit form, beside Save/Cancel, Remove kept. Window: Amount (up to what was paid less earlier refunds), Sent on, How (e-transfer, cash, cheque, other). Writes a refund against that payment and a "Refunds" line in the tournament's book (Tournament fees type), under C3's closed-year rule. What the team owes is worked out from its fee and what it kept. Who: the people who can record a hand payment there today. Check the other session's 12-14 change to this file ("View the payment") before editing. Likely a migration (a refund row, or a kind on the payment row): `/accounting` reads it, as in Session A. |
| C5 | **Typed in twice** (Ask 6 A, tab 7) | `AddEntryWindow` in `LedgerWindows.tsx` ~:257–366 (`FiledUnderField` ~:353) | One line under Filed under, only for Money in on a tournament's or a season's book filed under the item that program writes by itself. No refusal, no confirm, no amount matching. |

**Close Session C:** guard test (the closed-year sentence shows on all three paths and the book line lands on today; Add an
entry still refuses; the tournament refund writes one book line; the typed-in-twice line's conditions), checks, `check:layout
-- --changed` on every window touched, `/review`. Record "Session C built"; board line. Ask before committing.

## Session D — help, walk, close

`/docs` last, in the existing help shape with `keywords` and `searchText`: the Online payments tab (the tab's new name
everywhere help says "Accounting › Payouts"; the Payments view; the payment window), the refund rule (`tournaments.tsx` ~:1182 and
~:1341, `accounting.tsx` ~:112: "lowers Collected"), the Ledger's new types, the closed-year sentence, the tournament hand refund,
the typed-in-twice line. Then `verify:changed`, the raised-heap typecheck, `check:layout -- --changed`, `/review`, and one
**owner walk** (a checkable Claude Artifact with a Copy-summary button and exact logins, each checked to sign in before it is
written) with a ledger section and the board line. Dev Club Org (`owner@dev.local`) took card payments in Stage 3's walk, but
Stage 2 found **no club on dev takes house league payments online**: before writing the walk, read on dev which paths each
club's payments cover, and either seed the missing path's fixtures or name what the tests prove instead, as an owner call.
Ask before committing.

## Still open (not Stage 4's work; each has a home)

- **B18** (Owed to the club and event-ticket bills): the team sign-ups session (Board Ready), handed over in Session A.
- **`/accounting` S3:** a refund made in Stripe's dashboard first may leave the row reading "to refund": a report-only check on
  dev before anything is built.
- **Stage 5:** C1, C4, C5, C7 (L7), C9, C10, Lead 3, and the parity test.
- **A9:** who pays the fee per tournament, season or event: later, its own drawing round.
