# Next.js security upgrade: execution prompt

> **Written 2026-12-02. The owner ruled all six asks in `NEXTJS_UPGRADE_PLAN.md` §7 as recommended the same day.** Run it
> in a fresh `/clear` chat: *"Read and follow `docs/projects/active/NEXTJS_UPGRADE_EXECUTION_PROMPT.md`."*
> Model: Opus. The plan beats this prompt, and the code beats the plan; where either is wrong, say so before building on it.
> Board project: `nextjs-upgrade`.

## Before you touch anything

1. Read `NEXTJS_UPGRADE_PLAN.md` in full: §0 corrections, §1 version table, §2 change table, §3 transitive table,
   §4 ladder, §5 route, §7 asks. Find the owner's answers to §7 (in this chat, the board line, or the plan). **If ask 1 or
   ask 2 is unanswered, stop and ask.**
2. Re-check the registry: `npm view next dist-tags`. If a newer stable `16.4.x` than 16.4.6 exists, say so and
   recommend it (same minor, more fixes); a new minor (16.5) goes back to the owner.
3. `git rev-parse --abbrev-ref HEAD` must be `dev`. Other sessions have uncommitted work in this tree (club website
   News, paid events). **Stage explicit paths only**, never `git add -A` / `git add .`; after every commit, check
   `git show --stat HEAD`.
4. Read `scripts/dev.mjs`'s header (V0/V5 method) and the memory notes the plan's §4 recipe names.

## The work, rung by rung (plan §4)

- **V0 baseline on 16.3.0.** Record every number in plan §8 before bumping. Stop the dev server before the local
  production build; never delete `.next` while it runs.
- **V1 bump.** `next` and `eslint-config-next` to the ruled version; `sharp` to `^0.35.6`; re-resolve the seven
  transitive packages in plan §3 inside their existing ranges. Update **both** `pnpm-lock.yaml` and `package-lock.json` in
  the same change (`npm run check:lockfile`). Never commit `pnpm-workspace.yaml` (gitignored; it breaks Amplify). Local
  pnpm is 11 and Amplify is 9: keep `lockfileVersion: '9.0'`. If a new package needs a native build approval, it goes in
  `.npmrc` `only-built-dependencies[]` (as `core-js` did on 16.3); say so in the report. Pass mark:
  `pnpm audit --prod` shows **0 critical, 0 high**, and sharp is ≥0.35.6 in every copy in both lockfiles. If a package
  will not move: with ask 3 = yes, pin it with an override for both package managers and say which; otherwise stop and
  ask. **Never write to `scripts/release-audit-accepted.json`.**
- **V2–V3.** `npx next typegen` **first**, then `npm run typecheck`, full `npm run lint`, `npm test`,
  `npm run verify:changed`.
- **V4–V5.** Start the dev server only with `npm run dev`, with network access (AGENTS.md). If Next's upgrade reminder
  stops a dev or build run, report its text and do **not** run `next upgrade`. Re-measure dev memory and record the new
  numbers **in `scripts/dev.mjs`'s header only** (its single home). Changing that script's behaviour is out of scope.
- **V6 local production build** (plan §4 recipe: PowerShell, upper-case `C:\`, dev env pre-loaded, `--webpack`). Read the
  build log for strict-route-matching warnings. If one names our routes, stop and bring it to the owner, with
  `deprecated.looseRouteMatching: true` as the fallback, which is a `next.config.ts` change needing their OK. Run the V6
  pass list. Put the share-image before/after pair in the report.
- **Commit (ask first).** One commit for the dependency change only (`package.json` dependency lines, both lockfiles,
  `.npmrc` if needed), plus a separate docs commit for the plan §8 numbers and the board line. Never push without the
  owner's word. Pushing `dev` (`git push origin HEAD:dev`) triggers the staging build.
- **V7–V8 on staging.** Deployed checks per the plan. The owner walks **§609** (iPhone `.heic`); you give them the walk
  and do not walk it yourself. Run the layout sweep on staging per `/release` §1d-5, never on the dev server, and never
  beside another sweep. Staging shares the dev database and receives Stripe's test events, so run nothing destructive.
- **V9 release** by the route the owner ruled (plan §5), through `/release` and `npm run release:gate`.
  - **Route A:** before using `--ref` with `--route=master`, show the owner the exact gate command and the waiver
    wording, and use only their quoted words in `--reason`. Build the hotfix commit in a temporary detached worktree on
    `origin/master` (no new branch), with **only** the dependency change, byte-identical in `package.json`'s dependency
    lines and the lockfiles to the dev commit. Push the SHA to `master` only after the owner types "push". Afterwards,
    merge `master` back into `dev`, then run the Phase 2b truth-up.
  - **Route B:** the normal promote.
  - After the promote on either route: production checks, rollback readiness (job 298 redeploy), and the
    `reference_prod_release_history` memory note.

## Do not

- Change the release gate, hooks, `.claude/settings*.json`, or any watched automation (owner rulings 2026-09-26).
- Raise self-hosted fonts (ruled NO-GO). A Google Fonts failure in a build is re-run.
- Remove `experimental.optimisticRouting: false` (out of scope; it needs its own re-probe).
- Bump React, supabase-js or exceljs. They are separate changes.
- Read production rows; production reads are counts and schema only.
- Accept an advisory. Only the owner fills the accepted list.

## Board and records

Replace the `nextjs-upgrade` board line in the same commit as each step that moves it: next step up to 200 characters,
the other notes up to 400, replacing the old text and never adding to it. On close, the owner's word closes the
project. Then move the plan, the brief and both prompts to `docs/projects/archive/`, tick the TODO line and archive it.
Offer `/review` only if you changed anything beyond dependencies. Do not offer `/docs`, because no user-facing flow
changes. `/accounting` and `/legal` are not triggered, because nothing about charging, collecting or personal
information changes.

## Done when

`pnpm audit --prod` reads 0 critical and 0 high with an empty accepted list; V0–V9 have passed with their numbers in plan
§8; production runs the new version with the deployed checks green; the release is recorded (Phase 2b); and `dev` and
`master` agree.
