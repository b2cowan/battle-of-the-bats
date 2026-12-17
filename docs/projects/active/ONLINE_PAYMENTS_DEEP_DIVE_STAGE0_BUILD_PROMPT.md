# Online payments, one standard — build prompt, Stage 0: money safety

**Paste into a fresh chat:** "Execute docs/projects/active/ONLINE_PAYMENTS_DEEP_DIVE_STAGE0_BUILD_PROMPT.md"

**The go:** on 2026-12-11 the owner read the deep dive's findings page and ruled all ten calls as recommended, marked
Stage 0 **"Go"**, and ruled "Write it up as a plan of record with a board line, **Stage 0 first**" (plan §1). Stages 1 to
5 are ruled Go as well; each gets its own prompt when Stage 0 closes. Build nothing from them here.

**Plan of record, read before anything else:**
[ONLINE_PAYMENTS_DEEP_DIVE_PLAN.md](../archive/ONLINE_PAYMENTS_DEEP_DIVE_PLAN.md): **§1 (the rulings, binding)**, **§1.1 (what they
did not say)**, §2 Stage 0, §3.1 (the evidence for each bug), §4 (records that state the old rule), §5.

Stage 0 is server work with no drawing. It runs as **two parts, in this order**, and may be two sessions:

- **Part A, tournaments and house league:** B1, B2, B3, B4, B5, B6, B11, B15.
- **Part B, events and the bank check:** B7, B8, B9, B17. These files belong to the paid-events build (Board Ready stage
  5), which other sessions are editing. Before Part B, run `git status` and `git log -5` on each file you mean to touch.
  If another session has uncommitted work in one, do not edit it: say so and leave that item for the owner to route.

The session **opens with a short product-manager summary before any code** (below, in your own words after reading the
code), and that summary carries the answers you need from the owner (§"Bring to the owner first").

## What every session here keeps to

- **The rulings are settled.** A ruling the code makes impossible is an owner question: stop, say what you found, give a
  recommendation. **Disagree out loud, and argue from the code.** Every `file:line` in the plan was read on 2026-12-11
  and other sessions commit daily: open each before you build on it. A helper's summary is a lead.
- **One shared working copy.** Stage explicit paths; check whose hunks are in a shared file (the board JSON, the plan,
  the ledger, the dictionary) before staging; **ask the owner before any commit**. No commit footer naming an assistant.
- **No production rows**, counts and schema only. Decide whether a column exists from the snapshots, never from a
  migration file. A migration, if one is needed, updates the data dictionary and the snapshots in the same unit of work.
- **The daily job.** B4 and B5 change what `app/api/platform-admin/stripe-fees-daily/route.ts` does when it runs by
  itself. Read 2026-12-11: the route is not on `WATCHED_PATHS` (`scripts/check-agent-automation.mjs`), and its schedule
  is set by migration 395. Change what the route does; leave the schedule alone. The commit message says in plain words
  that the daily job now also settles tournament and house league refunds and debits. If the list has gained the route
  since, ask the owner for the change by name in your conversation and put it in its own commit.
- **Words.** Reuse the sentence another path already shows for the same moment; Stage 2 unifies vocabulary, so do not
  invent a third form here. One spelling (`npm run check:spelling`); dates through `formatStoredDate`, times through
  `formatTime()`. The one new sentence is the team-delete refusal: write it in the house voice and show it in the
  product-manager summary.
- Dev server: start nothing; it is running. New files mean one restart at hand-off (AGENTS.md).

## What people see and do differently

- On an ordinary day, nothing.
- Staff who try to delete a tournament team that has money on it are refused and pointed to Reject and to the refund.
- Staff who record a payment by hand while that team's or child's bank debit is still clearing are refused at every
  door, not just two of them.
- A team's or a family's Stripe pay page closes after 2 hours, and at once when what is owed changes.
- A family whose whole payment could not be recorded cannot pay a second time, and staff get the refund door.
- When a payment could not be recorded, the refund includes the family's processing fee.
- After a part refund, a team's or a family's own page says how much was refunded, on what day, and what is still paid.
- Events staff who try to refund a payment the bank is disputing are told to answer the dispute first. With the
  emergency switch off, an event refund is refused with the same words as the other paths.
- A refund or a bank debit that got stuck is settled by the daily check on every path, without anyone opening a page.
- The treasurer's bank check stops showing an event refund as "on its way" after Stripe has paid out.

## Bring to the owner first (in the product-manager summary)

These are the plan's §1.1 points that Stage 0 reaches. Read the code, then ask each as one question with a
recommendation. Do not build past them on a guess.

