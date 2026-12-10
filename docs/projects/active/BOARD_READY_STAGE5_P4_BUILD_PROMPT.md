# Board Ready · Stage 5 (Club events) · Part 4: paid events

> **Status (2026-12-10): carried out; paid events are on production since 2026-12-10 (master job 304, `b52da1fbb`).** Walked and passed, all in Stripe test mode: §603 (44/44), §608 (36/36), §610 (40/40), §618 (46/46), §621 (27/27) and, on staging, §656 (19/19). **Never walked:** a club Stripe has not approved for bank debit seeing the card button alone; a priced event refusing sign-up until the refund policy and mailing address are set; a failed or reversed bank debit; a refund made in the club's own Stripe dashboard; the email bodies; anything in Stripe live mode.
> **Written 2026-11-30** (owner: "yes, write the build prompt with the separate switch"). Run it in a fresh `/clear` chat:
> *"Read and follow `docs/projects/active/BOARD_READY_STAGE5_P4_BUILD_PROMPT.md`, Session 1."*
> **Five sessions, each a new chat.** Session 1 draws what the round 2 drawing leaves open and gets it ruled; it builds
> nothing. Session 2 builds the switch, the price and the held-spot path (the club records payment). Session 3 builds card
> and bank payment. Session 4 builds money going back (cancel, withdraw, refunds) and the receipt. Session 5 opens it.
> Session 1 may merge or re-order 2–5 by ruling; until it does, keep them apart.
> Plan of record: `BOARD_READY_PLAN.md` §5 Stage 5. **The plan beats this prompt; the code beats the plan.** Where either
> happens, say so.
> Model: Opus (money, a public form, migrations, payment code that is live on production).

## What a club gets

- **A price on an event:** one price, or one for each kind of person ("Adult $40.00", "Child $15.00"), tax included, with
  the club's refund policy, and for a GST/HST-registered club the event's tax choice.
- **A family** fills in who's coming, checks every line and the refund policy, then pays by card or bank debit (a club that
  takes them) or has its spots held for a set number of days while it pays the club directly. Full reads "Sold out".
- **The family's copy:** a confirmation email that stands alone, Your sign-up showing paid or held, a receipt, and "Ask to
  withdraw".
- **The club** sees who paid and who is held, marks direct payments received, cancels in one window that tells people and
  refunds them, and finds the money under a new books heading, Club events.

## The switch (ruled 2026-11-30)

**Paid events have their own switch, separate from Events.** The free events release must be able to go whenever the
other unfinished work on `dev` is ready, with paid events off on production.

