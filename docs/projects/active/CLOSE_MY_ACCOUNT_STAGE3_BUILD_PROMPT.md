# Close my account — Stage 3 build: the sole-owner handover

Written 2026-12-14 for a fresh session. Plan of record: [CLOSE_MY_ACCOUNT_PLAN.md](../archive/CLOSE_MY_ACCOUNT_PLAN.md) (read §2 rulings 1
and 6 and the two ⚠ paragraphs under them, §6.1, §6.2 whole including "Settled at Stage 1 — where a coach team's owner is
checked", §10 test 7, §13 and §16 whole). PM brief: [CLOSE_MY_ACCOUNT_PM_BRIEF.md](../archive/CLOSE_MY_ACCOUNT_PM_BRIEF.md).
Approved drawing (the spec): https://claude.ai/artifact/F6TcVYaNjU9LHhDSnjXtkr, frames **6a** (sole club owner), **6b** (paid
coach team owner, "Hand over to a coach"), **6c** (the "make an admin a co-owner" window), **7b** (the code window) and
email **13c** (the new co-owner's notice). The local copy is `CLOSE_MY_ACCOUNT_DRAWING_BRIEF.html`.
Stage 1 is commit `a85d042da`; **Stage 2 is commit `a60e722b0`** (the close engine: `lib/account-close.ts` and
`lib/account-close-server.ts`; read both headers first, and §16 "Stage 2 review" and "Carried from the review").

## What Stage 3 is

Handing a team or club over **inside the product**, so that closing an account never leaves anything without an owner. Three
pieces, plus the tests. The close screens that offer the handover are Stage 4; Stage 3 builds what they call.

### A · A club owner makes an admin a co-owner (§6.1, ruling 1)
- An **owner-only** route that turns one **active admin of the same club** into an `owner`, confirmed with a two-step code
  (`requireFreshCode`, `lib/two-step-fresh.ts`). It copies what staff's ownership transfer
  (`app/api/platform-admin/orgs/[id]/transfer-ownership/route.ts`) gets right: promote, clear a waiting board role and any
  level limit (`WAITING_ROLE_CLEARED`, `LEVEL_LIMIT_CLEARED`, migration 605's check), start the new owner's two-step grace
  (`roleChangeStartsGrace` / `startTwoStepGrace`), a club audit line. **It never demotes the caller** (two owners is legal).
- Refuses: a caller who is not an active owner of this club; a target who is not an active admin of it (a non-member, a
  coach, an invited row, a suspended row); a target whose account has an open closure (`hasOpenClosure`) or is unreachable
  (`accountIsReachable`, the one check from Stage 2).
- **Email 13c** to the new owner, awaited (the Amplify guard), through the reachable-account check, as drawn.
- **The door on the Members screen:** the person row's action opens window 6c (the same window the close screen will open in
  Stage 4). Draw from the shipped `KitDialog` and the code window, as the drawing's frame says. This is a screen change: the
  **product-manager UX summary comes first, before any code** (AGENCY_RULES), and `npm run check:layout -- --changed` runs
  before the commit.
- Update the invite route's comment (`app/api/admin/members/invite/route.ts`, "No club can hand out 'owner'…"): the invite
  still never creates an owner, and an admin still cannot promote anyone; only an owner, through this one action.

### B · A paid coach team's owner hands it over to a coach (§6.2, ruling 6 = Ask 1, ruled)
- Optional, offered only when the team has other active staff. The owner picks one of the team's **existing active staff**,
  who becomes the workspace organization's `owner` **and** `primary_owner_user_id` / `billing_owner_user_id` (Stage 1:
  every billing gate reads the `owner` role, six other places read the columns). Two-step confirmed. The old owner stays team
  staff until they close. The new owner keeps their staff kind.
- Find out from the code before building: is a team's staff member already a member of the workspace organization, or must
  the handover add the membership; does the one-paid-portal-per-person rule (`lib/team-workspace-owned.ts`) refuse a coach
  who already owns a paid portal (say so in the refusal); does Stripe's customer email follow (the Stage 2 wipe moves it; a
  handover should too).
- ⚠ **Disagree out loud first: who pays after a handover.** The plan's subscription charges the card the OLD owner saved.
  Handing the team over moves the owner role but not the card, so the closed person's card goes on being charged at every
  renewal, which is exactly what ruling 6 was made to stop. Read how the card is held (the workspace's Stripe customer and its
  default payment method) and bring the owner a recommendation **before building B**, with `/accounting` on it. Flexible
  option to weigh: the handover keeps the plan running to its paid-through date, and the new owner adds their own card before
  it renews (otherwise it ends there, by the cancel rule); the old card is detached when the old owner closes.

