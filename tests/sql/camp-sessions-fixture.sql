-- camp-sessions-fixture.sql — Board Ready Stage 7, Session 2 (mig 660): a camp has sessions, and its dates and field time follow them.
--
-- DEV ONLY. Run:  node scripts/db-query.mjs --dev -f tests/sql/camp-sessions-fixture.sql
-- ONE DO block that ENDS BY RAISING: 'CAMP SESSIONS FIXTURE OK: n/n' on success, 'CAMP SESSIONS FIXTURE FAIL …' at the first broken
-- rule. Either way the raise rolls back every row it wrote.
--
--   1. the sessions set writes the list, sorted days, and the camp's first and last day and time become its sessions';
--   2. a run of days that isn't back to back is refused (ES082); another event's session id is refused (not_found);
--   3. field time: a camp fits a slot only on a session day at a time that meets the session's (C4); a banquet fits as before;
--   4. a session change lets go of a slot it no longer fits (a new time), and the dates follow a removed session;
--   5. the last session can't be removed (ES080); an empty list is refused (none);
--   6. a banquet becomes a camp only with a session (ES080), and leaving Camp takes the sessions; with a sign-up, neither (ES081);
--   7. deleting the camp takes its sessions (the cascade is never refused).
do $fixture$
declare
  v_org uuid; v_v uuid; v_camp uuid; v_ban uuid; v_sched uuid; v_fam uuid := gen_random_uuid();
  v_s1 uuid := gen_random_uuid(); v_s2 uuid := gen_random_uuid(); v_s3 uuid := gen_random_uuid();
  v_slot_in uuid; v_slot_late uuid; v_slot_off uuid; v_slot_ban uuid;
  v_res jsonb; v_e club_events%rowtype; v_code text; v_ok integer := 0;
  v_two jsonb;
