# Close my account — Implementation Plan

> **Status:** Planning. The owner ruled four calls on 2026-12-14 (§2). **No code until he has drawn and approved the
> screens (§12).**
> **Created:** 2026-12-14 · **Branch:** dev · **Board:** `close-my-account` · **PM brief:** [CLOSE_MY_ACCOUNT_PM_BRIEF.md](CLOSE_MY_ACCOUNT_PM_BRIEF.md)
> **Spawned by:** the One app plan ([ONE_APP_PLAN.md](ONE_APP_PLAN.md) §9, §10) and the A2 prompt
> ([ONE_APP_A2_ACCOUNT_AND_PLANS_PROMPT.md](ONE_APP_A2_ACCOUNT_AND_PLANS_PROMPT.md), Part A). The go is the owner's ruling of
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
- **No family, follower, scorekeeper or volunteer account ever holds a row in the 14 + 4** (family upload on
  `rep_player_documents.uploaded_by` was not verified; treat it as possible until Stage 1 settles it). Club staff and coaches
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
  how the walk runs it on dev). Next migration number at the time of writing: **642**; take the next free one at build time.

## 4. What "close" does, in two moments

**Moment 1 — at once, and reversible for 14 days** ("closed, can be reopened"). Nothing is deleted in this moment except what
costs nothing to recreate.

| Thing | At once |
|---|---|
| Sign-in | The account is banned (the existing ban lever) and every session ends everywhere. Their email stays on the account during the 14 days, so the same address cannot open a second account in that window; undo is the way back. |
| Club memberships (`organization_members`) | `status` → `suspended` (a value the column already allows; every reader of a club filters `active`, `DATA_DICTIONARY.md:61, 278, 310`). |
| Team staff seats (`rep_team_staff_memberships`) | `status` → `revoked`. Free coach teams (`basic_coach_team_users`) → `removed` (the column's "not-yet-wired soft-revoke lever", `DATA_DICTIONARY.md:3231`). |
| Family connections (`family_links`) | `status` → `revoked` (their own side only; the child's other guardians are untouched). |
| Everything that would still mail or buzz them | Notification and marketing settings turned off; every sender that builds a recipient list from an account must skip a closed one (Stage 2 census, §10 risk 1). |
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

Every one of the 261 foreign keys to `auth.users` gets exactly one verdict in a new file, `lib/account-close-plan.ts`
(sibling of `lib/member-account-keep.ts`; pure, no database), beside the other classes the columns without a key. A new key
that nobody classified fails the build.

| Verdict | Meaning | Which of the 261 (by group; the file holds the exact columns) |
|---|---|---|
| `sign-in` | Wiped at day 14 with the sign-in itself | `auth.*` (identities, MFA factors, recovery and backup codes, sessions, one-time tokens, webauthn, oauth) and the two-step tables (`two_step_backup_codes`, `two_step_code_uses`, `two_step_grace`, `two_step_owner_resets`). |
| `suspend-then-delete` | Status flips at once, row deleted day 14 | `organization_members`, `rep_team_staff_memberships`, `rep_team_coaches`, `basic_coach_team_users`, `family_links` (own side), `chat_room_members`. |
| `delete-at-close` | Cheap to recreate or personal and reversible by re-use | `push_subscriptions`, `family_calendar_feeds`, `notifications`, `notification_preferences`, `user_notification_settings`, `tournament_notification_preferences`, `user_preferences`, `fan_follows`, `fan_alert_prefs`, `user_hidden_workspaces`, `user_marketing_opt_outs`, `billing_locations`, `bank_check_drafts`, `policy_notice_sends`, `platform_user_notes` (our own staff notes about them: counted, flagged to `/legal`, see §11), `assistant_invite_tokens`. Day 14 for the ones whose loss undo should not cost the person (they are in the closure snapshot); the rest at once. The Stage 1 test decides each. |
| `scrub` | The key may blank, but a copy of contact details sits in the row, and the copy goes | `family_links.invited_email` / `claimed_email`, `family_consents`, `family_invitations`, `photo_send_refusals`, the person's own `club_helpers` row where it is their own record (and see §11 Q: whose record it is). |
| `keep-as-who` | A record names the person; the **key stays**, the account becomes a placeholder with a display name | The 14 `ACCOUNT_RECORD_LINKS`, the 4 `ACCOUNT_GUARDED_LINKS`, and the append-only `legal_acceptances` / `preview_claim_records` (their `user_email` copy is kept by law, §9 of Privacy). |
| `blank` | The key blanks and nothing else is wanted; this is the existing behaviour of staff "Delete this person" | The remaining SET NULL "who did it" columns on non-financial records (news posts, schedule slots, event attendance, chat messages, trophies, photo placements and the like). Only reached when the account is **deleted** (§6.4), never when kept. |
| `no-key` | A plain uuid with no foreign key; nothing blanks it | The dangling columns in §3. Verdict per column: `keep-as-who` where it names who did a record, `delete` where it is a preference or a feed. A test lists them so the next one is seen. |

## 6. The three hard cases

### 6.1 A club's only owner (RULED, ruling 1)

Rule: **an owner cannot close while they are a club's only owner.** The close screen says so and offers the two ways out,
each one action:

1. **Make an admin a co-owner, then close.** A new owner-only action on the Members screen and offered from the close screen:
   pick one of the club's existing **active admins**; confirm with a two-step code (`requireFreshCode`,
   `lib/two-step-fresh.ts:34`; add it to the guarded list in `tests/unit/two-step-fresh-code-guard.test.ts`, which holds
   "the six actions", so a seventh); the person becomes `owner`. It copies what staff's transfer already gets right:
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
club's plan** (a Premium coach team's plan is the exception: ruling 6, §6.2). The sole-owner rule therefore also moves who the plan answers to. Stage 1 checks whether anything mails the **closing
person's address** as the plan's contact (receipts, renewal reminders, the billing emails) and, if so, moves that to the new
owner in the same handover. If the Stripe customer's email field is that address, it is updated with the handover.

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
    acts as owner if there is one; otherwise support does.** Stage 1 finds every place that checks a team's owner and
    records it here; Stage 3 builds it with the handover.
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
- **No record in the 14 + 4 names them → the account is deleted outright.** The 37 cascades fire, the SET NULL "who" columns
  blank (the behaviour staff "Delete this person" already has), and scrub rows are cleaned first. Nothing remains but the
  closure row's dated line.
