# Sponsorship deals on several places — build prompt

> Written 2026-12-04, after the drawing and its rulings (owner: "i agree with your recommendations … get me the build
> prompt"). **Three sessions, in order**, each pasted into a fresh chat (`/clear` first):
> - **A** (Opus): *"Read and follow docs/projects/active/SPONSOR_DEAL_SEVERAL_PLACES_BUILD_PROMPT.md — Session A"*
> - **B** and **C** the same way.
>
> Plan: [SPONSOR_DEAL_SEVERAL_PLACES_PLAN.md](SPONSOR_DEAL_SEVERAL_PLACES_PLAN.md) (§1 rulings 1–2, §2 asks P1–P6 RULED
> all A, §3 the UX, §4 the build outline, Progress for the `/design` changes). PM brief beside it. Project: Board Ready
> (board line `board-ready`; status lives on the board).
> **The drawing is the spec:** `SPONSOR_DEAL_SEVERAL_PLACES_DRAWINGS.html`,
> https://claude.ai/artifact/Rw84SiRMR55XFXbTP4VB7z (version 2, after `/design`). Tab 2 is the package, 3 Offer a deal
> (with the phone sheet), 4 the deal page, Change this deal and the Deals tab, 5 the link and the invoice, 6 a place
> deleted, the last day and Offer again, 7 the asks. Each numbered marker opens a note that is part of the spec.
> Where this prompt and the plan differ, the plan wins; where the plan and the CODE differ, the code wins — say so out
> loud before building on it. Every file:line below came from a census on 2026-12-04; re-open the ones you build on.

## ⛔ Start conditions (every session)

1. Plan §2 reads "RULED 2026-12-04: all A". If not, stop and tell the owner.
2. **Mockups are done and ruled** (the drawing above). Build to it; anything you would draw differently goes to the owner
   as a question before you build it, never as a quiet change.
3. **Other sessions share this working copy and the dev branch.** Commit your lines through a private index
   (`reference_partial_commit_shared_tree.md` in auto-memory), never `git add -A`. The plan, the board, the dictionary
   and `MANUAL_PROD_STEPS.json` are shared files: commit only your hunks. **No commit without the owner's word. Applying a
   migration to dev needs the owner's word in that session.**
4. **A one-place package and a one-place deal must look and behave exactly as today** on every screen, email and PDF.
   Every session adds a test that proves it for what it touched.

## What the owner ruled (build exactly this)

- **Ruling 1:** one price per package covers every place in it. No per-place price, no split.
- **Ruling 2:** a deal with several places uses **ONE** slot of How many (Full stays counted per deal, as today).
- **P1 A:** the package's "For" becomes **"Shows on"**: one field per place (each a kind from the same five), the same
  kind may repeat, "+ Add a place", the last field has no ✕, "The club" at most once, at most 10, order as added.
- **P2 A:** a deal starts with the package's places; the club may add or take off places for this business. The amount
  never moves by itself.
- **P3 A:** one Shows until for the whole deal. Picking an event fills it in **only when every place on the deal is an
  event** (today `endsOnAfterPick` fills it on any event pick; a typed day or a package's own day is still never
  overwritten).
- **P4 A:** a place deleted while the business's link takes the form (`linkTakesForm`): the link **pauses** (the shipped
  closed style, one sentence), and the deal page's existing state callout names the gone place with ONE action, "Change
  this deal". It opens again by itself once every place exists. Withdraw stays where it is. A paid or invoiced deal is
  not paused (today's link only closes while it takes the form, `lib/sponsor-deal-view.ts:181-182`); its gone place's
  logo simply goes, as today.
- **P5 A:** the invoice line is "Sponsorship: {package} · {period}" with one logo bullet per place, then the items.
- **P6 A:** wherever ONE line names a deal's places (Deals "Shows on", the deal bar, Packages "Taken by", the ledger
  description, the Deals phone caption): one or two names, then "3 places" (`placesSaid`, `lib/club-sponsorships.ts:229`).
  The deal page, the link, the email and the invoice always list every place.

