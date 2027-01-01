# Board Ready · Stage 7: camps and clinics

> **Written 2026-12-17** (owner: "yes, write the build prompt"); **Session 2 built on dev 2026-12-18; Session 3 built on dev 2026-12-19 (`2070443c4`; walk §703 passed 43 of 43, 2026-12-21); Session 4 built on dev 2026-12-21, committed `81d291871` after /simplify and /review (walk §708 passed 47 of 47, 2026-12-21); Session 5 written 2026-12-21.** Session 2 written 2026-12-17 (owner: "i agree with all
> of your recommendations, get me the build prompt"). Run it in a fresh `/clear` chat:
> *"Read and follow `docs/projects/active/BOARD_READY_STAGE7_CAMPS_BUILD_PROMPT.md`, Session 5."* (Ready: the owner walked §708 and
> it passed 47 of 47 on 2026-12-21, and People now keeps a person under 18 as their own row, never under a parent's email: walk §713
> passed 37 of 37 on 2026-12-21; see "Before Session 5")
> Sessions 4 to 6 are sketched below and written after the one before lands, from what actually shipped
> (`BOARD_READY_PROMPTS_INDEX.md`).
> Plan of record: `BOARD_READY_PLAN.md` §5 "Stage 7 — Camps and clinics" (rulings 11 to 18, the Session 1 rulings of
> 2026-12-17 and the census under them). **The plan beats this prompt; the code beats the plan.** Where either happens, say
> so.
> Model: Opus (migrations, field time and calendar code that live banquets use, tax defaults; children's information from
> Session 3).

## What a club gets (the whole stage)

- **A camp or a clinic it can sell from its own public site.** A summer skills camp run by the week, or a pitching clinic
  on four Tuesday evenings. Each session has its own days, time, spots and price; a family picks the sessions for each child.
- **Sign-ups it accepts, as in house league,** with a waitlist that offers a freed spot to the next child. Or, with one
  switch, sign-ups that are accepted while there are spots.
- **Money that lands in the right place:** owed only once a child is accepted, a deposit or all of it, under its own
  heading in the books, with a "Receipt for camp fees".
- **An instructor on a phone,** and helpers of any age listed on a session with no sign-in.

## The source of truth

- **The drawing, all asks ruled:** https://claude.ai/artifact/4HZSdZAextbw5hqjNZ2pa2, source
  `BOARD_READY_STAGE7_CAMPS_S1_DRAWINGS.html`. **C1 to C25 (C12 split a to d) were ruled 2026-12-17, every one as A.** The
  ruled words of each are the first option in the `ASKS` list in the file's script; a screen's detail is in its frame and
  its NEW / RESTYLED note. Tab 10 holds the session order.
- The 2026-11-24 drawing is superseded wherever the two differ.
- Draw and build controls from the shipped components. A difference the build needs is drawn and ruled first.

## The shape, as ruled (C1)

**The event is the shell; a camp's sessions, sign-ups and payment record are its own.** The camp keeps the event's page and
public listing, Shown to, the calendar, the public site, field time, the forms link, the refund policy and the receipts
pattern. Sessions, camp sign-ups (a state per child per session), the waitlist, the offer and the camp payment record are
**new, modelled on house league's rules, not calling its code**, paid through the shared online payment path as a new
"camp" flow. **Paid events' live behaviour is untouched**: banquets are on production.

## Rulings that changed after 2026-11-24 (the newer wins)

| Ruling | Now (2026-12-17) |
|---|---|
| 12: date of birth | A **year of birth**, checked against Born from / to (C5) |
| 14: pay "in full or in part" | A **deposit** the club may set per session, then the rest by a due day (C10) |
| 14: withdrawing is a request | An unpaid or waitlisted child is withdrawn at once; a paid one asks (C11) |
| 15: instructor 18 or older | Unchanged, plus a **Helper** of any age: a name on a session, no sign-in, no child's information (C12a) |
| 16: withdrawn child cleared 30 days after | A family's own withdrawal clears answers and files at once (C13) |
| 19: "Spot held until …" | "**Spot offered until …**" (C9) |

Words: "spots", never "places". "Public site", never "club site". "Sign-ups" (the tab), "Sessions", "Approve" (as house
league), "Full · waitlist open", "Waitlist · 2nd", "Ask to withdraw Maya", "Receipt for camp fees". Family pages wear the
club's colour, never lime. One spelling everywhere (`npm run check:spelling`); the clock only through `formatTime()`.

---

## Session 1: the gap drawing — DONE

Drawn and ruled 2026-12-17. The code facts it found are in `BOARD_READY_PLAN.md` §5 Stage 7 under "Session 1 DRAWN".

---

## Session 2: the camp itself (sign-up closed) — BUILT on dev 2026-12-18, walk §700 passed 44 of 44 2026-12-19

Database step 660 (`660_a_camp_has_sessions.sql`) applied to dev 2026-12-18, listed in `MANUAL_PROD_STEPS.json`. The full
Session 2 brief is in git history (`f08a996d7`). What shipped, as Session 3 builds on it:

- **The hold:** `lib/camps-open.ts` (`CAMPS_OPEN = false`, no date clause; the local dev server on the dev database opens it,
  as paid events did). `tests/unit/camps-switch-guard.test.ts` pins the **exact list of files that ask it**; a new asker is
  added there on purpose. Test seam `tests/unit/_camps-open-for-test.ts`. Help section `club-events-camps` is held by
  `lib/help-content/held.ts`.
- **Kinds:** `offeredEventKinds()` in `lib/club-events.ts` (Banquet, AGM, Camp, Clinic, Other while open). A stored camp keeps
  its kind on edit; the kind can't change once `eventHasSignupsOrMoney` (`lib/club-event-signup-server.ts`) says yes.
- **Sessions:** table `club_event_sessions` (ids made by the window; `club_event_sessions_set` upserts by id and **deletes a
  session left out**). Triggers keep the event row's first/last day and time in step; the window never types them. Settings
  (born years, overnight, early bird until, deposit, rest due) are six columns on `club_events`. Pure rules and words:
  `lib/club-event-camp.ts`, `lib/club-event-camp-words.ts`.
- **The event row of a camp:** `checkEventDraft` forces `signup.on = false` and paid kind Free with the camp's tax class; a
  camp's prices are its sessions'. **A camp takes no event sign-up**: camp sign-ups are their own table (C1), never
  `club_event_signups` (whose readers a guard limits).
- **Tax (C14):** a new camp starts Exempt; the three warnings show while Exempt is chosen, never a block. The Taxable rate is
  **the club's billing province** (owner 2026-12-18 for Session 2; a venue has no province column). `/accounting`
  (`docs/agents/accounting/BOARD_READY_STAGE7_CAMPS_S2_REVIEW.md`) owes before Session 4: the **venue's** province, and "Tax
  included." on a taxable camp if camps follow paid events' ruling 29.
- **Field time (C4):** held per event; mig 660's `club_event_fits_slot` fits a camp's slot on a session day at an
  overlapping time. The window's read takes the sessions (`readFieldTime(…, { sessions })`).
- **Calendar and schedules:** one entry per session day, "Summer skills camp · Week 1" (`campDays`, `CAMP_WORDS.dayTitle`);
  a team row carries `sessionDays` and `clubEventDayRows` expands it.
- **Pages:** the admin page has the Sessions card above About the camp; the public page lists the sessions with the early-bird
  line and "For children born 2015–2019 · day camp" (the shipped birth-years words). Coming up leaves camps out while held.
- **Layout:** screens `admin-events-add-camp` and `admin-events-add-session` (the session window over the event window).
- **Proved on dev:** `.probe/camp-s2-probe.mjs` (23 checks, makes and deletes its own camp).
- **Owner questions from Session 2:** (1) **RULED 2026-12-18: keep the dash.** The who line says "born 2015–2019", the shipped birth-years words, everywhere (the 12-17 prompt wrote "born 2015 to 2019");
  (2) a camp listed on a house-league season's public schedule is one row on its first session day
  (E11's several-days rule), not one row per session day.

---

## Session 3: the family's sign-up (still held)

**Read first:** this file's Session 2 notes above, `docs/agents/legal/BOARD_READY_STAGE7_CAMPS_S1_REVIEW.md` (children's
information is collected from this session on), the drawing's tabs for the sign-up, Sign-ups and Your sign-up
(https://claude.ai/artifact/4HZSdZAextbw5hqjNZ2pa2), and house league's waitlist (`league_waitlist_promote`, mig 362) as
the model, not the code to call.

**What a family sees at the end (on dev only; the hold stays shut on production):** the camp's public page shows "17 spots
left" or "Full · waitlist open" per session and a Sign up button. The sign-up asks each child's year of birth and their
sessions, a guardian phone, the fixed guardian line and the club's camp questions. The family gets the Your sign-up link and
sees each child's state per session. **Nobody pays yet** (Session 4): an offer is kept with "Keep the spot".

**What the club sees at the end:** Events › Sign-ups and a Sign-ups half on each camp's page, where a banquet has Who's
coming. Approve and Decline per child per session; the waitlist; Offer the spot, Give more time, Take the offer back.

### What to build (C numbers are the ruled asks; each one's full words are the first option in the drawing's `ASKS`)

1. **The record (C1).** A camp sign-up and a state **per child per session**, in new tables beside `club_event_sessions`.
   Removing or editing a session that has sign-ups must be refused or handled: today `club_event_sessions_set` deletes a
   session left out. Extend `eventHasSignupsOrMoney` to count camp sign-ups, so the kind lock holds.
2. **The child (C5).** A year of birth, checked against Born from / to; outside it, that child can't be added online (the
   club can add one by hand). A refused child's year isn't kept. Never on a receipt or in an email.
3. **Sessions per child (C5).** Each child ticks their own; a full session joins its waitlist, in order.
4. **The guardian phone (C6).** Once per sign-up, required on a camp; cleared with the sign-up.
5. **The camp form (C7).** The fixed guardian line first, one tick per sign-up; the photo question with its built camp
   wording (`lib/club-photo-words.ts`), per child, optional, blank = No, accepted children only; file questions and the
   club's documents as house league's form has them. A banquet's form keeps today's rules.
6. **Accepting (C8).** Events › Sign-ups (every camp, filter by camp and session; To review, Accepted, Waitlist, Ended); the
   camp page's Sign-ups half; Approve (with its confirm) and Decline per child per session; "Accept sign-ups while there are
   spots" in the camp window, off by default; sign-ups to review in Needs attention.
7. **The waitlist and the offer (C9, C22).** In order per session. Switch on: the offer goes by itself; off: the club presses
   Offer the spot. It lasts the camp's day count (3 by default). One email with no child's name. Kept by "Keep the spot"
   until Session 4 adds paying. Give more time and Take the offer back for the club. A lapse ends the offer at the end of its
   last day, sends the lapse email, offers the next child, and the family's page offers "Join the waitlist again", at the
   back. The family reads "Spot offered until Sun, Jun 6".
8. **Your sign-up (C16).** The emailed link is the door (the same page in the signed-in family app where a club has it).
9. **Withdrawing before paying (C11).** "Take Maya off Week 2" and "Withdraw Maya from the camp" end it at once and free the
   spot. Ask to withdraw once paid is Session 4's.
10. **Move or cancel a session**, with their family messages (Session 2 left these for when there are families).
11. **The clean-up clock (C13).** The camp sign-up (child, year, phone, answers, files) goes 90 days after the camp's last
    day; a family's withdrawal clears answers and files at once; a club's decline, 30 days after; a waitlisted child never
    placed, 30 days after the last day. The paid record's six-year name is Session 4's.
12. **The public page (C16).** Live spots per session ("17 spots left", "Full · waitlist open") and the Sign up button.
    The deposit line is Session 4's. The Open now row keeps its dates-only row.
13. **The hold.** Every new door asks `campsOpen()`; add each asking file to the census in `camps-switch-guard.test.ts`.

### Done when

- On dev a family signs two children up to the Summer skills camp, one into a full week's waitlist; the club approves one,
  declines one, offers the freed spot; the family keeps it; a lapsed offer moves to the next child.
- With the hold shut in a test, no camp sign-up page, route or email answers.
- Banquets and paid events behave exactly as before (`board-ready-stage5-*`, `club-event-*`, the switch guards).
- Migrations on dev at the owner's yes, with the dictionary, snapshots and `MANUAL_PROD_STEPS.json`.
- **`/legal` before hand-off** (children's information, the guardian phone, emails, the clean-up); `npm run verify:changed`,
  `npm run typecheck`, `npm run check:layout -- --changed`.
- The walk as a checkable Artifact with a Copy-summary button and exact logins; the board line replaced; Session 4 written
  here from what shipped.

### Session 3, first half — BUILT on dev 2026-12-19 (NOT committed; the owner's yes is needed before any commit)

**Owner rulings this session (2026-12-19, all the recommended option; record them in `BOARD_READY_PLAN.md` §5 Stage 7):**
O4 photo answer = cleared with the sign-up (a photo that counted it fails closed); a child waiting for review HOLDS a spot (as
house league); the family's door = the emailed link now, the app door later; mig 666 applied to dev at his yes.

**What exists (read these before building anything):**
- **Mig 666** `supabase/migrations/666_a_family_signs_up_for_a_camp.sql`, on dev (dictionary, snapshots and
  `MANUAL_PROD_STEPS.json` done; 17 `club_camp_%` functions). Tables `club_camp_signups` / `club_camp_children` /
  `club_camp_child_sessions` (state per child per session: review · accepted · waitlist · offered · declined · withdrawn ·
  lapsed); `club_events.camp_auto_accept`, `camp_offer_days`; `club_event_sessions.cancelled_at`. Functions the club side
  calls: `club_camp_decide(p_org, p_row, p_act approve|decline|waitlist|offer|more_time|take_back, p_user)` →
  `{state, offered}`; `club_camp_move_child(p_org, p_row, p_session, p_user)`; `club_camp_signup_place(…, p_club {userId})`
  for "+ Add a sign-up" (no born-years check, no guardian, phone optional); `club_camp_session_cancel`;
  `club_camp_offers_lapse()`; `club_camp_sweep()`. Errors ES090 born outside · ES091 session closed · ES092 wrong state ·
  ES093 no spot · ES094 not first in line · ES095 already in that session.
- **`lib/club-camp-signup.ts`** (pure): every word (`CAMP_SIGNUP_WORDS`: `list`, `confirm`, `add`, `page`, `attention` are
  written for the club side and NOT yet used), rules, `CampBox`, `MyCamp*` types, the guardian line + version.
- **`lib/club-camp-signup-server.ts`** (the one door; every export asks `campsOpen()` first — a test holds it): live counts,
  `readCampBox`, `openCampSignup`, `campFamilyAct`, `sendCampOffers` (claimed once by `offer_emailed_at`),
  `sendCampDecision(row, 'accepted'|'declined')`, `sendCampSessionNotices`, `sendCampNotices` (whole camp),
  `cancelCampSession`, `runCampOfferLapse`, `runCampSweep`, `countCampToReview`.
- **`lib/club-camp-signup-place.ts`**: the family's press only (it writes the photo answer, so it is kept out of every
  module a coach screen reaches — `club-photos-guard.test.ts` fails otherwise; do NOT import the photo answers module from
  the camp server or anything `club-events-server` reaches).
- Public: the event's sign-up route, Your sign-up route, sign-up page and Your sign-up page each branch for a camp;
  `components/public/ClubCampSignupForm.tsx`, `YourCampSignup.tsx`, `ClubCampSignup.module.css`; the event page shows
  per-session spots (`campBox`). `readSignupBox` returns none for a camp. Camp window: `CampSignupFields` in `CampBlock.tsx`
  (Take sign-ups, Accept while there are spots, Sign up by, Offer for N days). `changeClubEvent` maps the two new session
  refusals and emails offered children and a moved session's families.
- Tests: `tests/unit/camp-signup.test.ts` (new), the census in `camps-switch-guard.test.ts`, `club-event-camp.test.ts`
  updated. Probe `.probe/camp-s3-probe.mjs`: 28 of 28 on dev (throwaway camp, deleted after; the club's decisions went
  straight to the functions because the screens aren't built).

### Session 3, second half — BUILT on dev 2026-12-19, committed `2070443c4`; walk §703 passed 43 of 43, 2026-12-21

The brief as it was given (what shipped is under "What Session 3 left" in Session 4 below):

1. **Admin API** under `app/api/admin/events/` behind the Events gate the other event routes use: the camp sign-ups list
   (every camp or one, a session, a view, a search; rows embed child + sign-up; a year shows only as "10 this year"), decide
   (approve · decline · waitlist · offer · more_time · take_back; then `sendCampDecision` / `sendCampOffers`), move, add by
   hand (+ optional send link), send the link again, session cancel / put back (`cancelCampSession`). Health answers only
   for staff who may read them (the event's rule). Audit the club's acts as the event's routes do.
2. **Events › Sign-ups** (drawing tab 5): route `/admin/events/sign-ups`; fix `eventsEventId` in `lib/admin-kit-nav.ts`
   (it reads any segment after `/events/` as an event id); the Events bar becomes tabs once a camp exists (see
   `EventsFrame.tsx`'s note). Views To review / Accepted / Waitlist / Ended with counts, camp + session filters, search,
   Approve with its confirm, bulk "Approve 3 sign-ups?", the ⋯ menu, the waitlist view ("Offered until …", "If Maya's
   family doesn't take it by …, it goes to Theo Grant."), the "A spot is free in Week 1" callout, "+ Add a sign-up".
   Use the shipped list/row kit (memory: coach row-list recipe; facts get columns, no dotted lines).
3. **The camp page's Sign-ups half** (drawing tab 2) in place of Who's coming for a camp: per-session "24 of 24 · 3 on the
   waitlist" pill + Sign-ups button, the band (Spots taken / To review / Waitlist), the review callout, the facts line,
   Cancel this session / Put it back. ⚠ `EventPage.tsx` holds another session's uncommitted line (`onVenueAdded`) — partial
   commit around it.
4. **Needs attention:** `countCampToReview` as a count line (the `lib/league-registrations-waiting.ts` pattern in
   `attention-summary.ts` / `club-brief.ts` / `today.ts`); `needs-attention-clears-itself.test.ts` must stay green.
5. **The six-hourly job:** add `runCampOfferLapse` and `runCampSweep` to `app/api/platform-admin/club-form-files-sweep/route.ts`,
   each in its own try.
6. **Whole-camp cancel / put back** notices: call `sendCampNotices` where the event cancel route sends `sendEventNotices`.
7. **File questions and documents on a camp form:** the admin questions screen allows them for a camp (mig 666 already
   allows a file question; the guardian line shows as a fixed card), a camp upload/remove route and document open route
   (house league's PDF handover check), and the camp form + `club-camp-signup-place.ts` send `fileId`s and `ticks`.
8. **Close-out:** `/legal` review before hand-off; `npm run verify:changed`, `npm run typecheck` (use
   `NODE_OPTIONS=--max-old-space-size=8192`), `npm run check:layout -- --changed`; extend the probe to the club screens;
   record the rulings in the plan; the walk Artifact (checkable, Copy-summary, logins `uat-club-owner@uat-rep-club.local` /
   `UATPassword2026!`) + the 5 cleanup candidates; the board line replaced; restart the dev server in its own window; write
   Session 4 here; offer `/review`, `/simplify`, `/docs`; ask before committing (stage explicit paths only).

**Left honest from the first half (tell the owner, don't fix silently):** families can't change answers on a camp's Your
sign-up (the event page can) — the owner hasn't ruled; nothing reads the camp photo answer yet (no photo surface tags camp
children); the lapse email's "by {day}" is worked out as the day before the job lapsed it (right within six hours of
midnight). **For Session 4:** C10 says the deposit is per session but Session 2 stored `club_events.deposit_cents` per
event (drift); the tax province is the venue's (owed).

---

## Session 4: money — BUILT on dev 2026-12-21, committed `81d291871` (still held; walk §708 owed)

Read first: `docs/agents/accounting/BOARD_READY_STAGE7_CAMPS_S1_REVIEW.md` and `..._S2_REVIEW.md` (the money and receipt rules
and what S2 owes), `docs/agents/legal/BOARD_READY_STAGE7_CAMPS_S3_REVIEW.md` (A1 to A5, list B), the plan's §5 Stage 7 (C10 to
C16 and the Session 3 entry), and the shipped paid-event flow (Board Ready Stage 5 Part 4: `lib/club-event-pay*`, the
"event" online payment flow, Mark received, refunds, receipts) and house league's money (Stage 12). **The plan beats this
prompt; the code beats the plan.**

### What Session 3 left (read these before building)

- **Mig 666** (dev): `club_camp_signups` / `club_camp_children` / `club_camp_child_sessions` (state per child per session;
  `price_cents` and `early_bird` are fixed on the row at sign-up and kept by a move). No payment record exists for a camp yet.
- **The one doors:** `lib/club-camp-signup-server.ts` (family side, emails, the job's two steps) and
  `lib/club-camp-admin-server.ts` (the club's list, record, decide, move, add, send link, session cancel). Every export asks
  `campsOpen()` first (`camps-switch-guard.test.ts` holds the census and the first-lines rule; add every new door to it).
  `lib/club-camp-signup-place.ts` is the family's press only (it writes the photo answer; keep it out of coach reach).
- **The camp form:** file questions and documents are on (`CAMP_FORM_SHAPE`, subject "child"); the family's upload, remove and
  PDF open routes are under `/api/public/events/{org}/{event}/form/…`; the press checks file uses and builds one tick per
  document for each child from the handover cookie.
- **Club screens:** Events › Sign-ups (`CampSignupsScreen.tsx`; the tab shows once the club has a camp, via the club brief's
  `camps` flag), the record window, Add a sign-up, Move; the camp page's Sign-ups half (`CampSignupsHalf.tsx`: band,
  sessions with Sign-ups / Cancel this session, the facts line, the Questions line with Edit). The Fee column shows the price on
  the row ("early bird" marked) and nothing about paying.
- **Needs attention:** `countCampToReview` (children per session in review, camps not over or cancelled).
- **Probe** `.probe/camp-s3-probe.mjs` (46 checks; makes and deletes its own camp; the public form allows 30 tries an hour).

### What to build (C10 to C16; each ask's full words are the first option in the Session 1 drawing's `ASKS`)

1. **Owed on acceptance (C10):** a child accepted owes their session's price (or its early-bird price, fixed at sign-up),
   all of it or the deposit, then the rest by the rest-due day; accepted after that day pays all of it. ⚠ **Drift to settle
   first:** C10 says the deposit is per session, Session 2 stored `club_events.deposit_cents` once per camp. Ask the owner
   (recommend: per session, stored per session) before any migration.
2. **Paying online** as a new "camp" flow on the shared online payment path (card and bank debit as paid events), from Your
   sign-up; the offer email gains nothing about paying unless `/legal` rechecks CASL (S3 (4)). Mark received with an amount
   (a part payment, new for camps only); the "Camps and clinics" books heading.
3. **Tax:** the Taxable rate from the **venue's** province (owed by S2's accounting review; a venue has no province column
   today, so this is a migration and a Venue library field), "Tax included." if camps follow paid events' ruling 29, and the
   tax lock once anything is paid.
4. **Withdraw once paid (C11), refunds, credit notes:** Ask to withdraw on Your sign-up once anything is paid; the club's
   refund by hand or online; the clean-up keeps a paid record's six-year name (C13: the paid record keeps the child's name
   past the 90-day clean-up).
5. **Receipts per child (C15, C16)** and the receipts-only page; what a receipt names follows `/accounting` S1.
6. **The club's list and page show money:** the Fee column gains paid / owed; the band or facts gain what's collected.

### Done when

- On dev a family pays a deposit for one child and all of it for another; the club marks a part payment received; a paid child
  asks to withdraw and is refunded; each child has a receipt; the paid record outlives the clean-up with its name.
- Paid events, house league, sponsorship and tournament payment paths untouched and tested; the camps hold shuts every new door.
- Migrations on dev at the owner's yes (dictionary, snapshots, `MANUAL_PROD_STEPS.json`).
- **`/accounting` and `/legal` before hand-off** (money, receipts, what an email says).
- `npm run verify:changed`, `npm run typecheck`, `npm run check:layout -- --changed`; the probe extended; the walk as a checkable
  Artifact; the board line replaced; Session 5 written here.

### What Session 4 built (2026-12-21; read before Session 5)

- **Database steps 667, 668, 669 on dev** at the owner's yes; 668 and 669 re-run the same day for the `/accounting` findings
  (the card fee's tax on each share and receipt; a credit note number never given twice; the fee tax back by running total;
  Mark refunded refusing a day before the money; a sign-up gone with no money empties its pay page's email). Production order
  before a promote carrying this code: 660, 663, 666, then 667, 668, 669.
- **Owner rulings 2026-12-21:** deposit per session; a taxable camp's prices include the tax; a venue's optional Province sets
  the rate, else the club's own billing province.
- **Family:** Your sign-up's To pay now (What's due now, or Everything), card and bank debit as the "camp" online flow, the card
  fee, the HST inside, the refund policy above the buttons and the club's name and address below; a club paid directly shows its
  How to pay. Per child: the money, a "Receipt for camp fees" (versions; credit notes under it when taxable), Ask to withdraw once
  paid (the club answers), the receipts-only page and Email me my link. The offer email names the price and deposit.
- **Club:** a Fee column and the Mark received / Answer the request / Refund row doors on Sign-ups, Collected on the camp page,
  a Money part in the sign-up window, Mark received with an amount and Undo, the refund window (everything, another amount,
  nothing back; online back the way it came, direct money sent and marked refunded), Say no with a note, the cancel's refunds,
  the books heading "Camps and clinics" (Camp and clinic fees, its own Payment processing), Needs attention lines for asks and
  failed refunds.
- **Machine-proven:** `.probe/camp-s4-probe.mjs` 49 of 49; walk data `.probe/camp-s4-walk.mjs` (`--clean` removes it and puts
  Dev Club Org's card fee back on the club). Reviews: `docs/agents/legal/BOARD_READY_STAGE7_CAMPS_S4_REVIEW.md`,
  `docs/agents/accounting/BOARD_READY_STAGE7_CAMPS_S4_REVIEW.md`.
- **Owed before the flip (Session 6's policy version), from /legal S4:** the Privacy Policy, Data Terms and Payments Terms name
  camps (the child's name kept six years on a paid record, the payer's name and email kept, the club's typed "Say no" note, the
  receipts link reaching Stripe's page), and "camp or clinic fee (a deposit, then the balance)" in the Payments Terms so connected
  clubs agree again. SHOULD: the clean-up stops while the hold is shut (S3 A5; it now also carries the six-year name clearing);
  the health question's help says who reads it (S1 MUST 2).
- **Ruled 2026-12-21 at Session 4's hand-off** (owner: "agree with your recommendations"): (1) camps are named in the Payments
  Terms in Session 6's one policy version, so connected clubs agree again; (2) C21 goes into Session 5 (below).
- **Ruled 2026-12-21, the second three** (owner: "agree", to the recommendations shown): (3) the payer's email stays on the paid
  record for the life of the club, as paid events do, and Session 6's policy version says so; (4) the public camp page shows the
  club's mailing address and the card-fee line (Session 5, item 8); (5) a Taxable camp held in Québec, BC, Manitoba or
  Saskatchewan is allowed, with a warning in the camp window that only the 5% GST is collected and provincial sales tax is the
  club's to handle (Session 5, item 8); never a refusal.
- **Not built, assigned to no session until now: C21** (a Needs attention line 7 days before the rest is due, with Send a
  reminder: one email to those still owing with the Your sign-up link). Carried into Session 5 below (owner 2026-12-21).

### Session 4 close: /simplify, /review, commit (owner 2026-12-21)

Run in a fresh chat: *"Read and follow `docs/projects/active/BOARD_READY_STAGE7_CAMPS_BUILD_PROMPT.md`, Session 4 close."*
The owner's yes to commit Session 4 is given (2026-12-21), on the conditions below.

1. **Find Session 4's files first, by content, never by `git add -A`.** Many sessions share this working folder. Session 4 owns:
   migrations 667, 668, 669 and its `MANUAL_PROD_STEPS.json` entries for them; `lib/club-camp-*.ts` (new: `-mail`, `-money`,
   `-money-words`, `-money-server`, `-money-view-server`, `-money-club-server`, `-refund-server`, `-receipt-server`,
   `-terms-server`; changed: `-admin-server`, `-link`, `-signup`, `-signup-server`, `-signup-place`), `lib/club-event-camp*.ts`,
   the camp arms in `lib/online-payment-landing.ts`, `lib/money-notice-people.ts`, `lib/needs-attention.ts`, `lib/email-kinds.ts`,
   the venue Province (`lib/venue-library*.ts`, the venues routes, `VenueLibraryWindows.tsx`); routes under
   `app/api/admin/events/[eventId]/camp-signups/` (new `signups/[signupId]/money` and `/receipt`) and the public sign-up,
   your-sign-up, receipt and email-my-link routes; `components/admin/kit/club/events/{CampMoneyWindows,CampMoneyBlock,
   CampRecordWindow,CampSignupsScreen,CampSignupsHalf,CampBlock,EventPage}.tsx`, `campApi.ts`, `CampSignups.module.css`;
   `components/public/{CampMoneyParts,YourCampSignup,CampReceiptsPageView,ClubCampSignupForm,ClubEventPageView}.tsx` and their
   css; the two pages under `app/[orgSlug]/events/[eventSlug]/`; `tests/unit/camp-money.test.ts` (new) and the pins it changed in
   other tests (camps-switch-guard, camp-signup, team-move-coverage, board-ready-stage5-*, club-event-receipt,
   online-payments-*, notification-facts, online-refund-pinning, paid-events-switch-guard, public-page-layout-guard,
   leave-for-stripe-guard); the data dictionary's camp tables and the dev snapshots; the two S4 reviews and their index lines;
   this prompt, `BOARD_READY_PLAN.md`, `BOARD_READY_PROMPTS_INDEX.md`, `BOARD_READY_STAGE7_CAMPS_S4_WALK.html`. Read
   `git diff` of every other modified file before touching it: a file whose changes are not about camps (or the online
   payments lists' camp flow) is another session's. Leave `.probe-camp-band.py`, `lib/bar-loading-words.ts`, `lib/tap-answer.ts`,
   `lib/unsaved-forms.ts`, `components/coaches/useBackStep.ts`, `components/shared/*`, `app/[orgSlug]/admin/rep-teams/page.tsx`
   and `docs/projects/active/ONE_APP_*.md` alone.
2. **`/simplify`** on those files (reuse, duplication with the paid-event money code, altitude), then **`/review`** on the result.
   Fix what they find; a finding that changes money behaviour or a ruling goes to the owner instead. A fix inside migrations 668
   or 669 may be re-run on dev (the owner's yes for faults found in testing covers it); a NEW migration needs a new yes.
3. Re-run after the fixes: `bash` the camp tests (camp-money, camp-signup, camps-switch-guard, camp-hardening), the full unit run in
   parallel shards, `npm run typecheck`, `npm run check:spelling`, lint on the changed files, and the probe
   (`node --env-file=.env.local --import ./.probe/p3b-register.mjs .probe/camp-s4-probe.mjs`, 49 of 49). If a fix changed what
   the walk says, update `BOARD_READY_STAGE7_CAMPS_S4_WALK.html` and republish the SAME artifact
   (https://claude.ai/artifact/PvunVVBj87ageEuaDhw7N8), never a twin.
4. **Commit on `dev`** (check the branch first), explicit pathspecs only. Two shared files take PART of their changes:
   `OWNER_QA_LEDGER.md` (only the §708 section) and `OWNER_BRIEF_PROJECTS.json` (only the `board-ready` line); stage those
   hunks alone and read the staged blob back. No Co-Authored-By line. One message saying what a club and a family can now do.
   Then `git show --stat HEAD` and confirm only Session 4's files landed. Push only if no release freeze is on (ask the release
   session if unsure). Record the commit hash in §708, the plan's Session 4 entry, this prompt's header and the board line.

### Session 4 close: what /simplify and /review did (2026-12-21)

- **/simplify:** the daily refund sweep finds cancelled camps and sessions first (it read every camp record there was); the refusal code,
  the "back to the card" words and the method list come from the paid-event code; one cents sum; independent reads run together (the
  family's money, the terms, the receipt PDF, the unmatched-refund notice's five reads); one read of what a sign-up owes per offer batch.
  Not done, for the next record flow: one "event or camp" predicate (8 parity pins name the flows' text on purpose), a landing dispatch
  table, one claim-then-send helper.
- **/review fixed:** a cancelled session or camp owes nothing in `club_camp_money` (the list, the family's "Still to pay" and the paid
  email said owed; 668 function re-run on dev); a session with no deposit stores none (668 trigger); answering a request the family took
  back refunds nothing (669 `club_camp_refund_open` raises ES092; re-run on dev); Stripe is asked for a camp refund only after the part is
  read again; Mark refunded needs a method; a debit started or returned reads its flow BEFORE its step (a failed read could lose a house
  league or tournament family's one email: a live path); the club's money windows read again after a 409; a camp's receipt asks the
  camps hold first. Pinned in `camp-money.test.ts`.
- **⚠ For the release (not the hold's to cover):** shared reads (payments list, payouts, the ledger's open-payment door, Needs attention,
  the Events venue list, adding a venue) now name the camp tables and `org_venues.province`, so **667, 668, 669 must be on production
  before this code, camps held or not**. 668 re-creates five shared online-payment functions from their dev bodies: compare
  `pg_get_functiondef` on production first. Count production's priced camp sign-ups made before 668 (none expected: camps held).
- **Owner calls /review raised: RULED 2026-12-21** (owner: "agree", to the recommendation on each):
  1. **Hold part of the clean-up while money is owed back** (a hand refund still to send, a refund in progress, an open withdraw
     request): health answers and files still go on schedule; the names, contact and the refund stay until it is settled. Session 5,
     item 9; the wording through `/legal`.
  2. **Who can refund: no change** (as paid events: whoever opens Events). If a club ever asks, one club setting covering events and
     camps together.
  3. **The receipts link becomes cancellable:** "Email me my link" sends a new one and the old one stops working. It keeps its 30
     days and the child's full name. Session 5, item 10.
  4. **DONE 2026-12-21 (migration 668, re-applied on dev):** an unpaid camp page's email goes 90 days after the page was opened, by
     606's clean-up (`club_event_unpaid_email_sweep`, now `flow in ('event', 'camp')`), which runs whether camps are switched on or not.
  5. **DONE 2026-12-21 (668):** a credit note number is unique per club (`club_camp_refunds_note_uniq`, `org_id, note_number`).
     Paid events already had this rule (`club_event_credit_notes`, `unique (org_id, number)`, mig 584), so /review's "as paid
     events, no rule" was wrong on that half. Numbering is unchanged.
  6. **DONE 2026-12-21 (668):** money history is never deleted with its parent: a payment's and a refund's record, and a refund
     part's refund, payment and online payment, are NO ACTION, not cascade. Proven on dev in a rolled-back transaction: deleting a
     payment or a record with refund history is refused; deleting a whole club still goes (every table also cascades from the club).

### Still open from Session 3 (tell the owner; don't fix silently)

- Families can't change answers on a camp's Your sign-up (the event page can); the owner hasn't ruled.
- Nothing reads the camp photo answer (no photo surface tags camp children): honour it or stop asking (/legal A2, an owner call).
- /legal A1 (a staff door to open a family's uploaded file: one-hour link, audit line, health readers' gate), A3 (the record
  shows no document ticks), A5 (the clean-up and offer lapse stop while camps are held): before camps open, so Session 5 or 6
  unless the owner moves them. (A4, who reads a health answer, is said on the form since /simplify, 2026-12-19.)
- From /review (2026-12-19), owner calls:
  - Sign-ups close when the first session starts, so a camp of several weeks takes none for later weeks once week 1 is under way.
  - Once a session starts, a child still waiting for review can't be approved or declined, yet still counts on Needs attention.
  - Move to another session and Put on the waitlist email nobody; moving an offered child makes them accepted without Keep.
  - One press can put up to 20 made-up children across a camp; each holds a spot until declined.
- Rules /review set (change on the owner's word): taking a child off their last session deletes their answers; Withdraw
  leaves a session already under way, with the answers; an offer on a cancelled session waits and gets a new last day when put back.
- Owner calls from /legal S3: the guardian phone to every Events opener or only to health readers; whether reading health
  answers is logged.

---

## Session 5: the instructor and helpers (still held; its own release)

**Before you start:** People must stop filing a teen under their parent's email (`/legal`, "Junior helpers"; see "Before
Session 5" below). **It has landed on dev** (ledger §713, walk passed 37 of 37, 2026-12-21; database step 670 is on dev, not yet
on production). Confirm it in the code, not just here; if it is somehow missing, stop and tell the owner: helpers are not built on top of it.

Read first: the plan's §5 Stage 7 ruling 15 and C12a to C12d, C19, C20, C23, C24 in the Session 1 drawing's `ASKS` (each ruled
A, full words there); `docs/agents/legal/BOARD_READY_STAGE7_CAMPS_S1_REVIEW.md` (the instructor sections and the policy version
that must be in force before the first instructor signs in) and `..._S3_REVIEW.md` (A1, A3, A5). Code: People (`club_helpers`,
mig 626, and its roles), the house-league coach invite (no club membership), rep-team attendance (the only attendance today), the
event health-answer gate, Session 3's `lib/club-camp-signup*.ts` and the fail-closed export audit. **The plan beats this
prompt; the code beats the plan.**

### What to build

1. **Who (C12a):** an instructor is a club person, 18 or older, given sessions, chosen from People. A **Helper** of any age is a
   name on a session: no invite, no sign-in, no children's information.
2. **The sign-in (C12b, C23):** invite and sign-in to a phone view, and C23's answer for a lost or shared phone.
3. **The phone roster:** only their sessions; each child's name and age, a yes-or-no health note, a Here tick for each day, the
   guardian's phone behind one tap. No money, email, address, other sessions, download or print.
4. **Health answers (C12c, C19, C20, C24):** a question marked "An instructor may see this answer" (off by default; C20: any
   question may carry it) shows from the day before to the day after the session; each opening is recorded and nothing opens if
   the record fails; the club's own openings of one sign-up's health answers are recorded the same way (C12c, which answers
   /legal S3's "is reading health answers logged"); C24 says where that record lives and for how long; C19 what an instructor
   sees for a health answer they can't open.
5. **Screening documents (C12d):** instructors' and helpers' documents as their own group, with the warning.
6. **C21, carried from Session 4 unless the owner moves it:** the Needs attention line 7 days before the rest is due ("5 families
   still owe the rest") with Send a reminder, one email to those still owing with the Your sign-up link only.
7. **Before camps open, here or in Session 6:** /legal S3 A1 (a staff door to a family's uploaded file: one-hour link, audit line,
   the health readers' gate), A3 (the sign-up window shows the document ticks), A5 (the clean-up, the offer lapse and the six-year
   name clearing keep running while the hold is shut).
8. **Two small ones the owner ruled 2026-12-21:** the public camp page shows the club's mailing address and the card-fee line
   (as Your sign-up's pay box does); a Taxable camp whose venue (or, with none, the club) is in Québec, BC, Manitoba or
   Saskatchewan shows a warning in the camp window that only the 5% GST is collected and provincial sales tax is the club's to
   handle. Words through `/accounting` and `/marketing`.
9. **The clean-up waits while money is owed back** (owner ruling 2026-12-21, Session 4 review call 1): while a sign-up has a hand
   refund still to send, a refund in progress or an open withdraw request, the 90-day clean-up (`club_camp_signup_leaves_record`
   and `club_camp_sweep`) keeps the names, contact and the refund's door until it is settled, so the club can still press Mark
   refunded; health answers and files still go on schedule. A new migration (the owner's yes); the wording, and the Privacy
   sentence that says how long, through `/legal`.
10. **The receipts link can be cancelled** (owner ruling 2026-12-21, call 3): "Email me my link" sends a new link and the old one
   stops working (`club_camp_records.link_version` already counts versions). It keeps its 30 days and the child's full name.

Every new door asks `campsOpen()` first and joins the census in `tests/unit/camps-switch-guard.test.ts`.

### Ruled at Session 5's start (owner 2026-12-21, every one as recommended)

1. **Two halves, each with its own walk.** First half: items 1 to 5 (instructors, helpers, the invite, the phone roster, Here, the
   health window and the club's recorded openings, the question switch, C19, the documents groups and warning) and the policy
   draft. Second half: items 6 to 10 and S3 A3 and A5.
2. **C23 changed: Remove ends camp access only, it does not sign the person out everywhere.** An instructor keeps their own account
   and club; every instructor screen checks access when it opens, so Remove shuts the camp view at once on every phone.
3. **The invite email is written in this session** on the house-league coach invite's shipped email, its words checked by `/legal`
   and `/marketing` and shown to the owner in the walk (the S1 review's "draw it first" is met that way; no drawing).
4. **One new database step on dev** for the session (both halves' needs), at the owner's yes.

Found at the start (code): S3 A1's staff door to a family's file is already built (`openCampFile`: one-hour link, the audit line
first, a health file only for health readers); the one gap against A1's letter is that a non-health file opens to anyone who opens
Events, for `/legal` to confirm at hand-off. `club_camp_records.link_version` exists and nothing reads it (item 10).

### The first half, built on dev 2026-12-22 (walk §717, 41 steps)

Items 1 to 5 as listed: database step 671 (dev, owner yes); the camp page's "Instructors and helpers" and its window; the invite
(`lib/email.ts` `campInstructorInviteHtml`, kind `camp_instructor_invite`) and the accept page `/auth/accept-camp-instructor`; the
phone page `/{org}/instructor` (warm kit, no membership; `lib/club-camp-instructor-server.ts`); the question switch; the recorded
openings (instructor and club, the club's on opening the sign-up window, one line per person per half hour); People's two camp
document groups. Words in `lib/club-camp-staff-words.ts`. Reviews: /legal (`docs/agents/legal/BOARD_READY_STAGE7_CAMPS_S5_REVIEW.md`,
draft `docs/agents/legal/drafts/CAMPS_S5_INSTRUCTORS_POLICY_VERSION_DRAFT.md`: M1 and M2 built, every word change in), /marketing
(words in), /ux at 390 (the must-fix and the should-fixes in). **A finding beyond the ask:** no camp audit line reached the
club's Audit log (written, never on `AUDIT_LOG_ACTIONS`); Session 5's four are listed now (`CAMP_STAFF_AUDIT_ACTIONS`).

**Changed 2026-12-31 (owner):** an instructor with more than one session picks it from one **Session** dropdown (the session, with its camp
and dates under it), not a row of pills: a pill's words changed with the camp picked, so the row moved on every tap. One session shows no control.

**The second half carries** items 6 to 10, S3 A3 and A5, and these from the first half:
- Sessions 3 and 4's camp audit lines onto the club's log (`camp_signup_*`, `camp_session_*`, `camp_payment_*`, `camp_withdraw_*`,
  `camp_refund*`, written in `lib/club-camp-admin-server.ts`, `-money-server.ts`, `-refund-server.ts`): each with a sentence and a
  "To", the same pattern and test as Session 5's (`tests/unit/camp-staff.test.ts`, last describe).
- /legal's owner questions, as answered in §717: O-5-1 (RULED 2026-12-22: the lock came out; a confirm when answers exist; a camp question marked health starts with the switch on; built on dev the same day), O-5-2 (camp files to every
  Events opener, kept as built), O-5-3 (one policy version the day camps open, recommended: then Session 6 carries the draft).
- Amend migration 671 and re-run it (ruling 4); the dictionary, snapshots and `MANUAL_PROD_STEPS.json` with it.
- Left from /ux, deliberately: the accept page keeps the consumer shell's bottom bar (shared shell); the phone keeps nothing on
  the device, so with no signal at opening it says so and offers Try again.

**Carried from the first half's /review (2026-12-23; the Here-tick retry, the accepted-link reopen, the waiting-invite card and the 672 steps entry are fixed in the tree, the rest is the second half's):**
- **Owner question: RULED 2026-12-23, as recommended:** adding an instructor, giving one more sessions or sending their invite again needs someone who may read event health answers (`readsEventHealth`); anyone who opens Events still adds a Helper and still Removes anyone; the others see the Instructor choice greyed with a line saying who can. (Was: the camp-staff routes asked only Events, and an instructor then reads the health answers marked for instructors, which the Data Terms §12 wall limits to people who open Registrations.)
- **Migration 671 amend: owner YES 2026-12-23** (amend and re-run on dev, carrying the camp-delete fix below AND item 9's clean-up wait, which proved to be SQL in `club_camp_sweep`, not code): `club_camp_health_openings.session_id` is ON DELETE SET NULL but the CHECK `club_camp_health_openings_instructor` needs it not null for an instructor opening, so deleting a camp that holds an instructor opening can fail. Drop the session clause from the CHECK (or cascade). Prove it on dev by deleting a free camp that has one.
- `instructor_sees` is selected for EVERY form (`QUESTION_COLS` in `lib/club-form-server.ts`, and written by `copyForm`): house league and sponsorship forms break on a production database without 671. Safe only because 671 and 672 are `pending` in `MANUAL_PROD_STEPS.json` and the promote blocks on pending; say so at the hand-off, and consider selecting the column only for a camp form.
- Small ones, judge each: an accepted instructor ticked Under 18 in People later keeps access (read `under_18` at the door); the tap on a guardian's phone is client-reported and `logGuardianPhone` never checks the child belongs to the session (and `here`/`phone` have no rate limit); changing an instructor's sessions writes no Audit log line; a tick queued offline is dropped without a word on a 404 or 409; the Here tick has no ordering token on the server (a slow old send can land after a newer un-tick); turning health off and on again re-enables "An instructor may see this answer" over a deliberate off; a waiting-tick bar shows only on the session being looked at; an accepted instructor whose account was closed stays "accepted" forever; a People join leaves `helper_id` on the retired row.
- The public coach sign-up route accepts `termsDoor: 'camp_instructor_invite'` while camps are off; the two-step "other places" test treats the instructor card as a place; the metric `multi_hat` counts it as a hat.
- Help: the camp sign-ups article still says "There is nothing to pay online yet" (Session 4 added camp money); there is no help section for camp money, refunds or receipts yet. The new section "Camp instructors and helpers" (`club-events-camp-staff`, held with camps) is written.
- The window's day boundary uses the product-wide Eastern default, not each club's zone (the repo's documented one-zone convention; per-club zone is its own piece of work).

### The second half, built on dev 2026-12-23 (walk §723; NOT committed, the owner's yes is needed)

Built in the order the owner set:
- **The instructor rule (ruled above):** `readsHealth` on the staff actor (`lib/club-camp-staff-server.ts`): add an instructor, give
  one more sessions, send the invite again; the window greys Instructor with the line and locks unticked sessions.
- **Migration 671 amend (owner yes, re-run on dev):** the health-openings CHECK, `club_camp_owes_back`,
  `club_camp_signup_clear_answers` and `club_camp_sweep` rebuilt from 668 (a sign-up owed money back stays, its answers cleared on
  schedule). Proved on dev with rolled-back runs (camp delete with an opening; the sweep keeps one, clears its answers).
- **Item 6, C21:** `lib/club-camp-reminder-server.ts` and its route: the camp page's "N families still owe the rest" and Send a
  reminder (7 days before the rest-due day until the first day; one a day, a send that reached nobody doesn't count; a family
  waiting on a request to withdraw is left out), the This morning card "Camp fees" and the Today row; email kind
  `club_camp_rest_reminder`; Audit log `camp_rest_reminder_sent` (a count).
- **Item 7:** the public camp page says Canadian dollars, who sells it (club and mailing address) and the processing-fee line when
  families pay the card fee (`readCampBox`'s `money`).
- **Item 8:** the QC/SK vs BC/MB warning on a Taxable camp (`ownSalesTaxOf` in `lib/gst-hst-rates.ts`, /accounting's words).
- **Item 9:** in the SQL above. **Item 10:** the receipts link carries the record's `link_version` in its signature (not in the
  token, so every link sent before still reads); Email me my link moves it on, and puts it back when the email didn't go.
- **S3 A3:** the sign-up window shows each child's document ticks (`readSubjectDocuments`, shared with house league).
- **S3 A5:** the clean-up runs whether camps are switched on or not. ⚠ **The offer lapse does NOT** (changed by /review 2026-12-23):
  while held its offer emails are held too, so a lapse would offer the next child a spot they never hear about, down the list.
- **The older camp lines on the Audit log:** Sessions 3 and 4's actions, each with a sentence and a "To" (`CAMP_SIGNUP_AUDIT_ACTIONS`).
- **Help (held):** the stale "nothing to pay online" line fixed; new "Camp money, refunds and receipts"; the instructor rule in
  "Camp instructors and helpers"; document ticks in the sign-up window.
- First-half small ones fixed: an Under 18 tick ends instructor access (the door, and Today's places card); `logGuardianPhone`
  checks the child is accepted in the session; the coach sign-up route refuses the instructor door while held; changing an
  instructor's sessions writes an Audit log line.

Reviews: /legal (`docs/agents/legal/BOARD_READY_STAGE7_CAMPS_S5B_REVIEW.md`; no code MUST; words in; the draft is v0.2),
/accounting (`docs/agents/accounting/BOARD_READY_STAGE7_CAMPS_S5B_REVIEW.md`), /marketing (words in), /simplify (one read of
due-soon camps, not the club's whole list; one form read in the sign-up window; no card read for a free camp; one tax table),
/review high-risk (six fixed, none Critical or High), /docs. Tests, typecheck, lint, spelling clean; `check:layout` on the six camp
screens: no new finding.

**Owner questions, RULED 2026-12-23 as recommended (the owner: "go with your recommendations on the 5 open questions"):**
1. **/legal O-1: a nudge, not a time limit.** This morning shows an item for a camp whose last day has passed with a refund still
   to send or a request to withdraw still unanswered. No outer limit on keeping the sign-up. To build (app code).
2. **/legal O-2: yes, clear the phone.** A kept sign-up's guardian phone is cleared with its answers on the usual day (a refund goes
   back by card, or by hand to the email on the record). To build: a NEW migration, applied on dev at the owner's yes.
3. **/accounting Q1: keep** the province-specific warning as built (Québec and Saskatchewan usually also owe their own tax; BC and
   Manitoba usually not). Nothing to build.
4. **/accounting Q2: keep collecting QST and SK PST out of scope.** The product collects GST/HST only. Nothing to build.
5. **The reminder's one-a-day lock: build it.** No recommendation was on record at the hand-off; the session recommended this on
   2026-12-23 and the owner's "go with your recommendations" covers it. Two presses in the same moment must send once. It rides the
   same new migration as item 2, so production gains one step, not two.

**Judged and left (say so, don't fix silently):** a reminder that reaches only some families still uses the day; the due-soon read
has no lower bound (the camp's `ends_on` isn't kept when sessions change, so it can't be one); a made-up receipts link costs one
read before it is refused; a kept sign-up whose children were all taken off keeps its Here ticks until it goes; document ticks show
to every Events opener (house league's precedent); the health-openings table comment in 671 is stale (needs a re-run); an Under 18
person can still accept a pending invite (then refused at the door); `instructor_sees` on every form (safe only while 671 and 672
are pending; the promote blocks on pending); the window's day boundary is the Eastern default.

### Done when

- On dev an instructor signs in on a phone, sees only their sessions, ticks Here, opens a marked health answer inside its window
  (recorded) and is refused outside it; a helper shows by name; the club's own opening is recorded; nothing an instructor sees
  carries money, an email or an address.
- Migrations on dev at the owner's yes (dictionary, snapshots, `MANUAL_PROD_STEPS.json`); its own policy version drafted with
  `/legal` (in force before the first instructor signs in); `/legal` and `/ux` at 390 before hand-off.
- `npm run verify:changed`, `npm run typecheck`, `npm run check:layout -- --only=` its screens (`--changed` sweeps the whole
  product when the tree holds another session's shared file); the probe; the walk as a checkable Artifact; the board line
  replaced; Session 6 written here.

## The seven open camp questions, all ruled (owner 2026-12-25, "all seven as recommended")

Checked against the code on 2026-12-25 (a code read, not clicked through). These replace the open items under "Still open from
Session 3". **All seven are built and walked: 3, 4 and 5, then 1, 2 and 6 (Camps answers, Session 2; walk §747 passed 39 of 39, 2026-12-31).** All are wanted before camps open, and before the policy version
is drafted. Build order: 3, 4, 5, then 1, 2, 6.

1. **Families edit answers and the guardian phone** on Your sign-up, until the camp ends (not "while sign-ups are open").
2. **The photo answer is honoured:** shown on the sign-up window, a "No photos" mark on the instructor's list, and a club control
   to record a change. Check the photo guard test before the instructor view reads it.
3. **Sign-ups stay open until the last session starts**, or the club's "Sign up by" date if earlier. Started sessions still close
   themselves. Needs a migration (the database closing rule follows the first session today).
4. **Approve and Decline stay on a started session** until the camp ends, and every waiting count includes those children.
5. **Move and Put on the waitlist email the family**, naming the session and the price, with "Email the family" ticked by default.
   Correct the Move window's sentence: the child is charged the new session's price, not the price of their sign-up day.
6. **The cap goes from 20 children per press to 8**, and the club gets "Decline the whole sign-up" (one email or none). No
   captcha or email confirmation until abuse happens.
7. **The guardian phone stays open to everyone who opens Events.** No build; Privacy and Data Terms name it.

**For the policy version:** 1, 2, 5 (two new emails) and 7 each need words.

**Built since:** 3, 4 and 5 (Camps answers, Session 1, below).

## The four calls of walk §735, all ruled (owner 2026-12-30, all as recommended)

**Built on dev 2026-12-30** on the owner's go the same day ("yes to the refund rule, and start building the four calls"); migration 683,
applied to dev 2026-12-30; committed `3a35b30ed`; walk §738 passed 39 of 39, 2026-12-30. `/accounting` and `/legal` ran 2026-12-30, both pass (their Stage 7 files, last section).

1. **A free-only sign-up moved to a session with a price can pay.** Today the family can't pay online and the club can't mark the
   money received; an offer on a full priced session runs out unpaid. Fix both, with a database change. Until then the email says
   the club will tell them how to pay; that line goes when this is built.
2. **Take off for an unpaid child in a started session.** A child approved after the start who never comes can be taken off, so the
   fee is no longer owed.
3. **The email always goes when a move means the family will owe more.** The club can't clear "Email the family" in that case.
4. **A full refund is promised in one case:** the club moves a paid child to a dearer session the family didn't ask for, and the
   family wants out. The email says so, and what the club can give back must match the promise.

**5 · The refund rule (owner yes 2026-12-30):** money given back as the *difference* after a move to a cheaper session is owed again if
the child moves back up. A goodwill refund, in the same session, stays given. The part of a refund over the price at that moment is the
difference; it counts from when the refund starts.

**Four choices made in the build, all ruled as built (owner 2026-12-30, walk §738):**
- **"The family asked for this move"**, a tick in the Move window for a child with money, off to start. Ticked, no refund is promised.
- **The card fee goes back too**, as when the club cancels. The club carries it.
- **The promise ends** when the family pays more for that child, when the session starts, or when a later move was asked for or leaves
  nothing owed. A request to withdraw made before it ends still holds it, even if they pay after asking. Money the club received itself on
  or before the day of the move does not end it (owner yes 2026-12-30), and a move the family asked for that ends it is always emailed,
  saying so (owner yes 2026-12-30).
- **A refund of the difference counts from the moment it starts**, not when it arrives.

**As built:** Take off is in the ⋯ menu of an accepted, unpaid child in a started session, and stays after the camp ends while the fee is
owed; the child reads "Taken off", not "Declined". A sign-up moved to its first priced session freezes that day's seller, tax and refund
policy; a club missing one has the move refused in words.

**Still open (small, older):** for a child whose money was given back, the waitlist and waiting-for-review lines (window and email) quote
the full price, though less would be owed.

---

## Camps answers, Session 1: a family's spot and money (written 2026-12-25; starts on the owner's word)

Builds answers **3, 4 and 5** above. Answers 1, 2 and 6 are Session 2: do not build them here.

**Built on dev 2026-12-25** (migration 679 on dev; walk §735 passed 42 of 42, 2026-12-30). Its four owner calls are ruled and
built, above; they are not part of this session's build.

**Read first:** the rulings above; CLAUDE.md, AGENTS.md and AGENCY_RULES.md; walk §727 in the ledger. Line numbers below were read
on 2026-12-25 and other sessions are changing this branch: **the code beats this prompt.** Camps stay switched off on production.
Work on `dev`. Give the plain-language UX summary before any code.

### 3 · Sign-ups stay open until the last session starts
- Today the camp copies its start from its **first** session (`club_event_sessions_follow`, mig 660), and the event closing rule
  caps sign-ups there (mig 569 ~269-272; mig 666 ~527; `lib/club-camp-signup-server.ts` ~122).
- Wanted: close at the **last session still on** (not cancelled) or the club's "Sign up by" date, whichever is earlier. A started
  session still closes itself (mig 666 ~563). "Join the waitlist again" (mig 666 ~837) follows the same rule.
- Before changing it, list everything else that reads the camp's copied start (early-bird, the clean-up, finished-camp counts,
  family words such as "Sign up by {first day}", refund and withdraw rules). Only the sign-up closing moves.

### 4 · A child still waiting on a started session
- Today the screen removes every button once a session starts (`campDecisionActs`, `lib/club-camp-signup.ts` ~302; `live`
  excludes `started`). The database's approve and decline only check the child is in review.
- Wanted: **Approve** and **Decline** stay until the camp ends. Nothing else comes back (no Move, no waitlist).
- Every waiting count includes these children. Today Needs attention does (`lib/club-camp-signup-server.ts` ~545) and the sidebar,
  brief and list counts don't (~85-97; `lib/club-camp-signup.ts` ~238-240). Find every count, not only these.
- Check what a late approval charges and by when it is due.

### 5 · Move and Put on the waitlist email the family
- Today neither emails (`campClubMove`, `campClubDecide` in `lib/club-camp-admin-server.ts`; only approve and decline send).
- Wanted: both email the family, naming the session, the child's new state (accepted, waiting for review or waitlisted) and what
  they now owe or are owed. "Email the family" is in the window, **ticked by default**.
- A move can accept a waitlisted child (auto-accept camp) or waitlist an accepted one: the email says which.
- **Fix the Move window's sentence** ("Their price stays as it was on their sign-up day"). The child is charged the **new** session's
  price; only early-bird eligibility carries over (`club_camp_move_child`, mig 668 ~1125-1180). Money rules don't change here.
- The Move and waitlist windows were never drawn (marked "(not drawn)"): follow the shipped window pattern, run `/design` on any
  new layout. Words go in the camp words file, one spelling rule, times through `formatTime()`.

### Database
Likely one new migration (679 if still free). **Ask the owner before applying it to dev.** Add its entry to
`MANUAL_PROD_STEPS.json` (production order: after 678), the data dictionary and the snapshots as the rules require.

### Before handing over
- Focused tests for each rule, including: a multi-week camp after week 1; a cancelled last session; a "Sign up by" date earlier
  and later; approve after start and after the camp ends; a move to a dearer, a cheaper and a full session.
- `npm run verify:changed`, typecheck, `check:layout -- --changed`; then `/simplify`, `/review`, `/legal` (two new family emails)
  and `/accounting` (what a family is told they owe). Camp help stays held; update its words for these three changes.
- A walk: 20 to 50 boxes, one action per step, Copy-summary button and a "Settled elsewhere" answer on each owner call. Update the
  camps walk artifact (https://claude.ai/artifact/GRaPZTKFyMcu5sjJRz3tMW), don't create a second one, and open it.
- A ledger entry and the board line. **Commit only on the owner's yes**, your own files and lines only.

---

## Camps answers, Session 2: a family's own answers, the photo answer, and a sign-up nobody wants (written 2026-12-30; starts on the owner's word)

**Built on dev 2026-12-31**, committed `96338d5ef`, migration 684 applied to dev the same day (owner yes); walk §747 passed 39 of 39, 2026-12-31. What was found and fixed, and
the exact policy sentences Session 6 needs (`docs/agents/legal/BOARD_READY_STAGE7_CAMPS_ANSWERS_S2_REVIEW.md`), are there.

**Four choices made in the build, all ruled as built (owner 2026-12-31, walk §747):**
- **"Decline 3" stays lime**, as Decline is for one child here and in house league. A change to pale red would change every Decline together.
- **The club sees that an answer or phone changed and when**, not what it said before.
- **After the camp ends, a family sees how many questions it answered**, not the answers, as in house league.
- **Where the club offers spots by hand, a whole decline leaves the freed spots** for the club to offer.

Builds answers **1, 2 and 6** above, in that order. They are the last camp answers before the policy version is drafted (Session 6).

Run it in a fresh `/clear` chat: *"Read and follow `docs/projects/active/BOARD_READY_STAGE7_CAMPS_BUILD_PROMPT.md`, Camps answers,
Session 2."*

**Read first:** the seven rulings and the four calls above; CLAUDE.md, AGENTS.md and AGENCY_RULES.md; `/legal` S3 review A2 and
`CLUB_WEBSITE_E9_PHOTO_QUESTION_REVIEW.md` ("What changes for Board Ready's camp form"). Line numbers were read on 2026-12-30 and
other sessions are changing this branch: **the code beats this prompt.** Camps stay switched off on production. Work on `dev`. Give
the plain-language UX summary before any code.

### Five questions, all ruled (owner 2026-12-30, all as recommended)

1. **Who may see a camp child's photo answer?** The published Data Terms (§12) and Privacy (2026-12-21) say only owners, admins and the
   people who manage news and photos. Ruling 2 needs more people. **Ruled:** everyone who opens Events sees it on the sign-up
   window, and the instructor sees the mark on the camp's days; the camps policy version says so before camps open.
2. **Does a blank answer get the "No photos" mark?** The family is told "A blank answer counts as No." **Ruled:** yes. The mark
   shows unless the answer is Yes, and the window says which: Yes, No or No answer. A child the club added by hand has no answer, so
   they carry the mark until one is recorded.
3. **Who at the club may record a change?** For rep teams only owners and admins may, so whoever picks photos can't unlock them.
   **Ruled:** anyone who opens Events records a No; only an owner or admin records a Yes.
4. **Decline the whole sign-up when one child has paid?** Money held leaves only by Refund. **Ruled:** decline every child who can be,
   and name in the window who stays and why, before the press.
5. **How does the club hear that a family changed an answer?** **Ruled:** no email. The sign-up window says "Changed {date}" on
   the answer, and the instructor sees it on a changed health answer.

### 1 · Families edit their answers and the guardian phone

- **Today:** a camp family can change sessions and money only. The page is sent no answers (`lib/club-camp-signup-server.ts` ~372). A
  banquet family has "Change your answers" (`components/public/YourEventSignup.tsx` ~165; PATCH on the your-sign-up route, which opens
  event links only, so a camp link gets 410).
- **Wanted:** "Change your answers" on the camp's Your sign-up: the club's questions, per child and once per sign-up, files included, and
  the guardian phone (still required, never emptied). Not the name, the year of birth, the guardian line or the document ticks.
- **When it closes:** at the end of the camp's last day, by the same test as the club's Approve and Decline (`eventDayPassed`), so both
  stop together. **Not** `signupClosesAt`: since mig 679 that is the last session's START. The link itself lives 30 days longer; then the
  answers show and don't change. A cancelled camp takes no edits.
- **Who:** only children with a live session (review, accepted, waitlist, offered). Refuse a child with `answers_cleared_at`, or answers
  would come back on a child the clean-up has already passed.
- **Files need their own door.** `readCampFormDoor` (`lib/club-camp-form-family.ts` ~27) shuts when sign-ups close, before the camp ends.
  Give the edit a door keyed to the family's link; don't loosen the public one. A replaced or cleared file is removed from storage too.
- **Health answers never go to the page.** It says one is held; the family retypes or clears it (the shipped rule: `keptAnswers`,
  `lib/club-event-signup-server.ts` ~623). An untouched one stays.
- **The write is a new database function.** Follow house league's `club_form_family_answers` (mig 518 ~67: one answer at a time, files,
  clears), which is fixed to house league's table. Don't follow the event one: it replaces the whole set without files, so a camp's
  files would be lost. It takes the camp's row lock, and checks the link's version, the close and the child inside.
- **A cleared health answer is said on the club's record.** It is stored (`club_form_answer_clears`) but `readCampRecord` never reads
  it, so an allergy would vanish without a word. The instructor needs the same.
- The sign-up window and the instructor's list read live, so an edit shows on the next open. No camp email carries an answer.

### 2 · The photo answer is honoured

- **Today:** asked per child at sign-up (optional), stored in `photo_answers.camp_child_id`, and read by nothing.
- **The sign-up window:** each child's line reads Yes, No or No answer, with the day and who recorded it. "Cleared" and "never answered"
  both leave no row: check `answers_cleared_at` before saying "No answer".
- **The instructor's list:** a "No photos" mark in words on the child's row (`InstructorPhone.tsx` ~238), beside Health and Here, whole at
  361 wide with all three and a long name. The payload carries only whether to show it, never No against blank. No mark on anyone when
  the club doesn't ask the photo question and holds no answer.
- **The club records a change:** follow the rep-team flow (`recordClubPhotoAnswer`: guardian's name and the date they wrote, both
  required by the database; a new row, never an edit), with an audit line. `appendPhotoAnswer` already takes a camp child. It stays
  open after the camp, until the answers are cleared: photos outlive the camp.
- **The family changes it on Your sign-up** (`/legal` E9, points 4 and 5): as its own row, not closed by the camp ending, for as long as
  the link works. Follow house league's (`components/league/YourSignupPhotos.tsx`). Then correct the form's foot, which says "any time
  by writing to {club}" (`photoFoot`).
- **The guard test** (`tests/unit/club-photos-guard.test.ts`): nothing a coach screen reaches may import `lib/club-photo-answers.ts`.
  The instructor and club-admin camp modules may (`club-camp-instructor-server.ts`, `club-camp-admin-server.ts`: no coach entry reaches
  them). `club-camp-signup-server.ts` and `club-camp-instructor-places.ts` may not. So the family's photo read and write live in a
  module only the public page and route import. Don't widen the guard; add a test that pins the instructor's fields.
- **Not here:** Club Photos and News can't tag a camp child, so a recognizable camp child can't go on the site today. The Instagram tick
  ("Nobody in this post has said no…") still relies on memory for camps. Say so at hand-off.

### 6 · Eight children at once, and Decline the whole sign-up

**The cap**
- `CAMP_CHILDREN_MAX` is 20 (`lib/club-camp-signup.ts` ~47) and serves the family's form **and** the club's "+ Add a sign-up". The
  family's drops to 8; the club's stays 20 (the cap is there for abuse, and staff are signed in). Split the constant.
- Use house league's words: "You can sign up 8 children at once. Sign up again for more." Show them at the eighth child; today the
  button just disappears. The database keeps 20, so this half needs no migration.
- No captcha and no email confirmation (ruled). The rate limits stay as they are.

**Decline the whole sign-up**
- **Today:** Decline is one child in one session, always emails, and sends one email each.
- **Wanted:** in the ⋯ menu and at the foot of the sign-up window, when the sign-up has more than one live row. The window lists each
  child and session that will be declined, and who stays and why (question 4). "Email the family" is a tick, **on** by default ("one email
  or none"): off, nothing is sent. One email, no child's name, no reason asked.
- **What each row takes is its own existing rule** (`campPressOpen` and the money guard ES096): review until the camp ends; accepted and
  unpaid, waitlisted or offered before the session starts; accepted and unpaid in a started priced session comes off as Take off does.
  A row holding money, or with a payment clearing, stays. Close an open payment page first, as Decline does.
- ⚠ **Don't loop the single decline.** With "accept while there are spots" on, declining one child offers the spot to the next in line,
  who can be their own brother or sister, declined a moment later. One database function: end every row first, then free the spots, then
  hand back the offers to email. All or nothing.
- Settle an open request to withdraw as the single decline does. An audit line needs its label
  (`app/api/admin/members/audit/route.ts`) and its scope (`lib/audit-log-scope.ts`). Permission: anyone who opens Events, as today.
- A sign-up with every row declined follows the existing clean-up (30 days). Nothing new.

### Database
One new migration (684 if still free) for 1 and 6. **Ask the owner before applying it to dev.** Production order: after 683. Its
`MANUAL_PROD_STEPS.json` entry, the data dictionary and both snapshots in the same unit of work; add it to Session 6's release list.

### For the policy version (Session 6 writes it; list the exact words needed at hand-off)
- Data Terms §12 and Privacy "Who sees the answers": camps, per question 1. **Camps can't open on the words published today.**
- Privacy: the camp form among the places families answer, club-recorded answers for camps, and families changing their own answers.

### Before handing over
- Focused tests: an edit after sign-ups close and before the camp ends; the day after it ends; a cancelled camp; a cleared child; a file
  replaced; a health answer untouched, retyped and cleared; the phone; a blank, a No and a Yes on the instructor's list; a No recorded by
  each role; 8 and 9 children on each form; a whole decline with one paid child, with two siblings in one waitlist and the switch on,
  and with the email off. The SQL rules in a rolled-back run on dev.
- Tests that will need a look: `camps-switch-guard` (every camp door asks the hold), `camp-form-files`, `camp-signup`, `camp-staff` (the
  act list and the instructor's select), `public-page-layout-guard`.
- `npm run verify:changed`, typecheck, `check:layout -- --only=` its screens (the family page and the instructor's list at 361 too).
- Then `/simplify`, `/review` (high-risk: children's health answers and a public link that now writes), `/legal` (what is collected and who
  sees it) and `/accounting` (a decline ends a fee). `/design` on the new controls before the walk. Camp help stays held; update its
  words (`lib/help-content/org.tsx` ~4278).
- A walk: 20 to 50 boxes, one action per step, Copy-summary button, "Settled elsewhere" on each owner call. Search the artifacts for the
  camps walk first (https://claude.ai/artifact/GRaPZTKFyMcu5sjJRz3tMW) and update it, don't make a second one, and open it.
- A ledger entry and the board line. **Commit only on the owner's yes**, your own files and lines only.

**Found while writing this, not in this session:** nobody, the club included, can correct a child's name or year of birth after sign-up.

---

## Session 6: the hold comes off (written 2026-12-23; its own session, at the owner's word)

**Where it stands (2027-01-01).** Camps are still off. Steps 1 to 5 are done up to the freeze; 6 and 7 are the release, on the owner's go.
- **Step 2:** the wording is in [CAMPS_RELEASE_POLICY_VERSION_WORDING.md](../../agents/legal/drafts/CAMPS_RELEASE_POLICY_VERSION_WORDING.md), 37 pieces, **all approved as written (owner 2027-01-01)**. Ruled the same day: no notice email to account holders; one payments agreement covers events and camps. Freeze it on the promote day.
- **Step 3:** the camp help is corrected against the product. It unholds by itself when camps open.
- **Step 5:** the order, the checks and the one switch commit are in [BOARD_READY_STAGE7_CAMPS_RELEASE_LIST.md](BOARD_READY_STAGE7_CAMPS_RELEASE_LIST.md). The /accounting opening review passed. S1-A is built and walked (§726) and goes out in the same release.
- **Found while checking the policy against the code, and fixed:** a family could not reach its receipts once a cancelled camp's sign-ups were cleaned up; a camp's page never showed "Already signed up? Email me my link"; a lost card dispute on a camp was told in an event's words, with the payer's name.
- **Left, rare:** a refund that fails at the bank after the sign-up was cleaned up still has no screen to mark it on.
- **For step 6, ruled (owner 2027-01-01):** the switch stays after opening, as a way to close camps quickly.

Read first: this file, the plan's §5 Stage 7, `docs/agents/legal/drafts/CAMPS_S5_INSTRUCTORS_POLICY_VERSION_DRAFT.md` (v0.2), the
/legal reviews S1, S3, S4, S5 and S5B (list B and every "before the flip" item), the /accounting reviews, `RELEASE_CONFIG.md` and
the release-history memory.

1. **The owner rulings above (ruled 2026-12-23)**, built before anything opens, unless the owner had them built earlier: the This
   morning nudge (1), the phone cleared with the answers (2) and the reminder lock (5), items 2 and 5 in one new migration that
   joins the production list after 672. **Built on dev 2026-12-24 (migration 677; walk §727, passed 34 of 34 on 2026-12-25).** /review also had it keep a waiting child's
   row while a refund is unsent, and close a request to withdraw that a take-off or cancel refund settles. **Built after it, same day
   (migration 678, owner ruling 2026-12-24):** money to give back with no refund started counts on the card and keeps the sign-up; Sign-ups
   points to it (a free session included), and Refund starts on the difference for a child still in; for a child who left, Refund also offers Nothing back (owner ruling 2026-12-24). One gap left, older: a refund that
   fails at the bank after the sign-up was cleaned up has no screen to mark it on (rare).
2. **One policy version, dated the promote day** (O-5-3, recommended): Privacy, Data Terms and Payments Terms carry camps (S4's
   list), the instructors draft v0.2 and S3's list B; connected clubs agree again. /legal drafts, the owner rules the words, the
   version is frozen before the promote. It must be in force before the first instructor signs in.
3. **Help:** take the camp sections off the held list (`lib/help-content/held.ts`) in the same change that opens camps; one /docs
   pass on every camp section against the product as it then is.
4. **The plan-facts rider:** what camps are on which plan, in `docs/agents/strategy/PLAN_PRICING_FACTS.md` and `lib/plan-config.ts`
   together; /strategy's drift check.
5. **The release list for /release:** production steps in order 660, 663, 666, 667, 668, 669, 670, 671, 672, 677, 678, 679, 683, 684 (each with its
   read-back in `MANUAL_PROD_STEPS.json`; 671 needs 668 to 670 first), then the code, then the switch. /accounting's review
   runs before hand-off (it touches what the product charges and records).
   **A gate before step 6 (owner 2026-12-24; Staff on a phone plan §2.5, note 1):** camps do not open on production while
   the camp instructor has no bar and no way back to Today from My sessions. That piece is Session S1-A of
   [STAFF_ON_A_PHONE_STAGE1_BUILD_PROMPT.md](STAFF_ON_A_PHONE_STAGE1_BUILD_PROMPT.md) (the instructor's bottom bar, the
   Account sheet with Today, the arrow back when they came from Today). Check that it is built, walked and in this
   release or an earlier one. If it is not, stop and say so: S1-A runs first, on the owner's go.
6. **The hold comes off:** `campsOpen()` on in production. The census test (`tests/unit/camps-switch-guard.test.ts`) stays as the
   record of every door; decide with the owner whether the switch itself stays (a kill switch) or goes.
7. A last walk on staging with the policy version showing, then the promote.

### Done when
- Every open owner question answered; the policy version frozen; the camp help unheld; plan facts and `plan-config.ts` agree.
- A camp instructor on a phone gets from My sessions back to Today, and to Sign out, from a bar and an Account sheet
  (Staff on a phone, Session S1-A), on production before or with the switch.
- Production holds 660 to 672, 677 to 679, 683 and 684 with read-backs; camps open; the board line says Board Ready's product part is done.

---

## The sessions after (C18; each written when the one before lands)

| Session | What | Policy |
|---|---|---|
| 3 | **Built on dev 2026-12-19; walk §703 passed 2026-12-21.** The family's sign-up: year of birth and its check, sessions per child, guardian phone, the camp form (guardian line, photo, files, documents), Sign-ups and Approve, "Accept sign-ups while there are spots", the waitlist and the offer, Your sign-up, withdraw before paying, move / cancel a session, the clean-up clock | Drafted |
| 4 | **Built on dev 2026-12-21; walk §708 passed 47 of 47, 2026-12-21.** Money: owed on acceptance, deposit or all, card and bank debit as the camp flow, Mark received with an amount, the Camps and clinics heading, the tax lock, Ask to withdraw and refunds, credit notes, receipts per child, the receipts-only page | Drafted |
| 5 | **Written 2026-12-21, above; first half built on dev 2026-12-22 (walk §717 passed 41 of 41), second half built on dev 2026-12-23 (walk §723 passed 25 of 25, 2026-12-24).** The instructor and helpers: invite and sign-in, sessions given, helpers on a session, the phone roster, Here, the guardian tap, the recorded health window, the question switch, the documents warning. **Own release** | Its own version, in force before the first instructor signs in |
| 6 | **Written 2026-12-23, above.** Help, the plan-facts rider, the release list for `/release`, the `/legal` close; the hold comes off and production opens 2 to 5 | One version dated the promote day |

The policy sections owed are in `docs/agents/legal/BOARD_READY_STAGE7_CAMPS_S1_REVIEW.md`; the money and receipt rules in
`docs/agents/accounting/BOARD_READY_STAGE7_CAMPS_S1_REVIEW.md` (read both before Sessions 3 to 5).

**Before Session 5:** People must stop filing a teen under their parent's email (`/legal`, "Junior helpers"; live in People
since job 305). It is planned on its own, not part of a camp session.

## Not in this stage

| Left out | Where it goes |
|---|---|
| Overnight camp operations (cabins, medication logs) | not planned |
| A stored card or automatic charges | ruled out (13) |
| Québec's RL-24 or any child-care claim | ruled out (F10, ruling 18's one line) |
| Team sign-ups for a camp | Stage 5 Part 5's model, only if the owner asks |
| A sign-in for 16 and 17-year-olds | ruled out (C12a) |

## Standing rules

- Branch `dev`. Explicit paths only. **No commit or push without the owner's yes.**
- Migrations: dev only at the owner's yes; dictionary and snapshots in the same unit of work; each added to
  `MANUAL_PROD_STEPS.json` in order; no bare `DELETE` / `UPDATE` inside an rpc function.
- A build session: UX summary and task list first (`AGENCY_RULES.md`); `npm run verify:changed`, `npm run typecheck`,
  `npm run check:layout -- --changed` on new screens; `/accounting` and `/legal` before hand-off when money or a person's
  information changes; the walk as a checkable Artifact with a Copy-summary button and exact logins.
- Paid events, house league, sponsorship and tournament payment paths stay untouched and tested.
