# Move to a container on AWS — PM Brief

Plan: [HOSTING_CONTAINER_MOVE_PLAN.md](HOSTING_CONTAINER_MOVE_PLAN.md). Written 2026-12-22. **Ready to start, not
scheduled:** it begins the day one of the triggers below fires.

## What it is

Our app moves from today's Amplify to its own servers on AWS, in the same account and region. Amplify squeezes the
whole app into a package with a fixed size limit, and we are 58.5 MB from it. The new home is a server that keeps
running, so the app's size stops mattering.

## Why it matters

- **No size limit.** Releases never stop because the app grew.
- **Long jobs always finish.** That covers season emails, reminders and nightly clean-ups.
- **Nothing sent after a page answers is lost.** Today every alert and email makes the page wait instead.
- **No 10-second wait** for the first visitor after a quiet spell.
- **Club web addresses:** no longer capped at 40.

## Why not now

You ruled on 22 December that the product is close to feature complete, so growth should slow. Before paying customers,
an extra US$70–100 a month isn't justified. Today's host is stretched instead: one more size cut, a measurement of
Next.js's newer build engine, and a weekly watch (the deployed-build project).

## When it starts: any one of these

- **Room on today's host:** under 35 MB while growth is still above 10 MB a month, or under 20 MB at any pace.
- **Revenue:** about US$300 a month (three times the extra cost).
- **The first paying club asks for its own web address.** Moving before any club address is live means no club ever
  changes a record.
- **A planned feature needs work to keep running after a page answers.**
- **Today's host breaks a build** in a way one session can't fix, or AWS announces it is retiring it.
- **Club web addresses reach 30** of the 40 AWS granted.

## What customers notice

Nothing until moving day. On that evening each of our four web addresses is down for a few minutes, then nothing
changes. If no club has its own address by then, no club does anything.

## The rollout, once started

About 10–12 sessions over about four weeks.

1. **A trial address** proves photos, a long email send, a club address and the settings. You walk it.
2. **Releases work:** automatic deploys, a timed rollback, and the release checks and Status page reading the new home.
3. **Staging moves** and is used for 3–5 days. No production release goes out from here until production moves.
4. **Production moves** on a quiet evening, with no new features riding along. The old host stays idle for 30 days as
   the way back.
5. **Tidy-up:** the old host is deleted, the size checks retire, and you decide whether sends may run after the page
   answers again.

## Cost

| | Today (November) | The container |
|---|---:|---:|
| A month, before tax | US$26.64, almost all pay-per-use | about US$116–136, about US$110 of it fixed |
| What grows it | Traffic (about $17.60 a million requests) and builds (about $0.20 each) | Mostly copies added under load; builds as today |
| At 5× traffic | about US$91–97 | about US$130–190 |

The 11th club web address adds a flat US$20 a month. A budget alarm at US$200 goes up on day one.

## Priority

Later. It's held behind its triggers. Writing the plan now means the move can start the next day if the room runs short
sooner than expected.

## Success criteria

- Production runs on the container with no size limit, and its moving-day gap was minutes per address.
- The four proofs passed on staging before production moved.
- Every link already sent to families still opens.
- No production release went out between the staging move and the production move.
- The monthly bill sits inside the ranges above, with the alarm untouched.
