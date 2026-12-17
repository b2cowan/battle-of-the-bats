# Close my account — S3-6, S3-7 and S3-8: the payer keeps their own billing, no second trial, support's transfer ends the plan

Written 2026-12-14 for a fresh session. Plan of record: [CLOSE_MY_ACCOUNT_PLAN.md](../archive/CLOSE_MY_ACCOUNT_PLAN.md). Read §2 ruling 6,
§6.2, the §13 Stage 3 lines, and in §16: "Stage 3 B and C build", "Stage 3 B/C review", "Owner asks from the Stage 3 B/C
review" (S3-6 to S3-8, **ruled as recommended 2026-12-14**) and "Carried, low". Then read the three reviews these rest on:
- `/legal`: [CLOSE_MY_ACCOUNT_STAGE3_BC_REVIEW.md](../../agents/legal/CLOSE_MY_ACCOUNT_STAGE3_BC_REVIEW.md) (the must-fix S3-6 answers)
- `/accounting`: [CLOSE_MY_ACCOUNT_STAGE3_BUILD_REVIEW.md](../../agents/accounting/CLOSE_MY_ACCOUNT_STAGE3_BUILD_REVIEW.md) and
  [CLOSE_MY_ACCOUNT_STAGE3_HANDOVER_BILLING_REVIEW.md](../../agents/accounting/CLOSE_MY_ACCOUNT_STAGE3_HANDOVER_BILLING_REVIEW.md)

PM brief: [CLOSE_MY_ACCOUNT_PM_BRIEF.md](../archive/CLOSE_MY_ACCOUNT_PM_BRIEF.md). Commits so far: Stage 1 `a85d042da`, Stage 2 `a60e722b0`,
Stage 3 A and D `c33ec54a3`, **Stage 3 B and C `20d6f707d`** (the hand-over, the step-in, the payer gate). Copy B/C's shapes —
`lib/team-payer.ts` / `lib/team-payer-server.ts` (who pays, the gate), `lib/team-handover.ts` / `-server.ts` (the hand-over's
write order and checks), `lib/plan-ending.ts` (`scheduleEnding`, `HANDED_OVER_REASON`) — don't reinvent them.

## The rulings (owner, 2026-12-14, all as recommended)
- **S3-6 (a `/legal` must-fix before PRODUCTION).** The Terms in force say only owners buy, change or cancel (§3), invoices are
  always on your billing page (§6), and renewal notices go to the account owner (§8). After a hand-over the payer is no longer an
  owner and has no billing page. **Ruled: the product gives the payer back a route to their own invoices and to cancel. The
  Terms are NOT changed.** This also closes the gap the owner accepted at Stage 3 B ("the old owner's invoices": accepted for
  now, recorded).
- **S3-7. No free trial on a team that was already paid for.** Taking a handed-over team up on the new owner's own card makes a
  new Stripe customer, so today's checkout gives them a fresh trial.
- **S3-8. Support's ownership transfer ends the plan the way a hand-over does.** Today a payer who stops being owner any other way
  keeps a plan renewing on their card that nobody can stop in the app — and the Stage 3 payer gate now locks the new owner out of it.

## What the code already says (verified 2026-12-14; open the lines before you build on them)
- **The personal Account area exists**: `app/(consumer)/account/` (`page.tsx`, `security`, `notifications`, `appearance`, `help`,
  `get-the-app`), reached from both coach navs' account entry (`/account?back=…`) and the admin menus. It is per person, not per
  organization, so it survives the payer leaving the team's staff. **This is the recommended home for S3-6** (see Step 1).
- **The payer** is `team_workspaces.billing_owner_user_id`; `personPaysFor` / `payerGateRefusal` in `lib/team-payer.ts` decide
  when a person pays (team_direct always; club-paid never; free time only with a Stripe customer). `readTeamPayerView` (in
  `-server`) only answers for `team_direct`. A workspace org's `organizations.stripe_customer_id` mirrors the payer's customer.
- **The Stripe billing portal** route is `app/api/billing/portal/route.ts`: owner-role gated, then payer-gated (Stage 3). Check
  which portal configuration it opens and whether that configuration lets the person **switch plans** — a payer who no longer owns
  the team must see invoices, the card and cancel, and must not change what the team runs on.
- **Trial today** (`app/api/billing/create-team-checkout/route.ts` ~275-292): `trialDays` is withheld for Keep Premium and for a
  customer that ever held a subscription (`hadSubscriptionBefore`). A brand-new customer always gets it. Nothing looks at the
  **team**. Find a team-level signal that the workspace was paid for before (a stored subscription id on `team_workspaces`, the
  plan-ending record with `handed_over` / `account_closed`, the platform audit) — decide from the dev snapshot / live
  `information_schema`, never from migration files. If no signal exists without a column, that is a `/dba` call, **dev only**.
