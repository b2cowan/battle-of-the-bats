# Board Ready · Stage 7: camps and clinics

> **Written 2026-12-17** (owner, from the board's Board Ready line: "yes, write the build prompt"; the plan said no build
> prompt until the owner said build). Run it in a fresh `/clear` chat:
> *"Read and follow `docs/projects/active/BOARD_READY_STAGE7_CAMPS_BUILD_PROMPT.md`, Session 1."*
> Session 1 draws what the 2026-11-24 drawing leaves open against the shipped product and gets it ruled; **it builds
> nothing.** Later sessions are sketched below and written after the one before lands, from what actually shipped
> (`BOARD_READY_PROMPTS_INDEX.md`).
> Plan of record: `BOARD_READY_PLAN.md` §5 "Stage 7 — Camps and clinics" (rulings 11 to 18) and §5 Stage 5 (rulings 1 to
> 10 and 19 share the drawing; 20 to 66 built the events camps sit on). **The plan beats this prompt; the code beats the
> plan.** Where either happens, say so.
> Model: Opus (children's information, health answers, a new sign-in, money, public forms, migrations, live payment code).

## What a club gets

- **A camp or a clinic it can sell from its own public site.** A summer skills camp run by the week, or a pitching clinic
  on four Tuesday evenings. Each session has its own days, time, spots and price; a family picks the sessions for each child.
- **Sign-ups it accepts, as in house league,** with a waitlist that offers a freed spot to the next child and holds it for a
  few days. Or, with one switch, sign-ups that are accepted while there are spots.
- **Money that lands in the right place:** owed only once a child is accepted, paid by card or bank debit (online payments
  are live on production) or recorded by hand, under its own heading in the books, with a "Receipt for camp fees" a family
  can use at tax time.
- **An instructor on a phone:** who is coming to their session today, a Here tick, the guardian's phone behind a tap, and a
  health note only where the club allowed it, only around the session's days, and every opening recorded.

## ⚠ Read this first: the code says a camp is not "an event with sessions"

The plan's first line for Stage 7 is "a camp or clinic is a club event (Stage 5) with sessions …". The shipped events
were built to a different set of rules, and camps were ruled to work like house league. A census on 2026-12-17 (verify
every point before you draw on it) found:

| Ruling for camps | What events do today |
|---|---|
| The club accepts, unless "Accept sign-ups while there are spots" is on (13) | First come, nobody approves (ruling 21). No pending / accepted / declined state on an event sign-up (`club_event_signups.state`: coming, not_coming, taken_off, released, ended, saved) |
| A waitlist in order; a freed spot is offered and held until a date, 3 days by default (13) | No waitlist. `held_until` / `hold_days` (mig 578, 644) mean an **unpaid** hold that releases, not a waitlist offer |
| Nothing owed until accepted; pay in full or in part; optional early-bird price (14) | Paid in full at the press, or held N days and released; the payment record is whole-amount only (578, "no part payments: not planned"). No early bird |
| Sessions, each with its own days, time, spots and price (11) | One date range, one time, one venue, one `signup_spots`, one price (`price_kind` free / one / adult_child) |
| Each child's date of birth checked against Born from / to (12) | Event people have a first name, a last name or initial and `is_child`; **no date of birth** (mig 569 header) |
| The camp form can carry a file question (16 clears "health and file answers") | An event form refuses file and draft-board questions (trigger `club_form_questions_event_shape`, ES020) |
| Health and file answers cleared 90 days after; a declined or withdrawn child's 30 days after that (16) | The event sweep deletes the **whole sign-up** 90 days after the event (30 after a cancel); paid payment records keep their contact |
| Its own books heading, Camps and clinics (17) | Only Club events › Event tickets / Payment processing exist |
| Camp, Clinic (and Champs day) start Exempt (ruling 28) | Every event starts Taxable; no default by kind is built |

What house league already has that matches: `league_registrations.status` (pending_review / active / waitlisted / declined
/ withdrawn) with `waitlist_position`, the "nobody jumps the line" placement (mig 430), `league_waitlist_promote` (mig 362),
`auto_approve_under_capacity`, the birth-year check (`lib/born-years.ts`, pure functions), the "Your sign-up" status and
pay page. It is shaped one-to-one with seasons and divisions, so it is a **pattern to copy, not code to call**.

What events already have that a camp should keep: the event's page and public listing, Shown to, the calendar and club
site, field time from a permit, the forms link (`club_forms` with `owner_table='club_events'`), the online payment flow
`'event'` and its landing, refunds, Ask to withdraw, the credit note, receipt versions, "Email me my link".

**So Session 1's first ask is the shape underneath** (ask C1 below). Draw it from the code, recommend, and get it ruled
before any other camp screen is drawn on top of it.

## Start conditions (check again; read 2026-12-17)

1. Read `BOARD_READY_PLAN.md` §5 Stage 7 (rulings 11 to 18), then §5 Stage 5: rulings 1 to 10 and 19, round 2 (20 to 33,
   especially 21, 28 and 33), Part 1's asks 6 and 8 (camp and clinic held back; "a clinic's chosen dates come with Stage
   7's sessions"), every Part 4 close (refunds, withdraw, receipts, credit note), and Part 5's rulings 50 to 66.
2. Read the round 1 reviews: `docs/agents/legal/BOARD_READY_STAGE5_7_EVENTS_CAMPS_REVIEW.md` and
   `docs/agents/accounting/BOARD_READY_STAGE7_CAMPS_REVIEW.md`. Their findings bind the drawing; where the code has since
   made one moot or harder, say which.
3. `git status` / `git log`: if the event window, the event page, the events sign-up and money code, the online payment
   landing, the forms builder, People or the house-league registrations carry another session's uncommitted work, stop and
   ask. Latest migration on 2026-12-17: 659. Take the next free one at build time, never in this session.
4. Production: counts and schema only (owner ruling 2026-11-18). Paid events and Events are open there; check
   `MANUAL_PROD_STEPS.json` for migrations camps would read from that production still owes.

## The source of truth

- Drawing (round 1, 2026-11-24): https://claude.ai/artifact/RdoaEjuySmXcVLyEQc6RtD, source
  `BOARD_READY_STAGE5_7_EVENTS_CAMPS_DRAWINGS.html` (camp tabs: sessions, ages and the form, the waitlist, paying, the
  instructor, keeping answers, books and tax, the receipt, the words).
- **The drawing is older than the shipped product.** It was drawn before Events Parts 1 to 5, paid events, People
  (Stage 3), online payments on production and the event page's redesign (§613, §614). Where it and a shipped screen or a
  later ruling differ, draw the difference and get it ruled. Draw controls from the shipped components, never from the old
  drawing.

## The rulings this stage holds (the plan's words win; read 11 to 18 there)

11 sessions: a run of days or chosen dates, each with its daily time, spots and price; a new session starts with the last
one's; a family picks sessions per child; one payment per sign-up · 12 Born from / to (years) and Overnight yes / no; a child
outside the years can't be added online, the club can add one by hand; every camp form starts with "I am this child's
parent or legal guardian, or have their authority" (never "signed waiver"); photo permission an optional yes / no that
can't be made required · 13 the club accepts on Sign-ups unless "Accept sign-ups while there are spots"; a full session
takes a waitlist in order; a freed spot is offered and held (3 days default), one email with the Your sign-up link, an
unclaimed spot goes to the next; no stored card, no automatic charge · 14 nothing owed until accepted; To pay now, by card
or bank debit, in full or in part; optional early-bird to a date; who pays the card fee follows the club's registration
choice on Payouts; withdrawing is a request, a refund is the club's call · 15 the instructor (see the gap list) · 16 event
forms on the same clock: health and file answers cleared 90 days after the event's last day, a declined or withdrawn
child's 30 days after that; the policy sentence waits until the clean-up runs · 17 Camps and clinics heading (Camp and
clinic fees, its own Payment processing), each line naming camp and session, never a child; Exempt (default) or Taxable,
shown only to a GST/HST-registered club, at the rate of the province where it's held, with /accounting's warnings for 15
and older and overnight; a taxable refund issues a credit note · 18 "Receipt for camp fees" once paid (fields in the plan);
the link lasts 30 days past the camp; "Email me my link" gives a fresh one.

