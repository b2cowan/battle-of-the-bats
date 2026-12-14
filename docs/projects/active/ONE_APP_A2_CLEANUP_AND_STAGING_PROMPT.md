# One App A2 — cleanup pass, review, commit, push to staging, walk on staging

Written 2026-12-14 for a fresh session. Plan of record: [ONE_APP_PLAN.md](ONE_APP_PLAN.md) §9 "Still open" item 1 (the A2
paragraph) and item 5 (the offline helper). Build prompt: [ONE_APP_A2_ACCOUNT_AND_PLANS_PROMPT.md](ONE_APP_A2_ACCOUNT_AND_PLANS_PROMPT.md)
Part B1. Walk: [ONE_APP_A2_PLANS_OUT_WALK.html](ONE_APP_A2_PLANS_OUT_WALK.html), published at
https://claude.ai/artifact/CGbrysS4NQERz9v2uWurh4 (slug `5b422a86-9652-45f6-806a-5c332eb9b927`), ledger §674.

## What A2 is (one paragraph)

Inside the store app nothing shows a price, a plan to buy, an upgrade or a link to buy (owner ruling 2026-12-14, "plan as a
fact, no link"). Plan & billing is one card (plan name, status, paid-through or trial date, "Your plan and billing are
managed on the web."); every plan lock reads "Not included in your current plan" and opens nothing; pitches and upgrade
links are hidden in the app. A browser sees the product unchanged. Decided in the phone from its own user agent (the
`useInStoreApp` hook, or `data-store-hidden` / `data-store-only` set by the no-flash attribute), never by the server, so the
offline helper cannot reopen anything. The build check is `tests/unit/app-store-no-plans-guard.test.ts`.

**The A2 code is commit `35f479b4d`** (its code and test files; the docs in it are not in scope), plus nothing since. Read the
diff with `git show 35f479b4d -- app components lib tests`.

## Standing rules for this session

- Branch `dev`; stage explicit paths only; after each commit `git show --stat HEAD` and confirm only your files landed.
- **The owner said yes in advance (2026-12-14) to committing the cleanup and pushing `dev` once it is clean.** That yes
  covers this session's commit(s) and one push of `dev`. It does not cover anything else (no `master`, no production).
- **Release freeze check before the push:** if a release session has announced a freeze (a release note committed and the
  production build not yet succeeded — `AGENCY_RULES.md` "Release freeze"), do not push; tell the owner and stop.
- Before pushing, list what `git log --oneline origin/dev..dev` will send. Other sessions' local commits ride along; name
  them in the hand-off (title only).
- Do not touch the app shell (`C:\flhq-app`) or enable the service worker in the app. Reading the shell's config to learn
  which address the installed test app loads is fine.
- No whole-product layout sweep on the dev server. The auth-setup that repairs expired sign-ins signs every other session
  out: ask the owner first.
- Product-owner language in every message to the owner; no file paths or function names.

## Step 1 — `/simplify` on the A2 diff

Run the built-in `/simplify` on commit `35f479b4d`'s code files. Places worth its attention:

1. `inApp ? STORE_APP_WORDS.notInPlan : requiresPlanCopy(feature)` appears three times (Export menu twice, tryout report once)
   and the guard test pins that exact shape. Is a single helper better (for example an `inApp` argument on the plan-copy
   function, or a small hook)? If it changes, update the guard's "plans-that-include-it sentence" test in the same change.
2. Two ways to switch for the app sit side by side: the hook (`useInStoreApp`) and the CSS pair
   (`data-store-hidden` / `data-store-only`). Check each screen uses the cheaper one for its case (CSS for pure hide/show of
   markup; the hook only where behaviour changes: no link, no handler, a different toast). Do not convert a server
   component to client to use the hook.
3. `planLockToast` and `STORE_APP_WORDS` in `lib/store-app-words.ts`: still the one home for the app's words?
4. `BillingBody`: the `StorePlanFact` card and the two render paths (`BillingBody` returns it early in the app;
   `BillingPlanBody` renders both behind the CSS pair). Is there a simpler shape that keeps the ~80 billing tests (which call
   components as plain functions) green?
5. `PlanLockLine` / `PlanLockedTool`: the two-branch render.

Apply what it finds. Keep the browser behaviour identical.

## Step 2 — `/review` on the same diff (after the cleanup)

Run `/review` (`.claude/commands/review.md`) on the A2 code as it stands after Step 1. Apply every confirmed finding; record
any that needs an owner call as an owner question. Things a reviewer should check on purpose:
- Hydration: the hook is false on the server and on the first client render, then true in the app. Any screen where that
  flip shows a plan link for a frame, or where an `onClick` is wired before the flip?
- The CSS safety net in `app/globals.css` (`html[data-app-shell] a[href…]`): could it hide a link a store-app user needs
  (a non-plan page whose path starts with `/start`, `/for-`, `/pitch`)?
- The seat-limit notice: `PageNotice` reads `isAppShell()` directly during render (not the hook). Hydration-safe?

## Step 3 — the gates

Run serially: `node --import ./tests/ts-resolver.mjs --test tests/unit/app-store-no-plans-guard.test.ts` and every test file
that names a file you changed (`grep -l`), then the billing tests (`tests/unit/*billing*`, `plan-billing-*`,
`support-console-stage4b-coach-guard`), then `NODE_OPTIONS=--max-old-space-size=8192 npx tsc --noEmit`, then
`npm run check:spelling`, `npm run check:dot-joins` (only your lines matter), `npm run check:contrast`. Run
`npm run check:layout -- --changed` only if it does not widen to the whole product (it does when `app/globals.css` changes; then
skip it and say so). A full `npm test` had 9 failures on 2026-12-14, all in other sessions' unfinished work (club
communications, team move, table recipe, migration grants, stage-2 screens, schedule parts, online-payment reverse); compare
against that list rather than treating them as yours.