### Build rules from the `/design` review (not asks)

- **Windows are 640 px** (KitDialog `medium`), **fields 36 px on a desk, 44 px at ≤768**. Draw nothing new outside the kit.
- **The place rows are the permit blocks' pattern** (`components/admin/kit/club/PermitWindows.tsx:437-497`,
  `Permits.module.css:101-130, 245-256`): a labelled field, a plain 15 px ✕ (`X` icon) beside it, 44 px on touch and on
  the field's own line on a phone, a "+ Add …" door with a Plus icon under the list. This is the pattern's **third**
  use: **lift `blockRemove` / `addDoor` into one shared club-kit component** (the "shared component over shared class"
  ruling) and move Permits onto it in the same session, with no visible change to Permits. Never a ClubRowList with a
  side column.
- **"The club" is plain text** ("Your home page"), the shipped `placeFixed` look, never a dashed box.
- **Taken:** each place's own grey hint "Taken: {name}, invoiced" (`takenWords`); the shipped rule sentence ("A taken
  place can still be picked. It warns, and never blocks: some clubs sell two team sponsors.") **once** under the list.
- **Errors:** the shipped "Pick where it shows." under the empty place. No new error words.
- **The deal page:** Change this deal stays the ✎ in The deal's head; facts stay `pageFacts`; Delivery keeps its title,
  "{n} of {m} delivered" and native checkboxes; the logo line's hint stays hidden on a phone.
- **Offer again** asks in place only for a place it cannot match, as a single place does today; one-deal "Offer again…"
  fills the Offer window with a "Last year: …" hint under each place.
- **One lime action per screen.** The P4 callout's one action is the only new button.

## Read first (delegate broad reading to a helper; open the lines a conclusion turns on yourself)

- The drawing (every tab and marker note), the plan, `docs/agents/db/DATA_DICTIONARY.md` §`club_sponsor_places` (~8419),
  §`club_sponsorship_packages` (~8474), §`club_sponsor_deals` (~8530).
- Migrations: 525 (places table ~78-115, packages `place_kind` ~123), 526 (deal place columns 52-57, CHECK
  `club_sponsor_deals_target` 104, `club_sponsor_places_one_per_deal` 179), 528 (the money guard), 531 (live
  `club_sponsor_deal_pay`, ledger words ~249), 533 (live `club_sponsor_card_land`, ~185), 595 (event kind, the three
  place-kind CHECKs ~21-23, 129-131).
- `lib/club-sponsorship-deals.ts` (`ClubDeal` 87-91, `dealPlaceUp` 183, `holdsPlace` 195, `takenOf` 215, `dealHolds` 227,
  `holdersOf` 231, `parseOfferInput` 322-377), `lib/club-sponsorship-deals-server.ts` (read 36-63, `createDeal` 396-404,
  `changeDealPlace` 490-496, `withdrawDeal` 574, `syncDealPlace` 604-623, `publishDealLogo` 626), `lib/club-sponsorship-deal-actions.ts`
  (`findTarget` 56-63, `dealPlaceLabel` 69-74), `lib/club-sponsorship-offer-again*.ts`, `lib/sponsor-deal-view.ts`,
  `lib/sponsor-link-words.ts` (`logoBullet` 10-17), `lib/club-sponsor-invoice.ts` (357-362, 418), `lib/club-sponsorship-deal-words.ts`,
  `lib/club-sponsorships-words.ts` (package words 56-133), `lib/club-sponsorships.ts` (`placesSaid` 229,
  `tournamentCardOwnsDetails` 187), `lib/online-payment-landing.ts` (~2273, ~2357 call `syncDealPlace`).
