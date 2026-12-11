-- 632 · A tournament refund that carries the processing fee always books it, recorded or not
--
-- Online payments, one standard, Stage 0 (owner ruling S0-5, 2026-12-11; /accounting ONLINE_PAYMENTS_STAGE0_REVIEW.md
-- MUST M1; owner's yes 2026-12-11): a tournament team payment that could not be recorded is now always refunded with the
-- processing fee the team paid. The club's Stripe balance pays that fee back, but online_payment_refund_land (mig 382)
-- booked the "Payment processing" line only when the payment had been recorded (a posted team-payment row), so the
-- tournament's book showed nothing and the bank check was off by exactly the fee.
--
--   online_payment_refund_land   RE-CREATED, same signature: the "Refunds" line still waits for a recorded payment (no
--                                money was booked in, so none is booked out); the "Payment processing" line is booked
--                                whenever fee_refunded > 0 and the payment belongs to a tournament, recorded or not.
--                                Every other line is mig 382's, unchanged.
--
-- House league already books it whenever the season exists (mig 382). Service role only, as before. No table change.

CREATE OR REPLACE FUNCTION public.online_payment_refund_land(p_refund uuid, p_stripe_refund text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_r public.online_payment_refunds%ROWTYPE; v_op public.online_payments%ROWTYPE;
  v_today date := (now() AT TIME ZONE 'America/Toronto')::date; v_refund_entry uuid; v_cost uuid; v_refresh jsonb;
  v_receipt uuid; v_how text; v_method text;
BEGIN
  SELECT * INTO v_r FROM online_payment_refunds WHERE id = p_refund;
  IF NOT FOUND THEN RAISE EXCEPTION 'Refund not found'; END IF;
  IF v_r.part_refund THEN RAISE EXCEPTION 'A part refund books through online_payment_team_refund_book.'; END IF; -- ▶ 382
  IF v_r.status = 'succeeded' THEN RETURN jsonb_build_object('already', true); END IF;
  SELECT * INTO v_op FROM online_payments WHERE id = v_r.online_payment_id;

  -- Lock order: tournament → team → payment → refund. The tournament is locked whenever there is one (not only when the
  -- book is on now): the refund's lines follow the receipt, and posting them takes the tournament row.
  IF v_op.tournament_id IS NOT NULL THEN
    PERFORM 1 FROM tournaments WHERE id = v_op.tournament_id FOR UPDATE;
  END IF;
  IF v_op.team_id IS NOT NULL THEN PERFORM 1 FROM teams WHERE id = v_op.team_id FOR UPDATE; END IF;
  SELECT * INTO v_op FROM online_payments WHERE id = v_r.online_payment_id FOR UPDATE;
  SELECT * INTO v_r FROM online_payment_refunds WHERE id = p_refund FOR UPDATE;
  IF v_r.status = 'succeeded' THEN RETURN jsonb_build_object('already', true); END IF;
  v_method := CASE WHEN v_op.rail = 'bank_debit' THEN 'online_bank' ELSE 'online_card' END; -- ▶ 382

  SELECT entry_id INTO v_receipt FROM tournament_team_payments WHERE online_payment_id = v_op.id AND status = 'posted';
  -- No Stripe refund behind it = the club refunded another way after a refund to the card was returned.
  v_how := CASE WHEN coalesce(p_stripe_refund, v_r.stripe_refund_id) IS NULL THEN 'Refunded another way · '
                WHEN v_op.rail = 'bank_debit' THEN 'Refunded to bank account · ' ELSE 'Refunded to card · ' END; -- ▶ 382
  PERFORM set_config('flhq.online_payment_write', 'on', true);
  UPDATE tournament_team_payments SET status = 'refunded', updated_at = now()
    WHERE online_payment_id = v_op.id AND status = 'posted';
  IF v_receipt IS NOT NULL AND v_op.tournament_id IS NOT NULL THEN
    v_refund_entry := online_payment_post_out(v_op.tournament_id, 'Refunds', v_today,
      v_how || v_op.description, v_r.amount - v_r.fee_refunded, v_r.id, v_r.created_by, v_method);
  END IF;
  -- ▶ 632: the fee the team paid goes back out of the club's balance whether or not the payment was recorded.
  IF v_r.fee_refunded > 0 AND v_op.tournament_id IS NOT NULL THEN
    v_cost := online_payment_post_out(v_op.tournament_id, 'Payment processing', v_today,
      'Processing fee refunded · ' || v_op.description, v_r.fee_refunded, v_r.id, v_r.created_by, v_method);
  END IF;
  UPDATE online_payment_refunds SET status = 'succeeded', succeeded_at = now(),
    stripe_refund_id = coalesce(p_stripe_refund, stripe_refund_id), refund_entry_id = v_refund_entry,
    processing_cost_entry_id = v_cost, failure_reason = NULL, updated_at = now()
  WHERE id = v_r.id;
  UPDATE online_payments SET status = 'refunded', updated_at = now() WHERE id = v_op.id;
  IF v_op.team_id IS NOT NULL THEN
    v_refresh := team_payments_refresh(v_op.team_id, v_r.created_by, 'live', NULL);
  END IF;
  PERFORM set_config('flhq.online_payment_write', 'off', true);
  RETURN coalesce(v_refresh, '{}'::jsonb) || jsonb_build_object('already', false, 'refundEntryId', v_refund_entry);
END $$;
REVOKE ALL ON FUNCTION public.online_payment_refund_land(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.online_payment_refund_land(uuid, text) TO service_role;
