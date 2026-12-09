-- sealed-record-public-at-delete-fixture.sql — a sealed record remembers what was public when its tournament was
-- deleted (mig 621; Club Website Stage 8 follow-ups, walk §645 call 1).
--
-- DEV ONLY. Run:  node scripts/db-query.mjs --dev -f tests/sql/sealed-record-public-at-delete-fixture.sql
-- ONE DO block that ENDS BY RAISING: 'SEALED RECORD PUBLIC FIXTURE OK: n/n' on success, '... FAIL …' at the first broken
-- rule. Either way the raise rolls back every row it wrote.
--
--   1. Standings on: the delete notes the published divisions and not the held-back one; the record survives, unlinked;
--   2. Standings off: the delete notes an empty list (nothing was public), never NULL;
--   3. deleting the whole organization still works and takes its tournaments and records with it.

do $fixture$
declare
  v_org uuid; v_t uuid; v_pub uuid; v_held uuid; v_arch uuid; v_ok integer := 0; v_row record;
begin
  insert into organizations(name, slug, plan_id)
    values ('CHECK sealed public', 'check-sp-' || substr(md5(random()::text), 1, 10), 'club') returning id into v_org;

  -- 1. Standings on
  insert into tournaments(org_id, name, slug, year, status)
    values (v_org, 'CHECK one', 'sp-one-' || substr(md5(random()::text), 1, 6), 2027, 'completed') returning id into v_t;
  insert into divisions(tournament_id, name, schedule_visibility) values (v_t, 'U11', 'published') returning id into v_pub;
  insert into divisions(tournament_id, name, schedule_visibility) values (v_t, 'U13', 'unpublished') returning id into v_held;
  insert into tournament_archives(org_id, tournament_id, tournament_name, season, final_snapshot, champions, integrity_hash)
    values (v_org, v_t, 'CHECK one', '2027', '{}'::jsonb, '[]'::jsonb, 'x') returning id into v_arch;
  delete from tournaments where id = v_t;
  select tournament_id, public_division_ids_at_delete as ids into v_row from tournament_archives where id = v_arch;
  if not found or v_row.tournament_id is not null or v_row.ids is distinct from array[v_pub] then
    raise exception 'SEALED RECORD PUBLIC FIXTURE FAIL 1: %', v_row;
  end if;
  v_ok := v_ok + 1;

  -- 2. Standings off
  insert into tournaments(org_id, name, slug, year, status, public_hidden_pages)
    values (v_org, 'CHECK two', 'sp-two-' || substr(md5(random()::text), 1, 6), 2027, 'completed', '["standings"]'::jsonb)
    returning id into v_t;
  insert into divisions(tournament_id, name, schedule_visibility) values (v_t, 'U11', 'published');
  insert into tournament_archives(org_id, tournament_id, tournament_name, season, final_snapshot, champions, integrity_hash)
    values (v_org, v_t, 'CHECK two', '2027', '{}'::jsonb, '[]'::jsonb, 'x') returning id into v_arch;
  delete from tournaments where id = v_t;
  select public_division_ids_at_delete as ids into v_row from tournament_archives where id = v_arch;
  if v_row.ids is null or cardinality(v_row.ids) <> 0 then
    raise exception 'SEALED RECORD PUBLIC FIXTURE FAIL 2: %', v_row;
  end if;
  v_ok := v_ok + 1;

  -- 3. The organization's cascade
  insert into tournaments(org_id, name, slug, year, status)
    values (v_org, 'CHECK three', 'sp-three-' || substr(md5(random()::text), 1, 6), 2027, 'completed') returning id into v_t;
  insert into divisions(tournament_id, name, schedule_visibility) values (v_t, 'U11', 'published');
  insert into tournament_archives(org_id, tournament_id, tournament_name, season, final_snapshot, champions, integrity_hash)
    values (v_org, v_t, 'CHECK three', '2027', '{}'::jsonb, '[]'::jsonb, 'x');
  delete from organizations where id = v_org;
  if exists (select 1 from tournament_archives where org_id = v_org) or exists (select 1 from tournaments where org_id = v_org) then
    raise exception 'SEALED RECORD PUBLIC FIXTURE FAIL 3: rows left behind';
  end if;
  v_ok := v_ok + 1;

  raise exception 'SEALED RECORD PUBLIC FIXTURE OK: %/3', v_ok;
end;
$fixture$;
