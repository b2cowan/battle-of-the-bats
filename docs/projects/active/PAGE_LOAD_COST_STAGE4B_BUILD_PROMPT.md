# Build: Lighter page loads, Stage 4b — the coach overview in one call

**Owner go:** running this prompt is the owner's go (2026-12-18, "get me the prompt for 4b") to build Stage 4b of
[PAGE_LOAD_COST_PLAN.md](PAGE_LOAD_COST_PLAN.md) on `dev` and commit it (explicit pathspecs, never `master`). **Ask
before pushing.** It is **not** a go to change `next.config.ts`, `proxy.ts`, `amplify.yml`, hosting settings, the stack
health check, hooks/settings or any database check: if the work needs one, stop, report and ask. It is not a go to count
the hub's held payouts a second way (that is its own owner ask).

**Where it stands:** 4a, the gate send-on (a) and 4c's club summary fix are all done on staging (plan Stage 4, the
"After (a)" table and "Measured on staging, 2026-12-18 (4c done)"). The coach overview is what is left: on open it fires
**15 calls**, 14 of them its own panels, each one signing the coach in and resolving the team again.

**What 4b is:** the overview asks the server once for its panels and gets every panel's answer back in one reply. No
change to what any coach, assistant or team manager can see, no change to sign-in, roles, plans or money. A coach
notices nothing except the overview filling in sooner. The per-panel routes stay: the overview's refreshes after a
change keep using them, and other screens call them.

## Hard constraints (owner rulings — do not trade any of these for a saving)
- **⚠ Each part answers exactly what its own route answers, to the same person, including refusals and redactions.**
  This is the whole risk of 4b. The overview's routes do **not** share one access decision today: they resolve the
  coach in at least four different ways (`resolveCoachTeamRead`, `getAuthContext` + `getRepTeam` +
  `refuseWithoutLiveSeat`, `resolveLiveCoachTeamContext`, `requireCoach`) and gate inside the handler
  (`denyUnless(canViewMoney…)` on money-summary and dues, `redactRoster` / `hasRecordAccess` on the roster,
  `redactRosterPlayer` on dues). A new door to a gated read is a new door to gate (the staff-access review's rule:
  gate a READ → gate every door). So the plan's line "resolves the coach once, then runs the readers with that
  context" holds **only** if every part's gate and redaction moves with it. Census every part's resolver, gate and
  redaction **before** writing the route (table in the plan, file:line), and refactor each route into "decide + read"
  that both the route and the batch call. **Never** reimplement a gate in the batch.
- A part the person may not see answers as that route's refusal would (the client hides the panel as it does on a
  403 today), never as an empty success and never by failing the whole reply.
- A failed part never blanks the others: each part is `{ data } | { error, status }`, as separate calls are today.
- **No panel may appear later than it does today.** One reply waits for its slowest part, and today each panel paints
  when its own call lands. Measure first (below). If the slowest parts (money-summary and dues are the likely ones)
  would hold the fast panels back by more than ~0.3 s, leave them as their own calls or stream the reply part by part;
  do not trade first paint for a call count. Bring a choice that needs a ruling to the owner, with the numbers.
- **No module-level or cross-request cache** of any access, role, plan or money answer; no `unstable_cache`.
  Per-request `cache()` only. `tests/unit/page-load-cost-lookups-guard.test.ts` stays true.
- The two-step sign-in still fails closed; the new route signs in through the same `getAuthContext` path as the others.
- Route-handler guards stay true **unedited**: `tests/unit/org-billing-access-guard.test.ts` (the new route must name
  a resolver in `RAILS`, :278, not be added to it — if no resolver fits, stop and ask), `scripts/check-admin-org-context.mjs`
  (`requireOrgSlug: true`), `tests/unit/two-step-server-check-guard.test.ts`, `tests/unit/admin-reads-capability-guard.test.ts`,
  `tests/unit/coach-history-endpoint-guard.test.ts` (the new route reads **no** year: the overview is the live season's,
  and a closed season never reaches it — `CoachTeamSeasonGate`). If one fails, fix the code, not the guard.
- In-page links stay plain `Link`; the overview's loading states and words stay as they are.

## Read first
1. The plan's Stage 4 section: the call tables, the option table (row B is this stage), Stage 4b's checklist and
   done-when, and the 4a/(a)/4c measurements. **File:line references are from helper reads: open each before changing it.**
2. `app/[orgSlug]/coaches/teams/[teamId]/page.tsx` (~2,500 lines): find every fetch the overview fires on mount, what
   state each fills, which ones depend on another's answer (the `nextEvent` waterfall: lineup, attendance and
   lineup-analytics wait for events), and which refresh after a change.
3. Each panel route under `app/api/coaches/[orgSlug]/teams/[teamId]/`: `route.ts` (the team), `roster`, `events`,
   `events/[eventId]/lineup`, `events/[eventId]/attendance`, `lineup-analytics`, `dues`, `money-summary`, `milestones`,
   `tournament-history`, `upgrade-summary`, `club-arrival`, `club-schedules`, `photos`. Some may be fired by a component
   the overview mounts, not by the page itself: attribute each call before folding it.
