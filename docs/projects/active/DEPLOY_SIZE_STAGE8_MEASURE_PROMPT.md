# Shrink the deployed build — Stage 8: the two small cuts, then measure what each route costs

Paste everything below the line into a fresh session.

---

One session from `docs/projects/active/DEPLOY_SIZE_PLAN.md` Stage 8 (owner 2026-12-21: "yes, write the stage and the
measuring prompt", on the recommendation "the small fixes first, then the analysis"). **Part A** makes two small cuts,
each proven against the package Amplify stores. **Part B** changes nothing: it measures, on a local production build,
where the per-route cost comes from, and turns that into sized levers and owner asks. It ends with the plan, the PM
brief and the board line telling the owner what a code-level effort can buy, in MB and in weeks.

## Why this stage exists (read before anything else)

- **The server folder is 190.0 MB of the 230.7 MB cap** (dev job 512, 189,961,354 bytes, 40.7 MB to spare). It grows
  about 0.86 MB a day; the 10 MB reserve is about 26 January 2027, the limit about 6 February.
- **Our own feature code is under a quarter of it.** By piece on job 512: trace lists 50.2 MB and client lists 31.0 MB
  (81 MB, 43%: framework bookkeeping written once per route, 1,321 routes = 391 screens + 930 API routes); packages
  57.7 MB (`next` 31.4, sharp's library 18.9, HEIC reader 2.0, others); our code 46.3 MB (shared chunks 18.0, screen
  bundles 14.3, API route bundles 10.9, prerendered pages 3.1); the rest 5 MB. About three quarters of growth is the
  per-route part (plan §12.2: a new API route costs ~49 KB, 37.5 of it its trace list).
- **The trace lists cannot be deleted.** Stage 6 proved it twice (dev jobs 508 and 510): Amplify's packaging reads the
  original lists under `.next/server` to choose what it ships, and without them shipped a build missing 184 package
  files. C8 is rejected for good. **This turns the lists into a lever of a different kind:** whatever stops a list
  from NAMING a file both shrinks the list and keeps that file out of the package, consistently. Every Part B lever is
  of that kind: shorter lists, fewer routes listing a thing they do not use, fewer routes.
- **What this stage can and cannot buy.** If everything works, perhaps 30 to 45 MB, six to seven weeks, plus slower
  growth. It does not remove the cap. Stage 7's hosting trial starts in the first week of January 2027 regardless
  (A9); this stage is what lets that trial run without a deadline over it. Do not oversell a lever to the owner.

## What the owner's yes covers, and what it does not

- **Covered:** Part A's two changes as described (each its own commit, pushed to `dev`, proven, removed the same hour
  if the proof fails); Part B's local production build and every read-only measurement; the plan, PM brief and board
  records; new throwaway scripts under `.probe/deploy-size/`.
- **Not covered, ask first:** any change to how packages install (`.npmrc`, `node-linker`, the store layout: plan C4
  and C5); merging or removing routes (C6); any change to what a club admin, coach, family or visitor sees; deleting
  any built file in `amplify.yml`; any change to the size check's rule or the 10 MB stop; any AWS setting; anything on
  `master`. Part B ends with these as **asks**, recommended or not, never as changes.

## Read first

- `DEPLOY_SIZE_PLAN.md`: the header; §3.3 (the client-list defect and its correction); §4; §5 (the ladder); Stage 6
  and Stage 8; §12.2 ("One day's growth": the Help guides built twice); §12.3; §12.8 (what the trace lists are).
- `next.config.ts`: `outputFileTracingIncludes` (the legal pages, guarded), `serverExternalPackages`, the client-list
  correction and the shared-server-helpers block, and why each exists.
- `amplify.yml`, the build section, and the ⛔ trace-list comment.
- `scripts/check-deploy-size.mjs` and `scripts/read-amplify-package.mjs` headers; `scripts/check-client-lists.mjs`.
- `app/coaches/help/page.tsx` header (why the guide pages are `'use client'`, owner 2026-12-21) and
  `tests/unit/help-open-feedback-guard.test.ts`.
- `node_modules/next/dist/docs/` for `outputFileTracingExcludes` and `output: 'standalone'` in this Next version.
- Memory notes: `reference_local_prod_build_reads_prod_env`, `reference_prodbuild_drive_letter_case`,
  `reference_sharp_turbopack_webpack`, `reference_partial_commit_shared_tree`,
  `reference_shared_temp_and_unpushed_commits`, `feedback_no_coauthored_by_line`.

## Before you change anything

1. **Not during a release or a layout sweep** (AGENCY_RULES, "Release freeze"). A local production build is heavy:
   not while a sweep runs, and never with a type check at the same time.
2. **A clean base.** The newest dev job is SUCCEED and is `origin/dev`'s tip; `git log origin/dev..dev` is empty, or
   you say what would ride along and ask the owner before pushing another session's commit.
