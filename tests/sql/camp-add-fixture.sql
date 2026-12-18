-- camp-add-fixture.sql — Board Ready Stage 7, Session 2 hardening (mig 663): a camp is added WITH its sessions, in one step.
--
-- DEV ONLY. Run:  node scripts/db-query.mjs --dev -f tests/sql/camp-add-fixture.sql
-- ONE DO block that ENDS BY RAISING: 'CAMP ADD FIXTURE OK: n/4' on success, 'CAMP ADD FIXTURE FAIL …' at the first broken rule.
-- Either way the raise rolls back every row it wrote.
--
--   1. the camp and its sessions arrive together, and the returned row carries the dates the sessions gave it;
--   2. the same sessions sent again (a retry) answer with the SAME camp and add nothing;
--   3. an empty list is refused (none) and writes nothing; another club's session id is refused (not_found) and writes nothing;
--      a key that is not a column of club_events fails the call;
--   4. the function is the service role's alone.
do $fixture$
declare
  v_org uuid; v_other uuid; v_v uuid; v_s1 uuid := gen_random_uuid(); v_s2 uuid := gen_random_uuid(); v_x uuid := gen_random_uuid();
  v_res jsonb; v_res2 jsonb; v_ev jsonb; v_sessions jsonb; v_ok integer := 0;
begin
  insert into organizations(name, slug, plan_id) values ('CHECK add camp', 'check-add-camp-' || substr(md5(random()::text), 1, 10), 'club')
    returning id into v_org;
  insert into organizations(name, slug, plan_id) values ('CHECK add camp other', 'check-add-camp-o-' || substr(md5(random()::text), 1, 10), 'club')
    returning id into v_other;
  insert into org_venues(org_id, name) values (v_org, 'CHECK Lions Park') returning id into v_v;

  v_ev := jsonb_build_object('name', 'CHECK Add camp', 'kind', 'camp', 'starts_on', '2027-01-01', 'ends_on', '2027-01-01', 'all_day', false,
    'start_time', '08:00', 'end_time', '09:00', 'org_venue_id', v_v, 'location', 'CHECK Lions Park', 'shown_to', 'everyone', 'tax_class', 'exempt');
  v_sessions := jsonb_build_array(
    jsonb_build_object('id', v_s1, 'name', 'Week 1', 'mode', 'run', 'days', jsonb_build_array('2027-07-05','2027-07-06'),
      'start', '09:00', 'end', '15:00', 'spots', 24, 'price', 22500, 'earlyPrice', null),
    jsonb_build_object('id', v_s2, 'name', 'Week 2', 'mode', 'run', 'days', jsonb_build_array('2027-07-12','2027-07-13'),
      'start', '09:30', 'end', '15:30', 'spots', 24, 'price', 22500, 'earlyPrice', null));

  -- 1
  v_res := club_event_add_camp(v_org, v_ev, v_sessions);
  if not (v_res->>'ok')::boolean then raise exception 'CAMP ADD FIXTURE FAIL 1: refused (%)', v_res; end if;
  if (v_res->'event'->>'starts_on') <> '2027-07-05' or (v_res->'event'->>'ends_on') <> '2027-07-13'
     or (v_res->'event'->>'start_time') not like '09:00%' or (v_res->'event'->>'org_id') <> v_org::text then
    raise exception 'CAMP ADD FIXTURE FAIL 1: the row came back without the days its sessions gave it (%)', v_res->'event'; end if;
  if (select count(*) from club_event_sessions where event_id = (v_res->'event'->>'id')::uuid) <> 2 then
    raise exception 'CAMP ADD FIXTURE FAIL 1: the sessions did not arrive with it'; end if;
  v_ok := v_ok + 1;

  -- 2
  v_res2 := club_event_add_camp(v_org, v_ev || jsonb_build_object('name', 'CHECK Add camp again'), v_sessions);
  if not (v_res2->>'ok')::boolean or (v_res2->>'retry') is distinct from 'true' or (v_res2->'event'->>'id') <> (v_res->'event'->>'id') then
    raise exception 'CAMP ADD FIXTURE FAIL 2: a retry did not answer with the first camp (%)', v_res2; end if;
  if (select count(*) from club_events where org_id = v_org) <> 1 then
    raise exception 'CAMP ADD FIXTURE FAIL 2: a retry added an event'; end if;
  v_ok := v_ok + 1;

  -- 3
  v_res := club_event_add_camp(v_org, v_ev, '[]'::jsonb);
  if v_res->>'code' is distinct from 'none' then raise exception 'CAMP ADD FIXTURE FAIL 3: an empty list was kept (%)', v_res; end if;
  insert into club_events(org_id, name, kind, starts_on, ends_on, all_day, start_time, org_venue_id, location, shown_to, tax_class)
    values (v_other, 'CHECK Other camp', 'camp', '2027-08-02', '2027-08-02', false, '09:00', null, 'x', 'everyone', 'exempt');
  -- (the other club's own session, made through the set)
  v_res := club_event_sessions_set(v_other, (select id from club_events where org_id = v_other), jsonb_build_array(jsonb_build_object('id', v_x,
    'name', 'Theirs', 'mode', 'dates', 'days', jsonb_build_array('2027-08-02'), 'start', '09:00', 'end', '10:00', 'spots', 5, 'price', null, 'earlyPrice', null)));
  v_res := club_event_add_camp(v_org, v_ev || jsonb_build_object('name', 'CHECK Stolen'), jsonb_build_array(jsonb_build_object('id', v_x,
    'name', 'Ours now', 'mode', 'dates', 'days', jsonb_build_array('2027-09-01'), 'start', '09:00', 'end', '10:00', 'spots', 5, 'price', null, 'earlyPrice', null)));
  if v_res->>'code' is distinct from 'not_found' then raise exception 'CAMP ADD FIXTURE FAIL 3: another club''s session was taken (%)', v_res; end if;
  if exists (select 1 from club_events where org_id = v_org and name = 'CHECK Stolen') then
    raise exception 'CAMP ADD FIXTURE FAIL 3: a refused add left an event'; end if;
  begin
    perform club_event_add_camp(v_org, v_ev || jsonb_build_object('not_a_column', 1, 'name', 'CHECK Odd'), jsonb_build_array(jsonb_build_object('id', gen_random_uuid(),
      'name', 'Odd', 'mode', 'dates', 'days', jsonb_build_array('2027-10-01'), 'start', '09:00', 'end', '10:00', 'spots', 5, 'price', null, 'earlyPrice', null)));
    raise exception 'CAMP ADD FIXTURE FAIL 3: a key that is not a column was written';
  exception when undefined_column then null;
  end;
  v_ok := v_ok + 1;

  -- 4
  if has_function_privilege('authenticated', 'public.club_event_add_camp(uuid, jsonb, jsonb)', 'execute')
     or has_function_privilege('anon', 'public.club_event_add_camp(uuid, jsonb, jsonb)', 'execute')
     or not has_function_privilege('service_role', 'public.club_event_add_camp(uuid, jsonb, jsonb)', 'execute') then
    raise exception 'CAMP ADD FIXTURE FAIL 4: the grants are not the service role''s alone'; end if;
  v_ok := v_ok + 1;

  raise exception 'CAMP ADD FIXTURE OK: %/4', v_ok;
end;
$fixture$;
