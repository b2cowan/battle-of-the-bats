# Close my account — Implementation Plan

> **Closed by the owner 2026-12-16** (live on production). This plan is a record; anything left over is a Chores line in `TODO.md`.

> **Status:** on the board (`close-my-account`). The drawing was approved and every ask ruled 2026-12-14 (§2, §16); the
> stage list is §13.
> **Created:** 2026-12-14 · **Branch:** dev · **Board:** `close-my-account` · **PM brief:** [CLOSE_MY_ACCOUNT_PM_BRIEF.md](CLOSE_MY_ACCOUNT_PM_BRIEF.md)
> **Spawned by:** the One app plan ([ONE_APP_PLAN.md](../active/ONE_APP_PLAN.md) §9, §10) and the A2 prompt
> ([ONE_APP_A2_ACCOUNT_AND_PLANS_PROMPT.md](../active/ONE_APP_A2_ACCOUNT_AND_PLANS_PROMPT.md), Part A). The go is the owner's ruling of
> 2026-12-14 ("Store app, Stage A0 reads ruled", top entry of `docs/agents/strategy/BUSINESS_DECISIONS.md`, item 2): a
> minimal "close my account", built **before the first Google Play closed-test upload**.

## 1. Goal

Any person can close their own account from inside the app (and the web), and a person who can no longer sign in can ask for
it on a public page. Closing ends their sign-in and every membership at once, keeps a 14-day undo, then wipes their contact
details for good. Where a club's own record needs a "who", a bare name stays on a closed-account placeholder and nothing else.
It keeps Privacy §11's promise ("ask us to close your account and delete your information, except the records the law makes
us keep", `lib/legal-documents/privacy/2026-12-11.md:530`; §9 `:378`), which today the product cannot keep for anyone: no
self-serve close exists, and 14 record links block deleting an account while 4 more are refused by a database guard.

Both stores require it (Apple 5.1.1(v): in the app, not an email flow; Google: in the app **and** a public web page;
`docs/agents/legal/APP_STORE_DUTIES_STAGE_A0.md` §3). One build serves the web and the app: the account screens are the same
pages in both (`app/(consumer)/account/`).

## PM Brief
See [CLOSE_MY_ACCOUNT_PM_BRIEF.md](CLOSE_MY_ACCOUNT_PM_BRIEF.md) (what a person sees, why, who, priority, success criteria).

## 2. Owner rulings, 2026-12-14 (four questions in the planning chat, then two from the drawing) — RULED

| # | Question | Ruled (2026-12-14) |
|---|---|---|
| 1 | A club's only owner closes their account | **Hand over in the product.** An owner may make one of the club's existing admins a co-owner themselves (confirmed with their two-step code, as adding an admin is), then close; or ask to delete the club with the existing deletion request. The close screen offers both. Same idea for a Premium coach team's owner. |
| 2 | At once or after a wait | **At once, with 14 days to undo.** Sign-in and every club membership end straight away. The confirmation email carries an undo link valid 14 days (it guards a mistaken or hijacked close). After 14 days contact details are wiped for good. |
| 3 | Unsettled money | **Warn, never block**, like the coaches portal's unsettled-money rule. |
| 4 | (Part B, context only) Plan & billing inside the app | Shows the plan as a fact, with no link. Not built here. |
| 5 | Where the door goes (drawing ask D2) | **One door: a "Close account" card, last on Sign-in & security.** No row on the Account page. Two doors to one screen is redundant, and this keeps closing out of everyone's way each time they open Account. |
| 6 | A paid Premium coach team's owner closes (Ask 1, §6.2) | **Closing never blocks and never sends anyone to the web; closing ends the team's plan by the cancel rule of 2026-10-31.** The plan does not renew, stays paid through its date, no refund; reopening inside the 14 days makes it renew again ("Keep my plan"). Handing over to another coach is **optional**, offered only when the team has other coaches. The owner's reason: the drawn screen read as "you can't close unless someone takes over", and the earlier plan let a closed account's card keep being charged with no way left to stop it. |

⚠ **Ruling 1 changes a standing rule, on purpose.** Today **only platform staff can hand out ownership**
(`app/api/platform-admin/orgs/[id]/transfer-ownership/route.ts`), and the invite route says so in a comment
(`app/api/admin/members/invite/route.ts:97-98`: "No club can hand out 'owner'; only support's ownership transfer can").
After this project an **owner** can promote one **existing, active admin** of their own club to co-owner. The invite route
still never creates an owner, and an admin still cannot promote anyone. The comment is updated in the same change.

