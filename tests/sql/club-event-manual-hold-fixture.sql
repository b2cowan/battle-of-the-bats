-- club-event-manual-hold-fixture.sql — "Release spots by hand" (mig 644): the database rules, proved on dev.
--
-- DEV ONLY. Run:  node scripts/db-query.mjs --dev -f tests/sql/club-event-manual-hold-fixture.sql
-- ONE DO block that ENDS BY RAISING: 'CLUB EVENT MANUAL HOLD FIXTURE OK: n/n' on success, '… FAIL …' at the first broken rule.
-- Either way the raise rolls back every row it wrote.
--
--   1. an ordinary event's hold ends on its day (never the far end of time);
--   2. a hand-released event's hold is held until the far end of time, and its people still count;
--   3. a hold on such an event that is forced into the past is put back, and the release run leaves it held;
--   4. turning "release by hand" ON pins a hold already open; turning it OFF gives it the club's days again (not the far end);
--   5. Mark received on a hand-released hold pays it;
--   6. (/review 2026-12-14) turning it off after Sign up by gives a pinned hold at least a day, never a date already past;
--   7. an ordinary event's record carrying the far end of time is given the club's days (an undone Mark received after a flip-off);
--   8. turning it on does not revive a hold that had already run out;
--   9. the clean-up (90 days after the event) ends a hold nobody settled and forgets its contact, leaving no 'held' record behind.
do $fixture$
declare
  v_org uuid; v_ev uuid; v_man uuid; v_s1 uuid; v_s2 uuid; v_s3 uuid; v_s4 uuid; v_m public.club_event_payments%rowtype; v_n int; v_ok int := 0; v_total int := 0;
  v_today date := (now() at time zone 'America/Toronto')::date;
  v_far timestamptz := timestamptz '2999-12-31 00:00:00+00';
  v_paid jsonb := '{"taxRateBp": 1300, "taxName": "HST"}';
  v_people jsonb := '[{"firstName":"Ada","lastName":"O","child":false}]';
  v_contact jsonb := '{"name":"Pat Fixture","email":"pat.fixture@example.com"}';
