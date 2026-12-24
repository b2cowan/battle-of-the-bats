-- 677_a_kept_camp_sign_up_loses_its_phone_and_a_reminder_goes_once.sql
--
-- Board Ready Stage 7 (camps and clinics), Session 6 step 1: the owner rulings of 2026-12-23 that need the database (build prompt
-- docs/projects/active/BOARD_READY_STAGE7_CAMPS_BUILD_PROMPT.md, "Owner questions, RULED" 2 and 5).
--
--   club_camp_signups          NEW column guardian_phone_cleared_at. When the clean-up keeps a sign-up because it is owed money
--                              back, the guardian's phone now goes with the answers (/legal O-2). The CHECK that an online
--                              sign-up holds a phone (666) now also takes one whose phone was cleared; without that the
--                              clean-up itself would fail.
--   club_camp_signup_clear_answers  RE-DEFINED from 671: clears the phone too.
--   club_camp_sweep            RE-DEFINED from 671: asks every kept sign-up on the clean-up day, and keeps a declined child's line
--                              while the sign-up is owed money back (30 days after a decline it went, and with it the only row
--                              the club opens Mark refunded from). The child's answers still go on day 30, with their Here ticks,
--                              and the phone when no other child is left. The same for a child put back in line after an unsent refund.
--   club_camp_refund_open      RE-DEFINED from 669: a take-off or cancel refund closes the open request to withdraw it settles.
--   club_events                NEW column rest_reminded_on: the day a camp's Send a reminder was last claimed. The press claims
--                              it before it sends, so two presses in the same moment send once.
--
-- No data write. The functions are invisible to the drift check (MANUAL_PROD_STEPS.json). ORDER on production: after
-- 666, 668, 669 and 671, before any promote carrying the Session 6 camps code. Re-runnable (but re-running 669 or 671 after this
-- puts the old functions back: run this again after either).

begin;
set local lock_timeout = '15s';

alter table public.club_camp_signups add column if not exists guardian_phone_cleared_at timestamptz;
comment on column public.club_camp_signups.guardian_phone_cleared_at is
  'When the clean-up removed the guardian''s phone from a sign-up it keeps because money is owed back (mig 677); null otherwise.';
comment on column public.club_camp_signups.guardian_phone is
  'The guardian''s phone (C6): required on a family''s sign-up, for the camp''s staff to reach them during the camp. Seen by club staff who open Events and, behind one tap, the child''s instructor. Goes with the sign-up, or with its answers when the sign-up is kept because money is owed back (mig 677).';
alter table public.club_camp_signups drop constraint if exists club_camp_signups_phone_online;
alter table public.club_camp_signups add constraint club_camp_signups_phone_online
  check (added_by_club or guardian_phone is not null or guardian_phone_cleared_at is not null);

alter table public.club_events add column if not exists rest_reminded_on date;
comment on column public.club_events.rest_reminded_on is
  'A camp or clinic: the day its "Send a reminder" (families still owing the rest) was last claimed (mig 677). The press claims the day before it sends, so two presses in the same moment send once; a send that reached nobody gives the day back.';

-- What the clean-up would have taken with the sign-up, taken from a sign-up it keeps. 671's body with the phone added (▶ 677).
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
  -- ▶ 677: the guardian's phone goes with the answers (it was for reaching them during the camp).
  update club_camp_signups set guardian_phone = null, guardian_phone_cleared_at = now(), updated_at = now()
   where id = p_signup and guardian_phone is not null;
end $$;
revoke all on function public.club_camp_signup_clear_answers(uuid) from public, anon, authenticated;
grant execute on function public.club_camp_signup_clear_answers(uuid) to service_role;

