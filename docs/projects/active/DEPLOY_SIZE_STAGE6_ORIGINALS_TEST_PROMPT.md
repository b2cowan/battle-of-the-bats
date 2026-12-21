# Shrink the deployed build — Stage 6, second test: the trace-list cut on the originals (A11)

Paste everything below the line into a fresh session.

---

One staging test from `docs/projects/active/DEPLOY_SIZE_PLAN.md` Stage 6, owner ask **A11** (ruled yes 2026-12-21).
After the build, delete the per-route trace lists (`*.nft.json`) from **both** copies, prove the result against the
package Amplify stores for the build, and end the session in one of two states: the line is proven and stays, or it is
out again within the hour. It may not be left on `dev` unproven.

## What the owner's yes covers, and what it does not

The owner was asked, and answered yes to, exactly this: *"add the one build line that removes the original file lists,
push it to the dev branch so staging builds it, and remove it again the same hour if the build fails or anything but the
lists is missing from the host's package."*

- **Covered, no need to ask again:** the one `amplify.yml` line and its comment; the commit and push that carry it; the
  commit and push that remove it if the test fails; the record changes that go in those same commits (plan, PM brief,
  board line, the two script comments).
- **Not covered, ask first:** deleting anything else (the four lists that describe the server itself, Next's
  documentation folder, any other file); changing the size check's rule or the 10 MB stop; any AWS setting; anything
  on `master`; a local production build during a release or a layout sweep.
- **This is the cut the plan rejected on 2 December as C8.** The owner knows and ruled on the new evidence. Do not
  reopen the question, and do not oversell it either: it is **not proven safe**. The test is the proof.

## Read first

- `DEPLOY_SIZE_PLAN.md`: the header; §4 row C8; §5 (the ladder); §6 Stage 5 and Stage 6; §7 asks A9 and A11; §12.1;
  §12.8.
- `amplify.yml`, the build section: the "TRIED AND REMOVED" comment block and the size step under it.
- `scripts/check-deploy-size.mjs`, the header (the "EQUAL IN SIZE, NOT A COPY" warning), and
  `scripts/read-amplify-package.mjs`, the header.
- `RELEASE_CONFIG.md`: the Amplify app, the compute log group and its stream prefixes.
- Memory notes: `reference_partial_commit_shared_tree`, `reference_shared_temp_and_unpushed_commits`,
  `reference_staging_shares_dev_db`, `feedback_no_coauthored_by_line`.

## Where things stand (2026-12-21, evening)

- **The limit:** Amplify refuses a build whose server folder (`compute/default` in its package) is over 230,686,720
  bytes. The browser files are not counted.
- **Today:** dev job 509 (4b244faf1) is **189,962,110 bytes, 40.7 MB to spare.** The build's own reading printed
  189,962,108. The app grew 5.3 MB on 21 December; the long-run rate is 0.86 MB a day.
- **The lists:** 1,321 per-route lists, 49.8 MB, sit under `.next/server/app` and, as identical copies, under
  `.next/standalone/.next/server/app`. Amplify's package holds them plus four lists that describe the server itself
  (`.next/next-server.js.nft.json`, `.next/next-minimal-server.js.nft.json`, `.next/server/middleware.js.nft.json`,
  `.next/server/instrumentation.js.nft.json`; 0.4 MB): 1,325 in all.
- **The first test (dev job 508) deleted only standalone's copies.** The build succeeded, Amplify's package did not
  change by one list, and the size reading fell 49.7 MB below the truth. So Amplify takes the `.next` part of its
  server folder from the build's own `.next/server`. The line was removed the same hour (4b244faf1).
