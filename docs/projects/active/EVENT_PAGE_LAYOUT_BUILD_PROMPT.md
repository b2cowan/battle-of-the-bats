# Club event page: layout, the off-the-list views, refunded families keep their names, a cancelled event as one list

> **Written 2026-12-02** (owner: "go with all your recommendations, write the build prompt"). Run it in a fresh `/clear`
> chat: *"Read and follow `docs/projects/active/EVENT_PAGE_LAYOUT_BUILD_PROMPT.md`, Session 1."*
> **Two sessions, each a new chat.** Session 1 builds the record: a refunded family keeps its name, the list's view pill
> and search, and the cancelled event as one list. Session 2 builds the page layout (the grid at a desk, the event rows on a
> phone). Session 1 goes first because Session 2 moves the card Session 1 rebuilds.
> Belongs to Board Ready Stage 5 Part 4 (paid events) as a follow-up; plan of record `BOARD_READY_PLAN.md` §5 Stage 5.
> **The rulings below beat this prompt; the code beats both.** Where either is wrong, say so before building.
> Model: Opus (a migration on sign-up records, the refund functions, privacy retention).

## What a club sees afterwards

- **The event's page leads with its people.** At a desk, Who's coming fills the wide left column; the event's setup (when,
  where, who it's shown to, the public page, sign-up settings) is one narrow card on the right. On a phone the setup is two
  rows that open, then the figures, then the list.
- **Nobody vanishes.** A family the club refunded and took off the list stays findable, by name, until the normal clean-up
  date, with what happened, how much, the day and who pressed it.
- **One control instead of folds.** A pill at the top of the list picks what you're reading (Coming, Refunded, Can't come
  anymore, Released, Taken off), each with its count, and a search box finds any family on any of them.
- **A cancelled event reads as a cancel.** One list of everyone who signed up, opening on the families the club still owes;
  the figures say how many signed up, what went back, what is still owed and when the names go. No "Can't come anymore"
  and no "Said so on" for families the club cancelled on.

## The source of truth

- Drawing (round 2, at 100 sign-ups, **approved**): https://claude.ai/artifact/2rFiiLQBXrYyFD6xHUubxF, source
  `docs/projects/active/EVENT_PAGE_LAYOUT_AND_REFUNDED_DRAWINGS.html`. Tabs 1–4 are the specimens; tab 5 the six asks.
- The written ruling: `memory/design_decisions.md`, entry **2026-12-02 — A CLUB EVENT'S PAGE**. It reads on its own; the
  drawing illustrates it.
- Build to the drawing ([[feedback_build_to_approved_mockups]]): NEW / RESTYLED / UNCHANGED as each specimen says. The drawing
  is made-up data in a hand-built frame; **controls come from the shipped components named below, never from the drawing's
  CSS.**

## The rulings (owner 2026-12-02, all six asks as recommended — add nothing to them)

1. **Layout.** A desk: a grid, Who's coming the wide left column, About and Sign-up merged into ONE narrow card on the right
   (a pencil on each half; Cancel and Delete at its foot, the rare-door rule). A phone: the event is two rows ("About the
   banquet", "Sign-up") that open, then the figures as rows, then the list. Not tabs (N11: a record page one level down has
   no tab row). Reason: the binding 2026-07-09 rule — a page of several kinds of content is a grid or tabs, never a stack;
   page scroll is for one long list.
2. **Off the list = views, not folds.** The folds under the list ("Can't come anymore (n)", "Released (n)") are replaced by
   ONE pick-one pill at the top of the list, with counts, plus a search box that looks through every sign-up whatever the
   view and shows a Status column while it searches. Each view keeps its own columns. The figures band never moves with the
   view.
3. **A club's "Refund and take off the list" keeps the family's name** until the clean-up date every sign-up has (90 days
   after the event, 30 after a cancel). Its window says what happened, the amount, the day and who pressed it.
4. **A cancelled event is one list** of everyone who signed up, through the same pill, opening on **Still to refund**. Views:
   Still to refund · Refunded · Nothing paid · Said they can't come · Everyone. Never "Can't come anymore" or "Said so on
   {day}" for a family the club cancelled on.
5. **A cancelled event's figures:** Signed up · Refunded · Still to refund · Names removed (replacing Coming · Spots left ·
   Sign-ups · Paid · Held, unpaid).
