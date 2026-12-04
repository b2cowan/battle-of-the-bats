-- club-sponsor-event-fixture.sql — Club Website Enhancements Stage 5, Session 5D (mig 595): a sponsor can be on an event.
-- The three place-kind CHECKs and the tally's surface take 'event'; club_sponsor_count counts the event page only while the
-- event is the club's, shown to everyone, not cancelled and not over, and credits only the sponsors with a showing place
-- on THAT event; a place goes with its event.
--
-- DEV ONLY. Run:  node scripts/db-query.mjs --dev -f tests/sql/club-sponsor-event-fixture.sql
-- ONE DO block that ENDS BY RAISING 'CLUB SPONSOR EVENT FIXTURE OK: n/n' (or '… FAIL …' at the first broken rule); the raise
-- rolls back every row it wrote. It runs against the APPLIED schema (it does not carry the migration), so run it after 595 and 599.
--
-- Two throwaway clubs (zz595a, zz595b). A holds a live public event, a cancelled one, a staff-only one, one that ended
-- yesterday and one that ends today; B holds an event of its own.
--   1. an `open` on the live event credits exactly the sponsors with a showing place ON IT (not the club-place sponsor,
--      not another event's sponsor, not one whose place ended yesterday); `seen` the same; a `click` credits one;
--   2. a cancelled, staff-only, ended or another club's event counts nobody (0) and writes nothing;
--   3. an event that ends today still counts (the last day is inclusive);
--   4. a note with no target for the event surface is refused (0);
--   5. the sponsor shows on About while its event place shows (the shipped rule is unchanged);
--   6. a place on an event is accepted on all three place tables, and a sixth kind is still refused; (mig 599) a package
--      written with one kind holds places = [event], and a deal on the event holds its one place row;
--   7. deleting the event deletes its places and nothing else; (mig 599) the deal's own place row stays, named (P4);
--   8. grants unchanged: anon and authenticated cannot call the function.
do $fixture$
declare
  a uuid; b uuid; ev uuid; ev_cancel uuid; ev_staff uuid; ev_past uuid; ev_today uuid; ev_b uuid; ev_other uuid;
  s_ev uuid; s_club uuid; s_other uuid; s_ended uuid;
  pkg uuid; deal uuid;
  r int; c int;
  v_ok int := 0; v_total int := 0;
  v_today date := (now() at time zone 'America/Toronto')::date;
begin
  insert into organizations (name, slug) values ('zz595 A', 'zz595a') returning id into a;
  insert into organizations (name, slug) values ('zz595 B', 'zz595b') returning id into b;
  insert into club_events (org_id, name, kind, starts_on, ends_on, all_day, location, shown_to) values (a, 'live', 'banquet', v_today + 10, v_today + 10, true, 'Hall', 'everyone') returning id into ev;
  insert into club_events (org_id, name, kind, starts_on, ends_on, all_day, location, shown_to, cancelled_at) values (a, 'cancelled', 'banquet', v_today + 10, v_today + 10, true, 'Hall', 'everyone', now()) returning id into ev_cancel;
  insert into club_events (org_id, name, kind, starts_on, ends_on, all_day, location, shown_to) values (a, 'staff', 'banquet', v_today + 10, v_today + 10, true, 'Hall', 'staff') returning id into ev_staff;
  insert into club_events (org_id, name, kind, starts_on, ends_on, all_day, location, shown_to) values (a, 'past', 'banquet', v_today - 1, v_today - 1, true, 'Hall', 'everyone') returning id into ev_past;
  insert into club_events (org_id, name, kind, starts_on, ends_on, all_day, location, shown_to) values (a, 'today', 'banquet', v_today - 1, v_today, true, 'Hall', 'everyone') returning id into ev_today;
  insert into club_events (org_id, name, kind, starts_on, ends_on, all_day, location, shown_to) values (a, 'other', 'banquet', v_today + 20, v_today + 20, true, 'Hall', 'everyone') returning id into ev_other;
  insert into club_events (org_id, name, kind, starts_on, ends_on, all_day, location, shown_to) values (b, 'b', 'banquet', v_today + 10, v_today + 10, true, 'Hall', 'everyone') returning id into ev_b;

  insert into club_sponsors (org_id, name, position) values (a, 'on-event', 1) returning id into s_ev;
  insert into club_sponsor_places (org_id, sponsor_id, kind, target_id) values (a, s_ev, 'event', ev);
  insert into club_sponsor_places (org_id, sponsor_id, kind, target_id) values (a, s_ev, 'event', ev_cancel);
  insert into club_sponsor_places (org_id, sponsor_id, kind, target_id) values (a, s_ev, 'event', ev_staff);
  insert into club_sponsor_places (org_id, sponsor_id, kind, target_id) values (a, s_ev, 'event', ev_past);
  insert into club_sponsor_places (org_id, sponsor_id, kind, target_id) values (a, s_ev, 'event', ev_today);
  insert into club_sponsors (org_id, name, position) values (a, 'club-only', 2) returning id into s_club;
  insert into club_sponsor_places (org_id, sponsor_id, kind) values (a, s_club, 'club');
  insert into club_sponsors (org_id, name, position) values (a, 'other-event', 3) returning id into s_other;
  insert into club_sponsor_places (org_id, sponsor_id, kind, target_id) values (a, s_other, 'event', ev_other);
  insert into club_sponsors (org_id, name, position) values (a, 'ended-place', 4) returning id into s_ended;
  insert into club_sponsor_places (org_id, sponsor_id, kind, target_id, ends_on) values (a, s_ended, 'event', ev, v_today - 1);

  -- ── 1 · an open and a seen credit exactly the sponsors showing on THIS event ──
  v_total := v_total + 1;
  r := club_sponsor_count(a, 'event', ev, 'open', null, true);
  select count(*) into c from club_sponsor_counts where org_id = a and surface = 'event' and target_id = ev and kind = 'open' and sponsor_id = s_ev;
  if r <> 1 or c <> 1 or exists (select 1 from club_sponsor_counts where org_id = a and sponsor_id in (s_club, s_other, s_ended)) then
    raise exception 'CLUB SPONSOR EVENT FIXTURE FAIL 1a: an open credited the wrong sponsors (returned %)', r;
  end if;
  r := club_sponsor_count(a, 'event', ev, 'seen', null, true);
  if r <> 1 then raise exception 'CLUB SPONSOR EVENT FIXTURE FAIL 1b: a seen returned %', r; end if;
  r := club_sponsor_count(a, 'event', ev, 'click', s_ev, true);
  if r <> 1 then raise exception 'CLUB SPONSOR EVENT FIXTURE FAIL 1c: a click returned %', r; end if;
  r := club_sponsor_count(a, 'event', ev, 'click', s_other, true);
  if r <> 0 then raise exception 'CLUB SPONSOR EVENT FIXTURE FAIL 1d: a click for a sponsor not on this event returned %', r; end if;
  v_ok := v_ok + 1;

  -- ── 2 · a page that is not showing counts nobody ──
  v_total := v_total + 1;
  if club_sponsor_count(a, 'event', ev_cancel, 'open', null, true) <> 0 then raise exception 'CLUB SPONSOR EVENT FIXTURE FAIL 2a: a cancelled event counted'; end if;
  if club_sponsor_count(a, 'event', ev_staff, 'open', null, true) <> 0 then raise exception 'CLUB SPONSOR EVENT FIXTURE FAIL 2b: a staff event counted'; end if;
  if club_sponsor_count(a, 'event', ev_past, 'open', null, true) <> 0 then raise exception 'CLUB SPONSOR EVENT FIXTURE FAIL 2c: an ended event counted'; end if;
  if club_sponsor_count(a, 'event', ev_b, 'open', null, true) <> 0 then raise exception 'CLUB SPONSOR EVENT FIXTURE FAIL 2d: another club''s event counted for this club'; end if;
  if club_sponsor_count(b, 'event', ev, 'open', null, true) <> 0 then raise exception 'CLUB SPONSOR EVENT FIXTURE FAIL 2e: this club''s event counted for another club'; end if;
  if exists (select 1 from club_sponsor_counts where org_id = a and target_id in (ev_cancel, ev_staff, ev_past, ev_b)) then raise exception 'CLUB SPONSOR EVENT FIXTURE FAIL 2f: rows were written'; end if;
  v_ok := v_ok + 1;

  -- ── 3 · the last day is inclusive ──
  v_total := v_total + 1;
  r := club_sponsor_count(a, 'event', ev_today, 'open', null, true);
  if r <> 1 then raise exception 'CLUB SPONSOR EVENT FIXTURE FAIL 3: an event ending today did not count (%)', r; end if;
  v_ok := v_ok + 1;

  -- ── 4 · an event note needs its target ──
  v_total := v_total + 1;
  if club_sponsor_count(a, 'event', null, 'open', null, true) <> 0 then raise exception 'CLUB SPONSOR EVENT FIXTURE FAIL 4: a targetless event note counted'; end if;
  v_ok := v_ok + 1;

  -- ── 5 · About is unchanged: an event place makes a sponsor show there while it shows ──
  v_total := v_total + 1;
  r := club_sponsor_count(a, 'about', null, 'open', null, true);
  select count(*) into c from club_sponsor_counts where org_id = a and surface = 'about' and kind = 'open';
  if c <> 3 then raise exception 'CLUB SPONSOR EVENT FIXTURE FAIL 5: About credited % sponsors, expected 3 (on-event, club-only, other-event)', c; end if;
  v_ok := v_ok + 1;

  -- ── 6 · all three place tables take 'event', and a sixth kind is still refused ──
  v_total := v_total + 1;
  insert into club_sponsorship_packages (org_id, name, price, place_kind) values (a, 'pkg', 100, 'event') returning id into pkg;
  begin
    insert into club_sponsor_places (org_id, sponsor_id, kind, target_id) values (a, s_ev, 'stadium', ev);
    raise exception 'CLUB SPONSOR EVENT FIXTURE FAIL 6: a sixth kind was accepted';
  exception when check_violation then null;
  end;
  if (select place_kind from club_sponsorship_packages where id = pkg) <> 'event' then raise exception 'CLUB SPONSOR EVENT FIXTURE FAIL 6b: the package kept no event kind'; end if;
  -- mig 599: a package written with its one kind (an older writer) gets the list of one; a deal on the event holds one place row.
  if (select places from club_sponsorship_packages where id = pkg) <> '["event"]'::jsonb then raise exception 'CLUB SPONSOR EVENT FIXTURE FAIL 6c: the package''s places are not [event]'; end if;
  insert into club_sponsor_deals (org_id, sponsor_id, package_id, package_name, logo_on_site, place_kind, target_id, target_name, amount, offered_on, offered_by_name)
    values (a, s_ev, pkg, 'pkg', true, 'event', ev, 'Year-end banquet', 100, current_date, 'Fixture') returning id into deal;
  if (select count(*) from club_sponsor_deal_places where deal_id = deal and position = 0 and place_kind = 'event' and target_id = ev) <> 1 then
    raise exception 'CLUB SPONSOR EVENT FIXTURE FAIL 6d: the deal holds no event place row';
  end if;
  v_ok := v_ok + 1;

  -- ── 7 · deleting the event deletes its places and nothing else ──
  v_total := v_total + 1;
  select count(*) into c from club_sponsor_places where org_id = a;
  delete from club_events where id = ev;
  if exists (select 1 from club_sponsor_places where target_id = ev) then raise exception 'CLUB SPONSOR EVENT FIXTURE FAIL 7a: places outlived their event'; end if;
  if (select count(*) from club_sponsor_places where org_id = a) <> c - 2 then raise exception 'CLUB SPONSOR EVENT FIXTURE FAIL 7b: deleting an event removed other places'; end if;
  -- mig 599 (P4): the deal's own place row outlives the event, so the deal page can name the gone place.
  if not exists (select 1 from club_sponsor_deal_places where deal_id = deal and target_id = ev and target_name = 'Year-end banquet') then
    raise exception 'CLUB SPONSOR EVENT FIXTURE FAIL 7c: the deal lost its gone place';
  end if;
  v_ok := v_ok + 1;

  -- ── 8 · grants unchanged ──
  v_total := v_total + 1;
  if has_function_privilege('anon', 'public.club_sponsor_count(uuid,text,uuid,text,uuid,boolean)', 'execute')
     or has_function_privilege('authenticated', 'public.club_sponsor_count(uuid,text,uuid,text,uuid,boolean)', 'execute')
     or not has_function_privilege('service_role', 'public.club_sponsor_count(uuid,text,uuid,text,uuid,boolean)', 'execute') then
    raise exception 'CLUB SPONSOR EVENT FIXTURE FAIL 8: the function''s grants changed';
  end if;
  v_ok := v_ok + 1;

  raise exception 'CLUB SPONSOR EVENT FIXTURE OK: %/%', v_ok, v_total;
end
$fixture$;
