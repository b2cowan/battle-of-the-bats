# Online payments, one standard — build prompt, Stage 1: one set of alerts

> **Done 2026-12-11 (part 1: research, `/legal` draft, the O0-4 drawing, the owner's asks; nothing built). Build from
> [ONLINE_PAYMENTS_DEEP_DIVE_STAGE1_BUILD_PART2_PROMPT.md](ONLINE_PAYMENTS_DEEP_DIVE_STAGE1_BUILD_PART2_PROMPT.md).**

**Paste into a fresh chat:** "Execute docs/projects/active/ONLINE_PAYMENTS_DEEP_DIVE_STAGE1_BUILD_PROMPT.md"

**The go:** the owner ruled Stages 0 to 5 **Go** on 2026-12-11 (plan §1). Stage 0 was built on 2026-12-11; its four
raised calls were ruled the same day (plan §2, Stage 0, "Owner calls Stage 0 raised"), and two of them land here: O0-1
and O0-4. Build nothing from Stages 2 to 5 here.

**Plan of record, read before anything else:**
[ONLINE_PAYMENTS_DEEP_DIVE_PLAN.md](../archive/ONLINE_PAYMENTS_DEEP_DIVE_PLAN.md): **§1 and §1.0 (the rulings, binding)**, §1.1
point 6, §2 Stage 0 (what was built and what was recorded, not fixed) and Stage 1, §3.1 (B12, B13, B14, B16), §3.4 (D1 to
D6), §3.6 (C6), §4 fact 5 (the three published documents), §5.

## What every session here keeps to

- **The rulings are settled.** A ruling the code makes impossible is an owner question: stop, say what you found, give a
  recommendation. **Disagree out loud, and argue from the code.** Every `file:line` in the plan was read on 2026-12-11
  and other sessions commit daily: open each before building on it. A helper's summary is a lead.
- **One shared working copy.** Stage explicit paths; check whose hunks are in a shared file (the board JSON, the plan,
  the ledger, the dictionary, `lib/online-payment-words.ts`) before staging; **ask the owner before any commit**. No
  commit footer naming an assistant. The board JSON is edited by hand, never re-written whole.
- **No production rows**, counts and schema only. A migration updates the data dictionary, the snapshots and
  `supabase/migrations/MANUAL_PROD_STEPS.json` in the same unit of work, with a rolled-back SQL check
  (`scripts/online-payments-stage0-check.sql` is the pattern).
- **Words through `/marketing`, emails through `/legal`.** Reuse the sentence another path already shows for the same
  moment; Stage 2 unifies vocabulary. One spelling (`npm run check:spelling`); dates through `formatStoredDate`, times
  through `formatTime()`.
- **Dev server:** start nothing; it is running. New files mean one restart at hand-off.

## Order

1. **`/legal` first (blocking for B12 and D6).** Event money notices going to whoever runs Events moves three published
   documents (plan §4, fact 5): the Privacy Policy, the Data Terms, and the Payments Terms sentence "tell your owners in
   FieldLogicHQ". `/legal` drafts the new versions; the wider recipients ship **with** those versions, never before.
   ⚠ The Payments Terms 2026-12-10 were corrected in place on 2026-12-11 (O0-2) and are not on production; ask `/legal`
   whether this change rides that same unpublished version or needs the next one, and fold in its Stage 0 SHOULD (a
   sentence that a refund waits while payments are switched off).
2. **The notice helper (C6):** one helper and one rule for who is told, then B12/A1/D6, B13/D2, B14/D4, B16, D1/A5, D3,
   D5 on it (plan §2 Stage 1 list).
3. **O0-1, the database fix, then the flexible Cancel.** Today a lost dispute does not void a pending event refund, so
   Stripe refuses it and it lands on Refund by hand (the club would pay twice). Fix that in the database first, with a
   rolled-back check. Then Cancel no longer refuses the whole event for one disputed payment (Stage 0's `disputedCancel`
   refusal in `lib/club-event-refund-server.ts`): it cancels, refunds everyone else, and holds that family's refund until
   the dispute closes (won → refund it; lost → void it). Keep the single-refund refusal (`disputed`) as it is.
4. **O0-4, drawn first.** A tournament payment that could not be recorded has no refund door on the team's record; the
   staff notice already says to refund it there, and Stage 0's S0-3 (a payment landing after the team stopped being
   accepted is not recorded) makes it more common. Run `/design` for a drawing of the door on the team's record, bring it
   to the owner, and build only to the approved drawing. The refund carries the family's fee (S0-5) and books through mig
   632's line.
5. **The two `/legal` payer-side SHOULDs from Stage 0:** the payer's "still being recorded" line for a team payment that
   will never be recorded, and a staff way to clear a contact on a team that can no longer be deleted (bring both to the
   owner as asks with a recommendation before building).

## Bring to the owner first (in the product-manager summary)

- Who is told, by role, for each of: payment received, refund sent, refund failed, bank debit bounced, dispute opened,
  dispute reminder, request to withdraw. Recommended: whoever can open that money's screen, plus owners (A1).
- Whether a held refund (O0-1) shows on the event's sign-up list, and in what words.
- The O0-4 drawing.

## Closing the stage

1. `npm run verify:changed`, `npm run typecheck`, the unit tests for the files touched, `check:layout -- --changed` if a
   screen changed. Report anything skipped and why.
2. `/review` on the diff; `/legal` on every email and notice; `/accounting` on O0-1 and O0-4.
3. Offer `/docs` (help that names who is told, plan §4 fact 5).
4. Offer a short walk of what a person can see; say which items are proven by tests only.
5. Ask before committing. In the same commit: tick the built items in plan §2 and replace the `payments-one-standard`
   board line.
6. Write the Stage 2 build prompt, or say what Stage 1 left that must come first.
