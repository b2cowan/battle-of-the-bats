-- coach-gives-fixture.sql — Give and take, the bill follows (mig 574; plan
-- docs/projects/active/SCHEDULE_FIELDS_SAME_TIME_TRADES_PLAN.md, Stage 5 Session 5B).
--
-- DEV ONLY. Run:  node scripts/db-query.mjs --dev -f tests/sql/coach-gives-fixture.sql
-- ONE DO block that ENDS BY RAISING: 'COACH GIVES FIXTURE OK: n/n' on success, 'COACH GIVES FIXTURE FAIL …' at the first
-- broken rule. Either way the raise rolls back every row it wrote.
--
-- The club: 15U AAA (G) gives, 13U AAA (T) takes, 9U A (U) has a one-hour practice, 16U AA (V) has no share yet. A
-- billed schedule ("Winter dome") on a budget line billed to its full total, $108.00 a 90-minute practice.
--   1. the second switch: off to start; a give is refused with it off even while like for like is on; a like offer is
--      refused with only the second on;
--   2. a give's offer: recorded with its kind, the amount and the billed state; refused when its rows, its figure or the
--      billed state don't add up;
--   3. a give accepted, PART PAID: the taker holds the slot and has a clean new practice (the place's words, nothing else),
--      the giver's untouched practice deleted; the taker's NEW bill on the schedule's line (its payments as sent, filed),
--      the giver credited off its latest unpaid payment, the trade's money row landed with the baseline ± the cents, the
--      club's total unchanged to the cent, the slot kept as a hand move, version +1;
--   4. PAID IN FULL and MARKED SENT: nothing to credit, so an accepted request with the trade's row as its source; past a
--      FULL budget line (Ask 6 A); the line's way past is closed again after the step;
--   5. NO SHARE YET: the taker's first bill and its first baseline key;
--   6. P2's cap: a give beyond what the giver's bills leave is refused (`over_cap`), at offer;
--   7. UNBILLED: a give moves no money (no bill, no row, no credit); an unbilled offer can't carry an amount;
--   8. a CLOSED YEAR refuses the offer (`year_closed`);
--   9. the ENDING: a figure changed while the offer waited ends it at accept (`repriced`); a schedule billed while an
--      offer waited ends it in the sweep (`repriced`); a refused accept writes nothing;
--  10. an UNEVEN trade: both practices move in place, the difference billed and credited;
--  11. a LEFTOVER comes back: a give back to a team whose practice was kept as cancelled brings that practice back;
--  12. each switch off ends its own offers only; the send claim is not held back by a trade's row and refuses 'trade';
--  13. THE TRIM (/review R3): a whole-share weekly give a cent past the giver's room is offered and moved at the room,
--      that figure and no other; billed and credited the same cents; the taker's baseline up by that money, the giver's
--      down by the rows' full figure; the club's total unchanged to the cent;
--  14. past the room by more than a cent a row: refused whole (`over_cap`), and no trim of it accepted (`bad_rows`);
--  15. the room falling below the offered figure while the offer waits: `over_cap` at accept, nothing written;
--  16. the team ASKED may ask money back for its practice, or hand it back (/review R6): the sweep ends that offer;
--  17. mig 583: a CLOSED year's line takes off only money owed by its close — a send's from when it was raised, a
--      hand-back's from the club's Accept, not from the coach's ask;
--  18. mig 583: SEND THE CHANGES credits and owes a team no more than the schedule billed it, and nothing once that is
--      all given back.

create or replace function pg_temp.give_fx_slot(p_org uuid, p_sched uuid, p_venue uuid, p_team uuid, p_year uuid,
                                                p_at timestamptz, p_minutes integer, p_words text,
                                                out slot uuid, out ev uuid)
language plpgsql as $$
begin
  insert into club_schedule_slots (org_id, schedule_id, org_venue_id, starts_at, ends_at)
    values (p_org, p_sched, p_venue, p_at, p_at + make_interval(mins => p_minutes)) returning id into slot;
  insert into club_schedule_slot_teams (slot_id, team_id, org_id) values (slot, p_team, p_org);
  insert into rep_team_events (program_year_id, team_id, org_id, event_type, name, starts_at, ends_at, org_venue_id,
                               club_schedule_slot_id, location, location_address, field_number)
    values (p_year, p_team, p_org, 'practice', 'Practice', p_at, p_at + make_interval(mins => p_minutes), p_venue, slot,
            p_words, p_words || ' Rd', 'Field 1')
    returning id into ev;
end;
$$;

-- One practice's offer row.
create or replace function pg_temp.give_fx_row(p_week integer, p_side text, p_slot uuid, p_ev uuid, p_cents bigint)
returns jsonb language sql as $$
  select jsonb_build_object('week', p_week, 'side', p_side, 'slotId', p_slot, 'eventId', p_ev,
                            'startsAt', s.starts_at, 'endsAt', s.ends_at, 'slotTeams', 1,
                            'pricedMinutes', extract(epoch from s.ends_at - s.starts_at) / 60, 'cents', p_cents)
    from club_schedule_slots s where s.id = p_slot;
$$;

-- What the club's teams owe on one schedule, net (cents): billed less credited less what the club owes or paid back.
create or replace function pg_temp.give_fx_net(p_org uuid, p_sched uuid)
returns bigint language sql as $$
  with pool as (select unnest(club_schedule_bill_pool(p_sched)) a)
  select coalesce((select round(sum(s.amount) * 100)::bigint from rep_allocation_splits s where s.org_id = p_org and s.allocation_id in (select a from pool)), 0)
       - coalesce((select round(sum(c.amount) * 100)::bigint from rep_allocation_credits c where c.org_id = p_org and c.allocation_id in (select a from pool)), 0)
       - coalesce((select round(sum(q.amount) * 100)::bigint from rep_team_payment_requests q
                    where q.org_id = p_org and q.status in ('accepted', 'approved')
                      and q.club_schedule_send_id in (select id from club_schedule_sends where schedule_id = p_sched)), 0);
$$;

do $fixture$
declare
  v_org uuid; v_venue uuid; v_user uuid; v_word uuid; v_line uuid; v_old_line uuid; v_year uuid; v_old_year uuid;
  v_g uuid; v_t uuid; v_u uuid; v_v uuid; v_yg uuid; v_yt uuid; v_yu uuid; v_yv uuid;
  v_sched uuid; v_free uuid; v_closed uuid; v_alloc uuid; v_ver integer;
  v_day timestamptz := date_trunc('day', now()) + interval '22 hours';    -- 17:00 or 18:00 Toronto
  g1 record; g2 record; g3 record; g4 record; g5 record; g6 record; t1 record; u1 record; f1 record; c1 record;
  v_res jsonb; v_trade uuid; v_send uuid; v_net bigint; v_n integer; v_txt text; v_ev uuid; v_split uuid;
  v_today date := (now() at time zone 'America/Toronto')::date;
  v_ok integer := 0;
  v_money jsonb;
  v_w uuid; v_x uuid; v_y uuid; v_yw uuid; v_yx uuid; v_yy uuid; v_trim uuid; v_trade2 uuid; v_ask jsonb;
  w1 record; w2 record; x1 record; x2 record; x3 record; x4 record; y1 record; y2 record; y3 record; s1 record; s2 record;
begin
  select id into v_user from auth.users order by created_at limit 1;
  select id into v_word from budget_items where org_id is null and direction = 'out' order by id limit 1;
  insert into organizations(name, slug, plan_id) values ('CHECK gives', 'check-gives-' || substr(md5(random()::text), 1, 10), 'club')
    returning id into v_org;
  insert into org_venues(org_id, name) values (v_org, 'CHECK dome') returning id into v_venue;
  insert into rep_teams (org_id, name, slug) values (v_org, '15U AAA', 'give-fx-g-' || substr(md5(random()::text), 1, 6)) returning id into v_g;
  insert into rep_teams (org_id, name, slug) values (v_org, '13U AAA', 'give-fx-t-' || substr(md5(random()::text), 1, 6)) returning id into v_t;
  insert into rep_teams (org_id, name, slug) values (v_org, '9U A', 'give-fx-u-' || substr(md5(random()::text), 1, 6)) returning id into v_u;
  insert into rep_teams (org_id, name, slug) values (v_org, '16U AA', 'give-fx-v-' || substr(md5(random()::text), 1, 6)) returning id into v_v;
  insert into rep_program_years (team_id, org_id, name, year, status) values (v_g, v_org, '2027 Season', 2027, 'active') returning id into v_yg;
  insert into rep_program_years (team_id, org_id, name, year, status) values (v_t, v_org, '2027 Season', 2027, 'active') returning id into v_yt;
  insert into rep_program_years (team_id, org_id, name, year, status) values (v_u, v_org, '2027 Season', 2027, 'active') returning id into v_yu;
  insert into rep_program_years (team_id, org_id, name, year, status) values (v_v, v_org, '2027 Season', 2027, 'active') returning id into v_yv;
  v_old_year := (club_fiscal_year_row(v_org, (v_today - interval '2 years')::date)).id;
  v_year := (club_fiscal_year_row(v_org, v_today)).id;
  insert into org_budget_lines (org_id, fiscal_year_id, description, total_amount, item_id)
    values (v_org, v_year, 'CHECK field time', 648, v_word) returning id into v_line;
  insert into org_budget_lines (org_id, fiscal_year_id, description, total_amount, item_id)
    values (v_org, v_old_year, 'CHECK old field time', 100, v_word) returning id into v_old_line;

  -- The first bill, the line billed to its full $648.00: G $324.00 (Jan $108.00 due already, Feb $216.00), T $216.00, U $108.00.
  v_res := club_allocation_create(v_org, v_user, 'Winter dome', v_line, 'time', jsonb_build_array(
    jsonb_build_object('teamId', v_g, 'programYearId', v_yg, 'amount', 324, 'splitValue', 3, 'paymentSchedule', 'custom',
      'installments', jsonb_build_array(jsonb_build_object('installmentNumber', 1, 'amount', 108, 'dueDate', v_today - 5),
                                        jsonb_build_object('installmentNumber', 2, 'amount', 216, 'dueDate', v_today + 20))),
    jsonb_build_object('teamId', v_t, 'programYearId', v_yt, 'amount', 216, 'splitValue', 2, 'paymentSchedule', 'standard',
      'installments', jsonb_build_array(jsonb_build_object('installmentNumber', 1, 'amount', 216, 'dueDate', v_today + 20))),
    jsonb_build_object('teamId', v_u, 'programYearId', v_yu, 'amount', 108, 'splitValue', 1, 'paymentSchedule', 'standard',
      'installments', jsonb_build_array(jsonb_build_object('installmentNumber', 1, 'amount', 108, 'dueDate', v_today + 20)))));
  if not coalesce((v_res->>'ok')::boolean, false) then raise exception 'COACH GIVES FIXTURE FAIL setup: the first bill (%)', v_res; end if;
  v_alloc := (v_res->>'allocationId')::uuid;
  insert into club_schedules (org_id, name, state, starts_on, ends_on, bill_scale, allocation_id, bill_line_id, bill_plan, bill_first_due, bill_amount)
    values (v_org, 'Winter dome', 'final', v_today - 30, v_today + 90, 120, v_alloc, v_line, 'monthly', v_today - 5, 648) returning id into v_sched;
  insert into club_schedule_sends (org_id, schedule_id, kind, sent_at, landed_at, team_values, allocation_id)
    values (v_org, v_sched, 'final', now() - interval '20 days', now() - interval '20 days',
            jsonb_build_object(v_g::text, 32400, v_t::text, 21600, v_u::text, 10800), v_alloc);
  select * into g1 from pg_temp.give_fx_slot(v_org, v_sched, v_venue, v_g, v_yg, v_day + interval '10 days', 90, 'CHECK dome');
  select * into g2 from pg_temp.give_fx_slot(v_org, v_sched, v_venue, v_g, v_yg, v_day + interval '17 days', 90, 'CHECK dome');
  select * into g3 from pg_temp.give_fx_slot(v_org, v_sched, v_venue, v_g, v_yg, v_day + interval '24 days', 90, 'CHECK dome');
  select * into g4 from pg_temp.give_fx_slot(v_org, v_sched, v_venue, v_g, v_yg, v_day + interval '31 days', 90, 'CHECK dome');
  select * into g5 from pg_temp.give_fx_slot(v_org, v_sched, v_venue, v_g, v_yg, v_day + interval '38 days', 90, 'CHECK dome');
  select * into t1 from pg_temp.give_fx_slot(v_org, v_sched, v_venue, v_t, v_yt, v_day + interval '12 days', 90, 'CHECK dome north');
  select * into u1 from pg_temp.give_fx_slot(v_org, v_sched, v_venue, v_u, v_yu, v_day + interval '13 days', 60, 'CHECK dome south');
  select version into v_ver from club_schedules where id = v_sched;
  v_net := pg_temp.give_fx_net(v_org, v_sched);
  if v_net <> 64800 then raise exception 'COACH GIVES FIXTURE FAIL setup: the club''s net is %', v_net; end if;

  -- 1. the second switch
  if (select coach_gives_on from club_schedules where id = v_sched) then raise exception 'COACH GIVES FIXTURE FAIL 1: gives start on'; end if;
  perform club_schedule_trades_set(v_org, v_sched, v_user, true);
  v_res := club_schedule_trade_offer(v_org, v_sched, v_user, v_ver, v_g, v_t, 'give', 'one', null,
                                     jsonb_build_array(pg_temp.give_fx_row(0, 'offered', g1.slot, g1.ev, 10800)), 10800, true);
  if v_res->>'code' is distinct from 'switched_off' then raise exception 'COACH GIVES FIXTURE FAIL 1: a give with only trades on (%)', v_res; end if;
  perform club_schedule_trades_set(v_org, v_sched, v_user, false);
  perform club_schedule_gives_set(v_org, v_sched, v_user, true);
  v_res := club_schedule_trade_offer(v_org, v_sched, v_user, v_ver, v_g, v_t, 'like', 'one', null,
                                     jsonb_build_array(pg_temp.give_fx_row(0, 'offered', g1.slot, g1.ev, 10800),
                                                       pg_temp.give_fx_row(0, 'asked', t1.slot, t1.ev, 10800)), 0, true);
  if v_res->>'code' is distinct from 'switched_off' then raise exception 'COACH GIVES FIXTURE FAIL 1: like for like with only gives on (%)', v_res; end if;
  if (select version from club_schedules where id = v_sched) <> v_ver then raise exception 'COACH GIVES FIXTURE FAIL 1: a switch moved the version'; end if;
  v_ok := v_ok + 1;

  -- 2. the give's offer, and what it refuses
  v_res := club_schedule_trade_offer(v_org, v_sched, v_user, v_ver, v_g, v_t, 'give', 'one', null,
                                     jsonb_build_array(pg_temp.give_fx_row(0, 'offered', g1.slot, g1.ev, 10800),
                                                       pg_temp.give_fx_row(0, 'asked', t1.slot, t1.ev, 10800)), 10800, true);
  if v_res->>'code' is distinct from 'bad_rows' then raise exception 'COACH GIVES FIXTURE FAIL 2: a give with an asked side (%)', v_res; end if;
  v_res := club_schedule_trade_offer(v_org, v_sched, v_user, v_ver, v_g, v_t, 'give', 'one', null,
                                     jsonb_build_array(pg_temp.give_fx_row(0, 'offered', g1.slot, g1.ev, 10800)), 9999, true);
  if v_res->>'code' is distinct from 'bad_rows' then raise exception 'COACH GIVES FIXTURE FAIL 2: a figure that isn''t the rows'' (%)', v_res; end if;
  v_res := club_schedule_trade_offer(v_org, v_sched, v_user, v_ver, v_g, v_t, 'give', 'one', null,
                                     jsonb_build_array(pg_temp.give_fx_row(0, 'offered', g1.slot, g1.ev, 10800)), 0, false);
  if v_res->>'code' is distinct from 'changed' then raise exception 'COACH GIVES FIXTURE FAIL 2: read as unbilled (%)', v_res; end if;
  if exists (select 1 from club_schedule_trades where schedule_id = v_sched) then raise exception 'COACH GIVES FIXTURE FAIL 2: a refusal wrote a trade'; end if;
  v_res := club_schedule_trade_offer(v_org, v_sched, v_user, v_ver, v_g, v_t, 'give', 'weekly', 'We are away',
                                     jsonb_build_array(pg_temp.give_fx_row(0, 'offered', g1.slot, g1.ev, 10800),
                                                       pg_temp.give_fx_row(1, 'offered', g2.slot, g2.ev, 10800)), 21600, true);
  if not coalesce((v_res->>'ok')::boolean, false) then raise exception 'COACH GIVES FIXTURE FAIL 2: a weekly give (%)', v_res; end if;
  if not exists (select 1 from club_schedule_trades where id = (v_res->>'tradeId')::uuid and kind = 'give'
                   and asked_pays_cents = 21600 and billed_at_offer and cadence = 'weekly') then
    raise exception 'COACH GIVES FIXTURE FAIL 2: the give reads wrong'; end if;
  perform club_schedule_trade_withdraw(v_org, v_g, v_user, (v_res->>'tradeId')::uuid);
  v_ok := v_ok + 1;

  -- 3. a give accepted, part paid: G's Feb payment ($216.00, unpaid, unsent) takes the $108.00 credit
  v_res := club_schedule_trade_offer(v_org, v_sched, v_user, v_ver, v_g, v_t, 'give', 'one', null,
                                     jsonb_build_array(pg_temp.give_fx_row(0, 'offered', g1.slot, g1.ev, 10800)), 10800, true);
  v_trade := (v_res->>'tradeId')::uuid;
  v_money := jsonb_build_object('billed', true, 'cents', jsonb_build_object(g1.ev::text, 10800), 'today', v_today,
               'installments', jsonb_build_array(jsonb_build_object('installmentNumber', 1, 'amount', 108, 'dueDate', v_today + 20)),
               'billName', 'Winter dome, traded time', 'creditReason', 'Practice given to 13U AAA', 'requestDescription', 'Practice given: Winter dome');
  -- payments that don't add up are refused, writing nothing
  v_res := club_schedule_trade_accept(v_org, v_t, v_user, v_trade, v_ver,
             v_money || jsonb_build_object('installments', jsonb_build_array(jsonb_build_object('installmentNumber', 1, 'amount', 100, 'dueDate', v_today + 20))));
  if v_res->>'code' is distinct from 'bad_rows' or (select state from club_schedule_trades where id = v_trade) <> 'open' then
    raise exception 'COACH GIVES FIXTURE FAIL 3: payments short of the cents (%)', v_res; end if;
  v_res := club_schedule_trade_accept(v_org, v_t, v_user, v_trade, v_ver, v_money);
  if not coalesce((v_res->>'ok')::boolean, false) then raise exception 'COACH GIVES FIXTURE FAIL 3: the accept (%)', v_res; end if;
  if (v_res->'money'->>'credited')::bigint <> 10800 or (v_res->'money'->>'toPay')::bigint <> 0 then
    raise exception 'COACH GIVES FIXTURE FAIL 3: the split (%)', v_res->'money'; end if;
  v_send := (v_res->'money'->>'sendId')::uuid;
  -- the time: the taker holds it, a clean practice on it, the giver's untouched one deleted
  if exists (select 1 from club_schedule_slot_teams where slot_id = g1.slot and team_id = v_g)
     or not exists (select 1 from club_schedule_slot_teams where slot_id = g1.slot and team_id = v_t)
     or exists (select 1 from rep_team_events where id = g1.ev) then
    raise exception 'COACH GIVES FIXTURE FAIL 3: the time did not move'; end if;
  select id into v_ev from rep_team_events where club_schedule_slot_id = g1.slot and team_id = v_t and program_year_id = v_yt
     and status = 'scheduled' and location = 'CHECK dome' and location_address = 'CHECK dome Rd' and field_number = 'Field 1'
     and arrival_time is null and description is null;
  if v_ev is null or (v_res->'given'->0->>'takenEventId')::uuid is distinct from v_ev or v_res->'given'->0->>'fate' <> 'deleted' then
    raise exception 'COACH GIVES FIXTURE FAIL 3: the taker''s practice (%)', v_res->'given'; end if;
  -- the taker's new bill: on the line, its payment as sent, named, past nothing (the credit freed the line's room)
  if not exists (select 1 from rep_cost_allocations a join rep_allocation_splits s on s.allocation_id = a.id
                  join rep_allocation_installments i on i.split_id = s.id
                 where a.id = (v_res->'money'->>'allocationId')::uuid and a.source_budget_line_id = v_line
                   and a.description = 'Winter dome, traded time' and s.team_id = v_t and s.program_year_id = v_yt
                   and s.amount = 108 and i.amount = 108 and i.due_date = v_today + 20) then
    raise exception 'COACH GIVES FIXTURE FAIL 3: the taker''s bill'; end if;
  -- the credit: on G's Feb payment, latest first, its source the trade's row
  if not exists (select 1 from rep_allocation_credits c join rep_allocation_installments i on i.split_id = c.split_id
                 where c.team_id = v_g and c.amount = 108 and c.send_id = v_send and i.installment_number = 2 and i.credited_amount = 108) then
    raise exception 'COACH GIVES FIXTURE FAIL 3: the credit'; end if;
  -- the trade's money row: landed, the baseline ± the cents, U untouched, in the pool
  if not exists (select 1 from club_schedule_sends where id = v_send and kind = 'trade' and landed_at is not null
                   and (team_values->>v_g::text)::bigint = 21600 and (team_values->>v_t::text)::bigint = 32400
                   and (team_values->>v_u::text)::bigint = 10800 and (settled->v_g::text->>'credited')::bigint = 10800)
     or not ((v_res->'money'->>'allocationId')::uuid = any (club_schedule_bill_pool(v_sched)))
     or (select send_id from club_schedule_trades where id = v_trade) is distinct from v_send then
    raise exception 'COACH GIVES FIXTURE FAIL 3: the trade''s row'; end if;
  if pg_temp.give_fx_net(v_org, v_sched) <> v_net then raise exception 'COACH GIVES FIXTURE FAIL 3: the club''s total moved (%)', pg_temp.give_fx_net(v_org, v_sched); end if;
  if not exists (select 1 from club_schedule_slots where id = g1.slot and locked and moved_by_hand)
     or (select version from club_schedules where id = v_sched) <> v_ver + 1 then
    raise exception 'COACH GIVES FIXTURE FAIL 3: the slot or the version'; end if;
  v_ver := v_ver + 1;
  v_ok := v_ok + 1;

  -- 4. paid in full and marked sent: G's Jan payment marked sent, its Feb one paid — nothing to credit; the line is full
  update rep_allocation_installments i set sent_at = now(), sent_on = v_today from rep_allocation_splits s
   where s.id = i.split_id and s.allocation_id = v_alloc and s.team_id = v_g and i.installment_number = 1;
  update rep_allocation_installments i set paid_at = now() from rep_allocation_splits s
   where s.id = i.split_id and s.allocation_id = v_alloc and s.team_id = v_g and i.installment_number = 2;
  v_res := club_schedule_trade_offer(v_org, v_sched, v_user, v_ver, v_g, v_t, 'give', 'one', null,
                                     jsonb_build_array(pg_temp.give_fx_row(0, 'offered', g2.slot, g2.ev, 10800)), 10800, true);
  v_trade := (v_res->>'tradeId')::uuid;
  v_res := club_schedule_trade_accept(v_org, v_t, v_user, v_trade, v_ver, v_money || jsonb_build_object('cents', jsonb_build_object(g2.ev::text, 10800)));
  if not coalesce((v_res->>'ok')::boolean, false) then raise exception 'COACH GIVES FIXTURE FAIL 4: the accept past a full line (%)', v_res; end if;
  v_send := (v_res->'money'->>'sendId')::uuid;
  if (v_res->'money'->>'credited')::bigint <> 0 or (v_res->'money'->>'toPay')::bigint <> 10800
     or not exists (select 1 from rep_team_payment_requests where team_id = v_g and club_schedule_send_id = v_send and status = 'accepted'
                      and amount = 108 and request_type = 'charge_to_org' and money_in_meaning = 'reimbursement'
                      and program_year_id = v_yg and budget_line_id = v_line and description = 'Practice given: Winter dome') then
    raise exception 'COACH GIVES FIXTURE FAIL 4: the request (%)', v_res->'money'; end if;
  if pg_temp.give_fx_net(v_org, v_sched) <> v_net then raise exception 'COACH GIVES FIXTURE FAIL 4: the club''s total moved'; end if;
  -- mig 582 (R5): the money owed comes off the line, so a paid-up team's give leaves it at its total, not past it
  if club_line_allocated(v_line) <> (select total_amount from org_budget_lines where id = v_line) then
    raise exception 'COACH GIVES FIXTURE FAIL 4: the line''s allocated (%)', club_line_allocated(v_line); end if;
  perform set_config('app.club_money_step', 'on', true);
  update rep_team_payment_requests set status = 'approved' where club_schedule_send_id = v_send;
  if club_line_allocated(v_line) <> (select total_amount from org_budget_lines where id = v_line) then
    raise exception 'COACH GIVES FIXTURE FAIL 4: paid back stopped counting (%)', club_line_allocated(v_line); end if;
  update rep_team_payment_requests set status = 'pending' where club_schedule_send_id = v_send;
  if club_line_allocated(v_line) <> (select total_amount + 108 from org_budget_lines where id = v_line) then
    raise exception 'COACH GIVES FIXTURE FAIL 4: a waiting ask counted (%)', club_line_allocated(v_line); end if;
  update rep_team_payment_requests set status = 'accepted', club_schedule_send_id = null where club_schedule_send_id = v_send;
  if club_line_allocated(v_line) <> (select total_amount + 108 from org_budget_lines where id = v_line) then
    raise exception 'COACH GIVES FIXTURE FAIL 4: a request no schedule step raised counted (%)', club_line_allocated(v_line); end if;
  update rep_team_payment_requests set club_schedule_send_id = v_send
   where team_id = v_g and budget_line_id = v_line and status = 'accepted' and club_schedule_send_id is null;
  perform set_config('app.club_money_step', '', true);
  if coalesce(current_setting('app.club_trade_over_line', true), '') <> '' or coalesce(current_setting('app.club_money_step', true), '') <> '' then
    raise exception 'COACH GIVES FIXTURE FAIL 4: a step setting was left on'; end if;
  v_res := club_allocation_create(v_org, v_user, 'CHECK beyond the line', v_line, 'fixed', jsonb_build_array(jsonb_build_object(
    'teamId', v_u, 'programYearId', v_yu, 'amount', 50, 'splitValue', 0, 'paymentSchedule', 'standard',
    'installments', jsonb_build_array(jsonb_build_object('installmentNumber', 1, 'amount', 50, 'dueDate', v_today + 20)))));
  if v_res->>'code' is distinct from 'over_line' then raise exception 'COACH GIVES FIXTURE FAIL 4: any other bill past the line (%)', v_res; end if;
  v_ver := v_ver + 1;
  v_ok := v_ok + 1;

  -- 5. no share yet: 16U AA's first bill and its first baseline key
  v_res := club_schedule_trade_offer(v_org, v_sched, v_user, v_ver, v_g, v_v, 'give', 'one', null,
                                     jsonb_build_array(pg_temp.give_fx_row(0, 'offered', g3.slot, g3.ev, 10800)), 10800, true);
  v_trade := (v_res->>'tradeId')::uuid;
  v_res := club_schedule_trade_accept(v_org, v_v, v_user, v_trade, v_ver, v_money || jsonb_build_object('cents', jsonb_build_object(g3.ev::text, 10800)));
  if not coalesce((v_res->>'ok')::boolean, false) then raise exception 'COACH GIVES FIXTURE FAIL 5: no share yet (%)', v_res; end if;
  if not exists (select 1 from club_schedule_sends where id = (v_res->'money'->>'sendId')::uuid
                   and (team_values->>v_v::text)::bigint = 10800 and (team_values->>v_g::text)::bigint = 0)
     or not exists (select 1 from rep_allocation_splits where team_id = v_v and allocation_id = (v_res->'money'->>'allocationId')::uuid) then
    raise exception 'COACH GIVES FIXTURE FAIL 5: the first share or its baseline'; end if;
  if pg_temp.give_fx_net(v_org, v_sched) <> v_net then raise exception 'COACH GIVES FIXTURE FAIL 5: the club''s total moved'; end if;
  v_ver := v_ver + 1;
  v_ok := v_ok + 1;

  -- 6. P2: G's bills ($324.00) less what it got back ($108.00 credit + $108.00 owed + $108.00 owed) leave nothing
  v_res := club_schedule_trade_offer(v_org, v_sched, v_user, v_ver, v_g, v_t, 'give', 'one', null,
                                     jsonb_build_array(pg_temp.give_fx_row(0, 'offered', g4.slot, g4.ev, 10800)), 10800, true);
  if v_res->>'code' is distinct from 'over_cap' or (v_res->>'teamId')::uuid <> v_g then raise exception 'COACH GIVES FIXTURE FAIL 6: past the cap (%)', v_res; end if;
  v_ok := v_ok + 1;

  -- 7. unbilled: nothing moves
  insert into club_schedules (org_id, name, state, starts_on, ends_on, coach_gives_on)
    values (v_org, 'Spring field', 'final', v_today - 30, v_today + 90, true) returning id into v_free;
  select * into f1 from pg_temp.give_fx_slot(v_org, v_free, v_venue, v_g, v_yg, v_day + interval '11 days', 90, 'CHECK field');
  v_res := club_schedule_trade_offer(v_org, v_free, v_user, 1, v_g, v_t, 'give', 'one', null,
                                     jsonb_build_array(pg_temp.give_fx_row(0, 'offered', f1.slot, f1.ev, 0)), 10800, false);
  if v_res->>'code' is distinct from 'bad_rows' then raise exception 'COACH GIVES FIXTURE FAIL 7: an amount on no bill (%)', v_res; end if;
  v_res := club_schedule_trade_offer(v_org, v_free, v_user, 1, v_g, v_t, 'give', 'one', null,
                                     jsonb_build_array(pg_temp.give_fx_row(0, 'offered', f1.slot, f1.ev, 0)), 0, false);
  v_trade := (v_res->>'tradeId')::uuid;
  v_res := club_schedule_trade_accept(v_org, v_t, v_user, v_trade, 1, jsonb_build_object('billed', false));
  if not coalesce((v_res->>'ok')::boolean, false) or v_res->'money' <> 'null'::jsonb then raise exception 'COACH GIVES FIXTURE FAIL 7: the unbilled give (%)', v_res; end if;
  if exists (select 1 from club_schedule_sends where schedule_id = v_free)
     or not exists (select 1 from club_schedule_slot_teams where slot_id = f1.slot and team_id = v_t) then
    raise exception 'COACH GIVES FIXTURE FAIL 7: money moved, or the time did not'; end if;
  v_ok := v_ok + 1;

  -- 8. a closed year: a schedule billed on a line of a closed year refuses the offer
  v_res := club_fiscal_year_close(v_org, (select first_day from org_fiscal_years where id = v_old_year), v_user, v_today, '{}'::jsonb);
  if not coalesce((v_res->>'ok')::boolean, false) then raise exception 'COACH GIVES FIXTURE FAIL 8: closing the old year (%)', v_res; end if;
  insert into rep_cost_allocations (org_id, description, total_amount) values (v_org, 'CHECK old bill', 100) returning id into v_alloc;
  insert into club_schedules (org_id, name, state, starts_on, ends_on, coach_gives_on, bill_scale, allocation_id, bill_line_id, bill_plan, bill_first_due, bill_amount)
    values (v_org, 'Old dome', 'final', v_today - 30, v_today + 90, true, 120, v_alloc, v_old_line, 'one', v_today - 5, 100) returning id into v_closed;
  select * into c1 from pg_temp.give_fx_slot(v_org, v_closed, v_venue, v_g, v_yg, v_day + interval '15 days', 90, 'CHECK old');
  v_res := club_schedule_trade_offer(v_org, v_closed, v_user, 1, v_g, v_t, 'give', 'one', null,
                                     jsonb_build_array(pg_temp.give_fx_row(0, 'offered', c1.slot, c1.ev, 10800)), 10800, true);
  if v_res->>'code' is distinct from 'year_closed' then raise exception 'COACH GIVES FIXTURE FAIL 8: a closed year (%)', v_res; end if;
  v_ok := v_ok + 1;

  -- 9. the endings: a figure changed while it waited (accept), the schedule billed while it waited (sweep)
  select * into g6 from pg_temp.give_fx_slot(v_org, v_sched, v_venue, v_t, v_yt, v_day + interval '45 days', 90, 'CHECK dome');
  select version into v_ver from club_schedules where id = v_sched;
  v_res := club_schedule_trade_offer(v_org, v_sched, v_user, v_ver, v_t, v_u, 'give', 'one', null,
                                     jsonb_build_array(pg_temp.give_fx_row(0, 'offered', g6.slot, g6.ev, 10800)), 10800, true);
  v_trade := (v_res->>'tradeId')::uuid;
  v_res := club_schedule_trade_accept(v_org, v_u, v_user, v_trade, v_ver, v_money || jsonb_build_object('cents', jsonb_build_object(g6.ev::text, 12000)));
  if v_res->>'code' is distinct from 'repriced' or not (v_res->>'ended')::boolean
     or (select ended_reason from club_schedule_trades where id = v_trade) is distinct from 'repriced'
     or not exists (select 1 from club_schedule_slot_teams where slot_id = g6.slot and team_id = v_t)
     or (select send_id from club_schedule_trades where id = v_trade) is not null then
    raise exception 'COACH GIVES FIXTURE FAIL 9: re-priced at accept (%)', v_res; end if;
  select * into f1 from pg_temp.give_fx_slot(v_org, v_free, v_venue, v_u, v_yu, v_day + interval '19 days', 90, 'CHECK field');
  select version into v_ver from club_schedules where id = v_free;
  v_res := club_schedule_trade_offer(v_org, v_free, v_user, v_ver, v_u, v_g, 'give', 'one', null,
                                     jsonb_build_array(pg_temp.give_fx_row(0, 'offered', f1.slot, f1.ev, 0)), 0, false);
  v_trade := (v_res->>'tradeId')::uuid;
  insert into rep_cost_allocations (org_id, description, total_amount) values (v_org, 'CHECK late bill', 100) returning id into v_alloc;
  update club_schedules set allocation_id = v_alloc, bill_scale = 120 where id = v_free;
  v_res := club_schedule_trade_sweep(v_org, v_free);
  if (select ended_reason from club_schedule_trades where id = v_trade) is distinct from 'repriced'
     or not exists (select 1 from jsonb_array_elements(v_res) e where (e->>'tradeId')::uuid = v_trade and e->>'reason' = 'repriced') then
    raise exception 'COACH GIVES FIXTURE FAIL 9: billed while it waited (%)', v_res; end if;
  v_ok := v_ok + 1;

  -- 10. an uneven trade: T's 90 minutes ($108.00) for U's hour ($72.00) — U pays $36.00 more, T $36.00 less
  select version into v_ver from club_schedules where id = v_sched;
  v_net := pg_temp.give_fx_net(v_org, v_sched);
  v_res := club_schedule_trade_offer(v_org, v_sched, v_user, v_ver, v_t, v_u, 'uneven', 'one', null,
                                     jsonb_build_array(pg_temp.give_fx_row(0, 'offered', t1.slot, t1.ev, 10800),
                                                       pg_temp.give_fx_row(0, 'asked', u1.slot, u1.ev, 7200)), 3600, true);
  if not coalesce((v_res->>'ok')::boolean, false) then raise exception 'COACH GIVES FIXTURE FAIL 10: the uneven offer (%)', v_res; end if;
  v_trade := (v_res->>'tradeId')::uuid;
  v_res := club_schedule_trade_accept(v_org, v_u, v_user, v_trade, v_ver, v_money || jsonb_build_object(
             'cents', jsonb_build_object(t1.ev::text, 10800, u1.ev::text, 7200),
             'installments', jsonb_build_array(jsonb_build_object('installmentNumber', 1, 'amount', 36, 'dueDate', v_today + 20))));
  if not coalesce((v_res->>'ok')::boolean, false) then raise exception 'COACH GIVES FIXTURE FAIL 10: the uneven accept (%)', v_res; end if;
  if (v_res->'money'->>'payerTeamId')::uuid <> v_u or (v_res->'money'->>'payeeTeamId')::uuid <> v_t or (v_res->'money'->>'cents')::bigint <> 3600
     or (select club_schedule_slot_id from rep_team_events where id = t1.ev) <> u1.slot
     or (select club_schedule_slot_id from rep_team_events where id = u1.ev) <> t1.slot then
    raise exception 'COACH GIVES FIXTURE FAIL 10: what moved (%)', v_res; end if;
  if pg_temp.give_fx_net(v_org, v_sched) <> v_net then raise exception 'COACH GIVES FIXTURE FAIL 10: the club''s total moved'; end if;
  v_ok := v_ok + 1;

  -- 11. a leftover comes back: T's worked-on practice given to G is kept as cancelled; G gives it back and T's own row
  -- returns (the same practice, its note with it), not a second one
  select * into g6 from pg_temp.give_fx_slot(v_org, v_sched, v_venue, v_t, v_yt, v_day + interval '52 days', 90, 'CHECK dome');
  update rep_team_events set description = 'Bring pinnies' where id = g6.ev;
  select version into v_ver from club_schedules where id = v_sched;
  v_res := club_schedule_trade_offer(v_org, v_sched, v_user, v_ver, v_t, v_g, 'give', 'one', null,
                                     jsonb_build_array(pg_temp.give_fx_row(0, 'offered', g6.slot, g6.ev, 10800)), 10800, true);
  v_trade := (v_res->>'tradeId')::uuid;
  v_res := club_schedule_trade_accept(v_org, v_g, v_user, v_trade, v_ver, v_money || jsonb_build_object('cents', jsonb_build_object(g6.ev::text, 10800)));
  if not coalesce((v_res->>'ok')::boolean, false) or v_res->'given'->0->>'fate' <> 'cancelled'
     or (select status from rep_team_events where id = g6.ev) <> 'cancelled' then
    raise exception 'COACH GIVES FIXTURE FAIL 11: the give out (%)', v_res; end if;
  v_ev := (v_res->'given'->0->>'takenEventId')::uuid;
  v_ver := v_ver + 1;
  v_res := club_schedule_trade_offer(v_org, v_sched, v_user, v_ver, v_g, v_t, 'give', 'one', null,
                                     jsonb_build_array(pg_temp.give_fx_row(0, 'offered', g6.slot, v_ev, 10800)), 10800, true);
  if not coalesce((v_res->>'ok')::boolean, false) then raise exception 'COACH GIVES FIXTURE FAIL 11: the give back (%)', v_res; end if;
  v_trade := (v_res->>'tradeId')::uuid;
  v_res := club_schedule_trade_accept(v_org, v_t, v_user, v_trade, v_ver, v_money || jsonb_build_object('cents', jsonb_build_object(v_ev::text, 10800)));
  if not coalesce((v_res->>'ok')::boolean, false) then raise exception 'COACH GIVES FIXTURE FAIL 11: the accept back (%)', v_res; end if;
  if (v_res->'given'->0->>'takenEventId')::uuid is distinct from g6.ev
     or not exists (select 1 from rep_team_events where id = g6.ev and status = 'scheduled' and description = 'Bring pinnies')
     or (select count(*) from rep_team_events where club_schedule_slot_id = g6.slot and team_id = v_t) <> 1 then
    raise exception 'COACH GIVES FIXTURE FAIL 11: the leftover did not come back (%)', v_res->'given'; end if;
  v_ok := v_ok + 1;

  -- 12. each switch ends its own offers only; a trade's row never holds a send back; only a send's kinds are claimed
  v_ver := v_ver + 1;
  perform club_schedule_trades_set(v_org, v_sched, v_user, true);
  select * into f1 from pg_temp.give_fx_slot(v_org, v_sched, v_venue, v_u, v_yu, v_day + interval '60 days', 90, 'CHECK dome');
  select * into c1 from pg_temp.give_fx_slot(v_org, v_sched, v_venue, v_v, v_yv, v_day + interval '61 days', 90, 'CHECK dome');
  select version into v_ver from club_schedules where id = v_sched;
  v_res := club_schedule_trade_offer(v_org, v_sched, v_user, v_ver, v_u, v_v, 'like', 'one', null,
                                     jsonb_build_array(pg_temp.give_fx_row(0, 'offered', f1.slot, f1.ev, 10800),
                                                       pg_temp.give_fx_row(0, 'asked', c1.slot, c1.ev, 10800)), 0, true);
  if not coalesce((v_res->>'ok')::boolean, false) then raise exception 'COACH GIVES FIXTURE FAIL 12: the like offer (%)', v_res; end if;
  v_trade := (v_res->>'tradeId')::uuid;
  select * into g3 from pg_temp.give_fx_slot(v_org, v_sched, v_venue, v_t, v_yt, v_day + interval '62 days', 90, 'CHECK dome');
  select version into v_ver from club_schedules where id = v_sched;
  v_res := club_schedule_trade_offer(v_org, v_sched, v_user, v_ver, v_t, v_u, 'give', 'one', null,
                                     jsonb_build_array(pg_temp.give_fx_row(0, 'offered', g3.slot, g3.ev, 10800)), 10800, true);
  if not coalesce((v_res->>'ok')::boolean, false) then raise exception 'COACH GIVES FIXTURE FAIL 12: the give offer (%)', v_res; end if;
  v_res := club_schedule_gives_set(v_org, v_sched, v_user, false);
  if jsonb_array_length(v_res->'ended') <> 1 or (select state from club_schedule_trades where id = v_trade) <> 'open' then
    raise exception 'COACH GIVES FIXTURE FAIL 12: gives off (%)', v_res; end if;
  v_res := club_schedule_trades_set(v_org, v_sched, v_user, false);
  if jsonb_array_length(v_res->'ended') <> 1 or (select ended_reason from club_schedule_trades where id = v_trade) <> 'switched_off' then
    raise exception 'COACH GIVES FIXTURE FAIL 12: trades off (%)', v_res; end if;
  v_res := club_schedule_send_claim(v_org, v_sched, v_user, 'changes', null);
  if not coalesce((v_res->>'ok')::boolean, false) then raise exception 'COACH GIVES FIXTURE FAIL 12: a trade held a send back (%)', v_res; end if;
  v_res := club_schedule_send_claim(v_org, v_free, v_user, 'trade', null);
  if v_res->>'code' is distinct from 'bad_kind' then raise exception 'COACH GIVES FIXTURE FAIL 12: a claim of a trade (%)', v_res; end if;
  v_ok := v_ok + 1;

  -- 13. the trim: three more teams, each billed a cent or three short of two $108.00 practices (a share is rounded once,
  -- its slots each on their own), on a schedule of its own billed with no budget line.
  insert into rep_teams (org_id, name, slug) values (v_org, '12U A', 'give-fx-w-' || substr(md5(random()::text), 1, 6)) returning id into v_w;
  insert into rep_teams (org_id, name, slug) values (v_org, '12U B', 'give-fx-x-' || substr(md5(random()::text), 1, 6)) returning id into v_x;
  insert into rep_teams (org_id, name, slug) values (v_org, '12U C', 'give-fx-y-' || substr(md5(random()::text), 1, 6)) returning id into v_y;
  insert into rep_program_years (team_id, org_id, name, year, status) values (v_w, v_org, '2027 Season', 2027, 'active') returning id into v_yw;
  insert into rep_program_years (team_id, org_id, name, year, status) values (v_x, v_org, '2027 Season', 2027, 'active') returning id into v_yx;
  insert into rep_program_years (team_id, org_id, name, year, status) values (v_y, v_org, '2027 Season', 2027, 'active') returning id into v_yy;
  v_res := club_allocation_create(v_org, v_user, 'CHECK trim bill', null, 'time', jsonb_build_array(
    jsonb_build_object('teamId', v_w, 'programYearId', v_yw, 'amount', 215.99, 'splitValue', 3, 'paymentSchedule', 'standard',
      'installments', jsonb_build_array(jsonb_build_object('installmentNumber', 1, 'amount', 215.99, 'dueDate', v_today + 20))),
    jsonb_build_object('teamId', v_x, 'programYearId', v_yx, 'amount', 215.97, 'splitValue', 3, 'paymentSchedule', 'standard',
      'installments', jsonb_build_array(jsonb_build_object('installmentNumber', 1, 'amount', 215.97, 'dueDate', v_today + 20))),
    jsonb_build_object('teamId', v_y, 'programYearId', v_yy, 'amount', 215.99, 'splitValue', 3, 'paymentSchedule', 'standard',
      'installments', jsonb_build_array(jsonb_build_object('installmentNumber', 1, 'amount', 215.99, 'dueDate', v_today + 20)))));
  if not coalesce((v_res->>'ok')::boolean, false) then raise exception 'COACH GIVES FIXTURE FAIL 13: the bill (%)', v_res; end if;
  v_alloc := (v_res->>'allocationId')::uuid;
  insert into club_schedules (org_id, name, state, starts_on, ends_on, coach_gives_on, bill_scale, allocation_id, bill_plan, bill_first_due, bill_amount)
    values (v_org, 'CHECK trim', 'final', v_today - 30, v_today + 150, true, 120, v_alloc, 'one', v_today + 20, 647.95) returning id into v_trim;
  insert into club_schedule_sends (org_id, schedule_id, kind, sent_at, landed_at, team_values, allocation_id)
    values (v_org, v_trim, 'final', now() - interval '20 days', now() - interval '20 days',
            -- (12U A's baseline sits two cents above its bill, so the full figure shows on it past the floor at 0)
            jsonb_build_object(v_w::text, 21601, v_x::text, 21597, v_y::text, 21599), v_alloc);
  select * into w1 from pg_temp.give_fx_slot(v_org, v_trim, v_venue, v_w, v_yw, v_day + interval '70 days', 90, 'CHECK trim');
  select * into w2 from pg_temp.give_fx_slot(v_org, v_trim, v_venue, v_w, v_yw, v_day + interval '77 days', 90, 'CHECK trim');
  select version into v_ver from club_schedules where id = v_trim;
  v_net := pg_temp.give_fx_net(v_org, v_trim);
  v_money := v_money || jsonb_build_object('cents', jsonb_build_object(w1.ev::text, 10800, w2.ev::text, 10800));
  v_ask := jsonb_build_array(pg_temp.give_fx_row(0, 'offered', w1.slot, w1.ev, 10800), pg_temp.give_fx_row(1, 'offered', w2.slot, w2.ev, 10800));
  v_res := club_schedule_trade_offer(v_org, v_trim, v_user, v_ver, v_w, v_t, 'give', 'weekly', null, v_ask, 21600, true);
  if v_res->>'code' is distinct from 'over_cap' then raise exception 'COACH GIVES FIXTURE FAIL 13: untrimmed past the room (%)', v_res; end if;
  v_res := club_schedule_trade_offer(v_org, v_trim, v_user, v_ver, v_w, v_t, 'give', 'weekly', null, v_ask, 21598, true);
  if v_res->>'code' is distinct from 'changed' then raise exception 'COACH GIVES FIXTURE FAIL 13: under the room (%)', v_res; end if;
  v_res := club_schedule_trade_offer(v_org, v_trim, v_user, v_ver, v_w, v_t, 'give', 'weekly', null, v_ask, 21597, true);
  if v_res->>'code' is distinct from 'bad_rows' then raise exception 'COACH GIVES FIXTURE FAIL 13: trimmed by more than a cent a row (%)', v_res; end if;
  v_res := club_schedule_trade_offer(v_org, v_trim, v_user, v_ver, v_w, v_t, 'give', 'weekly', null, v_ask, 21601, true);
  if v_res->>'code' is distinct from 'bad_rows' then raise exception 'COACH GIVES FIXTURE FAIL 13: more than the rows (%)', v_res; end if;
  v_res := club_schedule_trade_offer(v_org, v_trim, v_user, v_ver, v_w, v_t, 'give', 'weekly', null, v_ask, -21599, true);
  if v_res->>'code' is distinct from 'bad_rows' then raise exception 'COACH GIVES FIXTURE FAIL 13: the wrong way round (%)', v_res; end if;
  v_res := club_schedule_trade_offer(v_org, v_trim, v_user, v_ver, v_w, v_t, 'give', 'weekly', null, v_ask, 21599, true);
  if not coalesce((v_res->>'ok')::boolean, false) then raise exception 'COACH GIVES FIXTURE FAIL 13: the trimmed offer (%)', v_res; end if;
  v_trade := (v_res->>'tradeId')::uuid;
  if (select asked_pays_cents from club_schedule_trades where id = v_trade) <> 21599
     or (select sum(cents) from club_schedule_trade_slots where trade_id = v_trade) <> 21600 then
    raise exception 'COACH GIVES FIXTURE FAIL 13: the figure or the rows'; end if;
  v_res := club_schedule_trade_accept(v_org, v_t, v_user, v_trade, v_ver, v_money || jsonb_build_object(
             'installments', jsonb_build_array(jsonb_build_object('installmentNumber', 1, 'amount', 216, 'dueDate', v_today + 20))));
  if v_res->>'code' is distinct from 'bad_rows' or (select state from club_schedule_trades where id = v_trade) <> 'open' then
    raise exception 'COACH GIVES FIXTURE FAIL 13: payments untrimmed (%)', v_res; end if;
  v_res := club_schedule_trade_accept(v_org, v_t, v_user, v_trade, v_ver, v_money || jsonb_build_object(
             'installments', jsonb_build_array(jsonb_build_object('installmentNumber', 1, 'amount', 215.99, 'dueDate', v_today + 20))));
  if not coalesce((v_res->>'ok')::boolean, false) then raise exception 'COACH GIVES FIXTURE FAIL 13: the trimmed accept (%)', v_res; end if;
  v_send := (v_res->'money'->>'sendId')::uuid;
  if (v_res->'money'->>'cents')::bigint <> 21599 or (v_res->'money'->>'credited')::bigint <> 21599 or (v_res->'money'->>'toPay')::bigint <> 0
     or not exists (select 1 from rep_allocation_splits where allocation_id = (v_res->'money'->>'allocationId')::uuid and team_id = v_t and amount = 215.99)
     or not exists (select 1 from club_schedule_sends where id = v_send
                      and (team_values->>v_w::text)::bigint = 1          -- 21601 less the rows' 21600, not the money's 21599
                      and (team_values->>v_t::text)::bigint = 21599      -- the money billed, not the rows' 21600
                      and (billed->>v_t::text)::bigint = 21599)          -- the money, trimmed
     or club_hand_back_room(v_org, v_trim, v_w, null) <> 0 then
    raise exception 'COACH GIVES FIXTURE FAIL 13: what moved (%)', v_res->'money'; end if;
  if pg_temp.give_fx_net(v_org, v_trim) <> v_net then raise exception 'COACH GIVES FIXTURE FAIL 13: the club''s total moved'; end if;
  v_ok := v_ok + 1;

  -- 14. too large: 12U B is three cents short on two rows
  select * into x1 from pg_temp.give_fx_slot(v_org, v_trim, v_venue, v_x, v_yx, v_day + interval '71 days', 90, 'CHECK trim');
  select * into x2 from pg_temp.give_fx_slot(v_org, v_trim, v_venue, v_x, v_yx, v_day + interval '78 days', 90, 'CHECK trim');
  select version into v_ver from club_schedules where id = v_trim;
  v_ask := jsonb_build_array(pg_temp.give_fx_row(0, 'offered', x1.slot, x1.ev, 10800), pg_temp.give_fx_row(1, 'offered', x2.slot, x2.ev, 10800));
  v_res := club_schedule_trade_offer(v_org, v_trim, v_user, v_ver, v_x, v_u, 'give', 'weekly', null, v_ask, 21600, true);
  if v_res->>'code' is distinct from 'over_cap' or (v_res->>'teamId')::uuid <> v_x then raise exception 'COACH GIVES FIXTURE FAIL 14: too large (%)', v_res; end if;
  v_res := club_schedule_trade_offer(v_org, v_trim, v_user, v_ver, v_x, v_u, 'give', 'weekly', null, v_ask, 21597, true);
  if v_res->>'code' is distinct from 'bad_rows' then raise exception 'COACH GIVES FIXTURE FAIL 14: its trim (%)', v_res; end if;
  if exists (select 1 from club_schedule_trades where offering_team_id = v_x) then raise exception 'COACH GIVES FIXTURE FAIL 14: a refusal wrote'; end if;
  v_ok := v_ok + 1;

  -- 15. the room falls while it waits: 12U C asks one cent back on a practice outside the offer
  select * into y1 from pg_temp.give_fx_slot(v_org, v_trim, v_venue, v_y, v_yy, v_day + interval '72 days', 90, 'CHECK trim');
  select * into y2 from pg_temp.give_fx_slot(v_org, v_trim, v_venue, v_y, v_yy, v_day + interval '79 days', 90, 'CHECK trim');
  select * into y3 from pg_temp.give_fx_slot(v_org, v_trim, v_venue, v_y, v_yy, v_day + interval '86 days', 90, 'CHECK trim');
  select version into v_ver from club_schedules where id = v_trim;
  v_ask := jsonb_build_array(pg_temp.give_fx_row(0, 'offered', y1.slot, y1.ev, 10800), pg_temp.give_fx_row(1, 'offered', y2.slot, y2.ev, 10800));
  v_res := club_schedule_trade_offer(v_org, v_trim, v_user, v_ver, v_y, v_u, 'give', 'weekly', null, v_ask, 21599, true);
  if not coalesce((v_res->>'ok')::boolean, false) then raise exception 'COACH GIVES FIXTURE FAIL 15: the offer (%)', v_res; end if;
  v_trade := (v_res->>'tradeId')::uuid;
  v_res := club_hand_back_ask(v_org, v_trim, v_y, v_user, 'one', jsonb_build_array(pg_temp.give_fx_row(0, 'offered', y3.slot, y3.ev, 1)),
                              jsonb_build_object('programYearId', v_yy, 'description', 'CHECK ask'));
  if not coalesce((v_res->>'ok')::boolean, false) then raise exception 'COACH GIVES FIXTURE FAIL 15: the ask (%)', v_res; end if;
  -- an ask on a practice OUTSIDE the offer ends nothing
  perform club_schedule_trade_sweep(v_org, v_trim);
  if (select state from club_schedule_trades where id = v_trade) <> 'open' then raise exception 'COACH GIVES FIXTURE FAIL 15: an ask elsewhere ended it'; end if;
  select version into v_ver from club_schedules where id = v_trim;
  v_res := club_schedule_trade_accept(v_org, v_u, v_user, v_trade, v_ver, v_money || jsonb_build_object(
             'cents', jsonb_build_object(y1.ev::text, 10800, y2.ev::text, 10800),
             'installments', jsonb_build_array(jsonb_build_object('installmentNumber', 1, 'amount', 215.99, 'dueDate', v_today + 20))));
  if v_res->>'code' is distinct from 'over_cap' or (select state from club_schedule_trades where id = v_trade) <> 'open'
     or not exists (select 1 from club_schedule_slot_teams where slot_id = y1.slot and team_id = v_y)
     or exists (select 1 from rep_allocation_credits where team_id = v_y) then
    raise exception 'COACH GIVES FIXTURE FAIL 15: the room fell (%)', v_res; end if;
  perform club_schedule_trade_withdraw(v_org, v_y, v_user, v_trade);
  v_ok := v_ok + 1;

  -- 16. the team asked (13U AAA, billed on this schedule only by the trade above) asks money back for its practice in one
  -- offer and hands back its practice in another: neither step refuses it, and the sweep ends each offer
  perform club_schedule_trades_set(v_org, v_trim, v_user, true);
  select * into x3 from pg_temp.give_fx_slot(v_org, v_trim, v_venue, v_x, v_yx, v_day + interval '93 days', 90, 'CHECK trim');
  select * into s1 from pg_temp.give_fx_slot(v_org, v_trim, v_venue, v_t, v_yt, v_day + interval '94 days', 90, 'CHECK trim');
  select * into x4 from pg_temp.give_fx_slot(v_org, v_trim, v_venue, v_x, v_yx, v_day + interval '100 days', 90, 'CHECK trim');
  select * into s2 from pg_temp.give_fx_slot(v_org, v_trim, v_venue, v_t, v_yt, v_day + interval '101 days', 90, 'CHECK trim');
  select version into v_ver from club_schedules where id = v_trim;
  v_res := club_schedule_trade_offer(v_org, v_trim, v_user, v_ver, v_x, v_t, 'like', 'one', null,
             jsonb_build_array(pg_temp.give_fx_row(0, 'offered', x3.slot, x3.ev, 10800), pg_temp.give_fx_row(0, 'asked', s1.slot, s1.ev, 10800)), 0, true);
  if not coalesce((v_res->>'ok')::boolean, false) then raise exception 'COACH GIVES FIXTURE FAIL 16: the first offer (%)', v_res; end if;
  v_trade := (v_res->>'tradeId')::uuid;
  v_res := club_schedule_trade_offer(v_org, v_trim, v_user, v_ver, v_x, v_t, 'like', 'one', null,
             jsonb_build_array(pg_temp.give_fx_row(0, 'offered', x4.slot, x4.ev, 10800), pg_temp.give_fx_row(0, 'asked', s2.slot, s2.ev, 10800)), 0, true);
  if not coalesce((v_res->>'ok')::boolean, false) then raise exception 'COACH GIVES FIXTURE FAIL 16: the second offer (%)', v_res; end if;
  v_trade2 := (v_res->>'tradeId')::uuid;
  perform club_schedule_trade_sweep(v_org, v_trim);
  if (select count(*) from club_schedule_trades where id in (v_trade, v_trade2) and state = 'open') <> 2 then
    raise exception 'COACH GIVES FIXTURE FAIL 16: ended before anything happened'; end if;
  v_res := club_hand_back_ask(v_org, v_trim, v_t, v_user, 'one', jsonb_build_array(pg_temp.give_fx_row(0, 'offered', s1.slot, s1.ev, 100)),
                              jsonb_build_object('programYearId', v_yt, 'description', 'CHECK ask'));
  if not coalesce((v_res->>'ok')::boolean, false) then raise exception 'COACH GIVES FIXTURE FAIL 16: the asked team''s ask (%)', v_res; end if;
  v_res := club_schedule_trade_sweep(v_org, v_trim);
  if (select ended_reason from club_schedule_trades where id = v_trade) is distinct from 'club_changed'
     or (select state from club_schedule_trades where id = v_trade2) <> 'open'
     or exists (select 1 from club_schedule_trade_slots where trade_id = v_trade and is_open) then
    raise exception 'COACH GIVES FIXTURE FAIL 16: the money ask did not end its offer alone (%)', v_res; end if;
  v_res := club_schedule_hand_back(v_org, v_t, v_user, v_trim, 'one', jsonb_build_array(pg_temp.give_fx_row(0, 'offered', s2.slot, s2.ev, 10800)));
  if not coalesce((v_res->>'ok')::boolean, false) or jsonb_array_length(v_res->'slots') <> 1 then
    raise exception 'COACH GIVES FIXTURE FAIL 16: the asked team''s hand back (%)', v_res; end if;
  perform club_schedule_trade_sweep(v_org, v_trim);
  if (select ended_reason from club_schedule_trades where id = v_trade2) is distinct from 'club_changed' then
    raise exception 'COACH GIVES FIXTURE FAIL 16: the hand back did not end its offer'; end if;
  v_ok := v_ok + 1;

  -- 17. the old year was closed in step 8; money filed on its line before and after that close
  declare
    v_shut timestamptz; v_base numeric; v_req uuid; v_hb uuid;
  begin
    select closed_at into v_shut from org_fiscal_years where id = v_old_year;
    if v_shut is null then raise exception 'COACH GIVES FIXTURE FAIL 17: the old year isn''t closed'; end if;
    v_base := club_line_allocated(v_old_line);
    perform set_config('app.club_money_step', 'on', true);
    insert into rep_team_payment_requests (org_id, team_id, program_year_id, request_type, amount, description, status,
                                           money_in_meaning, budget_line_id, created_by, club_schedule_send_id, created_at)
      values (v_org, v_g, v_yg, 'charge_to_org', 7, 'CHECK after the close', 'accepted', 'reimbursement', v_old_line, v_user,
              v_send, v_shut + interval '1 minute') returning id into v_req;
    if club_line_allocated(v_old_line) <> v_base then
      raise exception 'COACH GIVES FIXTURE FAIL 17: owed after the close counted (%)', club_line_allocated(v_old_line); end if;
    update rep_team_payment_requests set created_at = v_shut - interval '1 minute' where id = v_req;
    if club_line_allocated(v_old_line) <> v_base - 7 then
      raise exception 'COACH GIVES FIXTURE FAIL 17: owed before the close did not count (%)', club_line_allocated(v_old_line); end if;
    -- a hand-back: asked before the close, accepted after it
    v_hb := (v_ask->>'handBackId')::uuid;
    if v_hb is null then select club_hand_back_id into v_hb from rep_team_payment_requests where org_id = v_org and club_hand_back_id is not null limit 1; end if;
    if v_hb is null then raise exception 'COACH GIVES FIXTURE FAIL 17: no hand-back to read'; end if;
    update club_schedule_hand_backs set state = 'accepted', closed_by = v_user, closed_at = v_shut + interval '1 minute',
           accepted_cents = 500, credited_cents = 0, to_pay_cents = 500 where id = v_hb;
    update rep_team_payment_requests set status = 'accepted', amount = 5, budget_line_id = v_old_line, created_at = v_shut - interval '1 day'
     where club_hand_back_id = v_hb;
    if club_line_allocated(v_old_line) <> v_base - 7 then
      raise exception 'COACH GIVES FIXTURE FAIL 17: accepted after the close counted (%)', club_line_allocated(v_old_line); end if;
    update club_schedule_hand_backs set closed_at = v_shut - interval '1 minute' where id = v_hb;
    if club_line_allocated(v_old_line) <> v_base - 12 then
      raise exception 'COACH GIVES FIXTURE FAIL 17: accepted before the close did not count (%)', club_line_allocated(v_old_line); end if;
    perform set_config('app.club_money_step', '', true);
    v_ok := v_ok + 1;
  end;

  -- 18. Send the changes takes more from 13U AAA than it was ever billed: only what it was billed comes back
  declare
    v_room bigint; v_run uuid; v_back bigint; v_pass integer;
  begin
    v_room := club_hand_back_room(v_org, v_sched, v_t, null);
    if v_room <= 0 then raise exception 'COACH GIVES FIXTURE FAIL 18: nothing billed to give back'; end if;
    for v_pass in 1..2 loop
      insert into club_schedule_sends (org_id, schedule_id, kind, sent_by) values (v_org, v_sched, 'changes', v_user) returning id into v_run;
      select version into v_ver from club_schedules where id = v_sched;
      v_res := club_schedule_apply_changes(v_org, v_sched, v_user, v_ver, '[]'::jsonb, '[]'::jsonb, '{}'::uuid[], null, v_run,
                 jsonb_build_object('teamValues', '{}'::jsonb, 'today', v_today),
                 jsonb_build_array(jsonb_build_object('teamId', v_t, 'cents', v_room + 50000, 'reason', 'CHECK lost',
                   'request', jsonb_build_object('programYearId', v_yt, 'description', 'CHECK lost', 'budgetLineId', v_line))));
      if not coalesce((v_res->>'ok')::boolean, false) then raise exception 'COACH GIVES FIXTURE FAIL 18: the send (%)', v_res; end if;
      v_back := coalesce((select round(sum(amount) * 100)::bigint from rep_allocation_credits where send_id = v_run), 0)
              + coalesce((select round(sum(amount) * 100)::bigint from rep_team_payment_requests where club_schedule_send_id = v_run), 0);
      if v_back <> (case when v_pass = 1 then v_room else 0 end) then
        raise exception 'COACH GIVES FIXTURE FAIL 18: pass % gave back % of a room of %', v_pass, v_back, v_room; end if;
      if club_hand_back_room(v_org, v_sched, v_t, null) <> 0 then raise exception 'COACH GIVES FIXTURE FAIL 18: room left'; end if;
    end loop;
    v_ok := v_ok + 1;
  end;

  raise exception 'COACH GIVES FIXTURE OK: %/18', v_ok;
end;
$fixture$;