1. **A6, what counts as "money on it".** Recommended: any hand payment row or any online payment row for the team,
   whatever its state, because the record is what a delete destroys and Reject keeps it. An earlier design review asked
   for this refusal "until refunded" and named deleting a whole tournament too (plan §4, fact 6): give the owner both
   answers and say which you recommend. Check how the existing games
   guard answers a multi-team delete and do the same (recommended: refuse the request and name the teams).
2. **A6, wider than teams.** Check whether deleting a division or a tournament removes paid teams the same way, and
   whether house league has the same hole (a registration, a child or a season with money). Report what you find. A hole
   of the same kind is recommended closed here; anything larger is a finding for the owner.
3. **A7, a payment finished just before a change.** The page is closed on the change, but a payment completed minutes
   earlier still lands, and the tournament landing reads no team status (mig 390:141). Report what happens today for a
   rejected team, and recommend.
4. **A3, refunds nobody presses.** The switch's rule is the comment at `lib/online-payments-switch.ts` 14–16: "every
   connect, pay and refund route refuses". It speaks of routes. Events refund by themselves in two cases (could not be
   recorded; arrived late). Say what those do with the switch off today, and recommend.
5. **A2 on the tournament path.** Read what a tournament refund of a not-recorded payment does with the family's fee.
   The ruling's words cover every path.
6. **A2, who carries the fee** (plan §1.1 point 7; §4, fact 7). For an event payment that could not be recorded, the
   published Payments Terms say FieldLogicHQ gives back its part of the fee and the club carries Stripe's part. On the
   other two paths the whole fee comes out of the club's balance. Ask whether FieldLogicHQ gives back its part there
   too. Recommended: yes, the events rule on every path. Run `/accounting` on it first; if the answer is yes it also
   needs a Payments Terms sentence from `/legal`, and it is a decision for `/strategy` to log.

## The work

Each item: read the evidence in plan §3.1, write the test first where the old behaviour can be shown failing, build,
then tick the item in plan §2 with the commit when the owner has said commit.

### Part A — tournaments and house league

**B1 (A6). No delete for a team with money on it.** `app/api/admin/teams/route.ts` DELETE guards games only; the
payment rows cascade (mig 345:59) and an online payment is orphaned (mig 358:120). Add the money guard beside the games
guard, with its own error code and the new sentence. A team with an open, unpaid pay page and no money: close the page,
and if the close finds it paid, refuse.

**B2. One clearing check, inside the writer.** Two doors refuse a hand payment while a bank debit is clearing
(`registrations/payments/route.ts:168`, `teams/route.ts:559`; house league `registrations/[regId]/route.ts:408`); four
do not (check-in, bulk, shared payment, `lib/families-payment.ts` 242–267). Move the check into the function each path
uses to write a hand payment, so a door cannot skip it, and delete the per-door copies. Bulk and shared-payment doors
touch several teams at once: say in the summary how a refused team is reported back, following what those doors do
today for other refusals.

**B3 (A7). Two hours, and closed when what is owed changes.** `createCheckout` sets an expiry only when given one
(`lib/stripe-connect.ts:186`); tournaments and house league give none, so Stripe keeps the page 24 hours. Pass 2 hours
on both. Then build **one shared step**, "what is owed changed", that closes open pay pages (`lib/online-pay-pages.ts`
already has `closeTeamPayPages` and `closeChildPayPages`), and call it from every writer that changes what a team or a
family owes. Have a helper list those writers before you start; the known ones are: a price corrected, a child
withdrawn or declined, a team rejected, a fee or a discount changed for one team or child, and a fee changed for a whole
division, tournament or season (which closes every open page under it). Put the list in the summary. Records that state
"24 hours" are in plan §4, fact 1.

**B4 and B5. The daily check covers every path.** A card refund that got no answer from Stripe is saved as on its way
(`lib/online-payment-landing.ts` 1586–1591, 1620–1624, and the league runner) and nothing settles it; the daily job
sweeps sponsorship and event refunds only (`stripe-fees-daily/route.ts` 92, 99) and overdue debits for events only (96,
`settleOverdueDebits({ eventId: null })`, `lib/bank-debit-overdue.ts`). Build this as the first shared piece (plan §3.6,
C2 and C8): one sweep that asks Stripe about every refund still on its way and every debit past its clearing date, on
all four paths, and settles each through that path's existing code. A refund Stripe never received must become
retryable, not stay refused as "already being refunded".

