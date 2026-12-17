# Close my account — Stage 3 B and C build: a paid coach team changes hands

Written 2026-12-14 for a fresh session. Plan of record: [CLOSE_MY_ACCOUNT_PLAN.md](../archive/CLOSE_MY_ACCOUNT_PLAN.md). Read §2 ruling 6,
§6.2 whole (including both "Settled at Stage 1" parts), the §13 Stage 3 lines, and in §16 "Stage 3 asks — ALL RULED",
"Stage 3 A review" and "Found, not asked". Also read the `/accounting` review it rests on,
[CLOSE_MY_ACCOUNT_STAGE3_HANDOVER_BILLING_REVIEW.md](../../agents/accounting/CLOSE_MY_ACCOUNT_STAGE3_HANDOVER_BILLING_REVIEW.md),
and the Stage 3 prompt's §B and §C ([CLOSE_MY_ACCOUNT_STAGE3_BUILD_PROMPT.md](CLOSE_MY_ACCOUNT_STAGE3_BUILD_PROMPT.md)).
PM brief: [CLOSE_MY_ACCOUNT_PM_BRIEF.md](../archive/CLOSE_MY_ACCOUNT_PM_BRIEF.md). Drawing: https://claude.ai/artifact/F6TcVYaNjU9LHhDSnjXtkr
(frame **6b**; local copy `CLOSE_MY_ACCOUNT_DRAWING_BRIEF.html`).

Commits so far: Stage 1 `a85d042da`, Stage 2 `a60e722b0` (the close engine), **Stage 3 A and D `c33ec54a3`** (an owner makes an
active admin a co-owner: `lib/co-owner.ts`, `app/api/admin/members/[memberId]/co-owner/route.ts`,
`components/admin/kit/club/MakeCoOwnerDialog.tsx`; the sole-owner refusal's `waysOut`). Copy A's shapes; don't reinvent them.

## The rulings this builds on (2026-12-14, all as recommended)
- **S3-1, the plan follows the person who paid.** A handover moves the team at once: the workspace organization's `owner`
  role and `team_workspaces.primary_owner_user_id`. It does **not** move `billing_owner_user_id`, which stays on the payer
  until the new owner pays with their own card (the checkout already writes it). The plan is set not to renew by the plan
  page's own cancel path: paid through its date, no refund, no proration. The old card is never charged again. "Keep my
  plan" on a plan ended by a handover or a close is refused to everyone but the payer. After the date the team is a free
  team, and the new owner takes the plan up with their **own** card, on their own Stripe customer with their own invoices.
- **S3-2 (C), undo.** The head coach who was made owner **stays an owner** (two owners). `primary_owner_user_id` goes back to
  the returning person, and Keep my plan renews on their card, as Stage 2 already does.
- **S3-3 (C), several head coaches.** The **longest-serving** active head coach (earliest staff seat) becomes owner.
- **S3-4 (B), the old owner after handing over.** They stay on the team's staff with their coaching role unchanged, and stop
  being an owner (their organization role goes `owner` → `coach`, so plan & billing closes to them).
- **S3-5, tell the club's other owners about a new co-owner.** An email to every other active, reachable owner when A
  promotes someone. It is a new logged kind.

## What the code already says (verified 2026-12-14; open the lines before you build on them)
- **A team's staff are already members of its organization**, with role `coach` and status `active`
  (`lib/assistant-invites.ts` `acceptInviteRow`, ~541-607). A handover changes a role; it never adds a membership. The
  team is `team_workspaces.rep_team_id`; staff are `rep_team_staff_memberships` (`coach_role` `head_coach | assistant_coach`,
  `status` `active | revoked`). There can be **several head coaches** (`countActiveHeadCoaches`, `lib/coach-membership.ts`
  ~590), and the workspace's owner is seeded as one (`lib/team-workspace-provisioning.ts` ~364).
- **The billing gates read the organization ROLE `owner`** (`lib/coach-billing-access.ts`, `components/billing/BillingBody.tsx`,
  the coaches layout, `/api/billing/cancel/*`, `/api/billing/portal`). Six other places read `primary_owner_user_id` (plan
  §6.2 lists them). **One paid team per person** is `getActiveOwnedTeamWorkspace` (`lib/team-workspace-owned.ts`), on
  `primary_owner_user_id` only; nothing checks it for a handover today. There is also the partial unique index
  `team_workspaces_one_free_time_portal_per_coach`.
- **The Stripe customer is the buyer's own** (`lib/team-checkout-customer.ts`: found by a portal they are the billing owner of,
  then `metadata.ownerUserId`, else created with their name and address). The card is the subscription's default method.
  `keepEnding` (`lib/plan-ending.ts`) only clears the cancel. `POST /api/billing/portal` opens Stripe's portal on
  `auth.org.stripeCustomerId` for anyone with the `billing` capability (the owner role). `buyerOfStripeCustomer`
  (`lib/billing-location-server.ts` ~423-452) reads `billing_owner_user_id` first for the tax record.
