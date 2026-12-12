-- DEV only. Online payments, one standard, Stage 1 Session B (mig 634, O0-1): a club event cancelled while a payment is
-- disputed. A LOST dispute voids that payment's refunds that never went out (pending with no Stripe id, Refund by hand), never
-- a succeeded one and never one Stripe already holds; the cancelled sign-up reads ended. A dispute WON after it was lost opens
-- the cancel refund again.
-- Session B2 (mig 635, owner rulings 2026-12-12): T6 after a put-back (item 8); T9-T12 the void set's edges (a withdrawal's
-- refund voided keeps its sign-up, a take-off's stands, a waiting one is voided, the late-payment refund is untouched); T13-T17
-- the win's answers (a withdrawal's voided refund is not reopened, a take-off's is, a sign-up taken off after the loss gets no
-- refund, and lost → cancelled → won opens a cancel refund, the event put back since); T18 never reopens a refund Stripe made.
-- Run: node scripts/db-query.mjs --dev -f scripts/online-payments-stage1-dispute-check.sql
-- The final exception rolls back every fixture row; the run passes only when it ends in ONLINE_PAYMENTS_STAGE1_DISPUTE_PASSED.
DO $ops1b$
DECLARE
  v_org uuid; v_ev uuid; v_today date := (now() at time zone 'America/Toronto')::date;
  v_s uuid[] := '{}'; v_m uuid[] := '{}'; v_op uuid[] := '{}'; v_r uuid[] := '{}';
  v_one uuid; v_mid uuid; v_pay uuid; v_res jsonb; v_row public.club_event_refunds%rowtype; v_new public.club_event_refunds%rowtype;
  v_two jsonb := '[{"firstName":"Ada","lastName":"Check","child":false},{"firstName":"Tobi","lastName":"Check","child":true}]';
  v_card jsonb := '{"taxRateBp": 0, "taxName": null, "rail": "card", "feePayer": "family", "feeCents": 250, "expectCharge": 5750, "expectTotal": 5500, "expectTax": 0}';
  i int;
  v_ev2 uuid; w_s uuid[] := '{}'; w_m uuid[] := '{}'; w_op uuid[] := '{}'; -- ▶ B2 (mig 635)
  v_req uuid; v_wd uuid; v_to uuid; v_wait uuid; v_late uuid;
