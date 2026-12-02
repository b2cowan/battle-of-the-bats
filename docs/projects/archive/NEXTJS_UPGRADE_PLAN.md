# Next.js security upgrade: 16.3.0 → 16.4.6

> **CLOSED by the owner 2026-12-02 and archived.** Live on production that day: job 299, `08f3642f5`, tag
> `release/2026-12-02`, merged back into dev as `a15cf62d6`. The measurements and the five corrections are in §8. Its
> leftovers live elsewhere: the deployed build's size (board project "Shrink the deployed build") and three layout
> findings belonging to house-league scheduling and the tournament help guide.

> **Plan written 2026-12-02** (planning session from `NEXTJS_UPGRADE_PLANNING_PROMPT.md`). Status lives on the board
> (`nextjs-upgrade`); this file holds the decision, the steps and the checks. PM brief: `NEXTJS_UPGRADE_PM_BRIEF.md`.
> Execute with `NEXTJS_UPGRADE_EXECUTION_PROMPT.md`. Ruling behind it: `RELEASE_PROCESS_HARDENING_PLAN.md` §7 **A6**
> (owner 2026-12-01: upgrade Next as its own project; **accept nothing**). Previous upgrade, whose ladder this copies:
> `docs/projects/archive/NEXT_16_3_UPGRADE_PLAN.md` §8.
>
> **Nothing in the product or its dependencies changed in the planning session.** Every number below was measured on
> 2026-12-02 against the registry and `pnpm audit --prod`; the execution session re-measures at V0 and V1.

## 0. Three corrections to the planning prompt (read first)

1. **A patch bump cannot close the criticals.** Two criticals (SVG through the image endpoint, `use cache` typed
   arrays) and one high (Server Actions DoS) are vulnerable `>=16.0.0 <=16.4.0` and fixed only in **16.4.1+**; no
   16.3.x backport exists (16.3.8, 2026-09-30, is the last 16.3). The target has to be the 16.4 minor.
2. **`/release` has no hotfix path.** `.claude/commands/release.md` contains no "hotfix", "cherry-pick" or "security fix"
   wording (grep 2026-12-02). Worse for a bump-only release: the gate's `staging-build` step (`scripts/release-gate.mjs`
   L131-144) passes only when a **dev-branch** Amplify job built the **exact SHA** being promoted, which a commit built on
   top of `origin/master` never is. A one-change hotfix therefore needs the owner's quoted waiver of that one step (§5).
3. **Reachability is narrower than "anyone", but not narrow enough to wait.** We import no `next/image`, have no
   `images` config, no `'use server'` and no `'use cache'` (census + grep 2026-12-02). But `/_next/image` answers by
   default whether or not we use it, and `public/` holds SVGs (`brand/fl-mark.svg`, `brand/fl-tile.svg`,
   `get-the-app-qr.svg`), so the SVG and AVIF image-endpoint criticals are reachable in principle without signing in.
   The `next/og` critical sits on 8 public share-image routes; our drawings use constant shapes, so it is probably not
   exploitable through us, and it is fixed anyway.

## 1. Which version, and why

Registry 2026-12-02: `latest` = **16.4.6** (2026-11-09). 16.5 exists only as preview/rc and is not a candidate.