- **Two-step:** a coach's team workspace is never a required seat (`seatTwoStepRequirement` returns `none`), so a coach made
  owner starts no grace. Still route it through `roleChangeStartsGrace`/`startTwoStepGrace` and list the site in
  `SEAT_STARTS` (`tests/unit/two-step-part3.test.ts`), as A did.
- **The close engine** (`lib/account-close.ts`): RECORD computes the plans to end before ACT (`isCoachPaidPlanToEnd`: coach-paid
  `team_direct` + `independent` + one active owner), and ACT is all-or-nothing by compensation (`rollBackClose`).
  `clearOwnerSeats` nulls only the columns that still name the wiped person.

## What to build

### B · The owner hands a paid coach team to one of its coaches
- A route and its pure logic. Keep the logic in a lib with every step injected, like `lib/account-close.ts`, so an in-memory
  test runs it.
- **The caller** is an active owner of a `team_workspace` organization.
- **The target** is an active staff member of that team with an active `coach` membership in the organization. Refuse:
  - the caller themself;
  - a revoked seat;
  - someone not on the team;
  - an account with an open closure (`hasOpenClosure`) or one that can't be reached (`accountIsReachable`);
  - a coach who already owns another live paid team. Say so in the words: one paid team per person. Also handle the
    free-time index.
  
  Then `requireFreshCode`, after every check and before the first write.
- **Order of the writes, so the team is never without an owner:**
  1. Promote the target `coach` → `owner`, conditional on the row still being active `coach`.
  2. Set `primary_owner_user_id` to the target, conditional on it still naming the caller.
  3. Demote the caller `owner` → `coach`. Their staff seat is unchanged (S3-4).
  4. End the plan.
- **Ending the plan:** only for a coach-paid plan, decided the way `endCoachPlan` decides. Call `scheduleEnding`
  (door `owner`, the caller) with reason `handed_over`. Write the billing audit line. A refusal rolls back steps 1–3. A
  club-paid portal or a staff-comped plan changes hands with nothing to end; say what each case does.
- **Record** the old Stripe customer and subscription ids in the handover's audit payload. `/accounting` recommendation 5:
  they must stay findable after the new owner's checkout overwrites them.
- **Emails,** awaited and sent through `reachableEmail`. Each is a new kind, registered in `lib/email-kinds.ts`; bump the count
  in `tests/unit/support-console-stage5-guard.test.ts` with the reason.
  - The new owner: who handed it over, the paid-through date, and that to keep the paid plan after that date they take it
    up with their own card.
  - The old owner: the team is handed over, their card is not charged again, and the time already paid stays with the
    team and isn't refunded (`/accounting` must-fix 2's words).