- **The transfer route** is `app/api/platform-admin/orgs/[id]/transfer-ownership/route.ts` (120 lines). It promotes the chosen
  member to `owner` (clearing waiting role and level limit), starts two-step grace, demotes **every** previous owner to `admin`,
  and writes one platform audit row. On a coach team's workspace org it:
  - does **not** move `team_workspaces.primary_owner_user_id` (six places read it, plan §6.2) — a transferred coach team keeps
    pointing at the old owner;
  - demotes the old owner to `admin`, where Stage 3 B demotes to `coach` (check what `admin` means in a coach workspace before
    choosing; the hand-over's `coach` is the ruled shape for a team);
  - runs none of the hand-over's checks: the target's **one paid team** (`getActiveOwnedTeamWorkspace`), the
    `team_workspaces_one_free_time_portal_per_coach` index, the target being an active member;
  - leaves the plan renewing on the old payer's card.
  For a **club** org nothing changes: S3-8 is about coach team workspaces only.

## Step 1 — the payer's place: one drawing, then the owner rules (no code before this)
S3-6 adds a screen, and the standing rule is that a new screen is drawn and approved first
(`memory/feedback_build_to_approved_mockups.md`; drawings are Claude Artifacts at true size, run through `/design` before
hand-off; walk-and-drawing rules in `memory/feedback_mockups_as_claude_artifacts.md`). Draw it from the shipped Account page's
components, phone and desktop:
- **Recommended shape:** a "Plans you pay for" section on the Account page, shown **only** when the person pays for a coach team
  plan they do **not** own (owners keep the plan page they have today — one way to do a thing). Each row: the team's name, "Paid
  through {date}" or "Renews {date}", "won't renew" when set, and one action that opens the Stripe billing portal **on their own
  customer** for invoices, the card and cancel. After the plan ends, the row stays as long as there are invoices to read
  (§6's "always").
- **Asks to put to the owner in the drawing** (flexible option recommended, per AGENCY_RULES 2026-12-07):
  1. Should the payer also get **Keep my plan** (renew a team they handed over)? Recommended: **not offered** — S3-1 ruled that the
     new owner takes the plan up on their own card; a payer who wants to keep paying can say so to support. Alternative: offer it.
  2. Should the row name the **new owner**? Recommended: yes, by the name the team shows ("{name} owns this team now").
- Update the PM brief with the drawing's outcome once ruled.

## Step 2 — build S3-6 to the approved drawing
- A read for "plans this person pays for and does not own" (team_direct workspaces where `billing_owner_user_id` = them and they
  hold no active `owner` role in the workspace org). Read staff seats through the `lib/coach-membership.ts` helpers (the
  projection guard fails a direct read).
- A portal route (or a mode of the existing one) that opens the portal for **the caller's own customer only**: the workspace's
  customer must belong to the caller as payer; refuse with the payer-gate's words otherwise. No plan switching for a non-owner
  payer (a separate portal configuration if needed — that is a `/billing` check).
- Words go into `TEAM_PAYER_WORDS` (one home), to the single `/marketing` pass later.
- The plan page's "Whose card it is" note for the new owner should now point the payer at their Account page (one sentence).

## Step 3 — build S3-7
- In the team checkout, withhold the trial when the workspace was paid for before (the signal found above), in addition to the
  existing two cases. Comment why (S3-7, owner 2026-12-14). Add a unit test for: handed-over team + brand-new customer → no
  trial; a never-paid team + new customer → trial as today; Keep Premium unchanged.

## Step 4 — build S3-8
- In the transfer route, when the org is a coach team's workspace (`team_workspaces.organization_id`): run the hand-over's checks
  on the target, move `primary_owner_user_id`, demote the old owner(s) to `coach` (unless `admin` turns out to be right — say so),
  and if the workspace runs a coach-paid plan whose payer is an outgoing owner, end it with `scheduleEnding` and
  `HANDED_OVER_REASON` (door `operator`), keeping the old Stripe ids in the audit exactly as Stage 3 B does. Prefer calling the
  Stage 3 B pieces over copying them. Club orgs: unchanged.
- The support console's transfer window says what will happen to the plan before the code is asked for (one line; the plan's
  paid-through date when there is one).
- **Older transfers:** count, on dev and on production (**counts only, never rows**), coach workspaces whose payer is not an
  active owner and whose plan still renews. Report the numbers; if production is non-zero, that is an owner ask (end them, or
  support writes to each payer), not something to fix from this session.

## Checks and reviews (before hand-off)
- Unit tests beside `tests/unit/team-payer.test.ts` / `team-handover.test.ts`; the guards `workspace-flip-guard`,
  `coach-membership-projection-guard`, `one-window-stage2-guard`, `support-console-stage5-guard` (its count moves when the
  console's routes change).
- `npm run typecheck`, `npm run verify:changed`, `npm run lint:focused -- <files>`; `npm run check:layout -- --only=<the Account
  screen and the support console's transfer screen>` (never `--changed`, the dev server is shared).
- `/review` (high-risk: billing, Stripe, platform-admin), then **`/accounting`** (S3-7 changes what we charge; S3-6 changes who
  reads our invoices), **`/billing`** (trial rule, portal configuration), **`/legal`** (confirm S3-6 closes its must-fix with no
  Terms change, and the Account section's words). Offer `/docs`.
- Plan: tick S3-6 to S3-8 in §16 with what was built; the PM brief; the board's close-my-account line (targeted replace, never
  re-stringify; `next` ≤200 characters, others ≤400). **The Stage 7 walk** already lists the Stage 3 B/C checks — add the payer's
  Account section, the no-trial take-up and a support transfer of a coach team to that list.

## Standing rules
- Production data: counts and schema only, never rows that hold a person's information (AGENCY_RULES 2026-11-18).
- Any migration is a `/dba` call, **dev only**; nothing goes to production.
- No commit without the owner's yes: ask once, at the end, naming the files. Explicit pathspecs; re-check the branch is `dev`;
  `git show --stat HEAD` after. Other sessions' files sit uncommitted in this working copy — never stage them, and if the index
  already holds staged files that are not yours, wait for that session to commit first. No co-author footer.
- Pushing: ask whether the One App A2 walk on staging is done; if not, commit locally only.
- The dev server: leave it running; if this adds files, say a restart is needed before the owner tries it.
- Speak to the owner in product-owner language.
