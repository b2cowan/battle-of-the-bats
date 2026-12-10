-- 625_a_team_sends_one_list_for_a_club_event.sql
--
-- Board Ready Stage 5 Part 5 (team sign-ups) Session 2: the club's own teams, for a FREE event
-- (docs/projects/active/BOARD_READY_STAGE5_P5_BUILD_PROMPT.md Session 2; BOARD_READY_PLAN.md Stage 5 rulings 34-49 and 50-66).
--
-- 1. club_events.who_signs_up: Each family · Each team · Families and teams (rulings 34, 52). "Each team" works with any Shown
--    to; family sign-ups stay for Everyone. The old check "sign-ups need Everyone" becomes "FAMILY sign-ups need Everyone".
--    In Session 2 a team list is free only: club_events_team_lists_free refuses a price on an event teams sign up for (Session 3
--    drops it when the bill arrives).
-- 2. A team's list IS a sign-up row (kind 'team') with the team, and its people are sign-up people, so spots, search, the
--    clean-up sweep (it removes every sign-up of the event, so saved, unsent lists go on the same 90 / 30-day dates: /legal M5)
--    and "nobody vanishes" all work as they do for families. A new state 'saved' is the team's draft: it counts no spots, and
--    the club never reads its names. 'coming' = sent; 'not_coming' = "We're not coming as a team".
-- 3. Each person on a team list says where it came from (player, family contact, staff, added by name). A family contact
--    keeps NO link back to the child (/legal S13); a player keeps its roster row, staff their user.
-- 4. club_event_team_notices: when each offered team's head coaches were told (ruling 35: once per team, never on every save)
--    and last reminded (Remind the coach, at most once a day).
-- 5. club_event_team_list_set: the one locked write of a team list (save, send, not coming), spots worked inside the event's
--    row lock like a family's press; a family sign-up on a team-only event is refused by a trigger, so the shipped family
--    function (club_event_signup_place, mig 594) is not touched.
--
-- Additive: every existing row reads as before (who_signs_up 'family', kind 'family', source 'family').

begin;
set local lock_timeout = '15s';

-- ─── 1 · Who signs up ───────────────────────────────────────────────────────────────────────────────────────────────

alter table public.club_events add column if not exists who_signs_up text not null default 'family';
alter table public.club_events drop constraint if exists club_events_who_signs_up_check;
alter table public.club_events add constraint club_events_who_signs_up_check check (who_signs_up in ('family', 'team', 'both'));

alter table public.club_events drop constraint if exists club_events_signups_everyone;
alter table public.club_events add constraint club_events_signups_everyone
  check (not signups_on or shown_to = 'everyone' or who_signs_up = 'team');

-- Session 2: a team list has no price yet (ruling 66, Session 3 brings the bill). Session 3 drops this check.
alter table public.club_events drop constraint if exists club_events_team_lists_free;
alter table public.club_events add constraint club_events_team_lists_free
  check (who_signs_up = 'family' or price_kind = 'free');

comment on column public.club_events.who_signs_up is
  'Who signs up (Board Ready Stage 5 Part 5 rulings 34, 52, mig 625): family = each family on the event''s page (Everyone events only); team = each rep team the event is listed on ("Also on these schedules") sends one list from its schedule, on any Shown to; both = both, a name on both lists is a count warning, never merged. Read only while signups_on.';

-- The settings never strand the people coming. Club staff is refused while a FAMILY is coming (ES010); a team list stays (team
-- lists work on a Club staff event). Moving to Club staff turns "Families and teams" into "Each team", and closes a family-only
-- sign-up, as before. Families on a Club staff event are refused (ES060).
create or replace function public.club_events_signups_guard()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare v_coming int; v_families int;
begin
  if new.shown_to = 'staff' and old.shown_to <> 'staff' then
    select count(*)::int into v_families
      from club_event_signup_people p join club_event_signups s on s.id = p.signup_id
     where p.event_id = new.id and p.coming and s.state = 'coming' and s.kind = 'family';
    if v_families > 0 then
      raise exception using errcode = 'ES010', message = 'club_event_people_signed_up', detail = v_families::text;
    end if;
    if new.who_signs_up = 'both' then new.who_signs_up := 'team';
    elsif new.who_signs_up = 'family' then new.signups_on := false;
    end if;
  elsif new.shown_to = 'staff' and new.signups_on and new.who_signs_up <> 'team' then
    raise exception using errcode = 'ES060', message = 'club_event_families_need_everyone';
  end if;
  -- "Each team" while families are coming would strand them on an event with no family sign-up (ES065).
  if new.who_signs_up = 'team' and old.who_signs_up <> 'team' then
    select count(*)::int into v_families
      from club_event_signup_people p join club_event_signups s on s.id = p.signup_id
     where p.event_id = new.id and p.coming and s.state = 'coming' and s.kind = 'family';
    if v_families > 0 then
      raise exception using errcode = 'ES065', message = 'club_event_families_signed_up', detail = v_families::text;
    end if;
  end if;
  if new.signup_spots is not null and new.signup_spots is distinct from old.signup_spots then
    v_coming := club_event_people_coming(new.id);
    if new.signup_spots < v_coming then
      raise exception using errcode = 'ES011', message = 'club_event_spots_below_coming', detail = v_coming::text;
    end if;
  end if;
  return new;
