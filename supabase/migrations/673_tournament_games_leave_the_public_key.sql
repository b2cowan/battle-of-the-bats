-- ---------------------------------------------------------------
-- 673 · Tournament games leave the public key (owner 2026-12-23, Club website loose ends ask 2; T-2 yes)
-- Plan: docs/projects/active/TOURNAMENT_GAMES_PRIVATE_READ_PLAN.md
--
-- Mig 310 left `games` readable on 27 columns by `anon` AND `authenticated`, with a `USING true` policy: anyone holding the
-- public key — and any signed-in account of any club — could list every tournament game, unpublished divisions included.
-- No public page reads it that way (they go through the server and drop unpublished divisions in lib/public-games.ts).
-- The only browser readers are two signed-in live feeds: the scorekeeper board and the admin live rail.
--
-- 1. `anon` loses SELECT on games (a table-level REVOKE also clears the column grants, as mig 310 relies on).
-- 2. `games_anon_read` (USING true, role public) is replaced by `games_member_read`: a signed-in session reads a game
--    only when `can_access_tournament(tournament_id)` — the rule `teams` already uses for the live rail (mig 310 §2).
--    `authenticated` keeps its 27-column SELECT; the scorer's e-mail, user id and the admin note stay withheld.
--    The restrictive `two_step_passed` policy is untouched and still applies on top.
-- 3. T-2: the unused "anyone can read" policies on the other six tournament tables go. Those tables hold no grant for
--    `anon` or `authenticated` (mig 310), so these policies open nothing today; they would the day a table was re-granted.
--    The member write policies on those tables are left as they are (also inert; not part of this ask).
--
-- Dev and production carry the same policies (checked 2026-12-23). Nothing writes data; every statement is re-runnable.
-- Realtime: `games` stays in the supabase_realtime publication; realtime now checks the new rule per listener.
-- ---------------------------------------------------------------

BEGIN;
SET LOCAL lock_timeout = '15s';

-- 1. The public key reads no game.
REVOKE ALL ON public.games FROM anon;

-- 2. A signed-in session reads only the games of a tournament it can access.
DROP POLICY IF EXISTS "games_anon_read" ON public.games;
DROP POLICY IF EXISTS "games_member_read" ON public.games;
CREATE POLICY "games_member_read" ON public.games
  FOR SELECT TO authenticated
  USING (public.can_access_tournament(tournament_id));

-- 3. The six neighbours: no unused public read left behind.
DROP POLICY IF EXISTS "tournaments_anon_read"   ON public.tournaments;
DROP POLICY IF EXISTS "age_groups_anon_read"    ON public.divisions;
DROP POLICY IF EXISTS "pools_anon_read"         ON public.pools;
DROP POLICY IF EXISTS "announcements_anon_read" ON public.announcements;
DROP POLICY IF EXISTS "diamonds_anon_read"      ON public.diamonds;
DROP POLICY IF EXISTS "archives_anon_read"      ON public.tournament_archives;
DROP POLICY IF EXISTS "anon_read_archives"      ON public.tournament_archives;

COMMIT;
