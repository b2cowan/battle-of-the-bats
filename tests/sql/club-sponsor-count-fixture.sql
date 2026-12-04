-- club-sponsor-count-fixture.sql — Club Website Enhancements Stage 5, Session 5A (mig 591): a sponsor is counted. The tally
-- (club_sponsor_counts), the club's start day (club_sponsor_counting) and the definer function club_sponsor_count, which
-- must show the SHIPPED "who shows on this page now" rule (lib/club-sponsorships.ts placeShowing / homeStrip / tournamentStrip;
-- lib/club-sponsorships-server.ts publicSponsorsFor / tournamentSponsorsFor / divisionSponsorsFor).
--
-- DEV ONLY. Run:  node scripts/db-query.mjs --dev -f tests/sql/club-sponsor-count-fixture.sql
-- ONE DO block that ENDS BY RAISING 'CLUB SPONSOR COUNT FIXTURE OK: n/n' (or '… FAIL …' at the first broken rule); the raise
-- rolls back every row it wrote. It runs against the APPLIED schema (it does not carry the migration).
--
-- Two throwaway clubs (zz591a, zz591b): A holds 22 sponsors with a club place (#3's place ended yesterday), a team-only sponsor,
-- a tournament-only sponsor, a division sponsor (a live division, a draft-season division) and one whose division place ended.
--   1. an `open` on home credits the first 20 showing club places by position: not the ended place, not the 21st, not other kinds;
--   2. `about` credits every sponsor with a showing place (no 20 cap), a tournament place only under the gate;
--   3. a `click` credits exactly one sponsor, 0 when ended, unknown, another club's, beyond the home 20, or malformed;
--   4. a division counts only when its season belongs to the club and is not a draft; a division of another club is 0;
--   5. a tournament counts only when the club's, active or completed, and under the gate; at most 20 sponsors;
--   6. a second identical note makes n = 2 on the SAME row (the null target of home and about included);
--   7. the day is the Toronto day;
--   8. began_on is written by the first note that credited anyone and never moved; a note that credits nobody writes none;
--   9. deleting a sponsor, then the club, deletes its count rows;
--  10. grants: the server reads both tables and calls the function but writes the tally only through it; anon and
--      authenticated reach nothing; RLS on both tables; the table's own CHECKs (home carries no target).
do $fixture$
declare
  a uuid; b uuid; sd uuid; sa uuid; sb uuid; dd uuid; da uuid; db uuid; ta uuid; td uuid; tarch uuid; tb uuid;
  sp uuid[] := '{}'; s uuid; i int; r int; c int; x int; y int; role_name text;
  sp_team uuid; sp_tour uuid; sp_div uuid; sp_div_ended uuid; spb uuid; sp_last uuid;
  began1 date; began2 date;
  v_ok int := 0; v_total int := 0;
  v_today date := (now() at time zone 'America/Toronto')::date;
begin
  -- ── fixtures ──
  insert into organizations (name, slug) values ('zz591 A', 'zz591a') returning id into a;
  insert into organizations (name, slug) values ('zz591 B', 'zz591b') returning id into b;
  insert into league_seasons (org_id, name, slug, status) values (a, 'sd', 'zz591-sd', 'draft')  returning id into sd;
  insert into league_seasons (org_id, name, slug, status) values (a, 'sa', 'zz591-sa', 'active') returning id into sa;
  insert into league_seasons (org_id, name, slug, status) values (b, 'sb', 'zz591-sb', 'active') returning id into sb;
  insert into league_divisions (season_id, name) values (sd, 'dd') returning id into dd;
  insert into league_divisions (season_id, name) values (sa, 'da') returning id into da;
  insert into league_divisions (season_id, name) values (sb, 'db') returning id into db;
  insert into tournaments (org_id, year, name, slug, status) values (a, 2026, 'ta',    'zz591-ta',    'active')   returning id into ta;
  insert into tournaments (org_id, year, name, slug, status) values (a, 2026, 'td',    'zz591-td',    'draft')    returning id into td;
  insert into tournaments (org_id, year, name, slug, status) values (a, 2026, 'tarch', 'zz591-tarch', 'archived') returning id into tarch;
  insert into tournaments (org_id, year, name, slug, status) values (b, 2026, 'tb',    'zz591-tb',    'active')   returning id into tb;
  for i in 1..22 loop
    insert into club_sponsors (org_id, name, position) values (a, 's' || i, i) returning id into s;
    sp := sp || s;
    insert into club_sponsor_places (org_id, sponsor_id, kind, ends_on) values (a, s, 'club', case when i = 3 then v_today - 1 end);
  end loop;
  insert into club_sponsors (org_id, name, position) values (a, 'team', 23) returning id into sp_team;
  insert into club_sponsor_places (org_id, sponsor_id, kind, target_id) values (a, sp_team, 'team', gen_random_uuid());
  insert into club_sponsors (org_id, name, position) values (a, 'tour', 24) returning id into sp_tour;
  insert into club_sponsor_places (org_id, sponsor_id, kind, target_id) values (a, sp_tour, 'tournament', ta);
  insert into club_sponsors (org_id, name, position) values (a, 'div', 25) returning id into sp_div;
  insert into club_sponsor_places (org_id, sponsor_id, kind, target_id) values (a, sp_div, 'division', da);
  insert into club_sponsor_places (org_id, sponsor_id, kind, target_id) values (a, sp_div, 'division', dd);
  insert into club_sponsors (org_id, name, position) values (a, 'divended', 26) returning id into sp_div_ended;
  insert into club_sponsor_places (org_id, sponsor_id, kind, target_id, ends_on) values (a, sp_div_ended, 'division', da, v_today - 1);
  insert into club_sponsors (org_id, name, position) values (b, 'orgb', 1) returning id into spb;
  insert into club_sponsor_places (org_id, sponsor_id, kind) values (b, spb, 'club');

  -- ── 8a · a note that credits nobody writes no began_on ──
  v_total := v_total + 1;
  r := club_sponsor_count(a, 'division', dd, 'open', null, true);   -- a draft season: nobody
  if r <> 0 or exists (select 1 from club_sponsor_counting where org_id = a) or exists (select 1 from club_sponsor_counts where org_id = a) then
    raise exception 'CLUB SPONSOR COUNT FIXTURE FAIL 8a: a note that credits nobody wrote something (ret %)', r;
  end if;
  v_ok := v_ok + 1;

  -- ── 1 · home ──
  v_total := v_total + 1;
  r := club_sponsor_count(a, 'home', null, 'open', null, true);
  select count(*) into c from club_sponsor_counts where org_id = a and surface = 'home' and kind = 'open';
  if r <> 20 or c <> 20 then raise exception 'CLUB SPONSOR COUNT FIXTURE FAIL 1a: home credits % (rows %), expected 20', r, c; end if;
  if exists (select 1 from club_sponsor_counts where sponsor_id = sp[3]) then raise exception 'CLUB SPONSOR COUNT FIXTURE FAIL 1b: an ended club place was credited'; end if;
  if exists (select 1 from club_sponsor_counts where sponsor_id = sp[22]) then raise exception 'CLUB SPONSOR COUNT FIXTURE FAIL 1c: the 21st showing sponsor was credited'; end if;
  if not (exists (select 1 from club_sponsor_counts where sponsor_id = sp[1]) and exists (select 1 from club_sponsor_counts where sponsor_id = sp[2])
          and exists (select 1 from club_sponsor_counts where sponsor_id = sp[4]) and exists (select 1 from club_sponsor_counts where sponsor_id = sp[21])) then
    raise exception 'CLUB SPONSOR COUNT FIXTURE FAIL 1d: positions 1, 2, 4 and 21 are not all credited';
  end if;
  if exists (select 1 from club_sponsor_counts where sponsor_id in (sp_team, sp_tour, sp_div, sp_div_ended, spb)) then
    raise exception 'CLUB SPONSOR COUNT FIXTURE FAIL 1e: a sponsor with no showing club place (or another club''s) was credited on home';
  end if;
  if exists (select 1 from club_sponsor_counts where org_id = b) then raise exception 'CLUB SPONSOR COUNT FIXTURE FAIL 1f: a row for another club'; end if;
  v_ok := v_ok + 1;

  -- ── 6 · a second identical note: n = 2 on the same rows (null target) ──
  v_total := v_total + 1;
  r := club_sponsor_count(a, 'home', null, 'open', null, true);
  select count(*), min(n), max(n) into c, x, y from club_sponsor_counts where org_id = a and surface = 'home' and kind = 'open';
  if r <> 20 or c <> 20 or x <> 2 or y <> 2 then raise exception 'CLUB SPONSOR COUNT FIXTURE FAIL 6a: second home note ret % rows % n % to %', r, c, x, y; end if;
  v_ok := v_ok + 1;

  -- ── 7 · the Toronto day ──
  v_total := v_total + 1;
  if exists (select 1 from club_sponsor_counts where org_id in (a, b) and day <> v_today) then raise exception 'CLUB SPONSOR COUNT FIXTURE FAIL 7: a row is not stamped with the Toronto day %', v_today; end if;
  v_ok := v_ok + 1;

  -- ── 8b · began_on written once, then never moved ──
  v_total := v_total + 1;
  select began_on into began1 from club_sponsor_counting where org_id = a;
  update club_sponsor_counting set began_on = v_today - 5 where org_id = a;
  r := club_sponsor_count(a, 'home', null, 'seen', null, true);
  select began_on into began2 from club_sponsor_counting where org_id = a;
  if began1 is distinct from v_today or began2 is distinct from v_today - 5 then
    raise exception 'CLUB SPONSOR COUNT FIXTURE FAIL 8b: began_on first % (want %), after a later note % (want %)', began1, v_today, began2, v_today - 5;
  end if;
  v_ok := v_ok + 1;

  -- ── 2 · about ──
  v_total := v_total + 1;
  delete from club_sponsor_counts where org_id = a;
  r := club_sponsor_count(a, 'about', null, 'open', null, false);
  if r <> 23 then raise exception 'CLUB SPONSOR COUNT FIXTURE FAIL 2a: about, gate off, credits % (want 21 club + team + division = 23)', r; end if;
  if not (exists (select 1 from club_sponsor_counts where sponsor_id = sp_team) and exists (select 1 from club_sponsor_counts where sponsor_id = sp_div)
          and exists (select 1 from club_sponsor_counts where sponsor_id = sp[22])) then
    raise exception 'CLUB SPONSOR COUNT FIXTURE FAIL 2b: about misses the team sponsor, the division sponsor or #22 (no 20 cap on about)';
  end if;
  if exists (select 1 from club_sponsor_counts where sponsor_id in (sp_tour, sp[3], sp_div_ended, spb)) then
    raise exception 'CLUB SPONSOR COUNT FIXTURE FAIL 2c: about credited a tournament-only sponsor with the gate off, an ended or another club''s sponsor';
  end if;
  delete from club_sponsor_counts where org_id = a;
  r := club_sponsor_count(a, 'about', null, 'open', null, true);
  if r <> 24 or not exists (select 1 from club_sponsor_counts where sponsor_id = sp_tour) then
    raise exception 'CLUB SPONSOR COUNT FIXTURE FAIL 2d: about, gate on, credits % (want 24, the tournament sponsor included)', r;
  end if;
  v_ok := v_ok + 1;

  -- ── 3 · click ──
  v_total := v_total + 1;
  delete from club_sponsor_counts where org_id = a;
  r := club_sponsor_count(a, 'home', null, 'click', sp[5], true);
  select count(*) into c from club_sponsor_counts where org_id = a;
  if r <> 1 or c <> 1 or not exists (select 1 from club_sponsor_counts where sponsor_id = sp[5] and kind = 'click' and n = 1) then
    raise exception 'CLUB SPONSOR COUNT FIXTURE FAIL 3a: a click credits % (rows %), want exactly the one', r, c;
  end if;
  if club_sponsor_count(a, 'home', null, 'click', sp[3], true) <> 0 then raise exception 'CLUB SPONSOR COUNT FIXTURE FAIL 3b: a click on an ended sponsor counted'; end if;
  if club_sponsor_count(a, 'home', null, 'click', gen_random_uuid(), true) <> 0 then raise exception 'CLUB SPONSOR COUNT FIXTURE FAIL 3c: a click on an unknown sponsor counted'; end if;
  if club_sponsor_count(a, 'home', null, 'click', spb, true) <> 0 then raise exception 'CLUB SPONSOR COUNT FIXTURE FAIL 3d: a click on another club''s sponsor counted'; end if;
  if club_sponsor_count(a, 'home', null, 'click', sp[22], true) <> 0 then raise exception 'CLUB SPONSOR COUNT FIXTURE FAIL 3e: a click on a sponsor beyond the home 20 counted'; end if;
  if club_sponsor_count(a, 'home', null, 'open', sp[5], true) <> 0 or club_sponsor_count(a, 'home', null, 'click', null, true) <> 0 then
    raise exception 'CLUB SPONSOR COUNT FIXTURE FAIL 3f: an open naming a sponsor, or a click naming none, counted';
  end if;
  select count(*) into c from club_sponsor_counts where org_id = a;
  if c <> 1 then raise exception 'CLUB SPONSOR COUNT FIXTURE FAIL 3g: the refused clicks left rows (%)', c; end if;
  v_ok := v_ok + 1;

  -- ── 4 · division ──
  v_total := v_total + 1;
  delete from club_sponsor_counts where org_id = a;
  if club_sponsor_count(a, 'division', dd, 'open', null, true) <> 0 then raise exception 'CLUB SPONSOR COUNT FIXTURE FAIL 4a: a division of a draft season counted'; end if;
  if club_sponsor_count(a, 'division', db, 'open', null, true) <> 0 then raise exception 'CLUB SPONSOR COUNT FIXTURE FAIL 4b: a division of another club counted for this club'; end if;
  if club_sponsor_count(b, 'division', da, 'open', null, true) <> 0 then raise exception 'CLUB SPONSOR COUNT FIXTURE FAIL 4c: another club counted this club''s division'; end if;
  if club_sponsor_count(a, 'division', gen_random_uuid(), 'open', null, true) <> 0 or club_sponsor_count(a, 'division', null, 'open', null, true) <> 0 then
    raise exception 'CLUB SPONSOR COUNT FIXTURE FAIL 4d: an unknown division, or one with no target, counted';
  end if;
  r := club_sponsor_count(a, 'division', da, 'open', null, true);
  select count(*) into c from club_sponsor_counts where org_id = a;
  if r <> 1 or c <> 1 or not exists (select 1 from club_sponsor_counts where sponsor_id = sp_div and target_id = da and surface = 'division') then
    raise exception 'CLUB SPONSOR COUNT FIXTURE FAIL 4e: a live division credits % (rows %), want only its showing sponsor (not the ended place)', r, c;
  end if;
  -- a second note on a NON-null target: n = 2 on the same row
  r := club_sponsor_count(a, 'division', da, 'open', null, true);
  if not exists (select 1 from club_sponsor_counts where sponsor_id = sp_div and target_id = da and n = 2) then raise exception 'CLUB SPONSOR COUNT FIXTURE FAIL 6b: a second division note is not n = 2'; end if;
  v_ok := v_ok + 1;

  -- ── 5 · tournament ──
  v_total := v_total + 1;
  delete from club_sponsor_counts where org_id = a;
  if club_sponsor_count(a, 'tournament', ta, 'open', null, false) <> 0 then raise exception 'CLUB SPONSOR COUNT FIXTURE FAIL 5a: a tournament counted with the gate off'; end if;
  insert into club_sponsor_places (org_id, sponsor_id, kind, target_id) values (a, sp_div, 'tournament', td);
  insert into club_sponsor_places (org_id, sponsor_id, kind, target_id) values (a, sp_div, 'tournament', tarch);
  if club_sponsor_count(a, 'tournament', td, 'open', null, true) <> 0 then raise exception 'CLUB SPONSOR COUNT FIXTURE FAIL 5b: a draft tournament counted'; end if;
  if club_sponsor_count(a, 'tournament', tarch, 'open', null, true) <> 0 then raise exception 'CLUB SPONSOR COUNT FIXTURE FAIL 5c: an archived tournament counted'; end if;
  if club_sponsor_count(a, 'tournament', tb, 'open', null, true) <> 0 then raise exception 'CLUB SPONSOR COUNT FIXTURE FAIL 5d: another club''s tournament counted'; end if;
  r := club_sponsor_count(a, 'tournament', ta, 'open', null, true);
  if r <> 1 or not exists (select 1 from club_sponsor_counts where sponsor_id = sp_tour and target_id = ta and surface = 'tournament') then
    raise exception 'CLUB SPONSOR COUNT FIXTURE FAIL 5e: an active tournament under the gate credits % (want its one sponsor)', r;
  end if;
  update tournaments set status = 'completed' where id = ta;
  if club_sponsor_count(a, 'tournament', ta, 'open', null, true) <> 1 then raise exception 'CLUB SPONSOR COUNT FIXTURE FAIL 5f: a completed tournament did not count'; end if;
  for i in 1..21 loop
    insert into club_sponsors (org_id, name, position) values (a, 't' || i, 100 + i) returning id into s;
    insert into club_sponsor_places (org_id, sponsor_id, kind, target_id) values (a, s, 'tournament', ta);
    sp_last := s;
  end loop;
  r := club_sponsor_count(a, 'tournament', ta, 'open', null, true);
  if r <> 20 or exists (select 1 from club_sponsor_counts where sponsor_id = sp_last and surface = 'tournament') then
    raise exception 'CLUB SPONSOR COUNT FIXTURE FAIL 5g: the tournament strip credits % (want 20, the 21st by position not credited)', r;
  end if;
  v_ok := v_ok + 1;

  -- ── malformed notes ──
  v_total := v_total + 1;
  if club_sponsor_count(a, 'home', null, 'bogus', null, true) <> 0 or club_sponsor_count(a, 'nope', null, 'open', null, true) <> 0
     or club_sponsor_count(null, 'home', null, 'open', null, true) <> 0 or club_sponsor_count(a, 'home', gen_random_uuid(), 'open', null, true) <> 0 then
    raise exception 'CLUB SPONSOR COUNT FIXTURE FAIL 5h: a malformed note counted';
  end if;
  v_ok := v_ok + 1;

  -- ── 10 · grants, RLS and the table's own CHECK ──
  v_total := v_total + 1;
  begin
    insert into club_sponsor_counts (org_id, sponsor_id, surface, target_id, day, kind, n) values (a, sp[1], 'home', gen_random_uuid(), v_today, 'open', 1);
    raise exception 'CLUB SPONSOR COUNT FIXTURE FAIL 10a: a home row with a target was accepted';
  exception when check_violation then null; end;
  begin
    set local role service_role;
    perform count(*) from club_sponsor_counts;
    perform count(*) from club_sponsor_counting;
    reset role;
  exception when insufficient_privilege then
    reset role;
    raise exception 'CLUB SPONSOR COUNT FIXTURE FAIL 10b: the server cannot read the tally tables';
  end;
  begin
    set local role service_role;
    insert into club_sponsor_counts (org_id, sponsor_id, surface, target_id, day, kind, n) values (a, sp[1], 'home', null, v_today, 'open', 1);
    reset role;
    raise exception 'CLUB SPONSOR COUNT FIXTURE FAIL 10c: the server wrote the tally directly';
  exception when insufficient_privilege then reset role; end;
  begin
    set local role service_role;
    r := club_sponsor_count(a, 'home', null, 'open', null, true);
    reset role;
  exception when insufficient_privilege then
    reset role;
    raise exception 'CLUB SPONSOR COUNT FIXTURE FAIL 10d: the server cannot call club_sponsor_count';
  end;
  if r <> 20 then raise exception 'CLUB SPONSOR COUNT FIXTURE FAIL 10d: the server''s call credits % (want 20)', r; end if;
  foreach role_name in array array['anon', 'authenticated'] loop
    begin
      execute 'set local role ' || role_name;
      perform club_sponsor_count(a, 'home', null, 'open', null, true);
      reset role;
      raise exception 'CLUB SPONSOR COUNT FIXTURE FAIL 10e: % called club_sponsor_count', role_name;
    exception when insufficient_privilege then reset role; end;
    begin
      execute 'set local role ' || role_name;
      perform count(*) from club_sponsor_counts;
      reset role;
      raise exception 'CLUB SPONSOR COUNT FIXTURE FAIL 10f: % read the tally', role_name;
    exception when insufficient_privilege then reset role; end;
  end loop;
  if not (select relrowsecurity from pg_class where oid = 'public.club_sponsor_counts'::regclass)
     or not (select relrowsecurity from pg_class where oid = 'public.club_sponsor_counting'::regclass) then
    raise exception 'CLUB SPONSOR COUNT FIXTURE FAIL 10g: row level security is off on a tally table';
  end if;
  v_ok := v_ok + 1;

  -- ── 9 · deleted with the sponsor and with the club ──
  v_total := v_total + 1;
  select count(*) into c from club_sponsor_counts where sponsor_id = sp[1];
  set local role service_role;
  delete from club_sponsors where id = sp[1];
  reset role;
  select count(*) into x from club_sponsor_counts where sponsor_id = sp[1];
  if c = 0 or x <> 0 then raise exception 'CLUB SPONSOR COUNT FIXTURE FAIL 9a: deleting a sponsor left % of % count rows', x, c; end if;
  select count(*) into c from club_sponsor_counts where org_id = a;
  delete from organizations where id = a;
  select count(*) into x from club_sponsor_counts where org_id = a;
  select count(*) into y from club_sponsor_counting where org_id = a;
  if c = 0 or x <> 0 or y <> 0 then raise exception 'CLUB SPONSOR COUNT FIXTURE FAIL 9b: deleting the club left % tally and % counting rows (of %)', x, y, c; end if;
  v_ok := v_ok + 1;

  raise exception 'CLUB SPONSOR COUNT FIXTURE OK: %/%', v_ok, v_total;
end $fixture$;
