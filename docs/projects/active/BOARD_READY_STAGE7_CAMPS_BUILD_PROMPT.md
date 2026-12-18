# Board Ready · Stage 7: camps and clinics

> **Written 2026-12-17** (owner: "yes, write the build prompt"); **Session 2 written 2026-12-17** (owner: "i agree with all
> of your recommendations, get me the build prompt"). Run it in a fresh `/clear` chat:
> *"Read and follow `docs/projects/active/BOARD_READY_STAGE7_CAMPS_BUILD_PROMPT.md`, Session 2."*
> Sessions 3 to 6 are sketched below and written after the one before lands, from what actually shipped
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

## Session 2: the camp itself (sign-up closed)

**What the club sees at the end:** Kind offers Camp and Clinic. Picking one swaps Day and Time for Sessions, adds Who it's
for and Overnight, and starts GST/HST on Exempt. The camp's own page lists its sessions, field time is held for the
session days, the calendar and team schedules show those days only, and the public page lists the sessions. **Nobody can
sign up yet.**

### Start conditions

1. Read the plan's §5 Stage 7 and drawing tabs 1, 2, 3 and 10, with asks C1, C2, C3, C4, C10, C14, C16 and C18.
2. The 2026-12-17 rulings, this prompt and the board line may still be uncommitted: check `git log`, and tell the owner
   before building if they are.
3. `git status`: if the event window, the event page, the events server or money code, field time, the calendar or the
   public event page carry another session's uncommitted work, stop and ask.
4. Latest migration on 2026-12-17: 659. Take the next free one at build time.
5. Production is counts and schema only (owner ruling 2026-11-18). Check the count of events already of kind camp or
   clinic (expected 0), and `MANUAL_PROD_STEPS.json` for anything camps would read that production still owes.

### First thing to build: the hold on production

**Production opens Sessions 2, 3 and 4 together**, with one policy version (C18). A release can happen between them, so
Camp and Clinic must not be offered on production until then. Use the pattern paid events used:
`lib/paid-events-open.ts` (a constant, false, OR `eventsOpenOnThisServer()` from `lib/events-open.ts`: a dev server on a
non-production database), with its own guard test and test seam, and help held by `lib/help-content/held.ts`. Staging is
then closed too; the walk runs on dev. `eventsOpen()` is already true and cannot hide camps.

The new tables and columns still go to production **before** any promote that carries code reading them: add each
migration to `MANUAL_PROD_STEPS.json` in order.

### Where the code assumes one date range (census 2026-12-17; verify before building)

- `lib/club-events.ts`: `OFFERED_EVENT_KINDS` (~29, banquet / agm / other) and its refusal (~173); tax starts taxable for
  every kind (~270, and mig 578). Camp and Clinic words already exist in `lib/club-events-words.ts`.
- `club_events` (mig 556) holds one `starts_on` / `ends_on`, one time, one venue; price, tax and sign-up columns came in
  569, 578, 625, 628, 644. No sessions, deposit, due day, early bird or birth years exist.
- Window and page: `components/admin/kit/club/events/EventWindow.tsx`, `EventPage.tsx`; API `app/api/admin/events/`;
  server `lib/club-events-server.ts`; gate `lib/club-events-auth.ts`.
- Calendar (`lib/club-calendar.ts` ~450) and team schedules (`lib/club-event-team-row.ts` ~94) put an event on **every
  day** from start to end at one time. A clinic on four Tuesdays must show four days.
- Field time (mig 562, `club_schedule_slot_events`, `club_event_hold_set`): fits by venue and any day in the range, time
  unchecked, nothing groups slots by session, and changing days or venue drops slots that no longer fit.
  `lib/club-event-field-time-server.ts` reads only **14 days** from the start, which a clinic outruns; the cap is 200
  slots (`lib/club-event-field-time.ts`).
- Public: `app/[orgSlug]/events/[eventSlug]/page.tsx`, `components/public/ClubEventPageView.tsx`. The home "Open now" row
  needs an open sign-up box, so a camp with sign-up closed shows only as News "Coming up".
- The sweep (mig 644, run from the club-form-files route) keys on `ends_on`, which stays right when it is read from the
  sessions.

### What to build (C numbers are the ruled asks)

1. **Kinds (C2).** Camp and Clinic, one window, two labels. A new camp's first session starts on "A run of days", a new
   clinic's on "Chosen dates"; either can use either. An event that already has sign-ups or money can't move into or out
   of Camp / Clinic (data integrity; if that proves wrong, ask).
2. **Sessions (C3, ruling 11).** Name; a run of days or chosen dates; a daily time; spots; price; early-bird price. A new
   session starts with the last one's. A camp needs at least one. The event's first and last day are **read from its
   sessions**, never typed. Add, edit and remove a session; cancel the camp as today. "Move this session" and "Cancel
   this session", with their family messages, are Session 3's, when there are families.
3. **The camp's window (tab 2).** Sessions in place of Day and Time; one venue; Born from / to (reuse
   `lib/born-years.ts`); Overnight; Shown to; Early bird until, Deposit a session and "The rest is due by" on a priced
   camp only. **Not yet:** Take sign-ups, Accept sign-ups while there are spots, Sign up by, Offer a freed spot for —
   Session 3 adds them with the thing they control.
