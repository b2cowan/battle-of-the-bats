-- 684_a_camp_family_changes_its_answers_and_a_whole_sign_up_is_declined.sql
--
-- Board Ready Stage 7 (camps and clinics), Camps answers Session 2 (owner rulings 2026-12-30, answers 1 and 6).
--
--   1 club_camp_family_answers: a family changes one child's answers, the sign-up's own, or the guardian's phone from Your sign-up, one
--     answer at a time (house league's club_form_family_answers, mig 518, for a camp's children: that one is fixed to
--     league_registrations). Until the end of the camp's last day, never on a cancelled camp, and only for a child still in a session
--     whose answers the clean-up hasn't removed. Files: a new one joins, the one it replaces is marked removed (its stored file goes on
--     mig 518's removal list) and its path is returned.
--     Every answer a family empties leaves its date (club_form_answer_clears), health or not: the club and the instructor are told on
--     the record, never by email (question 5). House league keeps the date of a health answer only.
--   2 guardian_phone_changed_at: the day the family changed the phone, for the same line on the club's record.
--   3 club_camp_decline_signup: "Decline the whole sign-up". Every child and session that can end ends first; then the freed spots are
--     offered on, so a brother or sister waiting is never offered a spot this press is about to take away. A row holding money stays
--     (question 4). p_rows is what the window named: anything else refuses the whole press (ES092), so nobody is declined unnamed.
--   4 The clean-up also removes the dates of whole-sign-up answers a family emptied (nothing wrote one for a camp before this).
--
-- Production: after 683. Additive: no row is changed by applying it.

begin;
set local lock_timeout = '15s';

alter table public.club_camp_signups add column if not exists guardian_phone_changed_at timestamptz;
comment on column public.club_camp_signups.guardian_phone_changed_at is
  'When the family last changed the guardian''s phone on Your sign-up (mig 684); null when it is as given at the sign-up.';
comment on table public.club_form_answer_clears is
  'An answer a family emptied on Your sign-up: only the fact and its date, for the club''s record (mig 518). House league: a health answer. A camp (mig 684): any answer. Goes with its question, its sign-up and its child, and with their answers at the clean-up.';

-- ─── 1 · A family's own change ──────────────────────────────────────────────────────────────────────────────────────
-- p_child: the child the answers are for, or null for the sign-up's own questions (and for the phone).
-- p_answers: [{ questionId, text | choiceIds | bool | date | fileId }] or { questionId, clear: true }; null or [] changes none.
-- p_phone: the new guardian phone; null leaves it (it is never emptied).
-- Refuses ES003 (the link no longer opens this sign-up), ES092 (detail 'cancelled', 'ended', 'cleared' or 'gone'), CF001 (the
-- question went, or is asked another way), CF003 (the file is no longer waiting). Returns the paths of the files it replaced or cleared.
create or replace function public.club_camp_family_answers(p_org uuid, p_signup uuid, p_version integer, p_child uuid, p_answers jsonb, p_phone text)
returns table (removed_path text)
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_e public.club_events%rowtype;
  v_su public.club_camp_signups%rowtype;
  v_form uuid; v_a jsonb; v_q record; v_old record; v_file uuid; v_n integer; v_paths text[] := '{}';
  v_table text := case when p_child is null then null else 'club_camp_children' end;