- Components: `components/admin/kit/club/sponsorships/` (`PackageWindow.tsx`, `PackagesScreen.tsx`, `OfferDealWindow.tsx`,
  `DealScreen.tsx` incl. `DealEditWindow` 560-640, `DealsList.tsx`, `OfferAgainWindow.tsx`, `deals-api.ts`, `places.ts`),
  `components/public/SponsorDealContent.tsx`.
- Routes: `app/api/admin/sponsorships/route.ts`, `…/packages/[packageId]/route.ts`, `…/deals/route.ts`,
  `…/deals/[dealId]/route.ts`, `…/deals/offer-again/route.ts`, `app/api/public/sponsorship/[token]/route.ts` and `/pay`.

## Session A — storage, the ledger words, the package

1. **The migration**, numbered after the highest in `supabase/migrations/` at commit time (597 when written). `/db` reads
   it before it is applied, with a rolled-back dry run on dev. Re-verify every column against the live schema (snapshots
   or `information_schema`), never the migration files.
   - `club_sponsorship_packages.places`: an ordered jsonb array of kinds, 1–10 long, each one of the five (the same
     list as the three `*_place_kind_check` CHECKs of mig 595, kept in step), at most one `club`. Backfill
     `[place_kind]`. **Keep `place_kind`** (kept equal to `places[0]` by the write path) until every reader has moved;
     its drop is a later migration, not this one.
   - **`club_sponsor_deal_places`**: `deal_id` (FK cascade), `org_id`, `position`, `place_kind`, `target_id` (null only
     for `club`), `target_name` (the name as picked), unique (deal_id, place_kind, target_id) with nulls not distinct,
     every FK indexed, the same place-kind CHECK. Service-role only (RLS on, no policies, revoke from anon and
     authenticated, grant to service_role; the migration-grants guard checks it). Backfill one row per existing deal
     from its scalar columns. Keep the deal's scalar columns filled from position 0 until every reader has moved.
   - `club_sponsor_places`: drop `club_sponsor_places_one_per_deal`; add a unique (deal_id, kind, target_id) where
     deal_id is not null, nulls not distinct.
   - **The ledger description** in `club_sponsor_deal_pay` (live in 531) and `club_sponsor_card_land` (live in 533):
     `{business} · {package}, {places}` with P6's short form from the new table, still `left(…, 200)`. Recreate each
     function from its **live** definition (`pg_get_functiondef` on dev), changing only that expression; the money
     guard's flag handling must be byte-for-byte unchanged. A diff of old and new definitions goes in the session report.
   - Same unit: `DATA_DICTIONARY.md` (the new table, `places`, the index swap, the ledger words), `npm run refresh:snapshots`,
     `npm run check:dictionary`; the production step in `supabase/migrations/MANUAL_PROD_STEPS.json`.
2. **`syncDealPlace` becomes a set-diff** by (kind, target) over the deal's places: insert the missing, update `ends_on`
   on the kept, delete the gone. `maybeSingle()` (line 607) errors on a second row today. Publish the logo once per deal.
   **Never insert a place whose target no longer exists** (an existing gap: a target's delete trigger removes the row and
   a later sync re-inserts it). Every caller (payment, card landing, item tick, place change, state change) goes through
   it unchanged.