Also: Stage 5 ruling 28 (Camp, Clinic, Champs day start Exempt) and ruling 33 (camps add sessions, ages, the waitlist and
the camp receipt on top of paid events).

Words: "spots", never "places". "Public site", never "club site". "Sign-ups" (the tab), "Sessions", "Spots", "Approve" (as
house league), "Full · waitlist open", "Waitlist · 2nd", "Spot held until …", "Give up Maya's spot", "Ask to withdraw Maya",
"Receipt for camp fees". Family pages wear the club's colour, never lime. One spelling everywhere
(`npm run check:spelling`); the clock only through `formatTime()`.

---

## Session 1: the gap drawing and its asks

> **DRAWN 2026-12-17:** https://claude.ai/artifact/4HZSdZAextbw5hqjNZ2pa2 (source `BOARD_READY_STAGE7_CAMPS_S1_DRAWINGS.html`),
> 25 asks C1 to C25 (C12 split a to d; C19 to C25 came from the reviews). The code facts are in `BOARD_READY_PLAN.md` §5 Stage 7
> "Session 1 DRAWN". **Awaiting the owner's rulings;** once ruled, record them there and write Session 2 below in full.

Model: Opus. **No code.** A Claude Artifact (an HTML page at true size, never the canvas), tabs with the `[hidden]` rule,
every ask numbered with a recommendation and its reason, clickable highlights, `/design` run on it before hand-off, the link
opened for the owner. Number the asks **C1, C2 …** (camps), so they never collide with Stage 5's 1 to 66.

