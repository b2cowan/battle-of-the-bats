-- 654 · A team's event refund cannot be dated before the team's money arrived
--
-- Online payments, one standard, Stage 4 walk (§677) owner call 3, RULED 2026-12-15: "refuse it like the others". Mark refunded
-- on a family's sign-up already refuses a day earlier than the payment (mig 638, club_event_refund_marked: p_on < paid_on). A
-- team's give-back (club_event_team_refund_marked, reason 'team_take_off') had no such check, so a refund could be dated before
-- the team had paid anything.
--
--   club_event_team_refund_marked   RE-CREATED from mig 647, same signature (▶ 654). Refuses (ES037, "club_event_payment_refused",
--                                   the same refusal a family's sign-up gets) a sent day earlier than the first day any of the
--                                   team's money was received (the earliest club_event_team_bill_pays.received_on). A bill with
--                                   no money received yet has nothing to compare, and nothing a refund could come from.
--
-- Deliberately the LOOSER rule (lean flexible, owner 2026-12-07): a family's sign-up is checked against its last received day
-- (paid_on); a team's bill can be paid in parts, and a refund is drawn from the newest part first, so a refund dated between
-- two parts passes here though the part it was drawn from arrived later. Tightening that is a product call, not a defect found.
--
-- Adds NO tables and NO columns: the check:migrations drift gate cannot see a function body, so this is tracked in
-- MANUAL_PROD_STEPS.json. ORDER: after 647 (it re-creates 647's body, keeping its closed-year handling).

create or replace function public.club_event_team_refund_marked(p_org uuid, p_refund uuid, p_on date, p_method text, p_actor uuid, p_actor_name text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_r public.club_event_refunds%rowtype; v_m public.club_event_payments%rowtype; v_day date; v_how text; v_ledger uuid; v_cat uuid; v_item uuid;
  v_line text; v_tickets uuid; v_tax uuid; v_team uuid; v_left int; v_pay record; v_take int; v_first date;
begin
  if p_actor_name is null or char_length(btrim(p_actor_name)) = 0 then raise exception 'club_event_team_refund_marked: who'; end if;
  select * into v_r from club_event_refunds where id = p_refund and org_id = p_org and reason = 'team_take_off';
  if not found then raise exception using errcode = 'ES041', message = 'club_event_refund_not_by_hand'; end if;
  select * into v_m from club_event_payments m where m.id = v_r.payment_id;
  if v_m.event_id is not null then perform 1 from club_events e where e.id = v_m.event_id for update; end if;
  if v_m.signup_id is not null then perform 1 from club_event_signups s where s.id = v_m.signup_id for update; end if;
  select * into v_m from club_event_payments m where m.id = v_r.payment_id for update;
  select * into v_r from club_event_refunds where id = p_refund for update;
  if v_r.status <> 'by_hand' then raise exception using errcode = 'ES041', message = 'club_event_refund_not_by_hand'; end if;
  if p_on is null or p_on > (now() at time zone 'America/Toronto')::date or p_method not in ('etransfer', 'cash', 'cheque', 'other') then
    raise exception using errcode = 'ES037', message = 'club_event_payment_refused';
  end if;
  -- ▶ 654: the money cannot go back before it arrived (a family's sign-up refuses the same, mig 638).
  select min(p.received_on) into v_first from club_event_team_bill_pays p where p.payment_id = v_m.id and p.received_on is not null;
  if v_first is not null and p_on < v_first then
    raise exception using errcode = 'ES037', message = 'club_event_payment_refused';
  end if;
  v_day := club_sponsor_book_day(p_org, p_on);
  v_how := case p_method when 'etransfer' then 'E-transfer' when 'cash' then 'Cash' when 'cheque' then 'Cheque' else 'Other' end;
  v_ledger := club_general_ledger(p_org);
  select w.category_id, w.tickets_item_id into v_cat, v_item from club_event_money_word(p_org) w;
  v_line := club_event_line_name(v_m) || ', ' || left(v_m.team_name, 120);
  if v_r.tickets_cents - v_r.tickets_tax_cents > 0 then
    insert into accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category,
      source_module, source_entity_id, created_by, budget_category_id, budget_item_id, payment_method, notes)
    values (v_ledger, v_day, 'Refunded · ' || v_line, (v_r.tickets_cents - v_r.tickets_tax_cents) / 100.0, 'expense', 'posted',
      'event_tickets', 'club_event', v_m.id, p_actor, v_cat, v_item, v_how, 'Reference ' || v_m.ref)
    returning id into v_tickets;
  end if;
  if v_r.tickets_tax_cents > 0 then
    insert into accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category,
      source_module, source_entity_id, created_by, payment_method, notes)
    values (v_ledger, v_day, coalesce(v_m.tax_name, 'GST/HST') || ' back · ' || v_line, v_r.tickets_tax_cents / 100.0, 'expense',
      'posted', 'gst_hst_collected', 'club_event', v_m.id, p_actor, v_how, 'Reference ' || v_m.ref)
    returning id into v_tax;
  end if;
  if v_m.rep_team_id is not null then
    insert into accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category,
      source_module, source_entity_id, created_by, budget_category_id, budget_item_id, payment_method, notes)
    -- ▶ 647: the team's own book is the coaches', never under the club's fiscal lock: its line keeps the real day (/accounting S-C2).
    values (club_team_ledger(p_org, v_m.rep_team_id), p_on, 'Refunded · ' || club_event_line_name(v_m), v_r.amount_cents / 100.0,
      'income', 'posted', 'event_tickets', 'club_event_team_bill', v_m.id, p_actor, v_m.team_budget_category_id, v_m.team_budget_item_id,
      v_how, 'Reference ' || v_m.ref)
    returning id into v_team;
  end if;
  v_left := v_r.amount_cents;
  for v_pay in select p.id, p.amount_cents - p.back_cents as room from club_event_team_bill_pays p
                where p.payment_id = v_m.id and p.received_on is not null and p.amount_cents > p.back_cents
                order by p.received_on desc, p.created_at desc loop
    exit when v_left <= 0;
    v_take := least(v_left, v_pay.room);
    update club_event_team_bill_pays set back_cents = back_cents + v_take where id = v_pay.id;
    v_left := v_left - v_take;
  end loop;
  -- ▶ 647: the refund keeps the day it was sent; the club's lines moved out of a closed fiscal year carry it.
  perform club_book_lines_sent_on(array[v_tickets, v_tax], p_on);
  update club_event_refunds set status = 'succeeded', succeeded_at = now(), refunded_on = p_on, by_hand_method = p_method,
         marked_by = p_actor, marked_by_name = left(btrim(p_actor_name), 120), marked_at = now(),
         tickets_entry_id = v_tickets, tax_entry_id = v_tax, team_entry_id = v_team
   where id = v_r.id;
  perform club_event_team_bill_settle(v_m.id);
  return jsonb_build_object('refundId', v_r.id, 'creditNoteId', null);
end $$;
revoke all on function public.club_event_team_refund_marked(uuid, uuid, date, text, uuid, text) from public, anon, authenticated;
grant execute on function public.club_event_team_refund_marked(uuid, uuid, date, text, uuid, text) to service_role;
