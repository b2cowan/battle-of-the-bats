# Move to a container on AWS — Implementation Plan

> **Status:** Ready to start, not scheduled (owner 2026-12-22). It starts the day a trigger in §2 fires; until then
> nothing is built and nothing is spent. **The decision of which home is ruled** (A18, 2026-12-21: a container on AWS,
> not the newer Amplify). The money, the trial's AWS resources and the way back (A19, A20, A23) were ruled yes on
> 2026-12-21 and **deferred** on 2026-12-22, to be re-confirmed in one line when the move starts.
> **Created:** 2026-12-22 · **Branch:** dev · **Board:** "Move to a container on AWS" (`hosting-container`)
> **PM brief:** [HOSTING_CONTAINER_MOVE_PM_BRIEF.md](HOSTING_CONTAINER_MOVE_PM_BRIEF.md)
> **Came from:** [DEPLOY_SIZE_STAGE7_NEWER_AMPLIFY_INVESTIGATION.md](DEPLOY_SIZE_STAGE7_NEWER_AMPLIFY_INVESTIGATION.md)
> (the evidence, with proven / documented / not known marks) and [DEPLOY_SIZE_PLAN.md](DEPLOY_SIZE_PLAN.md) §7
> (A18–A26). Until a trigger fires, the room on today's host is managed by DEPLOY_SIZE_PLAN.md Stages 9–11.

## 1. Goal

Run the app as a long-lived server on AWS (ECS Express Mode on Fargate, CloudFront in front), in the same account and
region as today. The size of the app stops mattering, long jobs always finish, and work after a response is kept. The
10-second wait while a new server starts goes away, and club web addresses are no longer capped at 40. A customer
notices only a few minutes of downtime per address on the evening production moves.

**Why not now (owner, 2026-12-22):** the product is close to feature complete, so the size growth should slow sharply,
and before paying customers the container's gains are worth less than its cost of about US$70–100 a month more. The
room on today's host is stretched instead (DEPLOY_SIZE_PLAN.md Stages 9–11), and this move waits for a trigger.

## 2. Triggers: start this move when any one fires

Ruled 2026-12-22 (A25, owner: "use yours"). Each is watchable.