- **A record names them → the account is kept as a "closed account" placeholder**: email replaced by an unusable address
  (`closed-<id>@closed.invalid`-shaped), identities, password and two-step factors removed, permanently banned, memberships
  deleted, and **only a display name** (the name the record already shows, kept under the owner's 2026-11-30 rule, see
  `lib/member-account-keep.ts` header, reason 5). The person can sign up again with the same address as a fresh account.

Two things Stage 1 must establish **in the code** before the screen's words are final (not assumed here): **(1)** where a
record resolves its "who" name today (the member's `display_name` on `organization_members`, `DATA_DICTIONARY.md:325`, or
the sign-in's own name): if it is the membership row, deleting that row at day 14 would blank the name, so the display name
must be copied onto the placeholder first. **(2)** whether the sign-in service's admin interface can remove identities and
factors on a kept account; the fallback (a restricted-schema edit) is a `/dba` question, not a guess.

## 7. Data model (migrations named first)

**Migration 1 (first task of Stage 1), dev only until the release step:** `642_account_closures.sql` (number taken at build time).

- `account_closures`: `id`, `user_id` (uuid, **no foreign key** — the row must outlive the account), `state`
  (`closed` | `reopened` | `wiped`), `closed_at`, `closed_via` (`app` | `web_request`), `purge_after` (= `closed_at` + 14 days),
  `undo_token_hash` (a hash, never the token), `snapshot` (jsonb: the previous status of every row suspended, and any paid coach team whose plan closing set not to renew, so undo
  restores exactly), `wiped_at`, `end_state` (`deleted` | `kept_as_who`). **No email, no name, no contact detail ever sits
  here**, and the `snapshot` is cleared at wipe. RLS on, no grants to `authenticated` (service role only), like the other
  server-only records.
- A partial unique index: one `closed` row per `user_id`.
- Index on `(state, purge_after)` for the nightly job.

**Migration 2 (its own commit, the owner's go required, AGENCY_RULES 2026-09-26 "shared agent automation"):**
`643_the_account_wipe_is_run_nightly.sql`, the `cron.schedule` for `account-closures-nightly` (§8), modelled line for line on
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
code path instead; Stage 1 names which sign-ins exist.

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

**Migration number:** 642 and 643 were taken by other work on 2026-12-14 (People reminders). Take the next free number at
build time; §3, §7 and §13 say 642 only as the number free when this was written.

## 13. Stage ladder (build stages; each ends with `npm run verify:changed`, `npm run typecheck` for shared modules, and `npm run check:layout -- --changed` for screens)

- **Stage 0 — Drawing and words (owner).** §12 drawn and approved; Asks 1 to 8 answered; `/marketing` and `/legal` settle the
  words once, before the walk. **No code before this.** `[x]` drawing approved and every ask ruled 2026-12-14; the words still go to `/marketing` and `/legal` once, before the walk
- **Stage 1 — The classification and the table (first code).**
  - [ ] Migration `642_account_closures.sql`, dev only (§7).
  - [ ] Update `docs/agents/db/DATA_DICTIONARY.md` + `npm run refresh:snapshots` (dev + prod) in the same change.
  - [ ] `lib/account-close-plan.ts` and `tests/unit/account-close-plan.test.ts` (tests 1, 2): all 261 keys and the no-key columns.
  - [ ] Settle the two open code facts of §6.4 (where a "who" name comes from; the sign-in service's admin reach) and write the answers in this plan.
  - [ ] Settle whether any family-side upload sits in `rep_player_documents.uploaded_by`; settle which sign-ins have a password.
  - [ ] Settle where a team's owner and billing owner are checked (for ruling 6's "head coach acts as owner", built in Stage 3)
    and how the plan page's cancel-at-renewal and "Keep my plan" are called (for Stage 2's close and undo).
- **Stage 2 — The close engine (server).** `lib/account-close.ts`: close, undo, wipe; the suspend/restore of §4; the census of
  every recipient resolver that must skip a closed account (test 11); `removeAccountAlertAddresses` (§9.3); the
  hybrid end state (§6.4); tests 3, 4, 5, 9.
- **Stage 3 — The sole-owner handover.** The owner-only "make co-owner" route and its second line of defence in the close
  engine; the invite-route comment updated; `tests/unit/two-step-fresh-code-guard.test.ts` extended; Premium handover built
  **only after Ask 1 is ruled**; test 7.
- **Stage 4 — The in-app screens.** The Close account card on Sign-in & security, the close screens per case, the re-confirm window, "closed" screen;
  no plan words in the app (test 10); `/design` pass; the owner's phone walk.
- **Stage 5 — The public page and the emailed link.** Request page, check-your-email, confirm page, undo landing, the three
  limiters, no-tell (test 8); the three emails (§9.5).
- **Stage 6 — The nightly wipe.** Route `account-closures-nightly`; migration `643` in **its own commit with the owner's go**;
  `MANUAL_PROD_STEPS.json`; dev proof by a manual `run_jobs` run; production only after the code serves (504's order).
- **Stage 7 — Words, docs, review, walk.** The `/legal` review (§11) and Part B2's privacy draft (names "close my account"
  and the 180 days); `/docs` help articles; `/review`; the owner's checkable walk with a Copy-summary button
  (`memory/feedback_qa_walkthroughs_as_checkable_artifacts.md`); then it is "built before the first closed-test upload", the
  ruled order.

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

## 17. Open questions (answered at build, recorded here)
- [ ] Where a record resolves its "who" name; whether deleting the membership blanks it (Stage 1, §6.4).
- [ ] What the sign-in service's admin interface can remove on a kept account (`/dba`, Stage 1).
- [ ] Whether the plan's billing contact or the Stripe customer email is the closing person's address (Stage 1, §6.1).
- [ ] Which sign-ins have a password (Stage 1, §9.2).
- [ ] Every recipient resolver that must skip a closed account (Stage 2 census; test 11).
- [ ] Whether the family document upload ever writes `rep_player_documents.uploaded_by` (Stage 1).

## 18. Records and gates
- **One app** waits on this before the first closed-test upload (board line `one-app`, `remains`).
- Production data: counts and schema only, never rows (AGENCY_RULES 2026-11-18).
- Dev first; prod is a release step. Migration `643` and the scheduled job are **watched automation**: their own commit with
  the owner's go (AGENCY_RULES 2026-09-26).
- Plan, board line and `TODO.md` carry no status wording of their own beyond the board.
