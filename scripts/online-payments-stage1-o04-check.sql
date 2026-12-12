-- DEV only. Online payments, one standard, Stage 1 Session C (mig 637; /accounting Session C review M1): a tournament team
-- payment that could not be recorded, refunded with its processing fee, books the fee going back ONLY where the tournament
-- keeps a book. A "free" event (or a club with no Accounting) gets no line and no book opened for it; one that keeps a book
-- still gets its one "Payment processing" line (the Stage 0 check's T2 holds that side).
-- Run: node scripts/db-query.mjs --dev -f scripts/online-payments-stage1-o04-check.sql
-- The final exception rolls back every fixture row; the run passes only when it ends in ONLINE_PAYMENTS_STAGE1_O04_PASSED.
DO $o04$
DECLARE
  v_org uuid; v_event uuid; v_div uuid; v_team uuid; v_op uuid; v_ref uuid; v_res jsonb; v_receipt bigint;
  v_ledgers_before int; v_event_on uuid; v_team_on uuid; v_op_on uuid; v_ref_on uuid;
BEGIN
  INSERT INTO organizations(name, slug, plan_id)
  VALUES ('CHECK O04', 'check-o04-' || substr(md5(random()::text), 1, 10), 'club') RETURNING id INTO v_org;
  -- A "free" event: the club plan keeps books, but this tournament's fee money posts to none.
  INSERT INTO tournaments(org_id, year, name, slug, deposit_amount, total_fee_amount, settings)
  VALUES (v_org, 2026, 'O04 free cup', 'check-o04-free', 100, 400, '{"fee_scope":"free"}'::jsonb) RETURNING id INTO v_event;
  IF tournament_fee_book_on(v_event) THEN RAISE EXCEPTION 'FAIL T0: the free event keeps a book'; END IF;
  INSERT INTO divisions(tournament_id, name) VALUES (v_event, '12U') RETURNING id INTO v_div;
  INSERT INTO teams(tournament_id, division_id, name, email, status, payment_status)
  VALUES (v_event, v_div, 'Bookless Bees', 'b@example.invalid', 'rejected', 'pending') RETURNING id INTO v_team;
  SELECT count(*) INTO v_ledgers_before FROM accounting_ledgers WHERE org_id = v_org;

  -- T1 · a $100 deposit by card ($5 fee) that could not be recorded, refunded in full with its fee: no line, no book opened.
  INSERT INTO online_payments(org_id, stripe_account_id, flow, tournament_id, team_id, scope, description, base_amount,
    fee_amount, application_fee_amount, total_amount, fee_payer, fee_pct, fee_flat, stripe_checkout_session_id)
  VALUES (v_org, 'acct_checko04', 'tournament_team', v_event, v_team, 'deposit', 'Bookless Bees · deposit', 100, 5, 5, 105,
    'family', 0.035, 1.50, 'cs_checko04_' || gen_random_uuid()) RETURNING id INTO v_op;
  v_receipt := online_payment_land_failed(v_op, now(), 'pi_o04_' || gen_random_uuid(), 'ch_o04_' || gen_random_uuid(),
    'visa', '4242', 'the team isn’t accepted');
  v_ref := online_payment_refund_open(v_op, true, 'team_left', NULL, NULL, 'app');
  IF (SELECT fee_refunded FROM online_payment_refunds WHERE id = v_ref) <> 5 THEN
    RAISE EXCEPTION 'FAIL T1: the refund does not carry the fee'; END IF;
  v_res := online_payment_refund_land(v_ref, 're_o04_a');
  IF (SELECT processing_cost_entry_id FROM online_payment_refunds WHERE id = v_ref) IS NOT NULL
     OR EXISTS (SELECT 1 FROM accounting_entries WHERE source_entity_id = v_ref) THEN
    RAISE EXCEPTION 'FAIL T1: a fee line in a book this tournament does not keep (mig 637)'; END IF;
  IF (SELECT count(*) FROM accounting_ledgers WHERE org_id = v_org) <> v_ledgers_before THEN
    RAISE EXCEPTION 'FAIL T1: a book was opened for a tournament that keeps none'; END IF;
  IF (SELECT status FROM online_payments WHERE id = v_op) <> 'refunded'
     OR (SELECT status FROM online_payment_refunds WHERE id = v_ref) <> 'succeeded' THEN
    RAISE EXCEPTION 'FAIL T1: the refund did not settle'; END IF;

  -- T2 · the same refund on an event that keeps a book still books its one $5 "Payment processing" line.
  INSERT INTO tournaments(org_id, year, name, slug, deposit_amount, total_fee_amount, settings)
  VALUES (v_org, 2026, 'O04 booked cup', 'check-o04-booked', 100, 400, '{"fee_scope":"tournament"}'::jsonb) RETURNING id INTO v_event_on;
  INSERT INTO teams(tournament_id, division_id, name, email, status, payment_status)
  VALUES (v_event_on, (SELECT id FROM divisions WHERE tournament_id = v_event LIMIT 1), 'Booked Bats', 'k@example.invalid', 'rejected', 'pending')
  RETURNING id INTO v_team_on;
  INSERT INTO online_payments(org_id, stripe_account_id, flow, tournament_id, team_id, scope, description, base_amount,
    fee_amount, application_fee_amount, total_amount, fee_payer, fee_pct, fee_flat, stripe_checkout_session_id)
  VALUES (v_org, 'acct_checko04', 'tournament_team', v_event_on, v_team_on, 'deposit', 'Booked Bats · deposit', 100, 5, 5, 105,
    'family', 0.035, 1.50, 'cs_checko04_' || gen_random_uuid()) RETURNING id INTO v_op_on;
  v_receipt := online_payment_land_failed(v_op_on, now(), 'pi_o04_' || gen_random_uuid(), 'ch_o04_' || gen_random_uuid(),
    'visa', '4242', 'the team isn’t accepted');
  v_ref_on := online_payment_refund_open(v_op_on, true, 'team_left', NULL, NULL, 'app');
  v_res := online_payment_refund_land(v_ref_on, 're_o04_b');
  IF (SELECT e.amount FROM accounting_entries e JOIN online_payment_refunds r ON r.processing_cost_entry_id = e.id
      WHERE r.id = v_ref_on) IS DISTINCT FROM 5::numeric
     OR (SELECT refund_entry_id FROM online_payment_refunds WHERE id = v_ref_on) IS NOT NULL THEN
    RAISE EXCEPTION 'FAIL T2: the booked event lost its fee line, or gained a Refunds line'; END IF;

  RAISE EXCEPTION 'ONLINE_PAYMENTS_STAGE1_O04_PASSED';
END $o04$;
