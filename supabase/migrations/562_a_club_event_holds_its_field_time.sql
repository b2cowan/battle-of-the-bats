-- 562_a_club_event_holds_its_field_time.sql
--
-- Board Ready Stage 5, Part 2, Session 2: field time from a permit, and Cancel (build prompt
-- docs/projects/active/BOARD_READY_STAGE5_P2_BUILD_PROMPT.md; plan BOARD_READY_PLAN.md §5 Stage 5, round 1 ask 4 and Part 2
-- Session 1 rulings 1, 2, 6, 7, 8, 10 and 11, all ruled A 2026-11-27).
--
-- An event becomes the THIRD kind of holder of a club schedule slot, beside rep teams (club_schedule_slot_teams) and
-- House league (club_schedule_slot_programs). It holds time the way House league does (ruling 1): kept by the club, never
-- billed, never shared, never traded. One kind of holder per slot, always.
--
-- WHAT CHANGES
--   club_schedule_slot_events  NEW. One row per slot an event holds (slot_id is the key: one event per slot). The slot and
--     the event both CASCADE it away. Its check (a) takes the slot's row lock, as the two holder checks of mig 392 do, so
--     concurrent holder writes serialise on the slot; (b) refuses a slot of another club, a removed slot, a slot teams or
--     House league hold (`slot_both`), a cancelled event (`event_cancelled`), and a slot the event doesn't FIT
--     (`event_fit`: the same venue, on one of the event's days in the club's zone, America/Toronto as lib/timezone.ts).
--     The time of day is not checked: the window lists every slot that day (ruling 2's drawing), and a new time keeps the
--     slots (ruling 7).
--   club_schedule_slot_programs_check / club_schedule_slot_teams_no_program  392's bodies, plus: an event holds the slot
--     is `slot_both` too. Message prefix kept (`slot_both:`), which lib/club-schedule-server.ts maps to its refusal.
--   club_schedule_slots.let_go_by_event  NEW (text, null). The name of the event that last let the slot go, so the open
--     slot reads "Open · was held by Opening day" (ruling 7). Written when an event's hold row goes while the event still
--     exists (a new day, a new venue, a cancel, an untick in the window, or Give it to on the schedule) and, for a deleted
--     event, by club_events' own delete trigger (the cascade can no longer see the event's name). Cleared when the slot
--     gets any holder again (an AFTER INSERT trigger on each of the three holder tables).
--   club_events.cancelled_at  NEW (timestamptz, null). Ruling 11: a cancelled event stays on the list and calendar,
--     struck through. "Put it back" sets it null and brings no field time back.
--   club_events triggers  NEW. After an update that moves its days or its venue, or cancels it, the event lets go of every
--     slot it no longer fits (ruling 7). Before a delete, it names itself on every slot it holds.
--   club_event_hold_set(p_org, p_event, p_slots)  NEW. The window's ticks: the event holds exactly these slots. Lets go of
--     the others (named), takes the new ones (the check above refuses what isn't open or doesn't fit), and moves the
--     version of every schedule whose slots changed, so a schedule page's edit acts on the version it read.
--   club_schedule_edit_slots  392's body EXACTLY, plus an edit's optional `eventId` ('' = no event) beside `teamIds` and
--     `program`: Give it to › Club events on the schedule. An edit that leaves the key out keeps the slot's event, as an
--     edit that leaves `program` out keeps House league (so an older tab never drops an event's hold).
--   club_hand_back_take_back  392's body EXACTLY, plus `or an event holds it` beside "given to another team or to house
--     league", so a coach's take-back skips the slot rather than failing on the teams' check.
--   club_schedule_slots_removed_lets_go  NEW trigger: a final schedule's save that takes a slot off (removed_at) lets its
--     event go, so no hidden hold outlives the slot.
--   LOCK ORDER (/review 2026-11-28): every writer of a slot's holders takes the schedule, then the event, then the slot.
--     club_event_hold_set checks every slot before it writes anything (a refusal changes nothing); the event check takes the
--     event's SHARE lock first, so a cancel or a move committing meanwhile is never raced.
--   club_schedule_save is NOT changed: it never reads or writes the event table, so a save keeps an event's hold on every
--     slot it lists (F1's floor). A draft save deletes the slots it doesn't list, and the hold goes with them: the app
--     keeps an event's slots in every remake (F8, lib/club-schedule-server.ts), tested.
--
-- Server-only (326's shape): RLS on, no policies, service_role only; every function SECURITY DEFINER with its own
-- search_path pin (mig 554). Function changes are invisible to check:migrations (MANUAL_PROD_STEPS.json).
-- Idempotent.

begin;
set local lock_timeout = '15s';

-- ── 1. The columns ───────────────────────────────────────────────────────────────────────────────────────────────────
alter table public.club_events add column if not exists cancelled_at timestamptz;
alter table public.club_schedule_slots add column if not exists let_go_by_event text;
alter table public.club_schedule_slots drop constraint if exists club_schedule_slots_let_go_by_event_len;
alter table public.club_schedule_slots add constraint club_schedule_slots_let_go_by_event_len
  check (let_go_by_event is null or char_length(let_go_by_event) between 1 and 100);

comment on column public.club_events.cancelled_at is
  'When the club cancelled the event (Board Ready Stage 5 Part 2 ruling 11, mig 562); null = not cancelled. A cancelled event stays on the Events list and the calendar, struck through, and lets go of its field time. "Put it back" sets it null and brings no field time back. Nobody is emailed.';
comment on column public.club_schedule_slots.let_go_by_event is
  'The name of the club event that last let this slot go (mig 562, ruling 7): the open slot reads "Open · was held by {name}". Cleared when the slot gets any holder again.';

-- ── 2. The third holder ──────────────────────────────────────────────────────────────────────────────────────────────
create table if not exists public.club_schedule_slot_events (
  slot_id    uuid primary key references public.club_schedule_slots(id) on delete cascade,
  event_id   uuid not null references public.club_events(id) on delete cascade,
  org_id     uuid not null references public.organizations(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists club_schedule_slot_events_event_idx on public.club_schedule_slot_events (event_id);
create index if not exists club_schedule_slot_events_org_idx on public.club_schedule_slot_events (org_id);

comment on table public.club_schedule_slot_events is
  'A slot held by a CLUB EVENT (Board Ready Stage 5 Part 2, mig 562): the third kind of holder, beside rep teams (club_schedule_slot_teams) and House league (club_schedule_slot_programs); one kind per slot (`slot_both`). Kept by the club: never billed, never shared, never traded, never sent to a team. The event must fit the slot (same venue, one of its days, club zone). Goes with the slot or the event (CASCADE).';

-- Does this event fit this slot: the same venue, on one of the event's days in the club's zone.
create or replace function public.club_event_fits_slot(p_event public.club_events, p_slot public.club_schedule_slots)
returns boolean
language sql
stable
set search_path = public, pg_temp
as $$
  select p_event.org_venue_id is not null
     and p_slot.org_venue_id = p_event.org_venue_id
     and (p_slot.starts_at at time zone 'America/Toronto')::date between p_event.starts_on and p_event.ends_on;
$$;

create or replace function public.club_schedule_slot_events_check()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_slot  club_schedule_slots%rowtype;
  v_event club_events%rowtype;
begin
  -- Lock order (every writer of a slot's holders): the schedule, then the event, then the slot. The event's SHARE lock waits
  -- out a cancel or a move committing meanwhile, so its let-go always sees this row (or this check sees the cancel).
  select * into v_event from club_events where id = new.event_id for share;
  if not found or v_event.org_id is distinct from new.org_id then
    raise exception 'event_owner: the event is not this club''s';
  end if;
  select * into v_slot from club_schedule_slots where id = new.slot_id for update;
  if not found or v_slot.org_id is distinct from new.org_id then
    raise exception 'slot_owner: the slot is not this club''s';
  end if;
  if v_slot.removed_at is not null then
    raise exception 'slot_removed: the slot is no longer on its schedule';
  end if;
  if exists (select 1 from club_schedule_slot_teams where slot_id = new.slot_id)
     or exists (select 1 from club_schedule_slot_programs where slot_id = new.slot_id) then
    raise exception 'slot_both: a slot has one kind of holder: teams, house league or a club event';
  end if;
  if v_event.cancelled_at is not null then
    raise exception 'event_cancelled: a cancelled event holds no field time';
  end if;
  if not club_event_fits_slot(v_event, v_slot) then
    raise exception 'event_fit: the slot is not at the event''s venue on one of its days';
  end if;
  return new;
end;
$$;

drop trigger if exists club_schedule_slot_events_check on public.club_schedule_slot_events;
create trigger club_schedule_slot_events_check
  before insert or update on public.club_schedule_slot_events
  for each row execute function public.club_schedule_slot_events_check();

-- 392's program check, exactly, plus: no event holds the slot.
create or replace function public.club_schedule_slot_programs_check()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_org uuid;
begin
  select org_id into v_org from club_schedule_slots where id = new.slot_id for update;
  if v_org is distinct from new.org_id then
    raise exception 'slot_owner: the slot is not this club''s';
  end if;
  if exists (select 1 from club_schedule_slot_teams where slot_id = new.slot_id)
     or exists (select 1 from club_schedule_slot_events where slot_id = new.slot_id) then
    raise exception 'slot_both: a slot has one kind of holder: teams, house league or a club event';
  end if;
  return new;
end;
$$;

-- 392's team check, exactly, plus: no event holds the slot.
create or replace function public.club_schedule_slot_teams_no_program()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  perform 1 from club_schedule_slots where id = new.slot_id for update;
  if exists (select 1 from club_schedule_slot_programs where slot_id = new.slot_id)
     or exists (select 1 from club_schedule_slot_events where slot_id = new.slot_id) then
    raise exception 'slot_both: a slot has one kind of holder: teams, house league or a club event';
  end if;
  return new;
end;
$$;

-- ── 3. "Open · was held by …" ─────────────────────────────────────────────────────────────────────────────────────────
-- An event's hold row goes: name the event on the slot, while the event can still be read. (When the EVENT is deleted
-- the cascade runs after its row is gone and finds no name: club_events_name_on_delete below has already written it.
-- When the SLOT is deleted the update finds no row.)
create or replace function public.club_schedule_slot_events_let_go()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_name text;
begin
  select name into v_name from club_events where id = old.event_id;
  if v_name is not null then
    -- A courtesy line: it never fails the delete it rides on (a club being deleted cascades slots and events together).
    begin
      update club_schedule_slots set let_go_by_event = left(v_name, 100), updated_at = now()
       where id = old.slot_id and removed_at is null;
    exception when others then null;
    end;
  end if;
  return old;
end;
$$;

drop trigger if exists club_schedule_slot_events_let_go on public.club_schedule_slot_events;
create trigger club_schedule_slot_events_let_go
  after delete on public.club_schedule_slot_events
  for each row execute function public.club_schedule_slot_events_let_go();

-- Any holder lands: the slot is no longer "was held by" anyone.
create or replace function public.club_schedule_slot_held_again()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  update club_schedule_slots set let_go_by_event = null
   where id = new.slot_id and let_go_by_event is not null;
  return new;
end;
$$;

drop trigger if exists club_schedule_slot_teams_held_again on public.club_schedule_slot_teams;
create trigger club_schedule_slot_teams_held_again
  after insert on public.club_schedule_slot_teams
  for each row execute function public.club_schedule_slot_held_again();
drop trigger if exists club_schedule_slot_programs_held_again on public.club_schedule_slot_programs;
create trigger club_schedule_slot_programs_held_again
  after insert on public.club_schedule_slot_programs
  for each row execute function public.club_schedule_slot_held_again();
drop trigger if exists club_schedule_slot_events_held_again on public.club_schedule_slot_events;
create trigger club_schedule_slot_events_held_again
  after insert on public.club_schedule_slot_events
  for each row execute function public.club_schedule_slot_held_again();

-- A slot a FINAL schedule's save takes off (removed_at set; a draft's is deleted and cascades) lets its event go at once: no
-- hidden hold outlives it to refuse a team the slot comes back to. (The let-go names nothing: the slot is no longer live.)
create or replace function public.club_schedule_slots_removed_lets_go()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.removed_at is not null and old.removed_at is null then
    delete from club_schedule_slot_events where slot_id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists club_schedule_slots_removed_lets_go on public.club_schedule_slots;
create trigger club_schedule_slots_removed_lets_go
  after update of removed_at on public.club_schedule_slots
  for each row execute function public.club_schedule_slots_removed_lets_go();

-- ── 4. The held time follows the event (ruling 7) ───────────────────────────────────────────────────────────────────
-- A new day, a new venue or a cancel lets go of every slot the event no longer fits. A new time keeps them.
create or replace function public.club_events_let_go_on_change()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.cancelled_at is not null and old.cancelled_at is null then
    delete from club_schedule_slot_events where event_id = new.id;
  elsif new.starts_on is distinct from old.starts_on or new.ends_on is distinct from old.ends_on
        or new.org_venue_id is distinct from old.org_venue_id then
    delete from club_schedule_slot_events se
     using club_schedule_slots sl
     where se.event_id = new.id and sl.id = se.slot_id and not club_event_fits_slot(new, sl);
  end if;
  return new;
end;
$$;

drop trigger if exists club_events_let_go_on_change on public.club_events;
create trigger club_events_let_go_on_change
  after update on public.club_events
  for each row execute function public.club_events_let_go_on_change();

-- A deleted event names itself on every slot it holds before the cascade takes the rows.
create or replace function public.club_events_name_on_delete()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  -- A courtesy line: it never fails the delete it rides on (a club being deleted cascades slots and events together).
  begin
    update club_schedule_slots sl set let_go_by_event = left(old.name, 100), updated_at = now()
      from club_schedule_slot_events se
     where se.event_id = old.id and sl.id = se.slot_id and sl.removed_at is null;
  exception when others then null;
  end;
  return old;
end;
$$;

drop trigger if exists club_events_name_on_delete on public.club_events;
create trigger club_events_name_on_delete
  before delete on public.club_events
  for each row execute function public.club_events_name_on_delete();

-- ── 5. The window's ticks ────────────────────────────────────────────────────────────────────────────────────────────
-- The event holds exactly p_slots. Refusals: not_found (no such event of this club), cancelled, taken (a slot another
-- holder has, with its id), not_fit / not_found_slot (a slot that isn't the club's live slot at the event's place and day).
create or replace function public.club_event_hold_set(p_org uuid, p_event uuid, p_slots uuid[])
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_event   club_events%rowtype;
  v_slot    club_schedule_slots%rowtype;
  v_id      uuid;
  v_want    uuid[] := array(select distinct x from unnest(coalesce(p_slots, '{}'::uuid[])) x where x is not null);
  v_touched uuid[];
begin
  -- Lock order (every writer of a slot's holders): the schedules, by id; then the event; then each slot.
  perform 1 from club_schedules
   where org_id = p_org and id in (select schedule_id from club_schedule_slots
                                    where org_id = p_org and (id = any (v_want)
                                       or id in (select slot_id from club_schedule_slot_events where event_id = p_event)))
   order by id for update;
  select * into v_event from club_events where id = p_event and org_id = p_org for no key update;
  if not found then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  if v_event.cancelled_at is not null and cardinality(v_want) > 0 then
    return jsonb_build_object('ok', false, 'code', 'cancelled');
  end if;

  -- Every new slot is checked BEFORE anything is written: a refusal changes nothing.
  foreach v_id in array v_want loop
    continue when exists (select 1 from club_schedule_slot_events where slot_id = v_id and event_id = p_event);
    select * into v_slot from club_schedule_slots where id = v_id and org_id = p_org for update;
    if not found or v_slot.removed_at is not null then
      return jsonb_build_object('ok', false, 'code', 'not_found_slot', 'slotId', v_id);
    end if;
    if exists (select 1 from club_schedule_slot_teams where slot_id = v_id)
       or exists (select 1 from club_schedule_slot_programs where slot_id = v_id)
       or exists (select 1 from club_schedule_slot_events where slot_id = v_id) then
      return jsonb_build_object('ok', false, 'code', 'taken', 'slotId', v_id);
    end if;
    if not club_event_fits_slot(v_event, v_slot) then
      return jsonb_build_object('ok', false, 'code', 'not_fit', 'slotId', v_id);
    end if;
  end loop;

  -- The schedules whose slots change: the ones let go and the ones taken.
  select coalesce(array_agg(distinct sl.schedule_id), '{}') into v_touched
    from club_schedule_slots sl
   where (sl.id in (select slot_id from club_schedule_slot_events where event_id = p_event) and not (sl.id = any (v_want)))
      or (sl.id = any (v_want) and not exists (select 1 from club_schedule_slot_events where slot_id = sl.id and event_id = p_event));

  -- Let go (each named on its slot by the delete trigger), then take.
  delete from club_schedule_slot_events where event_id = p_event and not (slot_id = any (v_want));
  insert into club_schedule_slot_events (slot_id, event_id, org_id)
  select x, p_event, p_org from unnest(v_want) x
   where not exists (select 1 from club_schedule_slot_events where slot_id = x and event_id = p_event)
   order by x;

  -- The schedule pages' edits act on the version they read: the slots changed under them. Never "changed since sent":
  -- an event's time is never sent to a team.
  update club_schedules set version = version + 1, updated_at = now()
   where org_id = p_org and id = any (v_touched);
  return jsonb_build_object('ok', true);
end;
$$;

-- ── 6. Give it to › Club events: the schedule's hand edit ────────────────────────────────────────────────────────────
-- 392's hand edit, exactly, plus an edit's optional `eventId` ('' = none): the event that holds the slot. Left out, the
-- slot's event is kept. The event row goes first (named on the slot), before a team or house league lands; the event
-- lands last, after the others have gone.
create or replace function public.club_schedule_edit_slots(p_org uuid, p_schedule uuid, p_actor uuid, p_version integer, p_edits jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_s        club_schedules%rowtype;
  v_edit     jsonb;
  v_slot     club_schedule_slots%rowtype;
  v_teams    uuid[];
  v_old      uuid[];
  v_changed  boolean := false;
  v_cap      integer;
  v_prog     text;
  v_old_prog text;
  v_ev       uuid;
  v_old_ev   uuid;
begin
  select * into v_s from club_schedules where id = p_schedule and org_id = p_org for update;
  if not found then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  if v_s.version <> p_version then return jsonb_build_object('ok', false, 'code', 'changed', 'version', v_s.version); end if;
  v_cap := greatest(1, coalesce((v_s.settings->>'teamsAtOnce')::integer, 1));

  for v_edit in select * from jsonb_array_elements(coalesce(p_edits, '[]'::jsonb)) loop
    select * into v_slot from club_schedule_slots
     where id = (v_edit->>'slotId')::uuid and schedule_id = p_schedule and removed_at is null;
    if not found then return jsonb_build_object('ok', false, 'code', 'slot_not_found', 'slotId', v_edit->>'slotId'); end if;
    v_old_prog := null;
    select program into v_old_prog from club_schedule_slot_programs where slot_id = v_slot.id;
    v_prog := case when v_edit ? 'program' then nullif(v_edit->>'program', '') else v_old_prog end;
    v_old_ev := null;
    select event_id into v_old_ev from club_schedule_slot_events where slot_id = v_slot.id;
    v_ev := case when v_edit ? 'eventId' then nullif(v_edit->>'eventId', '')::uuid else v_old_ev end;
    if v_ev is not null and (v_prog is not null
        or (v_edit ? 'teamIds' and jsonb_array_length(coalesce(v_edit->'teamIds', '[]'::jsonb)) > 0)) then
      raise exception 'slot_both: a slot has one kind of holder: teams, house league or a club event';
    end if;
    if v_edit ? 'teamIds' then
      v_teams := array(select distinct x::uuid from jsonb_array_elements_text(coalesce(v_edit->'teamIds', '[]'::jsonb)) x order by 1);
      if v_prog is not null and cardinality(v_teams) > 0 then
        raise exception 'slot_both: a slot is held by teams or by house league, never both';
      end if;
      if cardinality(v_teams) > v_cap then
        raise exception 'slot_full: a slot holds % team(s) at once', v_cap;
      end if;
    end if;
    if v_old_ev is not null and v_ev is distinct from v_old_ev then
      -- Never "changed since sent": an event's time is sent to no team (its team or program change says it, below).
      delete from club_schedule_slot_events where slot_id = v_slot.id;
    end if;
    if v_old_prog is not null and v_prog is distinct from v_old_prog then
      delete from club_schedule_slot_programs where slot_id = v_slot.id;
      v_changed := true;
    end if;
    if v_edit ? 'teamIds' then
      select coalesce(array_agg(team_id order by team_id), '{}') into v_old from club_schedule_slot_teams where slot_id = v_slot.id;
      if v_old is distinct from v_teams then
        delete from club_schedule_slot_teams where slot_id = v_slot.id;
        insert into club_schedule_slot_teams (slot_id, team_id, org_id) select v_slot.id, t, p_org from unnest(v_teams) t;
        v_changed := true;
      end if;
    end if;
    if v_prog is not null and v_prog is distinct from v_old_prog then
      -- The teams' check refuses here (slot_both) when the edit gave house league a slot that still has teams.
      insert into club_schedule_slot_programs (slot_id, program, org_id) values (v_slot.id, v_prog, p_org);
      v_changed := true;
    end if;
    if v_ev is not null and v_ev is distinct from v_old_ev then
      -- The event's check refuses a slot still held by others (slot_both), a cancelled event, or one that doesn't fit.
      insert into club_schedule_slot_events (slot_id, event_id, org_id) values (v_slot.id, v_ev, p_org);
    end if;
    update club_schedule_slots set
      locked = coalesce((v_edit->>'locked')::boolean, locked),
      moved_by_hand = coalesce((v_edit->>'movedByHand')::boolean, moved_by_hand),
      updated_at = now()
    where id = v_slot.id;
  end loop;

  perform club_schedule_assert_no_team_twice(p_schedule);
  update club_schedules set
    version = version + 1,
    changed_since_sent = changed_since_sent or (state = 'final' and v_changed),
    updated_by = p_actor, updated_at = now()
  where id = p_schedule
  returning * into v_s;
  return jsonb_build_object('ok', true, 'version', v_s.version);
end;
$$;

-- ── 7. A coach's take-back skips a slot an event now holds ───────────────────────────────────────────────────────────
-- 392's step, exactly, plus `or an event holds it`.
create or replace function public.club_hand_back_take_back(p_org uuid, p_team uuid, p_actor uuid, p_hand_back uuid, p_slots uuid[])
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_hb      club_schedule_hand_backs%rowtype;
  v_state   text;
  v_slot    uuid;
  v_done    uuid[] := '{}';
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
    -- Back on, as it was: only the status moves (its notes, attendance and plan never left it).
    update rep_team_events set status = 'scheduled', updated_at = now()
     where org_id = p_org and team_id = p_team and club_schedule_slot_id = v_slot and status = 'cancelled';
    update club_schedule_hand_back_slots set handed_back = false where hand_back_id = p_hand_back and slot_id = v_slot;
    v_done := v_done || v_slot;
  end loop;

  if cardinality(v_done) = 0 then return jsonb_build_object('ok', false, 'code', 'nothing'); end if;
  -- The page's edits act on the version they read; the slots changed. Never Changed since sent (Ask 9, both ways).
  update club_schedules set version = version + 1, updated_at = now() where id = v_hb.schedule_id;
  return jsonb_build_object('ok', true, 'slots', to_jsonb(v_done), 'scheduleId', v_hb.schedule_id);
end;
$$;

-- ── 8. Server-only (326's shape) ─────────────────────────────────────────────────────────────────────────────────────
alter table public.club_schedule_slot_events enable row level security;
revoke all on public.club_schedule_slot_events from anon, authenticated;
grant select, insert, update, delete on public.club_schedule_slot_events to service_role;

revoke all on function
  public.club_event_fits_slot(public.club_events, public.club_schedule_slots),
  public.club_schedule_slot_events_check(),
  public.club_schedule_slot_programs_check(),
  public.club_schedule_slot_teams_no_program(),
  public.club_schedule_slot_events_let_go(),
  public.club_schedule_slot_held_again(),
  public.club_schedule_slots_removed_lets_go(),
  public.club_events_let_go_on_change(),
  public.club_events_name_on_delete(),
  public.club_event_hold_set(uuid, uuid, uuid[]),
  public.club_schedule_edit_slots(uuid, uuid, uuid, integer, jsonb),
  public.club_hand_back_take_back(uuid, uuid, uuid, uuid, uuid[])
  from public, anon, authenticated;
grant execute on function
  public.club_event_fits_slot(public.club_events, public.club_schedule_slots),
  public.club_event_hold_set(uuid, uuid, uuid[]),
  public.club_schedule_edit_slots(uuid, uuid, uuid, integer, jsonb),
  public.club_hand_back_take_back(uuid, uuid, uuid, uuid, uuid[])
  to service_role;

notify pgrst, 'reload schema';

commit;