begin
  select e.org_id into v_org from club_events e group by e.org_id order by count(*) desc limit 1;
  if v_org is null then raise exception 'CLUB EVENT MANUAL HOLD FIXTURE FAIL: no club with events on dev'; end if;

  insert into club_refund_policies (org_id, policy) values (v_org, 'Full refund up to 14 days before.')
  on conflict (org_id) do update set policy = excluded.policy;
  insert into club_sponsorship_settings (org_id, gst_hst_registered, gst_hst_number, gst_hst_registered_from)
  values (v_org, true, '812345678RT0001', v_today - 1)
  on conflict (org_id) do update set gst_hst_registered = true, gst_hst_number = '812345678RT0001', gst_hst_registered_from = v_today - 1;

  insert into club_events (org_id, name, kind, starts_on, ends_on, all_day, start_time, location, shown_to, signups_on, signup_spots,
                           price_kind, price_cents, tax_class, hold_days, how_to_pay)
  values (v_org, 'Fixture dinner', 'banquet', v_today + 30, v_today + 30, false, '18:00', 'Fixture hall', 'everyone', true, 5,
          'one', 4000, 'taxable', 7, 'E-transfer to the treasurer.')
  returning id into v_ev;
  insert into club_events (org_id, name, kind, starts_on, ends_on, all_day, start_time, location, shown_to, signups_on, signup_spots,
                           price_kind, price_cents, tax_class, hold_days, hold_manual, how_to_pay)
  values (v_org, 'Fixture manual dinner', 'banquet', v_today + 30, v_today + 30, false, '18:00', 'Fixture hall', 'everyone', true, 5,
          'one', 4000, 'taxable', 7, true, 'E-transfer to the treasurer.')
  returning id into v_man;

  -- 1
  v_total := v_total + 1;
  v_s1 := club_event_signup_place(v_org, v_ev, 'MANU0001', v_contact, v_people, '[]'::jsonb, v_paid);
  select * into v_m from club_event_payments where signup_id = v_s1;
  if v_m.held_until >= v_far or v_m.held_until <= now() then raise exception 'CLUB EVENT MANUAL HOLD FIXTURE FAIL 1: an ordinary hold held until %', v_m.held_until; end if;
  v_ok := v_ok + 1;

  -- 2
  v_total := v_total + 1;
  v_s2 := club_event_signup_place(v_org, v_man, 'MANU0002', v_contact, v_people, '[]'::jsonb, v_paid);
  select * into v_m from club_event_payments where signup_id = v_s2;
  if v_m.state <> 'held' or v_m.held_until <> v_far then raise exception 'CLUB EVENT MANUAL HOLD FIXTURE FAIL 2a: held until %', v_m.held_until; end if;
  if club_event_people_coming(v_man) <> 1 then raise exception 'CLUB EVENT MANUAL HOLD FIXTURE FAIL 2b: a hand-released hold is not counted'; end if;
  v_ok := v_ok + 1;

  -- 3
  v_total := v_total + 1;
  update club_event_payments set held_until = now() - interval '1 second' where id = v_m.id;
  if (select held_until from club_event_payments where id = v_m.id) <> v_far then raise exception 'CLUB EVENT MANUAL HOLD FIXTURE FAIL 3a: a past date stuck'; end if;
  select count(*) into v_n from club_event_holds_release() r where r.payment_id = v_m.id;
  if v_n <> 0 or (select state from club_event_payments where id = v_m.id) <> 'held' or (select state from club_event_signups where id = v_s2) <> 'coming' then
    raise exception 'CLUB EVENT MANUAL HOLD FIXTURE FAIL 3b: the release run let a hand-released hold go (%)', v_n;
  end if;
  v_ok := v_ok + 1;

  -- 4
  v_total := v_total + 1;
  update club_events set hold_manual = true where id = v_ev;
  if (select held_until from club_event_payments where signup_id = v_s1) <> v_far then raise exception 'CLUB EVENT MANUAL HOLD FIXTURE FAIL 4a: turning it on did not pin an open hold'; end if;
  update club_events set hold_manual = false where id = v_ev;
  select * into v_m from club_event_payments where signup_id = v_s1;
  if v_m.held_until >= v_far or v_m.held_until <= now() or v_m.held_until > now() + interval '9 days' then
    raise exception 'CLUB EVENT MANUAL HOLD FIXTURE FAIL 4b: turning it off left held until %', v_m.held_until;
  end if;
  v_ok := v_ok + 1;

  -- 5
  v_total := v_total + 1;
  select * into v_m from club_event_payments where signup_id = v_s2;
  perform club_event_payment_received(v_org, v_m.id, v_today, 'etransfer', 'abc', null, 'Fixture Treasurer');
  if (select state from club_event_payments where id = v_m.id) <> 'paid' then raise exception 'CLUB EVENT MANUAL HOLD FIXTURE FAIL 5: Mark received did not pay it'; end if;
  v_ok := v_ok + 1;

  -- 6 / 7 / 8
  v_total := v_total + 3;
  v_s4 := club_event_signup_place(v_org, v_ev, 'MANU0004', v_contact, v_people, '[]'::jsonb, v_paid);
  update club_events set hold_manual = true where id = v_ev;
  update club_events set signup_closes_on = v_today - 1 where id = v_ev;
  update club_events set hold_manual = false where id = v_ev;
  select * into v_m from club_event_payments where signup_id = v_s4;
  if v_m.held_until <= now() + interval '23 hours' or v_m.held_until >= v_far then raise exception 'CLUB EVENT MANUAL HOLD FIXTURE FAIL 6: turned off after close, held until %', v_m.held_until; end if;
  v_ok := v_ok + 1;
  update club_event_payments set held_until = v_far where id = v_m.id;
  if (select held_until from club_event_payments where id = v_m.id) >= v_far then raise exception 'CLUB EVENT MANUAL HOLD FIXTURE FAIL 7: an ordinary record kept the far end of time'; end if;
  v_ok := v_ok + 1;
  update club_event_payments set held_until = now() - interval '1 second' where id = v_m.id;
  update club_events set hold_manual = true where id = v_ev;
  if (select held_until from club_event_payments where id = v_m.id) >= now() then raise exception 'CLUB EVENT MANUAL HOLD FIXTURE FAIL 8: turning it on revived a hold that had run out'; end if;
  v_ok := v_ok + 1;

  -- 9
  v_total := v_total + 1;
  v_s3 := club_event_signup_place(v_org, v_man, 'MANU0003', v_contact, v_people, '[]'::jsonb, v_paid);
  perform set_config('flhq.club_event_move', 'on', true);   -- the move door's own switch: the fixture ages the event
  update club_events set starts_on = v_today - 100, ends_on = v_today - 100 where id = v_man;
  perform set_config('flhq.club_event_move', 'off', true);
  perform club_event_signup_sweep();
  select * into v_m from club_event_payments where event_id = v_man and signup_id is null and state <> 'paid';
  if exists (select 1 from club_event_payments where event_id = v_man and state = 'held') then raise exception 'CLUB EVENT MANUAL HOLD FIXTURE FAIL 9a: a held record survived the clean-up'; end if;
  if v_m.id is null or v_m.state <> 'ended' or v_m.contact_email is not null then raise exception 'CLUB EVENT MANUAL HOLD FIXTURE FAIL 9b: state %, contact %', v_m.state, v_m.contact_email; end if;
  v_ok := v_ok + 1;

  raise exception 'CLUB EVENT MANUAL HOLD FIXTURE OK: %/%', v_ok, v_total;
end $fixture$;
