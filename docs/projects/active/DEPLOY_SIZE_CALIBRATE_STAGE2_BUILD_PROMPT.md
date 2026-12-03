# Shrink the deployed build — calibrate the size reading, then Stage 2

Paste everything below the line into a fresh session.

---

Two parts of `docs/projects/active/DEPLOY_SIZE_PLAN.md`, in order:

- **Part A:** calibrate the size reading so it counts what Amplify actually ships (the Stage 0 "Calibration" box).
- **Part B:** Stage 2, sharing small server helpers instead of copying them into every route (owner ask A3, ruled yes
  2026-12-02).

**Part A comes first because Part B is measured by it.** Under the local method Stage 1 left ~38 MB to spare. On
Amplify's own machine the room is more likely **~13 MB** (plan §8, job 434), which is why Stage 2 moved up from
"about a week later". Without a calibrated reading, Stage 2's gain cannot be stated honestly either.

## Read first

- `DEPLOY_SIZE_PLAN.md`. Most relevant:
  - §3.1, the method and its caveat;
  - §4 rows C2 and C4;
  - §5, the verification ladder;
  - §6 Stage 0 (the open boxes) and Stage 2;
  - §8, especially "Calibration (job 433)" and "Job 434".
- `amplify.yml`, the whole build section: the comment blocks above the `rm` lines and the size step, and
  `artifacts.baseDirectory` / `cache.paths`.
- `scripts/check-deploy-size.mjs` and `tests/unit/check-deploy-size.test.ts`, the one home for the method.
- `next.config.ts`: the `webpack(config, { dev, isServer })` hook. It already sets `config.cache = false` and applies
  Stage 1's client-list correction (`lib/build/client-list-fix.js`). Keep both.
- Memory notes: `reference_sharp_turbopack_webpack` (production is webpack, because of sharp),
  `reference_prodbuild_drive_letter_case` (build from `C:\`, never `c:\`), `reference_partial_commit_shared_tree`.

## Where things stand (2026-12-02)

- **Stage 1 and the size reading are on staging** (job 434). Every check passed. The reading is **report-only on every
  branch**; the 10 MB dev stop is held back until the reading is calibrated (owner, 2026-12-02).
- **What job 434's reading showed** for `.next` by folder on Amplify's machine:

  | Folder | MB | Notes |
  |---|---:|---|
  | `cache/webpack` | 2,650.4 | stale, from before `config.cache = false`; carried forward by `cache.paths`; not shipped |
  | `standalone/` | 184.1 | exists **only on Amplify** |
  | `server/` | 126.8 | |
  | `static/` | 31.3 | |
  | `cache/fetch-cache` | 1.2 | |

- **The working hypothesis:** Amplify ships `standalone/` + `static/` + `public/` ≈ 184.1 + 31.3 + 2.4 = **217.8 MB**,
  about 13 MB under the 230,686,720-byte cap. **It is not proven.** Amplify prints a bundle size only when it refuses
  a build.
- **Still owed by the owner on Stage 1:** walk §609 (iPhone `.heic` upload) on staging, and the staging layout sweep.
- **Tools** (gitignored) are in `.probe/deploy-size/`: `nu-prodbuild.cjs` (build/start with the dev env), `ds-v6.mjs`
  (the V6 list), `ds-smoke.mjs` (public URLs; reads `BASE` from env), `ds-break.cjs` and `ds-dup.cjs`.
- **The signed-in crawl** is `npm run smoke:signed-in` (`--base=https://dev.fieldlogichq.ca` for staging). From Git
  Bash, `export MSYS_NO_PATHCONV=1`.
- **Builds run in the separate worktree `C:\tmp\deploy-size`**, never in the shared working copy:
  `git -C C:\tmp\deploy-size checkout --detach <commit>`, then `pnpm install --frozen-lockfile`.

## Part A — calibrate the reading

**Goal:** the reading counts exactly what Amplify counts, proven against a byte figure Amplify itself printed.

1. **Find out what Amplify packages, from its own documentation first.** Use a helper for the web reading:
   - Amplify Hosting's Next.js SSR support: the deployment bundle, `.amplify-hosting/`, `compute/default`, and
     whether it builds `output: 'standalone'` itself.
   - The troubleshooting entry for "build output size exceeds max allowed size of 230686720 bytes".
   - Return the cited lines, not the pages. A doc claim is a lead; the refused figure in step 3 is the proof.
2. **Make the script able to read the candidate rule.** Teach `check-deploy-size.mjs` to print, alongside today's
   figure:
   - `standalone/` + `static/` + `public/`, with links followed and each real file counted once;
   - the top ~15 pieces **inside** `standalone/` (packages in its `node_modules`, `.next/server` sub-folders).
   - Report-only; no change to how the build ends.
   - **Locally there is no `standalone/`** (we do not set `output`). Decide how the local figure is produced and say so
     in the output, for example by building with standalone output in the worktree. Either way the local and Amplify
     figures must be the same rule, or they cannot be compared.
   - Extend the unit test.
3. **Prove the rule against Amplify's own number.** The only figure Amplify prints is a refused build's byte count.
   - **Recommended:** a deliberate, one-build refusal on `dev`. An `amplify.yml` line writes a known-size padding file
     of incompressible bytes into `public/`, sized so the build is refused under every hypothesis (about 45 MB).
   - **Then:** Amplify's refused figure minus the padding is the true size. It must agree with the new rule's reading
     in the same log, within 1 MB.
   - **A refused build does not deploy,** so staging keeps serving the build before it and no customer sees anything.
   - **Afterwards,** a second commit removes the line. That build deploys, and its first requests are Stage 2's
     "before" cold-start reading (Part B, step 3).
   - **Never commit the padding file itself.** It would sit in the repo's history for good. Generate it during the
     build.
   - ⚠ **This changes shared automation (`amplify.yml`) and deliberately fails a staging build** that other sessions'
     pushes queue behind. **Ask the owner first**, saying both. Each `amplify.yml` change goes in its own commit, and
     the message says what behaviour changes.
   - If the owner says no, say plainly that the rule rests on documentation alone and carry on report-only.
4. **Switch the reading to the proven rule.** The first output line ("Deployed size:") becomes the rule Amplify uses.
   Keep the folder breakdown.
5. **Housekeeping, ask alongside step 3:** whether `amplify.yml` should clear the stale `.next/cache/webpack`
   (2.65 GB) so each build stops restoring it.
   - Leave `cache/fetch-cache` alone: the server reads its prerendered data.
   - Own commit, owner's yes.
6. **Widen the question before building Stage 2.** With the inside of `standalone/` measured, check whether something
   there is a cheaper or safer cut than C2, for example a package or platform binary that is traced but never loaded.
   - **If one is, raise it with the owner before Part B.** The asks were ruled on the local picture, which this
     calibration replaces.
   - **Do not remove anything sharp needs** (the June 2026 photo outage).
7. **Record it:**
   - plan §3.1 (the method), §6 (tick the calibration box) and §8 (the refused figure, the rule, and the room under
     it);
   - the comment above the size step in `amplify.yml` (through the owner-approved commit);
   - the board line.
8. **The 10 MB dev stop does NOT come back in this part.** If the room is ~13 MB, the stop would sit ~3 MB from
   firing and block every session's staging build within days. Recommend to the owner that it returns **after Stage 2
   lands**, in its own commit with their yes. Put that to them as a recommendation, not a question about order.

**Stop after Part A.** Report the proven room in plain words and anything step 6 turned up, then go on to Part B only
if nothing changed the plan.

## Part B — Stage 2: share small server helpers

1. **The change:** in `next.config.ts`'s `webpack()` hook, for the **production Node server build only** (not `dev`,
   not the client, not the edge runtime):
   - lower `optimization.splitChunks.minSize` from webpack's 20 KB;
   - lift the per-entry request caps (`maxInitialRequests` and `maxAsyncRequests`).
   - **First read how Next 16.4.6 sets `splitChunks` for the server compiler**, in `node_modules/next/dist/build/` (the
     webpack config), and change only what Stage 2 names. Next may set server `splitChunks` differently from webpack's
     defaults; argue from what the code does.
   - **The simulated setting** was `minSize: 0` with both caps unlimited: 1,606 server chunk files, −19.7 MB locally.
   - **The comment block** at the call site says what the change does, why it is there, and links the plan.
