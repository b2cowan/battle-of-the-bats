-- 597 · Board Ready Stage 5 Part 4 Session 5, section A2 (owner yes 2026-12-04, "proceed as recommended"): three items from the
-- 4B Session 1 review's "left open" list (BOARD_READY_PLAN.md), fixed before paid events open.
--   #1 online_payment_reverse(): a lost dispute (or a returned bank debit) on a club event payment that was already PART refunded
--      took the whole original amount back again, so the refunded share was counted twice in the club's books (tickets, the family's
--      fee income and the GST/HST-back line). It now takes back only what the books still hold: the payment's posted lines less every
--      posted line of that payment's refunds. Only the event arm changes; the league, sponsorship and tournament arms are 584's,
--      copied verbatim (shared payment code live today). The 584 guard for a whole refund stays as it was. The family's processing
--      fee block (mig 501) DOES run for an event whose family-paid fee carried no tax (an exempt or unregistered club books the tickets
--      alone, so processing_cost_entry_id is empty); it now counts the fee shares the club's own refunds already returned (and costed),
--      not the league's refunds table, so a part refund and then a lost dispute costs the fee once.
--   #1b club_event_refund_done(): a refund that lands AFTER the payment was taken back (a withdrawal still pending when the dispute was
--      lost) books no lines: the loss already took the whole amount out of the books, so its lines would take that share out again.
--      The credit note, the receipt and the payment's status are as before.
--   #6 and #7 club_event_withdraw_answer(): the "nothing left to refund" guard (ES050) and the "a refund is still on its way" guard
--      (ES049) stood after the everyone branch. A yes for everyone now meets both. Same words to the club as a part yes.
-- Each body is the live one (584 / 592 / 594) with exactly the marked ▶ 597 changes.
-- Applies to dev only until the owner says; production takes it in order after 594 (MANUAL_PROD_STEPS.json).

begin;

