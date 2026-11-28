# Public tournament pages · Sponsors — build prompt

**Written 2026-11-27** from the ruled drawing (https://claude.ai/artifact/SQ1tENdWT4PD4H3zGA21gP, source
`PUBLIC_TOURNAMENT_SPONSORS_DRAWINGS.html`; all nine asks ruled A on 2026-11-27, recorded in
`PUBLIC_TOURNAMENT_SITE_REVIEW_PLAN.md` §7a). **The whole-screen drawings are the spec.** Read §7a and the drawing's
nine tabs before Part 1. Four sessions, a `/clear` between each. Every part starts with the plain-language UX summary
(AGENCY_RULES) and ends with no commit until the owner says so.

## What already ships (do not rebuild)

- **One sponsor list per organization, with places** (Board Ready Stage 6): a sponsor has places; a place is a kind
  (`club | division | team | tournament`), which one, and an inclusive last day; a typed place or a deal's place. The
  `tournament` kind is stored and chosen today (Sponsors tab's "Shows on", the Offer window, the deal page), but **no
  public tournament page reads it**. Model, limits and helpers: `lib/club-sponsorships.ts` (`placeShowing`,
  `SPONSOR_LIST_MAX` 100, `HOME_STRIP_MAX` 20), `lib/club-sponsorships-server.ts` (`publicSponsorsFor` — already filters
  tournament places out of the About list unless the org's plan has `advanced_tournament_branding`), dictionary
  `docs/agents/db/DATA_DICTIONARY.md` (`club_sponsors`, `club_sponsor_places`).
- **The club home strip** `components/public/ClubSponsors.tsx` (`ClubSponsorStrip`) + `ClubSponsors.module.css`: the
  recipe the tournament strip IS (ruled "the club strip itself").
- **The Sponsors tab and window** `components/admin/kit/club/sponsorships/SponsorsScreen.tsx`, `SponsorWindow.tsx`,
  `places.ts`, `BusinessPicker.tsx` (the Offer window's business field); words `lib/club-sponsorships-words.ts`.
- **The home limit's enforcement**, the pattern for the tournament limit: `app/api/admin/sponsorships/sponsors/route.ts:30`
  and `[sponsorId]/route.ts:46` refuse a typed club place past 20 (`errHomeFull`); the strip slices at 20 on display.
- **The gate:** `advanced_tournament_branding` (`lib/plan-features.ts:109`, minimum Tournament Plus; League Plus and
  both Club bands carry it). The org's plan decides; no new key (`BUSINESS_DECISIONS.md` 2026-11-22).
- **The tournament Overview:** `components/public/TournamentHomeContent.tsx` (the one loader; the admin preview uses it
  with `isPreview`), `components/public/TournamentOverview.tsx` (parts in `main`/`side` arrays per moment, ~line 188),
  `PublicParts.module.css` (`.cols` two columns from 1,200 px), `PublicHostCard.tsx` (how a preview switches links off).
- **The tournament's Public site page:** `app/[orgSlug]/admin/tournaments/branding/page.tsx` (Pages, Look, Logo;
  `PlanLockLine` on a free event; needs `manage_branding`).
- **The control:** `manage_branding`, labelled "Manage tournament branding" in `ManageMemberDialog.tsx`
  `TOURNAMENT_CONTROLS` (~line 63); on for owner/admin, off for staff (`lib/roles.ts`). Tournament ticks under it limit
  which tournaments a person opens.

## Part 1 — The strip on the Overview (read path only)

1. One server helper: **a tournament's sponsors now** — places of kind `tournament` whose target is this tournament,
   showing today by `placeShowing` (org time zone, inclusive), in the list's position order, **at most 20**, and none
   at all unless the org's plan has `advanced_tournament_branding`. Same shape `ClubSponsorStrip` takes. A finished
   tournament is NOT excluded (ruling 7). Put it beside `publicSponsorsFor`; do not restate the gate or the day rule.
2. `TournamentHomeContent` loads it for every moment; `TournamentOverview` renders it **full width after `.cols`**,
   inside the page column (ruling 5), on before, game day and after. Reuse `ClubSponsorStrip`; give it the host card's
   preview switch so the admin preview renders tiles with links off. Absent when empty: no heading.
3. Check the tournament-only organization (no host card) and both looks (own colours; the club's look): the strip's
   tiles stay neutral (`--club-card`, `--club-line`) whatever the band.
4. Tests: gate off → nothing; an ended place; a 21st place → 20; a finished tournament keeps its strip; a place on
   another tournament never leaks; preview links inert. A dev fixture with a club tournament carrying ~7 sponsors (one
   with no logo, one from a deal) for the walk; record its name in this file.
5. `check:layout --changed` on the Overview at 390 and 1,280 (not a whole-product sweep on the dev server).

**Part 1 built 2026-11-27, `/simplify` + `/review` run, committed `f27339e30` on dev 2026-11-27.** The rule is `tournamentStrip` + `tournamentSponsorsShow` (the one gate, now also asked by
`publicSponsorsFor`) and `sponsorsWithoutLinks` (the preview) in `lib/club-sponsorships.ts`; the read is
`tournamentSponsorsFor` in `lib/club-sponsorships-server.ts`; `TOURNAMENT_STRIP_MAX` (= the home's 20) is the constant
Part 2's refusal uses. Tests `tests/unit/public-tournament-sponsors.test.ts`. **The walk fixture:** UAT Rep Club's
`UAT Rep Club Invitational {year}` (`/uat-rep-club/uat-rep-club-invitational-{year}`, Club plan), filled by
`node --env-file=.env.local scripts/seed-club-fixture.mjs --tournament-sponsors` (additive, re-runnable): seven on the
strip — Bronte Park Pizza, Miller Foods (also on the club home: the shared business), Oakridge Dental, Ace Sports
Supply (no logo), Milton Ford (a last day 60 days out), Cedar Ridge Landscaping (no link), Lakeview Insurance (from a
deal, "Tournament weekend partner": an offered deal with its logo line ticked, the product's own rule for a deal's
place) — and Northside Roofing, ended yesterday. Move the tournament between moments with `--tournament-games` /
`--tournament-games=finished`. Owner sign-in `uat-club-owner@uat-rep-club.local` / `UATPassword2026!`. Layout screen
`pubt-overview-sponsors` (clean at 390 and 1,280). The tournament-only case was checked from the code (the strip does
not depend on the host card); no tournament-only organization carries a sponsor until Part 3's page exists.

## Part 2 — The tournament's Sponsors section (club and tournament-only alike)

1. **Routes** scoped to one tournament (e.g. under `/api/admin/tournaments/{id}/sponsors`): read this tournament's
   part of the list; add (an existing business or a new one); change a place's last day; take a place off. The guard:
   the person has `manage_branding` **and** opens this tournament (their tournament ticks), and the org's plan has the
   gate. **Not** `module_sponsorships` (ruling 1). The org's list stays one list: a new business is a `club_sponsors`
   row whose only place is this tournament.
2. **Ruling 3 on the server:** from these routes, name/logo/link change only for a business whose only place is this
   tournament and that has no deal; otherwise refused. A deal's place is never changed here. "Take it off" removes the
   place, never the business. The list's 100 and the tournament's **20** (typed places refused with
   "This tournament shows 20 sponsors at most. Remove one, or give one a last day, first."; a deal's place warns and
   never blocks, Stage 6 ruling 6, and the strip slices) — add the 20 to the Sponsors tab's routes too, for a
   tournament place, so both doors refuse the same way.
3. **The section** on the Public site page, last, as drawn (tab 3, case "Club tournament"): heading "Sponsors", line
   "They show at the foot of this tournament's Overview, in this order.", "+ Add a sponsor" (lime), the Sponsors tab's
   rows (logo thumb, name, "Until Sun, Jun 14, 2026" / "No last day", the Deal chip), and the foot line with its door:
   "Kept in the club's Sponsorships, with the club's other sponsors." + "Sponsorships ›" only for someone who opens
   Sponsorships; tournament-only: "Kept with your other tournaments' sponsors." + "Sponsors ›". Empty state as drawn.
   **Free plan (ruling 4):** the section holds one `PlanLockLine` ("Your sponsors' logos at the foot of the Overview").
4. **The window** (tab 5): `BusinessPicker` over the org's list, each business's grey line saying where it shows now
   ("Spring Classic 2025, finished", "Not showing anywhere"), "+ New business"; a new business gets Name/Logo/Link
   (`SponsorLogoField`, shipped words); an existing one reads its logo and name with "The club's Sponsorships keeps its
   name, logo and link." (tournament-only: "Your Sponsors page keeps…" — `/marketing`); "Last day on this tournament"
   with its hint. An opened row reads first, then "Change this sponsor" (the shipped pattern), then the last day and
   "Take it off this tournament" + "It stays in the club's list." A deal row reads "From the deal · {package}" and
   offers no change. Phone: full-screen window with ←.
5. **The control's words (ruling 1):** "Manage tournament branding" → **"Manage tournament branding and sponsors"**
   everywhere it shows (Manage member, the role guide, help). Grep for the old string first (one spelling). The key is
   unchanged.

**Part 2 built 2026-11-27, `/simplify` + `/review` run, committed on dev 2026-11-27 (owner: "yes commit it, both calls
confirmed as built" — the 20-past-by-a-deal warning in the section, and a director may give an ended sponsor on a
finished tournament a later last day).** The gate is
`requireTournamentSponsors` (`lib/tournament-sponsors-auth.ts`: `manage_branding` + `module_tournaments`, the person's
tournament ticks, this organization's tournament, `tournamentSponsorsShow`; never `module_sponsorships`). Routes
`app/api/admin/tournaments/[tournamentId]/sponsors/` (GET/POST, `[sponsorId]` PATCH/DELETE, `logo` POST/DELETE — the logo
pipeline is now one module, `lib/sponsor-logo-route.ts`, behind both doors). Reads and writes
`lib/tournament-sponsors-server.ts`; the pure rows, captions and "N places" `lib/tournament-sponsors.ts`; words
`lib/tournament-sponsors-words.ts` (undrawn lines DRAFT for Part 4's `/marketing`). The 20 is `tournamentFullFor` and
ruling 7's "no new place on a finished tournament" is `arrivesOnFinishedTournament` (both in
`lib/club-sponsorships-server.ts`), asked by **both** doors — the club's Sponsors tab used to refuse a finished
tournament only in its pick list. UI `components/admin/tournament/sponsors/` (section + window), mounted last on the
Public site page and keyed by tournament. The control reads "Manage tournament branding and sponsors" (Manage member;
the help's three mentions; the role guide never named it). Dictionary meaning updated (`club_sponsors`,
`club_sponsor_places`). Tests `tests/unit/public-tournament-sponsors-section.test.ts`. Checked live on the Part 1
fixture with `.probe/tournament-sponsors-part2.mjs` (add, already, re-date, shared business refused, deal row refused,
take off keeps the business, a new business renamed, another id 404); `check:layout` clean on `admin-t-branding-look`
and `admin-t-branding-look-club`. **Calls made at build (the owner confirmed the two put to the owner, see above):** the tournament-only foot line has no
"Sponsors ›" door until Part 3 builds that page; a deal's place past 20 warns in the section (no deal-side warning
exists to copy, the home's included); a finished tournament's section offers no Add and its line is DRAFT; the picker
shows a director the organization's whole list with where each shows (the drawing's ruled design) — a coach given "Run
tournaments" holds the control too. **Left for later:** shared save/upload hooks for the two sponsor windows; the 20
moved down into the write layer (with the home's) when Part 3 adds a third door.

## Part 3 — The tournament-only organization's Sponsors page

1. A **Sponsors** item in the organization screens' short sidebar (and its phone nav and More sheet, wherever the
   org screens list Tournaments and Settings & access), between them, **only on Tournament Plus**; the page absent on
   the free plan (a direct visit lands on the Tournaments list).
2. The page is the Sponsors tab's screen and window (tab 7), with "Shows on" offering **only the org's tournaments**
   (live ones, plus one already set), no "The club", no divisions or teams, no deals. Guard: owner/admin (who change the
   org's tournaments) — confirm against `lib/roles.ts` at build and record the choice here.
3. `club_sponsors` now also holds a tournament-only organization's sponsors: update the dictionary's meaning in the
   same unit of work (`npm run check:dictionary`); decide from the snapshots whether any policy or trigger names the
   club modules. A migration only if one does.
4. `/legal` check (from §7a): the privacy policy's wording on a customer's own content covers a tournament-only
   organization's sponsors. Report; do not rewrite a policy here.

**Part 3 built 2026-11-27, `/simplify` + `/review` run, committed on dev 2026-11-27 (owner: "Commit").** **The guard, chosen at build and recorded here:** not a
role list but the control ruling 1 renamed, `manage_branding` ("Manage tournament branding and sponsors") with
`module_tournaments`, for a person **not limited to some tournaments** (no tournament ticks) — the owner and admins by
default (`lib/roles.ts`: both hold it, staff do not), so "owner/admin" in practice; a staff member given the control for
every tournament gets it too, and one limited to some tournaments keeps each tournament's own section (the list is shared by
all of them). The rule is `opensTournamentSponsorList` (pure, `lib/club-sponsorships-place.ts`: a tournament-only workspace,
Tournament side, `tournamentSponsorsShow`) and `opensTournamentSponsorListNow` (the tournament-ticks read,
`lib/tournament-sponsor-list-server.ts` after `/simplify`), asked by the sidebar in the browser with the admin layout's one
server fact (`opensEveryTournament` in the org context, so the row is right on the first paint), the page's layout (anyone
else lands on `/tournaments/manage`; a club is sent to its Sponsorships › Sponsors) and every route. **One list, one set of routes:** the sponsor list's three routes
(`/api/admin/sponsorships/sponsors` GET (new: the page's read) / POST, `[sponsorId]` PATCH / DELETE, `logo`) now ask
`requireSponsorList` — a club passes only through `opensSponsorships` (asked first, unchanged); the tournament-only door
holds every NEW place to a tournament (`placesFitTournamentList`; a place kept from a club plan the organization left is
sent back and kept). Every other Sponsorships route keeps `requireSponsorships`. So Part 2's "20 into the write layer when
Part 3 adds a third door" stays deferred: Part 3 added a second gate onto the existing door, not a third write path. **The
page** `app/[orgSlug]/admin/tournaments/sponsors/` reuses the Sponsors tab's list (`SponsorsList`, split out of
`SponsorsScreen`) and window with `tournamentsOnly`: "Shows on" lists only tournaments (ungrouped; a new sponsor starts on
the first live one; none live → it is added showing nowhere, DRAFT line), "+ Show it on another tournament too", no home
count, no deal door. **Nav:** `sponsors` in the tournament Admin group between Settings & access and Tournaments (the More
sheet), absent unless it opens; the short sidebar between Tournaments and Settings & access; in the event's shell (an
organization screen keeps the event's sidebar, as Settings & access, owner 2026-11-11) the foot's first row, above Settings
& access; the strip and the phone bar name it "Sponsors"; the tab title too. **Part 2's held door** is built: the
tournament-only foot line ends "Sponsors ›" for someone who opens the page. **Dictionary:** `club_sponsors` and
`club_sponsor_places` meaning updated; the snapshots show no policy (service role only) and no trigger that names the club
modules (the 100 cap is per organization), so **no migration**. **`/legal` (report only):** covered — the Privacy Policy
(`lib/legal-documents/privacy/2026-11-28.md` line 11, the roles table: sponsors "that a club, league, tournament or coach
puts into FieldLogicHQ"; line 75: "Clubs, leagues, tournaments and coaches use FieldLogicHQ to manage their members and
sponsors") and the Data Terms (`data-terms/2026-11-28.md` lines 8–9: they apply to "a club, league or tournament"; line 59:
"your sponsors' details" are Customer Data); nothing new is collected (the page has no contact or invoice field). One
optional word for the next policy version, an owner call with no notice needed: the §5 sponsor bullet says "a person or
family who sponsors a club" (line 93) where "a club or a tournament" would read truer. **Tests**
`tests/unit/public-tournament-sponsors-page.test.ts` (12); four guards updated to the second gate and the foot row
(`board-ready-stage6-sponsorships`, `sponsorships-switch-guard`, `admin-nav-phase2b`, `nav-standard-guard`). **Checked live**
on dev with `.probe/tournament-sponsors-part3.mjs` (owner and admin open it; coach and scorekeeper sent away; a club place
refused, a tournament place added, re-dated and removed; the club place read and deals stay 403 for this organization; a
club's own list route still answers it). **The walk fixture:** UAT Test Org (`uat-test-org`, Tournament Plus), filled by
`node --env-file=.env.local scripts/seed-tournament-only-sponsors.mjs` (additive, re-runnable): Northshore Pizza (a last day
30 days out), Summit Physio (two tournaments, no last day), Copper Kettle Diner (60 days out), Maple Lane Bakery (ended
yesterday, on the finished tournament). Owner sign-in `uat-owner@uat-test-org.local` / `UATPassword2026!`. Layout screen
`admin-t-sponsors` (clean at 361, 768 and 1,440). **New words** (DRAFT where undrawn) in `lib/tournament-sponsors-words.ts`
for Part 4's `/marketing` pass.
**`/simplify` + `/review` run 2026-11-27.** After them: the tournament-ticks rule is ONE helper (`readAssignedTournamentIds`,
`lib/api-auth.ts`, which `getAuthContextWithScope` now calls) and the page's server half its own module
(`lib/tournament-sponsor-list-server.ts`, no auth resolution, so the billing-rail guard holds); the browser gets the raw fact
(`opensEveryTournament`) and asks the pure rule itself, so an upgrade to Tournament Plus shows the row on the org context's
refresh; the name "Sponsors" is spelled once (`TOURNAMENT_SPONSORS_TITLE`); a failed ticks read is a refusal on the page and
every route (it used to read as "every tournament"); the page's read names only the divisions and teams a sponsor already
shows on. Guards updated deliberately: the billing rail's page-layer list, the portal-tag census, the tab title's org rows,
the help topic census (`sponsors`: its guide is Part 4's `/docs`). **Owner question, RULED 2026-11-27 (owner: "Go with
your recommendation"):** `getAuthContextWithScope` treated a failed ticks read as "every tournament" for every tournament
route. **Ruling: fail closed** — the failed read throws, and the request errors, for a non-owner on every scoped route. The
reason: a database blip that fails this read almost always fails the route's own reads too, so the error page is mostly a
cost already paid, while failing open hands a person limited to some tournaments every tournament for that request. An
owner is untouched (never read). Built as Part 4 step 0, in its own commit. **Left as found (inherited from the club's
window, low):** the picker offers a tournament another row already holds (the save then refuses it); a row added while a save
is in flight can be dropped by that save's answer; a business kept from a club plan with only a withdrawn deal is offered
Remove, which the server refuses with words that name a deal page this organization cannot open.

## Part 4 — The club list at scale, the words, the close

0. **The ticks read fails closed (ruled 2026-11-27, above; its OWN commit, before the rest).** In `lib/api-auth.ts`,
   `getAuthContextWithScope` drops the `.catch(() => null)` on `readAssignedTournamentIds` and the "known gap" comment, so a
   failed read throws for a non-owner. Then census every caller (a helper agent: ~60 routes plus `lib/admin-tournament-list.ts`,
   `lib/tournament-preview.ts`, `lib/tournament-viewer-hats.ts`, `lib/place-closure-route.ts`, `lib/tournament-sponsors-auth.ts`,
   `lib/chat-service.ts`, the scorekeeper, official and registrations routes) for any `try`/`.catch` that would turn the throw
   back into "unrestricted" or into a 401 that sends a signed-in person to the login page; fix those to an error answer.
   A guard in `tests/unit/public-tournament-sponsors-page.test.ts` (or `admin-reads-capability-guard`) asserts no `.catch` on
   that call. `npm run typecheck`, the scoped route guards, then `/review` on this step alone. No customer-visible words change.
   **Step 0 built 2026-11-27, `/review` run.** The census (88 direct calls in 65 files, 23 wrapper callers) found no catch
   that turns the throw into "unrestricted", a 401 or a login redirect; `lib/tournament-viewer-hats.ts:175` catches it into
   less access (the public chip loses its staff hat for that load) and is left so; the admin preview pages now error where a
   failed read used to open any tournament. **`/review`'s widened lens found the same fail-open in three other readers of the
   ticks, folded into this step by the owner ("fold 1–3 into step 0"):** `lib/notify.ts` (a staff member whose ticks can't be
   read is left out of that notice, logged), Manage member's save (`members/[memberId]/assignments` PUT: the new ticks go in
   first, then the others come off, then the ticks again — a half-done or raced save never leaves no rows; checked on dev
   with `.probe/ticks-save-order.mjs`), and the Members list (`api/admin/members` GET: a failed read of the ticks or the team
   groups is a 500, never "every tournament"). Guard: the step-0 block of `public-tournament-sponsors-page.test.ts`.
   **Owner question, RULED 2026-11-27 (owner: "team groups get the same ruling"): fail closed, as the tournament ticks.** The same fail-open on **team groups** (`org_member_rep_group_scopes`) — `getAuthContextWithRole`
   reads a failed read as "every group" (every `repGroupScopeGuard`, `lib/families-auth.ts`, `lib/club-sponsorships-auth.ts`);
   saving a member's groups (`members/[memberId]` PATCH ~546) deletes then inserts with neither error checked and answers
   success; `lib/online-payment-landing.ts` `sponsorshipPeople` (~2045) and the PATCH's limited-member counts (~495, 508)
   ignore their errors. The ruling: a failed read of a member's team groups is an error or less access, never every group; saving
   a member's groups never leaves no rows and never answers success on a failed write. **Built 2026-11-27 (owner: "build team
   groups now"), in its own commit:** `getAuthContextWithRole` throws on a failed group read (a census of 206 calls in 149 files
   and 13 lib wrappers found no catch that turns it into "every group", a 401 or a login; every route sits in
   `withObservability`, which rethrows it as a 500; the cost, as ruled: a group-limited person caught by a failed read sees the
   error page across the admin shell, check-in and the scorekeeper for that load, never a sign-out); the member PATCH's Families
   and Sponsorships refusals ask `limitedToSomeGroups` (throws); saving groups puts the new ones in, takes the others off,
   then puts them in again, each write checked; `sponsorshipPeople` keeps only the never-limited roles on a failed read (it runs
   while a card payment lands, so it does not throw); the permits route's team list refuses a missing answer instead of
   reading it as every group. Guard: the team-groups test in `public-tournament-sponsors-page.test.ts`. The command shapes were
   checked on dev with `.probe/groups-save-shape.mjs` (no dev member is group-limited).
1. **Ruling 8:** the Sponsors tab caption — one or two places by name ("The club and Spring Classic 2026"), three or
   more "N places", then "until …" / "no last day" (two dot items at most; `check:dot-joins`). The "Shows on" picker:
   each tournament's dates on its grey line (`places.ts:38`).
2. **Ruling 7:** a finished tournament's name reads "{name}, finished" in the caption and the window.
3. **Ruling 9:** the tournament-place words in `lib/club-sponsorships-words.ts` (lines ~69, 80, 86, 93) and the deal
   page's fact (`lib/club-sponsorship-deal-words.ts` ~238): one page. Then the one `/marketing` pass over every new
   string from Parts 1–4; `npm run check:spelling`.
4. `/simplify` (new shared helper + a second door onto the same list), then `/review`; `/docs` (Sponsorships guide,
   the tournament's Public site guide, Manage member's control, the tournament-only org's Sponsors page); the owner
   walk as a checkable artifact (20–50 steps, one action each, exact logins, fixture password `UATPassword2026!`):
   the strip in three moments on a phone and a computer, a director with and without the control, a business shared
   with the club home, the 21st sponsor, the free plan, a tournament-only org.
5. The board line and §9's Sponsors row in the same commit as the work (status wording: commit hashes, never
   "uncommitted").

**Part 4 steps 1–5 built 2026-11-27, `/marketing`, `/simplify`, `/review` and `/docs` run, committed on dev 2026-11-27 (step 0
is `d3ba26c88`).** **The one name rule:** `placeName` (`lib/club-sponsorships.ts`) now says a finished tournament as
"{name}, finished" (`tournamentName`, which the "Shows on" picker asks too); `placesSaid` / `onceEach` / `placesNamed` moved
there from `lib/tournament-sponsors.ts`, so the Sponsors tab's caption, the picker's grey line and a tournament's section say
places one way: one or two by name, three or more as "N places", a finished tournament second of two (its comma never reads
as a third place). The words every list shares are `SPONSORSHIPS_WORDS.placeSaid` (until, finished, count, and), which
`TOURNAMENT_SPONSORS_WORDS.until` reads. **Ruling 8:** the tab's caption is two items with one dot; the window's place row is
the place's name with its last day on the quiet line beneath (the old title "name · until …" broke the 2026-11-26 list
standard), built once (`placeRow`); `PlaceTargets.tournaments` carries optional `startDate`/`endDate`, read only by
`readPlaceTargets` (the picker's read), shown with `formatEventDateRange`. `places.ts` imports the library by relative
path so the node runner loads it (as `member-summary.ts`; teaching the runner `@/` is its own change). **Ruling 9:** "the
tournament’s page" in the package switch's read and hint ("At the foot of the tournament’s Overview…"), the deal page's
Shows on, the deal's delivery hint and the business's offer bullet. **`/marketing` (2026-11-27):** every DRAFT settled; four
replaced (`finished` adds "if they have one", `staysSolo` "It stays on your Sponsors page.", `noAccess` in the house form,
`planLocked` "available on Tournament Plus and above"); the unused `pickTarget` deleted. **`/docs`:** the Sponsorships guide
(`club-sponsorships-t-tournament`, the caption, the package bullet, the control in the roles section), the tournament's
Public site guide (`public-site-sponsors`, `public-site-sponsors-who`), Manage member's control, and a tournament-only
organization's page (`tournament-org-sponsors`, now the page's "?" topic; a Sponsors entry in `event-top-strip`). **Walk:**
ledger §585, https://claude.ai/artifact/2FEGjxq7p2NEzUNjocfEpq (`PUBLIC_TOURNAMENT_SPONSORS_WALK.html`, 46 steps, one call:
dates in the deal-offer window's tournament list). Fixtures: `seed-club-fixture.mjs --tournament-games=today` (game day,
added), `scripts/seed-tournament-sponsors-walk.mjs` (`fill` / `unfill` the 21st, `free` the free-plan org, owner
`uat-sponsors-free-owner@uat-test-org.local` / `UATPassword2026!`). Tests: the Part 4 block of
`public-tournament-sponsors-section.test.ts`. **Left as found (`/review`, low):** the deal-offer window and a deal's place
still list tournaments by name alone (the walk's call 1, RULED A 2026-11-27: give them the same dates, a small follow-up, not built); a member limited to some tournaments who holds Sponsorships sees
every tournament's name, and now dates, in the sponsor screens (a broader Sponsorships-scope question); `check:layout` on the
Sponsors tab and window not run (no dev server during the build).

**Walk §585 PASSED 46 of 46 on 2026-11-27** (owner paste-back, all eight walks, no notes). Parts 1–4 are built and
walked. Still open: call 1's dates in the deal-offer window and a deal's place list, and the `check:layout` run above.

**`check:layout` run 2026-11-28 (report only; no fix, no baseline change).** The sponsor window had no screen entry; two
added in their own commit `78302a6b7`: `admin-sponsorships-sponsor-window` (the club's tab, opened on Lakeview Insurance)
and `admin-t-sponsor-window` (a tournament-only org's page), each scoped to the window, opening Add a sponsor when the list
is empty (the dev tournament-only org has no sponsors, and a scope that finds no window measures the page instead, which
passed as clean on the first run). The tournament's Sponsors section on its Public site page is measured by
`admin-t-branding-look-club` / `admin-t-branding-look` (the page, after the network settles), not by an entry of its own.
**Clean:** `admin-t-sponsors`, `pubt-overview-sponsors`, `admin-t-branding-look` at 361, 768 and 1,440 (9 of 9), with the
section's uncommitted note-spacing change (`sectionNote`, another session's) in the tree. **Found:** `admin-t-sponsor-window`
@361 and @768, tap floor: the window's "Show it on another tournament too" (`SponsorWindow.tsx:220`, `css.linkButton`) is
18px tall against 44. Recommended: a touch-width `min-height: 44px` on that button, as `.archivedToggle .linkButton` and the
others in `Sponsorships.module.css` have; awaiting the owner's go. **Not run:** `admin-sponsorships-sponsors`,
`admin-sponsorships-sponsor-window`, `admin-t-branding-look-club` — the `repClubOwner` saved sign-in has expired and its
repair signs every session out (owner asked first).

**Same day, owner go ("yes to both, fix it and repair the sign-in"):** the add-place button now carries the shared
`css.touchLink` (44px at touch widths; the CSS file itself untouched, it holds another session's change), committed with
this note; sign-ins repaired (`auth-setup`, 12 of 12). Re-run of all seven screens: 19 of 21 clean, `admin-t-sponsor-window`
clean at every width (the fix holds). **New finding:** `admin-sponsorships-sponsor-window` @361 and @768, the "Deal" door on a
deal's place row (`dealDoor`, `SponsorWindow.tsx:82`, `ck.link`) is 21px tall against 44; given the same `touchLink` (owner:
"yes, fix the Deal link, commit it all"); both windows re-run clean at 361, 768 and 1,440. **Not measured by any entry:** a club sponsor's window in edit mode (it opens read-only; the add-place
button, a place's remove and Remove this sponsor show only after Edit, and Edit's toggle calls `persist()`).

**Call 1 built on dev 2026-11-28** (owner: "yes, commit it, then build the dates follow-up"). One rule,
`tournamentDates` (`lib/club-sponsorships.ts`), now feeds the "Shows on" picker and the three deal pickers: Offer a deal
(and "Offer again…" on one deal, the same window), Change this deal, and the Offer again batch window (a third list the
call did not name; included because it is where last year's and this year's event sit together). A held place's line
reads the dates, then who holds it (`placeSubLine`, `deals-api.ts`). Sponsorship help, step 2 of "Offering a deal", says
so. Sponsorship and help tests, spelling and lint pass; no browser check. Seen, not changed: Change this deal shows a
finished tournament the deal already sits on by name and dates, without "Shows on"'s ", finished" (ruling 7 named the
caption and the sponsor window).

## Out of scope (ruled)

Selling sponsorships from the tournament side; sponsors on any tournament page other than the Overview; tiers; team
sponsorships in the Coaches Portal; a club-wide "who adds tournament sponsors" rule (ruling 1 rejected it).
