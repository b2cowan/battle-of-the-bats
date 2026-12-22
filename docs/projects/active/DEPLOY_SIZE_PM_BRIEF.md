# Shrink the deployed build — PM Brief

Plan: [DEPLOY_SIZE_PLAN.md](DEPLOY_SIZE_PLAN.md). Written 2026-12-02. Updated 2026-12-21 (the sections below; the
rest is the brief as first written, and its "2 MB" and "58 MB" figures are from before the limit was measured exactly).

## Update, 21 December 2026 — the limit, measured exactly, and where we could host instead

**In one line:** we are not 12 MB from the host's limit, we are 46 MB from it. Our own build check has been counting
files the host does not count, and it is about to stop staging builds for no real reason. Fix the check, test one
large cut, and the hosting question becomes a spring decision, not a December emergency.

### What we found

- **The host only limits the server half of a build.** Every build has a server part and a browser part. The host
  keeps a copy of every build it has made, including the one it refused on 2 December. That copy's server part is
  237,404,909 bytes, exactly the number in the refusal message. The browser part sat beside it, uncounted.
- **Our check adds both parts together.** It reads 218.9 MB with 11.8 to spare. The host sees 184.6 MB with
  **46.1 MB to spare**. Left alone, our check stops staging builds after about 1.8 MB more work (a day or two, sooner
  with the Camps money session), and that blocks the next release.
- **The two December cuts worked better than we thought.** They left 42 and then 62 MB of real room, so both targets
  in this brief were met.
- **The limit is fixed.** It is still 220 MB. It is not a setting AWS lets customers raise, and a bigger build
  machine does not change it. Whether AWS would raise it on request is not written anywhere.
- **The app is still growing quickly:** about 26 MB of server size a month since 3 December (22 new screens and 88
  new server actions in under three weeks). That is half of November's pace and well above the 15 MB a month this
  plan set as its warning line. At this pace the real room reaches our 10 MB safety reserve between **23 January and
  1 February**, and the limit itself in the **first half of February**.
- **One large cut is left.** A quarter of the server part (49.5 MB) is per-page file lists that the running app never
  opens. Taking them out of what we ship would roughly double the room to about 95 MB and slow the growth by about
  40%, moving the safety line to about **May or June 2027**. One staging build proves whether the host accepts it; if
  not, it is undone the same hour and customers never see it.

### Where we could host instead

Today's hosting costs about US$25–45 a month. A move of any kind means rebuilding how the app is built and released,
how clubs' own web addresses are set up (that feature uses the current host's own service), and the release checks.

| Option | Limit | About, per month | What it means |
|---|---|---|---|
| Stay, with the fix and the cut | 220 MB, ~95 MB of room | US$25–45 | Nothing changes for customers. Buys until about mid-2027. |
| The newer version of the same host | 512 MB | US$20 | Same AWS account and the smallest move, but it is new, several things we rely on are unproven there (photos, long-running actions, club addresses), and it moves the wall without removing it. |
| Our own always-on server on AWS | None | US$85–100, plus US$20–50 for club addresses | Ends the size problem for good, and also ends the host dropping work after a response and the 10-second wait when it starts a new copy. We would own the build, deploy and upkeep. The largest rebuild. |
| Vercel | None in practice | US$20–35 | The easiest to run and it handles after-response work properly. But a new company would carry every request, so the supplier list and policies change first. |
| Splitting the app, or community tooling on AWS | — | — | Not recommended: the most work or the least proven. |

### Recommendation

- **Now:** correct the build check, then test the cut, this week. No hosting change.
- **Later:** let the cut's result set the date. If it works, try the long-term home on staging by 1 April 2027 (or
  sooner if room falls under 40 MB). If it fails, try it in the first week of January. Try the newer version of our
  host first and our own AWS server second.
- **Trade-off:** staying keeps today's two warts (after-response work has to wait, and the 10-second start of a new
  copy). If growth doubles, every date above halves.

### Decisions — ruled 21 December 2026

