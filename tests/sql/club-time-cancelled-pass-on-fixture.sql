-- club-time-cancelled-pass-on-fixture.sql — a cancelled practice on the club's time can still be handed back or given, not
-- traded (mig 619; Scheduling simplicity pass, Session B close, C1: build prompt
-- docs/projects/active/SCHEDULING_SIMPLICITY_PASS_BUILD_PROMPT.md, "⚖ Ruled 2026-12-08, after the build").
--
-- DEV ONLY. Run:  node scripts/db-query.mjs --dev -f tests/sql/club-time-cancelled-pass-on-fixture.sql
-- ONE DO block that ENDS BY RAISING: 'CANCELLED PASS ON FIXTURE OK: n/n' on success, 'CANCELLED PASS ON FIXTURE FAIL …'
-- at the first broken rule. Either way the raise rolls back every row it wrote.
--
-- The club: 15U AAA (G) holds six slots on an unbilled final schedule ("Spring field", trades and gives on); 13U AAA (T)
-- holds one.
--   1. a practice the coach cancelled HANDS BACK: the time leaves the team, the practice stays cancelled, it is not counted
--      as cancelled by the hand-back, and its row is marked cancelled_before;
--   2. TAKING IT BACK returns the time and leaves that practice cancelled (`kept`);
--   3. a live practice handed back and taken back still comes back ON (mig 330 unchanged);
--   4. a cancelled practice is GIVEN: the taker holds the time with a live practice, the giver's stays cancelled ('kept',
--      never deleted);
--   5. a cancelled practice is refused as a TRADE (`practice_changed`);
--   6. the MONEY ASK reads a cancelled practice as the team's (it reaches the room check, `over_room` on no bill, not `changed`);
--   7. a cancelled GAME is still never given (`practice_changed`).

create or replace function pg_temp.cpo_fx_slot(p_org uuid, p_sched uuid, p_venue uuid, p_team uuid, p_year uuid,
                                               p_at timestamptz, p_status text, out slot uuid, out ev uuid)
language plpgsql as $$
begin
  insert into club_schedule_slots (org_id, schedule_id, org_venue_id, starts_at, ends_at)
    values (p_org, p_sched, p_venue, p_at, p_at + interval '90 minutes') returning id into slot;
  insert into club_schedule_slot_teams (slot_id, team_id, org_id) values (slot, p_team, p_org);
  insert into rep_team_events (program_year_id, team_id, org_id, event_type, name, starts_at, ends_at, org_venue_id,
                               club_schedule_slot_id, location, field_number, status)
    values (p_year, p_team, p_org, 'practice', 'Practice', p_at, p_at + interval '90 minutes', p_venue, slot,
            'CHECK field', 'Field 1', p_status)
    returning id into ev;
end;
$$;

create or replace function pg_temp.cpo_fx_row(p_week integer, p_side text, p_slot uuid, p_ev uuid, p_cents bigint)
returns jsonb language sql as $$
  select jsonb_build_object('week', p_week, 'side', p_side, 'slotId', p_slot, 'eventId', p_ev,
                            'startsAt', s.starts_at, 'endsAt', s.ends_at, 'slotTeams', 1,
                            'pricedMinutes', extract(epoch from s.ends_at - s.starts_at) / 60, 'cents', p_cents)
    from club_schedule_slots s where s.id = p_slot;
$$;

do $fixture$
declare
  v_org uuid; v_venue uuid; v_user uuid; v_g uuid; v_t uuid; v_yg uuid; v_yt uuid; v_sched uuid; v_ver integer;
  v_day timestamptz := date_trunc('day', now()) + interval '22 hours';
  v_today date := (now() at time zone 'America/Toronto')::date;
  a record; b record; c record; d record; e record; f record; h record; t1 record;
  v_res jsonb; v_hb uuid; v_trade uuid; v_ok integer := 0;