begin
  -- The camp's lock, then the sign-up's: the order every camp press takes, so the clean-up and a decline wait for this or it for them.
  select * into v_e from club_events e
   where e.id = (select s.event_id from club_camp_signups s where s.id = p_signup and s.org_id = p_org) for update;
  select * into v_su from club_camp_signups s where s.id = p_signup and s.org_id = p_org for update;
  if not found or v_su.link_version <> p_version then
    raise exception using errcode = 'ES003', message = 'club_event_signup_gone';
  end if;
  if v_e.cancelled_at is not null then
    raise exception using errcode = 'ES092', message = 'club_camp_answers_closed', detail = 'cancelled';
  end if;
  if v_e.ends_on < (now() at time zone 'America/Toronto')::date then
    raise exception using errcode = 'ES092', message = 'club_camp_answers_closed', detail = 'ended';
  end if;
  if not exists (
    select 1 from club_camp_children c join club_camp_child_sessions x on x.child_id = c.id
     where c.signup_id = p_signup and (p_child is null or c.id = p_child) and c.answers_cleared_at is null
       and x.state in ('review', 'accepted', 'waitlist', 'offered')) then
    raise exception using errcode = 'ES092', message = 'club_camp_answers_closed',
      detail = case when exists (select 1 from club_camp_children c where c.id = p_child and c.signup_id = p_signup and c.answers_cleared_at is not null)
                    then 'cleared' else 'gone' end;
  end if;

  if p_phone is not null and btrim(p_phone) is distinct from v_su.guardian_phone then
    update club_camp_signups set guardian_phone = btrim(p_phone), guardian_phone_changed_at = now(), updated_at = now() where id = p_signup;
  end if;

  if jsonb_array_length(coalesce(p_answers, '[]'::jsonb)) = 0 then return; end if;
  select s.form_id into v_form from club_form_submissions s where s.id = v_su.submission_id;
  if v_form is null then raise exception using errcode = 'CF001', message = 'club_form_question_gone'; end if;

  for v_a in select x from jsonb_array_elements(p_answers) x loop
    select q.id, q.asked into v_q from club_form_questions q
     where q.id = (v_a->>'questionId')::uuid and q.form_id = v_form and q.archived_at is null;
    if not found or v_q.asked <> (case when p_child is null then 'once' else 'per_subject' end) then
      raise exception using errcode = 'CF001', message = 'club_form_question_gone';
    end if;
    select a.id, a.file_id into v_old from club_form_answers a
     where a.question_id = v_q.id and a.submission_id = v_su.submission_id and a.subject_table is not distinct from v_table and a.subject_id is not distinct from p_child;
    v_file := nullif(v_a->>'fileId', '')::uuid;

    -- The file the answer held goes when the answer is cleared or points at another file; the family's own name for it goes too.
    if v_old.id is not null and v_old.file_id is not null and ((v_a->>'clear') = 'true' or v_file is distinct from v_old.file_id) then
      update club_form_files f set status = 'removed', removed_at = now(), file_name = 'removed' where f.id = v_old.file_id and f.status <> 'removed';
      v_paths := v_paths || array(select f.path from club_form_files f where f.id = v_old.file_id);
    end if;

    if (v_a->>'clear') = 'true' then
      if v_old.id is not null then
        delete from club_form_answers a where a.id = v_old.id;
        if p_child is null then
          insert into club_form_answer_clears (org_id, form_id, question_id, submission_id)
          values (p_org, v_form, v_q.id, v_su.submission_id)
          on conflict (question_id, submission_id) where subject_id is null do update set cleared_at = now();
        else
          insert into club_form_answer_clears (org_id, form_id, question_id, submission_id, subject_table, subject_id)
          values (p_org, v_form, v_q.id, v_su.submission_id, v_table, p_child)
          on conflict (question_id, subject_table, subject_id) where subject_id is not null do update set cleared_at = now();
        end if;
      end if;
      continue;
    end if;

    if v_file is not null and v_file is distinct from v_old.file_id then
      update club_form_files f set status = 'attached', attached_at = now(), submission_id = v_su.submission_id, subject_table = v_table, subject_id = p_child
       where f.id = v_file and f.form_id = v_form and f.question_id = v_q.id and f.status = 'pending';
      get diagnostics v_n = row_count;
      if v_n <> 1 then raise exception using errcode = 'CF003', message = 'club_form_file_gone'; end if;
    end if;

    if v_old.id is not null then
      update club_form_answers a set value_text = v.value_text, value_choice_ids = v.value_choice_ids, value_bool = v.value_bool,
             value_date = v.value_date, file_id = v.file_id, removed_at = null, updated_at = now()
        from club_form_answer_value(v_a) v where a.id = v_old.id
         -- The same answer again isn't a change: the club reads "Changed" from updated_at.
         and (a.removed_at is not null or (a.value_text, a.value_choice_ids, a.value_bool, a.value_date, a.file_id)
              is distinct from (v.value_text, v.value_choice_ids, v.value_bool, v.value_date, v.file_id));
    else
      insert into club_form_answers (org_id, form_id, question_id, submission_id, subject_table, subject_id,
                                     value_text, value_choice_ids, value_bool, value_date, file_id)
      select p_org, v_form, v_q.id, v_su.submission_id, v_table, p_child,
             v.value_text, v.value_choice_ids, v.value_bool, v.value_date, v.file_id
        from club_form_answer_value(v_a) v;
    end if;
  end loop;

  return query select unnest(v_paths);
end $$;
revoke all on function public.club_camp_family_answers(uuid, uuid, integer, uuid, jsonb, text) from public, anon, authenticated;
grant execute on function public.club_camp_family_answers(uuid, uuid, integer, uuid, jsonb, text) to service_role;

-- ─── 3 · Decline the whole sign-up ──────────────────────────────────────────────────────────────────────────────────
-- Each row by the rule its own press has (lib/club-camp-signup.ts `campDeclineAll` names the same rows in the window: change both):
--   review: until the camp ends · accepted, waitlist, offered: before the session starts · accepted, still owing, in a session that has
--   started: comes off as Take off does (taken_off) · a row holding money (a bank payment clearing included), and one in a cancelled
--   session or camp, stays.
-- A family on the payment page right now refuses the press (ES096 'open', the money guard); the server closes an idle page first.
-- Refuses ES092 when the rows that can end aren't exactly p_rows. Returns { ended: [ids], offered: [ids], fee: an accepted child's fee
-- is no longer owed }.
create or replace function public.club_camp_decline_signup(p_org uuid, p_event uuid, p_signup uuid, p_user uuid, p_rows uuid[])
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_e public.club_events%rowtype;
  v_r record; v_today date := (now() at time zone 'America/Toronto')::date; v_sid uuid;
  v_ended uuid[] := '{}'; v_off boolean; v_fee boolean := false; v_offered uuid[] := '{}';
  v_freed uuid[] := '{}'; -- the sessions a spot came free in
