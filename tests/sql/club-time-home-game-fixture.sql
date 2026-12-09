-- club-time-home-game-fixture.sql — a game on the club's time is never deleted (mig 617; Scheduling simplicity pass
-- Session B, build prompt docs/projects/active/SCHEDULING_SIMPLICITY_PASS_BUILD_PROMPT.md, "Session B", item 6; parent
-- plan SCHEDULING_END_TO_END_PLAN.md §5 Stage 8, "Rep home games", ruling 7).
--
-- DEV ONLY. Run:  node scripts/db-query.mjs --dev -f tests/sql/club-time-home-game-fixture.sql
-- ONE DO block that ENDS BY RAISING: 'CLUB TIME HOME GAME FIXTURE OK: n/n' on success, 'CLUB TIME HOME GAME FIXTURE FAIL …'
-- at the first broken rule. Either way the raise rolls back every row it wrote.
--
-- The club: 15U AAA holds five slots on a final schedule ("Winter dome").
--   1. an untouched practice the club takes away is deleted, as before (mig 326);
--   2. a home game made on the club's time, untouched otherwise, is CANCELLED and kept, its type and opponent with it;
--   3. a game holding only a score is cancelled and kept;
--   4. a practice turned back from a game, still holding the opponent typed, is cancelled and kept;
--   5. SEND THE CHANGES: a slot the club moves carries its home game (type, opponent and home kept, still scheduled); a
--      slot the club takes away cancels its home game and never deletes it.

create or replace function pg_temp.hg_fx_slot(p_org uuid, p_sched uuid, p_venue uuid, p_team uuid, p_year uuid,
                                              p_at timestamptz, out slot uuid, out ev uuid)
language plpgsql as $$
begin
  insert into club_schedule_slots (org_id, schedule_id, org_venue_id, starts_at, ends_at)
    values (p_org, p_sched, p_venue, p_at, p_at + interval '90 minutes') returning id into slot;
  insert into club_schedule_slot_teams (slot_id, team_id, org_id) values (slot, p_team, p_org);
  insert into rep_team_events (program_year_id, team_id, org_id, event_type, name, starts_at, ends_at, org_venue_id,
                               club_schedule_slot_id, location, field_number)
    values (p_year, p_team, p_org, 'practice', 'Practice', p_at, p_at + interval '90 minutes', p_venue, slot,
            'CHECK dome', 'Field 1')
    returning id into ev;
end;
$$;

do $fixture$
declare
  v_org uuid; v_venue uuid; v_user uuid; v_team uuid; v_year uuid; v_sched uuid; v_ver integer;
  v_day timestamptz := date_trunc('day', now()) + interval '22 hours';
  v_today date := (now() at time zone 'America/Toronto')::date;
  a record; b record; c record; d record; e record; f record;
  v_res jsonb; v_fate text; v_ok integer := 0; v_row record; v_run uuid;
