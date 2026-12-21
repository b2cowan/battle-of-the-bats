-- 669 · A camp gives money back (Board Ready Stage 7 Session 4, second half; C11, C13, C15). The functions over 668's refund tables.
--
--   · ASK TO WITHDRAW (club_camp_withdraw_ask): once a child has paid, the family asks, per session; the club answers. One open
--     request per sign-up: asking again adds to it. A child with nothing paid still leaves at once (666's club_camp_family_act).
--   · ONE REFUND IS ONE ACT (club_camp_refund_open): an amount off the chosen children-and-sessions, spread over their payments
--     newest first, each capped at what it still holds. A part paid online goes back the way it came (the server asks Stripe);
--     a part the club was handed waits for the club to say it sent it (by_hand). Taking the child off happens in the same step.
--   · A PART BOOKS WHEN IT IS SETTLED (club_camp_refund_part_done): a visible money-out line under the same item, never a void.
--     Our fee is kept; the family's card fee goes back only when the club cancelled.
--   · A TAXABLE CAMP'S REFUND gets ONE credit note, when its last part settles; every settled part reissues the child's receipt.
--
-- A refund's tax is the payment's tax before it less the tax after it (running total), so a payment refunded whole gives back
-- exactly the tax it held. ORDER on production: after 668. Re-runnable.

begin;
set local lock_timeout = '15s';

-- What each payment still holds of each line (standing money less what went back or is going).
create or replace function public.club_camp_held_by_payment(p_record uuid, p_lines uuid[])
returns table(payment_id uuid, line_id uuid, room_cents integer, fee_room_cents integer)
language sql stable security definer set search_path = public, pg_temp as $$
  select s.payment_id, s.line_id, (s.amount_cents - coalesce(b.amt, 0))::int, (s.fee_cents - coalesce(b.fee, 0))::int
    from club_camp_payments p join club_camp_payment_shares s on s.payment_id = p.id
    left join lateral (select sum(x.amount_cents) as amt, sum(x.fee_cents) as fee from club_camp_refund_shares x
                         join club_camp_refund_parts t on t.id = x.part_id and t.payment_id = p.id and t.status <> 'void'
                        where x.line_id = s.line_id) b on true
   where p.record_id = p_record and p.state in ('paid', 'clearing') and s.line_id = any(p_lines) and s.amount_cents > coalesce(b.amt, 0)
$$;
revoke all on function public.club_camp_held_by_payment(uuid, uuid[]) from public, anon, authenticated;
grant execute on function public.club_camp_held_by_payment(uuid, uuid[]) to service_role;

-- One part off one payment, across the lines by what each still holds in it. p_fee: the family's card fee goes back too (the
-- lines taken whole give back their whole share of it).
create or replace function public.club_camp_refund_part_make(p_refund public.club_camp_refunds, p_payment uuid, p_lines uuid[], p_take integer, p_fee boolean, p_fee_exact integer)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_p public.club_camp_payments%rowtype; v_l uuid[]; v_room int[]; v_froom int[]; v_amt int[]; v_tx int[]; v_fees int[] := '{}'; v_bp int;
  v_before int; v_fbefore int; v_tax int; v_fee int := 0; v_ftax int := 0; v_ftaxes int[]; v_status text; v_id uuid; v_live boolean := false; v_op uuid; i int;