4. The staff-access memory and tests for the coach capabilities (`lib/coach-capabilities.ts`, its tests), so the census
   knows what an assistant, a team manager and a head coach each get from each part.
5. `node_modules/next/dist/docs/` on route handlers and streaming responses for this Next version (16.4.x), if you
   stream. Do not work from memory.

## ⚠ Shared working copy
Several sessions share this copy. On 2026-12-18 none held edits in the overview page or its routes, but check:
`git status`, then `git diff <file>` before editing each file. Never stage another session's hunks (build a patch of
your own and `git apply --cached` it; `git add -p` is unavailable). `git show --stat HEAD` after every commit, and read
the diff of any shared file in the commit. The board file usually carries other sessions' lines: commit only your hunk.

## Measure before you change anything
- Staging must be serving current `dev`. The probes are in `.probe/sweep-cost/`: `probe-4c.mjs` (pages, with the
  returning coach and a full Rep teams load) then, ~60 s later, `server-filtered.mjs <json>` (database requests per
  window, staging traffic only). Median of 3.
- **Before, already recorded (2026-12-18, 4c done):** coach home 350 (1440) / 377 (361) database requests, returning
  coach 374, 15 calls, 16–17 sign-in checks.
- **New, needed for the paint constraint:** each panel call's own latency, and the time each panel's call lands after
  navigation start, on the returning coach's open (median of 3). Extend `timing-after4a.mjs` or write `timing-4b.mjs`.
  Record the table in the plan under Stage 4b before building.
- Also record each part's database cost (`server-apicost4.mjs` style), so the plan says where 4b's saving comes from.

## Build
1. **The census** (plan, Stage 4b): for each part — who calls it on open, its resolver, its gate, its redaction, its
   answer when refused, its latency and cost. Decide from it which parts join the one call (the paint rule above).
2. **One reader per part.** Where a route does its decide-and-read inline, move it into a lib function that takes the
   request's sign-in context and returns the route's answer (status and body). The route calls it, and so does the
   batch: one reader, two doors. The routes' responses must not change by a byte; their existing tests stay green
   unedited.
3. **The overview route** — one GET under `app/api/coaches/[orgSlug]/teams/[teamId]/overview/route.ts`
   (`requireOrgSlug: true`, a `RAILS` resolver): signs in once, runs the chosen parts in parallel through their
   readers, answers `{ parts: { [name]: { data } | { error, status } } }`. Where a part needs another's answer (the next
   event for lineup, attendance and lineup-analytics), the server does that step instead of the browser.
4. **The overview reads the one answer on open** and fills each panel's state from its part; a refused or failed part
   takes the path that panel takes today. Refreshes after a change keep calling the per-part routes.
5. **Guards** (`tests/unit/page-load-cost-4b.test.ts`): the overview does not fetch the folded per-part paths on mount;
   each overview part calls the same lib reader as its route; **per gated part, a refused person gets the refusal in
   the batch** (an assistant without money access gets money-summary and dues refused; the roster is redacted exactly
   as the route redacts it). Prefer a test that runs both doors for the same person and compares the answers.

## Verify and hand off
- `npm run verify:changed`; `npm run typecheck` (shared readers and a new route); the guard tests above; the coach
  capability and staff-access tests; the new guard. Run typecheck alone, not alongside verify (it runs out of memory).
- `npm run check:layout -- --changed` for the coach overview.
- Offer `/simplify` (new shared readers), then `/review` with a **security lens** (a new door to gated reads).
- Dev server restart before hand-off (new files, shared modules): own window, stop before deleting `.next` (AGENTS.md).
- Commit, explicit pathspecs. **Ask the owner before pushing.** After the push and the staging build: probes, median of
  3, and the timing run; record "after 4b" next to the 4c-done figures in the plan.
- **Done when** (plan Stage 4b, plus the paint rule): the overview fires ≤ 5 calls on open; coach home ~285 ± 30
  database requests and ≤ 12 sign-in checks (median of 3, both widths); no panel lands more than ~0.3 s later than
  before; every gated part refuses the same people its route refuses.
- Board `page-load-cost` in `docs/agents/strategy/OWNER_BRIEF_PROJECTS.json`: replace stage, next and remains in the same
  commit as the work (hand-formatted JSON, never re-stringify; next ≤ 200 characters, the others ≤ 400).
- No `/docs` owed (no flow changes). No `/accounting` (money is read, not changed). No `/legal` (nothing new collected).
- Owe the owner a short walk on dev, exact logins: the coach overview as the head coach, and as an assistant without
  money access (money panels hidden as before), each panel present and filled; then a change (mark attendance, edit
  an event) and the panel refreshes.
- Report in product-owner voice: before/after for the coach home, the panels' timing, the census's one-line read, and
  any part left as its own call and why.
