-- sealed-record-take-off-fixture.sql — a club takes a sealed record off its site and puts it back, and the sealed content
-- still refuses every change (mig 636 beside mig 618; Club Website Stage 8 follow-ups, Phase E).
--
-- DEV ONLY. Run:  node scripts/db-query.mjs --dev -f tests/sql/sealed-record-take-off-fixture.sql
-- ONE DO block that ENDS BY RAISING: 'SEALED RECORD TAKE OFF FIXTURE OK: n/n' on success, '... FAIL …' at the first
-- broken rule. Either way the raise rolls back every row it wrote.
--
--   1. the two new columns switch off and back on, with mig 618's trigger in place;
--   2. champions, final_snapshot and integrity_hash still refuse a change (read by mig 618's own message: a CHECK refusal
--      shares its code 23514), the record taken off or not, and a change riding with the flag fails whole;
--   3. a "who" without a "when" is refused (the one-way CHECK);
--   4. deleting the tournament leaves a taken-off record off (mig 621's trigger touches only what was public).

do $fixture$
declare
  v_org uuid; v_t uuid; v_arch uuid; v_user uuid; v_ok integer := 0; v_row record; v_refused boolean;
begin
  select id into v_user from auth.users limit 1;
  if v_user is null then raise exception 'SEALED RECORD TAKE OFF FIXTURE FAIL 0: no account on dev to name'; end if;

  insert into organizations(name, slug, plan_id)
    values ('CHECK take off', 'check-to-' || substr(md5(random()::text), 1, 10), 'club') returning id into v_org;
  insert into tournaments(org_id, name, slug, year, status)
    values (v_org, 'CHECK take off', 'to-one-' || substr(md5(random()::text), 1, 6), 2027, 'completed') returning id into v_t;
  insert into tournament_archives(org_id, tournament_id, tournament_name, season, final_snapshot, champions, integrity_hash)
    values (v_org, v_t, 'CHECK take off', '2027', '{"a":1}'::jsonb, '[]'::jsonb, 'x') returning id into v_arch;

  -- 1. Off, then back on.
  update tournament_archives set taken_off_site_at = now(), taken_off_by = v_user where id = v_arch;
  select taken_off_site_at, taken_off_by into v_row from tournament_archives where id = v_arch;
  if v_row.taken_off_site_at is null or v_row.taken_off_by is distinct from v_user then
    raise exception 'SEALED RECORD TAKE OFF FIXTURE FAIL 1a: %', v_row;
  end if;
  update tournament_archives set taken_off_site_at = null, taken_off_by = null where id = v_arch;
  select taken_off_site_at, taken_off_by into v_row from tournament_archives where id = v_arch;
  if v_row.taken_off_site_at is not null or v_row.taken_off_by is not null then
    raise exception 'SEALED RECORD TAKE OFF FIXTURE FAIL 1b: %', v_row;
  end if;
  v_ok := v_ok + 1;

  -- 2. The sealed content still refuses, on the site and off it.
  update tournament_archives set taken_off_site_at = now(), taken_off_by = v_user where id = v_arch;
  v_refused := false;
  begin update tournament_archives set champions = '[{"x":1}]'::jsonb where id = v_arch;
  exception when sqlstate '23514' then v_refused := sqlerrm like 'A sealed tournament record cannot be changed%'; end;
  if not v_refused then raise exception 'SEALED RECORD TAKE OFF FIXTURE FAIL 2a: champions changed'; end if;
  v_refused := false;
  begin update tournament_archives set final_snapshot = '{"a":2}'::jsonb, taken_off_site_at = now() where id = v_arch;
  exception when sqlstate '23514' then v_refused := sqlerrm like 'A sealed tournament record cannot be changed%'; end;
  if not v_refused then raise exception 'SEALED RECORD TAKE OFF FIXTURE FAIL 2b: snapshot changed'; end if;
  v_refused := false;
  begin update tournament_archives set integrity_hash = 'y' where id = v_arch;
  exception when sqlstate '23514' then v_refused := sqlerrm like 'A sealed tournament record cannot be changed%'; end;
  if not v_refused then raise exception 'SEALED RECORD TAKE OFF FIXTURE FAIL 2c: hash changed'; end if;
  select taken_off_site_at into v_row from tournament_archives where id = v_arch;
  if v_row.taken_off_site_at is null then raise exception 'SEALED RECORD TAKE OFF FIXTURE FAIL 2d: a refused change moved the flag'; end if;
  v_ok := v_ok + 1;

  -- 3. A who without a when.
  v_refused := false;
  begin update tournament_archives set taken_off_site_at = null where id = v_arch;
  exception when check_violation then v_refused := true; end;
  if not v_refused then raise exception 'SEALED RECORD TAKE OFF FIXTURE FAIL 3: a who stood without a when'; end if;
  v_ok := v_ok + 1;

  -- 4. Delete the tournament: the record stays, unlinked, and stays off.
  delete from tournaments where id = v_t;
  select tournament_id, taken_off_site_at into v_row from tournament_archives where id = v_arch;
  if not found or v_row.tournament_id is not null or v_row.taken_off_site_at is null then
    raise exception 'SEALED RECORD TAKE OFF FIXTURE FAIL 4: %', v_row;
  end if;
  v_ok := v_ok + 1;

  raise exception 'SEALED RECORD TAKE OFF FIXTURE OK: %/4', v_ok;
end;
$fixture$;
