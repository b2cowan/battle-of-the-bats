# Online payments, one standard — build prompt, Stage 3: set-up you can find

**Paste into a fresh chat, one session at a time:**
"Execute docs/projects/active/ONLINE_PAYMENTS_DEEP_DIVE_STAGE3_BUILD_PROMPT.md, Session A" (the drawing), then B (build), then C (help and close).

**Where this starts (written 2026-12-12).** Stage 2 is built on dev (plan §2 Stage 2, "Session C built"): one vocabulary, one day and
amount format, and help to the tournament standard on all three paths. Stage 3 is the first stage with **screens**, so it
**draws first**: nothing is built until the owner has ruled the drawing.

**Plan of record:** [ONLINE_PAYMENTS_DEEP_DIVE_PLAN.md](ONLINE_PAYMENTS_DEEP_DIVE_PLAN.md): §1 (rulings), §2 Stage 3, §3.7 (U1 to U8),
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
4. Record each ruling in the plan, §2 Stage 3, as "Ruled" lines. Write the Session B prompt section into this file.

## Session B — build, Session C — help and close

Written after the drawing is ruled. Session C is `/docs` last (Stage 2's pattern: help topics in the existing shape, with
`keywords` and `searchText`), then `verify:changed`, a typecheck with a raised heap
(`NODE_OPTIONS=--max-old-space-size=8192 npx tsc --noEmit`), `check:layout -- --changed` on every screen touched, `/review`,
the owner walk, and the board line.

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
