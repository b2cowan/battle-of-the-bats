-- club-event-team-move-cancel-fixture.sql — Board Ready Stage 5 Part 5 Session 3 part 4 (mig 641): a team hears a move and a cancel.
-- (Build prompt docs/projects/active/BOARD_READY_STAGE5_P5_BUILD_PROMPT.md "Session 3 part 4"; asks 82A to 86A, carried items C1 to C11.)
--
-- DEV ONLY. Run:  node scripts/db-query.mjs --dev -f tests/sql/club-event-team-move-cancel-fixture.sql
-- ONE DO block that ENDS BY RAISING 'TEAM MOVE CANCEL FIXTURE OK: n/n' (or '… FAIL …' at the first broken rule); the raise rolls back
-- every row it wrote. Figures are the drawing's: 14 adults × $40.00 + 12 children × $15.00 = $740.00 incl $85.13 HST; T(x) = 13/113 of x.
--   A. a MOVE: the result names the team; the event keeps where it moved from; the team's list reads "after the move"; sign-ups
--      closed, a take-off is accepted and an add is refused (ES061); the club's no is refused (ES074), its yes works; a list sent
--      after the move reads null.
--   B. a CANCEL, taxable, unpaid: bill ended by the club; ONE credit note team_cancel $740.00 incl $85.13; list ended; the open request
--      closed; no refund. F. Put it back, a head coach sends again: the same bill returns to held as version 2 ('again'); a second
--      cancel is credit note -C2.
--   C. a CANCEL with $740.00 sent and not confirmed: note for the whole owed; Confirm received on the ended bill still works and puts
--      $740.00 on Refund by hand (team_take_off, by_hand), the bill stays ended. C2: $740.00 confirmed, then 2 adults added and sent
--      ($80.00 waiting): refund $740.00 at the cancel, $80.00 more at the confirm. C3: Take it back on the ended bill.
--   D. a CANCEL, received in full: refund by hand = $740.00 (tax $85.13), the bill stays ended through a settle. D2: after a $30.00
--      give-back, the cancel refunds $710.00 only (the $30.00 already given back is not paid twice).
--   E. a CANCEL, exempt: no credit note; version 2 at $0.00 change 'cancel'. Put it back and send again: version 3 'again'.
--   G. REMINDER: an open request on a list moved after it was sent is due 7 days on and stamped once.
do $fixture$
declare
  v_org uuid := '54726fc1-a7a1-4b4d-8b28-8155e21f6c33';
  v_team uuid := '7e36423f-5cc2-4f2a-8088-17e14ad42b02';
  v_today date := (now() at time zone 'America/Toronto')::date;
  v_ev uuid; v_s public.club_event_signups%rowtype; v_m public.club_event_payments%rowtype; v_q public.club_event_team_requests%rowtype;
  v_n public.club_event_credit_notes%rowtype; v_r public.club_event_refunds%rowtype; v record; v_res jsonb; v_x int; v_y int;
  v_base jsonb; v_more jsonb; v_less jsonb; v_one jsonb; v_bill jsonb := '{"taxRateBp": 1300, "taxName": "HST", "expectSent": false}';
  v_ok int := 0; v_total int := 0; v_venue uuid; v_move timestamptz; v_kid uuid; v_ref uuid; v_t jsonb;