-- Mig 584's reversal (shared payment code live today: only the event arm changes).
CREATE OR REPLACE FUNCTION public.online_payment_reverse(p_online_payment uuid, p_dispute text, p_reason text, p_detail text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_op public.online_payments%ROWTYPE; v_today date := (now() AT TIME ZONE 'America/Toronto')::date;
  v_it public.online_payment_items%ROWTYPE; v_row public.tournament_team_payments%ROWTYPE;
  v_entry uuid; v_refusal text; v_children jsonb := '[]'::jsonb; v_refresh jsonb; v_left numeric(12,2);
  v_card boolean; v_method text; v_taken numeric(12,2) := 0;
  v_fee_left numeric(12,2); v_fee_entry uuid; -- ▶ 501
  v_m public.club_event_payments%ROWTYPE; v_in numeric(12,2); v_tax numeric(12,2); v_taxline uuid; v_cat uuid; v_item uuid; v_ledger uuid; -- ▶ 581
BEGIN
  IF p_reason IS NOT NULL AND p_reason NOT IN ('insufficient_funds', 'account_closed', 'invalid_account', 'not_authorized') THEN
    RAISE EXCEPTION 'Invalid return reason';
  END IF;
  SELECT * INTO v_op FROM online_payments WHERE id = p_online_payment;
  IF NOT FOUND THEN RAISE EXCEPTION 'Online payment not found'; END IF;
  v_card := v_op.rail = 'card'; -- ▶ 390
  IF v_card AND p_dispute IS NULL THEN RAISE EXCEPTION 'A card payment is reversed only by a lost dispute.'; END IF;
  v_method := CASE WHEN v_card THEN 'online_card' ELSE 'online_bank' END;
  -- ▶ 388: once per dispute, whatever the payment reads now.
  IF v_op.status = 'reversed' OR (p_dispute IS NOT NULL AND EXISTS (SELECT 1 FROM online_payments o WHERE o.stripe_dispute_id = p_dispute)) THEN
    RETURN jsonb_build_object('already', true);
  END IF;
  IF v_op.landed_at IS NULL OR v_op.status NOT IN ('paid', 'partly_refunded', 'refunded') THEN
    RAISE EXCEPTION 'This payment never landed, so there is nothing to reverse.';
  END IF;

  -- Lock order: tournament → team (or season → registrations, or the event record) → payment.
  IF v_op.tournament_id IS NOT NULL THEN PERFORM 1 FROM tournaments WHERE id = v_op.tournament_id FOR NO KEY UPDATE; END IF; -- ▶ 391
  IF v_op.team_id IS NOT NULL THEN PERFORM 1 FROM teams WHERE id = v_op.team_id FOR UPDATE; END IF;
  IF v_op.season_id IS NOT NULL THEN
    PERFORM 1 FROM league_seasons s WHERE s.id = v_op.season_id FOR NO KEY UPDATE;
    PERFORM 1 FROM league_registrations r
     WHERE r.id IN (SELECT i.registration_id FROM online_payment_items i WHERE i.online_payment_id = v_op.id)
     ORDER BY r.id FOR UPDATE;
  END IF;
  IF v_op.club_event_payment_id IS NOT NULL THEN -- ▶ 581
    SELECT * INTO v_m FROM club_event_payments m WHERE m.id = v_op.club_event_payment_id FOR UPDATE;
  END IF;
  SELECT * INTO v_op FROM online_payments WHERE id = p_online_payment FOR UPDATE;
  IF v_op.status = 'reversed' THEN RETURN jsonb_build_object('already', true); END IF;

  PERFORM set_config('flhq.online_payment_write', 'on', true);
  IF v_op.flow = 'league_signup' THEN
    FOR v_it IN SELECT * FROM online_payment_items i WHERE i.online_payment_id = v_op.id AND i.entry_id IS NOT NULL
                 AND i.registration_id IS NOT NULL ORDER BY i.created_at, i.id LOOP
      SELECT v_it.amount - coalesce(sum(r.amount - r.fee_refunded), 0) INTO v_left
        FROM online_payment_refunds r
       WHERE r.online_payment_item_id = v_it.id AND (r.booked_at IS NOT NULL OR r.status = 'succeeded');
      IF v_left > 0 THEN
        SELECT m.entry, m.refusal INTO v_entry, v_refusal
          FROM club_league_money(v_op.org_id, v_op.season_id, v_it.registration_id, 'reverse', v_left, v_today,
                                 v_method, NULL, NULL) m;
        IF v_refusal IS NOT NULL THEN RAISE EXCEPTION 'The returned line was refused (%).', v_refusal; END IF;
        v_children := v_children || jsonb_build_array(jsonb_build_object('registrationId', v_it.registration_id,
          'amount', v_left, 'entryId', v_entry, 'description', v_it.description));
        v_taken := v_taken + v_left;
      END IF;
    END LOOP;
  ELSIF v_op.flow = 'event' THEN                                                        -- ▶ 581
    IF v_m.id IS NOT NULL AND v_m.state = 'paid' AND v_m.reversed_at IS NULL
       -- ▶ 584: not a payment the club already refunded in full (its refund's lines took the money back once)
       AND NOT EXISTS (SELECT 1 FROM club_event_refunds r WHERE r.payment_id = v_m.id AND r.status = 'succeeded' AND r.whole
                         AND r.reason IN ('cancel', 'take_off', 'stripe_dashboard')) THEN
      SELECT coalesce(sum(e.amount), 0) INTO v_in FROM accounting_entries e
       WHERE e.id IN (v_m.tickets_entry_id, v_m.fee_entry_id) AND e.status = 'posted';
      SELECT coalesce(sum(e.amount), 0) INTO v_tax FROM accounting_entries e WHERE e.id = v_m.tax_entry_id AND e.status = 'posted';
      -- ▶ 597 (review 2026-12-02, fix #1): a part refund (a withdrawal, a by-hand part, a Stripe-dashboard part) already took its
      -- share back by its own posted lines. The dispute takes back only what the books still hold, never that share a second time.
      SELECT v_in - coalesce(sum(e.amount), 0) INTO v_in FROM club_event_refunds r
        JOIN accounting_entries e ON e.id IN (r.tickets_entry_id, r.fee_entry_id)
       WHERE r.payment_id = v_m.id AND e.status = 'posted';
      SELECT v_tax - coalesce(sum(e.amount), 0) INTO v_tax FROM club_event_refunds r
        JOIN accounting_entries e ON e.id = r.tax_entry_id
       WHERE r.payment_id = v_m.id AND e.status = 'posted';
      v_in := greatest(v_in, 0); v_tax := greatest(v_tax, 0);
      v_ledger := club_general_ledger(v_m.org_id);
      SELECT w.category_id, w.tickets_item_id INTO v_cat, v_item FROM club_event_money_word(v_m.org_id) w;
      IF v_in > 0 THEN
        INSERT INTO accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category,
          source_module, source_entity_id, created_by, budget_category_id, budget_item_id, payment_method, notes)
        VALUES (v_ledger, v_today, (CASE WHEN v_card THEN 'Dispute lost · ' ELSE 'Returned by the bank · ' END) || club_event_line_name(v_m),
          v_in, 'expense', 'posted', 'event_tickets', 'club_event', v_m.id, NULL, v_cat, v_item, v_method, 'Reference ' || v_m.ref)
        RETURNING id INTO v_entry;
      END IF;
      IF v_tax > 0 THEN
        INSERT INTO accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category,
          source_module, source_entity_id, created_by, payment_method, notes)
        VALUES (v_ledger, v_today, coalesce(v_m.tax_name, 'GST/HST') || ' back · ' || club_event_line_name(v_m), v_tax, 'expense',
          'posted', 'gst_hst_collected', 'club_event', v_m.id, NULL, v_method, 'Reference ' || v_m.ref)
        RETURNING id INTO v_taxline;
      END IF;
      UPDATE club_event_payments SET reversed_at = now(), reversal_entry_ids = array_remove(ARRAY[v_entry, v_taxline], NULL),
             updated_at = now() WHERE id = v_m.id;
      v_taken := v_in + v_tax;
    END IF;
  ELSE
    SELECT * INTO v_row FROM tournament_team_payments WHERE online_payment_id = v_op.id FOR UPDATE;
    IF FOUND AND v_row.status IN ('posted', 'refunded') THEN
      v_left := CASE WHEN v_row.status = 'refunded' THEN 0 ELSE v_row.amount - v_row.refunded_amount END;
      UPDATE tournament_team_payments SET status = 'reversed', updated_at = now() WHERE id = v_row.id;
      IF v_left > 0 AND v_row.entry_id IS NOT NULL AND v_op.tournament_id IS NOT NULL THEN
        v_entry := online_payment_post_out(v_op.tournament_id, 'Returned by the bank', v_today,
          CASE WHEN v_card THEN 'Dispute lost · receipt ' || v_op.receipt_no                       -- ▶ 390
               ELSE 'Returned by the bank · ' || v_op.description END, v_left, v_op.id, NULL, v_method);
      END IF;
      v_taken := greatest(v_left, 0);
    END IF;
    IF v_op.team_id IS NOT NULL THEN v_refresh := team_payments_refresh(v_op.team_id, NULL, 'live', NULL); END IF;
  END IF;
  -- ▶ 501 (f): the family's fee went back with the payment; Stripe and we keep our parts, so it is the club's cost.
  IF v_taken > 0 AND v_op.fee_payer = 'family' AND v_op.fee_amount > 0 AND v_op.processing_cost_entry_id IS NULL
     AND v_op.reversal_fee_entry_id IS NULL AND online_payment_stripe_owned(v_op.stripe_account_id) THEN
    IF v_op.flow = 'event' THEN -- ▶ 597: an event's refunds are the club's own, in club_event_refunds (online_payment_refunds is empty for it)
      SELECT v_op.fee_amount - coalesce(sum(r.fee_back_cents), 0) / 100.0 INTO v_fee_left
        FROM club_event_refunds r
       WHERE r.payment_id = v_op.club_event_payment_id AND r.status = 'succeeded' AND r.reason <> 'late_payment';
    ELSE
      SELECT v_op.fee_amount - coalesce(sum(r.fee_refunded), 0) INTO v_fee_left
        FROM online_payment_refunds r
       WHERE r.online_payment_id = v_op.id AND (r.booked_at IS NOT NULL OR r.status = 'succeeded');
    END IF;
    IF v_fee_left > 0 THEN
      v_fee_entry := online_payment_cost_out(v_op.id, v_today, 'Payment processing · ' || v_op.description, v_fee_left);
    END IF;
  END IF;
  UPDATE online_payments SET status = 'reversed', reversed_at = now(), stripe_dispute_id = p_dispute,
    return_reason = p_reason, return_detail = left(nullif(btrim(coalesce(p_detail, '')), ''), 200),
    reversal_fee_entry_id = coalesce(v_fee_entry, reversal_fee_entry_id), -- ▶ 501
    updated_at = now()
  WHERE id = v_op.id;
  PERFORM set_config('flhq.online_payment_write', 'off', true);
  RETURN coalesce(v_refresh, '{}'::jsonb) || jsonb_build_object('already', false, 'flow', v_op.flow,
    'children', v_children, 'teamId', v_op.team_id, 'entryId', v_entry, 'taken', v_taken,
    'feeEntryId', v_fee_entry); -- ▶ 501
END $$;
REVOKE ALL ON FUNCTION public.online_payment_reverse(uuid, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.online_payment_reverse(uuid, text, text, text) TO service_role;

-- Mig 592's settled refund; only the taken-back case changes (no lines).
create or replace function public.club_event_refund_done(p_refund uuid, p_day date, p_method text)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_r public.club_event_refunds%rowtype; v_m public.club_event_payments%rowtype; v_l record;
  v_seq int; v_number text; v_note uuid; v_today date := (now() at time zone 'America/Toronto')::date;
  v_charge int; v_before int;
  v_event_day date; v_moved_from date;                                                                     -- ▶ 592
begin
  select * into v_r from club_event_refunds where id = p_refund;
  select * into v_m from club_event_payments where id = v_r.payment_id;
  v_charge := v_m.total_cents + case when v_m.fee_payer = 'family' and v_m.rail is not null and v_m.received_again_at is null then v_m.fee_cents else 0 end;
  -- ▶ 589: every refund of a Taxable sign-up gets its note — part, fee-only and $0.00-tax included (/accounting 4B MUST 4).
  if v_m.tax_class = 'taxable' then
    select coalesce(max(n.seq), 0) + 1 into v_seq from club_event_credit_notes n where n.payment_id = v_m.id;
    v_number := v_m.ref || '-C' || v_seq;
  end if;
  -- ▶ 597 (review 2026-12-05): a refund that lands after the payment was taken back (a lost dispute, a returned debit) books no lines; the
  -- loss already took the whole amount out of the books, so its lines would take this share out a second time.
  if v_m.reversed_at is not null and v_m.received_again_at is null then
    select null::uuid as tickets_entry, null::uuid as fee_entry, null::uuid as tax_entry, null::uuid as cost_entry into v_l;
  else
    select * into v_l from club_event_refund_lines(v_m, v_r, p_day, p_method,
      case when v_number is not null then 'credit note ' || v_number end);
  end if;
  update club_event_refunds set status = 'succeeded', succeeded_at = now(), refunded_on = club_sponsor_book_day(v_m.org_id, p_day),
         tickets_entry_id = v_l.tickets_entry, fee_entry_id = v_l.fee_entry, tax_entry_id = v_l.tax_entry,
         cost_entry_id = coalesce(v_l.cost_entry, cost_entry_id), failure_reason = null
   where id = v_r.id;
  select coalesce(sum(r.amount_cents), 0) into v_before from club_event_refunds r
   where r.payment_id = v_m.id and r.status = 'succeeded' and r.reason <> 'late_payment' and r.id <> v_r.id;
  if v_number is not null then
    -- ▶ 592 (/accounting 4B SHOULD 3): after a move that changed the day, the note names the day the event is now held.
    v_event_day := v_m.event_starts_on;
    if v_m.moved_at is not null then
      select e.starts_on into v_event_day from club_events e where e.id = v_m.event_id;
      v_event_day := coalesce(v_event_day, v_m.event_starts_on);
      if v_event_day <> v_m.event_starts_on then v_moved_from := v_m.event_starts_on; end if;
    end if;
    insert into club_event_credit_notes(org_id, payment_id, refund_id, seq, number, issued_on, seller_name, tax_number, payer_name,
      ref, event_name, event_starts_on, event_moved_from, paid_on, amount_cents, tax_cents, fee_cents, fee_tax_cents, tax_name,
      tax_rate_bp, stands_paid_cents)
    values (v_m.org_id, v_m.id, v_r.id, v_seq, v_number, v_today, v_m.seller_name, v_m.tax_number, v_m.contact_name,
      v_m.ref, v_m.event_name, v_event_day, v_moved_from, v_m.paid_on, v_r.amount_cents, v_r.tax_back_cents, v_r.fee_back_cents,
      v_r.fee_tax_cents, v_m.tax_name, v_m.tax_rate_bp, greatest(v_charge - v_before - v_r.amount_cents, 0))
    returning id into v_note;
  end if;
  if v_r.online_payment_id is not null then
    perform set_config('flhq.online_payment_write', 'on', true);
    update online_payments set status = case when v_before + v_r.amount_cents >= v_charge then 'refunded' else 'partly_refunded' end,
           updated_at = now()
     where id = v_r.online_payment_id and status in ('paid', 'partly_refunded');
    perform set_config('flhq.online_payment_write', 'off', true);
  end if;
  perform club_event_receipt_reissue(v_m.id, v_r.id);                                                -- ▶ 589
  return v_note;
end $$;
revoke all on function public.club_event_refund_done(uuid, date, text) from public, anon, authenticated;

-- Mig 594's answer to a request; only the two guards move.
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

  -- ▶ 597 (review 2026-12-02, fixes #6 and #7): these two guards stood after the everyone branch, so a yes for everyone skipped them.
  -- Now every yes meets them: a request on a sign-up the clean-up swept (or whose payment was taken back) is closed with a no, and a
  -- refund still on its way (a withdrawal, a by-hand one not yet marked, a dashboard one) is finished before anything more opens.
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

commit;

notify pgrst, 'reload schema';