-- 669's body with one change (▶ 677): Refund with "take them off", or the camp's cancel, answers the family's open request for those
-- sessions. It stayed open, and the only answer left was Say no, which tells a refunded family the club refused (/review 2026-12-24).
create or replace function public.club_camp_refund_open(p_org uuid, p_record uuid, p_lines uuid[], p_amount integer, p_reason text,
  p_off boolean, p_request uuid, p_actor uuid, p_actor_name text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_r public.club_camp_records%rowtype; v_f public.club_camp_refunds%rowtype; v_held int; v_left int; v_pay record; v_take int; v_id uuid;
  v_parts uuid[] := '{}'; v_c record; v_offered uuid[] := '{}'; v_more uuid[]; v_fee boolean := p_reason = 'cancel'; v_n int;
begin
  if p_reason not in ('withdraw', 'take_off', 'part', 'cancel') then raise exception 'club_camp_refund_open: unknown reason'; end if;
  select * into v_r from club_camp_records where id = p_record and org_id = p_org;
  if not found then raise exception using errcode = 'ES003', message = 'club_event_signup_gone'; end if;
  v_r := club_camp_record_lock(p_record);
  update club_camp_payments set state = 'expired', updated_at = now() where record_id = p_record and state = 'open' and open_until <= now();
  if exists (select 1 from club_camp_payments p where p.record_id = p_record and p.state = 'open') then
    raise exception using errcode = 'ES098', message = 'club_camp_page_open';
  end if;
  select count(*)::int into v_n from club_camp_record_lines l where l.record_id = p_record and l.id = any(p_lines);
  if v_n <> cardinality(p_lines) or v_n = 0 then raise exception using errcode = 'ES003', message = 'club_event_signup_gone'; end if;
  perform club_camp_lines_refresh(p_record);
  select coalesce(sum(h.room_cents), 0)::int into v_held from club_camp_held_by_payment(p_record, p_lines) h;
  if p_amount is not null and (p_amount < 0 or p_amount > v_held or (p_amount = 0 and not p_off)) then
    raise exception using errcode = 'ES097', message = 'club_camp_refund_too_much', detail = v_held::text;
  end if;
  v_left := coalesce(p_amount, v_held);
  if v_left > 0 then
    insert into club_camp_refunds(org_id, record_id, request_id, reason, amount_cents, owed_again, by_user, by_name)
    values (p_org, p_record, p_request, p_reason, v_left, p_reason = 'cancel', p_actor, left(nullif(btrim(coalesce(p_actor_name, '')), ''), 120)) returning * into v_f;
    for v_pay in select p.id, sum(h.room_cents)::int as room from club_camp_held_by_payment(p_record, p_lines) h join club_camp_payments p on p.id = h.payment_id
                  group by p.id, p.state, p.paid_on, p.created_at order by (p.state = 'clearing') desc, p.paid_on desc nulls first, p.created_at desc loop
      exit when v_left <= 0;
      v_take := least(v_left, v_pay.room);
      v_id := club_camp_refund_part_make(v_f, v_pay.id, p_lines, v_take, v_fee, null);
      v_parts := v_parts || v_id;
      v_left := v_left - v_take;
    end loop;
    update club_camp_refunds set fee_cents = (select coalesce(sum(t.fee_cents), 0) from club_camp_refund_parts t where t.refund_id = v_f.id) where id = v_f.id;
  end if;
  if p_off then
    perform set_config('flhq.camp_child_off', 'on', true); -- what they still hold after this is the club's to keep
    update club_camp_record_lines set closed_at = now() where id = any(p_lines);
    for v_c in select c.id, c.child_id, c.session_id, c.state, c.waitlist_position from club_camp_child_sessions c join club_camp_record_lines l on l.child_session_id = c.id
                where l.id = any(p_lines) and c.state in ('review', 'accepted', 'waitlist', 'offered') order by c.id for update of c loop
      update club_camp_child_sessions
         set state = case when p_reason = 'withdraw' then 'withdrawn' else 'declined' end, waitlist_position = null, offer_until = null, ended_at = now(),
             ended_by = case when p_reason = 'withdraw' then 'family' else 'club' end, decided_at = now(), decided_by = p_actor, updated_at = now()
       where id = v_c.id;
      if v_c.state = 'waitlist' then perform club_camp_waitlist_close_gap(v_c.session_id, v_c.waitlist_position); end if;
      if v_c.state in ('review', 'accepted', 'offered') then
        v_more := club_camp_spot_freed(v_c.session_id, v_c.state = 'offered');
        v_offered := v_offered || v_more;
      end if;
      if p_reason = 'withdraw' then perform club_camp_child_clear_if_out(v_c.child_id); end if;
    end loop;
    perform set_config('flhq.camp_child_off', 'off', true);
  end if;
  if p_request is not null then
    update club_camp_withdraw_requests set state = 'done', answered_at = now(), answered_by = p_actor, answered_by_name = left(btrim(coalesce(p_actor_name, '')), 120)
     where id = p_request and record_id = p_record and state = 'open';
    -- The family took it back (or another press answered it) while this one ran: nothing of this refund stands.
    if not found then raise exception using errcode = 'ES092', message = 'club_camp_wrong_state', detail = 'answered'; end if;
  elsif p_off or p_reason = 'cancel' then
    -- ▶ 677: a request to withdraw this refund already settles is answered by it.
    update club_camp_withdraw_requests set state = 'done', answered_at = now(), answered_by = p_actor, answered_by_name = left(nullif(btrim(coalesce(p_actor_name, '')), ''), 120)
     where record_id = p_record and state = 'open' and line_ids <@ p_lines;
  end if;
  return jsonb_build_object('refundId', v_f.id, 'offered', to_jsonb(v_offered), 'parts',
    (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'status', t.status) order by t.created_at, t.id), '[]'::jsonb) from club_camp_refund_parts t where t.id = any(v_parts)));