end $$;
revoke all on function public.club_events_signups_guard() from public, anon, authenticated;
drop trigger if exists club_events_signups_guard on public.club_events;
create trigger club_events_signups_guard before update of shown_to, signup_spots, who_signs_up, signups_on on public.club_events
  for each row execute function public.club_events_signups_guard();

-- ─── 2 · A team's list is a sign-up ─────────────────────────────────────────────────────────────────────────────────

alter table public.club_event_signups add column if not exists kind text not null default 'family';
alter table public.club_event_signups add column if not exists rep_team_id uuid references public.rep_teams(id) on delete set null;
alter table public.club_event_signups add column if not exists team_name text;
alter table public.club_event_signups add column if not exists sent_at timestamptz;
alter table public.club_event_signups add column if not exists sent_by uuid references auth.users(id) on delete set null;
alter table public.club_event_signups add column if not exists sent_by_name text;

alter table public.club_event_signups drop constraint if exists club_event_signups_kind_check;
alter table public.club_event_signups add constraint club_event_signups_kind_check check (kind in ('family', 'team'));
alter table public.club_event_signups drop constraint if exists club_event_signups_team_shape;
alter table public.club_event_signups add constraint club_event_signups_team_shape check (
  (kind = 'family' and rep_team_id is null and team_name is null and sent_at is null and sent_by_name is null)
  or (kind = 'team' and team_name is not null and char_length(btrim(team_name)) between 1 and 120
      and submission_id is null and contact_email is null
      and (sent_by_name is null or char_length(btrim(sent_by_name)) between 1 and 120)));

alter table public.club_event_signups drop constraint if exists club_event_signups_state_check;
alter table public.club_event_signups add constraint club_event_signups_state_check
  check (state in ('coming', 'not_coming', 'taken_off', 'released', 'ended', 'saved'));
alter table public.club_event_signups drop constraint if exists club_event_signups_saved_is_team;
alter table public.club_event_signups add constraint club_event_signups_saved_is_team check (state <> 'saved' or kind = 'team');
-- A team list is saved, sent (coming) or not coming; it is never taken off, released or ended whole (/review 2026-12-09: the
-- family "Take off the list" must not reach it). A name comes off one at a time instead.
alter table public.club_event_signups drop constraint if exists club_event_signups_team_states;
alter table public.club_event_signups add constraint club_event_signups_team_states
  check (kind = 'family' or state in ('saved', 'coming', 'not_coming'));
alter table public.club_event_signups drop constraint if exists club_event_signups_ended;
alter table public.club_event_signups add constraint club_event_signups_ended
  check ((state in ('coming', 'saved')) = (ended_at is null));
-- A team list has no contact email (its people have none: /legal names only); its contact_name is the head coach who sent it.
alter table public.club_event_signups drop constraint if exists club_event_signups_contact_kept;
alter table public.club_event_signups add constraint club_event_signups_contact_kept check (
  kind = 'team'
  or (((state = 'taken_off') or (contact_email is not null)) and ((contact_email is null) = (contact_name is null))));

create unique index if not exists club_event_signups_one_per_team
  on public.club_event_signups (event_id, rep_team_id) where kind = 'team' and rep_team_id is not null;

comment on column public.club_event_signups.kind is
  'family = a family''s sign-up on the event''s page; team = a rep team''s list from its schedule (Part 5, mig 625). A team list: state saved (the team''s draft: counts no spots, the club never reads its names), coming (sent by a head coach), not_coming ("We''re not coming as a team"). No contact email, no submission; its answers hang on its people.';
