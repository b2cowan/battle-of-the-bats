-- game-length-fixture.sql — a game length per house-league division (Scheduling end to end Stage 8, mig 607; /dba Finding #64).
--
-- DEV ONLY, after mig 607 is applied. Run:  node scripts/db-query.mjs --dev -f tests/sql/game-length-fixture.sql
-- Every row it writes is rolled back. Each G row is 'pass' or says what it found. The fixture is any club on dev with a venue
-- that has a facility and a member who made a schedule there; the schedule it saves runs in 2099, so nothing real is met.
-- One 90-minute slot, 9:00–10:30 (14:00–15:30 UTC), cut into two 45-minute game slots.
--   G01 two games one after another on one slot save (Generate games), and the length is saved with them;
--   G02 league_slot_taken: a game over another is taken; one after it is not; the game itself is excepted; no time = any game;
--   G03 Add game by hand over a game is refused 'taken'; Move a game onto the other's time is refused 'taken';
--   G04 Generate the rest: two pieces of one slot in one save are allowed, and the length is saved with them;
--   G05 Generate the rest: two named games that overlap on one slot are refused 'changed'; one over a game there, 'taken';
--   G06 league_game_span: a game with no end takes its start; the CHECK holds 15 to 240.
BEGIN;
SET CONSTRAINTS public.club_schedule_slots_family_place_overlap IMMEDIATE;
CREATE TEMP TABLE r(t text, result text) ON COMMIT DROP;
DO $$
DECLARE
  v_org uuid; v_actor uuid; v_v uuid; v_f uuid; v_res jsonb; v_id uuid; v_slot uuid;
  v_season uuid; v_div uuid; v_t1 uuid; v_t2 uuid; v_t3 uuid; v_t4 uuid; v_ids uuid[]; v_a uuid; v_b uuid;
  v_seen timestamptz; v_txt text; v_m smallint; v_ref text; v_added uuid[]; v_moved integer;
  s0 timestamptz := '2099-01-04T14:00:00Z'; s1 timestamptz := '2099-01-04T15:30:00Z';
  h0 timestamptz := '2099-01-04T14:00:00Z'; h1 timestamptz := '2099-01-04T14:45:00Z'; h2 timestamptz := '2099-01-04T15:30:00Z';
BEGIN
  SELECT s.org_id, s.created_by INTO v_org, v_actor FROM club_schedules s
   WHERE s.created_by IS NOT NULL
     AND EXISTS (SELECT 1 FROM org_venues v JOIN org_venue_facilities f ON f.org_venue_id = v.id WHERE v.org_id = s.org_id)
   ORDER BY s.created_at LIMIT 1;
  IF v_org IS NULL THEN INSERT INTO r VALUES ('setup', 'no club with a schedule and a venue with a facility'); RETURN; END IF;
  SELECT v.id, f.id INTO v_v, v_f FROM org_venues v JOIN org_venue_facilities f ON f.org_venue_id = v.id
   WHERE v.org_id = v_org ORDER BY v.id, f.id LIMIT 1;

  v_res := club_schedule_save(v_org, NULL, v_actor, 0, jsonb_build_object(
    'name', 'Game length check', 'startsOn', '2099-01-01', 'endsOn', '2099-03-01', 'settings', '{}'::jsonb,
    'blocks', jsonb_build_array(jsonb_build_object('venueId', v_v, 'facilityIds', jsonb_build_array(v_f),
      'weekdays', jsonb_build_array(7), 'startTime', '09:00', 'endTime', '10:30')),
    'datesOff', '[]'::jsonb,
    'slots', jsonb_build_array(
      jsonb_build_object('venueId', v_v, 'facilityId', v_f, 'startsAt', s0, 'endsAt', s1, 'blockIndex', 0, 'teamIds', '[]'::jsonb))));
  v_id := (v_res->>'id')::uuid;
  SELECT id INTO v_slot FROM club_schedule_slots WHERE schedule_id = v_id AND starts_at = s0;
  IF v_slot IS NULL THEN INSERT INTO r VALUES ('setup', format('slot not saved: %s', v_res)); RETURN; END IF;
  UPDATE club_schedules SET state = 'final' WHERE id = v_id;
  INSERT INTO club_schedule_slot_programs (slot_id, program, org_id) VALUES (v_slot, 'house_league', v_org);
  INSERT INTO league_seasons (org_id, name, slug) VALUES (v_org, 'Game length check', 'gl-' || substr(md5(random()::text), 1, 10)) RETURNING id INTO v_season;
  INSERT INTO league_divisions (season_id, name, capacity) VALUES (v_season, 'U9', 20) RETURNING id INTO v_div;
  INSERT INTO league_teams (season_id, division_id, name) VALUES (v_season, v_div, 'Cardinals') RETURNING id INTO v_t1;
  INSERT INTO league_teams (season_id, division_id, name) VALUES (v_season, v_div, 'Rays') RETURNING id INTO v_t2;
  INSERT INTO league_teams (season_id, division_id, name) VALUES (v_season, v_div, 'Orioles') RETURNING id INTO v_t3;
  INSERT INTO league_teams (season_id, division_id, name) VALUES (v_season, v_div, 'Twins') RETURNING id INTO v_t4;
  PERFORM league_slot_uses_set(v_org, v_season, NULL, ARRAY[v_slot], v_div, 'games');
  IF NOT EXISTS (SELECT 1 FROM league_slot_uses WHERE slot_id = v_slot) THEN
    INSERT INTO r VALUES ('setup', 'the slot was not given to the division''s games'); RETURN;
  END IF;

  -- G01 two games, one after another, on the one slot; the length goes with them.
  SELECT ids INTO v_ids FROM league_games_generate_save(v_org, v_season, v_div, jsonb_build_array(
    jsonb_build_object('homeTeamId', v_t1, 'awayTeamId', v_t2, 'scheduledAt', h0, 'endsAt', h1, 'venueId', v_v, 'facilityId', v_f, 'location', 'Check', 'slotUseId', v_slot),
    jsonb_build_object('homeTeamId', v_t3, 'awayTeamId', v_t4, 'scheduledAt', h1, 'endsAt', h2, 'venueId', v_v, 'facilityId', v_f, 'location', 'Check', 'slotUseId', v_slot)),
    45::smallint);
  SELECT game_minutes INTO v_m FROM league_divisions WHERE id = v_div;
  INSERT INTO r VALUES ('G01 two games on one slot save, the length with them',
    CASE WHEN array_length(v_ids, 1) = 2 AND v_m = 45 THEN 'pass' ELSE format('ids %s, game_minutes %s', v_ids, v_m) END);
  SELECT id INTO v_a FROM league_games WHERE division_id = v_div AND scheduled_at = h0;
  SELECT id INTO v_b FROM league_games WHERE division_id = v_div AND scheduled_at = h1;

  -- G02 the overlap test.
  INSERT INTO r VALUES ('G02a a game over another is taken',
    CASE WHEN league_slot_taken(v_org, v_season, v_div, v_slot, NULL, '2099-01-04T14:30:00Z', '2099-01-04T15:15:00Z') THEN 'pass' ELSE 'not taken' END);
  INSERT INTO r VALUES ('G02b the game itself is excepted (A on its own time, B after it)',
    CASE WHEN NOT league_slot_taken(v_org, v_season, v_div, v_slot, v_a, h0, h1) THEN 'pass' ELSE 'taken' END);
  INSERT INTO r VALUES ('G02c no time given: any live game takes the slot (as before)',
    CASE WHEN league_slot_taken(v_org, v_season, v_div, v_slot, NULL, NULL, NULL) THEN 'pass' ELSE 'not taken' END);
  UPDATE league_games SET status = 'cancelled' WHERE id = v_b;
  INSERT INTO r VALUES ('G02d a game after another on one slot is not taken',
    CASE WHEN NOT league_slot_taken(v_org, v_season, v_div, v_slot, NULL, h1, h2) THEN 'pass' ELSE 'taken' END);
  UPDATE league_games SET status = 'scheduled' WHERE id = v_b;

  -- G03 the two hand writes.
  SELECT refusal INTO v_ref FROM league_game_add_by_hand(v_org, v_season, v_div, jsonb_build_object(
    'home_team_id', v_t1, 'away_team_id', v_t3, 'scheduled_at', '2099-01-04T14:30:00Z', 'ends_at', '2099-01-04T15:15:00Z',
    'org_venue_id', v_v, 'org_venue_facility_id', v_f, 'location', 'Check', 'slot_use_id', v_slot));
  INSERT INTO r VALUES ('G03a Add game over a game is refused', CASE WHEN v_ref = 'taken' THEN 'pass' ELSE coalesce(v_ref, 'saved') END);
  SELECT updated_at INTO v_seen FROM league_games WHERE id = v_a;
  v_txt := league_game_club_write(v_org, v_a, v_seen, jsonb_build_object('scheduled_at', '2099-01-04T15:00:00Z', 'ends_at', '2099-01-04T15:30:00Z', 'slot_use_id', v_slot), v_actor, 'Check');
  INSERT INTO r VALUES ('G03b Move a game onto the other''s time is refused', CASE WHEN v_txt = 'taken' THEN 'pass' ELSE coalesce(v_txt, 'saved') END);
  v_txt := league_game_club_write(v_org, v_a, v_seen, jsonb_build_object('scheduled_at', '2099-01-04T14:00:00Z', 'ends_at', '2099-01-04T14:40:00Z', 'slot_use_id', v_slot), v_actor, 'Check');
  INSERT INTO r VALUES ('G03c Moving a game within its own time is not refused', CASE WHEN v_txt IS NULL THEN 'pass' ELSE v_txt END);

  -- G04 Generate the rest: both pieces of the slot in one save, the length with them.
  UPDATE league_games SET status = 'cancelled' WHERE id IN (v_a, v_b);
  SELECT refusal, added INTO v_ref, v_added FROM league_games_rest_save(v_org, v_season, v_div, jsonb_build_array(
    jsonb_build_object('homeTeamId', v_t1, 'awayTeamId', v_t2, 'scheduledAt', h0, 'endsAt', h1, 'venueId', v_v, 'facilityId', v_f, 'location', 'Check', 'slotUseId', v_slot),
    jsonb_build_object('homeTeamId', v_t3, 'awayTeamId', v_t4, 'scheduledAt', h1, 'endsAt', h2, 'venueId', v_v, 'facilityId', v_f, 'location', 'Check', 'slotUseId', v_slot)),
    '[]'::jsonb, 30::smallint);
  SELECT game_minutes INTO v_m FROM league_divisions WHERE id = v_div;
  INSERT INTO r VALUES ('G04 two pieces of one slot in one rest save, the length with them',
    CASE WHEN v_ref IS NULL AND array_length(v_added, 1) = 2 AND v_m = 30 THEN 'pass' ELSE format('refusal %s, added %s, game_minutes %s', v_ref, v_added, v_m) END);

  -- G05 the refusals.
  UPDATE league_games SET status = 'cancelled' WHERE division_id = v_div;
  SELECT refusal INTO v_ref FROM league_games_rest_save(v_org, v_season, v_div, jsonb_build_array(
    jsonb_build_object('homeTeamId', v_t1, 'awayTeamId', v_t2, 'scheduledAt', h0, 'endsAt', h1, 'venueId', v_v, 'facilityId', v_f, 'location', 'Check', 'slotUseId', v_slot),
    jsonb_build_object('homeTeamId', v_t3, 'awayTeamId', v_t4, 'scheduledAt', '2099-01-04T14:30:00Z', 'endsAt', '2099-01-04T15:15:00Z', 'venueId', v_v, 'facilityId', v_f, 'location', 'Check', 'slotUseId', v_slot)),
    '[]'::jsonb, 45::smallint);
  SELECT game_minutes INTO v_m FROM league_divisions WHERE id = v_div;
  INSERT INTO r VALUES ('G05a two named games that overlap on one slot are refused, nothing saved',
    CASE WHEN v_ref = 'changed' AND v_m = 30 THEN 'pass' ELSE format('refusal %s, game_minutes %s', v_ref, v_m) END);
  UPDATE league_games SET status = 'scheduled' WHERE id = v_a;
  SELECT refusal INTO v_ref FROM league_games_rest_save(v_org, v_season, v_div, jsonb_build_array(
    jsonb_build_object('homeTeamId', v_t3, 'awayTeamId', v_t4, 'scheduledAt', '2099-01-04T14:30:00Z', 'endsAt', '2099-01-04T15:15:00Z', 'venueId', v_v, 'facilityId', v_f, 'location', 'Check', 'slotUseId', v_slot)),
    '[]'::jsonb, 45::smallint);
  INSERT INTO r VALUES ('G05b a named game over a game on the slot is refused', CASE WHEN v_ref = 'taken' THEN 'pass' ELSE coalesce(v_ref, 'saved') END);

  -- G06 the span and the CHECK.
  INSERT INTO r VALUES ('G06a a game with no end takes its start',
    CASE WHEN league_game_span(h0, NULL) && league_game_span(h0, h1) AND league_game_span(h0, NULL) && league_game_span(h0, NULL)
          AND NOT (league_game_span(h1, NULL) && league_game_span(h0, h1)) THEN 'pass' ELSE 'wrong' END);
  BEGIN
    UPDATE league_divisions SET game_minutes = 10 WHERE id = v_div;
    INSERT INTO r VALUES ('G06b a length under 15 is refused', 'NOT refused');
  EXCEPTION WHEN check_violation THEN
    INSERT INTO r VALUES ('G06b a length under 15 is refused', CASE WHEN SQLERRM LIKE '%league_divisions_game_minutes_check%' THEN 'pass' ELSE SQLERRM END);
  END;
END $$;
SELECT t, result FROM r ORDER BY t;
ROLLBACK;
