# Close my account — Stage 4: the in-app screens (the Close account card, the close screen per case, re-confirm, "closed")

Written 2026-12-15 for a fresh session. Plan of record: [CLOSE_MY_ACCOUNT_PLAN.md](../archive/CLOSE_MY_ACCOUNT_PLAN.md). Read §2 (the six
rulings), §4 and §4.1 (what close does; what each kind of person sees), §6.1 to §6.4, §9.1 (money: warn, never block), §9.2
(two-step and the **ruled set-a-password route**), §10 test 10, §12 (the drawing brief and the D1 to D5 rulings under it), the
§13 Stage 4 line (with the ⚠ 6b correction), and in §16: "Stage 2 asks" (S2-3), "Stage 4 words", and the close-window line in
the Stage 3 B/C review block (/legal: the window must say the head coach becomes owner). PM brief:
[CLOSE_MY_ACCOUNT_PM_BRIEF.md](../archive/CLOSE_MY_ACCOUNT_PM_BRIEF.md).

**The approved drawing:** [Close my account · drawing brief](https://claude.ai/artifact/F6TcVYaNjU9LHhDSnjXtkr) (source
[CLOSE_MY_ACCOUNT_DRAWING_BRIEF.html](CLOSE_MY_ACCOUNT_DRAWING_BRIEF.html)). Stage 4 builds frames **1b, 2, 3, 4, 5, 6 (6a, 6b;
6c is built), 7 and 8**. Frames 9 to 13 (undo landing, public request, check-your-email, confirm page, emails) are Stage 5's;
the confirmation email already exists (Stage 2).

Commits so far: Stage 1 `a85d042da`, Stage 2 `a60e722b0`, Stage 3 A and D `c33ec54a3`, Stage 3 B and C `20d6f707d`, S3-6 to
S3-8 `05eb78386` (help and decisions log `3fe8d906e`). Copy their shapes; don't reinvent them.

## What the code already says (verified 2026-12-15; open the lines before you build on them)
- **The engine exists; no route calls it yet.** `lib/account-close.ts` (`closeAccount`, `CloseResult`, `SOLE_OWNER_WAYS_OUT`,
  `pickStepIn`, `isCoachPaidPlanToEnd`, `endCoachPlan`) and `lib/account-close-server.ts` (`closeAccountNow(userId, 'app',
  emails)`, `hasOpenClosure`). Stage 4 adds the route that calls it and the read the screen needs (what ends, what stays, as
  counts, from the classification in `lib/account-close-plan.ts`; never rows).
- **The door** is the last card on Sign-in & security (`app/(consumer)/account/security/`, ruling 5 / D2). No row on Account.
- **Two-step**: closing is an action that asks for a code (`lib/two-step-fresh.ts`; add the route to `FRESH_CODE_DOORS` in
  `tests/unit/two-step-part2.test.ts`). The code window is `components/shared/CodeAgainWindow.tsx`; D5 ruled a red-tint option
  for it (one prop). With two-step off, the password window is borrowed from `SecurityClient.tsx`'s `ChangePasswordWindow`.
- ⚠ **"Has a password" has no real answer today** (`security/page.tsx` assumes `Boolean(user.email)`). §9.2 ruled the
  set-a-password route for the passwordless few (send them through the shipped reset flow first; no emailed code is built). It
  needs a service-role read of whether `auth.users.encrypted_password` is set: a **`/dba` call, dev only**.
- **Sole owner of a club**: the engine refuses with `waysOut`; the screen offers exactly those two (make an admin a co-owner, the
  6c window built in Stage 3 A; ask to delete the club, the existing deletion request window).
- **Owner of a paid coach team**: closing never blocks (ruling 6). The plan won't renew, stays paid through its date, no refund;
  undo keeps it. The hand-over is optional, offered only when the team has other coaches: the close screen opens the Stage 3 B
  hand-over window (`components/coaches/HandOverTeamDialog.tsx`) **with nobody chosen**. With no hand-over, the longest-serving
  head coach steps in as owner (Stage 3 C).
- ⚠ **6b's drawn words are wrong; build the corrected sentence** (§13): "{name} becomes the team's owner. Your plan runs to
  {date} and won't renew; they can take it up then with their own card." Never "and billing owner", never "the plan carries on".