1. **A6 — Correct the build check** so it counts what the host counts. **Yes.**
2. **A7 — Test the 49.5 MB cut** on staging. **Yes.**
3. **A8 — A standing yes for the emergency unblock:** if staging stops on the old check first, switch that stop to
   report-only and say so. **Yes.**
4. **A9 — No hosting move now, and the decision point above.** **Yes.**
5. **A10 — Ask AWS whether the limit can be raised** for our app. **No**: we don't need to request something special.

### Built 21 December 2026 — the corrected build check (A6)

- **The emergency unblock was used once.** A staging build stopped that afternoon on the old check, which read 7 MB
  of room where the real room was about 42 MB. The stop was switched to report-only and the next build went through.
- **The check now counts what the host counts.** Every build prints the size of the server part only, which is the
  figure the host enforces. It matches the host's own stored package on eight builds across three weeks.
- **The 10 MB stop on staging is back, on the true figure.** Production still only reports.
- **Any build's real size can be read from the host's own package**, with one command. The release summary now quotes
  that figure, not our estimate of it.
- **Proven on the first build that used it:** the check printed 189,493,783 bytes and the host's own package was
  189,493,785.

### Tested 21 December 2026 — the 49.5 MB cut (A7): it saved nothing as built

- **What was tried.** The per-page file lists exist in two places in a finished build: the originals, and a copy
  inside the folder we believed the host packages. The test removed only the copy and left the originals, on purpose,
  in case the host's own packaging step reads them.
- **What happened.** The build succeeded and staging kept working, but the host's package was unchanged: all 1,325
  lists were still in it. The host packages the originals, not the copy.
- **It was taken back out the same hour.** With the copy gone our size check read 140 MB where the truth was 190, so
  leaving it in would have blinded the 10 MB stop. Nothing on staging or production changed.
- **Where that leaves us.** Real room is **40.8 MB** (189.8 MB of 230.7). The app grew 5.3 MB on 21 December alone;
  4.4 MB of that is the Help guides, which one change that day caused to be built twice. At the going rate the 10 MB
  reserve is reached about 26 January 2027.

### Decision — A11, ruled yes 21 December 2026

**You said yes** ("yes, write a prompt to test the cut on the originals"). The test runs in its own session from
[DEPLOY_SIZE_STAGE6_ORIGINALS_TEST_PROMPT.md](DEPLOY_SIZE_STAGE6_ORIGINALS_TEST_PROMPT.md). Your yes covers that one
build line, sending it to staging, and taking it out again; it covers no other deletion. The decision as it was put:

**Test the same cut on the originals.** One staging build, the same safety net: the host's stored package is compared
with the build before it within ten minutes, and the line comes out the same hour if a build fails or anything but
the lists is missing.

- **This is the cut the plan rejected on 2 December.** It was rejected on the belief that the host uses the lists to
  choose which packages to ship. That belief rested on a size match that is now explained another way, and the
  result can now be seen in the host's own package, which it could not then. It is still not proven safe: that is
  what the test is for.
- **If it works:** room goes from 40.8 to about 90 MB, and the squeeze moves from late January to about May or June.
- **If it fails:** staging may serve a broken build for a few minutes. Production cannot be touched.
- **If the answer is no, or it fails:** your ruling A9 already covers it. The hosting trial starts in the first week
  of January 2027.
- **Recommended: yes.**

### Tested 21 December 2026 — the cut on the originals (A11): it failed, and it is closed for good

- **What happened.** The staging build succeeded, but the host used the lists to decide what to ship. Without them it
  left out far more than the lists: part of the framework, the iPhone photo reader, and the server's copy of the
  site's images. Only the check against the host's stored package caught it; the build itself reported success.
- **It came out at once.** The line was removed six minutes after that build went live. Staging served the short
  build for about 16 minutes, including one more build that another session pushed in that window. The next build
  matched the one before the test file for file, and the staging checks all pass. Production was never touched. No one owes an iPhone photo walk for it.
- **What it settles.** The plan's original reason for rejecting this cut on 2 December was right. Deleting the lists
  is closed for good, in any form.
