-- 648 · A move is the club's choice: the Move window's full-refund tick, and a promise kept sign-up by sign-up
--
-- Board Ready Stage 5 Part 5, Session 3 part 5 (docs/projects/active/BOARD_READY_STAGE5_P5_BUILD_PROMPT.md; BOARD_READY_PLAN.md
-- "⚖ A move is the club's choice — RULED 2026-12-14"; /legal docs/agents/legal/BOARD_READY_MOVE_IS_THE_CLUBS_CHOICE_REVIEW.md M2, M4).
--
-- Until now "told of a move" also meant "promised a refund": after any move a request to withdraw (a family) or to take people off
-- (a team) could not be refused, and a family's share of the processing fee came back with it. The ruling splits the two facts.
--   · TOLD OF A MOVE (unchanged): reopens asking until the new day, a no given before the move stops blocking, the after-move words,
--     and the 7-day reminder (/legal S2: every request after a move, ticked or not). Families: club_event_payments.moved_at and the
--     request's kind 'moved'; teams: club_event_team_after_move.
--   · PROMISED A REFUND (new): no Say no, and the fee share is included and fixed. True only when a move the sign-up or bill was told
--     of was TICKED ("Refund anyone who asks, in full, until the new day"), or when its stored fixed line is the old "cancels or
--     moves" line (ruling item 3), an empty stored line counting as the old one. Once true it stays true until the event starts,
--     whatever a later move says (/legal M4). A family's promise is stamped and never cleared; a team's is derived,
--     so a team that sends its list again after the move (or ends it) has taken the new day and loses it, as its told fact does.
--
--   club_event_moves.refund_all             NEW. The move's tick. Fixed once the move is saved (the emails go with it).
--   club_event_payments.move_promised_at    NEW. A family's payment was promised a refund at a move (the first such move). Never
--                                           cleared: unlike moved_at, an undone Mark received leaves it (M4: the family was told).
--   club_event_line_promises_move(text)     NEW. The stored fixed line is the old promise ("cancels or moves", or empty).
--   club_event_team_move_promised(signup)   NEW. A team's list was sent before a ticked move, or before any move when its bill keeps
--                                           the old line. Derived, as club_event_team_after_move is: a team that sends again after
--                                           the move has accepted the new day and the line it read then.
--   club_event_move                         RE-CREATED from mig 641 with p_refund_all (default false, so the old call keeps
--                                           working until the new code is live). Stamps move_promised_at; returns promised per
--                                           family sign-up and team (the emails pick their words by it, M2) and refundAll.
--   club_event_withdraw_ask                 RE-CREATED from mig 592: a payment promised at a move asks as the moved kind even
--                                           after an undone Mark received cleared moved_at.
--   club_event_withdraw_quote               RE-CREATED from mig 589: the fee share is fixed only for a promised payment.
--   club_event_withdraw_answer              RE-CREATED from mig 597: the no is refused only for a promised payment.
--   club_event_team_request_answer          RE-CREATED from mig 641: ES074 only for a promised team.
--
-- Unchanged: club_event_withdraw_reminders_due and club_event_team_reminders_due (every request after a move, S2); the cancel.
-- Production order (MANUAL_PROD_STEPS): after 641 and BEFORE the code that passes p_refund_all and reads move_promised_at.

begin;
set local lock_timeout = '15s';

-- The backfill at the end runs only on the run that adds the tick (a second run must not tick moves made since).
select set_config('mig648.fresh', (not exists (select 1 from information_schema.columns where table_schema = 'public'
  and table_name = 'club_event_moves' and column_name = 'refund_all'))::text, true);

alter table public.club_event_moves add column if not exists refund_all boolean not null default false;
comment on column public.club_event_moves.refund_all is
  'The Move window''s "Refund anyone who asks, in full, until the new day" (mig 648). Ticked: everyone told of this move is refunded in full on request (no Say no) until the event starts.';

