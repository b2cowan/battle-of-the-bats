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

## Part 4 — The club list at scale, the words, the close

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

## Out of scope (ruled)

Selling sponsorships from the tournament side; sponsors on any tournament page other than the Overview; tiers; team
sponsorships in the Coaches Portal; a club-wide "who adds tournament sponsors" rule (ruling 1 rejected it).
