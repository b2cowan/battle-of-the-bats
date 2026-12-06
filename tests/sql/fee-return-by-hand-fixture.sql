-- fee-return-by-hand-fixture.sql — Board Ready Stage 5 Part 4 Session 6: "Record a fee returned by hand" (owner 2026-12-06).
-- (Door: lib/our-fee-return-by-hand-server.ts. It makes the SAME update the automatic path makes, `where fee_returned_cents is null`;
--  the database's own trigger (mig 604, body replaced by mig 608) writes the credit, dated the day Stripe returned our fee.
--  Needs mig 608 on the database it runs against.)
--
-- DEV ONLY. Run:  node scripts/db-query.mjs --dev -f tests/sql/fee-return-by-hand-fixture.sql
-- ONE DO block that ENDS BY RAISING: 'FEE RETURN BY HAND FIXTURE OK: n/n' on success, '... FAIL …' at the first broken rule.
-- Either way the raise rolls back every row it wrote.
--
--   1. a succeeded late refund with an empty fee_returned_cents has NO credit record; it is exactly what the owner's list shows;
--   2. the by-hand update writes exactly ONE credit record, with Stripe's fee-refund id, the fee, the tax inside and the DAY STRIPE RETURNED
--      THE FEE (fee_returned_at, mig 608), not the refund's day;
--   3. a second press changes no row and leaves one credit record;
--   4. a refund the door did nothing for (Stripe showed none returned) stays empty with no credit record, and stays listed;
--   5. a figure of 0 (the door's answer for a payment that took no fee of ours) writes no credit record and leaves the list;
--   6. with no fee_returned_at (a credit written before mig 608, or Stripe gave no time) the credit keeps the refund's day, as before.
do $fixture$
declare
  v_org uuid; v_ev uuid; v_s uuid; v_m public.club_event_payments%rowtype; v_res jsonb; v_pay uuid; v_r1 uuid; v_r2 uuid; v_r3 uuid; v_r4 uuid; v_back timestamptz := now() - interval '40 days';
  v_rec public.online_payment_fee_records%rowtype; v_cr public.online_payment_fee_credit_records%rowtype;
  v_ok int := 0; v_total int := 0; v_n int; v_bl public.billing_locations%rowtype; v_had_bl boolean;
  v_today date := (now() at time zone 'America/Toronto')::date;
  v_one jsonb := '[{"firstName":"Fay","lastName":"O","child":false}]';
  v_contact jsonb := '{"name":"Pat Fixture","email":"pat.fixture@example.com"}';
  v_card jsonb := '{"taxRateBp": 1300, "taxName": "HST", "rail": "card", "feePayer": "family", "feeCents": 290, "expectCharge": 4290}';
begin
  select e.org_id into v_org from club_events e group by e.org_id order by count(*) desc limit 1;
  if v_org is null then raise exception 'FEE RETURN BY HAND FIXTURE FAIL: no club with events on dev'; end if;
  select * into v_bl from billing_locations where org_id = v_org;
  v_had_bl := found;
  if v_had_bl then
    update billing_locations set country = 'CA', region_code = 'ON', postal_code = 'L9T 1A1', us_declaration_at = null, us_declaration_version = null where org_id = v_org;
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
  values (v_org, 'Fee by hand fixture banquet', 'banquet', v_today + 30, v_today + 30, false, '18:00', 'Fixture hall', 'everyone', true, 20,
          'adult_child', 4000, 1500, 'taxable', 7) returning id into v_ev;

  -- four late payments, each refunded in full by us (status succeeded) with our fee's return NOT recorded
  for i in 1..4 loop
    v_s := club_event_signup_place(v_org, v_ev, 'FEEHAND0' || i, v_contact, v_one, '[]'::jsonb, v_card);
    select * into v_m from club_event_payments where signup_id = v_s;
    v_pay := club_event_online_open(gen_random_uuid(), v_org, v_m.id, 'acct_feehand', 'Fee by hand banquet: 1 adult', null, 1.78, 3.5, 1.5, false, 'cs_feehand_' || i);
    update club_event_payments set held_until = now() - interval '1 minute' where id = v_m.id;
    v_res := club_event_online_land(v_pay, now(), 'pi_feehand_' || i, 'ch_feehand_' || i, 'visa', '4242');
    if not (v_res->>'late')::boolean then raise exception 'FEE RETURN BY HAND FIXTURE FAIL setup %: not late: %', i, v_res; end if;
    perform club_event_late_refund_settle((v_res->>'refundId')::uuid, 're_feehand_' || i, 'succeeded', null, 154);
    if i = 1 then v_r1 := (v_res->>'refundId')::uuid;
    elsif i = 2 then v_r2 := (v_res->>'refundId')::uuid;
    elsif i = 3 then v_r3 := (v_res->>'refundId')::uuid;
    else v_r4 := (v_res->>'refundId')::uuid; end if;
  end loop;

  -- 1 · listed: succeeded, late payment, fee_returned_cents empty, no credit record
  v_total := v_total + 1;
  select count(*) into v_n from club_event_refunds r
    where r.id in (v_r1, v_r2, v_r3, v_r4) and r.reason = 'late_payment' and r.status = 'succeeded' and r.fee_returned_cents is null
      and not exists (select 1 from online_payment_fee_credit_records c where c.source_refund_id = r.id);
  if v_n <> 4 then raise exception 'FEE RETURN BY HAND FIXTURE FAIL 1: % of 4 refunds look unrecorded', v_n; end if;
  v_ok := v_ok + 1;

  -- 2 · the door's update (what Stripe showed: 178 cents back, fee refund fr_feehand_1): exactly one credit record
  v_total := v_total + 1;
  update club_event_refunds set fee_returned_cents = 178, stripe_fee_refund_id = 'fr_feehand_1', fee_returned_at = v_back, fee_return_error = null
    where id = v_r1 and fee_returned_cents is null;
  get diagnostics v_n = row_count;
  if v_n <> 1 then raise exception 'FEE RETURN BY HAND FIXTURE FAIL 2a: the update changed % rows', v_n; end if;
  select * into v_cr from online_payment_fee_credit_records where source_refund_id = v_r1;
  select * into v_rec from online_payment_fee_records where online_payment_id = (select online_payment_id from club_event_refunds where id = v_r1);
  if v_cr.id is null or v_cr.fee_cents <> 178 or v_cr.tax_cents <> 20 or v_cr.net_cents <> 158 or v_cr.credited_day <> (v_back at time zone 'America/Toronto')::date or v_cr.credited_at <> v_back
     or v_cr.fee_record_id <> v_rec.id or v_cr.stripe_fee_refund_id <> 'fr_feehand_1' or v_cr.kind <> 'late_payment_refund' or v_cr.told_at is not null then
    raise exception 'FEE RETURN BY HAND FIXTURE FAIL 2b: %', to_jsonb(v_cr);
  end if;
  v_ok := v_ok + 1;

  -- 3 · a second press changes nothing (the guard) and writes no second credit
  v_total := v_total + 1;
  update club_event_refunds set fee_returned_cents = 178, stripe_fee_refund_id = 'fr_feehand_1', fee_returned_at = v_back, fee_return_error = null
    where id = v_r1 and fee_returned_cents is null;
  get diagnostics v_n = row_count;
  if v_n <> 0 or (select count(*) from online_payment_fee_credit_records where source_refund_id = v_r1) <> 1 then
    raise exception 'FEE RETURN BY HAND FIXTURE FAIL 3: second press changed % rows, % credits', v_n, (select count(*) from online_payment_fee_credit_records where source_refund_id = v_r1);
  end if;
  v_ok := v_ok + 1;

  -- 4 · the refund the door refused to record (Stripe showed none) is untouched: still empty, no credit, still listed
  v_total := v_total + 1;
  if exists (select 1 from online_payment_fee_credit_records where source_refund_id = v_r2)
     or (select fee_returned_cents from club_event_refunds where id = v_r2) is not null then
    raise exception 'FEE RETURN BY HAND FIXTURE FAIL 4: a refund nobody recorded has a figure or a credit';
  end if;
  v_ok := v_ok + 1;

  -- 5 · a payment that took no fee (the door reads 0 from the reader without asking Stripe): recorded as 0, no credit, it leaves the list
  v_total := v_total + 1;
  update club_event_refunds set fee_returned_cents = 0, fee_return_error = null where id = v_r3 and fee_returned_cents is null;
  get diagnostics v_n = row_count;
  if v_n <> 1 or exists (select 1 from online_payment_fee_credit_records where source_refund_id = v_r3)
     or (select fee_returned_cents from club_event_refunds where id = v_r3) <> 0 then
    raise exception 'FEE RETURN BY HAND FIXTURE FAIL 5: rows %, credit %', v_n, exists (select 1 from online_payment_fee_credit_records where source_refund_id = v_r3);
  end if;
  v_ok := v_ok + 1;

  -- 6 · no fee_returned_at: the credit keeps the refund's own day (what every credit before mig 608 did)
  v_total := v_total + 1;
  update club_event_refunds set fee_returned_cents = 178, stripe_fee_refund_id = 'fr_feehand_4', fee_return_error = null where id = v_r4 and fee_returned_cents is null;
  select * into v_cr from online_payment_fee_credit_records where source_refund_id = v_r4;
  if v_cr.id is null or v_cr.credited_day <> v_today or v_cr.credited_at <> (select succeeded_at from club_event_refunds where id = v_r4) then
    raise exception 'FEE RETURN BY HAND FIXTURE FAIL 6: %', to_jsonb(v_cr);
  end if;
  v_ok := v_ok + 1;

  raise exception 'FEE RETURN BY HAND FIXTURE OK: %/%', v_ok, v_total;
end
$fixture$;