alter table public.club_event_payments add column if not exists move_promised_at timestamptz;
comment on column public.club_event_payments.move_promised_at is
  'A family''s payment was promised a full refund on request at a move (a ticked move, or its stored fixed line was the old "cancels or moves" line). Never cleared (mig 648).';

-- ── The stored line is the old promise ────────────────────────────────────────────────────────────────────────────────────
create or replace function public.club_event_line_promises_move(p_line text)
returns boolean
language sql
immutable
set search_path = public, pg_temp
as $$
  select p_line is null or btrim(p_line) = '' or position('cancels or moves' in p_line) > 0
$$;
revoke all on function public.club_event_line_promises_move(text) from public, anon, authenticated;
grant execute on function public.club_event_line_promises_move(text) to service_role;

-- ── A team promised a refund at a move ────────────────────────────────────────────────────────────────────────────────────
-- A move after the team sent its list that was ticked, or any such move when the team's bill keeps the old line. A free list (no
-- bill) can read promised here, but there is nothing to refund: the callers ask it only of a list with a bill.
create or replace function public.club_event_team_move_promised(p_s public.club_event_signups)
returns boolean
language sql
stable
set search_path = public, pg_temp
as $$
  select p_s.kind = 'team' and p_s.sent_at is not null and exists (
    select 1 from club_event_moves mv
     where mv.event_id = p_s.event_id and mv.moved_at > p_s.sent_at
       and (mv.refund_all or exists (select 1 from club_event_payments m
                                      where m.signup_id = p_s.id and m.team_name is not null
                                        and club_event_line_promises_move(m.refund_fixed_line))))
$$;
revoke all on function public.club_event_team_move_promised(public.club_event_signups) from public, anon, authenticated;
grant execute on function public.club_event_team_move_promised(public.club_event_signups) to service_role;

-- ── Move this event, with the tick ────────────────────────────────────────────────────────────────────────────────────────
drop function if exists public.club_event_move(uuid, uuid, date, date, boolean, time, time, uuid, uuid, text);
create or replace function public.club_event_move(p_org uuid, p_event uuid, p_starts_on date, p_ends_on date, p_all_day boolean,
  p_start_time time without time zone, p_end_time time without time zone, p_venue uuid, p_actor uuid, p_actor_name text,
  p_refund_all boolean default false)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare v_e public.club_events%rowtype; v_today date := (now() at time zone 'America/Toronto')::date; v_move uuid;
  v_name text := left(btrim(coalesce(p_actor_name, '')), 120); v_loc text; v_addr text; v_signups jsonb; v_new public.club_events%rowtype;
  v_cut uuid[] := '{}'; v_teams jsonb; v_all boolean := coalesce(p_refund_all, false);
