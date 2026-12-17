# Build: Lighter page loads, stages 1–3

**Owner go:** running this prompt is the owner's go (2026-12-17) to build stages 1–3 of
[PAGE_LOAD_COST_PLAN.md](PAGE_LOAD_COST_PLAN.md) on `dev` and commit them (explicit pathspecs, never `master`). Ask
before pushing. It is **not** a go to change `next.config.ts`, `proxy.ts`, `amplify.yml`, hosting settings, or the
stack health check: if the fix needs one of those, stop, report and ask.

**Rulings (owner 2026-12-17, plan §3):** Ask 1 = A — the big menus load a page ahead only on intent (pointer
resting on the link, or a touch); ordinary in-page links keep today's behaviour. Ask 2 = stages 1–3 together.
Ask 3 = the health check does not change.

## Read first
1. The plan, all of it: §1 holds the measurements and the cause, §4 the stages and their "done when".
2. `node_modules/next/dist/docs/01-app/02-guides/prefetching.md` and
   `01-app/01-getting-started/04-linking-and-navigating.md` ("Disabling prefetching", the hover-prefetch example).
   This is Next 16.4.6; do not work from memory.
3. The `next.config.ts` comment on `optimisticRouting: false` and `tests/unit/prefetch-loop-guard.test.ts`. That
   setting **stays**. It is why every prefetch is two server passes today; this work makes fewer links prefetch, it
   does not touch the setting.

## ⚠ Shared working copy
Another session has uncommitted edits in several files this work touches (at 2026-12-17: `CoachesBottomNav.tsx`,
`CoachFreeBottomNav.tsx`, `CoachPortalShell.tsx`, `AdminKitBottomNav.tsx`, `WorkspacesPill.tsx`, `ClubHubKit.tsx`).
Run `git status` and `git diff <file>` before editing each. Never stage another session's hunks: if a file you need
holds foreign edits, commit only your hunks (`git add -p` is interactive and unavailable — build the patch with
`git diff`, edit it, `git apply --cached`), or ask the owner. `git show --stat HEAD` after every commit.

## Measure before you change anything
`node .probe/sweep-cost/probe.mjs .probe/sweep-cost/before.json`, then a minute later
`node .probe/sweep-cost/server.mjs .probe/sweep-cost/before.json`. It opens four staging pages (public home, coach
home at 1440 and 361, admin hub) with the layout sweep's saved sign-ins and reads the dev log service for each page's
window. Compare with `baseline-2026-12-17.json` (174 / 433 / 320 / 623 database requests). Staging must be serving
current `dev`. `next dev` never prefetches on sight, and a local production build reads the PROD env, so the
after-measure happens on staging after the owner says yes to a push.

## Stage 1 — menus load ahead on intent
- One small shared client link component, following the docs' hover-prefetch pattern
  (`prefetch={active ? null : false}`, `active` set on pointer-enter **and** touch-start/focus). It renders the same
  element and passes every prop through, so no menu's markup or styling changes.
- Use it in the big menus only: coach desktop sidebar, coach phone bar, free-coach phone bar, the phone More sheet
  (tiles and foot), the admin phone bar and admin side/top nav, the workspace switcher, the club hub's door tiles, and
  the public club site's header nav. Starting points: `components/coaches/{CoachesSidebar,CoachesBottomNav,
  CoachFreeBottomNav,MoreSheetTiles,MoreSheetFoot,CoachPortalShell}.tsx`, `components/admin/kit/AdminKitBottomNav.tsx`,
  `components/shared/WorkspacesPill.tsx`, `components/admin/kit/club/ClubHubKit.tsx`. **Find the rest from the
  probe's prefetch list:** every prefetched path at rest belongs to a link; trace each to its component. Menu → the
  new link. In-page link (attention items, event cards, a row's link) → leave it.
- Add a unit guard (pattern: the existing `tests/unit/*-guard.test.ts`) so those nav files keep using the new link
  and no plain `next/link` comes back into them.
- Keyboard: focusing a menu link counts as intent. Nothing about what a link does or where it goes changes.

## Stage 2 — one lookup per server pass
- Wrap the uncached per-render reads in React `cache()`: `getAuthContext` (`lib/api-auth.ts` ~242),
  `getOrganizationBySlug` (`lib/db.ts` ~1629, used by the admin layout's `generateMetadata`), and the
  `org_overrides` read inside `applyEntitlementGrants` (`lib/entitlement-grants.ts` ~67–97; cache keyed by org id).
  Route the two `getUser()` caches (`getSessionTwoStep` in `lib/api-auth.ts` ~138, `getAuthUserCached` in
  `lib/supabase-server.ts` ~44) through one. The line numbers come from a helper's read: open each before changing it.
- **Per request only.** `cache()` is per server render; never a module-level or cross-request cache. The result is
  one person's sign-in and one club's plan. Plan gating is money correctness: same answers, read fresh every request.
- `cache()` does not dedupe in route handlers. The `/api` calls are Stage 4 and out of scope. Do not invent a
  route-handler cache.
- `proxy.ts` keeps its own `getUser()`. It runs in its own context; leave it alone.
- Shared modules: `npm run typecheck`, the auth, two-step and plan-gating unit tests, and a dev server restart before
  hand-off (AGENTS.md: own window, stop before deleting `.next`).

## Stage 3 — the public home's "Open now" boxes
- `lib/club-event-public-server.ts:47` builds a box per event with `readSignupBox`
  (`lib/club-event-signup-server.ts` ~78). Each one reads the people-coming count (`readPeopleComing`, the
  `club_event_people_coming` function), the price set-up and the club card separately. On the 12-17 probe that was 41
  count calls for one page open.
- Read once for the page: the club card once, the counts for all the page's event ids together. If that needs a new
  database function, it **wraps** `club_event_people_coming` rather than re-implementing the count (the SQL fixtures
  in `tests/sql/club-event-*` pin that count). A migration means `DATA_DICTIONARY.md` plus
  `npm run refresh:snapshots` in the same unit, and it is listed for the next release.
- The event page's own box (`:38`, `:101`, `:116`) keeps its single read. Counts stay live (ruling 5: "spots
  computed live"); no caching across requests. The same boxes, words and "Full for now" rule show as before.

## Verify and hand off
- `npm run verify:changed`. `npm run check:layout -- --changed` only if a menu's rendered markup changed (it should
  not have).
- Offer `/simplify` (a new shared link component), then `/review` (auth and plan-gating modules).
- Commit per stage, explicit pathspecs. Ask the owner before pushing. After the push and the staging build, re-run
  the probe into `after.json` and record before/after in the plan's Stage 5 section.
- Board `page-load-cost` in `docs/agents/strategy/OWNER_BRIEF_PROJECTS.json`: replace its stage, next and remains
  in the same commit as the work (hand-formatted JSON, never re-stringify). No user-facing flow changes, so `/docs`
  is not owed. No `/legal` or `/accounting` review is needed: nothing collected, charged or promised changes.
- Report to the owner in product-owner voice: the four pages' before/after numbers, what a user notices (nothing
  except speed), and anything that was left as an in-page link.
