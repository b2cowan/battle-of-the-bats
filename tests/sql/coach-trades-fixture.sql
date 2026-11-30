-- coach-trades-fixture.sql — Coaches trade practices like for like (mig 567; plan
-- docs/projects/active/SCHEDULE_FIELDS_SAME_TIME_TRADES_PLAN.md, Stage 4 Session 4B).
--
-- DEV ONLY. Run:  node scripts/db-query.mjs --dev -f tests/sql/coach-trades-fixture.sql
-- ONE DO block that ENDS BY RAISING: 'COACH TRADES FIXTURE OK: n/n' on success, 'COACH TRADES FIXTURE FAIL …' at the first
-- broken rule. Either way the raise rolls back every row it wrote. (The pair maker is a pg_temp function: it lives only for
-- this connection.)
--
--   1. the switch is off to start: an offer is refused (`switched_off`);
--   2. an offer records the trade (lapses at its first practice; the note kept); the same slot in a second offer is refused
--      (`in_a_trade`), and the one-open index refuses it even past the function;
--   3. an accept on an old version is refused (`changed`) and writes nothing;
--   4. the accept: holders swap, each practice moves in place (slot, time, place, the place's words, the arrival keeping its
--      lead), both slots locked and moved by hand, the version +1, changed_since_sent LEFT ALONE (on stays on, off stays
--      off), the trade accepted with its note blanked and its rows closed; a weekly trade moves every week;
--   5. refusals, each writing nothing: the receiving team busy (a game), a waiting money-back ask (case 1), a time the
--      receiving team handed back and still pays for, landed or accepted (case 3), the receiving team's own leftover
--      practice (fact 2), the receiving team already holding the slot;
--   6. case 2: the giving team's landed hand-back on the slot it gives is closed by the accept, with an older accepted
--      record behind it (owner 2026-11-29, "A"), and one of another slot is not;
--   7. withdraw and decline close the trade and blank the note; only the right team can;
--   8. the accept ends a trade whose practice the club moved even behind a week that would refuse; the sweep ends one
--      (`club_changed`) and one that lapsed; the switch going off ends the open ones (`switched_off`) and keeps a trade
--      already made. (Also: the arrival maths, uncounted.)

create or replace function pg_temp.trade_fx_pair(p_org uuid, p_sched uuid, p_venue uuid,
                                                 p_team_a uuid, p_year_a uuid, p_team_b uuid, p_year_b uuid, p_at timestamptz,
                                                 out slot_a uuid, out slot_b uuid, out ev_a uuid, out ev_b uuid)
language plpgsql as $$
begin
  insert into club_schedule_slots (org_id, schedule_id, org_venue_id, starts_at, ends_at)
    values (p_org, p_sched, p_venue, p_at, p_at + interval '90 minutes') returning id into slot_a;
  insert into club_schedule_slots (org_id, schedule_id, org_venue_id, starts_at, ends_at)
    values (p_org, p_sched, p_venue, p_at + interval '2 hours', p_at + interval '210 minutes') returning id into slot_b;
  insert into club_schedule_slot_teams (slot_id, team_id, org_id) values (slot_a, p_team_a, p_org), (slot_b, p_team_b, p_org);
  insert into rep_team_events (program_year_id, team_id, org_id, event_type, name, starts_at, ends_at, org_venue_id,
                               club_schedule_slot_id, location, field_number, arrival_time)
    values (p_year_a, p_team_a, p_org, 'practice', 'Practice', p_at, p_at + interval '90 minutes', p_venue, slot_a,
            'CHECK Kinsmen', 'A', to_char((p_at - interval '30 minutes') at time zone 'America/Toronto', 'HH24:MI'))
    returning id into ev_a;
  insert into rep_team_events (program_year_id, team_id, org_id, event_type, name, starts_at, ends_at, org_venue_id,
                               club_schedule_slot_id, location, field_number)
    values (p_year_b, p_team_b, p_org, 'practice', 'Practice', p_at + interval '2 hours', p_at + interval '210 minutes',
            p_venue, slot_b, 'CHECK Kinsmen north', 'B')
    returning id into ev_b;
end;
$$;

-- A refusal wrote nothing: the trade still open with its rows open, both practices on their own slots, each slot held by
-- its own team only, the version where it was.
create or replace function pg_temp.trade_fx_untouched(p_trade uuid, p_sched uuid, p_ver integer,
                                                      p_slot_a uuid, p_ev_a uuid, p_team_a uuid, p_slot_b uuid, p_ev_b uuid, p_team_b uuid)
