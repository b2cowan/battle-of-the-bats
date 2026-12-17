# Online payments, one standard — build prompt, Stage 3: set-up you can find

**Paste into a fresh chat, one session at a time:**
"Execute docs/projects/active/ONLINE_PAYMENTS_DEEP_DIVE_STAGE3_BUILD_PROMPT.md, Session A" (the drawing), then B (build), then C (help and close).

**Where this starts (written 2026-12-12).** Stage 2 is built on dev (plan §2 Stage 2, "Session C built"): one vocabulary, one day and
amount format, and help to the tournament standard on all three paths. Stage 3 is the first stage with **screens**, so it
**draws first**: nothing is built until the owner has ruled the drawing.

**Plan of record:** [ONLINE_PAYMENTS_DEEP_DIVE_PLAN.md](../archive/ONLINE_PAYMENTS_DEEP_DIVE_PLAN.md): §1 (rulings), §2 Stage 3, §3.7 (U1 to U8),
§3.5 (D28). Rules for every session are the same as Stage 2's prompt ("What every session keeps to"): one shared working copy,
explicit paths, ask before any commit, no production rows, words through `/marketing`, notices and emails through `/legal`.

## Before Session A

1. `git log -5 --oneline` and `git status --short`; stage only your own hunks.
2. Confirm Stage 2 was walked (the board line says "owner walk of the Stage 2 words"). If the walk found something, fix that
   first; Stage 3 changes screens Stage 2 just reworded.
3. Re-open every `file:line` below. Other sessions commit daily.

## What Stage 3 is

| Item | What | Notes found in Stage 2 |
|---|---|---|
| U1 | Payouts has three homes and no door from Events | D28 is the Events half: a pointer to Payouts on the Events screens. |
| U2 | Connecting payouts quietly changes every priced event (Hold my spots and pay-the-club-directly disappear) | Say it in the set-up window and in the event's price section. |
| U3 | The people doing the work cannot see why cards are off | A read-only one-line state for anyone who can take fees or refund. |
| U4 | The terms notice says payments stay on while priced event sign-ups are closed | Wording through `/legal`. |
| U5 | The refund policy is clear to the payer and unclear to the club | One line on the card: the product will not enforce it. Stop sending the treasurer "Write a refund policy" for a card they cannot open. |
| U6 | The tournament's Fees and payments card never mentions cards | One hint that points to Payouts. |
| U7 | Who can do what is hard to predict | A short "who does what" block on the Payouts card and in its help. Use the table in plan §3.7, **corrected**: the treasurer can read Payouts and the Accounting Payouts list, and refunds events only if the club gave them Events (Stage 2 Session C found the old help wrong on both). |
| U8 | Words a volunteer will not know: Payouts, Held by Stripe, Bank asking, Refund by hand, Entry lowered, Not tracked here | A plain second line where each first appears, with `/marketing`. |

**Carry into the drawing (found in Stage 2 Session C):**

- **An event sign-up has no dispute block.** Tournaments and house league show *Disputed* / *Bank asking*, **Answer in Stripe**
  and **Copy the facts** on the record; events show nothing, the sign-up keeps reading paid, and the owner's email tells them to
  "open the sign-up" for facts that are not there (`lib/online-payment-words.ts` ~:1531). Ask the owner: draw the same block on
  Who's coming (a screen, recommended, because the plan's one-standard rule says a dispute reads the same on every path), or
  fix only the email's words. It reads `lib/online-dispute-read.ts`, which handles only the tournament and house league flows
  today; the event half is a build, not a wording change.
- **The house league price window names one refund target** and says nothing of the spread across two payments (`/accounting`
  L2 SHOULD, words).
- **P2, "Clear contact details"** is ruled and drawn (`ONLINE_PAYMENTS_STAGE1_P2_DRAWING.html`) and not built; it is a screen
  and belongs in Stage 3's build list unless the owner wants its own session.
- **A `/design` note from Stage 2:** the team record now has "Mark paid · $475" and "Mark received" close together.

## Session A — the drawing and the asks (no code)

