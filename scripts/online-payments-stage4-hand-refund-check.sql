-- DEV only. Online payments, one standard, Stage 4 Session C (mig 647; /accounting ONLINE_PAYMENTS_STAGE4_SESSION_C_REVIEW.md):
--   C4  a tournament team's hand refund: a "Refunds" line only while the receipt is in the book and posted; the team owes its
--       fee less what it kept; the refusals (over, before the payment); the guard lets any other change through (M1); a change
--       can't go below what was refunded or after a refund was sent, and Remove voids the refund lines (M2);
--   C3  a hand refund dated in a CLOSED fiscal year: the record keeps the day, the line goes on today with sent_on — on a
--       tournament's hand refund and on a house league refund; money in on a closed day still refuses.
-- Run: node scripts/db-query.mjs --dev -f scripts/online-payments-stage4-hand-refund-check.sql
-- The final exception rolls back every fixture row; the run passes only when it ends in ONLINE_PAYMENTS_STAGE4_HAND_REFUND_PASSED.
DO $s4c$
DECLARE
  v_org uuid; v_on uuid; v_off uuid; v_div uuid; v_div_off uuid; v_team uuid; v_team2 uuid; v_pay uuid; v_pay2 uuid; v_res jsonb;
  v_ref uuid; v_line public.accounting_entries%ROWTYPE; v_today date := (now() AT TIME ZONE 'America/Toronto')::date;
  v_season uuid; v_child uuid; v_reg uuid; v_entry uuid; v_refusal text; v_ok boolean;
