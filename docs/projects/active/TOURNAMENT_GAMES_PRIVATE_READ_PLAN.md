# Tournament games leave the public key — close the open read on `games`

**Ruled 2026-12-23 (owner): yes, close it** (Club website loose ends, ask 2). Brief:
[TOURNAMENT_GAMES_PRIVATE_READ_PM_BRIEF.md](TOURNAMENT_GAMES_PRIVATE_READ_PM_BRIEF.md). Related advisory:
[PROD_DATA_API_EXPOSURE_PLAN.md](PROD_DATA_API_EXPOSURE_PLAN.md) line 175 ("limit `games_anon_read` to published schedules").
**Database work: `/db` runs Stage 0; AI sessions read production as counts and schema only.**

**Stages 0, 1 and 2 done 2026-12-23 (owner yes to all, T-2 included).** Migration 673 applied to dev; probe results in the ledger. Stage 3 (short browser walk) and Stage 4 (production with the release, steps list entry already added) remain.

### Stage 0 findings (2026-12-23, dev and prod read as schema/counts only)
- `can_access_tournament` = an active member of the tournament's club who is an owner, **or** not limited (no assignment rows), **or** has that tournament ticked. Officials (role `official`) are members, so a limited official reads only their ticked tournaments. This is exactly the scorekeeper API's scope.
- All 14 database functions that mention `games` are SECURITY DEFINER (unaffected). `games` has no triggers; no view and no other table's policy reads it. Two SECURITY INVOKER trigger functions read `tournaments`/`teams` but fire for service-role writes (the browser holds no write grant on those tables).
- `games` is in the realtime publication on dev and prod. Policies on `games` and the six neighbours are identical on dev and prod.
- **T-2 widened by one:** `tournament_archives` carries two public-read policies, so seven policies on six tables are dropped.
- Production holds 3 owners, 2 admins and 5 coaches as members: no officials yet, so the realtime path has only been proven on dev.

## What is true today (census 2026-12-23; migration 310 re-read)

- Migration 310 revokes everything on `games` from the public key and signed-in sessions, then grants SELECT on 27 columns
  to both (everything except who submitted a score and the admin note). The policy `games_anon_read` is `USING true`
  for role `public`. **Nothing limits it to published divisions: it is the column grant plus "true".** Dev and prod match
  (dictionary, since 2026-09-28).
- So anyone with the public key can list every game of every tournament, **including unpublished divisions**, and so can
  **any signed-in account** (a parent, any coach, any club). Closing only the public key would leave the second half open.
- **No public page uses it.** Public pages read through the server (service key) and drop unpublished divisions in one
  module (`lib/public-games.ts`, guarded by `public-games-guard.test.ts`). Consumer routes, calendar feeds, coach records
  also use the service key. The one browser-key code path (`getGames`/`getGameById` without admin) fails already (it asks
  for ungranted columns); every caller passes admin.
- **Two signed-in screens do read `games` live in the browser**, as the signed-in person: the **scorekeeper board**
  (`app/[orgSlug]/scorekeeper/page.tsx`, subscribes to game updates for one tournament) and the **admin live event log**
  (`components/admin/LiveEventLog.tsx`). The migration comments and the exposure plan say a public bracket also streams
  live; **that is stale** — no public page subscribes (they poll every 30 s through the published-division gate).
- Same pattern elsewhere: only `rules`, `rule_items`, `resources`, `venue_facilities` and `schedule_facility_lanes` keep
  public reads (content meant to be public). `games` is the only tournament-schedule table left open. Inert `USING true`
  policies remain on `tournaments`, `divisions`, `pools`, `announcements`, `diamonds`, `tournament_archives`; they open nothing
  while their tables have no grant, but would the day someone re-grants one.

## Design (recommended)

1. **Remove the public key's read of `games` entirely** (`revoke select … from anon`). No public reader exists, so this
   needs no "published only" rule.
2. **Replace `games_anon_read` with a member rule for signed-in sessions:** select allowed only when
   `can_access_tournament(tournament_id)` (the rule `teams` already uses for the live feed, mig 310 §2). The two-step
   restriction stays on top. The column grant stays as is (still hides the scorer and the note).
3. **Why not "anon sees published divisions only"** (the advisory's wording): it would need a helper that looks up
   `divisions` from inside the `games` policy, treats a game with no division as unpublished, and protects a reader that
   does not exist. More surface, no user. Rejected unless Stage 0 finds a reader.
4. **Close the tripwire (separate small ask T-2, recommended yes):** drop the inert `USING true` policies on the six other
   tournament tables in the same migration, so a future re-grant fails closed. Left out if the owner prefers games alone.
5. **Pin it:** a test that fails when `anon` or `authenticated` holds a broader read on `games` than the member rule (the
   census found no check pinning the grant; this is the gap). Update `scripts/.access-rules-accepted.json` through
   `npm run check:access-rules -- --accept` in the same change; dictionary + both snapshots refreshed.
6. **Fix the stale words** in the dictionary line, the migration's comment trail (via the dictionary, not a rewritten
   migration) and the exposure plan's "public bracket uses a realtime feed".

## Stages

| # | Stage | Ships |
|---|---|---|
| 0 | `/db` check, read-only: confirm `can_access_tournament` covers every role that must see games live (owner, admin, staff with tournaments access, **scorekeepers/officials/volunteers limited to assigned tournaments**); confirm no job, view, function or sweep reads `games` as the public or signed-in role (functions marked SECURITY INVOKER, views, rpc); prod by schema and counts only | Findings in this plan |
| 1 | One migration (dev first), accepted-rules update, dictionary, snapshots, the pinning test, stale-word fixes | On dev |
| 2 | **Probes on dev (real logins, no browser):** public key returns nothing for `games` (including an unpublished division) and the public bracket/schedule pages still show only published divisions; a signed-in parent/coach of another club gets nothing; an assigned official still receives live score updates; the admin live log still updates; two-step still enforced | Checks recorded in the ledger |
| 3 | Short walk (about 8 steps, named logins): scorekeeper enters a score and a second device sees it; admin live log; public schedule unchanged; an unpublished division stays invisible | Walk |
| 4 | Prod with the next release, migration first; probe the public key against prod afterward (counts only) | On prod |

## Risks

1. **Realtime respects the new rule per listener.** A scorekeeper who is not a member of the tournament's club (an invited
   official) must still pass `can_access_tournament`; Stage 0 and the Stage 2 probe cover exactly this. If a role fails,
   the fix is in the rule, not a re-open of the public read.
2. **Anything unlisted reading `games` with the public key breaks silently** (a missing score, not an error). Stage 0's scan
   of functions, views and sweeps plus the Stage 2 probe are the defence; the two-step check already runs on this table.
3. **Dev and prod must carry the same migration** (parity check) — dev-first, then release.

## Not in this change

No change to who can write games (writes already go through the server). No change to the public pages. No policy-wording
change needed: unpublished schedules are not personal data, so `/legal` has nothing to review; if Stage 0 finds a reader
that exposes a person's information, it goes to `/legal` before the migration.
