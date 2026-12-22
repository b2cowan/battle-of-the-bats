# Shrink the deployed build — Implementation Plan

> **Status:** Ruled 2026-12-02 (A1–A4 yes, as recommended). Stages 1 and 2 on production since job 300, 2026-12-06.
> **Investigation 2026-12-21 (§12): Amplify counts the server folder only, proven to the byte against the package it
> stored for the refused job 430.** Today's release (8697912bc; dev job 502, production job 306) is **184.6 MB of
> 230.7, 46.1 MB to spare**; the build's own reading says 218.9 / 11.8 because it adds the browser files Amplify does
> not count, so the 10 MB dev stop would fire about 34 MB early. True growth since Stage 2 is **25.7 MB per 30 days**.
> **Ruled 2026-12-21: A6–A9 yes, A10 no** (§7). **Stage 5 built 2026-12-21:** the reading now counts the server folder
> (`.next/standalone` plus the fixed 4.2 MB Amplify adds, equal to its stored package on eight jobs), the 10 MB dev stop
> is back on that figure, and `npm run check:deploy-package` reads Amplify's own package for any job. Proven on dev
> job 506: 189,493,783 bytes printed, 189,493,785 packaged. **Stage 6 tested 2026-12-21 (dev job 508): no effect as
> built.** Deleting the lists from the standalone copy left Amplify's package unchanged, because Amplify packages the
> build's own `.next/server`; the line came out the same hour (4b244faf1). **A11 tested 2026-12-21 (dev job 510):
> failed, and C8 is rejected for good.** Deleting the originals too made Amplify ship a short build: its package lost
> the lists and also 184 package files (the HEIC photo reader among them) and the server's copy of `public/`, 59.3 MB
> against 49.8 of lists. **Amplify's packaging reads the original lists to choose what to ship.** The line came out
> the same hour (0dd35fa8f). Real room is **40.7 MB** (dev job 509), the 10 MB line about **26 January 2027**. **Stage
> 7's hosting trial starts in the first week of January 2027** (A9). A separate platform-admin deployment was measured
> the same day and is not a size lever (§12.9). **Stage 8 written 2026-12-21** (owner yes): two small cuts (~8 MB),
> then a measuring session on what each route costs; prompt
> [DEPLOY_SIZE_STAGE8_MEASURE_PROMPT.md](DEPLOY_SIZE_STAGE8_MEASURE_PROMPT.md). **Stage 8 run 2026-12-21:** the Help
> guides are built once (b38495093, dev job 513: **186.4 MB, 44.3 MB to spare**, 10 MB line about **30 January 2027**);
> Next's documentation is added by Amplify itself, so no config line removes it; the measuring found 13.8 MB more for
> low risk (asks **A12, A13, A15**, recommended yes) and about 35 MB at most (§7). **A12, A13 and A15 ruled yes and
> built the same night** (dev jobs 514–516): **172.2 MB, 58.5 MB to spare**, the 10 MB line about **16 February 2027**.
> Stage 8 took 17.8 MB in all. **Stage 7 groundwork 2026-12-21**
> ([DEPLOY_SIZE_STAGE7_NEWER_AMPLIFY_INVESTIGATION.md](DEPLOY_SIZE_STAGE7_NEWER_AMPLIFY_INVESTIGATION.md)): the newer
> Amplify is ruled out on its documented limits, and the long-term home is a container on AWS (A18). **Owner direction
> 2026-12-22: stay on today's Amplify until a trigger fires** (A25). Stage 9 measures Next's newer build engine, Stage
> 10 takes R4 in early January, and Stage 11 watches the room weekly. The move's plan is ready:
> [HOSTING_CONTAINER_MOVE_PLAN.md](HOSTING_CONTAINER_MOVE_PLAN.md).
> Prompts so far: [DEPLOY_SIZE_CALIBRATE_STAGE2_BUILD_PROMPT.md](DEPLOY_SIZE_CALIBRATE_STAGE2_BUILD_PROMPT.md)
> (Stages 0–1 were [DEPLOY_SIZE_STAGE01_BUILD_PROMPT.md](DEPLOY_SIZE_STAGE01_BUILD_PROMPT.md)); the A11 test is
> [DEPLOY_SIZE_STAGE6_ORIGINALS_TEST_PROMPT.md](DEPLOY_SIZE_STAGE6_ORIGINALS_TEST_PROMPT.md); Stage 9 is
> [DEPLOY_SIZE_STAGE9_ENGINE_MEASURE_PROMPT.md](DEPLOY_SIZE_STAGE9_ENGINE_MEASURE_PROMPT.md) and Stage 10 is
> [DEPLOY_SIZE_STAGE10_R4_PROMPT.md](DEPLOY_SIZE_STAGE10_R4_PROMPT.md)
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
- **✅ Settled 2026-12-21 (§12.1): static files do not count.** No refusal had to be forced: Amplify keeps the package
  it built for every job, including the refused one. Job 430's package holds `compute/` = **237,404,909 bytes**, the
  exact figure Amplify printed, with `static/` (33.6 MB) beside it uncounted. **The true rule is the `compute/default`
  folder of the stored package, every file counted.** Every figure in this plan read by the standalone + static +
  public rule (217.9, 198.2, 218.9 and their "spare" figures) is about 30–34 MB too high; §12.2 has the true series.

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
| C4 | Flat (`hoisted`) package layout, which shortens every path in the trace lists | 12.4 MB (simulated); **re-measured 2026-12-21 on Amplify-named lists: 21.9 MB**, ~2.9 MB a month less growth (Stage 8 L3) | Changes how every package is installed: phantom dependencies, sharp, Amplify's own bundling (pnpm symlinks have broken Amplify builds before) | Nothing | Full ladder | **Reserve**, revisit if room falls under 25 MB after Stage 2 |
| C5 | Shorter package-store folder names | 3.8 MB (simulated); **measured 2026-12-21: 8.0 MB; taken the same night: −8.5 MB on dev job 515** for a 60-character cap (`virtual-store-dir-max-length=60`, the Windows default; Amplify uses 120), ~1.1 MB a month less growth (Stage 8 L2) | Install layout change, folder names only | Nothing | Stored package, full ladder | **Built 2026-12-21 (A13 yes, d4035f297)** |
| C6 | Merge rarely used API routes into fewer handlers | ~50 KB per route merged; **re-measured 2026-12-21: ~38 KB** (trace list plus client list; the code moves, it does not vanish) | Large refactor; access-check regressions | Nothing, if right | Full ladder plus every endpoint's tests | Reserve, only if the trend demands it |
| C7 | Rewrite the client lists after the build | same as C1 | Rewrites framework output with more code and more fragility than C1 | Nothing | — | Rejected in favour of C1 |
| C8 | Delete the trace lists after the build | 29.6 MB on paper | The size match says Amplify reads them to choose which packages to ship, so deleting them would likely ship a server without its packages | Possibly every page | — | **Rejected 2026-12-02. Reopened as ask A11 and tested 2026-12-21 (dev job 510): REJECTED FOR GOOD.** The 2 December reading was right. With the originals deleted (both copies), Amplify's stored package lost the 1,321 lists and also 184 `node_modules` files (all of `libheif-js`, 2.5 MB of `next`), the 48-file second copy of `public/` and 38 traced repo files: 59.3 MB against 49.8 of lists. Build, deploy and verify all succeeded, so only the package comparison caught it. Do not re-propose a delete of the lists in any form (Stage 6) |
| C9 | Production build on Turbopack | **−1.2 GB (larger)**: 1.43 GB of `.next` plus 0.32 GB of traced repo files | sharp's native library still not traced (0.4 of 20 MB), which is the June 2026 photo outage | Photos, logos, PDFs break | — | **Rejected** (measured 2026-12-02) |
| C10 | Build cache (`.next/cache`), `public/` | 1.2 / 2.4 MB | The cache holds prerendered data the server reads | — | — | Not worth it |
| C11 | Heavy packages out of route bundles | ~0 | — | — | — | Already true (shared chunks) |

**Re-measured 2026-12-21 on the package Amplify stored for today's build: §12.3.** It changes three rows. **C8** was
rejected on the belief that Amplify picks packages from the trace lists; the stored package shows Amplify ships Next's
finished standalone folder, so the narrower cut the Stage 2 notes held back (§8, "the one large maybe": the lists
*inside* the shipped folder) is now the largest lever, **49.5 MB**, and is ask A7. **C4** and **C5** only shorten paths
inside those same lists, so they are worth nothing if A7 works and stay in reserve for the case that it does not.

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
- [x] **Calibration (added 2026-12-02 after job 433): answered 2026-12-21 (§12.1).** Amplify packages `compute/default`
  (Next's standalone folder plus `public/`, a start script and the env file) and `static/`; only `compute/` is held to
  the cap. Checked against the figure Amplify printed for job 430: equal to the byte. The script counts the true rule
  since Stage 5 (2026-12-21).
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

- [x] From the Stage 0 readings, compute MB per month. If room falls by more than **15 MB a month for two months
  running** after Stages 1–2, raise **A5**: C4 (−12 MB) as the next lever, and whether Amplify's single-bundle limit
  stays the long-term ceiling. The alternative is a host that does not cap the whole app as one bundle, which is a
  separate project with its own plan.
  - **Raised early, 2026-12-21 (§12.2).** Two months have not passed, so the trigger has not fired by its letter. By
    its purpose it has: room fell **15.9 MB in 18.6 days (25.7 MB per 30 days)**, and 33 MB per 30 days over the last
    five. A5 is answered by §12 and asks A7 and A9. The next lever is the trace-list cut (A7), not C4.

### Stage 5 — Make the reading count what Amplify counts (A6 yes 2026-12-21; built the same day)

- [x] `scripts/check-deploy-size.mjs`: the figure the first line and `--fail-under` use is Amplify's server folder,
  `.next/standalone` as the script reads it plus `AMPLIFY_ADDS_BYTES`, not standalone + static + public. Static and
  public are still printed, labelled as not counted. The trace lists inside standalone are printed as their own figure
  (bytes and file count), which is the line Stage 6 moves.
- [x] **Reconciled against the stored packages: the gap is a fixed amount Amplify adds, not a fault in the walk.**
  Package `compute/` minus standalone as the build log read it: 4,197,211 bytes on dev jobs 437, 438 and 449;
  4,197,209 on 458 and 478; 4,215,411 on 499 and 502; 4,215,410 on 504. It did not move while the app grew 20 MB, so
  it is Amplify's own addition after our build commands (the files no trace list names: `next/dist/docs` 3.4 MB, parts
  of `next/dist/lib` and the CLI, its start script). The constant is 4,215,411; a Next.js upgrade may move it by a few
  KB. **Proven on the first staging build of the corrected check (dev job 506, 0f913bc75, 2026-12-21): the build
  printed 189,493,783 bytes and Amplify's stored package is 189,493,785, two bytes apart.** The stop read 41.2 MB to
  spare and let the build through.
- [x] `amplify.yml`: the comment block states the proven rule, and **the 10 MB dev stop is back** (it was report-only
  for dev job 504 under A8, commit 176fa99a3, after job 503 stopped on the old over-count with about 42 MB of real
  room). `master` stays report-only. On today's figures the stop fires about 34 MB of growth later than it did.
- [x] `scripts/read-amplify-package.mjs` (`npm run check:deploy-package`; `-- --job=<N>`, `--branch=master`,
  `--compare=<N>`): read-only, reads only the index at the tail of the stored zip (a few MB), prints the server folder
  against the cap, the static folder, and the pieces; `--compare` reports what differs between two jobs' server
  folders with the trace lists and `node_modules` called out, which is Stage 6's proof. `/release` §1d-0 step 7 now
  quotes its first line. Unit test: `tests/unit/read-amplify-package.test.ts`.
