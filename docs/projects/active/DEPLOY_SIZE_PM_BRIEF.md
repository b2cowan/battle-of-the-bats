# Shrink the deployed build — PM Brief

Plan: [DEPLOY_SIZE_PLAN.md](DEPLOY_SIZE_PLAN.md). Written 2026-12-02.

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