3. **The package, server:** `parsePackageInput` takes `places` (validation as above, words in `club-sponsorships-words.ts`:
   "Pick at least one place." is NOT needed, the last field has no ✕; "The club can be on a package once." and "A package
   shows on 10 places at most." are DRAFT for `/marketing`). The PATCH route merges as today.
4. **The package window and Packages tab** (drawing tab 2), from the shared field-row component: the "Shows on" fields,
   "+ Add a place", the hint (one place: today's `forHint`; several: "Each deal picks which {division and which
   tournament}. A change here applies to new offers only."), the logo switch hint joined from the per-kind words
   (tournament keeps "at the foot of the tournament's Overview"), the read view's Shows on lines, "Taken by" captions
   "{band} · {places}" (P6). Packages tab: heading "For" → **"Shows on"** (`colFor`; check `check:spelling` and every
   `data-label`), cell and phone caption by P6, the grey row caption "Logo on 3 places" when there are 3+.
5. **Lift the field-row pattern** into the shared club kit and move Permits onto it (no visible change to Permits;
   `check:layout --changed` on the permit window proves it).
6. **Tests:** the migration's backfill (every deal one row, every package one kind); `syncDealPlace` with 1, 3, a removed
   and a deleted-target place; a one-place package's words exactly as today; `parsePackageInput` limits;
   `board-ready-stage6-sponsorships.test.ts` and the SQL fixture `tests/sql/club-sponsor-event-fixture.sql` updated, not
   loosened.

## Session B — offering and changing a deal

1. **Server:** `OfferInput` and `NewDeal` take an ordered list of places; `parseOfferInput` returns it; `findTarget`
   checks each place is one of the club's live targets **and the club's own** (org-scoped; `targetExists` in
   `sponsor-deal-view.ts:159-160` is not scoped by org today — fix it here). `createDeal` writes the deal and its place
   rows in one transaction (a database function if the client cannot). The POST and PATCH deal routes and
   `changeDealPlace` take the list. A place list differing from the package's is allowed (P2). The money guard is
   untouched: changing places never changes money.
2. **Holds:** `dealHolds` returns one hold per place; `holdersOf` matches a single (kind, target) across them; `takenOf`
   and Full stay per deal (ruling 2: one slot). `takenHint` (division only today) works per division field.
3. **The Offer window** (drawing tab 3): a one-place package keeps today's two-column Package | Shows on plus the "+ Add
   a place" door; a several-place package puts Shows on under Package as fields labelled by kind, in the package's
   order. "+ Add a place" opens `SublinedChoice variant="menu"` with the five kinds ("The club" disabled, sub "Already on
   this deal"); picking a kind adds an empty field. Changed from the package's set: the quiet line "Changed for this
   business. {Package} comes with {places}." (DRAFT). Picking a package resets the list to its places (today it clears
   the one target and resets amount and Shows until). P3's event rule in `endsOnAfterPick` (`places.ts:25-29`).
   Phone: the existing full-screen sheet, each ✕ 44 px on its field's line, deskOnly hints hidden as today.
4. **Change this deal** (`DealEditWindow`, drawing tab 4): the same fields, Shows until, Cancel + Done; a gone place's
   field shows "Deleted. Take it off this deal, or pick another {kind}." (DRAFT; replaces `targetGone`'s single-place
   words for this case). Allowed in the same states as today.
5. **Offer again:** `resolvePlace` / `placeForPress` / `AgainPlace` / `OfferPrefill` carry a list; each place is matched
   to this year's by the shipped rule (`nameWithoutYear`); the batch row's caption names the matched places (P6 short
   form) and asks in place only for an unmatched one, with "Last year: …"; `notReplaced` and `lastTeam` work per place;
   the one-deal "Offer again…" prefills the Offer window with a "Last year: …" hint under each place. The batch POST
   takes a list per row.
6. **Tests:** `board-ready-stage6-deals`, `-full`, `-offer-again`, `club-sponsor-event-place` each gain a several-places
   case beside their one-place case (update their source regexes to the new shapes, never delete one); a cross-club
   target is refused; a three-place deal takes one slot; Taken per place.

## Session C — what it prints, the paused link, and the close

**Carried from Session B (committed 2026-12-04; read the plan's Progress entry first — it lists five calls B made out
loud, still open for the owner to overturn):** a deal's places are written only through mig 600's two functions (on dev;
prod pending in MANUAL_PROD_STEPS.json, before the promote). The link and its submit already ask `placesExist` (every
place, org-scoped) and still answer the old closed view when one is gone — C swaps that for the paused view (item 3). The
place fields live in `DealPlaceFields.tsx` (Offer a deal and Change this deal); `D.deal.placeGone(kind)` is already the
P4 field words, reuse it for the deal page's gone-place line. `targetExists` is gone. Still on the FIRST place only, and
C's to move: the deal page's facts and bar line, the Deals list, the offer email's items (`club-sponsorship-offer-send.ts`
~105), the link, the invoice and the Stripe line names.