**B6. House league uses the tournament's test.** A whole-payment mismatch calls `online_payment_land_failed`, which
marks the payment only (mig 382:748–764); `hasUnrecorded` looks for a mark on each child's share
(`lib/league-pay-facts.ts` 335–348) and finds none. Add the tournament's test (paid, never landed:
`lib/team-pay-facts.ts:90`) so the family's page blocks a second payment and the staff refund door opens for it. Check
where the staff notice for this case lands, and make it open the registration.

**B11. The payer sees a part refund.** `lib/team-pay-view.ts` 155–156 and `lib/league-pay-view.ts:119` show a refund
only when the whole payment is refunded, and the tournament page dates it by the row's last change. Show a part refund
on both pages using the events sentence as it is today, and take the day from the refund itself. Check lead **L8** while
here (a refund to a bank account labelled "Refunded to card").

**B15 (A2). The fee goes back when a payment could not be recorded.** `house-league … registrations/[regId]/route.ts:349`
returns the fee only when the child was declined. Confirm this line serves the not-recorded refund and nothing else,
then return the fee always in that case. **Run `/accounting` before the code:** who carries the returned fee, what stays
with us, and what the club's book shows (question 6 above). Records that state the old rule are in plan §4, fact 7. The
published Payments Terms do not say *when* the fee is included, so A2 does not contradict them; they do say who carries
it (lines 115–117, and 149–151 for events), so `/legal` reads the built result against those lines. A separate, earlier
ruling stands and is not touched: when a registration **ends**, the fee follows who ended it.

**Leads to check in Part A** (report; build only a confirmed, small fix): **L1**, a part refund's email says refunded
when Stripe accepts it; **L2**, a price correction can refund to the newest card payment only.

### Part B — events and the bank check

**B7. No event refund while the bank disputes the payment.** `refuseWhileDisputed` is called only inside
`lib/online-payment-landing.ts`; `lib/club-event-refund-server.ts` never calls it. Add the check to every event refund
door, with the other paths' words. This is the start of the shared refund runner (C2): prefer calling one guard from
all runners over a fifth copy.

**B8 (A3). The switch stops refunds on every path.** Tournaments and house league refuse with "online payments are not
available" and say to refund in Stripe (`registrations/online-payments/route.ts:49`,
`registrations/[regId]/route.ts:343`), and the sponsorship refund door reads the switch too
(`sponsorships/deals/[dealId]/payments/[paymentId]/refund/route.ts:29`, read 2026-12-11). Nothing under
`app/api/admin/events` reads `onlinePaymentsOn()`. Add it to the event refund doors with the same words. The switch's
comment says a guard test "proves every door reads" it; that test does not cover the event doors, so extend it to them
in the same change. The three refusals do not use the same sentence today ("Refund it in Stripe.", "Refund another
way.", "Try again later."): reuse the nearest one and leave the unifying to Stage 2.

**B9. The bank check matches event refunds.** `lib/online-payouts.ts` 185–187 reads `cost_entry_id` only; a refund also
writes `tickets_entry_id`, `fee_entry_id` and `tax_entry_id` (mig 589:326), and a lost event dispute's lines are not
matched (205–207 cover team and league). Read all of them. `/accounting` reads the result with B15's.

**B17. The event page checks the family's own link.** `app/[orgSlug]/events/[eventSlug]/your-sign-up/[token]/page.tsx`
36–57 checks the payment belongs to the event; make it check the payment belongs to this link's sign-up, as
`app/api/pay/league/[token]/status/route.ts:32` does.

## Closing the stage

1. `npm run verify:changed`, then `npm run typecheck` (shared modules change), then the unit tests for the files touched.
   Report anything skipped and why.
2. `/review` on the diff. `/simplify` first if the shared sweep or the "what is owed changed" step came out heavier
   than the copies it replaced.
3. `/accounting` on A2 and B9, and a `/legal` read of the delete refusal and the two payer-page sentences. Apply what
   they find or record it as an owner question.
4. Update the records in plan §4 that Stage 0's rulings changed (facts 1, 4, 6, 7), and offer `/docs` for the help
   articles among them.
5. Offer the owner a short walk of the things a person can see (the delete refusal, a part refund on both payer pages,
   an event refund refused during a dispute and with the switch off). Say plainly which items are proven by tests only.
6. Ask before committing. In the same commit as the work: tick the built items in plan §2, and replace the project's
   board line (`payments-one-standard` in `docs/agents/strategy/OWNER_BRIEF_PROJECTS.json`, edited by hand, never
   re-written whole).
7. Write the Stage 1 build prompt, or say what Stage 0 left that must come first.