1. Read §3.7 and D28 in the plan, then open each screen named above on dev (the Payouts card on both plan shapes, an event's
   price section, the tournament Fees and payments card, the registrar's and event organizer's first screen).
2. Run `/design`. Draw from the shipped components (the portal is the benchmark), as one Claude Artifact page at true size,
   tabs for: the three Payouts homes, the event price section and the Events door, the read-only state for staff, the "who does
   what" block, the second-line words. Open the link for the owner after publishing it.
3. Bring the asks in one message, recommendation first: the event dispute block (above), where the "who does what" block
   lives, whether U3's state shows on every staff screen or only where a payment is taken, and whether P2 rides here.
4. Record each ruling in the plan, §2 Stage 3, as "Ruled" lines. Write the Session B prompt section into this file. (Done
   2026-12-12.)

**Session A drawn and RULED 2026-12-12:** https://claude.ai/artifact/4pQxntAj462Re83DDFzBVu (saved copy
[ONLINE_PAYMENTS_STAGE3_DRAWING.html](ONLINE_PAYMENTS_STAGE3_DRAWING.html)). The owner answered "all 5 as recommended". What
each tab proposes and each ruling are in the plan, §2 Stage 3 ("Session A drawn" and "RULED 2026-12-12"). **Build to the
drawing**: open its tab beside the screen you are changing.

**Sessions, in order:** B (the set-up screens and words) → B2 (P2, Clear contact details, its own session by ruling) → B3 (the
event dispute block) → C (help, checks, walk, close). Paste each as "Execute docs/projects/active/ONLINE_PAYMENTS_DEEP_DIVE_STAGE3_BUILD_PROMPT.md, Session B" (or B2, B3, C).

## Session B — the set-up screens and words

**Before you start**
1. `git log -5 --oneline`, `git status --short`; you share the working copy, so stage only your own hunks, explicit paths.
2. **The Stage 2 walk is folded into Stage 3's** (owner 2026-12-12): don't wait for it and don't ask. Session C's walk carries
   its steps.
3. Re-open every `file:line` below (they were read 2026-12-12; other sessions commit daily).
4. **Words first, in one pass:** take every new sentence in the drawing (tabs 1–6) plus the house league price window's L2
   lines (it names one refund target and says nothing of the spread across two payments; `/accounting` L2 SHOULD) to
   **`/marketing`**. Then take the terms notice, its item and its email (U4), the events-terms staff line, and the refund-policy
   line (U5) to **`/legal`**. Record the kept sentences in the plan under Stage 3 ("Stage 3 kept sentences"), as Stage 2 did,
   and copy them verbatim. `npm run check:spelling` must stay clean.

