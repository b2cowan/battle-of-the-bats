# Shrink the deployed build — Stage 0 + Stage 1 build prompt

Paste everything below the line into a fresh session.

---

Build **Stage 1 (correct the Next.js client-list defect)** and **Stage 0 (the size reading)** of
`docs/projects/active/DEPLOY_SIZE_PLAN.md`, then take them to staging.

**The owner ruled all four asks yes on 2026-12-02** (plan §7):

- **A1:** fix the defect with a small plugin in our own config, not a patch to the Next package.
- **A2:** a size line in every Amplify build; dev stops under 10 MB to spare, master is report-only.
- **A3:** Stage 2 comes later, on its own. **Not in this session.**
- **A4:** report the defect to Next.js.

## Why it's urgent

`dev` measures **228.7 MB against Amplify's 230.7 MB cap**, about 2 MB to spare. The event-page layout work is waiting
to push behind this, and its staging build will likely be refused until Stage 1 is on staging.

## Read first

- `DEPLOY_SIZE_PLAN.md`, all of it. Most relevant:
  - §3.3, the mechanism;
  - §5, the verification ladder;
  - §6 Stages 0–1;
  - §8, the measurements.
- `DEPLOY_SIZE_PM_BRIEF.md`.
- `amplify.yml`. Read the whole comment block above the `rm -f .next/trace` and `rm -rf .next/types` lines.
- `next.config.ts`. There is an existing `webpack(config, { dev })` hook; keep what it does.
- `NEXTJS_UPGRADE_PLAN.md` §8, for the measuring method and the route A hotfix. **Do not touch the hotfix.**
- Memory notes: `reference_sharp_turbopack_webpack` (why production is webpack) and
  `reference_prodbuild_drive_letter_case` (build from `C:\`, never `c:\`).

## What was already proven (2026-12-02)

The planning session simulated the fix without shipping anything. It used a `--require` hook that wraps Next's
`ClientReferenceManifestPlugin.prototype.createAsset`. While that method runs, the hook overrides `childrenIterable`
on the `main-app` and `app-pages-internals` entrypoints so they skip children that are themselves entrypoints
(`c.isInitial()`).

**Results:**

- **Two-screen repro:** each screen lists only its own components.
- **Full app:** client lists fall from 60.3 to 24.0 MB, and the deployed size from 228.7 to **192.5 MB**.
- **Render check:** 16 public URLs and 169 signed-in screens crawled with 0 failures.

**Tools on disk** (gitignored, not in git) at `.probe/deploy-size/`:

| File | What it does |
|---|---|
| `ds-hook3.cjs` | the simulation |
| `ds-break.cjs` | byte breakdown |
| `ds-trace.cjs` | symlink-aware trace sizing, the method Stage 0 commits |
| `ds-dup.cjs` | duplication analysis |
| `ds-modules.cjs` | copies inside bundles |
| `ds-mancheck.cjs` | which app components a list holds |
| `ds-smoke.mjs` | public URLs on :3100 |
| `ds-signed2.mjs` | signed-in crawl |
| `nu-prodbuild.cjs` | build/start with the dev env, refusing a non-dev Supabase URL |
| `mini/` | the two-screen repro |

**Where builds ran:** in a separate worktree, `C:\tmp\deploy-size`, which already has its packages installed.

- Reuse it with `git -C C:\tmp\deploy-size checkout --detach <your commit>` and `pnpm install --frozen-lockfile`.
- Copy `nu-prodbuild.cjs` into its `.probe/`; it resolves the repo root from its own folder.
- Run builds there, not in the shared working copy: other sessions and a dev server share that one.
- ⚠ When running the crawl from Git Bash, `export MSYS_NO_PATHCONV=1`, or the start paths get mangled.

## Stage 1 — the correction (do this first)

1. **A webpack plugin applied from `next.config.ts`'s `webpack()` hook,** production builds only.
   - **Placement:** keep it in its own module, for example `lib/build/client-list-fix.cjs` or similar. Choose the
     location by the repo's conventions and keep it out of anything the app imports at runtime.
   - **What it does:** find Next's `ClientReferenceManifestPlugin` instance in `config.plugins` and wrap that
     instance's `createAsset`. During the wrapped call, override `childrenIterable` on the `main-app` and
     `app-pages-internals` entrypoints so they skip `isInitial()` children. Restore after, in a `finally`.
     **That is exactly the simulated behaviour; do not widen it.**
   - **Assertions that fail the build:**
     - the plugin instance is not found in the compiler that should carry it (confirm which one; the simulation
       wrapped the prototype, so check);
     - either entrypoint is missing when `createAsset` runs;
     - any page's resulting client list holds more than 50% of all client modules, meaning the correction did not
       take.
   - **Message:** each failure names this plan, so a future Next upgrade that moves the internals stops loudly.
2. **A comment block** at the call site saying three things: what the defect is, why we correct it, and that it can be
   removed when Next fixes it upstream. Link the plan.
3. **A test** that builds the two-screen repro with the plugin and asserts the per-screen lists (`a`: CLA and CA;
   `b`: CB; `c/d`: CD). If a real Next build is too heavy for `npm test`, make it a named script
   (`npm run check:client-lists`). Then add a rung to `NEXTJS_UPGRADE_PLAN.md`'s ladder saying an upgrade runs it.
4. **Measure** on a local production build: expect about 192.5 MB.
5. **Render checks** on `next start`: `ds-smoke.mjs`, then `ds-signed2.mjs` for the three fixture logins used on
   2026-12-02. Expect 0 failures and no "could not find the module" in the server log.
   - `uat-coach@uat-test-org.local`, starting at `/uat-standalone/coaches`;
   - `uat-club-owner@uat-rep-club.local`, starting at `/uat-rep-club/admin`;
   - `uat-admin@uat-test-org.local`, starting at `/uat-test-org/admin`;
   - all with the password `UATPassword2026!`.
6. **The V6 list in plan §5.2:**
   - share images byte-identical to the uncorrected build;
   - the rules PDF with a logo contains the image;
   - SVG `/_next/image` answers 400;
   - the Excel template opens;
   - the calendar feed answers `text/calendar`;
   - signed out, the coach portal answers 307.

## Stage 0 — the size reading

1. **`scripts/check-deploy-size.mjs`,** the one home for the measuring method. Port `ds-trace.cjs` plus `public/` and
   the exclusions.
   - **Counts:** `.next` without `trace` and `types`, plus every file the `*.nft.json` lists resolve to through
     realpath outside `.next`, plus `public/`.
   - **Prints:** total, cap (230,686,720 bytes), MB to spare, and the top pieces.
   - **Flag:** `--fail-under=<MB>`. Exits non-zero only with that flag.
   - **Never builds.**
   - **Unit test** on a small fixture tree.
   - Add `"check:deploy-size"` to `package.json`.
2. **`amplify.yml`, in its OWN commit.** The message says what behaviour changes.
   - **Placement:** after the `rm -rf .next/types` line.
   - **Command:**
     `if [ "$AWS_BRANCH" = "dev" ]; then node scripts/check-deploy-size.mjs --fail-under=10; else node scripts/check-deploy-size.mjs; fi`
   - **Comment block:** the hotfix-reserve reason and a pointer to the plan. Its style matches the neighbouring
     comments.
   - **Sequencing:** this lands in the **same push as Stage 1 or after it, never before**. Today's 2 MB is under the
     10 MB line.
3. **`.claude/commands/release.md` §1d:** the release summary quotes the staging build's size line. Small, and it
   points at the plan.
4. **Crawl script:** promote `ds-signed2.mjs` to `scripts/smoke-signed-in.mjs`.
   - Keep the host guard: refuse unless the Supabase URL is the dev project.
   - Password from an env var, defaulting to the standard fixture password.
   - Use it for the §5 ladder from now on.

## Staging

- **Before pushing:** run `npm run verify:changed` and `npm run typecheck` (config and build behaviour changed).
- **Ask the owner before you commit and before you push.**
- **Stage explicit paths only.** Other sessions keep uncommitted work in this folder. Run `git show --stat HEAD`
  after each commit.
- **Order:** Stage 1 commit, then Stage 0 code commit, then the `amplify.yml` commit, pushed together to `dev`.
- **On staging:**
  - the job succeeds;
  - its log shows the new size line, within 2 MB of your local figure (record both in plan §8);
  - the §5 checks run against `https://dev.fieldlogichq.ca`;
  - the compute logs for the hour after deploy show 0 `Cannot find module`, 0 `Could not find the module`, 0 `sharp`,
    0 `heic` and 0 `ERROR`.
- **Owner:** walks **§609** (iPhone `.heic` upload) on staging, and the **staging layout sweep** runs. Both are also
  owed from the Next.js upgrade, so one pass can cover both if the owner agrees.

## A4 — the upstream report

- **Draft only:** a public issue for the Next.js repository, with the two-screen repro (files inline), the observed
  versus expected lists, the mechanism (the `dependOn: main-app` children walk in `flight-manifest-plugin`) and the
  one-rule correction.
- **Leave out:** customer data, product names, and our domains.
- **Show the owner the final text before posting.** The yes was to reporting; posting from their account still waits
  on seeing the words.
- Save the draft beside the plan.

## Done means

- Plan §6 Stage 0 and 1 boxes ticked, and §8 has the local and staging figures.
- Board line `deploy-size` in `docs/agents/strategy/OWNER_BRIEF_PROJECTS.json` changed **in the same commit** as the
  work, replacing the old text, never adding to it (next ≤200 characters, stage and remains ≤400). The file also holds
  other sessions' uncommitted edits, so commit only your hunks.
- If anything here would change what a customer sees, **stop and ask**. Nothing should.
- **After a config or shared-module change, restart the dev server at handoff** (`AGENTS.md` restart rule).
- Offer `/review` on the plugin and the size script before calling it done.