- **What is known about the originals: nothing direct.** Job 508 left them in place, so it says nothing about whether
  Amplify's packaging reads them. One indirect sign that packaging copies folders and is not driven by the lists:
  the package holds about 4.2 MB that no list names (Next's own documentation folder, 515 files, is most of it).
  That is a sign, not proof.
- **Next's server does not read them.** `grep -rl "nft\.json" node_modules/next/dist/server` finds nothing; every
  mention is under `next/dist/build`. Run it again yourself before you rely on it.
- **Tools.**
  - `npm run check:deploy-package` reads the index of Amplify's stored package (read-only, a few MB):
    `-- --job=<N>` names a job, `-- --job=<N> --compare=<M>` reports what differs between two jobs' server folders.
  - `.probe/deploy-size/ds-v6.mjs <base url> <save dir> [compare dir]` runs the eight staging checks (share images,
    rules PDF with a logo, the image guard, the Excel template, a calendar feed, the signed-out redirect). A set taken
    on job 509 is in `.probe/deploy-size/v6-staging-after-s6`.
  - `npm run smoke:signed-in -- --base=https://dev.fieldlogichq.ca` is the signed-in crawl (from Git Bash,
    `export MSYS_NO_PATHCONV=1`).
- **A staging build takes about nine minutes.** Job status, without printing commit messages (they break the Windows
  console encoding):
  `aws amplify list-jobs --app-id d3ld0l2bgmmlga --branch-name dev --region us-east-2 --max-results 3 --query 'jobSummaries[].{id:jobId,status:status,commit:commitId}' --output text`
- **If `git status` shows `DEPLOY_SIZE_PLAN.md`, `DEPLOY_SIZE_PM_BRIEF.md`, this file or the `deploy-size` block of
  the board as changed and uncommitted,** those are this prompt's own records (A11 ruled yes). Read the diff, and
  commit them with your first commit.

## Before you change anything

1. **Not during a release or a sweep.** If a release freeze is on (AGENCY_RULES, "Release freeze"), or a layout sweep
   is running on staging, stop and tell the owner. `amplify.yml` is shared with `master`: an unproven line must never
   be on `dev` when a release is cut.
2. **A clean base to compare with.** The newest dev job must be SUCCEED and its commit must be `origin/dev`'s tip.
   `git log origin/dev..dev` must be empty; if another session's commit is waiting there, say what would ride along
   and ask the owner before pushing it.
3. **Read the base package** with `npm run check:deploy-package` and write down its server-folder bytes, its list
   count and its `node_modules` figure. That job is `<base>` below.
4. **Take the "before" set** of the eight staging checks on the base build, into a new folder under
   `.probe/deploy-size/`.
5. **Prove the reading survives.** With `--fail-under`, a reading that cannot be taken fails the dev build. Add a case
   to `tests/unit/check-deploy-size.test.ts`: a tree with a standalone folder and no `*.nft.json` anywhere still gives
   a reading, and the "of which trace lists" figure is 0. Run the two size test files.

## The change — one commit of its own

In `amplify.yml`, replace the "TRIED AND REMOVED" comment block (after `rm -rf .next/types`, before the size reading)
with a comment and this one command:

```
- for d in .next/server/app .next/standalone/.next/server/app; do if [ -d "$d" ]; then find "$d" -name '*.nft.json' -type f -delete; fi; done
```

- **Both copies in one line, always.** The package shrinks only if the originals go; the size reading stays true only
  if standalone's copies go with them.
- **Only under `server/app`.** The four lists that describe the server itself stay: they are the ones a packaging
  step would most plausibly read, and they are 0.4 MB.
- **Guarded per folder,** so the line cannot fail a build that lacks one of them.
- **The comment says:** what the lists are and why the server does not need them; what job 508 taught (keep that
  lesson: the two copies must always match); that the proof on any build is
  `npm run check:deploy-package -- --job=<N> --compare=<N-1>`; and where the test result is recorded (plan Stage 6).
- Confirm the file still parses (`js-yaml` is installed) and that the build commands differ from `origin/dev`'s by
  this one line.
- **The commit message says what behaviour changes,** and that it is a staging test with a same-hour exit. No
  `Co-Authored-By` footer. Push, then stay with the build until it ends.

## Read the result

Run `npm run check:deploy-package -- --job=<test> --compare=<base>` as soon as the job ends, and read the build log's
`Deployed size:` line (the BUILD step's `logUrl` from `aws amplify get-job`).

| What you see | What it means | What you do |
|---|---|---|
| Job SUCCEED; about 1,321 lists gone (about 49.8 MB) and 4 still there; `node_modules` identical, file for file; "Change by piece" moves only the trace lists; the log's first line equals the package within a few bytes | **It worked** | The ladder below |
| The BUILD step fails at the new line or at the size reading | Our line or our check, not Amplify | Read the log. Fix once if the cause is plain; otherwise remove the line |
| The job fails after the build commands finish (packaging or deploy) | Amplify's packaging needs the originals | Remove the line. Staging kept serving the build before it |
| Job SUCCEED but `node_modules` lost files, or the folder shrank by more than the lists | Amplify used the lists to choose what to ship. **Staging is serving a short build** | Remove the line at once and confirm the next job's package matches `<base>` |
| Job SUCCEED and the lists are all still in the package | Amplify takes them from somewhere else again | Remove the line |
| The log's first line and the package disagree by more than a few KB | The two copies are out of step | Treat as a failure: remove the line |

- **Chunk files renamed between two builds are normal,** not a finding: job 508 against 507, the same code, showed
  48 files gone and 48 new at 0.7 MB each way, net zero. Judge "Other files" by the net figure and by "Change by
  piece".
- **If another session's push landed between `<base>` and the test job,** the comparison includes its change. Say so,
  and judge by the three lines that do not depend on it: lists gone, `node_modules` identical, reading equals package.

## If it worked: the ladder (plan §5, the staging steps)

No local production build is needed: the line runs only on Amplify's build machine.

1. **The eight staging checks** against `https://dev.fieldlogichq.ca`, compared with your "before" set: 8 of 8, share
   images byte-identical.
2. **The signed-in crawl** on staging: 0 render failures.
3. **Compute logs for the hour after the deploy,** as counts only (log group and stream prefix in `RELEASE_CONFIG.md`):
   0 `Cannot find module`, 0 `Could not find the module`, 0 `sharp`, 0 `heic`, 0 `ERROR`.
4. **Ask the owner for the iPhone photo walk (§609) on staging.** It is the only proof the photo reader loads in a
   deployed build. It is the owner's step; say plainly that it is owed and what it proves.
5. **The whole-product layout sweep is not yours to run.** It is a release step on staging; say that the next release
   carries it.
6. **A failure on any of 1 to 3 that the base build did not have** means the line comes out, the same as a failed
   package comparison.

## If it did not work: out within the hour

- Remove the command; leave a comment that records what this test showed, beside the job 508 lesson. Its own commit,
  message says what behaviour changes. Push.
- Confirm the next job is SUCCEED, its package matches `<base>` (lists back, `node_modules` identical) and its
  `Deployed size:` line equals its package.
- Record C8 as rejected for good in plan §4, with the evidence.

## Record it, in the same commit as the work

- **Plan:** the header; Stage 6 (tick or close the open box, with the job numbers and byte figures); §4 row C8; §7
  A11 (the result); §11 (the open question about the originals); §12.2 (recompute the dates from the measured room
  and the growth rate with the lists out) and §12.3 row R2.
- **Stage 7 follows from the result** (A9, already ruled): if it worked, a staging trial of the long-term home starts
  by 1 April 2027 or when real room falls under 40 MB; if it failed, in the first week of January 2027. Say which to
  the owner. Do not start that trial here: it is its own project with its own plan and PM brief.
- **PM brief:** a short dated section in plain words.
- **Board line `deploy-size`** in `docs/agents/strategy/OWNER_BRIEF_PROJECTS.json`: replace the text (next up to 200
  characters, the other two notes up to 400), and clear or replace the owner's step. The file is hand-formatted:
  change your lines only, never re-stringify it. Other sessions keep uncommitted work in it, so commit only your block.
- **`scripts/check-deploy-size.mjs` header:** the "EQUAL IN SIZE, NOT A COPY" note stays true; add what this test
  showed.

## Rules

- **Branch `dev` only.** Stage explicit paths; other sessions keep uncommitted work in this folder. Run
  `git show --stat HEAD` after each commit. Commit message files go in your session's scratch folder, not the shared
  temp folder.
- **Each `amplify.yml` change is its own commit.** Its records may ride in it; nothing else may.
- **Read-only AWS calls only.** Nothing about this project is sent to an outside site.
- **Never save a stored package to disk.** It holds the staging environment file. The reader takes only its index.
- **The production database is not needed.**
- **Before each push:** the two size test files, lint on what you changed, `npm run check:spelling`. The full type
  check is only needed if you change more than a comment and a test.
- **Replies to the owner are in product-owner voice:** what happened, what it means for the room and the dates, what
  is owed. File names, commands and byte counts belong in the plan and the commits.
- **At hand-off:** the room now and the date the 10 MB reserve is reached; whether the line stayed or came out and
  why; what was not run; the iPhone walk if it is owed; Stage 7's date.