⚠ **For a Premium workspace, ruling 1 touches a question nobody has ruled.** `BUSINESS_DECISIONS.md` 2026-11-20 ("The Premium
Coaches Portal has NO board seats") item 2 and its handoff (a) leave "how the ownership-transfer path behaves" unruled, and
record that no rule was written on purpose. §6.2 puts the exact shape to the owner as Ask 1, flexible option recommended.

## 3. What was read (census of 2026-12-14, dev database, counts only)

Production was not read. No row holding a person's information was read anywhere (AGENCY_RULES 2026-11-18). Each claim below
was opened in the file cited.

- **There is no profile table.** An account is `auth.users` plus per-user tables. **261 foreign keys point at `auth.users`**
  (the full list was dumped to the session scratchpad; the classification in §5 is built from it): **37 delete with the
  account (CASCADE), exactly 14 block it (NO ACTION), 210 blank themselves (SET NULL).** The 14 are `ACCOUNT_RECORD_LINKS`
  (`lib/member-account-keep.ts:43-58`); 4 of the 210 are `ACCOUNT_GUARDED_LINKS` (`:66-71`), blanked only if a database
  guard allows it, and it refuses.
- **No family, follower, scorekeeper or volunteer account ever holds a row in the 14 + 4.** Settled at Stage 1: the only
  writer of `rep_player_documents` is `createRepPlayerDocument` (`lib/db.ts:10939`), called only by the coach route
  (`app/api/coaches/[orgSlug]/teams/[teamId]/roster/[playerId]/documents/route.ts`) and the club-admin route
  (`app/api/admin/rep-teams/teams/[teamId]/players/[playerId]/documents/route.ts`), both with the staff member's id; no SQL
  function inserts there. A family's file goes to `club_form_files` (`lib/club-form-family.ts:80-97`), which has no uploader
  column. Club staff and coaches
  who touched money, documents or league email do: on dev `accounting_entries.created_by` 1,499 rows across 17 people,
  `rep_team_expenses` 99 across 7, `rep_dues_credits` 111 across 4.
- **Rows that carry a copy of contact details** survive an account delete (the key blanks, the copy stays): `club_helpers`
  (email, first and last name), `league_team_coaches` (name, email), `family_links.invited_email` / `claimed_email`. And
  `family_links.user_id` going null **strands the parent's link**.
- **Append-only legal records survive on purpose:** `legal_acceptances` (carries `user_email`; a trigger allows only
  `user_id` to become null; kept six years, `DATA_DICTIONARY.md:982-988`), `preview_claim_records`;
  `payments_terms_agreements.user_id` and `platform_charge_tax_records.user_id` have **no foreign key**.
- **Dangling uuids with no foreign key** (nothing blanks them): `basic_coach_team_{announcements,events,fees,players}.created_by_user_id`,
  `tournament_roster_players.created_by_user_id`, `teams.checked_in_by_user_id` (+ `checked_in_by_name`),
  `club_group_email_recipients.user_id`, `feedback_submissions.user_id`, `error_events.user_id`,
  `org_site_notices.posted_by_user_id`, and others the Stage 1 test finds.
- **Machinery that exists:** the club deletion request (`app/api/admin/org/request-deletion/route.ts`,
  `lib/org-deletion-requests.ts`, the window `components/billing/DeletionRequest.tsx`); staff "Delete this person", which
  refuses on records (`app/api/platform-admin/users/[id]/delete/route.ts:48-62`, deleteUser `:79`); ban
  (`…/users/[id]/ban/route.ts`, 87,600 hours); sign-out (`lib/auth.ts:90-115`, removes this device's `push_subscriptions` row,
  then signs out globally). **There is no soft delete anywhere**, so this project introduces the first.
- **Scheduling is pg_cron calling an app route.** `public.app_cron_http_tick(job, path)` (migration 183, carrying a one-use
  receipt since 502) is called by `cron.schedule(...)` in migrations 395, 408, 422, 470 (hourly) and 504 (nightly). The model
  to copy is **migration 504 + `app/api/platform-admin/invitation-sweep-nightly/route.ts`** (`scheduledCall`, then the sweep
  in `lib/invitation-sweep.ts`, then a platform audit line; the route also accepts a person with `run_jobs` by hand, which is
  how the walk runs it on dev). The closures table took **645** at build (642 to 644 had gone to other work).
- **The 261 split (Stage 1):** 251 keys in `public` (in the snapshots) + 10 in the sign-in service's own `auth` schema
  (identities, sessions, MFA factors and recovery codes, one-time tokens, OAuth, webauthn; `scim_users` is the one SET NULL),
  read live on dev 2026-12-14. Every off-schema key in `public` points at `auth.users` (251 of 251).

## 4. What "close" does, in two moments

**Moment 1 — at once, and reversible for 14 days** ("closed, can be reopened"). Nothing is deleted in this moment except what
costs nothing to recreate.

| Thing | At once |
|---|---|
| Sign-in | The account is banned (the existing ban lever) and every session ends everywhere. Their email stays on the account during the 14 days, so the same address cannot open a second account in that window; undo is the way back. |
| Club memberships (`organization_members`) | `status` → `suspended` (a value the column already allows; every reader of a club filters `active`, `DATA_DICTIONARY.md:61, 278, 310`). |
| Team staff seats (`rep_team_staff_memberships`) | `status` → `revoked`. Free coach teams (`basic_coach_team_users`) → `removed` (the column's "not-yet-wired soft-revoke lever", `DATA_DICTIONARY.md:3231`). |
| Family connections (`family_links`) | `status` → `revoked` (their own side only; the child's other guardians are untouched). |
| Everything that would still mail or buzz them | Settings kept for the 14 days (undo costs nothing); every sender skips a closed account: most through the rows the close switches off, the rest through one check (§17, Stage 2 census). |
| Alert addresses | **Removed at once, not held**: every web push subscription row of theirs; later the native alert addresses and Firebase's installation record (§9). Undo costs the person one re-allow at next sign-in. |
| What was changed | One row, `account_closures` (§7): state, when, undo-link hash, and a snapshot of every row's previous status, so undo restores exactly what was suspended; for a paid coach team it also records that closing set the plan not to renew (§6.2), so undo can run "Keep my plan". |

**Moment 2 — day 14, for good** (a nightly job, §8).
- **Email, name and sign-in details are wiped.** The kept account (if any, §6.4) gets an unusable placeholder email, a random
  password, no identities, no two-step factors or backup codes, a permanent ban, and **only a display name**.
- Suspended memberships, revoked seats, revoked family links and removed team memberships are **deleted**; solo free teams the
  person was the only member of go with them (`cleanupBasicCoachTeamsForUserDeletion`, `lib/basic-coach-teams.ts:1768`; it
  runs at day 14, never at close, because undo must be possible).
- Their own contact-detail rows are scrubbed (§5 "scrub").
- The closure row keeps its dated line ("closed on, wiped on") and **no contact detail** (§7).

### 4.1 What each kind of person sees on the close screen

Words are `/marketing`'s and `/legal`'s (§11). What the screen must convey, per kind:

| Kind | Removed | Kept, and why |
|---|---|---|
| **Family** (signed in, linked to a child) | Sign-in, their contact details, notification settings, alert addresses, calendar link, chat membership. | Nothing of theirs on a club's records, except an attendance or money line the club keeps about the **child** (keyed to the player, not to the account: `rep_player_dues_installments`, `family_payment_handoffs`). The screen says: closing does not cancel what is owed (warning, §9.1) and the club still holds your child's records. |
| **Follower with an account** | Sign-in, follows, alert settings, alert addresses. | Nothing. |
| **Follower with no account** | Nothing to close: follows live on the phone and the alert address has no account column (`fan_push_subscriptions`). The close page says "you don't have an account; turn off alerts on this phone" and the sign-out path already removes the address. | — |
| **Free coach** (Basic Coaches Portal) | Sign-in, team membership; a team they were the only member of is deleted at day 14 (with its players, events, fees and announcements). A team with other members stays. | A team's own records that name them as author (the no-foreign-key `created_by_user_id` columns, §5) keep a bare id with no name. |
| **Premium coach** | Sign-in, team staff seat. | A team with other staff carries on. Handing over the owner and billing owner is optional; without it the team's plan stops renewing (§2 ruling 6, §6.2). |
| **Club staff** (admin, treasurer, registrar, league roles, coach with a club row) | Sign-in, every club membership, alert addresses. | **A bare name** on every record that names them as who did it (money entries, documents, sent emails, §6.4). The screen lists which kinds of record, as counts, never rows. |
| **Scorekeeper / official / volunteer** (`organization_members` role `official`/`staff`, `club_helpers`) | Sign-in, memberships. | The scoring and helper history the club keeps (`games.score_submitted_by_user_id`, `club_helpers.joined_by`) shows a bare name or nothing. |
| **Club owner** | Same as staff, after the sole-owner rule (§6.1). | Same as staff. |

A person who is several things at once (a coach who is also a parent) sees **one** screen listing everything that ends, each
as one line, because closing ends the account, not one role.

## 5. The per-table classification (the heart of the guard test, §10)

Every one of the 261 foreign keys to `auth.users` has exactly one verdict in `lib/account-close-plan.ts` (sibling of
`lib/member-account-keep.ts`; pure, no database), beside the columns without a key. **Built at Stage 1** with
`tests/unit/account-close-plan.test.ts`: a new key nobody classified fails the build, as does a verdict for a key that is
gone, a verdict that disagrees with the key's ON DELETE rule, and an unkeyed person-shaped uuid column not listed.

| Verdict | Meaning | Count (of 251 in `public`) and which |
|---|---|---|
| `sign-in` | The sign-in itself: sessions end at close, the rest goes at wipe | **4** two-step tables (`two_step_backup_codes`, `two_step_code_uses`, `two_step_grace`, `two_step_owner_resets`), plus the **10** `auth.*` keys (`AUTH_SCHEMA_LINKS`; outside the snapshots, so held as a list). |
| `suspend-then-delete` | Status flips at close (in the snapshot, so undo restores it); row deleted at wipe in both end states | **5**: `organization_members` → `suspended`, `rep_team_staff_memberships` → `revoked`, `basic_coach_team_users` → `removed`, `family_links` (own side) → `revoked`, `chat_room_members` → `removed`. `family_links.user_id` is SET NULL in the database, so the engine deletes it rather than letting it blank (the stranded-parent bug). |
| `delete-at-close` | Gone at close, not restored by undo: things that would keep reaching or acting for a closed person | **3**: `push_subscriptions` (ruled), `family_calendar_feeds` (a live feed of a child's schedule must stop serving), `assistant_invite_tokens` (a closed person's outstanding invitations stop working). |
| `delete-at-wipe` | Kept through the 14 days so undo costs nothing (senders skip a closed account meanwhile, Stage 2); deleted at wipe in both end states | **15**: notifications and all four notification/alert setting tables, `user_preferences`, `user_hidden_workspaces`, `user_marketing_opt_outs` (§11 k), `fan_follows`, `fan_alert_prefs`, `billing_locations`, `bank_check_drafts`, `policy_notice_sends`, `platform_user_notes` (our staff's notes: `/legal` §11 d), and their own chat reactions and poll votes. |
| `scrub` | The row keeps a copy of their own contact details; the copy is cleared at wipe | **3** keys: `family_invitations.used_by_user_id` (email), `club_helpers.user_id` (email, names; only a row the person made themselves, §11 a), `games.score_submitted_by_user_id` (the scorekeeper's copied address). Plus `family_links`' two address copies and `feedback_submissions` (`SCRUB_COPIES`). ⚠ Corrected at Stage 1: `photo_send_refusals` holds no contact copy (`blank`); `family_consents` is the consent ledger, CASL proof with a required address (`legal-record`); `error_events` deletes itself at 30 days. |
| `keep-as-who` | A record names them and the database refuses to lose it | **18** = the 14 `ACCOUNT_RECORD_LINKS` + the 4 `ACCOUNT_GUARDED_LINKS`, **imported** from `lib/member-account-keep.ts`, not restated (§6.4). |
| `keeps-account` | A money record, or the season's record of who coached, names them; the database would let it go, but ruling C counts it as naming them (review 2026-12-14) | **40**: dues payments and payouts, money in, payables, allocation credits and installments sent, refund adjustments, sponsor invoices and payments, event payments and refunds, team bill payments, family payment hand-offs, online-payment decisions and refunds, fiscal-year reopenings, payment-account connections, bank checks and books, tournament team payments, fee and price changes, and `rep_team_coaches`. With keep-as-who these are `END_STATE_LINKS` (58), which decide the end state at wipe. Close only: Remove member still decides by keep-as-who. |
| `legal-record` | A record kept by law with its email copy; key blanks only if the account is deleted | **5**: `legal_acceptances`, `preview_claim_records`, `family_consents`, `club_form_ticks` (a waiver tick), `org_payment_accounts.terms_agreed_by` (payment terms). |
| `owner-seat` | A paying coach team's owner / billing owner: blanked at wipe in **both** end states, so no team answers to a placeholder | **2**: `team_workspaces.primary_owner_user_id`, `billing_owner_user_id` (ruling 6; §6.2 says what actually gates a team's owner). |
| `goes-with-account` | Deleted with a deleted account and kept on a kept one; nothing at close | **1**: `chat_message_reports.reporter_user_id` (an abuse report stays for the organizers on a kept account). |
| `blank` | A "who did it" on a non-financial record: blanks on delete (staff "Delete this person"'s behaviour); on a kept account it stays and shows the kept name | **155**: news, schedules, events, sponsors' offers, trophies, photos, chat, scores, player notes and the like. |
| no key | A plain uuid nothing blanks (`NO_KEY_PERSON_COLUMNS`) | **35**: 32 `keep` (who did, sent or received a record: the dangling columns of §3, `org_audit_log` actor/target, the platform staff-action logs, `org_deletion_requests.requested_by`, two uuid[] "sent to" lists, and the closures table's own `user_id`) and 3 `legal-record` (`payments_terms_agreements`, both platform tax-record tables). None is a preference or a feed. |

## 6. The three hard cases

### 6.1 A club's only owner (RULED, ruling 1)

Rule: **an owner cannot close while they are a club's only owner.** The close screen says so and offers the two ways out,
each one action:

1. **Make an admin a co-owner, then close.** A new owner-only action on the Members screen and offered from the close screen:
   pick one of the club's existing **active admins**; confirm with a two-step code (`requireFreshCode`,
   `lib/two-step-fresh.ts:34`; it joins `FRESH_CODE_DOORS` in `tests/unit/two-step-part2.test.ts`, the real list: the plan first
   named a `two-step-fresh-code-guard.test.ts` that never existed, corrected at Stage 3); the person becomes `owner`. It copies what staff's transfer already gets right:
   promote first so the club is never ownerless, clear a waiting board role and any level limit
   (`WAITING_ROLE_CLEARED`, `LEVEL_LIMIT_CLEARED`, migration 605's check), start the new owner's two-step grace
   (`roleChangeStartsGrace` / `startTwoStepGrace`), write a club audit line. **Unlike staff's transfer it does not demote the
   old owner**: two owners is already legal ("multiple owners possible", the last-owner guards at
   `app/api/admin/members/[memberId]/route.ts:184-188` and `:347` only refuse removing or demoting the **last** one).
   ⚠ The promoted person is told by email that they now own the club (a service message).
2. **Ask us to delete the club.** The existing deletion request (`components/billing/DeletionRequest.tsx`) opens from the
   close screen. While a request is open the owner **may** close their account (the club is already on its way out); the
   requester's email on the request row is an exception to the wipe and the answer to the request goes out **before** day 14
   (see Ask 5).
3. A club with other owners: no block. The closing owner just goes.

A person who is an owner of **several** clubs resolves each one; the screen lists them and the Close button stays off until
every club is resolved.

**Billing.** The Stripe customer is the **organization** (`organizations.stripe_customer_id`) or the **workspace**
(`team_workspaces.stripe_customer_id`, `billing_owner_user_id`), never the person, so **closing an account never cancels a
club's plan** (a Premium coach team's plan is the exception: ruling 6, §6.2). The sole-owner rule therefore also moves who the plan answers to.

**Settled at Stage 1 — who the plan's email goes to.** Every plan and billing email (purchase/receipt, yearly renewal
reminder, trial ending, plan ending, welcome back, retention notice, online-payments notices) goes to **every active owner**
of the organization: `orgOwnerEmails` / `orgOwnerUserIds` (`lib/notify-recipients.ts:18-40`, `organization_members` `status =
'active'`, `role = 'owner'`, the auth email). Nothing mails `billing_owner_user_id` or the Stripe customer's email field. So:
**the handover needs no separate billing-contact move** (a promoted co-owner is an active owner and gets the mail), and the
closing owner stops getting it the moment their membership is suspended. The Stripe customer's `email` is set once at checkout
to the buyer's address (`app/api/billing/create-team-checkout/route.ts:240`, `lib/billing-setup.ts:59`,
`lib/team-org-billing.ts:798`) and never updated; it matters only for mail Stripe itself sends. **Stage 2 decision, recommended:**
leave it at close; at wipe, a customer whose email is the wiped address gets an active owner's address instead (a
`customers.update`), or none when no owner is left, so the closed person's address does not live on at Stripe.

### 6.2 A Premium coach team's owner (RULED 2026-12-14, §2 ruling 6)

A Premium workspace has **no board seats** (2026-11-20); its people are team staff (`rep_team_staff_memberships`); its owner
is `team_workspaces.primary_owner_user_id` and its billing owner `team_workspaces.billing_owner_user_id` (both SET NULL on
account delete today, which would leave a paying workspace with **no owner and no billing owner**). Ruling 1 says the same
idea: **hand over in the product**, but for a coach team it is **optional** (ruling 6). As ruled:

- *Handing over (optional, only when the team has other active staff):* the owner picks **one of the team's existing active team staff** and makes them owner **and**
  billing owner in one action (two-step code). The old owner stays team staff until they close. No new "seat" exists.
  The converted-person question the 2026-11-20 entry left open (what a person keeps) is answered only for this one case:
  the new owner keeps their staff kind, and gains the owner's powers.
- *Closing without handing over* (always allowed, with or without other staff): **closing ends the team's plan by the
  2026-10-31 cancel rule** (`PLAN_ENDS_AT_RENEWAL_PLAN.md`): it does not renew, it stays paid through its date, no refund,
  no proration. Built on the same cancel-at-renewal path the plan page uses, never a new one. The screen states it as figure
  rows (Plan · won't renew; Paid through · the date), with **no price, no plan name, no link and nothing to do on the web**
  (A2's rule).
  - *Other staff on the team:* they keep using it through the paid date; after that it becomes a free team, and any of them
    can take the plan up again on the web. Ownerless meanwhile: **RULED 2026-12-14 (owner: "I agree with your recommendations"): the head coach
    acts as owner if there is one; otherwise support does.** Stage 3 builds it with the handover, on what Stage 1 found:

**Settled at Stage 1 — where a coach team's owner is checked.** ⚠ **The gate that matters is not the owner column.** A paid
coach team is its own organization (`team_workspace`), provisioned with its coach as that organization's
`organization_members` **owner** (`lib/team-workspace-provisioning.ts:335`). Every billing route (cancel, keep, checkout,
plan page) gates on `ctx.role === 'owner'` from that membership (`app/api/billing/cancel/confirm/route.ts:27`,
`app/api/billing/cancel/keep/route.ts:20`), and every billing email goes to that organization's active owners (§6.1). No RLS
policy or SQL function reads either column. The two columns are read in these places:
- **`primary_owner_user_id`, as a gate:** the "Keep Premium" offer on free time (`app/api/admin/org/free-time/route.ts:45`),
  Keep Premium's checkout finding the portal (`lib/portal-keep-premium.ts:51`), one paid portal per person
  (`lib/team-workspace-owned.ts:21`), staff "give free time" finding a coach's portals (`lib/portal-free-time-give.ts:94`),
  staff conflict check (`lib/staff-own-club.ts:76`, with the billing owner), a club's "Send request" finding the coach
  (`lib/team-org-links.ts:427`, falls back to the head coach). All fail quietly on null (nobody matches).
- **As a mail recipient:** the free-time-ending reminder (`lib/portal-free-time-reminders.ts:36-55`, skipped on null).
- **For display:** the host screen's head coach (`lib/host-own-team.ts:68, 87`), the free-team shadow
  (`lib/basic-coach-teams.ts:1426`), club link rows (`lib/team-org-links.ts:277-284`), `lib/team-org-billing.ts:634`, and
  platform-admin views (customer users, find, the money console, billing addresses: `lib/billing-location-server.ts:136,
  425-450, 532`; on a null billing owner `buyerOfStripeCustomer` falls back to Stripe's `metadata.ownerUserId`, which can
  name a deleted account).
- **Written:** provisioning (`lib/team-workspace-provisioning.ts:380, 388`), reactivate and Keep Premium checkouts set the
  billing owner (`lib/team-checkout.ts:458`, `lib/portal-keep-premium.ts:132`), and a club taking a team over nulls both.

**What this changes for later stages:**
1. **Stage 2: the sole-owner rule (§6.1) must skip a `team_workspace` organization.** Its coach is always its only owner,
   so §6.1 as written would block every paid coach from closing, against ruling 6 ("closing never blocks"). §6.1 applies to
   clubs; a coach team follows §6.2.
2. **Stage 3: "the head coach acts as owner" means giving the head coach the workspace organization's `owner` role** (the
   billing gates and billing mail follow that role), and setting `primary_owner_user_id` / `billing_owner_user_id` to them
   so the six column-gates above find the team. The optional handover is the same action, chosen by the owner instead of
   done at close. With no head coach, nothing is promoted and support acts (today's platform-admin doors).
3. **Stage 2: which plans closing may end.** Only a coach-paid plan: a club-paid portal (`billing_mode` `org_team_addon` /
   `org_owned`) keeps the **club's** add-on subscription id on the workspace (`lib/team-org-billing.ts:605`), and
   `readEndingAccount` falls back to it (`lib/plan-ending-server.ts:66`), so ending it would cancel the club's add-on. A
   portal on staff-given free time has nothing to end (the cancel route refuses it, `cancel/confirm/route.ts:31-38`).

**Settled at Stage 1 — how close and undo reach the plan page's own path (the 2026-10-31 rule).** The routes are thin:
`POST /api/billing/cancel/confirm` calls `scheduleEnding(account, actor, { reason, notifyOwner }, endingDeps)`
(`lib/plan-ending.ts:644`) and `POST /api/billing/cancel/keep` calls `keepEnding(account, actor, endingDeps)`
(`lib/plan-ending.ts:782`), with `account = readEndingAccount(orgId)` (`lib/plan-ending-server.ts:42`) and the Stripe
calls in `endingDeps` (`cancel_at_period_end` true / false, `lib/plan-ending-server.ts:250`). The core already takes an
organization id and an actor whose door may be `'system'` (`EndingDoor`, `lib/plan-ending.ts:45`); platform admin calls it
with `'operator'` (`app/api/platform-admin/orgs/[id]/cancel-subscription/route.ts`). **Stage 2 calls these two functions
with the workspace organization's id and `door: 'system'`, never a second path**, and repeats only what the route does
around them: the free-time refusal, `writeOrgBillingAudit`, and the immediate end when the outcome is `ended`. The snapshot
records the organization id (`plansSetNotToRenew`) so undo can call `keepEnding`.
  - *No other staff:* the team is deleted with the account at day 14, like a free solo team (its players, events, fees and
    announcements), and the screen says so before the button, with "The time already paid isn't refunded."
  - *Undo:* reopening inside the 14 days runs "Keep my plan" (it renews again). If the renewal date falls inside the 14 days,
    the plan has already ended; reopening restores the account and the team (if it was kept) but not the plan, and the undo
    page says so. **RULED 2026-12-14** (same answer).
  - *Words that carry it:* the close screen (6b), the closed screen (8), the undo page (9), the confirmation email (13a).
  - *A free solo team* is deleted at day 14 with its players, events, fees and announcements, and the screen says so before
    the button.

### 6.3 A coach with a live season

`lib/season-live.ts:14-37` (`rep_program_years.status` `draft`/`active`, newest-created wins). **Warn, never block**
(`lib/season-live.ts`, same spirit as "unsettled money warns, never blocks", `CLAUDE.md`):
- **Other staff on the team:** "The team carries on with its other staff." Nothing else.
- **Only staff on the team:** the screen says what happens to the team (§6.2), and that its season, roster, money and
  families' records stay with the team until someone deletes it; on a club team they stay with the club.
- A coach who closes mid-season loses nothing the team needs: records they created keep a bare name (§6.4).

### 6.4 How a close avoids both an error and an orphan — **recommendation: tombstone where records name them, delete where none do**

The two failure modes are the two the product already met: an **error** (the 14 NO ACTION links make the account delete
fail, `lib/member-account-keep.ts`; staff delete was failing after already deleting solo teams) and an **orphan**
(`family_links.user_id` going null stranded a parent; blanking a "who" leaves a record with nobody on it).

Options weighed:

| Option | For | Against |
|---|---|---|
| **A. Always delete the account at day 14** | Cleanest answer to the stores; no leftover row. | Impossible for anyone the 14 + 4 name (the database refuses); blanking the "who" on a club's money record is a record change the club did not ask for. |
| **B. Always keep a placeholder** | One rule; no branch. | Leaves a row for every closed account, including ordinary parents no record names. A bare uuid with no name is not personal information, but it is clutter and invites the question "did they delete it?". |
| **C. Hybrid (recommended)** | The existing "does any record name them" question (`accountHasRecords`, `lib/member-account-keep-server.ts`) already decides this for staff removal; reuse it. | Two end states to test. |

**Recommendation C.** At day 14:
- **No record names them (the 14 + 4, plus the 40 money and coaching links of §5 `keeps-account`: `END_STATE_LINKS`) → the account is deleted outright.** The 37 cascades fire, the SET NULL "who" columns
  blank (the behaviour staff "Delete this person" already has), and scrub rows are cleaned first. Nothing remains but the
  closure row's dated line.
- **A record names them → the account is kept as a "closed account" placeholder**: email replaced by an unusable address
  (`closed-<id>@closed.invalid`-shaped), identities, password and two-step factors removed, permanently banned, memberships
  deleted, and **only a display name** (the name the record already shows, kept under the owner's 2026-11-30 rule, see
  `lib/member-account-keep.ts` header, reason 5). The person can sign up again with the same address as a fresh account.

**Settled at Stage 1 — (1) where a record's "who" name comes from.** ⚠ **Worse than "it would blank": it would show the
placeholder address.** The money and email records (`accounting_entries` created/voided, `rep_team_payment_requests`
reviewed, `league_email_log`, `org_fiscal_years` closed, and the team money reads) name their person through
`resolvePersonNamer` → `resolveCoachUserIdentities` (`lib/db.ts:3842-3890`): the club's `display_name` on the person's
`organization_members` row first; the sign-in's own name (user_metadata) **only while that membership row exists** (a gate,
`:3881-3888`); **otherwise the sign-in's email**. `getOrgMemberDisplayNames` (`lib/db.ts:10365`) has the same gate and no
email fallback (the caller's own words, "a coach"). So once day 14 deletes the membership, those records would print
`closed-<id>@closed.invalid`. (Today, after staff remove a member, the same records print the removed person's real email.)
`tournament_archives.sealed_by` and `games.score_submitted_by_user_id` are returned as bare ids and drawn as no name.
**Stage 2 must:** (a) at wipe, copy each club's display name for the person (the name each club's records already show,
Ask 3) onto the placeholder before the memberships go, keyed by organization in its `user_metadata`; (b) teach
`resolveCoachUserIdentities` and `getOrgMemberDisplayNames` that a closed placeholder (its `@closed.invalid` address) shows
that kept name and **never** the email; (c) a test that no resolver prints a placeholder address.
**⚖ RULED 2026-12-14 (owner, "go with your recommendations"): the same fix covers a removed member.** Today, after a club
removes someone, their records print that person's real email address in place of a name. Stage 2 makes those records show
the last name the club knew them by (kept at removal the same way), never the address, for a closed account and a removed
member alike.
**Built at Stage 2.** One rule, `recordPersonName` (`lib/kept-names.ts`): a member reads as the club's name, else their own;
someone with no row reads as the kept name, else the caller's words: never an address, and never their own account name
(self-written; the review of 2026-12-14). ⚠ The
kept names live in **`app_metadata`** (`kept_names`, keyed by organization), not `user_metadata` as (a) said: a removed
member still has an account, and `user_metadata` is theirs to rewrite from the browser, which would let them rename
themselves on a club's records. Kept by both removals that delete a club row while keeping the account (Remove member;
the coach clean-up after a coach leaves a team's staff) and by the wipe. The census of readers found six more than the two
resolvers, each fixed to the rule: the members audit log's names (its email column never shows a placeholder),
`memberDisplayName` (it had no membership gate: a removed person got their address), the payouts page's "who connected /
agreed", a season's "already published by", a past season's coach list, and chat (never the placeholder). A person removed
before this change has no kept name and still reads as the caller's words, as the 2026-09-22 "removal un-names you"
choice has it (§16 S2-2).

**(2) The sign-in service's admin reach** (auth-js 2.104.1, read in its type definitions):
- **Ban:** yes, `updateUserById({ ban_duration })`, already used by `app/api/platform-admin/users/[id]/ban/route.ts:20`
  (`'87600h'`). A ban stops new sign-ins; tokens already issued live until they expire, so close also ends sessions:
- **End every session:** not through the SDK (`admin.signOut` takes the person's token, and the service's
  `DELETE /users/{id}/sessions` answers 404). The repo already has the path: `public.sign_out_everywhere(user_id)`
  (migration 474, deletes `auth.sessions`, refresh tokens with them, service role only), called by `signOutEverywhere`
  (`lib/two-step-reset.ts:77`). Close reuses it.
- **Two-step factors:** yes, `admin.mfa.listFactors` / `deleteFactor`. Two-step is the service's TOTP plus our own
  `two_step_*` tables (migration 463); a kept placeholder loses both.
- **Email, password, name:** yes, `updateUserById({ email, email_confirm: true, password, user_metadata })`.
- **Identities:** **no admin method** removes one (`unlinkIdentity` is signed-in only). It matters less than feared: the
  product has no OAuth (below, §9.2), so an identity is the `email` one, whose stored address is replaced with the email
  change. If an exact wipe of `auth.identities` is wanted, it is a small service-role function like 474's: a `/dba` call in
  Stage 2, not a guess.
- **Soft delete:** `deleteUser(id, true)` exists (irreversible, keeps the row identifiable only by a hashed id). Not used:
  the hybrid's placeholder is a normal account the records can still join to by id, which a soft delete is not designed for.

## 7. Data model (migrations named first)

**Migration 1 (first task of Stage 1), dev only until the release step:** `645_a_person_can_close_their_account.sql`, applied
to dev 2026-12-14 (production at the release step). Built as below plus two columns, `reopened_at` (the dated line "closed on,
reopened on" needs the second date) and `final_email_at` (a resumed wipe never sends the last email twice), a CHECK that the
row's shape follows its state (an open close needs its token hash and a whole snapshot; a reopened row keeps its hash so the
link can say "already used"), a unique index on the token hash, and a `(user_id, closed_at)` index for the support console.
State changes are conditional updates in the engine (Stage 2): a CHECK cannot see a move. The snapshot's shape is `AccountClosureSnapshot` in
`lib/account-close-plan.ts` (`rows` with previous statuses; `plansSetNotToRenew` with the workspace organization id).

- `account_closures`: `id`, `user_id` (uuid, **no foreign key** — the row must outlive the account), `state`
  (`closed` | `reopened` | `wiped`), `closed_at`, `closed_via` (`app` | `web_request`), `purge_after` (= `closed_at` + 14 days),
  `undo_token_hash` (a hash, never the token), `snapshot` (jsonb: the previous status of every row suspended, and any paid coach team whose plan closing set not to renew, so undo
  restores exactly), `wiped_at`, `end_state` (`deleted` | `kept_as_who`). **No email, no name, no contact detail ever sits
  here**, and the `snapshot` is cleared at wipe. RLS on, no grants to `authenticated` (service role only), like the other
  server-only records.
- A partial unique index: one `closed` row per `user_id`.
- Index on `(state, purge_after)` for the nightly job.

**Migration 2 (its own commit, the owner's go required, AGENCY_RULES 2026-09-26 "shared agent automation"):**
the next free number at the time (`<n>_the_account_wipe_is_run_nightly.sql`; 643 went to other work), the `cron.schedule` for `account-closures-nightly` (§8), modelled line for line on
migration 504. It adds no table, so **the drift gate cannot see prod missing it**: it goes in `MANUAL_PROD_STEPS.json`, and
on production it is applied **only after the code serving the route is live** (504's stated order).

**Same unit of work, each migration:** update `docs/agents/db/DATA_DICTIONARY.md` (the `account_closures` table and its
columns) **and run `npm run refresh:snapshots` (dev + prod)**; `npm run check:dictionary` (part of `verify:changed`) fails
otherwise. **Dev first; prod is a release step, never part of the build chat.**

No change to `organization_members`, `rep_team_staff_memberships` or `basic_coach_team_users` columns: the statuses used
(`suspended`, `revoked`, `removed`) already exist in their CHECKs (`DATA_DICTIONARY.md:310`, `:4104`, `:3231`).

## 8. The 14 days: undo and the nightly wipe

- **Closing** is one server function (`lib/account-close.ts`) used by the in-app route and the public-request route alike:
  checks (§6.1), writes the closure row and snapshot, suspends, bans, ends sessions, removes alert addresses, **then awaits**
  the confirmation email (Amplify drops an un-awaited send; the repo's existing guard test on un-awaited sends fails a new one). Order: record first, then act, then email, so a failure part-way leaves a
  closure row that the nightly job can finish or the person can undo.
- **Undo.** The email's link lands on a page that needs **no sign-in** and acts only on a button press (not on opening the
  link: the repo's own reason for `reset-confirm`, so an email scanner does not consume it). It restores from the snapshot,
  unbans, sets state `reopened`, and says "sign in again". Valid 14 days from `closed_at`; one use; the token is stored hashed.
  It is sent **only** to the address on the account at close time, which is what makes it a guard against a hijacked close
  (the hijacker has a session, not necessarily the mailbox).
- **The wipe.** `POST /api/platform-admin/account-closures-nightly`, copied from
  `app/api/platform-admin/invitation-sweep-nightly/route.ts`: `scheduledCall`, the sweep, a platform audit line, and a manual
  run for a person with `run_jobs` (how the walk proves it on dev, where no scheduler calls a local server). Idempotent: a
  `wiped` row is never run again; a row whose purge half-finished resumes. Each wipe awaits one last short email ("your
  account is now closed for good") **before** the address is wiped, so the closure is not silent. A service message, not a
  promotion (§11 CASL).
- Between close and wipe the closure is visible to staff on the person's page in the support console as a plain line; staff
  **cannot** use "Delete this person" on a closed account (it would race the job): the refusal is a test.

## 9. The other things the prompt asked about

### 9.1 Money owed — warn, never block (RULED, ruling 3)
The screen reads the same unsettled-money figure the season close uses (`lib/season-close-warning.ts`,
`unsettledFamilyCounts`) and the payments the person owes or is owed, and **says it, never stops them**:
- **Family:** unpaid dues installments for a child they are linked to. "Closing doesn't cancel what is owed. The club will
  still ask for it" (the money is keyed to the player, not the account).
- **Coach / staff:** unsettled money on a team they are the only staff of; a club money record that names them stays.
- A paying plan: the plan is not cancelled by closing (§6.1, §6.2).
The warning is a line with a count, not a gate; the button stays on.

### 9.2 Two-step
Closing is one of the "actions that ask for a code" (`lib/two-step-fresh.ts`): a person with two-step on types a code (or a
backup code); a person with it off is **re-confirmed by their password** on a window borrowed from the existing "Change
password" window (`SecurityClient.tsx` `ChangePasswordWindow`, `PasswordInput`). Either way the person re-proves who they
are in the last few minutes. A session that arrived by a link without a password (a magic-style sign-in) uses the emailed
code path instead.

**Settled at Stage 1 — which sign-ins exist.** Signing in is **email and password only** (`lib/auth.ts:50`); everything
else is a link that lands on `/auth/callback` (signup confirmations, magic links, invitations, password resets). There is
no OAuth, no one-time-code sign-in and no passkey. **An account can have no password** two ways: an invited person who opened
the link and left before the password step (`app/(consumer)/auth/accept-invite/AcceptInviteForm.tsx:198`), and a platform
company user before their first reset link (`app/api/platform-admin/company-users/route.ts:34-37`). Family accounts and
every signup always set one.
- ⚠ **Nothing can tell today whether an account has a password.** The security page assumes it
  (`hasPassword: Boolean(user.email)`, `app/(consumer)/account/security/page.tsx:79`), true for the passwordless people
  above. Stage 4 needs a real answer: a service-role function reading whether `auth.users.encrypted_password` is set (a
  `/dba` call, like 474's function).
- ⚠ **No "email me a code" exists.** Two-step is an authenticator app plus backup codes (`lib/two-step-codes.ts`,
  `components/shared/CodeAgainWindow.tsx`). The third re-confirm variant (a six-digit code emailed to the account's address)
  is new work for Stage 4, for the small passwordless group only. A simpler equal-strength option for that group:
  "Set a password first" (the accept-invite page already sends them to the reset flow, `:226-228`), then close with it.
  **⚖ RULED 2026-12-14 (owner, "go with your recommendations"): the set-a-password route.** A person with no password is
  asked to set one first (the shipped reset flow), then closes with the password window; no emailed code is built. This
  replaces the drawing's third re-confirm variant.

### 9.3 Alert addresses
- **Today (web push):** every `push_subscriptions` row of the person goes at close (`lib/auth.ts:90-115` removes only this
  device's row at sign-out; close removes all of them).
- **Native (One app session 2, not built yet):** the product does **not** store an FCM token or a Firebase installation id
  yet. When it does, close **and sign-out** must delete them and call Firebase's server-side installation delete (the Admin
  SDK's `deleteInstallation`); Firebase then clears them "from live and backup systems within 180 days" (its privacy page;
  `APP_STORE_DUTIES_STAGE_A0.md` §3). **The privacy text must say 180 days** (Part B2 of the A2 prompt).
- The build puts **one function**, `removeAccountAlertAddresses(userId)`, in the close path today with only the web part, and
  a guard test that fails the build when a table holding a native alert address appears without being named in it. Session 2
  adds its part to the function; nothing is forgotten in the gap.
- A follower with **no** account has no row to remove and nothing to close (§4.1).

### 9.4 The public request page (the one Google needs)
A plain address on our site (**the address itself is for the drawing session**; the shape is `/close-account` or similar),
no sign-in. What it must convey (`/marketing` and `/legal` own the words):
1. Who this is for: "You can't sign in, or you'd rather not open the app."
2. A single field, the account's email address.
3. What happens next: "If there is an account at that address, we have emailed a link. Opening it asks you to confirm.
   Closing ends your sign-in at once; you have 14 days to change your mind; then your details are deleted for good."
4. What is kept and why, in two lines (records a club's or the law's keeps), with a link to the Privacy page.
5. **The answer never says whether an account exists** ("no-tell"): the same words for a found and an unfound address, sent at
   the same time. Copy `app/api/auth/forgot-password/route.ts`: the **three rate limiters** (per network, per address, global)
   and `holdUntilFloor` (`lib/no-tell-floor.ts`). There is no captcha in the product; the limiters are the control.
6. **Verification is the emailed link** to the address on the account (same strength as a password reset, the only no-sign-in
   path the product has). The link opens a confirm page (scanner-safe, acts on a button press) that shows the same close
   screen's lists, then closes. **A person with two-step on is asked for a code or a backup code** on that page; "I've lost
   them" points to support, which can already run the 24-hour two-step reset (`two_step_owner_resets`, migration 470) and
   then close. Ask 6 puts the strictness to the owner.
7. A person who is a sole club owner gets the §6.1 rule here too (the confirm page refuses and says why; they sign in to
   hand over). A paid coach team's owner closing here gets the same plan line as the in-app screen (§6.2: won't renew, paid
   through the date), so the web path is never the one that hides it.
It is not the in-app path: Apple wants the in-app path, Google wants both.

### 9.5 The email (a service message)
`sendTransactionalEmail` (`lib/platform-email-templates.ts:234`), a new `account`-class kind in `lib/email-kinds.ts` so it is
logged and appears on the person's Story; awaited. Content: what ended, what is kept and why (two lines), the undo link and
its date, who to write to. Plain, no promotion, no marketing footer, no "come back" pitch. CASL: a service message (`/legal`
confirms, §11). Three emails exist: **closed (with undo)**, **the day-14 "now final"**, and **the promoted owner's notice**
(§6.1); the first is the only one with a link.

## 10. Tests that will guard it

Nothing here is built until the drawing is approved, but these are named now so the build cannot skip them.

1. **Every foreign key to `auth.users` is classified for close** (new `tests/unit/account-close-plan.test.ts`, beside
   `member-account-keep.test.ts`): read the committed schema snapshots (`docs/agents/db/schema-snapshots/…-dev.json` and
   `…-prod.json`, the way `member-account-keep.test.ts` already does); every key where `foreign_table === null` must appear
   in `lib/account-close-plan.ts` with one verdict (§5). **A new key with no verdict fails the build**, as does a verdict
   for a key that no longer exists. Extend `tests/unit/member-account-keep.test.ts` so `ACCOUNT_RECORD_LINKS` /
   `ACCOUNT_GUARDED_LINKS` are exactly the `keep-as-who` set.
2. **The no-key list** is held in the same file with a test that greps the dictionary for any `*_user_id` / `created_by`
   column without a key and fails on one not listed.
3. **Close never deletes an account a record names** (a unit test over the pure decision, like `accountKeptReason`), and the
   close function checks records **before** anything permanent (the ordering test the staff delete already has).
4. **The undo restores exactly the snapshot** and an expired or used token refuses (pure functions, injected clock).
5. **No send is un-awaited** in the close path (the existing Amplify guard).
6. **Two-step:** the close route is one of the actions guarded by `requireFreshCode`; a person with it off is not asked for a
   code but is asked for the password.
7. **The sole-owner rule:** an owner who is the last owner gets a refusal naming both ways out; the co-owner action refuses
   anyone but an active admin, refuses to make an owner of a non-member, and is an owner-only route.
8. **The public route is no-tell:** identical body and status for found and unfound addresses; the three limiters exist
   (copy `forgot-password`'s test); no route in the public set reveals a name.
9. **Alert addresses:** `removeAccountAlertAddresses` covers every table that holds one (§9.3).
10. **The close entry point obeys the app rules:** inside the store app the close screen shows no price, plan name to buy,
    upgrade or link (`tests/unit/app-store-no-plans-guard.test.ts` is where its allowlist lives; the new screen is added so
    the guard sees it). The paid-team lines (§6.2: "won't renew", "paid through" a date) are facts, added to its FACTS list.
    And: **closing ends a paid coach team's plan at renewal through the existing cancel path, and undo runs "Keep my plan"**
    (a test on the close and undo functions, with the Stripe call injected).
11. **Senders skip a closed account** (Stage 2's census becomes a test: each recipient resolver for family, coach and club
    email filters closed accounts), and **staff "Delete this person" refuses a closed account**.
12. A layout check for every new screen: `npm run check:layout -- --changed`.

## 11. For `/legal`, `/marketing`, `/accounting`, `/docs` (routed, not answered here)

CLAUDE.md requires the `/legal` review **before hand-off** for any change to what the product collects, tells, emails or
promises; run it in Stage 7 and apply or record each result.
- **`/legal`:** (a) whether a club's own contact rows (`club_helpers`, `league_team_coaches`, `family_links` invited
  address) are ours to scrub at a person's request or the club's record (this plan scrubs only the closing person's **own**
  rows and leaves a club's list of people it manages; recommended default, confirm); (b) whether a bare **name** may stay on a
  club's records after a person asks for deletion, and on whose authority (`ACCOUNT_DELETION_AND_RECORDS.md` "Lawyer's eye");
  (c) the requester email kept on `org_deletion_requests`; (d) the platform's own `platform_user_notes` about a person
  (staff notes) on close; (e) CASL: the three emails are service messages (a request or transaction the person made); (f) the
  public page's retention line; (g) Privacy §9 sentence suggested by that file (recommendation 4): "If a club's records name
  you as the person who did something, those records keep showing it was you after you close your account"; (h) Québec
  exposure begins at the first open release, not closed testing; (i) ruling 6: closing ends a paid coach team's plan at
  renewal with no refund of the time left, stated on the screen before the button (the 2026-10-31 no-refund rule, now reached
  by closing an account).
  (j) the closure row keeps a bare account id after the wipe, with no contact detail, and nothing purges old rows (review
  2026-12-14); (k) `user_marketing_opt_outs` is keyed by account and goes at wipe: an address that signs up again starts
  fresh (the address-level stop, `email_address_stops`, is separate).
- **`/marketing`:** every word on the screens, both emails and the public page (§12); **no prices or plan names** in any of
  them.
- **`/accounting`:** closing does not touch our own tax; it touches Stripe in one place, ruling 6: closing ends a Premium coach
  team's plan at renewal (the existing cancel path, no refund). Review that with the billing-contact move in §6.1.
- **`/docs`:** a user-facing flow moves (new Close account card on Sign-in & security, handover action, public page): help articles in
  `lib/help-content/*.tsx` in Stage 7.
- **`/review`** after the build; **`/simplify`** if the pure `account-close-plan` module and the close function look like they
  duplicate `member-account-keep`.

## 12. Drawing brief (the owner's drawing session; nothing is built before this is approved)

Draw at **true phone size (about 390 px wide)**, the way the repo draws (`memory/feedback_draw_controls_from_shipped_component.md`,
Claude Artifact, then `/design` before hand-off, then open it). Draw each from the **shipped component**, not from memory.
Desktop (≥1024 px) gets the same pages in the existing Account shell with no new rail section (the Profile pane carries the
row), so one extra frame per page is enough.

| # | Screen | Draw from (shipped) | Shows |
|---|---|---|---|
| 1 | **The door: a "Close account" card, last on Sign-in & security (D2; the Profile-row wording below is the original proposal)** | `app/(consumer)/account/page.tsx` rows: `styles.row` / `rowIcon` / `rowLabel` / `rowSub` / `rowChevron` (as "Sign-in & security", `Notification settings`), `AccountSignOutButton`, `legalRows`; `account.module.css` | Where the row sits: recommended **below the Terms/Privacy rows and above Sign out**, no accent colour, a quiet icon, second line "Ends your sign-in; you can undo for 14 days". **Superseded by D2 (owner 2026-12-14): the ONLY door is the last card on Sign-in & security** (`SecurityClient.tsx` `styles.card`, the drawing's frame 1b); the Account page gets no row (frame 1a dropped). |
| 2 | **The close screen, ordinary person** (family, follower or free coach, nothing owed) | a full page in the Account shell (`app/(consumer)/account/` layout); list rows as the Profile; `PageNotice` tones; the primary/ghost buttons the Profile uses (`ctaPrimary`/`ctaGhost`) | "What ends" list, "What stays and why" (two lines), the 14-day line, **Close my account** and **Keep my account**. |
| 3 | **Person with records** (club staff, treasurer, coach who touched money or documents) | same | "What stays": the kinds of records as **counts** ("12 money entries, 3 documents"), never rows; "a bare name on them, nothing else". |
| 4 | **Coach with a live season / only staff on a team** | same, with `PageNotice` | The warning band: "Your team carries on with its other staff", or "You are the only coach: here is what happens to the team", per §6.2, §6.3; no gate. |
| 5 | **Money owing** | same | The warn-never-block band for a family and for a coach (§9.1); the button stays on. |
| 6 | **Sole owner** | the window `components/billing/DeletionRequest.tsx`; the Members list's person row; `KitDialog` | The screen refuses with the two ways out: **Make an admin a co-owner** (pick an admin → the code window) and **Ask us to delete the club** (opens the existing request window). The Close button is off with its reason. Plus the same for a Premium team owner (§6.2), drawn for the recommended shape. |
| 7 | **The re-confirm step** | `KitDialog` + `DialogCancel` + `PasswordInput` from `SecurityClient.tsx`'s `ChangePasswordWindow`; the code window `components/shared/CodeAgainWindow.tsx` / `CodeAgainProvider.tsx` | Two versions: type your password; type your two-step code (or a backup code). |
| 8 | **"Closed. You have 14 days to undo."** | `components/shared/SystemScreen.tsx` (`mail` icon; its action buttons `SystemAction`) | What happened, the date of "for good", "we emailed you a link to undo", **Sign out of this device** as the only action (the session is already ended). In the app, this lands on the sign-in page after a short beat. |
| 9 | **The undo landing page** (no sign-in) | `app/(consumer)/auth/reset-confirm/page.tsx` and `auth.module.css` | "Reopen your account?" with one button, the date it runs out; then "Welcome back, sign in" and the expired / already-used state. |
| 10 | **The public request page** | `app/(consumer)/auth/forgot-password/page.tsx` and `auth.module.css` | The §9.4 content; one field; the button. |
| 11 | **"Check your email"** (the same answer for any address) | the forgot-password confirmation state; `SystemScreen` `mail` | The no-tell wording, and "nothing arrived? check spam; the link is good for 1 hour" (the link's own life is a small owner call, recommend 1 hour). |
| 12 | **The confirm page behind the emailed link** (and the two-step variant) | `reset-confirm`; `CodeAgainWindow` | The same lists as screen 2; a code field when two-step is on; "I've lost my codes" pointing at support. |
| 13 | **The confirmation email** (and the day-14 note, the new-owner note) | `platformPasswordResetHtml` in `lib/email.ts` (the shell the transactional emails share); the `account` email kind | One email at phone width, the undo button, the date. |

Run each phone frame through `/design` (Portal-as-benchmark, drawn from the shipped component, true size) before hand-off.

**Drawn 2026-12-14:** [Close my account · drawing brief](https://claude.ai/artifact/F6TcVYaNjU9LHhDSnjXtkr) (source
`CLOSE_MY_ACCOUNT_DRAWING_BRIEF.html` beside this plan), through `/design`. It carries §16's eight asks plus five drawing calls
(D1 to D5). Found while drawing; fold the owner's answers back into this table before Stage 1:
- **Row 8 vs §4/§8:** every session ends at close, so "Sign out of this device" ends nothing; "Back to sign in" (D4, ruled).
- **Rows 2 to 7 name `PageNotice`:** it is the admin kit's notice and reads kit tokens the consumer Account shell does not set.
  Drawn with the Account shell's own callout (`SecurityClient` `styles.callout`); build with that.
- **`CodeAgainWindow` always draws its confirm in lime:** closing gets a red-tint option, one prop (D5, ruled).
- **§9.4 item 7** (the public confirm page refusing a sole club owner) had no row here; drawn as 12c.
- **§9.2, a person with no password** (link sign-in) needs a third re-confirm, an emailed code; drawn as two, flagged.
- **§6.1:** the co-owner window is drawn once (6c) and serves the Members screen's door too.
- **Where the door goes (D2): RULED 2026-12-14, one door, the last card on Sign-in & security** (frame 1b); no row on the Account page (frame 1a dropped). The owner: two doors is redundant, and Sign-in & security is a place that makes sense without putting closing in front of everyone each time they open Account. Every signed-in person sees that row (first on Account); the store forms give the path Account › Sign-in & security › Close account.
- **Row 11** is drawn from the forgot-password sent state, not `SystemScreen`, to match its sibling page.

**Migration number:** the closures table is **645** (642 to 644 went to other work). Stage 6's scheduling migration takes
the next free number when it is written.

## 13. Stage ladder (build stages; each ends with `npm run verify:changed`, `npm run typecheck` for shared modules, and `npm run check:layout -- --changed` for screens)

- **Stage 0 — Drawing and words (owner).** §12 drawn and approved; Asks 1 to 8 answered; `/marketing` and `/legal` settle the
  words once, before the walk. **No code before this.** `[x]` drawing approved and every ask ruled 2026-12-14; the words still go to `/marketing` and `/legal` once, before the walk
- **Stage 1 — The classification and the table (first code).**
  - [x] Migration `645_a_person_can_close_their_account.sql`, applied to dev 2026-12-14 (§7). Production at the release step.
  - [x] `docs/agents/db/DATA_DICTIONARY.md` (`account_closures`) + `npm run refresh:snapshots` (dev + prod) in the same change; `check:dictionary` passes.
  - [x] `lib/account-close-plan.ts` and `tests/unit/account-close-plan.test.ts` (tests 1, 2): 251 `public` keys + 10 `auth` keys and 35 no-key columns (§5); review 2026-12-14 applied (money records keep the account, legal records corrected, table tightened).
  - [x] The two open code facts of §6.4 (where a "who" name comes from; the sign-in service's admin reach), written in §6.4.
  - [x] No family-side upload sits in `rep_player_documents.uploaded_by` (§3); which sign-ins have a password (§9.2).
  - [x] Where a team's owner and billing owner are checked, and how the plan page's cancel-at-renewal and "Keep my plan" are
    called (§6.2), and who the plan's email goes to (§6.1).
  - **Found at Stage 1, carried into later stages:** Stage 2 keeps each club's name for a kept placeholder and teaches the
    two name resolvers never to print its address (§6.4); Stage 2's sole-owner check skips a coach team's own organization,
    and closing ends only a coach-paid plan, never a club-paid portal's (§6.2); Stage 3's "head coach acts as owner" gives the
    head coach the workspace's `owner` role and both owner columns (§6.2); Stage 4 needs a real "has a password" answer and
    picks the passwordless re-confirm (§9.2).
- **Stage 2 — The close engine (server).** `lib/account-close.ts`: close, undo, wipe; the suspend/restore of §4; the census of
  every recipient resolver that must skip a closed account (test 11); `removeAccountAlertAddresses` (§9.3); the
  hybrid end state (§6.4); tests 3, 4, 5, 9.
  - [x] `lib/account-close.ts` (the logic, every step injected, like `lib/plan-ending.ts`) + `lib/account-close-server.ts` (the
    real steps): close (checks → record → act → awaited email), undo (one conditional update, restore only rows still in the
    close's status, unban, Keep my plan), wipe (resumable: last email once, records counted before anything permanent, kept
    as who or deleted, `wiped` last). Plans end through `scheduleEnding` / `keepEnding` (door `system`), coach-paid only
    (`team_direct` + `independent` + sole owner: an allowlist). `tests/unit/account-close.test.ts` (tests 3, 4, 5, the
    close/undo half of 10).
  - [x] The name fix (§6.4): `lib/kept-names.ts`, readers and both removals; `tests/unit/kept-names.test.ts`.
  - [x] The sender census (§17): one check, `lib/account-reachable.ts`; `tests/unit/account-close-senders.test.ts` (test 11).
  - [x] `removeAccountAlertAddresses` (web part) + `tests/unit/account-alert-addresses.test.ts` (test 9).
  - [x] Staff "Delete this person" refuses an open closure; so does Remove member's account delete (found at build).
  - **Found at Stage 2, carried:** (1) a paid coach team with no other staff, whose coach no record names, is **not** deleted
    at day 14 yet (§6.2 "No other staff"): deleting a whole paid organization is its own step, Stage 6's, after the owner's
    answer (§16, Stage 2 asks). (2) Close leaves the live season's coaching record (`rep_team_coaches`), which normal
    "remove coach" deletes: the closed coach still shows in the team's current coach list, and the staff chat sync can seat
    them in the team room again (no message reaches them: the new check). Stage 6 decides whether the wipe removes that live
    row the way removing a coach does. (3) Kept names live in `app_metadata`, not `user_metadata` as §6.4 said (§6.4).
    (4) The review's fixes and what it carried: §16 "Stage 2 review" and "Carried from the review".
- **Stage 3 — The sole-owner handover.** The owner-only "make co-owner" route and its second line of defence in the close
  engine; the invite-route comment updated; `tests/unit/two-step-part2.test.ts` (`FRESH_CODE_DOORS`) extended; Premium handover built
  **only after Ask 1 is ruled**; test 7.
  - [x] **A · make an admin a co-owner** (built on dev 2026-12-14): `POST /api/admin/members/[memberId]/co-owner` (rule and
    words `lib/co-owner.ts`), window `components/admin/kit/club/MakeCoOwnerDialog.tsx` (drawing 6c) opened from a person's
    Manage window on Members (the "Make co-owner…" door, owner viewing an active admin), email 13c (`coOwnerMadeHtml`, kind
    `org_co_owner_made`), club audit line "Made a co-owner", invite-route comment updated. Layout screen
    `admin-org-members-co-owner` added; `check:layout` clean at 361/768/1440.
    ⚠ **The drawing's two-step words were untrue and were changed:** 6c's "Making someone an owner starts their own two-step
    set-up" and 13c's "We will ask you to set it up within 14 days". Admin and owner sit under the same board switch
    (`roleChangeStartsGrace('admin','owner')` is false), so the promotion starts no new 14 days. 6c drops the sentence; 13c
    says "{club} asks its owners and admins to sign in with a two-step code, as before" only when the club requires it.
  - [x] **D · the engine** (2026-12-14): the sole-owner refusal now carries `waysOut` (`SOLE_OWNER_WAYS_OUT`: make a co-owner,
    ask to delete the club) so Stage 4's screen offers only what the engine knows; the re-count case "a co-owner made, then
    removed while the close runs" added. Test 7: `tests/unit/co-owner.test.ts` + `account-close.test.ts`;
    `two-step-part2.test.ts` (`FRESH_CODE_DOORS`) and `two-step-part3.test.ts` (`SEAT_STARTS`) list the route.
  - [x] **B · hand a paid coach team to a coach** (built on dev 2026-12-14): `POST /api/coaches/[orgSlug]/teams/[teamId]/staff/[coachId]/hand-over`
    (rule, order and words `lib/team-handover.ts` + `lib/team-handover-words.ts`, real steps `lib/team-handover-server.ts`).
    Door: a coach's access window on the Staff page, "Hand the team over…", owner only, that coach chosen (owner 2026-12-14);
    the owner's own row points to it. Window `components/coaches/HandOverTeamDialog.tsx` (the one coach window, QuestionShell).
    Order: the target coach → owner; `primary_owner_user_id` (only while it names the caller); the caller owner → coach (their
    staff seat unchanged, S3-4); the plan set not to renew through the existing cancel path (reason `handed_over`, door
    `owner`) only when the caller pays it (`team_direct` + `independent` + billing owner = caller). `billing_owner_user_id`
    never moves (S3-1). Two-step code after every check, before the first write. Any failure puts back what was done.
    Refused: a target who owns another live paid team, another free-time team (when this one is), is closing, unreachable,
    revoked or not a member. Audit `team_handed_over` with the old Stripe customer and subscription ids (/accounting rec. 5).
    Emails: the new owner (`team_handed_over_to_you`) and the old owner (`team_handed_over_by_you`), awaited, best effort.
  - [x] **C · the head coach acts as owner** (built on dev 2026-12-14): inside `closeAccount`, each coach team the closer
    alone owns gets its longest-serving active head coach (earliest seat, S3-3) as owner, recorded in the snapshot
    (`ownersStepIn`) before acting, promoted after the re-count and before the ban. Passed over: a head coach who owns another
    live paid team or another free-time team (the hand-over's own refusals). A rolled-back close takes the promotion back; undo
    keeps the role (S3-2) and gives the owner column back. The head coach's email (`team_owner_stepped_in`) is best effort,
    after the close's own email. Closing now ends only a plan the closer pays for (/review).
  - [x] **S3-5** (2026-12-14): making a co-owner emails every other active owner (`org_co_owner_notice`), awaited, best effort.
  - [x] **The /accounting must-fixes** (2026-12-14), one rule `lib/team-payer.ts`: (1) the card and invoices, plan moves,
    a club purchase and cancelling are the payer's only, on a team a PERSON pays for (`team_direct`, or free time after a
    paid plan); never a club-paid team or free time nobody paid for; the plan page shows the non-payer whose card it is;
    (2) the hand-over and the close use the existing cancel-at-renewal path, "won't renew, not refunded"; (3) Keep my plan on
    an ending a hand-over or close wrote is refused to everyone but the payer, staff included; (4) no second live plan: the
    new owner taking the team up before the date is told "You can take the plan up on {date}", and afterwards it starts on
    their own Stripe customer. Recommendation 6: at the wipe a coach team's own Stripe customer has its email blanked.
- [x] **Stage 4 — The in-app screens** (built 2026-12-15 on dev; the two §16 Stage 4 rulings). Frames 1b to 8 and 9:
  - The Close account card ends Sign-in & security (1b); `/account/security/close` draws 2 to 7 from one server read
    (`lib/account-close-screen-server.ts`), words in `lib/account-close-words.ts`; 6b uses the corrected hand-over sentence.
  - The re-confirm window is `CodeAgainWindow` (a red confirm): the code when two-step is on, else the password, checked on
    the server by `POST /api/account/close` (a FRESH_CODE_DOORS entry). Frame 8 is a closed screen whose one action is Back to sign in.
  - A person with no password (an invited person who never set one) is told to set one first: migration **650**
    `account_has_password` (dev; prod pending in `MANUAL_PROD_STEPS.json`), which also corrects the security page's own check.
  - **Pulled forward from Stage 5** (§16 scope ruling): email 13a (`account_closed`, `lib/account-close-emails.ts`) and the
    undo landing `/auth/reopen` with `POST /api/account/reopen` (frame 9: ask, done, spent; opening it writes nothing).
  - **The §16 Stage 4 ask:** a plan the closer pays for on a team they don't own stops renewing (`payer_stopped`), the owners
    are emailed (`tellOwnersPayerStopped`, shared with Stop renewing), and undo keeps it.
  - Not built: the family "installments still owed" warning (no reader exists and the guardian tier is off; it waits for that
    tier); the delete-club window opens with no paid line (`paid={null}`). Layout entries `account-close`, `auth-reopen-spent`.
  - **/review (high-risk, 2026-12-15), fixed:** the closed email now goes BEFORE the steps that cannot be put back (alert
    addresses, calendar feeds, invitations), which run after it best effort (a failed email used to roll back a close with
    those already gone); a roll-back never stops on one plan Stripe won't put back (an unbanned account was left on a `closed`
    row); a second press while a close runs is told "already being closed", never "closed"; a dropped answer says the email is
    the sign; the screen says a non-paying owned plan ends NOW (`ends_now`); the reads that decide what the screen promises
    are no longer quiet, and a paid team's staff is read even when its owner holds no staff seat.
  - **/design (2026-12-15), drawn differences kept on purpose:** no "How one record reads afterwards" box (its sample shows
    "(closed account)", which the kept-name rule does not print); a free team's band never says "Its season is live" (a free
    team has no season); frame 8 waits for Back to sign in rather than moving on by itself (D4's one action).
  - **/legal and /accounting (2026-12-15),** records `docs/agents/legal/CLOSE_MY_ACCOUNT_STAGE4_REVIEW.md` and
    `docs/agents/accounting/CLOSE_MY_ACCOUNT_STAGE4_REVIEW.md`; no accounting must-fix. Applied: the overpromising words
    ("deleted for good", "comes back as it was", "a bare name"); undo promises renewal only before the paid-through date; an
    ended-now plan is named afterwards; keep Stripe's invoice emails; an archived team the closer alone pays for is stopped too.
    ⚠ **Release condition (/legal MUST): Stage 6's wipe ships with or before Stage 4**, because the screens say what the wipe
    deletes; and the privacy policy's A6 draft publishes with it. **Built on the owner's yes (2026-12-15):** when an undo keeps a
    payer-stopped plan renewing, that team's owners get `team_plan_renews_again` (no reason given; the snapshot marks such
    plans `byPayer`). Best effort, after the plan is kept; it never fails an undo.
- [x] **Stage 5 — The public page and the emailed link.** Build prompt:
  [CLOSE_MY_ACCOUNT_STAGE5_BUILD_PROMPT.md](../active/CLOSE_MY_ACCOUNT_STAGE5_BUILD_PROMPT.md); the three asks ruled 2026-12-15 (§16
  "Stage 5 asks"). **Built 2026-12-15 on dev, no migration:** `/auth/close-account` (frames 10 and 11: one field, "What happens
  next", the kept line with the Privacy link, the foot naming the real door); `POST /api/account/close-request` (no-tell, test 8:
  forgot-password's three limiters and 2-second floor, one answer; the sign-in service's RECOVERY link, which refuses an unknown
  address and never makes an account; a banned or closed account sent nothing; the send awaited; new logged Story kind
  `account_close_request`); the tap page `/auth/close-account/open` (follows the link only on a press; the reset's link check now
  shared, `lib/auth-action-link.ts`); the confirm page `/auth/close-account/confirm` (12b the shipped sign-in code step first,
  then 12a the in-app screen's own lists and plan rows, now shared as `CloseFacts.tsx`, or 12c a club's only owner sent to the
  account's close screen; a password session is sent to the in-app close; no session reads "can't be used" with a new link) and
  `POST /api/account/close-by-link` (an emailed link opened the session within the hour, `amr` `otp`, with a 2-minute clock
  allowance found on dev; a banned account refused; `requireFreshCode`; the engine with `web_request`). An expired close link
  lands on the confirm page, not sign-in. Tests: `tests/unit/account-close-stage5.test.ts` and two engine cases with
  `web_request`. Proven on dev by probe: found and unknown addresses answer alike (about 2.0 s); a link session reaches 12a and
  12c; a password session and no session are refused.
  **Stage 5 reviews (2026-12-15).** `/marketing` settled the screens' words (the "What happens next" text no longer implies
  every address has an account). `/design` against frames 10 to 12: the confirm page's buttons stay D1's full-width pair on a
  computer, the Privacy link sits on its own line, the foot's path wraps centred. **`/legal`**, applied: the page names
  FieldLogicHQ and says a club's only owner hands it over first (Google's "steps needed first"); the kept line says what stays
  as the closed email does; a fixed "write to privacy@" line on Check your email, the same for every address (a banned person
  or a lost undo email is not a dead end; **who answers such a message is the owner's call**); the email's lead says "Nothing
  closes until…" (S5-2 amended on /legal's word, told to the owner). **⚠ /legal MUST, the release order:** Stage 6's wipe AND
  the Privacy Policy's closing section (A6) ship with or before Stages 4 and 5: the page's "Read more in our Privacy Policy"
  overpromises until A6 is served. **For Part B2's privacy draft (Stage 7):** A6's "[address of the request page]" is
  `/auth/close-account`; "Our emails to you" adds the one-hour close link (someone typing your address sends it to you, and
  nothing changes unless you use it); deletion timing (sign-in ends at once, details at day 14, backups within 7 days, how long
  the email log keeps the address); an address typed for no account is not stored (the per-address limit holds it in server
  memory for up to an hour; request logging reads no bodies, checked); give A6 an anchor (`#closing-your-account`) and link the
  page to it (Google asks for a prominent anchor); the Play Data safety form answers "offers account deletion" with this URL
  only once Stage 6 is live.
  **`/review` (high-risk, 4 lenses, 2026-12-15): no Critical or High.** Fixed: the close press must be JSON with `confirm: true`
  (the cookie alone is not a press); a confirm page left open past the hour reads "can't be used", not "close from your
  account"; the code step's after-backup button says "See what closing does" (it said the reset's "Continue to your new
  password"); no stale error after a sole-owner refresh. **Accepted, with reasons:** any emailed-link session in its hour may
  close without a password, not only one from this page (a reset-link session can already choose a new password and close in
  the app, so the web path gives no more than the mailbox does; two-step still asks its code); a new close or reset link
  replaces the account's previous one, and a stranger can spend an address's 3 links an hour (both as forgot-password today);
  the limiters count per server instance (the global one is the ceiling). **Known, small:** the code step keeps its sign-in
  wording ("Sign in"); a sole owner who forgot their password reaches the in-app close, which asks for it (reset it first).
- [x] **Stage 6 — The nightly wipe** (built 2026-12-15, the four asks of §16 "Stage 6 asks" ruled first). Build prompt:
  [CLOSE_MY_ACCOUNT_STAGE6_BUILD_PROMPT.md](../active/CLOSE_MY_ACCOUNT_STAGE6_BUILD_PROMPT.md).
  - [x] The due list and batch (`lib/account-closures-nightly.ts`, `runNightlyWipeNow`): `closed` past `purge_after` + 1 hour,
    oldest first, 25 a night, each in its own try; the report counts wiped kept / wiped deleted / waiting / not due / lost race /
    skipped / failed (closure ids only).
  - [x] The route `POST /api/platform-admin/account-closures-nightly` (scheduled call or `run_jobs`; one `account_closures_tick`
    audit line; 207 on any failure); on the audit-reason guard's job list.
  - [x] Email 13b (S6-1): words, HTML with no button, kind `account_closed_final` (logged, on the Story), sent once before the
    address goes; a placeholder address is never mailed.
  - [x] S2-1 / S6-3: staff's organization delete pulled into `lib/org-delete-server.ts` (the console route calls it, unchanged
    for staff; eight guard tests now read the lib); the wipe deletes a coach-paid, independent team on the closer's card with no
    other owner and no other coach FIRST (before names are kept and the end state is counted), ending its subscription at once
    with no refund and only after the money checks. Money still moving: the person is wiped anyway, the account kept as a
    placeholder, the team remembered on the closure (`snapshot.teamsWaiting`) and tried each night; the closure is marked
    wiped only when the team is gone. A deleted organization's kept names go with it (`forgetClubKeptNames`), and a
    placeholder left with no name and no record naming it is deleted (one whose wipe is still open is left to that wipe).
  - [x] S6-2: `clearAddressFromOrgHistory` (`lib/org-audit.ts`) clears the address from `org_audit_log.payload` keys `email`,
    `actor`, `actorEmail`, found by the address and matched exactly. **Corrected at build:** the three `*_staff_requests` tables'
    `told_by_email` / `taken_off_by_email` / `put_back_by_email` record which of OUR staff acted (read only in our console), so
    they sit with our own staff records, not a club's history, and are not cleared.
  - [x] S6-4: the wipe takes the closed coach off each team's live-season coach list (`removeFromLiveSeasonCoachList`, the
    projection step of "remove coach"), before their seats go. Stage 2's carried item 2 closed.
  - [x] CASL note: an account with a marketing opt-out has its address copied to `email_address_stops` (source
    `account_closed`, migration `652`) before the opt-out row goes.
  - [x] Support's plain line (§8) on the person's Account tab: closed on, wiped after (or was wiped on); Ban, Lift the ban and
    Delete absent while it is open.
  - [x] Migrations `652` (the stop list's source; production BEFORE the code) and `653` (the schedule, 09:37 UTC; production
    AFTER the code serves) written, in `MANUAL_PROD_STEPS.json`; 651 had gone to other work. Applied to dev 2026-12-15 on the
    owner's go, committed `d2bc942d8` and `c7b91f255`; snapshots refreshed.
  - [x] Dev proof 2026-12-15 by a manual `run_jobs` run (`.probe/close-stage6-wipe.mjs`, every check passed): a throwaway closed
    through the app, its dates moved back, wiped to `deleted` with the day-14 email claimed and the token cleared; a second run
    did nothing; the same address signed up again. Tests: `tests/unit/account-close-stage6.test.ts` and the Stage 6 describes in
    `tests/unit/account-close.test.ts`.
- **Stage 7 — Words, docs, review, walk.** ✅ **Built on dev 2026-12-15 (uncommitted; nothing frozen):** drafts for Privacy, Terms and a Data Terms bullet in `docs/agents/legal/drafts/`, review file `CLOSE_MY_ACCOUNT_STAGE7_REVIEW.md`, help articles, the whole-project review with five fixes, walks A and B (ledger §680, §681; both walked 2026-12-16: A 34 of 34, B 57 of 57 ticked, its legal-page steps F1 to F3 not provable until the words are published). Words approved and published on dev as version 2026-12-16; the three carried calls are ruled (§16, 2026-12-16). Build prompt: [CLOSE_MY_ACCOUNT_STAGE7_BUILD_PROMPT.md](../active/CLOSE_MY_ACCOUNT_STAGE7_BUILD_PROMPT.md)
  (written 2026-12-15). The `/legal` review (§11) and Part B2's privacy draft (names "close my account"
  and the 180 days); `/docs` help articles; `/review`; the owner's checkable walk with a Copy-summary button
  (`memory/feedback_qa_walkthroughs_as_checkable_artifacts.md`); then it is "built before the first closed-test upload", the
  ruled order. **The walk must cover Stage 3 B and C** (owner 2026-12-14, in place of a separate walk now): an owner of a paid
  coach team hands it to a coach from the Staff page (code when two-step is on); the coach is owner, the old owner a coach, both
  emailed; the new owner's plan page names whose card it is and the date they can take it up; the payer still opens card and
  invoices; a head coach steps in when the only owner closes, and keeps the role through an undo; a co-owner notice reaches the
  club's other owners. **And S3-6 to S3-8** (built 2026-12-14): the old owner finds the team under Account › Plans you pay for
  (phone row and desktop rail entry, absent for everyone else), opens Invoices and card on Stripe's page with no cancel or plan
  buttons and comes back to the page; a plan still renewing on their card offers Stop renewing, whose window tells the owners
  by email; the new owner's take-up checkout starts charging on day one, with no free trial; support's Make owner on a coach
  team shows what happens to the plan, refuses a person not on the staff, and leaves the old owners as coaches.
  **And Stage 4** (built 2026-12-15): the Close account card on Sign-in & security; the close page for a parent, a club's only
  owner (Close off until each club has a tick; make a co-owner, ask to delete), a paid team's owner (hand over, or close and
  the plan runs to its date), a payer of a team they don't own (that plan won't renew); the re-confirm by code and by password;
  a person with no password told to set one; the closed screen and its email; the email's button opens the reopen page, which
  reopens once and then says the link can't be used; a plan the close stopped keeps going after the undo, and the owners of a
  team whose plan was on the closer's card get the "renews again" email.
  **And Stage 5** (built 2026-12-15): the public page at /auth/close-account (signed out), its "check your email" for a real
  and an unknown address alike; the email's button opens the tap page, then the confirm page: a parent's lists and Close; a
  two-step person types the code first; a club's only owner is sent to their account's close screen; a paid team's owner sees
  the plan rows; after Close, the closed screen and the closed email with its undo link; an expired link says it can't be used;
  Keep my account leaves them signed in. On dev the close link is in the server log.
  **And Stage 6** (built 2026-12-15): support's line on a closed person's Account tab (closed on, wiped after; no Ban or Delete),
  then, after a manual run of the nightly job, "was wiped on" (a paid team still waiting: "still to be deleted"); a wiped
  account's undo link says it can't be used; the 13b email
  (on dev its send is skipped for a test address and said in the server log; its words are §16 S6-1's).

Release timing is the owner's; none is stated here.

## 14. Architectural decisions
- **Decision:** at once with 14 days to undo (ruled). **Rationale:** the stores want deletion inside the app; a mistaken or
  hijacked close must be undoable; a reversible state is **suspension plus a ban**, so nothing is destroyed until day 14.
- **Decision:** hybrid end state (§6.4, recommended): placeholder only when a record names them. **Rationale:** reuses the
  product's own "does a record name this account" decision; never errors on the 14 + 4; never leaves an orphan.
- **Decision:** the email stays on the account for the 14 days. **Rationale:** undo needs it; the cost is that the same
  address cannot start a new account until undo or day 14, which is the point.
- **Decision:** a table, not a status flag on `auth.users`. **Rationale:** the sign-in service's own tables are not ours to
  alter; the closure row has no foreign key and no contact detail so it can outlive the account.
- **Decision:** owner-only "make co-owner" on a club. **Rationale:** ruled; keeps the "last owner" guards intact.

## 15. Words for /marketing
> Settled in ONE `/marketing` pass before the walk (not per sentence). Prices, plan names and offers are not held here.
- [ ] The Close account card, last on Sign-in & security, the only door (D2) — every signed-in person.
- [ ] The close screens: what ends, what stays and why (per kind), the 14-day line, the warning bands (live season, money,
  plan not cancelled), the buttons — signed-in person.
- [ ] The sole-owner screen and the Premium-owner screen — owners.
- [ ] The re-confirm windows (password, code) — signed-in person.
- [ ] The "closed, undo within 14 days" screen and the undo landing page — the person.
- [ ] The public request page, the no-tell "check your email" answer, the confirm page — someone who cannot sign in.
- [ ] The three emails — the person, and a newly promoted owner.
- [ ] Stage 3 B/C words, built and not yet through `/marketing`: the hand-over window and its refusals
  (`lib/team-handover-words.ts`), the payer lines on the plan page (`TEAM_PAYER_WORDS`, `lib/team-payer.ts`), and the four
  emails (handed over to you / by you, stepped in, co-owner notice). ⚠ 6b's row words are corrected (Stage 4 line, §13): the
  billing owner does not move and the plan does not carry on; the new owner takes it up on the date with their own card.
- [ ] The Privacy §9/§11 wording and the 180-day Firebase line — `/legal` (draft in `docs/agents/legal/drafts/`).

## 16. Owner asks (flexible option recommended in each; the four rulings of §2 are not asked again)

**ALL RULED 2026-12-14, as recommended** (owner: "I agree with your recommendations on the 10 asks in the drawing"): asks 2
to 8 below take their recommended option, and so do the drawing's own calls D1, D4 and D5 (listed after ask 8). Ask 1 and
D2 were ruled earlier the same day; D3 is moot. **Stage 0 is approved: the drawing is the spec, and Stage 1 may start.**

1. **Premium coach team: the exact shape of the handover** — **RULED 2026-12-14 (§2 ruling 6):** handing over is optional
   (an existing active team staff member becomes owner and billing owner, two-step confirmed); closing without it is always
   allowed and ends the team's plan at renewal, no refund, undone by reopening inside the 14 days. Never a block, never the
   web. Detail in §6.2.
2. **Which end state:** **RULED: C, the hybrid.** Options were the hybrid (**C**, recommended) vs always delete (A) vs always keep a placeholder (B). §6.4.
3. **The kept name:** **RULED: as recommended.** *Recommended:* the display name exactly as the record already shows it (the 2026-11-30 rule). *Narrower:*
   first name and last initial. (`/legal` may narrow it.)
4. **A person with other staff on a live-season team:** **RULED: as recommended.** *Recommended:* warn, then close; the team carries on. (Already the
   warn-never-block reading of ruling 3; asked only to confirm it covers a coach's live season.)
5. **A club owner with a deletion request open:** **RULED: as recommended (allow the close).** *Recommended:* allow the close; the staff reply to the club goes out before
   day 14 and the requester's email on that request is the one exception to the wipe, held until the request is answered.
   *Alternative:* block the close until the request is answered.
6. **Public page, two-step accounts:** **RULED: as recommended (ask for a code).** *Recommended:* ask for a code or backup code; "I've lost them" points to support's
   24-hour reset. *Flexible alternative:* the emailed link alone suffices, relying on the 14-day undo and the notice to the
   address.
7. **The day-14 "now final" email:** **RULED: yes.** *Recommended:* yes, one short service message before the address is wiped.
   *Alternative:* none.
8. **The emailed link's life:** **RULED: 1 hour.** (A small call; the undo link is 14 days, ruled.)

The drawing's own calls (Asks tab of the drawing), all **RULED 2026-12-14 as recommended**:
- **D1, the lime on the close screens:** Keep my account is the lime; Close my account is the white button (screens 2 to 5, 12).
- **D2, the door:** one door, the last card on Sign-in & security (§2 ruling 5).
- **D3:** moot (no Account-page row).
- **D4, the one button on the "closed" screen:** "Back to sign in" (every session has already ended).
- **D5, the confirm button in the re-confirm windows:** the red tint the deletion window uses (a one-prop option on the code
  window).

**Stage 2 asks (2026-12-14) — ALL FOUR RULED as recommended by the owner 2026-12-14:** S2-1 Stage 6 builds the day-14
deletion of such a team with the nightly route, through staff's club-deletion path; S2-2 people removed before the change stay
"a coach"; S2-3 the ban keeps stopping mail, and banning a paying owner warns and offers to end the plan (Stage 4 or a
support-console follow-up; until then support checks for a paid plan before banning); S2-4 Ban stays refused during an open
closure, with a "stop this undo" action only if the case comes up.
- **S2-1, a paid coach team with no other staff, whose coach no record names** (§6.2 "No other staff"). As ruled it is
  deleted at day 14. Stage 2 did not build that: deleting a whole paid organization from a nightly job is its own step, and
  the case is narrow (a coach with any season's coaching record is kept as a name, and the team then stays). *Recommended:*
  Stage 6 builds the deletion with the nightly route, through the same path staff use to delete a club. *Alternative:* the
  team stays as a free team nobody owns (support can delete it), and Stage 4's words drop "deleted".
- **S2-2, someone removed before this change** has no kept club name. *As built after the review (recommended):* their
  records keep reading the caller's words ("a coach"), as the 2026-09-22 choice has it. The first build used their own
  account name; the review showed the person can rewrite that name from their own browser, so a removed coach could choose
  what their old club's records call them. From now on, a removal keeps the club's own name, so this applies only to people
  removed before. *Alternative:* their account name (self-written) for them.
- **S2-3, a support ban now stops mail too.** The one check reads the ban, so an account support banned is sent nothing
  (the policy notices already left banned accounts out). ⚠ `/legal` 2026-12-14: if the banned person still owns a PAID plan,
  Terms §8 promises the owner 30 days' email notice of a price change, and a ban that silences it breaks our own promise.
  *Recommended:* keep the rule, and Stage 4 (or a support-console follow-up) has a ban of a paying owner say so and offer to
  end the plan; until then support checks for a paid plan before banning. *Alternative:* plan mail still reaches a banned
  owner.
- **S2-4, support's Ban during an open closure** (found by the review). Ban and lift-ban now refuse while a closure is open:
  the close already holds the ban and only the person's undo link lifts it, so the two would overwrite each other. The
  consequence: support cannot stop a person from undoing their own close (for abuse found during the 14 days). *Recommended:*
  keep, and if that case comes up, a later stage gives support a "stop this undo" action. *Alternative:* build that action now.

**Stage 2 review (2026-12-14): `/review` high-risk (five finders), `/accounting`, `/legal`.** Fixed in Stage 2: a close
that fails part-way (a database error, Stripe refusing a plan's end, the email itself) is now rolled back in full and throws,
so nobody is left closed with no undo link (the token lives only in the email); an undo that fails part-way puts the closure
back to `closed`, so the same link finishes the job; two owners of one club closing at once are caught by a re-count after
the close's own seat goes (both may lose, neither orphans the club); a plan the coach had already set to end, or one nothing
bills (staff-comped), is left alone (undo would have reversed the coach's own cancel; ending a comped plan now could never be
undone); the rows that cannot be put back (alert addresses, calendar feeds, outstanding invitations) go last; only OUTSTANDING
invitations go at close (an accepted one is the record of who invited a coach); the day-14 email is claimed before it is sent
(two runs never both send) and a send that fails never holds up the wipe; the wipe runs an hour after the undo window shuts;
suspending is batched (hundreds of chat rooms); the Stripe email move finds the address in any letter case, pages, and stops
on a database error rather than blank an address a live owner needs; a free team that became a paid team's base is never
deleted by the wipe; a removed person is no longer named by their own self-written account name (S2-2); support's Ban
refuses during an open closure (S2-4); resending a pending invitation to a closed account sends nothing.
`/accounting`: no must-fix (closing follows Terms §8's no part-period refund; moving or blanking the Stripe email changes no
issued invoice; RECORDS_RETENTION_AND_LOCATION.md updated). `/legal` (ACCOUNT_DELETION_AND_RECORDS.md): the kept names match
the draft policy §9; two defects carried below.

**Carried from the review to later stages:**
- **Stage 6, MUST before the policy's closing section is frozen (`/legal`):** the draft promises a bare name "with no email
  address", but addresses are saved INSIDE club history rows (the "member removed" row, and any other history row that copies
  an address), and the club's member history log shows the address of people no longer in the club. The wipe clears the
  closing person's address from those rows (a census of history rows that copy an address first), or the policy says they
  keep it. Recommended: clear it.
- **Stage 6 (`/legal`):** a club's kept name must go when that club's organization is deleted, and a placeholder left with
  no club name and no record naming it is then deleted.
- **Stage 4 words:** a plan the coach had already set to end, a comped plan and a plan on free time are left as they are by a
  close; the screen says so. A refused plan end (Stripe down) now stops the close: the screen says "try again".
- **Low, recorded:** two removals of one person from two clubs at the same moment can lose one kept name (the names are
  written as one set); a staff action racing a close in the same second can still delete the account; a wiped link reads
  "this link doesn't work" rather than "expired" (its token is cleared at the wipe); a close of an account support had
  already banned would lift that ban on undo (a banned person cannot sign in to close; Stage 5's public request page must not
  close a banned account); the wipe ignores a sign-out that fails (the account is banned for good first).

**Stage 3 asks — ALL RULED 2026-12-14 as recommended** (owner, in the Stage 3 session: S3-1 "Plan follows the payer", S3-2 to S3-4 "Take all three", S3-5 "Email the other owners"). B and C are built on these. Found before building B, argued from
the code (`/accounting` review: `docs/agents/accounting/CLOSE_MY_ACCOUNT_STAGE3_HANDOVER_BILLING_REVIEW.md`):
the Stripe customer of a paid coach team is the **buyer's own** (`lib/team-checkout-customer.ts`: found by
`billing_owner_user_id`, then `metadata.ownerUserId`), it holds their name, address, tax ID, card and invoices, and the card is
the subscription's default method. "Keep my plan" only clears the cancel. So a handover that moves the owner role leaves the
old owner's card charged at every renewal, and the in-app "Payment method & invoices" door (`/api/billing/portal`, gated on
the owner ROLE) would open the old owner's billing record to the new owner. The prompt's option ("the new owner adds their own
card") is therefore rejected: it would put the new owner inside the old owner's personal billing record.
- **S3-1, who pays after a handover (B) or when the head coach steps in (C).** **RULED: the plan follows the person who
  paid.** The team's owner moves at once (the workspace organization's `owner` role and `primary_owner_user_id`); the plan
  is set not to renew (the cancel rule: paid through its date, no refund; C's close already does this); the old card is never
  charged again; "Keep my plan" on a plan ended by a handover or a close is refused to everyone but the payer (the close's
  undo); the new owner keeps the paid features to the date, then picks the plan up with their own card (their own billing
  record and invoices). `billing_owner_user_id` is NOT moved at handover: it moves when the new owner pays (the checkout
  already writes it), because moving it would hand the new owner's next checkout the old owner's billing record and file the
  old invoices under the new owner on the tax record. `/accounting` must-fixes that come with it: the "Payment method &
  invoices" door and the plan page's card and invoice panels open only for the billing owner; the new owner's purchase never
  starts a second live plan while the old one runs; at the old owner's wipe, a handed-over team's old billing record has its
  email blanked rather than moved to the new owner. *Later improvement, flexible:* the new owner starts their own plan before
  the date, beginning on the paid-through date, so there is no gap (a `/billing` + `/accounting` piece of its own).
  *Alternative:* the old owner may choose to keep paying for the new owner (needs them to keep billing access; recommended no
  for now).
- **S3-2, undo after the head coach was made owner (C).** **RULED:** the head coach stays an owner (two owners); the team's
  owner column goes back to the returning person, and Keep my plan renews on their own card, as ruled. *Alternative:* undo
  takes the head coach's ownership back.
- **S3-3, a team with several head coaches (C).** The code allows several (only "never the last one" is guarded). **RULED:**
  the longest-serving active head coach (earliest seat) becomes owner. *Alternative:* every active head coach becomes owner.
- **S3-4, the old owner after handing over (B).** **RULED:** they stay on the team's staff with their coaching role
  unchanged, and stop being an owner (no plan & billing). *Alternative:* they stay a co-owner too (then closing must end a plan
  they pay for even with two owners, a change to the close engine's "alone owns" rule).
- **⚖ S3-4 widened (owner 2026-12-16, binding): on a Coaches Portal the OWNER IS ALWAYS A HEAD COACH.** Found when Olive
  handed a team to an assistant: the new owner could not open Staff, and losing Olive would have left no head coach. So a
  hand-over (support's Make owner too) makes the target a head coach; the owner cannot be demoted or removed from the staff
  (portal Staff page and the club staff tool); the owner's row says "Owner" and offers "Hand the team over", and any other
  head coach's row offers "Hand over head coach". The old owner's seat still doesn't change. Legal check, same day: no
  Terms, Privacy or CASL edit needed. Unchanged: a sole owner who closes their account on a team with only assistants still
  leaves no head coach, and support acts (S3-3).
- **S3-5, tell the club's other owners (`/legal` recommended).** Only the new owner is emailed today; the other owners see an
  audit line. An owner can therefore quietly add someone who can ask for the club's deletion. A short notice to
  every other active owner ("{owner} made {admin} a co-owner"), a new logged email kind. **RULED: email the other owners**
  (built with B). *Alternative (not taken):* the audit line only.

**Stage 3 A review (2026-12-14): `/review` high-risk (four finders), `/legal`.** Fixed: the Members route's last-owner guards
counted an owner whose account is closing (status suspended for 14 days) as an owner, so the last ACTIVE owner could demote or
remove themselves; they now count active owners only. The Members save (role, status, level facts) is now conditional on the
role it read, so a Manage window opened before a promotion can never suspend or re-role the new owner (409 "their role changed
while this was open"). The co-owner action says "already an owner" when another owner got there first; a database error says
"it didn't go through", never "no longer an admin"; a preview club's unsent email is not reported as sent; the audit line is
written before the two-step step. `/legal`: no must-fix, no new Terms acceptance; CASL service message; applied "You stay an
owner too" (the new owner can demote you, so "until you close your account" over-promised) and support@ for "didn't expect
this" (a security report). The help guide's "ownership can't be transferred through the admin panel" was untrue and is
corrected. **Carried, low:** two owners demoting or removing each other in the same instant can still both pass the count
(pre-existing); an owner promoting an admin while BOTH close in the same instant can leave the club with no active owner (the
re-count watches only clubs the closer owned when the close began); an owner whose own close lands mid-request can still
promote; the support audit view and the platform story print "Admin → Owner" rather than "Made a co-owner"; a co-owner keeps
the admin row's capability overrides (inert for an owner, as with staff's transfer and a role change). `/legal` for a lawyer's
eye when the owner chooses: whether one owner may alone appoint another with the power to delete the club's records.

- **Found, not asked:** a coach who already owns a paid team is refused as the new owner (one paid team per person,
  `lib/team-workspace-owned.ts`, checked on the recipient by nothing today; the refusal will say so). A team's staff are
  already members of its organization (role `coach`, `lib/assistant-invites.ts`), so a handover changes a role, never adds a
  membership. Stripe's customer email does not follow a handover (it is the payer's).

**Stage 3 B and C build (2026-12-14).** Owner, in the build session: the door is a coach's access window on the Staff page
(recommended); the old owner losing in-app access to their own card and invoices after handing over is **accepted for now and
recorded as a later improvement** (recommended). Found at build: must-fix 1 was widened to plan moves, a club purchase and
cancelling (a club purchase after the date would otherwise land on the old payer's Stripe customer, so the new owner takes the
team plan up first, on their own customer); "Keep my plan" is payer-only on EVERY ending, not only the two new reasons (a team
its owner set to end before handing over keeps that ending's own reason). Three Stage 3 A guards were left behind by its
role-conditional Members save and are brought up to date (plan-billing-admin-host's mock, team-structure 2a/3a anchors).
The hand-over window is not in the layout sweep: no sweep login owns a coach's own team (the Premium coach fixture is in a club);
`coach-staff` is clean at 361/768/1440.

**Stage 3 B/C review (2026-12-14): `/review` high-risk (five finders), `/accounting`
(`docs/agents/accounting/CLOSE_MY_ACCOUNT_STAGE3_BUILD_REVIEW.md`), `/billing`, `/legal`
(`docs/agents/legal/CLOSE_MY_ACCOUNT_STAGE3_BC_REVIEW.md`).** Fixed: the step-in now asks the hand-over's own refusals of the head
coach (another live paid team, another free-time team: the next head coach steps in instead, never a close that fails on the
free-time index); a step-in whose owner column cannot move puts the role back itself before refusing (it was left an owner the
rollback never saw), and a column that moved meanwhile is "no step-in"; a take-back that fails no longer stops the closer being
let back in, and undo's column restore is best effort; closing ends only a plan the closer pays for (an older ownership transfer
left owners who are not payers); the payer gate covers only a plan a PERSON pays for (club-paid teams and free time nobody paid
for were refused); cancelling the running plan is payer-only too; the wipe's Stripe-address rule no longer blanks a CLUB's
customer that also sits on a club-paid team; once the plan is set to end a hand-over stands (a failed record line is logged,
never a put-back over a plan still ending); a seat id that is not a uuid is "not on this team"; one request per double press;
the page's server-drawn nav is drawn again after a hand-over; the step-in's record line keeps the old Stripe ids (/accounting
rec. 5); the four refusals that told the owner about another person's account (closed, barred, a team elsewhere) read one line
(/legal). `/accounting`: must-fixes 1–4 honoured, no new must-fix, no tax sign-off needed. `/billing`: no gate, price or
packaging change; safe to hand off.

**Owner asks from the Stage 3 B/C review — S3-6, S3-7 and S3-8 RULED as recommended by the owner 2026-12-14 (all three built
on dev 2026-12-14, the build block below; S3-6 before Stage 3 B/C reaches production; build prompt [CLOSE_MY_ACCOUNT_S3_6_TO_8_BUILD_PROMPT.md](../active/CLOSE_MY_ACCOUNT_S3_6_TO_8_BUILD_PROMPT.md)):**
- **S3-6 (/legal must-fix before PRODUCTION), the Terms against a handed-over team.** *Ruled: the recommended option* — the
  payer gets their own invoices and a way to cancel back in the product; no Terms change. The Terms in force say only owners buy,
  change or cancel (§3), invoices are always on your billing page (§6), and renewal notices go to the account owner (§8). After a
  hand-over the payer is no longer an owner and has no billing page. *Recommended:* give the payer back a route to their own
  invoices (and to cancel) in the product, which also closes the accepted gap above. *Alternative:* one Terms sentence each, in
  a new Terms version. Either before Stage 3 B/C reaches production.
- **S3-7, the new owner's free trial.** Taking the team up on their own card makes a new Stripe customer, so the checkout may give
  them a fresh trial. *Recommended:* no trial on a team that was already paid for (a `/billing` piece). *Alternative:* allow it.
  *Ruled: no trial.*
- **S3-8, support's transfer-ownership route.** A payer who stops being owner any other way (the platform-admin transfer, or an
  older transfer) keeps a plan renewing on their card that nobody can stop in-app, and the payer gate now locks the new owner
  out of it. *Recommended:* that route ends the plan the way the hand-over does. *Alternative:* support stops the plan by hand.
  *Ruled: that route ends the plan the way the hand-over does.*

**S3-6 to S3-8 build (2026-12-14, on dev, not committed yet; prompt above):**
- **S3-7 built.** The team checkout withholds the trial when the team it reactivates was paid for before (a stored subscription
  on `team_workspaces`, which a handover and the subscription ending both keep), beside Keep Premium and a returning customer:
  `lib/team-payer.ts` `teamWasPaidFor` / `teamCheckoutTrialDays`, `lib/team-payer-server.ts` `reactivatedTeamWasPaidFor`. No
  column; no words change (the take-up page already says "If your plan starts with a trial…").
- **S3-8 built.** Support's Make owner on a coach team (the organization's own kind decides; a flipped club keeps the club path)
  runs `handOverTeam` for every active owner (`outgoingUserIds`, door `operator`): the target must be an active coach on the
  team with no other paid team; old owners become `coach` (not `admin`: in a coach team an admin holds nearly every organization
  capability and a seat, and could never be handed the team back); `primary_owner_user_id` moves; a plan an outgoing owner pays
  for ends with `HANDED_OVER_REASON`; both people get the handover emails in a support wording; the platform audit keeps the old
  Stripe ids. The window asks the route first (`GET`, the same checks with `checkOnly`) and says what happens to the plan, or why
  the person can't be owner (Close alone). Clubs unchanged. **Older transfers counted 2026-12-14 (counts only): 0 on production,
  0 on dev** — nothing to end, no owner ask.
- **S3-6 drawn; the four asks RULED as recommended by the owner 2026-12-14:** (1) Keep my plan is NOT offered to the payer, and
  the payer's Stripe page shows invoices, the card and the billing name only (so Stripe's own Renew is gone too; a payer who
  wants to keep paying asks support); (2) each card names the new owner (an Owner line, the name the team shows); (3) Stop
  renewing, with one confirm window, on a card whose plan still renews on the payer's card; (4) its own row on the phone list and
  its own rail entry on a desktop, opening one page, shown only to a person who has such a plan. [Drawing](https://claude.ai/artifact/D7KZdaydfqY54wPGoszwzb)
  (`CLOSE_MY_ACCOUNT_S3_6_PAYER_DRAWINGS.html`): "Plans you pay for", a row and a rail entry in the personal Account area opening
  one page of cards (the team, where the plan stands, who owns it, Invoices and card); a second, narrower Stripe portal setup for
  the payer (invoices, card, billing name; no cancel, renew or switch) because today a renewal on Stripe's page counts as the payer
  keeping the plan; Stop renewing in-app for a plan still renewing on the payer's card; the cards also read the handover's record,
  because at take-up the team's billing record moves to the new owner's customer. Asks 1-4 (Keep not offered; name the owner;
  Stop renewing; its own row) are on the drawing's last tab.
- **S3-6 built to the ruled drawing.** `/account/plans` (a phone row "Plans you pay for" with the team on its second line, and a
  rail entry under Notifications, both only when the signed-in person has such a plan): one card per team in four states
  (Renews, Payment failed, Won't renew, Ended), the plan, the date, the Owner line and "Invoices and card" ("Invoices" once
  ended). The cards read the team's live billing record and, for a team whose record no longer names the person, the
  hand-over's own record line (its old Stripe customer). Stripe's page opens on the person's own customer with a SECOND portal
  configuration under its own metadata key (`fieldlogichq_payer_portal_version` v1: invoices, card, name/email/tax ID; cancel and
  plan changes off), returning to the page. Stop renewing (a renewing real subscription only, one window) runs the owner's
  cancel-at-period-end with its own reason `payer_stopped` (the owner may not renew it on the payer's card; support may keep
  it at the payer's request, since the payer's page has no Keep, /review 2026-12-14) and tells the owners in their own email, `team_plan_stopped_by_payer` (a new logged account kind), never the
  "Your plan ends on… Keep" email written for the person who cancelled. The new owner's plan page note and the hand-over email
  now point at Account › Plans you pay for. Built differences from the drawing: the ended card carries no Plan line (the
  hand-over's record keeps no plan name), and the window says "The team's plan won't renew" without the plan's name.
  ⚠ **For /billing:** the Stripe audit script checks only the owners' configuration key, so the payer configuration is not
  audited yet (the audit is shared automation, not changed here).
  **/review 2026-12-14 (high-risk, four lenses): 14 fixed** (above, plus: every hand-over line naming the payer keeps their card;
  support's preview says when the payer is not an owner; the owner's plan page points at Account only once the payer has left the
  owners; the row hides until two-step is passed; a refused stop redraws the card). **Carried, low:** Stripe's
  `subscription.updated` arriving before our own row (milliseconds) would also send the owners the standard "ends on… Keep"
  email (an owner's cancel has the same race); a double click past the pending check could email the owners twice; the
  `org_audit_log` read by `payload->>billingOwnerUserId` has no index (1 row on production, 285 on dev, 2026-12-14): add a partial
  index on `action = 'team_handed_over'` before it grows; a plan end that fails after Stripe was told leaves the plan ending under
  the old owners (Stage 3's own hazard); support's preview can promise a stop on a team with no real subscription; the owners'
  email names the payer only while they are still on the team.
  **/accounting, /billing, /legal 2026-12-14: no must-fix, safe to hand off** (reviews in
  `docs/agents/accounting/CLOSE_MY_ACCOUNT_S3_6_TO_8_REVIEW.md` and `docs/agents/legal/CLOSE_MY_ACCOUNT_S3_6_TO_8_REVIEW.md`).
  Applied: the stop window says how to undo it ("To keep it after all, write to us at support@…", Terms §8's keep-your-plan
  promise). **Open, for the owner:** (a) one Terms §3 sentence in the next version (the payer may stop their own card and keeps
  their invoices; minor under §18); (b) when the payer stays on a plan renewing on their card without being an owner (only an
  older transfer or the payer never owning it), the renewal and failed-payment emails still go to the owners only, so the person
  charged isn't told (`/plan`); (c) a Stripe test-mode look: does Stripe's page show its own Renew on a plan set to end once
  cancel is off? If it does, the payer can undo their own stop there (their own card, a product call). **For later stages:** the
  closure email says "download your invoices first" (Stage 5 words); losing the hand-over's record line is logged only, and the
  ended card depends on it (alert on it); a team whose earlier subscription never charged loses the trial too (conservative).

**Carried, low (from the review):** a hand-over racing the caller's own close, the target's close or the target's removal from
staff can leave an odd owner set (the windows are one request wide); two owners of different teams handing to the same coach at
once can both pass "one paid team"; a rolled-back promotion does not restore a waiting board role or level limit (neither exists
in a coach's own team); the plan page flashes the payer's buttons until its read arrives; on free time after a paid plan the plan
page still shows the card button, which the route refuses; the confirm window does not show the paid-through date (the emails
and the plan page do); the new-owner email says nothing when the plan was already ending; a closed payer's wipe blanks the payer,
after which nobody but Stripe's own doors can Keep; support's Keep on a `handed_over` / `account_closed` ending is refused, as
ruled; a non-payer new owner cannot start a club until they take the team plan up (protective; its words could say so); the
customer email is blanked even where the closing payer leaves a co-owner (/accounting rec. 6 as written); /accounting rec. 7
(the new owner needs their own billing address) and /legal's step-in email wording go to the one `/marketing` words pass; the
close window (Stage 4) must say the head coach becomes owner and is emailed the closer's name (/legal). `/legal` for a lawyer's
eye when the owner chooses: whether the automatic step-in is an automated decision under Québec Law 25.

**Stage 4 ask (2026-12-15) — RULED as recommended by the owner 2026-12-15 ("Stop them renewing").** Found before building
Stage 4, argued from the code: `isCoachPaidPlanToEnd` (`lib/account-close.ts:164`) ends a plan only when the closer pays for it
**and** alone owns the team. Two kinds of plan therefore kept renewing on a closed account's card, with no way left for that
person to stop them (at day 14 the wipe blanks them as payer, after which only support or Stripe can act): (a) a team they
handed over (S3-6's "Plans you pay for"), and (b) a team they co-own while paying for it (for example after an undo, when the
head coach who stepped in stays a second owner, S3-2). **Ruled:** closing stops each plan that renews on the closer's card on
a team they do not alone own, exactly as **Stop renewing** does (reason `payer_stopped`, the team's owners emailed with
`team_plan_stopped_by_payer`, paid through its date, no refund); the close screen lists each one as one line ("{team}'s plan
won't renew on your card; paid through {date}"); undo puts them back to renewing through the engine's keep path, recorded in
the closure snapshot like the owned plan. A refused stop (Stripe down) stops the close, as for the owned plan. *Alternative
not taken:* leave them renewing and warn, pointing at Plans you pay for.

**Stage 4 scope (2026-12-15) — RULED as recommended by the owner 2026-12-15 ("Pull both into Stage 4").** Found at the start
of Stage 4: the Stage 4 prompt said the confirmation email already existed, but no sender did (`closeAccountNow` takes it from
the caller, and nothing called it). The close is all or nothing and the email carries the only copy of the undo token, so a
close from the app cannot run without it, and its undo button needs the landing page. **Stage 4 therefore also builds email
13a (closed, with the undo link) and frame 9 (the undo landing page, three states, acting only on a press) with its route.**
Stage 5 keeps the public request page, check-your-email, the emailed confirm page (frames 10 to 12); the day-14 email (13b)
goes with the nightly wipe. *Alternatives not taken:* screens with the confirm not wired; Stage 5's part first.

**Stage 5 asks (2026-12-15) — ALL THREE RULED as recommended by the owner 2026-12-15 ("go with your recommendations").**
- **S5-1, how the emailed link proves it is them.** The link is the sign-in service's own one-time link (1 hour: the
  project's email-link life, as the reset and verify emails already say), wrapped in our scanner-safe page so a mail scanner
  that opens links changes nothing. Pressing it signs the person in for this purpose and lands on the confirm page; a person
  with two-step types a code or a backup code there ("lost them" points to support's 24-hour reset); the close then runs with
  `via = 'web_request'`. No new table. Consequences told to the owner and accepted: **Keep my account leaves them signed in**
  on that browser (as a reset link does); the confirm page acts only for a session that **arrived by an emailed link in the
  last hour** (a person signed in by password is sent to the in-app close, so the public page is no way around the app's
  password re-check); a person with **no password** can close here (the link is the proof, as for a reset; in the app they
  still set one first); frame 12c's button goes **into the account's close screen** (they are already signed in) instead of
  a sign-in page. *Alternative not taken:* our own link and table with no session (an authenticator code cannot be checked
  without one, contradicting ask 6).
- **S5-2, the request email's words** (`/marketing` 2026-12-15): subject "Close your FieldLogicHQ account?"; heading "Close
  your account?"; lead "We got a request to close your FieldLogicHQ account. The button opens a page that shows what closing
  does. Nothing changes until you press Close there."; button "Review and close my account"; "The link works for 1 hour, and
  once."; "If this wasn’t you, ignore this email. Nothing happens unless you press the button, and your account stays as it
  is. You can reach us at {contact}." A service message, logged on the person's Story (kind `account_close_request`).
  *Amended 2026-12-15 on /legal's word (told to the owner):* the lead ends "Nothing closes until you press Close there."
  (opening the link signs that browser in, so "changes" was loose).
- **S5-3, the page address:** `/auth/close-account`, beside the other sign-in pages. Store listings link to it.

**Stage 6 asks (2026-12-15) — ALL FOUR RULED as recommended by the owner 2026-12-15.** Found before building, argued from the
code: the dev census counted 51 club history rows (`org_audit_log.payload`: `member_invited`/`member_removed` key `email`,
`plan_move*` key `actor`, `team_moved_into_club` and `team_org_ownership_transfer_completed` key `actorEmail`) and 8 staff-request
rows (`club_site_staff_requests`, `photo_staff_requests`, `news_instagram_staff_requests`: `told_by_email`, `taken_off_by_email`,
`put_back_by_email`, no user id) holding an address, none scrubbed by `SCRUB_COPIES`; the live-season `rep_team_coaches` row
(Stage 2's carried item 2) was not in the build prompt.
- **S6-1, email 13b's words** (`/marketing` draft, `/legal` checked 2026-12-15): subject "Your 14 days are over. We’re deleting
  your sign-in today."; heading "Your 14 days are over"; lead "You closed your FieldLogicHQ account 14 days ago, and the undo
  link has ended. Today we’re deleting your sign-in and contact details."; what stays (*amended after the `/legal` review, owner
  2026-12-15*, replacing 13a's sentence): "Some records stay: what you agreed to and what you paid, our own security records, and,
  if you had unsubscribed from our promotional email, your address on our do-not-email list."; "Keep your invoice emails from Stripe. We can’t find them for you now."; "You can sign up again at any time with a
  new account. It starts empty."; "This is the last email we’ll send you about this account."; "Questions? You can reach us at
  {contact}." No button, no offer, no price. A new logged kind on the person's Story (`account_closed_final`). `/legal`: never
  "deleted", "for good" or "bare name" (it goes before the wipe); "about this account", not "to this address"; signing up again
  with the same address is proved on dev (the wipe moves the sign-in to a placeholder or deletes it). *Alternatives not
  taken:* drop the invoice line; subject "Last email: …".
- **S6-2, addresses inside club history rows** (the `/legal` MUST carried from Stage 2): **the wipe clears this person's address**
  from the club history rows that copy it (found by the address itself, read before the sign-in is replaced, and matched
  exactly); the club's member history then shows the kept name. *Corrected at build (told to the owner):* the three
  staff-request tables record which of OUR staff acted, read only in our console, so they are our staff records and stay. FieldLogicHQ's own staff and
  security logs (`platform_audit_log`, `platform_events`, `platform_admin_visits`, `platform_record_opens`) keep addresses as our
  security records, and the policy says so (`/legal` checks A6's words). *Alternative not taken:* the policy says club history
  keeps the address.
- **S6-3, a paid coach team at day 14 with no other staff** (S2-1): the wipe **ends the subscription at once, no refund, and
  deletes the team** through staff's organization deletion, pulled into one lib function. Money still in flight (an open
  dispute, a bank debit clearing) keeps the team and the job retries it each night; the person's own details are wiped on day 14
  regardless. The Stripe customer and its invoices are kept (our records). The deleted organization's kept names go with it, and
  a placeholder account left with no club name and no record naming it is then deleted. A paid team with other staff stays.
  *Alternative not taken:* keep the team until its paid-through date (the close screen's words change).
- **S6-4, the closed coach on this season's coach list** (Stage 2 carried item 2): **the wipe removes the live-season coaching
  row** the way "remove coach" does (`deleteProjectionRow`); past seasons keep the name. During the 14 days they still show, so
  undo restores nothing extra. *Alternatives not taken:* remove at close (undo must put it back); leave them listed.
- **CASL NOTE (Stage 4 review), not an ask:** an address-level list exists (`email_address_stops`, mig 547: "no more promotional
  email" for an address). At the wipe, a person with a `user_marketing_opt_outs` row has their address copied to it (source
  `account_closed`) before that row is deleted, so the unsubscribe outlives the account.

**Stage 6 reviews (2026-12-15): `/review` high-risk, `/legal`, `/accounting`.** No critical finding. Fixed at build:
- **Waiting teams can't starve a new closure** (`/review` high): the batch reads fresh closures and waiting ones separately, and
  waiting ones get a slice of their own (`WAITING_SLICE`, 5).
- **The coach list comes off before the count** (`/review` medium), so a list row never keeps an account as a placeholder.
- **A remembered team is checked again each night**, not trusted from the snapshot; a team with no team record is never deleted (its
  other coaches can't be counted). A refusal other than money still moving is reported as an error (`captureError`).
- **History addresses are found by the person too** (`/legal`): a row about them loses `email`, a row by them `actor`/`actorEmail`;
  every match is gathered before anything changes (no paging miss).
- **Support's line** says when the 14 days are over and the wipe is next, and when a paid team is still waiting; it never says
  "only they can reopen" after the undo has ended (`/review` low).
- **The deletion record keeps the ended plan's facts** (`/accounting`): subscription id, status, paid-through date and an unpaid
  invoice's id, in the `delete_organization` audit line. An unpaid invoice is recorded, never voided here.

**Owner asks from the reviews — BOTH RULED as recommended by the owner 2026-12-15:**
- **Terms gap (`/accounting` MUST, `/legal` agrees):** Terms 2026-12-11 §8 says a plan "stays fully active until the end of the
  period you have already paid for", and the no-refund rule rests on that; S6-3 ends it at day 14. **Ruled: a sentence in the
  next Terms (and Data Terms) version**, modelled on the club-move carve-out (closing your account ends a paid team only you
  coach, with no refund), served before the first production close of a paid team. The code stays as built. **Owed:** `/legal`
  drafts the sentence with Stage 7's policy words (A6); it is a release condition with them. *Alternatives not taken:* refund the
  unused time by credit note; keep the team to its paid-through date.
- **13b's "what stays" sentence (`/legal` SHOULD):** **ruled and built**: "Some records stay: what you agreed to and what you
  paid, our own security records, and, if you had unsubscribed from our promotional email, your address on our do-not-email
  list." *Alternative not taken:* keep 13a's sentence.

**Carried:**
- **Stage 7 policy MUSTs** (`drafts/PRIVACY_POLICY_STORE_APP.md` §9, `/legal`): drop "wiped for good / can no longer tell whose
  account"; name the kept records (staff logs, the 90-day sent-email log, the closure record, the do-not-email list, Stripe);
  say two emails "if we can"; fill the paid-team placeholder with S6-3 and add an exception to the 365-day bullet; "except the
  records named below"; a do-not-email list sentence.
- **Staff-request tables keep the address** (S6-2 correction): a deliberate deviation for A6's words to state.
- **`/legal` SHOULDs:** a failed kept-names removal on a club delete is an audit line with no automatic retry; a way to clear
  the do-not-email entry when the person signs up again and opts in. A club's own typed entries stay.
- **`/accounting` SHOULDs:** a webhook (`customer.subscription.deleted`) racing the delete can make it fail; the next night retries.
  An incomplete first invoice could be voided; a past-due one never.
- **Timing (low):** `forgetClubKeptNames` reads every account, 1,000 a page; fine at today's size.
- **Owed:** a `LEGAL_INDEX.md` row for the Stage 6 review.

**`/simplify` (2026-12-15).** Applied: the history clear is one paged read instead of five passes over an unindexed table
(the quoted, escaped address proved on dev to match only itself, by id rules unchanged); one shared LIKE escape, link-key split,
address-stop write and closure-line type; support's callout is one wrapper. **Fixed after a targeted `/review` (2026-12-15, owner: fix now, own commit):** staff's
live-subscription refusal read only the organization row; a coach team's subscription may sit only on its workspace row (the
retired club add-on by design, none on dev or prod; a coach purchase for a moment between its two writes). The delete now reads
the plan once, the way every plan ending does: staff are refused whenever a live plan exists anywhere, a read that fails
refuses, and the wipe refuses (the team waits) rather than end a plan that is not coach-paid. **Skipped, recorded:** the remembered-team empty-payer rule (the deeper fix keeps the payer column while a team waits: a
behaviour change); kept names in their own table with a cascade (wide, Stage 4 storage); Ban/Delete gated on the server rather
than the page (works today); indexes on `org_audit_log.target_id`/`actor_id` (a migration, if the table grows); the unsubscribe
page's own stop write (a guard test pins its text).

**Stage 7 asks — ALL FOUR RULED as recommended by the owner 2026-12-15:**
1. **Where the closing section lives:** a **new small Privacy version** that adds only the closing section (and what it needs)
   to 2026-12-11, so Close my account is not held by the store app's policy; the store-app draft is reconciled with it
   afterwards. *Not taken:* serving the whole store-app draft.
2. **The Terms sentence:** `/legal` judges whether it is a significant change under Terms §18; if not, a new version with
   **notice only** (`oldestAccepted` stays). The Data Terms version goes in at the same date only if `/legal` says clubs need it.
   *Not taken:* everyone accepts again.
3. **Two walks**, each with its own Copy-summary button: (A) handing a team over and the plans you pay for (Stage 3 B/C, S3-6 to
   S3-8); (B) closing, undo, the public page, the wipe and support's line (Stages 4, 5, 6).
4. **Carried `/legal` SHOULDs:** (a) a failed kept-names removal after a club delete stays an audit line with no retry, said so
   here (club deletes are rare and staff-run); (b) a person who signs up again with an address on the do-not-email list and opts
   in to promotional email has their fresh opt-in **clear the address stop**. (b) needs a small build; the owner chooses here or
   as a project line once it is scoped.

**Stage 7 whole-project review (2026-12-15, high-risk, four lenses):** five confirmed defects fixed in the working tree (a closed row over a working account is never wiped; a rollback that cannot restore one row still unbans; a failed organization read is no longer "deleted"; the in-app close refuses a banned account; a paid team waits while another person on it is in their own 14 days). The carried list (support Keep on a stopped plan, retention clocks, address copies outside the scrub list, the identity row) is in [CLOSE_MY_ACCOUNT_STAGE7_REVIEW.md](../../agents/legal/CLOSE_MY_ACCOUNT_STAGE7_REVIEW.md).

**2026-12-16 · A club we've been asked to delete stops renewing (owner: "yes, build both, with the legal and accounting reviews").**
Found on walk B: the close stopped team plans, never a club's, so a sole owner who asked us to delete and then closed left the
club's card being charged with nobody able to cancel; the request window never said a request cancels nothing.
- The close sets that club's plan not to renew (only when nobody else owns it and a deletion request is open; paying statuses
  only; undo turns it back on). The screen, closed screen and email say so. A trial reads as a trial; a payment being retried
  is said to be possibly still taken.
- The request window adds "Sending this doesn't stop the plan renewing." while it would still renew (A11 stands).
- `/legal`: `ORG_DELETION_REQUEST_WINDOW.md` addendum; Terms draft 0.2. `/accounting`:
  `CLOSE_MY_ACCOUNT_CLUB_PLAN_REVIEW.md` (a club on staff free time was skipped: fixed).
- **Team lines too (owner: "fix the team wording"):** a team plan on a free trial or with a payment being retried never reads
  as paid, on the close screens, the closed email, the two emails to other people (team owners; the head coach who takes
  over), and the undo and reopen lines, which now say "before it ends" for every plan.
- **/review 2026-12-16 (high-risk, four lenses), fixed:** undo no longer reverses a change a person made to the waiting
  ending since (support's cancel, a move to free); the request window still opens when the plan can't be read; a club's
  stored date already past is not quoted.
- **Walk:** walk B steps B6 to B12 (`close-walk-club-five`, `node .probe/close-walk-b-seed.mjs paid-club`).
- **Open:** (a) whether a club's other admins are told its plan won't renew; (b) runbook: after day 14 the club has no owner
  to warn, so staff answer the open request at the address it came from; an owner staff add later gets no ending emails and
  must be told.
- **Same wording outside the close (owner 2026-12-16: "fix that wording too"):** the two hand-over emails, the Stop
  renewing owners' email, the Stop renewing window and card label, and support's Make owner window now word a trial or a
  retried payment as the close does (never paid; a retried payment may still be taken). The hand-over window reads before
  the plan is known, so its one sentence now holds for every plan: "It runs to its current end date, and anything already
  paid isn't refunded." Tests and no walk step.
- **Left as they are (review):** a Stripe schedule made by hand blocks the close (fail closed, as for teams); an `unpaid`,
  `paused` or `incomplete` club subscription stays open at Stripe with nothing being collected; a subscription Stripe had
  already ended ends at the close.

**2026-12-16 · Words approved, three calls ruled (owner: "all as recommended"), double team fixed.**
- **Words:** Privacy, Terms and Data Terms published on dev as version 2026-12-16 (upcoming until a release; renamed to the
  promote day). Release-day count first: paid coach teams with a single staff member (review file).
- **Keep:** nobody renews the card of a person who has closed their account or been wiped, at any door but Stripe's own, a
  club's plan stopped by their close included; a coach team with no payer is refused to staff too (`cardHolderToAsk`,
  `keepPlanRefusal`). The person's own undo is unchanged. `/accounting`: no invoice, tax or books change.
- **Retention limits:** a small later job, not a release blocker: the closure record 6 years after the wipe, a prune for the
  sent-email log, a clock for customers' addresses in staff events. The policy says "no set end date today" until then.
- **privacy@ from a banned person or a lost undo email:** the owner answers by hand. No product change.
- **Double team:** a free team that is the base of a paid team the close screen already shows is not listed again
  (`freeTeamsShownAsPaid`), and its "only coach" warning goes with it.

**2026-12-16 · `/review` of that round (high-risk, four lenses).**
- **Fixed:** a paid team whose deletion waited a night now takes its free base team (players, guardians) with it; the close
  screen no longer promises to delete a free team under a paid portal; an owner with no staff seat still gets a seat line;
  the refusal has end-to-end tests; the staff help article says when Keep is refused.
- **Open, owner:** (a) the wording corrections in `CLOSE_MY_ACCOUNT_STAGE7_REVIEW.md`, **before any promote**; (b) the only
  coach of a club-linked or free-time team now gets no "only coach" warning (the old one said "deleted", which was false).
- **Open, small and left:** a club records no card holder, so Keep still works where the closer had cancelled before closing,
  where a later cancel rewrote the close's row (needs a direct call or a stale screen), or the row failed to write; a club's
  new owner and staff still see Keep and get the coach-worded refusal.

**2026-12-16 · The two open items ruled and built (owner: "yes, all as recommended").**
- **Words:** the corrections applied to the 2026-12-16 Terms, Privacy and Data Terms (review file). No promote hold left on them.
- **Only coach, team kept:** the close screen now warns (`keptTeamHelper`). A coach team that is theirs alone: "The team is
  kept, but nobody will be able to open it until we add a coach. Write to us first if someone else should run it." A club’s
  team reads "…and {club} can add another coach. Tell them before you close…", because the ruled sentence is not true where a
  club can add one. Help article updated. Read on dev for both cases; not walked in a browser.
- **Keep on a club:** left as it is (no card holder is recorded for a club).

## 17. Open questions (answered at build, recorded here)
- [x] Where a record resolves its "who" name: the club's display name while the membership exists, else the **email** (§6.4).
- [x] What the sign-in service's admin interface can remove on a kept account (§6.4; identities have no admin method, a `/dba` call in Stage 2 if wanted).
- [x] Billing mail goes to every active owner; the Stripe customer email is set at checkout and never updated (§6.1).
- [x] Which sign-ins have a password: email + password only, two small groups can have none, and nothing can tell yet (§9.2).
- [x] Every recipient resolver that must skip a closed account (Stage 2 census, 2026-12-14; test 11,
  `tests/unit/account-close-senders.test.ts`). **Most senders already drop a closed person:** they reach people only through
  a row the close switches off (an active membership: `notify()` with no list, every owner/board/desk/money/module helper in
  `lib/notify-recipients.ts`, `lib/money-notice-people.ts`, `lib/club-money-notify.ts`, the online-payment and two-step board
  emails; an active staff seat: practice plans, schedule sends, head-coach lists; an active free-team seat; a verified
  family link: every family email and bell; an active chat seat). **Push needs nothing more:** every web push address goes at
  close. **These reached a person by account and now ask one check** (`accountIsReachable` / `reachableEmail`,
  `lib/account-reachable.ts`: banned or wiped = sent nothing, which also covers a support ban): `notify()` (both roads; its
  explicit list is the main road by id, so the insights digest and every by-id bell is covered there), the portal
  free-time reminder (owner column), the purchase receipt's fallback, the new-registration alert (contact member by row),
  the support two-step reset and the club's two-step reset notices, Remove member's "access removed" email, forgot-password
  and resend-verification (same no-tell answer), staff "send a reset link" (refuses, 409), and the existing-account
  invitation (the row is still written, no email, so a club is never told the person closed). Reviewed and left: files that
  read an account only for a name, or whose recipients come from the rows above (the list with reasons is in the test).
  Address-typed mail (a contact address a club typed on its own record) is not an account's and is unchanged (§11 a).
- [x] The family document upload never writes `rep_player_documents.uploaded_by` (§3).

## 18. Records and gates
- **One app** waits on this before the first closed-test upload (board line `one-app`, `remains`).
- Production data: counts and schema only, never rows (AGENCY_RULES 2026-11-18).
- Dev first; prod is a release step. Migration `643` and the scheduled job are **watched automation**: their own commit with
  the owner's go (AGENCY_RULES 2026-09-26).
- Plan, board line and `TODO.md` carry no status wording of their own beyond the board.