begin
  select * into v_p from club_camp_payments where id = p_payment;
  select tax_rate_bp into v_bp from club_camp_records where id = p_refund.record_id;
  select array_agg(h.line_id order by h.line_id), array_agg(h.room_cents order by h.line_id), array_agg(greatest(h.fee_room_cents, 0) order by h.line_id)
    into v_l, v_room, v_froom from club_camp_held_by_payment(p_refund.record_id, p_lines) h where h.payment_id = p_payment;
  v_amt := club_camp_split(p_take, v_room);
  select coalesce(sum(t.amount_cents), 0)::int into v_before from club_camp_refund_parts t where t.payment_id = p_payment and t.status <> 'void';
  v_tax := club_camp_tax_inside(v_p.amount_cents - v_before, v_bp) - club_camp_tax_inside(v_p.amount_cents - v_before - p_take, v_bp);
  v_tx := club_camp_split(v_tax, v_amt);
  for i in 1 .. cardinality(v_l) loop
    v_fees := v_fees || case when p_fee and v_p.fee_payer = 'family' and v_amt[i] = v_room[i] then v_froom[i] else 0 end;
  end loop;
  if coalesce(p_fee_exact, 0) > 0 then v_fees := club_camp_split(p_fee_exact, v_amt); end if;
  select coalesce(sum(x), 0) into v_fee from unnest(v_fees) x;
  if v_fee > 0 and v_p.fee_tax_cents > 0 then
    select coalesce(sum(t.fee_cents), 0)::int into v_fbefore from club_camp_refund_parts t where t.payment_id = p_payment and t.status <> 'void';
    v_ftax := round(v_p.fee_tax_cents::numeric * least(v_fbefore + v_fee, v_p.fee_cents) / v_p.fee_cents)::int
            - round(v_p.fee_tax_cents::numeric * least(v_fbefore, v_p.fee_cents) / v_p.fee_cents)::int;
  end if;
  v_ftaxes := club_camp_split(v_ftax, v_fees);
  if v_p.method in ('card', 'bank_debit') then
    v_op := v_p.online_payment_id;
    select o.livemode into v_live from online_payments o where o.id = v_op;
    v_status := case when v_p.state = 'clearing' or exists (select 1 from online_payment_disputes d where d.online_payment_id = v_op and d.closed_at is null)
                     then 'waiting' else 'pending' end;
  else
    v_status := 'by_hand';
  end if;
  insert into club_camp_refund_parts(org_id, refund_id, payment_id, online_payment_id, amount_cents, tax_cents, fee_cents, fee_tax_cents, status, livemode)
  values (p_refund.org_id, p_refund.id, p_payment, v_op, p_take, v_tax, v_fee, v_ftax, v_status, coalesce(v_live, false)) returning id into v_id;
  for i in 1 .. cardinality(v_l) loop
    if v_amt[i] > 0 then
      insert into club_camp_refund_shares(part_id, line_id, org_id, amount_cents, tax_cents, fee_cents, fee_tax_cents)
      values (v_id, v_l[i], p_refund.org_id, v_amt[i], v_tx[i], v_fees[i], v_ftaxes[i]);
    end if;
  end loop;
  return v_id;
end $$;
revoke all on function public.club_camp_refund_part_make(public.club_camp_refunds, uuid, uuid[], integer, boolean, integer) from public, anon, authenticated;

-- The refund, whole: its parts, and the children off when that was the answer.
--   p_lines  the record lines it comes off · p_amount null = everything they hold, 0 = nothing goes back (with p_off only)
--   p_reason withdraw · take_off · part · cancel (the club cancelled: the card fee goes back, and put back the child owes again)
--   p_off    take the children off those sessions in the same step (withdraw, take_off)
-- Refuses ES003 (gone), ES097 (more than those sessions hold; detail = what they hold), ES098 (the family is on the pay page).
-- Returns { refundId (null when nothing was held), parts: [{ id, status }], offered: [row ids newly offered a spot] }.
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
  end if;
  return jsonb_build_object('refundId', v_f.id, 'offered', to_jsonb(v_offered), 'parts',
    (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'status', t.status) order by t.created_at, t.id), '[]'::jsonb) from club_camp_refund_parts t where t.id = any(v_parts)));
