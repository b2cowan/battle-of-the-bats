-- season-own-time-fixture.sql — a house league season's own time (Scheduling end to end Stage 6, mig 575; /dba Finding #62).
--
-- DEV ONLY. Run:  node scripts/db-query.mjs --dev -f tests/sql/season-own-time-fixture.sql
-- ONE DO block that ENDS BY RAISING: 'SEASON OWN TIME FIXTURE OK: n/n' on success, 'SEASON OWN TIME FIXTURE FAIL …' at the
-- first broken rule. Either way the raise rolls back every row it wrote.
--
--   1. a schedule marked with this club's season saves; one marked with ANOTHER club's season is refused;
--   2. the mark never changes after the insert (to another season, or back to the club's time);
--   3. a season's own schedule is never in review, never billed, never started from a permit;
--   4. no part is added to a season's own schedule (a part would read as the club's time);
--   5. a row of hours on a season's own schedule names no permit (from_permit_id);
--   6. deleting the season deletes its own time, slots included (CASCADE, never SET NULL); the club's time stays;
--   7. a second venue with the same name (trimmed, any case) is refused;
--   8. the save (mig 577) marks a new schedule with its season, a later save never moves the mark, and an empty season
--      saves the club's time (run before 6, which deletes the season).
do $fixture$
declare
  v_org uuid; v_other uuid; v_season uuid; v_foreign uuid; v_venue uuid; v_permit uuid;
  v_own uuid; v_club uuid; v_slot uuid; v_n integer;
  v_season2 uuid; v_saved uuid; v_res jsonb;
  v_ok integer := 0;
  v_total constant integer := 13;
