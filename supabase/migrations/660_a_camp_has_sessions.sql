-- 660_a_camp_has_sessions.sql
--
-- Board Ready Stage 7, Session 2: the camp itself, sign-up closed (build prompt
-- docs/projects/active/BOARD_READY_STAGE7_CAMPS_BUILD_PROMPT.md; plan BOARD_READY_PLAN.md §5 Stage 7, rulings 11, 12, 14, 17 and the
-- Session 1 asks C1 to C4, C10, C14, C16 and C18, all ruled A 2026-12-17).
--
-- C1: the event is the SHELL (page, listing, Shown to, calendar, field time, public page); a camp's sessions are its own. Camp
-- and Clinic are one thing with two labels (C2). Nothing here touches a banquet, an AGM or another event: every new rule asks the
-- kind first, and a non-camp kind reads exactly as before (paid events are on production).
--
-- WHAT CHANGES
--   club_events  NEW camp columns (null / false on every other kind, and on every row today):
--     born_from_year, born_to_year  Who it's for (ruling 12, "Born from and to"), years by January 1, either side open.
--     overnight                     Overnight yes or no (ruling 12; /accounting's GST/HST warning words read it).
--     early_bird_until              The early-bird date (ruling 14); each session's early-bird price is on the session.
--     deposit_cents                 A deposit a session (C10), on a priced camp; null = all of it is asked.
--     rest_due_on                   "The rest is due by" (C10), with a deposit.
--   club_event_sessions  NEW. A camp's sessions (ruling 11, C3): a name, a run of days or chosen dates, a daily time, spots, a
--     price and an early-bird price. `days` is every day the session runs, sorted (a run of days stores each day of it).
--     ⚠ THE CAMP'S DATES ARE READ FROM ITS SESSIONS (C3), never typed: after any session change the event's starts_on / ends_on
--     become the first and last session day, and its start / end time the earliest session's, so every reader that keys on the
--     event's range (the clean-up of mig 644, the list, the sitemap, Open now) stays right.
--     A camp always keeps at least one session (ES080): the last one can't be removed, and an event can't become a camp without
--     one. An event with sign-ups or money can't move into or out of Camp / Clinic (ES081; data integrity, build prompt item 1).
--     Leaving Camp / Clinic takes its sessions with it.
--   club_event_fits_slot  REPLACED (562's body, plus): a camp or clinic fits a slot only on one of its sessions' days, at a time
--     that meets that session's time (C4: "fit by the session's days and time"). Every other kind fits exactly as before (the
--     venue and a day in its range, time unchecked). The slot check (562), the window's ticks (club_event_hold_set), Give it to on
--     the schedule (club_schedule_edit_slots) and the let-go on a change (club_events_let_go_on_change) all ask this one function,
--     so none of them changes.
--   A session change lets go of every slot its camp no longer fits (as a new day or venue does for an event, ruling 7).
--   club_event_sessions_set(p_org, p_event, p_sessions)  NEW. The window's whole list of sessions: adds (by the id the window
--     made), changes and removes, in one statement's worth of locks; the event's dates follow.
--
-- Server-only (326's shape): RLS on, no policies, service_role only; every function SECURITY DEFINER with its own search_path
-- pin (mig 554). No bare DELETE / UPDATE inside a function (safeupdate, mig 602): each has its WHERE. Function changes are
-- invisible to check:migrations (MANUAL_PROD_STEPS.json). Idempotent.

begin;
set local lock_timeout = '15s';

-- ── 1. The camp's own settings ───────────────────────────────────────────────────────────────────────────────────────
alter table public.club_events add column if not exists born_from_year smallint;
alter table public.club_events add column if not exists born_to_year smallint;
alter table public.club_events add column if not exists overnight boolean not null default false;
alter table public.club_events add column if not exists early_bird_until date;
alter table public.club_events add column if not exists deposit_cents integer;
alter table public.club_events add column if not exists rest_due_on date;

alter table public.club_events drop constraint if exists club_events_born_years;
alter table public.club_events add constraint club_events_born_years check (
  (born_from_year is null or born_from_year between 1900 and 2100)
  and (born_to_year is null or born_to_year between 1900 and 2100)
  and (born_from_year is null or born_to_year is null or born_from_year <= born_to_year));
alter table public.club_events drop constraint if exists club_events_deposit_range;
alter table public.club_events add constraint club_events_deposit_range
  check (deposit_cents is null or deposit_cents between 1 and 1000000);
alter table public.club_events drop constraint if exists club_events_rest_due_with_deposit;
alter table public.club_events add constraint club_events_rest_due_with_deposit
  check (rest_due_on is null or deposit_cents is not null);

comment on column public.club_events.born_from_year is
  'A camp or clinic''s Who it''s for, the earlier birth year (Board Ready Stage 7 ruling 12, mig 660); null = no limit on that side. Years by January 1. Null on every other kind.';
comment on column public.club_events.born_to_year is
  'A camp or clinic''s Who it''s for, the later birth year (mig 660); null = no limit on that side. Null on every other kind.';
comment on column public.club_events.overnight is
  'A camp or clinic where children sleep over (ruling 12, mig 660). The window''s GST/HST warning reads it (/accounting: camps with sleepovers are usually taxable); it never changes the tax class itself. False on every other kind.';
comment on column public.club_events.early_bird_until is
  'A camp or clinic''s early-bird date (ruling 14, mig 660): a session''s early-bird price applies to a sign-up made on or before it. Null = no early bird. Null on every other kind.';
comment on column public.club_events.deposit_cents is
  'A camp or clinic''s deposit a session, in cents (C10, mig 660): a family may pay the deposits, then the rest by rest_due_on. Null = all of it is asked. Null on every other kind.';
comment on column public.club_events.rest_due_on is
  'A camp or clinic''s "The rest is due by" (C10, mig 660), set only with a deposit. A child accepted after it owes all of it at once (Session 4).';

-- ── 2. The sessions ──────────────────────────────────────────────────────────────────────────────────────────────────
create table if not exists public.club_event_sessions (
  id                uuid primary key default gen_random_uuid(),
  event_id          uuid not null references public.club_events(id) on delete cascade,
  org_id            uuid not null references public.organizations(id) on delete cascade,
  name              text not null check (char_length(btrim(name)) between 1 and 60),
  day_mode          text not null check (day_mode in ('run', 'dates')),
  days              date[] not null check (cardinality(days) between 1 and 120),
  start_time        time not null,
  end_time          time not null,
  spots             integer not null check (spots between 1 and 5000),
  price_cents       integer check (price_cents is null or price_cents between 0 and 1000000),
  early_price_cents integer check (early_price_cents is null or early_price_cents between 0 and 1000000),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  constraint club_event_sessions_time check (end_time > start_time),
  constraint club_event_sessions_early_below check (early_price_cents is null or (price_cents is not null and early_price_cents < price_cents))
);
create index if not exists club_event_sessions_event_idx on public.club_event_sessions (event_id);
create index if not exists club_event_sessions_org_idx on public.club_event_sessions (org_id);

comment on table public.club_event_sessions is
  'A camp or clinic''s sessions (Board Ready Stage 7 ruling 11, C3, mig 660). Each has its own days (a run of days, every day stored, or chosen dates), one time each day, its own spots and price, and an optional early-bird price (below the price, until the camp''s early_bird_until). The camp''s first and last day and its time are READ from these (the event row follows every change). A camp keeps at least one. Goes with the event (CASCADE). Server-only.';
comment on column public.club_event_sessions.day_mode is
  'run = every day from the first to the last (all stored in days, back to back); dates = the days the club chose.';
comment on column public.club_event_sessions.days is
  'Every day the session runs (YYYY-MM-DD, club zone), sorted, no repeats. The calendar shows one entry per day; field time fits only on these days.';
comment on column public.club_event_sessions.spots is
  'Children the session takes (1 to 5,000). Sign-ups and the waitlist count against it (Session 3).';
comment on column public.club_event_sessions.price_cents is
  'The session''s price in cents, tax included as an event price is (ruling 29); null or 0 = free.';
comment on column public.club_event_sessions.early_price_cents is
  'The early-bird price in cents, below the price; applies to a sign-up made on or before the camp''s early_bird_until. Null = none.';

-- Sorted, no repeats; a run of days is back to back; the event is the session's club's own.
create or replace function public.club_event_sessions_shape()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_org uuid;
begin
  new.days := array(select distinct d from unnest(new.days) d where d is not null order by d);
  if cardinality(new.days) = 0 then
    raise exception using errcode = 'ES082', message = 'session_days: a session runs on at least one day';
  end if;
  if new.day_mode = 'run' and (new.days[cardinality(new.days)] - new.days[1] + 1) <> cardinality(new.days) then
    raise exception using errcode = 'ES082', message = 'session_days: a run of days is every day from the first to the last';
  end if;
  select org_id into v_org from club_events where id = new.event_id;
  if v_org is distinct from new.org_id then
    raise exception 'event_owner: the event is not this club''s';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists club_event_sessions_shape on public.club_event_sessions;
create trigger club_event_sessions_shape
  before insert or update on public.club_event_sessions
  for each row execute function public.club_event_sessions_shape();

-- ── 3. Field time fits a camp by its sessions (C4) ───────────────────────────────────────────────────────────────────
-- 562's body, plus the camp clause. A slot meets a session when it is on one of its days (club zone) and the two times overlap.
create or replace function public.club_event_fits_slot(p_event public.club_events, p_slot public.club_schedule_slots)
returns boolean
language sql
stable
set search_path = public, pg_temp
as $$
  select p_event.org_venue_id is not null
     and p_slot.org_venue_id = p_event.org_venue_id
     and (p_slot.starts_at at time zone 'America/Toronto')::date between p_event.starts_on and p_event.ends_on
     and (p_event.kind not in ('camp', 'clinic') or exists (
       select 1 from club_event_sessions s
        where s.event_id = p_event.id
          and (p_slot.starts_at at time zone 'America/Toronto')::date = any (s.days)
          and (p_slot.starts_at at time zone 'America/Toronto') < ((p_slot.starts_at at time zone 'America/Toronto')::date + s.end_time)
          and (p_slot.ends_at at time zone 'America/Toronto') > ((p_slot.starts_at at time zone 'America/Toronto')::date + s.start_time)));
$$;

-- ── 4. The camp follows its sessions ─────────────────────────────────────────────────────────────────────────────────
-- The event's first and last day and its time become its sessions'; then every slot it no longer fits is let go (named on the
-- slot by 562's trigger). A non-camp kind is left alone (its sessions, if any linger mid-change, decide nothing).
create or replace function public.club_event_sessions_follow(p_event uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_kind  text;
  v_first date;
  v_last  date;
  v_start time;
  v_end   time;
begin
  select kind into v_kind from club_events where id = p_event;
  if v_kind is null or v_kind not in ('camp', 'clinic') then return; end if;
  select min(d), max(d) into v_first, v_last from club_event_sessions s, unnest(s.days) d where s.event_id = p_event;
  if v_first is null then return; end if;
  select start_time, end_time into v_start, v_end from club_event_sessions
   where event_id = p_event order by days[1], start_time, id limit 1;
  update club_events set starts_on = v_first, ends_on = v_last, all_day = false, start_time = v_start, end_time = v_end,
         updated_at = now()
   where id = p_event
     and (starts_on, ends_on, all_day, start_time, end_time) is distinct from (v_first, v_last, false, v_start, v_end);
  -- A new time, or a day dropped inside the range, lets go too (the event's own trigger only sees its range and venue).
  delete from club_schedule_slot_events se
   using club_schedule_slots sl, club_events e
   where se.event_id = p_event and sl.id = se.slot_id and e.id = p_event and not club_event_fits_slot(e, sl);
end;
$$;

create or replace function public.club_event_sessions_changed()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_event uuid := coalesce(new.event_id, old.event_id);
  v_kind  text;
begin
  if tg_op = 'DELETE' then
    select kind into v_kind from club_events where id = old.event_id;
    -- The event itself going (its cascade) finds no row: nothing to keep.
    if v_kind in ('camp', 'clinic') and not exists (select 1 from club_event_sessions where event_id = old.event_id) then
      raise exception using errcode = 'ES080', message = 'camp_needs_a_session: a camp or clinic keeps at least one session';
    end if;
  end if;
  perform club_event_sessions_follow(v_event);
  return null;
end;
$$;

drop trigger if exists club_event_sessions_changed on public.club_event_sessions;
create trigger club_event_sessions_changed
  after insert or update or delete on public.club_event_sessions
  for each row execute function public.club_event_sessions_changed();

-- ── 5. Into and out of Camp / Clinic ────────────────────────────────────────────────────────────────────────────────
-- Refused while anyone has signed up or any money is recorded (ES081). Into: the sessions are already written (the app writes
-- them first), and there must be one (ES080). Out of: the sessions go.
create or replace function public.club_events_kind_guard()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if (old.kind in ('camp', 'clinic')) is distinct from (new.kind in ('camp', 'clinic'))
     and (exists (select 1 from club_event_signups where event_id = new.id)
          or exists (select 1 from club_event_payments where event_id = new.id)) then
    raise exception using errcode = 'ES081', message = 'kind_has_signups: an event with sign-ups or money stays a camp, or stays not one';
  end if;
  return new;
end;
$$;

drop trigger if exists club_events_kind_guard on public.club_events;
create trigger club_events_kind_guard
  before update of kind on public.club_events
  for each row execute function public.club_events_kind_guard();

create or replace function public.club_events_kind_changed()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.kind in ('camp', 'clinic') and old.kind not in ('camp', 'clinic') then
    if not exists (select 1 from club_event_sessions where event_id = new.id) then
      raise exception using errcode = 'ES080', message = 'camp_needs_a_session: a camp or clinic keeps at least one session';
    end if;
    perform club_event_sessions_follow(new.id);
  elsif old.kind in ('camp', 'clinic') and new.kind not in ('camp', 'clinic') then
    delete from club_event_sessions where event_id = new.id;
  end if;
  return null;
end;
$$;

drop trigger if exists club_events_kind_changed on public.club_events;
create trigger club_events_kind_changed
  after update of kind on public.club_events
  for each row execute function public.club_events_kind_changed();

-- ── 6. The window's list of sessions ─────────────────────────────────────────────────────────────────────────────────
-- p_sessions: [{ id, name, mode: 'run' | 'dates', days: ['YYYY-MM-DD', …], start: 'HH:MM', end: 'HH:MM', spots, price, earlyPrice }]
-- (cents or null). The ids are the window's own (a new session's id is made there, so a save sent twice adds it once). Adds and
-- changes first, then removes, so a camp never passes through no session. Refusals: not_found (no such event of this club, or an
-- id of another event's session), none (an empty list for a camp).
create or replace function public.club_event_sessions_set(p_org uuid, p_event uuid, p_sessions jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_event club_events%rowtype;
  v_ids   uuid[];
begin
  select * into v_event from club_events where id = p_event and org_id = p_org for no key update;
  if not found then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  if jsonb_typeof(p_sessions) is distinct from 'array' then return jsonb_build_object('ok', false, 'code', 'none'); end if;
  v_ids := array(select (x->>'id')::uuid from jsonb_array_elements(p_sessions) x);
  if cardinality(v_ids) = 0 and v_event.kind in ('camp', 'clinic') then
    return jsonb_build_object('ok', false, 'code', 'none');
  end if;
  if exists (select 1 from club_event_sessions where id = any (v_ids) and event_id <> p_event) then
    return jsonb_build_object('ok', false, 'code', 'not_found');
  end if;

  insert into club_event_sessions as s (id, event_id, org_id, name, day_mode, days, start_time, end_time, spots, price_cents, early_price_cents)
  select (x->>'id')::uuid, p_event, p_org, x->>'name', x->>'mode',
         array(select d::date from jsonb_array_elements_text(x->'days') d),
         (x->>'start')::time, (x->>'end')::time, (x->>'spots')::integer,
         nullif(x->>'price', '')::integer, nullif(x->>'earlyPrice', '')::integer
    from jsonb_array_elements(p_sessions) x
  on conflict (id) do update set
    name = excluded.name, day_mode = excluded.day_mode, days = excluded.days, start_time = excluded.start_time,
    end_time = excluded.end_time, spots = excluded.spots, price_cents = excluded.price_cents,
    early_price_cents = excluded.early_price_cents
  where (s.name, s.day_mode, s.days, s.start_time, s.end_time, s.spots, s.price_cents, s.early_price_cents)
        is distinct from (excluded.name, excluded.day_mode, excluded.days, excluded.start_time, excluded.end_time,
                          excluded.spots, excluded.price_cents, excluded.early_price_cents);

  delete from club_event_sessions where event_id = p_event and not (id = any (v_ids));
  return jsonb_build_object('ok', true);
end;
$$;

-- ── 7. Server-only (326's shape) ─────────────────────────────────────────────────────────────────────────────────────
alter table public.club_event_sessions enable row level security;
revoke all on public.club_event_sessions from anon, authenticated;
grant select, insert, update, delete on public.club_event_sessions to service_role;

revoke all on function
  public.club_event_sessions_shape(),
  public.club_event_fits_slot(public.club_events, public.club_schedule_slots),
  public.club_event_sessions_follow(uuid),
  public.club_event_sessions_changed(),
  public.club_events_kind_guard(),
  public.club_events_kind_changed(),
  public.club_event_sessions_set(uuid, uuid, jsonb)
  from public, anon, authenticated;
grant execute on function
  public.club_event_fits_slot(public.club_events, public.club_schedule_slots),
  public.club_event_sessions_set(uuid, uuid, jsonb)
  to service_role;

notify pgrst, 'reload schema';

commit;
