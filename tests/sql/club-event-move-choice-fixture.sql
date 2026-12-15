-- club-event-move-choice-fixture.sql — Board Ready Stage 5 Part 5 Session 3 part 5 (mig 648): a move is the club's choice.
-- (Build prompt docs/projects/active/BOARD_READY_STAGE5_P5_BUILD_PROMPT.md "Session 3 part 5"; owner ruling 2026-12-14;
-- /legal docs/agents/legal/BOARD_READY_MOVE_IS_THE_CLUBS_CHOICE_REVIEW.md M2 to M4.)
--
-- DEV ONLY. Run:  node scripts/db-query.mjs --dev -f tests/sql/club-event-move-choice-fixture.sql
-- ONE DO block that ENDS BY RAISING 'MOVE CHOICE FIXTURE OK: n/n' (or '… FAIL …' at the first broken rule); the raise rolls back
-- every row it wrote.
--   L. the old promise: an empty stored line or one reading "cancels or moves" promises a refund on a move; today's line does not.
--   F. families: an UNTICKED move tells everyone paid (moved_at) but promises only the old-line family (move_promised_at); the
--      new-line family's request after the move is the moved kind and the club may say no; the old-line family's no is refused
--      (ES046). The result carries refundAll and a promised flag per sign-up. A held (unpaid) sign-up is neither told nor promised.
--   T. a TICKED move promises everyone told, new line included (ES046 on a no). The old call (no tick argument) is unticked.
--   M. /legal M4: ticked, then a later unticked move: still promised. Undo Mark received (moved_at clears), receive again: the
--      promise stands, the request is the moved kind and the no is refused.
--   H. a by-hand hold on the old line at an unticked move is promised (not told), and keeps it when it pays after.
--   K. teams: a bill on today's line and an unticked move → not promised, the club's no goes through; ticked → ES074; a bill on
--      the old line, unticked → ES074. The move result's promised flag per team matches.
do $fixture$
declare
  v_org uuid := '54726fc1-a7a1-4b4d-8b28-8155e21f6c33';
  v_team uuid := '7e36423f-5cc2-4f2a-8088-17e14ad42b02';
  v_today date := (now() at time zone 'America/Toronto')::date;
  v_new text := 'If Fixture Club cancels this event, it refunds what you paid. If Fixture Club moves it, Fixture Club decides under the refund policy above.';
  v_old text := 'If Fixture Club cancels or moves this event, it refunds what you paid.';
  v_two jsonb := '[{"firstName":"Priya","lastName":"S","child":false},{"firstName":"Maya","lastName":"S","child":true}]';
  v_paid_new jsonb; v_paid_old jsonb := '{"taxRateBp": 1300, "taxName": "HST"}';
  v_ev uuid; v_venue uuid; v_venue2 uuid; v_sn uuid; v_so uuid; v_sh uuid; v_q uuid; v_p uuid; v_res jsonb; v_code text;
  v_m public.club_event_payments%rowtype; v_s public.club_event_signups%rowtype; v_tq public.club_event_team_requests%rowtype;
  v_base jsonb; v_less jsonb; v_bill jsonb; v_ok int := 0; v_total int := 0; v_case text; v_tick boolean;
