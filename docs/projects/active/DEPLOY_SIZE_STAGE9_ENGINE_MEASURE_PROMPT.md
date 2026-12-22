# Deploy size — Stage 9: measure Next.js's newer build engine against the one we use

Paste everything below the line into a fresh session.

---

Run Stage 9 of `docs/projects/active/DEPLOY_SIZE_PLAN.md` (owner ask A24, ruled yes 2026-12-22). **It is a measurement:
it changes no tracked file, no build setting, nothing on staging or production.** It answers one question: does
Next.js's newer build engine (Turbopack, Next 16's default) ship a meaningfully smaller server folder than the older
engine we pin (`next build --webpack`), and does it still load the photo library? Any change that follows is its own ask.

## Why this matters

- **The direction (plan §7, owner 2026-12-22):** we stay on today's Amplify until a trigger fires. Amplify holds the
  server folder (`compute/default`) to 230,686,720 bytes, and every MB of room counts. Dev job 516 (2026-12-21) was
  172.2 MB with 58.5 MB of room. **Read today's figure first** with `npm run check:deploy-package` on the newest dev job,
  and add Stage 11's weekly row to §8.
- **If the tripwire has fired, stop and tell the owner first.** The tripwire is room under 35 MB with 30-day growth
  above 10 MB a month, or under 20 MB at any growth. The container move (`HOSTING_CONTAINER_MOVE_PLAN.md`) then
  outranks this session.
- **Why we pin webpack:** in June Turbopack broke sharp on Amplify. `detect-libc` was not traced into the deployed
  bundle under pnpm, which caused a production 500. Read memory `reference_sharp_turbopack_webpack` in full, including
  its CSS corollary. Webpack is deprecated in Next 16, so moving off it is owed regardless of size.
- **Why it might be smaller:**
  - About half the server folder is per-route file lists (trace lists 49.5 MB and client lists 29.8 MB on job 502,
    §12.2 and §12.8).
  - The client-list defect fixed in Stage 1 was webpack's.
  - Our two webpack plugins (`server-chunking.js`, Stage 2; `client-list-fix.js`, Stage 1) do not run under Turbopack.
  - Turbopack lays out its output differently. **Whether that adds up to less is not known.** Nobody has measured it.

## Read first

- The plan's Stage 5 (how the server folder is measured: the standalone folder plus `AMPLIFY_ADDS_BYTES`; read
  `scripts/check-deploy-size.mjs`'s header), Stage 6 (Amplify's packaging reads the original trace lists under
  `.next/server`), Stage 8's B section (the per-piece census method), §12.2 and §12.8.
- `next.config.ts` in full: the `webpack()` hook, `serverExternalPackages: ['heic-decode']`, and
  `outputFileTracingExcludes`.
  - ⚠ The excludes glob matches only on Linux. A Windows build still lists `public/` for the pitch deck studio
    (2.4 MB).
- Next's installed docs on Turbopack and on building (`node_modules/next/dist/docs/`; grep for `turbopack`). This is
  Next 16.4.6, not the Next in your training data (AGENTS.md).
