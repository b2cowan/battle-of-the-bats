# Lighter page loads — PM brief

**Plan:** [PAGE_LOAD_COST_PLAN.md](PAGE_LOAD_COST_PLAN.md) · status on the board (`page-load-cost`).

## The problem
Opening one page in FieldLogicHQ costs far more behind the scenes than it should. Measured on 17 Dec 2026, opening the
club admin hub once makes 623 requests to the database, including 91 checks of who is signed in. The coach home costs
433 and the club's public home page 174. Nobody notices today because production is quiet, but every club we add pays
this on every page, and it is why the release-day screen check sent almost a million requests to the dev database.

## Why it happens
- The app loads every page in the menus ahead of time as soon as the menu shows: up to 60 pages for one admin page.
  Each of those is a full trip to the server, and each is currently made twice.
- Every one of those trips re-checks who is signed in and re-reads the club's details and plan two or three times.
- The public home page asks "who's coming" once for every event on it instead of once for the page.

## What changes for users
Nothing they can see, except speed. Menus load the page you point at or touch rather than every page at once. Pages
should open at least as fast, and faster once clubs are on the system. Plan limits and access work exactly as today.

## Proposed stages
1. Menus load a page ahead only when you point at or touch its link.
2. Each page checks who you are and reads your club's plan once, not several times.
3. The public home asks "who's coming" once per page.
4. (Decide later, with new numbers) the pages' own data calls.
5. Measure again and record the before and after.

## Success
- One page open: coach home about 100 database requests (from 433), admin hub about 120 (from 623).
- The release-day screen check: about 150,000 requests instead of about 735,000.
- No change to what anyone can see or do.

## Priority
Ongoing quality. It does not hold the Canadian launch. It matters before the release check moves to GitHub and runs on
every build, and before real clubs fill production.