comment on column public.club_event_signups.team_name is 'A team list: the team''s name when last written (kept if the team is deleted).';
comment on column public.club_event_signups.sent_at is 'A team list: when a head coach first sent it (or answered not coming).';
comment on column public.club_event_signups.sent_by_name is 'A team list: the head coach who last sent or answered, as named then. Also kept in contact_name for the Who''s coming row.';

alter table public.club_event_signup_people add column if not exists source text not null default 'family';
alter table public.club_event_signup_people add column if not exists roster_player_id uuid references public.rep_roster_players(id) on delete set null;
alter table public.club_event_signup_people add column if not exists staff_user_id uuid references auth.users(id) on delete set null;
alter table public.club_event_signup_people add column if not exists list_key text;
alter table public.club_event_signup_people add column if not exists taken_off_at timestamptz;

alter table public.club_event_signup_people drop constraint if exists club_event_signup_people_source_check;
alter table public.club_event_signup_people add constraint club_event_signup_people_source_check
  check (source in ('family', 'player', 'contact', 'staff', 'added'));
-- A family contact is a name and "adult" only, never a link back to the child (/legal S13).
alter table public.club_event_signup_people drop constraint if exists club_event_signup_people_source_shape;
alter table public.club_event_signup_people add constraint club_event_signup_people_source_shape check (
  (source = 'family' and list_key is null and roster_player_id is null and staff_user_id is null and taken_off_at is null)
  or (source <> 'family' and list_key is not null and char_length(list_key) between 1 and 140
      and (source = 'player' or roster_player_id is null)
      and (source = 'staff' or staff_user_id is null)
      and (source not in ('contact', 'staff') or not is_child)));
alter table public.club_event_signup_people drop constraint if exists club_event_signup_people_taken_off;
alter table public.club_event_signup_people add constraint club_event_signup_people_taken_off
  check (taken_off_at is null or not coming);
-- A team list is longer than a family's (a roster, its families and staff); a family's press still takes 1 to 50.
alter table public.club_event_signup_people drop constraint if exists club_event_signup_people_position_check;
alter table public.club_event_signup_people add constraint club_event_signup_people_position_check check (position between 1 and 400);
create unique index if not exists club_event_signup_people_list_key
  on public.club_event_signup_people (signup_id, list_key) where list_key is not null;

comment on column public.club_event_signup_people.source is
  'Where the person came from: family (a family''s own sign-up) or, on a team list, player (the roster, a child), contact (a player''s family contact, an adult; no link to the child), staff (the team''s staff, an adult), added (typed by name; a child by first name and last initial).';
comment on column public.club_event_signup_people.list_key is 'A team list: the person''s stable key in the list (player, staff, contact name, or added), so a tick keeps its answers.';
comment on column public.club_event_signup_people.taken_off_at is 'A team list: the club took this name off ("Remove a name"). It stays on the team''s list, unticked, marked so; the team can never tick it back (club_event_team_list_set leaves it as it is).';

-- A family can't sign up for an event only teams sign up for (rulings 34, 52). The shipped family function is untouched.
create or replace function public.club_event_signup_kind_guard()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.kind = 'family' and exists (select 1 from club_events e where e.id = new.event_id and e.who_signs_up = 'team') then
    raise exception using errcode = 'ES001', message = 'club_event_signups_closed';
  end if;
  return new;
end $$;
revoke all on function public.club_event_signup_kind_guard() from public, anon, authenticated;
drop trigger if exists club_event_signup_kind_guard on public.club_event_signups;
create trigger club_event_signup_kind_guard before insert on public.club_event_signups
  for each row execute function public.club_event_signup_kind_guard();

-- ─── 3 · Who was told ───────────────────────────────────────────────────────────────────────────────────────────────

create table if not exists public.club_event_team_notices (
  event_id     uuid not null references public.club_events(id) on delete cascade,
  rep_team_id  uuid not null references public.rep_teams(id) on delete cascade,
  org_id       uuid not null references public.organizations(id) on delete cascade,
  told_at      timestamptz not null default now(),
  reminded_at  timestamptz,
  primary key (event_id, rep_team_id)
);
create index if not exists club_event_team_notices_org_idx on public.club_event_team_notices (org_id);
comment on table public.club_event_team_notices is
  'When a team''s head coaches were told an event is offered to the team (ruling 35: once per team, when the club finishes editing), and when the club last pressed Remind the coach (at most once a day). Holds no person''s details.';