end $$;
revoke all on function public.club_camp_refund_open(uuid, uuid, uuid[], integer, text, boolean, uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.club_camp_refund_open(uuid, uuid, uuid[], integer, text, boolean, uuid, uuid, text) to service_role;

-- When the last part is settled: the refund is done, and a taxable camp's gets its one credit note (/accounting S1 (e)).
create or replace function public.club_camp_refund_finish(p_refund uuid)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare v_f public.club_camp_refunds%rowtype; v_r public.club_camp_records%rowtype; v_seq int; v_no text; v_amt int; v_tax int; v_fee int; v_ftax int; v_day date := (now() at time zone 'America/Toronto')::date;
begin
  select * into v_f from club_camp_refunds where id = p_refund for update;
  if v_f.settled_at is not null or exists (select 1 from club_camp_refund_parts t where t.refund_id = p_refund and t.status in ('pending', 'waiting', 'by_hand')) then return; end if;
  update club_camp_refunds set settled_at = now() where id = p_refund;
  select * into v_r from club_camp_records where id = v_f.record_id;
  select coalesce(sum(t.amount_cents), 0)::int, coalesce(sum(t.tax_cents), 0)::int, coalesce(sum(t.fee_cents), 0)::int, coalesce(sum(t.fee_tax_cents), 0)::int
    into v_amt, v_tax, v_fee, v_ftax from club_camp_refund_parts t where t.refund_id = p_refund and t.status = 'succeeded';
  if v_r.tax_class <> 'taxable' or v_amt = 0 then return; end if;
  if v_f.note_number is not null then
    v_no := v_f.note_number;
  else
    select coalesce(max((regexp_match(x.note_number, '-C([0-9]+)$'))[1]::int), 0) + 1 into v_seq
      from club_camp_refunds x where x.record_id = v_f.record_id and x.note_number is not null;
    v_no := v_r.ref || '-C' || v_seq;
  end if;
  update club_camp_refunds set note_number = v_no, note_issued_on = v_day, note_body = jsonb_build_object(
    'number', v_no, 'ref', v_r.ref, 'camp', v_r.camp_name, 'payer', v_r.contact_name, 'seller', v_r.seller_name, 'address', v_r.seller_address,
    'taxName', v_r.tax_name, 'taxBp', v_r.tax_rate_bp, 'taxNumber', v_r.tax_number, 'amount', v_amt, 'tax', v_tax, 'fee', v_fee, 'feeTax', v_ftax,
    'children', (select coalesce(jsonb_agg(jsonb_build_object('child', x.child_name, 'session', x.session_name, 'first', x.session_first, 'last', x.session_last, 'cents', x.cents)
                    order by x.child_position, x.session_first), '[]'::jsonb)
                   from (select l.child_name, l.child_position, l.session_name, l.session_first, l.session_last, sum(s.amount_cents) as cents
                           from club_camp_refund_shares s join club_camp_refund_parts t on t.id = s.part_id and t.refund_id = p_refund and t.status = 'succeeded'
                           join club_camp_record_lines l on l.id = s.line_id group by l.id) x))
   where id = p_refund;
end $$;
revoke all on function public.club_camp_refund_finish(uuid) from public, anon, authenticated;

-- A part went back: its lines out of the books, the online payment's status, the receipts. Once: a second call changes nothing.
create or replace function public.club_camp_refund_part_done(p_part uuid, p_stripe_refund text, p_on date, p_method text, p_actor uuid)
returns boolean language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_t public.club_camp_refund_parts%rowtype; v_p public.club_camp_payments%rowtype; v_f public.club_camp_refunds%rowtype; v_r public.club_camp_records%rowtype;
  v_today date := (now() at time zone 'America/Toronto')::date; v_day date; v_cat uuid; v_item uuid; v_ledger uuid; v_line text; v_how text;
  v_a uuid; v_b uuid; v_c uuid; v_d uuid; v_tax int; v_k record; v_note text;
begin
  select * into v_t from club_camp_refund_parts where id = p_part;
  if not found then return false; end if;
  select * into v_f from club_camp_refunds where id = v_t.refund_id;
  v_r := club_camp_record_lock(v_f.record_id);
  select * into v_p from club_camp_payments where id = v_t.payment_id for update;
  select * into v_t from club_camp_refund_parts where id = p_part for update;
  if v_t.status in ('succeeded', 'void') then return false; end if;
  v_day := club_sponsor_book_day(v_t.org_id, least(coalesce(p_on, v_today), v_today));
  -- A payment taken back meanwhile (a lost dispute, a debit reversed) already left the books whole.
  if v_p.state = 'paid' then
    select w.category_id, w.fees_item_id into v_cat, v_item from club_camp_money_word(v_t.org_id) w;
    v_ledger := club_general_ledger(v_t.org_id);
    v_line := club_camp_line_name(v_r, (select array_agg(s.line_id) from club_camp_refund_shares s where s.part_id = p_part), false);
    v_how := club_camp_how_word(coalesce(p_method, v_p.method), null);
    v_note := 'Reference ' || v_r.ref;
    if v_t.amount_cents - v_t.tax_cents > 0 then
      insert into accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category, source_module, source_entity_id, created_by,
        budget_category_id, budget_item_id, payment_method, notes)
      values (v_ledger, v_day, 'Refunded · ' || v_line, (v_t.amount_cents - v_t.tax_cents) / 100.0, 'expense', 'posted', 'camp_fees', 'club_camp', v_r.id, p_actor,
        v_cat, v_item, v_how, v_note) returning id into v_a;
    end if;
    -- The family's card fee, back on a cancel: out of the income line it was booked on, or the club's cost when none was.
    if v_t.fee_cents > 0 and v_p.fee_entry_id is not null and v_t.fee_cents > v_t.fee_tax_cents then
      insert into accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category, source_module, source_entity_id, created_by,
        budget_category_id, budget_item_id, payment_method, notes)
      values (v_ledger, v_day, 'Processing fee refunded · ' || v_line, (v_t.fee_cents - v_t.fee_tax_cents) / 100.0, 'expense', 'posted', 'camp_fees', 'club_camp', v_r.id, p_actor,
        v_cat, v_item, v_how, v_note) returning id into v_b;
    elsif v_t.fee_cents > 0 then
      v_d := club_camp_cost_out(v_t.org_id, v_r.id, v_day, 'Payment processing · ' || v_line, v_t.fee_cents / 100.0, v_how);
    end if;
    v_tax := v_t.tax_cents + case when v_b is not null then v_t.fee_tax_cents else 0 end;
    if v_tax > 0 then
      insert into accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category, source_module, source_entity_id, created_by,
        payment_method, notes)
      values (v_ledger, v_day, coalesce(v_r.tax_name, 'GST/HST') || ' back · ' || v_line, v_tax / 100.0, 'expense', 'posted', 'gst_hst_collected', 'club_camp', v_r.id, p_actor,
        v_how, v_note) returning id into v_c;
    end if;
    perform club_book_lines_sent_on(array_remove(array[v_a, v_b, v_c, v_d], null), least(coalesce(p_on, v_today), v_today));
  end if;
  update club_camp_refund_parts set status = 'succeeded', refunded_on = least(coalesce(p_on, v_today), v_today), method = coalesce(p_method, v_p.method),
         stripe_refund_id = coalesce(p_stripe_refund, stripe_refund_id), fees_entry_id = v_a, fee_entry_id = v_b, tax_entry_id = v_c, cost_entry_id = v_d,
         failure_reason = null, settled_at = now()
   where id = p_part;
  if v_p.online_payment_id is not null then
    perform set_config('flhq.online_payment_write', 'on', true);
    update online_payments set status = club_camp_online_status(v_p.id), updated_at = now()
     where id = v_p.online_payment_id and status in ('paid', 'partly_refunded');
    perform set_config('flhq.online_payment_write', 'off', true);
  end if;
  perform club_camp_refund_finish(v_t.refund_id);
  for v_k in select distinct l.child_key from club_camp_refund_shares s join club_camp_record_lines l on l.id = s.line_id where s.part_id = p_part order by 1 loop
    perform club_camp_receipt_issue(v_r.id, v_k.child_key);
  end loop;
  return true;
