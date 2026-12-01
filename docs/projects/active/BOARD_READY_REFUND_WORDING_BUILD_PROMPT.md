# Board Ready · Refund wording per source (one build session)

> **Written 2026-11-30** (owner: *"i agree wtih your recommendations on the design, go ahead and get the build prompt"*).
> Run it in a fresh `/clear` chat: *"Read and follow `docs/projects/active/BOARD_READY_REFUND_WORDING_BUILD_PROMPT.md`."*
> It is built **before** Stage 5 Part 4 Session 3 (card and bank payment for events).
> Model: Opus (payment code that is live on production, a migration, a public pay page).

## What changes for people

- **The club owner** keeps one club refund policy and may write different words for tournaments, house league,
  sponsorships and club events. A source left blank uses the club's.
- **A payer** reads the words for what they're paying for, open above the pay buttons, with "By paying, you accept
  {Club}'s refund policy above." If the club changes them while the page is open, the page says so and shows the new words.
- **The payment keeps those words.** The receipt email carries them, and the facts copied for a card dispute quote them,
  never today's policy.
- **The setup window** says its fee choice covers registrations, and that sponsorships are set separately.

## The source of truth

- Plan: `BOARD_READY_PLAN.md`, "Refund wording per source" (the rulings; add nothing to them).
- Drawing (approved, all seven asks as recommended): https://claude.ai/artifact/Unshcw9wzmshfnRjcWpMgu, source
  `BOARD_READY_REFUND_WORDING_DRAWINGS.html`. Build every screen to it, its words included; read all seven tabs and open
  the markers. Where the ruled answer is the recommended one, the other options on a tab are not built.
- `docs/agents/legal/REFUND_WORDING_BY_SOURCE_REVIEW.md`: M1–M5, then the **re-check** section (three conditions for the
  read-only Payouts card, more M5 lines). The drawing wins over a "Should" it didn't draw; don't add one unasked.

**The code beats this prompt.** The line numbers below were mapped 2026-11-30 at `4c65173ee`; most were not re-opened by
the session that wrote this. Open each before relying on it.

## Start conditions (check again)

1. Latest migration seen: **579**. Take the next free number at build time. 574 was modified and uncommitted (another
   session's).
2. `app/[orgSlug]/league/[seasonSlug]/status/YourSignup.tsx` and `lib/notification-labels.ts` held another session's
   uncommitted hunks. Edit beside them; commit only your own hunks.
3. This piece's documents (plan, board, drawing, legal review and index, both build prompts) may still be uncommitted.
4. UAT Rep Club's payouts read Disconnected (migration 498). Walking the pay pages needs them set up again in test mode.

## What to build

### 1. Storage and one rule for "which words"
- Source words per club (four optional, ≤300 characters like the policy), and the words on each online payment. One
  resolver answers "which words apply to this payment" for pay pages, checkout, receipts, the event window and event
  sign-ups. Source: a payment's `flow` is `tournament_team`, `league_signup` or `sponsorship`; a sponsor deal on a
  tournament is sponsorship.
- **The club policy stays required.** Source words never satisfy the pause rule (`lib/online-payment-account.ts` ~85–105)
  or open paid sign-ups on their own. The payouts row and `club_refund_policies` stay mirrored (migration 578).
- The words column is **nullable** (older code on staging and production shares these tables) and **frozen after insert**:
  add it to `online_payments_guard`'s update check (latest in migration 530; it only freezes the columns it lists).
- The league checkout opens through `online_payment_league_open` (latest in 498). The migration goes to production
  **before** the code, so the call the live code makes today must keep working.
- **Build choice to tell the owner:** a source's words apply only while the Settings card can show that source (the same
  one rule: plan or add-on, and open). A club that loses a source, or drops to a tournament plan, shows payers the club
  policy; saved words are kept, not used. Otherwise a payer could read words no owner can see or change.

### 2. Settings, Payouts, setup window, event window (drawing tabs 1–4)
- **Settings card:** rows. It stops depending on `paidEventsOpen()` (`SettingsKit.tsx` ~101, 121, 220, 350;
  `app/api/admin/org-settings/refund-policy/route.ts` :32, :43). Owner writes, admins read, as today. The server refuses
  words for a source the club can't show. **Club events appears only when paid events are open**, and while closed no
  line on the card or anywhere else names paid events. `tests/unit/paid-events-switch-guard.test.ts` (~76–88) holds
  today's coupling: change it deliberately, keep GST/HST and every other paid door closed, and add the check that the
  events row and words stay closed. Update the comment in `lib/paid-events-open.ts`.
