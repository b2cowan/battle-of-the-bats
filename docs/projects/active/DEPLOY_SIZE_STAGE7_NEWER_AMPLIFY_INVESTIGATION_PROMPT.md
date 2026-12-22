# Deploy size — Stage 7 groundwork: where the app should live on AWS, now and later

Paste everything below the line into a fresh session.

---

One investigation session ahead of `docs/projects/active/DEPLOY_SIZE_PLAN.md` Stage 7 (the hosting trial, ruled A9:
starts in the first week of January 2027). Owner, 2026-12-21:
- "investigate what it would take to migrate to the new amplify, what benefits we get, costs, loe, etc."
- then "add to the prompt to investigate other options on aws and the cost benefit trade offs, provide your
  recommendations for now and in the future".

**The newer Amplify is examined in depth** (questions 1–7). **Every other serious way to run this app on AWS is weighed
against it and against staying put** (question 8). The session ends with a recommendation for **now** and a
recommendation for **later**, tied to the events that should trigger each move.

**It changes nothing**: no product code, no AWS setting and no build file. It answers the owner's questions with
evidence, and turns the answers into recommendations, costed effort, a draft trial plan and asks. The trial itself is
its own project, run only after the owner rules on this session's asks.

## Where things stand (read before anything else)

- **The wall:** Amplify Hosting holds the server folder (`compute/default`) to 230,686,720 bytes. Dev job 516
  (2026-12-22) stored 172.2 MB, which leaves **58.5 MB of room**. Growth is about 25 MB a month. The 10 MB reserve
  falls about **16 February 2027** and the limit about **28 February**. Stage 8 took everything small. What is left
  is either a hosting move or structural code work (asks A14, A16 and A17, not ruled). Plan §12.1–12.3 and Stage 8 hold
  the figures.
- **What the plan already says about the newer Amplify** (§12.4, A9, §12.6): "512 MB limit, documented; about US$20,
  a flat plan; the same account; least to rebuild, but new; it moves the wall rather than removing it". The plan also
  lists four risks: a 60-second request ceiling against our 120–300 second routes, a 4 KB limit on settings against our
  4.7 KB, photos unproven, and a short outage when the domain moves. **⚠ Every one of these is "one read each, not
  quotes" (§12.4's own words), taken on the day.** Treat them as leads to verify, not facts. This repo has repeatedly
  found that its plans were wrong.
- **⚠ Name the product before measuring it.** "The newer Amplify" is the plan's phrase. Your first job is to establish
  from AWS's own documentation exactly which offering that is:
  - its name;
  - whether it is generally available or in preview;
  - whether it runs in **us-east-2** (where our app lives, app id in `RELEASE_CONFIG.md`);
  - whether it supports **Next.js 16** with a **webpack** production build (we need webpack for sharp; see
    memory `reference_sharp_turbopack_webpack`) and **pnpm**.

  If the plan's description matches nothing AWS offers, or matches something other than what the plan assumed, say so
  first and plainly. That is the most valuable finding this session can make.
- **The other AWS options are in scope too (question 8).** §12.4's verdicts on them were all made in one afternoon.
  - Its second choice was a container on AWS: about US$85–100 a month plus club-address fronting, no size limit, and
    no dropped work, because the server keeps running.
  - It rejected Lambda with CloudFront (OpenNext/SST) and splitting the app.
  - It said App Runner is closed to new customers.

  Re-check each of these against AWS's documentation today; do not inherit the verdicts. **Out of scope:** other
  suppliers. Fly.io, Render, Railway and Cloud Run were rejected as a new supplier with no gain over an AWS container.
  Vercel stays behind the owner's yes to a new supplier; mention it only if the AWS answer is poor.

## The questions to answer

Mark each answer **proven** (we ran it), **documented** (AWS says so, with a link) or **not known**. A cell without a
mark is a defect.

1. **What it is and how it builds.**
   - The build specification: does `amplify.yml` carry over or need rewriting? How are settings supplied?
   - How it packages a Next.js server: standalone output? Its own adapter?
   - Is there a size check of its own?
   - Preview or branch deploys: can a separate staging deploy run off `dev`?
   - Rollback: how, and how fast?
   - Logs: where they land, and whether our log searches (`release.md`, `RELEASE_CONFIG.md`) keep working.