| Advisory (pnpm audit --prod) | Sev. | Fixed in | 16.3.8 | 16.4.6 | Reachable for us |
|---|---|---|---|---|---|
| GHSA-p293-qw3h-jr36 RCE on Windows-hosted servers | critical | 16.3.3 | ✓ | ✓ | No (Amplify is Linux; only the owner's dev PC) |
| GHSA-2xp9-vwfh-vxw4 RCE, image endpoint, AVIF | critical | 16.3.3 | ✓ | ✓ | In principle (endpoint answers by default) |
| GHSA-vcvr-r3jv-pc5j RCE in `next/og` ImageResponse | critical | 16.3.6 | ✓ | ✓ | Route is public; our SVG input is constant |
| GHSA-2464-fhr4-w9xw RCE, image endpoint, SVG | critical | 16.4.1 (+ sharp ≥0.35.5) | ✗ | ✓ | In principle (public SVGs exist) |
| GHSA-673q-mjm6-r5xr RCE in `use cache` | critical | 16.4.1 | ✗ | ✓ | No (`use cache` unused) |
| GHSA-cjq9-62q9-8jv4 SSRF, image endpoint | high | 16.3.8 | ✓ | ✓ | No (needs `images.remotePatterns`) |
| GHSA-p3m5-59mp-jv5r DoS via Server Actions | high | 16.4.1 | ✗ | ✓ | No (no Server Actions) |

16.4.2–16.4.6 add further security fixes not yet in the audit list we measured (helper's read of the release notes,
2026-12-02): 16.4.5 closes a bypass of the SVG rejection (`dangerouslyAllowSVG: false`), strips `Content-Encoding` /
`Content-Length` from route-handler `Response`s (GHSA-pc58-hwjq-p385), and fixes an Edge-runtime cookie leak (no Edge
routes here).

**Recommendation: `next` 16.4.6.** It closes every critical and high in `next` and is the last stable release.
16.3.8 would leave 2 criticals and 1 high and keep the gate red, so it would need accepts, which the A6 ruling refuses.

**What travels with it**
- `eslint-config-next` 16.4.6, to match.
- `sharp`: raise our floor from `^0.35.3` to **`^0.35.6`**. Next 16.4.6 itself asks for `^0.35.5`, the SVG fix
  depends on it, and the two sharp highs need ≥0.35.5. Both the top-level copy and Next's copy must resolve ≥0.35.6.
- `react` / `react-dom` **stay at 19.2.4**. The peer range (`^19.0.0`) is unchanged and there is no React advisory;
  19.3 is a separate change.
- `@types/react` / `@types/react-dom` stay at `^19`.
- Node engine is unchanged (`>=20.9.0`). The pnpm lockfile stays `lockfileVersion: '9.0'`, which Amplify's pnpm 9 reads.

## 2. What 16.4.6 changes for this repo

Source: diff of `dist/docs` (186 files differ) and the release notes v16.3.1–v16.4.6, read 2026-12-02. **No codemod and
no config rename between 16.3.0 and 16.4.6; every option in `next.config.ts` is still valid.**

| Change | Where we meet it | How we find out it broke (rung) |
|---|---|---|
| **Strict route matching on by default** (16.4.0, PR 97397): incomplete route trees are rejected, incomplete catch-all matchers pruned. Escape hatch `deprecated.looseRouteMatching: true`. | `app/[orgSlug]/coaches/@stripFacts/` slot: `teams/[teamId]/page.tsx`, `layout.tsx`, `[...rest]/page.tsx`, `default.tsx`. It looks complete. | Build output warning (V6); a coach team sub-page loaded **directly** 404s while a click to it works (V4, V6). |
| **Proxy no longer loads the app-page runtime** (16.4.3, #100423); fix for intercepted-route params after a proxy rewrite (16.4.0, #97953). | `proxy.ts` (Node runtime, Supabase session) and `lib/club-host-response.ts` rewrite and 308 for a club's own domain. | Only a production server runs it: sign-in redirect plus a club-host request on `next start` (V6) and on staging (V7). |
| **Route handlers are compressed on `next start`** (16.4.6, PR 101280), plus 16.4.5 stripping encoding headers from returned `Response`s. | Excel exports (exceljs), calendar feeds (ics), `manifest.json`, `share-card.png`. No handler returns a raw `fetch()` response. | An export downloads and opens; a calendar feed subscribes (V6, V7). |
| **`next/og` RCE fix** (16.3.6): the bundled `@vercel/og` is patched. | 8 public share-image routes (`opengraph-image.tsx` ×7, `share-card.png`). | Share images still render; compare by eye with the V0 captures (V6, V7). |
| **Image endpoint refactor**, AVIF off in 16.3.3 and back on in 16.3.4, 0-byte images rejected. **No default changed** (`images` defaults diffed). | We use no `next/image`; the endpoint is reachable but unused. | `/_next/image?url=/brand/fl-mark.svg&w=64&q=75` answers **400** (V6, V7). |
| **New upgrade reminder in `next dev` / `next build`** (`experimental.agentUpgrade`, default `'security'`): when the installed Next has an advisory, an AI agent's first dev/build is stopped once with instructions; CI (Amplify) skips it. | Every AI session that starts the dev server or builds. | On 16.4.6 with no open advisory it should not appear (V4). If it does, the agent reports it and does **not** run `next upgrade` (ask 4). |
| **Turbopack dev changes** (shared runtime and export mangling on by default; GC fixes in 16.4.2 and 16.4.6). | Dev server only; the production build stays webpack. | Dev memory re-measure (V5). `scripts/dev.mjs` header asks for exactly this on the next bump. |
| **`sharp` ≥0.35.5** (native). | Uploaded logos, banners and files (`lib/org-image-resave.ts`), iPhone photos (`heic-decode`, server-external), PDF settings, stock logos, app icons. | Only a **deployed** build proves it: app-icon route `200 image/png` and walk **§609** (V7). Turbopack dev does not. |
| Optimistic-routing prefetch-loop fix backported (16.3.1). | Our `experimental.optimisticRouting: false` workaround. | Out of scope: **keep the workaround**. Removing it needs its own re-probe (COACH_PREFETCH_LOOP_FIX_PROMPT). |

**No change found:** `after()` (we use none; side-writes are awaited), `cookies()` / `headers()`, `serverExternalPackages`
(heic-decode), `outputFileTracingIncludes`, the `webpack()` callback and `next build --webpack`, `next typegen`, the
`agentRules: false` setting, and the Node engine. **Not checked in planning** (no build was run): strict matching and
proxy behaviour on our real tree. V4 and V6 are where those are proven.

## 3. The other highs: every one is a lockfile refresh inside the range we already declare

| Package | Installed | Needs | Reached through | Reachable in what ships | Fix route |
|---|---|---|---|---|---|
| brace-expansion (×10) | 1.1.14 / 2.1.0 | ≥1.1.20 / ≥2.1.6 (latest 1.1.22 / 2.1.8) | exceljs › archiver › glob/readdir-glob › minimatch | No (archiver's directory globbing is not used for in-memory workbooks) | Refresh |
| sharp (×2) | 0.35.3 | ≥0.35.5 | direct, and next | **Yes**: uploaded images pass through it | Raise floor to `^0.35.6` (§1) |
| ws (×2) | 8.20.0 | ≥8.23.0 (latest 8.23.1) | @supabase/realtime-js `^8.18.2` | Low (realtime runs in the browser on its native WebSocket) | Refresh. Later supabase-js (≥2.110) drops `ws`, which is not needed now |
| nanoid (×2) | 3.3.12 | ≥3.3.18 (3.3.20) | ics `^3.1.23` | No (default generator) | Refresh |
| tmp | 0.2.5 | ≥0.2.6 (0.2.7) | exceljs `^0.2.0` | No (prefix not user-controlled) | Refresh |
| browserslist (×2) | 4.28.2 | ≥4.28.7 (4.29.6) | next › styled-jsx › @babel/core | Build time only | Refresh |
| source-map-js | 1.2.1 | ≥1.2.2 (1.3.0) | next › postcss 8.5.23 `^1.2.1` | Build time only | Refresh |

**Expected result: zero high, zero critical, and nothing to accept.** `scripts/release-audit-accepted.json` stays
empty; it is the owner's to fill, never an agent's. If a refresh cannot move a package (pnpm or npm keeps an old copy
because another parent pins it), the execution session **stops** and brings ask 3: a version pin (an override in
`package.json` for both package managers). That is a fix, not an acceptance. The 22 moderate and 10 low findings are
counted by the gate, not failed; V1 re-lists them and they get no work unless the refresh closes them for free.

## 4. The verification ladder (V0–V9)

Same shape as the 16.3 ladder. Every rung has a pass mark and a result the owner can read in the execution report.

| Rung | What | Pass | Owner-visible result |
|---|---|---|---|
| **V0 baseline** (still on 16.3.0) | Audit counts; unit test count; `npm run typecheck` (after `npx next typegen`); a local **production** build (recipe below) with `.next` size; screenshots of `/share-card.png`, one tournament and one club share image; dev-memory slope per the `scripts/dev.mjs` header method | Numbers recorded in §8 | "Before" row |
| **V1 bump** | `next` + `eslint-config-next` 16.4.6, `sharp ^0.35.6`, transitive refresh (§3), **both** lockfiles in one change; `check:lockfile` green | `pnpm audit --prod`: **0 critical, 0 high**; sharp ≥0.35.6 in every copy in both lockfiles; `lockfileVersion '9.0'` | Audit before/after |
| **V2 types and lint** | `npx next typegen`, then `npm run typecheck`; full `npm run lint` | 0 type errors; no new lint findings vs V0 | Pass/fail |
| **V3 tests** | `npm test`, then `npm run verify:changed` | Same count as V0, all pass; verify green | Count |
| **V4 dev boot and smoke** | `npm run dev` (network access); platform-admin login URL; one org page; a coach team sub-page **loaded directly** (e.g. `/…/coaches/teams/<id>/roster`); one API route | Login URL 200; no Supabase `EACCES`; no upgrade-reminder stop; `AGENTS.md` untouched; the direct load renders | Pass/fail list |
| **V5 dev memory** | Re-measure per the `scripts/dev.mjs` header (per-request slope; compile walk) | No worse than V0; record the numbers in that header (its single home) | Before/after |
| **V6 local production build** | `next build --webpack` from `C:\` with the dev env pre-loaded, then `next start` | Build completes with **no strict-route-matching warning**; `.next` size vs V0 (cap 220 MB after prune); share images look like V0; app-icon route `200 image/png`; `/_next/image` with an SVG → 400; an Excel export downloads and opens; a calendar feed answers; sign-in redirect works through the proxy | Pass/fail list plus share-image pair |
| **V6b client lists** (added 2026-12-02, [DEPLOY_SIZE_PLAN.md](../active/DEPLOY_SIZE_PLAN.md) Stage 1) | `npm run check:client-lists` (builds the two-screen repro with and without our correction of Next's client-list defect); then `npm run check:deploy-size` on the V6 build | Corrected repro lists `a: CA, CLA · b: CB · c/d: CD`; the V6 build passed the correction's own assertions; deployed size vs the last reading. If the uncorrected repro is ALSO per-screen, Next fixed the defect: remove the correction (`lib/build/client-list-fix.js` and its call in `next.config.ts`) in the same upgrade | Pass/fail; MB to spare |
| **V7 staging** (deployed) | Commit (owner's OK), push `dev`; the Amplify dev job builds | Job SUCCEED; on `dev.fieldlogichq.ca`: app-icon `200 image/png`, `/share-card.png` renders, export downloads, coach sub-page direct load; **owner walks §609** (iPhone `.heic`, the only proof the photo reader loads in a deployed build) | Job number; §609 result |
| **V8 staging sweep** | Whole-product layout sweep on staging (`/release` §1d-5, `UAT_BASE_URL`), never on the dev server | No new findings vs the accepted list | Sweep verdict |
| **V9 release and after** | `npm run release:gate` (route per ask 2); promote (owner types "push"); Phase 2b truth-up | Gate audit step **green for the first time**; prod job SUCCEED; on production: app-icon `200 image/png`, a share image, sign-in, one club page, observability quiet for a day; build memory and duration vs job 298 | Job number; gate table |

The 16.3 soak rung (2–3 days of dev use) is **dropped** for a security fix (ask 5). The owner waived it last time too.

**Local production build recipe** (memory `reference_local_prod_build_reads_prod_env`,
`reference_prodbuild_drive_letter_case`): from **PowerShell** at `C:\Users\b2cow\Documents\tournament-website`
(upper-case `C:`; zero "differ in casing" warnings in the log); stop the dev server first; pre-load the dev env with
`require('@next/env').loadEnvConfig(ROOT, true)` and assert the Supabase URL is the dev project (otherwise
`.env.production.local` bakes in production and every page fails); run `node_modules/next/dist/bin/next build --webpack`,
then `next start -p 3100` with `NODE_ENV=production` (the memory notes name a `.probe/p5-prodbuild.cjs` wrapper; it is
**not** in `.probe/` on 2026-12-02, so write a small wrapper there). Afterwards run
`npx next typegen` before any `tsc`. A Google Fonts download failure in a build is **re-run**, not fixed.

## 5. Release path

**Both routes start the same way:** the bump lands on `dev` and passes V0–V8 on staging. The bump is required before
*any* future release anyway, because the audit step blocks every promote until it lands. The routes differ only in
what reaches production at V9.

Facts 2026-12-02: production is `15eee28dc` (release 2026-12-01, job 298). `dev` is 25 commits ahead, carrying two
dev-only database changes (584 paid-event refunds, 585 club News), club News, paid events (switched off) and tournament
follow-up A2 (walk §611 open). `package.json` differs between the two only by two script lines; **the lockfiles are
identical**, so the same dependency change applies cleanly on either side.

**Route A: bump-only hotfix (recommended).** The execution session builds one commit on top of `origin/master` in a
temporary detached worktree (no new branch; the 2026-11-22 precedent in `reference_prod_release_history`), carrying only
`package.json`'s dependency lines and the two lockfiles, identical to the dev bump. Gate:
`npm run release:gate -- --route=master --ref=<sha> --skip=staging-build --reason="<owner's words>"`. Staging built the
same dependency set on top of dev at V7; the hotfix commit itself is never built before production. Then push the SHA
to `master` (the push lock asks), run V9 on production, and merge `master` back into `dev`.
- *Costs:* one owner-worded waiver; the production build is the first build of that exact combination (low risk:
  the dependency files are identical); one merge-back commit; a Phase 2b record for an extra release. Before using
  `--ref` for this, the execution session confirms with the owner, since the gate documents `--ref` as "acceptance
  plants only" (L14).
- *Buys:* the security fix ships the day V8 passes, independent of the News, paid-events and A2 schedules, and with
  nothing else in it, so a problem has exactly one suspect.

**Route B: full release carrying it.** Promote `origin/dev` as usual once V8 passes. No waiver.
- *Costs:* it carries 25 commits, two production migrations, and whatever walks those projects still owe; the
  security fix waits for the slowest of them.
- *Buys:* no waiver, one merge direction, and it unblocks those projects' release at the same time.

**Recommendation: Route A**, unless at V8 the rest of `dev` is already release-ready by its own projects' measure, in
which case Route B costs nothing extra. Either way, the promote and every production push ask the owner (push lock,
`e47c4353e`).

## 6. Rollback

- **Fastest:** Amplify console → production → "Redeploy this version" on **job 298** (16.3.0). This takes minutes and
  restores the previous code and dependencies exactly.
- **In git:** `git revert` of the bump commit on `master`, then the same merge back to `dev`.
- **What it cannot undo:** nothing in the data, because the bump has no migration. But a rollback **re-opens every
  critical**, so use it only for an outage-level break (sign-in, pages failing, uploads dead). For a cosmetic regression
  such as a share-image shift, fix forward.
- **Escape hatches short of rollback:** `deprecated.looseRouteMatching: true` for a strict-matching surprise; it is a
  `next.config.ts` change and needs the owner's OK.

## 7. Owner asks

> **RULED 2026-12-02 by the owner: all six as recommended.** Next 16.4.6 with React unchanged; route A (bump-only
> hotfix, with the waiver of the staging-build step quoted in the owner's words on the day, switching to B only if
> the rest of dev is release-ready when V8 passes); version pins allowed in place of accepts; the upgrade reminder stays
> on; no soak rung; §609 walked on staging at V7.

1. **Version: Next 16.4.6**, with React staying on 19.2.4. *Recommend yes.* 16.3.8 leaves 2 criticals and 1 high and
   would need accepts. Rides on: nothing.
2. **Release route: A (bump-only hotfix with one waiver of "staging built this exact commit")** or B (full release).
   *Recommend A*, switching to B only if the rest of dev is release-ready when V8 passes. Rides on: V8 passing; the
   waiver is quoted in your words on the day.
3. **If a lockfile refresh cannot reach a fixed version, may the session pin that package's version** (an override in
   `package.json`) instead of bringing it to you to accept? *Recommend yes.* It is a fix, it is the only `package.json`
   change beyond the bump, and the accepted list stays empty. Expected to be unneeded (§3).
4. **Next's new upgrade reminder: leave it on.** It stops an AI session's first build once when the installed Next has
   a known security hole, which would have flagged this project months ago. Amplify skips it. Turning it off is a
   config line. *Recommend leave on*, and sessions report it rather than run Next's own upgrader.
5. **Drop the 2–3 day soak rung** for a security fix. *Recommend yes* (you waived it on 16.3). Rides on V0–V8.
6. **Walk §609 on staging** at V7 (iPhone `.heic` upload). It is already owed from the 12-01 release, and this upgrade
   is the change most likely to break it silently. *Recommend you walk it at V7*; it covers both.

## 8. Measurements

Planning measurement 2026-12-02: `pnpm audit --prod` = 5 critical, 22 high, 22 moderate, 10 low.

**How V0–V6 were run (owner 2026-12-02: "Separate copy").** A dev server and another session's checks were using the
shared tree, so the ladder ran in a temporary detached worktree at `C:\tmp\next-upgrade` (checkout of `8218673f8` with
`core.autocrlf=false`, its own `pnpm install`, `.env.local` and `pnpm-workspace.yaml` copied in, **no**
`.env.production.local`). Memory was measured on port 3200 with a throwaway copy of `scripts/measure-dev-memory.mjs`
whose only edits were the port and resolving `ws` through `@supabase/realtime-js` (pnpm does not hoist it there);
method otherwise identical. V6 checks are one script run against both builds (`.probe/nu-checks.mjs` in the worktree).

| Rung | 16.3.0 (V0) | 16.4.6 | Verdict |
|---|---|---|---|
| V1 `pnpm audit --prod` | 5 critical · 22 high · 22 moderate · 10 low | **0 critical · 0 high** · 8 moderate · 9 low | PASS, nothing accepted |
| V1 `npm audit --omit=dev` | — | 0 critical · 0 high · 3 moderate | PASS |
| V1 copies | sharp 0.35.3 | sharp 0.35.6 (only copy, both lockfiles); brace-expansion 1.1.22 / 2.1.8 / 5.1.2; ws 8.23.1; nanoid 3.3.20; tmp 0.2.7; browserslist 4.29.6; source-map-js 1.3.0 | PASS; no package added or removed in pnpm; no new native build (`.npmrc` unchanged); `lockfileVersion '9.0'`; `check:lockfile` green |
| V2 typecheck (`next typegen` first; 8 GB heap) | 0 errors, 128 s | 0 errors, 151 s | PASS |
| V2 full lint (excluding `scripts/lib/server-only-stub.cjs`, see findings) | 88 errors · 926 warnings · 4,962 files | identical; 0 new findings | PASS |
| V3 `npm test` | 20,985 · 20,978 pass · 1 fail · 6 skipped | identical, same one failure | PASS (failure pre-existing, below) |
| V3 rest of `verify:changed` | 7 checks red | the same 7, byte-identical output | PASS (all pre-existing, below) |
| V4 dev boot (port 3200) | — | Ready 384 ms; login URL 200; no `EACCES`; **no upgrade-reminder stop**; 11/11 smoke incl. coach roster + schedule loaded directly | PASS after the AGENTS.md fix (below) |
| V5 per-request slope | 3.00 MB/req (last third 2.95), no plateau | 2.96 MB/req (last third 3.01), no plateau | no worse; supervisor stays |
| V5 compile | target 166.9 MB · mean 10.5 MB/route · walk ends 1,014.9 MB · idle 1,010.4 | target 148.4 · mean 10.3 · walk ends 1,008.0 · idle 1,003.0 | no worse |
| V6 build (`--webpack`, `C:\`, dev env) | exit 0, 298 s, 0 casing warnings | exit 0, 299 s, 0 casing warnings, **no strict-route-matching warning**, same 1,201 route lines | PASS |
| V6 deployable `.next` (excl. `trace`) | 193.25 MB (84% of the 230.69 MB cap) | 195.78 MB (85%) | PASS (+2.5 MB) |
| V6 pass list on `next start` | 11/11 | 11/11 | PASS |
| V6 share images | `/share-card.png`, club, tournament | **byte-identical** to V0 | PASS |

V6 pass list (both builds): three share images 200 `image/png`; rules PDF of a tournament with a logo carries the
sharp-converted image; `/_next/image` with an SVG → 400; signed-out coach portal → 307 to login; coach roster and schedule
loaded directly → 200; coach API route 200; registrations Excel template opens as a workbook; coach calendar feed 200
`text/calendar` with 43 events. Only difference: the calendar feed is now sent gzip-compressed (16.4.6 PR 101280), as
§2 predicted.

**Corrections found while executing (the plan was wrong on these):**
1. **`agentRules: false` changed meaning in 16.4.0.** §2 lists it under "no change found". Since 16.4.0 it makes every
   `next dev` start *remove* the block between `<!-- BEGIN/END:nextjs-agent-rules -->` in `AGENTS.md`, and our
   hand-written "This is NOT the Next.js you know" and `proxy.ts` rules sat inside those markers. The first V4 boot
   deleted them. Owner 2026-12-02 ("Keep text, drop markers"): the two marker lines are removed, the words stay as
   ordinary text, in a commit that lands before the bump. Re-checked: a 16.4.6 dev start then leaves the file untouched.
2. **The app-icon probe no longer exists.** V6, V7 and V9 (and `/release` §1d-2) name "the app-icon route
   `200 image/png`", but per-tournament icons were removed 2026-11-03 (Public tournament pages Stage 8 Part 1). The
   probe that runs sharp per request is now **a rules PDF of a tournament with a logo, which must contain an image**
   (a failed conversion prints no logo and no error, so the status code alone proves nothing).
3. **`package-lock.json` had drifted.** It lacked `heic-decode`, `react-markdown` and `remark-gfm` and their 96
   sub-packages (added since October with only the pnpm lockfile updated; `check:lockfile` reads pnpm only). V1's
   regeneration brings it level; that is most of its +2,000 lines.

**V7 first attempt: dev job 430 FAILED on size, not code (2026-12-02).** The build compiled; Amplify refused the
artifact at **237,404,909 bytes** against its **230,686,720** cap. Measured locally the same way (`.next` without
`trace`, plus every file the output traces pull in): 235.2 MB for this tree on 16.4.6, which matches. The bump's share
is about 3 MB (`.next` +2.5 MB; traced Next runtime +0.5 MB); the rest is the app's growth, and `dev` on 16.3.0 would
also be over (~234 MB) — it simply had not been pushed since 2026-12-01, held by GitHub push protection on a fake
Stripe test key in `tests/unit/release-gate.test.ts` (owner allowed it as "used in tests" 2026-12-02). Owner yes
2026-12-02: `amplify.yml` now also removes `.next/types` (10.1 MB, build-time only) in its own commit, leaving about
3 MB of headroom; `.next/cache` is kept (prerendered fetch data). Real reduction is a new board project, "Shrink the
deployed build". **Route A consequence:** the hotfix on `master` must carry this `amplify.yml` line too if master plus
the bump does not fit, which widens the hotfix beyond the dependency files — to be shown to the owner with the waiver.

**V7 second attempt: dev job 431 SUCCEEDED (2026-12-02)** on `b7b5687f6`. On `https://dev.fieldlogichq.ca`: the same
check script, 10/11 — share images byte-identical to 16.3.0, the rules PDF carries the sharp-converted logo, SVG → 400,
signed-out redirect, coach roster and schedule loaded directly, coach API, Excel opens. The calendar feed answered
404 because staging signs feed links with its own secret (a made-up link answers the same); the full calendar was
proven on 16.4.6 locally at V4 and V6. Staging compute logs, the hour after the deploy: 0 `detect-libc`,
0 `Cannot find module`, 0 `heic`, 0 `sharp`, 0 `ERROR`. **Walk §609 PASSED 7 of 7 (owner, 2026-12-02).**

**V8 is a partial sweep, by ruling (owner 2026-12-02, "Sweep all but 2 screens").** The test event the sweep opens
first (`walk-banquet-2026`) became a paid event on 2026-11-30 (paid-events work), paid events are switched off on
staging, so its page correctly reads "Sign-ups are closed" and the sweep's pre-flight stops. The run measures 382 of
385 screens, leaving out `club-event`, `club-event-sign-up` and `club-event-your-sign-up`; the test data was not
changed. Its result is kept out of `.probe/release-*` (in `.probe/nextjs-upgrade-v8/`) so no release gate reads it as a
whole-product sweep.

**Correction 4: route A needs TWO waivers, not one (owner 2026-12-02, "Route A, two waivers").** §5 says one. The gate's
`sweep` step only passes a sweep read after staging built the exact commit being released (`evaluateSweep`:
`builtAt` comes from the `staging-build` step), and a hotfix commit on `origin/master` is never built on staging, so
`--skip=staging-build` and `--skip=sweep` both need the owner's quoted words.

**V8 result (2026-12-02):** 382 screens, 1,178 pairs, 24 min, 0 new dark findings, 3 new layout findings — none from the
upgrade. `admin-hl-practice-time` @768 (two buttons 21 px tall) was measured on production's own code on BOTH 16.3.0 and
16.4.6 (local production builds, same dev data): identical, so it is already on production and shows now because the
test team is short of practice time; `admin-help-drawer` @768 is a link in the A1 help article added 2026-12-01. They
belong to those projects, not to this one, and were not added to the accepted list.

**V9: LIVE ON PRODUCTION 2026-12-02, job 299 SUCCEED (15:34 ET), `08f3642f5`, tag `release/2026-12-02`.** Route A: one
commit on `15eee28dc` built in a detached worktree, byte-identical to dev's `f763d81ba` (dependencies) plus `a8425f1b6`'s
`amplify.yml` line, because production's code on 16.4.6 measured 233.4 MB (16.3.0: 229.6) against the cap. The gate,
run from that worktree with the gate files copied unchanged from dev (the master route needs local HEAD = the commit):
**GREEN WITH 4 WAIVERS** — scope, typecheck, pdf, manual-steps, secrets pass; **audit passes for the first time
(0 critical, 0 high)**; waived in the owner's words: staging-build, sweep, tests ("The same 17 tests fail on production's
current code on 16.3.0; none is caused by the hotfix" — proven by running the same gate on `origin/master`), migrations
("Dev is ahead by unreleased projects' migrations; the hotfix carries no code that uses them"). **Correction 5:** two
more waivers than §5 foresaw: the gate's clean copy checks out with CRLF, which fails about six source-scan tests, and
about five guard tests read the shared dev database's unreleased tables. Record: `.probe/nextjs-hotfix-gate/`. On
production after the deploy: home and login 200, `/share-card.png` 200 `image/png`, `/_next/image` SVG → 400,
signed-out `/platform-admin` → 307 to its login; compute logs since the deploy: 21 lines, 0 `ERROR`, 0 `detect-libc`,
0 `Cannot find module`, 0 `sharp`, 0 `heic`. Merged back into dev as
`a15cf62d6` (no file changed). Rollback: redeploy job 298 (re-opens every critical).

**Dev launcher warning re-aimed (owner 2026-12-02, "Re-aim it"):** the `scripts/dev.mjs` notice now fires for Next newer than 16.4.x, quoting 2.96 MB/req; the numbers above are recorded in its header.

**Pre-existing defects on committed `dev`, not caused by and not fixed in the upgrade** (reported, owners elsewhere):
the full `npm run lint` crashes before linting since `a6e6442ba` (2026-11-26) because the repo's only `.cjs` file gets
the project-wide `react-hooks/*` rules without the plugin; the unit test `stripe-mode` fails on
`scripts/seed-event-refund-walk.mjs` (its own live/test prefix test); `verify:changed` stops on
`check-admin-type`, and `check-public-type`, `check-schema-parity` (dev-only refund migration), `check-index-coverage`,
`check-css-selectors`, `check-dot-joins` also fail; `scripts/measure-dev-memory.mjs` prints a 6,144 MB ceiling while
`scripts/dev.mjs` runs 8,192, and imports `ws`, which resolves only in a flat (hoisted) install.