- **Where that leaves us.** Real room is **40.7 MB**. At the going rate the 10 MB reserve is reached about
  **26 January 2027**, and the limit itself about 6 February.
- **What happens next.** Your ruling A9 covers it: **the trial of a new hosting home starts in the first week of
  January 2027**, on staging only, as its own project with its own plan.

### Next — Stage 8, written 21 December 2026: make each page cheaper

**You asked** whether a deep look at the code could lower what we ship, or whether the size is simply the number of
features. **Our own feature code is under a quarter of the build.** The biggest share, 43%, is bookkeeping the framework
writes once for every screen and every server action, and that is also where most of our growth comes from.

- **First, two small cuts (about 8 MB):** the framework's own documentation, which ships with the app, and the Help
  guides, which one change on 21 December caused to be built twice. Nothing a club or coach sees changes.
- **Then one measuring session, changing nothing:** which shared pieces are pulled into hundreds of pages that never
  use them, what shorter package names inside the file lists would save, and why the server keeps a copy of the site's
  images. It ends with a list of possible cuts, each with its size, its risk, and a decision for you where one is needed.
- **What it can buy, honestly:** perhaps 30 to 45 MB if everything works, six to seven weeks plus slower growth. It
  does not remove the ceiling. The hosting trial still starts in the first week of January.
- **Your step:** start the session from [DEPLOY_SIZE_STAGE8_MEASURE_PROMPT.md](DEPLOY_SIZE_STAGE8_MEASURE_PROMPT.md)
  when no release is under way.

### Done 21 December 2026 — Stage 8: one cut taken, and what each page costs, measured

**In one line:** 3.6 MB came off with nothing visible to anyone, the room is now 44 MB, and the measuring found about
14 MB more that is cheap and safe to take, which is less than we hoped. The hosting trial still starts in the first
week of January.

- **What came off:** the Help guides were being built twice after the 21 December Help change. They are now built
  once. 3.6 MB, proven on staging. Club admins and coaches see no change; the platform admin's guides open the way
  the club guides do.
- **What did not:** the framework's own documentation is not ours to switch off in our settings. The host adds it on
  its own. Removing it takes one line in the host's build that deletes it first. That needs your yes (A12).
- **Where the size comes from:** more than half of the per-page file lists is the framework naming its own files
  again in every list, and on the host each of those names is about twice as long as on our machines, because the
  host spells out the full names of the package folders.
- **What a code-level effort can still buy:**
  - **Three small changes, low risk, one staging test each: about 14 MB, roughly two more weeks of growth.** Shorter
    package-folder names on the host (8 MB, and it slows growth by about 1 MB a month), the documentation (3.4 MB),
    and the copy of the site's images kept for one platform-admin screen (2.4 MB; that screen would stop checking
    whether each slide's picture file is there on the live site, and would say so instead).
  - **Two bigger ones, not recommended now:** a different package layout (about 14 MB more, but it changes how every
    package installs), and untangling the club events and money code so pages stop carrying the image tools they never
    use (3 to 5 MB, two to four sessions on code that moves money).
  - **One to measure later:** how screens are split into browser files (perhaps 10 MB, unmeasured, and it touches how
    fast pages load).
- **Honest total:** 3.6 MB taken, about 14 MB more for little risk, about 35 MB at most. Less than the 30 to 45 MB
  hoped for, because the pages that pull in the image tools do it through one knot of about 40 connected pieces of
  the events and money code, not one stray link.
- **Dates:** room is 44.3 MB. At today's pace the 10 MB reserve is reached about 30 January and the limit about
  11 February. With the three small changes, both move about 16 days later.
