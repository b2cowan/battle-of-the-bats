-- 619_a_cancelled_practice_can_still_be_passed_on.sql
--
-- Scheduling simplicity pass, Session B close, C1 (build prompt docs/projects/active/SCHEDULING_SIMPLICITY_PASS_BUILD_PROMPT.md,
-- "⚖ Ruled 2026-12-08, after the build", C1; owner: "1. go with recommendation"). /dba read 2026-12-08.
--
-- The ruling: a practice on the club's time that its coach cancelled can still be HANDED BACK (with or without a money
-- ask) or GIVEN, so the field doesn't sit empty. It is NOT traded: a trade swaps two times both teams mean to use.
--
-- What refused it (live definitions read on dev 2026-12-08, not the files):
--   · club_schedule_hand_back and club_hand_back_ask (migs 328/330): the practice had to be `status <> 'cancelled'`;
--   · club_hand_back_events: skipped a slot whose practice was cancelled, so the money ask's Accept handed nothing back;
--   · club_hand_back_accept and club_hand_back_sweep: counted only slots whose practice was not cancelled;
--   · club_schedule_trade_row_stands (mig 574), shared by the offer, its accept and the sweep for trades AND gives:
--     `status = 'scheduled'`.
--
-- What changes:
--   1. club_schedule_hand_back_slots.cancelled_before (new, false by default): the practice was already cancelled when the
--      slot was handed back. Take it back (mig 330) put EVERY cancelled practice on a slot back to scheduled; now one the
--      coach cancelled first comes back cancelled, only the time returns. Its result gains `kept` (those slots), so the app
--      tells families "back on" only for the others.
--   2. club_hand_back_events hands back a cancelled practice too: the time leaves the team, the practice is left as it is
--      and is NOT counted in `cancelled` (it was off already; nobody is told again). Its result gains `kept`, which the
--      hand-back and the money ask's Accept write to cancelled_before (Accept returns it too, so the app tells nobody again).
--   3. The hand-back, the money ask, its Accept and the daily ask sweep read a cancelled practice as the team's.
--   4. club_schedule_trade_row_stands gains `p_give boolean default false`: a give also takes a cancelled practice, a trade
--      never does. The offer, its accept and the trade sweep pass `kind = 'give'`. The 7-argument version is dropped.
--   5. A give's accept leaves the giver's cancelled practice cancelled ('kept') instead of club_practice_retire, which
--      deletes an untouched one; its families were told it is off. The taker gets a live practice as before.
--
-- Every function re-created here pins search_path = public, pg_temp (Findings #57/#58/#65) and re-states its privileges
-- as before (server only: service_role). Adds ONE column (the drift gate sees it). Idempotent.

alter table public.club_schedule_hand_back_slots
  add column if not exists cancelled_before boolean not null default false;
comment on column public.club_schedule_hand_back_slots.cancelled_before is
  'The team''s practice on this slot was already cancelled by its coach when the slot was handed back (mig 619). Take it back returns the time and leaves the practice cancelled.';

-- The row check gains its give flag (default false: every trade keeps refusing a cancelled practice).
drop function if exists public.club_schedule_trade_row_stands(uuid, uuid, uuid, uuid, timestamptz, timestamptz, integer);

-- ── club_hand_back_events ──
CREATE OR REPLACE FUNCTION public.club_hand_back_events(p_org uuid, p_team uuid, p_actor uuid, p_slots uuid[])
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_slot    uuid;
  v_event   uuid;
  v_status  text;
  v_done    uuid[] := '{}';
  v_kept    uuid[] := '{}';
  v_cancel  integer := 0;
begin
  foreach v_slot in array coalesce(p_slots, '{}'::uuid[]) loop
    -- mig 619 (C1): a practice the coach cancelled hands back too, so the field doesn't sit empty. A live one is read first.
    select e.id, e.status into v_event, v_status from rep_team_events e
     where e.org_id = p_org and e.team_id = p_team and e.club_schedule_slot_id = v_slot
     order by (e.status = 'cancelled'), e.id
     limit 1;
    if not found then continue; end if;
    delete from club_schedule_slot_teams where slot_id = v_slot and team_id = p_team;
    update club_schedule_slots set handed_back_at = now(), handed_back_by = p_actor, handed_back_team_id = p_team,
                                   updated_at = now()
     where id = v_slot;
    if v_status = 'cancelled' then
      -- Already off: nothing moves, and it is not counted as cancelled here. The caller marks its row cancelled_before, so
      -- Take it back returns the time and leaves the practice cancelled.
      v_kept := v_kept || v_slot;
    else
      -- ⚖ Kept, never deleted (Ask 10): the coach's record of what the team gave back, and where it is taken back from.
      update rep_team_events set status = 'cancelled', updated_at = now() where id = v_event;
      v_cancel := v_cancel + 1;
    end if;
    v_done := v_done || v_slot;
  end loop;
  return jsonb_build_object('slots', to_jsonb(v_done), 'cancelled', v_cancel, 'deleted', 0, 'kept', to_jsonb(v_kept));
end;
$function$;

revoke all on function public.club_hand_back_events(uuid, uuid, uuid, uuid[]) from public, anon, authenticated;
grant execute on function public.club_hand_back_events(uuid, uuid, uuid, uuid[]) to service_role;

-- ── club_schedule_hand_back ──
CREATE OR REPLACE FUNCTION public.club_schedule_hand_back(p_org uuid, p_team uuid, p_actor uuid, p_schedule uuid, p_scope text, p_slots jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_s        club_schedules%rowtype;
  v_row      jsonb;
  v_keep     jsonb := '[]'::jsonb;
  v_slots    uuid[] := '{}';
  v_res      jsonb;
  v_hb       uuid;
begin
  select * into v_s from club_schedules where id = p_schedule and org_id = p_org for update;
  if not found or v_s.state <> 'final' then return jsonb_build_object('ok', false, 'code', 'not_the_clubs'); end if;
  -- Read again under the schedule's lock: a send or an edit that held it may have moved the practice, removed its slot
  -- or retired it while this waited (/review 2026-10-11).
  for v_row in select * from jsonb_array_elements(coalesce(p_slots, '[]'::jsonb)) loop
    if exists (select 1 from rep_team_events e join club_schedule_slots sl on sl.id = e.club_schedule_slot_id
                where e.id = (v_row->>'eventId')::uuid and e.org_id = p_org and e.team_id = p_team  -- mig 619: cancelled too (C1)
                  and sl.id = (v_row->>'slotId')::uuid and sl.schedule_id = p_schedule and sl.removed_at is null
                  and sl.starts_at > now()
                  and exists (select 1 from club_schedule_slot_teams st where st.slot_id = sl.id and st.team_id = p_team))
       and not exists (select 1 from club_schedule_hand_back_slots w where w.slot_id = (v_row->>'slotId')::uuid and w.waiting) then
      v_keep := v_keep || jsonb_build_array(v_row);
      v_slots := v_slots || (v_row->>'slotId')::uuid;
    end if;
  end loop;
  if cardinality(v_slots) = 0 then
    return jsonb_build_object('ok', true, 'slots', '[]'::jsonb, 'cancelled', 0, 'deleted', 0, 'handBackId', null);
  end if;

  v_res := club_hand_back_events(p_org, p_team, p_actor, v_slots);
  insert into club_schedule_hand_backs (org_id, schedule_id, team_id, scope, state, asked_by)
  values (p_org, p_schedule, p_team, p_scope, 'landed', p_actor)
  returning id into v_hb;
  insert into club_schedule_hand_back_slots (hand_back_id, org_id, slot_id, event_id, starts_at, ends_at, priced_minutes, cents, handed_back,
                                             cancelled_before)
  select v_hb, p_org, (k->>'slotId')::uuid, (k->>'eventId')::uuid, (k->>'startsAt')::timestamptz, (k->>'endsAt')::timestamptz,
         coalesce((k->>'pricedMinutes')::numeric, 0), coalesce((k->>'cents')::bigint, 0),
         (k->>'slotId')::uuid = any (select jsonb_array_elements_text(v_res->'slots')::uuid),
         (k->>'slotId')::uuid = any (select jsonb_array_elements_text(coalesce(v_res->'kept', '[]'::jsonb))::uuid)
    from jsonb_array_elements(v_keep) k;
  -- The page's edits act on the version they read; the slots changed. Never Changed since sent (Ask 9).
  update club_schedules set version = version + 1, updated_at = now() where id = p_schedule;
  return jsonb_build_object('ok', true, 'slots', v_res->'slots', 'cancelled', v_res->'cancelled', 'deleted', v_res->'deleted',
                            'handBackId', v_hb, 'kept', coalesce(v_res->'kept', '[]'::jsonb));
end;
$function$;

revoke all on function public.club_schedule_hand_back(uuid, uuid, uuid, uuid, text, jsonb) from public, anon, authenticated;
grant execute on function public.club_schedule_hand_back(uuid, uuid, uuid, uuid, text, jsonb) to service_role;

-- ── club_hand_back_ask ──
CREATE OR REPLACE FUNCTION public.club_hand_back_ask(p_org uuid, p_schedule uuid, p_team uuid, p_actor uuid, p_scope text, p_slots jsonb, p_request jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_s      club_schedules%rowtype;
  v_row    jsonb;
  v_cents  bigint := 0;
  v_room   bigint;
  v_hb     uuid;
  v_req    uuid;
begin
  select * into v_s from club_schedules where id = p_schedule and org_id = p_org for update;
  if not found or v_s.state <> 'final' then return jsonb_build_object('ok', false, 'code', 'not_final'); end if;
  if jsonb_array_length(coalesce(p_slots, '[]'::jsonb)) = 0 then return jsonb_build_object('ok', false, 'code', 'nothing'); end if;
  for v_row in select * from jsonb_array_elements(p_slots) loop
    if not exists (select 1 from rep_team_events e
                     join club_schedule_slots sl on sl.id = e.club_schedule_slot_id
                     join club_schedule_slot_teams st on st.slot_id = sl.id and st.team_id = p_team
                    where e.id = (v_row->>'eventId')::uuid and e.org_id = p_org and e.team_id = p_team  -- mig 619: cancelled too (C1)
                      and sl.id = (v_row->>'slotId')::uuid and sl.schedule_id = p_schedule and sl.removed_at is null
                      and sl.starts_at > now())
       or exists (select 1 from club_schedule_hand_back_slots w where w.slot_id = (v_row->>'slotId')::uuid and w.waiting) then
      return jsonb_build_object('ok', false, 'code', 'changed');
    end if;
    v_cents := v_cents + coalesce((v_row->>'cents')::bigint, 0);
  end loop;
  if v_cents <= 0 then return jsonb_build_object('ok', false, 'code', 'nothing'); end if;
  v_room := club_hand_back_room(p_org, p_schedule, p_team, null);
  if v_cents > v_room then return jsonb_build_object('ok', false, 'code', 'over_room', 'room', v_room); end if;
  if not exists (select 1 from rep_program_years where id = nullif(p_request->>'programYearId', '')::uuid
                                                  and team_id = p_team and org_id = p_org) then
    return jsonb_build_object('ok', false, 'code', 'changed');
  end if;

  perform set_config('app.club_money_step', 'on', true);
  insert into club_schedule_hand_backs (org_id, schedule_id, team_id, scope, state, asked_cents, asked_by)
  values (p_org, p_schedule, p_team, p_scope, 'waiting', v_cents, p_actor)
  returning id into v_hb;
  insert into club_schedule_hand_back_slots (hand_back_id, org_id, slot_id, event_id, starts_at, ends_at, priced_minutes, cents, waiting)
  select v_hb, p_org, (k->>'slotId')::uuid, (k->>'eventId')::uuid, (k->>'startsAt')::timestamptz, (k->>'endsAt')::timestamptz,
         coalesce((k->>'pricedMinutes')::numeric, 0), coalesce((k->>'cents')::bigint, 0), true
    from jsonb_array_elements(p_slots) k;
  insert into rep_team_payment_requests (org_id, team_id, program_year_id, request_type, amount, description, status,
                                         money_in_meaning, budget_item_id, budget_category_id, budget_line_id, created_by,
                                         club_hand_back_id)
  values (p_org, p_team, (p_request->>'programYearId')::uuid, 'charge_to_org', v_cents / 100.0,
          left(btrim(p_request->>'description'), 500), 'pending', 'reimbursement',
          nullif(p_request->>'budgetItemId', '')::uuid, nullif(p_request->>'budgetCategoryId', '')::uuid,
          nullif(p_request->>'budgetLineId', '')::uuid, p_actor, v_hb)
  returning id into v_req;
  perform set_config('app.club_money_step', '', true);
  return jsonb_build_object('ok', true, 'handBackId', v_hb, 'requestId', v_req, 'cents', v_cents);
end;
$function$;

revoke all on function public.club_hand_back_ask(uuid, uuid, uuid, uuid, text, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.club_hand_back_ask(uuid, uuid, uuid, uuid, text, jsonb, jsonb) to service_role;

-- ── club_hand_back_accept ──
CREATE OR REPLACE FUNCTION public.club_hand_back_accept(p_org uuid, p_actor uuid, p_hand_back uuid, p_on date, p_reason text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_hb       club_schedule_hand_backs%rowtype;
  v_live     uuid[];
  v_cents    bigint;
  v_room     bigint;
  v_credit   bigint;
  v_rest     bigint;
  v_res      jsonb;
  v_req      uuid;
  v_count    integer;
begin
  select * into v_hb from club_schedule_hand_backs where id = p_hand_back and org_id = p_org;
  if not found then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  perform 1 from club_schedules where id = v_hb.schedule_id for update;
  select * into v_hb from club_schedule_hand_backs where id = p_hand_back for update;
  if v_hb.state <> 'waiting' then return jsonb_build_object('ok', false, 'code', 'answered', 'state', v_hb.state); end if;

  if v_hb.late_for is not null then
    -- A late ask: the Sundays it asked about, at what it asked — never one the club has since given back to the team (it
    -- holds that time again; /review 2026-10-16). Started or given to another team, a Sunday still counts.
    select coalesce(array_agg(hs.slot_id order by hs.starts_at) filter (where hs.slot_id is not null), '{}'), count(*), coalesce(sum(hs.cents), 0)
      into v_live, v_count, v_cents
      from club_schedule_hand_back_slots hs
     where hs.hand_back_id = p_hand_back
       and not exists (select 1 from club_schedule_slot_teams st where st.slot_id = hs.slot_id and st.team_id = v_hb.team_id);
    if v_count = 0 then return jsonb_build_object('ok', false, 'code', 'stale'); end if;
  else
    select coalesce(array_agg(hs.slot_id order by hs.starts_at), '{}'), coalesce(sum(hs.cents), 0)
      into v_live, v_cents
      from club_schedule_hand_back_slots hs
      join club_schedule_slots sl on sl.id = hs.slot_id and sl.removed_at is null
      join club_schedule_slot_teams st on st.slot_id = sl.id and st.team_id = v_hb.team_id
     where hs.hand_back_id = p_hand_back and sl.starts_at > now()
       -- mig 619 (C1): a practice the coach cancelled is still the team's to hand back.
       and exists (select 1 from rep_team_events e where e.team_id = v_hb.team_id and e.club_schedule_slot_id = sl.id);
    v_count := cardinality(v_live);
    if cardinality(v_live) = 0 then
      if not exists (select 1 from club_schedule_hand_back_slots hs
                       join club_schedule_slots sl on sl.id = hs.slot_id and sl.removed_at is null
                      where hs.hand_back_id = p_hand_back and sl.starts_at > now()) then
        return jsonb_build_object('ok', false, 'code', 'lapsed');
      end if;
      return jsonb_build_object('ok', false, 'code', 'stale');
    end if;
  end if;
  v_room := club_hand_back_room(p_org, v_hb.schedule_id, v_hb.team_id, p_hand_back);
  v_cents := least(v_cents, v_room);
  if v_cents <= 0 then return jsonb_build_object('ok', false, 'code', 'stale'); end if;

  perform set_config('app.club_money_step', 'on', true);
  -- The money first: a closed year raises here, before a single practice moves.
  v_credit := club_credit_apply(p_org, v_hb.team_id, club_schedule_bill_pool(v_hb.schedule_id), v_cents, p_actor, p_on,
                                p_reason, p_hand_back, null);
  v_rest := v_cents - v_credit;
  if v_hb.late_for is not null then
    -- ⚖ A late ask opens nothing: its Sundays left the team at the hand-back. Its rows counted are what the money settled.
    v_res := jsonb_build_object('slots', to_jsonb(v_live), 'cancelled', 0, 'deleted', 0);
    update club_schedule_hand_back_slots hs set waiting = false,
           handed_back = not exists (select 1 from club_schedule_slot_teams st where st.slot_id = hs.slot_id and st.team_id = v_hb.team_id)
     where hs.hand_back_id = p_hand_back;
  else
    v_res := club_hand_back_events(p_org, v_hb.team_id, p_actor, v_live);
    update club_schedule_hand_back_slots set waiting = false,
           handed_back = coalesce(slot_id = any (select jsonb_array_elements_text(v_res->'slots')::uuid), false),
           cancelled_before = coalesce(slot_id = any (select jsonb_array_elements_text(coalesce(v_res->'kept', '[]'::jsonb))::uuid), false)
     where hand_back_id = p_hand_back;
  end if;
  update club_schedule_hand_backs set state = 'accepted', closed_by = p_actor, closed_at = now(),
         accepted_cents = v_cents, credited_cents = v_credit, to_pay_cents = v_rest
   where id = p_hand_back;
  update rep_team_payment_requests
     set status = case when v_rest = 0 then 'credited' else 'accepted' end,
         amount = case when v_rest = 0 then v_cents else v_rest end / 100.0,
         reviewed_by = p_actor, reviewed_at = now(), updated_at = now()
   where club_hand_back_id = p_hand_back
   returning id into v_req;
  update club_schedules set version = version + 1, updated_at = now() where id = v_hb.schedule_id;
  perform set_config('app.club_money_step', '', true);
  return jsonb_build_object('ok', true, 'teamId', v_hb.team_id, 'scheduleId', v_hb.schedule_id, 'requestId', v_req,
                            'cents', v_cents, 'credited', v_credit, 'toPay', v_rest, 'count', v_count, 'late', v_hb.late_for is not null,
                            'slots', v_res->'slots', 'cancelled', v_res->'cancelled', 'deleted', v_res->'deleted',
                            'kept', coalesce(v_res->'kept', '[]'::jsonb));
end;
$function$;

revoke all on function public.club_hand_back_accept(uuid, uuid, uuid, date, text) from public, anon, authenticated;
grant execute on function public.club_hand_back_accept(uuid, uuid, uuid, date, text) to service_role;

-- ── club_hand_back_sweep ──
CREATE OR REPLACE FUNCTION public.club_hand_back_sweep()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_hb       record;
  v_left     integer;
  v_all      integer;
  v_cents    bigint;
  v_lapsed   jsonb := '[]'::jsonb;
  v_trued    integer := 0;
begin
  perform set_config('app.club_money_step', 'on', true);
  -- ⚖ A late ask (mig 330) is never swept: its Sundays left the team at the hand-back, so neither its figure nor its date
  -- moves it. It waits until the club answers or the coach withdraws it.
  for v_hb in select h.* from club_schedule_hand_backs h where h.state = 'waiting' and h.late_for is null order by h.asked_at for update skip locked loop
    -- One read of its Sundays, as Accept reads them: how many are still to come (the slot as it stands — a removed or
    -- deleted one never comes), the figure of those Accept would hand back, and how many it asked about.
    select count(*) filter (where sl.id is not null and sl.removed_at is null and sl.starts_at > now()),
           coalesce(sum(hs.cents) filter (where sl.id is not null and sl.removed_at is null and sl.starts_at > now()
             and exists (select 1 from club_schedule_slot_teams st where st.slot_id = sl.id and st.team_id = v_hb.team_id)
             -- mig 619 (C1): a practice the coach cancelled still counts; Accept hands it back.
             and exists (select 1 from rep_team_events e where e.team_id = v_hb.team_id and e.club_schedule_slot_id = sl.id)), 0),
           count(*)
      into v_left, v_cents, v_all
      from club_schedule_hand_back_slots hs left join club_schedule_slots sl on sl.id = hs.slot_id
     where hs.hand_back_id = v_hb.id;
    if v_left = 0 then
      update club_schedule_hand_backs set state = 'lapsed', closed_at = now() where id = v_hb.id;
      update club_schedule_hand_back_slots set waiting = false where hand_back_id = v_hb.id;
      delete from rep_team_payment_requests where club_hand_back_id = v_hb.id;
      v_lapsed := v_lapsed || jsonb_build_array(jsonb_build_object('handBackId', v_hb.id, 'orgId', v_hb.org_id,
                    'teamId', v_hb.team_id, 'scheduleId', v_hb.schedule_id, 'askedCents', v_hb.asked_cents, 'count', v_all));
      continue;
    end if;
    if v_cents > 0 then
      update rep_team_payment_requests set amount = v_cents / 100.0, updated_at = now()
       where club_hand_back_id = v_hb.id and status = 'pending' and round(amount * 100)::bigint <> v_cents;
      if found then v_trued := v_trued + 1; end if;
    end if;
  end loop;
  perform set_config('app.club_money_step', '', true);
  return jsonb_build_object('lapsed', v_lapsed, 'trued', v_trued);
end;
$function$;

revoke all on function public.club_hand_back_sweep() from public, anon, authenticated;
grant execute on function public.club_hand_back_sweep() to service_role;

-- ── club_hand_back_take_back ──
CREATE OR REPLACE FUNCTION public.club_hand_back_take_back(p_org uuid, p_team uuid, p_actor uuid, p_hand_back uuid, p_slots uuid[])
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_hb      club_schedule_hand_backs%rowtype;
  v_state   text;
  v_slot    uuid;
  v_done    uuid[] := '{}';
  v_kept    uuid[] := '{}';
begin
  select * into v_hb from club_schedule_hand_backs where id = p_hand_back and org_id = p_org and team_id = p_team;
  if not found then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  select state into v_state from club_schedules where id = v_hb.schedule_id for update;
  if v_state is distinct from 'final' then return jsonb_build_object('ok', false, 'code', 'not_final'); end if;
  select * into v_hb from club_schedule_hand_backs where id = p_hand_back for update;
  -- Only a hand-back without money: an accepted ask's Sundays were paid for, so taking them back is the club's call.
  if v_hb.state <> 'landed' then return jsonb_build_object('ok', false, 'code', 'nothing'); end if;

  foreach v_slot in array coalesce(p_slots, '{}'::uuid[]) loop
    if not exists (select 1 from club_schedule_hand_back_slots hs
                    where hs.hand_back_id = p_hand_back and hs.slot_id = v_slot and hs.handed_back) then
      continue;
    end if;
    -- It hasn't started, and the club hasn't removed it or given it to another team, to house league or to an event.
    if not exists (select 1 from club_schedule_slots sl
                    where sl.id = v_slot and sl.schedule_id = v_hb.schedule_id and sl.removed_at is null and sl.starts_at > now())
       or exists (select 1 from club_schedule_slot_teams st where st.slot_id = v_slot)
       or exists (select 1 from club_schedule_slot_programs sp where sp.slot_id = v_slot)
       or exists (select 1 from club_schedule_slot_events se where se.slot_id = v_slot) then
      continue;
    end if;
    -- No ask waits on it — a late ask over this hand-back, or any other.
    if exists (select 1 from club_schedule_hand_back_slots w where w.slot_id = v_slot and w.waiting) then
      continue;
    end if;
    -- No money was settled for it: a late ask over this hand-back that the club accepted.
    if exists (select 1 from club_schedule_hand_backs l
                 join club_schedule_hand_back_slots ls on ls.hand_back_id = l.id
                where l.late_for = p_hand_back and l.state = 'accepted' and ls.slot_id = v_slot) then
      continue;
    end if;
    -- The practice is still there to come back (a hand-back made before mig 330 may have deleted it).
    if not exists (select 1 from rep_team_events e
                    where e.org_id = p_org and e.team_id = p_team and e.club_schedule_slot_id = v_slot and e.status = 'cancelled') then
      continue;
    end if;
    -- The team holds nothing of the schedule at that time already (the schedule's one rule: never twice at once).
    if exists (select 1 from club_schedule_slot_teams st
                 join club_schedule_slots o on o.id = st.slot_id
                 join club_schedule_slots sl on sl.id = v_slot
                where st.team_id = p_team and o.schedule_id = v_hb.schedule_id and o.id <> v_slot and o.removed_at is null
                  and o.starts_at < sl.ends_at and sl.starts_at < o.ends_at) then
      continue;
    end if;

    insert into club_schedule_slot_teams (slot_id, team_id, org_id) values (v_slot, p_team, p_org);
    update club_schedule_slots set handed_back_at = null, handed_back_by = null, handed_back_team_id = null, updated_at = now()
     where id = v_slot;
    -- Back on, as it was: only the status moves (its notes, attendance and plan never left it). mig 619 (C1): a practice the
    -- coach had cancelled before handing it back comes back cancelled; only the time returns.
    if exists (select 1 from club_schedule_hand_back_slots hs
                where hs.hand_back_id = p_hand_back and hs.slot_id = v_slot and hs.cancelled_before) then
      v_kept := v_kept || v_slot;
    else
      update rep_team_events set status = 'scheduled', updated_at = now()
       where org_id = p_org and team_id = p_team and club_schedule_slot_id = v_slot and status = 'cancelled';
    end if;
    update club_schedule_hand_back_slots set handed_back = false where hand_back_id = p_hand_back and slot_id = v_slot;
    v_done := v_done || v_slot;
  end loop;

  if cardinality(v_done) = 0 then return jsonb_build_object('ok', false, 'code', 'nothing'); end if;
  -- The page's edits act on the version they read; the slots changed. Never Changed since sent (Ask 9, both ways).
  update club_schedules set version = version + 1, updated_at = now() where id = v_hb.schedule_id;
  return jsonb_build_object('ok', true, 'slots', to_jsonb(v_done), 'kept', to_jsonb(v_kept), 'scheduleId', v_hb.schedule_id);
end;
$function$;

revoke all on function public.club_hand_back_take_back(uuid, uuid, uuid, uuid, uuid[]) from public, anon, authenticated;
grant execute on function public.club_hand_back_take_back(uuid, uuid, uuid, uuid, uuid[]) to service_role;

-- ── club_schedule_trade_row_stands ──
CREATE OR REPLACE FUNCTION public.club_schedule_trade_row_stands(p_org uuid, p_team uuid, p_slot uuid, p_event uuid, p_starts timestamp with time zone, p_ends timestamp with time zone, p_slot_teams integer, p_give boolean DEFAULT false)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select exists (
    select 1 from club_schedule_slots sl
      join rep_team_events e on e.id = p_event and e.org_id = p_org and e.team_id = p_team
     where sl.id = p_slot and sl.org_id = p_org and sl.removed_at is null
       and sl.starts_at = p_starts and sl.ends_at = p_ends
       and exists (select 1 from club_schedule_slot_teams st where st.slot_id = sl.id and st.team_id = p_team)
       and (select count(*) from club_schedule_slot_teams st where st.slot_id = sl.id) = p_slot_teams
       -- mig 619 (C1): a give also takes a practice the coach cancelled; a trade never does.
       and (e.status = 'scheduled' or (p_give and e.status = 'cancelled'))
       and e.event_type = 'practice' and e.club_schedule_slot_id = sl.id
       and e.starts_at = sl.starts_at and e.ends_at = sl.ends_at
       and e.org_venue_id is not distinct from sl.org_venue_id
       and e.org_venue_facility_id is not distinct from sl.facility_id);
$function$;

revoke all on function public.club_schedule_trade_row_stands(uuid, uuid, uuid, uuid, timestamptz, timestamptz, integer, boolean) from public, anon, authenticated;
grant execute on function public.club_schedule_trade_row_stands(uuid, uuid, uuid, uuid, timestamptz, timestamptz, integer, boolean) to service_role;

-- ── club_schedule_trade_offer ──
CREATE OR REPLACE FUNCTION public.club_schedule_trade_offer(p_org uuid, p_schedule uuid, p_actor uuid, p_version integer, p_offering_team uuid, p_asked_team uuid, p_kind text, p_cadence text, p_note text, p_rows jsonb, p_asked_pays_cents bigint, p_billed boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_s      club_schedules%rowtype;
  v_trade  uuid;
  v_r      jsonb;
  v_team   uuid;
  v_first  timestamptz;
  v_sum    bigint;
  v_due    bigint;
  v_pays   bigint := coalesce(p_asked_pays_cents, 0);
  v_money  jsonb;
  v_rows   integer := jsonb_array_length(coalesce(p_rows, '[]'::jsonb));
begin
  select * into v_s from club_schedules where id = p_schedule and org_id = p_org for share;
  if not found then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  if v_s.state <> 'final' then return jsonb_build_object('ok', false, 'code', 'not_final'); end if;
  if p_kind is null or p_kind not in ('like', 'uneven', 'give') then return jsonb_build_object('ok', false, 'code', 'bad_rows'); end if;
  if not (case when p_kind = 'like' then v_s.coach_trades_on else v_s.coach_gives_on end) then
    return jsonb_build_object('ok', false, 'code', 'switched_off');
  end if;
  if v_s.version <> p_version then return jsonb_build_object('ok', false, 'code', 'changed', 'version', v_s.version); end if;
  -- The server read the bill as it stands: billed (or not) since is a changed schedule.
  if coalesce(p_billed, false) <> (v_s.allocation_id is not null) then
    return jsonb_build_object('ok', false, 'code', 'changed', 'version', v_s.version);
  end if;
  if p_offering_team = p_asked_team or p_cadence not in ('one', 'weekly') or v_rows = 0
     or (p_cadence = 'one' and v_rows <> case when p_kind = 'give' then 1 else 2 end)
     or exists (select 1 from jsonb_array_elements(p_rows) r
                 where coalesce(r->>'side', '') not in ('offered', 'asked') or (p_kind = 'give' and r->>'side' <> 'offered'))
     or (p_kind = 'like' and coalesce(p_asked_pays_cents, 0) <> 0) then
    return jsonb_build_object('ok', false, 'code', 'bad_rows');
  end if;
  -- The figure both coaches are shown is the rows' own (T2: the same cents both sides); nothing moves on no bill.
  select coalesce(sum(case when r->>'side' = 'offered' then coalesce((r->>'cents')::bigint, 0) else -coalesce((r->>'cents')::bigint, 0) end), 0)
    into v_sum from jsonb_array_elements(p_rows) r;
  -- Or that figure trimmed (THE TRIM): the same way round, smaller, by no more than a cent a row.
  v_due := case when p_billed and p_kind <> 'like' then v_sum else 0 end;
  if v_pays <> v_due and (v_pays = 0 or sign(v_pays) <> sign(v_due) or abs(v_due) - abs(v_pays) not between 1 and v_rows) then
    return jsonb_build_object('ok', false, 'code', 'bad_rows');
  end if;

  for v_r in select * from jsonb_array_elements(p_rows) loop
    v_team := case when v_r->>'side' = 'offered' then p_offering_team else p_asked_team end;
    if (v_r->>'startsAt')::timestamptz <= now() then
      return jsonb_build_object('ok', false, 'code', 'started', 'eventId', v_r->>'eventId');
    end if;
    if not exists (select 1 from club_schedule_slots where id = (v_r->>'slotId')::uuid and schedule_id = p_schedule)
       or not club_schedule_trade_row_stands(p_org, v_team, (v_r->>'slotId')::uuid, (v_r->>'eventId')::uuid,
                                             (v_r->>'startsAt')::timestamptz, (v_r->>'endsAt')::timestamptz,
                                             (v_r->>'slotTeams')::integer, p_kind = 'give') then
      return jsonb_build_object('ok', false, 'code', 'practice_changed', 'eventId', v_r->>'eventId');
    end if;
    if not exists (select 1 from rep_team_events e where e.id = (v_r->>'eventId')::uuid
                     and e.program_year_id is not distinct from rep_team_live_season(v_team)) then
      return jsonb_build_object('ok', false, 'code', 'season_closed', 'teamId', v_team);
    end if;
    if exists (select 1 from club_schedule_trade_slots t where t.is_open
                 and (t.slot_id = (v_r->>'slotId')::uuid or t.event_id = (v_r->>'eventId')::uuid)) then
      return jsonb_build_object('ok', false, 'code', 'in_a_trade', 'eventId', v_r->>'eventId');
    end if;
    if exists (select 1 from club_schedule_hand_back_slots w where w.slot_id = (v_r->>'slotId')::uuid and w.waiting) then
      return jsonb_build_object('ok', false, 'code', 'waiting_ask', 'eventId', v_r->>'eventId');
    end if;
  end loop;
  -- A give's taker needs a running season (it gets a practice, and on a bill a share).
  if p_kind = 'give' and rep_team_live_season(p_asked_team) is null then
    return jsonb_build_object('ok', false, 'code', 'season_closed', 'teamId', p_asked_team);
  end if;
  -- A trimmed figure is the credited team's room and nothing else: more room than that now, and the read is stale. (Less,
  -- and the cap below refuses it.)
  if v_pays <> v_due and club_hand_back_room(p_org, p_schedule, case when v_pays > 0 then p_offering_team else p_asked_team end, null) > abs(v_pays) then
    return jsonb_build_object('ok', false, 'code', 'changed', 'version', v_s.version);
  end if;
  if coalesce(p_asked_pays_cents, 0) <> 0 then
    v_money := club_schedule_trade_money_refusal(p_org, p_schedule,
                 case when p_asked_pays_cents > 0 then p_asked_team else p_offering_team end,
                 case when p_asked_pays_cents > 0 then p_offering_team else p_asked_team end,
                 abs(p_asked_pays_cents), null);
    if v_money is not null then return jsonb_build_object('ok', false) || v_money; end if;
  end if;

  select min((r->>'startsAt')::timestamptz) into v_first from jsonb_array_elements(p_rows) r;
  insert into club_schedule_trades (org_id, schedule_id, offering_team_id, asked_team_id, kind, cadence, note, offered_by,
                                    lapses_at, asked_pays_cents, billed_at_offer)
  values (p_org, p_schedule, p_offering_team, p_asked_team, p_kind, p_cadence,
          nullif(left(btrim(coalesce(p_note, '')), 200), ''), p_actor, v_first, coalesce(p_asked_pays_cents, 0), coalesce(p_billed, false))
  returning id into v_trade;
  insert into club_schedule_trade_slots (trade_id, org_id, week, side, team_id, slot_id, event_id, starts_at, ends_at,
                                         slot_teams, priced_minutes, cents)
  select v_trade, p_org, (r->>'week')::smallint, r->>'side',
         case when r->>'side' = 'offered' then p_offering_team else p_asked_team end,
         (r->>'slotId')::uuid, (r->>'eventId')::uuid, (r->>'startsAt')::timestamptz, (r->>'endsAt')::timestamptz,
         (r->>'slotTeams')::smallint, coalesce((r->>'pricedMinutes')::numeric, 0), coalesce((r->>'cents')::bigint, 0)
    from jsonb_array_elements(p_rows) r
   order by (r->>'slotId'), (r->>'eventId');
  -- Each week: one row a side (like, uneven), or the giving side only (give).
  if exists (select 1 from club_schedule_trade_slots where trade_id = v_trade group by week
              having count(*) <> case when p_kind = 'give' then 1 else 2 end) then
    raise exception 'bad_rows: a week of the trade has the wrong sides';
  end if;
  return jsonb_build_object('ok', true, 'tradeId', v_trade, 'lapsesAt', v_first);
end;
$function$;

revoke all on function public.club_schedule_trade_offer(uuid, uuid, uuid, integer, uuid, uuid, text, text, text, jsonb, bigint, boolean) from public, anon, authenticated;
grant execute on function public.club_schedule_trade_offer(uuid, uuid, uuid, integer, uuid, uuid, text, text, text, jsonb, bigint, boolean) to service_role;

-- ── club_schedule_trade_sweep ──
CREATE OR REPLACE FUNCTION public.club_schedule_trade_sweep(p_org uuid DEFAULT NULL::uuid, p_schedule uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_t      record;
  v_reason text;
  v_out    jsonb := '[]'::jsonb;
begin
  for v_t in
    select t.id, t.org_id, t.schedule_id, t.offering_team_id, t.asked_team_id, t.lapses_at, t.kind, t.billed_at_offer,
           s.coach_trades_on, s.coach_gives_on, s.state as schedule_state, (s.allocation_id is not null) as billed_now
      from club_schedule_trades t join club_schedules s on s.id = t.schedule_id
     where t.state = 'open' and (p_org is null or t.org_id = p_org) and (p_schedule is null or t.schedule_id = p_schedule)
     order by t.id
     for update of t skip locked
  loop
    v_reason := case
      when not (case when v_t.kind = 'like' then v_t.coach_trades_on else v_t.coach_gives_on end) then 'switched_off'
      when v_t.lapses_at <= now() then 'lapsed'
      when v_t.schedule_state <> 'final' then 'club_changed'
      when exists (select 1 from club_schedule_trade_slots r
                    where r.trade_id = v_t.id
                      and (r.slot_id is null
                           or not club_schedule_trade_row_stands(v_t.org_id, r.team_id, r.slot_id, r.event_id,
                                                                 r.starts_at, r.ends_at, r.slot_teams, v_t.kind = 'give'))) then 'club_changed'
      -- /review R6: the team asked may ask money back for its own practice in the offer. The practice stands while the ask
      -- waits, so the ask is read here: the offer ends. (The offering side can't ask; the offer step refuses a waiting one.)
      when exists (select 1 from club_schedule_trade_slots r
                    join club_schedule_hand_back_slots w on w.slot_id = r.slot_id and w.waiting
                    join club_schedule_hand_backs h on h.id = w.hand_back_id and h.team_id = r.team_id
                    where r.trade_id = v_t.id) then 'club_changed'
      -- Ask 7 A: a give or uneven offer whose schedule was billed (or its bill taken off) while it waited. A figure that
      -- changed with no billing change is the server's arithmetic: the accept ends it.
      when v_t.kind <> 'like' and v_t.billed_now <> v_t.billed_at_offer then 'repriced'
      else null end;
    if v_reason is null then continue; end if;
    perform club_schedule_trade_close(v_t.id, 'ended', v_reason, null);
    v_out := v_out || jsonb_build_object('tradeId', v_t.id, 'orgId', v_t.org_id, 'scheduleId', v_t.schedule_id,
                                         'offeringTeamId', v_t.offering_team_id, 'askedTeamId', v_t.asked_team_id,
                                         'reason', v_reason);
  end loop;
  return v_out;
end;
$function$;

revoke all on function public.club_schedule_trade_sweep(uuid, uuid) from public, anon, authenticated;
grant execute on function public.club_schedule_trade_sweep(uuid, uuid) to service_role;

-- ── club_schedule_trade_accept ──
CREATE OR REPLACE FUNCTION public.club_schedule_trade_accept(p_org uuid, p_team uuid, p_actor uuid, p_trade uuid, p_version integer, p_money jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_s        club_schedules%rowtype;
  v_t        club_schedule_trades%rowtype;
  v_r        club_schedule_trade_slots%rowtype;
  v_give     uuid;                                -- the team giving v_r's slot
  v_get      uuid;                                -- the team receiving it
  v_events   uuid[];
  v_moved    jsonb := '[]'::jsonb;
  v_given    jsonb := '[]'::jsonb;
  v_writes   jsonb := '[]'::jsonb;
  v_version  integer;
  v_billed   boolean;
  v_cents    bigint;
  v_money    boolean;
  v_payer    uuid;                                -- the team whose bill goes up
  v_payee    uuid;                                -- the team whose bill goes down
  v_payer_season uuid;
  v_payee_season uuid;
  v_inst     jsonb;
  v_n        integer;
  v_sum      bigint;
  v_due      bigint;                              -- the moved rows' own figure, signed (the money's may be trimmed under it)
  v_rows     integer;
  v_first    date;
  v_hours    numeric;
  v_refusal  jsonb;
  v_pool     uuid[];
  v_res      jsonb;
  v_alloc    uuid;
  v_values   jsonb;
  v_send     uuid;
  v_credit   bigint := 0;
  v_rest     bigint := 0;
  v_today    date := coalesce(nullif(p_money->>'today', '')::date, current_date);
  v_fate     text;
begin
  -- Lock order: the schedule, then the trade (mig 562's writers take the schedule first).
  select s.* into v_s from club_schedules s
   where s.org_id = p_org and s.id = (select t.schedule_id from club_schedule_trades t where t.id = p_trade and t.org_id = p_org)
   for update;
  if not found then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  select * into v_t from club_schedule_trades where id = p_trade and org_id = p_org for update;
  if not found or v_t.asked_team_id <> p_team then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  if v_t.state <> 'open' then return jsonb_build_object('ok', false, 'code', 'not_open', 'state', v_t.state); end if;
  -- An ending found here is written and returned, so the server sends its notice (Ask 9 A).
  if not (case when v_t.kind = 'like' then v_s.coach_trades_on else v_s.coach_gives_on end) then
    perform club_schedule_trade_close(p_trade, 'ended', 'switched_off', null);
    return jsonb_build_object('ok', false, 'code', 'switched_off', 'ended', true);
  end if;
  if v_t.lapses_at <= now() then
    perform club_schedule_trade_close(p_trade, 'ended', 'lapsed', null);
    return jsonb_build_object('ok', false, 'code', 'lapsed', 'ended', true);
  end if;
  if v_s.state <> 'final' then
    perform club_schedule_trade_close(p_trade, 'ended', 'club_changed', null);
    return jsonb_build_object('ok', false, 'code', 'practice_changed', 'ended', true);
  end if;
  if v_s.version <> p_version then return jsonb_build_object('ok', false, 'code', 'changed', 'version', v_s.version); end if;

  select array_agg(event_id order by event_id) into v_events from club_schedule_trade_slots where trade_id = p_trade;
  perform 1 from rep_team_events where id = any (v_events) and org_id = p_org order by id for update;

  -- ── Every check, for every week, before anything is written: one failing week refuses the whole offer. ──
  -- First, every week still as offered (567: a changed practice anywhere ends it, whatever another week refuses for).
  for v_r in select * from club_schedule_trade_slots where trade_id = p_trade order by week, side loop
    if v_r.slot_id is null
       or not exists (select 1 from club_schedule_slots where id = v_r.slot_id and schedule_id = v_t.schedule_id)
       or not club_schedule_trade_row_stands(p_org, v_r.team_id, v_r.slot_id, v_r.event_id, v_r.starts_at, v_r.ends_at, v_r.slot_teams,
                                         v_t.kind = 'give') then
      perform club_schedule_trade_close(p_trade, 'ended', 'club_changed', null);
      return jsonb_build_object('ok', false, 'code', 'practice_changed', 'ended', true, 'eventId', v_r.event_id);
    end if;
  end loop;

  -- Ask 7 A: the price must be the one offered. Billed (or unbilled) since, or any week's figure changed: it ends.
  v_billed := v_s.allocation_id is not null;
  if v_t.kind <> 'like' then
    if v_billed <> v_t.billed_at_offer or coalesce((p_money->>'billed')::boolean, false) <> v_billed
       or (v_billed and exists (select 1 from club_schedule_trade_slots r where r.trade_id = p_trade
                                   and (p_money->'cents'->>(r.event_id::text))::bigint is distinct from r.cents)) then
      perform club_schedule_trade_close(p_trade, 'ended', 'repriced', null);
      return jsonb_build_object('ok', false, 'code', 'repriced', 'ended', true);
    end if;
  end if;

  for v_r in select * from club_schedule_trade_slots where trade_id = p_trade order by week, side loop
    v_give := v_r.team_id;
    v_get := case when v_r.side = 'offered' then v_t.asked_team_id else v_t.offering_team_id end;
    if not exists (select 1 from rep_team_events e where e.id = v_r.event_id
                     and e.program_year_id is not distinct from rep_team_live_season(v_give)) then
      return jsonb_build_object('ok', false, 'code', 'season_closed', 'teamId', v_give);
    end if;
    if rep_team_live_season(v_get) is null then
      return jsonb_build_object('ok', false, 'code', 'season_closed', 'teamId', v_get);
    end if;
    -- Case 1 (Ask 6 A): a waiting money-back ask on the slot answers for it until it is withdrawn.
    if exists (select 1 from club_schedule_hand_back_slots w where w.slot_id = v_r.slot_id and w.waiting) then
      return jsonb_build_object('ok', false, 'code', 'waiting_ask', 'eventId', v_r.event_id);
    end if;
    -- Case 3 (Ask 6 A): never give a team a time it handed back and still pays for.
    if exists (select 1 from club_schedule_hand_back_slots hs join club_schedule_hand_backs h on h.id = hs.hand_back_id
                where hs.slot_id = v_r.slot_id and hs.handed_back and h.team_id = v_get and h.state in ('landed', 'accepted')) then
      return jsonb_build_object('ok', false, 'code', 'handed_back', 'eventId', v_r.event_id, 'teamId', v_get);
    end if;
    -- Fact 2. A trade (in place): any practice of the receiving team's season on the slot refuses (567 ruling 2). A give:
    -- only a live one — its own cancelled one comes back (/dba 2026-11-30 ruling 3). Either way the receiving team must not
    -- already hold the slot.
    if exists (select 1 from rep_team_events e
                where e.club_schedule_slot_id = v_r.slot_id and e.team_id = v_get
                  and e.program_year_id is not distinct from rep_team_live_season(v_get)
                  and (v_t.kind <> 'give' or e.status <> 'cancelled'))
       or exists (select 1 from club_schedule_slot_teams st where st.slot_id = v_r.slot_id and st.team_id = v_get) then
      return jsonb_build_object('ok', false, 'code', 'leftover', 'eventId', v_r.event_id, 'teamId', v_get);
    end if;
    -- Both teams free at the other's time, across every live event of theirs (Ask 7 A) but the offer's own practices.
    if exists (select 1 from rep_team_events e
                where e.org_id = p_org and e.team_id = v_get and e.status = 'scheduled' and not (e.id = any (v_events))
                  and e.starts_at < v_r.ends_at
                  and coalesce(e.ends_at, e.starts_at + interval '90 minutes') > v_r.starts_at) then
      return jsonb_build_object('ok', false, 'code', 'busy', 'eventId', v_r.event_id, 'teamId', v_get);
    end if;
  end loop;

  -- ── The money's checks (T2, T3, P1, P2; Asks 4–7 A), before anything is written ──
  v_cents := abs(v_t.asked_pays_cents);
  v_money := v_t.kind <> 'like' and v_billed and v_cents > 0;
  if v_money then
    v_payer := case when v_t.asked_pays_cents > 0 then v_t.asked_team_id else v_t.offering_team_id end;
    v_payee := case when v_t.asked_pays_cents > 0 then v_t.offering_team_id else v_t.asked_team_id end;
    v_payer_season := rep_team_live_season(v_payer);
    v_payee_season := rep_team_live_season(v_payee);
    -- The figure is the rows' own, or that trimmed by no more than a cent a row (the offer step held a trimmed one to the
    -- room; the cap below holds it again).
    select coalesce(sum(case when r.side = 'offered' then r.cents else -r.cents end), 0), count(*) into v_due, v_rows
      from club_schedule_trade_slots r where r.trade_id = p_trade;
    if sign(v_t.asked_pays_cents) <> sign(v_due) or abs(v_due) - v_cents not between 0 and v_rows then
      return jsonb_build_object('ok', false, 'code', 'bad_rows');
    end if;
    -- The billed team's payments (P1, from the server) add up to the cents exactly, each above 0 on a real date.
    v_inst := coalesce(p_money->'installments', '[]'::jsonb);
    v_n := case when jsonb_typeof(v_inst) = 'array' then jsonb_array_length(v_inst) else 0 end;
    if v_n = 0 or exists (select 1 from jsonb_array_elements(v_inst) i
                           where coalesce((i->>'amount')::numeric, 0) <= 0 or nullif(i->>'dueDate', '') is null
                              or coalesce((i->>'installmentNumber')::integer, 0) < 1)
       or (select count(distinct (i->>'installmentNumber')::integer) from jsonb_array_elements(v_inst) i) <> v_n then
      return jsonb_build_object('ok', false, 'code', 'bad_rows');
    end if;
    select sum(round((i->>'amount')::numeric * 100))::bigint, min((i->>'dueDate')::date) into v_sum, v_first
      from jsonb_array_elements(v_inst) i;
    if v_sum <> v_cents then return jsonb_build_object('ok', false, 'code', 'bad_rows'); end if;
    v_refusal := club_schedule_trade_money_refusal(p_org, v_t.schedule_id, v_payer, v_payee, v_cents, v_first);
    if v_refusal is not null then return jsonb_build_object('ok', false) || v_refusal; end if;
    -- The pool the credit draws on: the schedule's bills BEFORE this one joins them (as Send the changes, mig 553).
    v_pool := club_schedule_bill_pool(v_t.schedule_id);
    -- The billed team's priced hours of the time it gains, to the hundredth (mig 326: a split's `split_value`).
    select greatest(0.01, round(coalesce(sum(r.priced_minutes), 0) / 60.0, 2)) into v_hours
      from club_schedule_trade_slots r
     where r.trade_id = p_trade
       and (case when r.side = 'offered' then v_t.asked_team_id else v_t.offering_team_id end) = v_payer;
  end if;

  -- What families and coaches are told (read before the move).
  if v_t.kind = 'give' then
    select coalesce(jsonb_agg(jsonb_build_object('eventId', a.event_id, 'week', a.week, 'startsAt', a.starts_at, 'endsAt', a.ends_at)
                              order by a.week), '[]'::jsonb)
      into v_given from club_schedule_trade_slots a where a.trade_id = p_trade;
    -- The taker's clean practice for each week (the drawing: "the taking team gets a clean practice"): the slot's time and
    -- place, the giver's place WORDS (location, address, field) only — nothing else of the giver's event follows it.
    select coalesce(jsonb_agg(jsonb_build_object(
             'programYearId', rep_team_live_season(v_t.asked_team_id), 'teamId', v_t.asked_team_id, 'name', 'Practice',
             'startsAt', sl.starts_at, 'endsAt', sl.ends_at,
             'location', coalesce(e.location, ''), 'locationAddress', coalesce(e.location_address, ''), 'fieldNumber', coalesce(e.field_number, ''),
             'venueId', sl.org_venue_id, 'facilityId', coalesce(sl.facility_id::text, ''), 'slotId', sl.id) order by r.week), '[]'::jsonb)
      into v_writes
      from club_schedule_trade_slots r
      join club_schedule_slots sl on sl.id = r.slot_id
      join rep_team_events e on e.id = r.event_id
     where r.trade_id = p_trade;
  else
    select coalesce(jsonb_agg(jsonb_build_object(
             'eventId', a.event_id, 'teamId', a.team_id, 'side', a.side, 'week', a.week,
             'fromStartsAt', a.starts_at, 'fromEndsAt', a.ends_at, 'toStartsAt', b.starts_at, 'toEndsAt', b.ends_at)
             order by a.side, a.week), '[]'::jsonb)
      into v_moved
      from club_schedule_trade_slots a
      join club_schedule_trade_slots b on b.trade_id = a.trade_id and b.week = a.week and b.side <> a.side
     where a.trade_id = p_trade;
  end if;

  -- ── WRITES. From here on a refusal RAISES (the whole step rolls back); none returns. ──
  if v_money then
    -- 1 · The billed team's new bill, past the line's room (Ask 6 A) — the setting is on for this one call only.
    perform set_config('app.club_trade_over_line', 'on', true);
    v_res := club_allocation_create(p_org, p_actor,
               coalesce(nullif(btrim(p_money->>'billName'), ''), v_s.name || ', traded time'), v_s.bill_line_id, 'time',
               jsonb_build_array(jsonb_build_object(
                 'teamId', v_payer, 'programYearId', v_payer_season, 'amount', v_cents / 100.0, 'splitValue', v_hours,
                 'paymentSchedule', case when v_n > 1 then 'custom' else 'standard' end, 'notes', null,
                 'installments', v_inst)),
               null);
    perform set_config('app.club_trade_over_line', '', true);
    if not coalesce((v_res->>'ok')::boolean, false) then
      -- Nothing is written yet (the bill refuses before its first insert): answer in words.
      return jsonb_build_object('ok', false) || (v_res - 'ok');
    end if;
    v_alloc := (v_res->>'allocationId')::uuid;
    perform club_bill_file_shares(v_alloc);

    -- 2 · The baseline: the latest landed final, changes, bill or trade row's values, the billed team up by the money
    -- billed (v_cents), the credited team down by the moved rows' full figure (v_due, summed above from the stored rows,
    -- never the client's). Never below 0; no key removed.
    select coalesce(team_values, '{}'::jsonb) into v_values from club_schedule_sends
     where schedule_id = v_t.schedule_id and org_id = p_org and landed_at is not null
       and kind in ('final', 'changes', 'bill', 'trade')
     order by sent_at desc, id desc limit 1;
    v_values := coalesce(v_values, '{}'::jsonb);
    v_values := v_values
      || jsonb_build_object(v_payer::text, coalesce((v_values->>v_payer::text)::bigint, 0) + v_cents)
      || jsonb_build_object(v_payee::text, greatest(0, coalesce((v_values->>v_payee::text)::bigint, 0) - abs(v_due)));

    -- 3 · The trade's money row, landed.
    insert into club_schedule_sends (org_id, schedule_id, kind, sent_at, sent_by, team_ids, landed_at, team_values, billed,
                                     allocation_id)
    values (p_org, v_t.schedule_id, 'trade', clock_timestamp(), p_actor, array[v_t.offering_team_id, v_t.asked_team_id],
            clock_timestamp(), v_values, jsonb_build_object(v_payer::text, v_cents), v_alloc)
    returning id into v_send;

    -- 4 · The credited team: off its unpaid, unsent payments on the schedule's bills, latest first; the rest a request to
    -- pay, accepted (Ask 4 A). A credit on a bill that counts in a closed year RAISES 'year_closed: …'.
    v_credit := club_credit_apply(p_org, v_payee, v_pool, v_cents, p_actor, v_today,
                                  coalesce(nullif(btrim(p_money->>'creditReason'), ''), 'Practice given in a trade'), null, v_send);
    v_rest := v_cents - v_credit;
    if v_rest > 0 then
      perform set_config('app.club_money_step', 'on', true);
      insert into rep_team_payment_requests (org_id, team_id, program_year_id, request_type, amount, description, status,
                                             money_in_meaning, budget_item_id, budget_category_id, budget_line_id,
                                             created_by, reviewed_by, reviewed_at, club_schedule_send_id)
      values (p_org, v_payee, v_payee_season, 'charge_to_org', v_rest / 100.0,
              left(coalesce(nullif(btrim(p_money->>'requestDescription'), ''), 'Practice given: ' || v_s.name), 500),
              'accepted', 'reimbursement',
              nullif(p_money->>'budgetItemId', '')::uuid, nullif(p_money->>'budgetCategoryId', '')::uuid, v_s.bill_line_id,
              p_actor, p_actor, now(), v_send);
      perform set_config('app.club_money_step', '', true);
    end if;
    update club_schedule_sends set settled = jsonb_build_object(v_payee::text, jsonb_build_object('credited', v_credit, 'toPay', v_rest))
     where id = v_send;
  end if;

  -- ── The move ──
  if v_t.kind = 'give' then
    -- 1 · Holders: the giver lets go of each slot, the taker takes it (the count on each slot is kept).
    delete from club_schedule_slot_teams st using club_schedule_trade_slots r
     where r.trade_id = p_trade and st.slot_id = r.slot_id and st.team_id = r.team_id;
    insert into club_schedule_slot_teams (slot_id, team_id, org_id)
    select r.slot_id, v_t.asked_team_id, p_org from club_schedule_trade_slots r where r.trade_id = p_trade;
    -- 2 · The giver's practice goes the club's way: cancelled if its coach worked on it (its records stay with the giving
    -- team), deleted if untouched (club_practice_retire, mig 326). mig 619 (C1): one the coach cancelled stays as it is,
    -- cancelled ('kept'): its families were told it is off, and nothing new is said.
    for v_r in select * from club_schedule_trade_slots where trade_id = p_trade order by week loop
      v_fate := case when exists (select 1 from rep_team_events where id = v_r.event_id and status = 'cancelled')
                     then 'kept' else club_practice_retire(v_r.event_id) end;
      v_given := (select jsonb_agg(case when (g->>'eventId')::uuid = v_r.event_id then g || jsonb_build_object('fate', v_fate) else g end)
                    from jsonb_array_elements(v_given) g);
    end loop;
    -- 3 · The taker's clean practice (its own cancelled one on the slot comes back: /dba ruling 3).
    perform club_practices_write(p_org, v_writes);
    v_given := (select jsonb_agg(g || jsonb_build_object('takenEventId',
                  (select e.id from rep_team_events e join club_schedule_trade_slots r on r.slot_id = e.club_schedule_slot_id
                    where r.trade_id = p_trade and r.event_id = (g->>'eventId')::uuid and e.team_id = v_t.asked_team_id
                      and e.program_year_id = rep_team_live_season(v_t.asked_team_id) limit 1)))
                  from jsonb_array_elements(v_given) g);
  else
    -- 567's swap: holders, then each practice moves IN PLACE onto the slot it receives, in one statement.
    delete from club_schedule_slot_teams st using club_schedule_trade_slots r
     where r.trade_id = p_trade and st.slot_id = r.slot_id and st.team_id = r.team_id;
    insert into club_schedule_slot_teams (slot_id, team_id, org_id)
    select r.slot_id, case when r.side = 'offered' then v_t.asked_team_id else v_t.offering_team_id end, p_org
      from club_schedule_trade_slots r where r.trade_id = p_trade;
    update rep_team_events e set
      club_schedule_slot_id = sl.id,
      starts_at = sl.starts_at, ends_at = sl.ends_at,
      org_venue_id = sl.org_venue_id, org_venue_facility_id = sl.facility_id, section_mask = sl.section_mask,
      location = m.location, location_address = m.location_address, field_number = m.field_number,
      arrival_time = club_trade_arrival(e.arrival_time, e.starts_at, sl.starts_at),
      updated_at = now()
    from (select a.event_id, b.slot_id as onto_slot, eb.location, eb.location_address, eb.field_number
            from club_schedule_trade_slots a
            join club_schedule_trade_slots b on b.trade_id = a.trade_id and b.week = a.week and b.side <> a.side
            join rep_team_events eb on eb.id = b.event_id
           where a.trade_id = p_trade) m
    join club_schedule_slots sl on sl.id = m.onto_slot
    where e.id = m.event_id and e.org_id = p_org;
  end if;

  -- Case 2 (567 step 3, owner 2026-11-29 "A"): the GIVING team's landed hand-back on the slot it gives, and any older
  -- accepted one behind it, closed, so the bill's measure never counts the time again after it moved.
  update club_schedule_hand_back_slots hs set handed_back = false
    from club_schedule_hand_backs h, club_schedule_trade_slots r
   where h.id = hs.hand_back_id and r.trade_id = p_trade and hs.slot_id = r.slot_id
     and h.team_id = r.team_id and hs.handed_back
     and (h.state = 'landed'
          or (h.state = 'accepted' and exists (
                select 1 from club_schedule_hand_back_slots ls join club_schedule_hand_backs lh on lh.id = ls.hand_back_id
                 where ls.slot_id = hs.slot_id and ls.handed_back and lh.team_id = h.team_id and lh.state = 'landed'
                   and coalesce(lh.closed_at, lh.asked_at) > coalesce(h.closed_at, h.asked_at))));
  update club_schedule_slots sl set handed_back_at = null, handed_back_by = null, handed_back_team_id = null
    from club_schedule_trade_slots r
   where r.trade_id = p_trade and sl.id = r.slot_id and sl.handed_back_team_id = r.team_id;

  -- Kept as a hand move (Ask 10 A): a regenerate keeps every slot the offer moved.
  update club_schedule_slots set locked = true, moved_by_hand = true, updated_at = now()
   where id in (select slot_id from club_schedule_trade_slots where trade_id = p_trade);

  perform club_schedule_assert_no_team_twice(v_t.schedule_id);
  update club_schedules set version = version + 1, updated_at = now() where id = v_t.schedule_id
  returning version into v_version;
  perform club_schedule_trade_close(p_trade, 'accepted', null, p_actor);
  if v_send is not null then update club_schedule_trades set send_id = v_send where id = p_trade; end if;
  return jsonb_build_object('ok', true, 'version', v_version, 'scheduleId', v_t.schedule_id, 'cadence', v_t.cadence, 'kind', v_t.kind,
                            'offeringTeamId', v_t.offering_team_id, 'askedTeamId', v_t.asked_team_id,
                            'moved', v_moved, 'given', v_given,
                            'money', case when v_money then jsonb_build_object(
                              'payerTeamId', v_payer, 'payeeTeamId', v_payee, 'cents', v_cents, 'credited', v_credit,
                              'toPay', v_rest, 'allocationId', v_alloc, 'sendId', v_send) else null end);
end;
$function$;

revoke all on function public.club_schedule_trade_accept(uuid, uuid, uuid, uuid, integer, jsonb) from public, anon, authenticated;
grant execute on function public.club_schedule_trade_accept(uuid, uuid, uuid, uuid, integer, jsonb) to service_role;