end $$;
revoke all on function public.club_camp_refund_part_done(uuid, text, date, text, uuid) from public, anon, authenticated;
grant execute on function public.club_camp_refund_part_done(uuid, text, date, text, uuid) to service_role;

-- Stripe refused it, or took it back after accepting it: the club sends that part itself. Lines it booked are voided, and a
-- credit note it had been counted on is written again when it is settled.
create or replace function public.club_camp_refund_part_failed(p_part uuid, p_reason text)
returns boolean language plpgsql security definer set search_path = public, pg_temp as $$
declare v_t public.club_camp_refund_parts%rowtype; v_rec uuid; v_k record;
begin
  select * into v_t from club_camp_refund_parts where id = p_part;
  if not found then return false; end if;
  select record_id into v_rec from club_camp_refunds where id = v_t.refund_id;
  perform club_camp_record_lock(v_rec);
  select * into v_t from club_camp_refund_parts where id = p_part for update;
  if v_t.status in ('by_hand', 'void') or v_t.online_payment_id is null then return false; end if;
  if v_t.status = 'succeeded' then
    update accounting_entries set status = 'void', void_reason = 'The refund did not go through', voided_at = now(), updated_at = now()
     where id in (v_t.fees_entry_id, v_t.fee_entry_id, v_t.tax_entry_id, v_t.cost_entry_id) and status <> 'void';
    update club_camp_refunds set settled_at = null, note_issued_on = null, note_body = null where id = v_t.refund_id;
  end if;
  update club_camp_refund_parts set status = 'by_hand', refunded_on = null, method = null, settled_at = null, fees_entry_id = null, fee_entry_id = null,
         tax_entry_id = null, cost_entry_id = null, failure_reason = left(coalesce(p_reason, 'failed'), 300) where id = p_part;
  if v_t.status = 'succeeded' then
    perform set_config('flhq.online_payment_write', 'on', true);
    update online_payments set status = club_camp_online_status(v_t.payment_id), updated_at = now()
     where id = v_t.online_payment_id and status in ('partly_refunded', 'refunded');
    perform set_config('flhq.online_payment_write', 'off', true);
    for v_k in select distinct l.child_key from club_camp_refund_shares s join club_camp_record_lines l on l.id = s.line_id where s.part_id = p_part order by 1 loop
      perform club_camp_receipt_issue(v_rec, v_k.child_key);
    end loop;
  end if;
  return true;