BEGIN
  INSERT INTO organizations(name, slug, plan_id)
  VALUES ('CHECK S4C', 'check-s4c-' || substr(md5(random()::text), 1, 10), 'club') RETURNING id INTO v_org;
  INSERT INTO tournaments(org_id, year, name, slug, deposit_amount, total_fee_amount, settings)
  VALUES (v_org, 2026, 'S4C booked cup', 'check-s4c-on', 100, 400, '{"fee_scope":"tournament"}'::jsonb) RETURNING id INTO v_on;
  INSERT INTO tournaments(org_id, year, name, slug, deposit_amount, total_fee_amount, settings)
  VALUES (v_org, 2026, 'S4C free cup', 'check-s4c-off', 100, 400, '{"fee_scope":"free"}'::jsonb) RETURNING id INTO v_off;
  INSERT INTO divisions(tournament_id, name) VALUES (v_on, '12U') RETURNING id INTO v_div;
  INSERT INTO divisions(tournament_id, name) VALUES (v_off, '12U') RETURNING id INTO v_div_off;
  INSERT INTO teams(tournament_id, division_id, name, email, status, payment_status)
  VALUES (v_on, v_div, 'Refund Robins', 'r@example.invalid', 'accepted', 'pending') RETURNING id INTO v_team;

  -- T1 · a part refund on an open day: one Refunds line, marked; the payment stays posted; the team owes $100 more.
  v_res := tournament_team_payment_record(v_team, 400, DATE '2026-06-01', 'Entry fee', 'etransfer', NULL);
  SELECT id INTO v_pay FROM tournament_team_payments WHERE team_id = v_team AND status = 'posted';
  IF (SELECT total_paid FROM teams WHERE id = v_team) <> 400 THEN RAISE EXCEPTION 'FAIL T1: setup paid'; END IF;
  v_res := tournament_team_payment_hand_refund(v_pay, 100, DATE '2026-06-05', 'cheque', NULL);
  SELECT id INTO v_ref FROM tournament_team_payment_refunds WHERE payment_id = v_pay;
  SELECT e.* INTO v_line FROM accounting_entries e JOIN tournament_team_payment_refunds r ON r.entry_id = e.id WHERE r.id = v_ref;
  IF v_line.id IS NULL OR v_line.amount <> 100 OR v_line.entry_type <> 'expense' OR v_line.category <> 'tournament_refund'
     OR v_line.source_module <> 'tournament_hand_refund' OR v_line.source_entity_id <> v_ref OR v_line.entry_date <> DATE '2026-06-05'
     OR v_line.sent_on IS NOT NULL OR v_line.payment_method <> 'cheque' THEN
    RAISE EXCEPTION 'FAIL T1: the hand refund line (%)', row_to_json(v_line); END IF;
  IF (SELECT status FROM tournament_team_payments WHERE id = v_pay) <> 'posted' OR (SELECT refunded_amount FROM tournament_team_payments WHERE id = v_pay) <> 100
     OR (SELECT total_paid FROM teams WHERE id = v_team) <> 300 OR (SELECT coalesce(entry_lowered, 0) FROM teams WHERE id = v_team) <> 0 THEN
    RAISE EXCEPTION 'FAIL T1: the team should have paid $300 and owe its whole fee less that'; END IF;

  -- T2 · refusals: more than is left; a day before the payment; a day after today.
  BEGIN v_res := tournament_team_payment_hand_refund(v_pay, 300.01, DATE '2026-06-05', 'cash', NULL); v_refusal := NULL;
  EXCEPTION WHEN OTHERS THEN v_refusal := SQLERRM; END;
  IF v_refusal IS NULL OR v_refusal NOT LIKE 'hand_refund_over: 300%' THEN RAISE EXCEPTION 'FAIL T2: over (%)', v_refusal; END IF;
  BEGIN v_res := tournament_team_payment_hand_refund(v_pay, 10, DATE '2026-05-31', 'cash', NULL); v_refusal := NULL;
  EXCEPTION WHEN OTHERS THEN v_refusal := SQLERRM; END;
  IF v_refusal IS NULL OR v_refusal NOT LIKE 'hand_refund_before: 2026-06-01%' THEN RAISE EXCEPTION 'FAIL T2: before (%)', v_refusal; END IF;
  BEGIN v_res := tournament_team_payment_hand_refund(v_pay, 10, v_today + 1, 'cash', NULL); v_refusal := NULL;
  EXCEPTION WHEN OTHERS THEN v_refusal := SQLERRM; END;
  IF v_refusal IS NULL OR v_refusal NOT LIKE 'hand_refund_future%' THEN RAISE EXCEPTION 'FAIL T2: future (%)', v_refusal; END IF;

  -- T3 · M1: a refunded hand payment can still be changed (the method), and its refunded total never moves outside a refund.
  v_res := tournament_team_payment_change(v_pay, 400, DATE '2026-06-01', 'cash', NULL);
  IF (SELECT method FROM tournament_team_payments WHERE id = v_pay) <> 'cash' THEN RAISE EXCEPTION 'FAIL T3: change refused'; END IF;
  BEGIN UPDATE tournament_team_payments SET refunded_amount = 0 WHERE id = v_pay; v_refusal := NULL;
  EXCEPTION WHEN OTHERS THEN v_refusal := SQLERRM; END;
  IF v_refusal IS NULL THEN RAISE EXCEPTION 'FAIL T3: a hand row''s refunded total moved without a refund'; END IF;

  -- T4 · M2a: below what was refunded; received after the refund was sent.
  BEGIN v_res := tournament_team_payment_change(v_pay, 99, DATE '2026-06-01', 'cash', NULL); v_refusal := NULL;
  EXCEPTION WHEN OTHERS THEN v_refusal := SQLERRM; END;
  IF v_refusal IS NULL OR v_refusal NOT LIKE 'hand_refund_below: 100%' THEN RAISE EXCEPTION 'FAIL T4: below (%)', v_refusal; END IF;
  BEGIN v_res := tournament_team_payment_change(v_pay, 400, DATE '2026-06-06', 'cash', NULL); v_refusal := NULL;
  EXCEPTION WHEN OTHERS THEN v_refusal := SQLERRM; END;
  IF v_refusal IS NULL OR v_refusal NOT LIKE 'hand_refund_after: 2026-06-05%' THEN RAISE EXCEPTION 'FAIL T4: after (%)', v_refusal; END IF;

  -- T5 · M2b: Remove voids the receipt and the refund line together, and the refund is marked removed.
  v_res := tournament_team_payment_remove(v_pay, NULL);
  IF (SELECT status FROM accounting_entries WHERE id = v_line.id) <> 'void'
     OR (SELECT removed_at FROM tournament_team_payment_refunds WHERE id = v_ref) IS NULL
     OR EXISTS (SELECT 1 FROM accounting_entries e JOIN accounting_ledgers l ON l.id = e.ledger_id
                WHERE l.org_id = v_org AND e.status = 'posted') THEN
    RAISE EXCEPTION 'FAIL T5: a line still posted after Remove'; END IF;

  -- T6 · a tournament that keeps no book: the refund is recorded, no line written.
  INSERT INTO teams(tournament_id, division_id, name, email, status, payment_status)
  VALUES (v_off, v_div_off, 'Bookless Bees', 'b@example.invalid', 'accepted', 'pending') RETURNING id INTO v_team2;
  v_res := tournament_team_payment_record(v_team2, 400, DATE '2026-06-01', 'Entry fee', 'cash', NULL);
  SELECT id INTO v_pay2 FROM tournament_team_payments WHERE team_id = v_team2 AND status = 'posted';
  v_res := tournament_team_payment_hand_refund(v_pay2, 400, DATE '2026-06-02', 'cash', NULL);
  IF (SELECT entry_id FROM tournament_team_payment_refunds WHERE payment_id = v_pay2) IS NOT NULL
     OR (SELECT total_paid FROM teams WHERE id = v_team2) <> 0 THEN RAISE EXCEPTION 'FAIL T6: a line where no book is kept'; END IF;

  -- T7 · C3 on a tournament: paid in 2025, the 2025 year then closed; a refund sent in 2025 keeps its day, books on today.
  INSERT INTO teams(tournament_id, division_id, name, email, status, payment_status)
  VALUES (v_on, v_div, 'Closed-year Crows', 'c@example.invalid', 'accepted', 'pending') RETURNING id INTO v_team2;
  v_res := tournament_team_payment_record(v_team2, 400, DATE '2025-11-01', 'Entry fee', 'cash', NULL);
  SELECT id INTO v_pay2 FROM tournament_team_payments WHERE team_id = v_team2 AND status = 'posted';
  PERFORM set_config('club.fiscal_step', 'on', true);  -- the close step's own switch (mig 318); a fixture closes the year directly
  INSERT INTO org_fiscal_years(org_id, name, first_day, last_day, closed_at, closed_by, closing_balance, closing_snapshot)
  VALUES (v_org, '2025', DATE '2025-01-01', DATE '2025-12-31', now(), (SELECT id FROM auth.users ORDER BY created_at LIMIT 1), 0, '{}'::jsonb);
  PERFORM set_config('club.fiscal_step', 'off', true);
  IF club_books_closed_through(v_org) <> DATE '2025-12-31' THEN RAISE EXCEPTION 'FAIL T7: setup closed year'; END IF;
  v_res := tournament_team_payment_hand_refund(v_pay2, 150, DATE '2025-12-01', 'etransfer', NULL);
  SELECT e.* INTO v_line FROM accounting_entries e JOIN tournament_team_payment_refunds r ON r.entry_id = e.id WHERE r.payment_id = v_pay2;
  IF v_line.entry_date <> v_today OR v_line.sent_on <> DATE '2025-12-01'
     OR (SELECT sent_on FROM tournament_team_payment_refunds WHERE payment_id = v_pay2) <> DATE '2025-12-01' THEN
    RAISE EXCEPTION 'FAIL T7: the line should be on today with the sent day (%)', row_to_json(v_line); END IF;

  -- T8 · C3 on house league: a refund dated in the closed year books on today with sent_on; money in on that day refuses.
  INSERT INTO league_seasons(org_id, name, slug, registration_fee) VALUES (v_org, 'S4C season', 'check-s4c-season', 200) RETURNING id INTO v_season;
  INSERT INTO org_children(org_id, first_name) VALUES (v_org, 'Casey') RETURNING id INTO v_child;
  INSERT INTO league_registrations(org_id, season_id, child_id, player_first_name, player_last_name, guardian_first_name,
    guardian_last_name, guardian_email, status)
  VALUES (v_org, v_season, v_child, 'Casey', 'Check', 'Pat', 'Check', 'p@example.invalid', 'active') RETURNING id INTO v_reg;
  -- The payment lands on an open day (the closed year's money was received before it closed; a receive into it refuses).
  SELECT entry, refusal INTO v_entry, v_refusal FROM club_league_money(v_org, v_season, v_reg, 'receive', NULL, v_today, 'cash', NULL, NULL);
  IF v_entry IS NULL THEN RAISE EXCEPTION 'FAIL T8: setup receive (%)', v_refusal; END IF;
  SELECT entry, refusal INTO v_entry, v_refusal FROM club_league_money(v_org, v_season, v_reg, 'refund', 50, DATE '2025-12-15', 'cash', 'check', NULL);
  SELECT * INTO v_line FROM accounting_entries WHERE id = v_entry;
  IF v_entry IS NULL OR v_line.entry_date <> v_today OR v_line.sent_on <> DATE '2025-12-15' OR v_line.category <> 'registration_refund' THEN
    RAISE EXCEPTION 'FAIL T8: the house league refund line (%, %)', v_refusal, row_to_json(v_line); END IF;
  BEGIN
    PERFORM club_league_money(v_org, v_season, v_reg, 'receive', 10, DATE '2025-12-15', 'cash', NULL, NULL);
    v_ok := true;
  EXCEPTION WHEN OTHERS THEN v_ok := SQLERRM LIKE 'year_closed:%';
    IF NOT v_ok THEN RAISE EXCEPTION 'FAIL T8: receive refused for the wrong reason (%)', SQLERRM; END IF;
    v_ok := false;
  END;
  IF v_ok THEN RAISE EXCEPTION 'FAIL T8: money in on a closed day was taken'; END IF;

  -- T9 · sent_on is always earlier than the line's day.
  BEGIN UPDATE accounting_entries SET sent_on = entry_date WHERE id = v_entry; v_refusal := NULL;
  EXCEPTION WHEN OTHERS THEN v_refusal := SQLERRM; END;
  IF v_refusal IS NULL THEN RAISE EXCEPTION 'FAIL T9: a sent day on or after the line''s day was kept'; END IF;

  RAISE EXCEPTION 'ONLINE_PAYMENTS_STAGE4_HAND_REFUND_PASSED';
END $s4c$;
