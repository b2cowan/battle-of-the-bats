# Sponsorship deals on several places — plan

**Project:** Board Ready (board line `board-ready`), a follow-up to Stage 6 Sponsorships.
**PM brief:** [SPONSOR_DEAL_SEVERAL_PLACES_PM_BRIEF.md](SPONSOR_DEAL_SEVERAL_PLACES_PM_BRIEF.md)
**Drawing:** `SPONSOR_DEAL_SEVERAL_PLACES_DRAWINGS.html` (published as an Artifact; asks P1–P6 on its last tab)
**State:** planned and drawn 2026-12-04; Session A committed 2026-12-04; Session B committed 2026-12-04; Session C built and through its gates 2026-12-04 (see Progress); owner walk §626.

## 0. Why

A club's biggest sponsors buy more than one spot: the home page, a division and the spring tournament, for one cheque.
Today the product can't say that. A package names **one kind** of place (Board Ready Stage 6, ask 6) and a deal holds
**exactly one** place (the database refuses a second). The club's only workarounds are two deals (two invoices for one
cheque, and two "Taken" slots) or a hand-typed place on the Sponsors tab, which carries no money, no last day from the
deal and no checklist.

The public side already copes. A business with several places shows on each of them, and the Sponsors tab, About, the
counting and the report all work per business, not per deal. What has to change is the deal side: the package, the
offer, the deal page, the link, the invoice and the words.

## 1. Owner rulings (2026-12-04, in this session)

1. **One price per package covers every place in it.** There is no per-place price and no split of the amount.
2. **A deal with several places uses ONE slot** of the package's "How many". (Full is already counted per deal, so this
   is how the count works today.)
3. **How a package says which places it comes with** is to be seen in the drawing before it is ruled (ask P1).

## 2. Asks P1–P6 — RULED 2026-12-04: all A (owner: "i agree with your recommendations … get me the build prompt")

| Ask | Question | Ruled |
|---|---|---|
| P1 | How a package names its places | **A.** A "Shows on" list in the package window, one row per place, the same kind allowed twice ("A house-league division" ×2), "+ Add a place". It replaces the one "For" box. A package with one row reads and works exactly as today. |
| P2 | May one deal change the package's places? | **A.** The offer starts with the package's places; the club can add or take one off for this business, as it can already change the amount. The price does not move by itself. |
| P3 | Last day | **A.** One "Shows until" for the whole deal, as today. Picking an event fills it only when every place on the deal is an event. |
| P4 | A place is removed (a division deleted, an event cancelled) while the offer is open | **A.** The business's link pauses (the shipped closed-link style: one sentence, no form) and the deal page's existing callout names the gone place with ONE action, "Change this deal"; the link opens again once the place is taken off. Withdraw stays where it is. Paid deals are untouched: that place's logo simply goes, as today. |
| P5 | How the invoice names the places | **A.** The line reads "Sponsorship: {package} · {period}" and each logo place is a bullet under it, then the items. |
| P6 | Where several places read short | **A.** Wherever a single line names a deal's places (Deals list "Shows on", the deal's bar, Packages "Taken by", the ledger), use the Sponsors tab's existing rule: one or two names, then "3 places". The deal page, the link and the invoice always list every place. |

## 3. What the club sees (UX summary)

- **Package window.** "For" becomes **"Shows on"**: one field per place in the **permit blocks' pattern** (a field, a
  plain 15 px ✕ beside it, 44 px on touch, "+ Add a place" door under the list; the last field has no ✕). A new package
  has one field ("A house-league division"), so it reads as today. Each field's kind is one of the same five ("The club",
  "A house-league division", "A house-league team", "A tournament", "A club event"). "The club" once; at most 10; order
  as added, no grip. The window autosaves, so taking a place off changes only offers made after it.
  The logo switch's hint names every place ("On your home page, the division's pages and the tournament's page, from the
  day the deal is paid until its last day"). Price, How many and Shows until are unchanged.
- **Packages list.** The "For" column becomes "Shows on" and reads "A division", "The club and a tournament",
  or "3 places".
