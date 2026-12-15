# Board Ready · Stage 5 (Club events) · Part 5: team sign-ups

> **Written 2026-12-09** (owner: "give me the prompts to kick off Stage 5 Part 5 and Stage 3"; the plan said no build prompt
> until the owner said build). Run it in a fresh `/clear` chat:
> *"Read and follow `docs/projects/active/BOARD_READY_STAGE5_P5_BUILD_PROMPT.md`, Session 1."*
> **Session 1 DONE 2026-12-09 (asks 50 to 66 all ruled A). Session 2 BUILT 2026-12-09 (walk §654). Session 3 is written below:** *"Read and follow `docs/projects/active/BOARD_READY_STAGE5_P5_BUILD_PROMPT.md`, Session 3."*
> **Session 3 parts 1–4 built** (part 4, move and cancel for teams, built on dev 2026-12-13, migration 641 on dev, walk owed). **Session 4 is next:** *"Read and follow `docs/projects/active/BOARD_READY_STAGE5_P5_BUILD_PROMPT.md`, Session 4."*
> Session 1 drew what the 2026-11-25 drawing left open and got it ruled; it built nothing. Later sessions are
> sketched below and written after the one before lands, from what actually shipped (`BOARD_READY_PROMPTS_INDEX.md`).
> Plan of record: `BOARD_READY_PLAN.md` §5 Stage 5, "Round 3, TEAM SIGN-UPS". **The plan beats this prompt; the code beats
> the plan.** Where either happens, say so.
> Model: Opus (money, a public form, a shipped stop list, migrations, payment code that is live today).
> **A second chat is running Stage 3's drawing at the same time.** See "Running beside Stage 3" at the end.

## What a club gets

- **An event that teams, not families, sign up for.** A year-end banquet where each team gives the club one list of who is
  coming and makes one payment for it, or a social event the club hosts and invites three neighbouring teams to.
- **The club's own teams:** the club offers an event to all or some of its teams; the coach ticks who is coming from the
  roster; the head coach sends it and the club bills the team once, on the bill path the team's Club tab already has.
- **Another club's team:** the club invites each team by name (one link per team, like a sponsor's link: opened or not,
  signed up or not, send again, withdraw), or gives the link out by hand.
- **"Only people with the link":** an event that is not listed on the public site and works only for those who were sent it.

## Where it sits against the paid-events switch (a first question for Session 1, not an assumption)

