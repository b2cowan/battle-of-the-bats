# Shrink the deployed build — Stage 3: remove the API routes nothing calls

Paste everything below the line into a fresh session.

---

Stage 3 of `docs/projects/active/DEPLOY_SIZE_PLAN.md`: housekeeping, no owner ask needed, but **every deletion needs its own
proof** and the owner's yes before anything is committed or pushed.

## Say this first, before any work (the plan's number is stale)

The plan sized this at "~1 MB (15–20 routes of ~54 KB)". That 54 KB was measured **before Stage 2**. Stage 2 stopped each
route copying the shared helpers: route bundles fell from 24.7 to 9.7 MB across 840 routes, so a route now costs roughly
12 KB of code plus ~29 KB of trace list. **Sixteen routes is about 0.6 MB, under 2% of the 32 MB of room left.** Put that to
the owner in plain words and **recommend whether it is worth doing at all**: the case for it is hygiene (less surface, one
fewer thing to keep secure), not size. The case against is the only real risk in the whole plan: deleting a route
something still calls. If the owner still says go, carry on. Do not treat the plan's "~1 MB" as the reason.

## Read first

- `DEPLOY_SIZE_PLAN.md`: §6 Stage 3, §8 "Uncalled API routes" (the census list), §8 "2026-12-02, the calibrated reading and
  Stage 2" (how the size is read now), §5 (the verification ladder).
- `scripts/check-deploy-size.mjs`: the size reading. **Local standalone build:** `NEXT_PRIVATE_STANDALONE=true` before
  `next build --webpack`, then `node scripts/check-deploy-size.mjs --root=<checkout>`. A plain local build has no
  `standalone/` and reads on the older method, which cannot be compared with Amplify's figure.