6. **No Refund by hand card on a cancelled event.** The Still to refund view is that to-do; a row's window carries Mark
   refunded (it already does: `WhosComing.tsx` ~376). On a live event the card stays as it is.

### Rulings this reverses or amends (update the plan in the same commit, never silently)

- `BOARD_READY_PLAN.md` ~1769-1771 (Part 3 ruling 6): "removed … at once when … the sign-up is taken off the list" — amended
  for both take-offs (rulings 3 and 7): the names stay to the clean-up date; the answers still go at once.
- ~2334-2335 (**4A-6**) "The names go on Refund and take off once Stripe has accepted…" and ~2342-2344 (**4A-12**) "…the
  sign-up comes off, its names go…": the names now stay to the clean-up date. The rest of each ruling stands.
- ~2087-2091 (Part 4 ruling 8) "Can't come anymore as ruling 25": the fold is gone; the family's own "Can't come anymore"
  (ruling 25, ~1343-1346) is unchanged and becomes a view.
- Write a dated block "Part 4 follow-up: the event page, ruled 2026-12-02" in the plan holding rulings 1–8 and these
  amendments.

## Two more rulings, the same day (owner 2026-12-02, both as recommended)

7. **The plain "Take off the list" gets the same treatment** (no money: a free event, or held spots never paid). The family
   stays, named, until the same clean-up date, in a **Taken off** view; its answers are still deleted at once.
8. **The word stays "Released"** for a hold that ran out unpaid (the drawing's "Hold ran out" is not used). The shipped words
   are in `lib/club-event-paid-words.ts` ~168-185 (`releasedPill`, `whosComing.released`, `window.releasedOn`).

## Session 1 — the record (keep the names, the views, search, the cancelled list)

### Start conditions (check again)
1. `git status`: other sessions have uncommitted work on `dev` (when written: club news and photos, the board JSON,
   `BOARD_READY_PLAN.md`, `BOARD_READY_STAGE5_P4_BUILD_PROMPT.md`). Stage explicit paths only; partial-commit shared files
   ([[reference_partial_commit_shared_tree]]).
2. Latest migration seen: **585**. Take the next free number at build time.
3. Paid events stay behind `paidEventsOpen()` (closed on production). Every money view below renders only when it is open;
   a free event's list is Coming, Can't come anymore and Taken off.

### The database (one migration)
- **Constraint** `club_event_signups_contact_kept` (mig 569 line 85) says a `taken_off` row has no contact. Reshape it so a
  `taken_off` row MAY keep `contact_name`/`contact_email` (both or neither). Keep `club_event_signups_ended` as is.
- **`club_event_refund_ends_signup`** (584 ~336-358), `take_off` branch: stop deleting `club_event_signup_people` and stop
  nulling the contact; set `state='taken_off'`, `ended_at`. **Still delete the form submission (the answers, health
  included) at once** — the ruling keeps the name, amount, day and who, not the answers (data minimisation; tell `/legal`).
  It runs from `club_event_refund_answer` and `club_event_refund_marked`; both paths must land the same.
- **`club_event_signup_end`** (plain take-off, 584 ~658-706, `p_by='club'` branch ~693-704): the same change (ruling 7) —
  keep people and contact, delete the submission. The family's own "Can't come anymore" path (`p_by` the family) is
  unchanged.
- **The sweep** `club_event_signup_sweep` (581 ~1248-1277) already deletes every sign-up row of an eligible event whatever
  its state, with people by cascade — confirm, and add a unit/SQL test that a kept `taken_off` row goes on the clock. Its
  removed count counts people coming only; leave it.
- Update the table and state column comments (569 ~111, 584 ~34), `DATA_DICTIONARY.md` (~2258, ~2260, ~2276, ~2298), and
  refresh both snapshots (`npm run refresh:snapshots`). The migration joins the production steps before the release that
  carries the code, switch or no switch.

### The server reads
- `readWhosComing` (`lib/club-event-signup-server.ts` ~690) drops `taken_off`: return a kept `taken_off` row that still has a
  contact. Give each sign-up enough to place it in a view without the client re-deriving money rules (a `view`/`status`
  key computed once on the server is the suggested shape; say so if the code argues otherwise).
- `readSignupHealth` (~735) keeps excluding `taken_off` (no answers exist).
- **⚠ Every reader of a sign-up's contact must keep excluding `taken_off`** — today a null contact did that for free. At
  minimum `sendEventNotices` (~805: `r.state === 'coming' || paid?.has(r.id)`), `sendLinkAgain`, the release emails, the
  exports, and anything Club Communications reads from event sign-ups. Census them (grep `club_event_signups` and
  `contact_email`), add an explicit state test to each, and a guard test that fails when a new reader forgets.
- The refund's who and when are already on the client (`SignupRefund.startedBy`, `createdAt`, `refundedOn`, `marked`,
  `lib/club-event-money-server.ts` ~199-243). "By" is the person who pressed it (`startedBy`; for a by-hand refund, say
  `marked.by` too in the window). How a departed staff member's name reads is ask 6: keep the stored name as written.

