-- DEV only. Online payments, one standard, Stage 4 Session A (mig 646; /accounting ONLINE_PAYMENTS_STAGE4_SESSION_A_REVIEW.md):
--   S1  a tournament payment that could not be recorded, whose fee the CLUB paid, books one "Payment processing" line for the
--       fee at the refund, only where the tournament keeps a book;
--   L5  a payment taken while the book was off never gets a Stripe cost (or a fee-back line) in it after the club adds one;
--   A4  a tournament refund line is marked as one (category 'tournament_refund'), a processing line is not.
-- Run: node scripts/db-query.mjs --dev -f scripts/online-payments-stage4-books-check.sql
-- The final exception rolls back every fixture row; the run passes only when it ends in ONLINE_PAYMENTS_STAGE4_BOOKS_PASSED.
DO $s4a$
DECLARE
  v_org uuid; v_on uuid; v_off uuid; v_div_on uuid; v_div_off uuid; v_team uuid; v_op uuid; v_ref uuid; v_res jsonb;
  v_receipt bigint; v_ledgers int; v_cost uuid; v_line public.accounting_entries%ROWTYPE;
BEGIN
  INSERT INTO organizations(name, slug, plan_id)
  VALUES ('CHECK S4A', 'check-s4a-' || substr(md5(random()::text), 1, 10), 'club') RETURNING id INTO v_org;
  INSERT INTO tournaments(org_id, year, name, slug, deposit_amount, total_fee_amount, settings)
  VALUES (v_org, 2026, 'S4A booked cup', 'check-s4a-on', 100, 400, '{"fee_scope":"tournament"}'::jsonb) RETURNING id INTO v_on;
  INSERT INTO tournaments(org_id, year, name, slug, deposit_amount, total_fee_amount, settings)
  VALUES (v_org, 2026, 'S4A free cup', 'check-s4a-off', 100, 400, '{"fee_scope":"free"}'::jsonb) RETURNING id INTO v_off;
  IF NOT tournament_fee_book_on(v_on) OR tournament_fee_book_on(v_off) THEN RAISE EXCEPTION 'FAIL T0: the two books'; END IF;
  INSERT INTO divisions(tournament_id, name) VALUES (v_on, '12U') RETURNING id INTO v_div_on;
  INSERT INTO divisions(tournament_id, name) VALUES (v_off, '12U') RETURNING id INTO v_div_off;

  -- T1 · S1: never recorded, the club paid the $5 fee, book kept → refund books one $5 "Payment processing" line, no Refunds line.
  INSERT INTO teams(tournament_id, division_id, name, email, status, payment_status)
  VALUES (v_on, v_div_on, 'Club-fee Cubs', 'c@example.invalid', 'rejected', 'pending') RETURNING id INTO v_team;
  INSERT INTO online_payments(org_id, stripe_account_id, flow, tournament_id, team_id, scope, description, base_amount,
    fee_amount, application_fee_amount, total_amount, fee_payer, fee_pct, fee_flat, stripe_checkout_session_id)
  VALUES (v_org, 'acct_checks4a', 'tournament_team', v_on, v_team, 'deposit', 'Club-fee Cubs · deposit', 100, 5, 5, 100,
    'club', 0.035, 1.50, 'cs_checks4a_' || gen_random_uuid()) RETURNING id INTO v_op;
  v_receipt := online_payment_land_failed(v_op, now(), 'pi_s4a_' || gen_random_uuid(), 'ch_s4a_' || gen_random_uuid(), 'visa', '4242', 'check: not recorded');
  v_ref := online_payment_refund_open(v_op, false, 'team_left', NULL, NULL, 'app');
  IF (SELECT fee_refunded FROM online_payment_refunds WHERE id = v_ref) <> 0 THEN RAISE EXCEPTION 'FAIL T1: a club-paid fee was refunded'; END IF;
  v_res := online_payment_refund_land(v_ref, 're_s4a_1');
  SELECT e.* INTO v_line FROM accounting_entries e JOIN online_payment_refunds r ON r.processing_cost_entry_id = e.id WHERE r.id = v_ref;
  IF v_line.id IS NULL OR v_line.amount <> 5 OR v_line.description <> 'Payment processing · Club-fee Cubs · deposit'
     OR v_line.category IS NOT NULL OR v_line.source_module <> 'online_payment' THEN
    RAISE EXCEPTION 'FAIL T1: the club''s lost fee is not one $5 Payment processing line (S1)'; END IF;
  IF (SELECT refund_entry_id FROM online_payment_refunds WHERE id = v_ref) IS NOT NULL THEN
    RAISE EXCEPTION 'FAIL T1: a Refunds line for money never booked in'; END IF;

  -- T2 · S1 with the book off: no line, no book opened.
  SELECT count(*) INTO v_ledgers FROM accounting_ledgers WHERE org_id = v_org;
  INSERT INTO teams(tournament_id, division_id, name, email, status, payment_status)
  VALUES (v_off, v_div_off, 'Bookless Bats', 'b@example.invalid', 'rejected', 'pending') RETURNING id INTO v_team;
  INSERT INTO online_payments(org_id, stripe_account_id, flow, tournament_id, team_id, scope, description, base_amount,
    fee_amount, application_fee_amount, total_amount, fee_payer, fee_pct, fee_flat, stripe_checkout_session_id)
  VALUES (v_org, 'acct_checks4a', 'tournament_team', v_off, v_team, 'deposit', 'Bookless Bats · deposit', 100, 5, 5, 100,
    'club', 0.035, 1.50, 'cs_checks4a_' || gen_random_uuid()) RETURNING id INTO v_op;
  v_receipt := online_payment_land_failed(v_op, now(), 'pi_s4a_' || gen_random_uuid(), 'ch_s4a_' || gen_random_uuid(), 'visa', '4242', 'check: not recorded');
  v_ref := online_payment_refund_open(v_op, false, 'team_left', NULL, NULL, 'app');
  v_res := online_payment_refund_land(v_ref, 're_s4a_2');
  IF (SELECT processing_cost_entry_id FROM online_payment_refunds WHERE id = v_ref) IS NOT NULL
     OR EXISTS (SELECT 1 FROM accounting_entries WHERE source_entity_id IN (v_ref, v_op)) THEN
    RAISE EXCEPTION 'FAIL T2: a fee line in a book this tournament does not keep'; END IF;
  IF (SELECT count(*) FROM accounting_ledgers WHERE org_id = v_org) <> v_ledgers THEN
    RAISE EXCEPTION 'FAIL T2: a book was opened for a tournament that keeps none'; END IF;

  -- T3 · L5: paid and recorded while the book was off (a team-payment row, no receipt line); the club then keeps the book.
  -- A Stripe extra afterwards books nothing, and neither does refunding it with the family's fee.
  INSERT INTO teams(tournament_id, division_id, name, email, status, payment_status)
  VALUES (v_off, v_div_off, 'Early Eagles', 'e@example.invalid', 'accepted', 'pending') RETURNING id INTO v_team;
  INSERT INTO online_payments(org_id, stripe_account_id, flow, tournament_id, team_id, scope, description, base_amount,
    fee_amount, application_fee_amount, total_amount, fee_payer, fee_pct, fee_flat, stripe_checkout_session_id)
  VALUES (v_org, 'acct_checks4a', 'tournament_team', v_off, v_team, 'deposit', 'Early Eagles · deposit', 100, 5, 5, 105,
    'family', 0.035, 1.50, 'cs_checks4a_' || gen_random_uuid()) RETURNING id INTO v_op;
  v_res := online_payment_land(v_op, now(), 'pi_s4a_' || gen_random_uuid(), 'ch_s4a_' || gen_random_uuid(), 'visa', '4242');
  IF NOT EXISTS (SELECT 1 FROM tournament_team_payments WHERE online_payment_id = v_op AND entry_id IS NULL) THEN
    RAISE EXCEPTION 'FAIL T3: the fixture did not record the payment off the book'; END IF;
  UPDATE tournaments SET settings = '{"fee_scope":"tournament"}'::jsonb WHERE id = v_off;
  IF NOT tournament_fee_book_on(v_off) THEN RAISE EXCEPTION 'FAIL T3: the book did not come on'; END IF;
  IF online_payment_in_tournament_book(v_op) THEN RAISE EXCEPTION 'FAIL T3: the test puts an off-book payment in the book'; END IF;
  v_cost := online_payment_cost_out(v_op, current_date, 'Stripe’s extra · Early Eagles · deposit', 0.42);
  IF v_cost IS NOT NULL OR EXISTS (SELECT 1 FROM accounting_entries WHERE source_entity_id = v_op) THEN
    RAISE EXCEPTION 'FAIL T3: a Stripe cost in a book that never held the payment (L5)'; END IF;
  v_ref := online_payment_refund_open(v_op, true, 'team_left', NULL, NULL, 'app');
  v_res := online_payment_refund_land(v_ref, 're_s4a_3');
  IF (SELECT processing_cost_entry_id FROM online_payment_refunds WHERE id = v_ref) IS NOT NULL
     OR (SELECT refund_entry_id FROM online_payment_refunds WHERE id = v_ref) IS NOT NULL THEN
    RAISE EXCEPTION 'FAIL T3: a refund line in a book that never held the payment (L5)'; END IF;
  UPDATE tournaments SET settings = '{"fee_scope":"free"}'::jsonb WHERE id = v_off;

  -- T4 · A4's marker: a recorded payment on the kept book. A Stripe extra still books (a processing line, no marker); the
  -- refund's "Refunds" line carries 'tournament_refund'; its fee-back line carries none.
  INSERT INTO teams(tournament_id, division_id, name, email, status, payment_status)
  VALUES (v_on, v_div_on, 'Booked Bears', 'k@example.invalid', 'accepted', 'pending') RETURNING id INTO v_team;
  INSERT INTO online_payments(org_id, stripe_account_id, flow, tournament_id, team_id, scope, description, base_amount,
    fee_amount, application_fee_amount, total_amount, fee_payer, fee_pct, fee_flat, stripe_checkout_session_id)
  VALUES (v_org, 'acct_checks4a', 'tournament_team', v_on, v_team, 'deposit', 'Booked Bears · deposit', 100, 5, 5, 105,
    'family', 0.035, 1.50, 'cs_checks4a_' || gen_random_uuid()) RETURNING id INTO v_op;
  v_res := online_payment_land(v_op, now(), 'pi_s4a_' || gen_random_uuid(), 'ch_s4a_' || gen_random_uuid(), 'visa', '4242');
  v_cost := online_payment_cost_out(v_op, current_date, 'Stripe’s extra · Booked Bears · deposit', 0.42);
  IF v_cost IS NULL OR (SELECT category FROM accounting_entries WHERE id = v_cost) IS NOT NULL THEN
    RAISE EXCEPTION 'FAIL T4: the recorded payment lost its Stripe cost, or it carries a refund marker'; END IF;
  v_ref := online_payment_refund_open(v_op, true, 'team_left', NULL, NULL, 'app');
  v_res := online_payment_refund_land(v_ref, 're_s4a_4');
  IF (SELECT e.category FROM accounting_entries e JOIN online_payment_refunds r ON r.refund_entry_id = e.id WHERE r.id = v_ref)
       IS DISTINCT FROM 'tournament_refund'
     OR (SELECT e.amount FROM accounting_entries e JOIN online_payment_refunds r ON r.refund_entry_id = e.id WHERE r.id = v_ref) <> 100 THEN
    RAISE EXCEPTION 'FAIL T4: the Refunds line is not marked tournament_refund'; END IF;
  IF (SELECT e.category FROM accounting_entries e JOIN online_payment_refunds r ON r.processing_cost_entry_id = e.id WHERE r.id = v_ref)
       IS NOT NULL THEN
    RAISE EXCEPTION 'FAIL T4: the fee-back line carries a refund marker (it stays spending)'; END IF;

  -- T5 · "Returned by the bank" is marked too.
  -- (Written first, read after: a write inside the reading query is not seen by that query's own snapshot.)
  v_cost := online_payment_post_out(v_on, 'Returned by the bank', current_date, 'check · returned', 1, v_op, NULL, 'online_card');
  IF (SELECT category FROM accounting_entries WHERE id = v_cost) IS DISTINCT FROM 'tournament_returned' THEN
    RAISE EXCEPTION 'FAIL T5: the bank return is not marked tournament_returned'; END IF;

  -- T6 · S1's guard: a club-paid payment that DID land on the kept book booked its fee at the landing; refunding it books no
  -- second fee line (only the Refunds line).
  INSERT INTO teams(tournament_id, division_id, name, email, status, payment_status)
  VALUES (v_on, v_div_on, 'Landed Lynx', 'l@example.invalid', 'accepted', 'pending') RETURNING id INTO v_team;
  INSERT INTO online_payments(org_id, stripe_account_id, flow, tournament_id, team_id, scope, description, base_amount,
    fee_amount, application_fee_amount, total_amount, fee_payer, fee_pct, fee_flat, stripe_checkout_session_id)
  VALUES (v_org, 'acct_checks4a', 'tournament_team', v_on, v_team, 'deposit', 'Landed Lynx · deposit', 100, 5, 5, 100,
    'club', 0.035, 1.50, 'cs_checks4a_' || gen_random_uuid()) RETURNING id INTO v_op;
  v_res := online_payment_land(v_op, now(), 'pi_s4a_' || gen_random_uuid(), 'ch_s4a_' || gen_random_uuid(), 'visa', '4242');
  IF (SELECT processing_cost_entry_id FROM online_payments WHERE id = v_op) IS NULL THEN
    RAISE EXCEPTION 'FAIL T6: the landing did not book the club''s fee'; END IF;
  v_ref := online_payment_refund_open(v_op, false, 'team_left', NULL, NULL, 'app');
  v_res := online_payment_refund_land(v_ref, 're_s4a_6');
  IF (SELECT processing_cost_entry_id FROM online_payment_refunds WHERE id = v_ref) IS NOT NULL
     OR (SELECT refund_entry_id FROM online_payment_refunds WHERE id = v_ref) IS NULL THEN
    RAISE EXCEPTION 'FAIL T6: a landed club-paid payment booked its fee twice, or lost its Refunds line'; END IF;

  -- T7 · a never-landed payment on the kept book: a Stripe cost still books (the book as kept now decides).
  INSERT INTO teams(tournament_id, division_id, name, email, status, payment_status)
  VALUES (v_on, v_div_on, 'Unlanded Otters', 'u@example.invalid', 'rejected', 'pending') RETURNING id INTO v_team;
  INSERT INTO online_payments(org_id, stripe_account_id, flow, tournament_id, team_id, scope, description, base_amount,
    fee_amount, application_fee_amount, total_amount, fee_payer, fee_pct, fee_flat, stripe_checkout_session_id)
  VALUES (v_org, 'acct_checks4a', 'tournament_team', v_on, v_team, 'deposit', 'Unlanded Otters · deposit', 100, 5, 5, 105,
    'family', 0.035, 1.50, 'cs_checks4a_' || gen_random_uuid()) RETURNING id INTO v_op;
  v_receipt := online_payment_land_failed(v_op, now(), 'pi_s4a_' || gen_random_uuid(), 'ch_s4a_' || gen_random_uuid(), 'visa', '4242', 'check: not recorded');
  v_cost := online_payment_cost_out(v_op, current_date, 'Returned debit fee · Unlanded Otters · deposit', 0.42);
  IF v_cost IS NULL THEN RAISE EXCEPTION 'FAIL T7: a never-landed payment''s cost lost its line on a kept book'; END IF;
  IF online_payment_in_tournament_book(gen_random_uuid()) IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'FAIL T7: the test answers something other than false for no payment'; END IF;

  RAISE EXCEPTION 'ONLINE_PAYMENTS_STAGE4_BOOKS_PASSED';
END $s4a$;
