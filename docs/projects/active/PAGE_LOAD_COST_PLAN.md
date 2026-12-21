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

## 3b. Owner asks — Stage 4 — RULED 2026-12-18 (owner: "all recommended, write the 4a build prompt")

**Ask 4 = A, with the order refined:** 4a first, with 4c's measurement run alongside it (read-only); then 4b **or** 4c's
fix, whichever the measurement favours (4c moves every admin page and the release sweep; 4b the coach's overview).
**Ask 5 = A** (server-side hop; last team in a first-party cookie — covered by the privacy policy's "remembering a
choice" line, `lib/legal-documents/privacy/2026-12-16.md:65`, so no new policy version). **Ask 6 = A** (keep the sign-in
service check). **Ask 7 = A** (keep both admin checks; `proxy.ts` unchanged). **Ask 8 = A** (own follow-up). Build prompt:
[PAGE_LOAD_COST_STAGE4A_BUILD_PROMPT.md](PAGE_LOAD_COST_STAGE4A_BUILD_PROMPT.md). The asks as they were put:

**Ask 4 — How much of Stage 4?** **A (recommended):** 4a and 4b, then 4c's measurement and its own ask. **B:** 4a only,
re-measure. **C:** leave it (option E: pages stay at 393 / 560).

**Ask 5 — The coaches home hop.** **A (recommended):** the coach goes straight to their last team from the server, ~1.3 s
sooner on every portal open; the last team is remembered in a first-party cookie instead of the browser's storage (same
choice rule). **B:** leave the hop.

**Ask 6 — Check each request's sign-in against the sign-in service (security).** **A (recommended): keep it.** **B:** check
the token on our server instead: ~18 fewer checks per coach page, but a session signed out elsewhere keeps working for up
to an hour, and the two-step rule needs the person's authenticator list, which only the service gives.

**Ask 7 — Admin requests are checked twice, at the gate and in the handler (security).** **A (recommended): keep both.**
After 4a there are about a dozen admin requests per hub open, so the saving is ~12 checks. **B:** drop the gate's check
for admin requests (a `proxy.ts` change, which needs your yes).

**Ask 8 — The family and start pages' own sign-in check.** **A (recommended):** keep it as its own small follow-up (none of
the measured pages use it). **B:** fold it into 4a.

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

**Stage 4 — the pages' own data calls (planned 2026-12-18; asks 4–8 in §3b).** Findings first, then the stages.

*How it was measured (2026-12-18, staging build 481, read-only):* `.probe/sweep-cost/apilist.mjs` opens the coach home and
the admin hub at 1440, lists every `/api` call with its initiator, then replays each distinct GET alone 12 s apart;
`server-apicost4.mjs` counts each replay's database requests in a window of start −1.5 s to end +1.5 s (the local clock
runs ~1 s ahead of the log service; a tight window missed each call's first sign-in check) and **leaves out requests from
this computer's address** (a local process and another session's headless browser were hitting the dev database at the
same time; unfiltered slots read 300+). Raw: `apilist.json`, `apicost4.json`. Cross-check: the admin calls sum to ~430
of the hub's 560, leaving ~130 for the server render, which is plausible. Two admin rows (`plan-gating`,
`attention-summary`) still carry a background pattern (`rep_program_years` + `rep_player_dues_schedules` in matched
pairs, unrelated to either route), so read them as upper bounds. **⚠ For Stage 4's done-when, the probe must filter to
staging's addresses and take the median of 3 runs**: single runs on the shared database moved by up to 100.

*The calls — coach home, 1440* (lands on the team overview through a client-side redirect; the overview
`app/[orgSlug]/coaches/teams/[teamId]/page.tsx` is a ~2,500-line client page; 18 calls fired, 14 distinct):