- [x] `tests/unit/check-deploy-size.test.ts` follows the rule change (static no longer trips the stop).

### Stage 6 — Trace lists out of the shipped server folder (A7 and A11 yes 2026-12-21; tested twice the same day: closed, nothing can be saved this way)

- [x] After the build and before the reading, `amplify.yml` deletes the per-route `*.nft.json` under
  `.next/standalone/.next/server/app` only (1,317 files, 49.6 MB on dev job 506). Narrower than first written, on
  purpose: the originals under `.next/server/` stay, and so do the four lists that describe the server itself
  (`instrumentation` and `middleware` inside standalone, 40 KB; `next-server` and `next-minimal-server`, 358 KB, which
  job 506 showed Amplify adds to the package itself, so its packaging does handle those two). Guarded with a
  directory test so the line can never fail a build that has no standalone folder.
  Committed 111ca91c5.
- [x] **Result, dev job 508 (111ca91c5) against dev job 507 (03f8185dd, the same code without the line): no change
  in what Amplify packaged.** The build did delete the lists from standalone (its own reading fell to 140,119,164
  bytes, 0 lists left). Amplify's stored package still holds **all 1,325 lists, 50.1 MB**; its server folder is
  189,844,160 bytes against 189,843,130; `node_modules` is identical, 2,724 files. Build, deploy and verify all
  succeeded. So **Amplify takes the `.next` part of its server folder from the build's own `.next/server`, not from
  standalone's copy** (its package also carries `next-server.js.nft.json`, which standalone never holds). Standalone
  is the same SIZE as that part, which is why the Stage 5 reading matches to the byte, but it is not what is copied.
- [x] **The line was removed the same hour.** With it in, the reading under-counted by 49.7 MB (140.1 MB printed,
  189.8 MB packaged) and would have blinded the 10 MB stop. `amplify.yml` and `scripts/check-deploy-size.mjs` now
  carry the rule this taught: the two copies must always match; nothing is deleted from one alone.
- The §5 ladder was not run on job 508: its package is the same as job 507's, so there was nothing new to verify.
  A "before" set of the staging checks was taken on job 506 (8 of 8 pass, `.probe/deploy-size/v6-staging-before-s6`).
- [x] **Second test, delete the originals too (ask A11, ruled yes 2026-12-21; prompt
  [DEPLOY_SIZE_STAGE6_ORIGINALS_TEST_PROMPT.md](DEPLOY_SIZE_STAGE6_ORIGINALS_TEST_PROMPT.md)): FAILED, line removed
  the same hour.** Before it: a unit case pins that the reading is still taken, and the guarded build passes, with no
  trace list anywhere (10ad4d455); "before" staging checks on job 509, 8 of 8 (`.probe/deploy-size/v6-staging-before-a11`).
  The line (ab237e9f2) deleted `*.nft.json` under `.next/server/app` and `.next/standalone/.next/server/app`, leaving
  the four server lists.
- [x] **Result, dev job 510 (ab237e9f2) against dev job 509 (4b244faf1).** Build, deploy and verify all SUCCEED. The
  stored server folder fell **189,962,110 → 130,615,807 bytes (−59.3 MB)**, not by the 49.8 MB of lists: 1,321 lists
  gone and 4 kept, as meant; but also **`node_modules` 2,724 → 2,540 files, 57.8 → 51.7 MB** (184 gone, 0 new: all
  of `libheif-js`, the HEIC photo reader, 2.0 MB; 2.5 MB of `next`; 1.6 MB of other packages), **the 48-file second copy
  of `public/`** (2.4 MB) and **38 traced repo files** (1.0 MB). The build's own reading said 140,145,824, 9.5 MB above
  the package, because standalone (which Next assembled from the lists before the line ran) still held what Amplify
  then left out. **So Amplify's packaging reads the original lists to choose what goes into its server folder.** The
  2 December reasoning for rejecting C8 was right; the job 508 "evidence" that reopened it was not about the originals
  at all, and the 4.2 MB that no list names was not the sign it was taken for. Staging served job 510's short build
  (and job 511's: another session's commit, pushed with the line still in) until the removal built.
- [x] **Removed the same hour: 0dd35fa8f**, pushed six minutes after job 510 went live; the build commands are again
  exactly 4b244faf1's. The `amplify.yml` comment now records both tests and says not to delete the lists. C8 is
  rejected for good (§4).
- [x] **Proof of the removal: dev job 512 (0dd35fa8f) against 509, SUCCEED.** All 1,325 lists back, `node_modules`
  identical file for file (2,724), 48 chunk files renamed each way at 0.7 MB (normal); the package 189,961,354 bytes,
  the build's reading 189,961,356. Staging was on the full build again from 18:57 ET, about 16 minutes after job 510
  went live (18:41). The eight staging checks on job 512: 8 of 8, share images byte-identical to the before set
  (`.probe/deploy-size/v6-staging-after-a11-removal`). Jobs 510 to 512 also carried two other sessions' commits
  (981e37f88, records; daa0951db, records, a migration file and a test); neither changes what ships, as 512 = 509 shows.
- The §5 ladder was not run on job 510: a failed package comparison ends the test, and staging was meant to be back on
  the full build within the hour. The iPhone photo walk is not owed: the line is out.
- Not done here, recorded for whoever picks it up: Next's own documentation (`next/dist/docs`, 3.4 MB, §12.3 R3) is
  left out by a tracing exclude, which changes the lists themselves rather than deleting them, so it is the one
  list-shaped lever this result does not rule out. Untested, and small.

### Stage 7 — The hosting decision point (needs A9)

- [x] Set by Stage 6's result (§12.6): **Stage 6 failed (dev jobs 508 and 510), so the staging trial of the long-term
  home starts in the first week of January 2027** (A9). Real room at that point is about 30 MB at 0.86 MB a day.
- [ ] The trial is its own project with its own plan and PM brief, staging only, and proves four things before any
  commitment: a photo upload (sharp and the HEIC reader), a server action that runs longer than 60 seconds, a club's
  own web address, and the settings (31 copied values, 4.7 KB today).
- [ ] Groundwork first (owner 2026-12-21: "investigate what it would take to migrate to the new amplify, what benefits
  we get, costs, loe"; widened the same day to "other options on aws and the cost benefit trade offs" with
  recommendations for now and the future): one read-only session examines the newer Amplify in depth, weighs every
  other way to run the app on AWS against it and against staying, and recommends a home for now and for later, with
  the triggers for each move, ending in asks from A18. Prompt:
  [DEPLOY_SIZE_STAGE7_NEWER_AMPLIFY_INVESTIGATION_PROMPT.md](DEPLOY_SIZE_STAGE7_NEWER_AMPLIFY_INVESTIGATION_PROMPT.md).
- [x] **Groundwork run 2026-12-21 (read-only):**
  [DEPLOY_SIZE_STAGE7_NEWER_AMPLIFY_INVESTIGATION.md](DEPLOY_SIZE_STAGE7_NEWER_AMPLIFY_INVESTIGATION.md).
  - **It disagrees with A9's order.** The newer Amplify is real ("AWS Amplify", Gen 3, launched 2026-11-30, in
    us-east-2, Next 15.5.15+). Its 512 MB limit is documented. So is a 60-second request limit, not adjustable, against
    28 routes at 120–300 s. Its documented limits also clash on settings (4 KB, not adjustable, against our 4.7 KB),
    the request size (6 MB against 9.5 MB photos), the Large build machine (it refuses to build an app that uses one,
    and ours does) and traffic (the site stops when traffic passes the plan's allowance).
  - Moving to it is 12–17 sessions and leaves a new wall in about 13 months.
  - A container (ECS Express Mode on Fargate, CloudFront in front) is 10–12 sessions and about US$95–145 a month
    before tax (today US$27–55). It has no size or request limit, keeps work after a response and has no new-instance
    wait.
  - **Ruled yes 2026-12-21 (A18–A23, all as recommended):** trial the container alone from the first week of January. Move production
    before 1 February 2027, with R4 as insurance past that date.
  - **New facts:** AWS granted **40** domains (not 500) on 2026-11-10; no club address is live; DNS for our domains is
    in Route 53 in our account; today's Amplify documents Next.js only up to 15.
- [x] **Owner direction 2026-12-22: the trial does not start in January.** The app stays on today's Amplify; Stages
  9–11 stretch the room; the container move waits for a trigger (A25), with its plan ready:
  [HOSTING_CONTAINER_MOVE_PLAN.md](HOSTING_CONTAINER_MOVE_PLAN.md). §7 has the full record.

### Stage 8 — Make each route cheaper: two small cuts, then measure (owner 2026-12-21)

The owner asked, after Stage 6 closed, whether a deep look at the code could lower what ships or whether the size is
simply the number of features. **The answer from job 512's package: our own feature code is under a quarter of it**
(46.3 MB: shared chunks 18.0, screen bundles 14.3, API route bundles 10.9, prerendered pages 3.1). **43% is framework
bookkeeping written once per route** (trace lists 50.2, client lists 31.0, for 1,321 routes = 391 screens + 930 API
routes), 30% is packages (57.7) and 3% the rest. About three quarters of growth is the per-route part (§12.2). Since
Stage 6, the trace lists are a lever of one kind only: anything that stops a list NAMING a file shrinks the list and
keeps the file out of Amplify's package consistently. Deleting lists is closed (C8).

Owner, 2026-12-21: "yes, write the stage and the measuring prompt", on the recommendation "the small fixes first, then
the analysis". Prompt: [DEPLOY_SIZE_STAGE8_MEASURE_PROMPT.md](DEPLOY_SIZE_STAGE8_MEASURE_PROMPT.md).

- [x] **A1. Next's own documentation: no list names it, so a tracing exclude cannot remove it; nothing changed**
  (2026-12-21). On the local build no list names `next/dist/docs`: 0 of the 1,323 route lists and 0 in the four
  server lists, and `.next/standalone` lacks it. Amplify's package for job 512 holds it anyway: **517 Next files,
  3.79 MB, that no list names**, all of them the `next upgrade` command's graph: the documentation (475 files, 3.39 MB),
  `dist/lib/upgrade`, `dist/cli/next-upgrade.js`, its spinner and prompt libraries, three `dist/pages` files.
  Amplify's own server lists match the local ones to within 209 bytes on 336,334 (the documentation alone would add
  about 100 KB), so **Amplify adds these files itself**, from something other than Next's lists. Inferred: a trace
  that starts at Next's command-line entry (`next-upgrade.js` line 369 builds a path into `docs/`, which makes a tracer
  take the folder; Next's own tracer ignores `**/next/dist/lib/upgrade/**`, Amplify's evidently does not). An
  `outputFileTracingExcludes` entry only rewrites Next's lists, so it would change nothing. The remaining lever is a
  delete before packaging, which edits what Amplify ships: ask **A12**.
- [x] **A2. The Help guides built once** (b38495093, 2026-12-21; dev job 513). **The mechanism was not the one
  inferred.** A page drawn in the browser still keeps a server copy for its first draw (the server pre-draws it), so
  after d6333eba2 each guide sat in the server once per drawing layer: the three coach-guide pages drawn in the
  browser shared one 1.43 MB server chunk while the platform-admin coach guide carried its own 1.44 MB copy in its
  page file; org (0.77), tournaments (0.51), house league (0.42) and six smaller guides the same. **Fix:** the eleven
  platform-admin guide topic pages draw in the browser too (their hub page still draws on the server); a platform
  admin sees the same guides, club admins and coaches see no change. Guarded:
  `tests/unit/help-open-feedback-guard.test.ts` ("the platform admin guide topics draw the same way"). **Local:**
  screen bundles 14.11 → 8.54 MB, shared server chunks 17.96 → 20.00, lists unchanged in count: **−3.5 MB net**.
  **Staging (dev job 513, with six other sessions' commits that rode along with the owner's yes):** server folder 189,961,354 → **186,376,431 bytes, −3.6 MB, room 44.3 MB**; by piece screen bundles −5.6, shared chunks +2.0, nothing else; packages identical file for file; 1,325 lists, none gone or new; the log's `Deployed size:` equals the package to the byte. Ladder: the eight staging checks 8 of 8 against the before set, share images byte-identical; signed-in crawl 37 + 102 + 35 screens, 0 failures; compute logs 01:05–02:05 UTC (968 lines): 0 `Cannot find module`, 0 `Could not find the module`, 0 `ERROR`. **A2 stays.** Not run: a signed-in render of a platform-admin guide (the UAT platform-admin login needs
  its two-step code; the same components already draw this way on the club side and the build prerendered them);
  the layout sweep catalogues no platform-admin guide screen.
