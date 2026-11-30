-- 570_a_game_placed_by_hand_takes_the_divisions_lock.sql
--
-- Scheduling, end to end, Stage 5 (plan docs/projects/active/SCHEDULING_END_TO_END_PLAN.md §5 Stage 5; /dba Finding #60,
-- 2026-11-29, closing Finding #58 (3)). A game moved, given a new date, put back on, or added BY HAND onto one of its
-- division's game slots now takes the division's schedule lock (the key league_games_generate_save, league_games_rest_save,
-- Publish, Send, Undo and Close a place take), so it can no longer land on the same slot as Generate the rest, or as another
-- hand move, in the same instant. No table or column changes.
--
-- WHAT CHANGES:
--   league_slot_taken (new, helper) — the one "is this slot free for this game" test both writes below ask: true when the
--     slot is no longer one of the division's 'games' uses this season (the club took the time back), or another live game
--     (on or played, dated) holds it. `p_except` is the game being moved.
--   league_game_club_write (same signature, so its grants stand) — now the game route's ONE write, for every club PATCH:
--     it stamps the score record only when the score changed (as since mig 428), and when the patch names a slot
--     (slot_use_id) it reads the game's division, takes the division's lock, THEN locks the row (the order every other
--     locked writer uses; the coach score functions of mig 428 take no advisory lock, so no cycle), and refuses 'taken'
--     (league_slot_taken). A patch that names no slot writes exactly as before (mig 552).
--   league_game_add_by_hand (new) — Add game's insert (the route's only direct insert, which it replaces): the same lock
--     and the same 'taken' test when a slot is named; the division must be this org's season's, and both teams the
--     division's. Returns the new row.
-- All pin search_path to public, pg_temp (Finding #57). Service-role only. Re-runnable (CREATE OR REPLACE).
-- Known and accepted (Finding #60): the route's booking check (the org-wide pool) still runs outside the lock, so two hand
-- saves onto a place that is NOT game time can still meet, as before, and a booking made by hand between the read and a
-- save is not re-checked here; Schedule health names either clash.

CREATE OR REPLACE FUNCTION public.league_slot_taken(p_org uuid, p_season uuid, p_division uuid, p_slot uuid, p_except uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  SELECT NOT EXISTS (SELECT 1 FROM league_slot_uses u
                      WHERE u.slot_id = p_slot AND u.org_id = p_org AND u.season_id = p_season
                        AND u.division_id = p_division AND u.kind = 'games')
      OR EXISTS (SELECT 1 FROM league_games o
                  WHERE o.slot_use_id = p_slot AND o.id IS DISTINCT FROM p_except
                    AND o.status IN ('scheduled', 'completed') AND o.scheduled_at IS NOT NULL);
$function$;

COMMENT ON FUNCTION public.league_slot_taken(uuid, uuid, uuid, uuid, uuid) IS
  'Scheduling end to end Stage 5 (mig 570): true when a game slot can no longer take this game — it is not the division''s games use this season, or another live game (on or played, dated; not p_except) holds it. Asked by league_game_club_write and league_game_add_by_hand under the division''s schedule lock.';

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
  IF v_slot IS NOT NULL AND league_slot_taken(p_org, g.season_id, g.division_id, v_slot, p_game) THEN RETURN 'taken'; END IF;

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

COMMENT ON FUNCTION public.league_game_club_write(uuid, uuid, timestamptz, jsonb, uuid, text) IS
  'House League 9e-3; Scheduling end to end Stage 5 (mig 570): the club''s game PATCH, every one. Writes the game''s columns (p_patch, keyed by column; absent = kept) and stamps league_game_scores when the score changed. A patch naming slot_use_id takes the division''s schedule lock first and is refused ''taken'' (league_slot_taken). Returns null when written, else notFound, changed or taken.';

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
  IF v_slot IS NOT NULL AND league_slot_taken(p_org, p_season, p_division, v_slot, NULL) THEN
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

COMMENT ON FUNCTION public.league_game_add_by_hand(uuid, uuid, uuid, jsonb) IS
  'Scheduling end to end Stage 5 (mig 570): Add game''s insert. With a slot named (slot_use_id) it takes the division''s schedule lock and is refused ''taken'' (league_slot_taken). Returns (refusal, game) — the new row as jsonb.';

REVOKE ALL ON FUNCTION public.league_slot_taken(uuid, uuid, uuid, uuid, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.league_game_club_write(uuid, uuid, timestamptz, jsonb, uuid, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.league_game_add_by_hand(uuid, uuid, uuid, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.league_slot_taken(uuid, uuid, uuid, uuid, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.league_game_club_write(uuid, uuid, timestamptz, jsonb, uuid, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.league_game_add_by_hand(uuid, uuid, uuid, jsonb) TO service_role;
