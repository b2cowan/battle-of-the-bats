# Next.js security upgrade — planning prompt

> **Written 2026-12-02.** Run it in a fresh `/clear` chat: *"Read and follow `docs/projects/active/NEXTJS_UPGRADE_PLANNING_PROMPT.md`."*
> **This session plans and builds nothing.** It produces a plan and a PM brief, rules out nothing on its own, and stops at the
> owner's go. Model: Opus (security, a framework bump, a production release path).
> Board project: `nextjs-upgrade` ("Upgrade Next.js to a patched version"). Ruling behind it: `RELEASE_PROCESS_HARDENING_PLAN.md`
> §7 ask **A6**, owner 2026-12-01: **upgrade Next as its own project; accept nothing.** The plan beats this prompt; the code
> beats the plan. Where either is wrong, say so before building on it.

## Why this exists

The release gate's dependency audit (`pnpm audit --prod`, measured 2026-12-01) found **59 advisories: 5 critical, 22 high**.
All 5 critical and 2 of the highs are in **`next` itself**. We run **16.3.0**; the fixes start at **16.3.3** and continue
through **16.3.6, 16.3.8 and 16.4.1** (re-check this against the registry today, do not trust these numbers). Public pages use
`next/og` image generation, so that finding is **reachable by anyone**. The Windows-host finding does not apply (Amplify runs
Linux). The other highs sit in `brace-expansion` (10, through `exceljs`), `ws` (2), `sharp` (2), `nanoid`, `tmp`,
`browserslist` and `source-map-js`. Until this lands, `npm run release:gate`'s audit step stays red by design.

## What the owner wants out of this session

A **plan and a PM brief** the owner can approve in one sitting, in product-owner language. The owner decides; you recommend.

1. **Which version, and why.** Check the registry (`npm view next dist-tags`, the advisories' own fixed-in lists). Does one
   version close every critical and high in `next`? Is it a patch (16.3.x) or a minor (16.4.x), and what does the minor change
   for us? Which `react` / `react-dom` / `eslint-config-next` / `@types` versions travel with it? Say which advisory each
   candidate fixes in a small table, and recommend one.
2. **What the new version changes for this repo.** Read `node_modules/next/dist/docs/` and the release notes between 16.3.0 and
   the target (AGENTS.md: this is not the Next.js you know). Name each breaking change or deprecation that touches us:
   `proxy.ts` (never recreate `middleware.ts`), the webpack production build, `next/og` and the icon routes, `serverExternalPackages`
   (`heic-decode`), image handling, the dev server's memory behaviour (`scripts/dev.mjs` header is its single home).
   Each as: what changes, where we use it, how we find out it broke.
3. **The other 20-odd highs.** For each package, the fix route (a version bump, a package swap, or "not reachable in what
   ships"), and which ones ride the same change. **Nothing is accepted without the owner's word**: bring each one that cannot
   be fixed as a one-line ask with your recommendation. The accepted-advisory file the gate reads is the owner's to fill, never yours.
4. **The verification ladder.** Copy the shape of the last upgrade's ladder (V0 to V9, archived at
   `docs/projects/archive/NEXT_16_3_UPGRADE_PLAN.md` §8 and its execution prompt): baseline before the bump, bump, type check,
   unit suite, a local **production** build, the sweep on staging, then the deployed checks below. Each rung has a pass
   criterion and an owner-visible result.
5. **The release path, and a recommendation on speed.** This is a security fix: `/release` rules say it should reach production
   quickly, as a one-change hotfix if a full release isn't ready. Dev is ~23 commits ahead of production today (paid events stay
   switched off). Recommend **either** a hotfix branch of the bump alone onto production **or** a full release carrying it, and
   say what each costs. Note the repo's single-branch rule (`dev` only) and that a promote or a production push always asks the
   owner (the push lock).
6. **Rollback.** What undoes it fastest, and what it cannot undo.
7. **The owner's asks**, numbered, each with your recommendation and what it rides on.

## Facts about this repo that have already cost us time (read, do not rediscover)

- **`npx next typegen` first** after a Next bump, before the type check (the 16.3 upgrade's note).
- **The production build is `next build --webpack`**, not Turbopack, so `sharp`'s native dependencies reach the Amplify Lambda.
  Dev runs Turbopack, so **"verified in dev" does not prove CSS or a native library ships**. After any build change, hit a
  public app-icon route on the **deployed** dev environment and expect `200 image/png`. Also run walk **§609** (an iPhone
  `.heic` photo through a deployed build): it is the only check that proves the photo reader loads in a deployed build,
  and an upgrade can break it silently.
- **Amplify builds with pnpm 9.** Never commit `pnpm-workspace.yaml` (it breaks the build; it is gitignored). Native-dep
  approval lives in `.npmrc`. **Update both lockfiles**, `pnpm-lock.yaml` and `package-lock.json`, in the same commit
  (`check-lockfile-sync` enforces it).
- **A Google Fonts download failure in a build is re-run, not fixed.** Self-hosting fonts was ruled NO-GO (2026-10-07); do not
  raise it.
- **A local production build reads the production Supabase env** and every page then fails. Pre-load the dev env, run from
  PowerShell with the **upper-case `C:\` path** (a lower-case drive builds clean and then fails hydration). The memory notes
  `reference_local_prod_build_reads_prod_env` and `reference_prodbuild_drive_letter_case` hold the recipe.
- **`after()` can drop work on Amplify**; this repo awaits side-writes. If the new version changes `after()` or request
  context, say so.
- **Staging shares the dev database and receives Stripe's test events.** Do not run a destructive step there.
- **Dev server rules (AGENTS.md):** start only with `npm run dev`; stop it **before** deleting `.next`; a whole-product layout
  sweep runs on staging or a local production build, never on the dev server.
- **Production data:** read counts and schema only, never rows that hold a person's information.

## How to work

- **Plan first.** Present the Implementation Plan and the plain-language UX summary (what a customer sees change: expected
  answer, nothing, and what could go visibly wrong) in the chat **before** writing files.
- **Delegate wide reading** (release notes, advisory lists, the archived 16.3 plan, a usage census of the APIs the new
  version touches) to `Explore` helpers on Sonnet; open the cited lines yourself before you build on a claim.
- **Write two files:** `docs/projects/active/NEXTJS_UPGRADE_PLAN.md` and `NEXTJS_UPGRADE_PM_BRIEF.md` (outcome-focused,
  plain language: what it protects, customer impact, priority, success criteria). Then a **build/execute prompt** for the next
  session, `NEXTJS_UPGRADE_EXECUTION_PROMPT.md`, in the same folder.
- **Board:** change the `nextjs-upgrade` line in `docs/agents/strategy/OWNER_BRIEF_PROJECTS.json` in the same commit as the
  plan, replacing the old text, never adding (next step up to 200 characters, the other notes up to 400). Add the plan files
  to that line's `files`. `TODO.md` is one line only.
- **Do not change** `package.json`, a lockfile, `next.config.ts`, the release gate, hooks or `.claude/settings*.json` in this
  session. Shared agent automation changes only when the owner asks for that change.
- **Stage explicit paths only**, never `git add -A`: other sessions have uncommitted work in this tree (club website News,
  paid events). Ask before committing; never push; stay on `dev`.
- Offer `/review` on the plan only if it carries a decision you are unsure of; offer `/docs` never (no user-facing flow changes).

## Done when

The owner has the plan and the brief, the version is recommended with its advisory table, every unresolved high has a numbered
ask, the release-speed recommendation is stated, and nothing in the product or its dependencies has changed.
