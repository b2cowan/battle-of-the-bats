-- DEV only. Online payments, one standard, Stage 1 Session B (mig 634, O0-1): a club event cancelled while a payment is
-- disputed. A LOST dispute voids that payment's refunds that never went out (pending with no Stripe id, Refund by hand), never
-- a succeeded one and never one Stripe already holds; the cancelled sign-up reads ended. A dispute WON after it was lost opens
-- the cancel refund again.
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

  -- T6 · won after lost, on the cancelled event: the cancel refund opens again, for everything left ($57.50), not yet asked.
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

  RAISE EXCEPTION 'ONLINE_PAYMENTS_STAGE1_DISPUTE_PASSED';
END $ops1b$;