end $$;
revoke all on function public.club_camp_refund_open(uuid, uuid, uuid[], integer, text, boolean, uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.club_camp_refund_open(uuid, uuid, uuid[], integer, text, boolean, uuid, uuid, text) to service_role;

-- 671's body with the ▶ 677 changes. The rest is unchanged.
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
      -- ▶ 671: a sign-up owed money back stays; its answers and files go now, on schedule (▶ 677: and its guardian phone, so
      -- every kept sign-up is asked, not only one with a child's answers still there; a second run changes nothing).
      for k in
        select su.id from club_camp_signups su
         where su.event_id = r.id and club_camp_owes_back(su.id)
      loop
        perform club_camp_signup_clear_answers(k.id);
      end loop;
      -- The whole sign-up: 90 days after the camp's last day, 30 after a cancel not put back.
      delete from club_camp_signups su where su.event_id = r.id and not club_camp_owes_back(su.id);
      get diagnostics v_n = row_count;
      v_removed := v_removed + v_n;
      continue;
    end if;
    -- A club's decline, 30 days after it. ▶ 677: not while its sign-up is owed money back. The Sign-ups list is these rows, so
    -- without one the club could no longer reach Mark refunded. The child's answers and files still go on that day.
    for k in
      select distinct x.child_id from club_camp_child_sessions x join club_camp_children c on c.id = x.child_id
       where x.event_id = r.id and x.state = 'declined' and (x.ended_at at time zone 'America/Toronto')::date + 30 <= v_today
         and c.answers_cleared_at is null and club_camp_owes_back(x.signup_id)
    loop
      perform club_camp_child_clear_if_out(k.child_id);
    end loop;
    delete from club_camp_child_sessions
     where event_id = r.id and state = 'declined' and (ended_at at time zone 'America/Toronto')::date + 30 <= v_today
       and not club_camp_owes_back(signup_id);
    -- A child never placed (still waiting, or an offer not kept), 30 days after the camp's last day.
    if r.ends_on + 30 <= v_today then
      delete from club_camp_child_sessions where event_id = r.id and state in ('waitlist', 'lapsed') and not club_camp_owes_back(signup_id);
      -- ▶ 677: the same for a child put back in line after a refund the club never sent. Their row is the club's only door to
      -- that refund, so it stays, ended as a decline, and their answers go today.
      for k in
        select distinct x.child_id from club_camp_child_sessions x where x.event_id = r.id and x.state in ('waitlist', 'lapsed')
      loop
        update club_camp_child_sessions
           set state = 'declined', waitlist_position = null, waitlist_since = null, ended_at = coalesce(ended_at, now()),
               ended_by = coalesce(ended_by, 'club'), updated_at = now()
         where child_id = k.child_id and state in ('waitlist', 'lapsed');
        perform club_camp_child_clear_if_out(k.child_id);
      end loop;
    end if;
    -- ▶ 677: what used to go with a declined row goes on the same day when the row is kept: its Here ticks, the health-openings
    -- list of a child with nothing else, and the guardian's phone once every child on the sign-up is one of these.
    delete from club_camp_here h using club_camp_child_sessions x
     where x.id = h.child_session_id and x.event_id = r.id and x.state = 'declined'
       and (x.ended_at at time zone 'America/Toronto')::date + 30 <= v_today;
    delete from club_camp_health_openings h
     where h.event_id = r.id and h.child_id is not null
       and not exists (select 1 from club_camp_child_sessions x where x.child_id = h.child_id
                        and not (x.state = 'declined' and (x.ended_at at time zone 'America/Toronto')::date + 30 <= v_today));
    update club_camp_signups su set guardian_phone = null, guardian_phone_cleared_at = now(), updated_at = now()
     where su.event_id = r.id and su.guardian_phone is not null and club_camp_owes_back(su.id)
       and exists (select 1 from club_camp_child_sessions x where x.signup_id = su.id)
       and not exists (select 1 from club_camp_child_sessions x where x.signup_id = su.id
                        and not (x.state = 'declined' and (x.ended_at at time zone 'America/Toronto')::date + 30 <= v_today));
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