BEGIN
  SELECT e.org_id INTO v_org FROM club_events e GROUP BY e.org_id ORDER BY count(*) DESC LIMIT 1;
  IF v_org IS NULL THEN RAISE EXCEPTION 'FAIL: no club with events on dev'; END IF;
  INSERT INTO club_refund_policies (org_id, policy) VALUES (v_org, 'Full refund up to 14 days before.')
  ON CONFLICT (org_id) DO UPDATE SET policy = excluded.policy;
  INSERT INTO club_events (org_id, name, kind, starts_on, ends_on, all_day, start_time, location, shown_to, signups_on, signup_spots,
                           price_kind, price_adult_cents, price_child_cents, tax_class, hold_days, how_to_pay)
  VALUES (v_org, 'O0-1 check banquet', 'banquet', v_today + 30, v_today + 30, false, '18:00', 'Check hall', 'everyone', true, 80,
          'adult_child', 4000, 1500, 'exempt', 7, 'E-transfer to the treasurer.')
  RETURNING id INTO v_ev;

  -- Four sign-ups, each paid by card ($55.00 + $2.50 fee the family paid).
  FOR i IN 1..4 LOOP
    v_one := club_event_signup_place(v_org, v_ev, 'OZEROB0' || i, jsonb_build_object('name', 'Check ' || i, 'email', 'check' || i || '@example.invalid'),
      v_two, '[]'::jsonb, v_card);
    SELECT id INTO v_mid FROM club_event_payments WHERE signup_id = v_one;
    v_pay := club_event_online_open(gen_random_uuid(), v_org, v_mid, 'acct_check_o01', 'x', null, 1.78, 3.5, 1.5, false, 'cs_check_o01_' || i || '_' || gen_random_uuid());
    PERFORM club_event_online_land(v_pay, now(), 'pi_check_o01_' || gen_random_uuid(), 'ch_check_o01_' || gen_random_uuid(), 'visa', '4242');
    v_s := v_s || v_one; v_m := v_m || v_mid; v_op := v_op || v_pay;
  END LOOP;

  -- Cancel: four refunds open, pending, none asked of Stripe yet (the code asks after the press).
  v_res := club_event_paid_cancel(v_org, v_ev, null, 'Check Owner');
  FOR i IN 1..4 LOOP
    SELECT id INTO v_one FROM club_event_refunds WHERE payment_id = v_m[i] AND reason = 'cancel' AND status <> 'void';
    IF v_one IS NULL THEN RAISE EXCEPTION 'FAIL fixture: sign-up % has no cancel refund', i; END IF;
    v_r := v_r || v_one;
  END LOOP;
  -- 1 stays held (pending, no Stripe id). 2: Stripe refused → Refund by hand. 3: refunded. 4: Stripe holds it (pending, its id).
  PERFORM club_event_refund_answer(v_r[2], null, 'failed', 'expired_or_canceled_card', v_today);
  PERFORM club_event_refund_answer(v_r[3], 're_check_o01_3', 'succeeded', null, v_today);
  PERFORM club_event_refund_answer(v_r[4], 're_check_o01_4', 'pending', null, v_today);
  IF (SELECT status FROM club_event_refunds WHERE id = v_r[2]) <> 'by_hand'
     OR (SELECT status FROM club_event_refunds WHERE id = v_r[3]) <> 'succeeded'
     OR (SELECT stripe_refund_id FROM club_event_refunds WHERE id = v_r[4]) IS NULL THEN
    RAISE EXCEPTION 'FAIL fixture: the four refund states'; END IF;

  -- Each payment's dispute opens, then is lost.
  FOR i IN 1..4 LOOP
    PERFORM online_payment_dispute_apply(v_op[i], 'dp_check_o01_' || i, 'needs_response', 'fraudulent', 57.50, 57.50,
      now() + interval '7 days', false, 15, null, false, now());
    PERFORM online_payment_dispute_apply(v_op[i], 'dp_check_o01_' || i, 'lost', 'fraudulent', 57.50, 57.50,
      now() + interval '7 days', false, 15, null, false, now());
    IF (SELECT status FROM online_payments WHERE id = v_op[i]) <> 'reversed' THEN
      RAISE EXCEPTION 'FAIL fixture: payment % not reversed by the lost dispute', i; END IF;
  END LOOP;

  -- T1 · lost voids a held refund (pending, no Stripe id), and its cancelled sign-up reads ended.
  SELECT * INTO v_row FROM club_event_refunds WHERE id = v_r[1];
  IF v_row.status <> 'void' OR v_row.voided_at IS NULL THEN RAISE EXCEPTION 'FAIL T1: the held refund reads % after the loss', v_row.status; END IF;
  IF (SELECT state FROM club_event_signups WHERE id = v_s[1]) <> 'ended' THEN RAISE EXCEPTION 'FAIL T1: the sign-up is not ended'; END IF;
  -- T2 · lost voids a Refund by hand refund.
  IF (SELECT status FROM club_event_refunds WHERE id = v_r[2]) <> 'void' THEN RAISE EXCEPTION 'FAIL T2: Refund by hand survived the loss'; END IF;
  -- T3 · a succeeded refund is untouched.
  IF (SELECT status FROM club_event_refunds WHERE id = v_r[3]) <> 'succeeded' THEN RAISE EXCEPTION 'FAIL T3: the succeeded refund changed'; END IF;
  -- T4 · a refund Stripe already holds is untouched (its answer settles it).
  IF (SELECT status FROM club_event_refunds WHERE id = v_r[4]) <> 'pending' THEN RAISE EXCEPTION 'FAIL T4: the refund Stripe holds changed'; END IF;
  -- T5 · a late answer for the voided refund changes nothing (the answer ignores void).
  v_res := club_event_refund_answer(v_r[1], null, 'failed', 'charge_disputed', v_today);
  IF (SELECT status FROM club_event_refunds WHERE id = v_r[1]) <> 'void' THEN RAISE EXCEPTION 'FAIL T5: an answer reopened the void refund'; END IF;

  -- T6 · won after lost: the cancel refund opens again, for everything left ($57.50), not yet asked. ▶ B2 (mig 635, owner ruling
  -- 2026-12-12 item 8): the event is put back on first; the reopen does not ask that it is still cancelled (the sign-up stays ended).
  PERFORM club_event_put_back(v_org, v_ev);
  IF (SELECT cancelled_at FROM club_events WHERE id = v_ev) IS NOT NULL OR (SELECT state FROM club_event_signups WHERE id = v_s[1]) <> 'ended' THEN
    RAISE EXCEPTION 'FAIL T6 fixture: the put-back'; END IF;
  PERFORM online_payment_dispute_apply(v_op[1], 'dp_check_o01_1', 'won', 'fraudulent', 57.50, 0,
    now() + interval '7 days', true, 15, null, false, now());
  IF NOT club_event_dispute_won(v_op[1]) THEN RAISE EXCEPTION 'FAIL T6: the won lines did not come back'; END IF;
  SELECT * INTO v_new FROM club_event_refunds WHERE payment_id = v_m[1] AND reason = 'cancel' AND status <> 'void';
  IF v_new.id IS NULL OR v_new.status <> 'pending' OR v_new.stripe_refund_id IS NOT NULL OR v_new.amount_cents <> 5750 THEN
    RAISE EXCEPTION 'FAIL T6: no cancel refund opened again (% % %)', v_new.status, v_new.stripe_refund_id, v_new.amount_cents; END IF;
  IF (SELECT reversed_at FROM club_event_payments WHERE id = v_m[1]) IS NOT NULL THEN RAISE EXCEPTION 'FAIL T6: still reversed'; END IF;
  -- T7 · a second won call changes nothing (no second refund).
  IF club_event_dispute_won(v_op[1]) THEN RAISE EXCEPTION 'FAIL T7: won ran twice'; END IF;
  IF (SELECT count(*) FROM club_event_refunds WHERE payment_id = v_m[1] AND reason = 'cancel' AND status <> 'void') <> 1 THEN
    RAISE EXCEPTION 'FAIL T7: two live cancel refunds'; END IF;
  -- T8 · /review 2026-12-12: the lost delivery again (a webhook replay) changes nothing: still reversed once, nothing more voided.
  v_res := (SELECT to_jsonb(m) FROM club_event_payments m WHERE m.id = v_m[4]);
  PERFORM online_payment_dispute_apply(v_op[4], 'dp_check_o01_4', 'lost', 'fraudulent', 57.50, 57.50,
    now() + interval '7 days', false, 15, null, false, now());
  IF (SELECT reversed_at FROM club_event_payments WHERE id = v_m[4]) IS DISTINCT FROM (v_res->>'reversed_at')::timestamptz
     OR (SELECT to_jsonb(m)->'reversal_entry_ids' FROM club_event_payments m WHERE m.id = v_m[4]) IS DISTINCT FROM v_res->'reversal_entry_ids'
     OR v_res->'reversed_at' = 'null'::jsonb
     OR (SELECT status FROM club_event_refunds WHERE id = v_r[4]) <> 'pending' THEN
    RAISE EXCEPTION 'FAIL T8: a replayed loss changed the record or its refund'; END IF;

  -- ─── Session B2 (mig 635; owner rulings 2026-12-12 items 2, 7, 8): a second event, five card sign-ups ───────────────────
  INSERT INTO club_events (org_id, name, kind, starts_on, ends_on, all_day, start_time, location, shown_to, signups_on, signup_spots,
                           price_kind, price_adult_cents, price_child_cents, tax_class, hold_days, how_to_pay)
  VALUES (v_org, 'O0-1 check picnic', 'banquet', v_today + 30, v_today + 30, false, '12:00', 'Check park', 'everyone', true, 80,
          'adult_child', 4000, 1500, 'exempt', 7, 'E-transfer to the treasurer.')
  RETURNING id INTO v_ev2;
  FOR i IN 1..5 LOOP
    v_one := club_event_signup_place(v_org, v_ev2, 'OZEROC0' || i, jsonb_build_object('name', 'Picnic ' || i, 'email', 'picnic' || i || '@example.invalid'),
      v_two, '[]'::jsonb, v_card);
    SELECT id INTO v_mid FROM club_event_payments WHERE signup_id = v_one;
    v_pay := club_event_online_open(gen_random_uuid(), v_org, v_mid, 'acct_check_o01', 'x', null, 1.78, 3.5, 1.5, false, 'cs_check_o01b_' || i || '_' || gen_random_uuid());
    PERFORM club_event_online_land(v_pay, now(), 'pi_check_o01b_' || gen_random_uuid(), 'ch_check_o01b_' || gen_random_uuid(), 'visa', '4242');
    w_s := w_s || v_one; w_m := w_m || v_mid; w_op := w_op || v_pay;
  END LOOP;
  -- 1: a withdrawal of the child ($15.00) said yes, not yet asked of Stripe. 2: taken off, its refund not yet asked. 5: a
  -- refund waiting (as a cancelled bank debit's would; set by hand here) beside FieldLogicHQ's own late-payment refund.
  SELECT id INTO v_one FROM club_event_signup_people WHERE signup_id = w_s[1] AND is_child;
  v_req := club_event_withdraw_ask(v_org, w_s[1], (SELECT link_version FROM club_event_signups WHERE id = w_s[1]), ARRAY[v_one]);
  v_res := club_event_withdraw_answer(v_org, v_req, true, false, null, 'Check Owner');
  v_wd := (v_res->>'refundId')::uuid;
  v_res := club_event_refund_take_off(v_org, w_s[2], null, 'Check Owner');
  v_to := (v_res->>'refundId')::uuid;
  v_res := club_event_refund_take_off(v_org, w_s[5], null, 'Check Owner');
  v_wait := (v_res->>'refundId')::uuid;
  -- (The table admits waiting only on a cancel of a bank debit, so the row is shaped as one: the void reads status alone.)
  UPDATE club_event_refunds SET status = 'waiting', reason = 'cancel', rail = 'bank_debit' WHERE id = v_wait;
  INSERT INTO club_event_refunds(org_id, payment_id, online_payment_id, reason, amount_cents, livemode)
  VALUES (v_org, w_m[5], w_op[5], 'late_payment', 5750, false) RETURNING id INTO v_late;
  IF v_wd IS NULL OR v_to IS NULL OR (SELECT status FROM club_event_refunds WHERE id = v_wd) <> 'pending'
     OR (SELECT status FROM club_event_refunds WHERE id = v_to) <> 'pending' OR (SELECT state FROM club_event_signups WHERE id = w_s[2]) <> 'coming' THEN
    RAISE EXCEPTION 'FAIL B2 fixture: the withdrawal and take-off refunds'; END IF;
  v_res := (SELECT to_jsonb(r) FROM club_event_refunds r WHERE r.id = v_late);

  FOR i IN 1..5 LOOP
    PERFORM online_payment_dispute_apply(w_op[i], 'dp_check_o01b_' || i, 'needs_response', 'fraudulent', 57.50, 57.50,
      now() + interval '7 days', false, 15, null, false, now());
    PERFORM online_payment_dispute_apply(w_op[i], 'dp_check_o01b_' || i, 'lost', 'fraudulent', 57.50, 57.50,
      now() + interval '7 days', false, 15, null, false, now());
  END LOOP;

  -- T9 · item 7: the loss voids a withdrawal's refund not sent, and its sign-up stays on the list (only a cancel or take-off ends one).
  IF (SELECT status FROM club_event_refunds WHERE id = v_wd) <> 'void' THEN RAISE EXCEPTION 'FAIL T9: the withdrawal refund survived the loss'; END IF;
  IF (SELECT state FROM club_event_signups WHERE id = w_s[1]) <> 'coming' THEN RAISE EXCEPTION 'FAIL T9: the withdrawal''s sign-up ended'; END IF;
  -- T10 · item 7: the loss voids a take-off refund not sent, and the take-off stands (taken off).
  IF (SELECT status FROM club_event_refunds WHERE id = v_to) <> 'void' OR (SELECT state FROM club_event_signups WHERE id = w_s[2]) <> 'taken_off' THEN
    RAISE EXCEPTION 'FAIL T10: the take-off after its voided refund'; END IF;
  -- T11 · item 7: a waiting refund is voided too.
  IF (SELECT status FROM club_event_refunds WHERE id = v_wait) <> 'void' THEN RAISE EXCEPTION 'FAIL T11: the waiting refund survived the loss'; END IF;
  -- T12 · item 7: FieldLogicHQ's late-payment refund is not the club's and is left exactly as it was.
  IF (SELECT to_jsonb(r) FROM club_event_refunds r WHERE r.id = v_late) IS DISTINCT FROM v_res THEN
    RAISE EXCEPTION 'FAIL T12: the late-payment refund changed'; END IF;

  -- The club takes sign-up 4 off after the loss (nothing to refund then).
  IF club_event_signup_end(v_org, w_s[4], 0, 'club', 'Check Owner') <> 'taken_off' THEN RAISE EXCEPTION 'FAIL fixture: take off 4'; END IF;

  -- T13 · item 3: won, the event not cancelled: the withdrawal's voided refund is NOT reopened (the code raises a notice), and
  -- nothing else opens: the sign-up stays on the list.
  PERFORM online_payment_dispute_apply(w_op[1], 'dp_check_o01b_1', 'won', 'fraudulent', 57.50, 0, now() + interval '7 days', true, 15, null, false, now());
  IF NOT club_event_dispute_won(w_op[1]) THEN RAISE EXCEPTION 'FAIL T13: the won lines did not come back'; END IF;
  IF (SELECT count(*) FROM club_event_refunds WHERE payment_id = w_m[1] AND status <> 'void') <> 0
     OR (SELECT state FROM club_event_signups WHERE id = w_s[1]) <> 'coming' THEN
    RAISE EXCEPTION 'FAIL T13: a refund opened for the withdrawal, or its sign-up moved'; END IF;
  -- T14 · item 7: won after a take-off whose refund the loss voided: the take-off refund opens again, everything left ($57.50).
  PERFORM online_payment_dispute_apply(w_op[2], 'dp_check_o01b_2', 'won', 'fraudulent', 57.50, 0, now() + interval '7 days', true, 15, null, false, now());
  PERFORM club_event_dispute_won(w_op[2]);
  SELECT * INTO v_new FROM club_event_refunds WHERE payment_id = w_m[2] AND reason = 'take_off' AND status <> 'void';
  IF v_new.id IS NULL OR v_new.status <> 'pending' OR v_new.amount_cents <> 5750 THEN
    RAISE EXCEPTION 'FAIL T14: the take-off refund did not open again (% %)', v_new.status, v_new.amount_cents; END IF;
  -- T15 · item 2: won after the club took the sign-up off following the loss: no refund opens (the code raises a notice).
  PERFORM online_payment_dispute_apply(w_op[4], 'dp_check_o01b_4', 'won', 'fraudulent', 57.50, 0, now() + interval '7 days', true, 15, null, false, now());
  PERFORM club_event_dispute_won(w_op[4]);
  IF (SELECT count(*) FROM club_event_refunds WHERE payment_id = w_m[4] AND status <> 'void') <> 0 THEN
    RAISE EXCEPTION 'FAIL T15: a refund opened for a sign-up the club took off after the loss'; END IF;

  -- Cancel the event (sign-up 3's payment reads taken back: it ends with nothing to refund), then put it back on.
  v_res := club_event_paid_cancel(v_org, v_ev2, null, 'Check Owner');
  IF (SELECT state FROM club_event_signups WHERE id = w_s[3]) <> 'ended'
     OR EXISTS (SELECT 1 FROM club_event_refunds WHERE payment_id = w_m[3] AND status <> 'void') THEN
    RAISE EXCEPTION 'FAIL fixture: the cancel of a taken-back sign-up'; END IF;
  PERFORM club_event_put_back(v_org, v_ev2);
  -- T16 · items 2 and 8: lost, then cancelled, then won (the event put back since): a cancel refund opens for everything left.
  PERFORM online_payment_dispute_apply(w_op[3], 'dp_check_o01b_3', 'won', 'fraudulent', 57.50, 0, now() + interval '7 days', true, 15, null, false, now());
  IF NOT club_event_dispute_won(w_op[3]) THEN RAISE EXCEPTION 'FAIL T16: the won lines did not come back'; END IF;
  SELECT * INTO v_new FROM club_event_refunds WHERE payment_id = w_m[3] AND reason = 'cancel' AND status <> 'void';
  IF v_new.id IS NULL OR v_new.status <> 'pending' OR v_new.stripe_refund_id IS NOT NULL OR v_new.amount_cents <> 5750 THEN
    RAISE EXCEPTION 'FAIL T16: no cancel refund for the sign-up Cancel ended (% %)', v_new.status, v_new.amount_cents; END IF;
  -- T17 · the second won call opens nothing more.
  IF club_event_dispute_won(w_op[3]) OR (SELECT count(*) FROM club_event_refunds WHERE payment_id = w_m[3] AND status <> 'void') <> 1 THEN
    RAISE EXCEPTION 'FAIL T17: won ran twice'; END IF;
  -- T18 · /accounting B2 SHOULD 1: Stripe made sign-up 5's refund in the loss's moment (the server keeps its id on the void row).
  -- The win opens nothing: neither the reopen nor the ended fallback (sign-up 5 ended with that void) refunds the family twice.
  UPDATE club_event_refunds SET stripe_refund_id = 're_check_o01b_made' WHERE id = v_wait;
  PERFORM online_payment_dispute_apply(w_op[5], 'dp_check_o01b_5', 'won', 'fraudulent', 57.50, 0, now() + interval '7 days', true, 15, null, false, now());
  IF NOT club_event_dispute_won(w_op[5]) THEN RAISE EXCEPTION 'FAIL T18: the won lines did not come back'; END IF;
  IF (SELECT count(*) FROM club_event_refunds WHERE payment_id = w_m[5] AND reason <> 'late_payment' AND status <> 'void') <> 0 THEN
    RAISE EXCEPTION 'FAIL T18: a win reopened a refund Stripe had already made'; END IF;

  RAISE EXCEPTION 'ONLINE_PAYMENTS_STAGE1_DISPUTE_PASSED';
END $ops1b$;
