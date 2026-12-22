# Deploy size — Stage 10: take R4, the framework files the server should not need

Paste everything below the line into a fresh session.

---

Run Stage 10 of `docs/projects/active/DEPLOY_SIZE_PLAN.md` (A22, a planned step since 2026-12-22). Before anything
else, read Stage 10, Stage 9's result, §5 (the staging ladder), §12.2 to §12.3, Stage 6 (why traced files are never
`rm`'d) and Stage 8's A15 entry (the exclusion route that worked). Owner direction 2026-12-22 (§7): we stay on today's Amplify until a trigger fires, so every
MB of room counts. The container move is planned and ready but not scheduled (`HOSTING_CONTAINER_MOVE_PLAN.md`).

## Where things stand

- **The wall:** Amplify holds the server folder (`compute/default`) to 230,686,720 bytes. Dev job 516 (2026-12-21) was
  172.2 MB, 58.5 MB of room. **Read today's figure first** with `npm run check:deploy-package` on the newest dev job:
  the app has grown since.
- Stage 11's weekly row goes in §8 at the same time. If the tripwire has fired (room under 35 MB with 30-day growth
  above 10 MB a month, or under 20 MB at any growth), **stop and tell the owner first**: the container move's Stage 1
  outranks this session.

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
- If Stage 9 has recommended Turbopack and the owner has said yes to its staging test (A27), measure R4 on that output
  instead: its candidates may differ. Otherwise take R4 on webpack. The engine change stays its own ask.
- ⚠ The excludes glob matches only on Linux (see the comment above `outputFileTracingExcludes`), so a local Windows
  build cannot prove this cut. Only the stored package can.
- Check the branch is `dev` before committing; stage explicit paths only. **Release freeze:** if a release session has
  announced one, commit locally and push after the promote (AGENCY_RULES.md).

## Rules

- **Branch `dev`.** Stage 10 changes `next.config.ts` and nothing else in the product.
- AWS calls are read-only (`get-job`, `list-jobs`, the artifact zip). Load only the AWS keys needed (memory
  `reference_env_local_aws_key_breaks_cli`).
- The production database is not needed.
- Delegate broad reading (which files Next's server requires, the R4 census) to a helper, and open the cited lines
  yourself before relying on them.

## What to hand back

1. Stage 10's boxes ticked, with figures and job numbers in the plan, and the §8 rows. The room, the
   10 MB date and the limit date are re-dated at 0.86 MB a day and at the last 30 days' pace.
2. A short section in `DEPLOY_SIZE_PM_BRIEF.md`.
3. This project's board line in `docs/agents/strategy/OWNER_BRIEF_PROJECTS.json`: replace its text, keep the limits
   (next up to 200 characters, the others up to 400), and stage only its lines.
4. Any new ask, numbered after the last one in §7, with a recommendation.
5. The hand-off reply in product-owner voice: room gained, what a customer could notice (nothing, if right), what is
   still not known, and the asks. Commit the records only after the owner says so, with no Co-Authored-By line.