- [x] **B. Measured on a calibrated local production build, changing nothing** (2026-12-21). Method and every figure:
  §8, "2026-12-21, Stage 8 B". **Calibration:** local lists are 41.6 MB against Amplify's 49.8, 16% short with the
  same counts, because pnpm caps store-folder names at 60 characters on Windows and 120 on Linux (`next`'s folder is
  60 characters here, 118 on Amplify, and Next's runtime is named 135,519 times). With Amplify's folder names
  substituted the local lists read **49.59 MB against Amplify's 49.85** (0.5%), so every figure below is "local, with
  Amplify's store names". The gap is itself lever L2.

| # | Lever | Measured now | Saves a month as routes grow | Risk | Effort | What proves it | Ask |
|---|---|---:|---:|---|---|---|---|
| L1 | **Help guides built once** (A2) | **3.6 MB** (staging, job 513) | ~0 | None for customers | Done | Stored package | covered |
| L2 | **Store-folder names capped at 60 characters on Amplify** (C5: `virtual-store-dir-max-length=60` in `.npmrc`; pnpm 9 reads it) | **8.0 MB** (the measured Amplify-to-local gap) | ~6 KB a new route, **~1.1 MB** | Low to medium: changes Amplify's install layout, folder names only; it is the layout every Windows build here already uses, including the local production builds that passed the full ladder | One line, a staging build, the ladder | Stored package: same `node_modules` files under shorter folders, lists −8 MB, nothing else | **A13: built, −8.5 MB (job 515)** |
| L3 | Flat package layout (C4: `node-linker=hoisted`) | **21.9 MB** (simulated on the real lists; includes L2's 8.0) | ~16.6 KB a route, **~2.9 MB** | High: every install changes; phantom dependencies; sharp's native packages; Amplify has failed on pnpm layout before | Days, the full ladder | Stored package and full ladder | **A14** |
| L4 | Next's documentation out of the package: delete `next/dist/docs` from the installed package before Amplify packages it | **3.39 MB** | 0 | Low: markdown no server code reads; but Amplify's packaging surprised us twice (Stage 6) | One line in `amplify.yml`, a staging build | Stored package: only `next/dist/docs` gone | **A12: built, −3.4 MB (job 514)** |
| L5 | Second copy of `public/`: a tracing exclude for the one screen whose list names it (platform admin → Pitch deck studio, which lists `public/` folders at request time to say whether each slide's picture is on disk) | **2.38 MB**, more with every image added | grows with images | On the deployed site the studio can no longer tell whether a slide's picture is on disk and says so, the case the screen was written for | One config line, a staging build | Stored package: `public/` copy gone, nothing else | **A15: built, −2.4 MB (job 514)** |
| L6 | **Untangle the club events / camps / money / payments import loop** so screens and routes that never send mail stop listing sharp and the loop's chunks | ceiling **7.0 MB** (sharp, semver, detect-libc, colour and sharp's native package in 726 lists); realistic **3–5 MB** (inferred) | ~9.6 KB a route kept out | Medium: about 40 server modules that move money and send email | Two to four sessions, the full ladder, the money tests | Census and stored package | **A16** |
| L7 | Fewer browser chunks per screen (each component in a screen's client list repeats the screen's whole chunk list) | chunk lists are **19.4 of 29.4 MB** of screens' client lists; halving them ~10 MB (inferred) | ~10 KB a screen | Medium: changes how screens load in the browser; framework internals | A measuring session first | Browser timings plus stored package | **A17** |
| L8 | Merge API routes (C6) | ~38 KB a route merged (trace list plus client list); 100 merges ≈ 3.8 MB | ~38 KB a route not added | High: access checks across hundreds of routes | Large | Full ladder plus every endpoint's tests | none: not recommended |

  **What each B question found:**
  - **B1, what the lists are made of** (1,323 route lists, 49.59 MB): Next's runtime **30.5 MB (62%)**, 102 entries in
    every list, our shared chunks 10.5 MB (230 chunk entries a route on average), sharp and its helpers 7.0 MB in 726
    lists (semver alone 3.5 MB: 50 files), `@swc/helpers` 0.9, everything else under 1 MB together. An API route's
    list is about as long as a screen's because both name the same ~100 runtime files; a screen adds Next's share-image
    renderer. Neither is a drag-in.
  - **B2, shorter paths (C4, C5)**: the `.pnpm/<folder>/node_modules/` prefix is **21.9 MB** of the lists, 15.1 MB of
    it peer suffixes in folder names. Flat layout saves all 21.9 (L3); the 60-character cap saves 8.0 (L2); dropping
    peer suffixes entirely would be 15.1 (no setting does exactly that). This replaces §12.3's "about 20 MB, scaled".
  - **B3, drag-ins**: 726 routes (309 screens, 417 API) list sharp; 275 list the HEIC reader (239 screens). Our four
    sharp importers are the logo measurer, the PDF settings resolver, the image re-save and the stock-logo renderer.
    The logo measurer reaches 708 routes through `club-email-context`, which sits in a loop of about 40 server modules
    (club events, camps, receipts, refunds, team payments, plan moves, "needs attention", the schedule) that import
    one another and travel together into 672 routes; the consumer layout reaches it through `user-contexts` →
    `house-league-coach`. The image re-save reaches 239 screens through `club-photos-news` → `club-news-server` →
    `club-news-door`. **Measured, two probe builds in the throwaway copy, nothing committed:** the seven share-image
    files out: sharp still in 719 lists (−7, the image routes themselves), so they are not the cause; the
    contact-address read split out of `club-email-context` (17 importers rewired): 726 → 715, about 0.1 MB, because
    the loop carries the logo code in anyway. No single cheap edge carries it: the loop does (L6). The cloud storage
    client is listed by 18 platform-admin routes only (bookkeeping), Stripe and the spreadsheet library are bundled,
    not traced; nothing else heavy is dragged.
  - **B4, client lists**: the 929 API routes' client lists are **0.38 MB in all** (0.4 KB each, empty shells), so
    the 31 MB is screens': 391 lists, 74 KB each. The 47 client modules listed by 300 or more screens are the root
    layout's (legitimate). Two thirds of a screen's list is the chunk list repeated per component (L7).
    `npm run check:client-lists` passes: the Stage 1 correction still holds and is still needed on 16.4.6.
  - **B5, `public/`**: one list names all 48 files, the Pitch deck studio screen (L5).
  - **B6, route count**: 930 API routes (`api/admin` 376, `api/coaches` 231, `api/platform-admin` 115, `api/public` 31,
    the rest 177), 10.8 MB of code, 26.4 MB of trace lists at local names; no route bundle is under 8 KB. Merging is
    not worth its risk for size (L8).
- **What this stage bought, honestly:** **3.6 MB taken (A2, job 513).** The asks recommended yes (A12, A13, A15) are **13.8 MB**
  more, low risk, a staging build each. With the flat layout and the loop untangled the ceiling is about **35 MB**.
  The prompt's "30 to 45" assumed the drag-ins were cheap edges; they are one loop. Stage 7's trial starts in the first
  week of January 2027 regardless.
- [x] **The three asks taken, 2026-12-21** (owner: "yes to the documentation, short folder names and studio images"),
  each its own commit, each proven against the stored package:
  - **A15, studio images** (0918170a8) and **A12, documentation** (883b5e7f5), one staging build, **dev job 514**:
    server folder 186,376,431 → **180,661,698 bytes (−5.7 MB)**. Gone: exactly the 475 `next/dist/docs` files
    (3,386,098 bytes) and the 48-file `public/` copy (2,376,932); 47 chunks renamed (net +2 KB); nothing else; lists
    unchanged. A12 lowered `AMPLIFY_ADDS_BYTES` by the documentation's bytes (4,215,411 → 829,313) and the reading came
    within 36 bytes of the package. The exclude does not match on Windows (Next joins the glob with backslashes, which
    its matcher reads as escapes), so a local build could not show A15; Linux matched as predicted. The site's images
    still serve from the static files (`/help/…`, `/marketing/…` 200). The seven other-session commits that rode
    along were pushed with the owner's yes.
  - **A13, folder names** (d4035f297), its own build, **dev job 515**: **172,188,638 bytes (−8.5 MB)**: trace lists
    −8.08 MB, client lists −0.39 (they carry the same paths); every package file the same under
    `next@16.4.6_@babel+core@7.29.0_@p_rrsxtwopsbdoqb5xvz4gfsms2i`; every shared chunk renamed (their ids come from module
    paths), total unchanged. **The reading came out 90,825 bytes high**: Next's four server-level lists (next-server,
    next-minimal-server, middleware, instrumentation) are part of what Amplify adds beyond standalone, and they shrank
    by 90,801 bytes with the folder name. Kept rather than reverted, because the package was exactly as predicted and
    the gap was the allowance, on the safe side; the allowance was re-measured (7b6f3ec4a, 829,313 → 738,488) and
    **dev job 516 reads 172,188,539 against a package of 172,188,540**. pnpm 9.15.9 was seen to honour the setting
    before the push (a scratch install with a 20-character cap).
  - **Ladder:** the eight staging checks 8 of 8 on jobs 514 and 515, share images byte-identical; signed-in crawl
    37 + 102 + 35 screens, 0 failures, on both; compute logs from job 514's deploy: 1,350 lines counted from 02:36 to 03:03 UTC (through job 516’s deploy at 03:00), 0 on "Cannot find module", 0 on "Could not find the module", 0 on ERROR.
  - **A14, A16 and A17 were not ruled** (recommendations stand: no, not now, a measuring session later).

### Stage 9 — Next.js's newer build engine, measured (A24 yes 2026-12-22; done the same day: measured, not taken)

Owner direction 2026-12-22 (§7): stay on today's Amplify until a trigger fires. The product is close to feature
complete, so growth should fall sharply. This stage asks whether the engine Next 16 builds with by default (Turbopack)
ships a smaller server folder than the older one we pin (`next build --webpack`).
- **Why we pin webpack:** Turbopack broke sharp on Amplify in June, because `detect-libc` was not traced under pnpm.
  That was a production 500 (memory `reference_sharp_turbopack_webpack`). (This stage found that webpack is not documented
  as deprecated in 16.4.6; see the result.)
- **Why it might be smaller:** the client-list defect fixed in Stage 1 was webpack's, and our two webpack plugins
  (`server-chunking.js`, `client-list-fix.js`) do not apply to Turbopack. **Not known.**

Prompt: [DEPLOY_SIZE_STAGE9_ENGINE_MEASURE_PROMPT.md](DEPLOY_SIZE_STAGE9_ENGINE_MEASURE_PROMPT.md) (local only;
it can run any time, ahead of Stage 10).

- [x] **A local production build of the same commit on each engine** (2026-12-22, commit 296cae809, a throwaway worktree
      under `C:\tmp`, dev env asserted before each build, 7 GB heap, standalone output on, cold cache each time). The
      server folder is Stage 5's reading (`check:deploy-size`: the standalone folder plus `AMPLIFY_ADDS_BYTES`). **Proven**
      unless marked.

  | | webpack (as Amplify builds) | Turbopack, as it comes | Turbopack, two file-reads fenced |
  |---|---:|---:|---:|
  | **Server folder** | **174.0 MB** | **631.1 MB** | **252.9 MB** |
  | Room under the 230.7 MB cap | 56.7 | −400.4 | −22.2 |
  | Trace lists (count · average) | 42.0 (1,328 · 31.6 KB, 400 names) | 80.5 (1,328 · 60.7 KB, 463 names) | 64.9 (1,328 · 48.8 KB, 346 names) |
  | Client lists | 29.2 (1,327) | 78.4 (1,327) | 78.4 (1,327) |
  | Shared server chunks | 20.1 (1,826 files) | 68.2 (9,665 files) | 68.2 (9,665 files) |
  | Route and screen bundles | 19.5 | 7.6 | 7.6 |
  | `next` runtime | 27.7 | 21.2 | 21.2 |
  | Other packages, sharp's native files among them | 23.7 | 4.0 | 4.0 (**19.6 MB of sharp's native files not traced**) |
  | Repo files the traces name | 1.0 | **361.2** | 1.0 |
  | Everything else | 10.1 | 9.3 | 6.9 |
  | **Build time** (local) | 274 s | 100 s | 110 s |
  | **Peak memory** (the build's process tree, sampled every 3 s) | 9.1 GB | 10.5 GB | 12.4 GB |

  - **Local against Amplify:** the webpack reading is 174.0 MB against Amplify's 172.4 MB for dev job 518 (f4264d339),
    1.6 MB (0.9%) apart; every piece lines up within 1 MB except sharp's Windows files (20 MB) against its Linux ones
    (18.9). The rest of this table rests on the difference between the engines on one machine. Turbopack's Linux output was
    not built, so its Amplify figure is **not known**; its sharp files would add about 19.6 MB there too.
  - **"As it comes" is 631 MB because of two lines of ours.** `lib/legal-draft-preview.ts:18` and
    `lib/legal-page-data.ts:77` read a file named at run time from `process.cwd()`. Webpack's tracer ignores that;
    Turbopack's warns "Dynamic filesystem access causes tracing of the whole project" (22,252 files) and then ships the
    whole repo, `docs/` alone 271 MB. The third column fences both lines with `/*turbopackIgnore: true*/` in the
    throwaway worktree only (that comment is documented for imports, not for file reads; it worked here, 0 warnings).
    Nothing in the repo changed.
  - **Turbopack is larger in every piece but the bundles and `next`.** Lists are fatter (its lists carry file hashes,
    documented in Next's output page). Client lists are 2.7 times webpack's corrected ones. Shared server chunks are
    3.4 times larger; the observability wrapper's text sits in 176 server files against 43 on webpack (indicative).
    Adding sharp's missing files back, a working Turbopack folder would be about 272 MB, **about 98 MB over webpack's**.
    The 2 December local Turbopack build also showed "sharp native 0.4 of 20 MB traced" (§8): the same gap, seen then and not explained.
  - **Not tried, so not known:** Turbopack's own settings (`turbopackSharedRuntime`, the server-side nested async chunking
    flag, `turbopackChunking`, which is documented for client code only). They might close part of the gap; nothing in the
    installed docs says they would.
- [x] **The sharp check that matters: Turbopack fails it, webpack passes.** Each standalone folder was copied outside the
      repo with only its traced files (a script re-creates pnpm's dependency links the way Amplify's packaging does, from
      the build's own store, so a package that was never traced stays missing). Each ran on its own port against the dev
      database. **webpack copy:** the eight staging checks (§5 step 2) all pass, **a JPEG upload through a signed-in coach
      answers 200 and so does a real iPhone-style HEIC (4500×3000)**; the probe deletes what it made. **Turbopack copy:**
      the same JPEG and the same HEIC both answer **422 "unreadable"**, because sharp will not load
      (`ERR_DLOPEN_FAILED: The specified module could not be found`). **Cause, proven:** webpack's trace list for each of the
      743 routes that use sharp names `libvips-42.dll` and `libvips-cpp-8.18.8.dll` beside sharp's `.node` file;
      Turbopack's names the `.node` and `detect-libc` but **never** the two libraries (0 of 743). Adding just those two
      files to the copy made sharp load. `heic-decode` itself loads and decodes the real HEIC in both copies. **The Linux
      case, `@img/sharp-libvips-linux-x64`, is not known:** this machine cannot build it, and the mechanism (webpack's
      tracer emits a native file's shared libraries, Turbopack's does not) is inferred. So June's bug has a sibling:
      different file, same symptom.
  - ⚠ **A flaw in our own ladder, found by this:** the §5 "rules PDF carries the logo image" check **passed on both
    copies while sharp could not load**. It does not prove sharp ran. The coach photo upload (JPEG) does: add it to the
    ladder's step 2 as the sharp proof. (The app-icon route the prompt named no longer exists; the app's icon is a
    static file.)
- [x] **CSS (Lightning CSS against PostCSS and cssnano).** Built CSS: 2.71 MB in 232 files on webpack, 2.39 MB in 163 on
      Turbopack (−12%; gzip 577 KB → 457 KB). Every modern feature the memory corollary lists survives in both
      (`@container` 8 and 8, `:has(` 282 and 282, `color-mix` 177 and 177, `@font-face` 129 and 129). Differences, all
      expected: Turbopack drops `-moz-appearance` and `-moz-user-select` (Firefox reads the plain ones), cuts
      `-webkit-appearance` from 24 to 6, adds `-webkit-backdrop-filter` (+26) and `-webkit-text-decoration-color` (+17), merges
      grid shorthands, writes colours as hex, and adds 17 `--lightningcss-light` helper properties. **The layout check
      (`--only=` eight screens: coach overview, roster, schedule, budget vs. actual, and admin hub, club details,
      accounting, families; three widths) on both copies: 0 new findings on each, the same 26 known findings on each.** One
      measured difference, **explained and not Turbopack's**: the roster's player-name links are 19 px tall on the webpack
      copy and 17 px on Turbopack's, because on the local webpack build the page's font class and the stylesheet that
      defines `--font-sans` carry different names, so its text falls back to the system font (Turbopack renders Inter,
      as intended). Staging's webpack build does not do this (its pages' class and stylesheet agree), so it is a
      quirk of this Windows build, not a finding about either engine. It does mean the webpack copy's layout run
      measured the wrong font; the Turbopack run is the more faithful of the two.