| Call | Fired | Who fires it | DB requests (one call, alone) |
|---|---|---|---|
| `notifications?unreadOnly&limit=1` | **3** | the bell (`NotificationBell.tsx:38`, no `count` prop from `CoachTopStrip.tsx:181`) and the phone bar (`CoachesBottomNav.tsx:133`) each run `useNotificationUnread`; the bell is remounted when the redirect lands (`CoachTopStrip.tsx:168`, `split` flips) and asks again | 7 |
| `me/role-summary` | 1 | `CoachTopStrip.tsx:154` — only `workspaces` is used (the workspace pill) | 9–44 (admin's copy reads 9; the coach row carries noise) |
| team GET | 1 | overview `page.tsx:557` | 13 |
| roster · events · money-summary · dues | 1 each | overview `loadSetup` `Promise.all`, `page.tsx:336-341` | 11 · 41 · 29 · 13 |
| milestones · tournament-history | 1 each | overview `page.tsx:595`, `:707` | 14 · 11 |
| lineup-analytics | **2** | overview `page.tsx:789`; the effect depends on `nextEvent`, so it fires once with null and again after `loadSetup` | 18 |
| upgrade-summary · club-arrival · club-schedules · photos | 1 each | banner/cards inside the overview (`UpgradeSummaryBanner.tsx:34`, `CoachClubArrivalCard.tsx:30`, `ClubReviewCard.tsx:62`, `useTeamPhotoShelf.ts:22`) | 13 · 8 · 26 · 18 |
| `events/{id}/attendance` (+ `events/{id}/lineup` when the next event is a game) | 1 | overview `page.tsx:639` (`:611`), waits for `nextEvent` | not replayed (late) |

Every overview call except photos is fetched by the overview only; the other team pages fetch their own copies. The
server already holds the team's next event and records (`loadCoachTeamMasthead`, `lib/coach-team-masthead.ts:45`) and
gives them only to the header.

*The calls — admin hub, 1440* (20 fired, 13 distinct):

| Call | Fired | Who fires it | DB requests |
|---|---|---|---|
| `coaches/{org}/assignments` | **6** | `useCurrentOrgCoachAccess` per hook instance (`lib/use-current-org-coach-access.ts:58`): rail + rail billing alert + bottom bar + bottom-bar billing alert (both bars always mounted, CSS hides one, `AdminChrome.tsx:127,154`) + `ClubHubKit.tsx:150` + `ClubHubKit.tsx:230` directly. Same URL, same answer. Not shared **on purpose** (docblock :36-38: a module cache could outlive a client-side sign-out) | 7 |
| `admin/tournament-worklist` | **3** | `AdminWorklistProvider` (`lib/admin-worklist.tsx:65-67`): on mount, every 90 s, and on **every window focus** (the probe's two extra) | 7 |
| `me/role-summary` | 1 | `AdminTopStrip.tsx:127` — `workspaces` only | 9 |
| `plan-gating` | 1 | `ClubHubKit.tsx:153` → `lib/use-plan-gating.ts:33`; platform-wide map the layout could pass down | ≤ 54 (noisy; the route itself reads `plan_gating` once) |
| `admin/org-settings/two-step/overview` | 1 | `TwoStepOverviewNotice.tsx:57` | 6 |
| `attention-summary` · `place-closures` · `club-checklist` | 1 each | `ClubHubKit.tsx:185`, `:204`, `:218` | ≤ 70 (noisy) · 7 · 27 |
| **`club-brief`** | 1 | `ClubBriefProvider.tsx:101`, mounted in `AdminChrome.tsx:171`: **every admin page's first load and every return to the hub** | **161** |
| `org/permits?outside=1` | 1 | `ClubBriefProvider.tsx:131`, waits for the brief | 30 |
| `club-band` | 1 | `ClubBand.tsx:48`; runs `getAuthContextWithRole` and `getAuthContextWithScope` together, so the prelude twice; 6 sign-in-service user lookups | 81 |
| `notifications` · `admin/tournaments` | 1 each | `AdminChrome.tsx:68` (shared correctly) · `lib/tournament-context.tsx:159` | 15 · 7 |

*What one call repeats before its own work* (code: `lib/api-auth.ts`, `lib/two-step-session.ts`; measured rows match):
- **Every call:** `getSessionTwoStep` → `readSessionTwoStep` (`two-step-session.ts:121`): `GET /auth/v1/user` (network), the
  token decoded locally (`aal`, `sub` must equal the user), and a `two_step_backup_codes` read only when the person has a
  factor and the last code is old or the session is password-only (`:157`). Then `getAuthContext` (`api-auth.ts:253`):
  `organization_members` joined with `organizations(*)`, a `two_step_grace` read only once a seat's 14 days have run,
  and `org_overrides` (plan grants). `cache()` does nothing in a route handler (`api-auth.ts:130`), so all of it repeats.
- **Coach calls** add the rail: `rep_teams`, `rep_team_staff_memberships` (+ `team_entitlements` for a team workspace) and
  the active `rep_program_years`. Measured: **~6 requests per coach call** (1 sign-in check + ~5 reads). The light calls
  total 7–18, so the repeated part is a third to most of them.
- **Admin calls** add `getAcceptedMember` (a second `organization_members` read; `readLevelLimit` too for roles below
  admin), and **the proxy checks the session again** before the handler (`proxy.ts:94` fast-paths every `/api/*` except
  `/api/admin/*`; `:262`). Measured: **~5 per admin call, 2 of them sign-in checks**. `tournaments`, `tournament-worklist`,
  `place-closures` and `two-step/overview` are almost nothing else.
- `withObservability` adds no auth and no read on the normal path.
- Page totals: coach home ≈ 18 × 6 = **~108 of 393 (27%)** is repeated prelude, ~175 the calls' own data, ~110 the server
  render. Admin hub ≈ 20 × 5 = **~100 of 560 (18%)** is prelude, ~330 own data (club-brief alone ~155), ~130 the render.

*What the evidence says about the premise.* The repeated sign-in is real and worth cutting, but **it is not where most
of the admin cost is**: the club brief's own counts (~155) and the club band (~75) outweigh every admin call's prelude
put together, and the brief runs on every admin page's first load, so it is also the release sweep's biggest admin lever.
**The aim in this plan (coach ~100, admin ~120) cannot be reached by Stage 4** — with every option below the coach home
lands near 285 and the admin hub near 490 before the brief is touched. The aim is replaced below.

*Speed, separately from requests* (`.probe/sweep-cost/timing.mjs`, warm runs): the team page's data calls start ~2.0 s
after a direct open, ~3.5 s after opening `/coaches`. **The client-side redirect costs a coach ~1.3–1.5 s on every portal
open** (the first 2026-12-18 run read 17.6 s: an idle staging server's cold start, not this).

*The options* (savings per page open; requests = database requests incl. sign-in checks):

| Option | Coach home | Admin hub | Risk | Touches / guards |
|---|---|---|---|---|
| **A. Fold into the server render** | overview's 12 panels: −~66; but first paint waits for the slowest panel (dues, money) unless streamed, and a 2,500-line client page does not split cleanly | the chrome's cheap reads (coach access, workspaces, plan-gating map, two-step notice): −~60 incl. duplicates; **not** the brief (~160 would block every admin page's paint) | coach: high; admin chrome: low | layouts call more under `getAuthContext` → `org-billing-access-guard.test.ts:186` (caught or opted out); `CoachTeamSeasonGate` order unchanged |
| **B. Batch into one endpoint** | one overview call for its 12 panels: −~66, 11 fewer sign-in checks, and the `nextEvent` waterfall ends (the server knows the next event first) | hub cards (attention, closures, checklist, band): −~20; couples cards that fail independently today | coach: medium; admin: not worth it | new coach route must name a `RAILS` resolver (`org-billing-access-guard.test.ts:270`) and carry `requireOrgSlug: true` (`scripts/check-admin-org-context.mjs`); each part must call the **same** lib reader as its own route (drift risk) |
| **C1. Check the token locally** (`getClaims`) instead of asking the sign-in service | −18 sign-in checks | −~40 | **security**: a session signed out elsewhere keeps working until its token expires (~1 h); the two-step rule needs the person's authenticator list, which only the sign-in service returns | `two-step-server-check-guard.test.ts:29-63` allow-list → **owner ask 6, recommended no** |
| **C2. Drop the proxy's second check on `/api/admin/*`** | — | −1 sign-in check per admin call (~−12 after 4a) | security: the proxy is defence in depth for an admin handler that forgot its check | `proxy.ts` → **owner ask 7, recommended keep** |
| **C3. One `organization_members` read per admin handler** (accepted member from the same row) | — | −1 per admin call (~−10 after 4a) | low, but in the auth core | `page-load-cost-lookups-guard.test.ts:14` pins the `cache(` signatures; not recommended now (small) |
| **D. Remove duplicates** | notifications 3→1 (−14), lineup-analytics 2→1 (−18), workspaces seeded (−9) | coach access 6→0 via a layout seed (−42), worklist refetch on focus throttled (−14), workspaces, plan-gating map and two-step notice seeded (−~20) | low | admin chrome hooks, coach top strip, overview effect; **no** new route, no auth change |
| **E. Leave it** | 393 stays | 560 stays | — | each page open keeps 18–20 calls; the release sweep keeps paying ~160 per admin page for the brief |

*Path (ruled 2026-12-18, §3b): 4a with 4c's measurement alongside, then 4b or 4c's fix by the numbers.* Expected
(median of 3, staging traffic only; the 4b and 4c columns in either order):

| Page | Now | After 4a | After 4b | After 4c |
|---|---|---|---|---|
| Club public home, 1440 | 125 | 125 (not touched) | 125 | 125 |
| Coach home, 1440 | 393 · 25 sign-in checks | ~350 · ~21 | **~285 · ~12** (measured 329 · 12, as ruled: below) | ~285 |
| Coach home, 361 | 410 · 25 | ~360 · ~21 | **~295 · ~12** (measured 336 · 12) | ~295 |
| Club admin hub, 1440 | 560 · 70 | **~490 · ~45** | ~490 | set after 4c's measurement (aim ≤ ~400) |

**Stage 4a — Ask once per page (option D, plus seeding the chrome from the server).**
- [x] Admin layout reads the person's coach access once (`app/[orgSlug]/admin/layout.tsx`, already authenticated) and
  provides it through a context mounted in `AdminChrome`; `useCurrentOrgCoachAccess` reads the context on the admin side
  (the six fetches go). The docblock's reason holds: the value lives in the layout's render, which a sign-out unmounts —
  **never** a module-level cache. `ClubHubKit.tsx:230`'s direct fetch reads the same context (it needs the team list:
  seed what it uses).
- [x] Both layouts seed the workspace pill (`role-summary`'s `workspaces`) into the top strips; the route stays for the
  surfaces that still call it (public and tournament pages).
- [x] The hub's server page (`app/[orgSlug]/admin/page.tsx`, already a server component) passes the plan-gating map
  (`getPlanGatingMap()`, read fresh per request; platform config, but a gating answer, so per-request only) and the
  two-step notice's facts down to the hub. Hub-only data is seeded by the hub page, not the layout, so other admin
  pages do not pay for it.
- [x] Coach: the top strip passes the one unread count to `NotificationBell` (as `AdminChrome` does) and the bell is no
  longer remounted when `split` flips.
- [x] Overview: the lineup-analytics effect waits for `loadSetup` (one call, with `armCareForEvent` when the next event is
  a game).
- [x] Worklist: a focus refetch within 30 s of the last answer is skipped (the 90 s timer and the first read unchanged).
- [x] Ask 5 (ruled yes): `/coaches` sends the coach on from the server, remembering the last team in a first-party cookie
  instead of `localStorage` (same rule: last team → first active → first closed's Season's End; empty state unchanged).
- [x] Guard: a unit test that `/api/coaches/{org}/assignments` has no caller under `components/admin/` or `app/[orgSlug]/admin/`.
- *Risk:* low; no new route, no auth or access change. *Done when:* on the admin hub no `/api` path is requested twice
  in the first 10 s and the hub fires ≤ 12 calls; the coach home fires ≤ 15 with no duplicate path; DB within ~30 of
  the table (median of 3). Ask 5 adds: the first team data call starts within 0.3 s of a direct team open's. And a
  menu navigation from the hub to another admin page costs no more database requests than before 4a (the layout's new
  reads must not land on every navigation or prefetch pass; measure it, don't assume it).

*Before 4a (2026-12-18, staging serving `origin/dev` b71dac296; median of 3, staging traffic only — this computer's address
70.50.25.128 left out; `.probe/sweep-cost/probe-nav.mjs` + `server-filtered.mjs`, raw `before4a-*`):*

| Window | `/api` calls | Database requests, median (3 runs) | Sign-in checks |
|---|---|---|---|
| Club public home, 1440 | 1 | 130 (130, 138, 118) | 0 |
| Coach home, 1440 | 19 | **419** (419, 414, 425) | 20 |
| Coach home, 361 | 19 | **417** (417, 417, 417) | 20 |
| Club admin hub, 1440 | 18 | **566** (566, 548, 651 — the last is noise) | 67 |
| Hub → menu navigation (click "Rep teams", +15 s) | 3 | **135** (126, 136, 135) | 27 |

Duplicates, identical in all 3 runs and all inside the first 10 s: coach home `notifications?…unreadOnly&limit=1` ×3; admin
hub `coaches/{org}/assignments` ×6; `lineup-analytics` twice (bare, then with `?armCareForEvent=`). The worklist's focus
refetch does not show (a headless browser fires no focus). The navigation fires only the destination's 3 calls (none of the
hub chrome's again) plus 23 page requests, 22 of them prefetches. Timing (one run of `timing.mjs`): the coach home's first
team data call starts at a median 3.08 s, a direct team open's at ~2.18 s: the hop costs ~0.9–1.0 s here.

*After 4a (2026-12-18, staging serving `origin/dev` ca2c86cd4 — 4a, its simplify and its review fixes; same method, median of
3, raw `.probe/sweep-cost/after4a-*`; `probe-after4a.mjs` adds a returning coach, whose browser holds the last-team cookie):*

| Window | `/api` calls | Database requests, median (3 runs) | Sign-in checks | Before 4a |
|---|---|---|---|---|
| Club public home, 1440 (not touched: the control) | 1 | 134 (134, 140, 124) | 0 | 130 |
| Coach home, 1440, first visit (no cookie yet) | **15** | **372** (356, 383, 372) | 16 | 419 · 19 calls · 20 |
| Coach home, 361, first visit | **15** | **376** (384, 376, 375) | 17 | 417 · 19 calls · 20 |
| Coach home, 1440, **returning coach** (cookie: the server sends them on) | 15 | **441** (430, 441, 448) | 16 | — |
| Club admin hub, 1440 | **9** | **506** (509, 499, 506) | 58 | 566 · 18 calls · 67 |
| Hub → menu navigation (click "Rep teams", +15 s) | 3 | **125** (125, 125, 122) | 26 | 135 |

No `/api` path is asked twice on any of these pages (the ×6, ×3 and ×2 duplicates are gone). Timing (one run of
`timing-after4a.mjs`, three of each; staging was slower all round that hour, so compare inside the run): a direct team open's
first team data call at a median **3.39 s**; `/coaches` with no cookie **4.54 s**; a returning coach **4.49 s**. The server's
307 itself took 2.2–3.1 s — as long as the whole `/coaches` page — so the send-on waits for the layout's render (Next renders
the layout and the page together and answers once both have settled), then the team page renders the layout again.

**Done-when, judged:** hub ≤ 12 calls, no duplicate ✓ · coach home ≤ 15 calls, no duplicate ✓ · database within ~30 of the
table (hub ~490 → 506 ✓; coach ~350 → 372 ✓) · menu navigation no dearer than before ✓ (125 vs 135) · sign-in checks on the
hub 58 against the ~45 expected ✗ (the remaining checks are the hub's own nine calls and the chrome's layout reads; 4c's
club summary and C2/C3 are where the rest live) · **Ask 5 ✗:** a returning coach's first team call starts 1.1 s after a direct
open's, not within 0.3 s, and costs ~70 more database requests than a first visit (441 vs 372), because the discarded
`/coaches` render still runs the whole coaches layout. **Owner ask (open):** (a) move the send-on into the request gate
(`proxy.ts`: read the cookie and redirect before anything renders — the team's own layout still decides access, so a stale
cookie lands on that answer, never on data; what a coach no longer on the team sees there is to be checked in the build), or (b) take the server send-on out and keep the browser's (first
visit's 372, the old hop). Recommended: (a), which is the only form that removes the hop; it needs your go, as the build
prompt held `proxy.ts` back. **Ruled (a), owner 2026-12-18.**

*Ask 5 rebuilt as (a) (2026-12-18, on dev):* the request gate (`proxy.ts`, the club-coaches branch, still no session read)
sends exactly `/{org}/coaches` to `/{org}/coaches/teams/{id}` when the last-team cookie holds a UUID, carrying the query;
the page's server send-on is gone (the home is the first visit's browser fallback only). The gate does not check the id, so
the browser now remembers only the coach's own teams (sidebar and home), and the overview forgets a remembered team that is
not theirs and sends them to the home to pick (`forgetLastTeam`); a team reached any other way keeps "Team not found". A
remembered closed team takes the season gate's one extra hop to its closed-season page. Guard: `page-load-cost-4a.test.ts`
calls the real gate (send-on with the query; none for no or junk cookie, a sub-page, or the team page).

*After (a) (2026-12-18, staging serving `origin/dev` ec308b384; same method, median of 3, raw `.probe/sweep-cost/after-a-*`):*

| Window | Before 4a | 4a (page send-on) | **(a) (gate send-on)** | Calls · sign-in checks |
|---|---|---|---|---|
| Coach home, 1440, first visit | 419 | 372 | **372** (353, 424, 372) | 15 · 17 |
| Coach home, 361, first visit | 417 | 376 | **362** (362, 350, 374) | 15 · 16 |
| Coach home, 1440, **returning coach** | — | 441 | **376** (373, 376, 381) | 15 · 15 |
| Club admin hub, 1440 | 566 | 506 | **504** (515, 488, 504) | 9 · 59 |
| Hub → menu navigation | 135 | 125 | **124** | 3 · 26 |
| Club public home (control) | 130 | 134 | 132 | 1 · 0 |

The gate's 307 answers in ~0.1–0.2 s (the page's took 2.2–3.1 s). Timing (one run of `timing-after4a.mjs`, three of each): a
direct team open's first team call at a median **2.75 s**, a returning coach's at **2.84 s** — **within 0.1 s ✓** (Ask 5's
done-when, ≤ 0.3 s); a first visit at 2.96 s. A returning coach now costs what a first visit costs (≈ 375): both render the
coaches layout once (a first visit's move to its team is a client navigation, which does not re-render the layout), so the
"less the home" expected above was wrong, and equal is the right outcome. Against the page send-on: −65 database requests
and ~1.1 s; against before 4a: −43. **Stage 4a is done by its measure.** Left as known: a coach taken off their remembered
team sees "Team not found" for a moment before the overview sends them on; a remembered closed team takes the season
gate's one extra hop.

*4a as built (2026-12-18, on dev; build prompt [PAGE_LOAD_COST_STAGE4A_BUILD_PROMPT.md](PAGE_LOAD_COST_STAGE4A_BUILD_PROMPT.md)):*
- **Coach access** has one reader (`readCoachPortalTeams` / `readCoachAssignmentsAnswer`, `lib/coach-assignments-answer.ts`,
  `cache()` per request); the route, the coaches layout, the coaches home, the admin layout and the hub page all call it.
  The layout seeds the chrome's door (`AdminCoachAccessSeed`, mounted in `AdminChrome`; the hook is a plain read of it —
  every caller is inside the admin shell); the access rule lives once in `lib/coach-access.ts`. Never asked for a cancelled
  club; a club reactivated in place refreshes once (/review), as does a hub whose org became a club after the page was read.
- **One deviation from the prompt, on purpose:** the hub's team list ("You also coach…", the upgrade card) is seeded by the
  **hub page**, not the layout. A layout does not re-render on a menu click, so a layout seed would have gone stale on a
  return to the hub where today's fetch re-read it; the page re-reads on every hub visit, and on a full load it shares the
  layout's request-cached read (one read either way). "Check again" refreshes the page (`router.refresh()`), never the route.
- The chrome's own door keeps the freshness it had: the rail and bars fetched once per mount, the seed is once per load.
- **Known edge:** the two-step notice and the gating map are now the page's answer, so a browser Back to the hub may show the
  page as it was (e.g. the owner's two-step card after Open Settings closed it) until the next visit. Pressing × or Open
  Settings again is harmless (the close is idempotent).
- Census lists updated in the open for code that moved, with the same reasons: `workspace-flip-guard` and
  `plan-reader-door-guard` (the two-step read moved into `lib/two-step-overview.ts`; the shared reader and the home's browser
  fallback read the portal test). Shape-pinning tests updated in the open: the coach strip's one `<header>`, the admin
  layout's extra `AdminChrome` props, the hub page's `seed`, the two-step rule's new home, the hub render test (no fetch).
  The five guards the prompt names were not edited and pass.
- New guard: `tests/unit/page-load-cost-4a.test.ts`.

**Stage 4b — One call for the coach overview's panels (option B).** Build prompt:
[PAGE_LOAD_COST_STAGE4B_BUILD_PROMPT.md](PAGE_LOAD_COST_STAGE4B_BUILD_PROMPT.md) (2026-12-18). ⚠ It adds two rules this
checklist lacked: the overview's routes resolve and gate the coach in four different ways, so each part must carry its
own route's gate and redaction (a census first, not "resolve once"); and one reply waits for its slowest part, so no
panel may land later than today (measure each panel's timing first; slow parts stay separate or stream).

*Measured before building (2026-12-18, staging serving `0a07e1de5` (4c done), the returning coach at 1440, three opens;
`.probe/sweep-cost/timing-4b.mjs` then `server-apicost-4b.mjs`, raw `timing-4b-before.json`, `apicost-4b-before.json`).*
Run 1 met a cold server (every call 9–10 s) and run 3's next-event calls stalled ~9 s, so run 2 is the clean read; the
median column is all three. Every first-wave call starts at the same moment (~3.0 s after navigation); "takes" is from
that moment. Database requests are one replay of the call alone (staging traffic only); rows that caught the background
`rep_allocation_installments`/`rep_tryouts` pattern are upper bounds.

| Part | Who fires it | Resolver → gate → redaction (census, helper-read; opened again before each change) | Takes, run 2 · median | Alone | DB |
|---|---|---|---|---|---|
| team | page `:571`, fail-silent | own (membership + closed-year fallback) → none; money block nulled without `canViewMoney`, other fields by plan/tier | 1.02 · 1.02 s | 0.82 | 13 |
| roster | `loadSetup` `:350` | `resolveCoachTeamRead` → `hasRecordAccess` → `redactRoster` | 1.50 · 2.06 | 0.81 | 10 |
| events | `loadSetup` `:351` | `resolveCoachTeamRead` → `canViewSchedule` → club money stripped without `canViewMoney`; ⚠ syncs the tournament-game mirror (a write) before reading | 2.26 · 3.13 | 1.68 | 41 |
| money-summary | `loadSetup` `:352` | `resolveCoachTeamRead` → `canViewMoney` | 2.05 · 2.23 | 1.25 | 29 |
| dues | `loadSetup` `:353` (best-effort) | `resolveCoachTeamRead` → `canViewMoney` → `redactRosterPlayer` | 1.10 · 1.68 | 1.00 | 13 |
| milestones | page `:609` | `resolveCoachTeamRead` → none; keys nulled by capability | 1.11 · 1.56 | 0.95 | 14 |
| tournament-history | page `:721` | own (`getAuthContext` + team-scoped access) → `canOpenTournaments`; `amountDue` nulled when money is redacted | 1.46 · 1.68 | 0.83 | 12 |
| upgrade-summary | `UpgradeSummaryBanner` | hand-rolled live chain → head coach only | 2.02 · 2.02 | 1.16 | 13 |
| club-arrival | `CoachClubArrivalCard` | `resolveCoachTeamRead` → soft (empty when the club runs its own seasons) | 0.92 · 1.12 | 0.86 | 8 |
| club-schedules | `ClubReviewCard` | `resolveCoachTeamRead` → soft (empty unless head coach + scheduler on) | 1.40 · 2.34 | 1.59 | 25 |
| photos | `useTeamPhotoShelf` (both glance rows, one shared fetch) | `resolveLiveCoachTeamContext` → soft (`canSend` by `canSendPhotos`) | 1.64 · 3.19 | 1.78 | 18 |
| next event's lineup | page `:625`, after events lands | `resolveCoachTeamRead` → `lineups` → `redactRoster` | 0.73 · 0.73 | 0.77 | 14 |
| next event's attendance | page `:653`, after events lands | hand-rolled live chain + event check → `attendance` → `redactRoster` | 1.41 · 1.41 | 1.62 | 17 |
| lineup-analytics (`?armCareForEvent=`) | page `:805`, after setup settles | hand-rolled live chain → `lineups` | 1.47 · 1.47 | 1.83 | 18 |

**Read:** the fourteen cost ~245 database requests together; each repeats ~5–6 of sign-in and team lookup, which is what a
batch can save. The panels land over a spread of more than a second (club arrival and the team ~0.9–1.0 s, events
~2.3 s), and the next-event three cannot start until events lands. The setup strip already waits for all four of its
calls together (`loadSetup` sets nothing until `Promise.all` settles), and the next-up card waits for lineup and
attendance (`eventPrepSettled`).

**⚠ Our hosting does not stream** (2026-12-18, `.probe/sweep-cost/stream-check-family.mjs`): the family page, which has a
loading screen, was rendered in two steps by the server (its HTML carries React's fill-in markers) but staging delivered
every byte in the same millisecond, four times out of four. A part-by-part streamed reply would arrive whole, so one reply
lands when its slowest part does: folding all fourteen would hold the fastest panels back ~1.5–2 s, far past the 0.3 s rule.
**Owner ask — RULED 2026-12-18: fold only where nothing waits.** The setup strip's four calls (roster, events, money
summary, dues — already shown together) become one call, and the next event's three (lineup, attendance, playing time —
already started together) another; the seven small panels keep their own calls, so no panel appears later. Expected:
~15 → ~10 calls, ~350 → ~320 database requests, ~16 → ~11 sign-in checks. The plan's ≤ 5 calls / ~285 is **not** this
stage's done-when any more (it assumed a streaming host); not taken: folding the seven small panels too (~285, but the
fastest of them ~1 s later) or everything in one call (every panel waits for the next-event step).
- [x] One GET, `app/api/coaches/[orgSlug]/teams/[teamId]/overview/route.ts` (`?part=…`, at most 8): signs in once
  (`getAuthContext({ orgSlug, requireOrgSlug: true })`) and answers each part `{ status, body }`, its route's own status and
  whole body (lossless, so a coded refusal such as the 409 keeps its fields); a part that throws is
  reported and answers 500 alone.
- [x] **One reader, two doors — the route itself.** Each part is answered by calling its route's own `GET` (imported), so
  sign-in, gate, redaction and refusal are the route's by construction and cannot drift. *Deviation from the prompt, on
  purpose:* not a new lib reader per route — ~29 unit tests pin these seven routes' source, and moving the bodies would
  have edited them; calling the handler keeps every byte and every test. The saving comes from `lib/batch-shared-reads.ts`:
  inside one overview call the sign-in (`getAuthContext`), the team (`getRepTeam`), the live season
  (`getActiveRepProgramYear`), the coaching seats (`getCoachingAssignmentsForUser`, which also counts overdue
  installments, upcoming events and tryout signals) the membership (`getEntitledTeamMembership`) and the event (`getRepTeamEventById`) are read once, keyed by their
  whole arguments (`sharedRead(name, args, read)`, so a new option can never be left out of a key) —
  per call only, a pass-through everywhere else. React `cache()` would be the usual tool, but it does nothing in a route
  handler. ⚠ The share takes `AsyncLocalStorage` from `globalThis` (Next's server sets it), never `node:async_hooks`:
  `lib/db.ts` is reachable from browser code and a Node import there panicked Turbopack on every page.
- [x] The page asks through `overviewFetch` (`lib/coach-overview-batch.ts`) at its seven call sites, unchanged otherwise:
  calls for the overview's parts (`lib/coach-overview-parts.ts`) made in the same instant go as one call and each caller
  gets a `Response` with its route's status and body. A lone call (every refresh: "Try again", a lone effect re-run) goes
  to its own route; the one call failing (nobody signed in, a stopped plan, network) or missing a part falls back to the
  part's own call — the worst case is today's plus one call.
- [x] Guard `tests/unit/page-load-cost-4b.test.ts` (16): the overview answers each part with that route's GET and has no
  gate of its own; the gated routes still gate and redact; the part list takes no year or other query; the share is per
  call (shared within, fresh across, a pass-through outside, a throw shared like an answer); the page's seven calls go
  through the batcher; the batcher passes a refusal through with its status and body and falls back on failure.
- *Verified on dev 2026-12-18:* both doors, same person (`.probe/sweep-cost/both-doors-4b.mjs`): the head coach, an
  assistant with no money and no contact details, the treasurer and a helper, seven parts each, on a practice and on a
  game — **every one of the 56 answers identical** through both doors, refusals included (403s for money, schedule,
  lineups and attendance where the route refuses; lineup's 400 on a practice; the redacted roster). One call shares its
  sign-in (`share-check-4b.mjs`, head coach, setup four): one call 74–75 database requests and 1 sign-in check, the four
  on their own 93 and 4. The guards the prompt names pass unedited (180 tests); typecheck clean; the whole unit suite
  green; `check:layout --changed` clean on the five screens it touches.
- *Risk:* medium — a new door to gated reads (each part is its route, by construction) and five shared lookups that now
  share an answer within one call. *Done when (as ruled):* no panel appears later than before (timing, median of 3); the
  overview's open fires ~10 calls; coach home ~320 ± 30 and ~11 sign-in checks (median of 3, both widths); every gated
  part refuses the same people its route refuses (done on dev, above).
- *Reviewed (2026-12-18):* `/simplify`, then a security `/review` (four lenses, no Critical/High/Medium). Fixed in
  `02c7c94a8`: a part whose status a reply cannot carry (204/304) asks its own route instead of stalling the parts after
  it; the club and team names are escaped in each part's address; five batcher tests added. Not fixed, a follow-up of its
  own: `getRepTeam`/`getActiveRepProgramYear` turn a database error into `null` (= "no live season"), older than 4b, but
  inside one overview call that one hiccup now reaches every part at once instead of one.

*Measured on staging, 2026-12-18 (build 493 = `34caad3c7`, 4b and its review fixes; `probe-4c.mjs` →
`after4b-run{1,2,3}.json`, `after4b-server-run*.txt`; `timing-4b.mjs after` + `server-apicost-4b.mjs after` →
`timing-4b-after.json`, `after4b-apicost.log`). Run 2's coach-home-1440 window caught someone else on staging (1,167
requests, 121 sign-in checks); the median absorbs it.*

| Page (median of 3) | After 4c | After 4b | Calls on open |
|---|---|---|---|
| Coach home, 1440 | 350 · 16 sign-in checks | **329 · 12** (317, 329; 1,167 polluted) | 15 → **10–11** |
| Coach home, 361 | 377 · 17 | **336 · 12** (296–338) | 15 → **10** |
| Returning coach, 1440 | 374 · 16 | **301 · 10** (300–302) | 15 → **10** |
| Club admin hub, 1440 | 507 | 483 (not touched; noise) | — |

| The returning coach's panels land (s after the first wave; median, before = clean run 2) | Before | After |
|---|---|---|
| Setup strip (shown when all four land) | 2.3 (roster 1.5, events 2.3, money 2.0, dues 1.1) | **2.0** (1.8–2.1), one call |
| Next event: lineup · attendance · playing time | 3.0 · 3.7 · 3.8 | **3.1 · 3.1 · 3.1** |
| Team · milestones · tournaments · upgrade | 1.0 · 1.1 · 1.5 · 2.0 | 0.8 · 0.7 · 0.9 · 1.3 |
| Club arrival · club schedules · photos | 0.9 · 1.4 · 1.6 | 0.8 · 1.3 · 1.6 |

Database requests of one call alone: the setup four **93 → 75**, the next event's three **49 → 29**; the seven small
panels unchanged (9–25 each). *Next event's three:* one call in runs 1 and 3; in run 2 playing time waited for the setup
strip to settle and went on its own (lineup and attendance still one call), so the open is 10 calls, sometimes 11.
**Done-when, judged:** no panel later ✓ (every one the same or earlier); ~10 calls ✓ (10, sometimes 11); coach home ~320 ±
30 ✓ (329 · 336 · 301); ~11 sign-in checks ✓ (10–12); same refusals ✓ (dev, above). **Stage 4b is done on staging.**
*Walked by the owner on dev, 2026-12-18: passed* (Owner QA Ledger §695).

**Stage 4c — The club brief's own cost (measure first).**
- [ ] Measure each count in `readClubBrief` (`lib/club-brief.ts:102`) on staging: money counts (`briefMoneyCounts`,
  `lib/club-money-reads.ts:843`), family and child duplicates (`buildDuplicatePairs`, `buildChildProposals`), people
  duplicates, photos, news, house-league asks. Record the table here.
- [ ] Bring the expensive ones to the owner as an ask with numbers (for example: count in one query instead of building
  the whole family world; split what only the hub shows from what the rail's pills need). Counts stay live: no
  cross-request cache.
- *Done when:* the table is recorded and the ask is ruled; the admin hub's number is set from it.

*Measured 2026-12-18 (alongside 4a, read-only; `.probe/brief-cost/measure.mjs` → `results.json`):* each part of
`readClubBrief` called with a real owner context of `uat-rep-club` on the dev database, its requests counted exactly by
wrapping `fetch` (not the log service), 3 runs each, identical every time. **The whole brief: 156 requests, and the parts
sum to exactly 156** (all `/rest/v1`; the 2 of the sign-in context not counted). uat-rep-club: 11 teams, 9 waiting payment
requests across 4 seasons, 64 open installments.

| Part (reader) | Requests | Top tables | Hub shows it? | Rail pill needs it? |
|---|---|---|---|---|
| **Held payout** (`seasonsHoldingPayout`, inside the payment-requests count) | **99** | rep_allocation_installments ×9, club_event_team_bill_pays ×6, club_event_payments ×6 | only the "N holding up a payout" sub-line (`ClubHubKit.tsx:105`) | no |
| News (`readyWinCount`) | 20 (a cache miss: `cachedNewsCore` keeps it 60 s, so a hit is ~0) | league_divisions ×5, league_registrations ×4 | no | yes (public-site row, tab marks) |
| Money counts (`briefMoneyCounts`) | 10 | club_event_payments ×2, rep_allocation_installments | yes (the installments card) | no (`ClubBriefProvider.tsx:175-180`) |
| Family duplicates (`buildDuplicatePairs`) | 8 | org_person_emails, rep_roster_players | no | yes (Families) |
| Child duplicates (`buildChildProposals`) | 5 | child_match_rejections ×2, org_children | no | yes (Families) |
| People duplicates | 3 | club_helpers, club_helper_roles | no | yes (People) |
| Photos (`clubPhotoInboxCount`) | 3 | photos, photo_placements | no | yes (public site) |
| Club shape (`readClubShape`) | 2 | tournaments, league_seasons | yes (program order) | rail order, not a pill |
| House-league registrations | 1 | league_registrations | no (the hub's line is `attention-summary`'s) | yes |
| Time asks (`readTimeAsksCard`) | 1 | league_season_time_asks | yes | no |
| Teams · tryout registrations · payment requests · assistant invites (inline) | 1 each | — | yes | teams gate all; payment requests and invites also pill |

**Read:** the held-payout check is 99 of 156 (63%): it runs a full season settlement for every season holding a waiting
request (~25 requests a season), and it feeds one sub-line on the hub only. With news (20) and money counts (10) that is
129 of 156. What the rail's pills need costs ~40 (news the heavy one, and mostly cached). The ask that follows writes
itself: compute the held payout only where the hub draws it (or count it in one query), so every other admin page's first
load drops by ~100. It scales with a club's waiting seasons, so a bigger club pays more.

*Ruled and built (owner "go with the club summary fix", 2026-12-18; on dev):* **the hub's own parts are read only on the hub.**
The three parts only the hub draws — the payout-held line (99), the installments card (10) and house league's asks for time
(1) — are left out of the brief every other admin page reads (`readClubBrief(ctx, { hubParts })`; the route passes
`?hub=1`, the provider asks for it only on the hub, `useEffectEvent` so being on the hub is not itself a reason to read). The
figures are unchanged: the same readers, read where they are drawn. The hub draws only a brief read with its parts, and on
arrival from another page waits for its own read rather than add two cards a moment later. Today keeps its four counts.
Guard: `tests/unit/page-load-cost-4c.test.ts`. Measured exactly on dev (`.probe/brief-cost/measure.mjs`, uat-rep-club owner,
3 runs, `results-4c.json`): **off the hub 46 requests (was 156)**, the hub 156 (unchanged), Today 16 (unchanged). Not taken:
counting the held payouts in one query (it would re-derive a money figure a second way — an owner ask of its own if the hub's
156 needs to come down). Committed `58276b2e1` 2026-12-18.

*Measured on staging, 2026-12-18 (4c done):*
- **The summary read alone**, 3 alternating calls each, on the build before and the build after
  (`.probe/sweep-cost/brief-api-4c.mjs`, `before4c-brief.json` / `after4c-brief.json`): off the hub **~134 → 28** database
  requests (24–50); the hub's own read 134 → 138 (unchanged). The before figures came from a window that also caught
  someone else using staging (two calls read ~297, double); 134 is the run without them.
- **Full pages**, median of 3 (`probe-4c.mjs`, `after4c-run{1,2,3}.json`, `after4c-server-run*.txt`): admin hub 507 (504
  after (a): unchanged, as designed); a full load of Rep teams **273** (new window, no before; the summary's ~106 is the
  difference); the menu click from the hub 117 (124; a client navigation keeps the brief it has, so it was not expected to
  move); coach home 350, the returning coach 374 (unchanged).

**Not in Stage 4:** the pages that still check sign-in on their own (`getSignedInUser`, `lib/two-step-session.ts:170`) are
the family, following, documents and start pages — **none of the four probe pages**, so Stage 4 cannot measure them. They
stay the separate follow-up (ask 8).

*The aim, replaced:* coach home ~285 (from 436 on 12-17), admin hub set by 4c (aim ≤ ~400, from 661). The release sweep's
total is read at the next release; 4c is what moves it most.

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
one count; dev 2026-12-17; on prod 2026-12-21, with stages 1–4, job 306).

**Estimate, to be proven by Stage 5 — NOT met by stages 1–3 (measured above), and withdrawn 2026-12-18:** coach home ~433 →
~100, admin hub ~623 → ~120 was built on the wrong cause. Stage 4's findings replace it (coach ~285; admin set by 4c).

## 5. Not in scope

- Turning prefetch off **only** for the sweep: it would make the numbers look good while hiding what customers pay.
- Sweeping only changed screens at release: the full sweep is the owner's safety net (owner 2026-10-13).
- Removing `optimisticRouting: false`: only after a probe proves the loop gone on a newer Next (its own rule).