returns boolean
language sql as $$
  select exists (select 1 from club_schedule_trades where id = p_trade and state = 'open')
     and not exists (select 1 from club_schedule_trade_slots where trade_id = p_trade and not is_open)
     and (select club_schedule_slot_id from rep_team_events where id = p_ev_a) = p_slot_a
     and (select club_schedule_slot_id from rep_team_events where id = p_ev_b) = p_slot_b
     and exists (select 1 from club_schedule_slot_teams where slot_id = p_slot_a and team_id = p_team_a)
     and exists (select 1 from club_schedule_slot_teams where slot_id = p_slot_b and team_id = p_team_b)
     and not exists (select 1 from club_schedule_slot_teams where slot_id = p_slot_a and team_id = p_team_b)
     and not exists (select 1 from club_schedule_slot_teams where slot_id = p_slot_b and team_id = p_team_a)
     and (select version from club_schedules where id = p_sched) = p_ver;
$$;

do $fixture$
declare
  v_org uuid; v_venue uuid; v_a uuid; v_b uuid; v_ya uuid; v_yb uuid; v_sched uuid; v_user uuid;
  v_at timestamptz := date_trunc('day', now()) + interval '10 days 22 hours';   -- 17:00 or 18:00 Toronto, ten days out
  p record; q record; w1 record;
  v_res jsonb; v_trade uuid; v_trade2 uuid; v_ver integer; v_code text; v_n integer; v_txt text; v_hb uuid; v_hb2 uuid; v_hb3 uuid; v_hb4 uuid;
  v_ok integer := 0;
  rows_of jsonb;