begin
  select id into v_user from auth.users order by created_at limit 1;
  insert into organizations(name, slug, plan_id) values ('CHECK cancelled pass on', 'check-cpo-' || substr(md5(random()::text), 1, 10), 'club')
    returning id into v_org;
  insert into org_venues(org_id, name) values (v_org, 'CHECK field') returning id into v_venue;
  insert into rep_teams (org_id, name, slug) values (v_org, '15U AAA', 'cpo-fx-g-' || substr(md5(random()::text), 1, 6)) returning id into v_g;
  insert into rep_teams (org_id, name, slug) values (v_org, '13U AAA', 'cpo-fx-t-' || substr(md5(random()::text), 1, 6)) returning id into v_t;
  insert into rep_program_years (team_id, org_id, name, year, status) values (v_g, v_org, '2027 Season', 2027, 'active') returning id into v_yg;
  insert into rep_program_years (team_id, org_id, name, year, status) values (v_t, v_org, '2027 Season', 2027, 'active') returning id into v_yt;
  insert into club_schedules (org_id, name, state, starts_on, ends_on, coach_trades_on, coach_gives_on)
    values (v_org, 'Spring field', 'final', v_today - 30, v_today + 90, true, true) returning id into v_sched;
  select * into a from pg_temp.cpo_fx_slot(v_org, v_sched, v_venue, v_g, v_yg, v_day + interval '10 days', 'cancelled');
  select * into b from pg_temp.cpo_fx_slot(v_org, v_sched, v_venue, v_g, v_yg, v_day + interval '17 days', 'scheduled');
  select * into c from pg_temp.cpo_fx_slot(v_org, v_sched, v_venue, v_g, v_yg, v_day + interval '24 days', 'cancelled');
  select * into d from pg_temp.cpo_fx_slot(v_org, v_sched, v_venue, v_g, v_yg, v_day + interval '31 days', 'cancelled');
  select * into f from pg_temp.cpo_fx_slot(v_org, v_sched, v_venue, v_g, v_yg, v_day + interval '38 days', 'cancelled');
  select * into h from pg_temp.cpo_fx_slot(v_org, v_sched, v_venue, v_g, v_yg, v_day + interval '45 days', 'cancelled');
  update rep_team_events set event_type = 'league_game', home_away = 'home', name = 'vs CHECK Hawks', opponent = 'CHECK Hawks' where id = h.ev;
  select * into t1 from pg_temp.cpo_fx_slot(v_org, v_sched, v_venue, v_t, v_yt, v_day + interval '32 days', 'scheduled');

  -- 1. a cancelled practice hands back
  v_res := club_schedule_hand_back(v_org, v_g, v_user, v_sched, 'one', jsonb_build_array(pg_temp.cpo_fx_row(0, 'offered', a.slot, a.ev, 0)));
  v_hb := (v_res->>'handBackId')::uuid;
  if not coalesce((v_res->>'ok')::boolean, false) or v_hb is null or (v_res->>'cancelled')::integer <> 0
     or not (v_res->'slots') @> to_jsonb(array[a.slot])
     -- /review 2026-12-08: the step's own answer names it as kept, so the app tells no family again.
     or not coalesce(v_res->'kept', '[]'::jsonb) @> to_jsonb(array[a.slot]) then
    raise exception 'CANCELLED PASS ON FIXTURE FAIL 1: the hand-back (%)', v_res; end if;
  if exists (select 1 from club_schedule_slot_teams where slot_id = a.slot)
     or (select status from rep_team_events where id = a.ev) <> 'cancelled'
     or not (select cancelled_before from club_schedule_hand_back_slots where hand_back_id = v_hb and slot_id = a.slot) then
    raise exception 'CANCELLED PASS ON FIXTURE FAIL 1: the time stayed, the practice moved, or the row is unmarked'; end if;
  v_ok := v_ok + 1;

  -- 2. taking it back leaves it cancelled
  v_res := club_hand_back_take_back(v_org, v_g, v_user, v_hb, array[a.slot]);
  if not coalesce((v_res->>'ok')::boolean, false) or not (v_res->'kept') @> to_jsonb(array[a.slot])
     or not exists (select 1 from club_schedule_slot_teams where slot_id = a.slot and team_id = v_g)
     or (select status from rep_team_events where id = a.ev) <> 'cancelled' then
    raise exception 'CANCELLED PASS ON FIXTURE FAIL 2: taken back (%), practice %', v_res, (select status from rep_team_events where id = a.ev); end if;
  v_ok := v_ok + 1;

  -- 3. a live practice still comes back on
  v_res := club_schedule_hand_back(v_org, v_g, v_user, v_sched, 'one', jsonb_build_array(pg_temp.cpo_fx_row(0, 'offered', b.slot, b.ev, 0)));
  v_hb := (v_res->>'handBackId')::uuid;
  if (v_res->>'cancelled')::integer <> 1 or (select status from rep_team_events where id = b.ev) <> 'cancelled'
     or (select cancelled_before from club_schedule_hand_back_slots where hand_back_id = v_hb and slot_id = b.slot) then
    raise exception 'CANCELLED PASS ON FIXTURE FAIL 3: the live hand-back (%)', v_res; end if;
  v_res := club_hand_back_take_back(v_org, v_g, v_user, v_hb, array[b.slot]);
  if not coalesce((v_res->>'ok')::boolean, false) or jsonb_array_length(v_res->'kept') <> 0
     or (select status from rep_team_events where id = b.ev) <> 'scheduled' then
    raise exception 'CANCELLED PASS ON FIXTURE FAIL 3: not back on (%)', v_res; end if;
  v_ok := v_ok + 1;

  -- 4. a cancelled practice is given
  select version into v_ver from club_schedules where id = v_sched;
  v_res := club_schedule_trade_offer(v_org, v_sched, v_user, v_ver, v_g, v_t, 'give', 'one', null,
                                     jsonb_build_array(pg_temp.cpo_fx_row(0, 'offered', c.slot, c.ev, 0)), 0, false);
  v_trade := (v_res->>'tradeId')::uuid;
  if v_trade is null then raise exception 'CANCELLED PASS ON FIXTURE FAIL 4: the give''s offer (%)', v_res; end if;
  perform club_schedule_trade_sweep(v_org, v_sched);
  if (select state from club_schedule_trades where id = v_trade) <> 'open' then
    raise exception 'CANCELLED PASS ON FIXTURE FAIL 4: the sweep ended the give'; end if;
  select version into v_ver from club_schedules where id = v_sched;
  v_res := club_schedule_trade_accept(v_org, v_t, v_user, v_trade, v_ver, jsonb_build_object('billed', false));
  if not coalesce((v_res->>'ok')::boolean, false) or v_res->'given'->0->>'fate' <> 'kept' then
    raise exception 'CANCELLED PASS ON FIXTURE FAIL 4: the give''s accept (%)', v_res; end if;
  if not exists (select 1 from club_schedule_slot_teams where slot_id = c.slot and team_id = v_t)
     or exists (select 1 from club_schedule_slot_teams where slot_id = c.slot and team_id = v_g)
     or (select status from rep_team_events where id = c.ev) is distinct from 'cancelled'
     or not exists (select 1 from rep_team_events where club_schedule_slot_id = c.slot and team_id = v_t and status = 'scheduled'
                                                     and event_type = 'practice') then
    raise exception 'CANCELLED PASS ON FIXTURE FAIL 4: the time, the giver''s practice or the taker''s practice'; end if;
  v_ok := v_ok + 1;

  -- 5. never traded
  select version into v_ver from club_schedules where id = v_sched;
  v_res := club_schedule_trade_offer(v_org, v_sched, v_user, v_ver, v_g, v_t, 'like', 'one', null,
                                     jsonb_build_array(pg_temp.cpo_fx_row(0, 'offered', d.slot, d.ev, 0),
                                                       pg_temp.cpo_fx_row(0, 'asked', t1.slot, t1.ev, 0)), 0, false);
  if v_res->>'code' is distinct from 'practice_changed' then
    raise exception 'CANCELLED PASS ON FIXTURE FAIL 5: a trade of a cancelled practice (%)', v_res; end if;
  v_ok := v_ok + 1;

  -- 6. the money ask reads it as the team's
  v_res := club_hand_back_ask(v_org, v_sched, v_g, v_user, 'one', jsonb_build_array(pg_temp.cpo_fx_row(0, 'offered', f.slot, f.ev, 10800)),
                              jsonb_build_object('programYearId', v_yg, 'description', 'CHECK'));
  if v_res->>'code' is distinct from 'over_room' then
    raise exception 'CANCELLED PASS ON FIXTURE FAIL 6: the money ask (%)', v_res; end if;
  v_ok := v_ok + 1;

  -- 7. a cancelled game is never given
  select version into v_ver from club_schedules where id = v_sched;
  v_res := club_schedule_trade_offer(v_org, v_sched, v_user, v_ver, v_g, v_t, 'give', 'one', null,
                                     jsonb_build_array(pg_temp.cpo_fx_row(0, 'offered', h.slot, h.ev, 0)), 0, false);
  if v_res->>'code' is distinct from 'practice_changed' then
    raise exception 'CANCELLED PASS ON FIXTURE FAIL 7: a cancelled game given (%)', v_res; end if;
  v_ok := v_ok + 1;

  raise exception 'CANCELLED PASS ON FIXTURE OK: %/7', v_ok;
end;
$fixture$;