- **Words owed to the screen** (§16): the head coach becomes owner and is emailed the closer's name (/legal); a plan the coach had
  already set to end, a comped plan and a plan on free time are left as they are; a refused plan end (Stripe down) stops the
  close and the screen says try again. Money owed: warn, never block (§9.1).
- **The store app** (test 10): the close screen shows no price, plan name to buy, upgrade or link; add the screen to
  `tests/unit/app-store-no-plans-guard.test.ts`, with "won't renew" and "paid through" in its FACTS list. Store forms give the
  path Account › Sign-in & security › Close account, so the card must render inside the app.

## Step 1 — one owner ask before code (a gap found 2026-12-15)
⚠ **Closing leaves plans the person pays for on teams they no longer own still renewing.** `isCoachPaidPlanToEnd` ends only a
plan on a team the closer **owns** and pays for. A payer who handed a team over (S3-6's "Plans you pay for") and then closes keeps
being charged, and can no longer sign in to stop it; at day 14 the wipe blanks them as payer, after which only support or Stripe
can act. Put it to the owner in chat (no new drawing needed unless he wants one), flexible option recommended per AGENCY_RULES
2026-12-07:
- **Recommended:** closing stops each such plan renewing, exactly as **Stop renewing** does (reason `payer_stopped`, the owners
  emailed), the close screen lists them as one line each ("{team}'s plan won't renew on your card; paid through {date}"), and
  undo puts them back renewing (the engine's keep path, recorded in the closure snapshot like the owned plan).
- *Alternative:* leave them renewing, and the close screen warns and points at Plans you pay for first.
Record the ruling in §16 and the PM brief before building it.

## Step 2 — build Stage 4 to the approved drawing
- The route (POST, signed-in, two-step fresh code or password re-confirm, `closeAccountNow(…, 'app', …)`), and a GET (or a
  server read in the page) for the screen's lists. Refusals in one words module beside the engine's.
- The pages in the Account shell, from the shipped components the drawing names; the Account shell's own callout
  (`SecurityClient` `styles.callout`), not the admin kit's `PageNotice` (§12 note).
- Frame 8: after a close every session has ended, so the one action is **Back to sign in** (D4). In the app, land on sign-in.
- The Step 1 ruling, if it is the recommended one: the engine's plan step, the snapshot, undo, and tests beside
  `tests/unit/account-close.test.ts`.
- Layout: add each new screen to `scripts/layout-screens.mjs`, then `npm run check:layout -- --only=<them>` (never `--changed`:
  the dev server is shared).
- S2-3 (a ban of a paying owner warns and offers to end the plan) stays a support-console follow-up unless the owner says
  otherwise; don't build it here.

## Checks and reviews (before hand-off)
- Unit tests: `account-close.test.ts`, `two-step-part2.test.ts`, `app-store-no-plans-guard.test.ts`, and any guard the new route
  trips (`workspace-flip-guard`, `plan-reader-door-guard`, `possessive-guard`, `team-order-guard`; run them, don't guess).
- `npm run typecheck`, `npm run verify:changed`, `npm run lint:focused -- <files>`, `npm run check:spelling`.
- `/design` on the built screens against the drawing, then `/review` (high-risk: auth, two-step, the close engine, Stripe through
  the plan step), then **`/legal`** (the close screen's words carry Privacy §11 and the head-coach step-in line) and
  **`/accounting`** (the Step 1 plan stop, and the owned plan's words). Offer `/docs` (help articles are Stage 7's; say so).
- Plan: tick the §13 Stage 4 line with what was built, the Step 1 ruling in §16, the PM brief, the board's close-my-account line
  (targeted replace, never re-stringify; `next` ≤200 characters, others ≤400), and add Stage 4's screens to the Stage 7 walk list.

## Standing rules
- Production data: counts and schema only, never rows that hold a person's information (AGENCY_RULES 2026-11-18).
- Any migration is a `/dba` call, **dev only**; nothing goes to production.
- No commit without the owner's yes: ask once, at the end, naming the files. Explicit pathspecs; re-check the branch is `dev`;
  `git show --stat HEAD` after. Other sessions' files sit uncommitted in this working copy — never stage them, and if the index
  already holds staged files that are not yours, wait for that session to commit first. No co-author footer.
- Pushing: check for a release freeze (AGENCY_RULES 2026-12-09) and ask; push only on the owner's yes.
- The dev server: leave it running; this adds files, so say a restart is needed before the owner tries it.
- Speak to the owner in product-owner language.
