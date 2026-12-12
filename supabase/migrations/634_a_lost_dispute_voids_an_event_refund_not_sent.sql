-- 634 · Online payments, one standard, Stage 1 Session B (O0-1, ruled 2026-12-11): a club event can be cancelled while one
-- payment is disputed, and that one family's refund waits for the dispute. A refund made while a dispute is open already waits
-- (makeClubRefund asks Stripe nothing; the daily sweep asks once the dispute closes). What was missing is the end of a LOST one:
--
--   · online_payment_reverse (latest 597) reversed the books and set reversed_at, but never touched club_event_refunds. The
--     waiting refund was then asked of Stripe, refused, and moved to Refund by hand by club_event_refund_answer: the club saw
--     "Refund by hand" for money the bank had already given back. Now the event arm VOIDS that payment's refunds that have not
--     gone out: pending with no Stripe id, waiting, and Refund by hand (none of them booked anything: a club refund books at
--     club_event_refund_done, and Refund by hand clears its lines). Never a succeeded one, and never a pending one Stripe already
--     holds: Stripe's own answer settles that. A late-payment refund (FieldLogicHQ's) is not the club's and is left alone. The
--     same function runs for a bank debit taken back after it cleared, where voiding is equally right.
--     A voided cancel or take-off ends its sign-up as its success would have (club_event_refund_ends_signup), so a cancelled
--     event's sign-up reads ended, as the cancel's own "taken_back" kind does, and a take-off the club pressed stands.
--     Lock order (/accounting Session B SHOULD 3): Cancel and a refund's answer take event → sign-up → record. Since a lost
--     dispute now ends a sign-up, and Cancel now runs while a dispute is open, online_payment_dispute_apply and
--     online_payment_reverse take the sign-up before the record too (dispute_apply is re-created with only that lock added).
--
--   · club_event_dispute_won (only definition 581) restores the income. If the loss voided a cancel or take-off refund (voided
--     in the same transaction as the reversal: voided_at = the record's reversed_at), the refund is opened again
--     (club_event_refund_open: everything left; the unique index allows one non-void cancel/take-off per payment, 584). The
--     code asks Stripe at once (lib/online-payment-landing.ts afterEventDispute → sendWaitingRefunds) and the sweep is the net.
--
-- Not changed (reported to the owner, plan §2 Stage 1, Session B): online_payment_dispute_apply's won branch recomputes
-- online_payments.status from online_payment_refunds, which an event never writes, so an event payment refunded in part reads
-- 'paid' after a won dispute. The amounts read club_event_refunds, so nothing is refunded twice.
--
-- Check: node scripts/db-query.mjs --dev -f scripts/online-payments-stage1-dispute-check.sql (ends ..._PASSED, rolled back).

CREATE OR REPLACE FUNCTION public.online_payment_reverse(p_online_payment uuid, p_dispute text, p_reason text, p_detail text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_op public.online_payments%ROWTYPE; v_today date := (now() AT TIME ZONE 'America/Toronto')::date;
  v_it public.online_payment_items%ROWTYPE; v_row public.tournament_team_payments%ROWTYPE;
  v_entry uuid; v_refusal text; v_children jsonb := '[]'::jsonb; v_refresh jsonb; v_left numeric(12,2);
  v_card boolean; v_method text; v_taken numeric(12,2) := 0;
  v_fee_left numeric(12,2); v_fee_entry uuid; -- ▶ 501
  v_m public.club_event_payments%ROWTYPE; v_in numeric(12,2); v_tax numeric(12,2); v_taxline uuid; v_cat uuid; v_item uuid; v_ledger uuid; -- ▶ 581
  v_void public.club_event_refunds%ROWTYPE; v_voided int := 0; -- ▶ 634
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
  -- ▶ 634 (/accounting Session B SHOULD 3): a club event's sign-up before its record, as Cancel and a refund's answer take them
  -- (event → sign-up → record). A lost dispute now voids a waiting refund and ends its sign-up, and Cancel now runs during a dispute.
  IF v_op.club_event_payment_id IS NOT NULL THEN
    PERFORM 1 FROM club_event_signups s
     WHERE s.id = (SELECT m.signup_id FROM club_event_payments m WHERE m.id = v_op.club_event_payment_id) FOR UPDATE;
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
    -- ▶ 634 (O0-1): the bank has given the money back, so a refund of it that has not gone out never goes. Void, never by hand.
    IF v_m.id IS NOT NULL THEN
      FOR v_void IN
        UPDATE club_event_refunds r SET status = 'void', voided_at = now()
         WHERE r.payment_id = v_m.id AND r.reason <> 'late_payment'
           AND (r.status IN ('by_hand', 'waiting') OR (r.status = 'pending' AND r.stripe_refund_id IS NULL))
        RETURNING r.*
      LOOP
        v_voided := v_voided + 1;
        IF v_void.reason IN ('cancel', 'take_off') THEN PERFORM club_event_refund_ends_signup(v_void); END IF;
      END LOOP;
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
    'feeEntryId', v_fee_entry, -- ▶ 501
    'refundsVoided', v_voided); -- ▶ 634
END $function$;

-- Won after lost (581's function, ▶ 634): the lines come back as before; then a cancel or take-off refund the loss voided opens
-- again for everything left, so the family is refunded as the club asked. Returns true when the lines came back (unchanged).
CREATE OR REPLACE FUNCTION public.club_event_dispute_won(p_online_payment uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_op public.online_payments%rowtype; v_m public.club_event_payments%rowtype; v_e record;
  v_today date := (now() at time zone 'America/Toronto')::date;
  v_reason text; v_left record; -- ▶ 634
begin
  select * into v_op from online_payments where id = p_online_payment;
  if not found or v_op.flow <> 'event' or v_op.status = 'reversed' then return false; end if;
  select * into v_m from club_event_payments m where m.id = v_op.club_event_payment_id for update;
  if not found or v_m.reversed_at is null then return false; end if;
  for v_e in select * from accounting_entries e where e.id = any (v_m.reversal_entry_ids) loop
    insert into accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category,
      source_module, source_entity_id, created_by, budget_category_id, budget_item_id, payment_method, notes)
    values (v_e.ledger_id, v_today, 'Dispute won · ' || club_event_line_name(v_m), v_e.amount, 'income', 'posted', v_e.category,
      'club_event', v_m.id, null, v_e.budget_category_id, v_e.budget_item_id, v_e.payment_method, v_e.notes);
  end loop;
  -- ▶ 634: the refund the loss voided (same transaction as the reversal, so voided_at = reversed_at), newest first.
  select r.reason into v_reason from club_event_refunds r
   where r.payment_id = v_m.id and r.reason in ('cancel', 'take_off') and r.status = 'void' and r.voided_at >= v_m.reversed_at
   order by r.voided_at desc, r.created_at desc limit 1;
  update club_event_payments set reversed_at = null, reversal_entry_ids = null, updated_at = now() where id = v_m.id
  returning * into v_m;
  if v_reason is not null and v_m.state = 'paid'
     and not exists (select 1 from club_event_refunds r where r.payment_id = v_m.id and r.reason in ('cancel', 'take_off') and r.status <> 'void') then
    select * into v_left from club_event_refund_left(v_m);
    if v_left.tickets + v_left.fee > 0 then
      perform club_event_refund_open(v_m, v_reason, null, null);
    end if;
  end if;
  return true;
end $function$;

-- online_payment_dispute_apply (latest 584), the live body with the one lock above added (▶ 634); nothing else changes.
CREATE OR REPLACE FUNCTION public.online_payment_dispute_apply(p_online_payment uuid, p_dispute text, p_status text, p_reason text, p_amount numeric, p_held numeric, p_due_by timestamp with time zone, p_answered boolean, p_stripe_fee numeric, p_fee_paid_from text, p_livemode boolean, p_opened_at timestamp with time zone)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_op public.online_payments%ROWTYPE; v_d public.online_payment_disputes%ROWTYPE; v_prev text; v_created boolean := false;
  v_rev jsonb; v_lost_now boolean := false; v_won_back boolean := false; v_today date := (now() AT TIME ZONE 'America/Toronto')::date;
  v_child jsonb; v_entry uuid; v_refusal text; v_back jsonb := '[]'::jsonb; v_refused jsonb := '[]'::jsonb;
  v_row public.tournament_team_payments%ROWTYPE; v_amt numeric(12,2); v_put numeric(12,2); v_closed timestamptz;
  v_stale boolean := false; v_fee numeric; v_paid numeric; v_over numeric(12,2) := 0; v_owed numeric; v_refunded numeric(12,2);
  v_reg public.league_registrations%ROWTYPE; v_lost_entry uuid;
BEGIN
  IF p_status NOT IN ('warning_needs_response', 'warning_under_review', 'warning_closed', 'needs_response', 'under_review',
                      'won', 'lost', 'prevented') THEN RAISE EXCEPTION 'Unknown dispute status'; END IF;
  IF p_fee_paid_from IS NOT NULL AND p_fee_paid_from NOT IN ('club', 'platform') THEN RAISE EXCEPTION 'Unknown fee payer'; END IF;
  SELECT * INTO v_op FROM online_payments WHERE id = p_online_payment;
  IF NOT FOUND THEN RAISE EXCEPTION 'Online payment not found'; END IF;
  IF p_livemode IS DISTINCT FROM v_op.livemode THEN RAISE EXCEPTION 'The dispute and the payment are in different modes.'; END IF;

  -- Lock order, as every money writer takes it: tournament (its book) → team (or season → registrations by id) → the
  -- payment → the dispute last. ▶ 391: the tournament row is held FOR NO KEY UPDATE, which a payment row's foreign key
  -- (FOR KEY SHARE) never waits on, so a landing or Mark paid holding the team on a club whose book is off cannot deadlock
  -- with this; the book's own word (club_tournament_fee_word, FOR UPDATE) still comes first when the book is on.
  IF v_op.tournament_id IS NOT NULL THEN
    IF tournament_fee_book_on(v_op.tournament_id) THEN PERFORM 1 FROM club_tournament_fee_word(v_op.tournament_id); END IF;
    PERFORM 1 FROM tournaments WHERE id = v_op.tournament_id FOR NO KEY UPDATE;
  END IF;
  IF v_op.team_id IS NOT NULL THEN PERFORM 1 FROM teams WHERE id = v_op.team_id FOR UPDATE; END IF;
  IF v_op.season_id IS NOT NULL THEN
    PERFORM 1 FROM league_seasons s WHERE s.id = v_op.season_id FOR NO KEY UPDATE;
    PERFORM 1 FROM league_registrations r
     WHERE r.id IN (SELECT i.registration_id FROM online_payment_items i WHERE i.online_payment_id = v_op.id)
     ORDER BY r.id FOR UPDATE;
  END IF;
  -- ▶ 532: a sponsorship's deal comes before its payment (every sponsor money writer takes them in that order).
  IF v_op.sponsor_deal_id IS NOT NULL THEN PERFORM 1 FROM club_sponsor_deals WHERE id = v_op.sponsor_deal_id FOR UPDATE; END IF;
  -- ▶ 634 (/accounting Session B SHOULD 3): a club event's sign-up before its record, as Cancel and a refund's answer take them
  -- (event → sign-up → record). A lost dispute now voids a waiting refund and ends its sign-up, and Cancel now runs during a dispute.
  IF v_op.club_event_payment_id IS NOT NULL THEN
    PERFORM 1 FROM club_event_signups s
     WHERE s.id = (SELECT m.signup_id FROM club_event_payments m WHERE m.id = v_op.club_event_payment_id) FOR UPDATE;
  END IF;
  -- ▶ 584: a club event's record before its payment, the order every event money writer takes (mig 581's land, cost and
  -- reversal); a lost dispute racing the Stripe-fee booking no longer deadlocks.
  IF v_op.club_event_payment_id IS NOT NULL THEN PERFORM 1 FROM club_event_payments m WHERE m.id = v_op.club_event_payment_id FOR UPDATE; END IF;
  SELECT * INTO v_op FROM online_payments WHERE id = p_online_payment FOR UPDATE;

  v_closed := CASE WHEN p_status IN ('won', 'lost', 'warning_closed', 'prevented') THEN now() END;
  INSERT INTO online_payment_disputes(org_id, online_payment_id, stripe_dispute_id, status, reason, amount, held, due_by,
    answered, answered_at, stripe_fee, fee_paid_from, livemode, opened_at, closed_at)
  VALUES (v_op.org_id, v_op.id, p_dispute, p_status, left(p_reason, 60), p_amount, greatest(coalesce(p_held, 0), 0),
    p_due_by, coalesce(p_answered, false), CASE WHEN p_answered THEN now() END, p_stripe_fee, p_fee_paid_from,
    coalesce(p_livemode, false), coalesce(p_opened_at, now()), v_closed)
  ON CONFLICT (stripe_dispute_id) DO NOTHING
  RETURNING * INTO v_d;
  v_created := FOUND;
  IF NOT v_created THEN
    SELECT * INTO v_d FROM online_payment_disputes WHERE stripe_dispute_id = p_dispute FOR UPDATE;
    IF v_d.online_payment_id <> v_op.id THEN RAISE EXCEPTION 'This dispute belongs to another payment.'; END IF;
    v_prev := v_d.status;
    -- ▶ 391: a stale read changes nothing (review). Won is final; a lost dispute moves only to won (Stripe's late win); a
    -- closed inquiry or a prevented dispute stays closed; any decided one ignores an open read. A stale read touches only
    -- `read_at`, so the held amount, the due date and the reason never slide back either.
    v_stale := (v_prev = 'won' AND p_status <> 'won')
            OR (v_prev = 'lost' AND p_status NOT IN ('lost', 'won'))
            OR (v_prev IN ('warning_closed', 'prevented') AND p_status <> v_prev)
            -- ▶ 396: an open read behind the stored open status (a slow `needs_response` after `under_review`). Stripe moves
            -- an open dispute forward only: inquiry asked → answered → escalated to a chargeback → answered.
            OR coalesce(array_position(ARRAY['warning_needs_response', 'warning_under_review', 'needs_response', 'under_review'], p_status)
                < array_position(ARRAY['warning_needs_response', 'warning_under_review', 'needs_response', 'under_review'], v_prev), false);
    IF v_stale THEN
      UPDATE online_payment_disputes SET read_at = now() WHERE id = v_d.id RETURNING * INTO v_d;
    ELSE
      UPDATE online_payment_disputes SET status = p_status, reason = coalesce(left(p_reason, 60), reason), amount = p_amount,
        held = greatest(coalesce(p_held, held), 0), due_by = coalesce(p_due_by, due_by),
        answered = answered OR coalesce(p_answered, false),
        answered_at = CASE WHEN answered_at IS NULL AND coalesce(p_answered, false) THEN now() ELSE answered_at END,
        stripe_fee = coalesce(p_stripe_fee, stripe_fee), fee_paid_from = coalesce(p_fee_paid_from, fee_paid_from),
        closed_at = CASE WHEN v_closed IS NULL THEN NULL ELSE coalesce(closed_at, v_closed) END,
        read_at = now(), updated_at = now()
      WHERE id = v_d.id RETURNING * INTO v_d;
    END IF;
  END IF;

  -- A card dispute lost: the money is out of the book, once. (A bank debit's loss is 12c's, at `created`.) A payment that
  -- never landed in a record has no line to take back; the caller holds an unlanded one for Stripe to redeliver. Known,
  -- not built (reviews 2026-10-27, as 12c's /review ruled for a reversed debit): the line is what is STILL received from
  -- the payment — a payment refunded first, a family-paid processing fee and a dispute for part of a payment are not
  -- booked past it; the dispute row keeps Stripe's own amount.
  IF v_op.rail = 'card' AND v_d.status = 'lost' AND v_d.lost_booked_at IS NULL AND v_op.landed_at IS NOT NULL THEN
    -- ▶ 391: the cardholder's raw reason never reaches return_detail (a screen may print it; "fraud" never is).
    -- ▶ 532: a sponsorship's loss is its own books (no credit note; the deal owes again).
    v_rev := CASE WHEN v_op.flow = 'sponsorship' THEN club_sponsor_card_dispute_lost(v_op.id, p_amount)
      ELSE online_payment_reverse(v_op.id, p_dispute, NULL, NULL) END;
    IF NOT coalesce((v_rev ->> 'already')::boolean, false) THEN
      UPDATE online_payment_disputes SET lost_booked_at = now(),
        taken_back = jsonb_build_object('amount', v_rev -> 'taken', 'entryId', v_rev -> 'entryId', 'children', v_rev -> 'children'),
        updated_at = now()
      WHERE id = v_d.id RETURNING * INTO v_d;
      v_lost_now := true;
    END IF;
  END IF;

  -- ▶ 391: won after it was lost goes back to plain paid (words §1.2): the SAME payment is restored — the team's row
  -- posted again, each child received again — and the book gets a "Dispute won" line beside the "Dispute lost" one
  -- (nothing deleted). What the team or child paid again another way meanwhile is extra, flagged for the refund door.
  IF v_op.rail = 'card' AND v_d.status = 'won' AND v_d.lost_booked_at IS NOT NULL AND v_d.won_back_at IS NULL THEN
    PERFORM set_config('flhq.online_payment_write', 'on', true);
    PERFORM set_config('flhq.dispute_won', 'on', true);
    v_lost_entry := nullif(v_d.taken_back ->> 'entryId', '')::uuid;
    IF v_op.flow = 'sponsorship' THEN
      -- ▶ 532: two lines beside the loss, the deal Paid again when the money covers the invoice.
      v_rev := club_sponsor_card_dispute_won(v_op.id);
      v_back := coalesce(v_rev -> 'back', '[]'::jsonb);
    ELSIF v_op.flow = 'league_signup' THEN
      FOR v_child IN SELECT * FROM jsonb_array_elements(coalesce(v_d.taken_back -> 'children', '[]'::jsonb)) LOOP
        v_amt := (v_child ->> 'amount')::numeric;
        SELECT * INTO v_reg FROM league_registrations WHERE id = (v_child ->> 'registrationId')::uuid;
        -- What the child still owes now; the put-back is at most that, and the rest is extra (paid again another way).
        v_owed := greatest(coalesce(v_reg.fee_amount, (SELECT s.registration_fee FROM league_seasons s WHERE s.id = v_reg.season_id), 0)
                           - league_reg_received(v_reg.id), 0);
        v_put := least(v_amt, v_owed);
        v_entry := NULL; v_refusal := NULL;
        IF v_put > 0 THEN
          SELECT m.entry, m.refusal INTO v_entry, v_refusal
            FROM club_league_money(v_op.org_id, v_op.season_id, v_reg.id, 'receive_decided', v_put, v_today, 'online_card', NULL, NULL) m;
          IF v_refusal IS NOT NULL THEN v_put := 0; END IF;
        END IF;
        IF v_put > 0 THEN
          v_back := v_back || jsonb_build_array(jsonb_build_object('registrationId', v_reg.id, 'amount', v_put, 'entryId', v_entry));
        END IF;
        IF v_amt - v_put > 0 THEN
          v_refused := v_refused || jsonb_build_array(jsonb_build_object('registrationId', v_reg.id, 'amount', v_amt - v_put,
            'refusal', coalesce(v_refusal, 'already_received')));
        END IF;
      END LOOP;
    ELSE
      SELECT * INTO v_row FROM tournament_team_payments WHERE online_payment_id = v_op.id FOR UPDATE;
      v_amt := coalesce((v_d.taken_back ->> 'amount')::numeric, 0);
      IF FOUND AND v_row.status = 'reversed' AND v_amt > 0 AND v_op.team_id IS NOT NULL THEN
        SELECT f.total INTO v_fee FROM tournament_team_fee(v_op.team_id) f;
        IF v_fee IS NOT NULL THEN
          SELECT coalesce(sum(amount - refunded_amount), 0) INTO v_paid FROM tournament_team_payments
           WHERE team_id = v_op.team_id AND status = 'posted';
          v_owed := greatest(v_fee - v_paid, 0);
          v_over := greatest(v_amt - v_owed, 0);
        END IF;
        UPDATE tournament_team_payments SET status = CASE WHEN refunded_amount >= amount THEN 'refunded' ELSE 'posted' END,
          updated_at = now() WHERE id = v_row.id;
        -- The won line copies the lost line's book and filing, as income: the two sit side by side.
        IF v_lost_entry IS NOT NULL THEN
          INSERT INTO accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category, source_module,
            source_entity_id, created_by, budget_category_id, budget_item_id, payment_method)
          SELECT e.ledger_id, v_today, 'Dispute won · receipt ' || v_op.receipt_no, v_amt, 'income', 'posted', e.category,
            'online_payment', v_op.id, NULL, e.budget_category_id, e.budget_item_id, 'online_card'
          FROM accounting_entries e WHERE e.id = v_lost_entry
          RETURNING id INTO v_entry;
        END IF;
        PERFORM team_payments_refresh(v_op.team_id, NULL, 'live', NULL);
        IF v_over > 0 THEN
          -- A new extra needs its own answer: any earlier "Keep it" note was about the earlier extra.
          UPDATE online_payments SET over_amount = v_over, over_whole = v_owed = 0, over_kept_at = NULL, over_kept_reason = NULL,
            over_kept_by = NULL, updated_at = now() WHERE id = v_op.id;
        END IF;
        v_back := jsonb_build_array(jsonb_build_object('teamPaymentId', v_row.id, 'amount', v_amt, 'entryId', v_entry, 'over', v_over));
      END IF;
    END IF;
    -- The payment reads as its refunds say again (the sticky "reversed" lifts for this path only).
    IF v_op.flow <> 'sponsorship' THEN   -- ▶ 532: a sponsorship's payment state follows its own refunds, untouched here
      SELECT coalesce(sum(r.amount - r.fee_refunded), 0) INTO v_refunded FROM online_payment_refunds r
       WHERE r.online_payment_id = v_op.id AND (r.booked_at IS NOT NULL OR r.status = 'succeeded');
      UPDATE online_payments SET status = CASE WHEN v_refunded >= v_op.base_amount THEN 'refunded'
        WHEN v_refunded > 0 THEN 'partly_refunded' ELSE 'paid' END, updated_at = now()
      WHERE id = v_op.id;
    END IF;
    PERFORM set_config('flhq.dispute_won', 'off', true);
    PERFORM set_config('flhq.online_payment_write', 'off', true);
    UPDATE online_payment_disputes SET won_back_at = now(),
      won_back = jsonb_build_object('back', v_back, 'refused', v_refused,
        'extra', CASE WHEN v_op.flow = 'sponsorship' THEN coalesce((v_rev ->> 'extra')::numeric, 0) ELSE 0 END), updated_at = now()
    WHERE id = v_d.id RETURNING * INTO v_d;
    v_won_back := true;
  END IF;

  RETURN jsonb_build_object('disputeId', v_d.id, 'created', v_created, 'from', v_prev, 'status', v_d.status,
    'stale', v_stale, 'lostNow', v_lost_now, 'wonBack', v_won_back, 'refused', v_refused, 'over', v_over,
    'teamId', v_op.team_id, 'flow', v_op.flow);
END $function$;

REVOKE ALL ON FUNCTION public.online_payment_reverse(uuid, text, text, text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.online_payment_reverse(uuid, text, text, text) TO service_role;
REVOKE ALL ON FUNCTION public.club_event_dispute_won(uuid) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.club_event_dispute_won(uuid) TO service_role;
REVOKE ALL ON FUNCTION public.online_payment_dispute_apply(uuid, text, text, text, numeric, numeric, timestamptz, boolean, numeric, text, boolean, timestamptz) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.online_payment_dispute_apply(uuid, text, text, text, numeric, numeric, timestamptz, boolean, numeric, text, boolean, timestamptz) TO service_role;
