# Lighter page loads — plan

**Board id:** `page-load-cost` (status lives on the board, never here). PM brief:
[PAGE_LOAD_COST_PM_BRIEF.md](PAGE_LOAD_COST_PM_BRIEF.md).
**Opened:** 2026-12-17, from the owner's question on the stack health review: *"is it necessary to make almost a
million requests just because of pre-release checks?"* Answer: no — and the release check is only the magnifying
glass. The cost is in every page open, and real users pay it too.

## 1. What was measured (2026-12-17, read-only, staging `dev.fieldlogichq.ca` on build of `3028eacb0`+)

**The release-day spike.** Dev took 837,421 requests on 2026-12-16 against a 7-day median of 162,315. 735,000 of
them fell in one window, 16:40–18:20 local, which is exactly the layout sweep's runs (`.probe/release-2026-12-16/`
`sweep-first.log` 17:16, `sweep-run3.log` 17:54, `sweep.log` 18:15). The full sweep ran about twice (a first
attempt, then a run resumed in two parts): ~2,500 page loads. **~290 database requests and ~35 sign-in checks per
page load.** 98% came from the app's server (`supabase-js-node` 745,259 · `createServerClient` 80,243), 1% from
browsers.

**One page, opened once, held 20 s (as the sweep does).** Probe: `.probe/sweep-cost/probe.mjs` (browser side) +
`server.mjs` (the dev log service, each page's own time window; a 35 s quiet window after the last page read **0**
requests, so nothing else was mixed in).

| Page | Browser: prefetches (distinct links) | Browser: `/api` calls | Server: database requests | Server: `GET /auth/v1/user` |
|---|---|---|---|---|
| Club public home (signed out), 1440 | 24 (12) | 1 | 174 | 0 |
| Coach home, 1440 | 41 (17) | 18 | 433 | 25 |
| Coach home, 361 | 14 (7) | 16 | 320 | 25 |
| Club admin hub, 1440 | 63 (28) | 18 | 623 | 91 |

Top server reads in those windows: `org_overrides`, `organizations`, `/auth/v1/user`, `organization_members`,
`org_public_site_content` — the per-render sign-in and club lookups, not the page's own data. On the public home,
`rpc/club_event_people_coming` ran **41 times** for one page (one per event card).

**Why every prefetched link is fetched twice** (`.probe/sweep-cost/repeats.mjs`, `headers.mjs`): every prefetched
link is requested exactly twice, under a second apart, then never again — **not** the 2026-11-15 loop. Request 1
carries `next-router-segment-prefetch: /_tree` (356 bytes: the route's tree), request 2 is the `metadata-only`
prefetch (~2.8 KB). The tree request exists because `experimental.optimisticRouting: false` (`next.config.ts`, the
loop workaround, guarded by `tests/unit/prefetch-loop-guard.test.ts`) makes the first prefetch of a route ask the
server for its tree. **Both requests are full server passes**: proxy + layouts, so each pays the sign-in and club
lookups. The workaround stays (it is a framework defect workaround, owner 2026-11-15); this plan reduces how many
links prefetch, so the doubling stops mattering.

**What each server pass costs (code reading by a helper, 2026-12-17, spot-checked):**
- `getUser()` is reached through two separate request caches (`lib/api-auth.ts:138` `getSessionTwoStep`,
  `lib/supabase-server.ts:44` `getAuthUserCached`) plus the proxy (`proxy.ts:262`, admin and other non-coach pages).
  Admin page: 2 per render. Coach page: 1.
- `getAuthContext` (`lib/api-auth.ts:242`, members joined with `organizations(*)`) is **not** cached.
- `getOrganizationBySlug` in the admin layout's `generateMetadata` (`app/[orgSlug]/admin/layout.tsx:46` →
  `lib/db.ts:1629`) is **not** cached.
- `applyEntitlementGrants` (`lib/entitlement-grants.ts:97`) reads `org_overrides` with **no** cache, once for each
  organization read above — confirmed in the file.
- API routes get no `cache()` dedupe at all; each of a page's 16–18 `/api` calls redoes the sign-in, member and
  override reads.
- ⚠ The helper's line numbers are leads; the builder opens each before changing it.

## 2. Why it matters (widened)

- **Real users.** Production runs the same code. Today it is ~10,600 requests a day and nobody feels it; with clubs
  on it every page open costs 170–620 database requests and 25–90 sign-in checks. That is page speed, connection
  pressure on a 60-connection database, and auth-service volume.
