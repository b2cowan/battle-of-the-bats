-- our-fee-record-fixture.sql — Club Stage 12 ruling 12 / ruling 13 (mig 604): our own record of every application fee.
-- (Plan docs/projects/archive/OUR_FEE_RECORD_PLAN.md; /accounting docs/agents/accounting/OUR_FEE_RECORD_PLAN_REVIEW.md.)
--
-- DEV ONLY. Run:  node scripts/db-query.mjs --dev -f tests/sql/our-fee-record-fixture.sql
-- ONE DO block that ENDS BY RAISING: 'OUR FEE RECORD FIXTURE OK: n/n' on success, 'OUR FEE RECORD FIXTURE FAIL …' at the first
-- broken rule. Either way the raise rolls back every row it wrote.
--
--   1. a paid tournament-team payment writes one record in the same transaction: fee, tax inside (13/113 half-up), net, the Toronto day;
--   2. a replayed landing writes no second record;
--   3. a payment whose landing fell back to online_payment_land_failed still has its record;
--   4. a payment with no fee writes none;
--   5. a bank debit that clears records its start day beside the paid day; one that is RETURNED never gets a record;
--   6. the late club-event branch (money taken, never landed) has a record, and the refund that returns our fee writes ONE credit
--      record with its own day and the whole tax, once;
--   7. no billing address: the payment still lands, the record is needs_review with tax 0; it resolves once and never overwrites;
--   8. a US club's fee is zero-rated; a Québec club's is needs_review (never a guessed 5%);
--   9. the rate table and the half-up tax; the first record can't be edited; a live record can't be deleted;
--  10. the safety count lists a live paid fee with no record and nothing else.
do $fixture$
declare
  v_org uuid; v_ev uuid; v_s uuid; v_m public.club_event_payments%rowtype; v_res jsonb; v_pay uuid; v_r uuid;
  v_tour uuid; v_div uuid; v_t1 uuid; v_t2 uuid; v_t3 uuid; v_t4 uuid; v_t5 uuid; v_op uuid; v_op2 uuid; v_op3 uuid; v_op4 uuid; v_op5 uuid;
  v_rec public.online_payment_fee_records%rowtype; v_cr public.online_payment_fee_credit_records%rowtype;
  v_ok int := 0; v_total int := 0; v_n int; v_bl public.billing_locations%rowtype; v_had_bl boolean;
  v_today date := (now() at time zone 'America/Toronto')::date;
  v_one jsonb := '[{"firstName":"Fay","lastName":"O","child":false}]';
  v_contact jsonb := '{"name":"Pat Fixture","email":"pat.fixture@example.com"}';
  v_card jsonb := '{"taxRateBp": 1300, "taxName": "HST", "rail": "card", "feePayer": "family", "feeCents": 290, "expectCharge": 4290}';
