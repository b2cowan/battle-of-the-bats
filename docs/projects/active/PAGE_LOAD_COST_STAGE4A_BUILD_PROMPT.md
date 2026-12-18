# Build: Lighter page loads, Stage 4a — ask once per page

**Owner go:** running this prompt is the owner's go (2026-12-18, "all recommended, write the 4a build prompt") to build
Stage 4a of [PAGE_LOAD_COST_PLAN.md](PAGE_LOAD_COST_PLAN.md) on `dev` and commit it (explicit pathspecs, never
`master`). **Ask before pushing.** It is **not** a go to change `next.config.ts`, `proxy.ts`, `amplify.yml`, hosting
settings, the stack health check, hooks/settings or any database check: if the work needs one, stop, report and ask.
It is not a go for Stage 4b or 4c's fix either.

**Rulings (owner 2026-12-18, plan §3b):** Ask 4 = 4a first, with 4c's measurement alongside (read-only), then 4b or
4c's fix by the numbers. Ask 5 = the coaches home sends the coach on from the server, last team in a first-party cookie.
Ask 6 = every request keeps checking its sign-in with the sign-in service. Ask 7 = admin requests keep both checks
(`proxy.ts` unchanged). Ask 8 = the family/start pages' own sign-in check is a separate follow-up, not in 4a.

**What 4a is:** each page asks each question once, and the server hands over what it already knows when it draws the
page. No new route, no change to sign-in, access, roles, plans or what anyone can see. The only change a person
notices: a coach opening the portal lands on their team ~1.3 s sooner.

## Hard constraints (owner rulings — do not trade any of these for a saving)
- **No module-level or cross-request cache** of any access, role, suspension, plan or coach-access answer; no
  `unstable_cache`. Per-request only: a value seeded by a server render lives in that render's React tree and dies with
  it. `tests/unit/page-load-cost-lookups-guard.test.ts` forbids module Maps; keep it true.
- The two-step sign-in still fails closed everywhere; a password-only session opens nothing. 4a removes requests; it
  never removes a check from a request that remains.
- Route-handler guards stay true unedited: `tests/unit/org-billing-access-guard.test.ts` (:186 — a layout/page, or a lib
  it imports, that calls `getAuthContext*` must catch or opt out; :270 the coach `RAILS`),
  `scripts/check-admin-org-context.mjs` (`requireOrgSlug: true`), `tests/unit/admin-reads-capability-guard.test.ts`,
  `tests/unit/two-step-server-check-guard.test.ts`. If one fails, fix the code, not the guard.
- In-page links stay plain `Link` (Stage 1–3 ruling); do not touch the intent-prefetch wrapper's list.

## Read first
1. The plan's Stage 4 section, all of it: the two call tables (who fires what, with file:line), the per-call cost, the
   option table, and Stage 4a's checklist and done-when. **The file:line references came from helper reads on
   2026-12-18: open each before changing it.**