begin
  select id into v_user from auth.users order by created_at limit 1;
  insert into organizations(name, slug, plan_id) values ('CHECK trades', 'check-trades-' || substr(md5(random()::text), 1, 10), 'club')
    returning id into v_org;
  insert into org_venues(org_id, name) values (v_org, 'CHECK Kinsmen') returning id into v_venue;
  insert into rep_teams (org_id, name, slug) values (v_org, '11U AA', 'trade-fx-a-' || substr(md5(random()::text), 1, 6)) returning id into v_a;
  insert into rep_teams (org_id, name, slug) values (v_org, '11U A', 'trade-fx-b-' || substr(md5(random()::text), 1, 6)) returning id into v_b;
  insert into rep_program_years (team_id, org_id, name, year, status) values (v_a, v_org, '2027 Season', 2027, 'active') returning id into v_ya;
  insert into rep_program_years (team_id, org_id, name, year, status) values (v_b, v_org, '2027 Season', 2027, 'active') returning id into v_yb;
  insert into club_schedules(org_id, name, state, starts_on, ends_on)
    values (v_org, 'Fall practices', 'final', (now() - interval '30 days')::date, (now() + interval '90 days')::date)
    returning id into v_sched;
  select * into p from pg_temp.trade_fx_pair(v_org, v_sched, v_venue, v_a, v_ya, v_b, v_yb, v_at);
  rows_of := jsonb_build_array(
    jsonb_build_object('week', 0, 'side', 'offered', 'slotId', p.slot_a, 'eventId', p.ev_a, 'startsAt', v_at,
                       'endsAt', v_at + interval '90 minutes', 'slotTeams', 1, 'pricedMinutes', 90, 'cents', 4500),
    jsonb_build_object('week', 0, 'side', 'asked', 'slotId', p.slot_b, 'eventId', p.ev_b, 'startsAt', v_at + interval '2 hours',
                       'endsAt', v_at + interval '210 minutes', 'slotTeams', 1, 'pricedMinutes', 90, 'cents', 4500));
  select version into v_ver from club_schedules where id = v_sched;

  -- 1. off to start
  v_res := club_schedule_trade_offer(v_org, v_sched, v_user, v_ver, v_a, v_b, 'like', 'one', 'Our pitcher has school', rows_of, 0, false);
  if v_res->>'code' is distinct from 'switched_off' then raise exception 'COACH TRADES FIXTURE FAIL 1: an offer with trades off (%)', v_res; end if;
  if (select coach_trades_on from club_schedules where id = v_sched) then raise exception 'COACH TRADES FIXTURE FAIL 1: the switch starts on'; end if;
  v_ok := v_ok + 1;

  -- 2. the offer, and one open trade per slot
  v_res := club_schedule_trades_set(v_org, v_sched, v_user, true);
  if not (v_res->>'ok')::boolean then raise exception 'COACH TRADES FIXTURE FAIL 2: the switch (%)', v_res; end if;
  if (select version from club_schedules where id = v_sched) <> v_ver then raise exception 'COACH TRADES FIXTURE FAIL 2: the switch moved the version'; end if;
  v_res := club_schedule_trade_offer(v_org, v_sched, v_user, v_ver, v_a, v_b, 'like', 'one', '  Our pitcher has school  ', rows_of, 0, false);
  if not coalesce((v_res->>'ok')::boolean, false) then raise exception 'COACH TRADES FIXTURE FAIL 2: the offer (%)', v_res; end if;
  v_trade := (v_res->>'tradeId')::uuid;
  select note into v_txt from club_schedule_trades where id = v_trade and state = 'open' and lapses_at = v_at;
  if v_txt is distinct from 'Our pitcher has school' then raise exception 'COACH TRADES FIXTURE FAIL 2: the trade reads %', v_txt; end if;
  v_res := club_schedule_trade_offer(v_org, v_sched, v_user, v_ver, v_b, v_a, 'like', 'one', null, jsonb_build_array(rows_of->1 || '{"side":"offered"}', rows_of->0 || '{"side":"asked"}'), 0, false);
  if v_res->>'code' is distinct from 'in_a_trade' then raise exception 'COACH TRADES FIXTURE FAIL 2: a slot in two open trades (%)', v_res; end if;
  begin
    insert into club_schedule_trades (org_id, schedule_id, offering_team_id, asked_team_id, cadence, lapses_at)
      values (v_org, v_sched, v_b, v_a, 'one', v_at) returning id into v_trade2;
    insert into club_schedule_trade_slots (trade_id, org_id, week, side, team_id, slot_id, event_id, starts_at, ends_at, slot_teams, priced_minutes, cents)
      values (v_trade2, v_org, 0, 'offered', v_b, p.slot_b, gen_random_uuid(), v_at, v_at + interval '1 hour', 1, 0, 0);
    v_code := 'wrote';
  exception when unique_violation then v_code := 'refused'; end;
  if v_code <> 'refused' then raise exception 'COACH TRADES FIXTURE FAIL 2: the one-open index let a slot in twice'; end if;
  v_ok := v_ok + 1;

  -- 3. an old version
  v_res := club_schedule_trade_accept(v_org, v_b, v_user, v_trade, v_ver - 1, null);
  if v_res->>'code' is distinct from 'changed' then raise exception 'COACH TRADES FIXTURE FAIL 3: an old version (%)', v_res; end if;
  if not pg_temp.trade_fx_untouched(v_trade, v_sched, v_ver, p.slot_a, p.ev_a, v_a, p.slot_b, p.ev_b, v_b) then raise exception 'COACH TRADES FIXTURE FAIL 3: it wrote'; end if;
  -- …and the wrong team
  v_res := club_schedule_trade_accept(v_org, v_a, v_user, v_trade, v_ver, null);
  if v_res->>'code' is distinct from 'not_found' then raise exception 'COACH TRADES FIXTURE FAIL 3: the offering team accepted (%)', v_res; end if;
  v_ok := v_ok + 1;

  -- 4. the accept (changed_since_sent ON here, OFF for the weekly one: the accept leaves it either way)
  update club_schedules set changed_since_sent = true where id = v_sched;
  v_res := club_schedule_trade_accept(v_org, v_b, v_user, v_trade, v_ver, null);
  if not coalesce((v_res->>'ok')::boolean, false) then raise exception 'COACH TRADES FIXTURE FAIL 4: the accept (%)', v_res; end if;
  if not exists (select 1 from club_schedule_slot_teams where slot_id = p.slot_a and team_id = v_b)
     or not exists (select 1 from club_schedule_slot_teams where slot_id = p.slot_b and team_id = v_a)
     or (select count(*) from club_schedule_slot_teams where slot_id in (p.slot_a, p.slot_b)) <> 2 then
    raise exception 'COACH TRADES FIXTURE FAIL 4: the holders did not swap';
  end if;
  select * into q from rep_team_events where id = p.ev_a;
  if q.club_schedule_slot_id <> p.slot_b or q.starts_at <> v_at + interval '2 hours' or q.field_number is distinct from 'B'
     or q.location is distinct from 'CHECK Kinsmen north'
     or q.arrival_time is distinct from to_char((v_at + interval '90 minutes') at time zone 'America/Toronto', 'HH24:MI') then
    raise exception 'COACH TRADES FIXTURE FAIL 4: 11U AA''s practice reads % % % %', q.club_schedule_slot_id, q.starts_at, q.field_number, q.arrival_time;
  end if;
  select * into q from rep_team_events where id = p.ev_b;
  if q.club_schedule_slot_id <> p.slot_a or q.starts_at <> v_at or q.field_number is distinct from 'A'
     or q.location is distinct from 'CHECK Kinsmen' or q.arrival_time is not null then
    raise exception 'COACH TRADES FIXTURE FAIL 4: 11U A''s practice reads % % % %', q.club_schedule_slot_id, q.starts_at, q.field_number, q.arrival_time;
  end if;
  if exists (select 1 from club_schedule_slots where id in (p.slot_a, p.slot_b) and not (locked and moved_by_hand)) then
    raise exception 'COACH TRADES FIXTURE FAIL 4: a traded slot is not kept as a hand move';
  end if;
  if (select version from club_schedules where id = v_sched) <> v_ver + 1 or not (select changed_since_sent from club_schedules where id = v_sched) then
    raise exception 'COACH TRADES FIXTURE FAIL 4: the version or changed_since_sent';
  end if;
  if not exists (select 1 from club_schedule_trades where id = v_trade and state = 'accepted' and note is null and closed_by = v_user)
     or exists (select 1 from club_schedule_trade_slots where trade_id = v_trade and is_open) then
    raise exception 'COACH TRADES FIXTURE FAIL 4: the trade record';
  end if;
  if jsonb_array_length(v_res->'moved') <> 2 then raise exception 'COACH TRADES FIXTURE FAIL 4: moved %', v_res->'moved'; end if;
  v_ver := v_ver + 1;
  -- a weekly trade: two weeks, both moved
  select * into w1 from pg_temp.trade_fx_pair(v_org, v_sched, v_venue, v_a, v_ya, v_b, v_yb, v_at + interval '7 days');
  select * into q from pg_temp.trade_fx_pair(v_org, v_sched, v_venue, v_a, v_ya, v_b, v_yb, v_at + interval '14 days');
  v_res := club_schedule_trade_offer(v_org, v_sched, v_user, v_ver, v_a, v_b, 'like', 'weekly', null, jsonb_build_array(
    jsonb_build_object('week', 0, 'side', 'offered', 'slotId', w1.slot_a, 'eventId', w1.ev_a, 'startsAt', v_at + interval '7 days', 'endsAt', v_at + interval '7 days 90 minutes', 'slotTeams', 1),
    jsonb_build_object('week', 0, 'side', 'asked', 'slotId', w1.slot_b, 'eventId', w1.ev_b, 'startsAt', v_at + interval '7 days 2 hours', 'endsAt', v_at + interval '7 days 210 minutes', 'slotTeams', 1),
    jsonb_build_object('week', 1, 'side', 'offered', 'slotId', q.slot_a, 'eventId', q.ev_a, 'startsAt', v_at + interval '14 days', 'endsAt', v_at + interval '14 days 90 minutes', 'slotTeams', 1),
    jsonb_build_object('week', 1, 'side', 'asked', 'slotId', q.slot_b, 'eventId', q.ev_b, 'startsAt', v_at + interval '14 days 2 hours', 'endsAt', v_at + interval '14 days 210 minutes', 'slotTeams', 1)), 0, false);
  if not coalesce((v_res->>'ok')::boolean, false) then raise exception 'COACH TRADES FIXTURE FAIL 4: the weekly offer (%)', v_res; end if;
  update club_schedules set changed_since_sent = false where id = v_sched;
  v_res := club_schedule_trade_accept(v_org, v_b, v_user, (v_res->>'tradeId')::uuid, v_ver, null);
  if not coalesce((v_res->>'ok')::boolean, false) or jsonb_array_length(v_res->'moved') <> 4 then raise exception 'COACH TRADES FIXTURE FAIL 4: the weekly accept (%)', v_res; end if;
  if (select changed_since_sent from club_schedules where id = v_sched) then raise exception 'COACH TRADES FIXTURE FAIL 4: the weekly accept set changed_since_sent'; end if;
  if (select club_schedule_slot_id from rep_team_events where id = q.ev_a) <> q.slot_b then raise exception 'COACH TRADES FIXTURE FAIL 4: week 1 did not move'; end if;
  v_ver := v_ver + 1;
  v_ok := v_ok + 1;

  -- 5. refusals, each writing nothing
  -- 5a. busy: 11U A has a game at 11U AA's time
  select * into p from pg_temp.trade_fx_pair(v_org, v_sched, v_venue, v_a, v_ya, v_b, v_yb, v_at + interval '21 days');
  rows_of := jsonb_build_array(
    jsonb_build_object('week', 0, 'side', 'offered', 'slotId', p.slot_a, 'eventId', p.ev_a, 'startsAt', v_at + interval '21 days', 'endsAt', v_at + interval '21 days 90 minutes', 'slotTeams', 1),
    jsonb_build_object('week', 0, 'side', 'asked', 'slotId', p.slot_b, 'eventId', p.ev_b, 'startsAt', v_at + interval '21 days 2 hours', 'endsAt', v_at + interval '21 days 210 minutes', 'slotTeams', 1));
  v_res := club_schedule_trade_offer(v_org, v_sched, v_user, v_ver, v_a, v_b, 'like', 'one', null, rows_of, 0, false);
  v_trade := (v_res->>'tradeId')::uuid;
  insert into rep_team_events (program_year_id, team_id, org_id, event_type, name, starts_at)
    values (v_yb, v_b, v_org, 'league_game', 'CHECK game', v_at + interval '21 days 30 minutes');
  v_res := club_schedule_trade_accept(v_org, v_b, v_user, v_trade, v_ver, null);
  if v_res->>'code' is distinct from 'busy' then raise exception 'COACH TRADES FIXTURE FAIL 5a: busy (%)', v_res; end if;
  if not pg_temp.trade_fx_untouched(v_trade, v_sched, v_ver, p.slot_a, p.ev_a, v_a, p.slot_b, p.ev_b, v_b) then raise exception 'COACH TRADES FIXTURE FAIL 5a: it wrote'; end if;
  delete from rep_team_events where name = 'CHECK game' and org_id = v_org;
  -- 5b. case 1: a waiting money-back ask on 11U A's slot
  insert into club_schedule_hand_backs (org_id, schedule_id, team_id, scope, state, asked_cents) values (v_org, v_sched, v_b, 'one', 'waiting', 4500) returning id into v_hb;
  insert into club_schedule_hand_back_slots (hand_back_id, org_id, slot_id, starts_at, ends_at, priced_minutes, cents, waiting)
    values (v_hb, v_org, p.slot_b, v_at + interval '21 days 2 hours', v_at + interval '21 days 210 minutes', 90, 4500, true);
  v_res := club_schedule_trade_accept(v_org, v_b, v_user, v_trade, v_ver, null);
  if v_res->>'code' is distinct from 'waiting_ask' then raise exception 'COACH TRADES FIXTURE FAIL 5b: a waiting ask (%)', v_res; end if;
  if not pg_temp.trade_fx_untouched(v_trade, v_sched, v_ver, p.slot_a, p.ev_a, v_a, p.slot_b, p.ev_b, v_b) then raise exception 'COACH TRADES FIXTURE FAIL 5b: it wrote'; end if;
  delete from club_schedule_hand_backs where id = v_hb;
  -- 5c. case 3: 11U A handed 11U AA's slot back once (landed) and still pays for it
  insert into club_schedule_hand_backs (org_id, schedule_id, team_id, scope, state) values (v_org, v_sched, v_b, 'one', 'landed') returning id into v_hb;
  insert into club_schedule_hand_back_slots (hand_back_id, org_id, slot_id, starts_at, ends_at, priced_minutes, cents, handed_back)
    values (v_hb, v_org, p.slot_a, v_at + interval '21 days', v_at + interval '21 days 90 minutes', 90, 4500, true);
  v_res := club_schedule_trade_accept(v_org, v_b, v_user, v_trade, v_ver, null);
  if v_res->>'code' is distinct from 'handed_back' then raise exception 'COACH TRADES FIXTURE FAIL 5c: case 3 (%)', v_res; end if;
  if not pg_temp.trade_fx_untouched(v_trade, v_sched, v_ver, p.slot_a, p.ev_a, v_a, p.slot_b, p.ev_b, v_b) then raise exception 'COACH TRADES FIXTURE FAIL 5c: it wrote'; end if;
  -- …and an ACCEPTED one (its money settled: added back always)
  update club_schedule_hand_backs set state = 'accepted', asked_cents = 4500, accepted_cents = 4500, credited_cents = 4500,
                                      to_pay_cents = 0, closed_at = now() where id = v_hb;
  v_res := club_schedule_trade_accept(v_org, v_b, v_user, v_trade, v_ver, null);
  if v_res->>'code' is distinct from 'handed_back' then raise exception 'COACH TRADES FIXTURE FAIL 5c: case 3, accepted (%)', v_res; end if;
  delete from club_schedule_hand_backs where id = v_hb;
  -- 5d. fact 2: 11U A's own cancelled practice is still on 11U AA's slot
  insert into rep_team_events (program_year_id, team_id, org_id, event_type, name, starts_at, ends_at, status, club_schedule_slot_id)
    values (v_yb, v_b, v_org, 'practice', 'CHECK leftover', v_at + interval '21 days', v_at + interval '21 days 90 minutes', 'cancelled', p.slot_a);
  v_res := club_schedule_trade_accept(v_org, v_b, v_user, v_trade, v_ver, null);
  if v_res->>'code' is distinct from 'leftover' then raise exception 'COACH TRADES FIXTURE FAIL 5d: fact 2 (%)', v_res; end if;
  if not pg_temp.trade_fx_untouched(v_trade, v_sched, v_ver, p.slot_a, p.ev_a, v_a, p.slot_b, p.ev_b, v_b) then raise exception 'COACH TRADES FIXTURE FAIL 5d: it wrote'; end if;
  delete from rep_team_events where name = 'CHECK leftover' and org_id = v_org;
  -- 5e. 11U A already holds 11U AA's slot (the holder count as offered): refused as leftover, never a second holder row
  insert into club_schedule_slot_teams (slot_id, team_id, org_id) values (p.slot_a, v_b, v_org);
  update club_schedule_trade_slots set slot_teams = 2 where trade_id = v_trade and slot_id = p.slot_a;
  v_res := club_schedule_trade_accept(v_org, v_b, v_user, v_trade, v_ver, null);
  if v_res->>'code' is distinct from 'leftover' then raise exception 'COACH TRADES FIXTURE FAIL 5e: already a holder (%)', v_res; end if;
  delete from club_schedule_slot_teams where slot_id = p.slot_a and team_id = v_b;
  update club_schedule_trade_slots set slot_teams = 1 where trade_id = v_trade and slot_id = p.slot_a;
  if not exists (select 1 from club_schedule_trades where id = v_trade and state = 'open') then raise exception 'COACH TRADES FIXTURE FAIL 5: a refusal closed the trade'; end if;
  v_ok := v_ok + 1;

  -- 6. case 2: 11U AA handed its slot back (landed) and was given it again; the accept closes that record
  insert into club_schedule_hand_backs (org_id, schedule_id, team_id, scope, state) values (v_org, v_sched, v_a, 'one', 'landed') returning id into v_hb;
  insert into club_schedule_hand_back_slots (hand_back_id, org_id, slot_id, starts_at, ends_at, priced_minutes, cents, handed_back)
    values (v_hb, v_org, p.slot_a, v_at + interval '21 days', v_at + interval '21 days 90 minutes', 90, 4500, true);
  update club_schedule_slots set handed_back_team_id = v_a, handed_back_at = now() where id = p.slot_a;
  -- …behind it, an OLDER accepted record of 11U AA's on the same slot (money back, given back, handed back again): closed
  -- too (owner 2026-11-29, case 2 "A"), or closing the landed one would uncover it to the bill
  insert into club_schedule_hand_backs (org_id, schedule_id, team_id, scope, state, asked_cents, accepted_cents, credited_cents,
                                        to_pay_cents, asked_at, closed_at)
    values (v_org, v_sched, v_a, 'one', 'accepted', 4500, 4500, 4500, 0, now() - interval '3 days', now() - interval '2 days')
    returning id into v_hb3;
  insert into club_schedule_hand_back_slots (hand_back_id, org_id, slot_id, starts_at, ends_at, priced_minutes, cents, handed_back)
    values (v_hb3, v_org, p.slot_a, v_at + interval '21 days', v_at + interval '21 days 90 minutes', 90, 4500, true);
  -- …and one NEWER than the landed one (Session 4E's /review): the measure counts it, before the trade and after, so it
  -- must stay open
  insert into club_schedule_hand_backs (org_id, schedule_id, team_id, scope, state, asked_cents, accepted_cents, credited_cents,
                                        to_pay_cents, asked_at, closed_at)
    values (v_org, v_sched, v_a, 'one', 'accepted', 4500, 4500, 4500, 0, now() + interval '1 hour', now() + interval '2 hours')
    returning id into v_hb4;
  insert into club_schedule_hand_back_slots (hand_back_id, org_id, slot_id, starts_at, ends_at, priced_minutes, cents, handed_back)
    values (v_hb4, v_org, p.slot_a, v_at + interval '21 days', v_at + interval '21 days 90 minutes', 90, 4500, true);
  -- …and a record the accept must NOT close: 11U AA's landed hand-back of a slot not in the trade
  insert into club_schedule_hand_backs (org_id, schedule_id, team_id, scope, state) values (v_org, v_sched, v_a, 'one', 'landed') returning id into v_hb2;
  insert into club_schedule_hand_back_slots (hand_back_id, org_id, slot_id, starts_at, ends_at, priced_minutes, cents, handed_back)
    values (v_hb2, v_org, w1.slot_a, v_at + interval '7 days', v_at + interval '7 days 90 minutes', 90, 4500, true);
  v_res := club_schedule_trade_accept(v_org, v_b, v_user, v_trade, v_ver, null);
  if not coalesce((v_res->>'ok')::boolean, false) then raise exception 'COACH TRADES FIXTURE FAIL 6: the accept (%)', v_res; end if;
  if exists (select 1 from club_schedule_hand_back_slots where hand_back_id = v_hb and handed_back)
     or (select handed_back_team_id from club_schedule_slots where id = p.slot_a) is not null then
    raise exception 'COACH TRADES FIXTURE FAIL 6: the giving team''s hand-back is still counted';
  end if;
  if exists (select 1 from club_schedule_hand_back_slots where hand_back_id = v_hb3 and handed_back) then
    raise exception 'COACH TRADES FIXTURE FAIL 6: the older accepted record behind the landed one is still counted';
  end if;
  if not exists (select 1 from club_schedule_hand_back_slots where hand_back_id = v_hb4 and handed_back) then
    raise exception 'COACH TRADES FIXTURE FAIL 6: an accepted record newer than the landed one was closed';
  end if;
  if not exists (select 1 from club_schedule_hand_back_slots where hand_back_id = v_hb2 and handed_back) then
    raise exception 'COACH TRADES FIXTURE FAIL 6: a hand-back of a slot not in the trade was closed';
  end if;
  v_ver := v_ver + 1;
  v_ok := v_ok + 1;

  -- 7. withdraw and decline
  select * into p from pg_temp.trade_fx_pair(v_org, v_sched, v_venue, v_a, v_ya, v_b, v_yb, v_at + interval '28 days');
  rows_of := jsonb_build_array(
    jsonb_build_object('week', 0, 'side', 'offered', 'slotId', p.slot_a, 'eventId', p.ev_a, 'startsAt', v_at + interval '28 days', 'endsAt', v_at + interval '28 days 90 minutes', 'slotTeams', 1),
    jsonb_build_object('week', 0, 'side', 'asked', 'slotId', p.slot_b, 'eventId', p.ev_b, 'startsAt', v_at + interval '28 days 2 hours', 'endsAt', v_at + interval '28 days 210 minutes', 'slotTeams', 1));
  v_trade := (club_schedule_trade_offer(v_org, v_sched, v_user, v_ver, v_a, v_b, 'like', 'one', 'A note', rows_of, 0, false)->>'tradeId')::uuid;
  if club_schedule_trade_withdraw(v_org, v_b, v_user, v_trade)->>'code' is distinct from 'not_found' then raise exception 'COACH TRADES FIXTURE FAIL 7: the asked team withdrew'; end if;
  v_res := club_schedule_trade_withdraw(v_org, v_a, v_user, v_trade);
  if not exists (select 1 from club_schedule_trades where id = v_trade and state = 'withdrawn' and note is null) then raise exception 'COACH TRADES FIXTURE FAIL 7: withdraw (%)', v_res; end if;
  v_trade := (club_schedule_trade_offer(v_org, v_sched, v_user, v_ver, v_a, v_b, 'like', 'one', 'A note', rows_of, 0, false)->>'tradeId')::uuid;
  if v_trade is null then raise exception 'COACH TRADES FIXTURE FAIL 7: a withdrawn trade still holds its slots'; end if;
  if club_schedule_trade_decline(v_org, v_a, v_user, v_trade)->>'code' is distinct from 'not_found' then raise exception 'COACH TRADES FIXTURE FAIL 7: the offering team declined'; end if;
  v_res := club_schedule_trade_decline(v_org, v_b, v_user, v_trade);
  if not exists (select 1 from club_schedule_trades where id = v_trade and state = 'declined' and note is null) then raise exception 'COACH TRADES FIXTURE FAIL 7: decline (%)', v_res; end if;
  v_ok := v_ok + 1;

  -- 8. endings
  -- 8a. the accept ends a trade whose practice moved even when another check of the trade would refuse first (11U AA busy
  --     at 11U A's time; the club moved 11U AA's slot)
  v_trade := (club_schedule_trade_offer(v_org, v_sched, v_user, v_ver, v_a, v_b, 'like', 'one', null, rows_of, 0, false)->>'tradeId')::uuid;
  insert into rep_team_events (program_year_id, team_id, org_id, event_type, name, starts_at)
    values (v_ya, v_a, v_org, 'league_game', 'CHECK game', v_at + interval '28 days 2 hours 30 minutes');
  update club_schedule_slots set starts_at = starts_at + interval '30 minutes' where id = p.slot_a;
  v_res := club_schedule_trade_accept(v_org, v_b, v_user, v_trade, v_ver, null);
  if v_res->>'code' is distinct from 'practice_changed' or not coalesce((v_res->>'ended')::boolean, false)
     or not exists (select 1 from club_schedule_trades where id = v_trade and state = 'ended' and ended_reason = 'club_changed') then
    raise exception 'COACH TRADES FIXTURE FAIL 8a: a moved practice behind a busy week (%)', v_res;
  end if;
  update club_schedule_slots set starts_at = starts_at - interval '30 minutes' where id = p.slot_a;
  delete from rep_team_events where name = 'CHECK game' and org_id = v_org;
  v_trade := (club_schedule_trade_offer(v_org, v_sched, v_user, v_ver, v_a, v_b, 'like', 'one', null, rows_of, 0, false)->>'tradeId')::uuid;
  update club_schedule_slots set starts_at = starts_at + interval '30 minutes' where id = p.slot_b;   -- the club moves 11U A's time
  v_res := club_schedule_trade_sweep(v_org, v_sched);
  if not exists (select 1 from club_schedule_trades where id = v_trade and state = 'ended' and ended_reason = 'club_changed')
     or jsonb_array_length(v_res) <> 1 then raise exception 'COACH TRADES FIXTURE FAIL 8: a moved practice (%)', v_res; end if;
  update club_schedule_slots set starts_at = starts_at - interval '30 minutes' where id = p.slot_b;
  v_trade := (club_schedule_trade_offer(v_org, v_sched, v_user, v_ver, v_a, v_b, 'like', 'one', null, rows_of, 0, false)->>'tradeId')::uuid;
  update club_schedule_trades set lapses_at = now() - interval '1 minute' where id = v_trade;
  perform club_schedule_trade_sweep(v_org, null);   -- this club only: the dev database is shared
  if not exists (select 1 from club_schedule_trades where id = v_trade and state = 'ended' and ended_reason = 'lapsed') then raise exception 'COACH TRADES FIXTURE FAIL 8: a lapse'; end if;
  v_trade := (club_schedule_trade_offer(v_org, v_sched, v_user, v_ver, v_a, v_b, 'like', 'one', null, rows_of, 0, false)->>'tradeId')::uuid;
  v_res := club_schedule_trades_set(v_org, v_sched, v_user, false);
  if jsonb_array_length(v_res->'ended') <> 1
     or not exists (select 1 from club_schedule_trades where id = v_trade and state = 'ended' and ended_reason = 'switched_off')
     or (select count(*) from club_schedule_trades where schedule_id = v_sched and state = 'accepted') <> 3 then
    raise exception 'COACH TRADES FIXTURE FAIL 8: the switch off (%)', v_res;
  end if;
  v_ok := v_ok + 1;

  -- arrival maths: a lead past midnight clears, a non-clock stays
  if club_trade_arrival('00:30', timestamptz '2027-10-01 01:00-04', timestamptz '2027-10-01 00:15-04') is not null
     or club_trade_arrival('call the coach', v_at, v_at) <> 'call the coach' then
    raise exception 'COACH TRADES FIXTURE FAIL arrival';
  end if;

  raise exception 'COACH TRADES FIXTURE OK: %/8', v_ok;
end;
$fixture$;