**Build (each item names its tab; the drawing's numbered notes say what the code does today)**

| # | Item | Where (read 2026-12-12) | Notes |
|---|---|---|---|
| 1 | **D28 / U1:** the owner's quiet line on the Events list (tab 1) | `components/admin/kit/club/PayoutsStatusLine.tsx`; mounts at `app/[orgSlug]/admin/tournaments/registrations/page.tsx` ~:2188, `.../house-league/seasons/[seasonId]/money/page.tsx` ~:223; Events list `components/admin/kit/club/events/EventsScreen.tsx` (page `app/[orgSlug]/admin/events/page.tsx`) | Same component, same club words. Owner only, payouts not set up, `paidEventsOpen()`. Under the header, above the toolbar. |
| 2 | **U3:** the staff line (tab 3) | the same component, a new audience | Whoever can refund in that program (`canRefundOnline` / `canRefundLeagueOnline` / `canRefundEventOnline`, `lib/online-payment-access.ts`), on Teams, house league Money and the Events list, **only while cards are off**: paused (Stripe or refund policy), disconnected, plan ended, and on Events only the new "priced event sign-ups are closed until the owner agrees" state. Not when taking payments, still-on-with-deadline, or not set up. The treasurer's own line is unchanged. `app/api/admin/payouts/route.ts` ~:56–72 answers 403 to these readers: add a **state-only** read (state and reason, nothing else: no bank, terms, names or deadline), and never widen the card's read. The owner's line and the staff line never show together. |
| 3 | **U2:** the price section (tab 2 A, B) | `components/admin/kit/club/events/PriceBlock.tsx` ~:162–208; words `lib/club-event-paid-words.ts` `online.window` ~:223 | A: not connected, **owner only**, one hint with a "Set up payouts" link to the card. B: connected, everyone who edits events, one sentence under the shipped one. |
| 4 | **U2:** set-up window "Priced events" section; Disconnect question sentence (tab 2 C, E) | `components/admin/kit/club/PayoutsCard.tsx` `BeforeWindow` ~:618–746 and the disconnect window; words `lib/online-payment-words.ts` `PAYOUTS_WORDS_FAMILIES` ~:571 | Club home only, only when priced events are open. |
| 5 | **U4:** the terms notice, its item and its email (tab 2 D) | `TERMS_WORDS.noticeBody` `lib/online-payment-words.ts` ~:128 (and the item and reminder email that carry the same sentence); notice renders `PayoutsCard.tsx` ~:291 | Club home with priced events open gets `/legal`'s sentence; Tournament Plus keeps today's. The event window's foot already names the terms (`paidNotReady`): leave it. |
| 6 | **U7:** "Who does what" disclosure, closed by default (tab 4) | `PayoutsCard.tsx`, above "Disconnect payouts" | Both homes. The four lines by job; Tournament Plus words say "teams". Reuse the kit's disclosure, don't make one. |
| 7 | **U5:** the refund-policy line; the notice to the owner only (tab 4) | `components/admin/kit/club/RefundPolicyCard.tsx`; `BeforeWindow` Refunds section; the Tournament Plus policy box on `PayoutsCard.tsx`; notice raised in `lib/online-payment-landing.ts` ~:158–169 via `payoutsPeople` ~:79 | For the **refund-policy pause only**, raise to the owner(s), not the treasurer. "Stripe needs something" keeps its list. Check the item settles the same way when the policy is saved. |
| 8 | **U6:** the Fees & payments hint (tab 5) | `app/[orgSlug]/admin/tournaments/settings/event/page.tsx` ~:1269–1392 (Fee model ~:1274–1288); words `lib/event-settings-words.ts` | Worded by Payouts state and owner or not; absent for "Not tracked here" and when the plan has no online payments. The page needs the state: reuse the read from item 2, don't add a third. |
| 9 | **U8:** Refund by hand's line; the team-bill books row (tab 6) | `components/admin/kit/club/events/RefundByHand.tsx` ~:54 (`ClubSection`), words `lib/club-event-refund-words.ts` `byHand` ~:251; `lib/club-event-team-bill-words.ts` ~:79 `teamBooksLine` | The line sits under the section title. "Not filed" stays as the state's name. |
| 10 | **Ask 5:** remove "Mark paid · $475" where the Still owing rows show (tab 8) | `app/[orgSlug]/admin/tournaments/registrations/components/TeamRecord.tsx` ~:416–420 | Hide it when the team has a fee line (the Still owing rows show); keep it for a team with no fee schedule; keep Mark unpaid; don't touch check-in's Mark paid. If a guard test asserts the head button, update it with the reason. |

**Not this session:** P2 (B2), the event dispute block (B3), help (C).

**Close Session B:** a guard test in the shape of `tests/unit/online-payments-stage2-words.test.ts` (a new
`online-payments-stage3-setup.test.ts`: the staff read returns state only; the line is absent while taking payments; the owner's
Events line shows only when not set up; the refund-policy notice goes to owners only; Mark paid is absent with a fee line).
`npm run verify:changed`; `NODE_OPTIONS=--max-old-space-size=8192 npx tsc --noEmit`; `npm run check:layout -- --changed` on
every screen touched (if the test sessions have expired, ask the owner before renewing them: it signs everyone out); offer
`/simplify` (a new staff read and a component with a new audience) then `/review`. Record "Session B built" in the plan; change
the board line in the same commit. Ask before committing.

## Session B2 — P2, Clear contact details (its own session by ruling)

Build to the ruled drawing `ONLINE_PAYMENTS_STAGE1_P2_DRAWING.html` and its rulings in the plan (search "P2"). The door sits at
the end of a tournament team record that cannot be deleted, including after the tournament is finished; owners and admins only;
its own permission test and its own route (never the locked teams route); amounts and receipts stay; the clearing is logged.
Words to `/marketing`; what it says it removes to `/legal` (it is a privacy promise). Guard test, checks and `/review` as in
Session B. Ask before committing.

## Session B3 — the event dispute block (Ask 1)

1. Read `components/admin/kit/club/DisputeBlock.tsx` (the shipped block, both flows), `lib/online-dispute-read.ts` (tournament
   and house league only today), `lib/online-payment-dispute.ts` (`DisputeRecord`: `youAnswer`, `canCopy`, `factsText`), and
   where Stage 1 records an event payment's dispute (B14/D4: the event dispute email path in `lib/online-payment-words.ts`
   `DISPUTE_EMAIL_WORDS.event` ~:1496–1535).
