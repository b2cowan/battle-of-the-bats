-- club-sponsor-count-totals-fixture.sql — Club Website Enhancements Stage 5, Session 5C (mig 593): the sponsor report's one
-- sum, club_sponsor_count_totals.
--
-- DEV ONLY. Run:  node scripts/db-query.mjs --dev -f tests/sql/club-sponsor-count-totals-fixture.sql
-- ONE DO block that ENDS BY RAISING 'CLUB SPONSOR COUNT TOTALS FIXTURE OK: n/n' (or '… FAIL …' at the first broken rule);
-- the raise rolls back every row it wrote. It runs against the APPLIED schema (it does not carry the migration).
--
-- Two throwaway clubs (zz593a, zz593b). Tally rows are written straight in (the counting itself is mig 591's fixture):
--   1. opens and clicks are summed per sponsor and page, across days, inside the range only (both ends inclusive);
--   2. "seen" is never summed; a zero row is never returned;
--   3. home and About (a null target) group as one page each, never one row per day;
--   4. `shared`: true when another sponsor was credited the same page's opens on the same day; false when the other
--      sponsor's opens were on another day or another page, and false for a page with clicks only;
--   5. first_day and last_day are the first and last day counted in the range;
--   6. another club's rows never come back; a target with no division or tournament behind it comes back as it is;
--   7. grants: the server may call it; anon and authenticated may not.
do $fixture$
declare
  a uuid; b uuid; s1 uuid; s2 uuid; s3 uuid; sb uuid; dv uuid := gen_random_uuid(); gone uuid := gen_random_uuid();
  r record; c int; role_name text;
  v_ok int := 0; v_total int := 0;
  d0 date := date '2027-01-10';
begin
  insert into organizations (name, slug) values ('zz593 A', 'zz593a') returning id into a;
  insert into organizations (name, slug) values ('zz593 B', 'zz593b') returning id into b;
  insert into club_sponsors (org_id, name, position) values (a, 's1', 1) returning id into s1;
  insert into club_sponsors (org_id, name, position) values (a, 's2', 2) returning id into s2;
  insert into club_sponsors (org_id, name, position) values (a, 's3', 3) returning id into s3;
  insert into club_sponsors (org_id, name, position) values (b, 'sb', 1) returning id into sb;

  -- s1 and s2 share home on d0 and d0+1; s1 alone on home on d0+2; s1 alone on About; s3 alone on a division (d0) and a
  -- tournament since deleted; s2 on the division on ANOTHER day (d0+1) than s3; a day outside the range; seen rows; zeros.
  insert into club_sponsor_counts (org_id, sponsor_id, surface, target_id, day, kind, n) values
    (a, s1, 'home', null, d0, 'open', 10), (a, s2, 'home', null, d0, 'open', 10),
    (a, s1, 'home', null, d0 + 1, 'open', 5), (a, s2, 'home', null, d0 + 1, 'open', 4),
    (a, s1, 'home', null, d0 + 2, 'open', 7),
    (a, s1, 'home', null, d0, 'click', 2), (a, s1, 'home', null, d0 + 2, 'click', 1),
    (a, s1, 'home', null, d0, 'seen', 99),
    (a, s1, 'about', null, d0, 'open', 3),
    (a, s3, 'division', dv, d0, 'open', 6), (a, s2, 'division', dv, d0 + 1, 'open', 2),
    (a, s3, 'tournament', gone, d0, 'click', 4),
    (a, s2, 'about', null, d0, 'open', 0),
    (a, s1, 'home', null, d0 - 1, 'open', 1000), (a, s1, 'home', null, d0 + 3, 'click', 1000),
    (b, sb, 'home', null, d0, 'open', 50);

  -- ── 1, 3, 5 · s1 on home: 10 + 5 + 7 opens, 2 + 1 clicks, d0 .. d0+2, one row ──
  v_total := v_total + 1;
  select count(*) into c from club_sponsor_count_totals(a, d0, d0 + 2) t where t.sponsor_id = s1 and t.surface = 'home';
  select * into r from club_sponsor_count_totals(a, d0, d0 + 2) t where t.sponsor_id = s1 and t.surface = 'home';
  if c <> 1 or r.opens <> 22 or r.clicks <> 3 or r.first_day <> d0 or r.last_day <> d0 + 2 or r.target_id is not null then
    raise exception 'CLUB SPONSOR COUNT TOTALS FIXTURE FAIL 1: s1 home rows % opens % clicks % days %..%', c, r.opens, r.clicks, r.first_day, r.last_day;
  end if;
  v_ok := v_ok + 1;

  -- ── 1 · the range's ends are inclusive and nothing outside it is summed ──
  v_total := v_total + 1;
  select * into r from club_sponsor_count_totals(a, d0 - 1, d0 + 3) t where t.sponsor_id = s1 and t.surface = 'home';
  if r.opens <> 1022 or r.clicks <> 1003 then raise exception 'CLUB SPONSOR COUNT TOTALS FIXTURE FAIL 1b: wide range opens % clicks %', r.opens, r.clicks; end if;
  select * into r from club_sponsor_count_totals(a, d0 + 2, d0 + 2) t where t.sponsor_id = s1 and t.surface = 'home';
  if r.opens <> 7 or r.clicks <> 1 or r.shared then raise exception 'CLUB SPONSOR COUNT TOTALS FIXTURE FAIL 1c: one day opens % clicks % shared %', r.opens, r.clicks, r.shared; end if;
  v_ok := v_ok + 1;

  -- ── 2 · seen never summed; a zero row never returned ──
  v_total := v_total + 1;
  if exists (select 1 from club_sponsor_count_totals(a, d0, d0 + 2) t where t.sponsor_id = s2 and t.surface = 'about') then
    raise exception 'CLUB SPONSOR COUNT TOTALS FIXTURE FAIL 2a: a zero row came back';
  end if;
  select * into r from club_sponsor_count_totals(a, d0, d0) t where t.sponsor_id = s1 and t.surface = 'home';
  if r.opens <> 10 then raise exception 'CLUB SPONSOR COUNT TOTALS FIXTURE FAIL 2b: seen was summed (opens %)', r.opens; end if;
  v_ok := v_ok + 1;

  -- ── 4 · shared ──
  v_total := v_total + 1;
  if not (select t.shared from club_sponsor_count_totals(a, d0, d0 + 2) t where t.sponsor_id = s1 and t.surface = 'home')
     or not (select t.shared from club_sponsor_count_totals(a, d0, d0 + 2) t where t.sponsor_id = s2 and t.surface = 'home') then
    raise exception 'CLUB SPONSOR COUNT TOTALS FIXTURE FAIL 4a: two sponsors on home the same day are not shared';
  end if;
  if (select t.shared from club_sponsor_count_totals(a, d0, d0 + 2) t where t.sponsor_id = s1 and t.surface = 'about') then
    raise exception 'CLUB SPONSOR COUNT TOTALS FIXTURE FAIL 4b: a sponsor alone on About is shared';
  end if;
  if (select t.shared from club_sponsor_count_totals(a, d0, d0 + 2) t where t.sponsor_id = s3 and t.surface = 'division') then
    raise exception 'CLUB SPONSOR COUNT TOTALS FIXTURE FAIL 4c: opens on the same page on different days read as shared';
  end if;
  if (select t.shared from club_sponsor_count_totals(a, d0, d0 + 2) t where t.sponsor_id = s3 and t.surface = 'tournament') then
    raise exception 'CLUB SPONSOR COUNT TOTALS FIXTURE FAIL 4d: a page with clicks only is shared';
  end if;
  v_ok := v_ok + 1;

  -- ── 6 · another club never; a removed page as it is ──
  v_total := v_total + 1;
  if exists (select 1 from club_sponsor_count_totals(a, d0 - 1, d0 + 3) t where t.sponsor_id = sb) then
    raise exception 'CLUB SPONSOR COUNT TOTALS FIXTURE FAIL 6a: another club''s rows came back';
  end if;
  select * into r from club_sponsor_count_totals(a, d0, d0 + 2) t where t.sponsor_id = s3 and t.surface = 'tournament';
  if r.target_id is distinct from gone or r.clicks <> 4 or r.opens <> 0 then
    raise exception 'CLUB SPONSOR COUNT TOTALS FIXTURE FAIL 6b: a removed tournament page reads % / % / %', r.target_id, r.opens, r.clicks;
  end if;
  select count(*) into c from club_sponsor_count_totals(a, d0, d0 + 2);
  if c <> 6 then raise exception 'CLUB SPONSOR COUNT TOTALS FIXTURE FAIL 6c: % rows, expected 6', c; end if;
  v_ok := v_ok + 1;

  -- ── 7 · grants ──
  v_total := v_total + 1;
  set local role service_role;
  select count(*) into c from club_sponsor_count_totals(a, d0, d0 + 2);
  reset role;
  if c <> 6 then raise exception 'CLUB SPONSOR COUNT TOTALS FIXTURE FAIL 7a: the server read % rows', c; end if;
  foreach role_name in array array['anon', 'authenticated'] loop
    begin
      execute 'set local role ' || role_name;
      perform count(*) from club_sponsor_count_totals(a, d0, d0 + 2);
      reset role;
      raise exception 'CLUB SPONSOR COUNT TOTALS FIXTURE FAIL 7b: % called the sum', role_name;
    exception when insufficient_privilege then reset role; end;
  end loop;
  v_ok := v_ok + 1;

  raise exception 'CLUB SPONSOR COUNT TOTALS FIXTURE OK: %/%', v_ok, v_total;
end $fixture$;
