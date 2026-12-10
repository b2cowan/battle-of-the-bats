# Board Ready · Stage 5 · Part 4 · Session 4B: moving a paid event, Ask to withdraw, the receipt, Email me my link

> **Status (2026-12-10): built and walked (§618, 46/46, 2026-12-03; §621, 27/27, 2026-12-04); on production since 2026-12-10 (master job 304, `b52da1fbb`).**
> **Written 2026-12-02** (owner, ruling the 4B drawing: "all as recommended … there are some changes being made to the event
> page layout right now, so write the build prompt for this but we won't run it until those changes are implemented").
> **⛔ DO NOT RUN until `EVENT_PAGE_LAYOUT_BUILD_PROMPT.md` Sessions 1 AND 2 are both committed** (check `git log` and the plan's
> "Part 4 follow-up: the event page" block). If either is not, stop, say so, and build nothing.
> **Two sessions, each a new `/clear` chat:** *"Read and follow `docs/projects/active/BOARD_READY_STAGE5_P4_S4B_BUILD_PROMPT.md`,
> Session 1."* then *"…, Session 2."* Session 1 is the money and the receipt; Session 2 is moving an event and the link. The split
> is this prompt's recommendation (4B is the biggest piece of Part 4); the owner may run it as one.
> Model: Opus (money, migrations, live payment code, a public form). Plan of record `BOARD_READY_PLAN.md` §5 Stage 5, blocks
> "Part 4 Session 4A BUILT", "Part 4 Session 4B opened" and "Part 4 Session 4B RULED". **The plan's rulings beat this prompt; the
> code beats both.** Where either is wrong, say so before building.

## What a family and a club can do afterwards

- **A club moves a paid event properly.** A new day, start time or venue on an event with paid or held sign-ups goes through
  Move this event: one window, a list of who is told, one press. Every family gets one email that fits its state. Nothing can
  move such an event silently by any other route.
- **A family can ask to withdraw** one person or everyone from Your sign-up, with no box to write in. The club sees the request,
  sees what refunding costs it, and answers yes or no. After the club moved the event, the club still presses but can't say no.
- **One receipt with every credit note.** Your sign-up links "Receipt for event tickets": the current receipt, net of refunds,
  with its version, and every credit note printed in full under it.
- **Credit notes always reach the family**, including when the club marks a refund by hand on a taxable sign-up, and when the
  club makes a part refund in its own Stripe dashboard.
- **A family that lost its email can get its link again** (built for every sign-up; opens with paid events in Session 5).

## The source of truth

- **The 4B drawing, all eight asks ruled A:** https://claude.ai/artifact/FtW4FovinYoJmA2sMeBek2, source
  `docs/projects/active/BOARD_READY_STAGE5_P4_S4B_DRAWINGS.html`. Tabs 1–7 are the specimens, tab 8 the asks. Drawn words are
  the words; controls come from the shipped components, never from the drawing's CSS.
- **The rulings, as ruled:** `BOARD_READY_PLAN.md` Stage 5 "Part 4 Session 4B RULED 2026-12-02" (1–8). Also Part 4 Session 1
  rulings 1, 6, 8, 9, 25, 31 and the 4A rulings (4A-2, 4A-5, 4A-7 as amended by 4B ruling 5).
- **The reviews (read the MUST and SHOULD lists before code):**
  `docs/agents/legal/BOARD_READY_STAGE5_P4_SESSION4B_REVIEW.md` (M1–M9 applied to the drawing; S1–S9) and
  `docs/agents/accounting/BOARD_READY_STAGE5_P4_SESSION4B_REVIEW.md` ("Must / Should for 4B": MUST 1–7, SHOULD 1–10).
- **The event page as the layout work left it** (approved drawing https://claude.ai/artifact/2rFiiLQBXrYyFD6xHUubxF; written
  ruling `memory/design_decisions.md` "2026-12-02 — A CLUB EVENT'S PAGE"). **This beats the 4B drawing's page frames,** which
  were drawn on the old stacked page.

## ⚠ What the event page layout work changed under 4B (read the committed code, not this list)

The layout work landed after the 4B drawing. Each point below is where 4B must fit the new page, not the old one.

1. **The refund functions changed.** Layout Session 1's migration (586, `a_taken_off_signup_keeps_its_names`) re-created
   `club_event_refund_ends_signup` and `club_event_signup_end`: a taken-off sign-up now keeps its contact and people until the
   clean-up date; only the answers go at once. **4B re-creates these from 586's bodies, never from 584's.** A request that names
   everyone (ruling 8) ends the sign-up through the same path as Refund and take off the list, so it lands in the **Refunded**
   view with its names kept, exactly like the club's own take-off.
2. **Who's coming is views, not folds.** A sign-up with an open request stays in **Coming** and reads "Asked to withdraw" in its
   Payment column (the drawing's amber chip). The search's **Status** column needs that state too. After a yes for some people,
   the row stays in Coming with fewer people and the amount still paid. Use the server's view/status key the layout work
   added; don't re-derive money rules on the client.
3. **The doors moved.** Cancel this event and Delete sit at the foot of the merged right-hand card at a desk (the rare-door
   rule). **Move this event goes beside Cancel this event there**, and on a phone wherever Layout Session 2 put Cancel. The
   4B drawing's left-aligned door column (tab 1) is superseded.
4. **Page notices span the grid.** "✓ Moved to Sat, Jul 3. All 33 sign-ups were emailed." sits where the cancelled Callout
   sits, across both columns. The club's request notice stays in the desk's Act group as drawn (tab 3).
5. **The event window opens from the About pencil.** The notice "33 sign-ups are paid or held. Changing the day, start time or
   venue emails each one." with its Move this event button goes in that window, as tab 1 draws it.
6. **A cancelled event is one list** (Still to refund · Refunded · Nothing paid · Said they can't come · Everyone). Move this
   event never shows on a cancelled event. A request still open when the club cancels ends with the cancel's refund; say how in
   the code and the test.

**Not drawn, and not ruled, so ask at the opening (one line each, with a recommendation):**
- **The person a yes takes off.** Tab 7 says their name rides the sign-up's clock and /legal S4 deletes their answers at once,
  but no frame shows where the club sees them. Recommend: the sign-up's window lists them under People as "Withdrawn {day},
  refunded $15.00", the row's People count drops, and search finds the name with Status "Withdrawn".
- Anything else in points 1–6 that doesn't fit without a judgment call. Draw it as a round 2 of the 4B drawing (republish the
  same artifact; before/after on the shipped new page; desk and phone; numbered asks) rather than improvising. If every fit is
  obvious, say so and draw nothing.

## Open each session by telling the owner, before any reading or code

1. **What this session accomplishes**, said as what a family and a club can now do.
2. **Whether it waits for a walk.** Read the QA ledger: §610 (4A) is not a gate (owner 2026-12-01). The layout work's walk(s):
   say whether they passed and recommend; the owner decides. Never treat an old walk as a gate by itself.
3. **What needs drawing first** (the section above), then the plain-language UX summary AGENCY_RULES.md requires and the task
   list. No code before the owner has had these.

## Start conditions (check each again)

1. Both layout sessions committed (Session 1 `8556f40ec` with migration 586; Session 2 `88e11f3fd`, walk §614 owed when
   checked). 4A committed `c638da81d`; Session 3 walk §608 passed. Latest migration seen 2026-12-02: **588** (another project's).
   Take the next free number at build time; **dev only at the owner's yes**; dictionary and both snapshots in the same unit of
   work; add it to `MANUAL_PROD_STEPS.json` in order.
2. `git status`: other sessions hold uncommitted work on `dev`. Stage explicit paths only; partial-commit shared files.
3. Paid events stay behind `paidEventsOpen()`, closed on production. Every new door, screen, email and route is behind it and
   listed in `tests/unit/paid-events-switch-guard.test.ts`. Free events behave exactly as today.
4. Broad reading goes to helpers (CLAUDE.md); argue from the code.

## Session 1: the money and the receipt

**The database (one migration; propose its shape to the owner before applying):**
- A withdraw request: sign-up, people ticked (first names live on the sign-up and ride its clock; the payment record keeps
  counts by kind only, tab 7), state (open / approved / declined, plus the after-move kind Session 2 uses), asked, answered,
  by whom. **One open request per sign-up.**
- Part refunds on `club_event_refunds`: a reason for a withdrawal; ticket and fee parts stored separately; the tax split worked
  once at the answer and stored (accounting MUST 3).
- `club_event_credit_notes` and its CHECK opened to non-whole refunds; a note is never altered by a reissue; a cancelled note is
  not printed and its number is never reused (MUST 7).
- Receipt versions: a reissue is a new version, never an edit; every version stays openable for six years (SHOULD 4).

**The part-refund engine (accounting MUST 3, 4, 5):**
- Counts prior refunds of **every** reason (today 4A counts only `stripe_dashboard`).
- The fee share is price-weighted, the last share takes the cents, and it is capped at the sign-up's fee.
- A credit note for every refund on a Taxable sign-up, fee-only and $0.00-tax included. None for Exempt or unregistered, and
  their windows, emails and receipt never say "credit note" or "HST" ("Daniel Okafor gets one email with your answer.").
- **Never refund the same money twice** (ruling 7, MUST 5): after a dashboard part refund, Refund and take off the list and the
  answer window show what is already refunded and refuse to go over. A take-off with no money left to move exists.

**Ask to withdraw (rulings 3, 6, 8; Part 4 ruling 25):**
- The family ticks people or everyone on Your sign-up (tab 2's words). It shows the open request, then the answer.
- The club's answer window is the shipped sign-up window with "Answer the request" (tab 3). It shows the ticked people's ticket
  prices, the fee-share tick, and the fee cost with its figure ("Refunding their share costs you $0.71."; hidden when there is
  no family fee; SHOULD 7). Buttons: Close / "Refund $15.00 and take Kemi off the list"; Say no with "Not yet".
- **Ruling 8:** a request naming everyone still on the sign-up has no tick: the fee comes back in full and the sign-up ends
  through the take-off path (point 1 above).
- On a yes: the money goes back by its rail (card and bank by Stripe; a recorded payment onto Refund by hand); the people come
  off; **their answers are deleted at once** (/legal S4); the receipt is reissued. A Stripe refusal uses /legal M6's words.
- A no closes the door **only for the people it named** and shows "{Club} said no on {day}." with "Questions? Write to
  {contact}." (/legal S2).
- The desk notice in the Act group, cleared by the answer (house league's pattern). No attendee is named in any email or
  notice (/legal M4); windows and the family's page show first names.

**Credit notes the club starts:**
- **Ruling 5:** Mark refunded on a taxable sign-up sends one email: what the club recorded and the credit note. The window says
  so above its buttons (/legal M8's line). Mark refunded on a part refund: the amount is the part and read-only; books lines dated
  the day the club says the money left (MUST 6).
- **Ruling 7:** a part refund in the club's Stripe dashboard writes its note at once, dated the day it is issued, carried in the
  part-refund email; the receipt is reissued with the refund as its own dated row; nobody comes off.

**Receipt for event tickets (ruling 4; accounting MUST 1, 2, SHOULD 1–4; /legal S5):** tab 4. One document, in the club's
colour, built from the payment record (counts, never attendee names). Version 2 and later drop "Paid in full" for "Paid by card,
Mon, Apr 12, 2027: $130.88. Refunded Wed, Apr 21, 2027: $15.00."; each refund that took no one off is its own dated negative row
with its tax; tax rows are frozen tax less noted tax, never recomputed; "Total HST included"; the fee row reads "Of this,
processing fee $0.71, which includes $0.08 HST."; "Reference RB-4821"; "Questions? Write to {contact}." Every credit note
printed in full underneath. The look comes from the sponsorship receipt in `lib/export/pdf.ts`. Link on Your sign-up; it stops
working 30 days after the event like the sign-up link. The club can open and resend every version and note.

**Emails (Session 1):** the answer emails per rail and tax class (yes by card, bank, recorded, Stripe refused; no), the
Mark refunded email, the dashboard part-refund email. Subjects and headings as tab 6 draws them; /legal SHOULD 6 (bank timing; a
pending refund sends two emails, never "one").

## Session 2: moving an event, and the link

**Move this event (ruling 1; Part 4 ruling 9):**
- The door beside Cancel this event (point 3 above); shows only while anyone with a price is standing. Its own window (tab 1,
  desk and phone) takes the new day, start time and venue; Several days and All day move into it; the fields are required. It
  says who is told and saves only on Move it and tell them.
- In the event window, once anyone is paid or held, day, start time and venue read as plain values with the notice and its
  button. **The end time stays editable and silent**; Your sign-up shows "The end time changed." under When (/legal S9).
- **Every door that can change day, start time or venue refuses it on such an event** (/legal M5, S8): the event window's
  autosave and its API route, any other event route, closing a place in the Venue library or Public site, renaming a venue. A
  test through each door. Move refuses an event whose day has passed (/legal S6) and a cancelled event.
- The page notice after the press, with its time-only, venue-only, one-sign-up and partly-failed variants (tab 1's caption).

**The move emails (/legal M1, M3):** one per standing sign-up, in four wordings: paid, bank still clearing, payment taken back,
held (tab 6). Paid ones end "You can ask until {event} starts." Released, ended and refunded sign-ups get none. A free event's
move stays silent, as today.

**After a move (ruling 2; /legal M2):**
- A request is the moved kind: the club presses, no Say no, the fee share included and not untickable. The request is open
  from the move until the event starts. The page and email say the club refunds.
- A request open at the moment of the move turns into the moved kind. People refused before the move get the door back.
  Test: refuse, move, ask again, no Say no.
- /legal S7 (a 7-day reminder on the club's desk for an unanswered moved request): apply it, or record it as an owner question.

**Email me my link (ruling 6):** tab 5. On the dead-link page and as "Already signed up?" under the event's sign-up box, for
every sign-up, free included, **behind `paidEventsOpen()`** so it opens in Session 5 with the Privacy version that covers it.
House league's pattern (`EmailMyLinkForm.tsx`, `SIGNUP_LINK_WORDS`): the same answer whether or not the address matched,
throttled. The ended-link email ("This event is over") as drawn. Record for Session 5: the Privacy §5 sentence /legal M7 wrote.

**The clean-up (Part 4 ruling 1; tab 7 is the checklist):** tests that a withdrawn person's name rides the sign-up's clock, the
receipt and notes carry counts only, and **a deletion request never removes the payer's name from a record with a credit note**
(the test says so in its name). Nothing is published about a clean-up that hasn't run on production (/legal MUST 6).

## Tests (both sessions; add to them, don't replace)

- Accounting SHOULD 10's fixture rows in `tests/sql/club-event-refund-fixture.sql`: a withdrawal with the fee ticked
  (1.73 + 0.08); everyone withdrawn in two orders, both ending 14.38 / 0.68; a take-off after a withdrawal; a dashboard part
  refund then a withdrawal; a fee-only refund; a recorded part refund (13.27 / 1.73 / 4.60); a bank-rail withdrawal; Exempt.
- The layout's view table test extended: an open request, a part-withdrawn sign-up, a whole request (lands in Refunded, names
  kept), on a live and a cancelled event.
- No double refund through any door after a dashboard part refund.
- Every move door refused (Session 2), the four move wordings, the after-move conversion.
- The switch guard lists every new door; a free event is unchanged; the house league, tournament team and sponsorship refund
  suites pass untouched.

## Closing each session

As `BOARD_READY_STAGE5_P4_BUILD_PROMPT.md` "Closing each build session": `/legal` re-check (every new email and screen),
`/accounting` (money changed), one `/marketing` pass, `/simplify` then `/review`, `/ux` at 390, a probe, then a checkable
Artifact walk (20–50 boxes, one action each, exact logins with `UATPassword2026!`: the club owner, the registrar, the treasurer,
a signed-out family; it shows a free event unchanged and paid events closed off the local dev server) and a QA ledger section.
`npm run verify:changed` and `npm run typecheck` (`NODE_OPTIONS=--max-old-space-size=8192`). Restart the dev server before the
owner tests. Commit only at the owner's yes, explicit paths, `git show --stat HEAD`; record the commit and walk in the plan, the
prompts index row (Stage 5 Part 4) and the board line, in the same commit, replacing the old text. Offer `/docs` (the Events
article gains withdrawing, moving and the receipt; paid paragraphs stay hidden until Session 5).
**Hand `/release`:** (a) each migration's production step, in order after 586; (b) the live payment code touched (the refund
engine, the landing's dashboard-refund path, any shared payment function re-created); (c) the switch stays closed; (d) for
Session 5: the Privacy §5 sentence, and paid events don't open until every credit note reaches its family (/legal MUST 13,
closed by rulings 4, 5 and 7).

## Session 1 BUILT 2026-12-02 and closed (what the close left owed is in `BOARD_READY_PLAN.md`, Stage 5, "Part 4 Session 4B, Session 1 BUILT")

> Run as a new `/clear` chat: *"Read and follow `docs/projects/active/BOARD_READY_STAGE5_P4_S4B_BUILD_PROMPT.md`, the Session 1
> close."* The build session stopped at its chunk boundary (its context was deep); the close (simplify, review, commit) ran in a following session. Owner rulings taken in
> the build session (2026-12-02): go ahead without waiting for walk §614; **the person a yes takes off** is listed under People in
> the sign-up's window as "Withdrawn {day}, refunded $15.00", the People count drops, search finds the name with Status
> "Withdrawn" (as recommended). No round-2 drawing was needed (every fit was obvious: the "Act group" is the bell's Needs
> attention, as house league's; the chip sits in Coming's Payment column; a cancel closes an open request).

**On dev (owner's yes 2026-12-02):** migration **589** `a_family_asks_to_withdraw` (requests, receipt versions, part-refund parts,
every-reason prior counting, a note for every taxable refund, take-off/cancel with nothing left, the withdraw functions; re-creates
584's refund functions, NOT 586's two) and **590** `a_withdraw_request_waits_in_needs_attention` (index only: the new Needs-attention
kind joins mig 574's two indexes; needed by `needs-attention-clears-itself.test.ts`). Both in `MANUAL_PROD_STEPS.json`; dictionary
and snapshots refreshed. SQL tests on dev: `club-event-withdraw-fixture.sql` 12/12 (every /accounting SHOULD 10 figure),
`club-event-refund-fixture.sql` 10/10 (check 7a amended for ruling 7), taken-off-kept 6/6, paid 18/18, card 15/15, refund-words 9/9.

**The build's files (stage exactly these; every one is this session's alone as of the build):**
`supabase/migrations/589_*.sql`, `590_*.sql`, `MANUAL_PROD_STEPS.json`, `docs/agents/db/DATA_DICTIONARY.md` + the refreshed snapshot
files · `lib/club-event-refund-server.ts`, `-refund-words.ts`, `-money-server.ts`, `-signup-server.ts`, `-signup-views.ts`,
`-refund.ts`, `-card-server.ts`, `club-events-words.ts`, `email-kinds.ts`, `export/pdf.ts`, `needs-attention.ts`,
`needs-attention-words.ts`, `notification-labels.ts`, `notification-view.ts`, `types.ts`, NEW `club-event-receipt-server.ts`,
`club-event-receipt-words.ts`, `club-event-withdraw-family.ts` · `components/admin/kit/club/events/WhosComing.tsx`,
`RefundByHand.tsx`, `components/public/YourEventSignup.tsx`, `ClubEventSignup.module.css` · `app/[orgSlug]/events/[eventSlug]/
your-sign-up/[token]/page.tsx`, the public your-sign-up route, NEW routes `app/api/admin/events/[eventId]/withdraw/[requestId]/`,
`app/api/admin/events/[eventId]/signups/[signupId]/receipt/`, `app/api/public/events/[orgSlug]/[eventSlug]/your-sign-up/[token]/receipt/`
· tests: `tests/sql/club-event-withdraw-fixture.sql` (new), `club-event-refund-fixture.sql`; unit NEW `board-ready-stage5-p4b-withdraw`,
`club-event-receipt`, `club-event-withdraw-family`; amended `paid-events-switch-guard`, `event-signup-views`, `needs-attention-clears-itself`,
`board-ready-stage5-events`, `-p2-listing`, `-p3-signup`, `-p3-signup-club`, `-p4-refund`, `team-move-coverage`.
**NOT this session's** (other sessions' uncommitted work, leave alone): `scripts/seed-milton-followup-extras.mjs`,
`components/shared/KitDialog.module.css`, `scripts/seed-sponsor-receipt-walk.mjs`, `tests/unit/club-schedule-pick-fields`,
`club-stage4a-guard`, `schedule-parts-walk-faults`, `club-budget-line-allocated-note` — their failures in `verify:changed`
(admin-record-delete-guard, club-schedule-parts-guard, stripe-mode key prefix) are theirs.

**Checked at the build's end:** `tsc --noEmit` clean (whole project), eslint clean on every file above, `check:spelling` clean, every
event/refund/notification/switch unit test passes. **Not checked:** any screen in a browser (desk or 390), the receipt PDF's look
(rendered once, unseen), a real Stripe test refund through Ask to withdraw, the emails' rendering.

**For the close's /legal pass — words the build invented (not drawn):** the everyone-request emails
(`WITHDRAW_WORDS.email.everyone*`), `yesNothing`, `RW.email.takenOff.nothing`, `RW.email.cancelled.refundedBefore`,
`takeOff.nothingTitle/nothingBody`, `byHand.amountHintPart` ("The part this refund sends back."), `WD.club.line` (all variants),
`byHandNote`, `withdrawnLine`, the receipt row in the sign-up window ("Version {n}, issued {day}", "Email the receipt to the family",
"Sent to {email}."), `because.withdraw` ("Asked to withdraw by the family."), the receipt's own ("Paid another way, {day}. Paid in
full.", the resend email's heading "Receipt for event tickets, version {n}", "This sign-up has no receipt yet."). /legal M4's
words REPLACED the drawing's where they differ (subject "Your request for {Event}", the notice "Asked to withdraw: {Event}" /
"{Contact} · {n people} · {day}", "Its refund policy: …"); the drawing's "everyone, fee not ticked" email is retired by ruling 8.
**The receipt resend email** carries "receipt" in a family email (4A's rule forbade it; /legal 4B allows it) — confirm.

**Decisions to put to /review and /accounting:**
1. Receipt version 1 is computed in TypeScript from the frozen payment record (mirrors `club_event_receipt_body(m, false)`);
   versions 2+ are stored. The event's date/time/venue on the receipt is the live event's (after a move an old version shows the
   new day) — /accounting SHOULD 3 says no reissue for a move; confirm the live date is right on older versions.
2. A withdrawn person's "refunded {amount}" is their ticket price (not their fee share).
3. An everyone request after earlier part refunds lists each person's full price while the Refund total is what is left.
4. `refundAmountCents` / `cancelPreview` now read `leftCents` (every earlier refund counted) — the cancel window's totals change.
5. Mark refunded on a withdrawal's part: the books are dated the day the club says (MUST 6) via the shipped path; the email goes
   only on a taxable sign-up.

**The close, in order (build prompt "Closing each session"):** `/legal` re-check → `/accounting` → one `/marketing` pass →
`/simplify` → `/review` → `/ux` at 390 → a probe (ask, answer yes by card in Stripe test mode, answer no, Mark refunded on a
recorded part, a dashboard part refund's note, the receipt PDF, versions) → the walk (20–50 boxes, logins with UATPassword2026!;
extend `scripts/seed-event-refund-walk.mjs` with a priced sign-up that has an open request) and a QA ledger section →
`verify:changed` + `typecheck` → restart the dev server → commit at the owner's yes (explicit paths, partial-commit shared files)
with the plan, prompts index row and board line → offer `/docs` → hand `/release` (589 then 590 after 586; the live payment code
re-created; the switch stays closed; Session 5's Privacy §5 sentence).

## Session 2 BUILT 2026-12-03 (the close is owed: run it as a new `/clear` chat)

> *"Read and follow `docs/projects/active/BOARD_READY_STAGE5_P4_S4B_BUILD_PROMPT.md`, the Session 2 close."* The build stopped at its
> chunk boundary (context deep), as Session 1's did. Owner rulings at the opening (2026-12-03, "go, all three as recommended, one
> combined walk at the close"): no round-2 drawing; (1) a Venue library rename or new address that would move a paid event is
> refused with one sentence naming the event(s) and pointing to Move this event; (2) /legal S7 built: one Needs-attention reminder
> for an after-move request unanswered 7 days; (3) Session 1's `/ux` at 390, probe and walk fold into THIS close as ONE combined
> walk. Shape of the migration ruled "yes, apply 591 to dev, as recommended" — it became **592** (another session took 591 for
> sponsor counting, uncommitted when this ran). Also ruled with the shape: a family that pays AFTER a move asks the ordinary kind.

**On dev (owner's yes 2026-12-03):** migration **592** `a_paid_event_moves_through_one_door` (club_event_moves; moved_at on the
payment; reminded_at on the request; event_moved_from on the credit note; end_time_changed_at on the event; the guard trigger
ES051; club_event_move ES052; the reminder claim; re-creates 589's club_event_withdraw_ask, club_event_refund_done and
club_event_receipt_body). In `MANUAL_PROD_STEPS.json` after 591; dictionary and snapshots refreshed. SQL tests on dev:
**`club-event-move-fixture.sql` 12/12** (every door refused, a free event unchanged, every Move refusal, the told list and its
kinds, the open request converted, refuse → move → ask again with no Say no, the note "(moved from …)", paid-after-move ordinary,
the reminder once, the clean-up and the payer kept on a record with a note, counts only); withdraw 14/14 (check 12 amended: a
body's `event` holds the venue's words), refund 10/10, taken-off-kept 6/6, paid 18/18, card 15/15 (check 12's clock now passes
as a move), refund-words 9/9.

**What it does:** Move this event beside Cancel (desk card foot; phone About window) while anyone priced stands, its own window
(day/Several days, time/All day, venue; who is told; the M3 limit), the page notice and its variants; the event window locks day,
start and venue as plain values with the notice and its Move button, the end time free and stamped; four move emails (paid,
clearing, taken back, held; $0.00 sign-ups take the held words) through the shared notice door; the after-move request (kind from
the payment's move mark; a no from before the move no longer closes the door; the desk line says the club refunds even once it
starts); the 7-day reminder in the daily job; receipt v1 prints the day as paid (time and venue from the first move after the
payment), stored versions their own; a note after a move "(moved from …)"; the Venue library refuses a rename/new address over a
paid event; Email me my link (route, form under the sign-up box and on the dead-link page, the link email with one button per
sign-up, the "This event is over" email), all behind `paidEventsOpen()`.

**The build's files (this session's alone unless marked SHARED; partial-commit the shared ones):**
`supabase/migrations/592_a_paid_event_moves_through_one_door.sql`, `MANUAL_PROD_STEPS.json` (SHARED: 591's entry is another
session's), `docs/agents/db/DATA_DICTIONARY.md` + the refreshed snapshot files (SHARED: they also carry 591) · NEW
`lib/club-event-move.ts`, `lib/club-event-move-words.ts`, `lib/club-event-move-server.ts`; `lib/club-event-signup-server.ts`,
`-money-server.ts`, `-refund-server.ts`, `-refund-words.ts`, `-receipt-server.ts`, `-receipt-words.ts`, `club-events-server.ts`,
`email-kinds.ts` · NEW `app/api/admin/events/[eventId]/move/route.ts`, `app/api/public/events/[orgSlug]/[eventSlug]/email-my-link/route.ts`;
`app/api/admin/events/[eventId]/route.ts`, `app/api/admin/org/venues/route.ts`, `app/api/platform-admin/stripe-fees-daily/route.ts`,
`app/[orgSlug]/events/[eventSlug]/page.tsx`, `.../your-sign-up/[token]/page.tsx` · NEW `components/admin/kit/club/events/MoveEventWindow.tsx`,
`components/public/EventEmailMyLinkForm.tsx`; `EventPage.tsx`, `EventWindow.tsx`, `events/api.ts`, `components/public/YourEventSignup.tsx`,
`ClubEventPageView.tsx` · tests: NEW `tests/sql/club-event-move-fixture.sql`, `tests/unit/board-ready-stage5-p4b-move.test.ts`;
amended `tests/sql/club-event-withdraw-fixture.sql`, `club-event-card-fixture.sql`, unit `paid-events-switch-guard`,
`board-ready-stage5-p4-refund`, `-p2-listing`, `-p3-signup-club`, `team-move-coverage` · docs: this prompt, `BOARD_READY_PLAN.md`
(SHARED: other sessions' lines are in it).

**Checked at the build's end:** `tsc --noEmit` clean (whole project); eslint clean on every file above (warnings only, older code);
`check:spelling` clean; `check:dictionary` clean; the full unit run 21,250 / 21,259 — its 3 remaining failures are other sessions'
(admin-record-delete-guard, club-schedule-parts-guard, stripe-mode key prefix). **Not checked:** any screen in a browser (desk or
390), the emails' rendering, a move pressed through the UI, the receipt PDF after a move, `verify:changed`.

**For the close's /legal and /marketing passes — words the build wrote (not drawn):** `MOVE_WORDS.locked.endHint`, every
`window.refuse.*`, `done.sendFailed`, `refuse.window` (the event window's ES051 line), `refuse.venue` (the library's sentence),
`notice.movedBody` (M3's desk line), `notice.reminderTitle` / `reminderBody` (S7), `window.told(1)`, `window.fieldTime` (the
drawing's "…is let go, as today." lost "as today"), `EVENT_LINK_WORDS.mail.bodyMany` and `reference`. **Owner/legal calls to put:**
/legal S1 (the ended link as a PAGE rather than the drawn "This event is over" email — the email is built); the Privacy §5 sentence
(M7) must ship with Session 5 before Email me my link opens.

**Decisions to put to /review and /accounting:**
1. A $0.00 sign-up on a priced event is told, in the held wording ("Nothing is charged for it.") — /legal M1 says every sign-up
   holding spots.
2. Receipt v1's time and venue come from the first move after the payment record was made (with none, the live event's).
3. The Venue library refuses on a name or address change only (notes, facilities and e-mail stay free).
4. The reminder reuses the request's own Needs-attention kind (answering clears both); a request converted to the moved kind at
   the press keeps its first notice's ordinary words (only new asks get M3's line) — small gap.
5. A move whose emails failed says so in the page notice and is not retried (as the cancel's notices).
6. Email me my link shares house league's durable rail budget (`signup_link_email`, 10 an hour per device).

**The close, in order:** `/legal` re-check (every new email and screen) → `/accounting` (the note's day, the receipt versions, the
re-created refund_done) → one `/marketing` pass → `/simplify` → `/review` → `/ux` at 390 (BOTH sessions' screens) → a probe in
Stripe test mode (Session 1's list, plus: move a paid event, the four emails, ask after the move, the reminder via the daily job,
Email me my link matched and not, the dead-link page) → ONE combined walk Artifact (20–50 boxes, logins with UATPassword2026!;
extend `scripts/seed-event-refund-walk.mjs` with an open request and a moved event) and a QA ledger section → `verify:changed` +
`typecheck` → restart the dev server → commit at the owner's yes (explicit paths, partial-commit the SHARED files) with the plan,
the prompts index row and the board line → offer `/docs` → hand `/release` (586, 589, 590, then 592; the re-created live payment
code; the switch stays closed; Session 5's Privacy §5 sentences).

## Session 2 CLOSED 2026-12-03 (Session 1's /ux, probe and walk folded in; one combined walk)

> The close ran in a new `/clear` chat as "the Session 2 close". **Nothing in 4B is owed to a build now except the walk and the commit.** Record in `BOARD_READY_PLAN.md`, Stage 5, "Part 4 Session 4B, Session 2 opened … BUILT and CLOSED".

**On dev (owner's yes 2026-12-03):** migration 592, amended twice at the close: `club_event_payments.paid_at` (a BEFORE INSERT/UPDATE OF state trigger; backfilled with `created_at` for payments that stand paid or clearing; an undone Mark received clears it and `moved_at`), a held payment takes the new day at the press, and `club_event_withdraw_answer` re-created from 589 so a moved request whose payment was taken back closes with a no. `MANUAL_PROD_STEPS.json` (the 592 entry) and the dictionary say so. Order for `/release`: 586, 589, 590, 592.

**Closing checks, all done:** /legal (`docs/agents/legal/BOARD_READY_STAGE5_P4_S4B_SESSION2_BUILD_RECHECK.md`), /accounting (appended to the 4B review), /marketing, /simplify, /review (five lenses), /ux at 390 and desk, a probe (`.probe/s4b-close-probe.mjs`, 29/29), the SQL fixtures, typecheck. **The walk:** https://claude.ai/artifact/G5QjXShJPPwYpMf76ATcob (§618, 46 boxes). `scripts/seed-event-refund-walk.mjs` now makes a sixth family with an open request, raised through the family's own route when the dev server is up (so the club's bell shows it).

**Owner rulings at the close (2026-12-03):** amend 592 for the held-then-paid receipt day (yes); keep a clearing bank debit at a move as built (counts as paid for the old day); the ended link is a page with no form, the email stays a backstop (yes); Email me my link stays tied to the one paid-events flip and Session 5's Privacy version (yes); fix the stuck moved request now (yes); record the open-page and hold-timing items for Session 5 (yes); update the 592 production-steps entry (yes).

**Not committed (owner's yes needed; explicit paths; partial-commit the SHARED files):** see the close's hand-off. **For `/release`:** (a) 586, 589, 590, 592 in order, each a COUNT-only check on production; (b) the live payment code re-created by 589 and 592 (`club_event_refund_done`, `club_event_receipt_body`, `club_event_withdraw_ask`, `club_event_withdraw_answer`); (c) the paid-events switch stays closed; (d) for Session 5: the Privacy §5 sentences, the items "Recorded for Session 5" in the plan, and `/docs` (Events article: withdrawing, moving, the receipt; paid paragraphs stay hidden until Session 5).