Route it, before hand-off: **`/legal`** (children's information, a date of birth, health answers seen by an instructor, a
new sign-in, retention, every email, the policy rewrite ruling 15 needs), **`/accounting`** (the new heading, part payments,
early bird, the receipt, province rate, credit notes), **`/billing`** (which plans get camps; `lib/plan-config.ts` names no
camp gate today), **`/ux`** (the family's path and the instructor's phone at 390), **`/marketing`** (every word a family or
an instructor reads). Apply what they find on the drawing; what they can't settle becomes an ask.

### What to draw and ask (each from the code; verify the census before drawing on it)

**C1 · The shape underneath (draw first).** Options to draw, with what each costs:
- **A (lean):** the event is the shell (its page, listing, Shown to, calendar, public site, field time, forms link,
  receipts pattern); a camp's sessions and sign-ups are **their own records**, modelled on house league's (acceptance,
  waitlist order, offer-and-hold, owed after acceptance, part payments), paid through the shared online payment path as
  its own flow. Paid events' live code is left untouched.
- **B:** bend event sign-ups (add acceptance, a waitlist and part payments to them). One sign-up model, but every change
  lands in money code that is live on production for banquets.
- **C:** a camp is a house-league-shaped program shown as an event. Reuses the most rules, but house league is one-to-one
  with seasons and divisions.
Say which pieces each option reuses, which it rebuilds, and what a club sees differently (Who's coming vs. a Sign-ups tab).

**C2 · Camp and Clinic.** The same thing with two labels (Camp = a run of days, Clinic = chosen dates), or two behaviours?
What the event window shows once Camp or Clinic is picked (`OFFERED_EVENT_KINDS` lists only banquet, agm, other today; the
database already allows both).

**C3 · Sessions against the event's dates.** An event has one range and one time; sessions are runs or chosen dates. What
the event's own dates become (the span of its sessions?), how the event page, the calendar and the public listing show
several sessions, and what happens to a session that is moved or cancelled after sign-ups.

**C4 · Field time.** The plan says "a camp program alongside house league" (`club_schedule_slot_programs`, which allows only
`house_league`); events shipped as a third slot holder (`club_schedule_slot_events`, fit by venue and a day in the range).
Per session or per camp, and which holder.

**C5 · The child.** Event people have no date of birth; ruling 12 checks one. Where the date of birth is asked, what is kept,
how long, and what the club sees. Per-child session picks on one sign-up.

**C6 · The guardian's phone.** Event sign-ups keep a contact name and email only; ruling 15 puts the guardian's phone behind
a tap. Where it is asked, and who sees it.

**C7 · The camp form.** The fixed guardian line and the optional photo yes / no don't exist; event forms refuse file
questions, yet ruling 16 clears "file answers". Is a file question allowed on a camp form (and stored where, cleared when)?

**C8 · Accepting and Sign-ups.** The Sign-ups tab (ruled to appear once a camp or clinic exists), Approve, decline, "Accept
sign-ups while there are spots", how this sits beside the event page's Who's coming.

**C9 · The waitlist.** Order, the offer, the hold (3 days default), the email, give up, the unclaimed spot moving on, a
session that grows. The words must not collide with paid events' "held spots" (an unpaid hold), which a family may also see.

**C10 · Paying.** Owed on acceptance; in full or in part; early bird to a date; card or bank debit through online payments
(live); Mark received; who pays the card fee (the club's Payouts choice); one payment per sign-up across sessions.

**C11 · Withdraw and refunds.** Reuse Ask to withdraw and the club's refund (paid events) or house league's? A waitlisted or
unaccepted child withdrawing (nothing owed).

**C12 · The instructor (ruling 15), and the hardest gaps.** The census found:
- People (`club_helpers`) has **no date of birth**, so "18 or older" has no fact to check (the Terms' account rule, or a new
  fact).
- A People record carries a sign-in only if the person already has one; **there is no invite-to-sign-in door** for a plain
  club person. The nearest shipped shape is the house-league coach (a row given one team, no club membership, an invite and
  an accept). Mind the one-home-org rule if the instructor becomes an org member.
- A People role can point only at a rep team, a league team or a season; **nothing points at an event or a session.**
- **No per-day attendance** exists outside rep teams (keyed to the rep roster).
- Health: one `health` mark per question; no "An instructor may see this answer"; reading **one** sign-up's health answers
  is **not logged today** (only exports are, fail-closed through `writeOrgAuditFirst`). Ruling 15 needs every opening
  recorded and nothing opened if the record fails.
- Screening documents exist on People (types with expiry). Ask whether a missing or expired one warns when a person is given
  a session (lean flexible: warn, never block, unless the owner says otherwise).
Draw the invite, the phone roster, Here, the guardian tap, the health window and what an instructor never sees.

**C13 · Keeping a child's answers.** Ruling 16 against the event sweep (which deletes the whole sign-up). What goes when,
what the paid record and the receipt keep, the 30-day receipt link.

**C14 · Books and tax.** The Camps and clinics heading, default Exempt for Camp and Clinic, the province rate, the warnings
for 15 and older and overnight, a taxable refund's credit note. Does Champs day's Exempt default ride along here or stay
with its own part?

**C15 · The receipt for camp fees** against the shipped "Receipt for event tickets" and its versions.

**C16 · Where a family sees it.** The public listing and the event page with sessions, "17 spots left", "Full · waitlist
open"; the emailed Your sign-up page (the 2026-10-31 census keeps a pay-and-status link as the permanent door before a child
is placed); whether it also appears in the signed-in family app when that is switched on.

**C17 · The plan gate** (from `/billing`), and **C18 · the sessions** (the build order, as ruling 66 did for Part 5).

### Done when (Session 1)

- The drawing published and opened, every ask C1 onward numbered, each with what it changes for a family, an instructor and
  a club admin.
- The owner's rulings recorded exactly as ruled in `BOARD_READY_PLAN.md` §5 Stage 7 (a "Session 1 DRAWN" block with the
  code facts it found), the order table row 12 and `BOARD_READY_PROMPTS_INDEX.md`. Where a ruling changes an earlier one
  (11 to 18), say so in the record, beside the earlier ruling.
