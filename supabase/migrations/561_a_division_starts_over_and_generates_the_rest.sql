-- 561_a_division_starts_over_and_generates_the_rest.sql
--
-- Scheduling, end to end, Stage 3 (plan docs/projects/active/SCHEDULING_END_TO_END_PLAN.md §5 Stage 3; drawing asks S3·6,
-- S3·7 and S3·8, ruled A by the owner 2026-11-27). Two writes for Generate games, each under the division's schedule lock
-- (the key league_games_generate_save, Publish schedule, Send and Undo already take), so neither can interleave with a
-- Publish or another save on the same division. No table or column changes.
--
-- WHAT CHANGES:
--   league_division_start_over — "Start over" (S3·6): removes EVERY game of a division whose schedule is not published,
--     after the window's question. Never its practices, teams or game time (none of them is touched). Refused
--     'published' once the division's schedule is published: families have its games, so they are cancelled one at a
--     time, never removed (the rule the single-game delete already keeps). A draft division's games have no held changes
--     (the change trigger records nothing before publishing); scores and changes cascade with the game.
--   league_games_rest_save — "Generate the rest" (S3·7, S3·8): in one locked write, gives each postponed game its new
--     slot (status back to scheduled) and adds the make-ups and new match-ups. On a PUBLISHED division the existing
--     change trigger records each as held ('given_date', 'added'), so they wait in Changes to send like any change and go
--     out with the next send; no email here. Refused 'taken' when a named slot is held by a live game by now (another
--     save or a hand move won it), and 'changed' when a game to move is no longer this division's game waiting for a date.
--     A game takes its SLOT's part, as league_games_generate_save does (mig 552). Refused 'changed' too when a slot named
--     is not the division's own game time this season, or is named twice (/dba 2026-11-28).
-- Both are service-role only, as every league schedule write is. Re-runnable (CREATE OR REPLACE).
-- Known and accepted (/dba 2026-11-28): the 'taken' check holds against every writer that takes the division's lock; a
-- single hand move (the game route's own update) does not take it, so the two meeting in the same instant can leave two
-- games on one slot, which Schedule health then names as a clash.

CREATE OR REPLACE FUNCTION public.league_division_start_over(p_org uuid, p_season uuid, p_division uuid)
 RETURNS TABLE(refusal text, removed integer)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE v_div league_divisions%ROWTYPE; v_n integer;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended('league_schedule:' || p_division::text, 0));
  SELECT * INTO v_div FROM league_divisions d
   WHERE d.id = p_division AND d.season_id = p_season
     AND EXISTS (SELECT 1 FROM league_seasons s WHERE s.id = p_season AND s.org_id = p_org);
  IF NOT FOUND THEN RAISE EXCEPTION 'Division not found'; END IF;
  IF v_div.schedule_published_at IS NOT NULL THEN
    RETURN QUERY SELECT 'published'::text, 0; RETURN;
  END IF;
  DELETE FROM league_games g WHERE g.division_id = p_division AND g.season_id = p_season;
  GET DIAGNOSTICS v_n = ROW_COUNT;
  RETURN QUERY SELECT NULL::text, v_n;
END $function$;

CREATE OR REPLACE FUNCTION public.league_games_rest_save(p_org uuid, p_season uuid, p_division uuid, p_add jsonb, p_move jsonb)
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
  -- write never takes a slot it was not given), and no slot is named twice in one save.
  IF EXISTS (
    SELECT 1 FROM (
      SELECT x."slotUseId" AS slot FROM jsonb_to_recordset(coalesce(p_add, '[]'::jsonb)) AS x("slotUseId" uuid)
      UNION ALL
      SELECT y."slotUseId" FROM jsonb_to_recordset(coalesce(p_move, '[]'::jsonb)) AS y("slotUseId" uuid)
    ) s
    WHERE s.slot IS NULL OR NOT EXISTS (
      SELECT 1 FROM league_slot_uses u
       WHERE u.slot_id = s.slot AND u.org_id = p_org AND u.season_id = p_season AND u.division_id = p_division AND u.kind = 'games')
  ) OR (
    SELECT count(*) <> count(DISTINCT s.slot) FROM (
      SELECT x."slotUseId" AS slot FROM jsonb_to_recordset(coalesce(p_add, '[]'::jsonb)) AS x("slotUseId" uuid)
      UNION ALL
      SELECT y."slotUseId" FROM jsonb_to_recordset(coalesce(p_move, '[]'::jsonb)) AS y("slotUseId" uuid)
    ) s
  ) THEN
    RETURN QUERY SELECT 'changed'::text, ARRAY[]::uuid[], 0; RETURN;
  END IF;
  -- Every slot named is still free: no live game (on, or played) of any division holds it.
  IF EXISTS (
    SELECT 1 FROM (
      SELECT x."slotUseId" AS slot FROM jsonb_to_recordset(coalesce(p_add, '[]'::jsonb)) AS x("slotUseId" uuid)
      UNION ALL
      SELECT y."slotUseId" FROM jsonb_to_recordset(coalesce(p_move, '[]'::jsonb)) AS y("slotUseId" uuid)
    ) s
    JOIN league_games g ON g.slot_use_id = s.slot
   WHERE g.status IN ('scheduled', 'completed') AND g.scheduled_at IS NOT NULL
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

REVOKE ALL ON FUNCTION public.league_division_start_over(uuid, uuid, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.league_games_rest_save(uuid, uuid, uuid, jsonb, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.league_division_start_over(uuid, uuid, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.league_games_rest_save(uuid, uuid, uuid, jsonb, jsonb) TO service_role;