Paid events have their own switch (`lib/paid-events-open.ts`, closed on production). A team's bill is event money, so it
should be behind it; a team list with no price may be able to ride Events' own switch. **Session 1 decides, from the code,
which doors are free-safe and which wait for paid events, and says so on the drawing.** Whatever the answer, a team bill is
live payment code on the shipped team Club tab: change it only so the club team pay, house league, sponsorship and
tournament paths stay untouched and tested (the Part 4 prompt's switch section is the model: read it).

## Start conditions (check again; read 2026-12-09)

1. Read `BOARD_READY_PLAN.md` §5 Stage 5 in this order: round 3 (rulings 34 to 49), round 2 and Part 4's Session 1 rulings,
   **every Part 4 close** (the refund wording per source, the withdraw request, Move this event, receipt versions, the credit
   note, the lost-dispute fix, section A's five gaps), the event page's redesign (§613, §614: Who's coming leads, one view
   pill, search, nobody vanishes from a list), and Part 3's rulings on who it is shown to.
2. `git status` and `git log`: if screens Part 5 will touch (the event window, Who's coming, the event's public page and
   sign-up, a team's Club tab and bills, the coaches' roster and schedule row) carry **uncommitted work from another session,
   stop and ask**. Latest migration number: take the next free one at build time, never in this session.
3. Production state, counts and schema only: `BOARD_READY_STAGE5_P4_S6_RELEASE_CHECKLIST.md` says which migrations are
   still pending. Part 5 will sit on top of Part 4's, so list which of its migrations Part 5 reads from.

## The source of truth

- Drawing: https://claude.ai/artifact/PYZ1ewhJmPQNBQ1v18v3oB, source `BOARD_READY_STAGE5_TEAM_SIGNUPS_DRAWINGS.html`.
- `docs/agents/legal/BOARD_READY_STAGE5_TEAM_SIGNUPS_REVIEW.md` and `docs/agents/accounting/BOARD_READY_STAGE5_TEAM_SIGNUPS_REVIEW.md`.
- **The drawing is older than the shipped product** (drawn 2026-11-25, before Parts 1 to 4 were built, and before Team
  Structure, Club website Stage 8 and the event page's redesign). Where it and a shipped screen or a later ruling differ,
  draw the difference and get it ruled.

## The rulings this part holds (the plan's words win; read 34 to 49 there)

34 who signs up (each family, each team, both) · 35 offered to some or all of the club's own teams with a "Teams pay by" day,
shown on the team's schedule with its answer, one notice to each head coach · 36 the team's list (roster, family contacts,
coaching staff, anyone by name; adult or child set by source; the event's per-person questions optional) · 37 any team
staff can build and save, only the head coach sends and so bills · 38 one "Bill for event tickets" on the team's Club tab,
paid the shipped way ("We've sent it", the club confirms) · 39 after sending: adding raises the bill at once, taking off asks
the club under its refund policy and credits the bill · 40 no food-needs question on any team list, `/legal`'s note instead ·
41 the same name on a team list and a family sign-up is a count warning, never merged · 42 invite another club's team by name
with a contact and a lawful reason, one link each, send again (the old link stops), withdraw · 43 "Only people with the link"
is a third "Who it's for", off the site, feed, News, Open now, schedules and search · 44 another club's team lists adults by
full name and children by first name and last initial, with the required tick and one payment · 45 another club's names are
deleted 60 days after the event · 46 **one stop list per club for offers and invitations** (a sponsor-offer stop also stops a
team invitation, and the reverse) · 47 a team pays the event's own tax; "Receipt for event tickets" once confirmed, counts by
kind, no names; the club's books split Event tickets and GST/HST collected under Club events · 48 **handed to the tournament
side** (a per-tournament "Who can enter", board id `tournament-settings`, Stage 5 of `TOURNAMENT_PLAN_MISSING_SETTINGS_PLAN.md`):
**not built here** · 49 the club's own teams first, then invited teams.

Words: "spots", never "places". "Public site", never "club site". Family pages wear the club's colour (the shipped club kit),
never lime. One spelling everywhere (`npm run check:spelling`).

## `/legal` and `/accounting` must-haves

Run both on every built screen and email, and on every ask below that touches them. Carried from the round 3 reviews and
the rulings: no food-needs question on a team list; another club's names kept 60 days after the event and the counts,
payment and paying contact kept with the payment record; children by first name and last initial; the required tick above the
list; the invitation email only for a stated lawful reason, with a stop that is honoured product-wide; "Only people with the
link" says what it does and does not do ("anyone who is sent it can pass it on"); no person's name goes to Stripe; the receipt
carries counts and no names; a taxable credit issues a credit note; a team pays the same tax as families. **Run `/accounting`
before handing off any session that changes what is charged, invoiced, refunded or recorded.** ⚠ The paid-events Privacy and
Payments Terms drafts are not frozen: put Part 5's sentences in a draft under `docs/agents/legal/drafts/`, never in a
published version.

## Not in this part

| Left out | Where it goes |
|---|---|
| A tournament's "Who can enter" (ruling 48) | the tournament-settings project |
| Sessions, ages, a waitlist, the camp form and receipt | Stage 7 (camps) |
| A person record for adults (People) | Stage 3, drawn beside this one |
| Donations, raffles, a bar, part payments, a ticket waitlist | not planned |
| Where an invited event shows on the public site | only what the club website rules already allow |

---

## Session 1: DONE 2026-12-09, and ALL 17 ASKS RULED (50A to 66A, owner: "all A, as recommended")

Drawing https://claude.ai/artifact/JEknQWqHhk9vbYNRLUDfHS (source `BOARD_READY_STAGE5_P5_DRAWINGS.html`). The rulings, the code
facts it found and the reviews are in `BOARD_READY_PLAN.md` Stage 5, "Part 5 (team sign-ups) Session 1 DRAWN 2026-12-09".
Reviews: `docs/agents/legal/BOARD_READY_STAGE5_P5_S1_DRAWING_REVIEW.md`, `docs/agents/accounting/BOARD_READY_STAGE5_P5_S1_DRAWING_REVIEW.md`
(both bind the build: their MUSTs and SHOULDs were applied on the drawing). The list Session 1 was asked is kept in git
history (this file at commit time).

---

## The sessions, as ruled (ruling 66)

| Session | What | Ships with |
|---|---|---|
| **2** | The club's own teams, **free events only**: Who signs up; offering through "Also on these schedules"; the row's answer and the sheet's Our list door; the team's list (saves as you tick, Send, We're not coming as a team); the head coach's notice; Who's coming's team rows and Teams view; the both-lists warning; the export's Team column; level limits on the offer; the sponsor offer honours the product-wide email stop (ruling 59) | Events (open on production) |
| 3 | The priced team: Bill for event tickets on the Club tab and in Coming due, We've sent it, Confirm received, the team's book line, the receipt; Change our list (adds raise the bill as version 2, take-offs ask the club, credit notes when taxable); move and cancel for teams | the paid-events switch |
| 4 | Only people with the link everywhere an event shows (drawing tab 8); the 8+ character code in the address | Events |
| 5 | Invited teams: invite, link, send again, withdraw, Invite again (once per team), the visiting team's page and check step; the 60-day step; the invitation record kept 3 years; the one "offers and invitations" stop list | free invitations with Events; priced ones with paid events |
| 6 | Help and the release list for `/release` | — |

Each session's Privacy sentences are frozen with its own release, never held for a later one (ruling 66, /legal S11).
Sessions 3 to 6 are written after the one before lands, from what actually shipped.

---

## Session 2: the club's own teams, for a free event

Model: Opus. **UX summary and task list first** (plain language, `AGENCY_RULES.md`), then build. Migration on dev only at
the owner's yes; next free number at build time (624 was the last on 2026-12-09).

### Start conditions (check again)

1. `git status` / `git log`: if the event window, Who's coming, the coaches' schedule row and sheet, the coaches' roster or
   the sponsor offer send path carry another session's uncommitted work, stop and ask.
2. Stage 3 (people and documents) may be building beside you. Ruling 36's adults come from each player's family contact and
   the team's staff list (`rep_team_staff_memberships`); if Stage 3 has since made People a source, the owner rules it
   there; don't build by reference to it.
3. Production: counts and schema only. Part 4's migration 608 is still pending there; Part 5 reads `club_event_signups` /
   `club_event_signup_people` (mig 569), the listings (565) and nothing of Part 4's money.

### What Session 2 builds (the rulings' words win; drawing tabs 2, 3, 6, 9 are the pictures)

- **Who signs up (34, 52):** Each family · Each team · Families and teams, inside the window's Sign-up section, saved as you
  type like the rest of the window (eyebrow "Event", Saved, Done editing). **Each team works with any Shown to**; family
  sign-ups stay for Everyone (and, from Session 4, link-only). Today the database refuses sign-ups on any event not shown to
  Everyone (mig 569 constraint and staff guard; the sign-up functions' `shown_to <> 'everyone'` checks): loosen it for team
  lists only, never for family sign-ups. **In Session 2, Each team and Families and teams are offered on a free event only**;
  a priced event keeps Each family until Session 3 (say so in the window's hint, words through `/marketing`).
- **Teams pay by (35):** only while teams can sign up; never past Sign up by. On a free event it reads as "Teams answer by"
  or is hidden (draw-to-word call for `/marketing`; the drawing shows the priced case).
- **One picker (51):** the rep teams an event is listed on ("Also on these schedules", `club_event_listings`, Part 2
  Session 3) ARE the teams it is offered to when teams sign up. House league seasons are listed, never offered. A team
  removed from the listing later keeps a list it already sent. The line under the picker is the drawing's.
- **Level limits (54):** a member limited to some levels (Team Structure: `isLimitedToLevels`, `readLevelLimit`,
  `repGroupScopeGuard`) can list and offer an event only to its levels' teams, in the picker and in the route. Today
  Events reads no level limit at all; fix it for listings as a whole, not only for team sign-ups.
- **The head coach's notice (35):** one bell and email per offered team when the club saves (the late-bill kind: bell event
  plus email to the team's money people, as `club_bill_arrived` does), with /legal S12's "who sent this and why" lines.
  Again only for a team newly offered, never on every save. Remind the coach re-sends it, at most once a day.
- **The row and the sheet (35, F4):** the shipped row (`ClubEventChip`, caption "From the club") gains the answer chip:
  "List not sent" · "List saved, not sent" · "26 coming" · "Not coming as a team". The sheet (`ClubEventSheet.tsx`) gains Our
  answer and the Our list door above "Only the club can change this event." Only on a team the event is offered to.
- **The team's list (36, 37, 40):** tab 3's window and phone. Players from the roster (child), each player's family contact
  and the team's staff (adult), anyone else by name (adult by full name; **a child by first name and last initial**, /legal
  S9); adult or child set by source. The event's ordinary per-person questions as a chip on each ticked row; **no health
  question ever** on a team list. Saves as you tick; any staff with the team's roster builds; **any head coach sends**
  (`coach_role = 'head_coach'`; the nearest shipped gate is the club-schedules route's `not_head_coach`); others read "{head
  coach} sends the list." (two head coaches: "A head coach sends the list."). "We're not coming as a team" sits in ⋯. Send is
  asked once ("Send the list to {club}?" on a free event), refused with nothing ticked, past the spots left, after sign-ups
  close, and while the event has no contact for food needs (/legal M1). The food note is /legal's verbatim, on desktop and
  phone. Family contacts show only to staff who can already see them on the roster (`rosterPii`, /legal S13). After sending,
  a free event's list can still be changed until sign-ups close (no bill, so no request to the club); Session 3 adds the
  priced rules.
- **Where a list lives:** a team list is a sign-up row of the event (with its team), its people are sign-up people, so spots,
  search, the sweep and "nobody vanishes" all work as they do for families. A saved, unsent list counts no spots and the club
  never reads its names. Session 3 hangs the bill on it.
- **Who's coming (41, 57):** a team list is a row in the one list (team name, head coach as contact); the Coming figure says
  "86 from families · 46 on team lists" when both exist; a **Teams** view in the pill lists every offered team with its
  answer; the both-lists warning ("{n} names appear on both a team list and a family sign-up (matched by name only, not
  merged).", Show them); search's Status column reads "On {team}'s list"; Remove a name on an open list (free: no money);
  the export's Team column. Phone: rows (drawing tab 6).
- **Clean-up (63):** own team lists go on the event's 90-day clock (30 after a cancel) with family sign-ups; saved, unsent
  lists go at the same time (/legal M5). The removal line under Who's coming names what goes.
- **Ruling 59, shipped path:** the sponsor offer email (`lib/sponsor-offer-email.ts` sends through plain `sendEmail`) must
  honour the product-wide stop (`email_address_stops`, `isAddressStopped`, fail-closed) at every send, the batch included;
  the window says "FieldLogicHQ can't email this address. You can still make the link and give it to them yourself." and
  never says why (/legal S6). Extend the guard test to the sponsor sender.
- **Policy:** the own-team Privacy sentence from /legal's review file goes in a draft under `docs/agents/legal/drafts/`, to
  be frozen with this session's release (Session 4's link-only and Session 5's invitation sentences are NOT in it).

### Not in Session 2

Any price on a team list, the bill, We've sent it, Confirm received, receipts and credit notes, move and cancel for a team
(Session 3); Only people with the link (Session 4); other clubs' teams and the stop list rename (Session 5).

### Standing rules

- Branch `dev`. Explicit paths only; a private index for files other sessions hold. **No commit or push without the owner's
  yes.**
- Migrations: dev only at the owner's yes; dictionary and snapshots in the same unit of work; each added to
  `MANUAL_PROD_STEPS.json` in order.
- `npm run verify:changed` and `npm run typecheck` (`NODE_OPTIONS=--max-old-space-size=8192`). Restart the dev server before
  the owner tests.
- Production: counts and schema only.
- Record the commit and walk number in the plan, the prompts index row and the board line, in the same commit.
- A tabbed walk or drawing page carries `section.pane[hidden] { display: none }` and is checked in Playwright (one pane
  visible per tab) before hand-off.

### Closing Session 2

`/legal` re-check, one `/marketing` pass, `/simplify` then `/review`, `/ux` at 390 on the head coach's list, a probe, then a
checkable Artifact walk (20–50 boxes, one action each, exact logins with password `UATPassword2026!`: the club owner, a
level-limited member, a head coach, an assistant on the same team, a second team's head coach, a signed-out family showing a
family-only event is unchanged). `/accounting` only if something money-shaped changed. Hand back the commit hash, the walk
number and what `/release` must do, and write Session 3's prompt from what shipped.

## Session 3: the priced team (written 2026-12-09 from what Session 2 shipped)

> *"Read and follow `docs/projects/active/BOARD_READY_STAGE5_P5_BUILD_PROMPT.md`, Session 3."* Run it only after the paid-events
> switch is on its way (ruling 66: the priced team ships with paid events), and after the owner has answered walk §654's three
> calls.

### Start conditions (check again)

- Session 2 is committed and walked (§654). Mig 625 is on dev; read `MANUAL_PROD_STEPS.json` for whether it is on production.
  ⚠ Stage 3's people session also wrote a file numbered 625 (`625_a_club_lists_the_people_who_help_run_it.sql`) while this
  one was uncommitted; check which number each carries now before taking the next one.
- Paid events: read `paidEventsOpen()` and the release record. Nothing here ships before that switch.
- The owner's answers to §654's calls (walked 38 of 38, answered 2026-12-09, all as recommended): (1) a level-limited member
  reads and removes names on every team's list; **Session 3 builds the hidden Remind button on a team outside their level**
  (`remindable` in `components/admin/kit/club/events/TeamLists.tsx` has no level check; the server already refuses it);
  (2) pick-one questions ride team lists unless marked health, kept; (3) the sponsor window's "can't email this address", kept.

### What Session 2 left for this session (true 2026-12-09)

- **The one free-only gate:** `takesTeamLists()` in `lib/club-event-team-list-server.ts` (`teamsSignUp && !isPriced`), the
  database CHECK `club_events_team_lists_free` (mig 625: "Session 3 drops it"), ES061 in `club_event_team_list_set` (refuses
  any `price_kind <> 'free'`), and the event window's words `pricedFamiliesOnly` / `priceWithTeams`. All four move together.
- **A team row carries no money.** It has no contact email and no submission (CHECK `team_shape`), a state of only saved,
  coming or not_coming (CHECK `team_states`), and Part 4's money readers pass it by because it has no contact email. Ruling 55:
  the bill is Part 4's event payment record shown on the Club tab and in Coming due, never an Allocation.
- **Move and cancel do not know teams yet.** `club_event_*` move and cancel functions (migs 584, 592, 594) select
  `state = 'coming'` sign-ups with no kind filter; today a team row is harmless there only because it has no contact email.
  A cancel does not tell the head coaches. Session 3 builds "move and cancel for teams" (ruling 66) and fixes both.
- **Change our list after a bill** (ruling 66): today a sent list changes at once at a head coach's hand
  (`club_event_team_list_set`, `p_head`, ES066); adds that raise the bill become version 2, take-offs ask the club.
- **The head coach's notice** is a bell (category 'know') plus a direct email (`tellTeam`). A Needs-attention kind would need
  the two partial indexes rebuilt (the mig 590 pattern); the schedule row's "List not sent" is the standing reminder.

### Carried from Session 2's `/review` and `/simplify` (not built; decide or build here)

- Remind is read-then-write: two admins at once both send, and a failed send still marks the day. Claim with a conditional
  update and stamp only when something went.
- `tellOfferedTeams` claims a team before telling it, and `tellTeam` swallows failures, so a failed first notice is never sent
  again (Remind is the only way back).
- A head coach who turned on email for every notice gets the bell's email and the notice email.
- A cancelled event has no Teams view (the Coming option it hangs on isn't in a cancelled event's views).
- A list past ~50 kept taken-off names can collide on its position renumbering (`unique (signup_id, position)`).
- The Who's coming card subtracts team people from `whosComing.coming` in two places; the server could return the families'
  count itself. The team side and the both-lists warning travel beside `whosComing`, not in it.
- The product-wide email stop is checked in three senders; marking promotional kinds in `lib/email-kinds.ts` and checking once
  in `sendEmail` is the deeper fix (shared module: its own unit of work).
- Each autosave reads the whole list twice (before and after the write).

### Privacy and terms (with the release that carries Session 2, not this session)

`docs/agents/legal/drafts/PRIVACY_POLICY_TEAM_LISTS_ADDENDUM.md` (0.2: T1 to T3) merges into the release's one Privacy version;
the one-sentence Data Terms line and the dated Terms file are written at freeze (/legal M7). Session 3 adds the priced team's
sentences (/accounting and /legal on the bill, the receipt, credit notes) to its own draft.

### Session 3 part 1 — `/review` 2026-12-10 (high-risk, four lenses) and what it left for parts 2 to 4

Fixed in the review commit (mig 628 corrected in place, dev only, re-applied; proved by a rolled-back run, `.probe/p628-review-proof.sql`):
- **Only a SEND bills.** A plain save of an already-sent list on a now-priced event used to enter the bill block with no `p_bill`:
  a taxable event refused it (ES013 "ask the club to finish it" to a coach who had nothing to finish); a non-taxable one billed
  the team on a save, with the club's policy instead of the event's own words and no fixed line. A list sent while the event was
  free now stays free if the club prices the event later (a family who signed up free keeps that too).
- **`expectTotal`/`expectTax` are checked whatever the total is now** (as mig 594 does), so a price that went to Free between the
  page and the send is refused (ES014), not sent unbilled.
- **Cancel refuses plainly while a team bill stands** (`cancelPaidEvent`): the shipped cancel function ends each coming sign-up,
  which the database forbids for a team list (`club_event_signups_team_states`), so cancelling any event with a team bill was a
  500 and the event could not be cancelled. Part 4 replaces the refusal with the real cancel.
- **The event window:** a card club (payouts connected) saw no "How families pay" field and the ready-line never asked for it, but
  a team's bill needs those words (ES013 `how_to_pay`) — every team send would have refused with no field to fix. Teams on the event
  now bring "How teams pay" (shown to a card club too; "How families and teams pay" for Families and teams; the hold-days row is
  hidden on a team-only event). The price section also shows on a Club staff event teams sign up for, so a price kept from before
  can never bill a team where nobody can see it.

Left, by design or for the part that owns it (each bites only once the part named has not landed):
- **Part 2 (show the bill):** the send dialog must show the total and carry `expectTotal`/`expectTax` in `p_bill`: the database
  check (ES014) exists but nothing in the app sends it yet, so today it protects nothing. Never show `held_until` for a team bill (it is 2999-12-31 by the trigger). Mark received must key
  on the bill, not the sign-up: the 90-day clean-up deletes the sign-up and the bill's `signup_id` goes null, and Mark received
  refuses a null `signup_id` (ES033), so an unpaid team bill that outlives the clean-up could never be marked. The page must also
  carry `expectPolicy`/`expectWhen` as a family's does (the team function has no ES015/ES016 yet). Who's coming reads only rows with
  a contact email, so the team bill shows nowhere until part 2 builds its reader. `readRefundList` prints a blank payer for a team.
- **Billing happens on the FIRST send only** (re-review 2026-12-10, 6aafa2e2e): a save or a repeated send of a list already sent never bills, so a list sent while the event was free stays free (the coach window hides Send once sent; a direct request was the way round it).
- **Part 3 (change a billed list):** "Remove a name" (`takeTeamPersonOff`) still works on a billed list and does not touch the
  bill — the club chose it, a person may have asked, so it is not blocked; the credit is part 3's. A list whose first send came to
  $0 (children only at a $0 child price) stays unbilled when adults are added later (ES067 only guards billed lists). A second
  head coach pressing Send after the first reads ES067's "ask the club" words even though the list stands as sent.
- **Part 4 (move and cancel):** `club_event_move` counts a billed team as someone to be told, but no one is emailed (no contact);
  `club_event_refund_ends_signup` and `club_event_signup_off_refunded` would end a team sign-up on a whole refund (the same
  forbidden state); an event with a held team bill cannot be deleted (ES021, by design: money).
- **Ref clash:** the bill reuses the team sign-up's ref, unique per club in `club_event_payments`; a family ref on another event is
  random 8 hex characters with no retry, so a 1-in-4-billion clash would 500 one sign-up. Not fixed; no worse than before.

### Session 3 part 2 — drawn 2026-12-10, asks 67 to 75 RULED 2026-12-11 (all A, as recommended)

The three money surfaces part 2 needed were not drawn, so part 2 stopped and drew them first: drawing
https://claude.ai/artifact/7cfg4nmtDC6MvZtfNvoEDC (source `BOARD_READY_STAGE5_P5_S3P2_DRAWINGS.html`). Tab 1 Coming due and
the club's bill window, tab 2 Confirm received (incl. Not filed, Record received, after the 90-day clean-up, Undo), tab 3 the
head coach's send question and its refusals, tab 4 Teams pay by, tab 5 what part 2 changes on the Dec 9 frames. The rulings,
in words, are in `BOARD_READY_PLAN.md` Stage 5 Part 5 ("Session 3 part 2 ... ALL 9 ASKS RULED"). The ones that change what
part 1 shipped: **72** a blank Teams pay by is the Sign up by day (else the event's day), so the bill's due-day coalesce
changes in a new migration; **74** every Coming due phone row, the club's own installments too, moves to the event row's shape;
**71** the send question promises nothing parts 3 and 4 have not built.

**Part 2 was split (2026-12-11).** Part 2a (the database, the club's side, the send question) is built: see the plan's
"Part 5 Session 3 part 2 SPLIT in two" paragraph for what shipped. Part 2b is below.

### Session 3 part 2b — the team's side of the bill (written 2026-12-11 from what 2a shipped)

Paste into a fresh chat. Before any code: the product-manager UX summary (AGENCY_RULES), then build to drawing
https://claude.ai/artifact/7cfg4nmtDC6MvZtfNvoEDC tab 5 (the Dec 9 Club tab frames as part 2 changes them) and the Dec 9
drawing's Club tab row and phone bill room; asks 67 to 75 are ruled (plan, Stage 5 Part 5). Database: dev only; production
is counts and schema only.

**What 2a left (true 2026-12-11):**
- `club_event_payments` already has `team_sent_at/_on/_method/_reference/_by/_by_name` (mig 629, CHECK
  `club_event_payments_team_sent_shape`: all empty or all set on a team bill). Nothing writes them yet. Coming due's Sent band
  and the club's bill window already read them (`lib/club-event-team-bill-server.ts` `shape()` → `sent`).
- Confirm received already writes the team's one line in `club_team_ledger` (expense, `event_tickets`, source_module
  `club_event_team_bill`, kept on `club_event_payment_marks.team_entry_id`). It is **Not filed**: no budget word.
- The coach's figures do NOT see event bills: `getSeasonClubBills` / `getEarlierSeasonOwedBills` (`lib/coach-club-bills.ts`)
  read allocation splits and installments only, and Budget vs. Actual, cash on hand, the register and the season settlement
  are built from them (`check:register` holds them to the cent).

**What 2b builds:**
1. **A season for the bill.** A team bill needs the season it belongs to, as an allocation split has (mig 318's
   `carried_by_program_year_id` and its trigger; `rep_program_years_carry_waiting`). New migration (next free number): stamp
   it at the bill's insert inside `club_event_team_list_set` (the team's live season) and carry it the same way.
2. **Filing.** `team_budget_category_id` / `team_budget_item_id` on the bill (as a split has), added to
   `BUDGET_ITEM_REFERENCES`; the coach's File it (money people only, `canWriteMoney`). A filed bill's received line takes the
   word (ask 70: confirming never waits for it).
3. **The reader.** Event bills join `getSeasonClubBills` (and the earlier-season owed read) as one bill of one installment,
   with a kind marker, so every team figure counts them through the one definition. Run `check:register` and the dues and
   money-definition guards; a figure that moves is a finding to explain, not a test to loosen.
4. **The Club tab row and the bill room** (Dec 9 frames): "Year-end banquet | Bill for event tickets | Not filed | $740.00 |
   Due Jun 11"; the phone room shows Billed, Paid, Left, Next due as rows, We've sent it and See the bill; **no Change our
   list** (part 3).
5. **We've sent it**: a coach route (head coach or money people, live season only) writing the six `team_sent_*` columns
   once; the club sees it in the Sent band at once (ask 75: no notice).

**Not in 2b:** part 3 (a billed list changes; ES067 keeps refusing), part 4 (move and cancel for teams; `cancelPaidEvent`
keeps refusing), team emails (75).

**⚠ 2a and 2b go to production TOGETHER (/legal 2a MUST-FIX 1).** 2a's words tell the team "Due {day}, on your team's Club
tab" and the club "See it received on their Club tab"; only 2b builds that tab's row, so 2a alone would bill a team with no
place to read the bill. Mig 629's prod step waits for 2b.

**Privacy and terms (/legal 2a MUST-FIX 2, with the release that carries 2a + 2b):** the published Privacy (2026-12-10 §9)
keeps a payer's name and the staff who marked it, not a team head coach's. A team's bill keeps `team_billed_by_name`,
`team_sent_by_name` and the team's typed reference after the 90-day clean-up. One sentence in the release's dated Privacy
version and its Data Terms §11 match, e.g. "When a team was billed, the bill stays with the club's payment records while the
organization exists: the team's name, the counts and prices, the payment, any reference typed, and the names of the head
coach who sent the list and of whoever said it was sent." **Ruled 2026-12-11 (walk 659 call 1, as recommended): keep the
names for the life of the organization**, the head coach's AND whoever says We've sent it (2b's `team_sent_by_name`); the
sentence above ships in that release, never cleared at the 90-day clean-up. **Ruled 2026-12-11 (walk 659 call 2): the Send
button keeps "Send the list"** (not "Send and bill {amount}"). Still open from /legal: should the send question name that the
team's money people see the bill (recommended once 2b exists; ask it in 2b's UX summary).

**Walk 659 (2a) PASSED 34 of 34 on 2026-12-11 with no fixes owed, and call 3 ruled: 2a is released only together with 2b.**
The walk's data ("Team banquet (walk)" and 15U AAA's banquet bill) is the walked copy; 2b may reset or re-seed it
(`node .probe/p5s2-walk/seed.mjs --reset`, then the seed) or make its own fixture, whichever is simpler, and says which.

**/accounting 2a carry-overs:** the coach's figures must count the bill ONCE: from the bill itself through the reader, never
also from its `club_event_team_bill` ledger line (until 2b the team's book on the club's Ledger shows a negative the coach's
figures don't). Prove that a club refund or take-off refuses a team bill until part 3 writes the team's give-back line.

**From 2a's `/review` (2026-12-11; the Highs were fixed in 2a: undo kept mig 589's refund reasons, Teams pay by became a
clamp trigger so a Move never fails, two bills due the same day keep their own rows):** (a) the club hub's and the fiscal year's
Coming due cards still read `comingDue()` alone, so the tab can show more overdue / due soon than the card that links to it:
put team bills into the one definition with 2b's reader; (b) a team bill's lines carry `source_module` `club_event_team_bill`,
which `lib/club-ledger-read.ts` doesn't link to its payment (it is locked as a sourced line): link it; (c) a bill a cancel ended
would still offer Confirm (not reachable: cancel refuses while a team bill stands): carry its state when part 4 builds cancel;
(d) a member who opens Events can confirm any team's bill, as a family's Mark received (accepted, not limited to their groups).

**Open from 2a's reviews (decide or carry):** the unpaid bill document prints the sign-up reference, not a numbered bill
(`/accounting` to say whether that holds); the club-side refusal words read "sign-up" (`moneyRefusal`, e.g. "This sign-up is
already marked received.") and want a team wording (`/marketing`); the Teams view's fourth column's screen-reader label still
says "Remind".

**Closing 2b:** `/accounting` and `/legal` before hand-off, `/simplify` then `/review` (high-risk), `check:register`,
`check:layout --changed`, a checkable Artifact walk (20–50 boxes, exact logins, `UATPassword2026!`, Copy-summary), the plan's
notes and the board line in the same commit, and Session 3 part 3's prompt.

**2b BUILT 2026-12-11** (what shipped, the owner's four calls, the review fixes and the carry-overs: `BOARD_READY_PLAN.md`,
"Part 5 Session 3 part 2b BUILT"). Mig 633 on dev. Walk: QA ledger §662, https://claude.ai/artifact/YHf3GTmThkE6FfJvfrXtWE.
Fixture: `node .probe/p5s3-2b/fixture.mjs` (its own "Year-end banquet (walk)" made through the product, priced, 15U AAA's
list sent; 13U AAA left unsent; walk 659's event untouched). Part 3's walk can start from it.

### Session 3 part 3 — change a billed list (drawn and RULED 2026-12-12; this prompt rewritten from the rulings the same day)

> **BUILT on dev 2026-12-12, WALKED 2026-12-13 (§668 passed 43 of 43, all nine calls ruled, fixes `1bd44d0e7`).** Part 4 is written below: *"Read and follow
> `docs/projects/active/BOARD_READY_STAGE5_P5_BUILD_PROMPT.md`, Session 3 part 4."*

**What it is (ruling 66, Session 3's row):** Change our list on a list that has a bill. Adds raise the bill as **version 2**
(a full tax invoice on its own that says it replaces version 1); take-offs **ask the club**; a **credit note** when the event is
taxable (none on an Exempt event); the team's book gets the matching give-back line. Not move or cancel (part 4).

**The drawing is the picture; the rulings win over it.** https://claude.ai/artifact/KkscxqUYwxSLmb2H7cETEG, source
`BOARD_READY_STAGE5_P5_S3P3_DRAWINGS.html` (seven tabs, round 1 after `/design`). Start condition 2 of the earlier prompt failed
(the Dec 9 drawing had the money only as a table), so it was drawn first. **Asks 76 to 81 RULED 2026-12-12, all A as
recommended** (owner: "i agree with the drawings as recommended"); the plan's part 3 paragraph holds them.

**Rulings 76 to 81 (all A):**
- **76** One press covers **everything not yet covered**, at the time. What was sent or received stays as it was; the extra after
  a version 2 is its own We've sent it and its own Confirm received. The bill lists each payment as a dated line; nobody types a
  part amount. Ruling 69 stays true on a bill with one amount ("The whole bill, $X. Part payments can't be recorded."); after a
  version 2 the confirm window's money line says what this press covers and what is still to come (tab 5).
- **77** An add to a list whose first send came to $0 bills: the send-changes question says "This bills {team} $X, due {day}."
  and the first bill is written then, due on the event's Teams pay by (ruling 72). Ruling 50 still holds: a price added later
  doesn't bill a list that went free.
- **78** The club's **Remove a name** on a billed list lowers the bill as a yes would: a credit note when taxable, anything paid
  above the lowered bill on Refund by hand. Its question names the money first (tab 4).
- **79** **One open request per team**: more take-offs join it until the club answers, ticking a name takes it out, and the head
  coach can take the whole request back until then ("Take the request back").
- **80** The club sees a request in **Needs attention** ("Asked to take people off: {event}") and on the team's Teams-view row,
  with no email. The team's **head coach and money people get one email and bell notice with the answer**, in /legal S12's
  head-coach wording ("{Club} sent this to you because you are a head coach of {Team}. Reply to tell {Club} it isn't right for
  you."); it never lists names. A version 2 tells nobody: the Club tab shows it.
- **81** On an **Exempt** event a yes reissues the bill as the next version, lower ("Replaces version 2 of {day} ({amount}).
  Taken off on {day}: 2 children × $15.00."), with no tax words and no credit note.

**Settled before, drawn as such (not asks; Session 1's /accounting review binds):**
- Version 2 is a whole tax invoice by itself: the club and its GST/HST number, the day reissued (the tax point for the added
  tickets), the buyer, every line, the total and the tax worked on that total, and "Replaces version 1 of this bill, issued {day}
  ({amount}). Added on {day}: …". Never the words "debit note". Version 1 stays on file. The bill keeps its due day (M2, ruling 73).
- Every document's tax is 13/113 of its own running total, half-up; a credit note carries the difference (the drawn note is
  $3.46 for $820.00 → $790.00, not 13/113 of $30.00 = $3.45). A test fixture proves bill tax minus the notes' tax equals 13/113 of
  the current total (S3).
- A credit note on every lowered bill of a taxable event, **paid or not** (point 4, M1). Numbered `{ref}-C{n}` under the
  payment's row lock, never reused; printed under the same bill ("Credit notes on this bill") with the 4A review's credit-note
  fields (number, club and its GST/HST number, recipient, issue day, amount and the HST inside, the supply it reduces by reference
  and version, what stands after it). A reissue never alters a stored note (Part 4B ruling 4).
- Anything paid above a lowered bill goes on **Refund by hand** (the team's row names the team). Marking it refunded writes the
  club's two lines back by the same share and **one line IN on the team's book**, under the same budget word, no tax split. A
  lowered unpaid bill writes nothing in the team's book (ruling 56, S1, S2).
- A take-off said yes to while a sent payment waits: the club confirms what the team said it sent, and the part above the lowered
  bill goes on Refund by hand at that confirm.
- After a version 2 the document reads "Bill for event tickets" again until Left is $0.00, with a dated paid line per confirm;
  then "Receipt for event tickets" (S4). Version 1's receipt stays on file.
- Walk 662's words hold in every state: Next due shows an amount while anything is left to send, "Sent · waiting for the club"
  only when nothing is left to send and a sent payment waits, "Paid off" only once nothing waits; Expenses' label "Which bill".
- Part 2's "no Change our list on a billed screen" ends here: the button is back on the sheet and in the bill room for a head
  coach until sign-ups close; after that the ticks lock with "Sign-ups closed on {day}. Ask {club} to change anyone."

**Start conditions (check, don't assume):**
1. `git log` shows 2a (7808712a5), 2b (8cb046dee) and walk 662's calls (0aa394f13); mig 633 on dev (`select count(*) from pg_proc
   where proname = 'club_event_team_bill_sent'` → 1). 628, 629 and 633 are still owed to production with the 2a + 2b code and the
   Privacy sentence (MANUAL_PROD_STEPS 633); part 3 ships with them or after them, never before.
2. The drawing and the rulings above (done 2026-12-12). Open every tab before building its screen.
3. Read Session 1's /accounting review (`docs/agents/accounting/BOARD_READY_STAGE5_P5_S1_DRAWING_REVIEW.md` M1, M2, S1 to S4, S7),
   both 2b reviews (accounting and legal, `…_S3_2B_REVIEW.md`), and Part 4's credit-note and refund code before touching money.
4. Take the next free migration number only when the build starts (check `supabase/migrations/` and the data dictionary).
5. Fixture: a new one made through the product (a bill is needed unpaid, sent and confirmed). Walk 662's received 15U AAA bill
   ("Year-end banquet (walk)", reference 5AB591F6) serves only the after-Confirm-received rows.

**What to build (tab numbers are the drawing's):**
- **The team's list (tab 1).** A billed list's ticks open until sign-ups close. A sent name unticked reads "Taking off asks the
  club" (amber box); ticking it again cancels that. A new name reads "New, adult" or "New, child" with Remove. It saves as you
  tick (the shipped autosave and Saved pill). The foot line carries the bill once sent and who sent it; the head coach's buttons
  are the shipped We're not coming as a team and **Send the changes**; other staff see Done and the foot ends "A head coach sends
  the changes." Replace ES067's refusal on a billed list, and give a second head coach's stale Send and crossing edits their own
  words (tab 6).
- **The Send the changes question (tab 1).** One paragraph per kind of change: the add ("… Your bill goes up $80.00, from $740.00
  to $820.00, and becomes version 2. It's still due Fri, Jun 11 …") and the take-off ("… That asks {club}, which decides under its
  refund policy. They stay on the list and on the bill until it answers. A yes lowers the bill by $30.00."). Only take-offs: the
  press reads **Ask the club**. Everyone unticked, or We're not coming as a team after sending: one request for all, "A yes cancels
  the bill." The policy card as on the first send. The first send question's "stays" line becomes the Dec 9 words (ruling 71: "You
  can add people until sign-ups close. Taking people off asks {club}."); "or moves" waits for part 4. A moved price or policy
  refuses as today.
- **Version 2 (server).** One transaction under the payment's row lock: reprice the list, write the new version (amount, tax on
  the new total, lines, the day reissued, what was added), keep earlier versions readable, keep the due day, and **never end the
  bill to change it** (mig 633's trigger clears the carrying season of a bill that ends).
- **The request (tabs 1 to 3).** One open request per team list (79); the names stay on the list and on the bill until answered,
  with "Asked to take off, {day}" on their rows and the room's amber callout carrying **Take the request back**. Yes: the names
  come off, a credit note (taxable) or the next version (exempt, 81), Refund by hand for any part paid above; the callout turns
  green, "{club} said yes", until the next change. No: nothing changes; the callout says so with the policy.
- **The team's bill room and Club tab (tabs 2, 3, 5).** The sub-line names the version; a version line ("Version 2, {day}: {name}
  added 2 adults. It replaces version 1 of {day} ({amount})."); the shipped fifth figure **Credited**, its caption the credit note's
  number; the request callout; Change our list (head coach). One press per uncovered amount (76): We've sent it for what is left
  to send, and Take it back names the amount that waits ("Take back the $740.00"). Club tab row: the amount, and a second sub-line
  "You asked to take 2 off" while a request waits; the status stays the shipped badge; Waiting on the club stays money only.
- **The club's side (tab 4).** Teams view: the amber "Asked to take n off" in Answer and the **Answer the request** outline button
  (it outranks Confirm received); the phone row's caption "Asked to take n off, {day}", the row opens the request window. The
  answer window takes the family AnswerWindow's shape for a team: "{team} asked to take n people off", "Asked by {name} on {day}",
  a row per person with the price, "Lowers the bill by $X" with the HST as a sub-line, "Refund policy on this bill", the consequence
  line by where the bill stands (unpaid, sent, received, exempt: tab 4's list), ghost Say no, Close, red "Take {names} off the
  list". Say no is the family's question, for a team. Needs attention gets the request (80). Remove a name on a billed list names
  the money (78). A team's Refund by hand row names the team. The bill window adds Credited to its band, the version and
  credit-note lines, and Version and Request facts with sub-lines; See the bill stays an outline button.
- **Coming due.** The bill's money as it stands; a request changes nothing there until answered. After a version 2 with money
  already sent, the confirm covers what was sent and the rest stays due (tab 5).
- **The documents (tabs 2, 3, 5).** The Version stamp and the "Replaces version …" line; the credit-note block under the bill; the
  dated paid lines; the receipt once nothing is left. The club's and the coach's routes serve the same document, with earlier
  versions readable.
- **The reader.** Every figure the coach sees still comes through 2b's reader (`lib/club-event-team-bill-server.ts`).
  `seasonReadsClubInstallment` and `club_event_team_bill_seasons` learn a bill with more than one payment as a decided, visible
  payment line, never a hidden second installment. `check:register` must hold.
- **Notices (80).** Club: Needs attention only. Team: one email and bell notice per answer to the head coach and money people,
  /legal S12's wording, no names of the people taken off. Route the words through `/legal` with the rest at the close.

**Not in part 3:** move and cancel for teams, and "after a move, no Say no" (part 4); a typed part payment (ruling 69 stands); the
2b carry-overs below unless part 3 touches them.

**Carry-overs from 2b, not part 3's unless it touches them:** an earlier season's bill leaves the Club tab once said sent (as an
earlier club bill does); the fiscal year's Overview "still open" list and the close snapshot don't count team bills (each needs a
door for a team bill); a budget-word merge doesn't re-point the word copied onto a team-book line; the club ledger's hint on a
team bill's line names Who's coming.

**Closing part 3:** `/accounting` and `/legal` before hand-off (money and a new email), one `/marketing` pass over every "(not
drawn)" word in `lib/club-event-team-bill-words.ts` (2b added the coach's section and the bill refusals; part 3 adds the change,
request and notice words), `/simplify` then `/review` (high-risk), `check:register`, `check:layout --changed`, a checkable Artifact
walk (20 to 50 boxes, exact logins, `UATPassword2026!`), the plan's notes, the prompts index row and the board line in the same
commit, and part 4's prompt.

### Session 3 part 4 — move and cancel for teams (written 2026-12-12 from what part 3 shipped)

> **DRAWN and RULED 2026-12-13: asks 82A to 86A, carried items as recommended (build C1, C3, C4, C5, C7, C8, C9; leave C2,
> C6, C10, C11), and the team's words never say "can't say no".** The rulings in words: the plan's "Part 4 … RULED" note.
> Drawing https://claude.ai/artifact/VfmbmEkab4atCSYHXoJUoQ, source `BOARD_READY_STAGE5_P5_S3P4_DRAWINGS.html` (eight tabs).
> Note: the "no Say no after a move" ruling is Part 4 **Session 4B ruling 2** (plan L2531), not Session 1 ruling 2.

**Part 3 BUILT on dev 2026-12-12 and WALKED 2026-12-13** (mig 638 on dev; walk §668 passed 43 of 43; the plan's "Part 3 BUILT"
note holds what it did, the review's fixes and the owner calls). **All nine of §668's calls are ruled** (eight as built; call 8
fixed in `1bd44d0e7`, its two steps re-walked and passed 2026-12-13), so nothing about part 3 is open. Two rulings part 4 stands
on: **call 4, a refund lands on the season of the payment it comes off, even after the season closes**, and **call 9, a member
limited to some levels answers only their teams' requests but may confirm and mark refunded for any team (kept as built)**.

**What it is (ruling 66, Session 3's row):** move and cancel when teams are on the event. A Move tells a billed team (today
`club_event_move` counts it and emails no one, part 1's note); a cancel ends a team's list and its bill (today `cancelPaidEvent`
refuses while a team bill stands, ES068); after a move a team's take-off request has no Say no (as a family's withdraw after a
move, Part 4 Session 1 ruling 2: the club still presses, in the same window, with no Say no).

**Start conditions (check, don't assume):**
1. `git log` shows part 3's commit and mig 638 on dev (`select count(*) from pg_proc where proname =
   'club_event_team_request_answer'` → 1). Production still owes 628, 629, 633 and 638 with the code and the widened Privacy and
   Data Terms §11 sentence (`docs/agents/legal/BOARD_READY_STAGE5_P5_S3_3_REVIEW.md`); part 4 ships with them or after.
2. **A drawing.** The Dec 9 drawing (`BOARD_READY_STAGE5_P5_DRAWINGS.html`) and rulings 50 to 66 name move and cancel for teams
   but do not draw them against a bill in each state (unpaid, part sent, sent waiting, received, given back, with an open
   request). As part 3 did, draw first through `/design`: the move question and the team's notice, the cancel question with a
   team bill (what ends, what is refunded, the credit note or lower version), the team's side after each, and the asks. The
   owner rules before any code.
3. Read part 3's reviews (accounting and legal `…_S3_3_REVIEW.md`), Part 4's move, cancel and refund code
   (`club_event_move`, `club_event_paid_cancel`, `club_event_refund_ends_signup`, `club_event_signup_off_refunded`), and part 3's
   `club_event_team_bill_lower` / `_excess` / `club_event_team_refund_marked` before touching money.
4. Take the next free migration number only when the build starts.
5. Fixture: a new one made through the product (bills unpaid, sent, confirmed, and one with an open request).

**Carried into part 4 (decide or build):**
- From part 1: `club_event_refund_ends_signup` and `club_event_signup_off_refunded` would end a team sign-up on a whole refund (a
  state the database forbids for a team list); an event with a held team bill cannot be deleted (ES021, by design).
- From 2a: a bill a cancel ended would still offer Confirm; carry its state. From 2b: a paid bill that moves to ended clears its
  carrying season, so a team's refund must keep the season of the line it comes off (part 3's per-line season; §668 call 4).
- From part 3's `/review` (not fixed there): the request notice reaches every events money person, a level-limited one
  included; two head coaches editing one draft at once overwrite each other's ticks silently; a take-back on a line already
  received answers "Not sent"; the money functions accept a missing expected figure (a hand-built call only); version 1's issue
  day is Toronto's, not the club's zone. **No longer carried:** the Coming due limit (a bill with both an unsent and a sent part
  waiting) was fixed in `1bd44d0e7`, and the level-limited member's confirm and refund were ruled to stay open (§668 call 9).
- The 2b carry-overs (the fiscal year's still-open list and close snapshot, a budget-word merge, the ledger hint) stay out
  unless part 4 touches them.

**Closing part 4:** `/accounting` and `/legal` before hand-off (money and notices), `/marketing` over the new words, `/simplify`
then `/review` (high-risk), `check:register`, `check:layout --changed`, a probe, a checkable Artifact walk (20 to 50 boxes, exact
logins, `UATPassword2026!`), the plan's notes, the prompts index row and the board line in the same commit, then Closing
Session 3 below.

### Closing Session 3

`/accounting` and `/legal` before hand-off (money changes), one `/marketing` pass, `/simplify` then `/review`, `/ux` at 390 on
the head coach's bill, a probe, a checkable Artifact walk (20–50 boxes, exact logins, `UATPassword2026!`). Record the commit
and walk number in the plan, the prompts index row and the board line in the same commit, and write Session 4's prompt.

### Session 3 part 5: a move is the club's choice (written 2026-12-14 from what part 4 shipped)

> *"Read and follow `docs/projects/active/BOARD_READY_STAGE5_P5_BUILD_PROMPT.md`, Session 3 part 5."* Model: Opus (refund rules,
> live payment functions, a migration, a legal text). **Plan beats this prompt; the code beats the plan.** Where either happens,
> say so. **UX summary and task list first** (plain language, `AGENCY_RULES.md`), then build. No drawing session: the ruling is
> one tick in the shipped Move window with its words ruled and reviewed; `/design` over the tick and the badge before hand-off.

**Read first, in this order**
1. `BOARD_READY_PLAN.md`: "A move is the club's choice — RULED 2026-12-14" and "Walk §673's calls RULED 2026-12-14".
2. `docs/agents/legal/BOARD_READY_MOVE_IS_THE_CLUBS_CHOICE_REVIEW.md`: M1 to M4 are build rules; its drafted words are the
   starting words; build S1 to S5 too.
3. `OWNER_QA_LEDGER.md` §673 (D to G passed; A to C are replaced by this session's walk).

**What the club, a family and a team get**
- The Move window carries **"Refund anyone who asks, in full, until the new day"**, unticked. Ticked: today's behaviour for that
  move. Unticked: anyone may still ask to withdraw (or a head coach ask to take people off) until the new day, and the club
  answers yes or no, as for any request.
- The fixed line reads **"If {club} cancels this event, it refunds what you paid."**, followed by **"If {club} moves it, {club}
  decides under the refund policy above."** Families and team bills. A cancel is unchanged.
- A sign-up or bill whose stored line says "or moves" keeps no Say no, whatever the tick.
- **Call 4:** a move of the start time alone names the old and new time in the team's room.
- **Call 5:** "Owed back" on the team's Club tab (list row and bill window) takes a calmer badge, and the amount says it is
  owed to the team. Change only that case: the same red class marks real overdue bills and installments.

**What the code does today (checked 2026-12-14; check again)**
- **One fact does two jobs, and it must become two.** "Told of a move" (`club_event_payments.moved_at` for families;
  `club_event_team_after_move` for teams) today also means "promised a refund". After this session, being told of **any** move
  still reopens asking (a pre-move "no" stops blocking), still picks after-move words and still feeds the 7-day reminder (S2).
  "Promised a refund" (no Say no, the fee share fixed) is true only for a ticked move or a stored "or moves" line. An unticked
  family request left `ordinary` would fall out of `club_event_withdraw_reminders_due`, which selects `kind = 'moved'`; the team
  reminder and both reminders' words assume a refund too.
- **Nothing records which move promised what.** `club_event_moves` holds one row per press with no tick; the told sign-ups and
  teams are returned and never saved; a family stamp holds only the latest move and an undone Mark received clears it; a team's
  is derived from `sent_at`. M4 (a ticked promise survives a later unticked move) needs the tick on the move and something that
  keeps it per sign-up or bill. Test it: tick, move again unticked, undo and redo a Mark received, ask: no Say no. A team that
  was not coming and sends again after the move has accepted the new day and the new line.
- **A stored line can be empty** (`refund_fixed_line` is nullable; three readers fall back to the current helper, so an old
  payment would show the new line). Treat empty as the old promise, show it as such, and count empty rows on production (counts
  only, never a person's row).
- **The no-Say-no rule lives in more than one place.** Families: `club_event_withdraw_ask`, `_move`, `_answer` (the live copy is
  in mig **597**), `_quote`; the club's request window in `WhosComing.tsx`; `YourEventSignup.tsx`. Teams:
  `club_event_team_request_answer` (ES074, mig 641) and `TeamLists.tsx`. Words: `club-event-move-words.ts`,
  `club-event-refund-words.ts`, `club-event-team-bill-words.ts`, `club-event-paid-words.ts` (the fixed line and the "before you
  paid" paragraph). Grep for every reader before changing one.
- **Call 4's box has only the old day.** The team bill's `movedFrom` is a date; the old time sits in
  `club_events.moved_from_start_time`. **Same box, found while writing this:** a venue-only move sets no `moved_from_*`, so the
  room shows no move box at all (or an earlier move's day) while take-offs are open. Fix both.

**Also in the build**
- **M1:** a new Payments Terms version (MINOR) rewriting the §7 move bullet, in the same promote as the code. 2026-12-11 is
  still the upcoming provisional text: follow the freeze rules for the next version; do not edit a frozen file.
- Production holds paid family events. Keep the old move call working until the new code is live (one function, the new argument
  defaulted to unticked); say in `MANUAL_PROD_STEPS.json` where the migration goes (after 641, before the code).
- The refund policy setting gets S1's hint; the help articles (`/docs`) change with the build.

**Start conditions:** `git status` first: `WhosComing.tsx`, `TeamLists.tsx` and `RefundByHand.tsx` carried other work's
uncommitted edits on 2026-12-14. If a file you will touch is modified by someone else, stop and ask. Take the next free
migration number when the build starts.

**Closing part 5:** `/accounting` (a club may now keep money it had to return), `/legal` over the built words and the new Terms
version, `/marketing` over the new words, `/simplify` then `/review` (high-risk), `check:register`, `check:layout --changed` (the
sweep's club-owner sign-in had expired; repairing it signs every session out, so ask first), a SQL fixture, a probe, then a
checkable Artifact walk (20 to 50 boxes, one action each, exact logins, `UATPassword2026!`, Copy summary) that replaces §673 A to
C: a ticked move and an unticked one, a family and a team on each, the old-promise case (the banquet bills the part 4 fixture
sent carry the "or moves" line: use them before rebuilding the fixture), a start-time-only move, a venue-only move, and the
"Owed back" row. Record it in the plan, the ledger, the prompts index row and the board line in the same commit.

## Session 4: only people with the link (written 2026-12-13 from what Session 3 shipped)

> *"Read and follow `docs/projects/active/BOARD_READY_STAGE5_P5_BUILD_PROMPT.md`, Session 4."* Model: Opus (a public page, a shipped
> payment function re-created, a migration). **Plan beats this prompt; the code beats the plan.** Where either happens, say so.
> No money moves in this session, so it ships with Events (ruling 50, 66), not with the paid-events switch. **Drawing first:**
> five things are unruled (below), so this session opens with a short drawing and a stop for the owner's rulings, as Session 3's
> parts 2, 3 and 4 did. **UX summary and task list first** (plain language, `AGENCY_RULES.md`), then the drawing, then build.

### What the club gets

A third choice under **Shown to**: **Only people with the link.** The event has a page and an address, and nothing lists it:
not the public site's home, Coming up, News, Open now, a season's schedule, a family's team schedule or calendar, the sitemap
or search. Anyone who is sent the address can open it and, if the club turned sign-ups on, sign up as a family. The teams the
club lists it on still see it on their staff schedules (so a team can answer an offer). The club's Events list and calendar
show it with a "Link only" chip. The event page shows its address with Copy and the note that anyone sent it can pass it on.
Any editor can switch it back to Everyone.

### Start conditions (check again)

1. `git status` / `git log`: the event window, the event page (admin), Events list, club calendar, the coaches' club-event
   sheet and the public event page may carry other sessions' unfinished work (Part 4's team move-and-cancel files sit in the
   same folders). If any file you will touch is modified by someone else, stop and ask.
2. Migrations: the next free number at build time, never in this session (641 was the highest on 2026-12-13). Session 4's
   migration widens constraints that mig **625** made, so on production it goes in after 625; read `MANUAL_PROD_STEPS.json`
   for what production has. Production: counts and schema only.
3. Part 4's walk is owed and its `check:layout --changed` was not run (the club owner's sweep sign-in has expired; repairing it
   signs every session out, so ask the owner before doing it). Both are Part 4's, not this session's, but this session's
   layout check needs that sign-in: ask for the yes early.
4. Events is open on production by its policy date; paid events is not. Link-only is a listing rule with no money, so it is
   free-safe. A link-only event can still carry a price once paid events open (its doors below must treat it as an Everyone
   event for money).

### What earlier sessions left that bears on it (true 2026-12-13; each checked in the code, not the plan)

- **One listing rule, and a safe default.** `eventReaches(e, audience)` in `lib/club-event-team-row.ts` is "THE one rule" for
  listings: `staff` reaches everything, `families` and `public` reach only `shownTo === 'everyone'`. Its own comment saves the
  place for this choice. A third value that is neither `'everyone'` nor `'staff'` is therefore **left out of every listing the
  day it exists** (home, Coming up, Open now, a season's schedule, the family's schedule, the sitemap, sponsor places); the
  work is the doors where it must be let **in**. Coach staff schedules and feeds already read `staff`, so a link-only event
  shows there with no change.
- **The doors that compare the string directly** (the plan's "more than a dozen places" is about right: roughly nine in
  TypeScript, five in the database). To let in: the sign-up box (`lib/club-event-signup.ts` lines ~115 and ~127,
  `lib/club-event-signup-server.ts` ~81); the event window's family sign-up and price blocks (`EventWindow.tsx`,
  `PriceBlock.tsx`) and `lib/club-events.ts`' `signupsOn` rule (~205); the admin event page's `listed`, public-page fact and the
  paid-events cards (`EventPage.tsx`, `app/api/admin/events/[eventId]/route.ts`); and in the database the
  inline CHECK on `shown_to` (mig 556, `IN ('everyone','staff')`; read its name from the live schema), the CHECK `club_events_signups_everyone` (mig 625: sign-ups need
  Everyone or a team-only event), and **`club_event_signup_place`'s `shown_to <> 'everyone'` refusal (ES001)**. To leave out on
  purpose: the sponsor-place readers (`readEventIdsShownToEveryone`, `club-sponsorships-server.ts` ~258, mig 595).
  To teach the word: the types (`ClubEventShownTo`, `TeamClubEvent.shownTo`, the calendar's `clubEvent`), `W.shownTo` and its hint
  (`lib/club-events-words.ts`), `EVENT_SHOWN_TO`, the Events list chip (`EventsScreen.tsx`), the club calendar views, and the
  coaches' sheet (`CLUB_EVENT_ROW_WORDS.shownToWord` / `shownToLine`, `ClubEventSheet.tsx`). **Add one named rule for "families can
  sign up for this" and use it everywhere, as `eventReaches` is used; do not write the third copy of the string.**
- **The confirmed fact behind "Today the database refuses sign-ups on any event not shown to everyone"** (Session 2's text): true
  for family sign-ups, from three places: the CHECK in mig 625, the guard's ES060 for Club staff, and `club_event_signup_place`
  (re-created last in **mig 594**; 569's body was replaced by 578, 580, 581, 594). Team lists were let through in 625. The
  function is live payment code: re-create it from 594's body with that one line changed, nothing else, and run every club-event
  SQL fixture in `tests/sql/`.
- **The public door is one function.** The event page, its sign-up page, Your sign-up, the receipt, Email me my link and the share
  card all read through `readClubEventPage` → `readPublicEvent` (`lib/club-events-server.ts` ~639), which asks `eventReaches(…, 'public')`.
  Letting a link-only event in there lets it in everywhere a page needs it. The sitemap (`readSearchableEventAddresses`), Open
  now (`readSignupEvents`) and Coming up (`readComingUpEvents`) each ask Everyone separately and stay as they are.
- **The address (mig 568, `club_event_addresses`).** Made once, by a trigger, only when the event is Everyone, from the name and
  year; one row per event (unique index); never remade (a unit test and the migration's comment say so: ruling 2 of Part 3); a
  deleted event's address becomes `gone-{hash}`, so it stays taken and shows nothing. Slug shape allows up to 100 characters of
  lower-case words and digits, so a code of 8+ fits after an 80-character name and its year. **Ruling 61 departs from "never
  changed" on purpose** (a flip to link-only makes a new address): the migration, its comment and that unit test move with it, and
  say so. The existing "forget the words on release" trigger already turns a released address into `gone-{hash}`, which is
  exactly "the old one shows not found"; reuse it, do not write a second mechanism. Mail that names the address
  (`signupHref`, `eventSignupPath`) reads the current address each time, so new emails follow a flip.
- **The page's search rules.** `generateMetadata` indexes a coming event and no-indexes the rest (`eventIsSearchable`). A link-only
  page is never indexed in any state. **No HTML page in the product sends `X-Robots-Tag` or `Referrer-Policy` today** (only file and
  feed routes do); `/legal` M8 and S5 ask for both on this page. A page can set them only through `proxy.ts` or `next.config`, shared
  modules (restart rule applies); metadata can carry `robots` and a `referrer` tag. Decide at build, record which, and tell
  `/legal`. Throttles today guard form posts and file routes (`lib/public-form-throttle.ts`), not a page read; M8 asks for a
  per-visitor limit on wrong guesses of the code, which is new.
- **The event window saves as you tick** ("Saved", "Done editing"). The drawing's "a line before Done" does not exist for a
  radio that takes effect at once. See candidate ask 87.
- **A sponsor already placed on an event is read with no Shown to check** (`eventSponsorsFor`), so an event that goes link-only
  keeps its sponsor on the page. See candidate ask 91.
- **Guard tests quote these lines exactly** (`board-ready-stage5-p3-public.test.ts`, `paid-events-switch-guard.test.ts`,
  `board-ready-stage5-p2-listing.test.ts`, `event-signup-views.test.ts`): moving a line moves its test in the same unit.

### The rulings it builds (the plan's words win; asks 43, 50 to 53, 61, 62, 66; `/legal` M4, M8, S5, S8)

- **43** a third choice, off the site, feed, News, Open now, schedules and search, with `/legal`'s words: "Not listed on your
  website, or in search. Anyone who has the link can open it." and "Send this only to people you want at the event. Anyone who is
  sent it can pass it on." Never "private", "secure" or "invite only". ⚠ The drawing (tab 2) words the first line "Not listed on
  your public site, or in search engines." Words canon is "public site, never club site": take the drawing's, keep `/legal`'s
  second sentence verbatim, and run `/marketing` and `/legal` over the pair.
- **50** link-only ships with Events; **52** family sign-ups stay for Everyone **and link-only**; Each team works with any Shown to
  (done in Session 2); **53** the field stays "Shown to": Everyone · Club staff · Only people with the link; "Who it's for" stays the
  birth years; **62** any editor can switch it back to Everyone.
- **61** a link-only address ends in a random code of **at least 8** letters and digits from a cryptographic source (not
  `random()`, not an id or the name), never searchable, never in the sitemap, with no robots line; Everyone → link-only makes a
  new address and the old one shows not found. `/legal` **M8**: `noindex`, no sitemap entry, **no team's name in the title or card**
  (nothing invites a team yet, but the rule is written once now), a stopped or withdrawn link shows no event details, and a
  per-visitor limit on wrong guesses. **S5** `no-referrer`. **S8** the flip notes (below).
- **The drawing's tab 8 table** (https://claude.ai/artifact/JEknQWqHhk9vbYNRLUDfHS, source `BOARD_READY_STAGE5_P5_DRAWINGS.html`) is the
  picture of 53, 61 and 62: left out of Club home Open now / Coming up / News, a season's public schedule, a family's team schedule
  and calendar, the sitemap and sponsor places; shown on a team's staff schedule and feeds; the club's Events list and calendar show it
  with a "Link only" chip; the About card shows "Shown to: Only people with the link" and "Its link … Copy" under the `/legal` note.
  Build to it. Its Everyone-to-link-only and back notes are S8's words and need candidate ask 87.
- **Words:** "Public site", never "club site"; "spots", never "places"; one spelling (`npm run check:spelling`); the coach's sheet needs
  a line for link-only (its Club staff line says "Your team's families don't see it").

### What is NOT in it

Other clubs' teams, one link per team, the invitation email and its page, the "Invitations to other clubs' teams need Everyone or
Only people with the link" line under Shown to (`/legal` M4), the stop-list rename and the 60-day step: **Session 5**. Help and the
release list: **Session 6**. A tournament's "Who can enter" (ruling 48). Anything priced beyond letting a link-only event take the
same price block an Everyone event has.

### Privacy and terms (with the release that carries Session 4, not another)

Session 1's `/legal` review (M7) put the link-only clause in **Session 4's** release, and Session 2's draft says so
(`docs/agents/legal/drafts/PRIVACY_POLICY_TEAM_LISTS_ADDENDUM.md`, header). It is **not in the frozen text.** The sentence it owes is
Privacy §5's "About a club's events" bullet, `lib/legal-documents/privacy/2026-12-11.md` (the latest version when this was
written): "a club can give an event a page that anyone can open … Search engines may list the page while the event is coming up."
That is untrue for a link-only event, and the policy has nothing saying a club can choose not to list a page. Write the sentence
in a new draft under `docs/agents/legal/drafts/` (for example `PRIVACY_POLICY_LINK_ONLY_ADDENDUM.md`), never in a published
version; it ships with this release; **`/legal` decides the words and whether Data Terms or Terms need a line** (expected: no). Do
not stretch it to an invited team's page: that is Session 5's (M7).

### Start with the drawing, not code: candidate asks (numbered after the last ruled ask, 86)

Run `/design` for a short drawing (tabs: the two flips and the question before each; a signed-up family's link; the page's tab, card and
preview line; the sponsor line; the window and the coach's sheet at 390) with the asks, each a recommendation and an option.
No code before the owner rules. Candidates (the code facts are above):

- **87 The flip needs a question before it saves.** The window saves as you tick, so Everyone → Only people with the link would end
  the old address at once on a stray tap, and the drawing's "a line before Done" never gets read. Recommended: a small question
  before the change is written, both ways: to link-only ("Its current address stops working and a new one is made. Make it"), to
  Everyone ("It will be listed on your public site and calendar, and search engines may list it."), with `/legal` S8's
  "Search engines may still show the old address for a while." Alternative: a note only, as drawn.
- **88 Everyone → link-only while people are signed up.** Families already hold emailed Your sign-up, receipt and withdraw links
  under the old address, and that address stops. Money is involved on a priced event. Options: (A, recommended) refuse while
  anyone is coming or held, in the words Club staff already uses ("People are signed up. Close the sign-up first."), because a dead link
  to a paid sign-up is a stated reason; (B) allow it and keep a signed-up family's own pages working at the old address while the
  event page itself shows not found; (C) allow it and let those links die.
- **89 Link-only → Everyone: which address.** `/legal` S8 and the drawing are silent. Recommended: the coded address stays (every link
  already sent keeps working; the "never remade" rule survives for this direction); the alternative makes a name-only one and ends
  the coded one.
- **90 The page's tab, link preview and share card for a link-only event.** Today the page names the event in the tab title and card.
  The drawing's tab 8 says the card shows "the club's name only"; ruling 61 and M8 only say no team is named. Recommended: as drawn
  (the club's name only, event details on the page itself), because a chat shows the preview to everyone in it; the flexible
  alternative names the event as an Everyone page does.
- **91 A sponsor already on an event that goes link-only.** Tab 8 says sponsor places are "left out", which stops new ones (the place
  picker lists Everyone events only); the page would still show one already placed. Recommended: it stays on that page (the club
  put it there for that event; nobody else is shown it) and the place picker refuses new ones while link-only, with one line in
  the event window; the alternative hides it from the link-only page.

Not asks, decide and record: the header (`X-Robots-Tag`, `Referrer-Policy`) versus metadata only (a shared-module change, ask for the
owner's yes if it means `proxy.ts`); the wrong-guess limit's home (M8 binds it: a per-visitor limit keyed as `lib/public-form-throttle.ts`
keys the receipt and sponsor routes, applied where the code is looked up).

### What Session 4 builds (after the rulings)

1. **Migration** (dev only at the owner's yes; dictionary and snapshots in the same unit; `MANUAL_PROD_STEPS.json` after 625): widen the
   `shown_to` CHECK; replace `club_events_signups_everyone`; re-create `club_event_signup_place` (594's body, one refusal changed);
   the address trigger's link-only branch (a random code, on insert or update, and the release of the name address on a flip to
   link-only); `club_events_signups_guard` reviewed for link-only (it already refuses only Club staff). Never shortcut around the
   unique index or write addresses from code (a guard test holds that).
2. **The door:** the one rule for "families can sign up for this", `readPublicEvent` letting link-only in, the page's metadata
   (never indexed, `referrer`, the card per ask 90), the throttle.
3. **The window and the admin page:** the third radio with its hint, the flip question (87), the signed-up refusal (88), the
   address fact with Copy and the note, the "Link only" chip, the calendar and Events list, the coach sheet line.
4. **Words** in `lib/club-events-words.ts` and `club-event-team-row.ts`, built only once, through `/marketing`.
5. **Tests:** a build check that the sitemap, Open now, Coming up, the season row, the family schedule and the sponsor place reader
   each leave a link-only event out (one test over `eventReaches`' three audiences and the direct readers); the page door lets it in;
   a SQL fixture for the new function body and both flips; the moved guard-test lines.

### Standing rules

Session 2's standing rules apply unchanged (branch `dev`, explicit paths, no commit or push without the owner's yes, migrations dev-only
at the owner's yes, `npm run verify:changed` and `npm run typecheck`, restart the dev server before the owner tests, production counts
and schema only, record the commit and walk number in the plan, the prompts index row and the board line in the same commit, a tabbed
drawing or walk carries `section.pane[hidden] { display: none }` and is checked in Playwright before hand-off). The sign-in rule in start
condition 3 applies to `check:layout --changed`.

### Closing Session 4

`/legal` before hand-off (a public page, who can open it and what the policy says; this is "work that touches it", not an optional
extra) and its draft sentence; `/accounting` only if a charged, invoiced or refunded figure changed (none is expected: re-creating
`club_event_signup_place` changes one refusal); one `/marketing` pass over the new words; `/simplify` then `/review` (high-risk: a
public page and a payment function re-created); `check:register` if money code was touched; `npm run check:layout -- --changed`; `/ux`
at 390 on the link-only page (the sign-up box, the About card's address and Copy) and on the coach's sheet; a probe (a link-only event:
the page opens by its address, a name guess shows not found, it is in no list, the sitemap or Open now, a family signs up, both flips,
the refusal in ask 88 as ruled, a wrong code shows the same not-found as a Club staff event); then a checkable Artifact walk (20 to 50
boxes, one action each, exact logins with password `UATPassword2026!`: the club owner, a member without Events, a head coach (sees it on
the staff schedule), a family on the team (does not), a signed-out visitor with the link and one without; the `uat-rep-club` fixture,
not the `uat-test-org` copy). Record the commit and walk number in the plan, the prompts index row and the board line in the same
commit, hand back what `/release` must do (the migration order after 625, the Privacy draft), and write Session 5's prompt from what
shipped.

## Running beside Stage 3

Stage 3's drawing (the club's people and documents) runs in another chat today. Both are drawing sessions, so neither writes
code. Shared serial points: (a) edit only your own block in `BOARD_READY_PLAN.md`; (b) stage explicit paths and use a private
index for shared files (the plan, the prompts index, the board JSON, the ledger); (c) neither takes a migration number until
its build; (d) the Privacy Policy version is one text for both, so each keeps its sentences in its own draft file and the
release session merges them; (e) ruling 36 picks adults from "the coaching staff": if Stage 3's drawing gives People a way to
be that source, say so in the plan and let the owner rule it, do not build either by reference to the other.
