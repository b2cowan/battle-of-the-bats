-- 569_a_club_event_takes_free_signups.sql
--
-- Board Ready Stage 5, Part 3, Session 3: the free sign-up (build prompt
-- docs/projects/active/BOARD_READY_STAGE5_P3_BUILD_PROMPT.md Session 3; plan BOARD_READY_PLAN.md §5 Stage 5, Part 3 Session 1
-- rulings 5, 6 and 11, ruled A 2026-11-28; Session 3's calls 2026-11-29).
--
-- WHAT A SIGN-UP IS (ruling 5): who's coming (each person's first and last name, Adult or Child), the club's own questions
-- (For each person or Once per sign-up, Health allowed), and a contact name and email. No account, no date of birth, no
-- division, no documents. Spots count people and are checked on the press, inside the event's row lock.
--
--   club_events               NEW columns: signups_on (the "Take sign-ups on the event's page" tick), signup_spots (blank =
--                             no limit; counts people), signup_closes_on ("Sign up by"; blank = closes when the event starts, an all-day one at
--                             the end of its first day),
--                             signups_removed_count / signups_removed_at (the count the club keeps after the clean-up).
--                             Sign-ups only for an Everyone event; Club staff refused while anyone is coming; spots never
--                             below the people coming.
--   club_event_signups        NEW: one row per sign-up: its reference, the contact, the link's version, its state
--                             (coming / not_coming: the family's "Can't come anymore" / taken_off: the club's "Take off the
--                             list", a bare row with no contact so the link can say so).
--   club_event_signup_people  NEW: one row per person on a sign-up, coming or not.
--   club_forms                WIDENED: an event owns a form (owner_table 'club_events', subject_kind 'event_person').
--   club_form_answers         WIDENED: an answer may be about a person on an event sign-up (subject_table
--                             'club_event_signup_people'); a Once per sign-up answer hangs on the sign-up's submission.
--   club_form_questions       an event form takes no file question and nothing on the draft board (trigger).
--
-- THE CLEAN-UP (ruling 6, a NEW clean-up before the first sign-up, /legal MUST CHANGE): club_event_signup_sweep() removes the
-- whole sign-up (the people, the contact and every answer) 90 days after the event's last day and 30 days after a cancel that
-- was not put back; the event keeps the count. Deleting the event removes its sign-ups at once (cascade); Take off the list
-- removes the people, the contact and the answers at once (club_event_signup_end). It runs in the shipped six-hourly job
-- (app/api/platform-admin/club-form-files-sweep, pg_cron club-form-files-sweep, mig 516).
--
-- Server-only (326's shape): RLS on, no policies, service_role only; every function SECURITY DEFINER with its own
-- search_path pin (mig 554). Days are the club's (America/Toronto, lib/timezone.ts ORG_TIME_ZONE). Functions and triggers are
-- invisible to check:migrations (MANUAL_PROD_STEPS.json). ORDER on production: after 556, 562, 565 and 568. Re-runnable.

begin;
set local lock_timeout = '15s';

-- ─── 1 · The event's sign-up settings ───────────────────────────────────────────────────────────────────────────────

alter table public.club_events add column if not exists signups_on boolean not null default false;
alter table public.club_events add column if not exists signup_spots integer;
alter table public.club_events add column if not exists signup_closes_on date;
alter table public.club_events add column if not exists signups_removed_count integer;
alter table public.club_events add column if not exists signups_removed_at timestamptz;

alter table public.club_events drop constraint if exists club_events_signups_everyone;
alter table public.club_events add constraint club_events_signups_everyone check (not signups_on or shown_to = 'everyone');
alter table public.club_events drop constraint if exists club_events_signup_spots_range;
alter table public.club_events add constraint club_events_signup_spots_range check (signup_spots is null or signup_spots between 1 and 5000);
alter table public.club_events drop constraint if exists club_events_signup_closes_by_start;
alter table public.club_events add constraint club_events_signup_closes_by_start check (signup_closes_on is null or signup_closes_on <= starts_on);
alter table public.club_events drop constraint if exists club_events_signups_removed_count_range;
alter table public.club_events add constraint club_events_signups_removed_count_range check (signups_removed_count is null or signups_removed_count >= 0);

comment on column public.club_events.signups_on is
  'The event takes free sign-ups on its public page ("Take sign-ups on the event''s page", Board Ready Stage 5 Part 3 ruling 5, mig 569). Everyone events only. Off closes the sign-up and keeps who''s coming.';
comment on column public.club_events.signup_spots is
  'How many PEOPLE may sign up, or null for no limit (ruling 5). Checked on the press inside the event''s row lock; never below the people coming.';
comment on column public.club_events.signup_closes_on is
  'The last day to sign up ("Sign up by"), or null to close when the event starts (an all-day event: at the end of its first day). On or before the first day.';
comment on column public.club_events.signups_removed_count is
  'People coming when the clean-up removed the event''s sign-ups (ruling 6: "the club keeps the count"); added up if it ran more than once.';
comment on column public.club_events.signups_removed_at is
  'When the clean-up (club_event_signup_sweep) last removed the event''s sign-ups.';

-- ─── 2 · Sign-ups and the people on them ────────────────────────────────────────────────────────────────────────────

create table if not exists public.club_event_signups (
  id             uuid primary key default gen_random_uuid(),
  org_id         uuid not null references public.organizations(id) on delete cascade,
  event_id       uuid not null references public.club_events(id) on delete cascade,
  -- The sign-up's answers (Once per sign-up and For each person) hang on this submission; it goes with the sign-up.
  submission_id  uuid references public.club_form_submissions(id) on delete set null,
  ref            text not null check (ref ~ '^[A-Z0-9]{6,12}$'),
  contact_name   text check (contact_name is null or char_length(btrim(contact_name)) between 1 and 100),
  contact_email  text check (contact_email is null or char_length(contact_email) between 3 and 254),
  link_version   integer not null default 0,
  state          text not null default 'coming' check (state in ('coming', 'not_coming', 'taken_off')),
  ended_at       timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint club_event_signups_ref_uniq unique (event_id, ref),
  -- A sign-up the club took off the list keeps no contact (ruling 5: "it clears the people at once"); every other has one.
  constraint club_event_signups_contact_kept check ((state = 'taken_off') = (contact_email is null) and (contact_email is null) = (contact_name is null)),
  constraint club_event_signups_ended check ((state = 'coming') = (ended_at is null))
);
create index if not exists club_event_signups_org_idx on public.club_event_signups (org_id);
create index if not exists club_event_signups_event_idx on public.club_event_signups (event_id, created_at);
create index if not exists club_event_signups_submission_idx on public.club_event_signups (submission_id) where submission_id is not null;

create table if not exists public.club_event_signup_people (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references public.organizations(id) on delete cascade,
  event_id    uuid not null references public.club_events(id) on delete cascade,
  signup_id   uuid not null references public.club_event_signups(id) on delete cascade,
  first_name  text not null check (char_length(btrim(first_name)) between 1 and 60),
  -- For a child, the first letter is enough (/legal); the family page shows first names only.
  last_name   text not null check (char_length(btrim(last_name)) between 1 and 60),
  is_child    boolean not null,
  coming      boolean not null default true,
  position    integer not null check (position between 1 and 50),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint club_event_signup_people_position_uniq unique (signup_id, position)
);
create index if not exists club_event_signup_people_org_idx on public.club_event_signup_people (org_id);
create index if not exists club_event_signup_people_event_idx on public.club_event_signup_people (event_id) where coming;

comment on table public.club_event_signups is
  'A FREE SIGN-UP for a club event (Board Ready Stage 5 Part 3 ruling 5, mig 569): no account; the contact gets a signed link (lib/club-event-signup-link.ts, never stored) whose version is link_version. state: coming; not_coming (the family''s "Can''t come anymore": its people off, its answers removed at once); taken_off (the club''s "Take off the list": people, contact and answers removed at once, the bare row kept so the link says so). The whole sign-up is removed by club_event_signup_sweep 90 days after the event''s last day, 30 days after a cancel (ruling 6). Never passed to the club''s email lists.';
comment on column public.club_event_signups.ref is
  'The reference the family quotes to the club ("Your reference"). It opens nothing.';
comment on column public.club_event_signups.contact_email is
  'Where the Your sign-up link goes. Null once the club took the sign-up off the list. Never a member of any email list.';
comment on table public.club_event_signup_people is
  'One person on an event sign-up (ruling 5): first and last name (a child''s first letter is enough), Adult or Child. coming counts toward the event''s spots while its sign-up is coming. Its For each person answers are club_form_answers with subject_table club_event_signup_people.';

alter table public.club_event_signups enable row level security;
revoke all on public.club_event_signups from anon, authenticated;
grant all on public.club_event_signups to service_role;
alter table public.club_event_signup_people enable row level security;
revoke all on public.club_event_signup_people from anon, authenticated;
grant all on public.club_event_signup_people to service_role;

-- ─── 3 · An event owns a form; an answer may be about a person on its sign-up ───────────────────────────────────────

alter table public.club_forms drop constraint if exists club_forms_owner_table_check;
alter table public.club_forms add constraint club_forms_owner_table_check
  check (owner_table in ('league_seasons', 'organizations', 'club_events'));
alter table public.club_forms drop constraint if exists club_forms_subject_kind_check;
alter table public.club_forms add constraint club_forms_subject_kind_check
  check (subject_kind in ('child_signup', 'business', 'event_person'));
alter table public.club_forms drop constraint if exists club_forms_owner_kind;
alter table public.club_forms add constraint club_forms_owner_kind check (
  (owner_table = 'league_seasons' and subject_kind = 'child_signup')
  or (owner_table = 'organizations' and subject_kind = 'business' and owner_id = org_id)
  or (owner_table = 'club_events' and subject_kind = 'event_person'));

alter table public.club_form_answers drop constraint if exists club_form_answers_subject_table_check;
alter table public.club_form_answers add constraint club_form_answers_subject_table_check
  check (subject_table is null or subject_table in ('league_registrations', 'club_sponsor_deals', 'club_event_signup_people'));

-- An event's form goes with the event (mig 513's generic owner trigger, which deletes by TG_TABLE_NAME).
drop trigger if exists club_form_owner_gone on public.club_events;
create trigger club_form_owner_gone after delete on public.club_events
  for each row execute function public.club_form_owner_gone();

-- An event's form takes no file (nothing to store for a no-account sign-up, and the clean-up removes rows only) and has no
-- draft board.
create or replace function public.club_form_questions_event_shape()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if exists (select 1 from club_forms f where f.id = new.form_id and f.owner_table = 'club_events')
     and (new.question_type = 'file' or new.on_board) then
    raise exception using errcode = 'ES020', message = 'club_event_form_shape';
  end if;
  return new;
end $$;
revoke all on function public.club_form_questions_event_shape() from public, anon, authenticated;
drop trigger if exists club_form_questions_event_shape on public.club_form_questions;
create trigger club_form_questions_event_shape before insert or update of question_type, on_board, form_id on public.club_form_questions
  for each row execute function public.club_form_questions_event_shape();

-- The event's form, made the first time it is asked for. Returns its id.
create or replace function public.club_form_for_event(p_org uuid, p_event uuid)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare v_form uuid;
begin
  if not exists (select 1 from club_events e where e.id = p_event and e.org_id = p_org) then
    raise exception 'club_form_for_event: no such event';
  end if;
  select id into v_form from club_forms where owner_table = 'club_events' and owner_id = p_event;
  if v_form is not null then return v_form; end if;
  insert into club_forms (org_id, owner_table, owner_id, subject_kind)
  values (p_org, 'club_events', p_event, 'event_person')
  on conflict (owner_table, owner_id) do nothing
  returning id into v_form;
  if v_form is null then
    select id into v_form from club_forms where owner_table = 'club_events' and owner_id = p_event;
  end if;
  return v_form;
end $$;
revoke all on function public.club_form_for_event(uuid, uuid) from public, anon, authenticated;
grant execute on function public.club_form_for_event(uuid, uuid) to service_role;

-- ─── 4 · What goes with what ────────────────────────────────────────────────────────────────────────────────────────

-- A person's answers go with the person.
create or replace function public.club_event_signup_person_gone()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  delete from club_form_answers where subject_table = 'club_event_signup_people' and subject_id = old.id;
  return old;
end $$;
revoke all on function public.club_event_signup_person_gone() from public, anon, authenticated;
drop trigger if exists club_event_signup_person_gone on public.club_event_signup_people;
create trigger club_event_signup_person_gone after delete on public.club_event_signup_people
  for each row execute function public.club_event_signup_person_gone();

-- A sign-up's submission (and with it every answer, by cascade) goes with the sign-up.
create or replace function public.club_event_signup_gone()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if old.submission_id is not null then
    delete from club_form_submissions where id = old.submission_id;
  end if;
  return old;
end $$;
revoke all on function public.club_event_signup_gone() from public, anon, authenticated;
drop trigger if exists club_event_signup_gone on public.club_event_signups;
create trigger club_event_signup_gone after delete on public.club_event_signups
  for each row execute function public.club_event_signup_gone();

-- People coming on an event: the one count spots, Club staff and the clean-up read.
create or replace function public.club_event_people_coming(p_event uuid)
returns integer language sql stable security definer set search_path = public, pg_temp as $$
  select count(*)::int
    from club_event_signup_people p
    join club_event_signups s on s.id = p.signup_id
   where p.event_id = p_event and p.coming and s.state = 'coming'
$$;
revoke all on function public.club_event_people_coming(uuid) from public, anon, authenticated;
grant execute on function public.club_event_people_coming(uuid) to service_role;

-- The event's settings never strand the people coming: Club staff is refused while anyone is (the window's "People are signed
-- up. Close the sign-up first."), and spots never go below them ("86 people are signed up already. Spots can't go below 86.").
create or replace function public.club_events_signups_guard()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare v_coming int;
begin
  if (new.shown_to = 'staff' and old.shown_to <> 'staff')
     or (new.signup_spots is not null and new.signup_spots is distinct from old.signup_spots) then
    v_coming := club_event_people_coming(new.id);
    if new.shown_to = 'staff' and old.shown_to <> 'staff' and v_coming > 0 then
      raise exception using errcode = 'ES010', message = 'club_event_people_signed_up', detail = v_coming::text;
    end if;
    if new.signup_spots is not null and new.signup_spots < v_coming then
      raise exception using errcode = 'ES011', message = 'club_event_spots_below_coming', detail = v_coming::text;
    end if;
  end if;
  -- Club staff closes the sign-up (nobody is coming, by the check above).
  if new.shown_to = 'staff' then new.signups_on := false; end if;
  return new;
end $$;
revoke all on function public.club_events_signups_guard() from public, anon, authenticated;
drop trigger if exists club_events_signups_guard on public.club_events;
create trigger club_events_signups_guard before update of shown_to, signup_spots on public.club_events
  for each row execute function public.club_events_signups_guard();

-- ─── 5 · The moments a sign-up reads ────────────────────────────────────────────────────────────────────────────────

-- When the event starts (its first day at its start time, or the first day's start when all day), in the club's zone.
create or replace function public.club_event_starts_at(e public.club_events)
returns timestamptz language sql stable set search_path = public, pg_temp as $$
  select ((e.starts_on + coalesce(e.start_time, time '00:00'))::timestamp at time zone 'America/Toronto')
$$;

-- The family's last moment: when the event starts, or the end of an ALL-DAY event's first day (3B question 2, ruled A
-- 2026-11-29: "Sign up by {first day}" means what it says; and the close's ruling 2026-11-30: "Can't come anymore" stays that
-- day too, so someone who signs up on it can still come off). Sign-ups close no later, and "Can't come anymore" ends then.
create or replace function public.club_event_family_until(e public.club_events)
returns timestamptz language sql stable set search_path = public, pg_temp as $$
  select case when e.all_day then ((e.starts_on + 1)::timestamp at time zone 'America/Toronto')
              else club_event_starts_at(e) end
$$;

-- When sign-ups close: the end of the "Sign up by" day, or the family's last moment; never after it.
create or replace function public.club_event_signups_close_at(e public.club_events)
returns timestamptz language sql stable set search_path = public, pg_temp as $$
  select least(club_event_family_until(e),
               coalesce(((e.signup_closes_on + 1)::timestamp at time zone 'America/Toronto'), club_event_family_until(e)))
$$;
revoke all on function public.club_event_starts_at(public.club_events) from public, anon, authenticated;
revoke all on function public.club_event_family_until(public.club_events) from public, anon, authenticated;
revoke all on function public.club_event_signups_close_at(public.club_events) from public, anon, authenticated;

-- ─── 6 · Signing up ─────────────────────────────────────────────────────────────────────────────────────────────────
-- p_contact: { name, email }. p_people: [{ firstName, lastName, child }] in order (1..50).
-- p_answers: [{ questionId, person (1-based position) | null, text | choiceIds | bool | date }] (checked by the route against
-- each question's type and required; the person a For each person answer is about, null for Once per sign-up).
-- Refuses ES001 (closed: off, Club staff, cancelled, past closing) and ES002 (full; detail = spots left). Returns the sign-up.
create or replace function public.club_event_signup_place(
  p_org uuid, p_event uuid, p_ref text, p_contact jsonb, p_people jsonb, p_answers jsonb
)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_event public.club_events%rowtype;
  v_form uuid; v_sub uuid; v_signup uuid;
  v_want int := jsonb_array_length(coalesce(p_people, '[]'::jsonb));
  v_left int;
  v_p jsonb; v_a jsonb; v_q record; v_pos int := 0; v_person uuid;
  v_ids uuid[] := '{}';
  v_email text := lower(btrim(p_contact->>'email'));
begin
  select * into v_event from club_events e where e.id = p_event and e.org_id = p_org for update;
  if not found or not v_event.signups_on or v_event.shown_to <> 'everyone' or v_event.cancelled_at is not null
     or now() >= club_event_signups_close_at(v_event) then
    raise exception using errcode = 'ES001', message = 'club_event_signups_closed';
  end if;
  if v_want < 1 or v_want > 50 then
    raise exception 'club_event_signup_place: 1 to 50 people';
  end if;
  if v_event.signup_spots is not null then
    v_left := v_event.signup_spots - club_event_people_coming(p_event);
    if v_want > v_left then
      raise exception using errcode = 'ES002', message = 'club_event_full', detail = greatest(v_left, 0)::text;
    end if;
  end if;

  v_form := club_form_for_event(p_org, p_event);
  insert into club_form_submissions (org_id, form_id, ref, guardian_email)
  values (p_org, v_form, p_ref, v_email)
  returning id into v_sub;

  insert into club_event_signups (org_id, event_id, submission_id, ref, contact_name, contact_email)
  values (p_org, p_event, v_sub, p_ref, btrim(p_contact->>'name'), v_email)
  returning id into v_signup;

  for v_p in select x from jsonb_array_elements(p_people) x loop
    v_pos := v_pos + 1;
    insert into club_event_signup_people (org_id, event_id, signup_id, first_name, last_name, is_child, position)
    values (p_org, p_event, v_signup, btrim(v_p->>'firstName'), btrim(v_p->>'lastName'), (v_p->>'child')::boolean, v_pos)
    returning id into v_person;
    v_ids := v_ids || v_person;
  end loop;

  for v_a in select x from jsonb_array_elements(coalesce(p_answers, '[]'::jsonb)) x loop
    select q.id, q.asked into v_q from club_form_questions q
     where q.id = (v_a->>'questionId')::uuid and q.form_id = v_form and q.archived_at is null;
    if not found then raise exception using errcode = 'CF001', message = 'club_form_question_gone'; end if;
    v_person := case when v_q.asked = 'per_subject' then v_ids[(v_a->>'person')::int] end;
    if v_q.asked = 'per_subject' and v_person is null then
      raise exception 'club_event_signup_place: a For each person answer names no person';
    end if;
    insert into club_form_answers (org_id, form_id, question_id, submission_id, subject_table, subject_id,
                                   value_text, value_choice_ids, value_bool, value_date)
    select p_org, v_form, v_q.id, v_sub,
           case when v_person is null then null else 'club_event_signup_people' end, v_person,
           v.value_text, v.value_choice_ids, v.value_bool, v.value_date
      from club_form_answer_value(v_a) v;
  end loop;

  return v_signup;
end $$;
revoke all on function public.club_event_signup_place(uuid, uuid, text, jsonb, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.club_event_signup_place(uuid, uuid, text, jsonb, jsonb, jsonb) to service_role;

-- ─── 7 · Change your answers ────────────────────────────────────────────────────────────────────────────────────────
-- From the family's link while the sign-up is open (p_version = the link's). p_coming: the positions still coming (a person
-- can come off while another stays; the last never does here: the whole sign-up ends only with "Can't come anymore").
-- p_answers: the WHOLE set of LIVE questions' answers for those still coming, as in club_event_signup_place (a live question
-- left out is cleared; an archived question's answers stay as given). A person who comes off loses all their answers.
-- Refuses ES001 (the sign-up has closed: unticked, cancelled or past closing), ES003 (the link no longer opens this
-- sign-up) and ES005 (nobody would be left coming). Locks the event first, then the sign-up, as every step here does.
create or replace function public.club_event_signup_change(
  p_org uuid, p_signup uuid, p_version integer, p_coming integer[], p_answers jsonb
)
returns text language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_s public.club_event_signups%rowtype;
  v_event public.club_events%rowtype;
  v_form uuid; v_a jsonb; v_q record; v_person uuid;
begin
  select * into v_s from club_event_signups s where s.id = p_signup and s.org_id = p_org;
  if not found or v_s.link_version <> p_version or v_s.state <> 'coming' then
    raise exception using errcode = 'ES003', message = 'club_event_signup_gone';
  end if;
  select * into v_event from club_events e where e.id = v_s.event_id for update;
  if not v_event.signups_on or v_event.cancelled_at is not null or now() >= club_event_signups_close_at(v_event) then
    raise exception using errcode = 'ES001', message = 'club_event_signups_closed';
  end if;
  -- Read again under the lock: a "Can't come anymore", a "Take off the list" or the event's removal may have landed since.
  select * into v_s from club_event_signups s where s.id = p_signup and s.org_id = p_org for update;
  if not found or v_s.link_version <> p_version or v_s.state <> 'coming' then
    raise exception using errcode = 'ES003', message = 'club_event_signup_gone';
  end if;

  -- Nobody comes back on here (that is a new sign-up, which counts against spots).
  update club_event_signup_people set coming = false, updated_at = now()
   where signup_id = p_signup and coming and not (position = any (coalesce(p_coming, '{}'::integer[])));
  if not exists (select 1 from club_event_signup_people p where p.signup_id = p_signup and p.coming) then
    raise exception using errcode = 'ES005', message = 'club_event_signup_keeps_one';
  end if;
  delete from club_form_answers a using club_event_signup_people p
   where a.subject_table = 'club_event_signup_people' and a.subject_id = p.id and p.signup_id = p_signup and not p.coming;

  v_form := club_form_for_event(p_org, v_s.event_id);
  -- The whole set of live questions: one not sent again is cleared. An archived question's answers stay as given.
  delete from club_form_answers a using club_form_questions q
   where a.submission_id = v_s.submission_id and q.id = a.question_id and q.archived_at is null;
  for v_a in select x from jsonb_array_elements(coalesce(p_answers, '[]'::jsonb)) x loop
    select q.id, q.asked into v_q from club_form_questions q
     where q.id = (v_a->>'questionId')::uuid and q.form_id = v_form and q.archived_at is null;
    if not found then raise exception using errcode = 'CF001', message = 'club_form_question_gone'; end if;
    v_person := null;
    if v_q.asked = 'per_subject' then
      select p.id into v_person from club_event_signup_people p
       where p.signup_id = p_signup and p.position = (v_a->>'person')::int and p.coming;
      if v_person is null then raise exception 'club_event_signup_change: an answer names a person not coming'; end if;
    end if;
    insert into club_form_answers (org_id, form_id, question_id, submission_id, subject_table, subject_id,
                                   value_text, value_choice_ids, value_bool, value_date)
    select p_org, v_form, v_q.id, v_s.submission_id,
           case when v_person is null then null else 'club_event_signup_people' end, v_person,
           v.value_text, v.value_choice_ids, v.value_bool, v.value_date
      from club_form_answer_value(v_a) v;
  end loop;
  update club_event_signups set updated_at = now() where id = p_signup;
  return 'coming';
end $$;

-- ─── 8 · A sign-up ends ─────────────────────────────────────────────────────────────────────────────────────────────
-- 'family' ("Can't come anymore", from the link until the event starts, or the end of an all-day event's first day;
-- p_version = the link's): everyone off, the answers
-- removed at once, the names and contact kept for the club's list until the clean-up.
-- 'club' ("Take off the list", p_version null): the people, the contact and the answers removed at once; the bare row stays
-- so the family's link reads "{club} took this sign-up off the list."
-- Refuses ES003 (gone, or the link's version is old) and ES004 (the event has started, for the family).
create or replace function public.club_event_signup_end(p_org uuid, p_signup uuid, p_version integer, p_by text)
returns text language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_s public.club_event_signups%rowtype;
  v_event public.club_events%rowtype;
begin
  if p_by not in ('family', 'club') then raise exception 'club_event_signup_end: by family or club'; end if;
  -- The event's lock first, then the sign-up's: the order Change your answers, the clean-up and an event's delete take, so
  -- two landing together wait for each other instead of deadlocking.
  select * into v_event from club_events e
   where e.id = (select s.event_id from club_event_signups s where s.id = p_signup and s.org_id = p_org) for update;
  select * into v_s from club_event_signups s where s.id = p_signup and s.org_id = p_org for update;
  if not found or (p_by = 'family' and (v_s.link_version <> p_version or v_s.state <> 'coming'))
     or (p_by = 'club' and v_s.state = 'taken_off') then
    raise exception using errcode = 'ES003', message = 'club_event_signup_gone';
  end if;
  if p_by = 'family' then
    if now() >= club_event_family_until(v_event) then
      raise exception using errcode = 'ES004', message = 'club_event_started';
    end if;
    update club_event_signup_people set coming = false, updated_at = now() where signup_id = p_signup and coming;
    if v_s.submission_id is not null then
      delete from club_form_submissions where id = v_s.submission_id;
    end if;
    update club_event_signups set state = 'not_coming', ended_at = now(), updated_at = now() where id = p_signup;
    return 'not_coming';
  end if;
  delete from club_event_signup_people where signup_id = p_signup;
  if v_s.submission_id is not null then
    delete from club_form_submissions where id = v_s.submission_id;
  end if;
  update club_event_signups
     set state = 'taken_off', contact_name = null, contact_email = null, ended_at = coalesce(ended_at, now()), updated_at = now()
   where id = p_signup;
  return 'taken_off';
end $$;
revoke all on function public.club_event_signup_end(uuid, uuid, integer, text) from public, anon, authenticated;
grant execute on function public.club_event_signup_end(uuid, uuid, integer, text) to service_role;
revoke all on function public.club_event_signup_change(uuid, uuid, integer, integer[], jsonb) from public, anon, authenticated;
grant execute on function public.club_event_signup_change(uuid, uuid, integer, integer[], jsonb) to service_role;

-- ─── 9 · The clean-up (ruling 6) ────────────────────────────────────────────────────────────────────────────────────
-- Every event whose sign-ups are due: 90 days after its last day (the day the club reads: "removed on Fri, Sep 24, 90 days
-- after the event"), or 30 days after a cancel not put back. "After" is the club's day: a sign-up is removed once that day
-- has begun in Toronto, never before. The count of people coming is kept on the event. Returns how many sign-ups it removed.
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
    delete from club_event_signups where event_id = r.id;
    get diagnostics v_n = row_count;
    v_removed := v_removed + v_n;
  end loop;
  return v_removed;
end $$;
revoke all on function public.club_event_signup_sweep() from public, anon, authenticated;
grant execute on function public.club_event_signup_sweep() to service_role;

commit;

-- PostgREST learns the new tables and functions at once.
notify pgrst, 'reload schema';