- **Offer a deal.** A **one-place package keeps today's window** (Package | Shows on side by side) plus one quiet
  "+ Add a place" door. A several-place package puts **"Shows on" under Package** as a list, in the package's order: each
  place a field labelled with its kind, its ✕ beside it. "The club" is plain text ("Your home page"), as shipped. Each
  place has its own grey "Taken: …" line; the shipped rule sentence ("A taken place can still be picked…") is said once
  under the list. "+ Add a place" opens a menu of the five kinds ("The club" greyed once on). Amount, Shows until, tax,
  the email and the footer are unchanged; an empty place shows the shipped "Pick where it shows." On a phone it is the
  existing full-screen sheet; each ✕ is 44 px on its field's line.
- **Deal page.** "Shows on" lists every place, one per line, each with its own caption. The checklist keeps ONE logo
  line, "Your logo on our website", ticked once for all places. "Change this deal" edits the list the same way the
  Offer window does.
- **Deals list.** One row per deal, as today. "Shows on" uses P6's short form.
- **The business's link, email, invoice and receipt.** The heading is the package's name. One logo bullet per place
  ("Your logo on our website's home page", "Your logo on the U11 division's pages on our website", …), then the items.
- **Offer again.** Last year's deal comes back with all its places, each matched to this year's, each with its own
  "Last year: …" line.
- **Full.** A deal is one slot however many places it holds (ruling 2). Each place still warns when someone else holds
  it.

**Who sees it.** Everyone who can open Sponsorships today, with the same powers. Nothing changes for families.

## 4. Build outline (technical)

The map behind this list was made 2026-12-04 from the code (paths are in the session's helper report; the essentials
are kept here).

### 4a. Database (one migration after the last applied one)
- `club_sponsorship_packages`: add `places` (ordered jsonb list of kinds, 1–10, at most one `club`), backfilled from
  `place_kind`; keep `place_kind` until every reader moves, then drop it in a later migration.
- New table `club_sponsor_deal_places` (deal_id, position, place_kind, target_id, target_name) with the three
  place-kind CHECK names kept in step with mig 595, unique (deal_id, place_kind, target_id), org-scoped target check.
  Backfill one row per existing deal from its scalar columns.
- `club_sponsor_places`: drop `club_sponsor_places_one_per_deal` (mig 526); add a unique (deal_id, kind, target_id).
- The ledger description in `club_sponsor_deal_pay` (live in mig 531) and `club_sponsor_card_land` (live in mig 533):
  "{business} · {package}, {places}" with P6's short form, still capped at 200.
- Data dictionary and both snapshots in the same unit of work.

### 4b. Server
- `syncDealPlace` becomes a set-diff by (kind, target). Today it reads with `maybeSingle()`, which errors on a second
  row. Publish the logo once per deal.
- `parseOfferInput`, `NewDeal`, `createDeal`, `findTarget`, the POST and PATCH deal routes and `changeDealPlace`
  take a list of places.
- `dealHolds` / `holdersOf` return one hold per place; `takenOf` and Full stay per deal.
- `targetExists` on the link and on the public submit: every place must exist, else the link pauses (P4).
- Offer again: `resolvePlace`, `placeForPress`, `notReplaced`, `lastTeam` and the batch POST carry a list.
- `tournamentCardOwnsDetails` already refuses a sponsor with 2+ places; no change.

### 4c. Words
`DEAL_WORDS.email.title`, `placeLabel`, `dealPlaceLabel`, `showsOnSub`, `logoWhere`, the refund window's
`endsDeal(place)`, `dealBullets` / `logoBullet` (one bullet per place), the package `forHint` / `logoHint` / `logoRead`
/ `logoCaption`, the invoice row and the credit note. Reuse `placesSaid` for the short form.

### 4d. Tests that pin one place today
`board-ready-stage6-deals`, `-full`, `-offer-again`, `-sponsorships`, `club-sponsor-event-place`,
`public-tournament-sponsors-section`, and the SQL fixture `club-sponsor-event-fixture.sql`. Each gets a several-places
case next to its one-place case; a one-place deal must read exactly as today.

## 5. Stages

