# Our fee record — PM Brief

> **CLOSED by the owner 2026-12-08 ("close all three").** Built and on production; the "Planning" status below is history.

> Plan: [OUR_FEE_RECORD_PLAN.md](OUR_FEE_RECORD_PLAN.md) · Status: Planning, no build until the owner says go (2026-12-05)

**What it does:** Every time a family pays a club online, FieldLogicHQ keeps a fee. This adds our own permanent record of each of those fees, written the instant the payment lands: how much we kept, which province or country it was taxed in, the rate, and the GST/HST sitting inside the fee. When we give a fee back (a family's late payment we refund), a second record notes that, on its own date. Nobody outside FieldLogicHQ sees or touches it; the owner gets one read-only page of it.

**Why it matters:** We are registered for GST/HST, and Stripe's own tax tool does not see the fee we keep on each payment. This record is the only thing the tax return can be built from. Without it, the first real club that connects payouts would produce fees with no tax figure behind them, which can't be filled in later without guessing. It was ruled "before any club takes a first live online payment", and paid club events, the next big thing, can't open until it exists.

**Who benefits:** The owner and the accountant (the return and its six-year paper trail). No club, coach, family or tournament organizer sees any change. Not plan-gated: it sits under every plan that can take an online payment.

**Expected impact:** Nothing visible to customers changes. The owner gains: a month-by-month page by province (fee, tax inside it, fee less tax, credits), a spreadsheet export, and a "payments with no record" count that must read zero. The owner's hold on the first real club can then be lifted for this reason.

**Priority:** High, and the gate on going live. Production has 0 connected clubs and 0 online payments today, so nothing is late; it must simply exist before the first one. It is small and invisible, so the risk is in getting the tax right, not in the screens.

**Success criteria:**
- Every paid payment, from tournament teams, house league sign-ups, sponsor cards and club events, has exactly one fee record; none has two.
- A fee given back has a matching credit record on its own date; a fee we keep (every club refund) never gets one.
- Tax inside the fee matches the club's billing province (13/113 Ontario and so on, US 0), worked once per fee with one rounding.
- A payment never fails to land because our record couldn't be written; it is flagged for the owner instead.
- The owner's "paid with no record" count reads 0 on dev after a scripted payment per source.
- `/accounting` has signed off on the plan and, after the build, on the result.

## What the owner is asked to decide (details in the plan)
1. How to treat a bank debit that fails before it clears (no money ever landed, so nothing to record: recommended).
2. A fee row and a credit row for the late-payment refund (recommended: both).
3. Whether the family's payment goes through if our record can't be written (recommended: yes, flagged).
4. May I add one "no record" line to the daily health check (needs a separate yes).
5. Owner's report now, or later (recommended: now).
6. Its own line on the board (recommended: yes).
7. What holds the first real club: this record only, or also the fee statement, the accountant's answer and the January CRA check.