end $$;
revoke all on function public.club_camp_refund_part_failed(uuid, text) from public, anon, authenticated;
grant execute on function public.club_camp_refund_part_failed(uuid, text) to service_role;

-- "Mark refunded": the club sent a part itself. Refuses ES041 (not one to send by hand), ES037 (a bad day or way).
create or replace function public.club_camp_refund_marked(p_org uuid, p_part uuid, p_on date, p_method text, p_actor uuid)
returns boolean language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not exists (select 1 from club_camp_refund_parts t where t.id = p_part and t.org_id = p_org and t.status = 'by_hand') then
    raise exception using errcode = 'ES041', message = 'club_event_refund_not_by_hand';
  end if;
  if p_on is null or p_on > (now() at time zone 'America/Toronto')::date or p_method not in ('etransfer', 'cash', 'cheque', 'other')
     or p_on < (select p.paid_on from club_camp_refund_parts t join club_camp_payments p on p.id = t.payment_id where t.id = p_part) then
    raise exception using errcode = 'ES037', message = 'club_event_payment_refused';
  end if;
  return club_camp_refund_part_done(p_part, null, p_on, p_method, p_actor);
end $$;
revoke all on function public.club_camp_refund_marked(uuid, uuid, date, text, uuid) from public, anon, authenticated;
grant execute on function public.club_camp_refund_marked(uuid, uuid, date, text, uuid) to service_role;

-- A waiting part's dispute closed (won, or an inquiry that ended): it goes out now.
create or replace function public.club_camp_refund_parts_release()
returns integer language plpgsql security definer set search_path = public, pg_temp as $$
declare v_n int;
begin
  update club_camp_refund_parts t set status = 'pending'
   where t.status = 'waiting' and exists (select 1 from club_camp_payments p where p.id = t.payment_id and p.state = 'paid')
     and not exists (select 1 from online_payment_disputes d where d.online_payment_id = t.online_payment_id and d.closed_at is null);
  get diagnostics v_n = row_count;
  return v_n;
end $$;
revoke all on function public.club_camp_refund_parts_release() from public, anon, authenticated;
grant execute on function public.club_camp_refund_parts_release() to service_role;