1. **Asks ruled** — done 2026-12-04 (all A).
2. **Build prompt:** [SPONSOR_DEAL_SEVERAL_PLACES_BUILD_PROMPT.md](SPONSOR_DEAL_SEVERAL_PLACES_BUILD_PROMPT.md), three
   sessions:
   - **A — storage and the package:** the migration, backfill and ledger words; `syncDealPlace`; the package window and
     Packages tab; the shared field-row component.
   - **B — offering and changing:** the Offer window, Change this deal, the write paths, the per-place Taken holds,
     Offer again.
   - **C — what it prints and the close:** the deal page, the Deals list, the link (and its pause), the email, the
     invoice, receipt and credit note, the Stripe line; then the gates.
3. **Gates before hand-off (Session C close):** `/accounting` review (it changes what an invoice and the ledger say; the
   amount and tax rules do not change), `/design` on the built screens, `/simplify`, `/review`, `/docs`, then one owner
   walk covering all three sessions.
5. Production: the migration goes with the next promote; the old `place_kind` column drops one release later.

## 6. Risks

- **The money guard** (mig 528) blocks changes to an invoiced or paid deal's amount. Changing a paid deal's places
  does not touch money, so it stays allowed, as changing the one place is today. Check that the guard's column list
  doesn't need the new table.
- **Twenty-a-page limits** apply to typed places only; a deal's places are never refused (today's rule). A big deal
  adds to several strips at once, which is the point.
- **A tournament place on a plan without tournament sponsors:** every plan with Sponsorships passes that gate today,
  so this is a safeguard only.
- **Backfill:** every existing deal becomes a one-row list; the walk includes a deal made before the change.

## Progress