alter table public.club_event_team_notices enable row level security;
revoke all on public.club_event_team_notices from anon, authenticated;
grant all on public.club_event_team_notices to service_role;

-- ─── 4 · The one locked write of a team's list ──────────────────────────────────────────────────────────────────────
--
-- p_act: 'save' (the draft, or a sent list changed by a head coach), 'send', 'not_coming'.
-- p_head: the caller is a head coach of the team (the route proves it). Checked HERE, under the lock (/review 2026-12-09): a
-- send, a "not coming", and any change to a sent or "not coming" list need it, so a draft save already in flight can't land
-- over a list a head coach has just sent.
-- p_people: [{ key, first, last, child, source, playerId?, staffUserId? }] in list order, the TICKED people only.
-- p_answers: { key: { questionId: [choiceId] } } (pick-one per-person questions only; the caller checks them).
-- A sent list stays sent through a save; its people count spots, worked here inside the event's lock.
-- Returns the sign-up id. Refusals: ES061 closed (not offered, not open, cancelled, past close, priced), ES062 nothing ticked,
-- ES063 more than the spots left (detail: spots left for this list), ES064 too many people, ES066 a head coach's to change.

-- The nine-argument version (before p_head) goes; the ten-argument one replaces it.
drop function if exists public.club_event_team_list_set(uuid, uuid, uuid, text, text, jsonb, jsonb, uuid, text);
create or replace function public.club_event_team_list_set(
  p_org uuid, p_event uuid, p_team uuid, p_team_name text, p_act text, p_people jsonb, p_answers jsonb,
  p_by uuid, p_by_name text, p_head boolean
)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_event public.club_events%rowtype;
  v_s public.club_event_signups%rowtype;
  v_n int := jsonb_array_length(coalesce(p_people, '[]'::jsonb));
  v_p jsonb; v_pos int := 0; v_person uuid; v_left int; v_mine int; v_q text; v_ref text;
  v_form uuid;
