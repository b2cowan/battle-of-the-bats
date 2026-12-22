# Deploy size — Stages 9 and 10: measure Next's newer build engine, then take R4

Paste everything below the line into a fresh session.

---

Run Stage 9, then Stage 10, of `docs/projects/active/DEPLOY_SIZE_PLAN.md`. Read those two stages, §5 (the staging
ladder), §12.2 to §12.3, Stage 6 (why traced files are never `rm`'d) and Stage 8's A15 entry (the exclusion route that
worked) before anything else. Owner direction 2026-12-22 (§7): we stay on today's Amplify until a trigger fires, so every
MB of room counts. The container move is planned and ready but not scheduled (`HOSTING_CONTAINER_MOVE_PLAN.md`).

## Where things stand

- **The wall:** Amplify holds the server folder (`compute/default`) to 230,686,720 bytes. Dev job 516 (2026-12-21) was
  172.2 MB, 58.5 MB of room. **Read today's figure first** with `npm run check:deploy-package` on the newest dev job:
  the app has grown since.
- Stage 11's weekly row goes in §8 at the same time. If the tripwire has fired (room under 35 MB with 30-day growth
  above 10 MB a month, or under 20 MB at any growth), **stop and tell the owner first**: the container move's Stage 1
  outranks this session.

## Stage 9 — the newer build engine, measured (A24 yes; local only, changes nothing)

- We pin `next build --webpack` because Turbopack broke sharp on Amplify in June (`detect-libc` not traced under pnpm,
  a production 500). Read memory `reference_sharp_turbopack_webpack` in full, including the CSS corollary.
- Build the **same commit** both ways, locally, as a production build. Two traps:
  - memory `reference_local_prod_build_reads_prod_env` (load only what the build needs);
  - memory `reference_prodbuild_drive_letter_case` (build from `C:\`, not `c:\`).
- Measure each server folder by Stage 5's method (the standalone folder plus `AMPLIFY_ADDS_BYTES`; read
  `scripts/check-deploy-size.mjs`'s header). Split it as §12.2 does: trace lists, client lists, shared chunks, route
  and screen code, packages. Our two webpack plugins do not run under Turbopack, so say what each was doing and
  whether Turbopack needs an equivalent.
- **The sharp check:**
  - Copy the Turbopack standalone folder **outside the repo**, so that only traced files exist, as on Amplify.
  - Start its server and request a public app-icon route (it loads and runs sharp): expect `200 image/png`.
  - Then a HEIC upload through the same copy, if a signed-in path is practical; otherwise say so.
- **Report in Stage 9:** both sizes, the split, the sharp result, the CSS note, and a recommendation.
  - **If Turbopack is over ~15 MB smaller and sharp loads:** put a staging test to the owner as ask **A27** (one build,
    the stored-package comparison, the full §5 ladder **plus** the layout sweep, removed the same hour on failure).
    Do not push it.
  - **Otherwise:** record "measured, not taken", and why.

## Stage 10 — R4 (A22, a planned step)

- Re-measure the §12.3 R4 candidates in the newest stored package: developer tools, the three unused runtime variants,
  Babel and the font measurements.
- For each, prove from the code that runs (`next/dist/server` and what it requires) that nothing loads it. One that is
  doubtful stays; say which and why.
- Exclude them with `outputFileTracingExcludes` in `next.config.ts`, as A15 did. **Never `rm` a traced file** (Stage 6:
  Amplify's packaging reads the original lists and ships a short build).
- **One commit, pushed to `dev`.** Within the hour:
  - the stored-package comparison must show only the named files gone;
  - then the §5 ladder: the eight staging checks, the app-icon route, a HEIC upload, PDFs and exports, the signed-in
    crawl, and the compute logs for "Cannot find module" and "Could not find the module".
  - **If anything else moves or a check fails, remove the line the same hour,** in its own commit, and record why.
- If Stage 9 recommends Turbopack, still take R4 on webpack now. The engine change is its own ask, and R4 is
  re-measured on it later.
- Check the branch is `dev` before committing; stage explicit paths only. **Release freeze:** if a release session has
  announced one, commit locally and push after the promote (AGENCY_RULES.md).

## Rules

- **Branch `dev`.** Stage 9 changes no tracked file. Build in a separate copy of the repo (a git worktree, or the copy
  Stage 8 used: read how it measured), never in the working copy the dev server runs from, and remove the copy after.
  Stage 10 changes `next.config.ts` and nothing else in the product.
- AWS calls are read-only (`get-job`, `list-jobs`, the artifact zip). Load only the AWS keys needed (memory
  `reference_env_local_aws_key_breaks_cli`).
- The production database is not needed.
- Delegate broad reading (which files Next's server requires, the R4 census) to a helper, and open the cited lines
  yourself before relying on them.

## What to hand back

1. Stage 9's and Stage 10's boxes ticked, with figures and job numbers in the plan, and the §8 rows. The room, the
   10 MB date and the limit date are re-dated at 0.86 MB a day and at the last 30 days' pace.
2. A short section in `DEPLOY_SIZE_PM_BRIEF.md`.
3. This project's board line in `docs/agents/strategy/OWNER_BRIEF_PROJECTS.json`: replace its text, keep the limits
   (next up to 200 characters, the others up to 400), and stage only its lines.
4. Any ask from A27, each with a recommendation.
5. The hand-off reply in product-owner voice: room gained, what a customer could notice (nothing, if right), what is
   still not known, and the asks. Commit the records only after the owner says so, with no Co-Authored-By line.