-- A refund made in the club's own Stripe dashboard: found by its Stripe id, or recorded now against what that payment still
-- holds (camp fees first, then the family's card fee). The caller settles the part with Stripe's answer. Null: nothing left it
-- could be for (the server tells the club).
create or replace function public.club_camp_refund_from_stripe(p_online_payment uuid, p_stripe_refund text, p_total integer)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare v_id uuid; v_p public.club_camp_payments%rowtype; v_f public.club_camp_refunds%rowtype; v_lines uuid[]; v_room int; v_froom int; v_take int;
begin
  select id into v_id from club_camp_refund_parts where stripe_refund_id = p_stripe_refund;
  if v_id is not null then return v_id; end if;
  select p.* into v_p from club_camp_payments p where p.online_payment_id = p_online_payment;
  if not found then return null; end if;
  perform club_camp_record_lock(v_p.record_id);
  select id into v_id from club_camp_refund_parts where stripe_refund_id = p_stripe_refund;
  if v_id is not null then return v_id; end if;
  -- One of ours whose answer was lost: the same amount, asked and never settled.
  select t.id into v_id from club_camp_refund_parts t where t.payment_id = v_p.id and t.status = 'pending' and t.stripe_refund_id is null and t.amount_cents + t.fee_cents = p_total limit 1;
  if v_id is not null then update club_camp_refund_parts set stripe_refund_id = p_stripe_refund where id = v_id; return v_id; end if;
  select array_agg(s.line_id) into v_lines from club_camp_payment_shares s where s.payment_id = v_p.id;
  select coalesce(sum(h.room_cents), 0)::int, coalesce(sum(greatest(h.fee_room_cents, 0)), 0)::int into v_room, v_froom
    from club_camp_held_by_payment(v_p.record_id, v_lines) h where h.payment_id = v_p.id;
  v_take := least(p_total, v_room);
  if v_take <= 0 then return null; end if;
  insert into club_camp_refunds(org_id, record_id, reason, amount_cents, fee_cents) values (v_p.org_id, v_p.record_id, 'stripe_dashboard', v_take, least(p_total - v_take, v_froom))
  returning * into v_f;
  v_id := club_camp_refund_part_make(v_f, v_p.id, v_lines, v_take, false, least(p_total - v_take, v_froom));
  update club_camp_refund_parts set stripe_refund_id = p_stripe_refund, status = 'pending' where id = v_id;
  return v_id;
end $$;
revoke all on function public.club_camp_refund_from_stripe(uuid, text, integer) from public, anon, authenticated;
grant execute on function public.club_camp_refund_from_stripe(uuid, text, integer) to service_role;

-- "Ask to withdraw" (C11): p_rows = the children's sessions that have paid. Until a session starts. Asking again adds to the open
-- request. Refuses ES003 (the link no longer opens it), ES092 (a row that can't be asked for; detail = why).
create or replace function public.club_camp_withdraw_ask(p_org uuid, p_signup uuid, p_version integer, p_rows uuid[])
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare v_r public.club_camp_records%rowtype; v_lines uuid[]; v_id uuid; v_n int;
begin
  select * into v_r from club_camp_records r where r.signup_id = p_signup and r.org_id = p_org;
  if found then v_r := club_camp_record_lock(v_r.id); end if;
  if v_r.id is null or not exists (select 1 from club_camp_signups s where s.id = p_signup and s.link_version = p_version) then
    raise exception using errcode = 'ES003', message = 'club_event_signup_gone';
  end if;
  select array_agg(m.line_id), count(*)::int into v_lines, v_n
    from club_camp_money(v_r.event_id, p_signup) m join club_camp_child_sessions c on c.id = m.row_id join club_event_sessions s on s.id = c.session_id
   where m.row_id = any(p_rows) and m.held_cents > 0 and c.state = 'accepted' and now() < club_camp_session_starts_at(s);
  if v_n = 0 or v_n <> cardinality(p_rows) then raise exception using errcode = 'ES092', message = 'club_camp_wrong_state', detail = 'not_askable'; end if;
  update club_camp_withdraw_requests set line_ids = (select array_agg(distinct x) from unnest(line_ids || v_lines) x), club_told_at = null
   where record_id = v_r.id and state = 'open' returning id into v_id;
  if v_id is null then
    insert into club_camp_withdraw_requests(org_id, record_id, line_ids) values (p_org, v_r.id, v_lines) returning id into v_id;
  end if;
  return v_id;
end $$;
revoke all on function public.club_camp_withdraw_ask(uuid, uuid, integer, uuid[]) from public, anon, authenticated;
grant execute on function public.club_camp_withdraw_ask(uuid, uuid, integer, uuid[]) to service_role;

-- The club says no (p_note: its own words to the family), or the family changes its mind (p_drop). Refuses ES092 when answered.
create or replace function public.club_camp_withdraw_close(p_org uuid, p_request uuid, p_drop boolean, p_note text, p_actor uuid, p_actor_name text)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare v_id uuid;
begin
  update club_camp_withdraw_requests set state = case when p_drop then 'dropped' else 'declined' end, answered_at = now(), answered_by = p_actor,
         answered_by_name = left(nullif(btrim(coalesce(p_actor_name, '')), ''), 120), answer_note = left(nullif(btrim(coalesce(p_note, '')), ''), 500)
   where id = p_request and org_id = p_org and state = 'open' returning record_id into v_id;
  if v_id is null then raise exception using errcode = 'ES092', message = 'club_camp_wrong_state', detail = 'answered'; end if;
  return v_id;
end $$;
revoke all on function public.club_camp_withdraw_close(uuid, uuid, boolean, text, uuid, text) from public, anon, authenticated;
grant execute on function public.club_camp_withdraw_close(uuid, uuid, boolean, text, uuid, text) to service_role;

commit;

notify pgrst, 'reload schema';