### Who's coming (`components/admin/kit/club/events/WhosComing.tsx`)
- **The toolbar** copies Families (`components/admin/kit/club/families/FamiliesBook.tsx` ~199-239): `SingleSelectDropdown`
  with `lead` and `fill`, options carrying `detail: String(count)`; `SearchField` in `tb.deskFilters` at a desk and in
  `tb.phoneSearchRow` (its own row) on a phone. Read `components/coaches/SingleSelectDropdown.tsx` lines 8-40 first.
- **Live event views** (only views with rows are offered, Coming always; no pill when Coming is the only one):
  - **Coming** — today's table, unchanged columns.
  - **Refunded** — `taken_off` with a take-off refund, and an `ended` sign-up a whole Stripe-dashboard refund ended. Columns:
    Sign-up · People · Amount back · Back to · Refunded on · By. A refund not finished shows its shipped pill (Refund on its
    way, Refund by hand) in place of the date.
  - **Can't come anymore** — the family said so (`not_coming`). Columns: Sign-up · People · Amount · Said so on.
  - **Released** — the hold ran out. Columns as the shipped fold says it.
  - **Taken off** — the club took it off with no money to return (ruling 7). Columns: Sign-up · People · Taken off on · By
    (if the take-off records who; if it doesn't, add it in the migration only when it is a plain column — otherwise leave By
    out of this view and say so).
- **Search** matches a sign-up's contact name and its people's names, across every view; while it has text the pill is
  disabled, a line says "n of all N sign-ups match …", and the columns are Sign-up · People · Amount · Status · On · By.
- **The window** of a refunded row: read only. First fact "What happened": "Refunded $125.00 to the card on Dec 2, by
  {name}. Taken off the list." (by-hand and on-its-way wording from the shipped refund words), then People, Contact, and the
  clean-up line. No Send the link again (already refused for a non-coming state), no other doors except Mark refunded on a
  by-hand refund.
- **Cancelled event** (`e.cancelledAt`): card title **Who signed up**; the band is Signed up (people) · Refunded · Still to
  refund · Names removed (a free event: Signed up · Names removed only); views Still to refund (by_hand, waiting/clearing,
  pending) · Refunded · Nothing paid (held ended, released, free, taken back, with their own pill words) · Said they can't
  come · Everyone; it opens on Still to refund when that has rows, else Everyone. Status column, owed first.
- The band's money stays computed as today on a live event; pick ONE source for the cancelled figures (the server's
  `paidCents/heldCents` and the client's band differ today — the S5 digest noted it).
- Remove the fold code, `wc.fold*` CSS, and the "Said so on" caption where a fold used it.

### The event page (`EventPage.tsx`)
- On a cancelled event, do not render `RefundByHandCard` (~207-210). A live event keeps it.

### Words (one spelling; `npm run check:spelling`)
- `lib/club-event-refund-words.ts` ~192 `takeOff.names` ("…are deleted now and can't be brought back") is now false: say the
  names stay under Refunded until the clean-up date and the answers are deleted now. The plain take-off's
  `takeOffBody` (`lib/club-events-words.ts` ~213, "Their names and answers are removed now…") changes the same way.
- New: the view labels, the search line, the cancelled band labels, the window's "What happened". Remove `cantComeSince`
  where only the fold used it.
- Help: `lib/help-content/org.tsx` ~2965 (the fold), ~2974 (take off), ~2993 (clean-up) — rewrite for views and search.
  Offer `/docs` at the end.

### Tests
- Update the pins: `tests/unit/board-ready-stage5-p3-signup-club.test.ts` (~53-64 cantCome words, ~94-99 take-off),
  `board-ready-stage5-p4-refund.test.ts` (~85-95, ~130-133 the CHECK text), `paid-events-switch-guard.test.ts` ~116.