begin
  select id into v_user from auth.users order by created_at limit 1;
  insert into organizations(name, slug, plan_id) values ('CHECK home games', 'check-hg-' || substr(md5(random()::text), 1, 10), 'club')
    returning id into v_org;
  insert into org_venues(org_id, name) values (v_org, 'CHECK dome') returning id into v_venue;
  insert into rep_teams (org_id, name, slug) values (v_org, '15U AAA', 'hg-fx-' || substr(md5(random()::text), 1, 6)) returning id into v_team;
  insert into rep_program_years (team_id, org_id, name, year, status) values (v_team, v_org, '2027 Season', 2027, 'active') returning id into v_year;
  insert into club_schedules (org_id, name, state, starts_on, ends_on)
    values (v_org, 'Winter dome', 'final', v_today - 30, v_today + 90) returning id into v_sched;
  select * into a from pg_temp.hg_fx_slot(v_org, v_sched, v_venue, v_team, v_year, v_day + interval '10 days');
  select * into b from pg_temp.hg_fx_slot(v_org, v_sched, v_venue, v_team, v_year, v_day + interval '17 days');
  select * into c from pg_temp.hg_fx_slot(v_org, v_sched, v_venue, v_team, v_year, v_day + interval '24 days');
  select * into d from pg_temp.hg_fx_slot(v_org, v_sched, v_venue, v_team, v_year, v_day + interval '31 days');
  select * into e from pg_temp.hg_fx_slot(v_org, v_sched, v_venue, v_team, v_year, v_day + interval '38 days');
  select * into f from pg_temp.hg_fx_slot(v_org, v_sched, v_venue, v_team, v_year, v_day + interval '45 days');

  -- 1. an untouched practice: deleted, as before.
  v_fate := club_practice_retire(a.ev);
  if v_fate <> 'deleted' or exists (select 1 from rep_team_events where id = a.ev) then
    raise exception 'CLUB TIME HOME GAME FIXTURE FAIL 1: an untouched practice reads %', v_fate; end if;
  v_ok := v_ok + 1;

  -- 2. a home game, otherwise untouched: cancelled and kept.
  update rep_team_events set event_type = 'league_game', opponent = 'Oakville Owls 15U', home_away = 'home' where id = b.ev;
  v_fate := club_practice_retire(b.ev);
  select * into v_row from rep_team_events where id = b.ev;
  if v_fate <> 'cancelled' or v_row.id is null or v_row.status <> 'cancelled' or v_row.event_type <> 'league_game'
     or v_row.opponent is distinct from 'Oakville Owls 15U' then
    raise exception 'CLUB TIME HOME GAME FIXTURE FAIL 2: a home game reads % (%)', v_fate, row_to_json(v_row); end if;
  v_ok := v_ok + 1;

  -- 3. a game holding only a score: cancelled and kept.
  update rep_team_events set event_type = 'league_game', team_score = 4, opponent_score = 2 where id = c.ev;
  v_fate := club_practice_retire(c.ev);
  if v_fate <> 'cancelled' or not exists (select 1 from rep_team_events where id = c.ev and status = 'cancelled') then
    raise exception 'CLUB TIME HOME GAME FIXTURE FAIL 3: a scored game reads %', v_fate; end if;
  v_ok := v_ok + 1;

  -- 4. a practice turned back from a game, the opponent still typed: cancelled and kept.
  update rep_team_events set opponent = 'Oakville Owls 15U' where id = d.ev;
  v_fate := club_practice_retire(d.ev);
  if v_fate <> 'cancelled' or not exists (select 1 from rep_team_events where id = d.ev and event_type = 'practice') then
    raise exception 'CLUB TIME HOME GAME FIXTURE FAIL 4: a turned-back practice reads %', v_fate; end if;
  v_ok := v_ok + 1;

  -- 5. Send the changes: e's slot moves a week later, carrying its home game; f's slot is taken away.
  update rep_team_events set event_type = 'league_game', opponent = 'Milton Bats 15U', home_away = 'home' where id in (e.ev, f.ev);
  select version into v_ver from club_schedules where id = v_sched;
  insert into club_schedule_sends (org_id, schedule_id, kind, sent_by) values (v_org, v_sched, 'changes', v_user) returning id into v_run;
  v_res := club_schedule_apply_changes(v_org, v_sched, v_user, v_ver, '[]'::jsonb,
    jsonb_build_array(jsonb_build_object('slotId', e.slot, 'eventId', e.ev,
      'startsAt', v_day + interval '52 days', 'endsAt', v_day + interval '52 days 90 minutes',
      'venueId', v_venue, 'facilityId', null, 'location', 'CHECK dome', 'locationAddress', null, 'fieldNumber', 'Field 1')),
    array[f.ev], null, v_run, jsonb_build_object('teamValues', '{}'::jsonb, 'today', v_today), '[]'::jsonb);
  if not coalesce((v_res->>'ok')::boolean, false) then
    raise exception 'CLUB TIME HOME GAME FIXTURE FAIL 5: the send (%)', v_res; end if;
  select * into v_row from rep_team_events where id = e.ev;
  if v_row.starts_at <> v_day + interval '52 days' or v_row.event_type <> 'league_game' or v_row.status <> 'scheduled'
     or v_row.opponent is distinct from 'Milton Bats 15U' or v_row.home_away is distinct from 'home' then
    raise exception 'CLUB TIME HOME GAME FIXTURE FAIL 5: the moved game reads %', row_to_json(v_row); end if;
  if not exists (select 1 from rep_team_events where id = f.ev and status = 'cancelled' and event_type = 'league_game') then
    raise exception 'CLUB TIME HOME GAME FIXTURE FAIL 5: the game on the time taken away was not kept cancelled'; end if;
  if (v_res->>'deleted')::integer is distinct from 0 and v_res ? 'deleted' then
    raise exception 'CLUB TIME HOME GAME FIXTURE FAIL 5: the send deleted % event(s)', v_res->>'deleted'; end if;
  v_ok := v_ok + 1;

  raise exception 'CLUB TIME HOME GAME FIXTURE OK: %/5', v_ok;
end;
$fixture$;
