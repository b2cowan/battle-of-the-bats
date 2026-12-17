# Release process hardening, Stage 3: the safety net under a release

**Owner go:** running this prompt is the owner's go to build Stage 3 and to commit it on `dev` (explicit pathspecs,
never `master`, no push to `master`). It is **not** a go to change the database checks or any shared automation: ask
for that at the start (below). It is not a go for Stage 2.

## Read first

- `docs/projects/active/RELEASE_PROCESS_HARDENING_PLAN.md`: §6.2 (the scope), §6.3–6.5 (how a release day now runs)
  and §7 ask A4.
- `.claude/commands/release.md`: "Release size and release day", §1d, Phase 2b and `/release undo`.
- `docs/agents/ops/CLUB_SUPPORT_AND_ROLLBACK_RUNBOOK.md`: the way back that is already written down. Extend it; do
  not write a second one.

## Settled, do not reopen

- **The safety net leans on the daily backups** (7 days kept). Minute-level recovery is off (A4, 2026-11-16, again
  2026-11-22). A restore from a daily backup was rehearsed 2026-11-18.
- **No public status page** (owner 2026-12-16: "we don't need that for our app especially at this time"). The outside
  uptime monitor stays (ruled yes 2026-11-16, free tier). The staff Status page in platform admin is a different
  thing and is not part of this stage.
- **No demo re-seed step** (the public demos are retired).

## Scope (§6.2)

1. **A way back before any production database change:** a confirmed restore point and a written way back for that
   release, both on the release sheet.
2. **"Apply after the deploy" as its own status** in the manual-steps list, so that kind passes the release gate
   without a waiver.
3. **A look at the live site after each deploy:** a short list of pages and one signed-in read, run by the release
   session, plus an outside monitor that says when the site is down.
4. **Access rules stay on every table:** the database snapshots learn the policies themselves, not only on/off, and a
   check fails when a table loses one.

## Ask the owner at the start

- **Shared automation.** Name each file you need to change and what behaves differently afterwards (expected: the
  manual-steps check, the snapshot refresh, the stack health check, the release gate). Each needs a yes **in this
  conversation** and goes in its own commit whose message says what behaviour changes.
- **The signed-in read on the live site.** Which account signs in, and where its password lives. It must be a test
  account that holds no person's information: an assistant reads production only as counts and schema, never a row
  about a person (owner 2026-11-18).
- **The monitor.** Creating the outside account is the owner's own step; give the clicks. Alerts go to the admin inbox.

## Before code

Give the plain-language summary of what changes on a release day (AGENCY_RULES), then build.

## Done when

- A release record shows the restore point and the way back.
- An "apply after the deploy" step passes the gate with no waiver.
- The live-site check has run on a real release, and the monitor has been seen to alert.
- The policy check has been proven to fail on a table that lost a policy.

Change the board line (`release-hardening` in `docs/agents/strategy/OWNER_BRIEF_PROJECTS.json`) in the same commit as
the work, and the plan's Stage 3 row. Do not push during a release freeze.
