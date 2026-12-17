# Online payments, one standard — build prompt, Stage 2: one vocabulary and format

**Paste into a fresh chat, one session at a time:**
"Execute docs/projects/active/ONLINE_PAYMENTS_DEEP_DIVE_STAGE2_BUILD_PROMPT.md, Session A" (then B, then B2, then C).

**Where this starts (written 2026-12-12).** Stage 0 and Stage 1 Sessions A, B, B2 and C are built; Stage 1's own results are
in the plan, §2 Stage 1, and are not repeated here. Stage 2 changes **words and how amounts and days are written**. It does
not change any amount, any rule about who is told, or any database object. If a session finds it needs a migration or a
money rule, stop and tell the owner.

**Plan of record:** [ONLINE_PAYMENTS_DEEP_DIVE_PLAN.md](../archive/ONLINE_PAYMENTS_DEEP_DIVE_PLAN.md): §1 (rulings, A8 binding), §2 Stage 2,
§3.4 (the gaps), §3.5 (D7 to D21, each with its "kept" form), §3.7 (U9), §4 fact 2. Order, from the plan: **`/marketing`
first, then the mechanical changes, then `/docs`.**

**Check this before Session A.** Stage 1 Session C was committed together with this prompt (2026-12-12). Run
`git log -5 --oneline` and `git status --short` to confirm, and stage only your own hunks: other sessions' edits are in
the tree (`lib/help-content/tournaments.tsx` held a sealed-records edit that is not ours).

## What every session keeps to

- **The rulings are settled.** A8 is binding: **a card refund's timing is "Your card company decides when it shows." Never
  "5 to 10 business days" in new words.** A refund to a bank account keeps "about 3 business days" (Stripe's own figure,
  plan §0k): A8 is about cards only. A ruling the code makes impossible is an owner question: stop, say what you found,
  recommend. **Disagree out loud, from the code.** Every `file:line` below was opened on 2026-12-12; other sessions commit
  daily, so re-open each before building on it.
- **One shared working copy.** Stage explicit paths. Check whose hunks are in a shared file (the board JSON, the plan, the
  ledger, `lib/online-payment-words.ts`, `lib/legal-documents.ts`, `docs/agents/legal/LEGAL_INDEX.md`) before staging.
  **Ask the owner before any commit.** No commit footer naming an assistant. Edit the board JSON by hand; never re-write it
  whole.
- **No production rows**, counts and schema only. No migration is expected in Stage 2.
- **Words through `/marketing`, emails and notices through `/legal`.** Reuse the sentence another path already shows for
  the same moment. One spelling (`npm run check:spelling`); days through `formatStoredDate`, times through `formatTime()`
  ("8:00 a.m."). Prose fixes never touch identifiers, columns, enum values or CSS classes.
