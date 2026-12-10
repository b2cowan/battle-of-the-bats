-- 628_a_team_is_billed_for_a_club_event.sql
--
-- Board Ready Stage 5 Part 5 Session 3, part 1: a PRICED event can take team lists, and sending one makes the team's bill
-- (docs/projects/active/BOARD_READY_STAGE5_P5_BUILD_PROMPT.md Session 3; BOARD_READY_PLAN.md Stage 5 rulings 38, 39, 47, 55, 66).
--
-- 1. club_events_team_lists_free (mig 625) goes: a team list may be priced.
-- 2. club_events.teams_pay_by: the day a team's bill is due (ruling 35/38). Optional; blank = the event's first day. The window's
--    field is part 2's; the column and the bill's use of it are here.
-- 3. A team's bill IS a club_event_payments row (ruling 55: Part 4's event payment record, never an Allocation). It carries the
--    team (team_name marks it; rep_team_id may go null if the team is deleted, the record stays) and due_on, no contact (the
--    people on a team list have none) and no card or bank rail (a team pays the club, "We've sent it" then Confirm received:
--    part 2). Its counts may reach a list's 150 people, so the 50 cap on adult_count and child_count widens to 400.
-- 4. The hold timer must never reach a team's bill: a family's unpaid hold ends and its spots are released; a team's list is
--    not a hold. A trigger keeps held_until at the far end of time for every team bill, so the release run, and the move's
--    "cut a hold to the new closing moment", pass it by. (No function of mig 581 or 594 is replaced for this.)
-- 5. club_event_team_list_set: no longer refuses a priced event; on the FIRST send of a priced list it writes the bill inside the
--    event's lock: counts by kind from the people ticked, the event's prices, the tax as it is that day (worked ONCE on the
--    total, inside it: ruling 47, the same as a family), the club's refund words and how to pay. p_bill carries what the app
--    worked out (the rate, whether the event's own refund words apply, the fixed line) and, when the page showed a total, the
--    total and tax it showed (ES014 when they have moved).
--    A list that has a bill cannot be changed by save or "not coming" yet (ES067): adds raising the bill as version 2 and
--    take-offs asking the club are part 3, and this part will not let a bill and its list drift apart.
--
-- Additive: every existing row reads as before.

begin;
set local lock_timeout = '15s';

-- ─── 1 · A team list may be priced ──────────────────────────────────────────────────────────────────────────────────────

alter table public.club_events drop constraint if exists club_events_team_lists_free;

-- ─── 2 · The day teams pay by ───────────────────────────────────────────────────────────────────────────────────────────

alter table public.club_events add column if not exists teams_pay_by date;
comment on column public.club_events.teams_pay_by is
  'The day a team''s bill for this event is due (ruling 35/38). Blank = the event''s first day. Teams pay the club by hand: "We''ve sent it", then the club confirms.';

-- ─── 3 · A team's bill is an event payment ──────────────────────────────────────────────────────────────────────────────

alter table public.club_event_payments add column if not exists rep_team_id uuid references public.rep_teams(id) on delete set null;
alter table public.club_event_payments add column if not exists team_name text;
alter table public.club_event_payments add column if not exists due_on date;

alter table public.club_event_payments drop constraint if exists club_event_payments_team_name_check;
alter table public.club_event_payments add constraint club_event_payments_team_name_check
  check (team_name is null or char_length(btrim(team_name)) between 1 and 120);
alter table public.club_event_payments drop constraint if exists club_event_payments_team_shape;
alter table public.club_event_payments add constraint club_event_payments_team_shape
  check (team_name is null or (rail is null and contact_email is null and due_on is not null));

alter table public.club_event_payments drop constraint if exists club_event_payments_adult_count_check;
alter table public.club_event_payments add constraint club_event_payments_adult_count_check check (adult_count between 0 and 400);
alter table public.club_event_payments drop constraint if exists club_event_payments_child_count_check;
alter table public.club_event_payments add constraint club_event_payments_child_count_check check (child_count between 0 and 400);

create index if not exists club_event_payments_team_idx on public.club_event_payments (rep_team_id) where rep_team_id is not null;

comment on column public.club_event_payments.team_name is
  'A team''s bill (Part 5 Session 3, mig 628): the team''s name as it was when the head coach sent the list. Null on a family''s payment. A team''s bill has no contact, no rail and a due_on.';
comment on column public.club_event_payments.rep_team_id is 'A team''s bill: the team (set null if the team is deleted; the record stays).';
comment on column public.club_event_payments.due_on is 'A team''s bill: the day it is due (the event''s teams_pay_by, else its first day).';

-- ─── 4 · The hold timer never reaches a team's bill ─────────────────────────────────────────────────────────────────────

create or replace function public.club_event_team_bill_keeps_hold()
returns trigger language plpgsql set search_path = public, pg_temp as $$
begin
  if new.team_name is not null then new.held_until := timestamptz '2999-12-31 00:00:00+00'; end if;
  return new;
end $$;
revoke all on function public.club_event_team_bill_keeps_hold() from public, anon, authenticated;
drop trigger if exists club_event_team_bill_keeps_hold on public.club_event_payments;
create trigger club_event_team_bill_keeps_hold before insert or update on public.club_event_payments
  for each row execute function public.club_event_team_bill_keeps_hold();

-- ─── 5 · The one locked write of a team's list, now with its bill ───────────────────────────────────────────────────────

drop function if exists public.club_event_team_list_set(uuid, uuid, uuid, text, text, jsonb, jsonb, uuid, text, boolean);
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

    -- ▶ 628: a priced event bills the team once, in the same lock, at the prices and the tax of today (a family's way). Only the
    -- head coach's FIRST SEND bills (/review 2026-12-10): a save, or a send repeated, of a list already sent never makes a bill, so a list sent while the
    -- event was free stays free if the club prices the event later (a family who signed up free keeps that too), and a save is
    -- never refused for lacking the rate and the refund words that only a send carries.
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
        rep_team_id, team_name, due_on)
      values (p_org, p_event, v_s.id, v_event.name, v_event.starts_on, v_s.ref, null, null,
        v_event.price_kind, v_adults, v_children, v_ua, v_uc, v_total,
        v_class, v_tax_name, v_bp, v_tax, case when v_class = 'none' then null else v_number end, v_seller, v_policy,
        nullif(left(btrim(coalesce(p_bill->>'fixedLine', '')), 400), ''), btrim(v_event.how_to_pay), timestamptz '2999-12-31 00:00:00+00',
        p_team, btrim(p_team_name), coalesce(v_event.teams_pay_by, v_event.starts_on));
    end if;
  else
    update club_event_signups set state = 'saved', ended_at = null, team_name = btrim(p_team_name), updated_at = now()
     where id = v_s.id;
  end if;
  return v_s.id;
end $$;
revoke all on function public.club_event_team_list_set(uuid, uuid, uuid, text, text, jsonb, jsonb, uuid, text, boolean, jsonb) from public, anon, authenticated;
grant execute on function public.club_event_team_list_set(uuid, uuid, uuid, text, text, jsonb, jsonb, uuid, text, boolean, jsonb) to service_role;

commit;

notify pgrst, 'reload schema';
