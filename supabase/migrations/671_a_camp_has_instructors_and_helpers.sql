-- 671_a_camp_has_instructors_and_helpers.sql
--
-- Board Ready Stage 7 (camps and clinics), Session 5: the instructor and helpers (build prompt
-- docs/projects/active/BOARD_READY_STAGE7_CAMPS_BUILD_PROMPT.md Session 5; plan BOARD_READY_PLAN.md §5 Stage 7 ruling 15;
-- drawing BOARD_READY_STAGE7_CAMPS_S1_DRAWINGS.html tab 8, asks C12a to C12d, C19, C20, C23, C24, ruled A 2026-12-17; C23
-- changed 2026-12-21: Remove ends camp access only, it signs nobody out). Owner yes to apply to dev 2026-12-21 ("one new
-- database step for the session"); the session's second half adds to THIS file and re-runs it.
--
--   club_camp_staff            NEW: a People person put on a camp as Instructor or Helper (C12a). An instructor is 18 or
--                              older (the club's tick, then their own on accepting) and is invited to sign in as the
--                              house-league coach is (C12b: one email, the signed-in address must match, NO club membership).
--                              A helper is a name only: no email, no invite, no sign-in, any age. Remove (removed_at) ends an
--                              instructor's camp access at once; their account and any club of their own are untouched.
--   club_camp_staff_sessions   NEW: the sessions given to one staff line.
--   club_camp_here             NEW: an instructor's Here tick, one per accepted child per session day. Goes with the child's
--                              session row, so the camp clean-up (club_camp_sweep) clears it with the sign-up (C13).
--   club_camp_health_openings  NEW: each opening of a camp child's health answers, by the child's instructor or by club staff
--                              (C12c), listed on the sign-up and gone with it. The lasting record is the club's audit log
--                              line written in the SAME statement by club_camp_health_opened (C24: the person, the time, the
--                              session and the sign-up's reference, never a child's name or an answer).
--   club_form_questions        NEW column instructor_sees: "An instructor may see this answer" (C20: any camp question may
--                              carry it, off by default). The code offers it on camp forms only.
--   legal_acceptances          WIDENED: door 'camp_instructor_invite' (an instructor who makes their account from the invite
--                              ticks the Terms there; lib/legal-acceptance-rules.ts lists the same doors).
--   club_camp_sweep            RE-DEFINED (second half, item 9; owner yes 2026-12-23): the 90-day clean-up keeps a sign-up owed
--                              money back (club_camp_owes_back: a refund part pending, waiting or by hand, or an open withdraw
--                              request) and clears its answers, files, ticks, photo answer, Here ticks and health-openings list
--                              on schedule (club_camp_signup_clear_answers). The health-openings instructor rule no longer asks
--                              for the session (it is set null when the session goes, so deleting such a camp failed).
--   club_helper_roles          WIDENED: source 'camp' (seat camp_instructor | camp_helper, source_key = club_camp_staff.id):
--                              the camp role People shows, which ends when the person is removed or the day after their last
--                              session, so People's document groups and file clock count camp staff as anyone who helps.
--
-- Server-only (326's shape): RLS on, no policies, service_role only; the function SECURITY DEFINER with its own search_path
-- (mig 554); no bare DELETE/UPDATE inside a function (safeupdate). The function is invisible to check:migrations
-- (MANUAL_PROD_STEPS.json). ORDER on production: after 660, 666, 668, 669 and 670 (section 7 rebuilds 668's sweep). Re-runnable.

begin;
set local lock_timeout = '15s';

-- ─── 1 · Instructors and helpers on a camp ──────────────────────────────────────────────────────────────────────────

create table if not exists public.club_camp_staff (
  id                     uuid primary key default gen_random_uuid(),
  org_id                 uuid not null references public.organizations(id) on delete cascade,
  event_id               uuid not null references public.club_events(id) on delete cascade,
  -- The People person. Deleting the person takes them off the camp (the /legal S1 SHOULD: "Delete this person" takes the name
  -- off sessions); an instructor's access goes with the row.
  helper_id              uuid not null references public.club_helpers(id) on delete cascade,
  kind                   text not null check (kind in ('instructor', 'helper')),
  -- An instructor's invite (the house-league coach's, mig 377): the address the invite went to, as People held it.
  email                  text check (email is null or (email = lower(btrim(email)) and email <> '' and char_length(email) <= 254)),
  token_hash             text,
  invited_at             timestamptz,
  expires_at             timestamptz,
  invited_by             uuid references auth.users(id) on delete set null,
  invite_failed_at       timestamptz,
  -- "Priya is 18 or older." ticked by the club in the window (C12a).
  club_age_by            uuid references auth.users(id) on delete set null,
  club_age_at            timestamptz,
  -- Accepting: the account, and "I am 18 or older." ticked by the person.
  user_id                uuid references auth.users(id) on delete set null,
  accepted_at            timestamptz,
  self_age_at            timestamptz,
  removed_at             timestamptz,
  removed_by             uuid references auth.users(id) on delete set null,
  added_by               uuid references auth.users(id) on delete set null,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now(),
  constraint club_camp_staff_helper_is_a_name check (kind = 'instructor' or (
    email is null and token_hash is null and invited_at is null and expires_at is null and club_age_at is null
    and user_id is null and accepted_at is null and self_age_at is null)),
  constraint club_camp_staff_instructor_shape check (kind = 'helper' or (email is not null and club_age_at is not null)),
  constraint club_camp_staff_accepted check (accepted_at is null or self_age_at is not null)
);
-- One live line per person per camp (a person is Instructor OR Helper on a camp; Remove, then add again, to change).
create unique index if not exists club_camp_staff_live_uniq on public.club_camp_staff (event_id, helper_id) where removed_at is null;
create unique index if not exists club_camp_staff_token_uniq on public.club_camp_staff (token_hash) where token_hash is not null;
create index if not exists club_camp_staff_org_idx on public.club_camp_staff (org_id);
create index if not exists club_camp_staff_helper_idx on public.club_camp_staff (helper_id);
create index if not exists club_camp_staff_user_idx on public.club_camp_staff (user_id) where user_id is not null;
create index if not exists club_camp_staff_invited_by_idx on public.club_camp_staff (invited_by) where invited_by is not null;
create index if not exists club_camp_staff_club_age_by_idx on public.club_camp_staff (club_age_by) where club_age_by is not null;
create index if not exists club_camp_staff_removed_by_idx on public.club_camp_staff (removed_by) where removed_by is not null;
create index if not exists club_camp_staff_added_by_idx on public.club_camp_staff (added_by) where added_by is not null;

create table if not exists public.club_camp_staff_sessions (
  staff_id    uuid not null references public.club_camp_staff(id) on delete cascade,
  -- A session removed from the camp (only possible with nobody signed up to it) takes its staff lines with it.
  session_id  uuid not null references public.club_event_sessions(id) on delete cascade,
  org_id      uuid not null references public.organizations(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (staff_id, session_id)
);
create index if not exists club_camp_staff_sessions_session_idx on public.club_camp_staff_sessions (session_id);
create index if not exists club_camp_staff_sessions_org_idx on public.club_camp_staff_sessions (org_id);

comment on table public.club_camp_staff is
  'A PERSON ON A CAMP (Board Ready Stage 7 C12a, mig 671): a People person as Instructor or Helper, with the sessions in club_camp_staff_sessions. An INSTRUCTOR is 18 or older (club_age_at: the club''s tick; self_age_at: their own on accepting), is invited by one email as the house-league coach is (C12b: token_hash, 7 days, the signed-in address must be email), and becomes no club member. Signed in, they see only their sessions'' ACCEPTED children from the day before the session to the day after, on a phone (lib/club-camp-instructor-server.ts). A HELPER is a name only (any age, no email, no invite, no sign-in, no child''s information), seen by club staff and that session''s instructors. removed_at ends an instructor''s camp access at once (C23 as changed 2026-12-21: no sign-out). Deleted with the camp or the person.';
comment on table public.club_camp_staff_sessions is
  'The sessions given to one club_camp_staff line (mig 671).';

alter table public.club_camp_staff enable row level security;
revoke all on public.club_camp_staff from anon, authenticated;
grant select, insert, update, delete on public.club_camp_staff to service_role;
alter table public.club_camp_staff_sessions enable row level security;
revoke all on public.club_camp_staff_sessions from anon, authenticated;
grant select, insert, update, delete on public.club_camp_staff_sessions to service_role;

-- ─── 2 · Here ticks ─────────────────────────────────────────────────────────────────────────────────────────────────

create table if not exists public.club_camp_here (
  child_session_id  uuid not null references public.club_camp_child_sessions(id) on delete cascade,
  day               date not null,
  org_id            uuid not null references public.organizations(id) on delete cascade,
  set_by            uuid references auth.users(id) on delete set null,
  set_at            timestamptz not null default now(),
  primary key (child_session_id, day)
);
create index if not exists club_camp_here_org_idx on public.club_camp_here (org_id);
create index if not exists club_camp_here_set_by_idx on public.club_camp_here (set_by) where set_by is not null;
comment on table public.club_camp_here is
  'An instructor''s Here tick (ruling 15, mig 671): this accepted child was here on this session day. A row is a tick; taking it off deletes the row. Cleared with the child''s session row, so with the sign-up (C13).';
alter table public.club_camp_here enable row level security;
revoke all on public.club_camp_here from anon, authenticated;
grant select, insert, update, delete on public.club_camp_here to service_role;

-- ─── 3 · Health openings, recorded first (C12c, C24) ────────────────────────────────────────────────────────────────

create table if not exists public.club_camp_health_openings (
  id              uuid primary key default gen_random_uuid(),
  org_id          uuid not null references public.organizations(id) on delete cascade,
  event_id        uuid not null references public.club_events(id) on delete cascade,
  signup_id       uuid not null references public.club_camp_signups(id) on delete cascade,
  -- The child whose answer an instructor opened; null when club staff opened the whole sign-up's health answers.
  child_id        uuid references public.club_camp_children(id) on delete cascade,
  session_id      uuid references public.club_event_sessions(id) on delete set null,
  opened_by       uuid references auth.users(id) on delete set null,
  -- The name as it stood (the list outlives a renamed account).
  opened_by_name  text not null check (char_length(opened_by_name) between 1 and 160),
  opened_as       text not null check (opened_as in ('instructor', 'club')),
  opened_at       timestamptz not null default now(),
  -- An instructor's opening names its child. Its session may go later (the session's delete sets it null), so the rule cannot
  -- ask for it (second half, /review 2026-12-23: deleting a camp that held an instructor opening failed this check).
  constraint club_camp_health_openings_instructor check (opened_as = 'club' or child_id is not null)
);
-- A table made by the first run still has the old rule; replace it.
alter table public.club_camp_health_openings drop constraint if exists club_camp_health_openings_instructor;
alter table public.club_camp_health_openings add constraint club_camp_health_openings_instructor
  check (opened_as = 'club' or child_id is not null);
create index if not exists club_camp_health_openings_signup_idx on public.club_camp_health_openings (signup_id, opened_at);
create index if not exists club_camp_health_openings_org_idx on public.club_camp_health_openings (org_id);
create index if not exists club_camp_health_openings_event_idx on public.club_camp_health_openings (event_id);
create index if not exists club_camp_health_openings_child_idx on public.club_camp_health_openings (child_id) where child_id is not null;
create index if not exists club_camp_health_openings_session_idx on public.club_camp_health_openings (session_id) where session_id is not null;
create index if not exists club_camp_health_openings_by_idx on public.club_camp_health_openings (opened_by) where opened_by is not null;
comment on table public.club_camp_health_openings is
  'Each opening of a camp child''s health answers (C12c, mig 671): by the child''s instructor (one child, in their session''s window) or by club staff who read health answers (the whole sign-up). Written FIRST by club_camp_health_opened, and nothing shows if it can''t be. Listed on the sign-up for the club ("Health answers opened"); deleted with the sign-up. The lasting record is the org_audit_log line the same call writes (C24).';
alter table public.club_camp_health_openings enable row level security;
revoke all on public.club_camp_health_openings from anon, authenticated;
grant select, insert, update, delete on public.club_camp_health_openings to service_role;

-- The opening and its audit line, in one statement: both or neither (C12c fail-closed, C24's lasting record). The audit line
-- names the person, the time, the session and the sign-up's reference, never a child's name or an answer.
create or replace function public.club_camp_health_opened(
  p_org uuid, p_event uuid, p_signup uuid, p_child uuid, p_session uuid, p_user uuid, p_name text, p_as text
) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_ref text;
  v_session_name text;
  v_id uuid;
begin
  select s.ref into v_ref from public.club_camp_signups s where s.id = p_signup and s.org_id = p_org and s.event_id = p_event;
  if v_ref is null then raise exception 'club_camp_health_opened: no such sign-up' using errcode = 'P0002'; end if;
  if p_child is not null and not exists (select 1 from public.club_camp_children c where c.id = p_child and c.signup_id = p_signup) then
    raise exception 'club_camp_health_opened: the child is not on the sign-up' using errcode = 'P0002';
  end if;
  if p_session is not null then
    select x.name into v_session_name from public.club_event_sessions x where x.id = p_session and x.event_id = p_event;
  end if;
  insert into public.club_camp_health_openings (org_id, event_id, signup_id, child_id, session_id, opened_by, opened_by_name, opened_as)
    values (p_org, p_event, p_signup, p_child, p_session, p_user, left(coalesce(nullif(btrim(p_name), ''), 'Someone'), 160), p_as)
    returning id into v_id;
  insert into public.org_audit_log (org_id, actor_id, target_id, action, payload)
    values (p_org, p_user, p_event, 'camp_health_opened', jsonb_build_object(
      'eventId', p_event, 'signupRef', v_ref, 'sessionId', p_session, 'session', v_session_name, 'as', p_as));
  return v_id;
end $$;
revoke all on function public.club_camp_health_opened(uuid, uuid, uuid, uuid, uuid, uuid, text, text) from public, anon, authenticated;
grant execute on function public.club_camp_health_opened(uuid, uuid, uuid, uuid, uuid, uuid, text, text) to service_role;

-- ─── 4 · "An instructor may see this answer" (C20) ──────────────────────────────────────────────────────────────────

alter table public.club_form_questions add column if not exists instructor_sees boolean not null default false;
comment on column public.club_form_questions.instructor_sees is
  '"An instructor may see this answer" (Board Ready Stage 7 C12c, C20, mig 671): offered on a camp or clinic form only, off by default. A child''s instructor sees the answer from the day before their session to the day after: a Health one behind Health, each opening recorded first (club_camp_health_opened); any other one when the child''s name is tapped, unrecorded.';

-- ─── 5 · People: the camp role ──────────────────────────────────────────────────────────────────────────────────────

alter table public.club_helper_roles drop constraint if exists club_helper_roles_source_check;
alter table public.club_helper_roles add constraint club_helper_roles_source_check
  check (source in ('member', 'rep_seat', 'rep_invite', 'league_coach', 'club', 'camp'));
comment on column public.club_helper_roles.source is
  'Where the role came from: member, rep_seat, rep_invite, league_coach (each a saved copy of a seat the sync reads), club (a role the club added), or camp (mig 671: an Instructor or Helper line on a camp, source_key = club_camp_staff.id, seat camp_instructor | camp_helper; written and ended by the camp code, never by the People sync: it ends when the person is removed from the camp or the day after their last session).';

-- ─── 6 · The account door an instructor's Terms tick is kept under ──────────────────────────────────────────────────

alter table public.legal_acceptances drop constraint if exists legal_acceptances_door_check;
alter table public.legal_acceptances add constraint legal_acceptances_door_check check (door in (
  'signup', 'follow', 'coach_signup', 'registration', 'team_signup',
  'assistant_invite', 'league_coach_invite', 'staff_invite', 'family_accept',
  'sign_in_screen', 'purchase_window', 'fixture', 'camp_instructor_invite'
));

-- ─── 7 · The clean-up waits while money is owed back (second half, item 9; owner ruling 2026-12-21, Session 4 review call 1)
-- While a sign-up's record has a refund part still to send by hand, one on its way online (pending, or waiting on a clearing
-- payment or a dispute), or an open withdraw request, the 90-day clean-up keeps the sign-up: the names, the contact and the
-- club's Mark refunded door stay until it is settled. Its answers (health ones included), files, ticks, photo answer, Here ticks
-- and health-openings list still go on schedule. The next run after it is settled takes the sign-up as before.

create or replace function public.club_camp_owes_back(p_signup uuid)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists (
    select 1 from club_camp_records r
     where r.signup_id = p_signup
       and (exists (select 1 from club_camp_refunds f join club_camp_refund_parts p on p.refund_id = f.id
                     where f.record_id = r.id and p.status in ('pending', 'waiting', 'by_hand'))
            or exists (select 1 from club_camp_withdraw_requests w where w.record_id = r.id and w.state = 'open')));
$$;
revoke all on function public.club_camp_owes_back(uuid) from public, anon, authenticated;
grant execute on function public.club_camp_owes_back(uuid) to service_role;

-- What the clean-up would have taken with the sign-up, taken from a sign-up it keeps.
create or replace function public.club_camp_signup_clear_answers(p_signup uuid)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare v_sub uuid;
begin
  select submission_id into v_sub from club_camp_signups where id = p_signup;
  delete from club_form_answers where subject_table = 'club_camp_children'
     and subject_id in (select id from club_camp_children where signup_id = p_signup);
  delete from club_form_answer_clears where subject_table = 'club_camp_children'
     and subject_id in (select id from club_camp_children where signup_id = p_signup);
  delete from club_form_ticks where subject_table = 'club_camp_children'
     and subject_id in (select id from club_camp_children where signup_id = p_signup);
  delete from club_form_files where subject_table = 'club_camp_children'
     and subject_id in (select id from club_camp_children where signup_id = p_signup);
  delete from photo_answers where camp_child_id in (select id from club_camp_children where signup_id = p_signup);
  delete from club_camp_here where child_session_id in (
    select x.id from club_camp_child_sessions x join club_camp_children c on c.id = x.child_id where c.signup_id = p_signup);
  delete from club_camp_health_openings where signup_id = p_signup;
  if v_sub is not null then
    delete from club_form_answers where submission_id = v_sub;
    delete from club_form_files where submission_id = v_sub;
  end if;
  update club_camp_children set answers_cleared_at = now(), updated_at = now()
   where signup_id = p_signup and answers_cleared_at is null;
end $$;
revoke all on function public.club_camp_signup_clear_answers(uuid) from public, anon, authenticated;
grant execute on function public.club_camp_signup_clear_answers(uuid) to service_role;

-- 668's body with the wait added (▶ 671). The rest is unchanged.
CREATE OR REPLACE FUNCTION public.club_camp_sweep()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_today date := (now() at time zone 'America/Toronto')::date;
  v_removed int := 0; v_n int;
  r record;
  k record; -- not s: the loop query below uses s as a table alias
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
      -- ▶ 671: a sign-up owed money back stays; its answers and files go now, on schedule.
      for k in
        select su.id from club_camp_signups su
         where su.event_id = r.id and club_camp_owes_back(su.id)
           and exists (select 1 from club_camp_children c where c.signup_id = su.id and c.answers_cleared_at is null)
      loop
        perform club_camp_signup_clear_answers(k.id);
      end loop;
      -- The whole sign-up: 90 days after the camp's last day, 30 after a cancel not put back.
      delete from club_camp_signups su where su.event_id = r.id and not club_camp_owes_back(su.id);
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
    -- A child left in no session goes (their answers and files with them), then a sign-up left with no child (▶ 671: unless
    -- it is owed money back; the whole-camp step above takes it once settled).
    delete from club_camp_children c
     where c.event_id = r.id and not exists (select 1 from club_camp_child_sessions x where x.child_id = c.id);
    delete from club_camp_signups su
     where su.event_id = r.id and not exists (select 1 from club_camp_children c where c.signup_id = su.id)
       and not club_camp_owes_back(su.id);
    get diagnostics v_n = row_count;
    v_removed := v_removed + v_n;
  end loop;
  perform club_camp_names_clear(); -- ▶ 668 (C13): the names on money records, six years after the camp's year
  return v_removed;
end $function$;
revoke all on function public.club_camp_sweep() from public, anon, authenticated;
grant execute on function public.club_camp_sweep() to service_role;

commit;