2. **Its limits, set against our numbers.**

   | Limit | Ours to check against |
   |---|---|
   | Server size | 172.2 MB today, about 25 MB a month |
   | Request duration | Census every `maxDuration` under `app/` (about 43 files declare one; the plan counted 28 at 120 or 300 s). Say what each long route does and whether it could move to a background job |
   | Settings | 31 values, about 4.7 KB. Say which could move to a secret store, and whether it offers one |
   | Response and upload size | Photo uploads; PDF and CSV exports |
   | Memory | The 7 GB **build** heap; the runtime memory a server instance gets |
   | Concurrency, cold starts | Today about 10 s while a new instance starts |
   | Custom domains per app | The 2026-10-23 request for 500 domains: check its status, read-only, with the command at the top of `CLUB_TIER_STAGE4E_HOSTING_SPIKE.md` |

   Say how long 512 MB (or whatever is documented) lasts at today's growth. The plan's own arithmetic says about a
   year. Confirm or correct it.
3. **Benefits, each one sized.**
   - Size room.
   - **Dropped work after a response.** Today 39 sends wait for the send to finish because Amplify drops `after()`;
     see memory `reference_next_after_amplify` and the guard test. Would it keep running? Documented or not known,
     never assumed.
   - The new-instance wait.
   - Cost.
   - Anything else AWS documents that we would actually use. No feature lists for their own sake.
4. **Costs.**
   - Monthly, for staging and production together, at our real traffic. Today's bills are US$24.70 (November) and
     US$31.53 (1–20 December); read the current month from Cost Explorer, read-only.
   - Build minutes, data transfer, logs.
   - One-time costs.
   - Show the arithmetic and the price page each figure came from.
   - The container option's monthly figure, re-checked on the same day, for a like-for-like comparison.
5. **Level of effort.** Walk §12.4's "What any move must rebuild" list item by item and add anything it missed:
   - the build;
   - club web addresses (`lib/amplify-domains.ts`, and whether clubs' existing DNS records keep working or every club
     has to change something);
   - the two security assumptions (`lib/request-host.ts` trusting the Host header; `lib/trusted-client-ip.ts`
     preferring a CloudFront header): do they still hold behind its edge?
   - release tooling (the release gate, live check, health check, Status page, staging sweep, `.claude/settings.json`
     allow-rules);
   - the 28-plus long routes;
   - signing secrets, which must carry over byte-for-byte or links already sent to families break.

   For each item give the size in **sessions**, the owner steps (DNS at our registrar, AWS console clicks, money), and
   whether it can be built and proven on staging before production is touched.
6. **The move itself.**
   - A cutover with the shortest customer-visible gap. Name the gap.
   - The way back to today's Amplify if production misbehaves after the move, and how long it takes.
   - Do staging and production move separately? Staging shares the dev database (memory
     `reference_staging_shares_dev_db`).
   - What a club with its own web address sees during the move.
7. **What could break for a customer.** List it as a table: what breaks, who notices, how a staging trial would
   catch it first. Stage 7's four named proofs are the floor:
   - a photo upload (sharp and the HEIC reader);
   - a server action running past 60 seconds;
   - a club's own web address;
   - the settings.
