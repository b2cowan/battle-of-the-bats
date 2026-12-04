-- 594 · Board Ready Stage 5 Part 4 Session 5: three small gaps closed before paid events open (owner yes 2026-12-03).
--   1. club_event_when_stamp(): the day, end day, all-day flag, start time and venue of an event as one short text. The check step
--      carries it; the sign-up press sends it back; club_event_signup_place() compares it inside the event's lock (ES016). A family
--      whose page was open at a Move is shown the new day and asked again; nothing is held or charged at a day it never read.
--   2. club_event_move(): a spot still held BY HAND never outlasts the event's new start (moved earlier; moved later changes nothing),
--      and the move says which holds it cut (cutTo) so the family's email can say so.
--   2b. club_event_move(): a held card or bank record (a family still on Stripe's page) is marked moved at the Move, like a paid one
--      (owner 2026-12-03, gap 3).
--   3. club_event_withdraw_answer(): a yes carries the amount the club read (p_expect) and the database checks it under the locks
--      (ES053). The older six-argument form is dropped so only one can resolve.
--   2c. a Move and a payment are stamped with the clock under the event lock (clock_timestamp), not the transaction's start, so "a move
--      came between the hold and the payment" reads right when a landing and a Move start within milliseconds of each other.
-- Each body below is the live one (581 / 592) with exactly the marked ▶ 594 additions.
-- Applies to dev only until the owner says; production takes it in order after 592 (MANUAL_PROD_STEPS.json).

begin;

create or replace function public.club_event_when_stamp(e public.club_events)
returns text language sql stable set search_path = public, pg_temp as $$
  select concat_ws('|', e.starts_on::text, coalesce(e.ends_on, e.starts_on)::text, e.all_day::text,
                   case when e.all_day then '' else coalesce(to_char(e.start_time, 'HH24:MI'), '') end,
                   coalesce(e.org_venue_id::text, ''))
$$;
revoke all on function public.club_event_when_stamp(public.club_events) from public, anon, authenticated;
comment on function public.club_event_when_stamp(public.club_events) is
  'An event''s day, last day, all-day flag, start time (empty when all day) and venue id as one text (mig 594). The sign-up check step shows it, the press sends it back, club_event_signup_place compares it inside the lock. lib/club-events.ts eventWhenStamp() builds the same text.';

-- ▶ 594 (/review 2026-12-03, concurrency): paid_at is the clock when the record STANDS paid or clearing, taken under the event lock the
-- landing already holds — `now()` is the transaction's start, which a landing that waited for a Move's lock would carry from BEFORE
-- the move. Otherwise exactly mig 592's body. (The Move stamps club_event_moves.moved_at with clock_timestamp() for the same reason.)
create or replace function public.club_event_payments_paid_at()
returns trigger language plpgsql set search_path = public, pg_temp as $$
begin
  if new.state in ('paid', 'clearing') then
    if new.paid_at is null then new.paid_at := clock_timestamp(); end if;
  elsif new.state = 'held' then
    new.paid_at := null;
    new.moved_at := null;   -- an undone Mark received: paid again later, the family pays knowing whatever day stands then
  end if;
  return new;
end $$;
revoke all on function public.club_event_payments_paid_at() from public, anon, authenticated;

create or replace function public.club_event_signup_place(
  p_org uuid, p_event uuid, p_ref text, p_contact jsonb, p_people jsonb, p_answers jsonb, p_paid jsonb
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
  v_today date := (now() at time zone 'America/Toronto')::date;
  v_adults int; v_children int; v_ua int; v_uc int; v_total int := 0;
  v_reg boolean := false; v_from date; v_number text; v_class text; v_bp int; v_tax_name text; v_tax int := 0;
  v_policy text; v_seller text; v_own text;
  v_rail text := nullif(p_paid->>'rail', ''); v_payer text; v_fee int := 0; v_fee_tax int := 0; v_charge int; -- ▶ 581
begin
  select * into v_event from club_events e where e.id = p_event and e.org_id = p_org for update;
  if not found or not v_event.signups_on or v_event.shown_to <> 'everyone' or v_event.cancelled_at is not null
     or now() >= club_event_signups_close_at(v_event)
     or (v_event.price_kind <> 'free' and p_paid is null) then
    raise exception using errcode = 'ES001', message = 'club_event_signups_closed';
  end if;
  -- ▶ 594 (Part 4 Session 5, gap 1): the day the family read is the day the event holds NOW, worked inside the lock. A family whose
  -- page was open at a Move is shown the new day and asked again; no spot is held and no money is taken at a day it never read.
  if p_paid ? 'expectWhen' and p_paid->>'expectWhen' is distinct from club_event_when_stamp(v_event) then
    raise exception using errcode = 'ES016', message = 'club_event_moved';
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

  if v_event.price_kind <> 'free' then
    select count(*) filter (where not (x->>'child')::boolean), count(*) filter (where (x->>'child')::boolean)
      into v_adults, v_children from jsonb_array_elements(p_people) x;
    v_ua := case when v_event.price_kind = 'one' then v_event.price_cents else v_event.price_adult_cents end;
    v_uc := case when v_event.price_kind = 'one' then v_event.price_cents else v_event.price_child_cents end;
    v_total := v_adults * v_ua + v_children * v_uc;
  end if;
  if v_total > 0 then
    select r.policy into v_policy from club_refund_policies r where r.org_id = p_org;
    if v_policy is not null and coalesce((p_paid->>'useEventWords')::boolean, false) then
      select w.words into v_own from club_refund_source_words w where w.org_id = p_org and w.source = 'event';
      v_policy := coalesce(v_own, v_policy);
    end if;
    select s.gst_hst_registered, s.gst_hst_registered_from, s.gst_hst_number into v_reg, v_from, v_number
      from club_sponsorship_settings s where s.org_id = p_org;
    v_reg := coalesce(v_reg, false) and v_from is not null and v_from <= v_today;
    v_class := case when not v_reg then 'none' when v_event.tax_class = 'taxable' then 'taxable' else 'exempt' end;
    if v_class = 'taxable' then
      v_bp := nullif(p_paid->>'taxRateBp', '')::int;
      v_tax_name := p_paid->>'taxName';
      if v_bp is null or v_bp < 1 or coalesce(v_tax_name, '') not in ('GST', 'HST') then
        raise exception using errcode = 'ES013', message = 'club_event_not_ready', detail = 'tax';
      end if;
      v_tax := club_event_tax_inside(v_total, v_bp);
    end if;
    if v_policy is null then raise exception using errcode = 'ES013', message = 'club_event_not_ready', detail = 'policy'; end if;
    if v_rail is null and nullif(btrim(v_event.how_to_pay), '') is null then
      raise exception using errcode = 'ES013', message = 'club_event_not_ready', detail = 'how_to_pay';
    end if;
    select o.name into v_seller from organizations o where o.id = p_org;
    -- ▶ 581: paid at the press. The fee's tax sits INSIDE a family-paid fee on a taxable sign-up: the tax on the whole charge
    -- worked once, less the tickets' own (/accounting 2026-12-01 Q1).
    if v_rail is not null then
      if v_rail not in ('card', 'bank_debit') then raise exception 'club_event_signup_place: card or bank_debit'; end if;
      v_payer := p_paid->>'feePayer';
      v_fee := nullif(p_paid->>'feeCents', '')::int;
      if v_payer not in ('family', 'club') or v_fee is null or v_fee < 1 then
        raise exception 'club_event_signup_place: an online sign-up carries its fee';
      end if;
      v_charge := v_total + case when v_payer = 'family' then v_fee else 0 end;
      if v_payer = 'family' and v_class = 'taxable' then v_fee_tax := club_event_tax_inside(v_charge, v_bp) - v_tax; end if;
      if nullif(p_paid->>'expectCharge', '')::int is distinct from v_charge then
        raise exception using errcode = 'ES014', message = 'club_event_price_changed';
      end if;
    end if;
  end if;
  if p_paid ? 'expectTotal' and (nullif(p_paid->>'expectTotal', '')::int is distinct from v_total
                                 or coalesce(nullif(p_paid->>'expectTax', '')::int, 0) <> v_tax) then
    raise exception using errcode = 'ES014', message = 'club_event_price_changed';
  end if;
  if v_total > 0 and p_paid ? 'expectPolicy'
     and btrim(coalesce(p_paid->>'expectPolicy', ''), E' \t\r\n') is distinct from btrim(v_policy, E' \t\r\n') then
    raise exception using errcode = 'ES015', message = 'club_event_refund_words_changed';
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

  if v_total > 0 then
    insert into club_event_payments (org_id, event_id, signup_id, event_name, event_starts_on, ref, contact_name, contact_email,
      price_kind, adult_count, child_count, adult_cents, child_cents, total_cents,
      tax_class, tax_name, tax_rate_bp, tax_cents, tax_number, seller_name, refund_policy, refund_fixed_line, how_to_pay, held_until,
      rail, fee_payer, fee_cents, fee_tax_cents)
    values (p_org, p_event, v_signup, v_event.name, v_event.starts_on, p_ref, btrim(p_contact->>'name'), v_email,
      v_event.price_kind, v_adults, v_children, v_ua, v_uc, v_total,
      v_class, v_tax_name, v_bp, v_tax, case when v_class = 'none' then null else v_number end, v_seller, v_policy,
      nullif(left(btrim(coalesce(p_paid->>'fixedLine', '')), 400), ''),
      case when v_rail is null then btrim(v_event.how_to_pay) end,
      case when v_rail is not null then now() + interval '36 minutes'
           else least(((v_today + v_event.hold_days + 1)::timestamp at time zone 'America/Toronto'), club_event_signups_close_at(v_event)) end,
      v_rail, case when v_rail is not null then v_payer end, v_fee, v_fee_tax);
  end if;

  return v_signup;
end $$;
revoke all on function public.club_event_signup_place(uuid, uuid, text, jsonb, jsonb, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.club_event_signup_place(uuid, uuid, text, jsonb, jsonb, jsonb, jsonb) to service_role;

create or replace function public.club_event_move(p_org uuid, p_event uuid, p_starts_on date, p_ends_on date, p_all_day boolean,
  p_start_time time, p_end_time time, p_venue uuid, p_actor uuid, p_actor_name text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare v_e public.club_events%rowtype; v_today date := (now() at time zone 'America/Toronto')::date; v_move uuid;
  v_name text := left(btrim(coalesce(p_actor_name, '')), 120); v_loc text; v_addr text; v_signups jsonb; v_new public.club_events%rowtype;
  v_cut uuid[] := '{}';
begin
  if char_length(v_name) = 0 then raise exception 'club_event_move: who'; end if;
  select * into v_e from club_events e where e.id = p_event and e.org_id = p_org for update;
  if not found then raise exception using errcode = 'ES052', message = 'gone'; end if;
  if v_e.cancelled_at is not null then raise exception using errcode = 'ES052', message = 'cancelled'; end if;
  if now() >= club_event_family_until(v_e) then raise exception using errcode = 'ES052', message = 'started'; end if;
  if p_starts_on is null or p_starts_on < v_today then raise exception using errcode = 'ES052', message = 'day_past'; end if;
  -- the venue: the club's own, active (or the one the event already holds)
  select left(v.name, 200), left(v.address, 300) into v_loc, v_addr from org_venues v
   where v.id = p_venue and v.org_id = p_org and (v.is_active or v.id = v_e.org_venue_id);
  if not found then raise exception using errcode = 'ES052', message = 'venue_gone'; end if;
  if p_venue = v_e.org_venue_id then v_loc := v_e.location; v_addr := v_e.location_address; end if;
  -- the end time alone is not a move (/legal S9): it edits in the window
  if (p_starts_on, coalesce(p_ends_on, p_starts_on), p_all_day, p_start_time, p_venue)
     is not distinct from (v_e.starts_on, v_e.ends_on, v_e.all_day, v_e.start_time, v_e.org_venue_id) then
    raise exception using errcode = 'ES052', message = 'nothing';
  end if;
  if club_event_priced_standing(v_e.id) = 0 then raise exception using errcode = 'ES052', message = 'no_one'; end if;

  -- ▶ 594 (/review 2026-12-03, concurrency): the move is stamped with the clock NOW that the event lock is held, not the transaction's
  -- start (see club_event_payments_paid_at below): a landing that started a few milliseconds earlier but waited for this lock must
  -- read as paid AFTER the move, or its family is in neither the move email nor its copy email's "Before you paid" paragraph.
  insert into club_event_moves(org_id, event_id, moved_at, moved_by, moved_by_name,
    from_starts_on, from_ends_on, from_all_day, from_start_time, from_end_time, from_venue_id, from_location, from_location_address,
    to_starts_on, to_ends_on, to_all_day, to_start_time, to_end_time, to_venue_id, to_location, to_location_address)
  values (p_org, v_e.id, clock_timestamp(), p_actor, v_name,
    v_e.starts_on, v_e.ends_on, v_e.all_day, v_e.start_time, v_e.end_time, v_e.org_venue_id, v_e.location, v_e.location_address,
    p_starts_on, coalesce(p_ends_on, p_starts_on), p_all_day, case when p_all_day then null else p_start_time end,
    case when p_all_day then null else p_end_time end, p_venue, v_loc, v_addr)
  returning id into v_move;

  perform set_config('flhq.club_event_move', 'on', true);
  update club_events set starts_on = p_starts_on, ends_on = coalesce(p_ends_on, p_starts_on), all_day = p_all_day,
         start_time = case when p_all_day then null else p_start_time end, end_time = case when p_all_day then null else p_end_time end,
         org_venue_id = p_venue, location = v_loc, location_address = v_addr, updated_at = now()
   where id = v_e.id;
  perform set_config('flhq.club_event_move', 'off', true);

  -- ▶ 594 (Part 4 Session 5, gap 2): a spot still held BY HAND never outlasts the event's new start. Moved earlier, a hold that ran
  -- past the new closing moment ends there (never before now: the next release run lets it go). Moved later: unchanged. A card or
  -- bank hold keeps its own 36 minutes: cutting it would make a family still on Stripe's page pay "late" and be refunded in full
  -- (/accounting 2026-12-03 SHOULD 1). The ids cut are returned, so their move email can say so (/legal 2026-12-03 owner call 2).
  select * into v_new from club_events e where e.id = v_e.id;
  select coalesce(array_agg(m.id), '{}') into v_cut from club_event_payments m
   where m.event_id = v_e.id and m.state = 'held' and m.rail is null and m.held_until > now() and m.held_until > club_event_signups_close_at(v_new);
  update club_event_payments m set held_until = greatest(least(m.held_until, club_event_signups_close_at(v_new)), now()), updated_at = now()
   where m.id = any(v_cut);

  -- /legal M2: the money paid (or clearing) before the move is owed back on request, with no Say no.
  -- ▶ 594 gap 3 (owner 2026-12-03, /legal + /accounting): so is the money of a family still on Stripe's page (a held record with a
  -- rail). It made its press at the old day and is not in the move email; its record is marked moved now, so if it pays, its request
  -- is the moved kind (no Say no, the fee share comes back) and the fixed line it paid under is kept. This statement must never SET
  -- state: the paid_at trigger fires on `update of state` and would clear a held record's moved_at (592).
  update club_event_payments m set moved_at = now(), updated_at = now()
   where m.event_id = v_e.id and (m.state in ('paid', 'clearing') or (m.state = 'held' and m.rail is not null))
     and exists (select 1 from club_event_signups s where s.id = m.signup_id and s.state = 'coming');
  -- ▶ amended (/accounting Session 2 re-check, MUST-FIX 1): every held record takes the new day now, so its receipt and notes print
  -- the day the event is on. A by-hand hold pays knowing it (ordinary kind); a card or bank hold is marked moved above.
  update club_event_payments m set event_starts_on = p_starts_on, updated_at = now()
   where m.event_id = v_e.id and m.state = 'held'
     and exists (select 1 from club_event_signups s where s.id = m.signup_id and s.state = 'coming');
  -- /legal M2.2: a request open at the press becomes the moved kind at that moment.
  update club_event_withdraw_requests q set kind = 'moved'
   where q.state = 'open' and q.kind = 'ordinary'
     and q.payment_id in (select m.id from club_event_payments m where m.event_id = v_e.id and m.moved_at is not null);

  select coalesce(jsonb_agg(jsonb_build_object('signupId', s.id, 'paymentId', m.id, 'kind',
           case when m.id is null then 'free'
                when m.state = 'held' then 'held'
                when m.state = 'clearing' then 'clearing'
                when m.reversed_at is not null and m.received_again_at is null then 'taken_back'
                else 'paid' end,
           'cutTo', case when m.id = any(v_cut) then m.held_until end) order by s.created_at), '[]'::jsonb)
    into v_signups
    from club_event_signups s
    left join club_event_payments m on m.signup_id = s.id
   where s.event_id = v_e.id and s.state = 'coming'
     and (m.id is null or m.state in ('held', 'clearing', 'paid'))
     and not (m.rail is not null and m.state = 'held');
  return jsonb_build_object('moveId', v_move, 'signups', v_signups);
end $$;
revoke all on function public.club_event_move(uuid, uuid, date, date, boolean, time, time, uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.club_event_move(uuid, uuid, date, date, boolean, time, time, uuid, uuid, text) to service_role;

-- the withdraw answer took six arguments (mig 592); the seven-argument form below replaces it
drop function if exists public.club_event_withdraw_answer(uuid, uuid, boolean, boolean, uuid, text);
-- Answer to a request: ▶ 592 (review 2026-12-03) a moved request can be closed with a no once its payment is gone (nothing left to refund).
-- Otherwise exactly mig 589's body.
create or replace function public.club_event_withdraw_answer(p_org uuid, p_request uuid, p_yes boolean, p_fee boolean,
  p_actor uuid, p_actor_name text, p_expect integer default null)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare v_q public.club_event_withdraw_requests%rowtype; v_m public.club_event_payments%rowtype; v_r public.club_event_refunds%rowtype;
  v_quote record; v_ids uuid[]; v_res jsonb; v_signup uuid; v_name text := left(btrim(coalesce(p_actor_name, '')), 120);
begin
  if char_length(v_name) = 0 then raise exception 'club_event_withdraw_answer: who'; end if;
  select q.signup_id into v_signup from club_event_withdraw_requests q where q.id = p_request and q.org_id = p_org;
  if not found then raise exception using errcode = 'ES048', message = 'club_event_withdraw_answered'; end if;
  perform 1 from club_events e where e.id = (select s.event_id from club_event_signups s where s.id = v_signup) for update;
  perform 1 from club_event_signups s where s.id = v_signup for update;
  select * into v_q from club_event_withdraw_requests q where q.id = p_request for update;
  select * into v_m from club_event_payments m where m.id = v_q.payment_id for update;
  if v_q.state <> 'open' then raise exception using errcode = 'ES048', message = 'club_event_withdraw_answered'; end if;

  -- ▶ 594 (Part 4 Session 5, gap 4): a yes carries the amount the club read; the quote is worked again HERE, under the locks, and a
  -- different figure refuses (ES053) before anything is opened. Null: the older caller, which still checks in the route.
  if p_yes and p_expect is not null then
    select * into v_quote from club_event_withdraw_quote(v_q.id, coalesce(p_fee, false));
    if v_quote.tickets + v_quote.fee is distinct from p_expect then
      raise exception using errcode = 'ES053', message = 'club_event_figures_changed';
    end if;
  end if;

  if not p_yes then
    -- ▶ 592 (review 2026-12-03): the club may not refuse a request the move made its to refund, UNLESS there is nothing left to refund: the
    -- payment was taken back since (a returned debit, a lost dispute), or the sign-up is off the list. Then the no is how the request closes.
    if v_q.kind = 'moved' and not (v_m.state <> 'paid' or (v_m.reversed_at is not null and v_m.received_again_at is null)
        or not exists (select 1 from club_event_signups s where s.id = v_signup and s.state = 'coming')) then
      raise exception using errcode = 'ES046', message = 'club_event_withdraw_refused';
    end if;
    update club_event_withdraw_requests set state = 'declined', answered_at = now(), answered_by = p_actor, answered_by_name = v_name
     where id = v_q.id;
    return jsonb_build_object('requestId', v_q.id, 'answer', 'no', 'everyone', v_q.everyone);
  end if;

  if v_q.everyone then
    -- ruling 8: Refund and take off the list (the fee back in full, no tick); the names stay under Refunded (mig 586).
    v_res := club_event_refund_take_off(p_org, v_signup, p_actor, v_name);
    update club_event_withdraw_requests set state = 'approved', answered_at = now(), answered_by = p_actor, answered_by_name = v_name,
           fee_ticked = true, closed_by = null, refund_id = nullif(v_res->>'refundId', '')::uuid
     where id = v_q.id;
    -- the people stay as they are on the sign-up the take-off ended (names under Refunded until the clean-up)
    return jsonb_build_object('requestId', v_q.id, 'answer', 'yes', 'everyone', true, 'refundId', v_res->'refundId',
      'status', v_res->'status', 'rail', v_res->'rail',
      'amountCents', coalesce((select amount_cents from club_event_refunds where id = nullif(v_res->>'refundId', '')::uuid), 0));
  end if;

  -- ▶ review 2026-12-02: the ask checked the money was the club's; a payment taken back since (a returned debit, a lost dispute), a
  -- sign-up off the list, or one the clean-up swept leaves nothing to refund. The club says no to close the request.
  if v_signup is null or v_m.state <> 'paid' or (v_m.reversed_at is not null and v_m.received_again_at is null)
     or not exists (select 1 from club_event_signups s where s.id = v_signup and s.state = 'coming') then
    raise exception using errcode = 'ES050', message = 'club_event_withdraw_payment_gone';
  end if;
  if exists (select 1 from club_event_refunds r where r.payment_id = v_m.id and r.reason <> 'late_payment'
              and r.status in ('waiting', 'pending', 'by_hand')) then
    raise exception using errcode = 'ES049', message = 'club_event_refund_under_way';
  end if;
  -- ▶ 594 (/accounting 2026-12-03 SHOULD 3): with an expected amount the quote above IS the figure refunded, never worked a second time.
  if p_expect is null then
    select * into v_quote from club_event_withdraw_quote(v_q.id, coalesce(p_fee, false));
  end if;
  if v_quote.tickets + v_quote.fee > 0 then
    v_r := club_event_refund_open_parts(v_m, 'withdraw', v_quote.tickets, v_quote.fee, p_actor, v_name);
  end if;
  select array_agg(p.id) into v_ids from club_event_signup_people p where p.withdraw_request_id = v_q.id and p.coming;
  -- /legal 4B S4: a person who comes off keeps no answers (health included); the name rides the sign-up's clock.
  delete from club_form_answers a where a.subject_table = 'club_event_signup_people' and a.subject_id = any(v_ids);
  update club_event_signup_people set coming = false, withdrawn_at = now(), updated_at = now() where id = any(v_ids);
  update club_event_withdraw_requests set state = 'approved', answered_at = now(), answered_by = p_actor, answered_by_name = v_name,
         fee_ticked = (v_quote.fee > 0), refund_id = v_r.id
   where id = v_q.id;
  if v_r.id is null then perform club_event_receipt_reissue(v_m.id, null); end if;
  return jsonb_build_object('requestId', v_q.id, 'answer', 'yes', 'everyone', false, 'refundId', v_r.id, 'status',
    coalesce(v_r.status, 'nothing'), 'rail', v_r.rail, 'amountCents', coalesce(v_r.amount_cents, 0));
end $$;
revoke all on function public.club_event_withdraw_answer(uuid, uuid, boolean, boolean, uuid, text, integer) from public, anon, authenticated;
grant execute on function public.club_event_withdraw_answer(uuid, uuid, boolean, boolean, uuid, text, integer) to service_role;

comment on column public.club_event_payments.moved_at is
  'The last Move this event while this payment was PAID or CLEARING, or HELD with a card or bank rail (a family still on Stripe''s page), on a sign-up still coming (mig 592; widened in 594, owner 2026-12-03). Set: a request to withdraw is the after-move kind (no Say no, the fee share fixed), and a no given before it no longer closes the door. Null: never moved since it was paid, or a by-hand hold (a family that paid after a move, knowing the new day: its request is ordinary). Written only by club_event_move(), never by a statement that sets state (the paid_at trigger clears it on a record set back to held).';

commit;

notify pgrst, 'reload schema';