2. Extend the dispute read with the **event** flow: `youAnswer` = the person who set up payouts; `canCopy` = whoever opens Events
   (`canRefundEventOnline`) and the owner; the facts name the sign-up (`factSignup`, already in the word file) and its
   reference, never a team. No family is told anything.
3. In `components/admin/kit/club/events/WhosComing.tsx`: the `SignupWindow` (~:687–798) mounts `DisputeBlock` under the payment
   facts (`team={false}`); `PaymentPill` (~:870) shows "Disputed" / "Bank asking" in place of Paid while open, with the chip's
   tap sentence; after a win Paid again, after a loss "Taken back by the bank" (D8, already a pill). The Who's coming list's
   Payment column shows the same chip.
4. The owner's event dispute email keeps its words; its button opens **that sign-up** (D5), not the Events page.
5. `/legal`: confirm the copied facts for an event (the contact's name and email go to Stripe, as on the other paths). Guard
   test (the event read's permissions; the block appears on a disputed sign-up; no family email), checks and `/review` as in
   Session B. Ask before committing.

## Session C — help and close

`/docs` last (Stage 2's pattern: help topics in the existing shape, with `keywords` and `searchText`): the Payouts topic gains the
"Who does what" lines; the events help's dispute paragraph (`lib/help-content/org.tsx` ~:3690, which today says the sign-up has
no dispute block) changes to match B3; the staff line, the Events door, what connecting does to priced events, the refund-policy
line, Refund by hand, and the team record without Mark paid. Then `verify:changed`, the raised-heap typecheck,
`check:layout -- --changed` on every screen touched, `/review`, one **owner walk** for Stage 3 (a checkable artifact with a
Copy-summary button, exact logins) that **also carries the Stage 2 steps** (ruled 2026-12-12: the words, days and amounts on all
three paths, the part-refund email waiting for Stripe, a price correction across payments; source: the plan's Stage 2 "Session B
built" and "Session C built" notes), the ledger section, and the board line.
Ask before committing.

## Still open from Stage 1 and 2 (not Stage 3's work; each has a home)

- **`/accounting` S1:** a never-recorded payment's fee loss sits in no book (ruled: one "Payment processing" line, migration):
  Stage 4.
- **`/accounting` S3:** a refund made in Stripe's dashboard first may leave the row reading "to refund": a report-only check on
  dev before anything is built.
- **Lead 3:** a won dispute recomputes an event payment's status from the wrong refund table (a migration): Stage 5.
- **The late event fee-return door can never record "kept"** (`lib/our-fee-record.ts`; plan §2, "Found, not Stage 2's"): Stage 4
  or its own small migration.
- **Family refund emails sent without waiting** (`void`): `HOSTING_DROPPED_SENDS_FIX_PLAN.md` covers it.

**Release order.** Stage 0's code (`039ee4f5a`) must not reach production before the new Payments Terms version. Production
migrations pending, in this order: **631, 632, 634, 635, 637**. Stage 2 and the help add none. Do not push anything to fix it.