1. **Words** (one home each, `/marketing` once on every new or DRAFT word): `DEAL_WORDS.email.title` (several places:
   the package name alone), `placeLabel` / `dealPlaceLabel` (P6), `showsOnSub` per place, `logoWhere` joined for the
   logo hint, the refund window's `endsDeal(place)` ("…comes down from your home page, U11 division and …" or "3
   places"), `dealBullets` / `logoBullet` one bullet per place, the offer email's `logoRead` items, the Stripe line names
   (`[token]/route.ts:163`, `/pay/route.ts:57`).
2. **Screens:** the deal page (The deal's Shows on lines, the logo hint, the bar detail line), the Deals list cell and
   phone caption (P6; the caption stays four items, the pre-existing excess is out of scope and noted in the plan).
3. **The link:** the heading and bullets (drawing tab 5); **the pause (P4):** while `linkTakesForm` and any place's
   target is gone, a new closed view "{Club} is changing this offer. Open this link again later, or contact {Club}."
   (DRAFT), on the page and on the public submit route (`[token]/route.ts:56`); the deal page's state callout gets the
   gone-place text with the one "Change this deal" action, ranked below the callouts that already take precedence
   (finish a refund, copy the link, record, send the invoice). Check the callout's precedence order with the owner if it
   is not obvious from the code.
4. **The invoice, receipt and credit note** (`club-sponsor-invoice.ts:357-362, 418`): P5 A. **`/accounting` reads this
   before hand-off** (it changes what an invoice and the ledger say; amount and tax do not change). Bring it two
   questions: (a) changing a deal's places after the invoice is issued — today the PDF is rebuilt from the deal, so the
   places on an issued invoice would change: is that acceptable, or does it need the revised-invoice path; (b) the
   credit note's description for a several-place deal.
5. **Help:** `/docs` on the Sponsorships packages and deals articles (`lib/help-content/`): "For" is now "Shows on", a
   package and a deal can have several places, one price, one slot.
6. **Tests:** `public-tournament-sponsors-section.test.ts` (logo words) and the link and invoice words for 1 and 3
   places; the pause on the page and the submit route; a one-place deal's email, link and PDF unchanged.

## Session C close — the gates, then the commit

`/design` on the built screens against the drawing, `/simplify` across the whole diff (A to C), `/review` (high risk:
a migration that rewrites two money functions, a new table, a public route's states), `/accounting` (above), `/docs`.
`/legal` is not needed: nothing new is collected or promised; say so in the report. Apply what they find. **Restart the
dev server** (new files, shared modules), then `check:layout --changed` on the package window, Offer a deal (desk and
phone), the deal page and the permit window.

**Walk owed (one, covering A to C), written per `feedback_qa_walkthroughs_as_checkable_artifacts`, 20–50 boxes, exact
fixture logins:** a one-place package and deal unchanged; make Gold with three places; offer it with a taken
tournament (warns); take one off and add one for this business; send; the business's link and email list each place;
pay by cheque; the logo shows on the home page, the division's schedule and the tournament's Overview; the Deals and
Packages lists say "3 places" and Gold reads "1 of 2"; delete an event that is on an open offer: the link pauses, the
callout's Change this deal fixes it, the link opens; Offer again next year; a deal made before the change reads as before.

**Promote note:** the migration goes to production **before** the promote (it rewrites two money functions; the old
code still reads the scalar columns, which stay filled). The later migration that drops `place_kind` and the deal's
scalar place columns waits one release. Board line: replace the Board Ready "next" text in the same commit as the work.