- Memory notes, each a trap this work walks into:
  - `reference_local_prod_build_reads_prod_env` (a local production build loads the **production** env unless the dev
    env is pre-loaded);
  - `reference_prodbuild_drive_letter_case` (build from `C:\`, not `c:\`);
  - `reference_local_lists_understate_amplify` (local and Amplify lists matched once `.npmrc` capped folder names);
  - `reference_powershell_remove_item_follows_links` (remove the scratch copy with Git Bash `rm -rf`).

## Method

1. **A separate copy of the repo, never the working copy the dev server runs from.** Use a git worktree of the current
   `dev` commit, with its own `pnpm install` on the same `.npmrc`. Record the commit.
2. **Two local production builds of that one commit:**
   - **webpack:** `next build --webpack`, as Amplify runs it, with `NODE_OPTIONS=--max-old-space-size=7168`;
   - **Turbopack:** `next build`, with the same heap.

   Both start with the **dev** env pre-loaded, using the wrapper from the memory note. Assert the Supabase URL is the dev
   project before the build starts. **Never run either build, or any server from it, against production.**
3. **For each build, record:**
   - the server folder by Stage 5's method;
   - the split as §12.2 has it: trace lists, client lists, shared server chunks, route and screen code, packages
     (`next`, sharp, the HEIC reader), and everything else;
   - the number of trace lists and the average list length;
   - build time and peak memory (a faster build also means cheaper build minutes: about US$0.20 a build today).
4. **Is Turbopack's output what Amplify would package?**
   - Amplify reads the trace lists under `.next/server` (Stage 6). Check that Turbopack writes the same kind of lists,
     in the same place, and that the standalone folder is assembled from them.
   - Say where its server code and externals land (the hashed `.next/node_modules/sharp-<hash>/` from June).
5. **The photo check that matters.** Copy each standalone folder **outside the repo**, so only traced files exist, as on
   Amplify. Then:
   - start its server on the dev env;
   - request a public app-icon route (it loads and runs sharp): expect `200 image/png`;
   - confirm `heic-decode` is present and loads (a HEIC re-save through a signed-in upload if practical on the dev
     database; otherwise require it from the copy's server context and say which).

   Run the webpack copy too, so a failure is known to be Turbopack's and not the method's.
6. **CSS.** Turbopack runs Lightning CSS, while the webpack build runs PostCSS and cssnano (memory corollary). Compare
   the built CSS: total size, and a diff of a few key stylesheets.
   - If the two local servers run cleanly on the dev env, run `npm run check:layout -- --only=<6–10 key screens>`
     against each through `UAT_BASE_URL`, and compare.
   - Never run the layout check against production, and never on the dev server (AGENTS.md).
   - If the servers cannot run cleanly, say so and keep to the CSS comparison.
7. **The two webpack plugins:**
   - Say what each was doing (read their headers).
   - Say whether Turbopack has the problem each solved: the client-list defect, and route code copying shared helpers.
   - If it has, say whether Turbopack offers its own setting.
8. **Clean up:** stop every server by its PID, then remove the worktree and its build output with Git Bash `rm -rf`.
   `git status` must show no tracked change.

## Rules

- **Branch `dev`; no tracked file changes.** No push, no AWS change. AWS reads are read-only (`get-job`, `list-jobs`,
  the stored package). Load only the AWS keys needed (memory `reference_env_local_aws_key_breaks_cli`).
- **The production database is not touched.** Builds and servers run on the dev env only.
- Delegate broad reading (Turbopack's docs and output layout, the plugin headers, the list census) to a helper, and
  open the cited lines yourself before relying on them.
- Run expensive steps one at a time (AGENCY_RULES.md, resource-aware checks). Stop a build that looks hung or that runs
  the machine out of memory, and report it.

## What to hand back

1. **Stage 9 in the plan, ticked, with:**
   - a table of webpack against Turbopack: server folder, each piece, list count and length, build time, peak memory;
   - the photo check result for each;
   - the CSS comparison;
   - the plugin answers;
   - a recommendation.

   Mark each claim **proven** (measured here), **documented** (Next's docs, with the file) or **not known**. Local
   absolute figures differ from Amplify's: say by how much, as far as known, and rest the conclusion on the difference
   between the two engines on the same machine.
2. **The recommendation, one of three:**
   - **Smaller by over ~15 MB and photos load:** put **A27** to the owner. One staging build on Turbopack, its own
     commit: the stored-package comparison, the full §5 ladder **plus** the layout sweep, removed the same hour on
     failure. Note that R4 (Stage 10) would then be re-measured on that output.
   - **Smaller but photos fail:** say what failed. The documented way round is the flat package layout (A14), which
     carries its own install risk. Recommend whether to put A14 back to the owner.
   - **Not meaningfully smaller:** record "measured, not taken", and say what a later move off webpack would still be
     owed.
3. A short section in `DEPLOY_SIZE_PM_BRIEF.md`, in product-owner voice.
4. This project's board line in `docs/agents/strategy/OWNER_BRIEF_PROJECTS.json`: replace its text, keep the limits
   (next up to 200 characters, the others up to 400), and stage only its lines (other sessions edit that file).
5. **The hand-off reply in product-owner voice:**
   - what was found and what it would mean for the room, in MB and weeks at the current pace;
   - what a customer could notice if adopted (nothing, if right; the CSS risk, if not);
   - what is still not known;
   - the ask.

   Commit the records only after the owner says so, staged by explicit path, with no Co-Authored-By line.