begin
  insert into organizations(name, slug, plan_id) values ('CHECK own time', 'check-own-time-' || substr(md5(random()::text), 1, 10), 'club')
    returning id into v_org;
  insert into organizations(name, slug, plan_id) values ('CHECK own time 2', 'check-own-time2-' || substr(md5(random()::text), 1, 10), 'club')
    returning id into v_other;
  insert into league_seasons(org_id, name, slug) values (v_org, 'Summer 2027', 'own-fx-' || substr(md5(random()::text), 1, 8)) returning id into v_season;
  insert into league_seasons(org_id, name, slug) values (v_other, 'Elsewhere', 'own-fx-' || substr(md5(random()::text), 1, 8)) returning id into v_foreign;
  insert into org_venues(org_id, name) values (v_org, 'St. Anne School') returning id into v_venue;
  insert into org_permits(org_id, name, starts_on, ends_on) values (v_org, 'Summer diamonds 2027', date '2027-06-01', date '2027-08-31') returning id into v_permit;

  -- 1. This club's season: saves.
  insert into club_schedules(org_id, name, starts_on, ends_on, league_season_id)
    values (v_org, 'St. Anne School · Summer 2027', date '2027-06-05', date '2027-08-28', v_season) returning id into v_own;
  v_ok := v_ok + 1;
  begin
    insert into club_schedules(org_id, name, starts_on, ends_on, league_season_id) values (v_org, 'x', date '2027-06-05', date '2027-06-05', v_foreign);
    raise exception 'SEASON OWN TIME FIXTURE FAIL 1: another club''s season was taken';
  exception when raise_exception then
    if sqlerrm not like 'schedule_season: the season is not this club%' then raise; end if;
    v_ok := v_ok + 1;
  end;

  -- 2. The mark stays.
  begin
    update club_schedules set league_season_id = null where id = v_own;
    raise exception 'SEASON OWN TIME FIXTURE FAIL 2: own time became the club''s';
  exception when raise_exception then
    if sqlerrm not like 'schedule_season: time stays%' then raise; end if;
    v_ok := v_ok + 1;
  end;
  insert into club_schedules(org_id, name, starts_on, ends_on) values (v_org, 'Club time', date '2027-06-01', date '2027-08-31') returning id into v_club;
  begin
    update club_schedules set league_season_id = v_season where id = v_club;
    raise exception 'SEASON OWN TIME FIXTURE FAIL 2: the club''s time became a season''s';
  exception when raise_exception then
    if sqlerrm not like 'schedule_season: time stays%' then raise; end if;
    v_ok := v_ok + 1;
  end;

  -- 3. Never in review, never billed, never from a permit.
  begin
    update club_schedules set state = 'in_review' where id = v_own;
    raise exception 'SEASON OWN TIME FIXTURE FAIL 3: own time went for review';
  exception when check_violation then
    if sqlerrm not like '%club_schedules_season_own_shape%' then raise; end if;
    v_ok := v_ok + 1;
  end;
  begin
    update club_schedules set started_from_permit_id = v_permit where id = v_own;
    raise exception 'SEASON OWN TIME FIXTURE FAIL 3: own time was started from a permit';
  exception when check_violation then
    if sqlerrm not like '%club_schedules_season_own_shape%' then raise; end if;
    v_ok := v_ok + 1;
  end;

  -- 4. No part on own time.
  update club_schedules set state = 'final' where id = v_own;
  begin
    insert into club_schedules(org_id, name, starts_on, ends_on, part_of_schedule_id, part_label)
      values (v_org, 'x', date '2027-07-01', date '2027-07-01', v_own, 'Time added Jul 1');
    raise exception 'SEASON OWN TIME FIXTURE FAIL 4: a part joined own time';
  exception when raise_exception then
    if sqlerrm not like 'schedule_season: time is not added%' then raise; end if;
    v_ok := v_ok + 1;
  end;

  -- 5. Own hours name no permit; with none they save.
  insert into org_time_blocks(org_id, schedule_id, org_venue_id, weekdays, start_time, end_time)
    values (v_org, v_own, v_venue, array[6], time '09:00', time '12:00');
  begin
    insert into org_time_blocks(org_id, schedule_id, org_venue_id, weekdays, start_time, end_time, from_permit_id)
      values (v_org, v_own, v_venue, array[6], time '13:00', time '15:00', v_permit);
    raise exception 'SEASON OWN TIME FIXTURE FAIL 5: own time named a permit';
  exception when raise_exception then
    if sqlerrm not like 'schedule_season: a season''s own time names no permit%' then raise; end if;
    v_ok := v_ok + 1;
  end;

  -- 8. The save (mig 577) marks a new schedule from leagueSeasonId; a later save never moves the mark; '' is the club's time.
  insert into league_seasons(org_id, name, slug) values (v_org, 'Fall 2027', 'own-fx-' || substr(md5(random()::text), 1, 8)) returning id into v_season2;
  v_res := club_schedule_save(v_org, null, null, 1, jsonb_build_object(
    'name', 'St. Anne School · Summer 2027 (saved)', 'startsOn', '2027-06-05', 'endsOn', '2027-08-28', 'leagueSeasonId', v_season));
  if not coalesce((v_res->>'ok')::boolean, false) then raise exception 'SEASON OWN TIME FIXTURE FAIL 8: the save refused own time: %', v_res; end if;
  v_saved := (v_res->>'id')::uuid;
  if (select league_season_id from club_schedules where id = v_saved) is distinct from v_season then
    raise exception 'SEASON OWN TIME FIXTURE FAIL 8: the save did not mark the season';
  end if;
  v_ok := v_ok + 1;
  v_res := club_schedule_save(v_org, v_saved, null, 1, jsonb_build_object('name', 'Renamed', 'leagueSeasonId', v_season2));
  if not coalesce((v_res->>'ok')::boolean, false) then raise exception 'SEASON OWN TIME FIXTURE FAIL 8: a later save was refused: %', v_res; end if;
  if (select league_season_id from club_schedules where id = v_saved) is distinct from v_season then
    raise exception 'SEASON OWN TIME FIXTURE FAIL 8: a later save moved the mark';
  end if;
  v_ok := v_ok + 1;
  v_res := club_schedule_save(v_org, null, null, 1, jsonb_build_object(
    'name', 'Club time (saved)', 'startsOn', '2027-06-01', 'endsOn', '2027-08-31', 'leagueSeasonId', ''));
  if not coalesce((v_res->>'ok')::boolean, false) then raise exception 'SEASON OWN TIME FIXTURE FAIL 8: the club''s save was refused: %', v_res; end if;
  if (select league_season_id from club_schedules where id = (v_res->>'id')::uuid) is not null then
    raise exception 'SEASON OWN TIME FIXTURE FAIL 8: an empty season marked the club''s time';
  end if;
  v_ok := v_ok + 1;

  -- 6. The season goes, its own time with it; the club's stays.
  insert into club_schedule_slots(org_id, schedule_id, org_venue_id, starts_at, ends_at)
    values (v_org, v_own, v_venue, timestamptz '2027-06-05 09:00-04', timestamptz '2027-06-05 10:00-04') returning id into v_slot;
  delete from league_seasons where id = v_season;
  select count(*) into v_n from club_schedules where id = v_own;
  if v_n <> 0 then raise exception 'SEASON OWN TIME FIXTURE FAIL 6: own time outlived its season (or became the club''s)'; end if;
  select count(*) into v_n from club_schedule_slots where id = v_slot;
  if v_n <> 0 then raise exception 'SEASON OWN TIME FIXTURE FAIL 6: own time''s slot outlived its season'; end if;
  select count(*) into v_n from club_schedules where id = v_club;
  if v_n <> 1 then raise exception 'SEASON OWN TIME FIXTURE FAIL 6: the club''s time went with a season'; end if;
  v_ok := v_ok + 1;

  -- 7. One venue per name.
  begin
    insert into org_venues(org_id, name) values (v_org, '  st. anne school ');
    raise exception 'SEASON OWN TIME FIXTURE FAIL 7: a second venue of one name';
  exception when unique_violation then
    if sqlerrm not like '%org_venues_name_once%' then raise; end if;
    v_ok := v_ok + 1;
  end;

  raise exception 'SEASON OWN TIME FIXTURE OK: %/%', v_ok, v_total;
end
$fixture$;