begin
  if p_act not in ('save', 'send', 'not_coming') then raise exception 'club_event_team_list_set: act'; end if;
  if v_n > 150 then raise exception using errcode = 'ES064', message = 'club_event_team_list_too_long'; end if;

  select * into v_event from club_events e where e.id = p_event and e.org_id = p_org for update;
  if not found or not v_event.signups_on or v_event.who_signs_up = 'family' or v_event.cancelled_at is not null
     or v_event.price_kind <> 'free' or now() >= club_event_signups_close_at(v_event)
     or not exists (select 1 from club_event_listings l where l.event_id = p_event and l.scope = 'rep'
                     and (l.rep_team_id is null or l.rep_team_id = p_team))
     or not exists (select 1 from rep_teams t where t.id = p_team and t.org_id = p_org) then
    raise exception using errcode = 'ES061', message = 'club_event_team_lists_closed';
  end if;

  select * into v_s from club_event_signups s where s.event_id = p_event and s.kind = 'team' and s.rep_team_id = p_team for update;
  if not found then
    loop
      v_ref := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
      exit when not exists (select 1 from club_event_signups s where s.event_id = p_event and s.ref = v_ref);
    end loop;
    insert into club_event_signups (org_id, event_id, ref, kind, rep_team_id, team_name, state)
    values (p_org, p_event, v_ref, 'team', p_team, btrim(p_team_name), 'saved')
    returning * into v_s;
  end if;

  if not coalesce(p_head, false) and (p_act <> 'save' or v_s.state in ('coming', 'not_coming')) then
    raise exception using errcode = 'ES066', message = 'club_event_team_list_head_coach';
  end if;

  if p_act = 'not_coming' then
    -- A name the club took off stays (unticked, marked), so a later list can't bring it back.
    delete from club_event_signup_people where signup_id = v_s.id and taken_off_at is null;
    update club_event_signups set state = 'not_coming', ended_at = now(), team_name = btrim(p_team_name),
           sent_at = coalesce(sent_at, now()), sent_by = p_by, sent_by_name = btrim(p_by_name), contact_name = btrim(p_by_name),
           updated_at = now()
     where id = v_s.id;
    return v_s.id;
  end if;

  if v_n = 0 and (p_act = 'send' or v_s.state = 'coming') then
    raise exception using errcode = 'ES062', message = 'club_event_team_list_empty';
  end if;

  -- Park every row out of the way (positions 1-150 → 201-350), then write the ticked people back in list order.
  update club_event_signup_people set position = position + 200 where signup_id = v_s.id and position <= 200;
  for v_p in select x from jsonb_array_elements(coalesce(p_people, '[]'::jsonb)) x loop
    v_pos := v_pos + 1;
    insert into club_event_signup_people (org_id, event_id, signup_id, first_name, last_name, is_child, coming, position,
                                          source, roster_player_id, staff_user_id, list_key, taken_off_at)
    values (p_org, p_event, v_s.id, btrim(v_p->>'first'), btrim(v_p->>'last'), coalesce((v_p->>'child')::boolean, false), true, v_pos,
            v_p->>'source', nullif(v_p->>'playerId', '')::uuid, nullif(v_p->>'staffUserId', '')::uuid, v_p->>'key', null)
    on conflict (signup_id, list_key) where list_key is not null do update
       set first_name = excluded.first_name, last_name = excluded.last_name, is_child = excluded.is_child, coming = true,
           position = excluded.position, source = excluded.source, roster_player_id = excluded.roster_player_id,
           staff_user_id = excluded.staff_user_id, updated_at = now()
     -- A name the club took off stays off, whatever the page sent (call 5; the club's Remove a name may land between the
     -- app's read and this write).
     where club_event_signup_people.taken_off_at is null;
  end loop;
  -- Unticked: gone, except a name the club took off, which stays (unticked, marked) so nobody vanishes from the team's list.
  delete from club_event_signup_people where signup_id = v_s.id and position > 200 and taken_off_at is null;
  for v_person in select id from club_event_signup_people where signup_id = v_s.id and position > 200 order by position loop
    v_pos := v_pos + 1;
    update club_event_signup_people set position = v_pos where id = v_person;
  end loop;

  -- The answers: every pick-one answer of this list is written again from p_answers (only for people coming).
  delete from club_form_answers a using club_event_signup_people p
   where a.subject_table = 'club_event_signup_people' and a.subject_id = p.id and p.signup_id = v_s.id;
  select f.id into v_form from club_forms f where f.owner_table = 'club_events' and f.owner_id = p_event;
  if v_form is not null and p_answers is not null and jsonb_typeof(p_answers) = 'object' then
    insert into club_form_answers (org_id, form_id, question_id, submission_id, subject_table, subject_id, value_choice_ids)
    select p_org, v_form, q.key::uuid, null, 'club_event_signup_people', p.id,
           array(select jsonb_array_elements_text(q.value))
      from club_event_signup_people p
      cross join lateral jsonb_each(coalesce(p_answers->p.list_key, '{}'::jsonb)) q
     where p.signup_id = v_s.id and p.coming and jsonb_typeof(q.value) = 'array' and jsonb_array_length(q.value) > 0
       and exists (select 1 from club_form_questions fq where fq.id = q.key::uuid and fq.form_id = v_form);
  end if;

  if p_act = 'send' or v_s.state = 'coming' then
    if v_event.signup_spots is not null then
      -- Everyone else coming (this list is counted by club_event_people_coming only while it is already sent), then this list.
      select count(*)::int into v_mine from club_event_signup_people where signup_id = v_s.id and coming;
      v_left := v_event.signup_spots - (club_event_people_coming(p_event) - case when v_s.state = 'coming' then v_mine else 0 end);
      if v_mine > v_left then
        raise exception using errcode = 'ES063', message = 'club_event_full', detail = greatest(v_left, 0)::text;
      end if;
    end if;
    update club_event_signups set state = 'coming', ended_at = null, team_name = btrim(p_team_name),
           sent_at = coalesce(sent_at, now()), sent_by = coalesce(p_by, sent_by),
           sent_by_name = coalesce(nullif(btrim(p_by_name), ''), sent_by_name),
           contact_name = coalesce(nullif(btrim(p_by_name), ''), contact_name), updated_at = now()
     where id = v_s.id;
  else
    update club_event_signups set state = 'saved', ended_at = null, team_name = btrim(p_team_name), updated_at = now()
     where id = v_s.id;
  end if;
  return v_s.id;
end $$;
revoke all on function public.club_event_team_list_set(uuid, uuid, uuid, text, text, jsonb, jsonb, uuid, text, boolean) from public, anon, authenticated;
grant execute on function public.club_event_team_list_set(uuid, uuid, uuid, text, text, jsonb, jsonb, uuid, text, boolean) to service_role;

commit;
