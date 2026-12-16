-- DEV only. Online payments, one standard, Stage 5 Session B.
--   B1 (C7 / L7): a refund the club made in its Stripe dashboard before an event payment landed cannot be booked then (the
--   payment is not paid yet; the code finds no payment by Stripe's id at all and raises the unmatched notice). Once it lands, the
--   landing's re-read (lib/online-payment-landing.ts landEvent → reconcileDashboardRefunds → club_event_refund_from_stripe) books
--   it once, and a replay of the landing or of the refund books nothing twice.
--   B2 (mig 655): a won dispute puts an event payment's status back as ITS refunds say (club_event_refunds), so a part-refunded
--   payment reads partly_refunded after lost → won, a wholly refunded one refunded, one with no refund paid.
-- Run: node scripts/db-query.mjs --dev -f scripts/online-payments-stage5-check.sql
-- The final exception rolls back every fixture row; the run passes only when it ends in ONLINE_PAYMENTS_STAGE5_PASSED.
DO $ops5$
DECLARE
  v_org uuid; v_ev uuid; v_today date := (now() at time zone 'America/Toronto')::date;
  v_s uuid[] := '{}'; v_m uuid[] := '{}'; v_op uuid[] := '{}';
  v_one uuid; v_mid uuid; v_pay uuid; v_res jsonb; v_ref uuid; v_whole uuid;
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
  VALUES (v_org, 'Stage 5 check banquet', 'banquet', v_today + 30, v_today + 30, false, '18:00', 'Check hall', 'everyone', true, 80,
          'adult_child', 4000, 1500, 'exempt', 7, 'E-transfer to the treasurer.')
  RETURNING id INTO v_ev;

  -- Three sign-ups, each opened on a card page ($55.00 + $2.50 fee the family paid = $57.50). 2 and 3 land now; 1 lands below.
  FOR i IN 1..3 LOOP
    v_one := club_event_signup_place(v_org, v_ev, 'STFIVE0' || i, jsonb_build_object('name', 'Check ' || i, 'email', 'stage5check' || i || '@example.invalid'),
      v_two, '[]'::jsonb, v_card);
    SELECT id INTO v_mid FROM club_event_payments WHERE signup_id = v_one;
    v_pay := club_event_online_open(gen_random_uuid(), v_org, v_mid, 'acct_check_s5', 'x', null, 1.78, 3.5, 1.5, false, 'cs_check_s5_' || i || '_' || gen_random_uuid());
    IF i > 1 THEN
      PERFORM club_event_online_land(v_pay, now(), 'pi_check_s5_' || i || '_' || gen_random_uuid(), 'ch_check_s5_' || gen_random_uuid(), 'visa', '4242');
    END IF;
    v_s := v_s || v_one; v_m := v_m || v_mid; v_op := v_op || v_pay;
  END LOOP;

  -- ─── B1 ───────────────────────────────────────────────────────────────────────────────────────────────────────────────
  -- T1 · before the payment lands, a refund made in Stripe books nothing (not paid yet).
  v_res := club_event_refund_from_stripe(v_op[1], 're_check_s5_early', 1500, 'succeeded');
  IF v_res->>'why' IS DISTINCT FROM 'not_paid' OR EXISTS (SELECT 1 FROM club_event_refunds WHERE stripe_refund_id = 're_check_s5_early') THEN
    RAISE EXCEPTION 'FAIL T1: a refund was booked on a payment not landed (%)', v_res; END IF;
  -- T2 · the payment lands in time, and the landing writes Stripe's payment id on our record (the re-read looks the refunds up by it).
  v_res := club_event_online_land(v_op[1], now(), 'pi_check_s5_1_landed', 'ch_check_s5_1', 'visa', '4242');
  IF coalesce((v_res->>'already')::boolean, true) OR coalesce((v_res->>'late')::boolean, false)
     OR (SELECT stripe_payment_intent_id FROM online_payments WHERE id = v_op[1]) IS DISTINCT FROM 'pi_check_s5_1_landed' THEN
    RAISE EXCEPTION 'FAIL T2: the in-time landing (% / %)', v_res, (SELECT stripe_payment_intent_id FROM online_payments WHERE id = v_op[1]); END IF;
  -- T3 · the landing's re-read books the early refund once ($15.00 of $57.50), and Stripe's answer settles it: partly refunded.
  v_res := club_event_refund_from_stripe(v_op[1], 're_check_s5_early', 1500, 'succeeded');
  v_ref := (v_res->>'refundId')::uuid;
  IF v_ref IS NULL OR (v_res->>'known')::boolean THEN RAISE EXCEPTION 'FAIL T3: the early refund was not booked after the landing (%)', v_res; END IF;
  PERFORM club_event_refund_answer(v_ref, 're_check_s5_early', 'succeeded', null, v_today);
  IF (SELECT status FROM club_event_refunds WHERE id = v_ref) <> 'succeeded' OR (SELECT reason FROM club_event_refunds WHERE id = v_ref) <> 'stripe_dashboard'
     OR (SELECT status FROM online_payments WHERE id = v_op[1]) <> 'partly_refunded' THEN
    RAISE EXCEPTION 'FAIL T3: after Stripe''s answer (% / %)', (SELECT status FROM club_event_refunds WHERE id = v_ref), (SELECT status FROM online_payments WHERE id = v_op[1]); END IF;
  -- T4 · a replay books nothing twice: the landing answers already, and the same refund read again is known.
  v_res := club_event_online_land(v_op[1], now(), 'pi_check_s5_1_landed', 'ch_check_s5_1', 'visa', '4242');
  IF NOT coalesce((v_res->>'already')::boolean, false) THEN RAISE EXCEPTION 'FAIL T4: a replayed landing landed again (%)', v_res; END IF;
  v_res := club_event_refund_from_stripe(v_op[1], 're_check_s5_early', 1500, 'succeeded');
  IF NOT coalesce((v_res->>'known')::boolean, false) OR (v_res->>'refundId')::uuid IS DISTINCT FROM v_ref
     OR (SELECT count(*) FROM club_event_refunds WHERE stripe_refund_id = 're_check_s5_early') <> 1 THEN
    RAISE EXCEPTION 'FAIL T4: a replayed refund booked twice (%)', v_res; END IF;

  -- ─── B2 (mig 655) ─────────────────────────────────────────────────────────────────────────────────────────────────────
  -- Sign-up 2 is refunded whole in Stripe; sign-up 3 has no refund.
  v_res := club_event_refund_from_stripe(v_op[2], 're_check_s5_whole', 5750, 'succeeded');
  v_whole := (v_res->>'refundId')::uuid;
  IF v_whole IS NULL OR NOT coalesce((v_res->>'whole')::boolean, false) THEN RAISE EXCEPTION 'FAIL B2 fixture: the whole refund (%)', v_res; END IF;
  PERFORM club_event_refund_answer(v_whole, 're_check_s5_whole', 'succeeded', null, v_today);
  IF (SELECT status FROM online_payments WHERE id = v_op[2]) <> 'refunded' THEN RAISE EXCEPTION 'FAIL B2 fixture: the whole refund''s status'; END IF;

  -- Each payment's dispute opens, is lost (reversed), then won.
  FOR i IN 1..3 LOOP
    PERFORM online_payment_dispute_apply(v_op[i], 'dp_check_s5_' || i, 'needs_response', 'fraudulent', 57.50, 57.50,
      now() + interval '7 days', false, 15, null, false, now());
    PERFORM online_payment_dispute_apply(v_op[i], 'dp_check_s5_' || i, 'lost', 'fraudulent', 57.50, 57.50,
      now() + interval '7 days', false, 15, null, false, now());
    IF (SELECT status FROM online_payments WHERE id = v_op[i]) <> 'reversed' THEN
      RAISE EXCEPTION 'FAIL B2 fixture: payment % not reversed by the lost dispute', i; END IF;
    v_res := online_payment_dispute_apply(v_op[i], 'dp_check_s5_' || i, 'won', 'fraudulent', 57.50, 0,
      now() + interval '7 days', true, 15, null, false, now());
    IF NOT coalesce((v_res->>'wonBack')::boolean, false) THEN RAISE EXCEPTION 'FAIL B2 fixture: payment % not won back (%)', i, v_res; END IF;
    PERFORM club_event_dispute_won(v_op[i]);
  END LOOP;
  -- T5 · the part-refunded payment stays partly refunded after the win (it read 'paid' before mig 655).
  IF (SELECT status FROM online_payments WHERE id = v_op[1]) <> 'partly_refunded' THEN
    RAISE EXCEPTION 'FAIL T5: a part-refunded event payment reads % after a won dispute', (SELECT status FROM online_payments WHERE id = v_op[1]); END IF;
  -- T6 · the wholly refunded payment reads refunded after the win.
  IF (SELECT status FROM online_payments WHERE id = v_op[2]) <> 'refunded' THEN
    RAISE EXCEPTION 'FAIL T6: a wholly refunded event payment reads % after a won dispute', (SELECT status FROM online_payments WHERE id = v_op[2]); END IF;
  -- T7 · a payment with no refund reads paid, as it always did.
  IF (SELECT status FROM online_payments WHERE id = v_op[3]) <> 'paid' THEN
    RAISE EXCEPTION 'FAIL T7: an unrefunded event payment reads % after a won dispute', (SELECT status FROM online_payments WHERE id = v_op[3]); END IF;
  -- T8 · the won delivery again changes nothing (won is final; the status stays).
  PERFORM online_payment_dispute_apply(v_op[1], 'dp_check_s5_1', 'won', 'fraudulent', 57.50, 0, now() + interval '7 days', true, 15, null, false, now());
  IF (SELECT status FROM online_payments WHERE id = v_op[1]) <> 'partly_refunded' THEN RAISE EXCEPTION 'FAIL T8: a replayed win moved the status'; END IF;

  RAISE EXCEPTION 'ONLINE_PAYMENTS_STAGE5_PASSED';
END $ops5$;
