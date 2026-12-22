# Deploy size, Stage 7 groundwork: where the app should live on AWS, now and later

> **Investigation 2026-12-21, read-only.** No product code, build file, setting or AWS resource was changed. AWS was
> read with `get-*`, `list-*` and Cost Explorer only. Prompt:
> [DEPLOY_SIZE_STAGE7_NEWER_AMPLIFY_INVESTIGATION_PROMPT.md](DEPLOY_SIZE_STAGE7_NEWER_AMPLIFY_INVESTIGATION_PROMPT.md).
> Plan: [DEPLOY_SIZE_PLAN.md](DEPLOY_SIZE_PLAN.md) Stage 7, §12. Asks A18–A23 are in the plan's §7: **all six ruled
> yes by the owner on 2026-12-21.**
> Owner page: [Where the app should live](https://claude.ai/artifact/EKEd8DSER8cVUuhFEemeew)
> (artifact `6bd295f7-a0c0-4571-beb9-6f5e18a48f9c`).

> **⚖ Owner direction 2026-12-22, after this document:** the app **stays on today's Amplify until a trigger fires**.
> The January trial below does not start. The container remains the long-term home (A18); its move is planned and
> ready in [HOSTING_CONTAINER_MOVE_PLAN.md](HOSTING_CONTAINER_MOVE_PLAN.md), with the triggers in its §2 (A25). The
> room is stretched by DEPLOY_SIZE_PLAN.md Stages 9–11 (Next's newer build engine measured, R4, a weekly watch). This
> document's "Now" recommendation is superseded; its evidence and its "Later" triggers stand.

## The answer, in ten lines

1. **⚠ The plan has the order wrong. January's trial should be a container on AWS, not the newer Amplify.** A9 and
   §12.6 ruled "the newer Amplify first, a container second". The evidence reverses that.
2. The newer Amplify is real: **"AWS Amplify" (Gen 3)**, launched **30 November 2026** (three weeks ago), and it runs in
   us-east-2. Its 512 MB package limit is documented. So are five things that do not fit this app (documented,
   quoted below):
   - a **60-second request limit, not adjustable**, against 28 routes that declare 120 or 300 seconds;
   - a **4 KB settings limit, not adjustable**, against our 4.7 KB;
   - **it refuses to build an app that uses the Large build machine**, which ours does;
   - **it stops serving the site** if traffic goes over the plan's allowance (we served 884k server requests in
     November against a 1M allowance that also counts every image and script);
   - and in about 13 months it hits a new size wall.
3. Moving to it would take **about 12–17 sessions**, most of them rebuilding long-running work in pieces of under 60
   seconds. That is more work than the container, and it buys less.
4. **A container (ECS Express Mode on Fargate, with CloudFront in front) has no size limit and no request limit.** It
   keeps running work after a response, has no 10-second wait while a new server starts, and lifts the domain quota
   (one million club addresses per account). It costs **about US$95–145 a month before tax**, against **US$27–55**
   today. It takes **about 10–12 sessions**.
5. **No club has its own web address live today** (5 addresses, all ours), and the code already points clubs at
   `sites.fieldlogichq.ca`. The domain part of any move is the cheapest it will ever be.
6. **Now:** trial the container from the first week of January. Move staging, then production, before
   **1 February 2027**. If production has not moved by then, take the ~10 MB framework-file cut (R4) as insurance.
7. **Later:** the container scales by adding copies, up to about 10× today's traffic, with no second move. The
   triggers to watch are listed in "Later", below.
8. AWS answered the 500-domain request (filed 2026-10-23) on 2026-11-10 by **granting 40**. That is new to the
   record.
9. Today's Amplify documents Next.js support only up to version 15. We run 16.4, which works on every build but is
   **outside AWS's documented support**. That is a quiet reason not to stay for long.
10. **The `/legal` check was not needed:** same region, same supplier (AWS), and requests already pass through
    CloudFront today.

Marks used throughout: **proven** (we ran it or read it from our own account), **documented** (AWS says so, with a
link), **not known**.

---

## 1. What the newer Amplify is and how it builds

**Identity, documented.**
- Name: "AWS Amplify", titled "(Amplify Gen 3)" in AWS's docs. The old product is now "Amplify Hosting". It has its own
  CLI (`aws amplifygen3`), config file (`amplify.jsonc`), quotas and plans.
- It is not Gen 2 and not CloudFront's flat-rate plans.
- Announcement: "Reintroducing AWS Amplify for web apps", posted **Nov 30, 2026**, "available today in the following 9
  AWS Regions", US East (Ohio) among them
  ([what's new](https://aws.amazon.com/about-aws/whats-new/2026/11/reintroducing-aws-amplify-for-web-apps/)).
- AWS never writes "GA" or "preview". The price page sells paid plans, so it is generally available in practice
  (**inferred**).
- Next.js: "Next.js 15.5.15 and later (16.2 and later is recommended)"
  ([comparison](https://docs.aws.amazon.com/amplify/latest/userguide/amplify-gen3-vs-amplify-hosting.html)), so 16.4 is
  covered. **Documented.**
- pnpm: picked from the lock file ([migrate](https://docs.aws.amazon.com/amplify/latest/userguide/migrate-app.html)).
  **Documented.**
- **Webpack production build and sharp: not known.** Neither is mentioned.

| Question | Answer | Mark |
|---|---|---|
| Does `amplify.yml` carry over? | No. It becomes `amplify.jsonc` (`deploy.install`, `deploy.build`, `deploy.output_directory`); caching is automatic. Our install, guard, schema-gate and build lines are rewritten. | documented |
| Our build machine | "A Large (16 GiB) or XLarge (72 GiB) build instance: **Amplify can't build the app.** Keep it on Amplify Hosting, or build in your own CI and deploy the output with `aws amplifygen3 deploy --prebuilt`." **Ours is `LARGE_16GB`** (read from our app). | documented + proven |
| Settings | Per environment, set with `amplifygen3 var set` / `var upload`; secrets stored as SecureString parameters and read through `process.env`. Total limit 4 KB (§2). Whether secret values count towards the 4 KB is not stated. | documented / not known |
| How it packages a Next.js server | Its own adapter, `npx @aws-amplifygen3/adapter-nextjs`, output in `.amplify`. One build error names "the OpenNext build path", so it is probably OpenNext underneath. "Your app's server-rendered pages, API routes, and server actions run in **one compute function**. Amplify doesn't split routes." | documented (adapter, one function) / not known (internals) |
| Its own size check | "If a bundle or file is larger than the limit, the build fails." | documented |
| A staging deploy off `dev` | Yes: environments track branch patterns; the migration guide's own example creates `staging` on `develop`. Custom environments: 3 on Pro, 8 on Pro Plus. | documented |
| Rollback | "An instant rollback moves an environment URL, with no rebuild, to the newest successful deployment"; keeps 50. Speed beyond "no rebuild" is not stated. | documented |
| Logs | CloudWatch in our account, `/aws/amplifygen3/<app>/<env>/runtime-logs.local`, never expiring by default. **Every log search in `release.md` and `RELEASE_CONFIG.md` (group `/aws/amplify/d3ld0l2bgmmlga`) breaks.** | documented |

## 2. Its limits against our numbers

From the [quotas page](https://docs.aws.amazon.com/amplify/latest/userguide/quotas-chapter.html), quoted row by row.

| Limit | Newer Amplify | Ours | Fits? | Mark |
|---|---|---|---|---|
| Server size | "Max package size per hosting compute function \| 512 MB \| No". Compressed or uncompressed is not stated | 172.2 MB (dev job 516), ~25.7 MB a month | Yes, about 13 months (see below) | documented / not known (how measured) |
| Request duration | "Max timeout per hosting compute function invocation \| **60 sec \| No**" | 43 routes declare one: 14 at 60 s, **17 at 120 s, 11 at 300 s**, 1 at 30 s (proven, `grep` of `app/`) | **No**: 28 routes | documented + proven |
| Settings | "Max total size of environment variables \| **4 KB \| No** \| Total size, written as JSON, of variable names and values" | 31 copied names, ~4.7 KB; production reads the app's 27 values (1,669 B), and the `dev` branch adds 21 of its own (4,255 B, one of them 3,108 B) | **No**, without code to read secrets at run time | documented + proven |
| Request size | "Max request size per SSR invocation \| 6 MB \| No" | Every upload passes through our server; photo cap 9.5 MB, documents 8–10 MB | **No** for the larger photos and documents | documented + proven |
| Response size | not stated | Bookkeeping package zip (streamed), receipts up to ~10 MB, full-size club photos, large exports | not known | not known |
| Memory | "2,048 MB \| No" per invocation; build machine memory not stated (it refuses 16 GB builds) | Build needs a 7 GB heap; runtime memory today not published | not known | documented / not known |
| Concurrency | "Max request tokens per second per app \| 1,000 \| No" (classic: 20,000) | ~0.3 requests a second on average | Yes | documented |
| Cold starts | not stated | ~10 s today when a new server starts | not known | not known |
| Custom domains | "Max custom domains per app \| 100 \| Yes"; no wildcards; each hostname its own certificate; "you can't use your own certificate" | 5 today, all ours; classic quota **40** (granted 2026-11-10 on the 500 request) | Yes for now; a quota request at ~100 clubs | documented + proven |

**How long 512 MB lasts.** (512 − 172.2) ÷ 25.7 MB a month ≈ **13 months**, so about **January 2028**. That holds if it
is measured like today's figure (uncompressed). The plan said "about a year": confirmed. If AWS measures it compressed
it lasts several times longer (**not known**). Either way the whole app is one function, so no route can ever be moved
out to make room.

**The 500-domain request, read-only** (`service-quotas`, the command at the top of
[CLUB_TIER_STAGE4E_HOSTING_SPIKE.md](CLUB_TIER_STAGE4E_HOSTING_SPIKE.md)):
- Status `CASE_CLOSED`, created 2026-10-23, closed 2026-11-10.
- **Applied value 40** (default 5). **Proven.**
- The plan's §7 (A10) still says "no answer on record"; this corrects it.

**The long routes, census** (proven, every `maxDuration` under `app/`):
- **16 are fired by the database scheduler** (pg_cron → `app_cron_http_tick`):
  - billing drift, club-domain status, dues reminders, the insights digest, people reminders and retention, free-time
    expiry, schedule-change notices (up to 2,000 a run), and Stripe fees, all at 300 s;
  - account closures, the invitation sweep, opening emails, preview removal and two-step resets, all at 120 s;
  - two file sweeps, at 60 s.

  pg_net gives up after 27 s and never waits for the answer, so these rely on the server carrying on after the caller
  hangs up. All 16 could be background jobs.
- **12 are bulk sends a person starts**, all at 120 s: club emails, family and people emails, house-league season
  emails, the practice note, finishing a season, schedule publish, changes, rainouts and place closures. They send in
  batches of 100 families. The person waits, but the work is a batch, so all could move.
- **2 platform-admin jobs at 300 s:** bulk plan operations and deleting a club's storage. Both could move.
- **13 Stripe reads a person waits on, at 60 s or 30 s.** These stay in the request.

On the newer Amplify every one of the 28 has to become work cut into pieces of under 60 seconds, because the product
has nowhere else to run it.

## 3. Benefits, each one sized

| Benefit | Newer Amplify | Mark |
|---|---|---|
| Size room | 58.5 MB today → about 340 MB: ~13 months more at today's pace | documented |
| Work after a response (the 39 awaited sends; `after()`) | **Not mentioned anywhere** in its docs. The 39 sends stay awaited and the guard test stays | not known |
| The new-instance wait | Not stated | not known |
| Cost | **Higher than today**, not lower (§4): the US$20 plan is the wrong size for our traffic | documented |
| Instant rollback, gradual rollouts, response streaming, on-demand revalidation | Real, but we use none of them today and no plan asks for them | documented |

The honest size of the benefit is **about 13 months of room**. Nothing else on the list is documented.

## 4. Costs

**Today, proven (Cost Explorer, read-only, US$ unblended):**

| | November 2026 | 1–21 December 2026 |
|---|---:|---:|
| Amplify, server compute (274,558 / 325,966 GB-seconds) | 15.25 | 18.11 |
| Amplify, server requests (883,549 / 583,403) | 0.27 | 0.18 |
| Amplify, build minutes (Large 16 GB at US$0.025 a minute: 254 / 600 min; Standard 230 min in November) | 8.65 | 15.01 |
| Amplify, data out and storage | 0.54 | 0.54 |
| Route 53 · Secrets Manager · Cost Explorer | 1.94 | 1.83 |
| **Before tax** | **26.64** | **35.67** |
| Tax | 3.46 | 4.64 |
| **Total** | **30.10** | **40.31** (about US$59 for the month) |

December's builds have more than doubled: each push to `dev` costs about US$0.20 in build minutes.

**Newer Amplify, documented** ([pricing](https://docs.aws.amazon.com/amplify/latest/userguide/pricing.html)):
- Basic US$0, **Pro US$20**, Pro Plus US$45 a month. The allowances are shared across the account. Pro includes 100
  vCPU-hours and 1,000 GB-hours (builds and the server share them), **1 million CDN requests** and 1 TB of data.
- "Data transfer and CDN requests have **no overage rate**… when usage passes a limit, **Amplify stops serving your
  website**." On Pro that happens past "3 million CDN requests or 3 TB" in one cycle, "or usage stays above the
  allowance for 3 billing cycles in a row".
- We made 884k *server* requests in November. CDN requests add every script, style and image the browser fetches, so we
  would very likely sit above 1M every month, and the site would stop in month three.
- **The safe plan is Pro Plus, US$45.**
- We would also have to build outside Amplify (it refuses our build machine). GitHub's runner is US$0.006 a minute for
  2 cores, but its memory is not documented. AWS's CodeBuild price page did not show the larger machine. Our ~600 build
  minutes a month: **about US$5–15, not known**.
- Logs and Route 53 are billed apart.
- **Total about US$55–65 a month before tax**, against today's US$27–55.
- One-time: none charged.

**Container, ECS Express Mode on Fargate, us-east-2** (AWS public price list, read 2026-12-21; arithmetic ours):
- One server copy, 1 vCPU and 2 GB, always on: x86 (0.04048 + 2 × 0.004445) × 730 h = **US$36.04**; ARM US$28.84.
- Staging, 0.5 vCPU and 1 GB: x86 US$18.02; ARM US$14.42.
- Load balancer: US$0.0225 × 730 = 16.43, plus capacity units (about 2–6), plus two public addresses (7.30). About
  **US$28**.
- Public IPv4 for each copy: US$3.65. Image storage about US$1. Logs about 2–5 (today 315 MB stored).
- CloudFront in front: pay-as-you-go includes the first 10M requests and 1 TB a month, so **US$0** at our traffic.
- Multi-tenant club addresses (SaaS Manager): "First 10 Distribution Tenants: Free; 11-200: $20 subscription fee; Over
  200: $0.10/Distribution Tenant". **US$0 today.**
- Builds about US$5–15 (not known, as above). Route 53 US$1.50, as today.

| Container shape | Before tax, a month |
|---|---:|
| 1 production copy + staging, ARM | **about US$95** |
| 2 production copies + staging, ARM (recommended) | **about US$127** |
| 2 production copies + staging, x86 | **about US$145** |
| At 5× traffic: 4 production copies + staging, ARM / x86 | about US$190 / US$220 |

ARM needs sharp and the HEIC reader proven on arm64 (**not known**; sharp ships an arm64 build, and the HEIC reader is
WebAssembly). The plan's "US$85–100" left out the public-address and load-balancer-address charges. It is close only
with one production copy.

## 5. Level of effort, item by item

Sessions are working sessions of this kind. The Owner column covers the owner's own steps: DNS, console clicks, money.
**DNS for all three of our domains is in Route 53 in our own account** (proven: `list-hosted-zones`), so there is no
registrar step.

### The newer Amplify

| Item | Sessions | Owner steps | Provable on staging? |
|---|---:|---|---|
| Build: `amplify.jsonc`, the adapter, and either our own CI plus `--prebuilt` deploys (it refuses the Large machine) or proof that its standard machine survives our 7 GB heap | 1–2.5 | AWS console: create the app, connect GitHub | Yes |
| **The 60-second limit: 28 routes** rebuilt as work cut into pieces of under 60 seconds that hand on to each other (16 scheduled jobs, 12 bulk family sends, 2 admin jobs). It touches family email and money code | **4–6** | none | Yes |
| Settings over 4 KB: read the large secrets at run time (code), unless secret values prove not to count | 1–2 | none | Yes |
| Uploads over 6 MB: photos and documents go direct to storage (signed uploads) | 1–2 | none | Yes |
| Club addresses: `lib/amplify-domains.ts` and the status tick rewritten for the new domain API; quota 100, adjustable | 1–1.5 | none (0 clubs live) | Yes, with a test domain we own |
| Host and client-address assumptions re-proven (nothing documented) | 0.5–1 | none | Yes |
| Release tooling (the list under the container, below, against the new CLI and log groups) | 2 | none | Yes |
| Staging move, production cutover, way back | 1.5 | the go; DNS in our account | Rehearsed on staging |
| **Total** | **12–17** | | |

### A container on AWS (ECS Express Mode, CloudFront in front)

| Item | Sessions | Owner steps | Provable on staging? |
|---|---:|---|---|
| **The build:** a container image from Next's standalone output (turned on in our config, since Amplify did it for us), with sharp and the HEIC reader inside, on Node 24 | 1 | none | Yes |
| **Pipeline:** push to `dev` builds and deploys staging, `master` deploys production; rollback by redeploying the previous revision; the guard scripts and the production-only schema gate carried over | 1.5 | AWS console: connect GitHub once; the money yes | Yes |
| **Settings:** the 31 values into the secret store and the task's settings, with no 4 KB limit. **Every signing secret copied byte for byte. `UNSUBSCRIBE_SECRET` stays absent**, exactly as today's copy list leaves it (`amplify.yml` lines 98–103); setting it would break every unsubscribe link already sent. The bookkeeping role on `dev` becomes a task role | 0.5 | none | Yes: open a link signed today |
| **Front door:** a CloudFront multi-tenant distribution in front of the load balancer, with certificates for our own names | 1 | the money yes | Yes, on a trial name |
| **Club web addresses:** the connect, check and stop code moves from Amplify's domain API to CloudFront tenants (HTTP-validated certificates). Record 2 already points at our own `sites.fieldlogichq.ca`. **0 clubs are live, so no club changes anything**; the club help guide's two records stay | 1.5 | none | Yes, with a test domain we own |
| **The two security assumptions:** Host is refused for unknown names (a multi-tenant distribution serves only attached names, and the load balancer accepts only CloudFront); `CloudFront-Viewer-Address` kept through the origin request policy | 0.5 | none | Yes |
| **Long routes:** load-balancer idle time raised from its 60 s default to about 330 s; CloudFront's origin limit set to its 120 s ceiling. A container keeps running after the caller hangs up, so the 16 scheduled jobs and the 300 s admin jobs finish even when the browser times out | 0.5 | Only if 300 s through CloudFront is wanted: a quota request, sent from the owner's account (the maximum is not documented) | Yes |
| **Release tooling:** the release gate's staging step, the live check, the health check's deploys, the in-app Status page, the restore point, `check:deploy-package` and the size check (both retire), the sweep's read of the staging pay-link secret, the signed-in smoke test's host, the allow-rules in `.claude/settings.json`, and the log searches, console links and rollback in `release.md` and `RELEASE_CONFIG.md` | 2 | **The allow-rules are shared automation: the owner's yes in that session** | Yes |
| Staging moves (Stripe test events and the dev scheduled jobs follow the name `dev.fieldlogichq.ca`) | 1 | none | It is staging |
| Production cutover, with the old app kept idle 30 days as the way back | 1 | **the go**; DNS in our account | Rehearsed on staging |
| **Total** | **10–12** | | |

**Upkeep we would own afterwards** (container): the base image's Node and OS patches, a monthly rebuild; watching
memory and CPU; the pipeline. **About one to two hours a month.** No servers to patch, and a failed copy is replaced by
ECS on its own.

## 6. The move itself (container; the newer Amplify is the same shape)

- **Order.** A trial name first (`trial.fieldlogichq.ca`) beside today's staging, both on the dev database. Then
  staging's own name. Then production. Staging and production move separately.
- **Staging shares the dev database** (memory `reference_staging_shares_dev_db`). Its scheduled jobs and Stripe test
  events follow the name `dev.fieldlogichq.ca`, so they move only when that name does.
- **The customer-visible gap.** A web address can be attached to only one CloudFront front door at a time, and
  Amplify's belongs to AWS's account. So each name is detached from Amplify, then attached to ours.
  - AWS documents the same move into the newer Amplify as "1.5 to 3 minutes per hostname when you delete the old
    records first, and sometimes more than 15 minutes" (migrate-custom-domain, documented). Ours is expected to be
    similar: **a few minutes per name, up to about 15** (not known until rehearsed).
  - There are four production names (`.ca`, `www.ca`, `.com`, `www.com`). Done at a quiet evening hour, with
    certificates validated beforehand.
- **The way back.** Today's Amplify app stays, idle, for 30 days with its last production build. Going back means
  re-attaching the names to it: the same few-minute gap per name, plus Amplify re-issuing its certificate (**not known:
  minutes to an hour**). It is rehearsed on staging's name first.
- **A club with its own web address.** None is live. Any that connects before the move points at
  `sites.fieldlogichq.ca`, which we repoint. Whether its padlock record needs redoing depends on CloudFront's HTTP
  validation through our own name (documented as possible, **not proven**: trial proof 3).

## 7. What could break for a customer

| What breaks | Who notices | How the staging trial catches it first |
|---|---|---|
| **Photo upload** (sharp, the HEIC reader; on ARM, the arm64 builds) | A coach or club admin; the upload errors or the picture is wrong | **Proof 1:** upload JPEG, PNG and an iPhone HEIC on the trial name; compare the saved files with today's |
| **Work longer than 60 seconds** | A club admin sending a season email; families missing reminders | **Proof 2:** a send to a 1,000-family test list, dues reminders run by hand; every message counted in the mail log |
| **A club's own web address** | The club and its families | **Proof 3:** connect a test domain we own; the padlock, the pages, then stop it |
| **The settings and signing secrets** | Families opening old pay, calendar or unsubscribe links | **Proof 4:** all 31 names present, `UNSUBSCRIBE_SECRET` absent; links signed by today's staging still open |
| Forged Host or forged client address | Nobody until abused | Forged-Host request refused; forged `X-Forwarded-For` does not dodge a rate limit |
| Work after the response (the 12-12 score-save case) | Followers and staff, missing an alert | One score save on the trial name sends the follower alert and the staff bell |
| One person's page served to another by the cache | Anyone | Two signed-in accounts on the same pages; dynamic pages never cached |
| Downloads over 6 MB | The owner, families | Download the bookkeeping package and a full-size club photo |
| Memory per server copy | Everyone, as a crash | The heaviest pages and exports while memory is watched |
| A deploy cutting off a request in progress | Anyone mid-send at deploy time | A deploy during a long send; the old copy drains first |
| Scheduled jobs pointing at the wrong place | Families (reminders) | Next tick of each job read in the logs after staging's name moves |

## 8. Every way to run this on AWS, compared

### The comparison

Costs are before tax, staging and production together.

| Option | Size limit and how long it lasts | Request limit | A month today / at 5× | One-time | Upkeep a month | Work after a response | New-instance wait | Club addresses and the domain quota | Release tooling broken | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| **Stay on today's Amplify** + levers | 220 MiB; 10 MB reserve ~16 Feb 2027, limit ~28 Feb (proven). Levers ~30–35 MB more, ~6 weeks | 300 s works today | US$27–55 / ~US$90–110 | 0–4 sessions of levers | None | **Dropped** (proven) | ~10 s (proven) | Works; **40** granted (proven); Next 16 outside documented support | None | **Not a home: runs out in about 10 weeks** |
| **Newer Amplify** (Gen 3) | 512 MB, ~13 months (documented; how measured not known) | **60 s, fixed** (documented) | ~US$55–65 / ~US$60–100 | **12–17 sessions** | Low | Not known | Not known | 100 an app, adjustable; no wildcards (documented) | All of it | **No** |
| **Container: ECS Express Mode on Fargate** + CloudFront | **None** (proven in principle: a server, not a package) | Load balancer up to 330 s; CloudFront 120 s default (documented) | ~US$95–145 / ~US$190–220 | **10–12 sessions** | 1–2 hours | **Kept**: the server keeps running (documented behaviour of a long-lived Node server) | **None** with a copy always on | 1,000,000 tenants an account; 10 free, then US$20 (documented) | All of it | **Yes: trial in January** |
| Container: App Runner | None | 120 s | n/a | n/a | n/a | n/a | n/a | n/a | n/a | **Closed to new customers** (documented) |
| Container: Elastic Beanstalk (Docker) | None | Configurable | ~US$110–160 (EC2 + load balancer) | ~11–13 sessions | 2–4 hours: instances, platform updates | Kept | None | Load balancer certificates, 25 a balancer, adjustable | All of it | No: Fargate without the servers is the same price |
| Container: Lightsail | None | ~60 s (unofficial) | ~US$95 | ~10 sessions | 1–2 hours | Kept | None | **4 custom domains a service, not adjustable** (documented) | All of it | **No** |
| One plain server (EC2) + load balancer + CloudFront | None | Configurable | ~US$108–157 / ~US$160 | ~12 sessions | **4–8 hours**: OS patching, the process manager, a failed instance at 2 a.m. | Kept | None | As the container | All of it | No: cheapest on paper, dearest in owner time |
| Lambda + CloudFront (OpenNext zip) | **250 MB unzipped: ~3.5 months** (documented) | 900 s | ~US$10–40 | ~12 sessions | Medium: community tooling | Claimed by OpenNext; unproven | Yes | Needs CloudFront tenants | All of it | **No** |
| **Lambda Web Functions** (new, Oct 2026) | 512 MB unzipped, ~13 months (documented) | 900 s; CloudFront 120 s | ~US$25–45 / ~US$60–100 | ~12 sessions | Low | **Not documented** (1 s after SIGTERM) | Yes: scales to zero, no minimum | CloudFront tenants; **the function sees its own host, not the club's** (the `AllViewerExceptHostHeader` policy) | All of it | **Not now**: the same 512 MB wall, and it breaks host-based club sites |

### What decides each one

- **Stay.**
  - **Buys:** nothing changes, at the lowest bill.
  - **Costs:** a fixed date. The levers left are R4 (framework files, ~10 MB, one session), A14 (the flat package
    layout, ~14 MB more, risky), A16 (untangling the events and money code, 3–5 MB, 2–4 sessions on money and email
    code) and A17 (a measuring session). Together they are about six more weeks. Dropped work and the 10-second wait
    stay.
  - **A10 (ask AWS to raise the limit):** the new facts do not change it. AWS now steers new apps to the newer product,
    and 220 MB is not an adjustable quota. The domain case only shows AWS answers adjustable ones.
  - **Who pays:** the owner's sessions, on cuts that each buy days.
- **Newer Amplify.**
  - **Buys:** about 13 months of room, in the same console.
  - **Costs:** more sessions than the container. Most go on cutting 28 long jobs into pieces of under 60 seconds and on
    moving uploads, to fit a three-week-old product. Afterwards a second move comes in about a year, and the 60-second
    rule shapes every bulk feature built in between. The US$20 plan stops the site on our traffic; Pro Plus is US$45.
  - **Who pays:** sessions now and a second move later.
- **Container (ECS Express Mode).**
  - **Buys:**
    - the size problem ends for good;
    - long jobs finish;
    - work after a response is kept;
    - no new-instance wait;
    - the domain quota disappears;
    - the same AWS account and region.
  - **Costs:** about US$70–100 a month more and 10–12 sessions. We own the pipeline and a monthly image refresh.
  - **Who pays:** money, mostly. Owner time stays low, because ECS replaces a failed copy and patches nothing we run
    ourselves.
  - **Express Mode over hand-built ECS:** it builds the same Fargate service, load balancer and scaling, with fewer
    parts to wire, at no extra charge (documented).
- **Elastic Beanstalk, EC2.** The same container benefits with servers to patch. The saving (a few dollars, or none)
  is paid back in the owner's hours.
- **Lightsail.** It is ruled out by four custom domains a service.
- **Lambda, either form.** It is the cheapest bill, with a size wall at 3.5 or 13 months. Web Functions has two more
  problems: it cannot see the club's own host name without new trust code, and keeping work after a response is not
  documented. Worth a fresh look only if its package limit grows.

## Recommendations

### Now (the next three months)

- **Trial the container, alone, from the first week of January.** Do not spend trial time on the newer Amplify: it
  fails three of the four named proofs on paper (long work, settings, large photos) and refuses our build machine.
  - **Why, in two sentences:** the newer Amplify costs more sessions than the container, because 28 long jobs and the
    uploads have to be rebuilt to fit it. It then leaves us at a new wall in about a year, while the container ends
    the size problem, the dropped work and the 10-second wait for about US$70–100 a month more.
- **Move staging, then production, before 1 February 2027.** That leaves two weeks before the 10 MB reserve falls
  (about 16 February) and four before the limit (about 28 February).
- **Insurance:** if production has not moved by 1 February, take R4 (framework files the server does not need, about
  10 MB, one session with the full ladder). It buys about 12 days.
- **What would change this:**
  - AWS documents a longer request limit and a larger settings limit for the newer Amplify;
  - the owner declines the monthly cost;
  - or the trial finds the container cannot pass a proof (most likely sharp on ARM, in which case x86 at about US$18
    more).

### Later (as the product grows)

- **Today's scale and up to about 10× traffic:** the same container service, with more copies. Nothing about the home
  changes. The size of the app stops mattering, and the 39 awaited sends can be relaxed in a separate, deliberate
  change once work after a response is proven there.
- **Several times the clubs:** CloudFront tenants carry club addresses to a million per account. The first 10 are free,
  then US$20 a month to 200, then US$0.10 each.
- **The triggers, each one watchable:**

| Watch | Trigger | Then |
|---|---|---|
| Room on today's Amplify, until production moves | Under **25 MB** with no cutover date set | Take R4 that week |
| Monthly AWS bill | Past **US$200** two months running | Right-size: ARM, staging stopped overnight, a one-year Compute Savings Plan |
| A feature that needs work after a response | The first one planned | Already possible on the container; prove it there and retire the guard test in its own change |
| Club web addresses | The **11th** club address (SaaS Manager's US$20 starts); the **200th** (per-address pricing) | Nothing to request; check the bill line |
| Traffic | Production CPU above **60%** for a week, or **4.4M** server requests a month (5× November) | Raise the copy count or the task size |
| A long job | Any job running past **5 minutes** | Move it to an ECS scheduled task (same image), not a bigger request limit |
| AWS itself | Lambda Web Functions raises its package limit and passes the club's host through | Price it against the container once; move only if it saves over US$50 a month |

- **What we would regret if we chose only for today:**
  - the newer Amplify, followed by a second move in about a year;
  - 13 months of building bulk features around a 60-second limit;
  - or staying, and cutting days of room while the release pipeline stops in late February.
- **What would be over-building now:**
  - Kubernetes (EKS), more than one region, a separate worker fleet, or splitting the app;
  - a Savings Plan before three months of real bills;
  - moving the 28 long routes to background jobs before any is shown to need it. On the container they simply finish.

## Draft stage list for the trial project (staging only; the four proofs first)

The trial gets its own `_PLAN.md` and `_PM_BRIEF.md` once the owner rules A18–A20.

- **T0: rulings and guard rails.** A18–A20 ruled. An AWS budget alarm at US$200 a month (an AWS change inside the
  trial's yes). A list of every resource created, for clean-up.
- **T1: the image on a trial name** (`trial.fieldlogichq.ca`, dev database, beside today's staging).
  - **Proof 1:** photo upload with sharp and HEIC, ARM first and x86 as the fallback.
  - **Proof 4:** the settings and signing secrets, with `UNSUBSCRIBE_SECRET` absent.
- **T2: long work and work after a response.**
  - **Proof 2:** the 1,000-family send and a 300 s scheduled job finish.
  - The 12-12 score-save alert arrives.
  - Load-balancer idle time is set.
- **T3: the front door.** CloudFront multi-tenant distribution.
  - **Proof 3:** a test domain we own.
  - The forged-Host and forged-address checks; the cache check with two accounts.
- **T4: the pipeline.** Push to `dev` deploys the trial name. Rollback rehearsed and timed.
- **T5: release tooling.** Gate, live check, health, Status page, restore point, sweep secret, smoke host, the
  `release.md` and `RELEASE_CONFIG.md` log searches. The `.claude/settings.json` allow-rules need the owner's yes in
  that session.
- **T6: staging moves.** `dev.fieldlogichq.ca` goes to the container; the full staging ladder and layout sweep;
  scheduled jobs and Stripe test events checked.
- **T7: production.** The cutover rehearsed on staging's name, the owner's go, a quiet evening, the old app idle 30
  days. Not part of the trial's yes.

## Asks

Asks A18–A23 are written into the plan's §7, each with a recommendation. **The owner ruled all six yes on 2026-12-21.**
In short:
- **A18:** January's trial tests the container, alone, not the newer Amplify. This reverses A9's order.
- **A19:** the money: about US$70–100 a month more after production moves; about US$40–60 for the trial month.
- **A20:** a standing yes for the trial to create the AWS resources and the trial DNS name in our account, staging only,
  with clean-up.
- **A21:** no separate throwaway proof app (the trial is the proof).
- **A22:** the insurance: R4 on staging if production has not moved by 1 February.
- **A23:** keep today's Amplify app idle 30 days after cutover as the way back, then delete it.
