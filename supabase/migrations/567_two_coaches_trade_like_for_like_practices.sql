-- 567_two_coaches_trade_like_for_like_practices.sql
--
-- Club schedules Stage 4, Session 4B: coaches trade practices like for like (plan
-- docs/projects/active/SCHEDULE_FIELDS_SAME_TIME_TRADES_PLAN.md, "Stage 4 build prompt, Sessions 4B–4E"; §2b T1–T9 and the
-- 13 asks of Session 4A, all ruled as recommended 2026-11-28). NO MONEY MOVES: nothing here writes a bill, a correction, a
-- credit or club_schedule_sends.team_values (that is Stage 5).
--
-- WHAT CHANGES
--   club_schedules.coach_trades_on  NEW (boolean, not null, default false). The club's switch, per schedule (Ask 11 A: off
--     to start everywhere, existing schedules included). Its own column, not a settings key: the settings reader drops
--     unknown keys and settings are written only by a save that re-cuts slots.
--   club_schedule_trades  NEW. One row per offer: the schedule, the offering team (it gives its practice) and the asked
--     team, one practice or every week (Ask 1 A), its state, why it ended, the offering coach's note (≤ 200, read live,
--     blanked when the trade closes — the /legal note), who offered and who closed it, and when it lapses (Ask 9 A: the
--     start of its first practice). Modelled on club_schedule_hand_backs (mig 328).
--   club_schedule_trade_slots  NEW. Each practice the trade moves, one row per side per week (week 0 is the chosen pair):
--     the team, the slot (SET NULL on delete) and the practice (a plain id, as the hand-back record keeps it, so a removed
--     practice never takes the record with it), the copied start and end, the number of teams on the slot when offered,
--     and the slot's figure (priced minutes and cents, as the hand-back record keeps them; Stage 5 reads them). A pair is
--     the two rows of one (trade, week). ONE row per practice and side, not one per pair (/dba 2026-11-28), so ONE partial
--     unique index holds a slot to one open trade on EITHER side, and another holds a practice to one (Ask 9 A).
--   notifications_{user,org}_needs_attention_idx  rebuilt with the act-on-it kind 'club_schedule_trade_offered' (Session 4C
--     registers it; the list is mig 542's, live on dev, plus that one).
--
--   club_schedule_trade_row_stands(…) does a row's practice still stand as the team was sent it?
--   club_schedule_trade_close(…)      the one writer of a closed state (the note is blanked, the rows stop being open).
--   club_schedule_trade_offer(…)      the offer: the switch on, the schedule final and at the version the server's checks
--                                     read, every row's practice as sent and in no other open trade; records the trade.
--   club_schedule_trade_withdraw(…)   the offering team takes it back.   club_schedule_trade_decline(…) the asked team says no.
--   club_schedule_trade_accept(…)     THE LOCKED STEP (below).
--   club_schedule_trade_sweep(…)      ends what no longer stands: lapsed, a practice in it changed, the switch off.
--   club_schedule_trades_set(…)       the switch; off ends every open trade on the schedule (trades made stay).
--   club_trade_arrival(…)             an arrival keeping its lead on a new start.
--
-- THE ACCEPT (one transaction; lock order schedule → trade → practices → slots, as mig 562's writers): refuses when the
-- schedule's version moved since the server's TypeScript checks read it (like for like at the bill's kept rate, a field kept
-- for another group, an unsent club change, the rules a trade breaks), and re-checks in SQL what SQL can: each practice
-- still on its slot as sent and its team still holding it, the live season, no waiting money-back ask on either slot
-- (case 1), no time the receiving team handed back and still pays for (case 3), no practice of the receiving team's season
-- already on the slot it receives (fact 2), both teams free at the other's time across every live event of theirs (Ask 7 A),
-- and the schedule's one rule (club_schedule_assert_no_team_twice). One pair failing refuses the whole trade. Then: the
-- holders swap; each practice moves IN PLACE (slot, time, place and its words, and its arrival keeping its lead — the
-- families' attendance answers stay on the row, mig 485); a landed hand-back of the GIVING team's on the slot it gives is
-- closed so the bill's measure never counts it again (case 2); both slots are marked locked and moved by hand (Ask 10 A: a
-- regenerate keeps them); the version moves and changed_since_sent is LEFT ALONE (a trade is no unsent club change).
--
-- ⚖ /dba RULINGS (2026-11-28, recorded in docs/agents/db/DB_ARCHITECTURE_REVIEW.md)
--   1. ENDING WHEN A PRACTICE IN A TRADE CHANGES: ON READ, by club_schedule_trade_sweep — NOT by amending the club's
--      writers. Seven functions write slots and practices (the hand edit, the save's regenerate and take-off, Send the
--      changes, a club event's hold, a hand-back's accept, a take-back), each a large function whose re-creation is a
--      function-only production step and a regression risk, and one missed today or added later would leave an open trade
--      standing silently. "A practice in it changed" is a state comparison (the row's copied facts against the slot and the
--      practice now), so one function answers it for every writer, present and future. The accept re-checks the same facts
--      under the lock, so a trade the sweep has not yet ended can never be accepted. Callers: the coach's reads and the
--      club's writer routes after their write (Sessions 4C/4D, so the "ended" notice goes out at once), and the daily job
--      (the lapse). ⚠ 'club_changed' also covers a coach changing or cancelling their own practice in the trade: the
--      notice's words (4C) must say "a practice in it changed", never that the club did it.
--   2. FACT 2 (the receiving team's own cancelled or leftover practice already on the slot it receives): REFUSED
--      (`leftover`), never deleted or reused. That row survived club_practice_retire only because the coach worked on it
--      (notes, a plan, attendance); deleting it loses that work, and reusing it would graft an old date's answers onto a new
--      practice. It is rare (the team once held that very time) and the pick list leaves such a time off.
--   3. A shared slot (two teams at once) is in at most one open trade, whichever of its teams offers: the index is per slot,
--      as the plan's shape said, so two trades never rewrite the same slot's holders at once.
--
-- Server-only (326's shape): RLS on, no policies, service_role only; every function with its own search_path pin
-- (mig 554). The functions are invisible to check:migrations (MANUAL_PROD_STEPS.json). Idempotent.

begin;
set local lock_timeout = '15s';

-- ── 1. The switch ────────────────────────────────────────────────────────────────────────────────────────────────────
alter table public.club_schedules add column if not exists coach_trades_on boolean not null default false;

-- ── 2. The trade and its practices ───────────────────────────────────────────────────────────────────────────────────
create table if not exists public.club_schedule_trades (
  id                uuid        primary key default gen_random_uuid(),
  org_id            uuid        not null references public.organizations(id) on delete cascade,
  schedule_id       uuid        not null references public.club_schedules(id) on delete cascade,
  offering_team_id  uuid        not null references public.rep_teams(id) on delete cascade,
  asked_team_id     uuid        not null references public.rep_teams(id) on delete cascade,
  cadence           text        not null,
  state             text        not null default 'open',
  ended_reason      text,
  note              text,
  offered_by        uuid        references auth.users(id) on delete set null,
  offered_at        timestamptz not null default now(),
  closed_by         uuid        references auth.users(id) on delete set null,
  closed_at         timestamptz,
  lapses_at         timestamptz not null,
  constraint club_schedule_trades_cadence check (cadence in ('one', 'weekly')),
  constraint club_schedule_trades_state check (state in ('open', 'accepted', 'declined', 'withdrawn', 'ended')),
  constraint club_schedule_trades_ended_reason check (ended_reason is null or ended_reason in ('lapsed', 'club_changed', 'switched_off')),
  constraint club_schedule_trades_two_teams check (offering_team_id <> asked_team_id),
  constraint club_schedule_trades_note_len check (note is null or char_length(note) between 1 and 200),
  constraint club_schedule_trades_whole check (
    (state = 'open' and closed_at is null and ended_reason is null)
    or (state in ('accepted', 'declined', 'withdrawn') and closed_at is not null and ended_reason is null and note is null)
    or (state = 'ended' and closed_at is not null and ended_reason is not null and note is null))
);

create index if not exists club_schedule_trades_schedule_idx on public.club_schedule_trades (schedule_id, state);
create index if not exists club_schedule_trades_offering_idx on public.club_schedule_trades (offering_team_id, state);
create index if not exists club_schedule_trades_asked_idx on public.club_schedule_trades (asked_team_id, state);
create index if not exists club_schedule_trades_org_idx on public.club_schedule_trades (org_id, state);
create index if not exists club_schedule_trades_lapses_idx on public.club_schedule_trades (lapses_at) where state = 'open';
create index if not exists club_schedule_trades_offered_by_idx on public.club_schedule_trades (offered_by) where offered_by is not null;
create index if not exists club_schedule_trades_closed_by_idx on public.club_schedule_trades (closed_by) where closed_by is not null;

create table if not exists public.club_schedule_trade_slots (
  id              uuid          primary key default gen_random_uuid(),
  trade_id        uuid          not null references public.club_schedule_trades(id) on delete cascade,
  org_id          uuid          not null references public.organizations(id) on delete cascade,
  week            smallint      not null,
  side            text          not null,
  team_id         uuid          not null references public.rep_teams(id) on delete cascade,
  slot_id         uuid          references public.club_schedule_slots(id) on delete set null,
  event_id        uuid          not null,
  starts_at       timestamptz   not null,
  ends_at         timestamptz   not null,
  slot_teams      smallint      not null,
  priced_minutes  numeric(10,4) not null,
  cents           bigint        not null,
  is_open         boolean       not null default true,
  constraint club_schedule_trade_slots_side check (side in ('offered', 'asked')),
  constraint club_schedule_trade_slots_week check (week >= 0),
  constraint club_schedule_trade_slots_times check (ends_at > starts_at),
  constraint club_schedule_trade_slots_teams check (slot_teams >= 1),
  constraint club_schedule_trade_slots_figure check (priced_minutes >= 0 and cents >= 0),
  constraint club_schedule_trade_slots_one_per_side unique (trade_id, week, side)
);

-- A slot is in at most one open trade, on either side; a practice in at most one (Ask 9 A).
create unique index if not exists club_schedule_trade_slots_one_open_slot on public.club_schedule_trade_slots (slot_id) where is_open;
create unique index if not exists club_schedule_trade_slots_one_open_event on public.club_schedule_trade_slots (event_id) where is_open;
create index if not exists club_schedule_trade_slots_slot_idx on public.club_schedule_trade_slots (slot_id) where slot_id is not null;
create index if not exists club_schedule_trade_slots_event_idx on public.club_schedule_trade_slots (event_id);
create index if not exists club_schedule_trade_slots_team_idx on public.club_schedule_trade_slots (team_id);
create index if not exists club_schedule_trade_slots_org_idx on public.club_schedule_trade_slots (org_id);

alter table public.club_schedule_trades enable row level security;
alter table public.club_schedule_trade_slots enable row level security;
revoke all on public.club_schedule_trades, public.club_schedule_trade_slots from anon, authenticated;
grant select, insert, update, delete on public.club_schedule_trades, public.club_schedule_trade_slots to service_role;

-- ── 3. Does a row's practice still stand as the team was sent it? ────────────────────────────────────────────────────
-- The slot is live, at the copied time, held by the team with the same number of teams, and the team's practice is on it,
-- live, at the slot's time and place. False is "a practice in it changed": the sweep ends the trade, and the offer and the
-- accept refuse (`practice_changed`).
create or replace function public.club_schedule_trade_row_stands(p_org uuid, p_team uuid, p_slot uuid, p_event uuid,
                                                                 p_starts timestamptz, p_ends timestamptz, p_slot_teams integer)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from club_schedule_slots sl
      join rep_team_events e on e.id = p_event and e.org_id = p_org and e.team_id = p_team
     where sl.id = p_slot and sl.org_id = p_org and sl.removed_at is null
       and sl.starts_at = p_starts and sl.ends_at = p_ends
       and exists (select 1 from club_schedule_slot_teams st where st.slot_id = sl.id and st.team_id = p_team)
       and (select count(*) from club_schedule_slot_teams st where st.slot_id = sl.id) = p_slot_teams
       and e.status = 'scheduled' and e.event_type = 'practice' and e.club_schedule_slot_id = sl.id
       and e.starts_at = sl.starts_at and e.ends_at = sl.ends_at
       and e.org_venue_id is not distinct from sl.org_venue_id
       and e.org_venue_facility_id is not distinct from sl.facility_id);
$$;

-- ── 4. Closing a trade: the one writer of a closed state ─────────────────────────────────────────────────────────────
create or replace function public.club_schedule_trade_close(p_trade uuid, p_state text, p_reason text, p_actor uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  update club_schedule_trades set state = p_state, ended_reason = p_reason, note = null, closed_by = p_actor, closed_at = now()
   where id = p_trade and state = 'open';
  update club_schedule_trade_slots set is_open = false where trade_id = p_trade and is_open;
end;
$$;

-- ── 5. The offer ─────────────────────────────────────────────────────────────────────────────────────────────────────
-- p_rows: [{ week, side ('offered'|'asked'), slotId, eventId, startsAt, endsAt, slotTeams, pricedMinutes, cents }], worked
-- out by the server (lib/club-schedule-trade.ts) on a read of the schedule at p_version. The offered side is the offering
-- team's practices, the asked side the asked team's, and every week has both.
create or replace function public.club_schedule_trade_offer(p_org uuid, p_schedule uuid, p_actor uuid, p_version integer,
                                                            p_offering_team uuid, p_asked_team uuid, p_cadence text,
                                                            p_note text, p_rows jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_s      club_schedules%rowtype;
  v_trade  uuid;
  v_r      jsonb;
  v_team   uuid;
  v_first  timestamptz;
begin
  select * into v_s from club_schedules where id = p_schedule and org_id = p_org for share;
  if not found then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  if v_s.state <> 'final' then return jsonb_build_object('ok', false, 'code', 'not_final'); end if;
  if not v_s.coach_trades_on then return jsonb_build_object('ok', false, 'code', 'switched_off'); end if;
  if v_s.version <> p_version then return jsonb_build_object('ok', false, 'code', 'changed', 'version', v_s.version); end if;
  if p_offering_team = p_asked_team or p_cadence not in ('one', 'weekly')
     or jsonb_array_length(coalesce(p_rows, '[]'::jsonb)) = 0
     or (p_cadence = 'one' and jsonb_array_length(p_rows) <> 2)
     or exists (select 1 from jsonb_array_elements(p_rows) r where coalesce(r->>'side', '') not in ('offered', 'asked')) then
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
                                             (v_r->>'slotTeams')::integer) then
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

  select min((r->>'startsAt')::timestamptz) into v_first from jsonb_array_elements(p_rows) r;
  insert into club_schedule_trades (org_id, schedule_id, offering_team_id, asked_team_id, cadence, note, offered_by, lapses_at)
  values (p_org, p_schedule, p_offering_team, p_asked_team, p_cadence, nullif(left(btrim(coalesce(p_note, '')), 200), ''),
          p_actor, v_first)
  returning id into v_trade;
  -- The unique (trade, week, side) holds each side of a week to one row; the open indexes refuse a slot or a practice
  -- an offer committed meanwhile took (unique_violation: the server reads it as `in_a_trade`).
  insert into club_schedule_trade_slots (trade_id, org_id, week, side, team_id, slot_id, event_id, starts_at, ends_at,
                                         slot_teams, priced_minutes, cents)
  select v_trade, p_org, (r->>'week')::smallint, r->>'side',
         case when r->>'side' = 'offered' then p_offering_team else p_asked_team end,
         (r->>'slotId')::uuid, (r->>'eventId')::uuid, (r->>'startsAt')::timestamptz, (r->>'endsAt')::timestamptz,
         (r->>'slotTeams')::smallint, coalesce((r->>'pricedMinutes')::numeric, 0), coalesce((r->>'cents')::bigint, 0)
    from jsonb_array_elements(p_rows) r
   -- One order for every offer (/review 2026-11-29): two crossing offers meet on the same slot first and one is refused,
   -- never each waiting on the other's index entry.
   order by (r->>'slotId'), (r->>'eventId');
  if exists (select 1 from club_schedule_trade_slots where trade_id = v_trade group by week having count(*) <> 2) then
    raise exception 'bad_rows: a week of the trade has one side only';
  end if;
  return jsonb_build_object('ok', true, 'tradeId', v_trade, 'lapsesAt', v_first);
end;
$$;

-- ── 6. Withdraw and decline ──────────────────────────────────────────────────────────────────────────────────────────
create or replace function public.club_schedule_trade_withdraw(p_org uuid, p_team uuid, p_actor uuid, p_trade uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare v_t club_schedule_trades%rowtype;
begin
  select * into v_t from club_schedule_trades where id = p_trade and org_id = p_org and offering_team_id = p_team for update;
  if not found then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  if v_t.state <> 'open' then return jsonb_build_object('ok', false, 'code', 'not_open', 'state', v_t.state); end if;
  perform club_schedule_trade_close(p_trade, 'withdrawn', null, p_actor);
  return jsonb_build_object('ok', true, 'scheduleId', v_t.schedule_id, 'askedTeamId', v_t.asked_team_id);
end;
$$;

create or replace function public.club_schedule_trade_decline(p_org uuid, p_team uuid, p_actor uuid, p_trade uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare v_t club_schedule_trades%rowtype;
begin
  select * into v_t from club_schedule_trades where id = p_trade and org_id = p_org and asked_team_id = p_team for update;
  if not found then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  if v_t.state <> 'open' then return jsonb_build_object('ok', false, 'code', 'not_open', 'state', v_t.state); end if;
  perform club_schedule_trade_close(p_trade, 'declined', null, p_actor);
  return jsonb_build_object('ok', true, 'scheduleId', v_t.schedule_id, 'offeringTeamId', v_t.offering_team_id);
end;
$$;

-- ── 7. An arrival keeping its lead ───────────────────────────────────────────────────────────────────────────────────
-- The same minutes before the new start, on the club's clock (America/Toronto, as lib/timezone.ts and mig 562). A stored
-- arrival that isn't a clock stays as it is; one the lead would push onto another day is cleared (the column is a same-day
-- clock, lib/coach-arrival.ts), never a wrong time.
create or replace function public.club_trade_arrival(p_arrival text, p_from timestamptz, p_to timestamptz)
returns text
language plpgsql
stable
set search_path = public, pg_temp
as $$
declare
  v_m    text[];
  v_lead integer;
  v_at   integer;
  v_from timestamp := p_from at time zone 'America/Toronto';
  v_to   timestamp := p_to at time zone 'America/Toronto';
begin
  if p_arrival is null then return null; end if;
  v_m := regexp_match(btrim(p_arrival), '^(\d{1,2}):(\d{2})(?::\d{2})?$');
  if v_m is null or v_m[1]::integer > 23 or v_m[2]::integer > 59 then return p_arrival; end if;
  v_lead := (extract(hour from v_from)::integer * 60 + extract(minute from v_from)::integer)
            - (v_m[1]::integer * 60 + v_m[2]::integer);
  v_at := extract(hour from v_to)::integer * 60 + extract(minute from v_to)::integer - v_lead;
  if v_at < 0 or v_at >= 1440 then return null; end if;
  return lpad((v_at / 60)::text, 2, '0') || ':' || lpad((v_at % 60)::text, 2, '0');
end;
$$;

-- ── 8. THE ACCEPT ────────────────────────────────────────────────────────────────────────────────────────────────────
create or replace function public.club_schedule_trade_accept(p_org uuid, p_team uuid, p_actor uuid, p_trade uuid, p_version integer)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_s        club_schedules%rowtype;
  v_t        club_schedule_trades%rowtype;
  v_r        club_schedule_trade_slots%rowtype;
  v_give     uuid;                                -- the team giving v_r's slot
  v_get      uuid;                                -- the team receiving it
  v_events   uuid[];
  v_moved    jsonb;
  v_version  integer;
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
  if not v_s.coach_trades_on then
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
  -- The practices, locked in one order before anything is read off them.
  perform 1 from rep_team_events where id = any (v_events) and org_id = p_org order by id for update;

  -- ── Every check, for every pair, before anything is written: one failing pair refuses the whole trade. ──
  -- First, every week still as offered: a changed practice anywhere in it ends the trade, whatever a week before it would
  -- have refused for (/review 2026-11-29: a refusal answered first left an ended trade open).
  for v_r in select * from club_schedule_trade_slots where trade_id = p_trade order by week, side loop
    if v_r.slot_id is null
       or not exists (select 1 from club_schedule_slots where id = v_r.slot_id and schedule_id = v_t.schedule_id)
       or not club_schedule_trade_row_stands(p_org, v_r.team_id, v_r.slot_id, v_r.event_id, v_r.starts_at, v_r.ends_at, v_r.slot_teams) then
      perform club_schedule_trade_close(p_trade, 'ended', 'club_changed', null);
      return jsonb_build_object('ok', false, 'code', 'practice_changed', 'ended', true, 'eventId', v_r.event_id);
    end if;
  end loop;
  for v_r in select * from club_schedule_trade_slots where trade_id = p_trade order by week, side loop
    v_give := v_r.team_id;
    v_get := case when v_r.side = 'offered' then v_t.asked_team_id else v_t.offering_team_id end;
    if not exists (select 1 from rep_team_events e where e.id = v_r.event_id
                     and e.program_year_id is not distinct from rep_team_live_season(v_give)) then
      return jsonb_build_object('ok', false, 'code', 'season_closed', 'teamId', v_give);
    end if;
    -- Case 1 (Ask 6 A): a waiting money-back ask on either slot answers for it until it is withdrawn.
    if exists (select 1 from club_schedule_hand_back_slots w where w.slot_id = v_r.slot_id and w.waiting) then
      return jsonb_build_object('ok', false, 'code', 'waiting_ask', 'eventId', v_r.event_id);
    end if;
    -- Case 3 (Ask 6 A): never give a team a time it handed back and still pays for — the rows the bill's measure adds back
    -- (lib/club-schedule-send.ts measureWithHandBacks: a landed row while the team doesn't hold the slot, an accepted always).
    if exists (select 1 from club_schedule_hand_back_slots hs join club_schedule_hand_backs h on h.id = hs.hand_back_id
                where hs.slot_id = v_r.slot_id and hs.handed_back and h.team_id = v_get and h.state in ('landed', 'accepted')) then
      return jsonb_build_object('ok', false, 'code', 'handed_back', 'eventId', v_r.event_id, 'teamId', v_get);
    end if;
    -- Fact 2 (/dba ruling 2): a practice of the receiving team's season already on the slot it receives, of any status;
    -- or the receiving team already holds that slot (/review 2026-11-29: its holder row would be inserted twice).
    if exists (select 1 from rep_team_events e
                where e.club_schedule_slot_id = v_r.slot_id and e.team_id = v_get
                  and e.program_year_id is not distinct from rep_team_live_season(v_get))
       or exists (select 1 from club_schedule_slot_teams st where st.slot_id = v_r.slot_id and st.team_id = v_get) then
      return jsonb_build_object('ok', false, 'code', 'leftover', 'eventId', v_r.event_id, 'teamId', v_get);
    end if;
    -- Both teams free at the other's time, across every live event of theirs (Ask 7 A) but the trade's own practices. An
    -- event with no end is held for 90 minutes (lib/booking-length.ts DEFAULT_BOOKING_MINUTES).
    if exists (select 1 from rep_team_events e
                where e.org_id = p_org and e.team_id = v_get and e.status = 'scheduled' and not (e.id = any (v_events))
                  and e.starts_at < v_r.ends_at
                  and coalesce(e.ends_at, e.starts_at + interval '90 minutes') > v_r.starts_at) then
      return jsonb_build_object('ok', false, 'code', 'busy', 'eventId', v_r.event_id, 'teamId', v_get);
    end if;
  end loop;

  -- What families and coaches are told (read before the move): each practice, from where to where.
  select coalesce(jsonb_agg(jsonb_build_object(
           'eventId', a.event_id, 'teamId', a.team_id, 'side', a.side, 'week', a.week,
           'fromStartsAt', a.starts_at, 'fromEndsAt', a.ends_at, 'toStartsAt', b.starts_at, 'toEndsAt', b.ends_at)
           order by a.side, a.week), '[]'::jsonb)
    into v_moved
    from club_schedule_trade_slots a
    join club_schedule_trade_slots b on b.trade_id = a.trade_id and b.week = a.week and b.side <> a.side
   where a.trade_id = p_trade;

  -- ── The swap ──
  -- 1 · Holders: each team lets go of the slot it gives, then takes the one it receives (the count on each slot is kept).
  delete from club_schedule_slot_teams st using club_schedule_trade_slots r
   where r.trade_id = p_trade and st.slot_id = r.slot_id and st.team_id = r.team_id;
  insert into club_schedule_slot_teams (slot_id, team_id, org_id)
  select r.slot_id, case when r.side = 'offered' then v_t.asked_team_id else v_t.offering_team_id end, p_org
    from club_schedule_trade_slots r where r.trade_id = p_trade;

  -- 2 · Each practice moves in place onto the slot it receives, in ONE statement, so each row takes the other side's place
  -- words as they stood before it (the FROM reads the statement's starting snapshot). Notes, plan and attendance stay.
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

  -- 3 · Case 2 (Ask 6 A): a landed hand-back of the GIVING team's on the slot it gives (handed back, then given back to it)
  -- is closed, so the bill's measure, which skips it only while the team holds the slot, never adds it back after the trade.
  -- With it, any ACCEPTED record of that team's on the slot that is older than a landed one (owner 2026-11-29, the 4B case 2
  -- question, "A"): the measure counts only a slot's latest record per team, so the landed one stood in front of it, and
  -- closing the landed one alone would uncover it and bill the team a practice it traded away. An accepted record with no
  -- landed one after it stays: it is already counted, before the trade and after (lib/club-schedule-send.ts
  -- measureWithHandBacks; the WHERE reads the statement's starting snapshot, so the landed rows still count here).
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

  -- 4 · Kept as a hand move (Ask 10 A): a regenerate keeps both slots (lib/club-schedule-holders.ts keptAsStored).
  update club_schedule_slots set locked = true, moved_by_hand = true, updated_at = now()
   where id in (select slot_id from club_schedule_trade_slots where trade_id = p_trade);

  -- 5 · The schedule's one rule, then the version (the club's open preview and Undo go stale). changed_since_sent stays.
  perform club_schedule_assert_no_team_twice(v_t.schedule_id);
  update club_schedules set version = version + 1, updated_at = now() where id = v_t.schedule_id
  returning version into v_version;
  perform club_schedule_trade_close(p_trade, 'accepted', null, p_actor);
  return jsonb_build_object('ok', true, 'version', v_version, 'scheduleId', v_t.schedule_id, 'cadence', v_t.cadence,
                            'offeringTeamId', v_t.offering_team_id, 'askedTeamId', v_t.asked_team_id, 'moved', v_moved);
end;
$$;

-- ── 9. The sweep: end what no longer stands ──────────────────────────────────────────────────────────────────────────
-- Narrowed to a club or a schedule (a read, a club write) or every club (the daily job). A trade another step holds is
-- skipped, never waited on. Returns each trade it ended, for the notices.
create or replace function public.club_schedule_trade_sweep(p_org uuid default null, p_schedule uuid default null)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_t      record;
  v_reason text;
  v_out    jsonb := '[]'::jsonb;
begin
  for v_t in
    select t.id, t.org_id, t.schedule_id, t.offering_team_id, t.asked_team_id, t.lapses_at,
           s.coach_trades_on, s.state as schedule_state
      from club_schedule_trades t join club_schedules s on s.id = t.schedule_id
     where t.state = 'open' and (p_org is null or t.org_id = p_org) and (p_schedule is null or t.schedule_id = p_schedule)
     order by t.id
     for update of t skip locked
  loop
    v_reason := case
      when not v_t.coach_trades_on then 'switched_off'
      when v_t.lapses_at <= now() then 'lapsed'
      when v_t.schedule_state <> 'final' then 'club_changed'
      when exists (select 1 from club_schedule_trade_slots r
                    where r.trade_id = v_t.id
                      and (r.slot_id is null
                           or not club_schedule_trade_row_stands(v_t.org_id, r.team_id, r.slot_id, r.event_id,
                                                                 r.starts_at, r.ends_at, r.slot_teams))) then 'club_changed'
      else null end;
    if v_reason is null then continue; end if;
    perform club_schedule_trade_close(v_t.id, 'ended', v_reason, null);
    v_out := v_out || jsonb_build_object('tradeId', v_t.id, 'orgId', v_t.org_id, 'scheduleId', v_t.schedule_id,
                                         'offeringTeamId', v_t.offering_team_id, 'askedTeamId', v_t.asked_team_id,
                                         'reason', v_reason);
  end loop;
  return v_out;
end;
$$;

-- ── 10. The switch ───────────────────────────────────────────────────────────────────────────────────────────────────
-- Never moves the version: it changes no slot, so the club's open preview stays good. Off ends every open trade on the
-- schedule (Ask 11 A); trades already made stay.
create or replace function public.club_schedule_trades_set(p_org uuid, p_schedule uuid, p_actor uuid, p_on boolean)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_t   record;
  v_out jsonb := '[]'::jsonb;
begin
  perform 1 from club_schedules where id = p_schedule and org_id = p_org for update;
  if not found then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  update club_schedules set coach_trades_on = p_on, updated_by = p_actor, updated_at = now() where id = p_schedule;
  if not p_on then
    for v_t in select id, offering_team_id, asked_team_id from club_schedule_trades
                where schedule_id = p_schedule and state = 'open' order by id for update loop
      perform club_schedule_trade_close(v_t.id, 'ended', 'switched_off', null);
      v_out := v_out || jsonb_build_object('tradeId', v_t.id, 'offeringTeamId', v_t.offering_team_id,
                                           'askedTeamId', v_t.asked_team_id, 'reason', 'switched_off');
    end loop;
  end if;
  return jsonb_build_object('ok', true, 'on', p_on, 'ended', v_out);
end;
$$;

-- ── 11. The act-on-it notice kind joins the needs-attention indexes (mig 542's list + 'club_schedule_trade_offered') ─
drop index if exists public.notifications_user_needs_attention_idx;
create index notifications_user_needs_attention_idx
  on public.notifications (user_id, event_type)
  where cleared_at is null
    and event_type in ('assistant_coach_approval_requested', 'card_dispute_lost', 'card_disputed', 'card_refund_failed',
                       'card_refund_still_enrolled', 'card_refund_unmatched',
                       'card_refund_whose', 'club_hand_back_asked', 'club_hand_back_unasked',
                       'club_payment_handed_off', 'club_schedule_review', 'club_schedule_trade_offered',
                       'debit_returned', 'debit_reversed',
                       'house_league_withdraw_request', 'online_payment_not_recorded', 'online_payment_over',
                       'payment_failed', 'payments_ending', 'payments_terms_changed', 'payouts_need_attention',
                       'sponsor_refund_to_finish', 'sponsor_refund_twice',
                       'team_coach_payment_reminder', 'team_money_sent',
                       'team_move_requested', 'team_no_show', 'team_request_filed', 'team_request_holding_payout');

drop index if exists public.notifications_org_needs_attention_idx;
create index notifications_org_needs_attention_idx
  on public.notifications (org_id, event_type)
  where cleared_at is null
    and event_type in ('assistant_coach_approval_requested', 'card_dispute_lost', 'card_disputed', 'card_refund_failed',
                       'card_refund_still_enrolled', 'card_refund_unmatched',
                       'card_refund_whose', 'club_hand_back_asked', 'club_hand_back_unasked',
                       'club_payment_handed_off', 'club_schedule_review', 'club_schedule_trade_offered',
                       'debit_returned', 'debit_reversed',
                       'house_league_withdraw_request', 'online_payment_not_recorded', 'online_payment_over',
                       'payment_failed', 'payments_ending', 'payments_terms_changed', 'payouts_need_attention',
                       'sponsor_refund_to_finish', 'sponsor_refund_twice',
                       'team_coach_payment_reminder', 'team_money_sent',
                       'team_move_requested', 'team_no_show', 'team_request_filed', 'team_request_holding_payout');

-- ── 12. Grants: server only ──────────────────────────────────────────────────────────────────────────────────────────
revoke all on function public.club_schedule_trade_row_stands(uuid, uuid, uuid, uuid, timestamptz, timestamptz, integer) from public, anon, authenticated;
revoke all on function public.club_schedule_trade_close(uuid, text, text, uuid) from public, anon, authenticated;
revoke all on function public.club_schedule_trade_offer(uuid, uuid, uuid, integer, uuid, uuid, text, text, jsonb) from public, anon, authenticated;
revoke all on function public.club_schedule_trade_withdraw(uuid, uuid, uuid, uuid) from public, anon, authenticated;
revoke all on function public.club_schedule_trade_decline(uuid, uuid, uuid, uuid) from public, anon, authenticated;
revoke all on function public.club_trade_arrival(text, timestamptz, timestamptz) from public, anon, authenticated;
revoke all on function public.club_schedule_trade_accept(uuid, uuid, uuid, uuid, integer) from public, anon, authenticated;
revoke all on function public.club_schedule_trade_sweep(uuid, uuid) from public, anon, authenticated;
revoke all on function public.club_schedule_trades_set(uuid, uuid, uuid, boolean) from public, anon, authenticated;
grant execute on function public.club_schedule_trade_row_stands(uuid, uuid, uuid, uuid, timestamptz, timestamptz, integer) to service_role;
grant execute on function public.club_schedule_trade_close(uuid, text, text, uuid) to service_role;
grant execute on function public.club_schedule_trade_offer(uuid, uuid, uuid, integer, uuid, uuid, text, text, jsonb) to service_role;
grant execute on function public.club_schedule_trade_withdraw(uuid, uuid, uuid, uuid) to service_role;
grant execute on function public.club_schedule_trade_decline(uuid, uuid, uuid, uuid) to service_role;
grant execute on function public.club_trade_arrival(text, timestamptz, timestamptz) to service_role;
grant execute on function public.club_schedule_trade_accept(uuid, uuid, uuid, uuid, integer) to service_role;
grant execute on function public.club_schedule_trade_sweep(uuid, uuid) to service_role;
grant execute on function public.club_schedule_trades_set(uuid, uuid, uuid, boolean) to service_role;

notify pgrst, 'reload schema';

commit;