## Step 4 — commit and push

Commit the cleanup (explicit paths). Check the freeze (above). Push `dev`. Then confirm the staging build finished and serves
the change: open the staging Plan & billing page in a desktop browser (it must look exactly as before) and, if the owner's
Pixel 9 is plugged in, check the app shows the plan card. If you cannot see the staging build's status, ask the owner to
confirm it went green before Step 5's hand-off.

## Step 5 — re-point the walk to staging

The §674 walk was written for the dev computer (`localhost:3000`) and the cable. Rewrite it for **the store test app on the
Pixel 9 loading staging**, and desktop Chrome on staging for part H:
- Replace every `localhost:3000` address with the staging address (find it in `ONE_APP_PLAN.md` §9 or the Android session 1
  walk); remove cable-only steps. Staging shares the dev database, so the same logins and fixtures work (exact logins,
  password `UATPassword2026!`).
- Read (do not change) which address the installed test app loads. If it does not load staging, the walk's first step says
  how the owner points it there; if that needs a shell rebuild, stop and tell the owner instead.
- **Add the offline-helper check as boxes** (plan §9 item 5, the reason this walk moves to staging): with the app on staging,
  open Plan & billing, one lock line and Explore; close the app fully, reopen with the phone offline and then online; the plan
  pages stay shut and the lock still opens nothing.
- Keep 20–50 boxes, one action per step, the three owner calls, and the Copy-summary button. Check the inline script parses.
- Update ledger §674's header and **Walks:** line to say "on staging" and the new box count (replace, do not add).
- Republish the same artifact (get_artifact, list_files, publish_files with base_version), then open it with
  `Start-Process "https://claude.ai/artifact/CGbrysS4NQERz9v2uWurh4"`.
- Commit the walk and ledger change (explicit paths) and push (the same yes covers it).
- Board: the `one-app` line in `docs/agents/strategy/OWNER_BRIEF_PROJECTS.json` — replace its `next` and the A2 `youOwe`
  entry to say the walk is on staging (hand-formatted file: targeted string replace, never re-stringify; `next` ≤200 chars).

## Hand-off (product-owner language)

What the cleanup changed (if anything a person would notice: nothing should be), what the review found and fixed, what went
to staging and which other sessions' commits rode along, the walk link and its box count, anything skipped and why, open
owner questions (the walk's three calls stay open), and the offer of `/docs` (help articles still name plans in the app:
walk call 1).