2. `lib/use-current-org-coach-access.ts` docblock (:36-38): why the coach-access fetch is per hook instance (a module
   cache could outlive a client-side sign-out and replay one user's answer to the next on a shared device). The fix
   respects that reason: a server-seeded context inside the admin layout, which a sign-out unmounts.
3. `node_modules/next/dist/docs/` on layouts, `cookies()` and `redirect()` for this Next version (16.4.x). Do not work
   from memory.

## ⚠ Shared working copy
At 2026-12-18 another session holds uncommitted edits in files this work touches or neighbours, including
`lib/use-notification-unread.ts`, `lib/notification-view.ts`, `lib/notification-labels.ts`, `app/api/notifications/route.ts`
and `docs/agents/strategy/OWNER_BRIEF_PROJECTS.json` (a camps board line). Run `git status` and `git diff <file>` before
editing each file. Never stage another session's hunks: build a patch of your own hunks with `git diff`, trim it, and
`git apply --cached` it (`git add -p` is unavailable). `git show --stat HEAD` after every commit, and check the diff of
any shared file in the commit, not just the file list.

## Measure before you change anything
The probe now lists calls as well as counting them:
- `node .probe/sweep-cost/apilist.mjs` → `apilist.json` (every `/api` call on the coach home and the admin hub at 1440,
  with its initiator, then each distinct GET replayed alone).
- `node .probe/sweep-cost/server-apicost4.mjs` → per-call database cost, **staging traffic only** (it leaves out this
  computer's address; a local process and other sessions' browsers share the dev database).
- `node .probe/sweep-cost/probe.mjs` + `server.mjs` → the four pages' totals. **Before trusting a total, add the same
  address filter to `server.mjs`** (copy the `cf_connecting_ip` clause from `server-apicost4.mjs`) and run it **3 times,
  taking the median**: single runs moved by up to 100.
- Extend the probe for the navigation check (done-when below): open the admin hub, wait 20 s, click one admin menu link
  (e.g. Teams), wait 15 s, and count that navigation's window separately. Record the before figure.
- Record the "before" set in the plan's Stage 4 section (staging must be serving current `dev`).

## 4c's measurement, alongside (read-only, no product change)
Measure each count inside the club brief (`readClubBrief`, `lib/club-brief.ts:102`) on staging: the money counts
(`briefMoneyCounts`, `lib/club-money-reads.ts:843`), family and child duplicates (`buildDuplicatePairs`,
`buildChildProposals`), people duplicates, photos, news, house-league registrations and time asks. A `.probe/` script
that calls each reader with a signed-in context and counts the database requests in its window is enough; **no
production access, no code change in `lib/`**. Record the table in the plan under Stage 4c, with which counts the hub
shows versus which the rail's pills need. Do not fix anything here: that is the next ask.

## Build
1. **Admin coach access, read once.** The admin layout (`app/[orgSlug]/admin/layout.tsx`, already authenticated, already
   in a `Promise.all` at ~:133) reads what `/api/coaches/{org}/assignments` returns for this user and org, using the
   **same** lib reader the route uses (split it out of the route if it is inline). It reaches the client through a small
   context mounted in `AdminChrome`. On the admin side, `useCurrentOrgCoachAccess` reads that context instead of
   fetching (the rail, the rail's billing alert, the bottom bar, its billing alert, `ClubHubKit.tsx:150`), and
   `ClubHubKit.tsx:230`'s direct fetch reads the same seed (it needs the team list for "You also coach…" and the
   upgrade teams: seed exactly what it uses). Outside the admin shell the hook keeps fetching as today. Add a unit
   guard: nothing under `components/admin/` or `app/[orgSlug]/admin/` fetches `/api/coaches/${…}/assignments`.
2. **The workspace pill, seeded.** Both portal layouts pass the workspace list (`role-summary`'s `workspaces`, built by
   `app/api/me/role-summary/route.ts:69-77` — move its builder into a lib function the route also calls) to the top
   strips (`AdminTopStrip.tsx:127`, `CoachTopStrip.tsx:154`). If the pill can change the list (hiding a workspace),
   that action still refreshes from the route. The route stays for the public and tournament surfaces.
3. **Hub-only data, seeded by the hub page, not the layout.** `app/[orgSlug]/admin/page.tsx` is a server component: it
   reads the plan-gating map (`getPlanGatingMap()`, `lib/plan-gating-server.ts:42`, fresh per request) and the two-step
   notice's facts (what `/api/admin/org-settings/two-step/overview` returns, via the same lib reader), and passes them
   through `AdminHub` → `ClubHubKit` (`use-plan-gating.ts` takes an initial value; `TwoStepOverviewNotice.tsx:57` takes
   its facts as a prop). Other admin pages keep their own behaviour.
4. **Coach notice count, asked once.** `CoachTopStrip` passes the count it already has (or one shared hook instance's) to
   `NotificationBell` through its `count` prop, as `AdminChrome.tsx:68` does, so the bell and the phone bar share one
   read and one live channel. Stop the bell remounting when `split` flips (`CoachTopStrip.tsx:168`, `:215-237`): keep it
   at one place in the tree. ⚠ `lib/use-notification-unread.ts` has foreign edits (see above).
5. **Overview lineup read, once.** The lineup-analytics effect in the overview (`app/[orgSlug]/coaches/teams/[teamId]/page.tsx:789-802`)
   waits for `loadSetup` to settle, then asks once (with `armCareForEvent` when the next event is a game). The tile's
   loading state covers the wait; nothing else on the page changes.
6. **Worklist refetch on focus, throttled.** `lib/admin-worklist.tsx:65-67`: a `focus` within 30 s of the last answer is
   skipped. The first read and the 90 s timer are unchanged.
7. **The coaches home sends the coach on from the server (Ask 5).** Where the sidebar remembers the last team today
   (`CoachesSidebar.tsx:61`, `localStorage` `flhq-coach-last-team:{org}`), also set a first-party cookie (path scoped to
   the org's `/coaches`, `SameSite=Lax`, `Secure`, a year, the team id only — nothing else). `app/[orgSlug]/coaches/page.tsx`
   becomes a server page that reads the cookie and this coach's active and closed assignments (the **same** cached
   readers the coaches layout uses), applies the same rule (last team if still theirs → first active → first closed's
   Season's End) and `redirect()`s, carrying `?success=1` through. **No cookie yet** (every coach right after release):
   render today's client redirector as the fallback, which reads `localStorage` and writes the cookie, so nobody loses
   their last team. A cookie naming a team that is not theirs is ignored, never trusted. The empty state ("No team
   assignments yet") is unchanged. ⚠ The coaches layout and `CoachTeamSeasonGate` still decide access; the redirect
   only picks a destination.
   - **Privacy:** the policy's cookie line (`lib/legal-documents/privacy/2026-12-16.md:65`, "remembering a choice such as
     which division you were looking at") covers a last-team cookie. Say so in the report. If the build stores anything
     beyond the team id, stop and run `/legal`.

## Verify and hand off
- `npm run verify:changed`; `npm run typecheck` (layouts and shared hooks change); the plan-gating, two-step,
  org-billing-access, admin-reads-capability and page-load-cost guard tests; the new guard.
- `npm run check:layout -- --changed` for the screens whose markup moved (the coach top strip's bell at least).
- Offer `/simplify` (a new context and seeded props), then `/review` (layouts and access-adjacent hooks).
- Dev server restart before hand-off (new files, shared modules): own window, stop before deleting `.next` (AGENTS.md).
- Commit per logical step or once for 4a, explicit pathspecs. **Ask the owner before pushing.** After the push and the
  staging build: run the probes (median of 3, staging traffic only) and record "after 4a" next to "before" in the plan.
- **Done when** (plan Stage 4a): on the admin hub no `/api` path is requested twice in the first 10 s and the hub fires
  ≤ 12 calls; the coach home fires ≤ 15 with no duplicate path; database requests within ~30 of the plan's table
  (admin hub ~490, coach home ~350 / ~360 at 361); the hub → menu navigation costs no more than before; with a cookie
  set, the coach home's first team data call starts within 0.3 s of a direct team open's.
- Board `page-load-cost` in `docs/agents/strategy/OWNER_BRIEF_PROJECTS.json`: replace its stage, next and remains in the
  same commit as the work (hand-formatted JSON, never re-stringify; next ≤ 200 characters, the others ≤ 400; commit only
  your hunk — the file has a foreign camps edit).
- No `/docs` owed (no flow a customer follows changes; the hop is invisible). No `/accounting`. `/legal` only per item 7.
- Owe the owner a short walk on dev (product-owner voice, exact logins): the admin hub's menus and "You also coach…",
  the coach bell count on desktop and phone, and a coach opening the portal (lands on the last team; a coach with no
  cookie yet lands there too).
- Report in product-owner voice: before/after for the four pages, the navigation check, what a user notices (nothing
  except the coach's quicker landing), and 4c's measurement table with a one-line read of which counts dominate.