3. **Read the base package:** `npm run check:deploy-package -- --job=<base>`. Write down the server-folder bytes and the
   pieces. Take a "before" set of the eight staging checks
   (`node .probe/deploy-size/ds-v6.mjs https://dev.fieldlogichq.ca <new folder> .probe/deploy-size/v6-staging-after-a11-removal`).

## Part B's build comes first (Part A needs it too)

**One local production build, the way the plan's earlier stages took one:**

- From PowerShell, `Set-Location 'C:\Users\b2cow\Documents\tournament-website'` (upper-case drive: a lower-case one
  builds a broken bundle), with the dev environment pre-loaded and the Supabase URL asserted to be the dev project
  (a plain local production build reads `.env.production.local`, the production project). Webpack
  (`next build --webpack`), `NEXT_PRIVATE_STANDALONE=true` so `.next/standalone` exists. A wrapper like
  `.probe/deploy-size/nu-prodbuild.cjs` does the env part; check it before you use it.
- Build log: 0 "differ in casing" warnings, the client-list correction applied.
- **Calibrate it against Amplify before trusting a number:** the local per-route list count and bytes against job
  `<base>`'s (1,321 lists, ~49.8 MB), and `npm run check:deploy-size` against the stored package. Windows links its
  packages where Linux copies them (the size check's header), so package bytes differ; the list CONTENTS (relative
  paths) should not. If the lists differ by more than 5%, say so, find out why, and report every Part B figure as
  "local, scaled" until explained.
- The dev server writes `.next/dev`; a build can sit beside it. Stop a `next start` by its process id.

## Part A — the two small cuts

Each is one commit of its own, message says what behaviour changes, no `Co-Authored-By` footer. They may go to staging
in one push (the package comparison separates them by piece) or in two. Before each push: the two size test files,
lint on what you changed, `npm run check:spelling`, and `npm run typecheck` (both touch config or screens).

### A1. Next's own documentation (`next/dist/docs`, ~515 files, ~3.4 MB; plan §12.3 R3)

- **Find out first how it gets into the package.** The plan recorded it as "about 4.2 MB that no list names", read
  from the per-route lists only. Grep the local build's lists, **including the four server lists**
  (`next-server.js.nft.json`, `next-minimal-server.js.nft.json`, `server/middleware.js.nft.json`,
  `server/instrumentation.js.nft.json`), for `next/dist/docs`, and check whether `.next/standalone` holds it.
- **If a list names it:** add an `outputFileTracingExcludes` entry for it to `next.config.ts` (a glob that matches
  the pnpm store path, which is `node_modules/.pnpm/next@…/node_modules/next/dist/docs/`), with a comment saying what
  and why. Rebuild locally: no list names it, standalone lacks it, nothing else changed in the lists. Agents still read
  the docs from the installed package; the exclude only changes what ships.
- **If no list names it:** Amplify adds it some other way. Change nothing, and record how it gets in if you can tell.
- **Proof on staging:** `--compare=<previous job>` shows only `next/dist/docs` files gone from `node_modules` (and
  nothing else gone), lists unchanged in count, the log's `Deployed size:` equal to the package within a few bytes.

### A2. The Help guides built twice (~4.4 MB; plan §12.2)

- **The mechanism is inferred, not measured** (d6333eba2 made the club-admin and coach guide pages `'use client'`;
  the platform-admin guide pages still draw on the server; the guide text they used to share in one server chunk
  seems to be built twice). **Measure it on the local build first:** which server chunks and screen bundles hold the
  guide text, and for which pages. If the 4.4 MB is not this, stop A2 and record what it is.
- **Covered fix:** whatever makes the guide text built once without changing what a club admin or coach sees. The
  likely one follows d6333eba2's own direction: the platform-admin guide pages draw the same way as the other two
  (their visitor is the platform owner; a "Loading help…" line there is acceptable). Keep the load-bearing
  `'use client'` on the club-admin and coach pages and their guard test green. Measure the fix on a local rebuild
  before you commit it.
- **Not covered:** anything that changes the club-admin or coach Help screens, or a fix larger than the guide pages
  themselves. Record it as an ask instead.
- Checks: `npm run check:layout -- --changed` on the guide pages you touched (on the dev server; screens rule,
  AGENCY_RULES), and offer `/review` before the push (it is a code change to screens).
- **Proof on staging:** screen bundles and/or shared chunks fall by about 4 MB, `node_modules` identical, lists
  unchanged in count, reading equal to package.

### After the staging build (A1, A2 or both)

| What you see | What you do |
|---|---|
| Job SUCCEED, only the intended pieces moved, `node_modules` identical except A1's docs, reading equals package | The ladder: the eight staging checks against your "before" set (8 of 8, share images byte-identical); the signed-in crawl (`npm run smoke:signed-in -- --base=https://dev.fieldlogichq.ca`, from Git Bash with `export MSYS_NO_PATHCONV=1`): 0 render failures; compute logs for the hour after the deploy as counts (log group and prefix in `RELEASE_CONFIG.md`): 0 `Cannot find module`, 0 `Could not find the module`, 0 `ERROR` |
| The build fails, or anything moved that should not have, or the reading and the package disagree by more than a few KB, or the ladder fails where the base did not | Revert that change in its own commit, push, and confirm the next job's package matches `<base>`. Same hour |

