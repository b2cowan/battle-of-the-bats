-- DEV only. Online payments, one standard, Stage 0 (mig 632): a tournament team payment that could not be recorded is
-- refunded with its processing fee, and the tournament's book now carries that fee going back out (a "Payment processing"
-- line), with no "Refunds" line because nothing was ever booked in. A recorded payment refunded with its fee still books both.
-- Run: node scripts/db-query.mjs --dev -f scripts/online-payments-stage0-check.sql
-- The final exception rolls back every fixture row; the run passes only when it ends in ONLINE_PAYMENTS_STAGE0_PASSED.
DO $ops0$
DECLARE
  v_org uuid; v_event uuid; v_div uuid; v_team uuid; v_team2 uuid; v_op uuid; v_op2 uuid; v_ref uuid; v_ref2 uuid;
  v_res jsonb; v_receipt bigint;
BEGIN
  INSERT INTO organizations(name, slug, plan_id)
  VALUES ('CHECK S0', 'check-s0-' || substr(md5(random()::text), 1, 10), 'club') RETURNING id INTO v_org;
  INSERT INTO tournaments(org_id, year, name, slug, deposit_amount, total_fee_amount, settings)
  VALUES (v_org, 2026, 'S0 invitational', 'check-s0-invitational', 100, 400, '{"fee_scope":"tournament"}'::jsonb)
  RETURNING id INTO v_event;
  INSERT INTO divisions(tournament_id, name) VALUES (v_event, '12U') RETURNING id INTO v_div;
  INSERT INTO teams(tournament_id, division_id, name, email, status, payment_status)
  VALUES (v_event, v_div, 'Unrecorded Owls', 'o@example.invalid', 'accepted', 'pending') RETURNING id INTO v_team;

  -- T1 · a $100 deposit paid by card ($5 fee) that could NOT be recorded: no team-payment row, no receipt line.
  INSERT INTO online_payments(org_id, stripe_account_id, flow, tournament_id, team_id, scope, description, base_amount,
    fee_amount, application_fee_amount, total_amount, fee_payer, fee_pct, fee_flat, stripe_checkout_session_id)
  VALUES (v_org, 'acct_checks0', 'tournament_team', v_event, v_team, 'deposit', 'Unrecorded Owls · deposit', 100, 5, 5, 105,
    'family', 0.035, 1.50, 'cs_checks0_' || gen_random_uuid()) RETURNING id INTO v_op;
  v_receipt := online_payment_land_failed(v_op, now(), 'pi_s0_' || gen_random_uuid(), 'ch_s0_' || gen_random_uuid(),
    'visa', '4242', 'check: not recorded');
  IF (SELECT status FROM online_payments WHERE id = v_op) <> 'paid'
     OR (SELECT landed_at FROM online_payments WHERE id = v_op) IS NOT NULL
     OR EXISTS (SELECT 1 FROM tournament_team_payments WHERE online_payment_id = v_op) THEN
    RAISE EXCEPTION 'FAIL T1: the unrecorded payment fixture'; END IF;

  -- T2 · refunded in full with the fee ($105): one "Payment processing" line of $5, no "Refunds" line.
  v_ref := online_payment_refund_open(v_op, true, 'team_left', NULL, NULL, 'app');
  IF (SELECT fee_refunded FROM online_payment_refunds WHERE id = v_ref) <> 5 THEN
    RAISE EXCEPTION 'FAIL T2: the refund does not carry the fee'; END IF;
  v_res := online_payment_refund_land(v_ref, 're_s0_a');
  IF (SELECT refund_entry_id FROM online_payment_refunds WHERE id = v_ref) IS NOT NULL THEN
    RAISE EXCEPTION 'FAIL T2: a Refunds line for money never booked in'; END IF;
  IF (SELECT processing_cost_entry_id FROM online_payment_refunds WHERE id = v_ref) IS NULL THEN
    RAISE EXCEPTION 'FAIL T2: the processing fee going back is not on the book (mig 632)'; END IF;
  IF (SELECT e.amount FROM accounting_entries e JOIN online_payment_refunds r ON r.processing_cost_entry_id = e.id
      WHERE r.id = v_ref) <> 5
     OR (SELECT count(*) FROM accounting_entries e JOIN online_payment_refunds r ON r.processing_cost_entry_id = e.id
           WHERE r.online_payment_id = v_op) <> 1 THEN
    RAISE EXCEPTION 'FAIL T2: the fee line is not one $5 line'; END IF;
  IF (SELECT status FROM online_payments WHERE id = v_op) <> 'refunded'
     OR (SELECT status FROM online_payment_refunds WHERE id = v_ref) <> 'succeeded' THEN
    RAISE EXCEPTION 'FAIL T2: the refund did not settle'; END IF;

  -- T3 · a replay writes nothing twice.
  v_res := online_payment_refund_land(v_ref, 're_s0_a');
  IF NOT coalesce((v_res->>'already')::boolean, false)
     OR (SELECT count(*) FROM online_payment_refunds WHERE online_payment_id = v_op AND processing_cost_entry_id IS NOT NULL) <> 1 THEN
    RAISE EXCEPTION 'FAIL T3: a replay wrote again'; END IF;

  -- T4 · a RECORDED payment refunded with its fee still books both lines ($100 back, $5 fee).
  INSERT INTO teams(tournament_id, division_id, name, email, status, payment_status)
  VALUES (v_event, v_div, 'Recorded Rays', 'r@example.invalid', 'accepted', 'pending') RETURNING id INTO v_team2;
  INSERT INTO online_payments(org_id, stripe_account_id, flow, tournament_id, team_id, scope, description, base_amount,
    fee_amount, application_fee_amount, total_amount, fee_payer, fee_pct, fee_flat, stripe_checkout_session_id)
  VALUES (v_org, 'acct_checks0', 'tournament_team', v_event, v_team2, 'deposit', 'Recorded Rays · deposit', 100, 5, 5, 105,
    'family', 0.035, 1.50, 'cs_checks0_' || gen_random_uuid()) RETURNING id INTO v_op2;
  v_res := online_payment_land(v_op2, now(), 'pi_s0_' || gen_random_uuid(), 'ch_s0_' || gen_random_uuid(), 'visa', '4242');
  v_ref2 := online_payment_refund_open(v_op2, true, 'team_left', NULL, NULL, 'app');
  v_res := online_payment_refund_land(v_ref2, 're_s0_b');
  IF (SELECT refund_entry_id FROM online_payment_refunds WHERE id = v_ref2) IS NULL
     OR (SELECT processing_cost_entry_id FROM online_payment_refunds WHERE id = v_ref2) IS NULL
     OR (SELECT e.amount FROM accounting_entries e JOIN online_payment_refunds r ON r.refund_entry_id = e.id
         WHERE r.id = v_ref2) <> 100 THEN
    RAISE EXCEPTION 'FAIL T4: the recorded payment refund lines'; END IF;

  RAISE EXCEPTION 'ONLINE_PAYMENTS_STAGE0_PASSED';
END $ops0$;