2. **Measure locally** with the calibrated rule from Part A, not the old one.
   - The local simulation's trace lists grew by 5.9 MB. They may not count under the calibrated rule, so state the
     gain under the rule Amplify uses.
   - **Expected:** roughly 20 MB less.
   - **Server file count.** If it is extreme, try `minSize` at 2–5 KB and record both settings.
3. **Cold start.** First request after a fresh deploy for three screens and two API routes, before and after. Repeat
   each a few times; a single first request is noisy.
   - **Pick the five** from the signed-in crawl's set: one coach screen, one club-admin screen, one public page, and
     two API routes that do real work.
   - **"Before":** the deploy that follows Part A's padding revert.
   - **"After":** Stage 2's own deploy.
   - **Record both in plan §8.** A cold start that is clearly worse (say 20% or more) is an owner decision, not a
     quiet tune.
4. **The §5 ladder in full:**
   - the local build;
   - `next start` with the V6 list (share images byte-identical to Stage 1's build);
   - the signed-in crawl with 0 failures and no "could not find the module";
   - staging: job succeeds; the size line agrees with the local figure under the same rule; the same checks against
     `https://dev.fieldlogichq.ca`; compute logs clean for the hour (0 `Cannot find module`, 0 `Could not find the
     module`, 0 `sharp`, 0 `heic`, 0 `ERROR`).
5. **Owner walks:** §609 and the staging layout sweep.
   - If Stage 1's walks still have not happened when Stage 2 reaches staging, one pass on the Stage 2 build covers
     both stages.
   - **Ask the owner** whether that is acceptable. If it fails, the walk cannot say which stage did it.
6. **Then recommend the 10 MB dev stop's return** (Part A, step 8) with the new room in hand.

## Rules for both parts

- **Before pushing:** run `npm run verify:changed` and `npm run typecheck` (build config changes).
- **Ask the owner before you commit and before you push.** No `Co-Authored-By` footer.
- **Stage explicit paths only.** Other sessions keep uncommitted work in this folder, including in
  `OWNER_BRIEF_PROJECTS.json`. Commit only your hunks, and run `git show --stat HEAD` after each commit.
- **`amplify.yml` changes only with the owner's yes in this conversation,** in its own commit.
- **The production database:** counts and schema only. Nothing here should need it.
- **Board line `deploy-size`** changes in the same commit as the work, replacing the old text (next ≤200 characters,
  the other two notes ≤400).
- **If anything would change what a customer sees, stop and ask.** Nothing should.
- **At handoff:** restart the dev server (config changed), and offer `/review` on the script change and the Stage 2
  config.
- **If context runs deep after Part A,** finish Part A's records, then recommend `/clear`. Part B starts from this
  file and the updated plan.
