# Board Ready · Stage 5 · Part 4 · Session 5: opening paid events

> **Status (2026-12-10): carried out.** The switch is on and paid events are on production since 2026-12-10 (master job 304, `b52da1fbb`); the Payments Terms and the Privacy, Data and Terms versions dated 2026-12-10 are in force. Walk §656 passed 19/19 on staging.
> **Written 2026-12-03** (owner: "yes, write the prompt to kick that off", after walk §618 passed 46 of 46 and 4B committed `be9ce917e`).
> **One new `/clear` chat:** *"Read and follow `docs/projects/active/BOARD_READY_STAGE5_P4_S5_BUILD_PROMPT.md`."*
> Model: Opus (live payment terms, a policy round, migrations that must reach production in order, a switch that turns money on).
> Plan of record `BOARD_READY_PLAN.md` §5 Stage 5, the blocks "Part 4 Session 4B, Session 2 opened … BUILT and CLOSED" (its
> **"Recorded for Session 5"** paragraph is this session's checklist) and ruling 11 (Payments Terms). Also
> `BOARD_READY_STAGE5_P4_BUILD_PROMPT.md` "Session 5: open it". **The plan's rulings beat this prompt; the code beats both.** Where
> either is wrong, say so before building.
> **Opening is the owner's yes, in this chat, and nothing here may flip the switch on its own.** A session that ends with the
> switch still closed and every owed piece ready is a finished session.

## What a club and a family can do afterwards

- **A club can sell a priced event to families on production**: a price on the event, spots held, card or bank debit, the
  family's copy and receipt, withdrawals, moving and cancelling with refunds, and Email me my link, all of which have been
  built and walked behind one switch (`paidEventsOpen()`).
- **A club that connected payouts reads and agrees to terms that name event tickets** before its first card-priced event is
  offered. A club that only records payments by hand agrees to nothing new.
- **Every family is told, in the policy, what we do with what the new emails and refunds touch** (the four new email triggers,
  the receipt resend, Email me my link, the "deleted at once" answers of a withdrawn person).

## Open the session by telling the owner, before any reading or code

1. **What this session accomplishes**, said as what a club and a family can do on production once it is done.
2. **What it will NOT do on its own:** apply anything to production, send the policy notice, or flip the switch. Each is the
   owner's yes, one at a time.
3. **Whether anything is a gate.** Read the QA ledger: §618 (4B) passed 46 of 46 on 2026-12-03; §608 (card and bank) passed
   2026-12-02. An old walk is never a gate by itself; say what is and isn't walked and recommend.
4. Then the plain-language UX summary AGENCY_RULES.md requires and the task list. **No code before the owner has had these.**

## Start conditions (check each again; do not trust this list)

1. `git status` / `git log`: 4B is committed `be9ce917e`; the owner's walk is recorded. Other sessions hold uncommitted work on
   `dev` (the Club Website Stage 5 sponsor report and its migration 593 were in the tree when this was written). **Stage explicit
   paths only; partial-commit shared files with a private index.**
2. **What production has.** Production has none of 586, 589, 590, 592 (counts and schema only; never rows that hold a person's
   information). Re-read `MANUAL_PROD_STEPS.json` for the order and for any later entry another project added. Read
   `docs/agents/ops/` release history before saying anything about what is or isn't on production.
3. **The free-events release.** Free club events went to production 2026-12-01 (job 298). Confirm that, and confirm what the
   paid code in later commits adds on top of it (the code paid events need is already in `dev`; it ships dark).
4. Branch `dev`. No commit or push without the owner's yes. Broad reading goes to helpers (CLAUDE.md); argue from the code.

## The work, in the order it has to happen

### A. Recorded for Session 5 (owner 2026-12-03, as recommended): five small gaps, built BEFORE the switch opens

Read the plan's "Recorded for Session 5" paragraph and check each against the code first; fix each or say why not.

1. **A page already open at a move.** A family with the sign-up page or the card/bank page already open when the club moves the
   event can still submit on the old day and is then treated as "paid after the move" (ordinary request, no move email). The
   sign-up and the card/bank presses should check the day they were shown and, if it changed, show the new day and ask again
   rather than take the money.
2. **A hold already running is not re-timed at a move** (moved earlier, it can outlast the event). Decide the rule (recommend: a
   hold never outlasts the event's new start) and test it.
3. **A family on the card page at the moment of a move is not told.** Decide with `/legal` whether the move email is enough once
   (1) lands, or whether the card page needs a line.
4. **The answer's amount check is not atomic with the answer** (a millisecond window; nothing is booked wrongly). Fix it if it is
   cheap and safe; otherwise record why not.
5. The two "Left, small" items in the plan (the unlocked event window on a cancelled event that still owes refunds and on a
   finished event with sign-ups standing; the receipt printing the live day on a stored version after a move on a record nobody was
   standing on): read, then fix or record.

Also read the plan's **"Left open from the review, not fixed"** list (Session 1): a lost dispute reversing the books by the full
original amount, a cancelled event's "owed" figure and a by-hand withdrawal, a refund email claimed before it is sent, a quick
second tap on Ask, a request left open on a swept sign-up, an everyone-yes while a withdrawal refund is on its way, and 589's
backfill not being safe to run twice. **For each, say whether it can wait until after the switch opens and why; the owner
decides.** Anything that touches money a family has paid is a candidate to fix first.

### B. The policy round (`/legal` writes; the owner sends)

- **Privacy Policy and Data Terms**: the sentences `/legal` listed (Privacy §5, §6, §9 after a clean production run of the hold
  release, §11; Data Terms for migration 586's "deleted at once" version), including the four new email triggers (the club's
  answer, Mark refunded, a dashboard refund, the receipt resend) and Email me my link (M7). Start from
  `docs/agents/legal/BOARD_READY_STAGE5_P4_SESSION4B_REVIEW.md`, both `..._BUILD_RECHECK.md` files, and
  `BOARD_READY_STAGE5_P3_S4_POLICY_REVIEW.md`. A version already frozen is never re-drafted; check what is frozen first
  (the policy version of 2026-12-02 on a club's own words naming a player is already frozen; do not draft another for it).
- **Payments Terms** (ruling 11): one new version naming event tickets and camps, the late-payment refund we make
  ourselves with our application fee returned, the club-as-seller sentence, the fee as the club sees it. In force before the
  switch opens; **30 days' email notice first if any club has agreed to today's version on production** (count it; do not read
  rows). A connected club meets the shipped "Read and agree"; its card-priced events are refused until it has agreed.
- **The "refused until agreed" gate reads the version constant.** The 4A/Card sessions built the refusal; Session 5 writes the
  version it reads. Confirm the refusal, the dev bypass (it passes on the local dev server) and that staging stays closed.
- **`/legal` runs before any wording is written into the product, and again after.** What it flags that a professional should
  look at is the owner's call (no lawyer gate). A policy that promises what the product doesn't do is a defect, not copy to soften.
- **Sending is the owner's press**: Records › Policy notice, "Send the notice". Nothing in this session presses it. The board
  already carries that as owed.

### C. The help and the facts

- **Help (`/docs`)**: the Events article gains withdrawing, moving, the receipt and Email me my link; **paid paragraphs are hidden
  by condition** (the held-article list hides whole sections only), so they show only when the switch is open. Keep one spelling
  (`check:spelling`).
- **The Facts doc through `/strategy`**: no new price, band or key is expected. Reconcile against
  `docs/agents/strategy/PLAN_PRICING_FACTS.md` and say so; if the fee wording or anything gated changes, that is drift to route to
  `/strategy`, never a new number written here.
- **`/accounting` before hand-off** (money changes): the receipt, credit notes, the books heading for Club events, the fee
  record. Apply what it finds or record it as an owner question.

### D. The release order, for `/release`

Hand `/release` an exact list, not a summary:
(a) migrations **586, 589, 590, 592** in that order after whatever production already has, each with its COUNT-only check
(589's backfill is not safe to run twice); anything numbered later by another project goes in its own place;
(b) the live payment code those migrations re-create (`club_event_refund_done`, `club_event_receipt_body`,
`club_event_withdraw_ask`, `club_event_withdraw_answer`, the two refund functions 586 re-created) is safe for every other flow;
(c) the policy versions are in force **before** the switch (30 days' notice if any club had agreed);
(d) **the switch's one commit** is separate, reviewed, and the owner's explicit yes; staging keeps its own value;
(e) the layout sweep's screens run on staging or a local production build (never the dev server);
(f) the free events release and the paid code that ships dark.

### E. The switch

Only after A–D are done and the owner says so, in this chat: the one commit that makes `paidEventsOpen()` true on production.
Before it: `tests/unit/paid-events-switch-guard.test.ts` passes and lists every door; a free event is unchanged; the house league,
tournament team and sponsorship refund suites pass untouched. After it is on production the owner presses; this session records
what was flipped and when, in the plan, the prompts index row and the board line, replacing the old text.

## Tests and closing

- Add to the existing suites; don't replace them. Every item in A gets a test through each door it touches.
- `npm run verify:changed` and `npm run typecheck` (`NODE_OPTIONS=--max-old-space-size=8192`). Restart the dev server before the
  owner tests anything.
- `/legal` (every new wording, again after), `/accounting`, one `/marketing` pass on any string, `/simplify` then `/review`,
  `/ux` at 390 for any new screen, a probe in Stripe test mode for what A changes (a move while a page is open; a hold at a move),
  then a checkable Artifact walk (20–50 boxes, one action each, exact logins with `UATPassword2026!`) and a QA ledger section
  (next free number; never sort the section numbers). The walk shows a free event unchanged and paid events closed off the
  local dev server.
- **Every new artifact comes with 5 cleanup candidates** (CLAUDE.md): list the first five under "Queue" in
  `docs/agents/ops/ARTIFACT_CLEANUP_QUEUE.md`, with a recommendation each.
- Commit only at the owner's yes, explicit paths, `git show --stat HEAD` afterwards; record the commit and walk in the plan, the
  prompts index row (Stage 5 Part 4) and the board line in the same commit.

## Standing rules

- Migrations: dev only at the owner's yes; dictionary and both snapshots in the same unit of work; each added to
  `MANUAL_PROD_STEPS.json` in order. Production: counts and schema only.
- Test card payments with Stripe test keys only. Staging shares the dev database and receives the test events.
- "Spots", never "places"; one spelling everywhere a customer can read it.
- Disagree out loud: if a rule above is wrong for what the code does, say so before building.