| # | Trigger | Watched by | Why this line |
|---|---|---|---|
| T-room-1 | Room on today's host **under 35 MB** while growth over the last 30 days is **above 10 MB a month** | DEPLOY_SIZE_PLAN.md Stage 11, weekly | 35 MB is the 10 MB reserve plus about four weeks of the move at today's pace (~0.86 MB a day) |
| T-room-2 | Room **under 20 MB** at any growth | Stage 11 | The last safe point for a four-week move with margin |
| T-money | Monthly revenue **at or above US$300** (about three times the move's extra cost) | The owner's Stripe figures | The container pays for itself in comfort, not just in room |
| T-club | The **first paying club** asks for its own web address | The own-address screen (a club connecting) | Moving before any club address is live means no club ever changes a record |
| T-after | A planned feature **needs work to keep running after a page answers** | /plan, when a plan is written | Today that work is lost; the 39 sends are made to wait instead |
| T-platform | An Amplify build fails because of the platform itself, and one session cannot fix it; or AWS announces a retirement date for today's Amplify | Release sessions | Today's host documents Next.js only up to 15; we run 16.4 |
| T-domains | Club web addresses reach **30** of the 40 granted | The platform admin's club list | Either request more or move: the move removes the cap |

When one fires, the session that notices it says so to the owner, names the trigger, and asks for the one-line
re-confirmation of A19, A20 and A23. Stage 1 starts the day that is given.

## 3. The shape

- **Servers:** ECS Express Mode on Fargate (documented: GA, no extra charge, provisions the service, load balancer,
  HTTPS and scaling).
  - Production: **two copies**, 1 vCPU and 2 GB, on ARM, with x86 as the fallback if sharp or the HEIC reader fails.
  - Staging: **one copy**, half the size.
  - Production and staging share one load balancer.
- **Front door:** a CloudFront multi-tenant distribution (SaaS Manager) in front of the load balancer.
  - It serves only names attached to it, which keeps today's "unknown host is refused" assumption.
  - It sends `CloudFront-Viewer-Address`, which keeps today's client-address assumption.
  - The load balancer accepts only CloudFront.
- **Settings:** the 31 values in AWS's settings store and the task's settings. There is no size limit.
  - **Every signing secret is copied byte for byte.**
  - **`UNSUBSCRIBE_SECRET` stays absent**, as today's copy list leaves it (`amplify.yml` lines 98–103). Setting it
    breaks every unsubscribe link already sent.
  - The bookkeeping role on `dev` becomes a task role.
- **Images and builds:** an image registry in our account. The build pipeline is chosen in Stage 2: AWS CodeBuild or
  GitHub Actions. Neither adds a supplier: GitHub already holds the code.
  - It needs a machine that fits the 7 GB build heap. GitHub's standard runner memory is not documented, and CodeBuild's
    larger machine price was not shown on 2026-12-21.
- **DNS:** our three domains are in Route 53 in our own account (proven 2026-12-21), so there is no registrar step.
- **Region:** us-east-2, as today. The `/legal` check was not needed (same region and supplier; requests already pass
  through CloudFront today). Re-check only if the pipeline choice sends code or data somewhere new.

## 4. Costs (US$ a month before tax; 13% tax on top, as today)

Today's actuals are proven from Cost Explorer. The container figures come from AWS's public price list for us-east-2,
read 2026-12-21; the arithmetic is in the investigation §4.

**Today on Amplify (November 2026, US$26.64):** almost all variable.

| Line | Kind | Unit | November |
|---|---|---|---:|
| Server time | Traffic | $0.20 per GB-hour | 15.25 |
| Server requests (883,549) | Traffic | $0.30 per million | 0.27 |
| Data out | Traffic | $0.15 per GB | 0.53 |
| Builds | Deployments | $0.025 a minute, about $0.20 a build | 8.65 |
| DNS, one secret | Fixed | | 1.94 |

About **$17.60 per million server requests** and **$0.20 per build**. Staging costs almost nothing when idle.

**The container (recommended shape):** mostly fixed.

| Line | Kind | A month |
|---|---|---:|
| 2 production copies | Fixed | 57.67 |
| 1 staging copy | Fixed | 14.42 |
| Load balancer and its two addresses | Fixed | 23.73 |
| Public addresses for the three copies | Fixed | 10.95 |
| DNS, settings, image storage | Fixed | ~3 |
| **Fixed subtotal** | | **~110** |
| Load-balancer usage | Traffic | 1–6 |
| CloudFront (first 10M requests and 1 TB free) | Traffic | 0 |
| Logs | Traffic | 1–5 |
| Builds | Deployments | 4–15 (price not known) |
| **Total at today's volume** | | **~116–136** |

**What moves each bill:**
- **Traffic ×5:** Amplify about $91–97; the container about $130–190 (two copies may still carry it, which is not
  known until real load is watched).
- **Twice the builds:** +$9–15 on Amplify, +$4–15 on the container.
- **Club web addresses:** the first 10 are free; the 11th starts a flat $20; past 200, about $0.10 each. 500 clubs is
  about $30–50 (the page is ambiguous).
- **The trial month,** with both homes running: +$40–60, once.
- **Where the bills cross:** about 7× November's traffic, if two copies still carry it.

**Levers if the bill matters:**

| Lever | Saves |
|---|---|
| One production copy | ~$32 (a failed copy means a minute or two down while ECS replaces it) |
| Staging off overnight | ~$7–9 (dev's scheduled jobs and Stripe test events pause) |
| A one-year Compute Savings Plan after three months of bills | about 20% of the server line, approximate |

Floor with the first two: about **$80**. Recommended: keep two production copies.

**Budget alarm:** US$200 a month, created in Stage 1.

## 5. What must carry over (the rebuild list)

From the investigation §5 and the code census of 2026-12-21. Each item is proven in a stage below.

- **The build:** Next's standalone output turned on in our config (Amplify produced it for us); `next build --webpack`
  (or the newer engine, if DEPLOY_SIZE_PLAN.md Stage 9 adopts it); sharp and the HEIC reader inside the image; Node
  24. Carried into the pipeline:
  - the guard scripts (`check-public-tokens`, `check-date-correctness`);
  - the production-only schema gate;
  - `pnpm prune --prod`.

  The size check and its `rm` lines retire.
- **Club web addresses:** `lib/amplify-domains.ts`, the status tick (`club-domains-tick`), preview removal and club
  deletion move from Amplify's domain API to CloudFront tenants with HTTP-validated certificates.
  - Record 2 already points at our own `sites.fieldlogichq.ca` (`lib/club-domain-deps.ts`), which we repoint.
  - The club help guide's two records stay.
  - `CLUB_DOMAINS_AMPLIFY_APP_ID` and `_BRANCH` (filled from Amplify's own build variables) are replaced.
- **The two security assumptions:**
  - `lib/request-host.ts` trusts Host because the edge refuses unknown names. That is kept by a tenant-only
    distribution, with the load balancer locked to CloudFront.
  - `lib/trusted-client-ip.ts` prefers `CloudFront-Viewer-Address`. That is kept through the origin request policy.
  - `proxy.ts` and `lib/own-hosts.ts` list `*.amplifyapp.com` as ours, and need the new staging host instead.
- **Long requests:** 28 routes at 120 or 300 s.
  - The load balancer's idle time goes from 60 s to about 330 s.
  - CloudFront's origin limit is set to its 120 s ceiling; past that is a quota request from the owner's account, and
    the maximum is not documented.
  - A container keeps running after the caller hangs up, so the 16 scheduled jobs (pg_net waits 27 s) and the
    300 s admin jobs finish.
- **Release tooling:**
  - The release gate's staging step: `release-gate.mjs`.
  - The live check: `check-live-site.mjs`.
  - The health check's deploys: `stack-health.mjs`.
  - The in-app Status page: `lib/platform-status.ts`.
  - The restore point: `release-restore-point.mjs`.
  - The sweep's read of the staging pay-link secret: `uat-fixture-context.mjs`.
  - The smoke test's staging host: `smoke-signed-in.mjs`.
  - `check:deploy-package` and the size check, which retire.
  - The log searches, console links, rollback and promote steps in `release.md` and `RELEASE_CONFIG.md`.
  - The allow-rules in `.claude/settings.json` (shared automation: the owner's yes in that session).
- **Unaffected:** the database, storage and email; the scheduled jobs (they call our own names); sign-in cookies (same
  domains); the layout sweep (it takes a URL).

## 6. Stages

Effort 10–12 sessions in all, about four weeks. **Customers see nothing until Stage 4.**

### Stage 1 — Prove it on a trial address (2–3 sessions)

- [ ] Re-confirm A19, A20 and A23 with the owner (one line), and name the trigger that fired.
- [ ] A budget alarm at US$200, and a list of every resource created, for clean-up.
- [ ] The image, built from the current `dev` commit, running on ECS Express Mode at `trial.fieldlogichq.ca` (Route 53),
      against the dev database, beside today's staging.
- [ ] **Proof 1, photos:**
  - JPEG, PNG and an iPhone HEIC upload on ARM; the saved files compared with today's.
  - The public app-icon route returns `200 image/png` (it loads and runs sharp).
  - x86 if ARM fails.
- [ ] **Proof 4, the settings:** all 31 names present, `UNSUBSCRIBE_SECRET` absent; a pay link, a calendar link and an
      unsubscribe link signed by today's staging still open.
- [ ] **Proof 2, long work:**
  - A send to a 1,000-family test list completes.
  - A 300 s scheduled job run by hand completes; every message is counted in the mail log.
  - Load-balancer idle time is set.
- [ ] **Work after a response:** the 12-12 case. A score save sends the follower alert and the staff bell.
- [ ] **Proof 3, a club address:**
  - The CloudFront tenant set-up, with a test domain we own connected, padlocked, served and stopped.
  - Whether a club already connected would need a new record is answered here.
- [ ] Forged Host refused; forged `X-Forwarded-For` does not dodge a rate limit; two signed-in accounts never see each
      other's pages through the cache; the bookkeeping package and a full-size photo download.
- [ ] **Owner walk** on the trial address, about 15 steps, from phone and laptop.
- **Done when:** all four proofs pass and the walk passes. **Stop rule:** a proof that one more session cannot fix goes
  back to the owner with the options.

### Stage 2 — Make it releasable (2–3 sessions)

- [ ] The pipeline: a push to `dev` builds and deploys the trial address. Choose CodeBuild or GitHub Actions on the
      build machine that fits the heap, and record the real build price in §4.
- [ ] Rollback rehearsed and timed: redeploy the previous revision.
- [ ] The release tooling in §5 reads the new home. **The `.claude/settings.json` allow-rules need the owner's yes in
      that session, in their own commit.**
- [ ] `release.md` and `RELEASE_CONFIG.md` gain the new log searches, console links, rollback and promote steps. The
      Amplify ones stay until Stage 5.
- **Done when:** a `dev` push reaches the trial address and the release gate reads it.

### Stage 3 — Staging moves (1–2 sessions)

- [ ] **The owner's yes** for staging's own address (A20 covered the trial only).
- [ ] `dev.fieldlogichq.ca` moves to the container: detached from the Amplify app, attached to the front door.
      Rehearses the production move and times the gap.
- [ ] The full staging ladder and the layout sweep on it. Stripe test events and the dev scheduled jobs checked
      (they follow the name).
- [ ] Amplify's `dev` auto-build turned off. Dev builds cost money and no longer prove anything.
- [ ] A 3–5 day soak of everyday dev work.
- **Rule from here to Stage 4: no production release.** Staging and production would run on different homes, so
  staging no longer proves a release. Keep the window to a week or less.

### Stage 4 — Production moves (1 session)

- [ ] **The owner's go.** The release freeze is announced.
- [ ] Production gets the code it already runs. **No new feature rides along**, so anything that misbehaves is the move.
- [ ] A quiet evening. Certificates are validated beforehand. The four names (`fieldlogichq.ca`, `www.`,
      `fieldlogichq.com`, `www.`) are moved one at a time, each checked straight after. The documented gap for a
      comparable move is 1.5–3 minutes per name, sometimes more than 15.
- [ ] After: sign-in, a page tour, one photo upload, the scheduled jobs' next tick, a Stripe webhook, and the Status
      page.
- [ ] Today's Amplify app stays idle with its last production build, as the way back (A23). Going back means
      re-attaching the names to it: a few minutes each, plus its certificate re-issue (time not known; rehearsed in
      Stage 3).
- [ ] The release-history record (the Owner QA Ledger and the release-history memory note) records the move, with
      its date.

### Stage 5 — Tidy up (1 session, 30 days after Stage 4)

- [ ] The old Amplify app is deleted (it was kept 30 days as the way back, A23). Its CloudWatch group is kept to its
      90-day retention.
- [ ] The size check, `check:deploy-package` and the `rm` lines retire. DEPLOY_SIZE_PLAN.md closes on the owner's word.
- [ ] The Amplify steps leave `release.md` and `RELEASE_CONFIG.md`.
- [ ] **A separate owner decision:** whether to let the 39 sends run after the response again. Today every send makes
      the page wait. That means proving work after a response on the container, then retiring the guard test
      (`request-path-sends-awaited-guard.test.ts`) in its own change.

## 7. Risks and what is not known

| Item | Mark | Where it is answered |
|---|---|---|
| sharp and the HEIC reader on ARM | not known | Stage 1, proof 1 (x86 fallback, +~$18 a month) |
| The moving-day gap per name | documented for a comparable move; ours not known | Stage 3 rehearsal |
| A connected club's padlock record | not known (0 live today) | Stage 1, proof 3 |
| The build machine and its price | not known | Stage 2 |
| CloudFront's origin limit above 120 s | maximum not documented | Only if a person must wait past 120 s; the work finishes regardless |
| Memory per copy (2 GB) | not known | Stage 1 heavy pages and exports, memory watched |
| A deploy cutting off a request in progress | ECS drains the old copy first (documented behaviour) | Stage 2, a deploy during a long send |
| Cache serving one person's page to another | depends on the cache policy | Stage 1, two accounts |

## 8. Owner asks

- **When a trigger fires:** re-confirm A19 (the money), A20 (the trial's AWS resources, staging only) and A23 (keep
  the old app 30 days), in one line.
- **Stage 2:** the allow-rules change in `.claude/settings.json` (shared automation).
- **Stage 3:** staging's own address moves.
- **Stage 4:** the production go.
- **Stage 5:** whether the 39 sends may run after the response again.

## 9. Decisions

- 2026-12-21: A18–A23 ruled yes (DEPLOY_SIZE_PLAN.md §7).
- 2026-12-22: the move waits for a trigger (§2). The triggers are ruled as recommended ("use yours"). A19, A20 and A23
  are deferred to the start, A21 stands, and A22 became DEPLOY_SIZE_PLAN.md Stage 10.