8. **Every other way to run this on AWS, and the trade-offs.** Weigh each option against the same yardsticks as the
   newer Amplify: limits, monthly cost, effort, upkeep we would own afterwards, dropped work, the new-instance wait,
   club web addresses, the move's risk, and how far it scales.

   **The options, at least:**
   - **Stay on today's Amplify**, plus the structural levers Stage 8 left (asks A14, A16, A17: a different package
     layout, untangling the events and money code, measuring the browser-file split), and asking AWS to raise the
     limit (A10 was ruled no; say only whether new facts change that). This is the baseline every row is measured
     against.
   - **The newer Amplify** (questions 1–7).
   - **A container on AWS**, in each form AWS offers today. At least:
     - ECS with Fargate behind a load balancer, including ECS Express Mode if it exists as the plan says;
     - App Runner, if it is really closed to new customers;
     - Elastic Beanstalk;
     - Lightsail containers.

     Say which form we would actually pick and why.
   - **One plain server**: EC2 or Lightsail, with a process manager, a load balancer and CloudFront in front. Cheapest
     on paper; price the upkeep we would own (patching, scaling, a failed instance at 2 a.m.).
   - **Lambda with CloudFront** (OpenNext or SST, or AWS's own adapter if one now exists). Re-check the 250 MB
     function limit, the state of the community tooling, and whether our webpack build and sharp run on it.
   - **Anything AWS has launched since the plan was written** that fits a Next.js server. Name it, or say you found
     nothing.

   **For each option, give:**
   - monthly cost for staging and production, today and at 5× our traffic;
   - one-time effort in sessions;
   - ongoing effort per month, which matters as much as the bill for a business with one owner;
   - what a customer would notice, during the move and afterwards;
   - the size limit and how long it lasts at today's growth;
   - whether it fixes dropped work and the new-instance wait;
   - what it does to club web addresses and to the 500-domain request;
   - the release tooling it breaks;
   - a verdict.

   **Then one comparison table**, options as rows and those yardsticks as columns, with proven / documented / not
   known marks where they matter. Below the table, a short paragraph per option on the trade-off that decides it. Say
   what it buys, what it costs, and who pays (money, sessions, or the owner's time).

## Rules for this session

- **Branch `dev`. Change no product code, build file, setting or AWS resource.**
  - AWS calls are **read-only** (`get-*`, `list-*`, `describe-*`, Cost Explorer reads).
  - Reading AWS's public documentation and price pages is expected. Nothing about this project is posted to an
    outside site: no forum questions, no support cases.
  - A throwaway proof app in AWS would answer a "not known" faster. **It is not covered**: put it to the owner as an
    ask with its cost and clean-up. Building it is the trial's job.
- **The production database is not needed.** If a count of club web addresses is wanted, read it from Amplify's
  domain list, read-only, or count it on dev.
- **Load only the keys you need** from `.env.local`; the bookkeeping AWS key overrides the profile (memory
  `reference_env_local_aws_key_breaks_cli`).
- **Delegate broad reading** to a helper (the route census, the release-tooling census), and open the cited lines
  yourself before relying on them.
- **`/legal` check, only if** the move would change the AWS region, add a supplier, or change where requests or logs
  are processed. The Data Terms and privacy policy name where data lives. Otherwise, say that it was not needed.
- **Disagree out loud.** If the evidence says the newer Amplify is the wrong first trial, or that the question should
  be the container, or that the January trial date is wrong either way, lead with that.

## What to hand back

1. **A result document:** `docs/projects/active/DEPLOY_SIZE_STAGE7_NEWER_AMPLIFY_INVESTIGATION.md`. Lead with the
   answer in about ten lines, then:
   - one section per question above, with the proven / documented / not known marks;
   - the options comparison table (question 8);
   - the cost table;
   - the effort table (item, sessions, owner steps, provable on staging?);
   - the "what could break" table.
2. **Recommendations, for now and for later.**
   - **Now** (the next three months): what to do before the 10 MB reserve date, about 16 February 2027, and whether
     January's trial should test the newer Amplify, a container, or both side by side. Give the reason in two
     sentences, and what would change it.
   - **Later:** the path from there as the product grows. Say which home fits at today's scale and which at several
     times the clubs and traffic. Name the **triggers** that should prompt each next move, each one something we can
     watch:
     - room under a set figure;
     - monthly cost past a set figure;
     - a feature that needs work to keep running after a response;
     - the domain quota;
     - traffic.

     Say what we would regret if we chose only for today, and what would be over-building now.
   - **Disagree with the plan where the evidence does.** A9 and §12.6 ruled "the newer Amplify first, a container
     second". If the comparison says otherwise, lead with that.
3. **If a trial is recommended:** a draft stage list for the trial project, staging only, the four proofs first. Write
   it in the result document; the trial gets its own `_PLAN.md` and `_PM_BRIEF.md` only once the owner rules.
4. **Asks** numbered from **A18** in the plan's §7, each with a recommendation. The asks are the decisions only the
   owner can make: the trial go, money, a proof app, DNS steps, a new supplier.
5. **Records, in one commit, staged by explicit path:**
   - the result document;
   - the plan's Stage 7 (a link and a one-paragraph summary, replacing nothing it already rules);
   - a short section in `DEPLOY_SIZE_PM_BRIEF.md`;
   - the deploy-size board line in `docs/agents/strategy/OWNER_BRIEF_PROJECTS.json`, replacing its text and keeping the
     limits (next step up to 200 characters, the others up to 400). Other sessions edit that file, so stage only this
     project's lines.

   Commit only after the owner says so, with no Co-Authored-By line.
6. **An owner page** (a Claude Artifact): the recommendation for now and for later, the options compared on one
   screen (cost, effort, upkeep, what a customer notices), the triggers, and the asks.
   - Search the existing artifacts by title first, and update rather than make a twin.
   - Open the link after publishing.
   - A new artifact brings the 5 cleanup candidates `CLAUDE.md` requires.
7. **The hand-off reply**, in product-owner voice:
   - what the move would give and cost, in money, weeks and owner steps;
   - what a customer would notice;
   - what is still not known and how the trial would find it out;
   - the asks.