Chunk files renamed between two builds are normal (48 gone, 48 new at 0.7 MB each way, net zero). Judge by
"Change by piece" and the net figure.

## Part B — measure what each route costs (no changes)

All on the calibrated local build, with throwaway scripts under `.probe/deploy-size/`. Every answer is a number with
its method; "measured" and "inferred" are kept apart, as the plan does. Delegate the reading to helpers where it is
broad, but open the cited figures yourself before they go in the plan.

**B1. What the 49.8 MB of lists is made of.** Census every per-route list: entries, distinct files, and **bytes by
group** (Next's own runtime; our `.next/server/chunks`; our repo files; each package by name; `public/`). Bytes, not
just counts: an entry's cost is its path length.

**B2. What shorter paths would save (C4, C5), re-measured.** On the real lists, how many bytes are the
`.pnpm/<name>@<version>_<peers>/node_modules/` prefix. Simulate (do not change the install): the flat layout (C4) and a
shorter store folder name (C5). Replace the plan's "about 20 MB, scaled, not re-measured" with a measured figure, and
the MB a month it would save as routes grow. Name the risk honestly: it changes every install, on Amplify too (memory
note `reference_amplify_pnpm_build`).

**B3. Drag-ins: routes listing what they do not use.** The average list names ~394 files and about 185 are Next's
runtime, in nearly every list. Of the rest, for each package and each large shared chunk: how many routes list it,
and **why** (which of our modules pulls it in: the build's webpack stats, or the chunks' `require` calls traced back
to a source module). Look first for the heavy and specific ones: sharp and the HEIC reader, the PDF maker, the
spreadsheet library, the cloud storage client, Stripe, email. A package needed by 40 routes but listed by 900 is the
finding; name the import that does it, and estimate the MB (lists + any shipped files) a fix would save. Do not fix
it here: an import change is a code change with its own risk, and it goes in as a sized lever.

**B4. The client lists (31.0 MB, 1,320 files).** There are about as many client lists as routes, so the 930 API
routes seem to carry one too. Measure: the bytes in API routes' client lists against screens'; what an API route's
list holds; for screens, which client components appear in most screens' lists, and whether a layout explains it
(legitimate) or a stray shared import does. `npm run check:client-lists` says whether the Stage 1 correction still
holds. Anything that would rewrite or remove these files is plan C7/C1 territory and an ask, never a change here.

**B5. The second copy of `public/` (2.4 MB, 48 files).** Job 510 showed it ships because some list names it. Which
routes' lists name `public/` files, why (a path built at request time makes the tracer take the whole folder), and
whether those routes need all 48. Size the lever.

**B6. The route count.** 930 API routes: group them by area and by size; how many are small enough that merging
would save their ~49 KB each. Size it only: merging is C6, an ask, and not recommended for size alone unless B6 finds
something striking.

## Record it

- **Plan:** Stage 8 (tick Part A with commits, job numbers and byte figures; Part B's findings as a table: lever,
  measured MB now, MB a month saved as routes grow, risk, effort, what proves it); §4 (C4, C5, C6 re-sized; any new
  rows); §12.2 (recompute the 10 MB and limit dates from the measured room after Part A); §12.3; §7 new asks (A12
  onwards) for every lever that needs one, each with a recommendation; §11.
- **PM brief:** a short dated section in plain words: what came off, what a code-level effort could still buy, in MB
  and in weeks, and what it costs in risk. Say plainly that Stage 7's trial still starts in early January.
- **Board line `deploy-size`** in `docs/agents/strategy/OWNER_BRIEF_PROJECTS.json`: replace the text (next up to 200
  characters, the other two notes up to 400); the owner's step becomes the new asks, if any. Hand-formatted: change
  your lines only, never re-stringify. Other sessions keep uncommitted work in it: commit only your block.
- Part A's records ride in Part A's commits; Part B's in one records commit.

## Rules

- **Branch `dev` only.** Stage explicit paths; other sessions keep uncommitted work in this folder. Run
  `git show --stat HEAD` after each commit. Commit message files go in your session's scratch folder.
- **Read-only AWS calls only.** Nothing about this project is sent to an outside site. **Never save a stored package to
  disk** (it holds the staging environment file); the reader takes only its index.
- **The production database is not needed.** The local build runs against the dev project only.
- **Replies to the owner are in product-owner voice:** what came off, what is left to win and what it would cost.
  File names, commands and byte counts belong in the plan and the commits.
- **At hand-off:** room now and the 10 MB date; what Part A saved and whether both stayed; Part B's levers in plain
  words, biggest first, with the asks; what was not run; that Stage 7 still starts in the first week of January.