begin
  insert into club_refund_policies (org_id, policy) values (v_org, 'Full refund up to 14 days before.')
  on conflict (org_id) do update set policy = excluded.policy;
  insert into club_sponsorship_settings (org_id, gst_hst_registered, gst_hst_number, gst_hst_registered_from)
  values (v_org, true, '812345678RT0001', v_today - 1)
  on conflict (org_id) do update set gst_hst_registered = true, gst_hst_number = '812345678RT0001', gst_hst_registered_from = v_today - 1;
  insert into org_venues (org_id, name) values (v_org, 'Move fixture hall') returning id into v_venue;
  -- 14 adults and 12 children by name; "more" adds 2 adults; "less" drops the last 2 children; "one" drops the last child.
  select jsonb_agg(x order by o) into v_base from (
    select 1 o, jsonb_build_object('key', 'a:ad' || lpad(i::text, 6, '0'), 'first', 'Adult' || i, 'last', 'Fixture', 'child', false, 'source', 'added') x from generate_series(1, 14) i
    union all
    select 2, jsonb_build_object('key', 'a:ch' || lpad(i::text, 6, '0'), 'first', 'Child' || i, 'last', 'F', 'child', true, 'source', 'added') from generate_series(1, 12) i) z;
  v_more := v_base || '[{"key":"a:new001","first":"Grace","last":"Lee","child":false,"source":"added"},{"key":"a:new002","first":"Tom","last":"Park","child":false,"source":"added"}]'::jsonb;
  select jsonb_agg(e) into v_less from jsonb_array_elements(v_base) e where e->>'key' not in ('a:ch000011', 'a:ch000012');
  select jsonb_agg(e) into v_one from jsonb_array_elements(v_base) e where e->>'key' not in ('a:ch000012');

  -- ══ A · a move ══
  insert into club_events (org_id, name, kind, starts_on, ends_on, all_day, start_time, location, shown_to, signups_on, who_signs_up,
                           price_kind, price_adult_cents, price_child_cents, tax_class, how_to_pay)
  values (v_org, 'Team move cancel fixture A', 'banquet', v_today + 30, v_today + 30, false, '18:00', 'Fixture hall', 'everyone', true, 'team',
          'adult_child', 4000, 1500, 'taxable', 'E-transfer to the treasurer.') returning id into v_ev;
  insert into club_event_listings (event_id, org_id, scope, rep_team_id) values (v_ev, v_org, 'rep', null);
  perform club_event_team_list_set(v_org, v_ev, v_team, 'Fixture team', 'send', v_base, '{}'::jsonb, null, 'Jordan Lee', true, v_bill);
  select * into v_m from club_event_payments where event_id = v_ev;
  select * into v_s from club_event_signups where id = v_m.signup_id;
  v_total := v_total + 1;
  if club_event_team_after_move(v_s) is not null then raise exception 'TEAM MOVE CANCEL FIXTURE FAIL: A0 moved before any move'; end if;
  v_ok := v_ok + 1;

  v_res := club_event_move(v_org, v_ev, v_today + 40, null, false, '18:00'::time, null::time, v_venue, null, 'Riverdale treasurer');
  select * into v_m from club_event_payments where id = v_m.id;
  select moved_at into v_move from club_event_moves where event_id = v_ev;
  v_total := v_total + 1;
  if jsonb_array_length(v_res->'teams') <> 1 or (v_res->'teams'->0->>'teamId')::uuid <> v_team or (v_res->'teams'->0->>'signupId')::uuid <> v_s.id
     or (v_res->'teams'->0->>'paymentId')::uuid <> v_m.id or jsonb_array_length(v_res->'signups') <> 0
     or v_m.event_starts_on <> v_today + 40 or v_m.state <> 'held' or v_m.held_until <> timestamptz '2999-12-31 00:00:00+00' then
    raise exception 'TEAM MOVE CANCEL FIXTURE FAIL: A1 move result % bill % %', v_res, v_m.event_starts_on, v_m.state;
  end if; v_ok := v_ok + 1;
  v_total := v_total + 1;
  if not exists (select 1 from club_events e where e.id = v_ev and e.moved_from_starts_on = v_today + 30 and e.moved_on_at is not null
                    and e.moved_from_all_day = false and e.moved_from_start_time = '18:00'::time and e.starts_on = v_today + 40) then
    raise exception 'TEAM MOVE CANCEL FIXTURE FAIL: A2 moved_from not stamped';
  end if; v_ok := v_ok + 1;
  v_total := v_total + 1;
  if club_event_team_after_move(v_s) is distinct from v_move or v_move is null then
    raise exception 'TEAM MOVE CANCEL FIXTURE FAIL: A3 after_move % vs %', club_event_team_after_move(v_s), v_move;
  end if; v_ok := v_ok + 1;
  -- A list sent AFTER the move knew the new day (this transaction cannot send later than its own start, so the stamp is moved on).
  v_total := v_total + 1;
  v_s.sent_at := clock_timestamp();
  if club_event_team_after_move(v_s) is not null then raise exception 'TEAM MOVE CANCEL FIXTURE FAIL: A4 sent after the move reads %', club_event_team_after_move(v_s); end if;
  v_ok := v_ok + 1;

  -- Sign-ups closed: a take-off of the 2 children is accepted, an add is refused.
  update club_events set signup_closes_on = v_today - 1 where id = v_ev;
  v_total := v_total + 1;
  begin
    perform club_event_team_list_set(v_org, v_ev, v_team, 'Fixture team', 'send', v_more, '{}'::jsonb, null, 'Jordan Lee', true, '{"expectSent": true}'::jsonb);
    raise exception 'TEAM MOVE CANCEL FIXTURE FAIL: A5 add accepted after sign-ups closed';
  exception when sqlstate 'ES061' then v_ok := v_ok + 1; end;
  perform club_event_team_list_set(v_org, v_ev, v_team, 'Fixture team', 'send', v_less, '{}'::jsonb, null, 'Jordan Lee', true, '{"expectSent": true}'::jsonb);
  select * into v_q from club_event_team_requests where payment_id = v_m.id and state = 'open';
  v_total := v_total + 1;
  if v_q.id is null or (select count(*) from club_event_signup_people where request_id = v_q.id and coming) <> 2 then
    raise exception 'TEAM MOVE CANCEL FIXTURE FAIL: A6 take-off after close made no request (%)', v_q.id;
  end if; v_ok := v_ok + 1;
  -- The club can't say no after a move.
  v_total := v_total + 1;
  begin
    perform club_event_team_request_answer(v_org, v_q.id, false, null, 'Riverdale treasurer', 3000);
    raise exception 'TEAM MOVE CANCEL FIXTURE FAIL: A7 the club said no';
  exception when sqlstate 'ES074' then v_ok := v_ok + 1; end;
  v_res := club_event_team_request_answer(v_org, v_q.id, true, null, 'Riverdale treasurer', 3000);
  select * into v_n from club_event_credit_notes where payment_id = v_m.id order by seq desc limit 1;
  v_total := v_total + 1;
  if (select state from club_event_team_requests where id = v_q.id) <> 'yes' or v_n.amount_cents <> 3000 or v_n.team_cancel
     or club_event_people_coming(v_ev) <> 24 then
    raise exception 'TEAM MOVE CANCEL FIXTURE FAIL: A8 yes after the move %', v_res;
  end if; v_ok := v_ok + 1;

  -- ══ B · a cancel, taxable, unpaid, with an open request ══
  insert into club_events (org_id, name, kind, starts_on, ends_on, all_day, start_time, location, shown_to, signups_on, who_signs_up,
                           price_kind, price_adult_cents, price_child_cents, tax_class, how_to_pay)
  values (v_org, 'Team move cancel fixture B', 'banquet', v_today + 30, v_today + 30, false, '18:00', 'Fixture hall', 'everyone', true, 'team',
          'adult_child', 4000, 1500, 'taxable', 'E-transfer to the treasurer.') returning id into v_ev;
  insert into club_event_listings (event_id, org_id, scope, rep_team_id) values (v_ev, v_org, 'rep', null);
  perform club_event_team_list_set(v_org, v_ev, v_team, 'Fixture team', 'send', v_base, '{}'::jsonb, null, 'Jordan Lee', true, v_bill);
  select * into v_m from club_event_payments where event_id = v_ev;
  perform club_event_team_list_set(v_org, v_ev, v_team, 'Fixture team', 'send', v_one, '{}'::jsonb, null, 'Jordan Lee', true, '{"expectSent": true}'::jsonb);
  select * into v_q from club_event_team_requests where payment_id = v_m.id and state = 'open';
  v_res := club_event_paid_cancel(v_org, v_ev, null, 'Riverdale treasurer');
  select * into v_m from club_event_payments where id = v_m.id;
  select * into v_s from club_event_signups where id = v_m.signup_id;
  select * into v_n from club_event_credit_notes where payment_id = v_m.id;
  v_total := v_total + 1;
  if v_m.state <> 'ended' or v_m.ended_by <> 'club' or v_m.ended_at is null or v_s.state <> 'ended'
     or (select count(*) from club_event_credit_notes where payment_id = v_m.id) <> 1
     or not v_n.team_cancel or v_n.amount_cents <> 74000 or v_n.tax_cents <> 8513 or v_n.number <> v_m.ref || '-C1'
     or v_n.team_left_cents <> 0 or v_n.refund_id is not null
     or (select state from club_event_team_requests where id = v_q.id) <> 'closed'
     or exists (select 1 from club_event_refunds where payment_id = v_m.id)
     or (select cancelled_at from club_events where id = v_ev) is null then
    raise exception 'TEAM MOVE CANCEL FIXTURE FAIL: B1 cancel state % % note % %/% req %', v_m.state, v_s.state, v_n.team_cancel, v_n.amount_cents, v_n.tax_cents,
      (select state from club_event_team_requests where id = v_q.id);
  end if; v_ok := v_ok + 1;
  v_t := v_res->'teams'->0;
  v_total := v_total + 1;
  if jsonb_array_length(v_res->'teams') <> 1 or v_t->>'kind' <> 'unpaid' or (v_t->>'creditedCents')::int <> 74000 or (v_t->>'billedCents')::int <> 74000
     or (v_t->>'backCents')::int <> 0 or (v_t->>'requestClosed')::boolean is not true or (v_t->>'people')::int <> 26 then
    raise exception 'TEAM MOVE CANCEL FIXTURE FAIL: B2 cancel result %', v_t;
  end if; v_ok := v_ok + 1;
  -- a team list's request can't be answered after the cancel closed it
  v_total := v_total + 1;
  begin
    perform club_event_team_request_answer(v_org, v_q.id, true, null, 'Riverdale treasurer', 1500);
    raise exception 'TEAM MOVE CANCEL FIXTURE FAIL: B3 answered a closed request';
  exception when sqlstate 'ES071' then v_ok := v_ok + 1; end;
  -- a cancelled event takes no list
  v_total := v_total + 1;
  begin
    perform club_event_team_list_set(v_org, v_ev, v_team, 'Fixture team', 'send', v_base, '{}'::jsonb, null, 'Jordan Lee', true, v_bill);
    raise exception 'TEAM MOVE CANCEL FIXTURE FAIL: B4 list sent on a cancelled event';
  exception when sqlstate 'ES061' then v_ok := v_ok + 1; end;

  -- ══ F · put it back, then a head coach sends again ══
  perform club_event_put_back(v_org, v_ev);
  v_total := v_total + 1;
  if (select state from club_event_signups where id = v_s.id) <> 'ended' or (select state from club_event_payments where id = v_m.id) <> 'ended' then
    raise exception 'TEAM MOVE CANCEL FIXTURE FAIL: F1 put back changed the ended list or bill';
  end if; v_ok := v_ok + 1;
  perform club_event_team_list_set(v_org, v_ev, v_team, 'Fixture team', 'send', v_base, '{}'::jsonb, null, 'Jordan Lee', true, v_bill);
  select * into v_m from club_event_payments where event_id = v_ev;
  select * into v from club_event_team_bill_money(v_m.id);
  v_total := v_total + 1;
  if (select count(*) from club_event_payments where event_id = v_ev) <> 1 or v_m.id <> (v_res->'teams'->0->>'paymentId')::uuid
     or v_m.state <> 'held' or v_m.team_version <> 2 or v_m.total_cents <> 74000 or v_m.tax_cents <> 8513 or v_m.ended_at is not null or v_m.ended_by is not null
     or not exists (select 1 from club_event_team_bill_versions where payment_id = v_m.id and version = 2 and change = 'again' and total_cents = 74000 and tax_cents = 8513)
     or (select state from club_event_signups where id = v_s.id) <> 'coming'
     or v.owed <> 74000 or v.credited <> 0 or v.uncovered <> 74000 then
    raise exception 'TEAM MOVE CANCEL FIXTURE FAIL: F2 send again v% % % owed %', v_m.team_version, v_m.state, v_m.total_cents, v.owed;
  end if; v_ok := v_ok + 1;
  -- a second cancel is its own note, -C2, at version 2
  perform club_event_paid_cancel(v_org, v_ev, null, 'Riverdale treasurer');
  select * into v_n from club_event_credit_notes where payment_id = v_m.id order by seq desc limit 1;
  v_total := v_total + 1;
  if v_n.seq <> 2 or v_n.number <> v_m.ref || '-C2' or v_n.amount_cents <> 74000 or v_n.tax_cents <> 8513 or v_n.team_version <> 2 or not v_n.team_cancel
     or (select state from club_event_payments where id = v_m.id) <> 'ended' then
    raise exception 'TEAM MOVE CANCEL FIXTURE FAIL: F3 second cancel %/%/v%', v_n.number, v_n.amount_cents, v_n.team_version;
  end if; v_ok := v_ok + 1;

  -- ══ C · a cancel with $740.00 sent and not confirmed ══
  insert into club_events (org_id, name, kind, starts_on, ends_on, all_day, start_time, location, shown_to, signups_on, who_signs_up,
                           price_kind, price_adult_cents, price_child_cents, tax_class, how_to_pay)
  values (v_org, 'Team move cancel fixture C', 'banquet', v_today + 30, v_today + 30, false, '18:00', 'Fixture hall', 'everyone', true, 'team',
          'adult_child', 4000, 1500, 'taxable', 'E-transfer to the treasurer.') returning id into v_ev;
  insert into club_event_listings (event_id, org_id, scope, rep_team_id) values (v_ev, v_org, 'rep', null);
  perform club_event_team_list_set(v_org, v_ev, v_team, 'Fixture team', 'send', v_base, '{}'::jsonb, null, 'Jordan Lee', true, v_bill);
  select * into v_m from club_event_payments where event_id = v_ev;
  perform club_event_team_bill_sent(v_org, v_m.id, v_team, v_today, 'etransfer', '88213', null, 'Sam Ortiz', 74000);
  v_res := club_event_paid_cancel(v_org, v_ev, null, 'Riverdale treasurer');
  select * into v_n from club_event_credit_notes where payment_id = v_m.id;
  select * into v from club_event_team_bill_money(v_m.id);
  v_t := v_res->'teams'->0;
  v_total := v_total + 1;
  if v_n.amount_cents <> 74000 or v_n.tax_cents <> 8513 or not v_n.team_cancel or (select state from club_event_payments where id = v_m.id) <> 'ended'
     or v_t->>'kind' <> 'waiting' or (v_t->>'waitingCents')::int <> 74000 or v.waiting <> 74000 or v.owed <> 0
     or exists (select 1 from club_event_refunds where payment_id = v_m.id) then
    raise exception 'TEAM MOVE CANCEL FIXTURE FAIL: C1 cancel with money waiting % %', v_t, v.waiting;
  end if; v_ok := v_ok + 1;
  -- Confirm received on the ended bill: the amount goes on Refund by hand; the bill stays ended.
  v_res := club_event_team_bill_received(v_org, v_m.id, v_today, 'etransfer', '88213', null, 'Riverdale treasurer', 74000);
  select * into v_r from club_event_refunds where id = (v_res->>'refundId')::uuid;
  v_total := v_total + 1;
  if v_r.id is null or v_r.reason <> 'team_take_off' or v_r.status <> 'by_hand' or v_r.amount_cents <> 74000
     or (v_res->>'state') <> 'ended' or (v_res->>'cancelled')::boolean is not true
     or (select state from club_event_payments where id = v_m.id) <> 'ended' then
    raise exception 'TEAM MOVE CANCEL FIXTURE FAIL: C2 confirm on ended bill %', v_res;
  end if; v_ok := v_ok + 1;
  -- a second press has nothing to confirm
  v_total := v_total + 1;
  begin
    perform club_event_team_bill_received(v_org, v_m.id, v_today, 'etransfer', null, null, 'Riverdale treasurer', 74000);
    raise exception 'TEAM MOVE CANCEL FIXTURE FAIL: C3 second confirm';
  exception when sqlstate 'ES034' then v_ok := v_ok + 1; end;
  -- mig 654 (Stage 4 walk call 3): the money cannot go back before it arrived (received v_today), and a refused press changes nothing
  v_total := v_total + 1;
  begin
    perform club_event_refund_marked(v_org, v_r.id, v_today - 1, 'etransfer', null, 'Riverdale treasurer');
    raise exception 'TEAM MOVE CANCEL FIXTURE FAIL: C3b a team refund dated before its money arrived';
  exception when sqlstate 'ES037' then
    if (select status from club_event_refunds where id = v_r.id) <> 'by_hand' then
      raise exception 'TEAM MOVE CANCEL FIXTURE FAIL: C3b the refused press changed the refund';
    end if;
    v_ok := v_ok + 1;
  end;
  -- giving it back books the bill's money out and the ended bill is still ended
  perform club_event_refund_marked(v_org, v_r.id, v_today, 'etransfer', null, 'Riverdale treasurer');
  v_total := v_total + 1;
  if (select status from club_event_refunds where id = v_r.id) <> 'succeeded' or (select state from club_event_payments where id = v_m.id) <> 'ended'
     or (select sum(back_cents) from club_event_team_bill_pays where payment_id = v_m.id) <> 74000 then
    raise exception 'TEAM MOVE CANCEL FIXTURE FAIL: C4 refund given';
  end if; v_ok := v_ok + 1;

  -- C2 · $740.00 confirmed, then 2 adults added and sent ($80.00 waiting), then the cancel
  insert into club_events (org_id, name, kind, starts_on, ends_on, all_day, start_time, location, shown_to, signups_on, who_signs_up,
                           price_kind, price_adult_cents, price_child_cents, tax_class, how_to_pay)
  values (v_org, 'Team move cancel fixture C2', 'banquet', v_today + 30, v_today + 30, false, '18:00', 'Fixture hall', 'everyone', true, 'team',
          'adult_child', 4000, 1500, 'taxable', 'E-transfer to the treasurer.') returning id into v_ev;
  insert into club_event_listings (event_id, org_id, scope, rep_team_id) values (v_ev, v_org, 'rep', null);
  perform club_event_team_list_set(v_org, v_ev, v_team, 'Fixture team', 'send', v_base, '{}'::jsonb, null, 'Jordan Lee', true, v_bill);
  select * into v_m from club_event_payments where event_id = v_ev;
  perform club_event_team_bill_received(v_org, v_m.id, v_today, 'etransfer', null, null, 'Riverdale treasurer', 74000);
  perform club_event_team_list_set(v_org, v_ev, v_team, 'Fixture team', 'send', v_more, '{}'::jsonb, null, 'Jordan Lee', true, '{"expectSent": true, "expectTotal": 82000, "expectTax": 9434}'::jsonb);
  perform club_event_team_bill_sent(v_org, v_m.id, v_team, v_today, 'etransfer', null, null, 'Sam Ortiz', 8000);
  v_res := club_event_paid_cancel(v_org, v_ev, null, 'Riverdale treasurer');
  select * into v_n from club_event_credit_notes where payment_id = v_m.id;
  select * into v from club_event_team_bill_money(v_m.id);
  v_t := v_res->'teams'->0;
  v_total := v_total + 1;
  if v_n.amount_cents <> 82000 or v_n.tax_cents <> 9434 or v_n.team_version <> 2 or not v_n.team_cancel
     or (select state from club_event_payments where id = v_m.id) <> 'ended'
     or (select sum(amount_cents) from club_event_refunds where payment_id = v_m.id and reason = 'team_take_off' and status = 'by_hand') <> 74000
     or v.waiting <> 8000 or v_t->>'kind' <> 'waiting' or (v_t->>'backCents')::int <> 74000 or (v_t->>'waitingCents')::int <> 8000 then
    raise exception 'TEAM MOVE CANCEL FIXTURE FAIL: C5 part sent cancel note %/% refunds % result %', v_n.amount_cents, v_n.tax_cents,
      (select sum(amount_cents) from club_event_refunds where payment_id = v_m.id), v_t;
  end if; v_ok := v_ok + 1;
  v_res := club_event_team_bill_received(v_org, v_m.id, v_today, 'etransfer', null, null, 'Riverdale treasurer', 8000);
  v_total := v_total + 1;
  if (select sum(amount_cents) from club_event_refunds where payment_id = v_m.id and reason = 'team_take_off' and status = 'by_hand') <> 82000
     or (select count(*) from club_event_refunds where payment_id = v_m.id) <> 2
     or (select state from club_event_payments where id = v_m.id) <> 'ended' or (v_res->>'amountCents')::int <> 8000 then
    raise exception 'TEAM MOVE CANCEL FIXTURE FAIL: C6 second confirm % ', v_res;
  end if; v_ok := v_ok + 1;

  -- C3 · Take it back on an ended bill, money the club hasn't confirmed
  insert into club_events (org_id, name, kind, starts_on, ends_on, all_day, start_time, location, shown_to, signups_on, who_signs_up,
                           price_kind, price_adult_cents, price_child_cents, tax_class, how_to_pay)
  values (v_org, 'Team move cancel fixture C3', 'banquet', v_today + 30, v_today + 30, false, '18:00', 'Fixture hall', 'everyone', true, 'team',
          'adult_child', 4000, 1500, 'taxable', 'E-transfer to the treasurer.') returning id into v_ev;
  insert into club_event_listings (event_id, org_id, scope, rep_team_id) values (v_ev, v_org, 'rep', null);
  perform club_event_team_list_set(v_org, v_ev, v_team, 'Fixture team', 'send', v_base, '{}'::jsonb, null, 'Jordan Lee', true, v_bill);
  select * into v_m from club_event_payments where event_id = v_ev;
  perform club_event_team_bill_sent(v_org, v_m.id, v_team, v_today, 'etransfer', null, null, 'Sam Ortiz', 74000);
  perform club_event_paid_cancel(v_org, v_ev, null, 'Riverdale treasurer');
  v_res := club_event_team_bill_take_back(v_org, v_m.id, v_team);
  select * into v from club_event_team_bill_money(v_m.id);
  v_total := v_total + 1;
  if not (v_res->>'ok')::boolean or v.waiting <> 0 or (select state from club_event_payments where id = v_m.id) <> 'ended'
     or exists (select 1 from club_event_refunds where payment_id = v_m.id) then
    raise exception 'TEAM MOVE CANCEL FIXTURE FAIL: C7 take back on ended bill %', v_res;
  end if; v_ok := v_ok + 1;

  -- ══ D · a cancel, received in full ══
  insert into club_events (org_id, name, kind, starts_on, ends_on, all_day, start_time, location, shown_to, signups_on, who_signs_up,
                           price_kind, price_adult_cents, price_child_cents, tax_class, how_to_pay)
  values (v_org, 'Team move cancel fixture D', 'banquet', v_today + 30, v_today + 30, false, '18:00', 'Fixture hall', 'everyone', true, 'team',
          'adult_child', 4000, 1500, 'taxable', 'E-transfer to the treasurer.') returning id into v_ev;
  insert into club_event_listings (event_id, org_id, scope, rep_team_id) values (v_ev, v_org, 'rep', null);
  perform club_event_team_list_set(v_org, v_ev, v_team, 'Fixture team', 'send', v_base, '{}'::jsonb, null, 'Jordan Lee', true, v_bill);
  select * into v_m from club_event_payments where event_id = v_ev;
  perform club_event_team_bill_received(v_org, v_m.id, v_today, 'etransfer', null, null, 'Riverdale treasurer', 74000);
  v_res := club_event_paid_cancel(v_org, v_ev, null, 'Riverdale treasurer');
  select * into v_n from club_event_credit_notes where payment_id = v_m.id;
  select * into v_r from club_event_refunds where payment_id = v_m.id;
  v_t := v_res->'teams'->0;
  v_total := v_total + 1;
  if v_n.amount_cents <> 74000 or v_n.tax_cents <> 8513 or not v_n.team_cancel
     or (select count(*) from club_event_refunds where payment_id = v_m.id) <> 1
     or v_r.reason <> 'team_take_off' or v_r.status <> 'by_hand' or v_r.amount_cents <> 74000 or v_r.tickets_tax_cents <> 8513
     or (select state from club_event_payments where id = v_m.id) <> 'ended' or v_t->>'kind' <> 'refund' or (v_t->>'backCents')::int <> 74000
     or (v_t->>'paidCents')::int <> 74000 then
    raise exception 'TEAM MOVE CANCEL FIXTURE FAIL: D1 received in full % refund %/%', v_t, v_r.amount_cents, v_r.tickets_tax_cents;
  end if; v_ok := v_ok + 1;
  perform club_event_team_bill_settle(v_m.id);
  v_total := v_total + 1;
  if (select state from club_event_payments where id = v_m.id) <> 'ended' then raise exception 'TEAM MOVE CANCEL FIXTURE FAIL: D2 settle moved an ended bill'; end if;
  v_ok := v_ok + 1;
  -- giving the refund back by hand
  perform club_event_refund_marked(v_org, v_r.id, v_today, 'etransfer', null, 'Riverdale treasurer');
  v_total := v_total + 1;
  if (select state from club_event_payments where id = v_m.id) <> 'ended' or (select status from club_event_refunds where id = v_r.id) <> 'succeeded'
     or (select sum(amount) from accounting_entries where source_entity_id = v_m.id and source_module = 'club_event' and status = 'posted' and entry_type = 'expense' and category = 'gst_hst_collected') <> 85.13 then
    raise exception 'TEAM MOVE CANCEL FIXTURE FAIL: D3 refund given';
  end if; v_ok := v_ok + 1;

  -- D2 · a $30.00 give-back first: the cancel refunds $710.00 only
  insert into club_events (org_id, name, kind, starts_on, ends_on, all_day, start_time, location, shown_to, signups_on, who_signs_up,
                           price_kind, price_adult_cents, price_child_cents, tax_class, how_to_pay)
  values (v_org, 'Team move cancel fixture D2', 'banquet', v_today + 30, v_today + 30, false, '18:00', 'Fixture hall', 'everyone', true, 'team',
          'adult_child', 4000, 1500, 'taxable', 'E-transfer to the treasurer.') returning id into v_ev;
  insert into club_event_listings (event_id, org_id, scope, rep_team_id) values (v_ev, v_org, 'rep', null);
  perform club_event_team_list_set(v_org, v_ev, v_team, 'Fixture team', 'send', v_base, '{}'::jsonb, null, 'Jordan Lee', true, v_bill);
  select * into v_m from club_event_payments where event_id = v_ev;
  perform club_event_team_bill_received(v_org, v_m.id, v_today, 'etransfer', null, null, 'Riverdale treasurer', 74000);
  perform club_event_team_list_set(v_org, v_ev, v_team, 'Fixture team', 'send', v_less, '{}'::jsonb, null, 'Jordan Lee', true, '{"expectSent": true}'::jsonb);
  select * into v_q from club_event_team_requests where payment_id = v_m.id and state = 'open';
  v_res := club_event_team_request_answer(v_org, v_q.id, true, null, 'Riverdale treasurer', 3000);
  perform club_event_refund_marked(v_org, (v_res->>'refundId')::uuid, v_today, 'etransfer', null, 'Riverdale treasurer');
  v_res := club_event_paid_cancel(v_org, v_ev, null, 'Riverdale treasurer');
  select * into v_n from club_event_credit_notes where payment_id = v_m.id and team_cancel;
  v_t := v_res->'teams'->0;
  v_total := v_total + 1;
  if v_n.amount_cents <> 71000 or v_n.tax_cents <> club_event_tax_inside(71000, 1300)
     or (select sum(amount_cents) from club_event_refunds where payment_id = v_m.id and status = 'by_hand') <> 71000
     or (select sum(amount_cents) from club_event_refunds where payment_id = v_m.id and status = 'succeeded') <> 3000
     or (v_t->>'givenBeforeCents')::int <> 3000 or (v_t->>'backCents')::int <> 71000
     or (select state from club_event_payments where id = v_m.id) <> 'ended' then
    raise exception 'TEAM MOVE CANCEL FIXTURE FAIL: D4 give-back then cancel note % refunds by_hand % given % result %', v_n.amount_cents,
      (select sum(amount_cents) from club_event_refunds where payment_id = v_m.id and status = 'by_hand'),
      (select sum(amount_cents) from club_event_refunds where payment_id = v_m.id and status = 'succeeded'), v_t;
  end if; v_ok := v_ok + 1;

  -- ══ E · a cancel, exempt ══
  insert into club_events (org_id, name, kind, starts_on, ends_on, all_day, start_time, location, shown_to, signups_on, who_signs_up,
                           price_kind, price_adult_cents, price_child_cents, tax_class, how_to_pay)
  values (v_org, 'Team move cancel fixture E', 'camp', v_today + 30, v_today + 30, false, '18:00', 'Fixture hall', 'everyone', true, 'team',
          'adult_child', 4000, 1500, 'exempt', 'E-transfer to the treasurer.') returning id into v_ev;
  insert into club_event_listings (event_id, org_id, scope, rep_team_id) values (v_ev, v_org, 'rep', null);
  perform club_event_team_list_set(v_org, v_ev, v_team, 'Fixture team', 'send', v_base, '{}'::jsonb, null, 'Jordan Lee', true, '{"expectSent": false}'::jsonb);
  select * into v_m from club_event_payments where event_id = v_ev;
  v_res := club_event_paid_cancel(v_org, v_ev, null, 'Riverdale treasurer');
  select * into v_m from club_event_payments where id = v_m.id;
  v_total := v_total + 1;
  if v_m.state <> 'ended' or v_m.team_version <> 2 or v_m.total_cents <> 0 or v_m.tax_cents <> 0
     or exists (select 1 from club_event_credit_notes where payment_id = v_m.id)
     or not exists (select 1 from club_event_team_bill_versions where payment_id = v_m.id and version = 2 and change = 'cancel' and total_cents = 0
                      and off_adults = 14 and off_children = 12 and adult_count = 0 and child_count = 0)
     or (select state from club_event_signups where id = v_m.signup_id) <> 'ended' then
    raise exception 'TEAM MOVE CANCEL FIXTURE FAIL: E exempt cancel v% total % state %', v_m.team_version, v_m.total_cents, v_m.state;
  end if; v_ok := v_ok + 1;
  -- put it back, send again: version 3, 'again', billed afresh
  perform club_event_put_back(v_org, v_ev);
  perform club_event_team_list_set(v_org, v_ev, v_team, 'Fixture team', 'send', v_base, '{}'::jsonb, null, 'Jordan Lee', true, '{"expectSent": false}'::jsonb);
  select * into v_m from club_event_payments where id = v_m.id;
  v_total := v_total + 1;
  if v_m.state <> 'held' or v_m.team_version <> 3 or v_m.total_cents <> 74000 or v_m.tax_cents <> 0 or v_m.adult_count <> 14 or v_m.child_count <> 12
     or not exists (select 1 from club_event_team_bill_versions where payment_id = v_m.id and version = 3 and change = 'again' and total_cents = 74000) then
    raise exception 'TEAM MOVE CANCEL FIXTURE FAIL: F4 exempt again v% % %', v_m.team_version, v_m.state, v_m.total_cents;
  end if; v_ok := v_ok + 1;

  -- ══ G · the reminder ══
  insert into club_events (org_id, name, kind, starts_on, ends_on, all_day, start_time, location, shown_to, signups_on, who_signs_up,
                           price_kind, price_adult_cents, price_child_cents, tax_class, how_to_pay)
  values (v_org, 'Team move cancel fixture G', 'banquet', v_today + 30, v_today + 30, false, '18:00', 'Fixture hall', 'everyone', true, 'team',
          'adult_child', 4000, 1500, 'taxable', 'E-transfer to the treasurer.') returning id into v_ev;
  insert into club_event_listings (event_id, org_id, scope, rep_team_id) values (v_ev, v_org, 'rep', null);
  perform club_event_team_list_set(v_org, v_ev, v_team, 'Fixture team', 'send', v_base, '{}'::jsonb, null, 'Jordan Lee', true, v_bill);
  select * into v_m from club_event_payments where event_id = v_ev;
  perform club_event_move(v_org, v_ev, v_today + 40, null, false, '18:00'::time, null::time, v_venue, null, 'Riverdale treasurer');
  perform club_event_team_list_set(v_org, v_ev, v_team, 'Fixture team', 'send', v_one, '{}'::jsonb, null, 'Jordan Lee', true, '{"expectSent": true}'::jsonb);
  select * into v_q from club_event_team_requests where payment_id = v_m.id and state = 'open';
  v_total := v_total + 1;
  select count(*) into v_x from club_event_team_reminders_due(now() + interval '2 days') d where d.request_id = v_q.id;
  if v_x <> 0 or (select reminded_at from club_event_team_requests where id = v_q.id) is not null then
    raise exception 'TEAM MOVE CANCEL FIXTURE FAIL: G1 reminded early';
  end if; v_ok := v_ok + 1;
  select count(*) into v_x from club_event_team_reminders_due(now() + interval '8 days') d
   where d.request_id = v_q.id and d.org_id = v_org and d.event_id = v_ev and d.signup_id = v_m.signup_id;
  v_total := v_total + 1;
  if v_x <> 1 or (select reminded_at from club_event_team_requests where id = v_q.id) is null then
    raise exception 'TEAM MOVE CANCEL FIXTURE FAIL: G2 reminder not due/stamped (%)', v_x;
  end if; v_ok := v_ok + 1;
  select count(*) into v_x from club_event_team_reminders_due(now() + interval '9 days') d where d.request_id = v_q.id;
  v_total := v_total + 1;
  if v_x <> 0 then raise exception 'TEAM MOVE CANCEL FIXTURE FAIL: G3 reminded twice'; end if;
  v_ok := v_ok + 1;

  -- ══ H · a cancel with NO bill: a free event's list ══
  insert into club_events (org_id, name, kind, starts_on, ends_on, all_day, start_time, location, shown_to, signups_on, who_signs_up, price_kind)
  values (v_org, 'Team move cancel fixture H', 'banquet', v_today + 30, v_today + 30, false, '18:00', 'Fixture hall', 'everyone', true, 'team', 'free')
  returning id into v_ev;
  insert into club_event_listings (event_id, org_id, scope, rep_team_id) values (v_ev, v_org, 'rep', null);
  perform club_event_team_list_set(v_org, v_ev, v_team, 'Fixture team', 'send', v_base, '{}'::jsonb, null, 'Jordan Lee', true, '{}'::jsonb);
  select * into v_s from club_event_signups where event_id = v_ev and kind = 'team';
  v_total := v_total + 1;
  if v_s.state <> 'coming' or exists (select 1 from club_event_payments where event_id = v_ev) then
    raise exception 'TEAM MOVE CANCEL FIXTURE FAIL: H0 free list state % or a bill exists', v_s.state;
  end if; v_ok := v_ok + 1;
  v_res := club_event_paid_cancel(v_org, v_ev, null, 'Riverdale treasurer');
  v_t := v_res->'teams'->0;
  v_total := v_total + 1;
  if (select state from club_event_signups where id = v_s.id) <> 'ended' or (select cancelled_at from club_events where id = v_ev) is null
     or jsonb_array_length(v_res->'teams') <> 1 or v_t->>'kind' <> 'none' or (v_t->>'paymentId') is not null
     or (v_t->>'waitingCents')::int <> 0 or (v_t->>'billedCents')::int <> 0 or (v_t->>'creditedCents')::int <> 0
     or (v_t->>'backCents')::int <> 0 or (v_t->>'unsentCents')::int <> 0 or (v_t->>'people')::int <> 26
     or exists (select 1 from club_event_payments where event_id = v_ev)
     or exists (select 1 from club_event_credit_notes where org_id = v_org and event_name = 'Team move cancel fixture H')
     or exists (select 1 from club_event_refunds r join club_event_payments p on p.id = r.payment_id where p.event_id = v_ev) then
    raise exception 'TEAM MOVE CANCEL FIXTURE FAIL: H1 free cancel %', v_t;
  end if; v_ok := v_ok + 1;

  -- H2 · a priced event whose list came to $0.00 (price 'one' at 0 cents): team_priced, but no bill
  insert into club_events (org_id, name, kind, starts_on, ends_on, all_day, start_time, location, shown_to, signups_on, who_signs_up,
                           price_kind, price_cents, tax_class, how_to_pay)
  values (v_org, 'Team move cancel fixture H2', 'banquet', v_today + 30, v_today + 30, false, '18:00', 'Fixture hall', 'everyone', true, 'team',
          'one', 0, 'taxable', 'E-transfer to the treasurer.') returning id into v_ev;
  insert into club_event_listings (event_id, org_id, scope, rep_team_id) values (v_ev, v_org, 'rep', null);
  perform club_event_team_list_set(v_org, v_ev, v_team, 'Fixture team', 'send', v_base, '{}'::jsonb, null, 'Jordan Lee', true, v_bill);
  select * into v_s from club_event_signups where event_id = v_ev and kind = 'team';
  v_total := v_total + 1;
  if v_s.state <> 'coming' or not v_s.team_priced or exists (select 1 from club_event_payments where event_id = v_ev) then
    raise exception 'TEAM MOVE CANCEL FIXTURE FAIL: H2a $0 list state % priced % or a bill exists', v_s.state, v_s.team_priced;
  end if; v_ok := v_ok + 1;
  v_res := club_event_paid_cancel(v_org, v_ev, null, 'Riverdale treasurer');
  v_t := v_res->'teams'->0;
  v_total := v_total + 1;
  if (select state from club_event_signups where id = v_s.id) <> 'ended' or v_t->>'kind' <> 'none' or (v_t->>'paymentId') is not null
     or (v_t->>'waitingCents')::int <> 0 or exists (select 1 from club_event_payments where event_id = v_ev)
     or exists (select 1 from club_event_credit_notes where org_id = v_org and event_name = 'Team move cancel fixture H2') then
    raise exception 'TEAM MOVE CANCEL FIXTURE FAIL: H2b $0 cancel %', v_t;
  end if; v_ok := v_ok + 1;

  raise exception 'TEAM MOVE CANCEL FIXTURE OK: %/%', v_ok, v_total;
end $fixture$;