- **Your decisions:** A12 (documentation), A13 (short folder names) and A15 (the screen's image copy) recommended
  yes; A14 (package layout) recommended no for now; A16 (untangling) not now; A17 a measuring session later.

### Done the same night — your three yeses: 14 MB more off

**In one line:** the documentation, the short folder names and the studio's image copy are all off, proven on
staging. Room is **58.5 MB**, up from 40.7 this morning, and the 10 MB reserve moves from late January to about
**16 February**.

- **What you see:** nothing, except one platform-admin screen. On the live site the Pitch deck studio can no longer
  check whether each slide's picture file is there, and says so instead. Every image on the site still loads.
- **What came off:** the documentation 3.4 MB, the studio's image copy 2.4 MB, the short folder names 8.5 MB (a little
  more than the 8 MB measured, because the screens' component lists carry the same names). With the Help guides
  earlier, Stage 8 took **17.8 MB**.
- **One surprise, handled:** after the folder-name change, the build's own size line read 0.09 MB higher than what
  the host actually stored. The cause was a small allowance for files the host adds itself, which also got shorter. I
  re-measured it rather than undo a working 8.5 MB cut; the next build matched to the byte.
- **Still yours to decide, none urgent:** the different package layout (recommended no), untangling the events and
  money code (not now), and measuring how screens are split into browser files (later).
- **The hosting trial still starts in the first week of January.** This buys it about three weeks more room, not a
  way around the limit.

### The per-page file lists, in plain words

- **What they are.** When the app is built, the framework writes a small text file for every screen and every server
  action: a list of every file that screen could need while running. There are 1,321 of them.
- **Why they exist.** They are packing instructions. At the end of the build the framework reads each list once and
  copies the named files into the folder that gets shipped. After that the lists have done their job.
- **Why they are so big.** The app uses about 5,400 files in all, but each list repeats the few hundred it needs, by
  its full long address. That comes to about 520,000 lines saying the same things 1,321 times: 49.5 MB, a quarter
  of the server part.
- **Why they ship if nothing needs them.** They ride along into the shipped folder next to each screen's code, and
  nobody removes them because on a normal-sized app they add almost nothing.
- **Does the running app open them?** No. We checked the framework's code: only its build tools mention them.
- **The one real risk:** our host's own packing step might look at them after our build finishes. That is not
  documented. If it does, the staging build fails or its package comes out short, and we see that by comparing the
  package with the previous one before anyone opens a page. It is undone by removing one line. Production is never
  involved.
- **What it gives:** room goes from 46 MB to about 95 MB. After it, a new screen costs about half what it does
  today and a new server action about a quarter.

### The platform admin as its own app: the right place to split, but a small saving

- **What it would free:** about 12 MB today, and about 7 MB once the file lists are out. That is 5 to 7% of the
  server part, or roughly two weeks of growth.
- **Why so little:** the platform admin is 50 screens and about 100 owner-only server actions, and it barely grows.
  Of everything added since 3 December, 5% was platform admin and 95% was customer features. The big parts of the
  build are the club admin (40 MB) and the coaches portal (22 MB).
- **A surprise in the folder:** the 16 scheduled jobs that send dues reminders, schedule-change notices and opening
  emails, and run the nightly clean-ups, are filed under the platform admin. They are the product's background
  workers and would have to stay with the customer app.
- **What it would cost:** a second staging and production site and a second sign-in for you; every release builds
  and checks two apps; nine owner emails that link into the console change address; shared code (email, Stripe,
  plans, help) is used by both, so a change there releases both. About US$10–25 a month more.
- **What it would give besides size:** your console off the customer address, with its own sign-in, and console
  fixes that ship without a customer release. Nothing on the customer side breaks: there is no "view as a club"
  feature crossing between the two.
- **Recommendation:** not for size. The file-list cut gives seven times the room for one line of build
  configuration. If we ever do split the app, this is the first piece, as you said, and it would be decided on the
  security and independence case as its own project.

### Where the app should live, now and later (Stage 7 groundwork, 21 December 2026)

Full write-up: [DEPLOY_SIZE_STAGE7_NEWER_AMPLIFY_INVESTIGATION.md](DEPLOY_SIZE_STAGE7_NEWER_AMPLIFY_INVESTIGATION.md).
Nothing was changed.

- **The plan had the order wrong.** It said to try the newer Amplify first and a container second. The evidence says to
  try the container alone.
- **The newer Amplify is real, and three weeks old.** Its bigger size limit is documented. Its other documented limits
  do not fit this app:
  - nothing a request does may run past 60 seconds, and 28 of our jobs (season emails, reminders, nightly clean-ups)
    run up to 2 or 5 minutes;
  - all settings must fit in 4 KB, and ours are 4.7 KB;
  - an upload may not be over 6 MB, and photos go to 9.5 MB;
  - it will not build an app on our build machine;
  - its US$20 plan takes the site offline when traffic passes the allowance.

  Fitting all that is 12–17 sessions, and in about a year it hits a new size wall.
- **A container on AWS ends the problem.**
  - **For customers:** no size limit; long jobs always finish; alerts and emails sent after a page answers are no longer
    lost; and the 10-second wait after a quiet spell goes away.
  - **Effort:** 10–12 sessions.
  - **Cost:** about US$95–145 a month before tax, against US$27–55 today.
- **What a customer would notice:** a few minutes of downtime on each of our four web addresses on the evening
  production moves, and nothing after. No club has its own web address live yet, so no club has to change anything.
- **Recommendation now:** trial the container from the first week of January, then move staging, then production,
  before 1 February 2027. If production has not moved by then, take one more ~10 MB cut as insurance.
- **Later:** the same home works up to about ten times today's traffic by adding copies. The triggers to watch are in
  the write-up: the monthly bill, the 11th and 200th club addresses, traffic, and any job past 5 minutes.
- **Also found:** AWS granted 40 club domains, not the 500 asked for in October. On the container that quota
  disappears.
- **Asks A18–A23, all ruled yes on 21 December** (plan §7): the container trial, the money, a standing yes for the trial's AWS resources on staging,
  no separate proof app, the insurance cut, and keeping today's app as the way back for 30 days.

### Your direction, 22 December 2026: stay on today's host until a trigger fires

- **Why:** the product is close to feature complete, and the measurements back you. Growth halved after the
  early-December cuts (about 52 MB a month in November, 26 in December). Most of December's growth came from existing
  screens getting heavier as shared code grew, and that stops when new screens stop. Before paying customers, US$70–100
  a month more isn't justified.
- **What happens now:**
  - **Done 22 December:** the newer build engine was measured against the one we use (see the section below). It was local only and
    nothing changed. It was not smaller, so it is not taken.
  - **Then take R4,** framework files the server shouldn't need: up to about 10 MB, proven on staging first.
  - **Every week:** read the room and the last 30 days' growth.
- **The tripwire:** if the room falls under 35 MB while growth is still above 10 MB a month (or under 20 MB at any
  pace), the container move starts that week. Its plan is written and ready:
  [HOSTING_CONTAINER_MOVE_PLAN.md](HOSTING_CONTAINER_MOVE_PLAN.md).
- **The business triggers for moving anyway:**
  - revenue around US$300 a month;
  - the first paying club wanting its own web address;
  - a feature that needs work after a page answers;
  - today's host breaking a build;
  - club addresses reaching 30 of 40.
- **What is deferred:** the money, the trial's AWS resources and keeping the old app as the way back. They're
  re-confirmed in one line when the move starts. The container is still the long-term home, and the newer Amplify is
  still ruled out.
- **A26, ruled yes 22 December:** the room and the growth go into the daily health check, so the watch doesn't depend
  on a session remembering.

### The newer build engine, measured on 22 December 2026: not taken

- **The question:** would building the app with Next.js's newer engine (the one it now uses by default) make the
  deployed app smaller, and so buy room?
- **The answer is no, and it is the wrong way round.** On the same computer and the same code, our current engine
  produces 174 MB, which matches what the host really holds (172 MB) within 1%. The newer engine produced 631 MB as it
  comes, and 253 MB after we set aside two spots in our own code that make it package the entire project. That is
  79 MB more than today, not less.
- **It also broke photos in a trial copy.** With only the files the engine says the app needs, uploading a photo
  failed on the newer engine and worked on today's, for a JPEG and for an iPhone photo alike. The newer engine leaves out
  two image-library files that sharp needs. Whether the Linux server on the host would hit the same gap is not known, because
  this computer cannot build the Linux version. Adding those files would make it about 98 MB bigger than today.
- **What it would change for customers if adopted:** nothing visible if everything went right. The pages looked the same in the
  eight-screen layout trial. The risk is photo uploads (logos, banners, club photos) failing, which is exactly what
  broke in June.
- **The one real gain is build time:** about 3 minutes a build, worth cents.
- **A claim we had was not true:** we believed the older engine is being retired, so moving off it was owed
  regardless. Next's own documentation for the version we use calls it a supported option with no end date.
  The move is optional until a Next.js release says otherwise.
- **What happens now:** nothing is changed and nothing is put to you. The room stays 58 MB and the weekly watch
  carries on. The next step is the early-January cut of framework files the server doesn't need.
- **A gap found in our own checks, to close in that cut:** the staging check that is meant to prove image handling works
  (the rules PDF with a logo) passed even when image handling was broken. The photo upload is the real proof, and
  goes into the checklist.

## What it protects

Every release. Our host refuses to deploy a version of the app above a fixed size, and buying a bigger build machine
does not raise that limit. On 2 December a staging build was refused for being too big. It got through only after we
stopped shipping some build-time files, which left about 3 MB of room. The work committed since has used most of that
room: today's development version is **about 2 MB** from the limit. A typical new feature adds 2 to 2.5 MB, so the
next feature or two will fail to deploy. A production hotfix could fail the same way.

## What customers see

**Nothing.** No screen, button, word, email or document changes. Every cut in this plan is inside the build: files
the server reads, never what it shows. The same pages, share images, PDFs, Excel exports and iPhone photo uploads are
re-checked after each step, and the full layout check runs on staging, to prove that.

## What we found

- **A quarter of the build is a defect in Next.js, our web framework.** For each screen, the framework writes a
  small list of the interactive pieces that screen uses. A defect makes every screen's list name every interactive
  piece in the whole app. We reproduced it on a two-screen test app, so it is not our code. Correcting it frees
  **about 36 MB** and passed a check of 185 screens, signed in and out, with no failures.
- **The same defect makes growth speed up.** Today every new interactive piece adds weight to every one of the 367
  screens. After the correction, it adds weight only to the screens that use it.
- **Small shared helpers are copied into hundreds of server files** instead of being shared. Sharing them frees
  **about 20 MB more**. That was checked the same way, with the same result. Both fixes together take the room from
  about 2 MB to **about 58 MB**.
- **The app is growing fast.** November added 56 screens and 177 server actions, and the build grew about 52 MB in
  that month. The fixes buy months, not years. Some months will be lighter than November, but the plan does not
  pretend the problem is gone.
- **Two tempting ideas measured badly.** The framework's newer build tool would make the build about seven times
  bigger and would bring back the June photo-upload outage. Removing unused server actions saves only about 1 MB.

## What changes for the owner

- **A size reading in every build.** Every staging and production build prints how much room is left. A development
  build stops with a clear message when less than 10 MB would remain, so production always keeps room for an urgent
  fix.
- **Three decisions for you:**
  - correct the framework defect in our build (recommended);
  - add the size reading (recommended);
  - share the small helpers once the first fix is proven (recommended).
  A fourth is optional: report the defect to the framework's makers, so a future version fixes it for everyone.
- **A checkpoint in about two months.** If the room keeps shrinking by more than 15 MB a month, it comes back to you
  with the next options, including whether this host's limit is the right long-term home.

## Priority

**High.** Club News Session 4C has already used one of the last 3 MB. Without the first fix, the event-page
layout work and whatever follows it will push the next staging build over the
limit, and a production hotfix could fail too. Stage 0 (the reading) and Stage 1 (the defect fix) are small, and they
come first.

## Success criteria

- Staging and production builds deploy with at least **35 MB** of room after Stage 1, and at least **55 MB** after Stage 2.
- Every build reports its size. No release fails on size without warning.
- Customers notice no change: the share images, PDFs, Excel exports, iPhone photo upload, signed-in screens and the
  full layout check all pass.
- The monthly growth figure is known from real builds, not estimated, by the Stage 4 checkpoint.