- **The door. Disagree out loud first if you think otherwise.** The drawing shows it only on the close screen (6b, "Hand over
  to a coach"), which is Stage 4. Build the window to be reused, the way 6c was: a pick list of the team's active staff,
  then the code window.
  - If the window has no door until Stage 4, the owner can't walk B in this stage.
  - Recommended (flexible): also offer it now from the team's Staff page row for the owner.
  - That is a new door, so **ask the owner** before building it, and the product-manager UX summary comes first
    (AGENCY_RULES).
  - A screen change runs `npm run check:layout -- --only=<its screens>`. Add a layout screen the way A added
    `admin-org-members-co-owner` in `scripts/layout-screens.mjs`.

### The four `/accounting` must-fixes (they ship with B and C, not after)
1. **The card and invoices belong to the payer.** On a `team_workspace`, `POST /api/billing/portal` and the plan page's card
   and invoice panels open only for the billing owner (`billing_owner_user_id` = the viewer). A null billing owner refuses.
   The new owner sees a fact in its place, for example "The card and invoices are {payer}'s until you take the plan up with
   your own card". Run these words past `/marketing` once. Clubs are unchanged: their customer is the organization's.
   ⚠ Inside the store app these panels are already hidden (`tests/unit/app-store-no-plans-guard.test.ts`); keep it so.
2. **The handover and C use the existing cancel path,** and the screens and emails say plainly that the plan won't renew and
   the paid time isn't refunded.
3. **Keep my plan is refused to everyone but the payer** when the waiting ending's reason is `handed_over` or
   `account_closed`. Put the rule in `lib/plan-ending.ts`, pure, so every door (`/api/billing/cancel/keep`, staff, the
   close's undo) asks it. The undo passes: door `system`, the payer. Test it.
4. **No second live plan.** The new owner's purchase never starts a second subscription while the old one is still
   running.
   - Read the pick-up paths: reactivation in `lib/team-checkout.ts`, Keep Premium in `lib/portal-keep-premium.ts`, and
     `create-team-checkout`, which refuses `portal_exists` through `getActiveOwnedTeamWorkspace`.
   - Make sure that after the date the new owner can take the plan up, on a **new** Stripe customer, and becomes the
     billing owner.
   - Before the date, refuse in words: "You can take the plan up on {date}". Starting their own plan on the paid-through
     date, with no gap, is a later improvement and **not** ruled; don't build it.
- Also **recommendation 6**, small enough to do here: at the old owner's wipe, `moveStripeCustomerEmails`
  (`lib/account-close-server.ts`) **blanks** the email of a customer whose team was handed over, rather than moving it to
  the new owner. Otherwise the new owner gets Stripe mail addressed to the old owner.

### C · The head coach steps in when the owner closes without handing over
- Inside `closeAccount`'s ACT block, after the re-count and before the ban, for each team workspace the closing person owns
  that has other active staff:
  1. Pick the longest-serving active head coach other than the closer (S3-3), with an active `coach` membership in the
     organization and a reachable account with no open closure.
  2. Promote them to `owner` and set `primary_owner_user_id`.
  3. No such person → nothing is promoted, and support acts through today's doors.
- **Record the promotions in the snapshot before acting** (organization, person, the previous `primary_owner_user_id`), so
  that:
  - `rollBackClose` demotes them and puts the column back. This is all or nothing: a close that rolls back takes the
    promotion back.
  - **undo** (S3-2) leaves the role but puts `primary_owner_user_id` back, conditional on it still naming the head coach.
- ⚠ **Order against the plan ending.** RECORD already chose the plans to end (one active owner) before the promotion, so the
  plan is still set not to renew with reason `account_closed`, and must-fix 3 stops the head coach restarting it. Keep it
  that way, and test it.
- **The head coach's email** says: {closer} closed their account; you now own {team}; the plan won't renew and is paid
  through {date}; take it up with your own card to keep it. Send it best effort, **after** the close email. It must not
  roll a close back.
- Add the new steps to `CloseDeps`, and extend the in-memory world in `tests/unit/account-close.test.ts`.

### S3-5 · The other owners' notice (in A's route)
- In `app/api/admin/members/[memberId]/co-owner/route.ts`, after 13c: one email to every **other** active owner, through
  `reachableEmail`, awaited, best effort. "{owner} made {admin} a co-owner of {club}".
- New logged kind, plus the count bump. `/legal` read it as a CASL service message, on condition that it never names a
  plan, price or offer.

## Words that change elsewhere (record them for Stage 4; don't build Stage 4 here)
- Drawing 6b's handover row says "Pick a coach to become the owner **and billing owner**. **The plan carries on with them.**"
  Under S3-1 that is untrue. The billing owner does not move; the plan runs to its date, and then the new owner takes it up
  with their own card. Put the correction in §13's Stage 4 line and in §15.

## Tests (test 7's B and C half, plan §10)
- **B's refusals:** each of the target cases above, the caller not an owner, and a club organization.
- **B's writes:** the order; nobody is ever ownerless; the billing owner is untouched; a refused plan end rolls everything
  back.
- **The gates:** Keep my plan is refused for a non-payer on `handed_over` and `account_closed`, and allowed for the undo;
  the billing portal is refused for a non-payer on a team workspace.
- **C:** the earliest head coach is promoted; none is promoted when the closer is the only head coach or there is no
  other staff; a failed close takes the promotion back; undo keeps the role and restores the column.
- **Lists to update:**
  - `FRESH_CODE_DOORS` in `tests/unit/two-step-part2.test.ts`: B's route.
  - `SEAT_STARTS` in `two-step-part3.test.ts`: B's route and the engine's promotion site.
- **Guards that will trip, so expect them:**
  - `workspace-flip-guard` (a new reader of the workspace row);
  - `plan-reader-door-guard` (don't read `plan_id` raw; A dropped it from a select for this);
  - `possessive-guard` (use `possessive()`);
  - `support-console-stage5-guard` (kinds count);
  - `account-close-senders` (a sender by account must ask `reachableEmail`);
  - the Amplify un-awaited-send guard.

## Database
No migration is expected: `billing_retention_intents.reason` is text, and A needed none. If one turns out to be needed, it
is a `/dba` call:
- the next free number, **dev only**;
- the dictionary and `npm run refresh:snapshots` in the same change.

Nothing goes to production.

## Standing rules
- **Production data: counts and schema only, never rows that hold a person's information** (AGENCY_RULES 2026-11-18).
- **Disagree out loud first** (AGENCY_RULES). Argue from the code, not from this prompt: it was right about the card and
  wrong about which test file holds the two-step list.
- **The product-manager UX summary comes before any code.**
- **No commit without the owner's yes.**
  - Ask once, at the end, naming the files.
  - Use explicit pathspecs.
  - Re-check that the branch is `dev`.
  - Run `git show --stat HEAD` after.
  - Another session's online-payments files sit uncommitted in this working copy; never stage them.
  - No co-author footer.
- **Pushing:** Stage 1, Stage 2 and `c33ec54a3` are held for the One App A2 walk on staging. Ask whether it is done; if not,
  commit locally only.
- **The dev server:** leave it running.
  - ⚠ `check:layout --changed` sweeps every screen (~392) once a shared kit file is touched. Use `--only=` on the dev
    server.
  - On the Members table the cells' text runs together, so a word-boundary locator fails; match cells with `td:text-is`.
  - If every page answers 500 ("Jest worker … exceptions"), use AGENTS.md's stop, clear `.next`, restart sequence.
- **Checks:**
  - `npm run verify:changed`. The baseline at A was six failing unit tests from other sessions' online-payments and
    schedule work. Anything naming your files is yours.
  - `NODE_OPTIONS=--max-old-space-size=8192 npx tsc --noEmit`.
  - `npm run lint:focused` on your files. One error in `ManageMemberDialog.tsx` (an `<a>` to `/account/security`) is older.
- **Before hand-off** (CLAUDE.md, not optional):
  - `/review`, high-risk: who owns and who pays for a team.
  - **`/accounting`**, which this changes: who is charged, and whose invoices.
  - **`/billing`**: plan-page gates and the portal gate.
  - **`/legal`**: the new emails, and handing a team's families' records to another coach.
  - Offer `/docs`: the coaches' help on Plan & billing and staff.
  - Apply what they find or record it as an owner question.
- **The board line `close-my-account`** in `docs/agents/strategy/OWNER_BRIEF_PROJECTS.json`:
  - It is hand-formatted: use a targeted replace and never re-stringify.
  - `next` is at most 200 characters; the other fields at most 400.
  - Replace text, never add to it.
- **The plan:** tick B and C in §13's Stage 3 lines.
- Use product-owner language in every message to the owner.

## Hand-off
In product-owner language:
- what an owner of a paid team can now do (hand it to a coach), where, and what each person is told;
- what happens when a paid team's owner closes without handing over: who becomes owner, who pays, and what undo does;
- what the new owner sees on Plan & billing before and after the paid-through date;
- anything found that changes Stage 4 (the close screens, 6b's words) or Stage 6 (the wipe);
- the checks and their results, and the `/review`, `/accounting`, `/billing` and `/legal` outcomes;
- the files not yet committed, and the owner questions.