Build it first in Session 2. The shape this prompt proposes (a build choice; say so if the code argues otherwise):
`paidEventsOpen()` = `eventsOpen()` **and** (a constant, `false` · or the local dev server on the dev database · or a unit
test's seam). Copy the shape of `lib/events-open.ts` (`eventsOpenOnThisServer`) and `lib/sponsorships-open.ts`.
**No date clause**: it opens by one reviewed commit in Session 5, never by itself. Staging stays closed (it runs a
production build on the dev database).

While it is closed:
- No price, tax or refund-policy control appears; the window and every free sign-up behave exactly as before Part 4.
- **A priced event refuses sign-up. It never falls back to free.** Hold this in the database as well as the code: staging
  and older code share the dev database, and today's place function knows no price.
- No paid route answers, no pay, refund or withdraw door renders, no paid help shows, and no club sees the Club events
  books heading (a heading seeded by migration shows to clubs whatever the code says, so gate where it is offered).
- A guard test holds every door, the way `tests/unit/events-switch-guard.test.ts` does. Do not copy its date-dependent
  skip.

**What the switch does not do, said out loud:** Part 4's code and database changes still travel with the next release.
So (a) every Part 4 migration joins the production steps and is applied **before** whatever release carries the code, the
free events release included; and (b) any change to payment code that is live today (club team pay, house league,
sponsorship, the webhook, refunds, disputes) ships switch or no switch, and must be safe and tested for those on its own.
Give (a) and (b) to `/release` in every session's handoff.

## Start conditions (check again; read 2026-11-30)

1. Read `BOARD_READY_PLAN.md` §5 Stage 5: round 2 (rulings 20–33), round 3 (for what Part 5 will lean on), "Before the
   build, RULED 2026-11-27", Part 1's rulings, every Part 3 block (rulings 5, 6 and 11, and the 3B and 4 closes).
2. **Uncommitted work on Part 4's own screens** sat on `dev` when this was written: `EventWindow.tsx`,
   `FieldTimeBlock.tsx`, `ListingBlock.tsx`, `ClubEventSignupForm.tsx`, `ClubEventSignupScreen.tsx`,
   `YourEventSignup.tsx`, `ClubEventSignup.module.css` and `board-ready-stage5-p3-signup.test.ts`. Session 1 can draw
   beside it. **Session 2 does not start on those files until they are committed**; if they still aren't, stop and ask.
3. Latest migration seen: 575 (another session's, uncommitted). Take the next free number at build time.
4. Free events (Parts 1–3) are on `dev`, unreleased. Production order there already includes 556, 562, 565, 568, 569.

## The source of truth

- Drawing: https://claude.ai/artifact/AZ7sSezJQzbStt7zCiJ2CA, source `BOARD_READY_STAGE5_PAID_EVENTS_DRAWINGS.html`
  (its findings F1–F7 included).
- `docs/agents/legal/BOARD_READY_STAGE5_PAID_EVENTS_REVIEW.md` and
  `docs/agents/accounting/BOARD_READY_STAGE5_PAID_EVENTS_REVIEW.md`.
- **The drawing is older than the shipped product** (drawn 2026-11-25, before Parts 1–3 were built). Where it and a
  shipped screen or a later ruling differ, draw the difference in Session 1 and get it ruled.

## The rulings this part holds (add nothing to them; the plan's words win)

Round 2, all as recommended, 2026-11-25:
20 any event can have a price, one or per kind of person · 21 first come, nobody approves; a card club is paid in full at
sign-up, otherwise spots are held (7 days by default, never past the closing day), the club marks it received, unpaid
spots are released with one email · 22 a "Check your sign-up" step: lines, fee, total, refund policy with its fixed line,
"Sign up and pay $X" or "Hold my spots", "Sold by {club}…" · 23 the club's one refund policy, asked for in the event
window and saved as the club's; paid sign-ups can't open without it · 24 "Sold out", no waitlist · 25 a paid sign-up asks
to withdraw (the club decides); adding a person is a new sign-up and payment; a held unpaid one can end at once · 26
cancel shows who paid, with a ticked "Tell the people signed up" email, refunds card and bank payments the way they came
and lists direct payments to refund by hand; a date move sends the same kind of notice and lets any family ask to
withdraw · 27 the paid confirmation email stands alone as the family's copy · 28 tax default follows the kind (Banquet,
AGM, Other: Taxable), with the two hints · 29 typed prices include tax · 30 books heading Club events: Event tickets, its
own Payment processing, GST/HST collected; lines name the event, never a person · 31 "Receipt for event tickets", counts
only, with its foot; the link lasts 30 days past the event · 32 a Meal question and a separate health-marked "Allergies or
other food needs"; allergies only in the logged health export · 33 Part 4, before camps; clubs record payments until they
take cards.

2026-11-27: the event window's ask for the refund policy **says it covers every paid event**.

2026-11-30, amends 23: the club's refund policy is now a default, with optional wording per source, club events being
one. It is its own piece, with two payment fixes, drawn and **built before Session 3**: read the plan's "Refund wording
per source", and don't start Session 3 until that piece is built (`BOARD_READY_REFUND_WORDING_BUILD_PROMPT.md`). The
events Payments Terms version owed also takes the two refund-policy sentences in
`docs/agents/legal/REFUND_WORDING_BY_SOURCE_REVIEW.md` ("Published documents" and the re-check's "Should").

Words: "spots", never "places" (19A; the legal review's draft lines say "places"). "Public site", never "club site".
Family pages wear the club's colour (the shipped club kit), never lime.

Kinds: the window offers Banquet, AGM and Other today. Camp, Clinic and Champs day (and their tax default and heading)
arrive with their own parts; build no camp pieces here.

## `/legal` must-haves (from the review; re-run `/legal` on every built screen and email)

1. The paid email carries the whole agreement in its body; nothing relies on a link that expires.
2. The refund policy is open on the page before paying, with the fixed cancel line; a paid event can't be saved without
   a policy.
3. **The Payments Terms don't name event tickets** (§2, §9). A new version is owed before a club can sell one, and every
   new version asks connected clubs to agree again. Privacy §5/§9 and Data Terms §12 lines are owed too. The 2026-11-27
   idea of covering tickets in the sponsorship version is overtaken: that version published without them.
4. The spot is held before any charge; a payment that arrives after the spot is gone is refunded in full, automatically.
5. No person's name, meal or allergy goes to Stripe: the payment line is the event and counts.
6. Health answers stay on their clean-up clock. No retention sentence is published for a clean-up that isn't running.
7. A club can't cancel a paid event silently.

## `/accounting` must-haves

Tax by kind and inside the price; the books heading; one charge per sign-up; the card fee follows the club's Payouts
choice; a taxable refund issues a credit note and the receipt is reissued net; the receipt's fields; no donation words,
raffle or alcohol selling. A `$0` line is a line, not a charge. Run `/accounting` before handing off any session that
changes what is charged, invoiced, refunded or recorded.

**The fee record, checked in code 2026-11-30:** each online payment stores our fee's amount only. Province, rate, the tax
inside the fee and a returned debit's credit are **not built** (`PLATFORM_FEE_TAX_COLLECTION_METHOD.md`). The owner
rulings of 2026-11-22 (`GST_HST_COLLECTION_PLAN.md`) moved that work to Club Stage 12 as work to be done before online
payments switch on; the switch has been on in production since 2026-11-24 (no payment taken as of 2026-11-25). The
paid-events review asks for source kind `event` in that record. Session 1 puts it to `/accounting`:
who builds the record, and when. **It is its own item for the owner; do not fold it silently into Part 4.**

## Not in this part

| Left out | Where it goes |
|---|---|
| Sessions, ages, the waitlist, accepting, the camp receipt and heading | Stage 7 (camps) |
| Team sign-ups, invitations, "Only people with the link", "Who signs up" | Part 5 |
| Donations, raffles, a bar, part payments or deposits, a waitlist for tickets | Not planned |
| Where a paid event shows on the public site | As free events already do; new placements are Club Website's |

---

## Session 1: draw what is open, get it ruled, build nothing

**DONE 2026-11-30: drawn, and all 13 asks RULED as recommended the same day** (owner: "all as recommended"). Drawing:
https://claude.ai/artifact/3Ktbf2ZJqgX3YTQ3RWdSSR, source `BOARD_READY_STAGE5_P4_DRAWINGS.html`. **The rulings, as ruled,
are in `BOARD_READY_PLAN.md` Stage 5 under "Part 4 Session 1 drawn 2026-11-30"; read them there, not here.** Reviews with
the drafted words (policy sentences, every new email): `docs/agents/legal/BOARD_READY_STAGE5_P4_SESSION1_ASKS_REVIEW.md`
and `docs/agents/accounting/BOARD_READY_STAGE5_P4_SESSION1_ASKS_REVIEW.md`. The order of Sessions 2–5 stands (ruling 3A).
Ruling 13 logged by `/strategy` in `BUSINESS_DECISIONS.md`. Ruling 12 (our own fee record) is **not** Part 4: it is its own
Club Stage 12 item, owed before the first club connects payouts on production; Part 4 adds only an `event` kind to it.
The owner had the plain-language UX summary for Session 2 on 2026-11-30 (restate it briefly at the start of Session 2).
The list below is what Session 1 was asked; kept for the record.

One Artifact page, house layout: before/after against the **shipped** screens, true size, desktop and phone, every
highlight clickable, one numbered ask per open point with a recommendation. `/design` before hand-off, `/marketing` on
every new word, `/legal` and `/accounting` on the asks that touch them. Record rulings as ruled; give the owner the
plain-language UX summary `AGENCY_RULES.md` requires before Session 2.

Open on 2026-11-30 (re-check each; drop what a record already settles, add what the code shows):

1. **How long a paid sign-up is kept.** Part 3 ruling 6 removes a whole sign-up 90 days after the event (30 after a
   cancel). A paid one carries receipts, refunds, disputes and the by-hand refund list, and the paid-events `/legal`
   review (older than ruling 6) assumed names stay. What stays, what goes, when; and what the published sentence says.
2. **Members limited to some team groups: do they see event money?** Part 1 ruling: "Ask again when Parts 3–5 bring
   sign-ups and money into Events." Part 3 ruled they see who signed up; money is unruled.
3. **Card payment and the order of building.** Both are ruled behaviour (21, 33). Recommended to the owner 2026-11-30,
   not ruled: both in Part 4, the club's own recording first.
4. **The refund policy's home for a club with no card account.** It lives on the payment-account row, which can't exist
   without a Stripe account; 21 and 23 need it for a club that only records payments. Where it is stored (build) and
   where that club later reads and edits it (draw).
5. **The price section in today's window:** the drawing has Cancel / Save; the shipped window saves as you go. Also:
   a price changed after people signed up; free turned paid, or paid turned free, with sign-ups already; spots and the
   closing day beside the holding days.
6. **Changing a sign-up with money on it:** Part 3's "Change your answers" and "a person can come off" against ruling 25,
   for a held one (does the amount drop?) and a paid one (answers only?). A sign-up whose lines total `$0`.
7. **Held spots:** counted against spots from the moment held; the release (when it runs, the one email, a club marking
   received on the last day); an abandoned card checkout and a bank debit still clearing (house league's overdue
   handling is the nearest pattern; no held-spot expiry exists today).
8. **Doors that destroy money records:** Take off the list, Delete this event, the clean-up and "Can't come anymore" all
   delete today. What each does, or refuses, once money has moved.
9. **Cancel and moving:** Part 3 ruling 11's free cancel emails on the press; ruling 26 makes it a tick for paid. A moved
   date emails nobody today; 26 names the date (the legal review adds the place). Put it back after refunds.
10. **The event's tax setting:** a club's GST/HST registration and number are recorded only in Sponsorships' settings.
    One place the club says it, or a second; what an unregistered club sees.
11. **The Payments Terms version:** its words (`/legal` writes), when it publishes against the opening, and what a
    connected club meets.

---

## Session 2: the switch, the price, and spots held while the club is paid

**BUILT 2026-11-30** (walk §603, https://claude.ai/artifact/DTiQidAzDyetwWfVY27XSw; migration 578 on dev). What was built, the build
choices and what the reviews changed are in `BOARD_READY_PLAN.md` Stage 5 under "Part 4 Session 2 BUILT 2026-11-30". The list
below is what Session 2 was asked; kept for the record. **Session 3 starts from there.**

Order: the UX summary and task list → the switch and its guard test → the migration (dev only at the owner's yes;
dictionary, snapshots, production step) → the window's price, holding days, refund policy and tax → the public sign-up
with its check step, "Hold my spots" and "Sold out" → the email → Your sign-up (held) → the release of unpaid spots →
Who's coming with payment states and Mark received → the Club events books heading and its lines.

**What Session 1's rulings add to Session 2** (the plan's words win; drawing tabs 1–4 and 8–9 are the pictures):
- **Start check first:** the Part 3 screen files in "Start conditions" item 2 must be committed. If not, stop and ask.
- **Settings (rulings 4, 10):** a Refund policy card (owner only, saves as you go, blank refused, there with or without
  Stripe), stored apart from the payouts account; the Payouts card and the "Before you set up payouts" window read and
  start from it. A GST/HST card for the one registration fact (owner, admins, treasurer), with the day it took effect;
  Sponsorships' Invoice details keeps its switch for the same fact. Nothing existing loses its policy or registration.
- **The window (ruling 5):** Free · One price · Adult and Child ($0.00 allowed; no other kinds); Taxable/Exempt only for a
  registered club; "Hold spots for" and "How families pay" for a club that doesn't take cards; the policy read-only (the
  owner writes the first one in the window; anyone else reads the owner line, and the event still saves). A price or tax
  change is for new sign-ups only; paid to free refused while anyone with a price is coming. "Free." leaves the tick hint.
- **Freeze on the sign-up (rulings 1, 5, /accounting):** each sign-up keeps its prices, its tax class, the rate and the
  club's number as they were; tax worked once on the total. The payment record lives apart from the swept sign-up, so the
  clean-up and Take off the list can't reach it; names and answers still go on Part 3's clock.
- **The public side (drawing tab 3):** price on the box at its weight ("Tax included." only when taxed); "Sold out" on a
  priced event only (a free one keeps "This event is full."); per-person prices; the keep line replaced with `/legal`'s;
  "Check your sign-up" with first names, the contact, the hold, the policy open with its fixed line, "Hold my spots" and
  the seller line. **The fixed line is "If {club} cancels or moves this event, it refunds what you paid."** (ruling 9).
- **Held spots (ruling 7):** counted from the press; held to the end of the sign-up day plus the club's days, or the end
  of Sign up by if sooner; free and read as ended the moment the hold ends; the one email ("Spots released: {event}", no
  Sign up again) within hours from the existing six-hourly job. Mark received up to then; after it, only if spots remain.
  A mistaken Mark received is undone by a visible entry, never deleted.
- **Your sign-up, held (ruling 6):** taking a person off lowers what's owed; Can't come anymore ends it at once.
- **Who's coming (drawing tab 4):** five figures (the shipped three, Paid, Held, unpaid), Amount, Payment and How columns
  (no dotted joins), a Released fold under Can't come anymore, the phone's rows; the sign-up window keeps its shipped rows
  and adds Amount, Payment and Mark received (house league's window).
- **Who (ruling 2):** event money follows Events; every money act records who and when; the words where Events is given
  name the money it lets someone handle. The treasurer sees Club events in the books, not Events.
- **Doors until Session 4 (ruling 8, and a guard of this prompt's own):** Delete this event is refused once anyone is held
  or has paid. Until Session 4 builds refunds, **Cancel and Take off the list are refused on a sign-up the club has marked
  paid** (the shipped free cancel email would tell a paying family "nothing you need to do"); a held sign-up can be taken
  off as today. Say so in the window, and lift it in Session 4.
- **Emails:** "Spots held: {event}" (the family's copy, standing alone: lines as counts, total and tax, the hold and How to
  pay, the policy with its fixed line, the seller in the foot, no names) and "Spots released: {event}". `/legal`'s file holds
  the drafted words; Reply-To is the club's contact.
- **Not in Session 2:** card and bank (Session 3); refunds, the cancel window, moving, Ask to withdraw, credit notes and the
  receipt (Session 4).

## Session 3: card and bank payment

**BUILT on dev 2026-12-01, committed `07f0fdd41`** (walk §608, `BOARD_READY_STAGE5_P4_S3_WALK.html`; migration 581 on dev). What was built, the three
owner rulings of the day, the build choices and what the reviews changed are in `BOARD_READY_PLAN.md` Stage 5 under "Part 4
Session 3 BUILT". The list below is what Session 3 was asked; kept for the record. **Session 4 starts from there** — its "Left,
said out loud" list is Session 4's to pick up (a club's own Stripe refund on an event payment, a reversed debit's notices, the
dispute lock order, the retry sweeps, the clearing cap).

**Run it with:** *"Read and follow `docs/projects/active/BOARD_READY_STAGE5_P4_BUILD_PROMPT.md`, Session 3."* (updated 2026-11-30,
after walk §603).

**Start conditions (check each again; a fresh read beats this list):**
1. Walk §603 PASSED 44 of 44 on 2026-11-30; its calls are ruled (plan Stage 5, "Walk §603's four calls").
2. **The refund wording piece is BUILT** (plan Stage 5, "Refund wording per source"; drawing
   https://claude.ai/artifact/Unshcw9wzmshfnRjcWpMgu, seven asks open on 2026-11-30). It makes an event's policy the club's
   default or its club-events wording, and its fix (a) keeps the refund words with EVERY online payment. Session 3's card
   payment reads and keeps the words through that piece; it never builds its own copy. **If that piece isn't built, stop
   and say so.** (Built 2026-11-30, mig 580: the one rule is `lib/refund-words.ts`; an event payment passes its kept words
   to `online_payments.refund_policy`, adds the acceptance sentence and a "changed" line naming the button pressed, and its
   receipt and dispute facts quote `club_event_payments.refund_fixed_line` with the words. See the plan's build record.)
3. Our own fee record (ruling 12, Club Stage 12): read its status on the board. Session 3 builds everything else; the
   late-payment refund's return of our own fee (ruling 13) needs that record's credit record and stays unable to run until
   it exists. Paid events can't open before it either (Session 5).
4. Latest migration seen: 580. Take the next free number at build time; dev only at the owner's yes.
5. Restate the plain-language UX summary (AGENCY_RULES.md) and give a task list before any code.

**What Session 2 left for this session** (commit `68bdfc17c`; plan Stage 5 "Part 4 Session 2 BUILT" — read the code, not this list):
- **Every club records payments today.** Session 3 introduces the card club (ruling 3): a club whose payouts account takes
  charges offers ONLY paying at sign-up; a club that doesn't offers only Hold my spots. ⚠ The walk club (`uat-rep-club`) has
  a payouts account, so it becomes a card club the moment this lands: the hold path needs a club without payouts in this
  session's walk.
- **The check step** (`CheckStep`): when families pay the processing fee, they pick card or bank debit, each with its own
  total (ruling 3; the sponsorship pay block's shape, Stage 6 round 2 ask 1). The total and tax the family read are already
  checked inside the database's lock (ES014): keep that for card.
- **The money record** (`club_event_payments`, written only by mig 578's functions): `paid_method` allows e-transfer, cash,
  cheque and other only — card and bank need a migration. A card page holds spots 30 minutes with no reminder (ruling 7);
  abandoned card-page details go within a day (ruling 1); a clearing bank debit holds the spots, a failed one releases them
  with its own email (/legal's words in the Session 1 asks review). The spot is held before any charge (/legal must-have 4);
  a payment that lands after the spot is gone is refunded in full by itself and the payer emailed (ruling 7).
- **`online_payments`** needs an `event` flow: its flow and shape checks, the insert guard, a key to the payment record, a
  one-open index; and every trap under "Facts read from the code" (landing, refund permission, the Stripe cost line, the
  receipt email, disputes, the platform admin list, endings) named and tested. Bank debit comes from house league's path;
  sponsorship's is card only. Nothing about a person goes to Stripe (/legal must-have 5): the line is the event and counts.
- **The Payments Terms:** a card-priced event is refused until the connected club agrees to the new version (ruling 11). That
  version is written in Session 5, so the refusal reads its version constant.
- **Books:** the Club events heading has only Event tickets today. Its Payment processing item arrives here with the card fee
  (ruling 30), booked the way the club's Payouts fee choice says (/accounting).
- **§603 call 1 (ruled 2026-11-30): the heading is made when a club FIRST PRICES an event**, not at the first Mark received as
  built, so a treasurer can budget event tickets before money arrives. Today `club_event_money_word` (mig 578) is called only
  by Mark received; make it at the first priced save too. Prices are written only while paid events are open, so it still
  never shows while they're closed — keep that true (the guard test's "never seeded" check stays).
- **§603 call 2 (ruled 2026-11-30): a GST/HST change shows on the owner's activity log.** The Settings card's route writes
  `gst_hst_registration_changed` but it isn't in `AUDIT_LOG_ACTIONS` (`lib/member-audit.ts`); Sponsorships' Invoice details
  switch changes the same fact and writes only `sponsorship_invoice_details_changed` — cover both doors.
- **Who's coming:** How reads Card or Bank debit; a card or bank payment is never "undone" like a recorded one (refunds are
  Session 4).
- **The switch:** every new door (the checkout route, the webhook's event branch, the pay pages) asks `paidEventsOpen()` and
  joins `tests/unit/paid-events-switch-guard.test.ts`.

A new flow on the shipped online-payment path: checkout, the application fee, the webhook and landing, the fee payer's
line, the late-payment automatic refund, disputes, the receipt of payment. On the late-payment refund FieldLogicHQ returns
its own application fee and the club carries only Stripe's cost (ruling 13, logged in `BUSINESS_DECISIONS.md`
2026-11-30); it needs ruling 12's fee record and its credit record, so that refund can't go live before them. Run `/accounting` and `/legal` before the code
(what goes to Stripe) and after it.

## Session 4: money going back, and the receipt

**4A BUILT on dev 2026-12-01, committed `c638da81d`** (migration 584 on dev; walk §610 https://claude.ai/artifact/NthnaYmpTHP1PqBWX64Unf; drawing
https://claude.ai/artifact/WaP46iNY1CMRSPVQMW1S81, 13 asks ruled). What was built, the reviews and what is left are in `BOARD_READY_PLAN.md`
Stage 5 under "Part 4 Session 4A BUILT". **4B starts from there** (its "Left, said out loud" list included).
**4B opened and drawn 2026-12-01** (drawing https://claude.ai/artifact/FtW4FovinYoJmA2sMeBek2, eight asks; plan Stage 5 "Part 4 Session 4B
opened"). The owner ruled: build straight after the asks are ruled, walk §610 not a gate. **All eight asks RULED A 2026-12-02**
(plan "Part 4 Session 4B RULED"). **4B now has its own prompt, `BOARD_READY_STAGE5_P4_S4B_BUILD_PROMPT.md` (two sessions), and
waits for `EVENT_PAGE_LAYOUT_BUILD_PROMPT.md` Sessions 1 and 2 to be committed** (owner 2026-12-02). Run 4B from that file, not
from this section.

**SPLIT 2026-12-01 into 4A and 4B** (owner, opening Session 4: "build now, split into 4A and 4B, calls as recommended"; the
three rulings are in `BOARD_READY_PLAN.md` Stage 5 under "Part 4 Session 4 opened"). **4A:** Session 3's leftovers, the refund
engine and Refund by hand, Refund and take off the list, Cancel and Put it back. **4B:** Move it and tell them, Ask to withdraw,
the Receipt for event tickets with Email me my link, the clean-up for paid sign-ups. Walk §608 was not a gate (built ahead at the
owner's word); its two calls were ruled A and A. 4B runs with *"…Session 4B"* once 4A is committed; the opening briefing below
applies to 4B too, against 4A's walk.

**Run it with:** *"Read and follow `docs/projects/active/BOARD_READY_STAGE5_P4_BUILD_PROMPT.md`, Session 4."* (written 2026-12-01,
after Session 3 was committed `07f0fdd41`).

**Open the session by telling the owner, in plain words and before any reading or code, these three things:**
1. **What Session 4 accomplishes** (the list under "What Session 4 builds", said as what a family and a club can now do).
2. **Whether it waits for a walk** — read the QA ledger first and say what you find, then recommend; the owner decides:
   - **Walk §608** (Session 3, card and bank debit; https://claude.ai/artifact/Tz8nPUiifrpGB6cFWaUuxv). Session 4 changes the same
     code paths (the landing, the refunds, the club's sign-up window), so a problem the walk finds would be reworked twice.
     **Recommend walking §608 walks A–E before building** (about 30 minutes on this computer; seed with
     `node scripts/seed-event-card-walk.mjs`). Walk F (bank debit) needs dev pushed to staging and need not hold Session 4. If
     §608 is not walked, say so and ask: walk first, or build now and accept the rework risk (pre-customer, the owner has
     allowed building ahead of QA before). Never treat an old walk as a gate by itself (owner rule).
   - **Walk §607** (refund wording per source) is NOT a gate: Session 4's receipt and credit notes quote the kept words, so
     mention it only as useful context if it is still unwalked.
   - Its two owner calls (what a failed bank debit keeps; the club's phone on the copy): build what was ruled, or ask.
3. **What needs drawing first** (see "Drawn, and not drawn" below), and the plain-language UX summary AGENCY_RULES.md requires,
   then the task list. No code before the owner has had these.

**Start conditions (check each again):**
1. Session 3 committed `07f0fdd41` (record `6b26e7769`). Migration 581 is on dev. Latest migration seen: 581 — take the next free
   number at build time; dev only at the owner's yes.
2. Our own fee record (ruling 12, Club Stage 12): read its board line. Club refunds keep our application fee (Session 3's guard
   test holds that only the late-payment refund returns it); the fee record's credit pair is not Session 4's unless ruled.
3. Read the plan's Stage 5 "Part 4 Session 1" rulings 1, 6, 8 and 9 (withdrawing, the doors that delete, cancel and move), the
   accounting rulings on refunds (credit note on a taxable refund, the receipt reissued net, the fee line back only if the club
   ticks it), "Part 4 Session 3 BUILT" (especially "Left, said out loud"), and both Session 3 reviews:
   `docs/agents/legal/BOARD_READY_STAGE5_P4_SESSION3_CARD_REVIEW.md` and
   `docs/agents/accounting/BOARD_READY_STAGE5_P4_SESSION3_CARD_REVIEW.md` (their after-build sections list Session 4's items).
4. Broad reading goes to helpers (CLAUDE.md); argue from the code, not this list.

**What Session 4 builds** (the plan's words win):
- **Cancel** (ruling 9): one window that shows who paid and how and what the fees cost the club; refunds card and bank the way
  they came (a failed or pending refund moves to Refund by hand by itself); puts recorded payments on **Refund by hand** (each
  "Mark refunded" writes the books reversal and its credit note); ends held sign-ups; always sends the email, in its three
  wordings. Put it back reopens sign-ups; refunded ones stay ended with no email. **Lifts Session 2's guard** (Cancel, Take off
  the list and Delete refused once money moved; the database's ES022/ES030) as each door gets its refund.
- **Move** (ruling 9): a new day, start time or place on an event with priced sign-ups waits for "Move it and tell them"; the
  notice goes to standing sign-ups and lets any family ask to withdraw. A free event's move stays silent.
- **Refund and take off the list** (ruling 8): on a paid sign-up, card and bank back the way they came, recorded payments onto
  Refund by hand, one email to the contact; the refund and credit note written before the names go; the payment record stays.
- **Ask to withdraw** (rulings 6, 25): the family ticks one person or everyone, no box to write in; the club sees its fee cost
  before it refunds, decides, and its answer is emailed. A part refund gets its own credit note; the receipt is reissued for
  what's left; the family's processing-fee line comes back only if the club ticks it.
- **"Receipt for event tickets"** (ruling 31, /accounting's receipt fields) and **"Email me my link"**; the receipt link lasts 30
  days past the event; reissued, never edited. Session 3 deliberately shows no receipt link yet.
- **The clean-up as ruled** (ruling 1) for paid sign-ups, and the records that must outlive it.
- **Session 3's leftovers** ("Left, said out loud" in the plan): a refund the club makes in its own Stripe dashboard on an event
  payment is booked (today it is only logged); a bank debit reversed after it cleared tells the club and the family (/legal
  SHOULD 7 words) and settles the sign-up's state; a reversed payment's sign-up state; the lost-dispute lock order (re-create
  mig 534's dispute function taking the event record before the payment); a retry sweep for a late refund still pending a day on
  and for a family's copy that didn't send; a cap on a clearing bank debit (house league's overdue rule is the pattern); the
  cancelled-event variant of the late-payment email.

**Drawn, and not drawn.** The Session 1 drawing (https://claude.ai/artifact/3Ktbf2ZJqgX3YTQ3RWdSSR) has tab 5 "Changes and
withdrawing", tab 6 "Doors that delete" and tab 7 "Cancel and move"; the round 2 drawing (https://claude.ai/artifact/AZ7sSezJQzbStt7zCiJ2CA)
has the receipt. Both are older than the shipped Session 2–3 screens (Who's coming, the sign-up window, Your sign-up, the
card and bank states). **Check each piece against the shipped screen first.** What no drawing covers — at least the Refund by
hand list, the club's answer to Ask to withdraw, the credit note's own screen or document, "Email me my link", and how the
cancel window reads with card, bank, clearing and recorded payments together — is drawn in ONE Artifact page (house layout,
before/after against the shipped screens, true size, desktop and phone, one numbered ask per open point with a recommendation,
`/design` before hand-off) and ruled by the owner **before** the code for that piece. A piece fully drawn and ruled can be built
while the rest is drawn.

**Reviews:** `/legal` and `/accounting` before the code (refunds, credit notes, the receipt, every new email) and after it.
Every new email's words come from `/legal`; "spots", never "places".

**Closing:** as "Closing each build session" below, plus: the paid-events switch guard covers every new door; the shipped
house league, tournament team and sponsorship refunds are untouched (their suites pass); hand `/release` (a) the migration's
production step and (b) any live payment code touched.

## Session 5: open it

The policy versions, the help (inside the Events article; paid paragraphs are hidden by condition, since the held-article
list hides whole sections only), the Facts doc through `/strategy` (no new price, band or key), the layout sweep's
screens, the switch's one commit, and the release order for `/release`. **Opening is the owner's yes, in that chat.** If
the free events release has already gone by then, this is its own policy version and release.

---

## Facts read from the code (a helper's census, 2026-11-30: re-check each before relying on it)

- **Window and checks:** the sign-up block in `EventWindow.tsx`, `checkEventDraft` (`lib/club-events.ts`),
  `lib/club-events-server.ts`. "Free" wording to change: `lib/club-events-words.ts`, the Events article in
  `lib/help-content/org.tsx`.
- **Sign-up:** the place route → `lib/club-event-signup-server.ts` → `club_event_signup_place` (migration 569). States are
  `coming` / `not_coming` / `taken_off`; spots count `coming` only. `club_event_signup_sweep` deletes whole sign-ups.
  Cancel emails: `sendEventNotices`; a date change sends nothing; deleting an event cascades its sign-ups.
- **Payments, shared:** `online_payments` (migration 358; its `flow` and shape checks and insert guard, migration 530),
  `lib/stripe-connect.ts`, `lib/online-payment-fee.ts`, `app/api/payments/connect-webhook/route.ts` →
  `lib/online-payment-landing.ts`, `lib/online-pay-pages.ts`.
- **Per source:** house league (`app/api/pay/league/[token]/route.ts`, `lib/league-pay-link.ts`, withdraw request,
  migration 370) and sponsorship (`lib/sponsor-card-server.ts`; **card only**, so take bank debit from house league).
  Refund policy and fee payer: `org_payment_accounts` (`stripe_account_id` is required).
- **Traps:** a new flow can fall through to team or league handling (landing, refund permission, the Stripe cost line,
  which would silently write none, the receipt email, disputes, the platform admin list, endings). Name each and test it.
- **Tax:** registration and number only on `club_sponsorship_settings`; rates `lib/gst-hst-rates.ts`; Sponsorships adds
  tax on top, events include it (29).
- **Books:** library headings and items are seeded by migration; also `lib/coach-budget-item-tiers.ts`,
  `lib/club-ledger.ts`, `lib/club-money-words.ts`, `lib/club-ledger-read.ts`, `lib/club-money-figures.ts`,
  `lib/online-payouts.ts`. A platform category "Events" already exists; 30 asks for Club events.
- **Switches:** `module-entitlements` closes whole places only, so it can't carry this one.

## Standing rules

- Branch `dev`. Explicit paths only; a private index for files other sessions hold. No commit or push without the
  owner's yes.
- Migrations: dev only at the owner's yes; dictionary and snapshots in the same unit of work; each added to
  `MANUAL_PROD_STEPS.json` in order.
- `npm run verify:changed` and `npm run typecheck` (`NODE_OPTIONS=--max-old-space-size=8192`); type-check a clean copy of
  a commit. Restart the dev server before the owner tests.
- Test card payments with Stripe test keys only. Staging shares the dev database and receives the test events: old code
  there can act on local test data.
- Production: counts and schema only.
- Record the commit and walk number in the plan, the prompts index row and the board line, in the same commit.

## Closing each build session

`/legal` re-check, `/accounting` where money changed, one `/marketing` pass, `/simplify` then `/review`, `/ux` at 390, a
probe, then a checkable Artifact walk (20–50 boxes, one action each, exact logins with password `UATPassword2026!`: the
club owner, the registrar, the treasurer, a signed-out family). Each build session's walk or tests also show that a free
event is unchanged, and the guard test shows paid events closed off the local dev server. Commit at the owner's yes. Hand
back the commit hashes, the walk number and what `/release` must do.