- This prompt updated: Session 1 marked done with its link, Session 2 written in full from the rulings.
- The Board Ready line on the board moved in the same commit (replace its text, never add to it).
- New artifact: the five cleanup candidates from `docs/agents/ops/ARTIFACT_CLEANUP_QUEUE.md` in the hand-off reply.

---

## The sessions, sketched (Session 1's last ask rules the real order)

| Session | What | Ships with |
|---|---|---|
| 2 | The camp itself: Camp and Clinic offered, sessions (days or dates, time, spots, price, early bird), Born from / to and Overnight, Exempt by default, field time, the event page and public listing showing sessions; sign-up closed | Events |
| 3 | The family's sign-up: sessions per child, the birth-year check, the camp form (guardian line, photo), the Sign-ups tab, Approve and auto-accept, the waitlist and its offer, Your sign-up | Events |
| 4 | Money: owed on acceptance, in full or in part, card and bank debit, Mark received, the Camps and clinics heading, tax, withdraw and refunds, credit notes, the receipt for camp fees | paid events |
| 5 | The instructor: the invite and sign-in, sessions given, the phone roster, Here, the guardian tap, the logged health window, the form switch; the published promise rewritten in the same policy version | its own release |
| 6 | The clean-up clock, help, the release list for `/release`, the `/legal` close | — |

## Not in this stage

| Left out | Where it goes |
|---|---|
| Overnight camp operations (cabins, medication logs) | not planned |
| A stored card or automatic charges | ruled out (13) |
| Québec's RL-24 or any child-care claim | ruled out (F10, ruling 18's one line) |
| Team sign-ups for a camp | Stage 5 Part 5's model, only if the owner asks |

## Standing rules

- Branch `dev`. Explicit paths only. **No commit or push without the owner's yes.**
- Migrations (Session 2 on): dev only at the owner's yes; dictionary and snapshots in the same unit of work; each added to
  `MANUAL_PROD_STEPS.json` in order.
- A build session: UX summary and task list first (`AGENCY_RULES.md`); `npm run verify:changed`, `npm run typecheck`,
  `npm run check:layout -- --changed` on new screens; `/accounting` and `/legal` before hand-off when money or a person's
  information changes; the walk as a checkable Artifact with a Copy-summary button and exact logins.
- Paid events, house league, sponsorship and tournament payment paths stay untouched and tested.
