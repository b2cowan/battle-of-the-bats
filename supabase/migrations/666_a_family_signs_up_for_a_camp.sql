-- 666_a_family_signs_up_for_a_camp.sql
--
-- Board Ready Stage 7 (camps and clinics), Session 3: the family's sign-up (build prompt
-- docs/projects/active/BOARD_READY_STAGE7_CAMPS_BUILD_PROMPT.md Session 3; plan BOARD_READY_PLAN.md §5 Stage 7; drawing
-- BOARD_READY_STAGE7_CAMPS_S1_DRAWINGS.html tabs 4 and 5, asks C1, C3, C5 to C9, C11, C13, C16 and C22, ruled A 2026-12-17;
-- the Session 3 calls of 2026-12-19: a camp photo answer is cleared with the sign-up (/legal O4), and a child waiting for
-- review holds a spot, as house league).
--
-- THE SHAPE (C1): the event is the shell; a camp's sign-ups are their own, modelled on house league's rules, not calling its
-- code. A camp NEVER takes a club_event_signups row (a trigger refuses it here, for families and team lists alike).
--
--   club_events                NEW columns: camp_auto_accept ("Accept sign-ups while there are spots", off), camp_offer_days
--                              ("Offer a freed spot for 3 days", 1 to 14). A camp's sign-up uses the event's own signups_on
--                              ("Take sign-ups on the camp's page") and signup_closes_on ("Sign up by"); signup_spots stays
--                              null (spots are per session). A camp is a family sign-up only (who_signs_up 'family').
--   club_event_sessions        NEW column: cancelled_at ("Cancel this session"; "Put it back" clears it).
--   club_camp_signups          NEW: one sign-up (one payment later, ruling 11): reference, the guardian's name, email and phone
--                              (C6), the guardian line's words and version (C7), the link's version, and its form submission.
--   club_camp_children         NEW: a child on a sign-up: name and YEAR of birth (C5; a refused child is never written).
--   club_camp_child_sessions   NEW: the state of one child in one session (C1): review · accepted · waitlist · offered ·
--                              declined · withdrawn · lapsed; the waitlist place; the offer's last moment; the price as it
--                              stood on the sign-up day (early bird, frozen for Session 4's money: /accounting MUST 3).
--   club_form_*                WIDENED: answers, files, ticks and clears may be about a camp child; a camp's form takes file
--                              questions (a banquet's still does not).
--   photo_answers              WIDENED: a fifth subject, the camp child; deleted with the child (O4: cleared with the sign-up).
--
-- THE RULES (house league's, mig 362, re-stated for sessions):
--   * Every step takes the EVENT's row lock first, so two presses for the last spot of a session wait for each other.
--   * A child HOLDS a spot while review, accepted or offered. Spots left = spots − held.
--   * Nobody jumps the line: while a session has anyone on its waitlist, a new child joins the back of it.
--   * A free spot is offered to the first in line: by itself with the switch on; by the club's press with it off. A lapse
--     (C22), a family's Give up and the club's Take the offer back always offer the next child (the club already chose to).
--   * An offer lasts to the end of its last day in Toronto (camp_offer_days after today, the paid hold's 581 rule), never past
--     the session's first day.
--   * A session with anyone on it is never removed (club_event_sessions_set refuses has_signups) and its spots never go below
--     the children holding one (spots_below).
--
-- THE CLEAN-UP (C13, club_camp_sweep, in the shipped six-hourly job beside club_event_signup_sweep):
--   the whole sign-up (child, year, phone, answers, files) 90 days after the camp's last day, or 30 days after a cancel not put
--   back; a club's decline 30 days after the decline; a waitlisted child never placed 30 days after the last day. A family's
--   withdrawal from the camp clears that child's answers, files, ticks and photo answer AT ONCE (club_camp_withdraw).
--
-- Server-only (326's shape): RLS on, no policies, service_role only; every function SECURITY DEFINER with its own search_path
-- (mig 554); no bare DELETE/UPDATE without a WHERE inside a function (safeupdate). Functions and triggers are invisible to
-- check:migrations (MANUAL_PROD_STEPS.json). ORDER on production: after 660 and 663. Re-runnable.

begin;
set local lock_timeout = '15s';

-- ─── 1 · The camp's sign-up settings and a session's cancel ─────────────────────────────────────────────────────────

alter table public.club_events add column if not exists camp_auto_accept boolean not null default false;
alter table public.club_events add column if not exists camp_offer_days smallint not null default 3;
alter table public.club_events drop constraint if exists club_events_camp_offer_days_range;
alter table public.club_events add constraint club_events_camp_offer_days_range check (camp_offer_days between 1 and 14);
alter table public.club_events drop constraint if exists club_events_camp_family_only;
alter table public.club_events add constraint club_events_camp_family_only
  check (kind not in ('camp', 'clinic') or (who_signs_up = 'family' and signup_spots is null));

comment on column public.club_events.camp_auto_accept is
  'A camp or clinic: "Accept sign-ups while there are spots" (Board Ready Stage 7 C8, mig 666). Off (the default): the club approves each child on Sign-ups, and presses Offer the spot when one frees. On: a child is accepted while their session has a spot left, and a freed spot is offered by itself.';
comment on column public.club_events.camp_offer_days is
  'A camp or clinic: "Offer a freed spot for N days" (C9, 1 to 14, default 3). An offer lasts to the end of its last day in the club''s zone, never past the session''s first day.';

alter table public.club_event_sessions add column if not exists cancelled_at timestamptz;
comment on column public.club_event_sessions.cancelled_at is
  'When the club cancelled this session ("Cancel this session", C3, mig 666); null when it runs. A cancelled session takes no sign-up and offers no spot; its children keep their states, so "Put it back" restores it as it was. Its families are told (no child named).';

-- ─── 2 · A camp sign-up, its children, and a child's state in each session ──────────────────────────────────────────

create table if not exists public.club_camp_signups (
  id                uuid primary key default gen_random_uuid(),
  org_id            uuid not null references public.organizations(id) on delete cascade,
  event_id          uuid not null references public.club_events(id) on delete cascade,
  -- Every answer (per child and once per sign-up) hangs on this submission; it goes with the sign-up.
  submission_id     uuid references public.club_form_submissions(id) on delete set null,
  ref               text not null check (ref ~ '^[A-Z0-9-]{6,14}$'),
  contact_name      text not null check (char_length(btrim(contact_name)) between 1 and 100),
  contact_email     text not null check (char_length(contact_email) between 3 and 254),
  guardian_phone    text check (guardian_phone is null or char_length(btrim(guardian_phone)) between 7 and 30),
  -- The fixed guardian line, as the family ticked it (C7; /legal: words, version, who and when; no IP). Null on a sign-up the
  -- club added by hand.
  guardian_words    text check (guardian_words is null or char_length(guardian_words) between 1 and 400),
  guardian_version  text check (guardian_version is null or char_length(guardian_version) between 1 and 40),
  guardian_at       timestamptz,
  added_by_club     boolean not null default false,
  added_by_user_id  uuid references auth.users(id) on delete set null,
  link_version      integer not null default 0,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  constraint club_camp_signups_ref_uniq unique (event_id, ref),
  constraint club_camp_signups_guardian_line check (
    (guardian_words is null) = (guardian_version is null) and (guardian_words is null) = (guardian_at is null)
    and (added_by_club or guardian_words is not null)),
  constraint club_camp_signups_phone_online check (added_by_club or guardian_phone is not null)
);
create index if not exists club_camp_signups_org_idx on public.club_camp_signups (org_id);
create index if not exists club_camp_signups_event_idx on public.club_camp_signups (event_id, created_at);
create index if not exists club_camp_signups_submission_idx on public.club_camp_signups (submission_id) where submission_id is not null;
create index if not exists club_camp_signups_added_by_idx on public.club_camp_signups (added_by_user_id) where added_by_user_id is not null;

create table if not exists public.club_camp_children (
  id                  uuid primary key default gen_random_uuid(),
  org_id              uuid not null references public.organizations(id) on delete cascade,
  event_id            uuid not null references public.club_events(id) on delete cascade,
  signup_id           uuid not null references public.club_camp_signups(id) on delete cascade,
  first_name          text not null check (char_length(btrim(first_name)) between 1 and 60),
  last_name           text not null check (char_length(btrim(last_name)) between 1 and 60),
  -- A YEAR, never a date (C5). Checked against the camp's born years unless the club added the child by hand.
  birth_year          smallint not null check (birth_year between 1900 and 2100),
  position            integer not null check (position between 1 and 20),
  added_by_club       boolean not null default false,
  -- A family's withdrawal from the camp cleared this child's answers and files (C13).
  answers_cleared_at  timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  constraint club_camp_children_position_uniq unique (signup_id, position)
);
create index if not exists club_camp_children_org_idx on public.club_camp_children (org_id);
create index if not exists club_camp_children_event_idx on public.club_camp_children (event_id);

create table if not exists public.club_camp_child_sessions (
  id                 uuid primary key default gen_random_uuid(),
  org_id             uuid not null references public.organizations(id) on delete cascade,
  event_id           uuid not null references public.club_events(id) on delete cascade,
  -- NO ACTION: a session with anyone on it is never removed (club_event_sessions_set refuses first; this is the backstop). The
  -- event's own delete still cascades both, checked at the statement's end.
  session_id         uuid not null references public.club_event_sessions(id),
  signup_id          uuid not null references public.club_camp_signups(id) on delete cascade,
  child_id           uuid not null references public.club_camp_children(id) on delete cascade,
  state              text not null check (state in ('review', 'accepted', 'waitlist', 'offered', 'declined', 'withdrawn', 'lapsed')),
  waitlist_position  integer check (waitlist_position is null or waitlist_position >= 1),
  waitlist_since     timestamptz,
  offered_at         timestamptz,
  offer_until        timestamptz,
  offer_emailed_at   timestamptz,
  lapse_emailed_at   timestamptz,
  -- The price as it stood on the sign-up day (C10: early bird is the price on the day the family signed up); null = free.
  price_cents        integer check (price_cents is null or price_cents between 0 and 1000000),
  early_bird         boolean not null default false,
  signed_up_on       date not null,
  decided_at         timestamptz,
  decided_by         uuid references auth.users(id) on delete set null,
  ended_at           timestamptz,
  ended_by           text check (ended_by is null or ended_by in ('family', 'club', 'lapse')),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  constraint club_camp_child_sessions_once unique (child_id, session_id),
  constraint club_camp_child_sessions_waitlist check ((state = 'waitlist') = (waitlist_position is not null)),
  constraint club_camp_child_sessions_ended check ((state in ('declined', 'withdrawn', 'lapsed')) = (ended_at is not null))
);
-- An offer's last moment stays on a row the job lapsed, so the lapse email says the day the offer email said (an alter, so
-- a database that already has the table gets the rule too).
alter table public.club_camp_child_sessions drop constraint if exists club_camp_child_sessions_offer;
alter table public.club_camp_child_sessions add constraint club_camp_child_sessions_offer check (
  case when state = 'offered' then offer_until is not null
       else offer_until is null or (state = 'lapsed' and coalesce(ended_by, '') = 'lapse') end);
create index if not exists club_camp_child_sessions_org_idx on public.club_camp_child_sessions (org_id);
create index if not exists club_camp_child_sessions_event_idx on public.club_camp_child_sessions (event_id, state);
create index if not exists club_camp_child_sessions_session_idx on public.club_camp_child_sessions (session_id, state, waitlist_position);
create index if not exists club_camp_child_sessions_signup_idx on public.club_camp_child_sessions (signup_id);
create index if not exists club_camp_child_sessions_decided_by_idx on public.club_camp_child_sessions (decided_by) where decided_by is not null;
create index if not exists club_camp_child_sessions_offer_idx on public.club_camp_child_sessions (offer_until) where state = 'offered';

comment on table public.club_camp_signups is
  'A FAMILY''S CAMP SIGN-UP (Board Ready Stage 7 C1, mig 666): one per family press (or the club''s "+ Add a sign-up"), later one payment. No account: the guardian gets a signed link (lib/club-camp-link.ts, never stored) whose version is link_version. Holds the guardian''s phone (C6, required online) and the guardian line as ticked (C7). Removed whole by club_camp_sweep 90 days after the camp''s last day (30 after a cancel); the children''s answers and files go with it. Never passed to the club''s email lists.';
comment on column public.club_camp_signups.guardian_phone is
  'The guardian''s phone (C6): required on a family''s sign-up, for the camp''s staff to reach them during the camp. Seen by club staff who open Events (and, from Session 5, the child''s instructor behind one tap). Cleared with the sign-up.';
comment on column public.club_camp_signups.guardian_words is
  'The fixed guardian line exactly as shown and ticked ("I am the parent or legal guardian of each child on this sign-up, or have their authority."), with guardian_version and guardian_at. Never "signed waiver". Null when the club added the sign-up by hand.';
comment on table public.club_camp_children is
  'A child on a camp sign-up (C5): first and last name and a YEAR of birth (never a full date; the instructor sees "10 this year"). Never on a receipt or in an email. Its per-child answers are club_form_answers with subject_table club_camp_children; its photo answer is photo_answers.camp_child_id. Deleted with its sign-up, or by club_camp_sweep once it is in no session.';
comment on table public.club_camp_child_sessions is
  'One child''s state in one session of a camp (C1). review / accepted / offered HOLD a spot; waitlist holds waitlist_position (1 = first in line); offered holds offer_until (the end of its last day); declined / withdrawn / lapsed are ended (ended_by family, club or lapse). price_cents and early_bird are frozen on the sign-up day for Session 4''s money. Written only through the club_camp_* functions, each under the event''s row lock.';

alter table public.club_camp_signups enable row level security;
revoke all on public.club_camp_signups from anon, authenticated;
grant select, insert, update, delete on public.club_camp_signups to service_role;
alter table public.club_camp_children enable row level security;
revoke all on public.club_camp_children from anon, authenticated;
grant select, insert, update, delete on public.club_camp_children to service_role;
alter table public.club_camp_child_sessions enable row level security;
revoke all on public.club_camp_child_sessions from anon, authenticated;
grant select, insert, update, delete on public.club_camp_child_sessions to service_role;

-- ─── 3 · The camp's form: answers, files, ticks and clears may be about a camp child ────────────────────────────────

alter table public.club_form_answers drop constraint if exists club_form_answers_subject_table_check;
alter table public.club_form_answers add constraint club_form_answers_subject_table_check
  check (subject_table is null or subject_table in ('league_registrations', 'club_sponsor_deals', 'club_event_signup_people', 'club_camp_children'));
alter table public.club_form_files drop constraint if exists club_form_files_subject_table_check;
alter table public.club_form_files add constraint club_form_files_subject_table_check
  check (subject_table is null or subject_table in ('league_registrations', 'club_sponsor_deals', 'club_camp_children'));
alter table public.club_form_ticks drop constraint if exists club_form_ticks_subject_table_check;
alter table public.club_form_ticks add constraint club_form_ticks_subject_table_check
  check (subject_table in ('league_registrations', 'club_sponsor_deals', 'club_camp_children'));
alter table public.club_form_answer_clears drop constraint if exists club_form_answer_clears_subject_table_check;
alter table public.club_form_answer_clears add constraint club_form_answer_clears_subject_table_check
  check (subject_table is null or subject_table in ('league_registrations', 'club_sponsor_deals', 'club_camp_children'));

-- A banquet's form still takes no file question; a camp's does (C7: "file questions and the club's documents as house league's
-- form has them"). Nothing on the draft board for either.
create or replace function public.club_form_questions_event_shape()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare v_kind text;
begin
  select e.kind into v_kind
    from club_forms f join club_events e on e.id = f.owner_id
   where f.id = new.form_id and f.owner_table = 'club_events';
  if found and (new.on_board or (new.question_type = 'file' and v_kind not in ('camp', 'clinic'))) then
    raise exception using errcode = 'ES020', message = 'club_event_form_shape';
  end if;
  return new;
end $$;
revoke all on function public.club_form_questions_event_shape() from public, anon, authenticated;

-- ─── 4 · The photo answer's fifth subject: a camp child (O4: deleted with the child, so with the sign-up) ───────────

alter table public.photo_answers
  add column if not exists camp_child_id uuid references public.club_camp_children(id) on delete cascade;
create index if not exists photo_answers_camp_child_idx on public.photo_answers (camp_child_id, seq desc) where camp_child_id is not null;
alter table public.photo_answers drop constraint if exists photo_answers_one_subject;
alter table public.photo_answers add constraint photo_answers_one_subject check (
  num_nonnulls(league_registration_id, tryout_registration_id, roster_player_id, child_id, camp_child_id) = 1);
comment on column public.photo_answers.camp_child_id is
  'A camp child''s photo answer ("Photos that include {child}, at {camp}", mig 666, C7): optional, blank = No, counts only while the child is accepted in a session. Deleted with the camp child, so with the sign-up (Session 3 call O4, 2026-12-19: cleared with the sign-up; a photo that counted it fails closed).';

-- 576's body, plus the camp child.
create or replace function public.photo_answers_subject_in_club() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_org uuid; v_tryout uuid;
begin
  if new.roster_player_id is not null then
    if new.recorded_by_kind <> 'club' then
      raise exception 'photo_answers: a roster place gets an answer only when the club records one' using errcode = 'check_violation';
    end if;
    select tr.id into v_tryout from rep_roster_players rp
      join rep_tryout_registrations tr on tr.id = rp.tryout_registration_id
                                       and tr.team_id = rp.team_id and tr.program_year_id = rp.program_year_id
     where rp.id = new.roster_player_id;
    if v_tryout is not null then
      new.tryout_registration_id := v_tryout;
      new.roster_player_id := null;
    end if;
  end if;
  if new.league_registration_id is not null then
    select s.org_id into v_org from league_registrations r join league_seasons s on s.id = r.season_id
      where r.id = new.league_registration_id;
  elsif new.tryout_registration_id is not null then
    select org_id into v_org from rep_tryout_registrations where id = new.tryout_registration_id;
  elsif new.roster_player_id is not null then
    select org_id into v_org from rep_roster_players where id = new.roster_player_id;
  elsif new.camp_child_id is not null then
    select org_id into v_org from club_camp_children where id = new.camp_child_id;
  else
    select org_id into v_org from org_children where id = new.child_id;
  end if;
  if v_org is distinct from new.org_id then
    raise exception 'photo_answers: the subject is not this club''s' using errcode = 'check_violation';
  end if;
  return new;
end $$;
revoke all on function public.photo_answers_subject_in_club() from public, anon, authenticated;

-- ─── 5 · What goes with what ────────────────────────────────────────────────────────────────────────────────────────

-- A camp child's answers, clears, ticks and files go with the child (files onto the removal list via mig 518's trigger).
create or replace function public.club_camp_child_gone()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  delete from club_form_answers where subject_table = 'club_camp_children' and subject_id = old.id;
  delete from club_form_answer_clears where subject_table = 'club_camp_children' and subject_id = old.id;
  delete from club_form_ticks where subject_table = 'club_camp_children' and subject_id = old.id;
  delete from club_form_files where subject_table = 'club_camp_children' and subject_id = old.id;
  return old;
end $$;
revoke all on function public.club_camp_child_gone() from public, anon, authenticated;
drop trigger if exists club_camp_child_gone on public.club_camp_children;
create trigger club_camp_child_gone after delete on public.club_camp_children
  for each row execute function public.club_camp_child_gone();

-- A sign-up's once-per-sign-up files and its submission (with every answer, by cascade) go with the sign-up.
create or replace function public.club_camp_signup_gone()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if old.submission_id is not null then
    delete from club_form_files where submission_id = old.submission_id;
    delete from club_form_submissions where id = old.submission_id;
  end if;
  return old;
end $$;
revoke all on function public.club_camp_signup_gone() from public, anon, authenticated;
drop trigger if exists club_camp_signup_gone on public.club_camp_signups;
create trigger club_camp_signup_gone after delete on public.club_camp_signups
  for each row execute function public.club_camp_signup_gone();

-- A camp never takes an event sign-up row: not a family's (club_event_signup_place) and not a team list's (C1).
create or replace function public.club_event_signups_not_a_camp()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if exists (select 1 from club_events e where e.id = new.event_id and e.kind in ('camp', 'clinic')) then
    raise exception using errcode = 'ES001', message = 'club_event_signups_closed: a camp takes camp sign-ups';
  end if;
  return new;
end $$;
revoke all on function public.club_event_signups_not_a_camp() from public, anon, authenticated;
drop trigger if exists club_event_signups_not_a_camp on public.club_event_signups;
create trigger club_event_signups_not_a_camp before insert on public.club_event_signups
  for each row execute function public.club_event_signups_not_a_camp();

-- The kind lock (660's ES081) counts camp sign-ups too: a camp with anyone signed up stays a camp.
create or replace function public.club_events_kind_guard()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if (old.kind in ('camp', 'clinic')) is distinct from (new.kind in ('camp', 'clinic'))
     and (exists (select 1 from club_event_signups where event_id = new.id)
          or exists (select 1 from club_event_payments where event_id = new.id)
          or exists (select 1 from club_camp_signups where event_id = new.id)) then
    raise exception using errcode = 'ES081', message = 'kind_has_signups: an event with sign-ups or money stays a camp, or stays not one';
  end if;
  -- A camp's form may hold a file question; a banquet's never does (ES020's rule), so a camp with one stays a camp.
  if old.kind in ('camp', 'clinic') and new.kind not in ('camp', 'clinic')
     and exists (select 1 from club_form_questions q join club_forms f on f.id = q.form_id
                  where f.owner_table = 'club_events' and f.owner_id = new.id and q.question_type = 'file' and q.archived_at is null) then
    raise exception using errcode = 'ES081', message = 'kind_has_file_question: a camp whose form asks for a file stays a camp';
  end if;
  return new;
end $$;
revoke all on function public.club_events_kind_guard() from public, anon, authenticated;

-- Club staff is refused while a camp has anyone on it (569's ES010 rule, for camp sign-ups).
create or replace function public.club_events_camp_staff_guard()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare v_on int;
begin
  if new.kind in ('camp', 'clinic') and new.shown_to = 'staff' and old.shown_to <> 'staff' then
    select count(*)::int into v_on from club_camp_child_sessions
     where event_id = new.id and state in ('review', 'accepted', 'offered', 'waitlist');
    if v_on > 0 then
      raise exception using errcode = 'ES010', message = 'club_event_people_signed_up', detail = v_on::text;
    end if;
  end if;
  return new;
end $$;
revoke all on function public.club_events_camp_staff_guard() from public, anon, authenticated;
drop trigger if exists club_events_camp_staff_guard on public.club_events;
create trigger club_events_camp_staff_guard before update of shown_to on public.club_events
  for each row execute function public.club_events_camp_staff_guard();

-- ─── 6 · Counting and the moments ───────────────────────────────────────────────────────────────────────────────────

-- Children holding a spot in a session (review, accepted, offered): the one count spots, the public page and the window read.
create or replace function public.club_camp_session_held(p_session uuid)
returns integer language sql stable security definer set search_path = public, pg_temp as $$
  select count(*)::int from club_camp_child_sessions where session_id = p_session and state in ('review', 'accepted', 'offered')
$$;
revoke all on function public.club_camp_session_held(uuid) from public, anon, authenticated;
grant execute on function public.club_camp_session_held(uuid) to service_role;

-- When a session starts: its first day at its start time, in the club's zone.
create or replace function public.club_camp_session_starts_at(s public.club_event_sessions)
returns timestamptz language sql stable set search_path = public, pg_temp as $$
  select ((s.days[1] + s.start_time)::timestamp at time zone 'America/Toronto')
$$;
revoke all on function public.club_camp_session_starts_at(public.club_event_sessions) from public, anon, authenticated;

-- An offer made now lasts to the end of its last day (today + the camp's days), never past the session's start.
create or replace function public.club_camp_offer_until(p_event public.club_events, s public.club_event_sessions)
returns timestamptz language sql stable set search_path = public, pg_temp as $$
  select least((((now() at time zone 'America/Toronto')::date + p_event.camp_offer_days + 1)::timestamp at time zone 'America/Toronto'),
               club_camp_session_starts_at(s))
$$;
revoke all on function public.club_camp_offer_until(public.club_events, public.club_event_sessions) from public, anon, authenticated;

-- Close the waitlist's gap behind a place that left it.
create or replace function public.club_camp_waitlist_close_gap(p_session uuid, p_from integer)
returns void language sql security definer set search_path = public, pg_temp as $$
  update club_camp_child_sessions set waitlist_position = waitlist_position - 1, updated_at = now()
   where session_id = p_session and state = 'waitlist' and waitlist_position > p_from
$$;
revoke all on function public.club_camp_waitlist_close_gap(uuid, integer) from public, anon, authenticated;

-- The back of a session's line.
create or replace function public.club_camp_waitlist_next(p_session uuid)
returns integer language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(max(waitlist_position), 0) + 1 from club_camp_child_sessions where session_id = p_session and state = 'waitlist'
$$;
revoke all on function public.club_camp_waitlist_next(uuid) from public, anon, authenticated;

-- ─── 7 · Offering a spot (the caller holds the event's lock) ────────────────────────────────────────────────────────
-- Offers the session's free spots to the first in line, in order: all of them (p_one false: the switch, a lapse, a session
-- that grew), or exactly one (p_one true: the club's "Offer the spot", which goes to the first in line only). A cancelled or
-- started session offers nothing. Returns the offered rows' ids (the server emails each family once: offer_emailed_at).
create or replace function public.club_camp_offer_locked(p_session uuid, p_one boolean)
returns uuid[] language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_s public.club_event_sessions%rowtype;
  v_e public.club_events%rowtype;
  v_free int; v_row record; v_ids uuid[] := '{}';
begin
  select * into v_s from club_event_sessions where id = p_session;
  if not found or v_s.cancelled_at is not null or now() >= club_camp_session_starts_at(v_s) then return v_ids; end if;
  select * into v_e from club_events where id = v_s.event_id;
  if v_e.cancelled_at is not null then return v_ids; end if;
  v_free := v_s.spots - club_camp_session_held(p_session);
  while v_free > 0 loop
    select id, waitlist_position into v_row from club_camp_child_sessions
     where session_id = p_session and state = 'waitlist'
     order by waitlist_position limit 1 for update;
    exit when not found;
    update club_camp_child_sessions
       set state = 'offered', waitlist_position = null, offered_at = now(), offer_until = club_camp_offer_until(v_e, v_s),
           offer_emailed_at = null, updated_at = now()
     where id = v_row.id;
    perform club_camp_waitlist_close_gap(p_session, v_row.waitlist_position);
    v_ids := v_ids || v_row.id;
    v_free := v_free - 1;
    exit when p_one;
  end loop;
  return v_ids;
end $$;
revoke all on function public.club_camp_offer_locked(uuid, boolean) from public, anon, authenticated;

-- After a spot frees: with the switch on (or p_always: a lapse, a Give up, a Take the offer back) the next child is offered.
create or replace function public.club_camp_spot_freed(p_session uuid, p_always boolean)
returns uuid[] language plpgsql security definer set search_path = public, pg_temp as $$
declare v_auto boolean;
begin
  select e.camp_auto_accept into v_auto from club_events e join club_event_sessions s on s.event_id = e.id where s.id = p_session;
  if coalesce(v_auto, false) or p_always then
    return club_camp_offer_locked(p_session, false);
  end if;
  return '{}'::uuid[];
end $$;
revoke all on function public.club_camp_spot_freed(uuid, boolean) from public, anon, authenticated;

-- An offer on a session put back (or a camp put back) gets a fresh window when that is later than the one it had: nobody
-- could keep it while the session was cancelled. Its email is owed again. Returns the moved rows' ids.
create or replace function public.club_camp_offers_renew(p_session uuid)
returns uuid[] language plpgsql security definer set search_path = public, pg_temp as $$
declare v_ids uuid[];
begin
  with moved as (
    update club_camp_child_sessions c
       set offer_until = club_camp_offer_until(e, s), offer_emailed_at = null, updated_at = now()
      from club_event_sessions s join club_events e on e.id = s.event_id
     where s.id = p_session and c.session_id = p_session and c.state = 'offered'
       and club_camp_offer_until(e, s) > c.offer_until
    returning c.id)
  select coalesce(array_agg(id), '{}'::uuid[]) into v_ids from moved;
  return v_ids;
end $$;
revoke all on function public.club_camp_offers_renew(uuid) from public, anon, authenticated;

-- After a camp's save or its "Put it back": with the switch on, every session's free spots are offered (turning the switch on
-- offers the line at once); p_renew (the camp was put back) also renews the offers that waited. Returns { offered: [ids] }.
create or replace function public.club_camp_offer_open(p_org uuid, p_event uuid, p_renew boolean)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare v_e public.club_events%rowtype; v_sid uuid; v_offered uuid[] := '{}';
begin
  select * into v_e from club_events e where e.id = p_event and e.org_id = p_org and e.kind in ('camp', 'clinic') for update;
  if not found or v_e.cancelled_at is not null then return jsonb_build_object('offered', '[]'::jsonb); end if;
  for v_sid in select id from club_event_sessions where event_id = p_event and cancelled_at is null order by id loop
    if p_renew then v_offered := v_offered || club_camp_offers_renew(v_sid); end if;
    if v_e.camp_auto_accept then v_offered := v_offered || club_camp_offer_locked(v_sid, false); end if;
  end loop;
  return jsonb_build_object('offered', to_jsonb(v_offered));
end $$;
revoke all on function public.club_camp_offer_open(uuid, uuid, boolean) from public, anon, authenticated;
grant execute on function public.club_camp_offer_open(uuid, uuid, boolean) to service_role;

-- A child the family has taken off everything (nothing live, nothing to rejoin) is out of the camp: their answers, files,
-- ticks and photo answer go at once (C13); with the last child out, the sign-up's own answers and files go too.
create or replace function public.club_camp_child_clear_if_out(p_child uuid)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare v_signup uuid; v_sub uuid;
begin
  if exists (select 1 from club_camp_child_sessions
              where child_id = p_child and state in ('review', 'accepted', 'waitlist', 'offered', 'lapsed')) then
    return;
  end if;
  select c.signup_id, su.submission_id into v_signup, v_sub
    from club_camp_children c join club_camp_signups su on su.id = c.signup_id where c.id = p_child;
  delete from club_form_answers where subject_table = 'club_camp_children' and subject_id = p_child;
  delete from club_form_answer_clears where subject_table = 'club_camp_children' and subject_id = p_child;
  delete from club_form_ticks where subject_table = 'club_camp_children' and subject_id = p_child;
  delete from club_form_files where subject_table = 'club_camp_children' and subject_id = p_child;
  delete from photo_answers where camp_child_id = p_child;
  update club_camp_children set answers_cleared_at = now(), updated_at = now() where id = p_child;
  if v_sub is not null
     and not exists (select 1 from club_camp_children c where c.signup_id = v_signup and c.answers_cleared_at is null) then
    delete from club_form_answers where submission_id = v_sub and subject_id is null;
    delete from club_form_files where submission_id = v_sub and subject_id is null;
  end if;
end $$;
revoke all on function public.club_camp_child_clear_if_out(uuid) from public, anon, authenticated;

-- ─── 8 · Signing up ─────────────────────────────────────────────────────────────────────────────────────────────────
-- p_contact:  { name, email, phone }.
-- p_guardian: { words, version } (the family's tick), or null when the club adds the sign-up by hand.
-- p_children: [{ firstName, lastName, birthYear, sessions: [session id, …] }] in order (1..20).
-- p_form:     { answers: [{ questionId, child (1-based) | null, text | choiceIds | bool | date | fileId }],
--               ticks: [{ documentId, versionId, sentence, handedOverAt }] }   (one tick per document, for each child)
-- p_club:     null for a family; { userId } for the club's "+ Add a sign-up" (no born-years check, closed sign-ups allowed).
-- Refuses ES001 (closed: off, Club staff, cancelled, past Sign up by), ES090 (a child outside the born years; detail = the
-- position), ES091 (a session cancelled, started or not this camp's; detail = the session id), CF001/CF002/CF003 (the form
-- changed under the page). Returns { signup, children: [{ id, position, sessions: [{ session, state, position }] }] }.
create or replace function public.club_camp_signup_place(
  p_org uuid, p_event uuid, p_ref text, p_contact jsonb, p_guardian jsonb, p_children jsonb, p_form jsonb, p_club jsonb
)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_e public.club_events%rowtype;
  v_s public.club_event_sessions%rowtype;
  v_by_club boolean := p_club is not null;
  v_user uuid := nullif(p_club->>'userId', '')::uuid;
  v_today date := (now() at time zone 'America/Toronto')::date;
  v_email text := lower(btrim(p_contact->>'email'));
  v_form uuid; v_sub uuid; v_signup uuid; v_child uuid;
  v_c jsonb; v_sid text; v_pos int := 0; v_year int;
  v_state text; v_wpos int; v_price int; v_early boolean;
  v_ids uuid[] := '{}'; v_out jsonb := '[]'::jsonb; v_sessions jsonb;
  v_a jsonb; v_q record; v_file uuid; v_n int; v_want int;
begin
  select * into v_e from club_events e where e.id = p_event and e.org_id = p_org and e.kind in ('camp', 'clinic') for update;
  if not found or v_e.cancelled_at is not null
     or (not v_by_club and (not v_e.signups_on or v_e.shown_to <> 'everyone' or now() >= club_event_signups_close_at(v_e))) then
    raise exception using errcode = 'ES001', message = 'club_event_signups_closed';
  end if;
  if jsonb_typeof(p_children) is distinct from 'array' or jsonb_array_length(p_children) not between 1 and 20 then
    raise exception 'club_camp_signup_place: 1 to 20 children';
  end if;

  v_form := club_form_for_event(p_org, p_event);
  insert into club_form_submissions (org_id, form_id, ref, guardian_email)
  values (p_org, v_form, p_ref, v_email)
  returning id into v_sub;

  insert into club_camp_signups (org_id, event_id, submission_id, ref, contact_name, contact_email, guardian_phone,
                                 guardian_words, guardian_version, guardian_at, added_by_club, added_by_user_id)
  values (p_org, p_event, v_sub, p_ref, btrim(p_contact->>'name'), v_email, nullif(btrim(p_contact->>'phone'), ''),
          p_guardian->>'words', p_guardian->>'version', case when p_guardian is not null then now() end, v_by_club, v_user)
  returning id into v_signup;

  for v_c in select x from jsonb_array_elements(p_children) x loop
    v_pos := v_pos + 1;
    v_year := (v_c->>'birthYear')::int;
    if not v_by_club and v_e.born_from_year is not null
       and (v_year < v_e.born_from_year or v_year > v_e.born_to_year) then
      raise exception using errcode = 'ES090', message = 'club_camp_born_outside', detail = v_pos::text;
    end if;
    if jsonb_typeof(v_c->'sessions') is distinct from 'array' or jsonb_array_length(v_c->'sessions') < 1 then
      raise exception 'club_camp_signup_place: a child ticks at least one session';
    end if;
    insert into club_camp_children (org_id, event_id, signup_id, first_name, last_name, birth_year, position, added_by_club)
    values (p_org, p_event, v_signup, btrim(v_c->>'firstName'), btrim(v_c->>'lastName'), v_year, v_pos, v_by_club)
    returning id into v_child;
    v_ids := v_ids || v_child;
    v_sessions := '[]'::jsonb;

    for v_sid in select distinct jsonb_array_elements_text(v_c->'sessions') loop
      select * into v_s from club_event_sessions s where s.id = v_sid::uuid and s.event_id = p_event for update;
      if not found or v_s.cancelled_at is not null or (not v_by_club and now() >= club_camp_session_starts_at(v_s)) then
        raise exception using errcode = 'ES091', message = 'club_camp_session_closed', detail = v_sid;
      end if;
      -- Nobody jumps the line: while anyone waits, a new child joins the back.
      if exists (select 1 from club_camp_child_sessions w where w.session_id = v_s.id and w.state = 'waitlist')
         or club_camp_session_held(v_s.id) >= v_s.spots then
        v_state := 'waitlist';
        v_wpos := club_camp_waitlist_next(v_s.id);
      else
        v_state := case when v_e.camp_auto_accept then 'accepted' else 'review' end;
        v_wpos := null;
      end if;
      v_early := v_s.early_price_cents is not null and v_e.early_bird_until is not null and v_today <= v_e.early_bird_until;
      v_price := case when v_early then v_s.early_price_cents else v_s.price_cents end;
      insert into club_camp_child_sessions (org_id, event_id, session_id, signup_id, child_id, state, waitlist_position,
                                            waitlist_since, price_cents, early_bird, signed_up_on, decided_at, decided_by)
      values (p_org, p_event, v_s.id, v_signup, v_child, v_state, v_wpos, case when v_wpos is not null then now() end,
              v_price, v_early, v_today, case when v_state = 'accepted' then now() end, null);
      v_sessions := v_sessions || jsonb_build_object('session', v_s.id, 'state', v_state, 'position', v_wpos);
    end loop;
    v_out := v_out || jsonb_build_object('id', v_child, 'position', v_pos, 'sessions', v_sessions);
  end loop;

  -- The answers, and files attached to them (house league's 515 rule: saved in the same step, or the sign-up fails).
  for v_a in select x from jsonb_array_elements(coalesce(p_form->'answers', '[]'::jsonb)) x loop
    select q.id, q.asked into v_q from club_form_questions q
     where q.id = (v_a->>'questionId')::uuid and q.form_id = v_form and q.archived_at is null;
    if not found then raise exception using errcode = 'CF001', message = 'club_form_question_gone'; end if;
    v_child := case when v_q.asked = 'per_subject' then v_ids[(v_a->>'child')::int] end;
    if v_q.asked = 'per_subject' and v_child is null then
      raise exception 'club_camp_signup_place: a For each child answer names no child';
    end if;
    v_file := nullif(v_a->>'fileId', '')::uuid;
    if v_file is not null then
      update club_form_files f set status = 'attached', attached_at = now(), submission_id = v_sub,
             subject_table = case when v_child is null then null else 'club_camp_children' end, subject_id = v_child
       where f.id = v_file and f.form_id = v_form and f.question_id = v_q.id and f.status = 'pending';
      get diagnostics v_n = row_count;
      if v_n <> 1 then raise exception using errcode = 'CF003', message = 'club_form_file_gone'; end if;
    end if;
    insert into club_form_answers (org_id, form_id, question_id, submission_id, subject_table, subject_id,
                                   value_text, value_choice_ids, value_bool, value_date, file_id)
    select p_org, v_form, v_q.id, v_sub,
           case when v_child is null then null else 'club_camp_children' end, v_child,
           v.value_text, v.value_choice_ids, v.value_bool, v.value_date, v.file_id
      from club_form_answer_value(v_a) v;
  end loop;

  -- One tick per document for each child (house league's rule), on the version the page showed.
  v_want := jsonb_array_length(coalesce(p_form->'ticks', '[]'::jsonb));
  if v_want > 0 then
    insert into club_form_ticks (org_id, form_id, document_id, version_id, submission_id, subject_table, subject_id,
                                 guardian_email, sentence, fingerprint, handed_over_at, ticked_at)
    select p_org, v_form, d.id, v.id, v_sub, 'club_camp_children', c.id, v_email,
           t->>'sentence', v.fingerprint, nullif(t->>'handedOverAt', '')::timestamptz, now()
      from jsonb_array_elements(p_form->'ticks') t
      join club_form_documents d on d.id = (t->>'documentId')::uuid and d.form_id = v_form and d.archived_at is null
      join club_form_document_versions v on v.id = (t->>'versionId')::uuid and v.document_id = d.id
      cross join unnest(v_ids) as c(id);
    get diagnostics v_n = row_count;
    if v_n <> v_want * cardinality(v_ids) then raise exception using errcode = 'CF002', message = 'club_form_document_gone'; end if;
  end if;

  return jsonb_build_object('signup', v_signup, 'children', v_out);
end $$;
revoke all on function public.club_camp_signup_place(uuid, uuid, text, jsonb, jsonb, jsonb, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.club_camp_signup_place(uuid, uuid, text, jsonb, jsonb, jsonb, jsonb, jsonb) to service_role;

-- ─── 9 · The club's acts on one child in one session ────────────────────────────────────────────────────────────────
-- p_act: approve (review → accepted) · decline (any live state → declined) · waitlist (review / accepted → the back of the
-- line) · offer (the club's "Offer the spot": the first in line, when a spot is free) · more_time (an offer: its last day moves
-- on by the camp's days, never past the session's start) · take_back (an offer → lapsed by the club; the next child is offered).
-- Refuses ES092 (the row is not in a state this act takes; detail = its state), ES093 (no free spot, for an offer;
-- detail = the session id), ES094 (an offer goes to the first in line only). Returns { state, offered: [ids] }: the ids are
-- children newly offered a spot (the server emails each).
create or replace function public.club_camp_decide(p_org uuid, p_row uuid, p_act text, p_user uuid)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_r public.club_camp_child_sessions%rowtype;
  v_s public.club_event_sessions%rowtype;
  v_e public.club_events%rowtype;
  v_offered uuid[] := '{}'; v_first uuid; v_held boolean;
begin
  if p_act not in ('approve', 'decline', 'waitlist', 'offer', 'more_time', 'take_back') then
    raise exception 'club_camp_decide: unknown act';
  end if;
  select * into v_e from club_events e
   where e.id = (select event_id from club_camp_child_sessions where id = p_row and org_id = p_org) for update;
  select * into v_r from club_camp_child_sessions where id = p_row and org_id = p_org for update;
  if not found then raise exception using errcode = 'ES092', message = 'club_camp_row_gone', detail = 'gone'; end if;
  select * into v_s from club_event_sessions where id = v_r.session_id;
  v_held := v_r.state in ('review', 'accepted', 'offered');

  if p_act = 'approve' then
    if v_r.state <> 'review' then raise exception using errcode = 'ES092', message = 'club_camp_wrong_state', detail = v_r.state; end if;
    update club_camp_child_sessions set state = 'accepted', decided_at = now(), decided_by = p_user, updated_at = now() where id = p_row;
    return jsonb_build_object('state', 'accepted', 'offered', '[]'::jsonb);
  end if;

  if p_act = 'decline' then
    if v_r.state not in ('review', 'accepted', 'waitlist', 'offered') then
      raise exception using errcode = 'ES092', message = 'club_camp_wrong_state', detail = v_r.state;
    end if;
    update club_camp_child_sessions
       set state = 'declined', waitlist_position = null, offer_until = null, decided_at = now(), decided_by = p_user,
           ended_at = now(), ended_by = 'club', updated_at = now()
     where id = p_row;
    if v_r.state = 'waitlist' then perform club_camp_waitlist_close_gap(v_r.session_id, v_r.waitlist_position); end if;
    if v_held then v_offered := club_camp_spot_freed(v_r.session_id, false); end if;
    return jsonb_build_object('state', 'declined', 'offered', to_jsonb(v_offered));
  end if;

  if p_act = 'waitlist' then
    -- With the switch on and nobody else waiting, the freed spot would be offered straight back to the same child.
    if v_r.state not in ('review', 'accepted')
       or (v_e.camp_auto_accept and not exists (select 1 from club_camp_child_sessions w
                                                 where w.session_id = v_r.session_id and w.state = 'waitlist')) then
      raise exception using errcode = 'ES092', message = 'club_camp_wrong_state', detail = v_r.state;
    end if;
    update club_camp_child_sessions
       set state = 'waitlist', waitlist_position = club_camp_waitlist_next(v_r.session_id), waitlist_since = now(),
           decided_at = now(), decided_by = p_user, updated_at = now()
     where id = p_row;
    v_offered := club_camp_spot_freed(v_r.session_id, false);
    return jsonb_build_object('state', 'waitlist', 'offered', to_jsonb(v_offered));
  end if;

  if p_act = 'offer' then
    if v_r.state <> 'waitlist' then raise exception using errcode = 'ES092', message = 'club_camp_wrong_state', detail = v_r.state; end if;
    if v_r.waitlist_position <> 1 then raise exception using errcode = 'ES094', message = 'club_camp_first_in_line'; end if;
    if v_s.cancelled_at is not null or now() >= club_camp_session_starts_at(v_s)
       or club_camp_session_held(v_s.id) >= v_s.spots then
      raise exception using errcode = 'ES093', message = 'club_camp_no_spot', detail = v_s.id::text;
    end if;
    v_offered := club_camp_offer_locked(v_s.id, true);
    return jsonb_build_object('state', 'offered', 'offered', to_jsonb(v_offered));
  end if;

  if p_act = 'more_time' then
    if v_r.state <> 'offered' then raise exception using errcode = 'ES092', message = 'club_camp_wrong_state', detail = v_r.state; end if;
    update club_camp_child_sessions
       set offer_until = greatest(offer_until, least(
             -- offer_until is the midnight AFTER its last day, so the last day is the day a second before it.
             ((((offer_until - interval '1 second') at time zone 'America/Toronto')::date + v_e.camp_offer_days + 1)::timestamp
               at time zone 'America/Toronto'),
             club_camp_session_starts_at(v_s))),
           updated_at = now()
     where id = p_row;
    return jsonb_build_object('state', 'offered', 'offered', '[]'::jsonb);
  end if;

  -- take_back: the offer ends by the club's hand and the next child is offered (the drawing's "it goes to the next child").
  if v_r.state <> 'offered' then raise exception using errcode = 'ES092', message = 'club_camp_wrong_state', detail = v_r.state; end if;
  update club_camp_child_sessions
     set state = 'lapsed', offer_until = null, decided_at = now(), decided_by = p_user, ended_at = now(), ended_by = 'club',
         updated_at = now()
   where id = p_row;
  v_offered := club_camp_spot_freed(v_r.session_id, true);
  return jsonb_build_object('state', 'lapsed', 'offered', to_jsonb(v_offered));
end $$;
revoke all on function public.club_camp_decide(uuid, uuid, text, uuid) from public, anon, authenticated;
grant execute on function public.club_camp_decide(uuid, uuid, text, uuid) to service_role;

-- The club moves one child to another session of the same camp (the row menu's "Move to another session"): the old row goes,
-- and the child is placed in the new session by the sign-up's rules (the back of the line when it is full or anyone waits),
-- keeping the price rule of their own sign-up day. Refuses ES091 (the session is cancelled or not this camp's), ES095 (the
-- child is already in it), ES092 (the row has ended). Returns { state, position, offered: [ids] }.
create or replace function public.club_camp_move_child(p_org uuid, p_row uuid, p_session uuid, p_user uuid)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_r public.club_camp_child_sessions%rowtype;
  v_s public.club_event_sessions%rowtype;
  v_e public.club_events%rowtype;
  v_state text; v_wpos int; v_early boolean; v_price int; v_offered uuid[] := '{}';
begin
  select * into v_e from club_events e
   where e.id = (select event_id from club_camp_child_sessions where id = p_row and org_id = p_org) for update;
  select * into v_r from club_camp_child_sessions where id = p_row and org_id = p_org for update;
  if not found or v_r.state in ('declined', 'withdrawn', 'lapsed') then
    raise exception using errcode = 'ES092', message = 'club_camp_wrong_state', detail = coalesce(v_r.state, 'gone');
  end if;
  select * into v_s from club_event_sessions s where s.id = p_session and s.event_id = v_r.event_id;
  if not found or v_s.cancelled_at is not null then
    raise exception using errcode = 'ES091', message = 'club_camp_session_closed', detail = p_session::text;
  end if;
  -- An ended row there (declined, withdrawn, lapsed) is not "already in it": the move takes its place.
  delete from club_camp_child_sessions
   where child_id = v_r.child_id and session_id = p_session and state in ('declined', 'withdrawn', 'lapsed');
  if exists (select 1 from club_camp_child_sessions where child_id = v_r.child_id and session_id = p_session) then
    raise exception using errcode = 'ES095', message = 'club_camp_already_in_session', detail = p_session::text;
  end if;

  delete from club_camp_child_sessions where id = p_row;
  if v_r.state = 'waitlist' then perform club_camp_waitlist_close_gap(v_r.session_id, v_r.waitlist_position); end if;

  if exists (select 1 from club_camp_child_sessions w where w.session_id = p_session and w.state = 'waitlist')
     or club_camp_session_held(p_session) >= v_s.spots then
    v_state := 'waitlist'; v_wpos := club_camp_waitlist_next(p_session);
  else
    -- The club's own move: the child keeps an accepted state, or waits for review as before.
    v_state := case when v_r.state in ('accepted', 'offered') or v_e.camp_auto_accept then 'accepted' else 'review' end;
    v_wpos := null;
  end if;
  v_early := v_s.early_price_cents is not null and v_e.early_bird_until is not null and v_r.signed_up_on <= v_e.early_bird_until;
  v_price := case when v_early then v_s.early_price_cents else v_s.price_cents end;
  insert into club_camp_child_sessions (org_id, event_id, session_id, signup_id, child_id, state, waitlist_position,
                                        waitlist_since, price_cents, early_bird, signed_up_on, decided_at, decided_by)
  values (p_org, v_r.event_id, p_session, v_r.signup_id, v_r.child_id, v_state, v_wpos, case when v_wpos is not null then now() end,
          v_price, v_early, v_r.signed_up_on, now(), p_user);
  if v_r.state in ('review', 'accepted', 'offered') then v_offered := club_camp_spot_freed(v_r.session_id, false); end if;
  return jsonb_build_object('state', v_state, 'position', v_wpos, 'offered', to_jsonb(v_offered));
end $$;
revoke all on function public.club_camp_move_child(uuid, uuid, uuid, uuid) from public, anon, authenticated;
grant execute on function public.club_camp_move_child(uuid, uuid, uuid, uuid) to service_role;

-- ─── 10 · The family's acts, from the link (p_version = the link's) ─────────────────────────────────────────────────
-- p_act: keep (an offer → accepted: "Keep the spot", until Session 4 adds paying) · give_up (an offer → withdrawn; the next
-- child is offered) · off (one session → withdrawn: "Take Maya off Week 2") · rejoin (a lapsed row → the back of the line:
-- "Join the waitlist again"). Withdrawing from the whole camp is club_camp_withdraw. Refuses ES003 (the link no longer opens
-- this sign-up), ES092 (the state does not take this act), ES091 (rejoin: the session is cancelled or started, or sign-ups
-- closed). Returns { state, offered: [ids] }.
create or replace function public.club_camp_family_act(p_org uuid, p_signup uuid, p_version integer, p_row uuid, p_act text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_su public.club_camp_signups%rowtype;
  v_r public.club_camp_child_sessions%rowtype;
  v_s public.club_event_sessions%rowtype;
  v_e public.club_events%rowtype;
  v_offered uuid[] := '{}';
begin
  if p_act not in ('keep', 'give_up', 'off', 'rejoin') then raise exception 'club_camp_family_act: unknown act'; end if;
  select * into v_e from club_events e
   where e.id = (select event_id from club_camp_signups where id = p_signup and org_id = p_org) for update;
  select * into v_su from club_camp_signups where id = p_signup and org_id = p_org for update;
  if not found or v_su.link_version <> p_version then
    raise exception using errcode = 'ES003', message = 'club_event_signup_gone';
  end if;
  select * into v_r from club_camp_child_sessions where id = p_row and signup_id = p_signup for update;
  if not found then raise exception using errcode = 'ES003', message = 'club_event_signup_gone'; end if;
  select * into v_s from club_event_sessions where id = v_r.session_id;

  if p_act = 'keep' then
    if v_s.cancelled_at is not null or v_e.cancelled_at is not null then
      raise exception using errcode = 'ES091', message = 'club_camp_session_closed', detail = v_s.id::text;
    end if;
    if v_r.state <> 'offered' or now() >= v_r.offer_until then
      raise exception using errcode = 'ES092', message = 'club_camp_wrong_state', detail = v_r.state;
    end if;
    update club_camp_child_sessions set state = 'accepted', offer_until = null, decided_at = now(), updated_at = now() where id = p_row;
    return jsonb_build_object('state', 'accepted', 'offered', '[]'::jsonb);
  end if;

  if p_act = 'give_up' or p_act = 'off' then
    if (p_act = 'give_up' and v_r.state <> 'offered')
       or (p_act = 'off' and v_r.state not in ('review', 'accepted', 'waitlist', 'offered')) then
      raise exception using errcode = 'ES092', message = 'club_camp_wrong_state', detail = v_r.state;
    end if;
    update club_camp_child_sessions
       set state = 'withdrawn', waitlist_position = null, offer_until = null, ended_at = now(), ended_by = 'family', updated_at = now()
     where id = p_row;
    if v_r.state = 'waitlist' then perform club_camp_waitlist_close_gap(v_r.session_id, v_r.waitlist_position); end if;
    if v_r.state in ('review', 'accepted', 'offered') then
      v_offered := club_camp_spot_freed(v_r.session_id, v_r.state = 'offered');
    end if;
    perform club_camp_child_clear_if_out(v_r.child_id);
    return jsonb_build_object('state', 'withdrawn', 'offered', to_jsonb(v_offered));
  end if;

  -- rejoin
  if v_r.state <> 'lapsed'
     or exists (select 1 from club_camp_children c where c.id = v_r.child_id and c.answers_cleared_at is not null) then
    raise exception using errcode = 'ES092', message = 'club_camp_wrong_state', detail = v_r.state;
  end if;
  if v_s.cancelled_at is not null or now() >= club_camp_session_starts_at(v_s) or v_e.cancelled_at is not null
     or not v_e.signups_on or now() >= club_event_signups_close_at(v_e) then
    raise exception using errcode = 'ES091', message = 'club_camp_session_closed', detail = v_s.id::text;
  end if;
  update club_camp_child_sessions
     set state = 'waitlist', waitlist_position = club_camp_waitlist_next(v_s.id), waitlist_since = now(), offered_at = null,
         offer_until = null, offer_emailed_at = null, lapse_emailed_at = null, ended_at = null, ended_by = null, updated_at = now()
   where id = p_row;
  -- A spot may be free right now (the switch on): the line moves as it would for anyone.
  v_offered := club_camp_spot_freed(v_s.id, false);
  return jsonb_build_object('state', 'waitlist', 'offered', to_jsonb(v_offered));
end $$;
revoke all on function public.club_camp_family_act(uuid, uuid, integer, uuid, text) from public, anon, authenticated;
grant execute on function public.club_camp_family_act(uuid, uuid, integer, uuid, text) to service_role;

-- "Withdraw Maya from the camp" (C11, before anything is paid): every live session of the child ends at once (and a lapsed
-- one, so there is nothing to rejoin), a freed spot goes to the next child, and the child's answers, files, ticks and photo
-- answer go at once (C13). A session already under way that the child was accepted in stays, with their answers and ticks:
-- the camp still holds that record until the clean-up. Refuses ES092 when all that is left is that record (the camp is
-- over). p_version = the link's. Returns { offered: [ids] } (stored files go through the removal list, mig 518).
create or replace function public.club_camp_withdraw(p_org uuid, p_signup uuid, p_version integer, p_child uuid)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_su public.club_camp_signups%rowtype;
  v_e public.club_events%rowtype;
  v_r record; v_offered uuid[] := '{}'; v_more uuid[]; v_n int := 0;
begin
  select * into v_e from club_events e
   where e.id = (select event_id from club_camp_signups where id = p_signup and org_id = p_org) for update;
  select * into v_su from club_camp_signups where id = p_signup and org_id = p_org for update;
  if not found or v_su.link_version <> p_version
     or not exists (select 1 from club_camp_children c where c.id = p_child and c.signup_id = p_signup) then
    raise exception using errcode = 'ES003', message = 'club_event_signup_gone';
  end if;
  for v_r in select c.id, c.session_id, c.state, c.waitlist_position
               from club_camp_child_sessions c join club_event_sessions s on s.id = c.session_id
              where c.child_id = p_child and c.state in ('review', 'accepted', 'waitlist', 'offered', 'lapsed')
                and not (c.state = 'accepted' and now() >= club_camp_session_starts_at(s))
              order by c.id for update of c loop
    update club_camp_child_sessions
       set state = 'withdrawn', waitlist_position = null, offer_until = null, ended_at = now(), ended_by = 'family', updated_at = now()
     where id = v_r.id;
    v_n := v_n + 1;
    if v_r.state = 'waitlist' then perform club_camp_waitlist_close_gap(v_r.session_id, v_r.waitlist_position); end if;
    if v_r.state in ('review', 'accepted', 'offered') then
      v_more := club_camp_spot_freed(v_r.session_id, v_r.state = 'offered');
      v_offered := v_offered || v_more;
    end if;
  end loop;
  if v_n = 0 and exists (select 1 from club_camp_child_sessions where child_id = p_child and state = 'accepted') then
    raise exception using errcode = 'ES092', message = 'club_camp_wrong_state', detail = 'nothing_left';
  end if;
  perform club_camp_child_clear_if_out(p_child);
  return jsonb_build_object('offered', to_jsonb(v_offered));
end $$;
revoke all on function public.club_camp_withdraw(uuid, uuid, integer, uuid) from public, anon, authenticated;
grant execute on function public.club_camp_withdraw(uuid, uuid, integer, uuid) to service_role;
-- ─── 11 · The session list never strands a child (660's club_event_sessions_set, re-made) ───────────────────────────
-- 660's body, plus: a session with anyone on it is not removed (has_signups, detail the session's name); spots never go below
-- the children holding one (spots_below, detail "name|held"); and after the save, a session that grew offers its new spots
-- with the switch on. Returns { ok, offered: [ids] }.
create or replace function public.club_event_sessions_set(p_org uuid, p_event uuid, p_sessions jsonb)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_event club_events%rowtype;
  v_ids   uuid[];
  v_bad   record;
  v_offered uuid[] := '{}'; v_more uuid[]; v_sid uuid;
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
  select s.name into v_bad from club_event_sessions s
   where s.event_id = p_event and not (s.id = any (v_ids))
     and exists (select 1 from club_camp_child_sessions c where c.session_id = s.id)
   limit 1;
  if found then return jsonb_build_object('ok', false, 'code', 'has_signups', 'detail', v_bad.name); end if;
  select s.name, club_camp_session_held(s.id) as held into v_bad
    from jsonb_array_elements(p_sessions) x join club_event_sessions s on s.id = (x->>'id')::uuid
   where (x->>'spots')::integer < club_camp_session_held(s.id)
   limit 1;
  if found then return jsonb_build_object('ok', false, 'code', 'spots_below', 'detail', v_bad.name || '|' || v_bad.held); end if;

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

  if v_event.camp_auto_accept then
    foreach v_sid in array v_ids loop
      v_more := club_camp_offer_locked(v_sid, false);
      v_offered := v_offered || v_more;
    end loop;
  end if;
  return jsonb_build_object('ok', true, 'offered', to_jsonb(v_offered));
end $$;
revoke all on function public.club_event_sessions_set(uuid, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.club_event_sessions_set(uuid, uuid, jsonb) to service_role;

-- "Cancel this session" / "Put it back" (C3). Put back, an offer that waited gets a fresh window. Returns
-- { ok, changed, offered: [ids] }: changed false on a second press (the server emails families only on the press that
-- changed it). Refuses not_found.
create or replace function public.club_camp_session_cancel(p_org uuid, p_session uuid, p_cancel boolean)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare v_s public.club_event_sessions%rowtype; v_offered uuid[] := '{}'; v_changed boolean := false;
begin
  perform 1 from club_events e where e.id = (select event_id from club_event_sessions where id = p_session and org_id = p_org) for update;
  select * into v_s from club_event_sessions where id = p_session and org_id = p_org for update;
  if not found then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  if p_cancel and v_s.cancelled_at is null then
    update club_event_sessions set cancelled_at = now(), updated_at = now() where id = p_session;
    v_changed := true;
  elsif not p_cancel and v_s.cancelled_at is not null then
    update club_event_sessions set cancelled_at = null, updated_at = now() where id = p_session;
    v_changed := true;
    v_offered := club_camp_offers_renew(p_session);
    v_offered := v_offered || club_camp_spot_freed(p_session, false);
  end if;
  return jsonb_build_object('ok', true, 'changed', v_changed, 'offered', to_jsonb(v_offered));
end $$;
revoke all on function public.club_camp_session_cancel(uuid, uuid, boolean) from public, anon, authenticated;
grant execute on function public.club_camp_session_cancel(uuid, uuid, boolean) to service_role;

-- ─── 12 · The clocks (the six-hourly job) ───────────────────────────────────────────────────────────────────────────

-- Lapse every offer past its last moment (C22): the row comes off the line (lapsed, keeping that moment for its email), and
-- the next child is offered. An offer on a cancelled session or camp waits (nobody could keep it). Returns
-- { lapsed: [ids], offered: [ids] }; the server sends the lapse and offer emails once each (lapse_emailed_at, offer_emailed_at).
create or replace function public.club_camp_offers_lapse()
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  r record; v_lapsed uuid[] := '{}'; v_offered uuid[] := '{}'; v_more uuid[];
begin
  for r in
    select distinct c.event_id from club_camp_child_sessions c where c.state = 'offered' and c.offer_until <= now()
  loop
    perform 1 from club_events where id = r.event_id for update skip locked;
    if not found then continue; end if;
    declare v_row record;
    begin
      for v_row in select c.id, c.session_id from club_camp_child_sessions c
                     join club_event_sessions s on s.id = c.session_id
                     join club_events e on e.id = c.event_id
                    where c.event_id = r.event_id and c.state = 'offered' and c.offer_until <= now()
                      and s.cancelled_at is null and e.cancelled_at is null
                    for update of c loop
        update club_camp_child_sessions
           set state = 'lapsed', ended_at = now(), ended_by = 'lapse', lapse_emailed_at = null, updated_at = now()
         where id = v_row.id;
        v_lapsed := v_lapsed || v_row.id;
        v_more := club_camp_spot_freed(v_row.session_id, true);
        v_offered := v_offered || v_more;
      end loop;
    end;
  end loop;
  return jsonb_build_object('lapsed', to_jsonb(v_lapsed), 'offered', to_jsonb(v_offered));
end $$;
revoke all on function public.club_camp_offers_lapse() from public, anon, authenticated;
grant execute on function public.club_camp_offers_lapse() to service_role;

-- The clean-up (C13). "After" is the club's day, in Toronto. Returns how many sign-ups it removed whole.
create or replace function public.club_camp_sweep()
returns integer language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_today date := (now() at time zone 'America/Toronto')::date;
  v_removed int := 0; v_n int;
  r record;
begin
  for r in
    select e.id, e.ends_on, e.cancelled_at
      from club_events e
     where e.kind in ('camp', 'clinic')
       and exists (select 1 from club_camp_signups s where s.event_id = e.id)
     for update of e skip locked
  loop
    if r.ends_on + 90 <= v_today
       or (r.cancelled_at is not null and (r.cancelled_at at time zone 'America/Toronto')::date + 30 <= v_today) then
      -- The whole sign-up: 90 days after the camp's last day, 30 after a cancel not put back.
      delete from club_camp_signups where event_id = r.id;
      get diagnostics v_n = row_count;
      v_removed := v_removed + v_n;
      continue;
    end if;
    -- A club's decline, 30 days after it.
    delete from club_camp_child_sessions
     where event_id = r.id and state = 'declined' and (ended_at at time zone 'America/Toronto')::date + 30 <= v_today;
    -- A child never placed (still waiting, or an offer not kept), 30 days after the camp's last day.
    if r.ends_on + 30 <= v_today then
      delete from club_camp_child_sessions where event_id = r.id and state in ('waitlist', 'lapsed');
    end if;
    -- A child left in no session goes (their answers and files with them), then a sign-up left with no child.
    delete from club_camp_children c
     where c.event_id = r.id and not exists (select 1 from club_camp_child_sessions x where x.child_id = c.id);
    delete from club_camp_signups s
     where s.event_id = r.id and not exists (select 1 from club_camp_children c where c.signup_id = s.id);
    get diagnostics v_n = row_count;
    v_removed := v_removed + v_n;
  end loop;
  return v_removed;
end $$;
revoke all on function public.club_camp_sweep() from public, anon, authenticated;
grant execute on function public.club_camp_sweep() to service_role;

commit;

notify pgrst, 'reload schema';
