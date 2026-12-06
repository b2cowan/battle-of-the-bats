# Shrink the deployed build — Implementation Plan

> **Status:** Ruled 2026-12-02 (A1–A4 yes, as recommended). Stage 1 on staging 2026-12-02 (job 434). Stage 2 on staging
> 2026-12-03 (job 438): by the rule Amplify most likely uses, Amplify's own log reads **217.9 → 198.2 MB, 32.5 MB to
> spare**; every check passed, the cold start is unchanged (§8). The reading counts that rule, unconfirmed by a figure
> Amplify printed (owner chose not to force a refusal). Next: the owner's §609 and the staging sweep (one pass covers
> both stages), then Stage 3. Prompt
> [DEPLOY_SIZE_CALIBRATE_STAGE2_BUILD_PROMPT.md](DEPLOY_SIZE_CALIBRATE_STAGE2_BUILD_PROMPT.md) (Stages 0–1 were
> [DEPLOY_SIZE_STAGE01_BUILD_PROMPT.md](DEPLOY_SIZE_STAGE01_BUILD_PROMPT.md))
> **Created:** 2026-12-02 · **Branch:** dev · **Board:** "Shrink the deployed build" (`deploy-size`)
> **PM brief:** [DEPLOY_SIZE_PM_BRIEF.md](DEPLOY_SIZE_PM_BRIEF.md)
> **Came from:** [NEXTJS_UPGRADE_PLAN.md](NEXTJS_UPGRADE_PLAN.md) §8 (V7: staging job 430 refused at 237,404,909 bytes)

## 1. Goal

Amplify refuses a deployed build over **230,686,720 bytes** (220 MiB), and a bigger build machine does not raise that
limit. Today's `dev` is about **2 MB** under it. This plan gives the build durable room again, keeps customers from
noticing anything, and puts a size reading in every build so the next squeeze is seen weeks ahead instead of on a
failed release.

## 2. The brief was aimed at the wrong thing (read first)

The brief assumed the weight is "~1,200 route bundles, ~98 MB", meaning screen and API code, heavy packages bundled
into each route, and screens that could load on demand. **Measured, the route code is 38.8 MB.** The big pieces are
two kinds of per-route index file next to that code:

- **The per-screen client lists**: Next writes one per screen, naming the interactive components the screen may use.
  They come to **60.3 MB, 26% of the deployed build.** In webpack production builds, Next 16.4.6 copies **every**
  interactive component in the app into **every** screen's list. All 367 screens list all 459 components, so the
  unique content is about 0.16 MB and the rest is copies. **This is a Next.js defect, not our code.** It reproduces on
  a two-screen app with nothing else in it (§3.3). Correcting it is the largest cut: **−36.3 MB, measured.**
- **The per-route trace lists** (29.6 MB): one per route, listing the files that route needs at runtime. Each one
  repeats the same ~135 Next runtime files.

Three of the brief's candidates measure as small or not applicable:

- **Heavy packages** (PDF, Excel, image readers) are already in shared server chunks, once each.
- **Loading rarely used screens on demand** does not change what ships. Every screen's server code is in the artifact
  whether or not anyone opens it.
- **The build cache is 1.2 MB** and **public files are 2.4 MB.**

The tempting big switch is moving the production build to Turbopack, which the dev server already uses and which does
not have the defect. It **measures far worse, about 1.4 GB**, and it still leaves sharp's native library out of the
trace, the June 2026 production photo failure (§4, C9).

**The harder finding is the growth rate.** From 1 November to 2 December the build grew **~52 MB** from app growth
alone (§3.4). One-off cuts buy weeks to a few months at that pace, not years. The plan therefore pairs the cuts with a
size reading in every build and a trend checkpoint (§6, Stage 4) that decides, on evidence, whether Amplify's
single-bundle limit is the long-term ceiling.

## 3. What the deployed size is made of (measured)

### 3.1 Method, and how far to trust it

Deployed size = `.next` **minus** `trace` and `types` (both removed in `amplify.yml`) **plus** every file the routes'
trace lists pull in from `node_modules` and the repo **plus** `public/`.

- **Calibration:** the job-430 tree measured 235.2 MB plus 2.4 MB of `public/` = **237.6 MB**, against Amplify's
  **237.40 MB**. That is within 0.1%.
- **Caveat:** Amplify builds under a longer folder path than the local `C:\tmp\…` copy, and the client lists contain
  absolute paths. The close match may therefore hide offsetting errors of a few MB. Stage 0's in-build reading
  settles this on Amplify's own machine.
- **⚠ Superseded 2026-12-02 (jobs 433/434, calibration).** That method matched job 430 within 0.1% by accident: on
  Amplify's machine it reads ~2.8 GB, because Amplify builds with `.next/standalone` and restores a 2.6 GB cache. The
  reading now counts **`.next/standalone` + `.next/static` + `public/`**, each real file once, links inside
  `standalone/` followed. Links that leave `standalone/` are reported, not counted (Windows links its top-level packages
  to the build's full copies, `next` alone 220 MB; Linux keeps them inside, and job 434's 184.1 MB says so).
  - **Local reading of the same rule:** build with `NEXT_PRIVATE_STANDALONE=true` (the switch Next honours and the
    Amplify build log names), then `node scripts/check-deploy-size.mjs --root=<checkout>`. Locally the rule reads about
    8 MB under Amplify's (209.3 against 217.8 on the Stage 1 code): Linux's native sharp and the longer paths.
  - **Evidence for the rule, and its limit:** Amplify's docs say the uncompressed compute bundle
    (`.amplify-hosting/compute/default`) cannot exceed 220 MB and give no limit for static files; the troubleshooting page
    shows the standalone layout; one outside write-up says Amplify rebuilds `node_modules` for the bundle from Next's trace
    lists. **No figure Amplify itself printed confirms the rule.** Only a refused build prints one, and the owner chose not
    to force one (2026-12-02: "focus on what we can do to lower the size"), so the rule rests on the docs and job 434's
    folder sizes. If static files do not count, the true room is ~31 MB larger than the reading says.