### C · "The head coach acts as owner" when nobody was handed the team (ruled 2026-12-14, §6.2)
- When a paid coach team's owner closes **without** handing over and the team has other active staff, the team's head coach
  (if there is one, other than the closing person) gets the same owner role and columns as B; with no head coach, nothing is
  promoted and support acts (today's staff doors). This runs **inside the close engine**, inside its all-or-nothing block,
  so a close that rolls back also takes the promotion back.
- Decide and state: does undo leave the head coach an owner (two owners: recommended, flexible) or take it back?
- ⚠ The same card problem as B: Stage 2's close already set the plan not to renew. A promoted head coach pressing "Keep my
  plan" would restart charges on the closed person's card. Whatever the owner rules for B applies here.

### D · The engine's second line of defence, and test 7
- Stage 2 already refuses a club's only owner and re-counts owners after the close's own seat goes (two owners closing at
  once). Confirm it still holds with A in place (a co-owner promoted, then removed, while the close runs) and add the case.
- **Test 7** (§10): a last owner is refused with both ways out named; the co-owner action refuses anyone but an active admin,
  refuses a non-member, and is owner-only; plus B's and C's refusals and the C roll-back.
- The two-step guard: the list of actions that ask for a fresh code is in **`tests/unit/two-step-part2.test.ts`** (the plan
  names `two-step-fresh-code-guard.test.ts`, which does not exist; correct §6.1 and §13). Add the co-owner action and B.

## Open from Stage 2 (check before you start)
§16 asks **S2-1 to S2-4** were put to the owner on 2026-12-14. Look for his answers (the board line, the plan, his message) and
record any ruling as ruled. None blocks A; **S2-3** (a support ban silencing a paying owner's mail) touches B and C.

## Database
No migration is expected. If one is needed, it is a `/dba` call, the next free number, **dev only**, with the dictionary and
`npm run refresh:snapshots` in the same change. Nothing to production.

## Standing rules
- **Production data: counts and schema only, never rows that hold a person's information** (AGENCY_RULES 2026-11-18). Any
  row-level question is answered on dev.
- **No commit without the owner's yes.** Ask once, at the end, naming the files. Explicit pathspecs; re-check the branch is
  `dev`; `git show --stat HEAD` after. Another session may be committing in the same working copy. No co-author footer.
- **Pushing:** ask the owner whether the One App A2 walk on staging is done before any push (Stages 1 and 2 are held back for
  it); if it is not, commit locally only.
- Leave the dev server running; `check:layout --changed` uses it.
- Broad reading goes to helpers (CLAUDE.md): "every place that reads the workspace owner columns", "how a team's staff
  relate to the workspace organization", "how the subscription's card is held". Open the cited lines yourself.
- Checks: `npm run verify:changed`, `NODE_OPTIONS=--max-old-space-size=8192 npx tsc --noEmit`, and
  `npm run check:layout -- --changed` for the Members screen. Baseline at Stage 2: four unrelated failing unit tests
  (online-payment reversal, schedule parts, a Stage 2 club screen, a coach band strip) and style checks failing on other
  sessions' files (public tokens, admin and public lettering, schema parity, index coverage, CSS selectors, "·" joins).
  Anything naming your files is yours.
- **Before hand-off** (CLAUDE.md, not optional): `/review` (high-risk: who can own a club or team); **`/accounting`** on B
  and C (who pays after a handover); **`/legal`** on email 13c and on giving a person ownership of a club's records. Offer
  `/docs` (the Members screen gains an action) and `/simplify` if the new route duplicates staff's transfer. Apply what they
  find or record it as an owner question.
- The board line `close-my-account` in `docs/agents/strategy/OWNER_BRIEF_PROJECTS.json`: hand-formatted, targeted replace,
  never re-stringify; `next` up to 200 characters, the others up to 400; replace, never add. Tick Stage 3 in plan §13.
- Shared automation and database checks change only on the owner's ask in this conversation; adding a test is not changing one.
- Product-owner language in every message to the owner.

## Hand-off
In product-owner language:
- what an owner can now do (make a co-owner; hand a paid team to a coach), where, and what the new owner is told;
- what happens to a paid team when its owner closes without handing over, and who pays afterwards;
- anything found that changes Stage 4 (the close screens) or Stage 6 (the wipe);
- the checks run and their results, and the `/review`, `/accounting` and `/legal` outcomes;
- the files not yet committed, and the owner questions.