begin
  v_paid_new := jsonb_build_object('taxRateBp', 1300, 'taxName', 'HST', 'fixedLine', v_new);
  insert into club_refund_policies (org_id, policy) values (v_org, 'Full refund up to 14 days before.')
  on conflict (org_id) do update set policy = excluded.policy;
  insert into club_sponsorship_settings (org_id, gst_hst_registered, gst_hst_number, gst_hst_registered_from)
  values (v_org, true, '812345678RT0001', v_today - 1)
  on conflict (org_id) do update set gst_hst_registered = true, gst_hst_number = '812345678RT0001', gst_hst_registered_from = v_today - 1;
  insert into org_venues (org_id, name) values (v_org, 'Move choice fixture hall') returning id into v_venue;
  insert into org_venues (org_id, name) values (v_org, 'Move choice fixture gym') returning id into v_venue2;

  -- ══ L · the old promise ══
  v_total := v_total + 1;
  if not club_event_line_promises_move(null) or not club_event_line_promises_move('  ') or not club_event_line_promises_move(v_old)
     or club_event_line_promises_move(v_new) then
    raise exception 'MOVE CHOICE FIXTURE FAIL L: the old-line test';
  end if; v_ok := v_ok + 1;

  -- ══ F · an unticked move, families ══
  insert into club_events (org_id, name, kind, starts_on, ends_on, all_day, start_time, location, shown_to, signups_on, signup_spots,
                           price_kind, price_adult_cents, price_child_cents, tax_class, hold_days, how_to_pay)
  values (v_org, 'Move choice fixture F', 'banquet', v_today + 30, v_today + 30, false, '18:00', 'Fixture hall', 'everyone', true, 80,
          'adult_child', 4000, 1500, 'taxable', 7, 'E-transfer to the treasurer.') returning id into v_ev;
  v_sn := club_event_signup_place(v_org, v_ev, 'MVCH0001', '{"name":"New Fixture","email":"new.fixture@example.com"}', v_two, '[]'::jsonb, v_paid_new);
  perform club_event_payment_received(v_org, (select id from club_event_payments where signup_id = v_sn), v_today, 'etransfer', null, null, 'Fixture Treasurer');
  v_so := club_event_signup_place(v_org, v_ev, 'MVCH0002', '{"name":"Old Fixture","email":"old.fixture@example.com"}', v_two, '[]'::jsonb, v_paid_old);
  perform club_event_payment_received(v_org, (select id from club_event_payments where signup_id = v_so), v_today, 'etransfer', null, null, 'Fixture Treasurer');
  v_sh := club_event_signup_place(v_org, v_ev, 'MVCH0003', '{"name":"Held Fixture","email":"held.fixture@example.com"}', v_two, '[]'::jsonb, v_paid_new);
  v_total := v_total + 1;
  if (select refund_fixed_line from club_event_payments where signup_id = v_sn) is distinct from v_new
     or (select refund_fixed_line from club_event_payments where signup_id = v_so) is not null then
    raise exception 'MOVE CHOICE FIXTURE FAIL F0: the stored lines';
  end if; v_ok := v_ok + 1;

  v_res := club_event_move(v_org, v_ev, v_today + 40, null, false, '18:00'::time, null::time, v_venue, null, 'Fixture Owner', false);
  v_total := v_total + 1;
  if (v_res->>'refundAll')::boolean is distinct from false
     or (select (x->>'promised')::boolean from jsonb_array_elements(v_res->'signups') x where (x->>'signupId')::uuid = v_sn) is distinct from false
     or (select (x->>'promised')::boolean from jsonb_array_elements(v_res->'signups') x where (x->>'signupId')::uuid = v_so) is distinct from true then
    raise exception 'MOVE CHOICE FIXTURE FAIL F1: the move result %', v_res;
  end if; v_ok := v_ok + 1;
  v_total := v_total + 1;
  if (select moved_at is null or move_promised_at is not null from club_event_payments where signup_id = v_sn)
     or (select moved_at is null or move_promised_at is null from club_event_payments where signup_id = v_so)
     or (select moved_at is not null or move_promised_at is not null from club_event_payments where signup_id = v_sh) then
    raise exception 'MOVE CHOICE FIXTURE FAIL F2: who was told and who was promised';
  end if; v_ok := v_ok + 1;

  -- The new-line family asks for Maya: the moved kind, no fee share fixed, and the club may say no.
  select id into v_p from club_event_signup_people where signup_id = v_sn and first_name = 'Maya';
  v_q := club_event_withdraw_ask(v_org, v_sn, 0, array[v_p]);
  v_total := v_total + 1;
  if (select kind from club_event_withdraw_requests where id = v_q) <> 'moved' then
    raise exception 'MOVE CHOICE FIXTURE FAIL F3: the request after an unticked move is %', (select kind from club_event_withdraw_requests where id = v_q);
  end if; v_ok := v_ok + 1;
  perform club_event_withdraw_answer(v_org, v_q, false, false, null, 'Fixture Owner', null);
  v_total := v_total + 1;
  if (select state from club_event_withdraw_requests where id = v_q) <> 'declined' then
    raise exception 'MOVE CHOICE FIXTURE FAIL F4: the no after an unticked move did not go through';
  end if; v_ok := v_ok + 1;

  -- The old-line family asks for Maya: the club can't say no.
  select id into v_p from club_event_signup_people where signup_id = v_so and first_name = 'Maya';
  v_q := club_event_withdraw_ask(v_org, v_so, 0, array[v_p]);
  v_total := v_total + 1;
  v_code := null;
  begin
    perform club_event_withdraw_answer(v_org, v_q, false, false, null, 'Fixture Owner', null);
  exception when others then v_code := sqlstate;
  end;
  if v_code is distinct from 'ES046' then raise exception 'MOVE CHOICE FIXTURE FAIL F5: the old-line no gave %', v_code; end if;
  v_ok := v_ok + 1;

  -- ══ T · a ticked move promises everyone told (a second event, so no earlier no stands in the way) ══
  insert into club_events (org_id, name, kind, starts_on, ends_on, all_day, start_time, org_venue_id, location, shown_to, signups_on, signup_spots,
                           price_kind, price_adult_cents, price_child_cents, tax_class, hold_days, how_to_pay)
  values (v_org, 'Move choice fixture T', 'banquet', v_today + 30, v_today + 30, false, '18:00', v_venue, 'Move choice fixture hall', 'everyone', true, 80,
          'adult_child', 4000, 1500, 'taxable', 7, 'E-transfer to the treasurer.') returning id into v_ev;
  v_sn := club_event_signup_place(v_org, v_ev, 'MVCH0011', '{"name":"New Fixture","email":"new.fixture@example.com"}', v_two, '[]'::jsonb, v_paid_new);
  perform club_event_payment_received(v_org, (select id from club_event_payments where signup_id = v_sn), v_today, 'etransfer', null, null, 'Fixture Treasurer');
  -- the old call (ten arguments) still works and is unticked: a start-time-only move
  v_res := club_event_move(v_org, v_ev, v_today + 30, null, false, '19:00'::time, null::time, v_venue, null, 'Fixture Owner');
  v_total := v_total + 1;
  if (v_res->>'refundAll')::boolean is distinct from false
     or (select move_promised_at is not null or moved_at is null from club_event_payments where signup_id = v_sn) then
    raise exception 'MOVE CHOICE FIXTURE FAIL T1: the old call %', v_res;
  end if; v_ok := v_ok + 1;
  -- a venue-only move, ticked
  v_res := club_event_move(v_org, v_ev, v_today + 30, null, false, '19:00'::time, null::time, v_venue2, null, 'Fixture Owner', true);
  v_total := v_total + 1;
  if (v_res->>'refundAll')::boolean is distinct from true
     or (select (x->>'promised')::boolean from jsonb_array_elements(v_res->'signups') x where (x->>'signupId')::uuid = v_sn) is distinct from true
     or (select move_promised_at is null from club_event_payments where signup_id = v_sn)
     or (select count(*) from club_event_moves where event_id = v_ev and refund_all) <> 1 then
    raise exception 'MOVE CHOICE FIXTURE FAIL T2: the ticked move %', v_res;
  end if; v_ok := v_ok + 1;
  select id into v_p from club_event_signup_people where signup_id = v_sn and first_name = 'Maya';
  v_q := club_event_withdraw_ask(v_org, v_sn, 0, array[v_p]);
  v_total := v_total + 1;
  v_code := null;
  begin
    perform club_event_withdraw_answer(v_org, v_q, false, false, null, 'Fixture Owner', null);
  exception when others then v_code := sqlstate;
  end;
  if v_code is distinct from 'ES046' then raise exception 'MOVE CHOICE FIXTURE FAIL T3: the no after a ticked move gave %', v_code; end if;
  v_ok := v_ok + 1;

  -- ══ M · /legal M4: the promise survives a later unticked move and an undo of Mark received ══
  insert into club_events (org_id, name, kind, starts_on, ends_on, all_day, start_time, location, shown_to, signups_on, signup_spots,
                           price_kind, price_adult_cents, price_child_cents, tax_class, hold_days, how_to_pay)
  values (v_org, 'Move choice fixture M', 'banquet', v_today + 30, v_today + 30, false, '18:00', 'Fixture hall', 'everyone', true, 80,
          'adult_child', 4000, 1500, 'taxable', 7, 'E-transfer to the treasurer.') returning id into v_ev;
  v_sn := club_event_signup_place(v_org, v_ev, 'MVCH0021', '{"name":"New Fixture","email":"new.fixture@example.com"}', v_two, '[]'::jsonb, v_paid_new);
  select * into v_m from club_event_payments where signup_id = v_sn;
  perform club_event_payment_received(v_org, v_m.id, v_today, 'etransfer', null, null, 'Fixture Treasurer');
  perform club_event_move(v_org, v_ev, v_today + 35, null, false, '18:00'::time, null::time, v_venue, null, 'Fixture Owner', true);
  perform club_event_move(v_org, v_ev, v_today + 36, null, false, '18:00'::time, null::time, v_venue, null, 'Fixture Owner', false);
  v_total := v_total + 1;
  if (select move_promised_at is null from club_event_payments where id = v_m.id) then
    raise exception 'MOVE CHOICE FIXTURE FAIL M1: a later unticked move took the promise away';
  end if; v_ok := v_ok + 1;
  perform club_event_payment_undo(v_org, v_m.id, null, 'Fixture Treasurer');
  v_total := v_total + 1;
  if (select state <> 'held' or moved_at is not null or move_promised_at is null from club_event_payments where id = v_m.id) then
    raise exception 'MOVE CHOICE FIXTURE FAIL M2: the undo % moved_at % promised %', (select state from club_event_payments where id = v_m.id),
      (select moved_at from club_event_payments where id = v_m.id), (select move_promised_at from club_event_payments where id = v_m.id);
  end if; v_ok := v_ok + 1;
  perform club_event_payment_received(v_org, v_m.id, v_today, 'etransfer', null, null, 'Fixture Treasurer');
  select id into v_p from club_event_signup_people where signup_id = v_sn and first_name = 'Maya';
  v_q := club_event_withdraw_ask(v_org, v_sn, 0, array[v_p]);
  v_total := v_total + 1;
  v_code := null;
  begin
    perform club_event_withdraw_answer(v_org, v_q, false, false, null, 'Fixture Owner', null);
  exception when others then v_code := sqlstate;
  end;
  if (select kind from club_event_withdraw_requests where id = v_q) <> 'moved' or v_code is distinct from 'ES046' then
    raise exception 'MOVE CHOICE FIXTURE FAIL M3: after undo and redo the request is % and the no gave %',
      (select kind from club_event_withdraw_requests where id = v_q), v_code;
  end if; v_ok := v_ok + 1;

  -- ══ H · a by-hand hold on the old line keeps its promise when it pays after an unticked move (/review SHOULD 2) ══
  insert into club_events (org_id, name, kind, starts_on, ends_on, all_day, start_time, location, shown_to, signups_on, signup_spots,
                           price_kind, price_adult_cents, price_child_cents, tax_class, hold_days, how_to_pay)
  values (v_org, 'Move choice fixture H', 'banquet', v_today + 30, v_today + 30, false, '18:00', 'Fixture hall', 'everyone', true, 80,
          'adult_child', 4000, 1500, 'taxable', 7, 'E-transfer to the treasurer.') returning id into v_ev;
  v_so := club_event_signup_place(v_org, v_ev, 'MVCH0031', '{"name":"Old Fixture","email":"old.fixture@example.com"}', v_two, '[]'::jsonb, v_paid_old);
  perform club_event_move(v_org, v_ev, v_today + 40, null, false, '18:00'::time, null::time, v_venue, null, 'Fixture Owner', false);
  v_total := v_total + 1;
  if (select moved_at is not null or move_promised_at is null from club_event_payments where signup_id = v_so) then
    raise exception 'MOVE CHOICE FIXTURE FAIL H1: the old-line hold at the move';
  end if; v_ok := v_ok + 1;
  perform club_event_payment_received(v_org, (select id from club_event_payments where signup_id = v_so), v_today, 'etransfer', null, null, 'Fixture Treasurer');
  select id into v_p from club_event_signup_people where signup_id = v_so and first_name = 'Maya';
  v_q := club_event_withdraw_ask(v_org, v_so, 0, array[v_p]);
  v_total := v_total + 1;
  v_code := null;
  begin
    perform club_event_withdraw_answer(v_org, v_q, false, false, null, 'Fixture Owner', null);
  exception when others then v_code := sqlstate;
  end;
  if v_code is distinct from 'ES046' then raise exception 'MOVE CHOICE FIXTURE FAIL H2: the old-line hold, paid after the move, no gave %', v_code; end if;
  v_ok := v_ok + 1;

  -- ══ K · teams ══
  select jsonb_agg(x order by o) into v_base from (
    select 1 o, jsonb_build_object('key', 'a:ad' || lpad(i::text, 6, '0'), 'first', 'Adult' || i, 'last', 'Fixture', 'child', false, 'source', 'added') x from generate_series(1, 4) i
    union all
    select 2, jsonb_build_object('key', 'a:ch' || lpad(i::text, 6, '0'), 'first', 'Child' || i, 'last', 'F', 'child', true, 'source', 'added') from generate_series(1, 4) i) z;
  select jsonb_agg(e) into v_less from jsonb_array_elements(v_base) e where e->>'key' not in ('a:ch000003', 'a:ch000004');
  foreach v_case in array array['new_unticked', 'new_ticked', 'old_unticked'] loop
    v_tick := v_case = 'new_ticked';
    v_bill := '{"taxRateBp": 1300, "taxName": "HST", "expectSent": false}'::jsonb
              || case when v_case like 'new%' then jsonb_build_object('fixedLine', v_new) else '{}'::jsonb end;
    insert into club_events (org_id, name, kind, starts_on, ends_on, all_day, start_time, location, shown_to, signups_on, who_signs_up,
                             price_kind, price_adult_cents, price_child_cents, tax_class, how_to_pay)
    values (v_org, 'Move choice fixture K ' || v_case, 'banquet', v_today + 30, v_today + 30, false, '18:00', 'Fixture hall', 'everyone', true, 'team',
            'adult_child', 4000, 1500, 'taxable', 'E-transfer to the treasurer.') returning id into v_ev;
    insert into club_event_listings (event_id, org_id, scope, rep_team_id) values (v_ev, v_org, 'rep', null);
    perform club_event_team_list_set(v_org, v_ev, v_team, 'Fixture team', 'send', v_base, '{}'::jsonb, null, 'Jordan Lee', true, v_bill);
    select * into v_m from club_event_payments where event_id = v_ev;
    select * into v_s from club_event_signups where id = v_m.signup_id;
    v_res := club_event_move(v_org, v_ev, v_today + 40, null, false, '18:00'::time, null::time, v_venue, null, 'Riverdale treasurer', v_tick);
    select * into v_s from club_event_signups where id = v_s.id;
    v_total := v_total + 1;
    if (v_res->'teams'->0->>'promised')::boolean is distinct from (v_case <> 'new_unticked')
       or club_event_team_move_promised(v_s) is distinct from (v_case <> 'new_unticked') then
      raise exception 'MOVE CHOICE FIXTURE FAIL K1 %: promised % / %', v_case, v_res->'teams', club_event_team_move_promised(v_s);
    end if; v_ok := v_ok + 1;
    update club_events set signup_closes_on = v_today - 1 where id = v_ev;
    perform club_event_team_list_set(v_org, v_ev, v_team, 'Fixture team', 'send', v_less, '{}'::jsonb, null, 'Jordan Lee', true, '{"expectSent": true}'::jsonb);
    select * into v_tq from club_event_team_requests where payment_id = v_m.id and state = 'open';
    v_total := v_total + 1;
    if v_tq.id is null then raise exception 'MOVE CHOICE FIXTURE FAIL K2 %: no request', v_case; end if;
    v_code := null;
    begin
      perform club_event_team_request_answer(v_org, v_tq.id, false, null, 'Riverdale treasurer', 3000);
    exception when others then v_code := sqlstate;
    end;
    if v_case = 'new_unticked' then
      if v_code is not null or (select state from club_event_team_requests where id = v_tq.id) = 'open' then
        raise exception 'MOVE CHOICE FIXTURE FAIL K3 %: the no gave % (state %)', v_case, v_code, (select state from club_event_team_requests where id = v_tq.id);
      end if;
    elsif v_code is distinct from 'ES074' then
      raise exception 'MOVE CHOICE FIXTURE FAIL K3 %: the no gave %', v_case, v_code;
    end if;
    v_ok := v_ok + 1;
  end loop;

  raise exception 'MOVE CHOICE FIXTURE %: %/%', case when v_ok = v_total then 'OK' else 'FAIL' end, v_ok, v_total;
end $fixture$;
