-- 644 · A club can release held spots by hand (owner ask 2026-12-14).
--
-- A club whose books are kept by someone who does not log every payment the day it lands can lose a paying family's spots to the
-- hold timer. "Release spots by hand" is a per-event choice: a family's by-hand hold on that event never runs out. It stays Held until
-- the club marks it received or takes it off the list.
--
-- The way it is done (the pattern mig 628 set for a team's bill): a held record on such an event carries held_until = the far end of
-- time, so the release run (club_event_holds_release), the people-coming count and every "ran out" check leave it alone with no change
-- to any of them. The sentinel is set by a trigger, so club_event_signup_place and club_event_move are not rewritten. A move still
-- "cuts" the row, the trigger puts the far end of time back, and the app does not tell a family a hold was shortened that was not.
--
-- A card or bank hold (36 minutes on Stripe's page) and a team's bill are never touched.

begin;

alter table public.club_events
  add column if not exists hold_manual boolean not null default false;

comment on column public.club_events.hold_manual is
  'Release spots by hand (mig 644): when true, a family''s by-hand hold on this event never runs out (held_until is the far end of time, set by trigger club_event_manual_hold_keeps_hold); hold_days is kept but not used. The club marks the sign-up received or takes it off the list.';

-- ─── 1 · A by-hand family hold on such an event is held until the far end of time ───────────────────────────────────────
-- Set when the record is made, and kept on every later write (a move, an undo of Mark received). Two guards (/review 2026-12-14):
--   · a hold that had ALREADY run out (not yet released by the release run) is not revived by a later write, so it cannot take back
--     spots another family may have been given;
--   · on an event that is NOT by hand, a record still carrying the far end of time (the club turned it off, or an undone Mark received
--     brought a paid record back) gets the club's days from today, never less than a day, and never past Sign up by.

create or replace function public.club_event_manual_hold_keeps_hold()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_e club_events%rowtype;
  v_far constant timestamptz := timestamptz '2999-12-31 00:00:00+00';
  v_today date := (now() at time zone 'America/Toronto')::date;
begin
  if new.state = 'held' and new.team_name is null and new.rail is null then
    select * into v_e from club_events e where e.id = new.event_id;
    if v_e.id is not null and v_e.hold_manual then
      if tg_op = 'INSERT' or old.held_until > now() then new.held_until := v_far; end if;
    elsif v_e.id is not null and new.held_until >= v_far then
      new.held_until := greatest(
        least(((v_today + v_e.hold_days + 1)::timestamp at time zone 'America/Toronto'), club_event_signups_close_at(v_e)),
        now() + interval '1 day');
    end if;
  end if;
  return new;
end $$;
revoke all on function public.club_event_manual_hold_keeps_hold() from public, anon, authenticated;
drop trigger if exists club_event_manual_hold_keeps_hold on public.club_event_payments;
create trigger club_event_manual_hold_keeps_hold before insert or update on public.club_event_payments
  for each row execute function public.club_event_manual_hold_keeps_hold();

-- ─── 2 · Flipping the choice on an event that already has holds ─────────────────────────────────────────────────────────
-- On: every by-hand hold still running stops running out (the payment trigger above pins the row when it is touched). A hold that
-- had already run out is left to the release run.
-- Off: each pinned hold is touched and the payment trigger gives it the club's days from today (at least a day), so no family is
-- dropped the moment the club changes its mind.

create or replace function public.club_event_hold_choice_changed()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.hold_manual is not distinct from old.hold_manual then return new; end if;
  if new.hold_manual then
    update club_event_payments m set updated_at = now()
     where m.event_id = new.id and m.state = 'held' and m.team_name is null and m.rail is null and m.held_until > now();
  else
    update club_event_payments m set updated_at = now()
     where m.event_id = new.id and m.state = 'held' and m.team_name is null and m.rail is null
       and m.held_until >= timestamptz '2999-12-31 00:00:00+00';
  end if;
  return new;
end $$;
revoke all on function public.club_event_hold_choice_changed() from public, anon, authenticated;
drop trigger if exists club_event_hold_choice_changed on public.club_events;
create trigger club_event_hold_choice_changed after update of hold_manual on public.club_events
  for each row execute function public.club_event_hold_choice_changed();

-- ─── 3 · The clean-up closes a hold nobody ever settled ─────────────────────────────────────────────────────────────────
-- /legal review 2026-12-14: 90 days after an event's last day (30 after a cancel) club_event_signup_sweep deletes every sign-up and
-- forgets the contact of every unpaid record. A by-hand hold that never runs out would be left behind as a 'held' record with no
-- sign-up and no contact: it could never be paid or closed and would sit in Held, unpaid for good. So the sweep first ENDS any held
-- family record of that event (ended unpaid, as a hold the family walked away from ends in mig 581), then does what mig 581 did.
-- Everything below the first update is mig 581's function, unchanged.

create or replace function public.club_event_signup_sweep()
returns integer language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_today date := (now() at time zone 'America/Toronto')::date;
  v_removed int := 0; v_n int;
  r record;
begin
  for r in
    select e.id
      from club_events e
     where exists (select 1 from club_event_signups s where s.event_id = e.id)
       and (e.ends_on + 90 <= v_today
            or (e.cancelled_at is not null and (e.cancelled_at at time zone 'America/Toronto')::date + 30 <= v_today))
     for update of e skip locked
  loop
    update club_events
       set signups_removed_count = coalesce(signups_removed_count, 0) + club_event_people_coming(r.id),
           signups_removed_at = now()
     where id = r.id;
    -- ▶ 644: a by-hand hold still open is ended unpaid (its spots are no longer counted; the contact goes just below).
    update club_event_payments m set state = 'ended', ended_at = now(), ended_by = 'unpaid', updated_at = now()
     where m.event_id = r.id and m.state = 'held' and m.team_name is null and m.rail is null and m.held_until > now();
    update club_event_payments m set contact_name = null, contact_email = null, updated_at = now()
     where m.event_id = r.id and m.contact_email is not null and m.state <> 'paid' and m.reversed_at is null
       and not exists (select 1 from club_event_payment_marks k where k.payment_id = m.id and k.act = 'received');
    delete from club_event_signups where event_id = r.id;
    get diagnostics v_n = row_count;
    v_removed := v_removed + v_n;
  end loop;
  return v_removed;
end $$;
revoke all on function public.club_event_signup_sweep() from public, anon, authenticated;
grant execute on function public.club_event_signup_sweep() to service_role;

commit;

notify pgrst, 'reload schema';