- **Payouts card:** read-only for the refund policy wherever the Settings card shows; the pencil still changes the fee
  choices. The paused "Write the refund policy" button (`PayoutsCard.tsx` ~207–209, ~304) goes to the Settings card.
  Tournament plans keep the editor (`app/[orgSlug]/admin/org/layout.tsx` ~35: they can't reach Settings; one-team
  workspaces are not redirected). Decide "card shows" and "Payouts is read-only" from one rule.
- **Setup window:** keeps its refund box, required and saved, on every set-up and reconnect
  (`app/api/admin/payouts/route.ts` ~240–242). The Payments Terms §6 depends on it.
- **Event window** (`events/PriceBlock.tsx` ~172–229): shows the words that apply to events. With no club policy the owner
  still writes it there.

### 3. Pay pages and checkout (tab 5; legal M1, M2, M4)
- Words open above the buttons plus the acceptance sentence: team pay (`TeamPayContent.tsx`), house league
  (`LeaguePayBlock.tsx` in all three hosts: the signup status page, the family signup page, the register confirmation),
  sponsor (`SponsorDealContent.tsx`; a sponsor who pays the fee reads the same). The toggle in `PayBlock.tsx` ~222–235
  goes where nothing else uses it.
- The press sends what was shown. On a mismatch: the new words and "{Club} changed its refund policy. Read it, then press
  Pay again." **Today a changed amount just calls `window.location.reload()`** (three pay blocks), which would lose the
  message, and on `RegisterForm.tsx` the confirmation screen. Show it in place; keep what the sponsor typed.
- Checkout openers: `app/api/pay/team/[token]/route.ts`, `app/api/pay/league/[token]/route.ts`,
  `lib/sponsor-card-server.ts` (callers: both public sponsorship routes). Store the server's own text on the payment.
  **A reused open Stripe page, race reuse included, must also match on the words.** On the sponsor form, check the words
  before `club_sponsor_deal_receive`, as the price is checked.
- **Events** (no card yet): the check step and the sign-up place resolve the events words, compare what was shown inside
  the lock (today only total and tax, ES014), keep the words **and the fixed cancel-or-move line**, and show the same
  "changed" message. The acceptance sentence waits for the card buttons (Part 4 Session 3).

### 4. Receipts and disputes (tabs 6 and the ruled asks 6 and 7; legal M3)
- Receipts: tournament and house league through `lib/online-payment-receipt.ts`. **Sponsors don't use it:** their receipt
  is the "Paid in full" invoice email (`lib/online-payment-landing.ts` ~2096, `lib/sponsor-invoice-email.ts`), which also
  serves non-card payments. Add the words only for a card payment that kept them. If a card payment can leave a sponsor
  with no such email, don't invent one; tell the owner.
- Dispute facts (`lib/online-dispute-read.ts` ~57, 92, 159; `lib/online-payment-words.ts` ~1297, ~1397): quote the
  payment's own words, "shown on the pay page before payment". None kept: omit the line and the list item, and show "The
  refund words this payer saw weren't kept, so they aren't included." Never substitute or backfill. Sponsorships have no
  copied facts today (Payments Terms §10): still keep their words; build no new facts screen.

### 5. Words that become false (same release)
Legal M5 plus the re-check list, and anything else a search turns up. Mapped: `lib/club-event-paid-words.ts` ~49–54;
`RefundPolicyCard.tsx` ~23; `lib/online-payment-words.ts` ~149–155, ~418, ~459–462, ~489, ~540–571, ~1297, ~1397;
`lib/notification-labels.ts` ~178; help in `org.tsx` ~2070, ~3087–3094, `house-league.tsx` ~1716, ~2040,
`tournaments.tsx` ~1076–1098, ~1337, ~1372–1378, `accounting.tsx` ~112. A tournament plan keeps "Payouts card"; the
fee-choice "change this later on the Payouts card" lines stay true. Help keywords and search text too.
**Do not edit any frozen legal document**; the two sentences for the events Payments Terms version are Part 4's.

## Finish

- Migration applied to dev only; data dictionary and snapshots in the same unit of work; manual production steps updated.
- Tests for: the resolver (blank, plan loses the source, tournament plan, events closed), the frozen column, the reused
  page, the "changed" path in every checkout, facts with and without kept words, the changed switch guard.
- `npm run verify:changed`, typecheck, restart the dev server.
- Run `/legal` on the built words (what payers are told changed). Offer `/review` (and `/simplify` first if the resolver
  warrants it).
- A QA walk as a checkable artifact (20–50 boxes, one action per step, exact logins). No `/prewalk` unless asked.
- Board line and the plan's build record in the same commit as the work. **Commit only on the owner's word**, explicit
  pathspecs.
- Hand `/release`: this migration before the release that carries the code (578 already is on that list); the Settings
  Refund policy card now appears on production with it; recount production online payments (counts only) for M3; the
  paid-events switch stays closed.
