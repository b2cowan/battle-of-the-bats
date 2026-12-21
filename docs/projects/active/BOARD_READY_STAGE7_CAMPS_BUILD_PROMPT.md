# Board Ready · Stage 7: camps and clinics

> **Written 2026-12-17** (owner: "yes, write the build prompt"); **Session 2 built on dev 2026-12-18; Session 3 built on dev 2026-12-19 (`2070443c4`; walk §703 passed 43 of 43, 2026-12-21); Session 4 written 2026-12-19.** Session 2 written 2026-12-17 (owner: "i agree with all
> of your recommendations, get me the build prompt"). Run it in a fresh `/clear` chat:
> *"Read and follow `docs/projects/active/BOARD_READY_STAGE7_CAMPS_BUILD_PROMPT.md`, Session 4."* (§703 passed 2026-12-21; was: after the owner has walked §703
> and said yes to Session 3's commit)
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

## Session 4: money (still held)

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

## The sessions after (C18; each written when the one before lands)

| Session | What | Policy |
|---|---|---|
| 3 | **Built on dev 2026-12-19; walk §703 passed 2026-12-21.** The family's sign-up: year of birth and its check, sessions per child, guardian phone, the camp form (guardian line, photo, files, documents), Sign-ups and Approve, "Accept sign-ups while there are spots", the waitlist and the offer, Your sign-up, withdraw before paying, move / cancel a session, the clean-up clock | Drafted |
| 4 | **Written 2026-12-19, above.** Money: owed on acceptance, deposit or all, card and bank debit as the camp flow, Mark received with an amount, the Camps and clinics heading, the tax lock, Ask to withdraw and refunds, credit notes, receipts per child, the receipts-only page | Drafted |
| 5 | The instructor and helpers: invite and sign-in, sessions given, helpers on a session, the phone roster, Here, the guardian tap, the recorded health window, the question switch, the documents warning. **Own release** | Its own version, in force before the first instructor signs in |
| 6 | Help, the plan-facts rider, the release list for `/release`, the `/legal` close; the hold comes off and production opens 2 to 4 | One version dated the promote day |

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
