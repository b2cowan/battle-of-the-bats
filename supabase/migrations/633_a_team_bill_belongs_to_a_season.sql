-- 633_a_team_bill_belongs_to_a_season.sql
--
-- Board Ready Stage 5 Part 5 Session 3, part 2b: the team's side of a bill for event tickets
-- (docs/projects/active/BOARD_READY_STAGE5_P5_BUILD_PROMPT.md "Session 3 part 2b"; BOARD_READY_PLAN.md Stage 5 asks 67 to 75,
-- ruled 2026-12-11, all A; owner's 2b calls 2026-12-11: We've sent it stays with the team's money people (ruling 54), Take it
-- back as on a club bill).
--
-- A team's bill (a club_event_payments row with team_name, mig 628) joins every team money figure through the one club-bill
-- reader (lib/coach-club-bills.ts), so it needs what an allocation split and its installment already have:
--
-- 1. team_program_year_id — the season the bill is made on (a split's program_year_id): the team's live season when the head
--    coach sent the list (stamped by trigger at the insert, so club_event_team_list_set is not re-created). A bill sent while
--    the team had no live season is stamped by the next season to run (5).
-- 2. team_carried_by_program_year_id — the season that carries the PAYMENT (mig 318's carried_by_program_year_id, the same
--    rule, owner 2026-10-07 call 1): the season running when the money left the team (We've sent it, or the club's received
--    when nobody said sent), kept from sent to received, cleared when taken back and undone.
-- 3. team_budget_category_id / team_budget_item_id — the team's own budget word (a split's budget_*), written only by
--    club_event_team_bill_file (a money person's File it). Not filed until then (ask 70).
-- 4. club_event_payment_received (629's, re-created): the team's one line takes the bill's word when it is filed.
--    club_event_team_bill_file re-files a received bill's standing line too, so the line and the bill never disagree.
-- 6. club_event_payments_team_sent_shape (629's) loosened on ONE point: How is optional on We've sent it, as it is on a club bill
--    (owner, S3W3 2026-10-05: "the only place on the app where this is a required field"); 629 required a method, which would
--    have made the coach's window guess one. Blank reads "not recorded"; the club picks the method when it confirms.
-- 7. club_event_refund_take_off and club_event_paid_cancel (589's, re-created) refuse a team's bill (ES068): a club refund,
--    take-off or cancel never reaches one until part 4 builds a team's refund (/accounting carry-over).
-- 8. club_event_team_bill_sent / club_event_team_bill_take_back: the team's money people say they sent it, or take that back
--    before the club confirms (the record is written only by functions, mig 578).
--
-- Additive: a family's payment, a club bill (allocation) and every other path read and write as before.

begin;
set local lock_timeout = '15s';

-- ─── 1–3 · The columns ─────────────────────────────────────────────────────────────────────────────────────────────────

alter table public.club_event_payments add column if not exists team_program_year_id uuid references public.rep_program_years(id) on delete set null;
alter table public.club_event_payments add column if not exists team_carried_by_program_year_id uuid references public.rep_program_years(id) on delete set null;
alter table public.club_event_payments add column if not exists team_budget_category_id uuid references public.budget_categories(id) on delete set null;
alter table public.club_event_payments add column if not exists team_budget_item_id uuid references public.budget_items(id) on delete set null;

-- Only a team's bill carries any of the four.
alter table public.club_event_payments drop constraint if exists club_event_payments_team_season_shape;
alter table public.club_event_payments add constraint club_event_payments_team_season_shape check (
  team_name is not null
  or (team_program_year_id is null and team_carried_by_program_year_id is null
      and team_budget_category_id is null and team_budget_item_id is null)
);

create index if not exists club_event_payments_team_season_idx
  on public.club_event_payments (team_program_year_id) where team_program_year_id is not null;
create index if not exists club_event_payments_team_carried_idx
  on public.club_event_payments (team_carried_by_program_year_id) where team_carried_by_program_year_id is not null;
create index if not exists club_event_payments_team_budget_item_idx
  on public.club_event_payments (team_budget_item_id) where team_budget_item_id is not null;
create index if not exists club_event_payments_team_budget_category_idx
  on public.club_event_payments (team_budget_category_id) where team_budget_category_id is not null;

comment on column public.club_event_payments.team_program_year_id is
  'A team''s bill (mig 633): the team''s season the bill is made on, as rep_allocation_splits.program_year_id is for a club bill: the team''s live season when the head coach sent the list (trigger club_event_team_bill_seasons at the insert). NULL only for a bill sent while the team had no running season, until the next season to run starts (trigger club_event_team_bills_wait_for_a_season). The coach''s figures read the bill in this season while its money is still the team''s.';
comment on column public.club_event_payments.team_carried_by_program_year_id is
  'A team''s bill (mig 633): the team''s season whose books carry the PAYMENT (mig 318''s rule, S3C-11): the season RUNNING when the money left the team (the coach''s We''ve sent it, or the club''s Confirm received when nobody said sent), whatever day was typed. Kept from sent to received, cleared when taken back and undone (trigger club_event_team_bill_seasons). NULL while the money is still the team''s.';
comment on column public.club_event_payments.team_budget_item_id is
  'A team''s bill (mig 633): the team''s own budget word the bill files under (a club bill''s rep_allocation_splits.budget_item_id), set by one of the team''s money people (club_event_team_bill_file). NULL = Not filed (ask 70: the club confirms it filed or not). In BUDGET_ITEM_REFERENCES.';
comment on column public.club_event_payments.team_budget_category_id is
  'A team''s bill (mig 633): the category of team_budget_item_id, stored beside it as a club bill''s is (Budget vs. Actual reads both levels).';

-- ─── 6 · We've sent it: How is optional (629's CHECK, one point loosened) ─────────────────────────────────────────────

alter table public.club_event_payments drop constraint if exists club_event_payments_team_sent_shape;
alter table public.club_event_payments add constraint club_event_payments_team_sent_shape check (
  (team_sent_at is null and team_sent_on is null and team_sent_method is null and team_sent_reference is null
     and team_sent_by is null and team_sent_by_name is null)
  or (team_name is not null and team_sent_at is not null and team_sent_on is not null
      and (team_sent_method is null or team_sent_method in ('etransfer', 'cash', 'cheque', 'other'))
      and (team_sent_reference is null or char_length(team_sent_reference) between 1 and 60)
      and (team_sent_by_name is null or char_length(btrim(team_sent_by_name)) between 1 and 120))
);
comment on column public.club_event_payments.team_sent_method is
  'A team''s bill: how the team says it sent it (etransfer | cash | cheque | other), or NULL = not recorded (mig 633: How is optional, as on a club bill).';

-- ─── 1–2 · The bill's season and the payment's season, kept on every writer ─────────────────────────────────────────────

create or replace function public.club_event_team_bill_seasons() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_left_now boolean;
  v_left_before boolean;
begin
  if new.team_name is null or new.rep_team_id is null then return new; end if;
  v_left_now := new.team_sent_at is not null or new.state = 'paid';
  v_left_before := tg_op = 'UPDATE' and (old.team_sent_at is not null or old.state = 'paid');
  if tg_op = 'INSERT' or (not v_left_before and v_left_now) then
    -- Shared with every payment, exclusive to a change of which season runs (mig 318's lock, the same key).
    perform pg_advisory_xact_lock_shared(hashtextextended('club_team_seasons:' || new.rep_team_id::text, 0));
  end if;
  if tg_op = 'INSERT' and new.team_program_year_id is null then
    new.team_program_year_id := rep_team_live_season(new.rep_team_id);
  end if;
  if not v_left_now then
    -- Still the team's money (never left, taken back, or undone): no season carries it.
    new.team_carried_by_program_year_id := null;
  elsif tg_op = 'INSERT' then
    new.team_carried_by_program_year_id := coalesce(new.team_carried_by_program_year_id, rep_team_live_season(new.rep_team_id));
  elsif not v_left_before then
    -- The money just left the team: the season running NOW carries it.
    new.team_carried_by_program_year_id := rep_team_live_season(new.rep_team_id);
  else
    -- Sent, then received (or received, then undone while still sent): the season that carried it keeps it.
    new.team_carried_by_program_year_id := old.team_carried_by_program_year_id;
  end if;
  return new;
end $$;
revoke execute on function public.club_event_team_bill_seasons() from public, anon, authenticated;
drop trigger if exists club_event_team_bill_seasons on public.club_event_payments;
create trigger club_event_team_bill_seasons before insert or update of team_sent_at, state
  on public.club_event_payments for each row execute function public.club_event_team_bill_seasons();

-- ─── 5 · A season that starts running stamps the team bills that waited for one ────────────────────────────────────────

-- Beside mig 318's rep_program_years_carry_waiting (which takes the exclusive lock first: triggers on one event fire in name
-- order, and 'club_…' < 'rep_…' — so this one takes the same lock itself; a second take in one transaction is free).
create or replace function public.club_event_team_bills_wait_for_a_season() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.status in ('draft', 'active') and (tg_op = 'INSERT' or old.status not in ('draft', 'active')) then
    perform pg_advisory_xact_lock(hashtextextended('club_team_seasons:' || new.team_id::text, 0));
    update club_event_payments set team_carried_by_program_year_id = new.id
     where rep_team_id = new.team_id and team_name is not null and team_carried_by_program_year_id is null
       and (team_sent_at is not null or state = 'paid');
    update club_event_payments set team_program_year_id = new.id
     where rep_team_id = new.team_id and team_name is not null and team_program_year_id is null;
  end if;
  return null;
end $$;
revoke execute on function public.club_event_team_bills_wait_for_a_season() from public, anon, authenticated;
drop trigger if exists club_event_team_bills_wait_for_a_season on public.rep_program_years;
create trigger club_event_team_bills_wait_for_a_season after insert or update of status
  on public.rep_program_years for each row execute function public.club_event_team_bills_wait_for_a_season();

-- Bills already sent (dev's walked copy): the season they would have been stamped with.
update public.club_event_payments m
   set team_program_year_id = rep_team_live_season(m.rep_team_id)
 where m.team_name is not null and m.rep_team_id is not null and m.team_program_year_id is null;
update public.club_event_payments m
   set team_carried_by_program_year_id = m.team_program_year_id
 where m.team_name is not null and m.team_carried_by_program_year_id is null
   and (m.team_sent_at is not null or m.state = 'paid');

-- ─── 3 · File it: one of the team's money people files the bill (and a received bill's standing line) ──────────────────

-- The route proves the caller (a money person on a live season of the team) and the word (the team's own, money-out side);
-- this writes both rows in one step. A bill made on another season is refused (a club bill files on its own season only).
create or replace function public.club_event_team_bill_file(
  p_org uuid, p_payment uuid, p_team uuid, p_season uuid, p_category uuid, p_item uuid
) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_m public.club_event_payments%rowtype;
  v_line uuid;
begin
  if (p_item is null) <> (p_category is null) then raise exception 'club_event_team_bill_file: a word and its category go together'; end if;
  select * into v_m from club_event_payments m
   where m.id = p_payment and m.org_id = p_org and m.rep_team_id = p_team and m.team_name is not null
     and m.team_program_year_id = p_season and m.state in ('held', 'paid') -- a bill the figures count (never an ended one)
   for update;
  if not found then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  update club_event_payments set team_budget_category_id = p_category, team_budget_item_id = p_item, updated_at = now()
   where id = v_m.id;
  -- The standing Confirm received's line in the team's book takes the word too (ask 70).
  select k.team_entry_id into v_line from club_event_payment_marks k
   where k.payment_id = v_m.id and k.act = 'received'
     and not exists (select 1 from club_event_payment_marks u where u.undoes_mark_id = k.id)
   order by k.at desc limit 1;
  if v_line is not null then
    update accounting_entries set budget_category_id = p_category, budget_item_id = p_item, updated_at = now()
     where id = v_line and status <> 'void';
  end if;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.club_event_team_bill_file(uuid, uuid, uuid, uuid, uuid, uuid) from public, anon, authenticated;
grant execute on function public.club_event_team_bill_file(uuid, uuid, uuid, uuid, uuid, uuid) to service_role;

-- ─── 4 · Confirm received (629's, re-created): the team's line takes the bill's word ───────────────────────────────────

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
  -- ▶ 633: a team's bill takes the season lock FIRST (shared; the trigger takes it again), so the order is season lock, then
  -- rows, the same as a season that starts running and stamps the bills that waited (no deadlock between the two).
  if v_team and v_m.rep_team_id is not null then
    perform pg_advisory_xact_lock_shared(hashtextextended('club_team_seasons:' || v_m.rep_team_id::text, 0));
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
  -- ▶ 633: filed under the team's own word when one of its money people filed the bill (else Not filed, ask 70).
  if v_team and v_m.rep_team_id is not null then
    insert into accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category,
      source_module, source_entity_id, created_by, budget_category_id, budget_item_id, payment_method, notes)
    values (club_team_ledger(p_org, v_m.rep_team_id), p_on, club_event_line_name(v_m), v_m.total_cents / 100.0, 'expense', 'posted',
      'event_tickets', 'club_event_team_bill', v_m.id, p_actor, v_m.team_budget_category_id, v_m.team_budget_item_id,
      v_how, 'Reference ' || v_m.ref)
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

-- ─── 7 · A club refund, take-off or cancel refuses a team's bill (/accounting carry-over, 2b) ─────────────────────────────
-- Two paths had no team check: Refund and take off the list (a paid team bill reached the team-list state rule and rolled back
-- as a bare error) and the paid cancel's function (the app refuses first, the function did not). Both bodies are mig 589's,
-- verbatim, with one refusal each (ES068). The online paths can't reach a team bill (rail is null, so no online payment).

create or replace function public.club_event_refund_take_off(p_org uuid, p_signup uuid, p_actor uuid, p_actor_name text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare v_s public.club_event_signups%rowtype; v_m public.club_event_payments%rowtype; v_r public.club_event_refunds%rowtype;
  v_left record;
begin
  if p_actor_name is null or char_length(btrim(p_actor_name)) = 0 then raise exception 'club_event_refund_take_off: who'; end if;
  perform 1 from club_events e where e.id = (select s.event_id from club_event_signups s where s.id = p_signup and s.org_id = p_org) for update;
  select * into v_s from club_event_signups s where s.id = p_signup and s.org_id = p_org for update;
  if not found or v_s.state = 'taken_off' then raise exception using errcode = 'ES003', message = 'club_event_signup_gone'; end if;
  select * into v_m from club_event_payments m where m.signup_id = p_signup for update;
  if not found then raise exception using errcode = 'ES040', message = 'club_event_nothing_to_refund'; end if;
  -- ▶ 633: a team's bill is never refunded or taken off here (part 4 builds a team's refund).
  if v_m.team_name is not null then raise exception using errcode = 'ES068', message = 'club_event_team_bill_not_refunded_here'; end if;
  if v_m.state = 'clearing' then raise exception using errcode = 'ES030', message = 'club_event_paid_signup_stays'; end if;
  select * into v_r from club_event_refunds r where r.payment_id = v_m.id and r.reason in ('cancel', 'take_off') and r.status <> 'void';
  if found then
    return jsonb_build_object('refundId', v_r.id, 'status', v_r.status, 'rail', v_r.rail, 'already', true);
  end if;
  if not club_event_refundable(v_m) then raise exception using errcode = 'ES040', message = 'club_event_nothing_to_refund'; end if;
  -- ▶ 589: an open request ends here; the take-off refunds everything left.
  update club_event_withdraw_requests set state = 'closed', closed_by = 'take_off', answered_at = now()
   where payment_id = v_m.id and state = 'open';
  select * into v_left from club_event_refund_left(v_m);
  if v_left.tickets + v_left.fee <= 0 then
    -- ▶ 589: all of it already refunded in Stripe: off the list, no money moving (/accounting 4B MUST 5)
    perform club_event_signup_off_refunded(v_s.id, 'taken_off');
    return jsonb_build_object('refundId', null, 'status', 'nothing', 'rail', null, 'already', false);
  end if;
  v_r := club_event_refund_open_parts(v_m, 'take_off', v_left.tickets, v_left.fee, p_actor, p_actor_name);
  if v_r.status = 'by_hand' then perform club_event_refund_ends_signup(v_r); end if;
  return jsonb_build_object('refundId', v_r.id, 'status', v_r.status, 'rail', v_r.rail, 'already', false);
end $$;
revoke all on function public.club_event_refund_take_off(uuid, uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.club_event_refund_take_off(uuid, uuid, uuid, text) to service_role;

create or replace function public.club_event_paid_cancel(p_org uuid, p_event uuid, p_actor uuid, p_actor_name text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare v_event public.club_events%rowtype; v_s record; v_m public.club_event_payments%rowtype; v_r public.club_event_refunds%rowtype;
  v_out jsonb := '[]'::jsonb; v_kind text; v_left record;
begin
  if p_actor_name is null or char_length(btrim(p_actor_name)) = 0 then raise exception 'club_event_paid_cancel: who'; end if;
  select * into v_event from club_events e where e.id = p_event and e.org_id = p_org for update;
  if not found then raise exception using errcode = 'ES003', message = 'club_event_gone'; end if;
  if v_event.cancelled_at is not null then raise exception using errcode = 'ES043', message = 'club_event_already_cancelled'; end if;
  -- ▶ 633: an event a team was billed for is not cancelled here (the app says so first; part 4 builds it).
  if exists (select 1 from club_event_payments m where m.org_id = p_org and m.event_id = p_event and m.team_name is not null) then
    raise exception using errcode = 'ES068', message = 'club_event_team_bill_not_refunded_here';
  end if;
  for v_s in select s.id, s.state from club_event_signups s where s.event_id = p_event and s.state = 'coming' order by s.created_at, s.id for update loop
    select * into v_m from club_event_payments m where m.signup_id = v_s.id for update;
    if not found then continue; end if;
    v_kind := null; v_r := null;
    -- ▶ 589: a request still open ends with the cancel, whose refund is everything left (build prompt point 6).
    update club_event_withdraw_requests set state = 'closed', closed_by = 'cancel', answered_at = now()
     where payment_id = v_m.id and state = 'open';
    if v_m.state = 'held' and v_m.rail is not null then
      continue;
    elsif v_m.state = 'held' then
      update club_event_payments set state = 'ended', ended_at = now(), ended_by = 'club', updated_at = now() where id = v_m.id;
      update club_event_signups set state = 'ended', ended_at = now(), updated_at = now() where id = v_s.id;
      v_kind := 'held';
    elsif v_m.state = 'paid' and v_m.reversed_at is not null and v_m.received_again_at is null then
      update club_event_signups set state = 'ended', ended_at = now(), updated_at = now() where id = v_s.id;
      v_kind := 'taken_back';
    elsif v_m.state in ('paid', 'clearing') then
      select * into v_r from club_event_refunds r where r.payment_id = v_m.id and r.reason in ('cancel', 'take_off') and r.status <> 'void';
      if not found then
        select * into v_left from club_event_refund_left(v_m);
        if v_left.tickets + v_left.fee <= 0 then
          -- ▶ 589: everything already refunded (in Stripe, or by withdrawals): it ends, no money moving
          perform club_event_signup_off_refunded(v_s.id, 'ended');
          v_kind := 'refunded_before';
          v_r := null;
        else
          v_r := club_event_refund_open(v_m, 'cancel', p_actor, p_actor_name);
        end if;
      end if;
      if v_kind is null then
        v_kind := case v_r.status when 'waiting' then 'clearing' when 'by_hand' then 'by_hand' else 'online' end;
      end if;
    else
      continue;
    end if;
    v_out := v_out || jsonb_build_array(jsonb_build_object('signupId', v_s.id, 'paymentId', v_m.id, 'kind', v_kind,
      'refundId', v_r.id, 'status', v_r.status, 'rail', v_r.rail, 'amountCents', coalesce(v_r.amount_cents, 0)));
  end loop;
  update club_events set cancelled_at = now(), updated_at = now() where id = p_event;
  return jsonb_build_object('signups', v_out);
end $$;
revoke all on function public.club_event_paid_cancel(uuid, uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.club_event_paid_cancel(uuid, uuid, uuid, text) to service_role;

-- ─── 8 · We've sent it and Take it back: the team's money people (the record is written only by functions, mig 578) ─────────
-- The coach's route proves a live seat with money WRITE access; these re-assert the bill's club and team and lock it. The
-- season the payment counts in follows by the trigger above. Answers {ok} or {ok:false, code}: not_found, received, sent,
-- unsent (the route words each one). No notice (ask 75).
create or replace function public.club_event_team_bill_sent(p_org uuid, p_payment uuid, p_team uuid, p_on date, p_method text,
  p_reference text, p_by uuid, p_by_name text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare v_m public.club_event_payments%rowtype;
begin
  if p_on is null then raise exception 'club_event_team_bill_sent: day'; end if;
  -- The season lock first, then the row (the order the season-start trigger takes them).
  perform pg_advisory_xact_lock_shared(hashtextextended('club_team_seasons:' || p_team::text, 0));
  select * into v_m from club_event_payments m
   where m.id = p_payment and m.org_id = p_org and m.rep_team_id = p_team and m.team_name is not null for update;
  if not found then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  if v_m.state = 'paid' then return jsonb_build_object('ok', false, 'code', 'received'); end if;
  if v_m.state <> 'held' then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  if v_m.team_sent_at is not null then return jsonb_build_object('ok', false, 'code', 'sent'); end if;
  update club_event_payments set team_sent_at = now(), team_sent_on = p_on, team_sent_method = p_method,
         team_sent_reference = nullif(btrim(p_reference), ''), team_sent_by = p_by,
         team_sent_by_name = nullif(left(btrim(p_by_name), 120), ''), updated_at = now()
   where id = v_m.id;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.club_event_team_bill_sent(uuid, uuid, uuid, date, text, text, uuid, text) from public, anon, authenticated;
grant execute on function public.club_event_team_bill_sent(uuid, uuid, uuid, date, text, text, uuid, text) to service_role;

create or replace function public.club_event_team_bill_take_back(p_org uuid, p_payment uuid, p_team uuid)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare v_m public.club_event_payments%rowtype;
begin
  select * into v_m from club_event_payments m
   where m.id = p_payment and m.org_id = p_org and m.rep_team_id = p_team and m.team_name is not null for update;
  if not found then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  if v_m.state = 'paid' then return jsonb_build_object('ok', false, 'code', 'received'); end if;
  if v_m.state <> 'held' then return jsonb_build_object('ok', false, 'code', 'not_found'); end if;
  if v_m.team_sent_at is null then return jsonb_build_object('ok', false, 'code', 'unsent'); end if;
  update club_event_payments set team_sent_at = null, team_sent_on = null, team_sent_method = null, team_sent_reference = null,
         team_sent_by = null, team_sent_by_name = null, updated_at = now()
   where id = v_m.id;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.club_event_team_bill_take_back(uuid, uuid, uuid) from public, anon, authenticated;
grant execute on function public.club_event_team_bill_take_back(uuid, uuid, uuid) to service_role;

commit;

notify pgrst, 'reload schema';