begin
  select e.org_id into v_org from club_events e group by e.org_id order by count(*) desc limit 1;
  if v_org is null then raise exception 'OUR FEE RECORD FIXTURE FAIL: no club with events on dev'; end if;
  -- The club's billing address: Ontario for the run (restored by the rollback).
  select * into v_bl from billing_locations where org_id = v_org;
  v_had_bl := found;
  if v_had_bl then
    update billing_locations set country = 'CA', region_code = 'ON', postal_code = 'L9T 1A1', us_declaration_at = null, us_declaration_version = null
      where org_id = v_org;
  else
    insert into billing_locations(org_id, country, region_code, line1, city, postal_code) values (v_org, 'CA', 'ON', '1 Fixture St', 'Milton', 'L9T 1A1');
  end if;
  insert into club_refund_policies (org_id, policy) values (v_org, 'Full refund up to 14 days before.')
    on conflict (org_id) do update set policy = excluded.policy;
  insert into club_sponsorship_settings (org_id, gst_hst_registered, gst_hst_number, gst_hst_registered_from)
    values (v_org, true, '812345678RT0001', v_today - 1)
    on conflict (org_id) do update set gst_hst_registered = true, gst_hst_number = '812345678RT0001', gst_hst_registered_from = v_today - 1;
  insert into club_events (org_id, name, kind, starts_on, ends_on, all_day, start_time, location, shown_to, signups_on, signup_spots,
                           price_kind, price_adult_cents, price_child_cents, tax_class, hold_days)
  values (v_org, 'Fee record fixture banquet', 'banquet', v_today + 30, v_today + 30, false, '18:00', 'Fixture hall', 'everyone', true, 20,
          'adult_child', 4000, 1500, 'taxable', 7) returning id into v_ev;
  insert into tournaments(org_id, year, name, slug, deposit_amount, total_fee_amount, settings)
    values (v_org, 2026, 'fee record invitational', 'fee-record-' || substr(md5(random()::text), 1, 8), 100, 400, '{"fee_scope":"tournament"}'::jsonb) returning id into v_tour;
  insert into divisions(tournament_id, name) values (v_tour, '12U') returning id into v_div;
  insert into teams(tournament_id, division_id, name, email, status, payment_status) values (v_tour, v_div, 'Fee Rockets', 'a@example.invalid', 'accepted', 'pending') returning id into v_t1;
  insert into teams(tournament_id, division_id, name, email, status, payment_status) values (v_tour, v_div, 'Fee Owls', 'b@example.invalid', 'accepted', 'pending') returning id into v_t2;
  insert into teams(tournament_id, division_id, name, email, status, payment_status) values (v_tour, v_div, 'Fee Mets', 'c@example.invalid', 'accepted', 'pending') returning id into v_t3;
  insert into teams(tournament_id, division_id, name, email, status, payment_status) values (v_tour, v_div, 'Fee Jays', 'd@example.invalid', 'accepted', 'pending') returning id into v_t4;
  insert into teams(tournament_id, division_id, name, email, status, payment_status) values (v_tour, v_div, 'Fee Hawks', 'e@example.invalid', 'accepted', 'pending') returning id into v_t5;

  -- 1 · a paid tournament payment: $15.50 fee = 1550 cents; tax 1550 x 13 / 113 = 178.3 -> 178; net 1372
  v_total := v_total + 1;
  insert into online_payments(org_id, stripe_account_id, flow, tournament_id, team_id, scope, description, base_amount, fee_amount,
    application_fee_amount, total_amount, fee_payer, fee_pct, fee_flat, stripe_checkout_session_id)
  values (v_org, 'acct_feefix', 'tournament_team', v_tour, v_t1, 'balance', 'Fee Rockets · balance', 400, 15.50, 15.50, 415.50, 'family', 0.035, 1.50,
    'cs_feefix_' || gen_random_uuid()) returning id into v_op;
  perform online_payment_land(v_op, now(), 'pi_feefix_1', 'ch_feefix_1', 'visa', '4242');
  select * into v_rec from online_payment_fee_records where online_payment_id = v_op;
  if v_rec.id is null or v_rec.source <> 'tournament_team' or v_rec.fee_cents <> 1550 or v_rec.tax_cents <> 178 or v_rec.net_cents <> 1372
     or v_rec.rate_bps <> 1300 or v_rec.tax_kind <> 'HST' or v_rec.tax_position <> 'taxable_ca' or v_rec.needs_review
     or v_rec.charge_day <> v_today or v_rec.region_code <> 'ON' or v_rec.livemode or v_rec.stripe_charge_id <> 'ch_feefix_1'
     or v_rec.how_recorded <> 'at_landing' or v_rec.currency <> 'cad' or v_rec.postal_code <> 'L9T 1A1'
     or v_rec.org_name is null or v_rec.stripe_account_id <> 'acct_feefix' then
    raise exception 'OUR FEE RECORD FIXTURE FAIL 1: %', to_jsonb(v_rec);
  end if;
  v_ok := v_ok + 1;

  -- 2 · a replayed landing writes no second record
  v_total := v_total + 1;
  perform online_payment_land(v_op, now(), 'pi_feefix_1', 'ch_feefix_1', 'visa', '4242');
  select count(*) into v_n from online_payment_fee_records where online_payment_id = v_op;
  if v_n <> 1 then raise exception 'OUR FEE RECORD FIXTURE FAIL 2: % records', v_n; end if;
  v_ok := v_ok + 1;

  -- 3 · online_payment_land_failed: money taken, landing fell back: still a record
  v_total := v_total + 1;
  insert into online_payments(org_id, stripe_account_id, flow, tournament_id, team_id, scope, description, base_amount, fee_amount,
    application_fee_amount, total_amount, fee_payer, fee_pct, fee_flat, stripe_checkout_session_id)
  values (v_org, 'acct_feefix', 'tournament_team', v_tour, v_t2, 'balance', 'Fee Owls · balance', 400, 15.50, 15.50, 415.50, 'family', 0.035, 1.50,
    'cs_feefix_' || gen_random_uuid()) returning id into v_op2;
  perform online_payment_land_failed(v_op2, now(), 'pi_feefix_2', 'ch_feefix_2', 'visa', '4242', 'fixture: the landing threw');
  select * into v_rec from online_payment_fee_records where online_payment_id = v_op2;
  if v_rec.id is null or v_rec.fee_cents <> 1550 or v_rec.tax_cents <> 178 or v_rec.stripe_charge_id <> 'ch_feefix_2' then
    raise exception 'OUR FEE RECORD FIXTURE FAIL 3: %', to_jsonb(v_rec);
  end if;
  v_ok := v_ok + 1;

  -- 4 · no fee, no record
  v_total := v_total + 1;
  insert into online_payments(org_id, stripe_account_id, flow, tournament_id, team_id, scope, description, base_amount, fee_amount,
    application_fee_amount, total_amount, fee_payer, fee_pct, fee_flat, stripe_checkout_session_id)
  values (v_org, 'acct_feefix', 'tournament_team', v_tour, v_t3, 'balance', 'Fee Mets · balance', 400, 0, 0, 400, 'club', 0, 0,
    'cs_feefix_' || gen_random_uuid()) returning id into v_op3;
  perform online_payment_land(v_op3, now(), 'pi_feefix_3', 'ch_feefix_3', 'visa', '4242');
  if exists (select 1 from online_payment_fee_records where online_payment_id = v_op3) then raise exception 'OUR FEE RECORD FIXTURE FAIL 4: a $0 fee got a record'; end if;
  v_ok := v_ok + 1;

  -- 5 · a bank debit: start day kept beside the paid day; a RETURNED debit never gets a record
  v_total := v_total + 1;
  insert into online_payments(org_id, stripe_account_id, flow, tournament_id, team_id, scope, description, base_amount, fee_amount,
    application_fee_amount, total_amount, fee_payer, fee_pct, fee_flat, rail, stripe_checkout_session_id)
  values (v_org, 'acct_feefix', 'tournament_team', v_tour, v_t4, 'balance', 'Fee Jays · balance', 400, 11, 11, 411, 'family', 0.025, 1, 'bank_debit',
    'cs_feefix_' || gen_random_uuid()) returning id into v_op4;
  perform online_payment_clearing(v_op4, 'pi_feefix_4', '6789');
  if exists (select 1 from online_payment_fee_records where online_payment_id = v_op4) then raise exception 'OUR FEE RECORD FIXTURE FAIL 5a: a clearing debit got a record'; end if;
  perform online_payment_land(v_op4, now(), 'pi_feefix_4', 'ch_feefix_4', null, null);
  select * into v_rec from online_payment_fee_records where online_payment_id = v_op4;
  if v_rec.id is null or v_rec.debit_started_at is null or v_rec.debit_started_at > v_rec.paid_at or v_rec.fee_cents <> 1100 or v_rec.tax_cents <> 127 then
    raise exception 'OUR FEE RECORD FIXTURE FAIL 5b: %', to_jsonb(v_rec);
  end if;
  insert into online_payments(org_id, stripe_account_id, flow, tournament_id, team_id, scope, description, base_amount, fee_amount,
    application_fee_amount, total_amount, fee_payer, fee_pct, fee_flat, rail, stripe_checkout_session_id)
  values (v_org, 'acct_feefix', 'tournament_team', v_tour, v_t5, 'balance', 'Fee Hawks · balance', 400, 11, 11, 411, 'family', 0.025, 1, 'bank_debit',
    'cs_feefix_' || gen_random_uuid()) returning id into v_op5;
  perform online_payment_clearing(v_op5, 'pi_feefix_5', '6789');
  perform online_payment_returned(v_op5, 'insufficient_funds', 'fixture');
  if (select status from online_payments where id = v_op5) <> 'returned' or exists (select 1 from online_payment_fee_records where online_payment_id = v_op5) then
    raise exception 'OUR FEE RECORD FIXTURE FAIL 5c: a returned debit got a record';
  end if;
  v_ok := v_ok + 1;

  -- 6 · the late club-event branch: a record although it never landed; the fee's return writes ONE credit record
  v_total := v_total + 1;
  v_s := club_event_signup_place(v_org, v_ev, 'FEEREC01', v_contact, v_one, '[]'::jsonb, v_card);
  select * into v_m from club_event_payments where signup_id = v_s;
  v_pay := club_event_online_open(gen_random_uuid(), v_org, v_m.id, 'acct_feefix', 'Fee record banquet: 1 adult', null, 1.78, 3.5, 1.5, false, 'cs_feefix_event_1');
  update club_event_payments set held_until = now() - interval '1 minute' where id = v_m.id;
  v_res := club_event_online_land(v_pay, now(), 'pi_feefix_6', 'ch_feefix_6', 'visa', '4242');
  if not (v_res->>'late')::boolean then raise exception 'OUR FEE RECORD FIXTURE FAIL 6a: not late: %', v_res; end if;
  select * into v_rec from online_payment_fee_records where online_payment_id = v_pay;
  if v_rec.id is null or v_rec.source <> 'event' or v_rec.fee_cents <> 178 or v_rec.tax_cents <> 20 or v_rec.net_cents <> 158 then
    raise exception 'OUR FEE RECORD FIXTURE FAIL 6b: %', to_jsonb(v_rec);
  end if;
  v_r := (v_res->>'refundId')::uuid;
  perform club_event_late_refund_settle(v_r, 're_feefix_6', 'succeeded', null, 154);
  -- what the app does once Stripe's refund returned our fee:
  update club_event_refunds set stripe_fee_refund_id = 'fr_feefix_6', fee_returned_cents = 178 where id = v_r;
  select * into v_cr from online_payment_fee_credit_records where online_payment_id = v_pay;
  if v_cr.id is null or v_cr.fee_cents <> 178 or v_cr.tax_cents <> 20 or v_cr.net_cents <> 158 or v_cr.credited_day <> v_today
     or v_cr.fee_record_id <> v_rec.id or v_cr.stripe_fee_refund_id <> 'fr_feefix_6' or v_cr.told_at is not null or v_cr.kind <> 'late_payment_refund'
     or v_cr.source_refund_id <> v_r or v_cr.rate_bps <> 1300 or v_cr.stripe_charge_id <> 'ch_feefix_6' or v_cr.recipient_name is null then
    raise exception 'OUR FEE RECORD FIXTURE FAIL 6c: %', to_jsonb(v_cr);
  end if;
  select count(*) into v_n from online_payment_fee_credit_records where online_payment_id = v_pay;
  update club_event_refunds set fee_return_error = 'again' where id = v_r;
  if v_n <> 1 or (select count(*) from online_payment_fee_credit_records where online_payment_id = v_pay) <> 1 then
    raise exception 'OUR FEE RECORD FIXTURE FAIL 6d: % credit records', v_n;
  end if;
  begin
    update online_payment_fee_credit_records set tax_cents = 0 where id = v_cr.id;
    raise exception 'OUR FEE RECORD FIXTURE FAIL 6e: a credit record was edited';
  exception when others then
    if sqlerrm like 'OUR FEE RECORD FIXTURE FAIL%' then raise; end if;
  end;
  update online_payment_fee_credit_records set told_at = now() where id = v_cr.id;  -- the day the club was told: once
  begin
    update online_payment_fee_credit_records set told_at = now() + interval '1 day' where id = v_cr.id;
    raise exception 'OUR FEE RECORD FIXTURE FAIL 6f: told_at moved twice';
  exception when others then
    if sqlerrm like 'OUR FEE RECORD FIXTURE FAIL%' then raise; end if;
  end;
  v_ok := v_ok + 1;

  -- 7 · no billing address: the payment lands, the record is needs_review with tax 0; one resolution, first record untouched
  v_total := v_total + 1;
  delete from billing_locations where org_id = v_org;
  v_s := club_event_signup_place(v_org, v_ev, 'FEEREC02', v_contact, v_one, '[]'::jsonb, v_card);
  select * into v_m from club_event_payments where signup_id = v_s;
  v_pay := club_event_online_open(gen_random_uuid(), v_org, v_m.id, 'acct_feefix', 'Fee record banquet: 1 adult', null, 1.78, 3.5, 1.5, false, 'cs_feefix_event_2');
  v_res := club_event_online_land(v_pay, now(), 'pi_feefix_7', 'ch_feefix_7', 'visa', '4242');
  if (v_res->>'late')::boolean then raise exception 'OUR FEE RECORD FIXTURE FAIL 7a: late: %', v_res; end if;
  select * into v_rec from online_payment_fee_records where online_payment_id = v_pay;
  if v_rec.id is null or not v_rec.needs_review or v_rec.review_reason <> 'no_billing_location' or v_rec.tax_cents <> 0 or v_rec.tax_kind <> 'none'
     or v_rec.net_cents <> 178 or v_rec.tax_position <> 'needs_review' or (select landed_at from online_payments where id = v_pay) is null then
    raise exception 'OUR FEE RECORD FIXTURE FAIL 7b: %', to_jsonb(v_rec);
  end if;
  v_res := online_payment_fee_record_resolve(v_rec.id, 'CA', 'ON', 'address on file at the walk');
  select * into v_rec from online_payment_fee_records where id = v_rec.id;
  if not (v_res->>'ok')::boolean or v_rec.resolved_tax_cents <> 20 or v_rec.resolved_net_cents <> 158 or v_rec.resolved_rate_bps <> 1300
     or v_rec.tax_cents <> 0 or v_rec.review_reason <> 'no_billing_location' or v_rec.resolved_at is null then
    raise exception 'OUR FEE RECORD FIXTURE FAIL 7c: % %', v_res, to_jsonb(v_rec);
  end if;
  if (online_payment_fee_record_resolve(v_rec.id, 'CA', 'AB', 'twice')->>'ok')::boolean then raise exception 'OUR FEE RECORD FIXTURE FAIL 7d: resolved twice'; end if;
  begin
    update online_payment_fee_records set tax_cents = 20, net_cents = 158 where id = v_rec.id;
    raise exception 'OUR FEE RECORD FIXTURE FAIL 7e: the first record was overwritten';
  exception when others then
    if sqlerrm like 'OUR FEE RECORD FIXTURE FAIL%' then raise; end if;
  end;
  begin
    update online_payment_fee_records set resolved_at = null, resolved_country = null, resolved_region = null, resolved_tax_kind = null,
      resolved_rate_bps = null, resolved_tax_cents = null, resolved_net_cents = null, resolved_note = null where id = v_rec.id;
    raise exception 'OUR FEE RECORD FIXTURE FAIL 7f: a resolution was erased';
  exception when others then
    if sqlerrm like 'OUR FEE RECORD FIXTURE FAIL%' then raise; end if;
  end;
  begin
    update online_payment_fee_records set resolved_region = 'AB' where id = v_rec.id;
    raise exception 'OUR FEE RECORD FIXTURE FAIL 7g: a resolution was changed';
  exception when others then
    if sqlerrm like 'OUR FEE RECORD FIXTURE FAIL%' then raise; end if;
  end;
  v_ok := v_ok + 1;

  -- 8 · a US club: zero-rated; a Québec club: needs_review, never a guessed 5%
  v_total := v_total + 1;
  insert into billing_locations(org_id, country, region_code, line1, city, postal_code, us_declaration_at, us_declaration_version)
    values (v_org, 'US', 'NY', '1 Fixture Ave', 'Buffalo', '14201', now(), 'us-2026-11-v2');
  v_s := club_event_signup_place(v_org, v_ev, 'FEEREC03', v_contact, v_one, '[]'::jsonb, v_card);
  select * into v_m from club_event_payments where signup_id = v_s;
  v_pay := club_event_online_open(gen_random_uuid(), v_org, v_m.id, 'acct_feefix', 'Fee record banquet: 1 adult', null, 1.78, 3.5, 1.5, false, 'cs_feefix_event_3');
  perform club_event_online_land(v_pay, now(), 'pi_feefix_8', 'ch_feefix_8', 'visa', '4242');
  select * into v_rec from online_payment_fee_records where online_payment_id = v_pay;
  if v_rec.tax_position <> 'zero_rated_us' or v_rec.tax_cents <> 0 or v_rec.net_cents <> 178 or v_rec.needs_review or v_rec.country <> 'US' then
    raise exception 'OUR FEE RECORD FIXTURE FAIL 8a: %', to_jsonb(v_rec);
  end if;
  delete from billing_locations where org_id = v_org;
  insert into billing_locations(org_id, country, region_code, line1, city, postal_code) values (v_org, 'CA', 'QC', '1 Rue Fixture', 'Montréal', 'H2X 1Y4');
  v_s := club_event_signup_place(v_org, v_ev, 'FEEREC04', v_contact, v_one, '[]'::jsonb, v_card);
  select * into v_m from club_event_payments where signup_id = v_s;
  v_pay := club_event_online_open(gen_random_uuid(), v_org, v_m.id, 'acct_feefix', 'Fee record banquet: 1 adult', null, 1.78, 3.5, 1.5, false, 'cs_feefix_event_4');
  perform club_event_online_land(v_pay, now(), 'pi_feefix_9', 'ch_feefix_9', 'visa', '4242');
  select * into v_rec from online_payment_fee_records where online_payment_id = v_pay;
  if not v_rec.needs_review or v_rec.review_reason <> 'quebec' or v_rec.tax_cents <> 0 then
    raise exception 'OUR FEE RECORD FIXTURE FAIL 8b: %', to_jsonb(v_rec);
  end if;
  v_ok := v_ok + 1;

  -- 9 · the rate table and the half-up tax
  v_total := v_total + 1;
  if (select rate from online_payment_fee_rate('ON', date '2026-06-01')) <> 13 or (select kind from online_payment_fee_rate('ON', date '2026-06-01')) <> 'HST'
     or (select rate from online_payment_fee_rate('NS', date '2025-03-31')) <> 15 or (select rate from online_payment_fee_rate('NS', date '2025-04-01')) <> 14
     or (select rate from online_payment_fee_rate('pe', date '2026-06-01')) <> 15
     or (select rate from online_payment_fee_rate('AB', date '2026-06-01')) <> 5 or (select kind from online_payment_fee_rate('BC', date '2026-06-01')) <> 'GST'
     or exists (select 1 from online_payment_fee_rate('QC', date '2026-06-01')) or exists (select 1 from online_payment_fee_rate('ZZ', date '2026-06-01'))
     or online_payment_fee_tax(1, 13) <> 0 or online_payment_fee_tax(99, 13) <> 11 or online_payment_fee_tax(150, 13) <> 17
     or online_payment_fee_tax(113, 13) <> 13 or online_payment_fee_tax(114, 14) <> 14 or online_payment_fee_tax(105, 5) <> 5
     or online_payment_fee_tax(1000, 0) <> 0 or online_payment_fee_tax(0, 13) <> 0 then
    raise exception 'OUR FEE RECORD FIXTURE FAIL 9a: the rate table or the tax arithmetic';
  end if;
  -- live rows are kept: a live record can't be deleted
  insert into online_payment_fee_records(online_payment_id, org_id, source, livemode, paid_at, charge_day, currency, fee_cents, tax_position,
    tax_kind, rate_bps, tax_cents, net_cents, needs_review) values (gen_random_uuid(), v_org, 'event', true, now(), v_today, 'cad', 100, 'taxable_ca', 'HST', 1300, 12, 88, false);
  begin
    delete from online_payment_fee_records where livemode and org_id = v_org;
    raise exception 'OUR FEE RECORD FIXTURE FAIL 9b: a live record was deleted';
  exception when others then
    if sqlerrm like 'OUR FEE RECORD FIXTURE FAIL%' then raise; end if;
  end;
  v_ok := v_ok + 1;

  -- 10 · the safety count: a live paid payment with a fee and no record (the trigger off for one statement) is listed; nothing else is
  v_total := v_total + 1;
  select count(*) into v_n from online_payment_fee_records_missing() where org_id = v_org;
  if v_n <> 0 then raise exception 'OUR FEE RECORD FIXTURE FAIL 10a: % missing before the gap', v_n; end if;
  alter table online_payments disable trigger online_payments_fee_record;
  insert into online_payments(org_id, stripe_account_id, flow, tournament_id, team_id, scope, description, base_amount, fee_amount,
    application_fee_amount, total_amount, fee_payer, fee_pct, fee_flat, stripe_checkout_session_id, livemode)
  values (v_org, 'acct_feefix', 'tournament_team', v_tour, v_t1, 'balance', 'gap', 100, 5, 5, 105, 'family', 0.035, 1.5,
    'cs_feefix_' || gen_random_uuid(), true) returning id into v_op;
  perform online_payment_land_failed(v_op, now(), 'pi_feefix_gap', 'ch_feefix_gap', 'visa', '4242', 'fixture: the gap');
  alter table online_payments enable trigger online_payments_fee_record;
  select count(*) into v_n from online_payment_fee_records_missing() where org_id = v_org and online_payment_id = v_op;
  if v_n <> 1 then raise exception 'OUR FEE RECORD FIXTURE FAIL 10b: the gap was not listed (%)', v_n; end if;
  v_ok := v_ok + 1;

  raise exception 'OUR FEE RECORD FIXTURE OK: %/%', v_ok, v_total;
end
$fixture$;