- **The shared dev database.** The 12-16 sweep raised dev's p95 from 252 to 394 ms and two scheduled jobs failed
  with "job startup timeout" in the same minute.
- **Release time.** A full sweep takes ~100 minutes for ~1,250 page loads; the server work is most of it.
- **The next project multiplies it.** *Release checks on GitHub* (board `release-checks-github`) plans to run the
  layout sweep on every staging build. At today's cost that is ~350,000 requests per build.

## 3. Owner asks — RULED 2026-12-17 (owner: "sounds good, get me a prompt to build 1-3")

**Ask 1 = A** (menus load ahead on intent; in-page links unchanged). **Ask 2 = stages 1–3 together.**
**Ask 3 = no change to the health check.** Build prompt: [PAGE_LOAD_COST_BUILD_PROMPT.md](PAGE_LOAD_COST_BUILD_PROMPT.md).
The asks as they were put:

**Ask 1 — When should the app load a page ahead of time?** Today: every link on screen, as soon as it shows.
- **A (recommended):** the big menus (desktop sidebar, phone bottom bar and More sheet, workspace switcher, hub
  door tiles, admin top row) load a page ahead only when the pointer rests on a link or a finger touches it; ordinary
  in-page links keep today's behaviour. This is the pattern the framework's own guide gives for large link lists.
  Trade-off: on a phone there is no hover, so a menu tap starts loading at the touch instead of earlier — these pages
  are dynamic and the ahead-of-time load only fetched their outline anyway, so the difference is small.
- **B:** A, plus every in-page link.
- **C:** leave it; fix only the lookups (Ask 2).

**Ask 2 — Stage scope.** Build stages 1–3 now as one project (recommended), or Stage 1 alone and re-measure first.

**Ask 3 — The health check on release days (shared automation: needs your yes in that conversation, own commit).**
After this lands, a release-day spike should be much smaller. Recommend **no change to the check**: a smaller spike
that still trips red is information, not noise. Revisit only if it keeps crying wolf.

## 4. Stages

**Stage 1 — Load ahead on intent, for the menus (Ask 1).** One shared link wrapper (the framework's documented
hover-prefetch pattern: `prefetch={active ? null : false}`, `active` on pointer-enter and touch-start), used by the
navs and hub door grids only. Read `node_modules/next/dist/docs/01-app/02-guides/prefetching.md` first. Keep
`optimisticRouting: false` and its guard test. Add a unit guard so the nav components keep using the wrapper.
*Done when:* at rest, no MENU link prefetches on the four probe pages (in-page links such as the admin hub's
attention items and the public home's event cards still may; record their remaining count), and a hovered or
touched menu link prefetches once.

**Stage 2 — One lookup per server pass.** Wrap the uncached reads in React `cache()` per request (never a
module-level cache — the result is per user): `getAuthContext`, `getOrganizationBySlug`, the override read in
`applyEntitlementGrants` (keyed by org id); route both `getUser()` paths through one cache. Plan gating is money
correctness: a per-request cache only, re-read every request. *Done when:* each server pass makes one sign-in check
and one override read, and `npm run typecheck` plus the plan-gating and auth tests pass. Shared module → dev server
restart, `/review`.

**Stage 3 — The public home's "Open now" boxes.** The club home builds a sign-up box per event
(`lib/club-event-public-server.ts:47` → `readSignupBox`, `lib/club-event-signup-server.ts:78`), and each box reads
the people-coming count, the price set-up and the club card separately. Read them once for the page's events (one
count read for all event ids; the club card once). The event page's own box (`:38`, `:101`, `:116`) keeps its
per-event read. Counts stay live (ruling 5: "spots computed live"). *Done when:* the public home makes at most one
people-coming read and one club-card read per open, with the same boxes shown.

**Stage 4 (candidate, decide after re-measuring) — the page's own `/api` calls.** Coach and admin pages make 16–18
data calls on open, each a full sign-in. Options (fold into the server render; batch) are for a later ask, with
numbers from after stages 1–3.

**Stage 5 — Re-measure and record.** Re-run the probe against the same four pages; record before/after here. At the
next release, record the sweep's request total from the stack health report next to 12-16's 735,000.