- Memory notes: `reference_prodbuild_drive_letter_case` (build from `C:\`, never `c:\`),
  `reference_powershell_remove_item_follows_links` (**never `Remove-Item`/`Move-Item` a `.next` that has `standalone/`;
  delete it with Git Bash `rm -rf`**), `reference_partial_commit_shared_tree`, `reference_prod_supabase`.

## Where things stand (2026-12-03)

- **Stages 1 and 2 are on staging** (jobs 438 and 441). Amplify's own log reads **198.4 MB of 230.7, 32.3 MB to spare**
  by the standalone + static + public rule. No figure Amplify printed confirms that rule (the owner chose not to force a
  refused build), and the log line says so.
- **The 10 MB dev stop is back** (`amplify.yml`, committed d23b9ac9b): a dev build leaving under 10 MB fails. Room is ~22 MB
  above it, so this stage cannot trip it, but a bad deletion that adds nothing and breaks a caller would not be caught by it.
- **Still owed by the owner:** walk §609 (iPhone `.heic` upload) and the staging layout sweep, one pass on a Stage 2 build
  covering Stages 1 and 2. If those have not happened when Stage 3 reaches staging, **ask whether the same pass covers all
  three.** If it fails, it cannot say which stage did it.
- **Tools** (gitignored) in `.probe/deploy-size/`: `ds-smoke.mjs` (public URLs; `BASE` from env), `ds-v6.mjs` (the V6 list),
  `ds-cold.mjs` / `ds-burst.mjs` (timings; not needed here), `nu-prodbuild.cjs` (build/start with the dev env). The signed-in
  crawl is `npm run smoke:signed-in` (`--base=https://dev.fieldlogichq.ca` for staging). From Git Bash, `export
  MSYS_NO_PATHCONV=1`.
- **Builds run in the separate worktree `C:\tmp\deploy-size`**, never the shared working copy:
  `git -C C:\tmp\deploy-size checkout --detach -f <commit>`, then `pnpm install --frozen-lockfile`. Its `.next` holds links
  into its own `node_modules`; delete it only with Git Bash `rm -rf`.

## The work

**The list** (16 routes, all still present on 2026-12-03; "~15" in the plan is a rounded count), under `app/api/`:

1. `platform-admin/orgs/[id]/addons`
2. `platform-admin/orgs/[id]/identity`
3. `platform-admin/email-templates` (the list, not a single template)
4. `platform-admin/observability/sweep`
5. `admin/accounting/categories`
6. `admin/accounting/budget-plan/lines/[lineId]/periods`
7. `admin/house-league/seasons/[seasonId]/form/documents/[documentId]/versions`
8. `admin/sponsorships/form/documents/[documentId]/versions`
9. `admin/rep-teams/dues/send-automated-reminders` (**the name says scheduler: check `pg_cron` first**)
10. `coaches/[orgSlug]/teams/[teamId]/budget-plan/lines/[lineId]/periods`
11. `coaches/[orgSlug]/teams/[teamId]/tryout-evaluators/[evaluatorId]`
12. `official/[orgSlug]/score`
13. `auth/me`
14. `auth/invitations` (the list)
15. `public/fan-push/subscribe` (answers 410)
16. `public/fan-push/unsubscribe`

This list is a **lead from a helper's census, not evidence.** `connect-account-events` was on an earlier version of it and is
a live Stripe webhook; the census was wrong once already.

1. **Prove each route uncalled, one by one.** A route is deletable only when **all** of these hold, written down per route:
   - **No caller in code:** search for the path as a literal, as a template string with the dynamic segments, and by its
     folder name (`fetch(`, `apiFetch`, route constants, the help content, emails and notification builders, the service
     worker, `public/`). Delegate the broad search to a helper and **open every cited line yourself.**
   - **No scheduled caller:** search the migrations for the path (`pg_cron` ticks call trigger routes with `CRON_SECRET`). On
     the dev database read `cron.job`; on production **counts and schema only** (owner rule): do not read rows that hold a
     person's information, and ask before querying production for anything else.
   - **No outside caller:** webhooks, links already sent in emails or messages, installed apps and cached service workers, a
     coach's calendar subscription. `public/fan-push/*` is the one most likely to have installed apps still calling it:
     **keep anything that could be an outside entry point**, or ask the owner.
   - **No traffic:** count hits in the compute logs for the path. Dev: `/aws/amplify/d3ld0l2bgmmlga`, stream prefix `dev`.
     Production: stream prefix `master`, **counts only** (`--query 'length(events)'`), never print events. From PowerShell,
     not Git Bash (it rewrites the leading slash of the log group). Say how many days the retention covers.
   - **No guard test depends on it:** the route inventories and endpoint guards (for example
     `tests/unit/coach-history-endpoint-guard.test.ts`, the observability and org-context checks) fail when a listed route
     disappears. A route a guard names is a decision, not a cleanup: report it.
2. **Report the per-route verdict to the owner as a table** (route, evidence, delete or keep) **before deleting anything.**
   A route you cannot prove stays. The owner decides the borderline ones.
3. **Delete only the proven ones**, with their tests, help-content mentions and any list that names them. A route that
   moves to "kept" goes in the plan with its reason, so the next census does not offer it again.
4. **Measure:** local standalone build with the rule, before and after, in the worktree. Expect ~0.6 MB, not 1. State the
   figure Amplify's own log gives after staging.
5. **The §5 ladder, trimmed to what a route deletion can break** (ask the owner to confirm the trim):
   - the local build, and the client lists still per screen (`npm run check:client-lists` is unaffected, but the build
     assertions run);
   - the V6 list and public smoke against `next start` (share images byte-identical to the last build's);
   - the signed-in crawl, 0 failures, no "could not find the module";
   - staging: job succeeds, the size line, the same checks against `https://dev.fieldlogichq.ca`, compute logs clean for
     the hour (0 `Cannot find module`, 0 `Could not find the module`, 0 `sharp`, 0 `heic`, 0 `ERROR`), **plus 0 requests
     for any removed path in that hour** (a 404 where a caller still exists would show here).
   - Skip the iPhone-photo walk for this stage unless a removed route touches photos (none on the list should).
6. **Record it:** plan §6 Stage 3 ticked with the routes removed and kept, §8 (the figure), and the board line
   `deploy-size` in the same commit (next ≤200 characters, the other two notes ≤400, replacing the old text).

## Rules

- **Before pushing:** `npm run verify:changed` and `npm run typecheck`. **Typecheck needs a bigger heap:**
  `NODE_OPTIONS=--max-old-space-size=10240 npm run typecheck` (the default 4 GB runs out). `verify:changed` stops at the first
  failing test, and at the time of Stage 2 two tests belonging to other sessions' unfinished screens failed it
  (admin Delete, club schedules). If that is still so, run the remaining checks by hand and say what you skipped. ESLint was
  also failing to load its `react-hooks` plugin, which is not yours.
- **Ask the owner before you commit and before you push.** No `Co-Authored-By` footer.
- **Stage explicit paths only.** Other sessions keep uncommitted work in this folder, including in
  `OWNER_BRIEF_PROJECTS.json`. Files you take only some lines of go through a private index with a compare-and-swap
  `update-ref` (`reference_partial_commit_shared_tree`); run `git show --stat HEAD` after each commit. Pushing `dev` also
  sends any other session's unpushed commits below yours.
- **Never edit `amplify.yml`** in this stage. Nothing here needs it.
- **Edit prose and scripts with the Write/Edit tools,** not heredocs: backslashes and `$` are lost in a shell heredoc.
- **If anything would change what a customer sees, stop and ask.** Deleting a route that something still calls does exactly
  that; this is why every route needs its proof.
- **At handoff:** files were deleted, so the dev server must be restarted before the owner browses; offer `/review` on the
  deletions; and say plainly which routes were kept and why.
