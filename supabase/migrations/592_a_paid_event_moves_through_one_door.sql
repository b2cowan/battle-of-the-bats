-- 592 · A paid event moves through one door: Move this event (Board Ready Stage 5 Part 4 Session 4B, Session 2, 2026-12-03).
--
-- Plan of record: docs/projects/active/BOARD_READY_PLAN.md Stage 5, "Part 4 Session 4B RULED 2026-12-02" (rulings 1, 2) and
-- "Part 4 Session 4B, Session 2 opened 2026-12-03" (owner calls 1–3, and the shape ruled "yes, as recommended" 2026-12-03).
-- Build prompt docs/projects/active/BOARD_READY_STAGE5_P4_S4B_BUILD_PROMPT.md Session 2. Reviews:
-- docs/agents/legal/BOARD_READY_STAGE5_P4_SESSION4B_REVIEW.md (M1, M2, M3, M5, S6, S7, S8, S9) and
-- docs/agents/accounting/BOARD_READY_STAGE5_P4_SESSION4B_REVIEW.md (SHOULD 3; the Session 1 re-check's decision 1).
--
--   1. club_event_moves (NEW): each press of Move it and tell them — when, who, the day, time and venue before and after. No family
--      information. The family's page reads "Moved from {day}" and the club's page notice "Moved to {day}" from it.
--   2. club_event_payments.moved_at: stamped on every payment PAID or CLEARING (a sign-up still coming) at the moment of a move.
--      It is what makes a later request the after-move kind (ruling 2, /legal M2): no Say no, the fee share fixed. A family that
--      pays after the move paid knowing the new day: its request is the ordinary kind (owner 2026-12-03, as recommended).
--   3. club_event_move(): the one door. Refuses a cancelled event, one that has started (/legal S6), a new day already past, a
--      move that changes nothing, and an event with nobody priced standing (that one edits in its window, silently, as today).
--      Changes the event, writes the move, stamps the payments, turns an open request into the moved kind (/legal M2.2), and
--      returns every standing sign-up with the wording its email takes (/legal M1: paid · clearing · taken_back · held · free).
--   4. club_events_move_guard (NEW trigger): while anyone with a price is standing, the day (several days, all day), the start
--      time and the venue (its id and its copied words, so a Venue library rename is caught) change only through
--      club_event_move() (/legal M5, S8). The end time stays free and stamps club_events.end_time_changed_at (/legal S9).
--   5. club_event_credit_notes.event_moved_from: a note issued after a move prints the new day "(moved from {paid-for day})"
--      (/accounting SHOULD 3). Receipt versions 2+ carry the event's day, time and venue as at their issue (decision 1).
--   6. club_event_withdraw_requests.reminded_at and club_event_withdraw_reminders_due(): an after-move request unanswered 7 days
--      from the later of its asking and the move gets ONE reminder in Needs attention (/legal S7; owner call 2).
--
--   7. club_event_payments.paid_at (amended 2026-12-03, /accounting Session 2 re-check MUST-FIX 1): when a payment first stood as clearing
--      or paid, set by a trigger; a payment still HELD at a move takes the new day on its record at the press, so a family that pays
--      after a move gets a receipt and notes that name one day throughout.
--
-- Re-created from mig 589 (changes marked ▶ 592): club_event_withdraw_ask (the kind from moved_at; a no from before the move no
-- longer closes the door, /legal M2.3), club_event_refund_done (the note's day), club_event_receipt_body (the event's facts),
-- club_event_withdraw_answer (a moved request whose payment is gone closes with a no).
--
-- Errors: ES051 a day, start time or venue changed outside Move this event while priced sign-ups stand (DETAIL = people);
-- ES052 Move this event refused (MESSAGE says why: cancelled, started, day_past, nothing, no_one, venue_gone).

begin;

-- ─── 1 · The moves ───────────────────────────────────────────────────────────────────────────────────────────────────

create table if not exists public.club_event_moves (
  id                    uuid primary key default gen_random_uuid(),
  org_id                uuid not null references public.organizations(id) on delete cascade,
  event_id              uuid not null references public.club_events(id) on delete cascade,
  moved_at              timestamptz not null default now(),
  moved_by              uuid references auth.users(id) on delete set null,
  moved_by_name         text not null check (char_length(btrim(moved_by_name)) between 1 and 120),
  from_starts_on        date not null,
  from_ends_on          date not null,
  from_all_day          boolean not null,
  from_start_time       time,
  from_end_time         time,
  from_venue_id         uuid,
  from_location         text not null,
  from_location_address text,
  to_starts_on          date not null,
  to_ends_on            date not null,
  to_all_day            boolean not null,
  to_start_time         time,
  to_end_time           time,
  to_venue_id           uuid,
  to_location           text not null,
  to_location_address   text,
  created_at            timestamptz not null default now()
);
create index if not exists club_event_moves_event_idx on public.club_event_moves (event_id, moved_at);
create index if not exists club_event_moves_org_idx on public.club_event_moves (org_id);
alter table public.club_event_moves enable row level security;
revoke all on public.club_event_moves from public, anon, authenticated, service_role;
-- no-service-role-grant: club_event_moves — read-only to the server; every row is written by club_event_move (mig 592)
grant select on public.club_event_moves to service_role;
comment on table public.club_event_moves is
  'Each Move this event on a club event with priced sign-ups standing (Board Ready Stage 5 Part 4 Session 4B, Session 2, mig 592; 4B ruling 1, Part 4 ruling 9; /legal 4B M1, M5): when, who pressed it (moved_by, the name as written then), and the day, times and venue before (from_*) and after (to_*). Written only by club_event_move(). Holds no family information. The family''s Your sign-up reads "Moved from {from_starts_on}" from the latest move after its sign-up; the club''s page notice reads the latest move. Kept with the event.';

alter table public.club_events add column if not exists end_time_changed_at timestamptz;
comment on column public.club_events.end_time_changed_at is
  'When the end time last changed outside Move this event (mig 592; /legal 4B S9). The end time is not a move: it edits in the event window with no email, and Your sign-up of a paid sign-up made before it reads "The end time changed." under When. Stamped by the club_events_move_guard trigger; null = never changed.';

alter table public.club_event_payments add column if not exists moved_at timestamptz;
comment on column public.club_event_payments.moved_at is
  'The last Move this event while this payment was PAID or CLEARING on a sign-up still coming (mig 592; 4B ruling 2, /legal 4B M2). Set: a request to withdraw is the after-move kind (no Say no, the fee share fixed), and a no given before it no longer closes the door. Null: never moved since it was paid (a family that paid after a move paid knowing the new day: its request is ordinary). Written only by club_event_move().';

-- ▶ amended 2026-12-03 (/accounting Session 2 re-check, MUST-FIX 1): when a payment first stood as clearing or paid. Receipt version 1
-- takes the event's time and venue from the first move AFTER this moment, not after the record was made: a family still HELD at a
-- move paid knowing the new day, so that move is not one its receipt has to explain. Kept (not cleared) once set; cleared by an undone
-- Mark received (back to held). Written only by the trigger below.
alter table public.club_event_payments add column if not exists paid_at timestamptz;
comment on column public.club_event_payments.paid_at is
  'When this payment first stood as clearing or paid (mig 592, /accounting Session 2 re-check MUST-FIX 1); null while held, and after an undone Mark received. Set by the club_event_payments_paid_at trigger. Anchors receipt version 1''s event time and venue: the first Move this event after paid_at says what they were. A payment that predates 592 and stood paid or clearing is backfilled with its created_at.';
update public.club_event_payments set paid_at = created_at where paid_at is null and state in ('paid', 'clearing');

create or replace function public.club_event_payments_paid_at()
returns trigger language plpgsql set search_path = public, pg_temp as $$
begin
  if new.state in ('paid', 'clearing') then
    if new.paid_at is null then new.paid_at := now(); end if;
  elsif new.state = 'held' then
    new.paid_at := null;
    new.moved_at := null;   -- an undone Mark received: paid again later, the family pays knowing whatever day stands then
  end if;
  return new;
end $$;
revoke all on function public.club_event_payments_paid_at() from public, anon, authenticated;
drop trigger if exists club_event_payments_paid_at on public.club_event_payments;
create trigger club_event_payments_paid_at
  before insert or update of state on public.club_event_payments
  for each row execute function public.club_event_payments_paid_at();

alter table public.club_event_withdraw_requests add column if not exists reminded_at timestamptz;
comment on column public.club_event_withdraw_requests.reminded_at is
  'When the club''s desk was reminded of an after-move request unanswered 7 days (mig 592; /legal 4B S7): once, by club_event_withdraw_reminders_due() in the daily job. Never a family email.';

alter table public.club_event_credit_notes add column if not exists event_moved_from date;
comment on column public.club_event_credit_notes.event_moved_from is
  'A note issued after Move this event changed the day (mig 592; /accounting 4B SHOULD 3): the day the family paid for, printed "(moved from …)" after event_starts_on, which is then the event''s day at issue. Null when the day never moved.';

-- ─── 2 · Who stands with a price ─────────────────────────────────────────────────────────────────────────────────────

-- Anyone coming on a sign-up whose payment is held, clearing or paid (the money guard's ES020 count, mig 584): the people a move
-- must tell. A count, never names.
create or replace function public.club_event_priced_standing(p_event uuid)
returns integer language sql stable set search_path = public, pg_temp as $$
  select count(*)::int
    from club_event_signup_people p
    join club_event_signups s on s.id = p.signup_id and s.state = 'coming'
    join club_event_payments m on m.signup_id = s.id and m.state in ('held', 'clearing', 'paid')
   where p.event_id = p_event and p.coming
$$;
revoke all on function public.club_event_priced_standing(uuid) from public, anon, authenticated;
grant execute on function public.club_event_priced_standing(uuid) to service_role;

-- ─── 3 · The guard on every other door (/legal 4B M5, S8, S9) ────────────────────────────────────────────────────────

create or replace function public.club_events_move_guard()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare v_n int;
begin
  if coalesce(current_setting('flhq.club_event_move', true), '') = 'on' then return new; end if;  -- club_event_move()
  -- An organization being deleted sets its venues' events to no venue on the way out.
  if not exists (select 1 from organizations o where o.id = old.org_id) then return new; end if;
  if new.end_time is distinct from old.end_time then new.end_time_changed_at := now(); end if;
  if (new.starts_on, new.ends_on, new.all_day, new.start_time, new.org_venue_id, new.location, new.location_address)
     is not distinct from (old.starts_on, old.ends_on, old.all_day, old.start_time, old.org_venue_id, old.location, old.location_address) then
    return new;
  end if;
  v_n := club_event_priced_standing(old.id);
  if v_n > 0 then
    raise exception using errcode = 'ES051', message = 'club_event_moves_through_its_door', detail = v_n::text;
  end if;
  return new;
end $$;
revoke all on function public.club_events_move_guard() from public, anon, authenticated;
drop trigger if exists club_events_move_guard on public.club_events;
create trigger club_events_move_guard
  before update of starts_on, ends_on, all_day, start_time, end_time, org_venue_id, location, location_address on public.club_events
  for each row execute function public.club_events_move_guard();

-- ─── 4 · Move this event ─────────────────────────────────────────────────────────────────────────────────────────────

-- Returns {moveId, signups: [{signupId, paymentId, kind}]}: every sign-up still coming that holds spots with a price, or for $0.00,
-- with the wording its email takes (/legal 4B M1). A family still on the card page made no sign-up and is never told.
create or replace function public.club_event_move(p_org uuid, p_event uuid, p_starts_on date, p_ends_on date, p_all_day boolean,
  p_start_time time, p_end_time time, p_venue uuid, p_actor uuid, p_actor_name text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare v_e public.club_events%rowtype; v_today date := (now() at time zone 'America/Toronto')::date; v_move uuid;
  v_name text := left(btrim(coalesce(p_actor_name, '')), 120); v_loc text; v_addr text; v_signups jsonb;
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

  insert into club_event_moves(org_id, event_id, moved_by, moved_by_name,
    from_starts_on, from_ends_on, from_all_day, from_start_time, from_end_time, from_venue_id, from_location, from_location_address,
    to_starts_on, to_ends_on, to_all_day, to_start_time, to_end_time, to_venue_id, to_location, to_location_address)
  values (p_org, v_e.id, p_actor, v_name,
    v_e.starts_on, v_e.ends_on, v_e.all_day, v_e.start_time, v_e.end_time, v_e.org_venue_id, v_e.location, v_e.location_address,
    p_starts_on, coalesce(p_ends_on, p_starts_on), p_all_day, case when p_all_day then null else p_start_time end,
    case when p_all_day then null else p_end_time end, p_venue, v_loc, v_addr)
  returning id into v_move;

  perform set_config('flhq.club_event_move', 'on', true);
  update club_events set starts_on = p_starts_on, ends_on = coalesce(p_ends_on, p_starts_on), all_day = p_all_day,
         start_time = case when p_all_day then null else p_start_time end, end_time = case when p_all_day then null else p_end_time end,
         org_venue_id = p_venue, location = v_loc, location_address = v_addr, updated_at = now()
   where id = v_e.id;
  perform set_config('flhq.club_event_move', 'off', true);

  -- /legal M2: the money paid (or clearing) before the move is owed back on request, with no Say no.
  update club_event_payments m set moved_at = now(), updated_at = now()
   where m.event_id = v_e.id and m.state in ('paid', 'clearing')
     and exists (select 1 from club_event_signups s where s.id = m.signup_id and s.state = 'coming');
  -- ▶ amended (/accounting Session 2 re-check, MUST-FIX 1): a sign-up still HELD pays knowing the new day, so its record takes the
  -- new day now (moved_at stays null: its request is the ordinary kind). Its receipt and notes then print one day throughout.
  update club_event_payments m set event_starts_on = p_starts_on, updated_at = now()
   where m.event_id = v_e.id and m.state = 'held'
     and exists (select 1 from club_event_signups s where s.id = m.signup_id and s.state = 'coming');
  -- /legal M2.2: a request open at the press becomes the moved kind at that moment.
  update club_event_withdraw_requests q set kind = 'moved'
   where q.state = 'open' and q.kind = 'ordinary'
     and q.payment_id in (select m.id from club_event_payments m where m.event_id = v_e.id and m.moved_at is not null);

  select coalesce(jsonb_agg(jsonb_build_object('signupId', s.id, 'paymentId', m.id, 'kind',
           case when m.id is null then 'free'
                when m.state = 'held' then 'held'
                when m.state = 'clearing' then 'clearing'
                when m.reversed_at is not null and m.received_again_at is null then 'taken_back'
                else 'paid' end) order by s.created_at), '[]'::jsonb)
    into v_signups
    from club_event_signups s
    left join club_event_payments m on m.signup_id = s.id
   where s.event_id = v_e.id and s.state = 'coming'
     and (m.id is null or m.state in ('held', 'clearing', 'paid'))
     and not (m.rail is not null and m.state = 'held');
  return jsonb_build_object('moveId', v_move, 'signups', v_signups);
end $$;
revoke all on function public.club_event_move(uuid, uuid, date, date, boolean, time, time, uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.club_event_move(uuid, uuid, date, date, boolean, time, time, uuid, uuid, text) to service_role;

-- ─── 5 · The 7-day reminder (/legal 4B S7) ───────────────────────────────────────────────────────────────────────────

-- Claims (stamps) each after-move request still open 7 days after the later of its asking and the move, once. Returns what the
-- desk notice needs: the request, its event and organization (the contact's name is read from the payment record by the caller).
create or replace function public.club_event_withdraw_reminders_due(p_now timestamptz)
returns table(request_id uuid, org_id uuid, event_id uuid, payment_id uuid)
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  return query
  with due as (
    select q.id from club_event_withdraw_requests q join club_event_payments m on m.id = q.payment_id
     where q.state = 'open' and q.kind = 'moved' and q.reminded_at is null
       and greatest(q.asked_at, coalesce(m.moved_at, q.asked_at)) <= p_now - interval '7 days'
     for update of q skip locked
  )
  update club_event_withdraw_requests q set reminded_at = p_now
    from due, club_event_payments m
   where q.id = due.id and m.id = q.payment_id
  returning q.id, q.org_id, m.event_id, q.payment_id;
end $$;
revoke all on function public.club_event_withdraw_reminders_due(timestamptz) from public, anon, authenticated;
grant execute on function public.club_event_withdraw_reminders_due(timestamptz) to service_role;

-- ─── 6 · Re-created from mig 589 (changes marked ▶ 592) ──────────────────────────────────────────────────────────────

-- The receipt's body: ▶ 592 the event's day, time and venue as at this version's issue (the Session 1 re-check's decision 1), and
-- the day paid for when a move changed it.
create or replace function public.club_event_receipt_body(p_m public.club_event_payments, p_refunds boolean)
returns jsonb language plpgsql stable set search_path = public, pg_temp as $$
declare v_fee int := case when p_m.fee_payer = 'family' then p_m.fee_cents else 0 end;
  v_fee_tax int := case when p_m.fee_payer = 'family' then p_m.fee_tax_cents else 0 end;
  v_charge int; v_adults int := p_m.adult_count; v_children int := p_m.child_count;
  v_off_fee int := 0; v_tt int := 0; v_ft int := 0; v_back int := 0; v_whole boolean := false;
  v_refunds jsonb := '[]'::jsonb; v_rows jsonb := '[]'::jsonb; v_notes jsonb := '[]'::jsonb; v_r record; v_q record;
  v_e public.club_events%rowtype; v_event jsonb := null;                                                   -- ▶ 592
begin
  v_charge := p_m.total_cents + case when p_m.rail is not null and p_m.received_again_at is null then v_fee else 0 end;
  if p_m.rail is null or p_m.received_again_at is not null then v_fee := 0; v_fee_tax := 0; end if;
  if p_refunds then
    for v_r in select r.*, n.seq as note_seq from club_event_refunds r
                 left join club_event_credit_notes n on n.refund_id = r.id and n.cancelled_at is null
                where r.payment_id = p_m.id and r.reason <> 'late_payment' and r.status = 'succeeded'
                order by r.succeeded_at, r.created_at, r.id loop
      v_back := v_back + v_r.amount_cents; v_tt := v_tt + v_r.tickets_tax_cents; v_ft := v_ft + v_r.fee_tax_cents;
      v_refunds := v_refunds || jsonb_build_array(jsonb_build_object('on', v_r.refunded_on, 'amountCents', v_r.amount_cents));
      if v_r.reason = 'stripe_dashboard' and not v_r.whole then
        -- a refund that took nobody off: its own dated row (/accounting 4B MUST 1)
        v_rows := v_rows || jsonb_build_array(jsonb_build_object('on', v_r.refunded_on, 'amountCents', v_r.amount_cents,
          'taxCents', v_r.tax_back_cents, 'noteSeq', v_r.note_seq));
      else
        v_off_fee := v_off_fee + v_r.fee_back_cents;
        if v_r.reason <> 'withdraw' then v_whole := true; end if;
      end if;
    end loop;
    for v_q in select q.adult_count, q.child_count from club_event_withdraw_requests q
                left join club_event_refunds r on r.id = q.refund_id
                where q.payment_id = p_m.id and q.state = 'approved' and not q.everyone
                  and (q.refund_id is null or r.status = 'succeeded') loop
      v_adults := v_adults - v_q.adult_count; v_children := v_children - v_q.child_count;
    end loop;
    if v_whole then v_adults := 0; v_children := 0; end if;
    select coalesce(jsonb_agg(n.id order by n.seq), '[]'::jsonb) into v_notes
      from club_event_credit_notes n where n.payment_id = p_m.id and n.cancelled_at is null;
  end if;
  -- ▶ 592: the event as at this version (a later move never shifts it); the day paid for when a move changed the day.
  select * into v_e from club_events e where e.id = p_m.event_id;
  if found then
    v_event := jsonb_build_object('day', v_e.starts_on, 'allDay', v_e.all_day, 'startTime', v_e.start_time, 'venue', v_e.location,
      'movedFrom', case when p_m.moved_at is not null and v_e.starts_on is distinct from p_m.event_starts_on then p_m.event_starts_on end);
  end if;
  return jsonb_build_object(
    'adults', greatest(v_adults, 0), 'children', greatest(v_children, 0), 'priceKind', p_m.price_kind,
    'adultCents', p_m.adult_cents, 'childCents', p_m.child_cents,
    'feeCents', greatest(v_fee - v_off_fee, 0), 'feeTaxCents', greatest(v_fee_tax - v_ft, 0),
    'ticketsTaxCents', greatest(p_m.tax_cents - v_tt, 0), 'chargeCents', v_charge, 'totalCents', greatest(v_charge - v_back, 0),
    'refunds', v_refunds, 'rows', v_rows, 'notes', v_notes, 'event', v_event);                              -- ▶ 592
end $$;
revoke all on function public.club_event_receipt_body(public.club_event_payments, boolean) from public, anon, authenticated;

-- A refund settled: ▶ 592 its credit note, issued after a move that changed the day, prints the event's day with the day paid for.
create or replace function public.club_event_refund_done(p_refund uuid, p_day date, p_method text)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_r public.club_event_refunds%rowtype; v_m public.club_event_payments%rowtype; v_l record;
  v_seq int; v_number text; v_note uuid; v_today date := (now() at time zone 'America/Toronto')::date;
  v_charge int; v_before int;
  v_event_day date; v_moved_from date;                                                                     -- ▶ 592
begin
  select * into v_r from club_event_refunds where id = p_refund;
  select * into v_m from club_event_payments where id = v_r.payment_id;
  v_charge := v_m.total_cents + case when v_m.fee_payer = 'family' and v_m.rail is not null and v_m.received_again_at is null then v_m.fee_cents else 0 end;
  -- ▶ 589: every refund of a Taxable sign-up gets its note — part, fee-only and $0.00-tax included (/accounting 4B MUST 4).
  if v_m.tax_class = 'taxable' then
    select coalesce(max(n.seq), 0) + 1 into v_seq from club_event_credit_notes n where n.payment_id = v_m.id;
    v_number := v_m.ref || '-C' || v_seq;
  end if;
  select * into v_l from club_event_refund_lines(v_m, v_r, p_day, p_method,
    case when v_number is not null then 'credit note ' || v_number end);
  update club_event_refunds set status = 'succeeded', succeeded_at = now(), refunded_on = club_sponsor_book_day(v_m.org_id, p_day),
         tickets_entry_id = v_l.tickets_entry, fee_entry_id = v_l.fee_entry, tax_entry_id = v_l.tax_entry,
         cost_entry_id = coalesce(v_l.cost_entry, cost_entry_id), failure_reason = null
   where id = v_r.id;
  select coalesce(sum(r.amount_cents), 0) into v_before from club_event_refunds r
   where r.payment_id = v_m.id and r.status = 'succeeded' and r.reason <> 'late_payment' and r.id <> v_r.id;
  if v_number is not null then
    -- ▶ 592 (/accounting 4B SHOULD 3): after a move that changed the day, the note names the day the event is now held.
    v_event_day := v_m.event_starts_on;
    if v_m.moved_at is not null then
      select e.starts_on into v_event_day from club_events e where e.id = v_m.event_id;
      v_event_day := coalesce(v_event_day, v_m.event_starts_on);
      if v_event_day <> v_m.event_starts_on then v_moved_from := v_m.event_starts_on; end if;
    end if;
    insert into club_event_credit_notes(org_id, payment_id, refund_id, seq, number, issued_on, seller_name, tax_number, payer_name,
      ref, event_name, event_starts_on, event_moved_from, paid_on, amount_cents, tax_cents, fee_cents, fee_tax_cents, tax_name,
      tax_rate_bp, stands_paid_cents)
    values (v_m.org_id, v_m.id, v_r.id, v_seq, v_number, v_today, v_m.seller_name, v_m.tax_number, v_m.contact_name,
      v_m.ref, v_m.event_name, v_event_day, v_moved_from, v_m.paid_on, v_r.amount_cents, v_r.tax_back_cents, v_r.fee_back_cents,
      v_r.fee_tax_cents, v_m.tax_name, v_m.tax_rate_bp, greatest(v_charge - v_before - v_r.amount_cents, 0))
    returning id into v_note;
  end if;
  if v_r.online_payment_id is not null then
    perform set_config('flhq.online_payment_write', 'on', true);
    update online_payments set status = case when v_before + v_r.amount_cents >= v_charge then 'refunded' else 'partly_refunded' end,
           updated_at = now()
     where id = v_r.online_payment_id and status in ('paid', 'partly_refunded');
    perform set_config('flhq.online_payment_write', 'off', true);
  end if;
  perform club_event_receipt_reissue(v_m.id, v_r.id);                                                -- ▶ 589
  return v_note;
end $$;
revoke all on function public.club_event_refund_done(uuid, date, text) from public, anon, authenticated;

-- Ask to withdraw: ▶ 592 the kind is 'moved' when the payment was standing at a move (ruling 2, /legal M2), and a no given
-- before that move no longer closes the door for the people it named (/legal M2.3).
create or replace function public.club_event_withdraw_ask(p_org uuid, p_signup uuid, p_version integer, p_people uuid[])
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare v_event public.club_events%rowtype; v_s public.club_event_signups%rowtype; v_m public.club_event_payments%rowtype;
  v_id uuid; v_n int; v_coming int; v_adults int; v_children int; v_kind text := 'ordinary';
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
  if v_m.moved_at is not null then v_kind := 'moved'; end if;                                             -- ▶ 592
  p_people := array(select distinct unnest(p_people));
  select count(*)::int, count(*) filter (where not p.is_child)::int, count(*) filter (where p.is_child)::int into v_n, v_adults, v_children
    from club_event_signup_people p
   where p.signup_id = p_signup and p.coming and p.id = any(p_people)
     and not exists (select 1 from club_event_withdraw_requests q where q.id = p.withdraw_request_id and q.state = 'declined'
                      and (v_m.moved_at is null or q.answered_at > v_m.moved_at));                     -- ▶ 592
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

-- Answer to a request: ▶ 592 (review 2026-12-03) a moved request can be closed with a no once its payment is gone (nothing left to refund).
-- Otherwise exactly mig 589's body.
create or replace function public.club_event_withdraw_answer(p_org uuid, p_request uuid, p_yes boolean, p_fee boolean,
  p_actor uuid, p_actor_name text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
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

  if not p_yes then
    -- ▶ 592 (review 2026-12-03): the club may not refuse a request the move made its to refund, UNLESS there is nothing left to refund: the
    -- payment was taken back since (a returned debit, a lost dispute), or the sign-up is off the list. Then the no is how the request closes.
    if v_q.kind = 'moved' and not (v_m.state <> 'paid' or (v_m.reversed_at is not null and v_m.received_again_at is null)
        or not exists (select 1 from club_event_signups s where s.id = v_signup and s.state = 'coming')) then
      raise exception using errcode = 'ES046', message = 'club_event_withdraw_refused';
    end if;
    update club_event_withdraw_requests set state = 'declined', answered_at = now(), answered_by = p_actor, answered_by_name = v_name
     where id = v_q.id;
    return jsonb_build_object('requestId', v_q.id, 'answer', 'no', 'everyone', v_q.everyone);
  end if;

  if v_q.everyone then
    -- ruling 8: Refund and take off the list (the fee back in full, no tick); the names stay under Refunded (mig 586).
    v_res := club_event_refund_take_off(p_org, v_signup, p_actor, v_name);
    update club_event_withdraw_requests set state = 'approved', answered_at = now(), answered_by = p_actor, answered_by_name = v_name,
           fee_ticked = true, closed_by = null, refund_id = nullif(v_res->>'refundId', '')::uuid
     where id = v_q.id;
    -- the people stay as they are on the sign-up the take-off ended (names under Refunded until the clean-up)
    return jsonb_build_object('requestId', v_q.id, 'answer', 'yes', 'everyone', true, 'refundId', v_res->'refundId',
      'status', v_res->'status', 'rail', v_res->'rail',
      'amountCents', coalesce((select amount_cents from club_event_refunds where id = nullif(v_res->>'refundId', '')::uuid), 0));
  end if;

  -- ▶ review 2026-12-02: the ask checked the money was the club's; a payment taken back since (a returned debit, a lost dispute), a
  -- sign-up off the list, or one the clean-up swept leaves nothing to refund. The club says no to close the request.
  if v_signup is null or v_m.state <> 'paid' or (v_m.reversed_at is not null and v_m.received_again_at is null)
     or not exists (select 1 from club_event_signups s where s.id = v_signup and s.state = 'coming') then
    raise exception using errcode = 'ES050', message = 'club_event_withdraw_payment_gone';
  end if;
  if exists (select 1 from club_event_refunds r where r.payment_id = v_m.id and r.reason <> 'late_payment'
              and r.status in ('waiting', 'pending', 'by_hand')) then
    raise exception using errcode = 'ES049', message = 'club_event_refund_under_way';
  end if;
  select * into v_quote from club_event_withdraw_quote(v_q.id, coalesce(p_fee, false));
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
end $$;
revoke all on function public.club_event_withdraw_answer(uuid, uuid, boolean, boolean, uuid, text) from public, anon, authenticated;
grant execute on function public.club_event_withdraw_answer(uuid, uuid, boolean, boolean, uuid, text) to service_role;
revoke all on function public.club_event_withdraw_answer(uuid, uuid, boolean, boolean, uuid, text) from public, anon, authenticated;
grant execute on function public.club_event_withdraw_answer(uuid, uuid, boolean, boolean, uuid, text) to service_role;

commit;

notify pgrst, 'reload schema';
