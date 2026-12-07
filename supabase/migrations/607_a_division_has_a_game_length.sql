-- 607_a_division_has_a_game_length.sql
--
-- Scheduling, end to end, Stage 8: a game length for each house-league division (ruling 13; asks S8·GL1 to S8·GL12, all
-- ruled as recommended by the owner 2026-12-06; plan docs/projects/active/SCHEDULING_END_TO_END_PLAN.md §5 Stage 8, build
-- prompt SCHEDULING_STAGE8_GAME_LENGTH_BUILD_PROMPT.md; /dba Finding #64). A league admin sets how long a division's games
-- are, and a slot of its game time holds as many games of that length as fit, back to back (S8·GL1). "One game per slot"
-- becomes "no two games on one slot at the same time".
--
-- WHAT CHANGES:
--   league_divisions.game_minutes (new, smallint, NULL) — the division's game length in minutes; NULL = a game takes its
--     whole slot (today, and every division until it picks a length). CHECK 15 to 240 (practice_minutes' range). No default,
--     no backfill. Written only with games: by Generate games' save and Generate the rest's save, below. Copied by Start next
--     season with the division (lib/house-league-start-from-server.ts, beside games_per_team).
--   league_game_span (new, helper, IMMUTABLE) — a game's time as a range: [start, end), or the start instant alone when it
--     has no end (or an end at or before its start), so a game with no end still takes its start.
--   league_slot_taken (signature changes: + p_starts_at, p_ends_at, the new game's time) — true when the slot is no longer
--     one of the division's 'games' uses this season, or another live game (on or played, dated) ON THE SLOT OVERLAPS the
--     new game's time. Two games one after another on one slot are allowed. `p_except` is the game being moved.
--   league_game_add_by_hand, league_game_club_write (same signatures, so their grants stand) — call the new test with the
--     game's time: Add game's row's; a move's patched start and end, else the stored ones.
--   league_games_rest_save (signature changes: + p_game_minutes) — "one slot named twice" becomes "two named games overlap
--     on one slot" (refused 'changed'), and "the slot is taken" becomes the overlap test; the division's game_minutes is
--     written in the same transaction as the games it places (S8·GL5).
--   league_games_generate_save (signature changes: + p_game_minutes) — writes the division's game_minutes in the same
--     transaction as the games (S8·GL3). Its checks are unchanged (it refuses a division with any game). search_path now
--     pinned to public, pg_temp (it was public alone).
-- Every function pins search_path to public, pg_temp (Findings #57, #58). Service-role only. No new index: the partial index
-- league_games_slot_use_idx serves the lookup (a slot holds a handful of games). Rows: none rewritten. Production holds no
-- house-league divisions or games (Finding #64).

BEGIN;

ALTER TABLE public.league_divisions ADD COLUMN IF NOT EXISTS game_minutes smallint;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'league_divisions_game_minutes_check') THEN
    ALTER TABLE public.league_divisions
      ADD CONSTRAINT league_divisions_game_minutes_check CHECK (game_minutes IS NULL OR game_minutes BETWEEN 15 AND 240);
  END IF;
END $$;
COMMENT ON COLUMN public.league_divisions.game_minutes IS
  'House league: how long the division''s games are, in minutes (Scheduling Stage 8, S8·GL1). NULL = a game takes its whole slot. A slot holds as many games of this length as fit, back to back. Saved with the games by Generate games and Generate the rest; copied by Start next season.';

CREATE OR REPLACE FUNCTION public.league_game_span(p_start timestamptz, p_end timestamptz)
 RETURNS tstzrange
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
  SELECT CASE WHEN p_end > p_start THEN tstzrange(p_start, p_end, '[)') ELSE tstzrange(p_start, p_start, '[]') END;
$function$;
REVOKE ALL ON FUNCTION public.league_game_span(timestamptz, timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.league_game_span(timestamptz, timestamptz) TO service_role;

DROP FUNCTION IF EXISTS public.league_slot_taken(uuid, uuid, uuid, uuid, uuid);
CREATE OR REPLACE FUNCTION public.league_slot_taken(p_org uuid, p_season uuid, p_division uuid, p_slot uuid, p_except uuid,
                                                    p_starts_at timestamptz, p_ends_at timestamptz)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  SELECT NOT EXISTS (SELECT 1 FROM league_slot_uses u
                      WHERE u.slot_id = p_slot AND u.org_id = p_org AND u.season_id = p_season
                        AND u.division_id = p_division AND u.kind = 'games')
      OR EXISTS (SELECT 1 FROM league_games o
                  WHERE o.slot_use_id = p_slot AND o.id IS DISTINCT FROM p_except
                    AND o.status IN ('scheduled', 'completed') AND o.scheduled_at IS NOT NULL
                    AND (p_starts_at IS NULL
                         OR league_game_span(o.scheduled_at, o.ends_at) && league_game_span(p_starts_at, p_ends_at)));
$function$;
REVOKE ALL ON FUNCTION public.league_slot_taken(uuid, uuid, uuid, uuid, uuid, timestamptz, timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.league_slot_taken(uuid, uuid, uuid, uuid, uuid, timestamptz, timestamptz) TO service_role;

CREATE OR REPLACE FUNCTION public.league_game_add_by_hand(p_org uuid, p_season uuid, p_division uuid, p_row jsonb)
 RETURNS TABLE(refusal text, game jsonb)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_slot uuid := (p_row->>'slot_use_id')::uuid;
  n league_games%ROWTYPE;
BEGIN
  IF v_slot IS NOT NULL THEN
    PERFORM pg_advisory_xact_lock(hashtextextended('league_schedule:' || p_division::text, 0));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM league_divisions d JOIN league_seasons s ON s.id = d.season_id
                  WHERE d.id = p_division AND d.season_id = p_season AND s.org_id = p_org) THEN
    RAISE EXCEPTION 'Division not found';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM league_teams t WHERE t.id = (p_row->>'home_team_id')::uuid AND t.division_id = p_division)
     OR NOT EXISTS (SELECT 1 FROM league_teams t WHERE t.id = (p_row->>'away_team_id')::uuid AND t.division_id = p_division) THEN
    RAISE EXCEPTION 'A team is not the division''s';
  END IF;
  -- Stage 8 (S8·GL1): taken = another live game on the slot at an overlapping time.
  IF v_slot IS NOT NULL AND league_slot_taken(p_org, p_season, p_division, v_slot, NULL,
                                              (p_row->>'scheduled_at')::timestamptz, (p_row->>'ends_at')::timestamptz) THEN
    RETURN QUERY SELECT 'taken'::text, NULL::jsonb; RETURN;
  END IF;

  -- The columns createLeagueGame (lib/db.ts) wrote, keyed by column name.
  INSERT INTO league_games (org_id, season_id, division_id, home_team_id, away_team_id, scheduled_at, ends_at,
                            org_venue_id, org_venue_facility_id, section_mask, location, notes, slot_use_id)
  VALUES (p_org, p_season, p_division, (p_row->>'home_team_id')::uuid, (p_row->>'away_team_id')::uuid,
          (p_row->>'scheduled_at')::timestamptz, (p_row->>'ends_at')::timestamptz,
          (p_row->>'org_venue_id')::uuid, (p_row->>'org_venue_facility_id')::uuid,
          coalesce((p_row->>'section_mask')::smallint, 0), p_row->>'location', p_row->>'notes', v_slot)
  RETURNING * INTO n;
  RETURN QUERY SELECT NULL::text, to_jsonb(n);
END $function$;

CREATE OR REPLACE FUNCTION public.league_game_club_write(p_org uuid, p_game uuid, p_seen timestamp with time zone, p_patch jsonb, p_user uuid, p_name text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  g league_games%ROWTYPE;
  n league_games%ROWTYPE;
  v_division uuid;
  v_slot uuid := CASE WHEN p_patch ? 'slot_use_id' THEN (p_patch->>'slot_use_id')::uuid END;
BEGIN
  IF v_slot IS NOT NULL THEN
    -- The division first, unlocked (a game never changes division), so the lock is taken before the row.
    SELECT division_id INTO v_division FROM league_games WHERE id = p_game AND org_id = p_org;
    IF NOT FOUND THEN RETURN 'notFound'; END IF;
    PERFORM pg_advisory_xact_lock(hashtextextended('league_schedule:' || v_division::text, 0));
  END IF;

  SELECT * INTO g FROM league_games WHERE id = p_game AND org_id = p_org FOR UPDATE;
  IF NOT FOUND THEN RETURN 'notFound'; END IF;
  IF g.updated_at IS DISTINCT FROM p_seen THEN RETURN 'changed'; END IF;
  -- Stage 8 (S8·GL1): taken = another live game on the slot at an overlapping time — the time the game will have after
  -- this write (the patched start and end, else the stored ones).
  IF v_slot IS NOT NULL AND league_slot_taken(p_org, g.season_id, g.division_id, v_slot, p_game,
       CASE WHEN p_patch ? 'scheduled_at' THEN (p_patch->>'scheduled_at')::timestamptz ELSE g.scheduled_at END,
       CASE WHEN p_patch ? 'ends_at' THEN (p_patch->>'ends_at')::timestamptz ELSE g.ends_at END) THEN
    RETURN 'taken';
  END IF;

  -- The same columns updateLeagueGame (lib/db.ts) writes; a key that is absent keeps the stored value.
  UPDATE league_games SET
    home_team_id          = CASE WHEN p_patch ? 'home_team_id'          THEN (p_patch->>'home_team_id')::uuid               ELSE home_team_id END,
    away_team_id          = CASE WHEN p_patch ? 'away_team_id'          THEN (p_patch->>'away_team_id')::uuid               ELSE away_team_id END,
    slot_use_id           = CASE WHEN p_patch ? 'slot_use_id'           THEN (p_patch->>'slot_use_id')::uuid                ELSE slot_use_id END,
    scheduled_at          = CASE WHEN p_patch ? 'scheduled_at'          THEN (p_patch->>'scheduled_at')::timestamptz        ELSE scheduled_at END,
    ends_at               = CASE WHEN p_patch ? 'ends_at'               THEN (p_patch->>'ends_at')::timestamptz             ELSE ends_at END,
    org_venue_id          = CASE WHEN p_patch ? 'org_venue_id'          THEN (p_patch->>'org_venue_id')::uuid               ELSE org_venue_id END,
    org_venue_facility_id = CASE WHEN p_patch ? 'org_venue_facility_id' THEN (p_patch->>'org_venue_facility_id')::uuid      ELSE org_venue_facility_id END,
    section_mask          = CASE WHEN p_patch ? 'section_mask'          THEN coalesce((p_patch->>'section_mask')::smallint, 0) ELSE section_mask END,
    location              = CASE WHEN p_patch ? 'location'              THEN p_patch->>'location'                           ELSE location END,
    home_score            = CASE WHEN p_patch ? 'home_score'            THEN (p_patch->>'home_score')::integer              ELSE home_score END,
    away_score            = CASE WHEN p_patch ? 'away_score'            THEN (p_patch->>'away_score')::integer              ELSE away_score END,
    status                = CASE WHEN p_patch ? 'status'                THEN p_patch->>'status'                             ELSE status END,
    notes                 = CASE WHEN p_patch ? 'notes'                 THEN p_patch->>'notes'                              ELSE notes END,
    updated_at            = now()
  WHERE id = p_game
  RETURNING * INTO n;

  IF (n.home_score, n.away_score) IS NOT DISTINCT FROM (g.home_score, g.away_score) THEN
    RETURN NULL; -- the score did not change: no stamp
  END IF;
  IF n.home_score IS NULL AND n.away_score IS NULL THEN
    DELETE FROM league_game_scores WHERE game_id = p_game;
  ELSIF EXISTS (SELECT 1 FROM league_game_scores WHERE game_id = p_game AND entered_side = 'coach') THEN
    UPDATE league_game_scores
       SET corrected_by = p_user, corrected_by_name = p_name, corrected_at = now(), updated_at = now()
     WHERE game_id = p_game;
  ELSE
    INSERT INTO league_game_scores (game_id, org_id, season_id, entered_side, entered_by, entered_by_name, entered_at)
    VALUES (p_game, n.org_id, n.season_id, 'club', p_user, p_name, now())
    ON CONFLICT (game_id) DO UPDATE
      SET entered_side = 'club', entered_by = EXCLUDED.entered_by, entered_by_name = EXCLUDED.entered_by_name,
          entered_for_team = NULL, entered_at = EXCLUDED.entered_at, updated_at = now();
  END IF;
  RETURN NULL;
END $function$;

DROP FUNCTION IF EXISTS public.league_games_rest_save(uuid, uuid, uuid, jsonb, jsonb);
CREATE OR REPLACE FUNCTION public.league_games_rest_save(p_org uuid, p_season uuid, p_division uuid, p_add jsonb, p_move jsonb,
                                                         p_game_minutes smallint)
 RETURNS TABLE(refusal text, added uuid[], moved integer)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE v_div league_divisions%ROWTYPE; v_ids uuid[]; v_moved integer := 0;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended('league_schedule:' || p_division::text, 0));
  SELECT * INTO v_div FROM league_divisions d
   WHERE d.id = p_division AND d.season_id = p_season
     AND EXISTS (SELECT 1 FROM league_seasons s WHERE s.id = p_season AND s.org_id = p_org);
  IF NOT FOUND THEN RAISE EXCEPTION 'Division not found'; END IF;

  -- Every slot named is this division's own game time this season (/dba 2026-11-28: the payload is the server's, but the
  -- write never takes a slot it was not given), and (Stage 8, S8·GL1) no two games named overlap on one slot: two games one
  -- after another on one slot are allowed.
  IF EXISTS (
    SELECT 1 FROM (
      SELECT x."slotUseId" AS slot FROM jsonb_to_recordset(coalesce(p_add, '[]'::jsonb)) AS x("slotUseId" uuid)
      UNION ALL
      SELECT y."slotUseId" FROM jsonb_to_recordset(coalesce(p_move, '[]'::jsonb)) AS y("slotUseId" uuid)
    ) s
    WHERE s.slot IS NULL OR NOT EXISTS (
      SELECT 1 FROM league_slot_uses u
       WHERE u.slot_id = s.slot AND u.org_id = p_org AND u.season_id = p_season AND u.division_id = p_division AND u.kind = 'games')
  ) OR EXISTS (
    WITH named AS (
      SELECT row_number() OVER () AS k, n.slot, league_game_span(n.starts_at, n.ends_at) AS span FROM (
        SELECT x."slotUseId" AS slot, x."scheduledAt" AS starts_at, x."endsAt" AS ends_at
          FROM jsonb_to_recordset(coalesce(p_add, '[]'::jsonb)) AS x("slotUseId" uuid, "scheduledAt" timestamptz, "endsAt" timestamptz)
        UNION ALL
        SELECT y."slotUseId", y."scheduledAt", y."endsAt"
          FROM jsonb_to_recordset(coalesce(p_move, '[]'::jsonb)) AS y("slotUseId" uuid, "scheduledAt" timestamptz, "endsAt" timestamptz)
      ) n
    )
    SELECT 1 FROM named a JOIN named b ON a.slot = b.slot AND a.k < b.k AND a.span && b.span
  ) THEN
    RETURN QUERY SELECT 'changed'::text, ARRAY[]::uuid[], 0; RETURN;
  END IF;
  -- Every game named is still free: no live game (on, or played) of any division on its slot overlaps it (Stage 8: a slot
  -- with a game in its first half keeps its second half).
  IF EXISTS (
    SELECT 1 FROM (
      SELECT x."slotUseId" AS slot, x."scheduledAt" AS starts_at, x."endsAt" AS ends_at
        FROM jsonb_to_recordset(coalesce(p_add, '[]'::jsonb)) AS x("slotUseId" uuid, "scheduledAt" timestamptz, "endsAt" timestamptz)
      UNION ALL
      SELECT y."slotUseId", y."scheduledAt", y."endsAt"
        FROM jsonb_to_recordset(coalesce(p_move, '[]'::jsonb)) AS y("slotUseId" uuid, "scheduledAt" timestamptz, "endsAt" timestamptz)
    ) s
    JOIN league_games g ON g.slot_use_id = s.slot
   WHERE g.status IN ('scheduled', 'completed') AND g.scheduled_at IS NOT NULL
     AND league_game_span(g.scheduled_at, g.ends_at) && league_game_span(s.starts_at, s.ends_at)
  ) THEN
    RETURN QUERY SELECT 'taken'::text, ARRAY[]::uuid[], 0; RETURN;
  END IF;
  -- Every game to move is still this division's, waiting for a date.
  IF EXISTS (
    SELECT 1 FROM jsonb_to_recordset(coalesce(p_move, '[]'::jsonb)) AS y("gameId" uuid)
     WHERE NOT EXISTS (
       SELECT 1 FROM league_games g
        WHERE g.id = y."gameId" AND g.division_id = p_division
          AND (g.status = 'postponed' OR (g.status = 'scheduled' AND g.scheduled_at IS NULL)))
  ) THEN
    RETURN QUERY SELECT 'changed'::text, ARRAY[]::uuid[], 0; RETURN;
  END IF;
  IF EXISTS (SELECT 1 FROM jsonb_to_recordset(coalesce(p_add, '[]'::jsonb)) AS x("homeTeamId" uuid, "awayTeamId" uuid)
              WHERE NOT EXISTS (SELECT 1 FROM league_teams t WHERE t.id = x."homeTeamId" AND t.division_id = p_division)
                 OR NOT EXISTS (SELECT 1 FROM league_teams t WHERE t.id = x."awayTeamId" AND t.division_id = p_division)) THEN
    RAISE EXCEPTION 'A team is not the division''s';
  END IF;

  -- S8·GL5: the length the games were cut to is the division's from now on (NULL = the whole slot).
  UPDATE league_divisions SET game_minutes = p_game_minutes WHERE id = p_division AND game_minutes IS DISTINCT FROM p_game_minutes;

  UPDATE league_games g
     SET scheduled_at = y."scheduledAt", ends_at = y."endsAt", status = 'scheduled',
         org_venue_id = y."venueId", org_venue_facility_id = y."facilityId", location = y.location, slot_use_id = y."slotUseId",
         section_mask = coalesce((SELECT sl.section_mask FROM league_slot_uses u
                                    JOIN club_schedule_slots sl ON sl.id = u.slot_id
                                    LEFT JOIN org_venue_facilities f ON f.id = sl.facility_id
                                   WHERE u.slot_id = y."slotUseId" AND sl.facility_id IS NOT DISTINCT FROM y."facilityId"
                                     AND section_mask_legal(sl.section_mask, coalesce(f.sections, 1::smallint))
                                   LIMIT 1), 0)
    FROM jsonb_to_recordset(coalesce(p_move, '[]'::jsonb)) AS y("gameId" uuid, "scheduledAt" timestamptz, "endsAt" timestamptz,
         "venueId" uuid, "facilityId" uuid, location text, "slotUseId" uuid)
   WHERE g.id = y."gameId" AND g.division_id = p_division;
  GET DIAGNOSTICS v_moved = ROW_COUNT;

  WITH ins AS (
    INSERT INTO league_games(org_id, season_id, division_id, home_team_id, away_team_id, scheduled_at, ends_at,
                             org_venue_id, org_venue_facility_id, section_mask, location, slot_use_id)
    SELECT p_org, p_season, p_division, x."homeTeamId", x."awayTeamId", x."scheduledAt", x."endsAt",
           x."venueId", x."facilityId",
           coalesce((SELECT sl.section_mask FROM league_slot_uses u
                       JOIN club_schedule_slots sl ON sl.id = u.slot_id
                       LEFT JOIN org_venue_facilities f ON f.id = sl.facility_id
                      WHERE u.slot_id = x."slotUseId" AND sl.facility_id IS NOT DISTINCT FROM x."facilityId"
                        AND section_mask_legal(sl.section_mask, coalesce(f.sections, 1::smallint))
                      LIMIT 1), 0),
           x.location, x."slotUseId"
      FROM jsonb_to_recordset(coalesce(p_add, '[]'::jsonb)) AS x("homeTeamId" uuid, "awayTeamId" uuid, "scheduledAt" timestamptz,
           "endsAt" timestamptz, "venueId" uuid, "facilityId" uuid, location text, "slotUseId" uuid)
    RETURNING id
  ) SELECT coalesce(array_agg(id), ARRAY[]::uuid[]) INTO v_ids FROM ins;
  RETURN QUERY SELECT NULL::text, v_ids, v_moved;
END $function$;
REVOKE ALL ON FUNCTION public.league_games_rest_save(uuid, uuid, uuid, jsonb, jsonb, smallint) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.league_games_rest_save(uuid, uuid, uuid, jsonb, jsonb, smallint) TO service_role;

DROP FUNCTION IF EXISTS public.league_games_generate_save(uuid, uuid, uuid, jsonb);
CREATE OR REPLACE FUNCTION public.league_games_generate_save(p_org uuid, p_season uuid, p_division uuid, p_games jsonb,
                                                             p_game_minutes smallint)
 RETURNS TABLE(refusal text, ids uuid[])
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE v_div league_divisions%ROWTYPE; v_ids uuid[];
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended('league_schedule:' || p_division::text, 0));
  SELECT * INTO v_div FROM league_divisions d
   WHERE d.id = p_division AND d.season_id = p_season
     AND EXISTS (SELECT 1 FROM league_seasons s WHERE s.id = p_season AND s.org_id = p_org);
  IF NOT FOUND THEN RAISE EXCEPTION 'Division not found'; END IF;
  IF v_div.schedule_published_at IS NOT NULL THEN
    RETURN QUERY SELECT 'published'::text, ARRAY[]::uuid[]; RETURN;
  END IF;
  IF EXISTS (SELECT 1 FROM league_games g WHERE g.division_id = p_division) THEN
    RETURN QUERY SELECT 'has_games'::text, ARRAY[]::uuid[]; RETURN;
  END IF;
  IF EXISTS (SELECT 1 FROM jsonb_to_recordset(p_games) AS x("homeTeamId" uuid, "awayTeamId" uuid)
              WHERE NOT EXISTS (SELECT 1 FROM league_teams t WHERE t.id = x."homeTeamId" AND t.division_id = p_division)
                 OR NOT EXISTS (SELECT 1 FROM league_teams t WHERE t.id = x."awayTeamId" AND t.division_id = p_division)) THEN
    RAISE EXCEPTION 'A team is not the division''s';
  END IF;

  -- S8·GL3: the length the draft was cut to is saved with it (NULL = the whole slot).
  UPDATE league_divisions SET game_minutes = p_game_minutes WHERE id = p_division AND game_minutes IS DISTINCT FROM p_game_minutes;

  WITH ins AS (
    INSERT INTO league_games(org_id, season_id, division_id, home_team_id, away_team_id, scheduled_at, ends_at,
                             org_venue_id, org_venue_facility_id, section_mask, location, slot_use_id)
    SELECT p_org, p_season, p_division, x."homeTeamId", x."awayTeamId", x."scheduledAt", x."endsAt",
           x."venueId", x."facilityId",
           -- Stage 2 (mig 552): the SLOT's part, while the game is on the slot's field (never the payload's).
           coalesce((SELECT sl.section_mask FROM league_slot_uses u
                       JOIN club_schedule_slots sl ON sl.id = u.slot_id
                       LEFT JOIN org_venue_facilities f ON f.id = sl.facility_id
                      WHERE u.slot_id = x."slotUseId" AND sl.facility_id IS NOT DISTINCT FROM x."facilityId"
                        AND section_mask_legal(sl.section_mask, coalesce(f.sections, 1::smallint))
                      LIMIT 1), 0),
           x.location, x."slotUseId"
      FROM jsonb_to_recordset(p_games) AS x("homeTeamId" uuid, "awayTeamId" uuid, "scheduledAt" timestamptz,
           "endsAt" timestamptz, "venueId" uuid, "facilityId" uuid, location text, "slotUseId" uuid)
    RETURNING id
  ) SELECT coalesce(array_agg(id), ARRAY[]::uuid[]) INTO v_ids FROM ins;
  RETURN QUERY SELECT NULL::text, v_ids;
END $function$;
REVOKE ALL ON FUNCTION public.league_games_generate_save(uuid, uuid, uuid, jsonb, smallint) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.league_games_generate_save(uuid, uuid, uuid, jsonb, smallint) TO service_role;

COMMIT;

NOTIFY pgrst, 'reload schema';