4. **Tax (C14, ruling 17).** Camp and Clinic start **Exempt**; Champs day does not change here. GST/HST shows only to a
   registered club, at the rate of the venue's province (check how events work out the rate today). Warnings, never a
   block: the 15-and-older birth years, the overnight words and the one-session clinic words, exactly as drawn. The lock
   once anyone has paid is Session 4's.
5. **Field time (C4).** Held per session, by the events holder, fitting the session's days **and time**; one venue per
   camp. Banquets keep fitting as they do today.
6. **Calendar and team schedules.** One entry per session day, titled "Summer skills camp · Week 1".
7. **The camp's admin page.** The title line, a Sessions card and About the camp. The money band, sign-up counts, the
   callouts, the form line and the Instructors / Helpers lines arrive with their sessions; no empty placeholders.
8. **The public page (tab 3, C16).** Sessions with days, time and price (early bird while it runs: "$200.00 until May 31,
   then $225.00"), "For children born 2015 to 2019 · day camp". **No Sign up button, "spots left" or money line yet.** A
   Club staff camp is on no public surface; no instructor, helper or child appears publicly.

### Done when

- On dev, a club admin can make Riverdale's Summer skills camp (two weeks) and the Pitching clinic (four Tuesdays), hold
  their field time, see the right days on the calendar, and read the public page at 390.
- With the hold in place and the dev-server door shut in a test, Camp and Clinic are not offered and are refused by the
  server. Banquets, AGMs and other events behave exactly as before (the `board-ready-stage5-*` and `club-event-*` tests,
  `club-calendar`, `club-open-now`, `team-move-coverage`, both switch guards).
- Migration applied to dev at the owner's yes, with the dictionary, snapshots and `MANUAL_PROD_STEPS.json`.
- `/accounting` run on the tax default and warnings; `npm run verify:changed`, `npm run typecheck`,
  `npm run check:layout -- --changed`.
- The walk as a checkable Artifact with a Copy-summary button and exact logins; the Board Ready line on the board
  replaced; Session 3 written in this file from what shipped.

---

## The sessions after (C18; each written when the one before lands)

| Session | What | Policy |
|---|---|---|
| 3 | The family's sign-up: year of birth and its check, sessions per child, guardian phone, the camp form (guardian line, photo, files, documents), Sign-ups and Approve, "Accept sign-ups while there are spots", the waitlist and the offer, Your sign-up, withdraw before paying, move / cancel a session, the clean-up clock | Drafted |
| 4 | Money: owed on acceptance, deposit or all, card and bank debit as the camp flow, Mark received with an amount, the Camps and clinics heading, the tax lock, Ask to withdraw and refunds, credit notes, receipts per child, the receipts-only page | Drafted |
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