- **Change how a thing is said, never what it says or what it does.** No amount, status, recipient or refund rule moves.
  Where a word is shared with a sentence that must stay different (D11's trap below), split it rather than rewrite it.
- **Dev server:** it is running; start nothing. Words-only edits hot-reload. A new source file means one restart at
  hand-off; a new test file does not.
- **Release order:** Stage 0's code (commit `039ee4f5a`, on dev) must not reach production before the new Payments Terms
  version (`2026-12-11`, provisional, unserved). **Production migrations pending, in this order: 631, 632, 634, 635, 637**
  (`supabase/migrations/MANUAL_PROD_STEPS.json` shows 631 pending too, from Stage 0; the owner's list had started at 632, so
  confirm 631 in the release history). Say so in the hand-off. Do not push anything to fix it.

---

## The items, read against the code on 2026-12-12

Each line says whether the plan's row is still open, done, or changed. "T" tournaments, "H" house league, "E" events.

| Item | Verdict | What the code says now |
|---|---|---|
| **D7** refund in progress | **Open** (T, H) | T: `lib/online-payment-words.ts:941` "Refunding to card…" and "Refunding to the bank account…", `:946` "Refunding $X to card…". H: `lib/house-league-money-words.ts:711` ("pending"), `:728` and `:804` ("· pending"), `:736` (the pill "Pending"). E: `lib/club-event-refund-words.ts:273` already "Refund on its way" (the kept form). Leave the button labels "Refunding…" (`online-payment-words.ts:1026`, `:1106`, `house-league-money-words.ts:307`): they are an act in progress, not a state. Leave `registration-words.ts:270` "Pending": that is a registration status. `tests/unit/house-league-registrations.test.ts` reads "pending". |
| **D8** the bank took the money back | **Open for E only** | T and H already match the kept form: "Returned by the bank" for a debit (`online-payment-words.ts:967`, `house-league-money-words.ts:123`, `:268`, `:810`), "Taken back by the bank" for a lost dispute (`online-payment-words.ts:1341`, `:1342`, `:1447`). E uses one word for both: the pill "Taken back" (`club-event-refund-words.ts:273`), "bank payment … was taken back after it cleared" for a returned debit (`:311`-`:313`), "Payment taken back" on the family's page (`:371`-`:372`). The event model has one `taken_back` state for both causes (`lib/club-event-refund.ts:24`), so key the wording on the payment's rail: a bank debit reads "Returned by the bank", a card reads "Taken back by the bank". **Found on the way:** the T/H debit-returned emails say "Your bank reversed …" under a subject that says "returned" (`online-payment-words.ts:1153`, `:1557`, and the receipt line `:1155` "Reversed {day}" under the title "Returned by the bank" at `:1154`). Bring those to `/marketing`. |
| **D9** recording a hand payment | **Open (T; H partly)** | T: `lib/registration-words.ts:236` "Record", `:238` "Record the …", `:240` "Paid on", `:241` "How it arrived". H's Registrations window already says "Mark received", "Date received" (`house-league-money-words.ts:360`, `:420`), but H's family record door says "Record a payment" and "Record" (`lib/families-words.ts:696`-`:698`, `:743`) beside "Date received" (`:727`). E already matches. Whether the tournament check-in and bulk "Mark paid" doors join is for `/marketing` (`TeamRecord.tsx:392` comments on it). **"How it arrived" also heads the coach dues statement** (`lib/coach-dues-statement.ts:112`, `lib/export/pdf.ts:2543`, `:3078`): that is coach money, outside this project. Leave it and say so. |
| **D10** money still owed | **Open, word not chosen** | T `registration-words.ts:235` and heading `TeamPayments.tsx:722` "Still due". H "Still owing" (`house-league-money-words.ts:92`, `:108`, `:149`). E the team bill's "Outstanding" (`lib/club-event-team-bill-words.ts:31`). "Outstanding" as an Accounting column (`lib/club-money-words.ts:1191`, `lib/club-budget-report.ts:1071`) is not a payment-path word: leave it. Owner ask W2. |
| **D11** an online payment on a staff row | **Open for E** | T and H already read "Online, card" / "Online, bank debit" (`registration-words.ts:243`, `house-league-money-words.ts:13`-`:15`). E: `lib/club-event-paid-words.ts:185` maps `card` to "Card" and `bank_debit` to "Bank debit"; it feeds the How column and export (`WhosComing.tsx:381`, `:434`, `:471`; `RefundByHand.tsx:49`). **Trap:** the same map also builds a sentence at `WhosComing.tsx:740`-`:742` (`paidOn(... how.toLowerCase())` and `paysOnline(how[rail])`). Rewriting the shared map would print "Paid online by online, card at sign-up". Add a separate label for the column and leave the sentence's source alone. The Mark received `<select>` (`WhosComing.tsx:1013`) lists hand methods only; leave it. |
| **D12** how long a card refund takes | **Open on T, H and sponsorships; E done** | "5 to 10 business days" still stands at: T `online-payment-words.ts:292` (the refund email block, used by both T and H), `:375` (T refund email), `:1067` (T staff refund window); H `lib/league-pay-words.ts:62` (the family's refund email), `house-league-money-words.ts:486`, `:563` (staff hints on the End and Price windows, shown at `EndWindow.tsx:288`, `PriceWindow.tsx:148`), `:761` (staff record); sponsorships `lib/club-sponsorship-deal-words.ts:725`, `:748`, `:755`. E says the A8 sentence already (`club-event-refund-words.ts:28`, `club-event-paid-words.ts:257`, `:312`, `:321`). The plan's line numbers for these (273, 356, 1000) are stale. **Staff windows are the catch:** "Your card company decides when it shows." is written to the payer. In a staff window ("goes back to the card, …" at `:1067`, `:761`) "your" is the club, which is wrong. Session C of Stage 1 already wrote it that way in a staff confirm (`UNRECORDED_WORDS.opening`, `online-payment-words.ts:1016`). Decide the staff form with `/marketing` (recommended: "The family's card company decides when it shows." where the payer is a family, "The team's …" for a team) and fix `:1016`. Also open: the **unserved** Payments Terms `lib/legal-documents/payments/2026-12-11.md:127` still says "5 to 10 business days" for a sponsor refund (the frozen `2026-12-10.md:128` and `2026-11-28.md:117` stay as served). `/legal` owner call O-S7 (`docs/agents/legal/LEGAL_INDEX.md:98`) is this question. Platform-admin lines about **our own** plan refunds (`app/platform-admin/orgs/[id]/MoneyTab.tsx:904`, `lib/help-content/platform-admin.tsx:255`, `:323`) are not this ruling: leave them. Owner ask W5. |
| **D13** the questions line | **Open on T and H** | T: `online-payment-words.ts:370` ("Questions about this payment or a refund go to {club}: {contact}."), `:379`, `:381`, `:800`; H: `league-pay-words.ts:26`, `:63`, `:122`, and an inline "Questions:" in `lib/online-payment-receipt.ts:399`. E's form: `club-event-refund-words.ts:33`-`:35`, `club-event-paid-words.ts:305` ("Questions? Write to {contact}." with "Questions? Reply to this email." when there is no contact in an email; silent on a page). **Collision:** Session C's P1 line (`online-payment-words.ts:872`, ruled 2026-12-11 as "Questions go to {organizer}") is in the old form. Owner ask W6. |
| **D14** a dead link | **Open on T and H** | T `online-payment-words.ts:863` "This payment link doesn’t work. Ask the organizer to email you a new one."; H `league-pay-words.ts:42` the same shape (while H's own closed-link title at `:123` is already "This link no longer works"). E: `lib/club-event-signup.ts:292`-`:294`, `club-event-refund-words.ts:433`. Sponsorships say a third thing (`club-sponsorship-deal-words.ts:619`, "This link doesn’t work. Ask the club for a new one."): not in D14; ask `/marketing` and include it if it is one line. Keep the useful second sentence ("Ask … to email you a new one") on T and H. |
| **D15** the umbrella word | **Open, needs a rule** | "card payments" is still the umbrella in places that mean card or bank debit, for example `online-payment-words.ts:912` ("The club isn’t taking card payments right now", the pay page's refusal). A grep of customer-facing strings finds many "card payment" uses and most are correct, because they mean a card (for example "A card payment for X couldn’t be recorded"). **Rule for the session:** change a phrase to "online payments" only where it names the whole group (card or bank debit), never where it names the card. List every change in the hand-off so `/marketing` can see the decisions. |
| **D16** the fee setting's label | **Open** | `online-payment-words.ts:475` "Who pays it" (the set-up window, read at `PayoutsCard.tsx:701`) against `:511` "Who pays the processing fee" (the saved card, `PayoutsCard.tsx:527`). Kept: "Who pays the processing fee" in both. Note the radio labels "Teams pay it" and "The club pays it" (`:476`-`:479`, `:512`) read fine under the longer label. |
| **D17** the button in a pay-link email | **Open, and it collides with a ruling** | T says "Pay now" (`lib/email.ts:592` the accepted-team email, `lib/online-payment-receipt.ts:257` the pay-link email, `lib/bank-debit-email.ts:68`). H says "Your sign-up" (`lib/league-pay-words.ts:133`, used at `online-payment-receipt.ts:121`, `:395`, `lib/bank-debit-email.ts:89`, `lib/email.ts:958`) by the signed-in-family drawing's Stage 1 ask 2 ("one Your sign-up button"; comment at `league-pay-words.ts:86`). That button opens the family's page, which can hold several children, and a "Pay now" there promises one action and lands on a page that shows more. Owner ask W1. |
| **D18** money format | **Open; the plan's table is partly wrong** | E and every pay page always show cents (`club-event-price.ts:80`, `online-payment-words.ts:46`). T's team record drops ".00" through `formatPaymentMoney` (`lib/team-payments.ts:121` → `lib/tournament-teams.ts:67`), read in `TeamPayments.tsx` at `:464`, `:465`, `:532`, `:595`, `:636`, `:652`, `:699` (payment and refund rows) and also at `:531` (the entry fee: a price) and `:726` (Still due: not a record). H drops it through `formatLeagueMoney` (`lib/league-money.ts:71`-`:76`), used in about 60 places (windows, list cells, summaries). "Wherever the amount is a record of money" needs a line drawn. Owner ask W4. |
| **D19** paid and refund days | **Open; the plan's premise is wrong** | The plan says T and H show "Oct 24, 2026". The code shows three conventions, not one: the moment of payment is the full stamp "Oct 24, 2026, 8:14 p.m." (`paidAtLabel`, `online-payment-words.ts:51`); H's list and the payer pages show the year **only when it is not this year** (`regDay`, `house-league-registrations.ts:103`-`:107`; `clubDay`, `components/public/PayBlock.tsx:28`-`:31`); T's team record shows **no year at all** (`paymentDay`, `lib/team-payments.ts:125`-`:128`; `TeamPayments.tsx:615`, `:687`). E uses a weekday and no year, about 45 call sites in 12 files (for example `YourEventSignup.tsx:199`, `:216`, `:218`; `WhosComing.tsx:740`-`:743`; `club-event-refund-server.ts:615`, `:662`, `:809`; `club-event-card-server.ts:300`, `:345`, `:424`), except the event receipt, which already adds the year (`club-event-receipt-server.ts:38`). Owner ask W3. |
| **D21** the part-refund sentence on the two payer pages | **Built by Stage 0 (B11); a wording pass is left** | `components/public/PayBlock.tsx:108`-`:118` already draws "Refunded $X on {day}. Still paid after this refund: $Y." for T and H, fed by `lib/team-pay-view.ts:148`-`:169` and `lib/league-pay-view.ts:107`-`:128`. It borrows the events' sentence from the events word file (`WITHDRAW_WORDS.mine.refunded`, `club-event-refund-words.ts:425`). What is left: give the sentence a shared home so T and H do not import event words, have `/marketing` confirm it, and check the whole-refund title (`W.refundedTag`) reads the same way. |
| **L8**, B11 | **Done** | A refund to a bank account is labelled as one (Stage 0). Do not redo. |
| **Unused words (§3.4)** | **Open; the list is longer than the plan's** | In `lib/club-event-paid-words.ts` I found no reader outside the file for: `refuse.takeOffNote` (`:102`), `whosComing.reversedPill` (`:187`), `whosComing.window.reversed` (`:205`), `online.mine.reversed` and `online.mine.reversedTitle` (`:270`-`:271`; `PayBlock.tsx:221`'s `B.reversedTitle` is a different object), `online.dispute.lostTitle` and `online.dispute.lost` (`:343`-`:344`). The live lost-dispute title is `REFUND_WORDS.notice.lostTitle` (`club-event-refund-words.ts:314`, read at `online-payment-landing.ts:2398`); `online.dispute.title` (`:342`) **is** used (`online-payment-landing.ts:2371`). `refuse.cancel` (`:100`), `refuse.delete` and `refuse.takeOff` (`:101`) **are** read (`app/api/admin/events/[eventId]/cancel/route.ts:51`, `.../events/[eventId]/route.ts:90`, `lib/club-event-signup-server.ts:919`), so only `takeOffNote` goes from that block. The "(not drawn)" comments are not proof of dead: many marked words are read (for example `clearingPill`, `releasedPill`, `leftTitle`). Re-prove each key before removing it, and read `tests/unit/board-ready-stage5-p4-*.test.ts` first. `held30` ("30 minutes", `:233`) stays: the plan said fine to leave. |

**Not Stage 2's, but you will see them.** U4's "Online payments stay on" notice, D20, D22 to D29 (behaviour), D28 (Stage 3).
Help that names who is told about event money was already moved by Stage 1 Session A (`lib/help-content/org.tsx`, commit
`8a4f092d1`).

---

## Owner asks, brought at the start of Session A (one message, recommendation first)

**W1 (D17).** Should the house league pay-link email button change from "Your sign-up" to "Pay now"?
*Recommended: no.* Keep "Your sign-up" on house league, say "Pay now" on tournament emails, and record D17 as narrowed.
The code reason is above: the button opens a page for the whole sign-up, and a signed-in-family drawing ruled it. *The
option not taken:* "Pay now" when one registration is owing, "Your sign-up" otherwise.

**W2 (D10).** The one word for money still owed. *Recommended:* **"Still owing."** House league, sponsorships, the coach
money exports and the club's money band already use it; "Still due" sits in two tournament places and "Outstanding" in one
event screen. *Not taken:* "Still due"; "Outstanding".

**W3 (D19).** How a paid, refunded, started or returned day is written. *Recommended:* the rule the pay pages and house
league already follow, **the year only when it is not this year**, applied to events' record days (paid, refunded, started,
returned, marked received), with the full stamp kept for the moment of payment and the tournament team record moved to the
same rule. Use one helper for it. *Not taken:* the plan's "always the year" (it would add a year to every row in the
current year on three screens that do not show one).

**W4 (D18).** What "a record of money" means. *Recommended:* an amount on a payment or refund **row or in its window**
(the confirm, the receipt line, the toast) always shows cents; list cells, summaries, prices and totals keep today's
"$150 when whole". *Not taken:* cents everywhere (about 60 H sites, a denser look on lists).

**W5 (D12).** Does A8 take the sponsorship words and the sponsor-refund sentence of the unserved `2026-12-11` Payments
Terms with it? *Recommended: yes.* One sentence on every card refund, the three `club-sponsorship-deal-words.ts` strings
change, and `/legal` edits the unserved §6 sentence in place (the way Session B2 did), recomputing the sha. This closes
`/legal`'s O-S7. *Not taken:* tournaments and house league only.

**W6 (D13 against P1).** Two rulings meet: D13 says the questions line takes the events form; P1 (ruled 2026-12-11) says
"Questions go to {organizer}". *Recommended:* D13 wins everywhere, so P1's last sentence becomes the events form
("Questions? Write to {contact}."), and where there is no contact on a page the line names the club or organizer instead of
going silent (events' page form says nothing there; a tournament page has no "reply to this email"). `/marketing` writes
the no-contact form. *Not taken:* keep P1's sentence as ruled.

---

## Session A — the asks, the words and the legal check (no code except tests that lock the words)

Needs: W1 to W6 ruled. This session decides every sentence; Session B only types them in.

1. Bring W1 to W6 in one message and record each answer in the plan, §2 Stage 2 (replace the "Stage 2" checklist's
   wording as needed; add a dated "Ruled" line, never a second copy of status).
2. **`/marketing` pass.** One table, in the plan, of the **kept sentence** for each of D7 to D17, D21, and the D12 staff
   forms, written once so Session B copies it. Items that need a sentence and not just a pick: D7's refund pill and line
   (H's "Pending" becomes "Refund on its way"; does the T staff row read "Refund on its way" or "Refund on its way to the
   card"?), D8's two words and the "reversed" emails, D9's four labels, D12's staff forms, D13/W6, D14, D15's rule applied
   to each place, D16, D21's shared home. The D11 label for events ("Online, card", "Online, bank debit") must not break the
   sentence trap above.
3. **`/legal` pass.** (a) Confirm the A8 sentence for the T and H payer pages and emails (it is softer than "5 to 10 business
   days", so it should be a short read). (b) Decide the unserved Payments Terms `2026-12-11.md:127` per W5: edit in place,
   recompute the sha in `PAYMENTS_TERMS_VERSIONS` (`lib/legal-documents.ts`), run `tests/unit/legal-*`, update the addendum
   draft (`docs/agents/legal/drafts/ONLINE_PAYMENTS_STAGE1_ADDENDUM.md`) and close O-S7 in `LEGAL_INDEX.md:98`. Check whose
   hunks are in `LEGAL_INDEX.md` and `lib/legal-documents.ts` first: both show modified in the tree. Never edit a served
   file (`2026-12-10`, `2026-11-28`). (c) **Take the Stage 1 carried item `/legal` SHOULD 1 here** (below): same file, same sha
   recompute, no second pass.
4. Add the guard test now so Session B has a target: a unit test (a new file,
   `tests/unit/online-payments-stage2-words.test.ts`) that fails if "5 to 10 business days" returns in any customer-facing
   words file other than the allowed platform-admin lines, and that locks the kept forms for the items whose words are plain
   strings (D7, D14, D16). Write it to fail first.
5. Hand-off: the decided table is in the plan; the test fails on the current words; say what Session B starts from.

---

## Session B — the mechanical changes

Needs: Session A done. `/accounting` is **not** needed for the words: no figure changes. If you find one moving, stop.

**Session A's result (2026-12-12), start here.** W1 to W6 are ruled as recommended, plus three rulings from the `/marketing`
pass (the no-contact questions line is "Questions? Contact {club}." on every path, events included; D9 narrowed; "pay online
by card" drops "by card"). Every sentence is in the plan, §2 Stage 2, **"Stage 2 kept sentences"**: copy from that table,
not from the item list above (it corrects several of the list's line numbers and adds sites the list missed:
`house-league-money-words.ts:850`, the D8 event email at `club-event-refund-words.ts:140`-`:146`, the events
`questionsLine`/`askLine`). `/legal` read every payer row (no MUST; `docs/agents/legal/ONLINE_PAYMENTS_STAGE2_SESSION_A_REVIEW.md`).
The Payments Terms edits are done (sha `7396b959…`). The guard `tests/unit/online-payments-stage2-words.test.ts` fails 6 of 7
on purpose; Session B turns all but the help block green (the help block is Session C's: four "5 to 10 business days"
lines in `house-league.tsx` and `tournaments.tsx`). **Added to Session B by the owner:** L1 (check first, report, then
the wording or timing fix), the late event fee-return words (in the table), and **L2 last, as its own item, through
`/accounting` before it is built** (it is a money rule). The fee-return door's "can never record kept" gap is recorded in
the plan for a later stage: not Session B's.

Work item by item from the table above, copying Session A's sentences. Order, easiest first, so a stop leaves a clean tree:

1. **D12** (A8) on every site listed, including the sponsorship strings and the two staff forms; fix `UNRECORDED_WORDS.opening`
   (`online-payment-words.ts:1016`). Then **D14, D16, D7, D10, D9, D13 (with P1's line `:872`), D15**.
2. **D8 for events** keyed on the rail, and **D11 for events** with its own label (mind the sentence trap).
3. **D17** as ruled (W1); **D21**'s shared home (move the sentence out of the events namespace without changing what the
   payer reads).
4. **The unused events words** (list above), each proven unread first, with the unit tests that read them updated.
5. **D18 and D19** last, as ruled (W3, W4): one day helper and one money helper, then the call sites. If the context is
   filling, **stop after item 4**, commit-ready, and say D18 and D19 are the next session (call it Session B2). They touch
   the most files.
6. **L4** (carried, below) is the one small code fix that may ride here.

Tests: update the tests that read old strings (`tests/unit/house-league-registrations.test.ts` reads "pending"; grep
`tests` for each string you change), keep the Session A guard green, and add a row to
`tests/unit/online-payments-stage2-words.test.ts` for each decision you built. Run `npm run check:spelling`.

Run `npm run check:layout -- --changed` on the screens a word change could reflow: the team record's Payment section, the
house league Registrations windows (End, Price, record), Who's coming and Refund by hand, the tournament and house league
pay pages, and the Payouts card.

---

## Session B2 — money and day formats, then L2 (added 2026-12-12 by Session B)

**Session B's result, start here.** Items 1 to 4 and L4 are built on dev (plan §2 Stage 2, "Session B built"); the guard is
green but for Session C's help block. Left, in this order:

1. **L1, RULED 2026-12-12 (owner, as recommended): build it first.** A tournament team's part refund emails "was refunded"
   while Stripe still shows it pending, and a later failure tells only staff (plan §2 Stage 2, "L1, checked"). The email now
   waits for Stripe's succeeded, as the team's whole refund on the same path already does (one path, one moment): the send
   moves out of the pending booking, and the succeeded settle (webhook or sweep) sends it once, claimed. Test both moments.
   *Still to ask:* house league has the same shape by its own ruling 6; ask whether it follows before touching it.
2. **D18 and D19** as ruled (W3, W4): one day helper (the three `clubDay`/`regDay` copies become one), one money helper, then
   the call sites. Item 5 of Session B above holds the detail.
3. **L2 last, through `/accounting` before it is built** (a house league price correction refunds the newest card payment only).

Then run `check:layout -- --changed` on the screens Session B named (it did not run: the coach and club sessions had expired and
renewing them signs everyone out; ask the owner first), and Session C follows.

---

## Session C — help, the three stale claims, and closing Stage 2

Needs: Session B done. `/docs` runs here, last.

**Session B2's result (2026-12-12), start here.** L1, D18, D19 and L2 are built on dev (plan §2 Stage 2, "Session B2 built");
house league keeps its refund-email moment (ruled). The guard is green but for this session's help block. Owed here as well:
`check:layout -- --changed` (ask the owner first: renewing the test sessions signs everyone out), and the help for L2 (a
lowered price on a child paid in two payments now refunds both, newest first) and L1 (a team's part-refund email now comes
when the refund reaches the card). `/legal` reads no new sentence from B2 (no customer words changed, only when one email
goes and how days and amounts are written).

**Help to the tournament standard (U9).** Tournaments have 18 topics under "Let teams pay online by card"
(`lib/help-content/tournaments.tsx:1045`-`:1400`: set-up, states, test and disconnect, fee, fee and the books, terms, team
pays, pay link and record, new link, paid twice, bank debit, bank debit returned, refunds, refund trouble, dispute, dispute
ends, treasurer, who sees). Compare:

- **House league** (`lib/help-content/house-league.tsx`) has the family's card and bank pay (`:1783`, `:1802`), the Registrations
  card (`:1976`), refunds (`:2056`, `:2073`, `:2087`), disputes (`:2102`, `:2119`) and bank debit (`:2136`). It has **no topic
  on turning cards on or connecting Payouts** (ten mentions of Payouts in the whole file), the fee choice and the books, the
  terms, the pay link and a new link, a payment that couldn't be recorded (beyond one Needs attention line at `:1988`), what
  to do when a refund doesn't reach the card, or who sees what.
- **Events** (`lib/help-content/org.tsx:3525`-`:3790`, 14 topics) cover price, online payment, a late payment, refunds, a
  refund made in Stripe or a payment taken back (`:3671`), cancel, withdraw, move and receipts. A grep finds two mentions of
  "dispute" in that whole section: there is no topic on answering a dispute (Stage 1 built its email, reminder and desk copy),
  and only a pointer on connecting Payouts and what it does to the books.
- Write what is missing, as short topics in the existing shape, with their `keywords` and `searchText` in the one spelling.
- **One help line per path saying what to expect about the family's processing fee on a refund** (plan §3.5, "Different on
  purpose", last bullet): the fee follows who ended it on a registration that ends, and always goes back for a payment that
  couldn't be recorded (A2). Say each path's rule once.
- **New this stage, owed help:** Stage 1 Session C's "Not in the record" group and its refund door (add to
  `online-payments-refund-trouble`, `tournaments.tsx:1324`, and `online-payments-paid-twice`, `:1240`), and the payer's P1 line.

**The three stale claims (§3.4), each read against the code:**
1. `lib/help-content/tournaments.tsx:1402` says online payments "must be switched on for your organization". The switch is
   on for everyone (`onlinePaymentsOn()`, `lib/online-payments-switch.ts`; plan §4 fact 4 notes its own stale comment).
   Remove the claim in the FAQ's `answerText` **and** in its `answer` JSX; check for a second copy.
2. `lib/help-content/org.tsx:2199`-`:2215` (the Refund policy article) lists "Tournaments, House league and Sponsorships".
   The code has a fourth source, "Club events" (`lib/refund-words.ts:26`-`:32`), once paid events are open
   (`:50`). Add it, in the same words the card shows.
3. The treasurer and Payouts. The best match I found is `org.tsx:2240`: "a treasurer sees the state as a line on the Accounting
   Overview and on a season's Money page". The code also lets the treasurer read the Accounting › Payouts tab
   (`canSeePayouts`, `lib/online-payment-access.ts:29`; `app/[orgSlug]/admin/layout.tsx:127`;
   `app/api/admin/payouts/list/route.ts:17`). **I did not find a sentence that says outright that the treasurer cannot open
   Payouts, so confirm this is the one the plan meant** before editing; check `tournaments.tsx:1345`, `:1372`, `:1382` and
   `accounting.tsx:832`-`:839` too.

**Owed from Stage 0 (the plan's §4 header says "Owed to `/docs`"; I checked and they are not done):** the delete-a-team
answer (`tournaments.tsx:984`-`:989`, still "Yes … those games are kept" with nothing about a team that has money; the code
refuses it, `lib/registration-words.ts:195`-`:213`; also check `:367`, `:828`, `:868`, whose line numbers have moved) and
the fee line in `house-league.tsx:1988`. Check them against A6 and A2.

**Close Stage 2:**
1. `npm run verify:changed`, `npm run typecheck`, the unit tests for the files touched, `check:layout -- --changed`. Report
   anything skipped and why.
2. `/review` on the diff. `/legal` on every email and notice sentence that changed (D12, D13, D14, D17 and the "reversed"
   emails). Show the owner the help diff (`/docs` ran in this session).
3. Offer a short walk of what a person can see (the refund words on three paths, the four labels on the record, one day and
   one amount format across the three paths). Say which items are proven by tests only.
4. Ask before committing. In the same commit: tick the Stage 2 boxes in plan §2 (with the commit), and **replace** the
   `payments-one-standard` board line in `docs/agents/strategy/OWNER_BRIEF_PROJECTS.json` (replace the text, never add to it;
   the line already names this prompt file in `files`). Record each of W1 to W6 as ruled.
5. Write the Stage 3 prompt. Stage 3 draws first (`/design`: U1 to U8 and D28), so that prompt starts with a drawing session
   and its asks. Or say what Stage 2 left that must come first.

---

**Session C's result (2026-12-12): Stage 2 is built on dev; nothing is left in this prompt.** See plan §2 Stage 2, "Session C built".
The Stage 3 prompt is [ONLINE_PAYMENTS_DEEP_DIVE_STAGE3_BUILD_PROMPT.md](ONLINE_PAYMENTS_DEEP_DIVE_STAGE3_BUILD_PROMPT.md).

---

## Carried from Stage 1 (not Stage 2's work, decide where they go)

Stage 1 is built but not closed. These are its open items. Bring them to the owner with a home for each; the suggestions
are mine.

1. **P2, "Clear contact details".** Ruled 2026-12-12 as a staff action, drawn first. Drawing
   https://claude.ai/artifact/ApgUGBc4AG2eqmXMMztbyH (saved copy `ONLINE_PAYMENTS_STAGE1_P2_DRAWING.html`) ; its **eight asks RULED 2026-12-12** as the drawing recommends (plan §2 Stage 1, P2). Not built; the plan's last Stage 1
   box is open for it. The field list goes to `/legal` before the build. *Suggested home:* its own short session. Not
   Stage 2: it is a screen and a rule, not vocabulary.
2. **`/legal` Session C SHOULD 1.** A §6 bullet in the unserved `2026-12-11` Payments Terms for a team payment we can't
   record (the club refunds it; the fee follows §4). **RULED 2026-12-12 (owner, as recommended).** *Suggested home:* **Session A**, with W5's edit to the same file and one
   sha recompute.
3. **`/accounting` Session C S1.** When the club paid the fee, a never-recorded payment's fee loss sits in no book.
   **RULED 2026-12-12 (owner, as recommended): one "Payment processing" line at the refund, and the confirm says so.** This is books logic and a migration (the 632 and
   637 function again). *Suggested home:* Stage 4 (the treasurer's view), or sooner if the owner wants it before the
   promote; it must go back through `/accounting`. See `docs/agents/accounting/ONLINE_PAYMENTS_STAGE1_SESSION_C_REVIEW.md`.
4. **`/accounting` Session C S3 (unverified).** A refund made in Stripe's dashboard first may leave the row reading "to
   refund". *Suggested home:* a report-only check on dev before anything is built.
5. **L4.** `sendOnlineReceiptOnce` (`lib/online-payment-receipt.ts:65`-`:78`) stamps `receipt_emailed_at` before it reads
   `payer_email`, and `if (!op?.payer_email) return;` (`:78`) leaves the claim in place, so a payment with no address reads
   "receipt sent" and is never retried. Checked TRUE in Stage 1 (reorder: read the address first, or release the claim on
   that return). *Suggested home:* Session B, as the one small code fix, with a test.
6. **Lead 3.** A won dispute recomputes an event payment's status from the tournament and house league refund table, so a
   part-refunded event payment can read "paid" (`online_payment_dispute_apply`'s won branch, migration 584, around
   `:1245`-`:1251`; `/accounting`: no amount reads it, at worst a refund press refuses until the next refund settles it).
   Checked TRUE in Stage 1 Session B, not fixed. A database change. *Suggested home:* Stage 5 (shared pieces), or a small
   migration of its own when the owner asks.
7. **Left by Stage 0 for Stage 2, not on its checklist (plan §2, "Recorded, not fixed").** **L1:** a team's part refund
   emails "refunded" when Stripe accepts it, and the refund can still fail afterwards (a wording or timing fix on the
   payer's email; I did not re-open it, check first and report before building). **L2:** a house league price correction
   refunds the newest card payment only. **A late event refund's fee-return door** still tells the owner to return our fee
   (`lib/our-fee-record.ts:305`, `lib/our-fee-return-by-hand-server.ts:6`; `/accounting` SHOULD, "reword with Stage 2"). Ask
   the owner whether any of the three belongs in Session B.

**Release order, again.** Stage 0's code (`039ee4f5a`) must not reach production before the new Payments Terms version.
Production migrations pending, in order: **631, 632, 634, 635, 637**. Stage 2 adds none.