- New: both take-offs (refund and plain) keep people and contact and delete the submission; the sweep removes a kept `taken_off`
  row; no notice/email/export reaches a `taken_off` sign-up; view membership for every state × money case on a live and a
  cancelled event (a table test); search crosses views; no money view renders with paid events closed.

### Before handing off
- `npm run verify:changed`, `npm run typecheck` (shared server module and a migration), the unit tests above.
- **`/legal` review, before hand-off, not as an offer:** the product keeps a refunded family's name and contact up to 90
  days longer than it promised in the take-off window; check the privacy policy and Data Terms for any "deleted at once"
  promise (Part 4 Session 1's note at plan ~2015). Apply what it finds or record an owner question.
- `/accounting` is not needed: no money, book line or invoice changes. Say so in the handoff.
- **The walk:** `BOARD_READY_STAGE5_P4_S4A_WALK.html` (ledger §610) expects the old behaviour at lines ~132, 226, 246, 290,
  294, 346, 359, 382. Write a new owner QA walk for this change (a checkable Artifact, 20–50 boxes, exact logins) using
  `scripts/seed-event-refund-walk.mjs`, and add a ledger section; mark §610's affected steps as superseded, don't rewrite
  history.
- Offer `/review` (and `/simplify` first if the view logic grew a new shared helper).

## Session 2 — the page layout

### Start: Session 1 committed. Re-read the approved drawing tabs 1 and 4.

**What Session 1 left (built 2026-12-02; plan block "Part 4 follow-up: the event page, ruled 2026-12-02"):**
- Who's coming (`WhosComing.tsx`) now has its toolbar (the view pill, `SearchField` in `tb.deskFilters` / `tb.phoneSearchRow`)
  above the list, and on a cancelled event its card is titled "Who signed up" with the cancel's figures from `data.cancel`.
  Move the card whole; don't re-derive its figures or views (`lib/club-event-signup-views.ts` places each sign-up server-side).
- `EventPage.tsx` already hides `RefundByHandCard` on a cancelled event (`!e.cancelledAt`); the grid keeps that rule.
- Migration 586 is on dev only; its production step is gated on a NEW Privacy Policy + Data Terms version (/legal
  `EVENT_PAGE_LAYOUT_SESSION1_REVIEW.md` MUST 1–2). Session 2 changes no policy and no schema.
- Walk §613 (https://claude.ai/artifact/KBQVAAssYyxUDszMBGZnpS) carries three owner calls; if any is ruled B before you
  start, it is Session 1 rework, not Session 2's. Session 2's walk is its own short one (layout at desk and phone), or a
  section added to §613's page — never edit §613's walked steps.

- **Desk:** the event page body becomes a two-column grid in the 1,200 px frame: left `minmax(0,1fr)` Who's coming (and the
  Refund by hand card above it on a live event while it has rows), right a ~330 px card. The cancelled Callout spans both.
- **The right card** merges About and Sign-up: two halves under a hairline, each heading at the card's heading size with its
  own pencil (the pencil opens the same windows as today: `EventWindow`, and the questions sub-page from Edit). Facts as
  drawn: When, Where, Shown to, Public page (Copy link; the path itself may go). Sign-up: Taking, Spots, Questions (None +
  Edit). Field time and Listed on keep their rows when present. Cancel this event and Delete at the foot (Cancel absent on a
  cancelled event). A Club-staff event (no sign-ups) has no Sign-up half.
- **Phone (≤640):** no grid. The event is two `ClubRow`s ("About the banquet" with its day and place; "Sign-up" with taking
  and spots left) that open a read window of that half with its pencil; then Who's coming with its figures as rows.
- The free event, the staff event and the cancelled event each get a check at a desk and a phone.
- `npm run check:layout --changed` on the event page (dev server, the few screens touched), `verify:changed`, typecheck.
- A short owner walk (or extend Session 1's) for the layout at desk and phone. Offer `/review` and `/docs`.

## Every session's handoff
- Commit only on the owner's yes; explicit paths; `git show --stat HEAD`.
- The board line (`docs/agents/strategy/OWNER_BRIEF_PROJECTS.json`) for Board Ready changes in the same commit, replacing
  the old text.
- Give `/release` the migration and say it ships regardless of the paid-events switch (the constraint and the function
  bodies are live code on production even while paid events are closed).