begin
  select * into v_e from club_events e where e.id = p_event and e.org_id = p_org and e.kind in ('camp', 'clinic') for update;
  if not found then raise exception using errcode = 'ES092', message = 'club_camp_row_gone', detail = 'gone'; end if;
  perform 1 from club_camp_signups s where s.id = p_signup and s.event_id = p_event and s.org_id = p_org for update;
  if not found then raise exception using errcode = 'ES092', message = 'club_camp_row_gone', detail = 'gone'; end if;

  -- The last in a line first: closing the gap behind it never moves a place still to be read.
  for v_r in
    select c.id, c.session_id, c.state, c.waitlist_position, coalesce(m.owed_cents, 0) as owed, now() >= club_camp_session_starts_at(s) as started
      from club_camp_child_sessions c join club_event_sessions s on s.id = c.session_id
      left join club_camp_money(p_event, p_signup) m on m.row_id = c.id
     where c.signup_id = p_signup and c.state in ('review', 'accepted', 'waitlist', 'offered')
       and v_e.cancelled_at is null and s.cancelled_at is null and coalesce(m.held_cents, 0) = 0
     order by c.waitlist_position desc nulls last, c.id
     for update of c
  loop
    v_off := v_r.started and v_r.state = 'accepted' and v_r.owed > 0;
    if not (v_off or (v_e.ends_on >= v_today and (v_r.state = 'review' or not v_r.started))) then continue; end if;
    update club_camp_child_sessions
       set state = 'declined', taken_off = v_off, waitlist_position = null, offer_until = null, decided_at = now(), decided_by = p_user,
           ended_at = now(), ended_by = 'club', updated_at = now()
     where id = v_r.id;
    if v_r.state = 'waitlist' then perform club_camp_waitlist_close_gap(v_r.session_id, v_r.waitlist_position); end if;
    if v_r.state <> 'waitlist' then v_freed := v_freed || v_r.session_id; end if;
    v_fee := v_fee or (v_r.state = 'accepted' and v_r.owed > 0);
    v_ended := v_ended || v_r.id;
  end loop;

  if cardinality(v_ended) = 0 or not (v_ended <@ p_rows and p_rows <@ v_ended) then
    raise exception using errcode = 'ES092', message = 'club_camp_wrong_state', detail = 'changed';
  end if;

  -- Only now the spots, by Decline's own rule: with the switch on the next child in line is offered; with it off the spot is the club's
  -- to offer, an ended offer's too. A started session offers nothing.
  for v_sid in select distinct x from unnest(v_freed) x order by x loop
    v_offered := v_offered || club_camp_spot_freed(v_sid, false);
  end loop;

  perform club_camp_requests_settle(r.id, array(select l.id from club_camp_record_lines l where l.child_session_id = any(v_ended)), p_user, null)
     from club_camp_records r where r.signup_id = p_signup;
  return jsonb_build_object('ended', to_jsonb(v_ended), 'offered', to_jsonb(v_offered), 'fee', v_fee);
end $$;
revoke all on function public.club_camp_decline_signup(uuid, uuid, uuid, uuid, uuid[]) from public, anon, authenticated;
grant execute on function public.club_camp_decline_signup(uuid, uuid, uuid, uuid, uuid[]) to service_role;

-- ─── 4 · The clean-up takes the dates of the sign-up's own emptied answers too ──────────────────────────────────────
-- 666's and 677's functions, unchanged but for the ▶ 684 line in each.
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
    delete from club_form_answer_clears where submission_id = v_sub and subject_id is null; -- ▶ 684
    delete from club_form_files where submission_id = v_sub and subject_id is null;
  end if;
end $$;
revoke all on function public.club_camp_child_clear_if_out(uuid) from public, anon, authenticated;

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
    delete from club_form_answer_clears where submission_id = v_sub; -- ▶ 684
    delete from club_form_files where submission_id = v_sub;
  end if;
  update club_camp_children set answers_cleared_at = now(), updated_at = now()
   where signup_id = p_signup and answers_cleared_at is null;
  -- 677: the guardian's phone goes with the answers (it was for reaching them during the camp).
  update club_camp_signups set guardian_phone = null, guardian_phone_cleared_at = now(), updated_at = now()
   where id = p_signup and guardian_phone is not null;
end $$;
revoke all on function public.club_camp_signup_clear_answers(uuid) from public, anon, authenticated;
grant execute on function public.club_camp_signup_clear_answers(uuid) to service_role;

commit;

notify pgrst, 'reload schema';