- [x] **The two webpack plugins.**
  - `client-list-fix.js` (Stage 1) stops webpack's start-up entries from copying every interactive component into every
    screen's client list (60.3 MB of the 228.7). **Turbopack does not have that defect, proven:** per-screen
    lists hold at most 59 of 426 components, 11 on average (webpack corrected: 108 of 531, 21 on average). Its lists are
    large for another reason: each entry lists every server chunk a component needs (61.9 of the 78.4 MB). Turbopack
    offers no setting for it that the installed docs name.
  - `server-chunking.js` (Stage 2) stops webpack copying small shared helpers into every route (~20 MB). **Turbopack
    shows a sign of the same problem** (the 176 against 43 files above) and **has no server-side equivalent in the
    installed docs**: its `turbopackChunking` is documented for client code only.
- [x] **The premise "webpack is deprecated, so the move is owed regardless" is not in the installed docs.** Next 16.4.6's
      docs present `--webpack` as a supported opt-out (`upgrading/version-16.md`, `08-turbopack.md`), give no removal date,
      and the build prints no deprecation notice. Treat the move as optional until a Next release says otherwise.
- [x] **Result and recommendation: measured, not taken.** Not smaller, not close (79 MB larger as measured, about
      98 MB with sharp's files, against the "over about 15 MB smaller" bar), and **its photo uploads fail** in a copy that
      holds only traced files. **No staging test (A27) is put.** A14 (the flat package layout) is not the answer here: it
      would not make Turbopack smaller. What a later move off webpack would still be owed, in order: fence the two
      file-read lines; get sharp's native libraries traced (and prove the Linux case on a staging build); find a Turbopack
      answer to client lists 2.7 times as large and server chunks 3.4 times as large; re-measure R4 on its output; run the
      full layout sweep. The one real gain is build time (about 3 minutes a build). Revisit when a Next release changes
      sharp's tracing or announces webpack's end.
- Probes, all outside the repo and gone with the worktree: build wrapper (webpack or Turbopack, dev-env assertion, peak
  memory sampler), measurer (the Stage 5 rule, the §12.2 pieces), relocator (traced files only, pnpm links re-created).
  The two upload checks reuse `.probe/club-photos-3d/routes.mjs` and `.probe/deploy-size/ds-v6.mjs`.

### Stage 10 — R4: framework files the server should not need (A22, now a planned step, 2026-12-22)

Prompt: [DEPLOY_SIZE_STAGE10_R4_PROMPT.md](DEPLOY_SIZE_STAGE10_R4_PROMPT.md).

- [ ] Re-measure the §12.3 R4 candidates in the newest stored package (`npm run check:deploy-package`): developer
      tools, the three unused runtime variants, Babel and the font measurements. That is up to ~10 MB, realistically
      5–10.
- [ ] Prove each one unused on the server: the code that runs, `next/dist/server`, never requires it. A doubtful one
      stays.
- [ ] Exclude them through `outputFileTracingExcludes`. This is A15's proven route, because Amplify's packaging reads
      the original lists. **No `rm` of traced files** (Stage 6, C8 rejected for good).
- [ ] One `dev` push, its own commit. The stored-package comparison must show only the named files gone. Then the §5
      ladder (the eight staging checks, the app-icon route, a HEIC upload, PDFs and exports, the signed-in crawl, the
      compute logs). **Removed the same hour if anything else moves.**
- [ ] If Stage 9 leads to adopting Turbopack, R4 is re-measured on that output first; its candidates may differ.

### Stage 11 — The weekly watch and the tripwire (standing, from 2026-12-22 until the move or the owner's word)

- [ ] Each week: the room and the 30-day growth from the newest dev job's stored package, one row added to §8.
- [ ] **The tripwire** ([HOSTING_CONTAINER_MOVE_PLAN.md](HOSTING_CONTAINER_MOVE_PLAN.md) §2):
  - room under **35 MB** while growth is above **10 MB a month**, or under **20 MB** at any growth;
  - the session that sees it tells the owner the same day, and the container move's Stage 1 starts.
- [ ] Before the tripwire, take the next cut only as the room needs it, in this order: A17 (measure first), then A14 or
      A16 on their own asks.
- [x] **A26, ruled yes and built 2026-12-22:** the daily health check (`npm run health`, "Deploys · dev · Room under the
      size cap") reads the stored package of the newest finished dev job and of one job every two days back over 30 days,
      and judges the room against the tripwire: red when it fires (the scheduled run then alerts), amber under 35 MB at a
      slower pace or with the tripwire due within 30 days, green otherwise. Thresholds: `LIMITS.room` in
      `scripts/stack-health.mjs`, kept equal to the move plan's §2.
  - **Growth adds up only the increases between samples.** A plain 30-day difference read "shrinking 22 MB a month" on its
    first run, because two cuts sit inside the window (Stages 1–2 on 1–3 Dec, −58 MB between two builds; another −11 MB
    between jobs 499 and 518, 19–22 Dec). Weekly samples undercounted by half, because the week holding a cut counts as zero.
  - **First reading, 2026-12-22:** 58.3 MB of room (job 518, server folder 172.4 MB); **34.5 MB a month** of growth with the
    cuts left out (32.6 MB over 28 days since job 413), so **at that pace the tripwire is due about 11 January.** The
    window still holds late November's fast stretch (209.1 → 227.1 MB in 8 days); 3–19 Dec alone ran about 27 MB a month.
    The daily line shows whether the pace eases as the product nears feature complete, which is the premise of staying.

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
hosting. *No recommendation until the readings exist.* **Raised 2026-12-21: the readings exist (§12.2). Answered by
A7 and A9 below.**

### Asks of 2026-12-21 (from §12) — **ruled the same day: A6, A7, A8 and A9 yes; A10 no**

Owner, 2026-12-21: "yes to a6-a9, no to a10, we don't need to request something special." Stages 5, 6 and 7 are
therefore approved as written; no request goes to AWS about the limit. The asks as they were put:

**A6 — Make the build's size reading count what Amplify counts.** *Recommend yes, now, before anything else.*

- **Why:** the reading adds 34 MB of browser files that Amplify does not hold to the limit (§12.1, proven). On that
  reading the next ~1.8 MB of work stops every staging build, and with it the next release, while 46 MB of real room
  remains.
- **What changes:** the size check and its message (Stage 5). The 10 MB dev stop stays, on the true figure. `master`
  stays report-only. Customers see nothing.
- **Risk:** the corrected reading must be reconciled with a stored package first (Stage 5, second box); until it is,
  it would read about 4 MB low.

**A7 — Test the trace-list cut on staging.** *Recommend yes, this week, right after A6.*

- **What it is:** the shipped server folder carries 49.5 MB of per-route file lists (27% of it) that the running
  server never opens. One staging build without them, proven by comparing Amplify's stored package before and after,
  then the usual ladder (Stage 6).
- **If it works:** real room goes from 46 to about 95 MB and growth slows by about 40%. The 10 MB line moves from
  late January to about May–June 2027.
- **If it does not:** the build fails or the package differs, on staging only; it is reverted the same hour.
- **Why it is not the rejected C8:** C8 deleted every copy on the belief that Amplify builds its package from them.
  This removes only the copies inside the finished folder, and the stored package now lets us see the result.

**A8 — Standing yes for the emergency unblock.** *Recommend yes.* If a staging build is stopped by the old reading
before A6 lands, a session may switch the dev stop to report-only (one line in `amplify.yml`, its own commit, said in
the hand-off) and rebuild. Safe because the real room is ~46 MB and Amplify still refuses an oversized build itself,
leaving the last good version serving (§12.5).

**A9 — The hosting decision: not now, and a dated decision point.** *Recommend as written.*

- **Now:** no move. Nothing forces one before February even with no cut at all.
- **The decision point is set by A7's result** (Stage 7): if the cut works, a staging trial of the long-term home
  starts by 1 April 2027 or when real room falls under 40 MB; if it fails, in the first week of January.
- **What is tried, in order:** the newer AWS Amplify first (512 MB limit, same account, about US$20 a month), a
  container on AWS second (no limit, about US$85–100 a month plus the club-address fronting). Vercel only if you are
  willing to add a company to the supplier list. Not OpenNext/SST, and not splitting the app (§12.4).

**A10 — Ask AWS whether the 220 MB limit can be raised for this app.** *Recommend yes; low odds, costs nothing.*
It is not a quota with an increase button (§12.1), so it is a support request, outward-facing, sent from your account.
The same visit can chase the club-domains request filed 2026-10-23, which has no answer on record.

### Ask of 2026-12-21, after Stage 6's result — **A11, ruled yes the same day; tested the same evening: failed**

**Result (dev job 510, 2026-12-21):** the cut on both copies made Amplify ship a short build. Its stored package lost
the lists and also 184 package files (the HEIC photo reader among them), the server's copy of `public/` and 38 traced
repo files: 59.3 MB against 49.8 MB of lists. Amplify's packaging reads the original lists. The line came out the same
hour (0dd35fa8f); C8 is rejected for good (§4); the hosting trial starts in the first week of January 2027 (A9,
Stage 7). Full figures: Stage 6.

Owner, 2026-12-21, asked whether to add the one build line that removes the original lists, push it to `dev` so
staging builds it, and remove it again the same hour if the build fails or anything but the lists is missing from
Amplify's package: "yes, write a prompt to test the cut on the originals". The test runs in its own session from
[DEPLOY_SIZE_STAGE6_ORIGINALS_TEST_PROMPT.md](DEPLOY_SIZE_STAGE6_ORIGINALS_TEST_PROMPT.md). The yes covers that line,
its push and its removal; it covers no other deletion. The ask as it was put:

**A11 — Test the cut on the copy Amplify actually packages.** *Recommend yes, one staging build.*

- **What happened:** A7's test removed the lists from the finished standalone folder and left the originals, on
  purpose, "in case Amplify's own packaging reads those". Dev job 508 showed Amplify packages the originals: nothing
  was saved, nothing broke, and the line is out again.
- **What A11 is:** the same one-line cut, on both copies. It is the case A7 held back from, so it needs its own yes.
  **It is also the cut this plan rejected on 2 December as C8** (§4), so it is put here as a re-proposal on new
  evidence, not as a new idea. C8 was rejected because the deployed size matched what the lists name, read as
  "Amplify uses the lists to choose packages". Two things have changed. That match is now explained: it is a match
  with Next's standalone folder, which Next itself assembles from the lists before any delete line runs. And the
  result no longer has to be guessed: Amplify's stored package shows, minutes after the build, whether a single
  package file is missing.
- **What is not known:** whether Amplify's packaging reads the originals to decide what else to ship. Job 508 says
  nothing about it either way: it left the originals in place. (Corrected 2026-12-21: this line first called job 508
  "mild evidence that it does not", which it is not.) The one indirect sign that packaging copies folders and is not
  driven by the lists: the package holds about 4.2 MB that no list names, most of it Next's own documentation
  folder. That is a sign, not proof.
- **If it works:** real room goes from 40.8 to about 90 MB, and the 10 MB line moves from late January to about
  May–June 2027.
- **If it does not:** the staging build fails, or its package comes out short. Either shows in the stored-package
  comparison within ten minutes; the line is removed the same hour. Staging could serve a broken build for those
  minutes. Production cannot be touched: it only changes at a release.
- **If the answer is no, or the test fails:** A9 already rules it. The hosting trial starts in the first week of
  January 2027.

### Asks of 2026-12-21, from Stage 8's measuring — **A12, A13, A15 ruled yes and built the same night; A14, A16, A17 not ruled**

Figures: Stage 8's lever table and §8 "Stage 8 B". Each "yes" covers one change, its own commit, pushed to `dev`, proven
against the package Amplify stores, and removed the same hour if anything but the intended files moves or the §5
staging ladder fails. None touches `master`.

**A12 — Delete Next's documentation from the installed package before Amplify packages it (3.4 MB).** *Recommend yes.*
- **What:** one `amplify.yml` line after the build, `rm -rf node_modules/.pnpm/next@*/node_modules/next/dist/docs`.
  No list names these 475 markdown files; Amplify adds them itself (Stage 8 A1). No server code reads them; agents read
  them from the local install, which this does not touch.
- **Risk:** Amplify's packaging surprised us twice (Stage 6), so this is a staging test with the same rule: the
  stored-package comparison must show `next/dist/docs` gone and nothing else.
- **Buys:** about 4 days of growth.

**A13 — Cap pnpm's store-folder names at 60 characters on Amplify (8.0 MB, and ~1.1 MB a month less growth).**
*Recommend yes.*
- **What:** one `.npmrc` line, `virtual-store-dir-max-length=60`. pnpm already does this on every Windows machine:
  Next's folder is 60 characters here and 118 on Amplify, and Next's runtime is named 135,519 times across the lists.
  The figure is measured, not simulated: it is exactly the difference between the local and Amplify lists.
- **Risk:** low to medium. It changes how Amplify installs (folder names only, the same packages and files), and
  Amplify's pnpm has broken builds before (an unexpected `pnpm-workspace.yaml`). The layout itself is the one every
  local build here uses, including the local production builds that passed the full ladder in Stages 1 and 2.
- **Proof:** the stored package keeps the same `node_modules` files under shorter folder names; lists fall about 8 MB;
  nothing else moves; the §5 ladder passes.
- **Buys:** about 9 days now and a slower pace after.

**A14 — The flat package layout (`node-linker=hoisted`, 21.9 MB including A13's 8.0).** *Recommend no, for now.*
- It changes every install, here and on Amplify: phantom dependencies, sharp's native packages, the pnpm history
  above. A13 takes 8 of its 21.9 MB at a fraction of the risk. Revisit only if Stage 7's trial slips past February.

**A15 — Keep `public/` out of the Pitch deck studio's list (2.4 MB, more with every image added).** *Recommend yes.*
- **What:** an `outputFileTracingExcludes` entry for `/platform-admin/pitch-deck-studio` covering `public/**`. That
  screen lists `public/` folders at request time to show whether each slide's picture file is on disk; the tracer
  cannot tell which folders, so it names all 48 files and Amplify ships a second copy of the site's images.
- **What you would see:** on the deployed site the studio can no longer tell whether a slide's picture file is on disk,
  and says so instead of ticking it (the case the screen was written for: it then leaves that to the build check).
  Locally it still checks. Nobody else sees a change.
- **Proof:** the stored package loses the 48 `public/` files from the server folder and nothing else; the share
  images, the rules PDF and the image route stay byte-identical on the §5 checks.

**A16 — Untangle the club events, camps, money and payments server code (realistic 3–5 MB, ceiling 7 MB).**
*Recommend not now.*
- About 40 server modules import one another in a loop and travel together into 672 routes, carrying the email-logo
  and receipt-PDF code, and through them the image library, into screens and routes that never send mail. Untangling it
  is two to four sessions on code that moves money and sends family email. Size alone does not justify that risk;
  take it when that code is next reshaped for its own reasons, with the census to measure it.

**A17 — Measure whether fewer browser chunks per screen would shorten the screens' client lists (up to ~10 MB,
inferred).** *Recommend: a measuring session only, after A12, A13 and A15.*
- Each component in a screen's client list repeats the screen's whole chunk list: 19.4 of the 29.4 MB. Fewer, larger
  browser chunks would shorten it but change how screens load in the browser. The session would measure both and
  change nothing.

**Route A note (Next.js upgrade hotfix):** none of this needs to ride the hotfix. `master` plus the bump plus the
`.next/types` line is what that plan already covers. Stages 1–2 reach `master` in the next full release.

### Asks of 2026-12-21, from Stage 7's groundwork — **A18–A23 ruled yes the same day, all as recommended**

Owner, 2026-12-21: "yes to A18–A23". A18 replaces A9's order: the trial is a container on AWS, and the newer Amplify is
not trialled. A20's standing yes covers the trial's AWS resources on staging only; staging's own address, production,
the `.claude/settings.json` allow-rules and any request to AWS each still need their own yes. The asks as they were put:

Evidence: [DEPLOY_SIZE_STAGE7_NEWER_AMPLIFY_INVESTIGATION.md](DEPLOY_SIZE_STAGE7_NEWER_AMPLIFY_INVESTIGATION.md).
**Correction to A10's text:** the 500-domain request filed 2026-10-23 was answered. AWS closed it on 2026-11-10 with
**40** domains per app applied (read-only, `service-quotas`).

**A18 — January's trial tests a container on AWS, alone, not the newer Amplify.** *Recommend yes.* This reverses the
order A9 ruled.
- **Why:**
  - The newer Amplify's documented limits fail three of the four named proofs before a trial starts: 60 s, not
    adjustable, against 28 routes at 120–300 s; 4 KB of settings, not adjustable, against 4.7 KB; and 6 MB requests
    against 9.5 MB photos.
  - It refuses to build an app that uses the Large build machine, and ours does.
  - Fitting it costs 12–17 sessions and leaves a new wall in about 13 months.
  - The container (ECS Express Mode on Fargate, CloudFront in front) costs 10–12 sessions. It ends the size limit and
    keeps work after a response.
- **What changes:** the trial project's subject. Its stage list is drafted in the result document (T0–T7).

**A19 — The money.** *Recommend yes.*
- About **US$95–145 a month before tax** once production moves (two production copies on ARM, about US$127, is the
  recommendation), against US$27–55 today: **about US$70–100 more**.
- About US$40–60 for the trial month, when both run side by side.
- Reviewed against the US$200 trigger in the result document.

**A20 — A standing yes for the trial's AWS resources, staging only.** *Recommend yes.*
- **What it covers:** the trial may create, in our account and us-east-2:
  - the container service and its load balancer;
  - an image repository and the build pipeline;
  - a CloudFront distribution;
  - certificates and secret-store entries;
  - a budget alarm;
  - the DNS name `trial.fieldlogichq.ca` in our Route 53 zone.
- **Clean-up:** every resource is listed for removal.
- **What it does not cover:**
  - `dev.fieldlogichq.ca` moving (its own yes, after the ladder passes);
  - production;
  - the `.claude/settings.json` allow-rules (shared automation: a yes in that session);
  - any quota or support request (outward-facing).

**A21 — No separate throwaway proof app.** *Recommend no proof app.* The newer Amplify fails on documented limits, so a
proof app would answer nothing that decides it. The container trial on its own trial name is the proof.

**A22 — Insurance if the move slips.** *Recommend yes.*
- **What:** if production has not moved by **1 February 2027**, take R4 (framework files the server does not need,
  about 10 MB) on staging.
- **How:** the §5 ladder, proven against Amplify's stored package, its own commit, removed the same hour if anything
  else moves.
- **Buys:** about 12 days.

**A23 — Keep today's Amplify app idle for 30 days after production moves, then delete it.** *Recommend yes.* It is the
way back: re-attaching the names takes a few minutes each, plus a certificate re-issue (time not known; rehearsed on
staging's name first).

### Owner direction of 2026-12-22 — **stay on today's Amplify until a trigger fires; A24, A25 and A26 ruled yes**

**Owner, 2026-12-22:** the product is near feature complete, so the size growth should subside. Before paying
customers, getting over the hump on today's host is more cost-effective, and the move waits until paying customers
justify it. Asked for the triggers and the plans: "yes, use yours and write the plans".

What this changes:
- **A18 stands.** The long-term home is a container on AWS, never the newer Amplify. Its plan is written, ready to
  start and not scheduled: [HOSTING_CONTAINER_MOVE_PLAN.md](HOSTING_CONTAINER_MOVE_PLAN.md).
- **A19, A20 and A23 are deferred** until a trigger fires; the move then re-confirms them in one line.
- **A21 stands:** no proof app.
- **A22 is no longer conditional.** R4 is Stage 10, planned for early January.
- **The January trial (Stage 7) does not start.** A9's date is replaced by the triggers.

Why the evidence supports this (§3.4, §12.2; the result document):
- Growth did not accelerate. It halved after Stages 1–2: November about 52 MB a month, December about 26.
- About 10 of December's 16 MB came from existing routes getting heavier as shared code grew, not from new screens.
- When new screens and routes stop, both effects stop.
- **Staying lasts long only if growth falls to about 5 MB a month and the cuts are taken**; the scenario table is in
  the result document. Stage 11 watches that.

**A24 — Measure Next.js's newer build engine (Turbopack) against the webpack build, locally.** *Ruled yes
2026-12-22.* This is Stage 9. It changes nothing; a staging test would be its own ask.

**A25 — The triggers for the container move.** *Ruled as recommended 2026-12-22 ("use yours").*
- Room under 35 MB while growth is above 10 MB a month, or under 20 MB at any growth.
- Monthly revenue at or above US$300.
- The first paying club asking for its own web address.
- A planned feature that needs work after a response.
- A platform failure one session cannot fix, or AWS announcing a retirement of today's Amplify.
- Club web addresses at 30 of the 40 granted.

The full table is in HOSTING_CONTAINER_MOVE_PLAN.md §2.

**A26 — Show the room and the 30-day growth in the daily health check.** *Ruled yes 2026-12-22* (owner: "yes to A26"). Not built yet: its own commit, because it is shared automation.
- **Why:** the tripwire is only as good as the watch. Today the room is read only when a session runs
  `check:deploy-package`, and the daily health check (`npm run health`) has no size line.
- **What changes:** one read-only section in `scripts/stack-health.mjs`, which reads the newest dev job's stored
  package. It is shared automation that runs daily, so it needs this yes and goes in its own commit.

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

**2026-12-21, Stage 8 B (what each route costs; local, calibrated, nothing changed).** Builds: `next build --webpack`
in the `C:\tmp\deploy-size` worktree at f32ef2737 (then plus A2), `NEXT_PRIVATE_STANDALONE=true`, dev env, 7 GB heap,
0 casing warnings, client-list correction applied (probe `.probe/deploy-size/s8-prodbuild.cjs`). Probes, all
gitignored: `s8-census.mjs` (every list's entries costed by bytes and grouped; with a stored-package index it renames
each pnpm store folder to Amplify's name), `s8-index.mjs` (a stored package's index only: names and sizes, never
contents), `s8-b456.mjs` (client lists, `public/`, route areas), `s8-stats-plugin.cjs` (a webpack plugin used only in
the worktree: chunk → modules, external → importers, module → importers) and `s8-dragin.mjs` (route counts up an import
chain).

- **Calibration against job 512:** the same 1,325 list files. Local bytes 41.89 MB against Amplify's 50.21; per-list
  median gap 6.3 KB. Cause: pnpm's `virtual-store-dir-max-length` is 60 on Windows and 120 on Linux. Amplify's
  folder for Next is `next@16.4.6_@babel+core@7.29.0_@playwright+test@1.60.0_@types+node@20.19.39_react-dom@19.2.4_react@19.2.4__react@19.2.4`
  (118 characters); locally it is `next@16.4.6_@babel+core@7.2_2fd1d4ccd412adcb8595bf29b32525ed` (60). It is the only
  traced folder whose name passes 60 characters (the others match by name, except sharp's platform packages). Renamed, the local route lists read 49.59 MB against Amplify's 49.85 (0.5%), and
  Amplify's `next-server.js.nft.json` is 336,334 bytes against 336,125 simulated.
- **B1 by group, 1,323 route lists, Amplify names** (MB in lists · entries · lists naming it · distinct files · MB of
  those files): Next runtime 30.51 · 135,519 · 1,323 · 106 · 3.87 | our `.next/server/chunks` 10.51 · 303,832 · 1,322 ·
  1,815 · 17.96 | semver 3.50 · 36,300 · 726 · 50 · 0.09 | sharp 2.29 · 20,569 · 726 · 29 · 0.45 | `@swc/helpers`
  0.89 · 1,323 lists | sharp's native package 0.46 · 726 | detect-libc 0.44 · 726 | `@img/colour` 0.29 · 726 |
  libheif-js 0.11 · 275 | heic-decode 0.09 · 275 | our repo files 0.07 · 1,165 | AWS SDK packages ~0.3 in all · 18 |
  `public/` 0.00 · 1 list, 48 files, 2.38 MB. Per list: a screen 22.9 KB of Next runtime and 13.0 of chunks; an API
  route 23.1 and 5.8.
- **B2:** `.pnpm/<folder>/node_modules/` = 21.94 MB of entry bytes; peer suffixes 15.12; leading `../` 10.10.
- **B3 probe builds (worktree only, reverted):** (1) the seven `opengraph-image.tsx` files set aside: lists 49.59 →
  49.02 MB, routes listing sharp 726 → 719 (the seven image routes), screen bundles −0.07; (2) `clubPublicContact` and
  `clubContactAndMailingAddress` moved to their own file, 17 importers rewired: routes listing sharp 726 → 715, lists
  49.59 → 49.48.
- **B4:** client lists, screens 391 = 29.05 MB (74.3 KB each; `clientModules` 23.83 MB, of which chunk arrays 19.37,
  module paths 2.87; 13.5 chunks a module on average); API routes 929 = 0.38 MB. 519 distinct client modules across
  screens; 47 listed by 300 or more screens, all from the root layout.
- **B6:** API routes by area (routes · code MB · lists MB at local names): `api/admin` 376 · 4.55 · 10.99;
  `api/coaches` 231 · 2.66 · 6.33; `api/platform-admin` 115 · 1.36 · 3.34; `api/public` 31; `api/auth` 28; 22 smaller
  areas 149. Total 930 · 10.84 · 26.42.
- **A2 local:** server folder pieces before → after: screen bundles 14.11 → 8.54, shared chunks 17.96 → 20.00 (1,815 →
  1,817 files), trace lists 41.61 → 41.58, client lists 29.43 → 29.42, route bundles and prerendered pages unchanged.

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
- [x] Is November's pace the new normal? **Half of it is** (2026-12-21, §12.2): 25.7 MB per 30 days in the true
  measure since Stage 2, against November's ~52 MB before the two cuts. Still well over Stage 4's 15 MB line.
- [x] A6–A10 (§7), put and ruled 2026-12-21: A6–A9 yes, A10 no.
- [x] Does Amplify's packaging need the trace lists inside the standalone folder? **No, and it does not take them
  from there either** (dev job 508, 2026-12-21): it packages the build's own `.next/server`.
- [x] Does Amplify's packaging read the original lists under `.next/server/app`? **Yes** (dev job 510, 2026-12-21):
  with them deleted it left out 184 package files, the server's copy of `public/` and 38 traced repo files (Stage 6).
- [x] A11 (§7), put and ruled yes 2026-12-21.
- [x] Will AWS raise the limit for one app on request? Not asked: A10 ruled no, 2026-12-21.
- [x] Does a list name Next's documentation? **No** (Stage 8 A1, 2026-12-21): Amplify adds it, with the rest of the
  `next upgrade` command, from something other than Next's lists.
- [x] A12–A17 (§7), put 2026-12-21; A12, A13 and A15 ruled yes and built the same night. A14, A16, A17 not ruled.

## 12. The hosting limit and our options (investigation 2026-12-21)

Report and recommendation only: nothing in the build, the size check, AWS or hosting was changed. AWS was read with
`get-job`, `list-jobs` and one billing query; the stored packages were read from AWS's own artifact store.

### 12.1 The limit itself

**What Amplify counts — proven on our own builds.** `aws amplify get-job` returns, for the BUILD step of every job, a
link to the package Amplify built (`artifacts.zip`). It has two folders, `compute/default/` and `static/`. Totalling
the uncompressed sizes from the zip's index:

| Job | Outcome | `compute/` bytes | `static/` | Both | What it shows |
|---|---|---:|---:|---:|---|
| dev 430 (caaf98426, 12-02) | **refused** at 237,404,909 | **237,404,909** | 33.6 MB | 271.0 MB | Amplify's printed figure is `compute/`, to the byte |
| dev 432 (06c8d153d, 12-02) | deployed | 228,748,900 | 33.7 MB | 262.4 MB | passed 1.9 MB under the cap with 262 MB in the package |
| dev 502 = master 306 (8697912bc, 12-21) | deployed | **184,587,193** | 38.5 MB | 223.1 MB | today: **46.1 MB to spare** |

`compute/default/` is Next's standalone folder (`.next/server` 122.4 MB, `node_modules` 57.8) plus `public/` (2.4,
shipped a second time under `static/`), traced repo files (1.0), a start script and `.env.production` (4.7 KB).

**The server folder is our standalone folder plus a fixed 4.2 MB (found 2026-12-21, Stage 5).** On eight dev jobs
from 12-02 to 12-21 the package's `compute/` equals `.next/standalone`, as the build's own reading walked it, plus
4,197,209 to 4,215,411 bytes; the amount stepped 18 KB once (between jobs 478 and 499) and otherwise held to within
2 bytes while the app grew 20 MB. So the build can state Amplify's figure before Amplify computes it. **It is the same size, not the
same copy** (Stage 6, dev job 508): the `.next` part of Amplify's server folder comes from the build's own
`.next/server`, which standalone's copy matches byte for byte until something deletes from one of them.

**What AWS documents** (pages read 2026-12-21, by two independent reads):

- Deployment specification: "The uncompressed size of each compute resource bundle can't exceed 220 MB." No limit is
  given for the static folder. 230,686,720 bytes is exactly 220 MiB, so the limit is unchanged.
- Troubleshooting page: "Currently, the maximum build output size that Amplify supports for SSR apps is 220 MB." Its
  only remedy is deleting build-time binaries the server does not need (ours has none left: other packages are 3.2 MB).
- Service quotas page: no row for it. The size rows that exist (build artifact, cache, manual deploy: 5 GB each) are
  all marked not adjustable. **There is no increase button.**
- Build instance sizes (Standard, Large, XLarge) change CPU, memory and build disk only.
- The Next.js page for this product covers "versions 12 through 15" (we run 16.4.6) and lists "Executing code after a
  response with `unstable_after`" as unsupported, which is the dropped-sends behaviour
  ([HOSTING_DROPPED_SENDS_FIX_PLAN.md](HOSTING_DROPPED_SENDS_FIX_PLAN.md)).
- **A second product now exists.** AWS's docs describe a newer "AWS Amplify" (called Gen 3 there) and recommend it for
  new apps. Its quotas page gives "Max package size per hosting compute function: 512 MB", not adjustable, with
  2,048 MB memory, a 60 second request ceiling, 4 KB for all environment variables together and a 6 MB request. Its
  comparison page says an existing app is moved by a migration guide, with "a short outage" when the domain moves, and
  that it has no wildcard subdomains, no bring-your-own certificate and no rewrites to an outside host.

**Inferred, not documented:** that the 220 comes from Lambda's 250 MB unzipped package limit; whether support would
raise it for one app (no AWS statement either way: A10); whether the newer product's 512 MB is measured compressed or
uncompressed.

### 12.2 How fast it grows, and when it runs out

True server-folder size, from the stored packages (the method above), cap 230.7 MB:

| When | Job | Server folder | Spare | Note |
|---|---|---:|---:|---|
| 12-02 | master 299 | 225.3 | **5.4** | production before the cuts |
| 12-02 | dev 434–437 | 188.3 | 42.4 | Stage 1 (the ≥35 target was met) |
| 12-02 | dev 438 | 168.7 | 62.0 | Stage 2 (the ≥55 target was met) |
| 12-06 | master 300 | 171.0 | 59.7 | |
| 12-10 | master 304 | 172.9 | 57.8 | |
| 12-16 | master 305 | 179.4 | 51.3 | |
| 12-21 | master 306 | **184.6** | **46.1** | the build's own reading: 218.9 / 11.8 |

- **Pace:** +15.9 MB in 18.6 days = **0.86 MB a day, 25.7 MB per 30 days**. To 12-16 it was 0.77 a day; 12-16 to
  12-21 it was 1.10 (33 per 30 days). The old reading grows faster, 1.11 a day, because it also counts browser files
  (+4.8 MB in the period).
- **What grew** (job 438 → 502): trace lists 43.1 → 49.5 (+6.4) · client lists 25.5 → 29.8 (+4.2) · shared server
  chunks 18.0 → 19.9 (+1.9) · API route bundles 9.7 → 10.8 (+1.1) · prerendered pages 2.3 → 3.1 (+0.8) · screen
  bundles 7.8 → 8.6 (+0.7) · traced repo files 0.4 → 1.0 (+0.6). Packages did not move (`next` 31.4, sharp 19.8,
  HEIC 2.0).
- **Why:** 557 commits added 22 screens (365 → 387), 88 API routes (829 → 917) and 132 interactive component files
  (1,125 → 1,257). The largest: People (5 screens, 16 routes), event and camp sign-ups (20 routes), the signed-in
  family app (10 screens), coaches and rep teams (14 routes).
- **Cost per unit today:** a screen ≈ 82 KB (trace list 37.5, client list 22.6, code 22.0); an API route ≈ 49 KB
  (trace list 37.5, code 11.7). **The trace list is 45% of a screen and 76% of a route.**

| Line | On the build's reading | In truth, at 0.86 a day | In truth, at 1.10 a day |
|---|---|---|---|
| The 10 MB dev stop | **about 23 Dec 2026** (1.8 MB away) | 1 Feb 2027 | 23 Jan 2027 |
| The limit itself | — | 13 Feb 2027 | 1 Feb 2027 |
| The 10 MB line with the trace lists out (A7, A11) | — | not reachable: both tests failed (Stage 6) | — |

**Stage 4's trigger** (15 MB a month, two months running) has not fired by its letter and has by its purpose: one
18-day reading at 1.7 times the line, rising. Raised now rather than in February.

**One day's growth, read from the stored packages (2026-12-21, added the same evening).** The server folder went
184.6 MB (dev job 502, the morning's release) → 189.0 (job 504) → 189.5 (506) → 189.8 (507 and 508): **5.3 MB in one
day, room 46.1 → 40.8 MB.** At 0.86 MB a day from here the 10 MB line is about 26 January 2027 and the limit about
6 February.

**After Stage 6 (2026-12-21, evening).** Dev job 509 is 189,962,110 bytes, **40.7 MB to spare**, and with both
trace-list tests failed there is no list cut to take: growth stays at about 0.86 MB a day. **The 10 MB line: about
26 January 2027** (18 January at 1.10 a day). **The limit: about 6 February 2027** (27 January at 1.10 a day). The
hosting trial starts in the first week of January (Stage 7), with about 30 MB of room left.

- **4.4 MB of it is one change, between jobs 502 and 504: the Help guides.** Screen bundles grew 5.6 MB and shared
  server chunks fell 2.1. By folder: `platform-admin/help` +3.5 MB (its `coaches` guide alone is a 1.44 MB screen
  bundle) and the club admin's help screens +2.1 MB. The change in that range that touches Help is d6333eba2 ("Opening
  Help now shows Loading help… at once"), which made the club-admin and coach help screens draw in the browser. The
  platform-admin help screens still draw on the server, so the guide text that the two sets used to share in one
  server chunk is now built twice, once for each way of drawing. **Measured: the sizes. Inferred: the mechanism**
  (no build was taken apart to confirm it). It is the Help work's call whether to fix; about 4 MB, or five days of
  growth, is at stake.
- Camps Session 4 (money) cost 0.35 MB (job 507 against 506).

**After Stage 8 A2 (2026-12-21, late evening).** Dev job 513 is 186,376,431 bytes, **44.3 MB to spare**: the Help
guides built once took 3.6 MB off (the job also carried six other sessions' commits, which moved nothing measurable).
At 0.86 MB a day **the 10 MB line is about 30 January 2027 and the limit about 11 February** (22 and 31 January at
1.10 a day). If A12, A13 and A15 are taken (13.8 MB), both move about 16 days later, and growth slows by about 1.1 MB
a month. The 4.4 MB first read for the Help guides was 3.6 MB of duplicate guide text plus other growth in the same
range; the mechanism was a second server copy per drawing layer, not the one inferred above (Stage 8 A2).

**After A12, A13 and A15 (2026-12-21, night).** Dev job 516 is 172,188,540 bytes, **58.5 MB to spare**; Stage 8
took 17.8 MB from job 512's 190.0. Growth should be about 1.1 MB a month slower (the shorter names in every new list).
At 0.86 MB a day **the 10 MB line is about 16 February 2027 and the limit about 28 February** (4 and 13 February at 1.10
a day). The hosting trial still starts in the first week of January (Stage 7).

### 12.3 Room left inside Amplify (measured on the package stored for job 502)

| # | Cut | Saves | Risk | Effort | Buys at 0.86 MB a day |
|---|---|---:|---|---|---|
| R1 | **Correct the reading** (A6, Stage 5) | 0 real; removes a 34.3 MB over-count | None for customers | One session | Moves the false stop from ~23 Dec to the true late January |
| R2 | **Trace lists out of the shipped folder** (A7, Stage 6) | **49.5 MB**, and growth 0.86 → 0.51 a day | Low and staging-only: unknown whether Amplify's packaging reads them; a stored-package comparison shows it before anyone opens a page | One session | **None: rejected for good 2026-12-21.** Dev job 508: 0 MB saved (the standalone copy is not the one Amplify packages). Dev job 510 (A11, both copies): Amplify's package lost 184 package files, the server's `public/` and 38 traced files with the lists, so its packaging reads the originals. Removed the same hour both times (Stage 6) |
| R3 | Next's own documentation shipped in the bundle (`next/dist/docs`, 475 files) | 3.4 MB | Low | **No list names it (Stage 8 A1): Amplify adds it. Deleted before packaging since 883b5e7f5 (A12 yes), dev job 514** | 4 days. **Done** |
| R4 | Other framework files the server should not need (dev tools 0.9, three unused runtime variants 2.2, Babel 2.9, font metrics 4.3) | up to ~10 MB | Medium: a wrong exclusion fails only when that code path runs | A session plus the full ladder | ~12 days. Reserve |
| C4 | Flat package layout | **21.9 MB measured** on Amplify-named lists (Stage 8 B2); the store-folder cap alone (C5, ask A13) is 8.0 of it | High: changes every install | Days | ~25 days. Ask A14, recommended no for now |
| — | Second copy of `public/` in the server folder | 2.4 MB | Low: one screen's list names it (the Pitch deck studio, Stage 8 B5) | One config line | **Done** (0918170a8, A15 yes, dev job 514) |
| C6 | Merge API routes | ~12 KB a route after R2 | High | Large | Not worth it |

C4 was not re-measured because that needs a local production build and R2 makes the answer irrelevant. Nothing else
of size is left: after R2 the folder is `next` 31, client lists 30, shared chunks 20, sharp 20, route and screen code
19, everything else 15.

### 12.4 Leaving the limit behind

Today's cost for comparison: Amplify billed **US$24.70 in November and US$31.53 for 1–20 December**. Other figures are
estimates from the vendors' published prices (Ohio assumed equal to N. Virginia), one read each, not quotes.

**What any move must rebuild** (census 2026-12-21, main claims checked against the code):

- **The build:** `amplify.yml` (pnpm install, 31 settings copied into the build with one secret deliberately left out,
  the guard scripts, the production-only schema gate, the 7 GB build heap). The size check and the `rm` lines retire.
- **Club web addresses:** `lib/amplify-domains.ts` creates each club's address through Amplify's own domain API, with
  an Amplify certificate record at the club's registrar. A new host needs a new mechanism and new records from clubs.
  The 2026-10-23 spike ([CLUB_TIER_STAGE4E_HOSTING_SPIKE.md](CLUB_TIER_STAGE4E_HOSTING_SPIKE.md)) ruled "stay on our
  host" and priced the nearest alternative at about US$20–50 a month.
- **Two security assumptions:** `lib/request-host.ts` trusts the Host header because Amplify's edge refuses hosts it
  does not serve; `lib/trusted-client-ip.ts` prefers a CloudFront header for rate limits.
- **Release tooling:** the release gate (which commit is on staging, and since when), the live check's deploy line,
  the health check's Deploys area, the in-app Status page, the staging sweep's read of one secret, the log searches
  and rollback step in `release.md` and `RELEASE_CONFIG.md`, and two allow-rules in `.claude/settings.json`.
- **Unaffected:** scheduled jobs (all 18 are fired by the database at our own domain), email (Resend), the database
  and storage (Supabase), sign-in cookies (same domain), the layout sweep (it takes a URL).
- **Must carry over unchanged:** every signing secret, or links already sent to families stop working.
- **Long requests:** 28 server routes declare a 120 or 300 second ceiling.

| Option | Limit that applies | Monthly (staging + production) | Effort | Fixes dropped work? | What could break for customers | Verdict |
|---|---|---|---|---|---|---|
| **Stay, with R1 + R2** | 220 MB, ~95 MB room | ~US$25–45 (today) | Two sessions | No (the 39 sends stay awaited) | Nothing | **Now** |
| **Newer AWS Amplify** | 512 MB, documented | ~US$20 flat plan | Medium: new build file, settings, domain move, release tooling; club addresses to re-prove | Not documented | A short outage at the domain move; the 60 s ceiling against our 120–300 s routes; settings over its 4 KB; photos unproven | **First to trial.** Same account, least to rebuild, but new, and it moves the wall, not removes it (about a year at today's pace, two with R2) |
| **Container on AWS** (ECS Express Mode: Fargate behind a load balancer; App Runner is closed to new customers) | None | ~US$85–100, plus club-address fronting ~US$20–50 | Large: everything in the list above, plus a build pipeline, image upkeep, deploys and rollbacks we own | **Yes, at the root**: the server stays running. Also ends the ~10 s wait while a new instance starts | The domain cutover; club addresses need new records; rate limits and the host check until re-proven | **Second to trial.** The only AWS option that ends the problem for good; the price is that we run it |
| **Lambda + CloudFront (OpenNext / SST)** | 250 MB per function unless the server is split | ~US$5–40 | Large, on community tooling whose AWS adapter is mid-rewrite | Claimed, unconfirmed | Anything: unproven for our webpack build, sharp and 917 routes | **No** |
| **Vercel** | 250 MB per function, and the app is split by route | ~US$20–35 with one seat | Medium to large: the list above without the pipeline; club addresses rebuilt on its domain API | **Yes, documented** | The domain cutover; a 2,048 route ceiling to check against ~1,300 screens and routes | **Only with your yes to a new supplier**: every request would pass through a company not on the supplier list (a `/legal` review and new policy versions first) |
| **Split into several Amplify apps** | 220 MB each | ×N of today | Very large: shared sign-in, layout and request handling packaged; full page loads between parts; N release pipelines | No | Navigation between parts | **No** |
| Other container hosts (Fly.io ~US$27, Render ~US$75, Railway ~US$40–60, Cloud Run ~US$116) | None | as listed | As the AWS container | Yes | As the AWS container | **No**: a new supplier with no gain over the AWS container |

### 12.5 If a staging build stops before a decision

1. **Read which stop it is.** Our line reads "less than 10 MB would be left" and names its rule; Amplify's own refusal
   reads "The size of the build output (N) exceeds the max allowed size of 230686720 bytes". Until A6 lands, ours is a
   false stop: the true figure is the `compute/` total of the last good job's stored package (§12.1).
2. **Fastest safe unblock (A8):** switch the dev stop to report-only, one line in `amplify.yml`, its own commit, and
   rebuild. It is safe because the real room is ~46 MB, Amplify's own refusal still stands behind it, and a refused
   build leaves the last good version serving: no customer ever sees it.
3. **The proper fix** is Stage 5 (A6), the same day or the next.
   **This happened on 2026-12-21:** dev job 503 (c8d8a1216) stopped at "7.0 MB to spare" by the old reading; the stop
   went report-only in 176fa99a3 and job 504 built (true figure 189.0 MB, 41.7 MB to spare); Stage 5 put the stop back
   on the true figure the same day.
4. **Not the answer:** holding features back, deleting files without the package comparison, or lowering the 10 MB
   reserve. The reserve is sound (production was 5.4 MB from the true limit on 2 December); only its ruler is wrong.

### 12.6 Recommendation

- **Now:** A6, then A7, in that order, this week. Together they turn "1.8 MB from a stopped pipeline" into about
  95 MB of real room and a slower climb, with no change a customer can see and no hosting change.
- **Later:** do not choose a host on today's facts. A7's result dates the decision (Stage 7). When it comes, trial the
  newer AWS Amplify first and a container on AWS second, on staging, against the four named tests. If the newer
  Amplify passes, it is the smallest move; if it fails any test, the container is the home that cannot fail on size.
- **Trade-offs accepted:** staying means dropped work stays worked around (every send waits, guarded by a test) and
  the ~10 s new-instance wait stays; the trial is deferred, so if growth doubles the dates above halve.

### 12.7 Proven, documented, not known

- **Proven on our builds:** Amplify holds only `compute/` to 230,686,720 bytes; today's figure; the growth series.
- **Documented by AWS:** the 220 MB wording, no adjustable quota, build machines do not change it, the newer product's
  512 MB and its limits.
- **Proven since (dev jobs 508 and 510, 2026-12-21):** Amplify's packaging reads the original trace lists under
  `.next/server` to choose what it ships, and ignores standalone's copies.
- **Not known:** whether support would raise the
  limit (A10); whether the newer Amplify runs sharp and the HEIC reader, keeps work after a response, or serves club
  addresses; how Vercel's route ceiling counts our routes. Costs are estimates.
- **Method, for reuse:** `aws amplify get-job` → the BUILD step's `artifactsUrl` → a ranged read of the zip's central
  directory → uncompressed bytes summed under `compute/`. About 4 MB transferred per job; Stage 5 commits it.

### 12.8 The trace lists: what they are, why they ship, and the risk of removing them (owner question, 2026-12-21)

**What they are.** For every screen and server route the build writes one small text file (`<route>.js.nft.json`)
naming every file that route's server code could open at run time: its own code, the shared chunks it imports, and
the files inside packages it reaches. Measured in the package stored for job 502:

- **1,321 lists, 49.5 MB.** An average list names 394 files and is 37.5 KB; an entry runs up to ~250 characters
  because pnpm's folder names are long (`../../../../node_modules/.pnpm/@img+colour@1.1.0/node_modules/@img/…`).
- **About 520,000 entries name only 5,419 distinct files.** 185 of those files (the framework's own runtime) appear
  in more than 90% of the lists. The 49.5 MB is the same few thousand paths written out 1,321 times.

**Why they exist.** They are instructions for whatever assembles the deployment, not for the running app. Next's own
guide (`output.md` in the installed docs): "To leverage the `.nft.json` files emitted to the `.next` output directory,
you can read the list of files in each trace … and then copy them to your deployment location." Next does exactly
that itself at the end of the build: `copyTracedFiles` (`next/dist/build/utils.js`) reads each list and copies the
named files into `.next/standalone`, the folder Amplify ships. After that copy the lists have done their job.

**Why they ship anyway.** They are carried into the standalone folder beside each route's code, and no one trims them
because on an ordinary app they are a few hundred KB. Ours is large in the two ways that multiply them: many routes,
and many shared files per route (Stage 2 made route code smaller by sharing more files, which made each list longer).

**Does the running server read them?** No, on the code: in Next 16.4.6 every mention of `nft.json` is under
`next/dist/build`, `esm/build`, `cli` and `build/adapter`; **none is under `next/dist/server`**, the code that runs.

**The risks of removing them, in order of likelihood:**

1. **Amplify's own packaging might read the copies inside the standalone folder** to decide what goes in `compute/`.
   Not documented either way. **Answered 2026-12-21 (Stage 6): it reads the ORIGINALS under `.next/server`** and
   ships a short build without them (dev job 510); it ignores standalone's copies (dev job 508). The risk was real. If it does, the build fails or the package comes out short. Stage 6 sees this before
   anyone opens a page, by comparing the new stored package with the previous one file by file. Staging only.
2. **A later Next version could start reading them at run time.** Nothing suggests it; the upgrade ladder already
   re-runs the size and render checks (V6b), and a missing file fails loudly, not quietly.
3. **Our own tooling reads them.** The size check totals them as a piece (its number changes; Stage 5 owns that).
   Nothing in the release tooling opens them.

What is not at risk: the copies under `.next/server` stay (so anything Amplify reads from the build output proper is
untouched), no package or route code is removed, and undoing it is deleting one build line.

### 12.9 The platform admin as its own deployment (owner question, 2026-12-21): measured, not recommended for size

The owner's reasoning: the platform admin is a separate app in everything but packaging, no customer touches it, so
it is where a split would start. **The seam is right. The saving is small.**

**What it weighs** (the package stored for job 502; shared files attributed by reading all 1,321 trace lists):

| Piece | MB today | MB after Stage 6 |
|---|---:|---:|
| Its own screens and routes (50 screens, 99 owner routes): code and client lists | 5.2 | 5.2 |
| Their trace lists | 5.1 | 0 |
| Shared server chunks only the console uses | 0.5 | 0.5 |
| Packages only the console uses (bookkeeping's S3 and DSQL clients) | 1.3 | 1.3 |
| **Leaves the customer app** | **12.2** (6.6% of 184.6) | **7.1** (5.2% of ~135) |
| The 16 scheduled-job routes that sit in the same folder and must stay | 0.8 | 0.2 |

- **It is not where the growth is.** The console grew 0.77 MB of the 15.9 MB added since 3 December: **5%**. The
  other 95% is customer features, and those would keep arriving in the customer app at the same pace.
- **So it buys about two weeks**, with or without Stage 6 (12.2 MB at 0.86 a day, or 7.1 at 0.51).
- The heavy libraries do not leave with it: Excel export and the Amplify domain client are used by customer routes too.
- For scale: the club admin is 40 MB (screens 22.2, routes 17.9) and the coaches portal 21.7. The parts that are
  large are the parts that share sign-in, navigation and layout with each other, which is the split §12.4 rejects.

**What it would take** (census 2026-12-21, main claims checked against the code):

- **Half of "platform admin" is not the console.** All 16 live scheduled jobs (dues reminders, schedule-change
  notices, the people reminders, opening emails, the nightly clean-ups, club addresses) are routes under
  `/api/platform-admin/`, fired by the database at one stored address. They are the product's background workers.
  They stay in the customer app, so the split is route by route, not folder by folder.
- **Sign-in.** Staff use the same Supabase session as customers, and the two-step, password-reset and sign-in routes
  live in the customer flow. No cookie domain is set, so a session on one address does not reach another: the console
  needs its own copy of those routes and its own sign-in. (This is also the benefit below.)
- **Nine owner emails** build links into the console from the customer app's address (feedback, error alerts, billing
  drift, stray subscriptions, staff changes, the two fee records), plus the staff redirects and staff sign-out.
- **Shared code:** 156 of the 281 modules the console imports are also used by customer code (email, Stripe, plans,
  observability, help content, exports). Both apps build from one repo, and a change to shared code releases both.
- **Release process ×2:** two staging and production pairs, two builds and size readings, the release gate, layout
  sweep, live check and health check taught about a second address, and about 20 guard tests and scripts that list
  routes across one `app/` tree.
- **Nothing to break on the customer side:** there is no "view as" or support session that crosses into a club's
  screens, and staff are already redirected out of customer screens.
- **Likely shape, if ever built:** one repo, a second Amplify app on its own address, and a build switch that leaves
  the other slice's folders out, so no code moves. About US$10–25 a month more, mostly build minutes.

**What it would give besides size:** the owner console off the customer address (its own sign-in, and room to restrict
who can reach it at all), and console fixes that ship without a customer release. Those are real, and they are a
security and operations decision, not a size one.

**Recommendation:** not now, and not for size. Stage 6 gives seven times the room for one build line. If Stage 7's
hosting trial ever points at splitting, the console is the first piece, for the reasons the owner gave; that would be
its own project, decided on the security and independence case. **Not ruled: recorded as measured.**