- 2026-12-04 — Planned and drawn. Rulings 1–2 recorded above; asks P1–P6 open on the drawing
  (https://claude.ai/artifact/Rw84SiRMR55XFXbTP4VB7z).
- 2026-12-04 — `/design` review applied to the drawing (version 2): true 640 px windows and 36 px fields; the place rows
  redrawn on the permit blocks' pattern (not a row list with a side column); shipped words restored where a frame
  claimed them (the taken rule sentence, "Pick where it shows.", "Delivery" / "1 of 3 delivered", the ✎ for Change this
  deal); a one-place Offer specimen and a phone sheet added; P4 uses the deal page's existing callout with one action;
  the paused link uses the shipped closed-link style; Offer again asks in place only for an unmatched place; the
  Packages heading change "For" → "Shows on" marked. **Build note:** `blockRemove` / `addDoor` live only in
  `Permits.module.css`; this is their third use, so lift them into the shared club kit rather than copying. Not in
  scope, recorded: the Deals tab's phone caption already joins four dotted items.
- 2026-12-04 — **Session A committed 2026-12-04 (owner: "run the migration then commit"); mig 599 applied to dev
  2026-12-04 (46 deals → 46 place rows, 15 packages, fixture 8/8), production pending in MANUAL_PROD_STEPS.json.**
  Mig 599 (`places` on packages, `club_sponsor_deal_places`, the public-place index swap, the ledger words through
  `club_sponsor_deal_places_said`; `club_sponsor_deal_pay` and `club_sponsor_card_land` recreated from their live
  definitions, dev = prod by md5, one line changed in each). Rolled-back dry runs on dev: 46 deals → 46 rows, 15 packages,
  no one-place ledger words changed, CHECK refusals, grants; `club-sponsor-event-fixture.sql` 8/8 with 599; a second
  apply adds nothing. **Departure, said out loud:** two TRANSITIONAL triggers the prompt did not ask for
  (`club_sponsorship_packages_places_kept`, `club_sponsor_deal_places_from_deal`) — staging runs older code against the
  dev database, and production runs the old code between the migration and the promote; that code writes only the old
  one-place columns, so without them a package it saves fails (places NOT NULL) and a deal place it changes goes stale.
  They drop with the old columns. Code: `syncDealPlace` is a set difference (`dealPlacesToSync`, pure) over the deal's
  places and never puts back a deleted target (`targetsFound`, org-scoped, now under `targetsBelong` too); `ClubDeal.places`
  read from the new table; the package window's "Shows on" list and the Packages tab ("Shows on" heading, P6 cell, "Logo
  on 3 places"); "Taken by" reads "{band} · {places}"; the permit pattern lifted into `components/admin/kit/club/FieldRows.tsx`
  (Permits moved onto it). Two-place ledger and Taken-by words use the club side's labels ("U11 division", "Your home
  page"); one place reads exactly as before. Tests: `tests/unit/sponsor-deal-several-places.test.ts` (new) and the
  updated stage-6, event-place and permit tests, 335 pass. Still owed (carried to Session C's close, where the prompt
  runs it for every screen): restart the dev server, then `check:layout --changed` on the package window and the permit
  window (proof that Permits did not move).
- 2026-12-04 — **Session B committed 2026-12-04 (owner: "yes to both"; offering and changing a deal).** Mig 600 (three functions, no table change):
  `club_sponsor_deal_offer` writes a deal and its places in one transaction, `club_sponsor_deal_places_set` changes a deal's
  places and last day (any state but withdrawn, never money); rolled-back dry run on dev 11/11 (after /db-style review: reload line added, the place writer checks the deal is the club's), applied to dev 2026-12-04
  (owner yes); production pending in MANUAL_PROD_STEPS.json (before the promote). Code: `OfferInput.places` /
  `parsePlacesInput` (1–10, the same place kept once), `findPlaces` (each the club's own: a new place live, one the deal holds
  may stay though finished, a deleted one never), `dealHolds` one hold per place (Full stays per deal), `placesExist` on the
  link and its submit (org-scoped through `targetsFound`; `targetExists` looked a division, team or tournament up by id
  alone), Offer again rows carry `places` (`againPlacesOf`, `placesForPress`, the batch POST's `targetIds`), the one-deal
  fill's `places` with "Last year: …" each. Screens: `DealPlaceFields.tsx` shared by Offer a deal and Change this deal
  (`PlaceSingle` = the shipped one-place field per window, `PlaceList` = the several-place list on FieldRows, `AddPlaceMenu`
  = "+ Add a place" through `SublinedChoice variant="menu"`, which gained `leading` / `caret` for a door-shaped trigger);
  Offer again asks per unmatched place. **Calls made out loud, for the owner to overturn:** (1) Change this deal keeps its
  amount and tax switch, though the drawing's window shows only places and Shows until (its note "the amount is never changed
  here" read as P2's "places never move the amount" — removing a shipped control was never ruled); (2) a one-place CLUB deal's
  Change this deal now shows "Shows on · Your home page" so the "+ Add a place" door has something to sit under (it showed no
  place before); (3) Offer again offers last year's deal's places (plan §3), except a one-place deal on a one-place package,
  which keeps the rule from before (the package's current kind); (4) the Offer again caption keeps "Your home page"
  capitalised, as the Deals list does, where the drawing wrote "your home page"; (5) Change this deal no longer refuses a
  last-day change on a deal whose division's season has finished (the old one-place check demanded a live place even to keep
  it — a defect found on the way, fixed by `findPlaces`' "held" rule). Tests: the Session B section of
  `sponsor-deal-several-places.test.ts` and several-place cases in `-deals` (parser, findPlaces, the link check), `-full`
  (one slot, Taken per place), `-offer-again` (rows, matching, the press), `club-sponsor-event-place` (P3 A).
- 2026-12-04 — **Session C built 2026-12-04 (what it prints, the paused link, the close).** No migration. **Owner calls in this
  session:** (1) a ONE-place open offer whose place is deleted pauses too (the old "This offer was withdrawn" page was false;
  Change this deal can now re-pick its place); (2) the deal page's paused callout ranks below a refund to finish, withdrawn, an
  unrecorded card payment and a lapsed offer, and ABOVE everything else, its one lime "Change this deal" outranking Copy the
  link and Send the invoice. Code: `dealHeadPlace` (the heading's place: a one-place non-club deal's, else none), `logoBullets`
  / `dealBullets` (a logo bullet per place) feed the link, the offer email (one place keeps `logoRead`), the invoice / receipt /
  credit note (`placeName` = `dealHeadPlace`, so several read "Sponsorship: Gold · {period}") and both Stripe line names;
  `placeLabel` / `placesLabel` (P6, one home in the rules file; Taken by, Deals cell and phone caption, the deal bar);
  `endsDealWords` (refund window); `logoWhereAll` (logo hint). The link's closed view gained `paused` (only an offer the club
  can change: never a lapsed one); the deal GET returns `gone` from the link's own `targetsFound` check, so the deal page's
  callout, its Shows on lines ("Deleted. Take it off this deal, or pick another …" / "Deleted. Pick another …") and Change this
  deal never disagree with the link; while paused, Email the offer and Send the link again are hidden. Found on the way: the
  deal page's old "removed" line tested a column a delete never empties, so it could never show (replaced). Gates:
  `/accounting` (no change needed; owner question: freeze an issued invoice's words, since a places change rebuilds the PDF —
  pre-existing for one place; `CLUB_SPONSOR_INVOICE_REVIEW.md` addendum 2026-12-04), `/docs` (Sponsorships help: "Shows on",
  one price, one slot, a new "A deal on several places" page), `/simplify` (four lenses; the shared label, one "Deleted"
  sentence, server-side `gone`, two reads in parallel), `/review` high-risk (four lenses; four fixed: a no-op place change
  said "saved", a lapsed offer could pause, "take them off" when every place had gone, emailing a paused link), `/design`
  (see below). `/legal` not needed: nothing new collected or promised. Not run: `check:layout` (the UAT fixture is
  mid-onboarding and the probe sign-in has lapsed; its repair signs every session out, so it waits for the owner's word).
  **Open for the owner** (on the walk's calls card): the issued-invoice freeze; a staff-only event on a deal is not "deleted"
  (the link stays open) yet Change this deal refuses to save with it; Session B's five calls. Out of scope, recorded: the Deals
  phone caption still joins four items.
- 2026-12-05 — **Walk §626 PASSED 50 of 50; seven calls answered, all the recommended answer.** Calls 3–7 (Session B's five) stand as built.
  **Two rulings still to build:** (1) an issued invoice keeps the places it was issued with when the deal's places change later
  (`/accounting`; `CLUB_SPONSOR_INVOICE_REVIEW.md` addendum 2026-12-04); (2) a staff-only event on a deal is treated like a deleted
  one — the business's link pauses and the deal page's callout names it. Neither is built; build-now or in-the-project is the owner's call.
- 2026-12-05 — **Both rulings built (owner: "go ahead and build those 2 rulings").** (1) **Mig 603** (dev 2026-12-05): `club_sponsor_deals.invoice_places`,
  copied by `club_sponsor_deal_places_set` the first time an invoiced deal's places change (no backfill, no issuing function touched);
  the invoice PDF and receipt read it first (`deal.invoicedPlaces ?? deal.places`); the link, offer email, deal page and lists stay on
  the deal's places. **Call made out loud:** a revised invoice is a new paper, so `reviseDealInvoice` clears the kept places and the
  revised copy lists the places as they are then (`CLUB_SPONSOR_INVOICE_REVIEW.md` addendum "Answered and built 2026-12-05"). (2) A deal's
  place check (`dealPlacesFound`) now also needs an event shown to everyone, so a staff-only event pauses the link like a deleted one; the
  deal read gained `staffOnly` (the gone places that still exist) so the callout reads "is shown to club staff only", "Change this deal"
  hints "Shown to club staff only. Show it to everyone, or take it off this deal.", and the link's pause lifts when the event is shown
  to everyone again. The club-wide sponsor save check (`targetsBelong`) is unchanged. Production: mig 603 after 599 and 600, before the promote.
  Tests: two new blocks in `sponsor-deal-several-places.test.ts`. Help: two notes on "A deal on several places". No re-walk (owner, 2026-12-05). **Committed `b80d5f973`** (reviewed first: no defect found; the commit left out another session's `PlacePicker` change in `DealPlaceFields.tsx`).