**How it was measured:**

- **Build:** a separate detached worktree (`C:\tmp\deploy-size`) with its own `pnpm install`, built with
  `next build --webpack` from `C:\` and the dev env pre-loaded. This is the V6 method, unchanged.
- **Measuring scripts:** byte breakdown, trace sizing and duplication analysis, kept in the session scratchpad.
  Stage 0 turns the method into one committed script.

### 3.2 Today's `dev` (dc346595b, Next 16.4.6): 228.7 MB of 230.7, **2.0 MB to spare**

| Piece | MB | Notes |
|---|---:|---|
| Per-screen client lists (`page_client-reference-manifest.js` ×367; the 840 route ones are ~0.3 KB) | **60.3** | every screen lists all 459 components; ~100% duplicated |
| Per-route trace lists (`*.nft.json` ×1,207) | **29.6** | avg 211 files each; 135 Next runtime files listed by ≥90% of routes; 2,087 unique files |
| Traced `node_modules` | **36.6** | sharp's native image library 20.0 (needed: logos, PDFs, iPhone photos), Next runtime 11.2, HEIC reader 2.0, react-dom 1.3, the rest ~2 |
| Browser JavaScript (`static/chunks`) | 28.2 | needed by browsers; one lazy 3.1 MB chunk |
| API route bundles (`route.js` ×840) | 24.7 | median 24 KB; ~8.4 KB of each is the fixed Next wrapper (7.1 MB in all) |
| Shared server chunks | 22.1 | Excel, PDF, Stripe and similar libraries live here, once each |
| Screen bundles (`page.js` ×367) | 14.1 | median 26 KB |
| Other `.next` (prerendered pages, root manifests, CSS, build cache 1.2) | ~8.8 | |
| Traced repo files + `public/` | 2.8 + 2.4 | legal markdown, icons, marketing images |

**Duplication:** route and screen bundles also carry **copies of the same small helpers**. In the 1 November build,
11.3 MB of their 25.4 MB was repeat copies of modules of 1–2 KB, such as the error-reporting wrapper in 349 bundles
and the request helpers in 380. Webpack's production server setting shares code only in pieces of at least 20 KB
(`minSize`), with a cap on pieces per entry, so smaller shared helpers are copied into every bundle instead (§4, C2).

### 3.3 The client-list defect

**Mechanism:**

- In Next 16.4.6's webpack `flight-manifest-plugin`, the shared start-up entries (`main-app`,
  `app-pages-internals`) build the root group's list by walking their **children**.
- Every screen's entry `dependOn`s `main-app`, so every screen is one of those children.
- The root list therefore collects every screen's components, and every screen inherits the root list.
- An instrumented build confirmed it. In the two-screen repro, every screen chunk was visited twice: once by its own
  entry and once by `main-app`'s walk.

**The correction is one rule:** the start-up entries skip children that are themselves entrypoints. Async children
are still walked. It was simulated with a measuring-only `--require` hook, so nothing was shipped and no package
was changed:

- **Repro:** each screen then lists only its own components (`a`: CLA, CA; `b`: CB; `c/d`: CD), and all three render.
- **Full app:** the lists fall from **60.3 to 24.0 MB**, a typical screen from ~164 KB to 47–91 entries, and
  the deployed size from **228.7 to 192.5 MB (38.2 MB to spare).**
- **Render check on that build:** `next start` served 16 public URLs, and three fixture logins crawled 169 signed-in
  screens two links deep: `uat-coach@uat-test-org.local` (37), `uat-club-owner@uat-rep-club.local` (97) and
  `uat-admin@uat-test-org.local` (35). Result: 0 render failures, no "could not find the module" line in the server
  log, and every status 200, 307 or 404.
- **Why the failure mode is safe:** a screen whose list missed a component it renders fails loudly at render with
  an error page. It never ships a quietly wrong screen.

Turbopack does not have this defect: the same repro produces per-screen lists there.

**Built 2026-12-02 (Stage 1):** `lib/build/client-list-fix.js`, applied from `next.config.ts`'s `webpack()` hook. Two
findings from building it:

- **Which compiler:** Next adds `ClientReferenceManifestPlugin` to the **client** compiler only (`webpack-config.js`,
  `isClient ? new ClientReferenceManifestPlugin(…) : new FlightClientEntryPlugin(…)`). The correction wraps that one
  instance; the server compilers are untouched.
- **`app-pages-internals` does not exist in a production build.** Neither the repro nor the full app has that
  entrypoint (it is a client entry `next dev` adds). The simulation skipped it silently; the correction overrides it
  when present, and only a missing `main-app` fails the build. The ">50% of components" assertion is the backstop.

### 3.4 How fast it grows

Measured the same way on `dev` as of 1 November (41c29334d, Next 16.3.0): **173.9 MB**, against 228.7 MB today.
About 3 MB of the difference is the Next 16.4.6 bump (NEXTJS_UPGRADE_PLAN.md §8). The rest, **about 52 MB in
31 days**, is the app's own growth:

| Piece | 1 Nov | 2 Dec | Growth |
|---|---:|---:|---:|
| Client lists | 44.2 | 60.3 | +16.1 |
| API route bundles | 14.9 | 24.7 | +9.8 |
| Trace lists | 21.2 | 29.6 | +8.4 |
| Browser JS | 21.6 | 28.2 | +6.6 |
| Shared server chunks | 15.7 | 22.1 | +6.4 |
| Screen bundles | 10.5 | 14.1 | +3.6 |

**In that month:**

- **Added:** 56 screens (311 → 367), 177 API routes (663 → 840) and 36 interactive components (423 → 459).
- **Earlier months were lighter.** By file count: 1 Oct to 1 Nov added 22 screens and 120 routes. 12 Aug to 1 Oct
  added 14 screens and 75 routes.

**Cost per unit today:**

- **A new screen:** about 230 KB (164 KB of list, 25 KB of trace list, 38 KB of code).
- **A new interactive component:** about **130 KB**, because it is copied into all 367 screens' lists. This is why
  growth speeds up as the product gets bigger.
- **A new API route:** about 54 KB.

**A typical feature** (3 screens, 10 API routes, 5 components) costs about **2–2.5 MB today**, and about **1 MB once
Stages 1–2 land.**

**What the cuts buy:**

- After Stage 1, a screen costs ~128 KB and a component costs only its own screens. November's 52 MB month would
  have been ~39 MB, and an October-like month ~15 MB.
- **38 MB to spare therefore buys roughly one November-pace month, or two to three October-pace months.**
- **Stage 2 takes the room to ~58 MB** and slows growth further, because new routes stop copying shared helpers
  (§4, C2).
- **Together that is roughly 2 months at November's pace, or 4+ at October's.** It is not years, which is why
  Stage 0's reading and Stage 4's checkpoint are part of the plan, not extras.

## 4. Ways to cut it

| # | Cut | Saves (measured) | Risk | Customer notices | Checked by | Verdict |
|---|---|---:|---|---|---|---|
| C1 | **Correct the client-list defect** (§3.3) | **36.3 MB** now; lists then grow ~3.6 instead of ~16 MB a month | A screen missing a component would error loudly at render; the correction depends on Next internals | Nothing | §5 ladder; build-time assertion that the correction ran | **Do: Stage 1** (owner ask A1) |
| C2 | **Share small server helpers instead of copying them** (lower webpack's server `minSize`, lift the per-entry cap) | **19.7 MB** on top of C1: route and screen code 38.8 → 17.4 MB, shared chunks 22.1 → 17.9; trace lists +5.9 because routes list more shared files; 0 repeat copies left | More, smaller server files (474 → 1,606); slightly more file reads on a cold start | Nothing (a cold start may differ by milliseconds; measured in Stage 2) | §5 ladder plus a cold-start timing | **Built 2026-12-02 (Stage 2)**: −19.4 MB under the Amplify rule, §8 |
| C3 | Remove API routes nothing calls | ~1 MB (15–20 routes of ~54 KB; census 2026-12-02) | An outside caller (an old email link, a webhook) breaks | Nothing, if the census is right | Per-route confirmation; the endpoint guard tests | ~~Do, low priority~~ **Skipped 2026-12-03**: ~0.6 MB after Stage 2 |
| C4 | Flat (`hoisted`) package layout, which shortens every path in the trace lists | 12.4 MB (simulated) | Changes how every package is installed: phantom dependencies, sharp, Amplify's own bundling (pnpm symlinks have broken Amplify builds before) | Nothing | Full ladder | **Reserve**, revisit if room falls under 25 MB after Stage 2 |
| C5 | Shorter package-store folder names | 3.8 MB (simulated) | Install layout change, small gain | Nothing | Full ladder | Reserve (weaker C4) |
| C6 | Merge rarely used API routes into fewer handlers | ~50 KB per route merged | Large refactor; access-check regressions | Nothing, if right | Full ladder plus every endpoint's tests | Reserve, only if the trend demands it |
| C7 | Rewrite the client lists after the build | same as C1 | Rewrites framework output with more code and more fragility than C1 | Nothing | — | Rejected in favour of C1 |
| C8 | Delete the trace lists after the build | 29.6 MB on paper | The size match says Amplify reads them to choose which packages to ship, so deleting them would likely ship a server without its packages | Possibly every page | — | **Rejected** |
| C9 | Production build on Turbopack | **−1.2 GB (larger)**: 1.43 GB of `.next` plus 0.32 GB of traced repo files | sharp's native library still not traced (0.4 of 20 MB), which is the June 2026 photo outage | Photos, logos, PDFs break | — | **Rejected** (measured 2026-12-02) |
| C10 | Build cache (`.next/cache`), `public/` | 1.2 / 2.4 MB | The cache holds prerendered data the server reads | — | — | Not worth it |
| C11 | Heavy packages out of route bundles | ~0 | — | — | — | Already true (shared chunks) |

## 5. What is re-verified after each cut

Every stage that changes the build runs the whole ladder on the stage's commit. No cut ships on a local build alone.

1. **Local production build** (V6 method). Builds cleanly, size measured and recorded in §8, the correction's
   assertion passes (Stage 1), and the casing warning count is 0.
2. **`next start` checks** (V6 list):
   - the three share images, byte-compared with the previous build;
   - a tournament's rules PDF with a logo, which must contain the image (sharp ran);
   - `/_next/image` with an SVG answers 400;
   - the registrations Excel template opens as a workbook;
   - a coach calendar feed answers `text/calendar`;
   - signed out, the coach portal answers 307 to sign-in.
3. **Signed-in crawl.** The three fixture logins above, two links deep, with 0 render failures and no "could not
   find the module" in the server log. The crawl script becomes `.probe`-free in Stage 0 so every stage reuses it.
4. **Staging (Amplify dev job).**
   - Job SUCCEED.
   - The size line in the log (Stage 0) agrees with the local figure within 2 MB.
   - The same checks run against `dev.fieldlogichq.ca`.
   - Compute logs for the hour after deploy show 0 `Cannot find module`, 0 `Could not find the module`, 0 `sharp`,
     0 `heic` and 0 `ERROR`.
5. **iPhone photo upload (walk §609).** It is the only proof the HEIC reader loads in a deployed build, so the owner
   walks it on staging for Stages 1 and 2.
6. **The layout sweep on staging.** A whole-product sweep with nothing NEW failing. Stage 1 changes what each server
   render is told about its components, so the sweep's browser load of every screen is the broad check that pages
   still come alive.

## 6. Stages

### Stage 0 — The size reading (needs A2)

- [x] `scripts/check-deploy-size.mjs`, the one home for the method in §3.1 (2026-12-02).
  - Reads a finished `.next` and prints total, the cap, MB to spare and the top pieces.
  - Exits non-zero only with `--fail-under=<MB>`; a reading it cannot take never fails a report-only build.
  - Symlink-aware, so it works on both Turbopack and webpack output.
  - Unit test on a fixture tree (`tests/unit/check-deploy-size.test.ts`).
  - Agrees with the planning session's trace measure on the same build (192.6 MB both ways, §8).
- [x] `npm run check:deploy-size` (reads the last local production build; it never builds). `--root=<dir>` reads
  another checkout's build.
- [x] `amplify.yml`, after the `rm` lines (A2). Committed 18873839f 2026-12-02; its dev stop failed dev job 433 and was
  report-only on every branch until the reading counted what Amplify ships and Stage 2 had made room; **the stop returned
  d23b9ac9b 2026-12-03 (owner yes)**, in its own commit:
  - prints the reading on every build;
  - **on `dev`**, fails the build when less than **10 MB** would be left, the "hotfix reserve" that keeps `master`
    from ever arriving at the limit (dev job 438 read 32.5 MB to spare, ~22 MB from firing);
  - **on `master`**, report-only, since Amplify enforces the cap there itself.
  - The stale `.next/cache/webpack` clear went in db3223716 (owner yes 2026-12-02), also its own commit.
- [ ] **Calibration (added 2026-12-02 after job 433; the rule was chosen from the docs and job 434, §3.1, but the refused-figure proof was not run, so this stays open):** read the per-folder breakdown in the next staging logs, decide
  what Amplify actually packages (`.next/cache` evidently not; the ~148 MB of "other .next files" unknown), make the
  script count exactly that, and check it against a figure Amplify itself reports (a refused build's byte count, or
  a known margin).
- [x] `.claude/commands/release.md` §1d-0 step 7: the summary quotes the staging build's reading. The release gate
  gains no build step (§9).
- [x] Signed-in crawl promoted from a probe to `scripts/smoke-signed-in.mjs` (`npm run smoke:signed-in`; dev DB only,
  host guard; the three standard logins by default, `--base=` for staging), reused by §5.

### Stage 1 — Correct the client-list defect (needs A1)

- [x] Implement the correction as recommended in A1: a small webpack plugin in our config, scoped to the moment
  Next writes the client lists, with build-time assertions (2026-12-02, `lib/build/client-list-fix.js`; it wraps the
  client compiler's plugin instance's `createAsset` rather than tapping `processAssets` around it, which is the same
  window; see §3.3 for the two findings).
  - **Scope:** it takes effect only while Next's `ClientReferenceManifestPlugin` writes its asset, from
    `processAssets` at the same stage just before that plugin until just after. During that window `main-app` and
    `app-pages-internals` skip children that are entrypoints. Chunking is not affected.
  - **Assertion 1:** the build **fails** if those entries or the plugin are not found, so a Next upgrade that changes
    internals stops the build instead of silently regrowing.
  - **Assertion 2:** the build **fails** if any screen's list holds more than 50% of all components, a sign the
    correction did not take.
- [x] Unit test: the two-screen repro's expected lists, run against a fixture build. Too heavy for `npm test`, so it
  is `npm run check:client-lists` (fixture `tests/fixtures/client-lists-repro/`; builds with and without the
  correction, and says when Next has fixed the defect itself). `tests/unit/client-list-fix.test.ts` pins the
  plugin's rules and every failure path on stand-in webpack objects.
- [x] `NEXTJS_UPGRADE_PLAN.md` ladder gains a rung: V6b, "client lists per screen, still corrected?"
- [ ] §5 ladder in full, owner walks §609, and the staging sweep. Local rungs 1–3 passed 2026-12-02; staging rung 4
  passed on job 434 the same day except its in-build size figure, which is not yet calibrated (§8). §609 and the
  sweep remain.
- [ ] **Upstream:** if A4 is yes, file the two-screen repro on the Next.js tracker with no customer data, then
  remove our correction when a fixed Next ships. Draft for the owner to read:
  [DEPLOY_SIZE_NEXTJS_ISSUE_DRAFT.md](DEPLOY_SIZE_NEXTJS_ISSUE_DRAFT.md) (not posted).
- Expected: **~192 MB, ~38 MB to spare.**

### Stage 2 — Share small server helpers (needs A3)

- [x] In the config's `webpack()` hook, for the production Node server build only: `splitChunks.minSize` down from
  20 KB, and the per-entry request caps lifted (2026-12-02, `lib/build/server-chunking.js`, applied from
  `next.config.ts`; `tests/unit/server-chunking.test.ts`).
  - **What Next does:** for the Node server it returns only `{ filename, chunks: 'all', minChunks: 2 }`
    (`node_modules/next/dist/build/webpack-config.js`), so webpack's own defaults decide: 20 KB `minSize` and 30 chunks
    per entry. The change sets `minSize: 0` and both caps to `Infinity` and touches nothing else.
  - **Scope:** `!dev && isServer && nextRuntime === 'nodejs'`. Dev, the client and the edge runtime keep Next's setting.
  - **Fails the build** if the server compiler has no `splitChunks` object to adjust.
  - **Setting:** `minSize: 0` (the simulated one) gave 1,606 server chunk files, the same as the simulation. That is not
    extreme, so the 2–5 KB fallback was not tried; the cold-start timing decides.
- [x] Cold-start timing on staging, before and after, for three screens and two API routes (first request after
  deploy), 2026-12-03: **no difference** (§8; a new instance takes ~10 s under both stages).
- [ ] §5 ladder: local rungs 1–3 and staging rung 4 (job 438: size 198.2 MB, 32.5 MB to spare; every check; clean logs for
  the hour) passed; §609 and the sweep remain.
- Expected: **~173 MB, ~58 MB to spare.** The simulated setting was `minSize: 0` with both request caps unlimited,
  giving 1,606 server chunk files. A higher `minSize` (say 2–5 KB) trades a little size for fewer files if the
  cold-start timing asks for it.
- The growth this removes: every new API route stops carrying its own copy of the shared helpers. November's route
  bundle growth (+9.8 MB) shrinks with it.

### Stage 3 — Housekeeping (no ask)

- [x] **Skipped, owner ruling 2026-12-03: not worth doing at the current size.** Nothing was deleted and no route was
  proved or disproved. The 16 routes in §8 stay.
  - **Why:** the "~1 MB" was measured before Stage 2. After Stage 2 a route costs about 12 KB of code plus ~29 KB of
    trace list, so all 16 are about 0.6 MB, under 2% of the 32 MB of room left. The only gain is less surface to keep
    secure; the only risk is deleting a route something still calls.
  - **For the next census:** do not offer these 16 again for size. Reopen only as a security-surface cleanup, and then
    each route needs the full proof (code callers, `pg_cron`, outside callers, traffic, guard tests).
  - Confirmed separately: `connect-account-events` is a live Stripe webhook, not dead.

### Stage 4 — Trend checkpoint (after two months of readings)

- [ ] From the Stage 0 readings, compute MB per month. If room falls by more than **15 MB a month for two months
  running** after Stages 1–2, raise **A5**: C4 (−12 MB) as the next lever, and whether Amplify's single-bundle limit
  stays the long-term ceiling. The alternative is a host that does not cap the whole app as one bundle, which is a
  separate project with its own plan.

## 7. Owner asks

**Ruled 2026-12-02 (owner: "I agree with your recommendations").** The rulings:

- **A1, A2, A3 and A4: yes, as recommended.**
- **Sequence, as recommended:**
  - Stage 1 and Stage 0 go out in one push, ahead of the event-page layout work. Stage 1 must land with or before
    the dev size stop, because 2 MB of room is under its 10 MB line.
  - Stage 2 follows about a week later, on its own.
  - Stage 3 is housekeeping.
  - Stage 4 is the early-February checkpoint.
- **The upgrade hotfix:** route A goes ahead unchanged; Stages 1–2 reach production in the next full release.

The asks as they were put:

**A1 — Correct the Next.js client-list defect in our build.** *Recommend yes, as a small plugin in our own config
with build-time assertions* rather than a patch to the installed Next package:

- **Why the plugin:**
  - no lockfile change;
  - works the same under Amplify's pnpm 9 and the local pnpm 11, which a `patchedDependencies` patch would have to be
    proven on;
  - easy to remove when Next fixes it;
  - a changed Next internal fails the build loudly.
- **Why not the package patch:** it is the more literal fix, but it is tied to the exact Next version and two pnpm
  versions.
- **What it changes:** how the app is built. Customers see nothing.

**A2 — A size line in every Amplify build.** *Recommend yes.*

- Prints the deployed size on every build.
- Fails a **dev** build when less than 10 MB would be left, so `master` keeps room for a hotfix.
- **master** stays report-only.
- This is an `amplify.yml` change, in its own commit.

**A3 — Share small server helpers.** *Recommend yes, after Stage 1 is on staging*, so each change is measured and
walked alone. It changes the server build's chunking, and only the build.

**A4 — Report the defect to Next.js.** *Recommend yes.* It is a public issue with a two-screen reproduction, no
customer data and no product names. It is outward-facing, so it is your call.

**A5 — Later, only if Stage 4's trigger fires.** The install layout change (C4), and whether to evaluate other
hosting. *No recommendation until the readings exist.*

**Route A note (Next.js upgrade hotfix):** none of this needs to ride the hotfix. `master` plus the bump plus the
`.next/types` line is what that plan already covers. Stages 1–2 reach `master` in the next full release.

## 8. Measurements

**2026-12-02 baseline and the full-app simulation:**

- **Builds:** all `next build --webpack` in the separate worktree `C:\tmp\deploy-size`, with the dev env and no
  production env.
- **Deployed figures:** `.next` without trace and types, plus traced files, plus `public/`.
- **The Turbopack row** used `next build --turbopack`, with the same env and the symlink-aware trace measure.

| Build | Deployed | Spare | Notes |
|---|---:|---:|---|
| dev dc346595b (16.4.6), as is | **228.7 MB** | 2.0 | lists 60.3 · traces 29.6 · routes 24.7 · pages 14.1 · server chunks 22.1 · browser 28.2 · traced pkgs 36.6 |
| dev 41c29334d, 1 Nov (16.3.0), as is | 173.9 MB | 56.8 | lists 44.2 · traces 21.2 · routes 14.9 · pages 10.5 · server chunks 15.7 · browser 21.6 · traced pkgs 33.6 |
| dev dc346595b + C1 simulated | **192.5 MB** | **38.2** | lists 24.0; 16 public URLs + 169 signed-in screens, 0 failures |
| dev dc346595b + C1 + C2 simulated | **172.8 MB** | **57.9** | lists 24.0 · traces 35.5 · routes 9.7 · pages 7.7 · server chunks 17.9 (1,606 files) · browser 28.2; the same 16 public + 169 signed-in screens, 0 failures |
| dev dc346595b, Turbopack | ~1,750 MB | — | `.next` 1,432 (cache 996, server chunks 271, traces 67.5, lists 54.0); sharp native 0.4 of 20 MB traced |
| Two-screen repro (16.4.6), webpack | — | — | every screen lists all 4 own components; with C1, each lists only its own |
| Two-screen repro, Turbopack | — | — | per-screen lists already |

**2026-12-02, Stage 1 + 0 built (the plugin, not the simulation):**

| Build | Deployed | Spare | Notes |
|---|---:|---:|---|
| dev 754f0fb6f + Stage 1, local (`C:\tmp\deploy-size`) | **192.6 MB** (192,637,080 bytes) | **38.0** | `check:deploy-size --root`; lists 24.0 · traces 29.7 · routes 24.7 · server chunks 22.1 · pages 14.1 · browser 28.2 · traced pkgs 36.6 (sharp's Windows binary 20.0); the planning trace measure gives the same 192.6; largest screen list 80 of the app's 435 own components (18.4%), far under the 50% stop; 0 casing warnings |
| 18873839f, staging (Amplify dev job 433) | **3,055.1 MB as read (wrong)** | — | build and the correction's assertions passed (client lists 25.5 MB on Linux); the reading counted `.next/cache` 2,652.5 MB, "other .next files" 147.6, trace lists 74.6 (vs 29.7 local: Amplify's longer folder path), traced packages 54.2 (`next` 27.9, sharp's Linux libvips 18.9); the dev stop failed the job |

**Calibration (job 433, 2026-12-02).** The local method (§3.1) matched job 430's refused figure within 0.1%, and on
Amplify's own machine it is off by ~2.8 GB, so that match was the offsetting errors §3.1's caveat warned about.
What is known: Amplify restores `.next/cache` between builds (`cache.paths`), it reached 2.65 GB, and job 432 deployed
with it present, so Amplify does not package it whole. What is not known: the 147.6 MB of top-level `.next` files that
do not exist locally, and whether Amplify counts trace lists and traced packages as the method does. The reading now
prints `.next` by folder; the next staging logs supply the facts, and the stop returns only when the method agrees with
a figure Amplify itself reports.

**Job 434 (0ee0d4e1f, report-only, SUCCEED 2026-12-02) answered most of it.** `.next` by folder on Amplify's machine:
`cache/webpack` 2,650.4 · **`standalone/` 184.1** · `server/` 126.8 · `static/` 31.3 · `cache/fetch-cache` 1.2 MB.

- `cache/webpack` is a stale webpack cache from before `config.cache = false`, carried forward by `cache.paths`.
  Nothing writes it any more. Clearing it would shorten the cache restore; it is not shipped.
- **`.next/standalone` exists only on Amplify** (Amplify's Next.js support builds standalone output). It holds the
  server, its copy of the traced packages and the trace-listed files, so **what Amplify ships is most likely
  `standalone/` + `static/` + `public/` ≈ 184.1 + 31.3 + 2.4 = 217.8 MB, about 13 MB to spare, not the 38 MB the
  local method gives.** Not yet proven: Amplify prints no bundle size on success. The way to prove it is a figure
  Amplify reports, which only a refused build prints. The next readings (Stage 0's purpose) settle the trend either
  way.
- **Consequence:** if ~13 MB is right, the dev stop at 10 MB would sit ~3 MB from firing, and **Stage 2 (~20 MB) is
  more urgent than "about a week later"**. The calibration box above decides the counting rule (standalone + static +
  public, measured with links followed) before the stop returns.

**Staging §5 on job 434 (`dev.fieldlogichq.ca`, the Stage 1 correction live):** 16 public URLs 0 render failures; the
signed-in crawl 37 + 97 + 35 screens, 0 failures; the V6 list all PASS, share images **byte-identical** to the
uncorrected staging build (job 432), the rules PDF carries the sharp-converted logo, the Excel template opens, the
calendar feed answers `text/calendar`. Compute logs 23:18–23:22 UTC: 0 `Cannot find module`, 0 `Could not find the
module`, 0 `sharp`, 0 `heic`, 0 `ERROR` , and the same five at 0 for the full hour 23:18–00:17 UTC.

**Local §5 ladder on that build (`next start` :3100, dev env):**

- **Public smoke:** 16 URLs, 0 render failures (the same list and statuses as the simulation).
- **Signed-in crawl** (`npm run smoke:signed-in`): `uat-coach` 37 screens, `uat-club-owner` 97, `uat-admin` 35, 0
  failures; server log has no "Could not find the module". The log's only error is the OG renderer failing to
  download a dynamic font for the ★ glyph (a Google Fonts fetch, unrelated to the lists).
- **V6 list:** three share images (`/share-card.png`, `/milton-bats`, `/milton-bats/battle-of-the-bats`)
  **byte-identical** to the uncorrected build serving staging (job 432); the rules PDF of
  `stage1-metro-sports/stage6-register-open` (tournament logo, has rules) 200 `application/pdf` with an embedded
  image; SVG through `/_next/image` 400; the registrations Excel template opens as a workbook; the coach calendar feed
  200 `text/calendar` (15 events); signed out, the coach portal 307 to sign-in. Probe: `.probe/deploy-size/ds-v6.mjs`.
- **Repro:** `npm run check:client-lists` passes (`a: CA, CLA · b: CB · c/d: CD`); without the correction every screen
  still lists all four, so Next 16.4.6 still has the defect.

**2026-12-02, the calibrated reading and Stage 2 (local, Amplify's layout).** Both builds: `next build --webpack` in
`C:\tmp\deploy-size` with `NEXT_PRIVATE_STANDALONE=true`, dev env, read with the new rule (`standalone/` + `static/` +
`public/`). Stage 1 code is 4ea486635; Stage 2 adds `lib/build/server-chunking.js` and its call.

| Build | Rule reading | Spare | Notes |
|---|---:|---:|---|
| Stage 1 (4ea486635), local standalone | **209.3 MB** | 21.3 | standalone 175.6 · static 31.3 · public 2.4. On Amplify the same rule reads 217.8 (job 434), 13 MB spare |
| Stage 1 + Stage 2, local standalone | **189.9 MB** | **40.8** | standalone 155.9 · static 31.6 · public 2.4; **−19.4 MB** |

- **What moved (plain `.next/server`):** route bundles 24.7 → 9.7 MB, screen bundles 14.1 → 7.7, shared server chunks
  22.1 → 18.0 (1,606 files), trace lists 29.7 → 35.5 (+5.8, the simulation said +5.9). The trace lists are counted by
  the rule, so the gain is the −19.4 above, not the −19.7 of the simulation. Applied to Amplify's 217.8 MB the room would
  be about 32 MB.
- **Inside `standalone/` after Stage 2, local:** `next` 27.7 · sharp's native library 20.0 · shared server chunks 18.0 ·
  `[orgSlug]/admin` screens 17.6 · `api/admin` 12.3 · `[orgSlug]/coaches` 9.7 · `api/coaches` 8.4 · `api/platform-admin` 4.3 ·
  `public/` 2.4 · libheif 2.0. **No cheaper or safer cut than C2 is hiding in there.** `next` and sharp are needed. The one
  large "maybe" is the 29.6 MB of trace lists copied into `standalone/.next/server`: the server does not read them at run
  time, but Amplify's own packager may, and nothing proves either way (C8 stands). To be raised separately if room is
  needed.
- **Windows links:** on Windows `standalone/node_modules/next` (and sharp, heic-decode) link to the build's full copies
  (221 MB through links). The reading does not count them and prints the number. Linux Amplify should print none; the next
  staging log shows it.
- **Local §5 ladder on the Stage 2 build (`next start` :3100, dev env):**
  - **Public smoke:** 16 URLs, same statuses as Stage 1.
  - **Signed-in crawl:** `uat-coach` 37, `uat-club-owner` 97, `uat-admin` 35, 0 failures; 0 "could not find the module" /
    "cannot find module" in the server log (its one error is the OG renderer's Google Fonts download, as before).
  - **V6 list:** all PASS; the three share images **byte-identical** to the Stage 1 build's; rules PDF carries the logo;
    SVG through `/_next/image` 400; Excel template opens; calendar feed `text/calendar` (15 events); signed-out coach portal
    307.
- **On Amplify's own machine (the reading in the build log):**

  | Job | Commit | Rule reading | Spare | Notes |
  |---|---|---:|---:|---|
  | 437 | b7cdb3eb1 (Stage 1, new reading, stale cache cleared) | **217.9 MB** | **12.8** | standalone 184.2 · static 31.3 · public 2.4; **no links leave `standalone/`** on Linux, so the Windows quirk above is local only; the local rule had predicted 217.8 |
  | 438 | 0e81e8aff (Stage 2) | **198.2 MB** | **32.5** | standalone 164.5; **−19.7 MB** on Amplify's own machine, the local figure was −19.4 |

  The `rm -rf .next/cache/webpack` step ran in job 437 (the stale 2.65 GB cache is no longer saved). The refused-build proof
  of the rule was not run (owner, 2026-12-02), so these are readings of the likeliest rule, not Amplify's own byte count.
- **Staging §5 on job 438 (`dev.fieldlogichq.ca`):** 16 public URLs (200, 307 or 404 as before); signed-in crawl 37 + 97 +
  35 screens, 0 failures; V6 list all PASS, share images byte-identical; compute logs 04:08–05:10 UTC: 0 `Cannot find
  module`, 0 `Could not find the module`, 0 `sharp`, 0 `heic`, 0 `ERROR`.
- **Cold start.** Probe `.probe/deploy-size/ds-cold.mjs` (five requests: coach screen, club-admin screen, public page, Excel
  template API, calendar-link API; each timed first and again, ms) and `ds-burst.mjs` (concurrent requests; Amplify starts
  a new instance for the surplus, which shows as ~9 s requests).
  - **Locally (Windows, a fresh `next start` each round, 5 rounds each, first request, medians):** Stage 1 vs Stage 2:
    coach 466 vs 450 · club-admin 398 vs 392 · public 359 vs 373 · Excel API 450 vs 459 · calendar API 573 vs 582. **No
    difference**, at 1,606 files against 474.
  - **Staging, Stage 1 (job 437):** first request after the deploy 2,384 / 2,002 / 941 / 1,123 / 1,000; after 14 minutes
    idle 1,117 / 759 / 1,222 / 965 / 1,530 (an instance stays warm that long).
  - **Staging, Stage 2 (job 438):** first request after the deploy **10,300** / 1,504 / 740 / 1,044 / 1,162; after 40 minutes
    idle 1,424 / 1,583 / 1,247 / 755 / 914. Bursts of 8 to 24 concurrent requests: the surplus request each time takes
    **8.8–10.4 s** (a new instance starting), the rest ~1 s.
  - **Staging, Stage 1 again (job 439, a RETRY of job 437, owner yes 2026-12-03):** first request after the deploy
    **10,660** / 2,371 / 1,153 / 1,306 / 1,257; bursts of 8 and 24 on a fresh deploy: the surplus requests **8.5–11.2 s**,
    the rest ~0.7–0.9 s.
  - **Read: Stage 2 does not slow a cold start.** A warm instance is the same under both (second-request columns), a new
    instance takes about 10 s under both (the 2.4 s first reading under job 437 was an instance that was already running),
    and locally a fresh start is identical. The ~10 s itself is Amplify starting an instance, not our chunk count. Stage 2
    was put back with a RETRY of job 438 (job 440).

**Uncalled API routes** (census 2026-12-02, helper; **a lead, not evidence, and not acted on: Stage 3 was skipped
2026-12-03 because 16 routes are about 0.6 MB after Stage 2**; see §6 Stage 3):

- `platform-admin/orgs/[id]/addons`
- `platform-admin/orgs/[id]/identity`
- `platform-admin/email-templates` (list)
- `platform-admin/observability/sweep`
- `admin/accounting/categories`
- `admin/accounting/budget-plan/lines/[lineId]/periods`
- `admin/house-league/seasons/[seasonId]/form/documents/[documentId]/versions`
- `admin/sponsorships/form/documents/[documentId]/versions`
- `admin/rep-teams/dues/send-automated-reminders`
- `coaches/[orgSlug]/teams/[teamId]/budget-plan/lines/[lineId]/periods`
- `coaches/[orgSlug]/teams/[teamId]/tryout-evaluators/[evaluatorId]`
- `official/[orgSlug]/score`
- `auth/me`
- `auth/invitations` (list)
- `public/fan-push/subscribe` (answers 410)
- `public/fan-push/unsubscribe`

## 9. Decisions

- **Decision:** the target is "room that lasts", read from the trend, not a fixed number.
  - **The trend:** at November's pace even 50 MB is about six weeks. At October's pace it is about four months.
  - **Concrete targets:** ≥35 MB to spare after Stage 1, and ≥55 MB after Stage 2.
  - **Rationale:** a fixed target would hide the growth rate, and the growth rate is the real risk.
- **Decision:** the size guard lives in the Amplify build, not the release gate.
  - **Rationale:** staging already builds every commit before release, on the real machine with the real figure. A
    release-gate build would add ~6 minutes and 7 GB of memory to every release to compute a less exact number.
- **Decision:** a 10 MB hotfix reserve, enforced on dev only.
  - **Rationale:** a dev build that leaves less would hand `master` a release that cannot take a hotfix. Failing dev
    is cheap; failing a production hotfix is not.
- **Decision:** nothing that changes what customers see is on the list.
  - **Rationale:** the brief's rule. Every cut above is invisible by construction, and the sweep and walks prove it.

## 10. Words for /marketing

None. No customer-visible words change.

## 11. Open questions

- [x] A1–A4 (§7), ruled yes 2026-12-02.
- [ ] Is November's pace the new normal? Stage 0's readings answer it; Stage 4 acts on it.