begin
  insert into organizations(name, slug, plan_id) values ('CHECK camps', 'check-camp-' || substr(md5(random()::text), 1, 10), 'club')
    returning id into v_org;
  insert into org_venues(org_id, name) values (v_org, 'CHECK Lions Park') returning id into v_v;
  insert into club_events(org_id, name, kind, starts_on, ends_on, all_day, start_time, org_venue_id, location, shown_to, tax_class)
    values (v_org, 'CHECK Summer skills camp', 'camp', '2027-07-05', '2027-07-05', false, '09:00', v_v, 'CHECK Lions Park', 'everyone', 'exempt')
    returning id into v_camp;

  -- 1. two weeks
  v_two := jsonb_build_array(
    jsonb_build_object('id', v_s1, 'name', 'Week 1', 'mode', 'run', 'days', jsonb_build_array('2027-07-09','2027-07-05','2027-07-06','2027-07-07','2027-07-08'),
      'start', '09:00', 'end', '15:00', 'spots', 24, 'price', 22500, 'earlyPrice', 20000),
    jsonb_build_object('id', v_s2, 'name', 'Week 2', 'mode', 'run', 'days', jsonb_build_array('2027-07-12','2027-07-13','2027-07-14','2027-07-15','2027-07-16'),
      'start', '09:00', 'end', '15:00', 'spots', 24, 'price', 22500, 'earlyPrice', null));
  v_res := club_event_sessions_set(v_org, v_camp, v_two);
  if not (v_res->>'ok')::boolean then raise exception 'CAMP SESSIONS FIXTURE FAIL 1: the set refused (%)', v_res; end if;
  select * into v_e from club_events where id = v_camp;
  if v_e.starts_on <> date '2027-07-05' or v_e.ends_on <> date '2027-07-16' or v_e.start_time <> time '09:00' or v_e.end_time <> time '15:00'
     or (select days[1] from club_event_sessions where id = v_s1) <> date '2027-07-05' then
    raise exception 'CAMP SESSIONS FIXTURE FAIL 1: the dates did not follow the sessions (% to %)', v_e.starts_on, v_e.ends_on; end if;
  -- sent twice: still two sessions
  v_res := club_event_sessions_set(v_org, v_camp, v_two);
  if (select count(*) from club_event_sessions where event_id = v_camp) <> 2 then
    raise exception 'CAMP SESSIONS FIXTURE FAIL 1: a list sent twice added a session twice'; end if;
  v_ok := v_ok + 1;

  -- 2. a broken run; another event's id
  begin
    perform club_event_sessions_set(v_org, v_camp, v_two || jsonb_build_array(jsonb_build_object('id', v_s3, 'name', 'Gap', 'mode', 'run',
      'days', jsonb_build_array('2027-07-19','2027-07-21'), 'start', '09:00', 'end', '15:00', 'spots', 10, 'price', null, 'earlyPrice', null)));
    raise exception 'CAMP SESSIONS FIXTURE FAIL 2: a run with a gap was kept';
  exception when sqlstate 'ES082' then null;
  end;
  insert into club_events(org_id, name, kind, starts_on, ends_on, all_day, start_time, org_venue_id, location, shown_to)
    values (v_org, 'CHECK Banquet', 'banquet', '2027-07-06', '2027-07-06', false, '18:00', v_v, 'CHECK Lions Park', 'everyone')
    returning id into v_ban;
  v_res := club_event_sessions_set(v_org, v_ban, jsonb_build_array(jsonb_build_object('id', v_s1, 'name', 'Stolen', 'mode', 'dates',
    'days', jsonb_build_array('2027-07-06'), 'start', '09:00', 'end', '10:00', 'spots', 1, 'price', null, 'earlyPrice', null)));
  if v_res->>'code' is distinct from 'not_found' then raise exception 'CAMP SESSIONS FIXTURE FAIL 2: another event''s session was taken (%)', v_res; end if;
  v_ok := v_ok + 1;

  -- 3. field time
  insert into club_schedules(org_id, name, starts_on, ends_on) values (v_org, 'CHECK summer', '2027-07-01', '2027-07-31') returning id into v_sched;
  insert into club_schedule_slots(org_id, schedule_id, org_venue_id, starts_at, ends_at, family_id)
    values (v_org, v_sched, v_v, '2027-07-06 13:00 America/Toronto', '2027-07-06 16:00 America/Toronto', v_fam) returning id into v_slot_in;
  insert into club_schedule_slots(org_id, schedule_id, org_venue_id, starts_at, ends_at, family_id)
    values (v_org, v_sched, v_v, '2027-07-07 17:00 America/Toronto', '2027-07-07 19:00 America/Toronto', v_fam) returning id into v_slot_late;
  insert into club_schedule_slots(org_id, schedule_id, org_venue_id, starts_at, ends_at, family_id)
    values (v_org, v_sched, v_v, '2027-07-10 09:00 America/Toronto', '2027-07-10 12:00 America/Toronto', v_fam) returning id into v_slot_off;
  insert into club_schedule_slots(org_id, schedule_id, org_venue_id, starts_at, ends_at, family_id)
    values (v_org, v_sched, v_v, '2027-07-06 20:00 America/Toronto', '2027-07-06 22:00 America/Toronto', v_fam) returning id into v_slot_ban;
  v_res := club_event_hold_set(v_org, v_camp, array[v_slot_in]);
  if not (v_res->>'ok')::boolean then raise exception 'CAMP SESSIONS FIXTURE FAIL 3: a slot on a session day and time was refused (%)', v_res; end if;
  v_res := club_event_hold_set(v_org, v_camp, array[v_slot_in, v_slot_late]);
  if v_res->>'code' is distinct from 'not_fit' then raise exception 'CAMP SESSIONS FIXTURE FAIL 3: a slot after the session''s time fit (%)', v_res; end if;
  v_res := club_event_hold_set(v_org, v_camp, array[v_slot_in, v_slot_off]);
  if v_res->>'code' is distinct from 'not_fit' then raise exception 'CAMP SESSIONS FIXTURE FAIL 3: a Saturday between the weeks fit (%)', v_res; end if;
  -- a banquet's time is unchecked, as before (its day, its venue)
  v_res := club_event_hold_set(v_org, v_ban, array[v_slot_ban]);
  if not (v_res->>'ok')::boolean then raise exception 'CAMP SESSIONS FIXTURE FAIL 3: a banquet no longer fit as before (%)', v_res; end if;
  v_ok := v_ok + 1;

  -- 4. Week 1 moves to the evening: the afternoon slot goes; Week 1 removed: the camp starts with Week 2
  v_res := club_event_sessions_set(v_org, v_camp, jsonb_set(jsonb_set(v_two, '{0,start}', '"17:00"'), '{0,end}', '"20:00"'));
  if not (v_res->>'ok')::boolean then raise exception 'CAMP SESSIONS FIXTURE FAIL 4: a new time was refused (%)', v_res; end if;
  if exists (select 1 from club_schedule_slot_events where slot_id = v_slot_in) then
    raise exception 'CAMP SESSIONS FIXTURE FAIL 4: a slot the new time doesn''t meet was kept'; end if;
  v_res := club_event_sessions_set(v_org, v_camp, jsonb_build_array(v_two->1));
  select * into v_e from club_events where id = v_camp;
  if v_e.starts_on <> date '2027-07-12' or exists (select 1 from club_event_sessions where id = v_s1) then
    raise exception 'CAMP SESSIONS FIXTURE FAIL 4: the dates did not follow a removed session (%)', v_e.starts_on; end if;
  v_ok := v_ok + 1;

  -- 5. the last one stays
  begin
    delete from club_event_sessions where id = v_s2;
    raise exception 'CAMP SESSIONS FIXTURE FAIL 5: the last session was removed';
  exception when sqlstate 'ES080' then null;
  end;
  v_res := club_event_sessions_set(v_org, v_camp, '[]'::jsonb);
  if v_res->>'code' is distinct from 'none' then raise exception 'CAMP SESSIONS FIXTURE FAIL 5: an empty list was kept (%)', v_res; end if;
  v_ok := v_ok + 1;

  -- 6. a banquet into Camp: only with a session; out of Camp: the sessions go; with a sign-up: neither
  begin
    update club_events set kind = 'camp' where id = v_ban;
    raise exception 'CAMP SESSIONS FIXTURE FAIL 6: a banquet became a camp with no session';
  exception when sqlstate 'ES080' then null;
  end;
  v_res := club_event_sessions_set(v_org, v_ban, jsonb_build_array(jsonb_build_object('id', v_s3, 'name', 'Tuesdays', 'mode', 'dates',
    'days', jsonb_build_array('2027-07-13','2027-07-06'), 'start', '18:00', 'end', '19:30', 'spots', 12, 'price', 12000, 'earlyPrice', null)));
  update club_events set kind = 'clinic' where id = v_ban;
  select * into v_e from club_events where id = v_ban;
  if v_e.ends_on <> date '2027-07-13' then raise exception 'CAMP SESSIONS FIXTURE FAIL 6: the new clinic''s dates did not follow (%)', v_e.ends_on; end if;
  update club_events set kind = 'other' where id = v_ban;
  if exists (select 1 from club_event_sessions where event_id = v_ban) then
    raise exception 'CAMP SESSIONS FIXTURE FAIL 6: leaving Clinic kept its sessions'; end if;
  insert into club_event_signups(org_id, event_id, ref, contact_name, contact_email) values (v_org, v_camp, 'CHECKREF1', 'CHECK Parent', 'check@example.com');
  begin
    update club_events set kind = 'banquet' where id = v_camp;
    raise exception 'CAMP SESSIONS FIXTURE FAIL 6: a camp with a sign-up stopped being one';
  exception when sqlstate 'ES081' then null;
  end;
  v_ok := v_ok + 1;

  -- 7. the camp goes, with its sessions
  delete from club_event_signups where event_id = v_camp;
  delete from club_events where id = v_camp;
  if exists (select 1 from club_event_sessions where id = v_s2) then raise exception 'CAMP SESSIONS FIXTURE FAIL 7: a session outlived its camp'; end if;
  v_ok := v_ok + 1;

  raise exception 'CAMP SESSIONS FIXTURE OK: %/7', v_ok;
end;
$fixture$;