*Before (2026-12-17 ~13:50 UTC, staging on `7aaca3305`, `.probe/sweep-cost/before.json` + `before-server.txt`; the probe
now also saves each page's full prefetch list):*

| Page | Prefetches (distinct) | `/api` calls | Database requests | `GET /auth/v1/user` | People-coming calls |
|---|---|---|---|---|---|
| Club public home, 1440 | 24 (12) | 1 | 154 | 0 | 41 |
| Coach home, 1440 | 38 (17) | 18 | 436 | 25 | — |
| Coach home, 361 | 22 (9) | 18 | 419 | 25 | — |
| Club admin hub, 1440 | 63 (28) | 18 | 661 | 95 | — |

*After (2026-12-18, staging build 481 = `b71dac296`, which holds stages 1–3 and both follow-up commits; same probe,
`.probe/sweep-cost/after.json` + `after-server.txt`):*

| Page | Prefetches (distinct) | `/api` calls | Database requests | `GET /auth/v1/user` | People-coming calls |
|---|---|---|---|---|---|
| Club public home, 1440 | 22 (11) | 1 | 125 (was 154) | 0 | off the top-six list (was 41; exact count not read) |
| Coach home, 1440 | 18 (7) | 18 | 393 (was 436) | 25 (was 25) | — |
| Coach home, 361 | 18 (7) | 18 | 410 (was 419) | 25 (was 25) | — |
| Club admin hub, 1440 | 39 (17) | 18 | 560 (was 661) | 70 (was 95) | — |

*Reading it, honestly:* the menus did what Stage 1 promised (prefetches at rest 38 → 18 on the coach home, 63 → 39 on the
admin hub; what is left are in-page links, by the ruling). The database saving is **10–19%, not the estimate's 75–80%**:
public home −19%, admin hub −15%, coach home −10% (phone −2%). Single runs on a shared database move by about that much
(the 12-17 baseline and the "before" re-run differ by up to 100 on the same page), so treat the coach figures as flat.
**Why it fell short:** a coach or admin page still makes 18 data calls on open, and each is a route handler, where
`cache()` does nothing: each redoes the sign-in, membership and plan reads. That is the 25 sign-in checks on the coach
home, unchanged by Stage 2, and 70 on the admin hub. Several pages also still do their own sign-in check
(`getSignedInUser`, found by the /simplify pass). Both sit in Stage 4 and its follow-ups. The release-sweep total is
read at the next release, next to 12-16's 735,000.

*What Stage 1 made wait for intent (traced from the before list):* the coach desktop sidebar, both coach phone bars,
the More sheet (tiles and foot), the free portal's rail and tab row, the admin phone bar and sidebar, the workspace
switcher, the FieldLogicHQ logo (the coach and admin top strips), the public/staff flip pill ("View site"), the public
club site's header (club name, section tabs, Sign in, a family's own team links) and the club hub's "Your programs"
door cards. Guard: `tests/unit/intent-prefetch-link-guard.test.ts`.
*Added by /simplify (2026-12-17):* the one tab row (the admin top bar's section tabs and the coach hubs' tabs), a menu
the four probe pages do not show, so tracing from the prefetch list missed it.

*Left as in-page links (still load ahead on sight, by the ruling):* the club hub's "This morning" attention cards, the
"club today" band's figure tiles and its "Needs someone" lines, the hub's organization links and setup steps; the coach
Overview's "one thing" card and its at-a-glance tiles (the 361 list's schedule, practice, roster, history, tournaments,
photos, accounting); the public home's Open now event rows, news rows and "All news / All teams" heads. The fan app's
top bar and the public tournament band are menus not on the four probe pages: not converted in this pass.

*Stage 2 also covered* `getAcceptedMember` (the role read behind every role-aware gate, the admin hub's
`organization_members`) and the single-club path of `effectiveOrgFacts`, the same per-request cache. Guard:
`tests/unit/page-load-cost-lookups-guard.test.ts`. *Stage 3* is migration 659 (`club_event_people_coming_many`, wraps the
one count; dev 2026-12-17; prod `pending` in MANUAL_PROD_STEPS.json).

**Estimate, to be proven by Stage 5 — NOT met by stages 1–3 (measured above):** coach home ~433 → ~100, admin hub ~623 →
~120 database requests per open; a release sweep from ~735,000 to ~150,000. Reaching it needs Stage 4.

## 5. Not in scope

- Turning prefetch off **only** for the sweep: it would make the numbers look good while hiding what customers pay.
- Sweeping only changed screens at release: the full sweep is the owner's safety net (owner 2026-10-13).
- Removing `optimisticRouting: false`: only after a probe proves the loop gone on a newer Next (its own rule).
