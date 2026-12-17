# Release process hardening — PM Brief

Plan: `RELEASE_PROCESS_HARDENING_PLAN.md`. Written 2026-11-15.

## What this is

A release should be boring: the same checks every time, done in minutes, with a clear answer. Today the checks
are good but depend on the agent running the release remembering each one, and they all run on one PC that is
busy with other work. The clearest symptom is the layout sweep, which has not completed for the last three
releases.

## What changes for the owner

- **The layout sweep finishes.** It checks its own setup in the first minute, gives up on a broken screen in
  seconds, keeps its progress if it is interrupted, and waits out a busy PC before it quits. Built and tested on
  2026-11-15. One run now covers both themes (dark is read on the same page visit), and the 390 phone width runs only
  on request, because it never found anything the 361 phone missed. Expected: about 20 minutes unattended for the
  whole product, once the coach Overview fix below ships.
- **A product bug the sweep found:** the coach Overview re-requests two pages about three times a second while it is
  open. That costs coaches' phone data and battery and our server's time, and it was over half of the sweep's
  running time. A fix session is written and ready to run.
- **One release check, one answer.** Both ways of releasing run the same list and show one table: what passed,
  what failed, and anything that was waived, with the reason. Nothing is skipped quietly.
- **Two holes closed.** Today the usual route to production has no type check, and releases have gone out with
  failing tests. Both become stops.
- **Two new checks, seconds each.** Known-vulnerable software packages, and passwords or keys saved into the
  code by accident.
- **Later: the heavy checks move to a cloud machine.** They run by themselves after every staging build, so on
  release day the answer is already waiting and the PC is left alone.
- **A safety net (built 16 Dec).** Before any production database change, the release confirms last night's backup
  finished and writes down the way back for that release, change by change. Database steps that must follow their
  code have their own status and no longer need an override. After each deploy, the release opens the live site's
  main pages and signs in once as a test account. Every table's access rules are now checked rule by rule, every
  day and at every release: a table switched off, or a rule added, removed or widened without being accepted, turns
  the check red. Still owed: the test account (owner), the first release that uses all of it, and the decision on an
  outside uptime monitor.

## Why it matters

- Customers' phones are where a layout defect shows first. Three releases have shipped without that check.
- The "type push" step is the owner's control over production. Today it is a request to the agent, not a lock.
- Access tests exist for who can see whose information, and no release runs them.
- A release that cannot be reversed cleanly is a risk that grows with every paying customer.

## Stages

| Stage | Outcome |
|---|---|
| 1A | The sweep finishes, and the sweep owed since 2026-10-30 is run |
| 1B | One release check for both routes; the type check, tests and scans are stops |
| 2 | The checks run on a cloud machine after every staging build |
| 3 | A way back for the database; the live site is checked after a release |
| 4 *(ruled 2026-12-16)* | Smaller releases: one is recommended at 100 changes or 15 database changes, never by the calendar |
| 5 *(ruled 2026-12-16)* | The layout check and gate run the day before or that morning, so findings are fixed first and release day starts clean |
| 6 *(ruled 2026-12-16)* | Every release decision answered on one sheet at the start; the release then runs to the end |
| 7 *(ruled and built 2026-12-17)* | One key per database: everyday work can no longer reach the live database at all; the release checks read it with a key the host keeps read-only; changing it needs a separate key kept off the PC |

**Why Stages 4–6 (2026-12-09):** releases had started taking a whole day, sometimes two. Measured, the checks
themselves take about 40 minutes. The hours are the release waiting for each separate owner decision (2–4 hours a
release) and fix-rebuild-recheck loops for problems found on release day (about an hour each), both made worse by
larger batches (about 20 commits a release in July, 120–180 since October). Plan §2.7 has the numbers.

## Decisions needed

None open. A1–A12 are ruled (see the plan). Stage 7 is built; it finishes when the owner has created the new keys
(plan §6.6 "Your steps") and the keys check passes. A7–A9 (2026-12-16) are written into the release instructions;
they are proven once three releases in a row finish in one sitting.

**Why Stage 7 (2026-12-17):** one key on the PC opens both the test and the live database. Six scripts can change live
data with it and only one asks first; the live database's master key also sits on the PC. The host has offered keys
limited to one database, read-only if wanted, since October.

## Priority

High. Stage 1A first: it is the check that has been missing, and every later stage uses the same tool.

## Success looks like

- Every release records a completed whole-product sweep and how long it took.
- No release reaches production without a type check and passing tests.
- A waived check is visible in the release summary with its reason.
- After Stage 2, release-day checking takes minutes.
- After Stages 4–6, a release finishes in one sitting, about two hours from start to promote.