begin
  if char_length(v_name) = 0 then raise exception 'club_event_move: who'; end if;
  select * into v_e from club_events e where e.id = p_event and e.org_id = p_org for update;
  if not found then raise exception using errcode = 'ES052', message = 'gone'; end if;
  if v_e.cancelled_at is not null then raise exception using errcode = 'ES052', message = 'cancelled'; end if;
  if now() >= club_event_family_until(v_e) then raise exception using errcode = 'ES052', message = 'started'; end if;
  if p_starts_on is null or p_starts_on < v_today then raise exception using errcode = 'ES052', message = 'day_past'; end if;
  -- the venue: the club's own, active (or the one the event already holds)
  select left(v.name, 200), left(v.address, 300) into v_loc, v_addr from org_venues v
   where v.id = p_venue and v.org_id = p_org and (v.is_active or v.id = v_e.org_venue_id);
  if not found then raise exception using errcode = 'ES052', message = 'venue_gone'; end if;
  if p_venue = v_e.org_venue_id then v_loc := v_e.location; v_addr := v_e.location_address; end if;
  -- the end time alone is not a move (/legal S9): it edits in the window
  if (p_starts_on, coalesce(p_ends_on, p_starts_on), p_all_day, p_start_time, p_venue)
     is not distinct from (v_e.starts_on, v_e.ends_on, v_e.all_day, v_e.start_time, v_e.org_venue_id) then
    raise exception using errcode = 'ES052', message = 'nothing';
  end if;
  if club_event_priced_standing(v_e.id) = 0 then raise exception using errcode = 'ES052', message = 'no_one'; end if;

  -- ▶ 594: stamped with the clock NOW that the event lock is held (a landing that waited for this lock reads as paid AFTER the move).
  -- ▶ 648: the move keeps its tick.
  insert into club_event_moves(org_id, event_id, moved_at, moved_by, moved_by_name,
    from_starts_on, from_ends_on, from_all_day, from_start_time, from_end_time, from_venue_id, from_location, from_location_address,
    to_starts_on, to_ends_on, to_all_day, to_start_time, to_end_time, to_venue_id, to_location, to_location_address, refund_all)
  values (p_org, v_e.id, clock_timestamp(), p_actor, v_name,
    v_e.starts_on, v_e.ends_on, v_e.all_day, v_e.start_time, v_e.end_time, v_e.org_venue_id, v_e.location, v_e.location_address,
    p_starts_on, coalesce(p_ends_on, p_starts_on), p_all_day, case when p_all_day then null else p_start_time end,
    case when p_all_day then null else p_end_time end, p_venue, v_loc, v_addr, v_all)
  returning id into v_move;

  perform set_config('flhq.club_event_move', 'on', true);
  update club_events set starts_on = p_starts_on, ends_on = coalesce(p_ends_on, p_starts_on), all_day = p_all_day,
         start_time = case when p_all_day then null else p_start_time end, end_time = case when p_all_day then null else p_end_time end,
         org_venue_id = p_venue, location = v_loc, location_address = v_addr, updated_at = now()
   where id = v_e.id;
  perform set_config('flhq.club_event_move', 'off', true);

  -- ▶ 594 (gap 2): a spot still held BY HAND never outlasts the event's new start. A team's bill is never cut (▶ 641).
  select * into v_new from club_events e where e.id = v_e.id;
  select coalesce(array_agg(m.id), '{}') into v_cut from club_event_payments m
   where m.event_id = v_e.id and m.state = 'held' and m.rail is null and m.team_name is null
     and m.held_until > now() and m.held_until > club_event_signups_close_at(v_new);
  update club_event_payments m set held_until = greatest(least(m.held_until, club_event_signups_close_at(v_new)), now()), updated_at = now()
   where m.id = any(v_cut);

  -- The families told of this move: the money paid (or clearing) before it, and a family still on Stripe's page (a held record with
  -- a rail, ▶ 594 gap 3). This statement must never SET state: the paid_at trigger fires on `update of state` and would clear a held
  -- record's moved_at (592). ▶ 648: told is not promised. A payment is promised a refund on request when this move is ticked or its
  -- stored line is the old "cancels or moves" one; once promised it stays so (move_promised_at is never cleared, /legal M4).
  update club_event_payments m set moved_at = now(), updated_at = now(),
         move_promised_at = case when m.move_promised_at is not null then m.move_promised_at
                                 when v_all or club_event_line_promises_move(m.refund_fixed_line) then now() end
   where m.event_id = v_e.id and m.team_name is null and (m.state in ('paid', 'clearing') or (m.state = 'held' and m.rail is not null))
     and exists (select 1 from club_event_signups s where s.id = m.signup_id and s.state = 'coming');
  -- A family on a by-hand hold has not paid, so it is not told; but if its stored line is the old "cancels or moves" one, that line
  -- is the promise it pays under, and it keeps it (/review 2026-12-15 SHOULD 2). Never sets state (see above).
  update club_event_payments m set move_promised_at = now(), updated_at = now()
   where m.event_id = v_e.id and m.team_name is null and m.state = 'held' and m.rail is null and m.move_promised_at is null
     and club_event_line_promises_move(m.refund_fixed_line)
     and exists (select 1 from club_event_signups s where s.id = m.signup_id and s.state = 'coming');
  -- every held record takes the new day now; a team's bill, held or paid, too (▶ 641)
  update club_event_payments m set event_starts_on = p_starts_on, updated_at = now()
   where m.event_id = v_e.id and (m.state = 'held' or (m.team_name is not null and m.state = 'paid'))
     and exists (select 1 from club_event_signups s where s.id = m.signup_id and s.state = 'coming');
  -- /legal M2.2: a request open at the press becomes the moved kind at that moment (told; whether it can be refused is the payment's
  -- promise, ▶ 648).
  update club_event_withdraw_requests q set kind = 'moved'
   where q.state = 'open' and q.kind = 'ordinary'
     and q.payment_id in (select m.id from club_event_payments m where m.event_id = v_e.id and m.moved_at is not null);

  -- the families the app emails; ▶ 648 each says whether it was promised a refund (its email's words, /legal M2)
  select coalesce(jsonb_agg(jsonb_build_object('signupId', s.id, 'paymentId', m.id, 'kind',
           case when m.id is null then 'free'
                when m.state = 'held' then 'held'
                when m.state = 'clearing' then 'clearing'
                when m.reversed_at is not null and m.received_again_at is null then 'taken_back'
                else 'paid' end,
           'cutTo', case when m.id = any(v_cut) then m.held_until end,
           'promised', coalesce(m.move_promised_at is not null, false)) order by s.created_at), '[]'::jsonb)
    into v_signups
    from club_event_signups s
    left join club_event_payments m on m.signup_id = s.id
   where s.event_id = v_e.id and s.state = 'coming' and s.kind = 'family'
     and (m.id is null or m.state in ('held', 'clearing', 'paid'))
     and not (m.rail is not null and m.state = 'held');
  -- every team that SENT a list (▶ 641); ▶ 648 with its promise
  select coalesce(jsonb_agg(jsonb_build_object('signupId', s.id, 'teamId', s.rep_team_id, 'teamName', s.team_name,
           'paymentId', m.id,
           'requestId', (select r.id from club_event_team_requests r where r.signup_id = s.id and r.state = 'open'),
           'promised', club_event_team_move_promised(s))
           order by s.team_name, s.id), '[]'::jsonb)
    into v_teams
    from club_event_signups s
    left join club_event_payments m on m.signup_id = s.id and m.team_name is not null
   where s.event_id = v_e.id and s.kind = 'team' and s.state = 'coming';
  return jsonb_build_object('moveId', v_move, 'refundAll', v_all, 'signups', v_signups, 'teams', v_teams);
end $function$;
revoke all on function public.club_event_move(uuid, uuid, date, date, boolean, time, time, uuid, uuid, text, boolean) from public, anon, authenticated;
grant execute on function public.club_event_move(uuid, uuid, date, date, boolean, time, time, uuid, uuid, text, boolean) to service_role;

-- ── Ask to withdraw (from mig 592) ────────────────────────────────────────────────────────────────────────────────────────
create or replace function public.club_event_withdraw_ask(p_org uuid, p_signup uuid, p_version integer, p_people uuid[])
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare v_event public.club_events%rowtype; v_s public.club_event_signups%rowtype; v_m public.club_event_payments%rowtype;
  v_id uuid; v_n int; v_coming int; v_adults int; v_children int; v_kind text := 'ordinary'; v_told timestamptz;
begin
  select * into v_event from club_events e
   where e.id = (select s.event_id from club_event_signups s where s.id = p_signup and s.org_id = p_org) for update;
  select * into v_s from club_event_signups s where s.id = p_signup and s.org_id = p_org for update;
  if not found or v_s.link_version <> p_version or v_s.state <> 'coming' then
    raise exception using errcode = 'ES003', message = 'club_event_signup_gone';
  end if;
  if now() >= club_event_family_until(v_event) then raise exception using errcode = 'ES004', message = 'club_event_started'; end if;
  select * into v_m from club_event_payments m where m.signup_id = p_signup for update;
  if not found or v_m.state <> 'paid' or (v_m.reversed_at is not null and v_m.received_again_at is null)
     or v_event.cancelled_at is not null or v_m.total_cents <= 0 then
    raise exception using errcode = 'ES046', message = 'club_event_withdraw_refused';
  end if;
  if exists (select 1 from club_event_withdraw_requests q where q.payment_id = v_m.id and q.state = 'open') then
    raise exception using errcode = 'ES047', message = 'club_event_withdraw_open';
  end if;
  -- ▶ 648: a payment promised at a move stays told of it after an undone Mark received cleared moved_at.
  v_told := coalesce(v_m.moved_at, v_m.move_promised_at);
  if v_told is not null then v_kind := 'moved'; end if;                                                    -- ▶ 592
  p_people := array(select distinct unnest(p_people));
  select count(*)::int, count(*) filter (where not p.is_child)::int, count(*) filter (where p.is_child)::int into v_n, v_adults, v_children
    from club_event_signup_people p
   where p.signup_id = p_signup and p.coming and p.id = any(p_people)
     and not exists (select 1 from club_event_withdraw_requests q where q.id = p.withdraw_request_id and q.state = 'declined'
                      and (v_told is null or q.answered_at > v_told));                                  -- ▶ 592
  if v_n = 0 or v_n <> coalesce(array_length(p_people, 1), 0) then
    raise exception using errcode = 'ES046', message = 'club_event_withdraw_refused';
  end if;
  select count(*)::int into v_coming from club_event_signup_people p where p.signup_id = p_signup and p.coming;
  insert into club_event_withdraw_requests(org_id, payment_id, signup_id, kind, everyone, adult_count, child_count)
  values (p_org, v_m.id, p_signup, v_kind, v_n = v_coming, v_adults, v_children)
  returning id into v_id;
  update club_event_signup_people set withdraw_request_id = v_id, updated_at = now() where id = any(p_people);
  return v_id;
end $$;
revoke all on function public.club_event_withdraw_ask(uuid, uuid, integer, uuid[]) from public, anon, authenticated;
grant execute on function public.club_event_withdraw_ask(uuid, uuid, integer, uuid[]) to service_role;

-- ── The figure a request refunds (from mig 589) ───────────────────────────────────────────────────────────────────────────
create or replace function public.club_event_withdraw_quote(p_request uuid, p_fee boolean)
returns table(tickets integer, fee integer, tickets_tax integer, fee_tax integer, fee_share integer, already integer)
language plpgsql
stable
set search_path = public, pg_temp
as $function$
declare v_q public.club_event_withdraw_requests%rowtype; v_m public.club_event_payments%rowtype; v_left record; v_prices int;
  v_s record; v_p record; v_online boolean;
begin
  select * into v_q from club_event_withdraw_requests where id = p_request;
  select * into v_m from club_event_payments where id = v_q.payment_id;
  v_online := v_m.rail is not null and v_m.received_again_at is null;
  select * into v_left from club_event_refund_left(v_m);
  -- "$50.00 already refunded in Stripe on this sign-up" (ruling 7): what the club sent back in its own dashboard
  select coalesce(sum(r.amount_cents), 0)::int into already from club_event_refunds r
   where r.payment_id = v_m.id and r.reason = 'stripe_dashboard' and r.status in ('pending', 'succeeded');
  if v_q.everyone then
    tickets := v_left.tickets; fee := v_left.fee; fee_share := v_left.fee;
  else
    select coalesce(sum(case when p.is_child then v_m.child_cents else v_m.adult_cents end), 0)::int into v_prices
      from club_event_signup_people p where p.withdraw_request_id = v_q.id and p.coming;
    tickets := least(v_prices, v_left.tickets);
    fee_share := case when v_online and v_m.fee_payer = 'family' and v_m.total_cents > 0
                      then least(round(v_m.fee_cents::numeric * v_prices / v_m.total_cents)::int, v_left.fee) else 0 end;
    -- ▶ 648: the fee share is fixed only when a move promised a refund (not for every request after a move).
    fee := case when p_fee or v_m.move_promised_at is not null then fee_share else 0 end;
  end if;
  select * into v_s from club_event_refund_split(v_m, tickets, fee, null);
  tickets_tax := v_s.tickets_tax; fee_tax := v_s.fee_tax;
  return next;
end $function$;
revoke all on function public.club_event_withdraw_quote(uuid, boolean) from public, anon, authenticated;
grant execute on function public.club_event_withdraw_quote(uuid, boolean) to service_role;

-- ── Answer to a family's request (from mig 597) ───────────────────────────────────────────────────────────────────────────
create or replace function public.club_event_withdraw_answer(p_org uuid, p_request uuid, p_yes boolean, p_fee boolean, p_actor uuid,
  p_actor_name text, p_expect integer default null)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare v_q public.club_event_withdraw_requests%rowtype; v_m public.club_event_payments%rowtype; v_r public.club_event_refunds%rowtype;
  v_quote record; v_ids uuid[]; v_res jsonb; v_signup uuid; v_name text := left(btrim(coalesce(p_actor_name, '')), 120);
begin
  if char_length(v_name) = 0 then raise exception 'club_event_withdraw_answer: who'; end if;
  select q.signup_id into v_signup from club_event_withdraw_requests q where q.id = p_request and q.org_id = p_org;
  if not found then raise exception using errcode = 'ES048', message = 'club_event_withdraw_answered'; end if;
  perform 1 from club_events e where e.id = (select s.event_id from club_event_signups s where s.id = v_signup) for update;
  perform 1 from club_event_signups s where s.id = v_signup for update;
  select * into v_q from club_event_withdraw_requests q where q.id = p_request for update;
  select * into v_m from club_event_payments m where m.id = v_q.payment_id for update;
  if v_q.state <> 'open' then raise exception using errcode = 'ES048', message = 'club_event_withdraw_answered'; end if;

  -- ▶ 594 (gap 4): a yes carries the amount the club read; worked again here under the locks, a different figure refuses (ES053).
  if p_yes and p_expect is not null then
    select * into v_quote from club_event_withdraw_quote(v_q.id, coalesce(p_fee, false));
    if v_quote.tickets + v_quote.fee is distinct from p_expect then
      raise exception using errcode = 'ES053', message = 'club_event_figures_changed';
    end if;
  end if;

  if not p_yes then
    -- ▶ 592: the club may not refuse a request a move promised to refund, UNLESS there is nothing left to refund (the payment taken
    -- back since, or the sign-up off the list). ▶ 648: only a PROMISED payment (a ticked move, or the old "cancels or moves" line);
    -- after an unticked move the club answers yes or no as for any request.
    if v_m.move_promised_at is not null and not (v_m.state <> 'paid' or (v_m.reversed_at is not null and v_m.received_again_at is null)
        or not exists (select 1 from club_event_signups s where s.id = v_signup and s.state = 'coming')) then
      raise exception using errcode = 'ES046', message = 'club_event_withdraw_refused';
    end if;
    update club_event_withdraw_requests set state = 'declined', answered_at = now(), answered_by = p_actor, answered_by_name = v_name
     where id = v_q.id;
    return jsonb_build_object('requestId', v_q.id, 'answer', 'no', 'everyone', v_q.everyone);
  end if;

  -- ▶ 597: every yes meets these two guards.
  if v_signup is null or v_m.state <> 'paid' or (v_m.reversed_at is not null and v_m.received_again_at is null)
     or not exists (select 1 from club_event_signups s where s.id = v_signup and s.state = 'coming') then
    raise exception using errcode = 'ES050', message = 'club_event_withdraw_payment_gone';
  end if;
  if exists (select 1 from club_event_refunds r where r.payment_id = v_m.id and r.reason <> 'late_payment'
              and r.status in ('waiting', 'pending', 'by_hand')) then
    raise exception using errcode = 'ES049', message = 'club_event_refund_under_way';
  end if;

  if v_q.everyone then
    -- ruling 8: Refund and take off the list (the fee back in full, no tick); the names stay under Refunded (mig 586).
    v_res := club_event_refund_take_off(p_org, v_signup, p_actor, v_name);
    update club_event_withdraw_requests set state = 'approved', answered_at = now(), answered_by = p_actor, answered_by_name = v_name,
           fee_ticked = true, closed_by = null, refund_id = nullif(v_res->>'refundId', '')::uuid
     where id = v_q.id;
    return jsonb_build_object('requestId', v_q.id, 'answer', 'yes', 'everyone', true, 'refundId', v_res->'refundId',
      'status', v_res->'status', 'rail', v_res->'rail',
      'amountCents', coalesce((select amount_cents from club_event_refunds where id = nullif(v_res->>'refundId', '')::uuid), 0));
  end if;

  -- ▶ 594: with an expected amount the quote above IS the figure refunded, never worked a second time.
  if p_expect is null then
    select * into v_quote from club_event_withdraw_quote(v_q.id, coalesce(p_fee, false));
  end if;
  if v_quote.tickets + v_quote.fee > 0 then
    v_r := club_event_refund_open_parts(v_m, 'withdraw', v_quote.tickets, v_quote.fee, p_actor, v_name);
  end if;
  select array_agg(p.id) into v_ids from club_event_signup_people p where p.withdraw_request_id = v_q.id and p.coming;
  -- /legal 4B S4: a person who comes off keeps no answers (health included); the name rides the sign-up's clock.
  delete from club_form_answers a where a.subject_table = 'club_event_signup_people' and a.subject_id = any(v_ids);
  update club_event_signup_people set coming = false, withdrawn_at = now(), updated_at = now() where id = any(v_ids);
  update club_event_withdraw_requests set state = 'approved', answered_at = now(), answered_by = p_actor, answered_by_name = v_name,
         fee_ticked = (v_quote.fee > 0), refund_id = v_r.id
   where id = v_q.id;
  if v_r.id is null then perform club_event_receipt_reissue(v_m.id, null); end if;
  return jsonb_build_object('requestId', v_q.id, 'answer', 'yes', 'everyone', false, 'refundId', v_r.id, 'status',
    coalesce(v_r.status, 'nothing'), 'rail', v_r.rail, 'amountCents', coalesce(v_r.amount_cents, 0));
end $function$;
revoke all on function public.club_event_withdraw_answer(uuid, uuid, boolean, boolean, uuid, text, integer) from public, anon, authenticated;
grant execute on function public.club_event_withdraw_answer(uuid, uuid, boolean, boolean, uuid, text, integer) to service_role;

-- ── Answer to a team's take-off request (from mig 641) ────────────────────────────────────────────────────────────────────
create or replace function public.club_event_team_request_answer(p_org uuid, p_request uuid, p_yes boolean, p_actor uuid,
  p_actor_name text, p_expect integer default null)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_r public.club_event_team_requests%rowtype; v_m public.club_event_payments%rowtype; v_a int; v_c int; v_amt int; v_out jsonb := '{}'::jsonb;
  v_team uuid; v_s public.club_event_signups%rowtype;
begin
  if p_actor_name is null or char_length(btrim(p_actor_name)) = 0 then raise exception 'club_event_team_request_answer: who'; end if;
  select * into v_r from club_event_team_requests where id = p_request and org_id = p_org;
  if not found then raise exception using errcode = 'ES071', message = 'club_event_team_request_gone'; end if;
  perform 1 from club_events e where e.id = v_r.event_id for update;
  select * into v_s from club_event_signups s where s.id = v_r.signup_id for update;
  v_team := v_s.rep_team_id;
  if v_r.payment_id is not null then select * into v_m from club_event_payments m where m.id = v_r.payment_id for update; end if;
  select * into v_r from club_event_team_requests where id = p_request for update;
  if v_r.state <> 'open' or v_m.id is null then raise exception using errcode = 'ES071', message = 'club_event_team_request_gone'; end if;
  -- ▶ 641: the club moved the event after this team sent its list, so it takes the people off (it can't say no).
  -- ▶ 648: only when that move promised it (ticked) or the bill keeps the old "cancels or moves" line.
  if not p_yes and club_event_team_move_promised(v_s) then
    raise exception using errcode = 'ES074', message = 'club_event_team_request_after_move';
  end if;
  select count(*) filter (where not is_child), count(*) filter (where is_child) into v_a, v_c
    from club_event_signup_people where request_id = v_r.id and coming and taken_off_at is null;
  -- Nothing left on it: close it and answer gone (a return, not a raise, so the close holds).
  if v_a + v_c = 0 then
    update club_event_team_requests set state = 'closed' where id = v_r.id;
    return jsonb_build_object('gone', true);
  end if;
  v_amt := v_a * v_m.adult_cents + v_c * v_m.child_cents;
  -- ▶ 641 (C8): required.
  if p_expect is null or p_expect <> least(v_amt, (select owed from club_event_team_bill_money(v_m.id))) then
    raise exception using errcode = 'ES070', message = 'club_event_team_bill_moved';
  end if;
  if p_yes then
    v_out := club_event_team_bill_lower(v_m.id, v_a, v_c, p_actor, p_actor_name);
    delete from club_form_answers a using club_event_signup_people p
     where a.subject_table = 'club_event_signup_people' and a.subject_id = p.id and p.request_id = v_r.id and p.coming and p.taken_off_at is null;
    update club_event_signup_people set coming = false, pending = null, taken_off_at = now(), updated_at = now()
     where request_id = v_r.id and coming and taken_off_at is null;
    -- Everyone off: the team isn't coming (the bill stays, credited).
    if not exists (select 1 from club_event_signup_people where signup_id = v_r.signup_id and coming) then
      update club_event_signups set state = 'not_coming', ended_at = now(), updated_at = now() where id = v_r.signup_id;
    end if;
    update club_event_team_requests set state = 'yes', answered_at = now(), answered_by = p_actor,
           answered_by_name = left(btrim(p_actor_name), 120), off_adults = v_a, off_children = v_c,
           lowered_cents = (v_out->>'amountCents')::int, credit_note_id = nullif(v_out->>'creditNoteId', '')::uuid,
           refund_id = nullif(v_out->>'refundId', '')::uuid
     where id = v_r.id;
  else
    update club_event_team_requests set state = 'no', answered_at = now(), answered_by = p_actor,
           answered_by_name = left(btrim(p_actor_name), 120), off_adults = v_a, off_children = v_c
     where id = v_r.id;
    update club_event_signup_people set asked_off_at = null, updated_at = now() where request_id = v_r.id;
  end if;
  return v_out || jsonb_build_object('requestId', v_r.id, 'yes', p_yes, 'teamId', v_team, 'eventId', v_r.event_id,
    'paymentId', v_m.id, 'offAdults', v_a, 'offChildren', v_c, 'loweredCents', v_amt);
end $function$;
revoke all on function public.club_event_team_request_answer(uuid, uuid, boolean, uuid, text, int) from public, anon, authenticated;
grant execute on function public.club_event_team_request_answer(uuid, uuid, boolean, uuid, text, int) to service_role;

-- ── Moves made before this migration promised everyone told (/accounting build review SHOULD 1) ──────────────────────────
-- Until now every move refunded anyone who asked, with no Say no, and the emails said so. So each move already made counts as
-- ticked (a team's promise reads it), and each family payment already told of one is promised (stamped at the day it was told).
-- Production held no moves and no event payments on 2026-12-15; on dev this keeps the walked fixtures' words true.
update public.club_event_moves set refund_all = true where not refund_all and current_setting('mig648.fresh') = 'true';
update public.club_event_payments set move_promised_at = moved_at
 where moved_at is not null and move_promised_at is null and team_name is null and current_setting('mig648.fresh') = 'true';

commit;
