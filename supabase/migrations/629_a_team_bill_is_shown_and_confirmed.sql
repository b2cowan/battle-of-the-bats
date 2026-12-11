-- 629_a_team_bill_is_shown_and_confirmed.sql
--
-- Board Ready Stage 5 Part 5 Session 3, part 2a: the team's bill is shown before Send and confirmed by the club
-- (docs/projects/active/BOARD_READY_STAGE5_P5_BUILD_PROMPT.md Session 3 part 2; BOARD_READY_PLAN.md Stage 5 asks 67 to 75,
-- ruled 2026-12-11, all A; drawing BOARD_READY_STAGE5_P5_S3P2_DRAWINGS.html).
--
-- 1. Teams pay by (ask 72): never after Sign up by (or, with no Sign up by, the event's first day). A blank day is the Sign up by
--    day, else the event's first day (628 read a blank as the event's day, which is after sign-ups close).
-- 2. "We've sent it" for a team's bill: team_sent_at / _on / _method / _reference / _by / _by_name on the bill (the coach's press
--    is part 2b; the club reads it now: Coming due's Sent band, the bill window's "Team says paid"). Only on a team's bill.
-- 3. club_event_team_list_set (628's, re-created): the bill's due day follows (1); the bill keeps the sender's name
--    (team_billed_by_name: the bill document's "Contact", never an email; contact_name/_email stay a family's pair); a send refuses a refund policy that changed since the page (ES015) and an event
--    that moved since the page (ES016), as a family's sign-up does (mig 594). A bill already sent keeps its day (ask 73).
-- 4. club_event_payment_received / _undo (584's, re-created): a team's bill is confirmed ON THE BILL (ask 69, the whole bill;
--    ask 70, filed or not), even after the 90-day clean-up deleted its list (the list's signup_id goes null; a family's still
--    needs its sign-up: ES033). The club's two lines read "{event}, {day}, {team}". The team's book gets one line, money out,
--    the whole bill, no tax split (/accounting Dec 9); Undo voids all three, never deletes. club_event_payment_marks.team_entry_id
--    keeps the team's line.
--
-- Additive: a family's payment reads and confirms as before.

begin;
set local lock_timeout = '15s';

-- ─── 1 · Teams pay by: never after sign-ups close ──────────────────────────────────────────────────────────────────────

-- /review 2a: a trigger that brings the day back to the close, never a CHECK. A CHECK turned a Move (club_event_move changes
-- starts_on only) or a closing day moved earlier into a raw 23514; the window itself refuses a day after the close (ask 72).
create or replace function public.club_events_teams_pay_by_fits() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  if new.teams_pay_by is not null and new.teams_pay_by > coalesce(new.signup_closes_on, new.starts_on) then
    new.teams_pay_by := coalesce(new.signup_closes_on, new.starts_on);
  end if;
  return new;
end $$;
revoke execute on function public.club_events_teams_pay_by_fits() from public, anon, authenticated;
alter table public.club_events drop constraint if exists club_events_teams_pay_by_by_close;
drop trigger if exists club_events_teams_pay_by_fits on public.club_events;
create trigger club_events_teams_pay_by_fits before insert or update of teams_pay_by, signup_closes_on, starts_on
  on public.club_events for each row execute function public.club_events_teams_pay_by_fits();
-- A day already saved past the close is brought back to it (the trigger fires on this update), never dropped.
update public.club_events set teams_pay_by = teams_pay_by
 where teams_pay_by is not null and teams_pay_by > coalesce(signup_closes_on, starts_on);
comment on column public.club_events.teams_pay_by is
  'The day a team''s bill for this event is due (ruling 35/38, ask 72). Blank = the Sign up by day, else the event''s first day. Never after Sign up by: trigger club_events_teams_pay_by_fits brings a later day back to the close (a Move, a closing day moved earlier). A bill already sent keeps the day it was sent with (ask 73). Teams pay the club by hand: "We''ve sent it", then the club confirms.';

-- ─── 2 · We've sent it, on the bill ─────────────────────────────────────────────────────────────────────────────────────

alter table public.club_event_payments add column if not exists team_sent_at timestamptz;
alter table public.club_event_payments add column if not exists team_sent_on date;
alter table public.club_event_payments add column if not exists team_sent_method text;
alter table public.club_event_payments add column if not exists team_sent_reference text;
alter table public.club_event_payments add column if not exists team_sent_by uuid references auth.users(id) on delete set null;
alter table public.club_event_payments add column if not exists team_sent_by_name text;
alter table public.club_event_payments add column if not exists team_billed_by_name text;
alter table public.club_event_payments drop constraint if exists club_event_payments_team_billed_by_name_check;
alter table public.club_event_payments add constraint club_event_payments_team_billed_by_name_check
  check (team_billed_by_name is null or (team_name is not null and char_length(btrim(team_billed_by_name)) between 1 and 120));

alter table public.club_event_payments drop constraint if exists club_event_payments_team_sent_shape;
alter table public.club_event_payments add constraint club_event_payments_team_sent_shape check (
  (team_sent_at is null and team_sent_on is null and team_sent_method is null and team_sent_reference is null
     and team_sent_by is null and team_sent_by_name is null)
  or (team_name is not null and team_sent_at is not null and team_sent_on is not null
      and team_sent_method in ('etransfer', 'cash', 'cheque', 'other')
      and (team_sent_reference is null or char_length(team_sent_reference) between 1 and 60)
      and (team_sent_by_name is null or char_length(btrim(team_sent_by_name)) between 1 and 120))
);

comment on column public.club_event_payments.team_sent_at is
  'A team''s bill (mig 629): when one of the team''s money people pressed We''ve sent it (part 2b). Writes nothing to any book: the club''s Confirm received does. Null on a family''s payment.';
comment on column public.club_event_payments.team_sent_on is 'A team''s bill: the day the team says it sent the money.';
comment on column public.club_event_payments.team_sent_method is 'A team''s bill: how the team says it sent it (etransfer | cash | cheque | other).';
comment on column public.club_event_payments.team_sent_reference is 'A team''s bill: the e-transfer reference or cheque number the team gave (never a person''s name; the hint says so).';
comment on column public.club_event_payments.team_sent_by is 'A team''s bill: who pressed We''ve sent it.';
comment on column public.club_event_payments.team_billed_by_name is
  'A team''s bill (mig 629): the head coach who sent the list and so made the bill, as named then (the bill''s "Contact"; the list and its sender go with the 90-day clean-up, the bill keeps this).';
comment on column public.club_event_payments.team_sent_by_name is 'A team''s bill: their name as it was (the bill window''s "Sam Ortiz told you"; the receipt''s contact once paid).';

alter table public.club_event_payment_marks add column if not exists team_entry_id uuid references public.accounting_entries(id) on delete set null;
comment on column public.club_event_payment_marks.team_entry_id is
  'A team''s bill (mig 629): the one line Confirm received wrote in the TEAM''s book (money out, the whole bill, no tax split). Voided with the club''s two on Undo.';

-- ─── 3 · The one locked write of a team's list (628's), with the page's figures checked ─────────────────────────────────

create or replace function public.club_event_team_list_set(
  p_org uuid, p_event uuid, p_team uuid, p_team_name text, p_act text, p_people jsonb, p_answers jsonb,
  p_by uuid, p_by_name text, p_head boolean, p_bill jsonb default null
)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_event public.club_events%rowtype;
  v_s public.club_event_signups%rowtype;
  v_n int := jsonb_array_length(coalesce(p_people, '[]'::jsonb));
  v_p jsonb; v_pos int := 0; v_person uuid; v_left int; v_mine int; v_q text; v_ref text;
  v_form uuid;
  v_today date := (now() at time zone 'America/Toronto')::date;
  v_adults int; v_children int; v_ua int; v_uc int; v_total int := 0;
  v_reg boolean := false; v_from date; v_number text; v_class text; v_bp int; v_tax_name text; v_tax int := 0;
  v_policy text; v_seller text; v_own text;
begin
  if p_act not in ('save', 'send', 'not_coming') then raise exception 'club_event_team_list_set: act'; end if;
  if v_n > 150 then raise exception using errcode = 'ES064', message = 'club_event_team_list_too_long'; end if;

  select * into v_event from club_events e where e.id = p_event and e.org_id = p_org for update;
  if not found or not v_event.signups_on or v_event.who_signs_up = 'family' or v_event.cancelled_at is not null
     or now() >= club_event_signups_close_at(v_event)
     or not exists (select 1 from club_event_listings l where l.event_id = p_event and l.scope = 'rep'
                     and (l.rep_team_id is null or l.rep_team_id = p_team))
     or not exists (select 1 from rep_teams t where t.id = p_team and t.org_id = p_org) then
    raise exception using errcode = 'ES061', message = 'club_event_team_lists_closed';
  end if;

  select * into v_s from club_event_signups s where s.event_id = p_event and s.kind = 'team' and s.rep_team_id = p_team for update;
  if not found then
    loop
      v_ref := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
      exit when not exists (select 1 from club_event_signups s where s.event_id = p_event and s.ref = v_ref)
            and not exists (select 1 from club_event_payments m where m.org_id = p_org and m.ref = v_ref);
    end loop;
    insert into club_event_signups (org_id, event_id, ref, kind, rep_team_id, team_name, state)
    values (p_org, p_event, v_ref, 'team', p_team, btrim(p_team_name), 'saved')
    returning * into v_s;
  end if;

  if not coalesce(p_head, false) and (p_act <> 'save' or v_s.state in ('coming', 'not_coming')) then
    raise exception using errcode = 'ES066', message = 'club_event_team_list_head_coach';
  end if;

  -- A billed list does not change here yet (part 3 brings "adds raise the bill, take-offs ask the club").
  if exists (select 1 from club_event_payments m where m.signup_id = v_s.id) then
    raise exception using errcode = 'ES067', message = 'club_event_team_list_billed';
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

  -- ▶ 629: the event the head coach read is the event they send to (a family's ES016, mig 594): a move between the page and the
  -- press is refused, nothing written.
  if p_act = 'send' and v_s.state <> 'coming' and p_bill ? 'expectWhen'
     and p_bill->>'expectWhen' is distinct from club_event_when_stamp(v_event) then
    raise exception using errcode = 'ES016', message = 'club_event_moved';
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

    -- 628: a priced event bills the team once, in the same lock, at the prices and the tax of today (a family's way). Only the
    -- head coach's FIRST SEND bills: a save, or a send repeated, of a list already sent never makes a bill.
    if p_act = 'send' and v_s.state <> 'coming' and v_event.price_kind <> 'free' then
      select count(*) filter (where not is_child), count(*) filter (where is_child)
        into v_adults, v_children from club_event_signup_people where signup_id = v_s.id and coming;
      v_ua := case when v_event.price_kind = 'one' then v_event.price_cents else v_event.price_adult_cents end;
      v_uc := case when v_event.price_kind = 'one' then v_event.price_cents else v_event.price_child_cents end;
      v_total := v_adults * v_ua + v_children * v_uc;
      if v_total > 0 then
        select r.policy into v_policy from club_refund_policies r where r.org_id = p_org;
        if v_policy is not null and coalesce((p_bill->>'useEventWords')::boolean, false) then
          select w.words into v_own from club_refund_source_words w where w.org_id = p_org and w.source = 'event';
          v_policy := coalesce(v_own, v_policy);
        end if;
        select s.gst_hst_registered, s.gst_hst_registered_from, s.gst_hst_number into v_reg, v_from, v_number
          from club_sponsorship_settings s where s.org_id = p_org;
        v_reg := coalesce(v_reg, false) and v_from is not null and v_from <= v_today;
        v_class := case when not v_reg then 'none' when v_event.tax_class = 'taxable' then 'taxable' else 'exempt' end;
        if v_class = 'taxable' then
          v_bp := nullif(p_bill->>'taxRateBp', '')::int;
          v_tax_name := p_bill->>'taxName';
          if v_bp is null or v_bp < 1 or coalesce(v_tax_name, '') not in ('GST', 'HST') then
            raise exception using errcode = 'ES013', message = 'club_event_not_ready', detail = 'tax';
          end if;
          v_tax := club_event_tax_inside(v_total, v_bp);
        end if;
        if v_policy is null then raise exception using errcode = 'ES013', message = 'club_event_not_ready', detail = 'policy'; end if;
        if nullif(btrim(v_event.how_to_pay), '') is null then
          raise exception using errcode = 'ES013', message = 'club_event_not_ready', detail = 'how_to_pay';
        end if;
        -- ▶ 629: the refund words the head coach read are the words the bill keeps (a family's ES015, mig 594).
        if p_bill ? 'expectPolicy'
           and btrim(coalesce(p_bill->>'expectPolicy', ''), E' \t\r\n') is distinct from btrim(v_policy, E' \t\r\n') then
          raise exception using errcode = 'ES015', message = 'club_event_refund_words_changed';
        end if;
        select o.name into v_seller from organizations o where o.id = p_org;
      end if;
    end if;
    -- What the page showed is checked whatever the total is now (a price that went to Free between the page and the send is
    -- refused too, as a family's is: mig 594 checks it outside the priced branch).
    if p_act = 'send' and v_s.state <> 'coming' and p_bill ? 'expectTotal' and (nullif(p_bill->>'expectTotal', '')::int is distinct from v_total
                                                      or coalesce(nullif(p_bill->>'expectTax', '')::int, 0) <> v_tax) then
      raise exception using errcode = 'ES014', message = 'club_event_price_changed';
    end if;

    update club_event_signups set state = 'coming', ended_at = null, team_name = btrim(p_team_name),
           sent_at = coalesce(sent_at, now()), sent_by = coalesce(p_by, sent_by),
           sent_by_name = coalesce(nullif(btrim(p_by_name), ''), sent_by_name),
           contact_name = coalesce(nullif(btrim(p_by_name), ''), contact_name), updated_at = now()
     where id = v_s.id;

    if v_total > 0 then
      insert into club_event_payments (org_id, event_id, signup_id, event_name, event_starts_on, ref, contact_name, contact_email,
        price_kind, adult_count, child_count, adult_cents, child_cents, total_cents,
        tax_class, tax_name, tax_rate_bp, tax_cents, tax_number, seller_name, refund_policy, refund_fixed_line, how_to_pay, held_until,
        rep_team_id, team_name, due_on, team_billed_by_name)
      values (p_org, p_event, v_s.id, v_event.name, v_event.starts_on, v_s.ref,
        null, null,
        v_event.price_kind, v_adults, v_children, v_ua, v_uc, v_total,
        v_class, v_tax_name, v_bp, v_tax, case when v_class = 'none' then null else v_number end, v_seller, v_policy,
        nullif(left(btrim(coalesce(p_bill->>'fixedLine', '')), 400), ''), btrim(v_event.how_to_pay), timestamptz '2999-12-31 00:00:00+00',
        -- ▶ 629 (ask 72): blank Teams pay by = the Sign up by day, else the event's first day. Fixed here: a later change of the
        -- field never moves a bill already sent (ask 73).
        p_team, btrim(p_team_name), coalesce(v_event.teams_pay_by, v_event.signup_closes_on, v_event.starts_on),
        -- ▶ 629: the head coach who sent it (the document's "Contact"; the list and its sender go with the clean-up).
        nullif(left(btrim(coalesce(p_by_name, '')), 120), ''));
    end if;
  else
    update club_event_signups set state = 'saved', ended_at = null, team_name = btrim(p_team_name), updated_at = now()
     where id = v_s.id;
  end if;
  return v_s.id;
end $$;
revoke all on function public.club_event_team_list_set(uuid, uuid, uuid, text, text, jsonb, jsonb, uuid, text, boolean, jsonb) from public, anon, authenticated;
grant execute on function public.club_event_team_list_set(uuid, uuid, uuid, text, text, jsonb, jsonb, uuid, text, boolean, jsonb) to service_role;

-- ─── 4 · Confirm received, keyed on the bill (584's Mark received, re-created) ─────────────────────────────────────────

create or replace function public.club_event_payment_received(
  p_org uuid, p_payment uuid, p_on date, p_method text, p_reference text, p_actor uuid, p_actor_name text
) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_m public.club_event_payments%rowtype;
  v_event public.club_events%rowtype;
  v_s public.club_event_signups%rowtype;
  v_want int; v_left int;
  v_ledger uuid; v_cat uuid; v_item uuid; v_line text; v_how text;
  v_income uuid; v_taxline uuid; v_again boolean;
  v_team boolean; v_teamline uuid; -- ▶ 629
begin
  select * into v_m from club_event_payments m where m.id = p_payment and m.org_id = p_org;
  -- ▶ 629: a team's bill belongs to the bill, not its list (the clean-up deletes the list; the bill stays and can be confirmed).
  if not found or v_m.event_id is null or (v_m.signup_id is null and v_m.team_name is null) then
    raise exception using errcode = 'ES033', message = 'club_event_signup_ended';
  end if;
  v_team := v_m.team_name is not null;
  -- 584: an online payment is Stripe's (ES038), unless it was taken back and the family paid the club another way.
  if v_m.rail is not null and not (v_m.state = 'paid' and v_m.reversed_at is not null and v_m.received_again_at is null) then
    raise exception using errcode = 'ES038', message = 'club_event_paid_online';
  end if;
  select * into v_event from club_events e where e.id = v_m.event_id for update;
  if v_m.signup_id is not null then
    select * into v_s from club_event_signups s where s.id = v_m.signup_id for update;
  end if;
  select * into v_m from club_event_payments m where m.id = p_payment for update;
  if not found or v_m.event_id is null or v_event.id is null or (not v_team and (v_m.signup_id is null or v_s.id is null)) then
    raise exception using errcode = 'ES033', message = 'club_event_signup_ended';
  end if;
  v_again := v_m.rail is not null and v_m.state = 'paid' and v_m.reversed_at is not null and v_m.received_again_at is null;
  if v_m.rail is not null and not v_again then raise exception using errcode = 'ES038', message = 'club_event_paid_online'; end if;
  if v_m.state = 'paid' and not v_again then raise exception using errcode = 'ES035', message = 'club_event_already_received'; end if;
  if v_m.state = 'ended' or (not v_team and v_s.state not in ('coming', 'released')) then
    raise exception using errcode = 'ES033', message = 'club_event_signup_ended';
  end if;
  if v_event.cancelled_at is not null then raise exception using errcode = 'ES034', message = 'club_event_cancelled'; end if;
  if p_on is null or p_on > (now() at time zone 'America/Toronto')::date
     or p_method not in ('etransfer', 'cash', 'cheque', 'other') then
    raise exception using errcode = 'ES037', message = 'club_event_payment_refused';
  end if;

  -- A family's hold that ran out is counted again (a team's bill is never a hold: its held_until is the far end of time).
  if not v_team and not v_again and (v_m.state = 'released' or v_m.held_until <= now()) then
    select count(*)::int into v_want from club_event_signup_people p where p.signup_id = v_s.id and p.coming;
    if v_event.signup_spots is not null then
      v_left := v_event.signup_spots - club_event_people_coming(v_event.id);
      if v_want > v_left then
        raise exception using errcode = 'ES032', message = 'club_event_no_spots', detail = greatest(v_left, 0)::text;
      end if;
    end if;
    update club_event_signups set state = 'coming', ended_at = null, updated_at = now() where id = v_s.id;
  end if;

  select w.category_id, w.tickets_item_id into v_cat, v_item from club_event_money_word(p_org) w;
  v_ledger := club_general_ledger(p_org);
  -- ▶ 629: "Year-end banquet, Jun 26, 2027, U13 Ospreys" for a team (the drawing's line).
  v_line := club_event_line_name(v_m) || case when v_team then ', ' || left(v_m.team_name, 120) else '' end;
  v_how := case p_method when 'etransfer' then 'E-transfer' when 'cash' then 'Cash' when 'cheque' then 'Cheque' else 'Other' end
           || coalesce(' ' || nullif(btrim(p_reference), ''), '');
  if v_m.total_cents - v_m.tax_cents > 0 then
    insert into accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category,
      source_module, source_entity_id, created_by, budget_category_id, budget_item_id, payment_method, notes)
    values (v_ledger, p_on, v_line, (v_m.total_cents - v_m.tax_cents) / 100.0, 'income', 'posted', 'event_tickets',
      'club_event', v_m.id, p_actor, v_cat, v_item, v_how, 'Reference ' || v_m.ref)
    returning id into v_income;
  end if;
  if v_m.tax_cents > 0 then
    insert into accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category,
      source_module, source_entity_id, created_by, payment_method, notes)
    values (v_ledger, p_on, coalesce(v_m.tax_name, 'GST/HST') || ' on ' || v_line, v_m.tax_cents / 100.0, 'income', 'posted',
      'gst_hst_collected', 'club_event', v_m.id, p_actor, v_how, 'Reference ' || v_m.ref)
    returning id into v_taxline;
  end if;
  -- ▶ 629: the team's book, one line out, the whole bill, no tax split (a team that is gone keeps the club's two only).
  if v_team and v_m.rep_team_id is not null then
    insert into accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category,
      source_module, source_entity_id, created_by, payment_method, notes)
    values (club_team_ledger(p_org, v_m.rep_team_id), p_on, club_event_line_name(v_m), v_m.total_cents / 100.0, 'expense', 'posted',
      'event_tickets', 'club_event_team_bill', v_m.id, p_actor, v_how, 'Reference ' || v_m.ref)
    returning id into v_teamline;
  end if;
  insert into club_event_payment_marks(org_id, payment_id, act, received_on, method, reference, amount_cents,
    income_entry_id, tax_entry_id, team_entry_id, by_user, by_name)
  values (p_org, v_m.id, 'received', p_on, p_method, nullif(btrim(p_reference), ''), v_m.total_cents,
    v_income, v_taxline, v_teamline, p_actor, left(btrim(p_actor_name), 120));
  if v_again then -- 584: paid again by hand; the reversal stays, the online payment's own day and rail stay
    update club_event_payments set received_again_at = now(), updated_at = now() where id = v_m.id;
  else
    update club_event_payments set state = 'paid', paid_on = p_on, paid_method = p_method, updated_at = now() where id = v_m.id;
  end if;
  return jsonb_build_object('payment_id', v_m.id, 'state', 'paid');
end $$;
revoke all on function public.club_event_payment_received(uuid, uuid, date, text, text, uuid, text) from public, anon, authenticated;
grant execute on function public.club_event_payment_received(uuid, uuid, date, text, text, uuid, text) to service_role;

-- 584's undo of a mistaken Mark received, re-created: a team's line is voided with the club's two (never deleted).
create or replace function public.club_event_payment_undo(p_org uuid, p_payment uuid, p_actor uuid, p_actor_name text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_m public.club_event_payments%rowtype;
  v_mark public.club_event_payment_marks%rowtype;
begin
  select * into v_m from club_event_payments m where m.id = p_payment and m.org_id = p_org;
  if not found then raise exception using errcode = 'ES036', message = 'club_event_not_received'; end if;
  if v_m.event_id is not null then perform 1 from club_events e where e.id = v_m.event_id for update; end if;
  if v_m.signup_id is not null then perform 1 from club_event_signups s where s.id = v_m.signup_id for update; end if;
  select * into v_m from club_event_payments m where m.id = p_payment for update;
  if v_m.state <> 'paid' then raise exception using errcode = 'ES036', message = 'club_event_not_received'; end if;
  -- 584: an online payment is undone only as its received-again mark; and never once the club began refunding it (589: a
  -- withdrawal or a Stripe-dashboard refund too; /review 2a restored 589's list, which an early 629 draft had lost).
  if v_m.rail is not null and v_m.received_again_at is null then raise exception using errcode = 'ES036', message = 'club_event_not_received'; end if;
  if exists (select 1 from club_event_refunds r where r.payment_id = v_m.id and r.status <> 'void' and r.reason in ('cancel', 'take_off', 'withdraw', 'stripe_dashboard')) then
    raise exception using errcode = 'ES045', message = 'club_event_refund_begun';
  end if;
  select * into v_mark from club_event_payment_marks k
   where k.payment_id = p_payment and k.act = 'received'
     and not exists (select 1 from club_event_payment_marks u where u.undoes_mark_id = k.id)
   order by k.at desc limit 1;
  update accounting_entries set status = 'void', void_reason = 'Marked received by mistake', voided_by = p_actor,
         voided_at = now(), updated_at = now()
   where id in (v_mark.income_entry_id, v_mark.tax_entry_id, v_mark.team_entry_id) and status <> 'void'; -- ▶ 629: the team's line too
  insert into club_event_payment_marks(org_id, payment_id, act, undoes_mark_id, by_user, by_name)
  values (p_org, p_payment, 'undone', v_mark.id, p_actor, left(btrim(p_actor_name), 120));
  if v_m.rail is not null then -- 584: back to "taken back"
    update club_event_payments set received_again_at = null, updated_at = now() where id = p_payment;
    return jsonb_build_object('payment_id', p_payment, 'state', 'paid');
  end if;
  update club_event_payments set state = 'held', paid_on = null, paid_method = null, release_emailed_at = null, updated_at = now() where id = p_payment;
  return jsonb_build_object('payment_id', p_payment, 'state', 'held');
end $$;
revoke all on function public.club_event_payment_undo(uuid, uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.club_event_payment_undo(uuid, uuid, uuid, text) to service_role;

commit;

notify pgrst, 'reload schema';
