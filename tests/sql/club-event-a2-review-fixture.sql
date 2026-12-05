-- club-event-a2-review-fixture.sql — Board Ready Stage 5 Part 4 Session 5, section A2 (mig 597): three items from the 4B Session 1
-- review's "left open" list, fixed before paid events open (owner yes 2026-12-04).
--
-- DEV ONLY. Run:  node scripts/db-query.mjs --dev -f tests/sql/club-event-a2-review-fixture.sql
-- ONE DO block that ENDS BY RAISING 'CLUB EVENT A2 FIXTURE OK: n/n' (or '… FAIL …' at the first broken rule); the raise rolls back
-- every row it wrote.
--
-- The sign-up (as the withdraw fixture): 2 adults at $40.00 and 3 children at $15.00 = $125.00 incl $14.38 HST; the family's
-- processing fee $5.88 incl $0.68; charged $130.88 incl $15.06.
--   1. (#1) a Stripe-dashboard part refund of $50.00, then a lost dispute: the dispute takes back $80.88, not $130.88; the money-in
--      lines (tickets, the fee income, GST/HST) net to $0.00 after the loss, never below; a win puts back exactly what the loss took;
--   2. (#1) a withdrawal with the fee ticked ($15.71), then a lost dispute: $115.17 taken back; the money-in lines net to $0.00;
--   3. (#1) a dispute with no refund before it takes back the whole $130.88 as before (no change for the ordinary case);
--   4. (#7) a yes for everyone while a withdrawal refund is still on its way is refused (ES049) and leaves nothing behind; once the
--      refund lands, the same yes takes the family off;
--   5. (#6) a yes for everyone after the payment was taken back is refused (ES050); the no closes the request;
--   6. (#6) a yes for everyone on a sign-up that is no longer coming is refused (ES050);
--   7. (#1, review 2026-12-05) an EXEMPT family-paid sign-up (no tax on the fee, so the landing booked no processing cost): a withdrawal
--      with the fee ticked, then a lost dispute: the processing cost lines total the fee ONCE ($4.00), never the refunded share twice;
--   8. (#1b, review 2026-12-05) a withdrawal refund still pending when the dispute is lost, then it lands: it books no lines (the loss
--      already took the whole amount), so the money-in lines stay at $0.00 and the refund still stands as succeeded with its note.
do $fixture$
declare
  v_org uuid; v_ev uuid; v_s uuid; v_m public.club_event_payments%rowtype; v_r public.club_event_refunds%rowtype;
  v_q uuid; v_q2 uuid; v_res jsonb; v_pay uuid; v_ids uuid[]; v_k uuid; v_amt numeric; v_ex uuid; v_n int;
  v_two jsonb := '[{"firstName":"Ada","lastName":"O","child":false},{"firstName":"Tobi","lastName":"O","child":false}]';
  v_ok int := 0; v_total int := 0;
  v_today date := (now() at time zone 'America/Toronto')::date;
  v_five jsonb := '[{"firstName":"Daniel","lastName":"O","child":false},{"firstName":"Ngozi","lastName":"O","child":false},{"firstName":"Ada","lastName":"O","child":true},{"firstName":"Tobi","lastName":"O","child":true},{"firstName":"Kemi","lastName":"O","child":true}]';
  v_contact jsonb := '{"name":"Daniel Fixture","email":"daniel.fixture@example.com"}';
  v_card jsonb := '{"taxRateBp": 1300, "taxName": "HST", "rail": "card", "feePayer": "family", "feeCents": 588, "expectCharge": 13088, "expectTotal": 12500, "expectTax": 1438}';
begin
  select e.org_id into v_org from club_events e group by e.org_id order by count(*) desc limit 1;
  if v_org is null then raise exception 'CLUB EVENT A2 FIXTURE FAIL: no club with events on dev'; end if;
  insert into club_refund_policies (org_id, policy) values (v_org, 'Full refund up to 14 days before.')
  on conflict (org_id) do update set policy = excluded.policy;
  insert into club_sponsorship_settings (org_id, gst_hst_registered, gst_hst_number, gst_hst_registered_from)
  values (v_org, true, '812345678RT0001', v_today - 1)
  on conflict (org_id) do update set gst_hst_registered = true, gst_hst_number = '812345678RT0001', gst_hst_registered_from = v_today - 1;
  insert into club_events (org_id, name, kind, starts_on, ends_on, all_day, start_time, location, shown_to, signups_on, signup_spots,
                           price_kind, price_adult_cents, price_child_cents, tax_class, hold_days, how_to_pay)
  values (v_org, 'A2 fixture banquet', 'banquet', v_today + 30, v_today + 30, false, '18:00', 'Fixture hall', 'everyone', true, 80,
          'adult_child', 4000, 1500, 'taxable', 7, 'E-transfer to the treasurer.')
  returning id into v_ev;

  -- ── 1 · a dashboard part refund, then a lost dispute, then a win ──
  v_total := v_total + 1;
  v_s := club_event_signup_place(v_org, v_ev, 'ATWO0001', v_contact, v_five, '[]'::jsonb, v_card);
  select * into v_m from club_event_payments where signup_id = v_s;
  v_pay := club_event_online_open(gen_random_uuid(), v_org, v_m.id, 'acct_fixture', 'x', null, 1.78, 3.5, 1.5, false, 'cs_fixture_a2_1');
  perform club_event_online_land(v_pay, now(), 'pi_fixture_a2_1', 'ch_fixture_a2_1', 'visa', '4242');
  v_res := club_event_refund_from_stripe(v_pay, 're_fixture_a2_1_dash', 5000, 'succeeded');
  perform club_event_refund_answer((v_res->>'refundId')::uuid, 're_fixture_a2_1_dash', 'succeeded', null, v_today);
  if (select count(*) from club_event_refunds where payment_id = v_m.id and status = 'succeeded' and not whole) <> 1 then
    raise exception 'CLUB EVENT A2 FIXTURE FAIL 1a: the dashboard part refund did not stand as a part';
  end if;
  v_res := online_payment_reverse(v_pay, 'dp_fixture_a2_1', null, null);
  select * into v_m from club_event_payments where id = v_m.id;
  if (v_res->>'taken')::numeric <> 80.88
     or (select sum(amount) from accounting_entries where id = any(v_m.reversal_entry_ids)) <> 80.88 then
    raise exception 'CLUB EVENT A2 FIXTURE FAIL 1b: the loss took back % (lines %), not 80.88', v_res->>'taken',
      (select sum(amount) from accounting_entries where id = any(v_m.reversal_entry_ids));
  end if;
  select coalesce(sum(case when entry_type = 'income' then amount else -amount end), 0) into v_amt
    from accounting_entries where source_module = 'club_event' and source_entity_id = v_m.id and status = 'posted'
     and category in ('event_tickets', 'gst_hst_collected');
  if v_amt <> 0 then raise exception 'CLUB EVENT A2 FIXTURE FAIL 1c: after the loss the money-in lines net %, not 0.00', v_amt; end if;
  perform set_config('flhq.online_payment_write', 'on', true);
  perform set_config('flhq.dispute_won', 'on', true);
  update online_payments set status = 'paid' where id = v_pay;
  perform set_config('flhq.dispute_won', 'off', true);
  perform set_config('flhq.online_payment_write', 'off', true);
  if not club_event_dispute_won(v_pay) then raise exception 'CLUB EVENT A2 FIXTURE FAIL 1d: the win put nothing back'; end if;
  select coalesce(sum(case when entry_type = 'income' then amount else -amount end), 0) into v_amt
    from accounting_entries where source_module = 'club_event' and source_entity_id = v_m.id and status = 'posted'
     and category in ('event_tickets', 'gst_hst_collected');
  if v_amt <> 80.88 then raise exception 'CLUB EVENT A2 FIXTURE FAIL 1e: after the win the money-in lines net %, not 80.88', v_amt; end if;
  v_ok := v_ok + 1;

  -- ── 2 · a withdrawal (fee ticked), then a lost dispute ──
  v_total := v_total + 1;
  v_s := club_event_signup_place(v_org, v_ev, 'ATWO0002', v_contact, v_five, '[]'::jsonb, v_card);
  select * into v_m from club_event_payments where signup_id = v_s;
  v_pay := club_event_online_open(gen_random_uuid(), v_org, v_m.id, 'acct_fixture', 'x', null, 1.78, 3.5, 1.5, false, 'cs_fixture_a2_2');
  perform club_event_online_land(v_pay, now(), 'pi_fixture_a2_2', 'ch_fixture_a2_2', 'visa', '4242');
  select id into v_k from club_event_signup_people where signup_id = v_s and first_name = 'Kemi';
  v_q := club_event_withdraw_ask(v_org, v_s, 0, array[v_k]);
  v_res := club_event_withdraw_answer(v_org, v_q, true, true, null, 'Fixture Owner');
  perform club_event_refund_answer((v_res->>'refundId')::uuid, 're_fixture_a2_2', 'succeeded', null, v_today);
  if (select amount_cents from club_event_refunds where id = (v_res->>'refundId')::uuid) <> 1571 then
    raise exception 'CLUB EVENT A2 FIXTURE FAIL 2a: the withdrawal was not $15.71';
  end if;
  v_res := online_payment_reverse(v_pay, 'dp_fixture_a2_2', null, null);
  select * into v_m from club_event_payments where id = v_m.id;
  select coalesce(sum(case when entry_type = 'income' then amount else -amount end), 0) into v_amt
    from accounting_entries where source_module = 'club_event' and source_entity_id = v_m.id and status = 'posted'
     and category in ('event_tickets', 'gst_hst_collected');
  if (v_res->>'taken')::numeric <> 115.17 or v_amt <> 0 then
    raise exception 'CLUB EVENT A2 FIXTURE FAIL 2b: the loss took back %, the money-in lines net %', v_res->>'taken', v_amt;
  end if;
  v_ok := v_ok + 1;

  -- ── 3 · a dispute with no refund before it: the whole amount, as before ──
  v_total := v_total + 1;
  v_s := club_event_signup_place(v_org, v_ev, 'ATWO0003', v_contact, v_five, '[]'::jsonb, v_card);
  select * into v_m from club_event_payments where signup_id = v_s;
  v_pay := club_event_online_open(gen_random_uuid(), v_org, v_m.id, 'acct_fixture', 'x', null, 1.78, 3.5, 1.5, false, 'cs_fixture_a2_3');
  perform club_event_online_land(v_pay, now(), 'pi_fixture_a2_3', 'ch_fixture_a2_3', 'visa', '4242');
  v_res := online_payment_reverse(v_pay, 'dp_fixture_a2_3', null, null);
  select * into v_m from club_event_payments where id = v_m.id;
  if (v_res->>'taken')::numeric <> 130.88 or array_length(v_m.reversal_entry_ids, 1) <> 2
     or (select amount from accounting_entries where id = v_m.reversal_entry_ids[1]) <> 115.82
     or (select amount from accounting_entries where id = v_m.reversal_entry_ids[2]) <> 15.06 then
    raise exception 'CLUB EVENT A2 FIXTURE FAIL 3: the ordinary loss %', v_res;
  end if;
  v_ok := v_ok + 1;

  -- ── 4 · (#7) a yes for everyone while a withdrawal refund is on its way ──
  v_total := v_total + 1;
  v_s := club_event_signup_place(v_org, v_ev, 'ATWO0004', v_contact, v_five, '[]'::jsonb, v_card);
  select * into v_m from club_event_payments where signup_id = v_s;
  v_pay := club_event_online_open(gen_random_uuid(), v_org, v_m.id, 'acct_fixture', 'x', null, 1.78, 3.5, 1.5, false, 'cs_fixture_a2_4');
  perform club_event_online_land(v_pay, now(), 'pi_fixture_a2_4', 'ch_fixture_a2_4', 'visa', '4242');
  select id into v_k from club_event_signup_people where signup_id = v_s and first_name = 'Kemi';
  v_q := club_event_withdraw_ask(v_org, v_s, 0, array[v_k]);
  v_res := club_event_withdraw_answer(v_org, v_q, true, true, null, 'Fixture Owner');   -- pending at Stripe
  select * into v_r from club_event_refunds where id = (v_res->>'refundId')::uuid;
  if v_r.status <> 'pending' then raise exception 'CLUB EVENT A2 FIXTURE FAIL 4a: the first refund is % not pending', v_r.status; end if;
  select array_agg(id) into v_ids from club_event_signup_people where signup_id = v_s and coming;
  v_q2 := club_event_withdraw_ask(v_org, v_s, 0, v_ids);
  if not (select everyone from club_event_withdraw_requests where id = v_q2) then raise exception 'CLUB EVENT A2 FIXTURE FAIL 4b: everyone'; end if;
  begin
    perform club_event_withdraw_answer(v_org, v_q2, true, false, null, 'Fixture Owner');
    raise exception 'CLUB EVENT A2 FIXTURE FAIL 4c: a yes for everyone while a refund is on its way';
  exception when sqlstate 'ES049' then null; end;
  if (select count(*) from club_event_refunds where payment_id = v_m.id) <> 1
     or (select state from club_event_signups where id = v_s) <> 'coming'
     or (select state from club_event_withdraw_requests where id = v_q2) <> 'open' then
    raise exception 'CLUB EVENT A2 FIXTURE FAIL 4d: the refused yes left something behind';
  end if;
  perform club_event_refund_answer(v_r.id, 're_fixture_a2_4', 'succeeded', null, v_today);
  v_res := club_event_withdraw_answer(v_org, v_q2, true, false, null, 'Fixture Owner');
  -- the take-off refunds what is left ($130.88 - $15.71); the sign-up comes off when that refund lands (as the withdraw fixture's 2)
  if (v_res->>'everyone')::boolean is not true or (v_res->>'amountCents')::int <> 11517
     or (select state from club_event_withdraw_requests where id = v_q2) <> 'approved' then
    raise exception 'CLUB EVENT A2 FIXTURE FAIL 4e: once the refund landed, the yes for everyone %', v_res;
  end if;
  v_ok := v_ok + 1;

  -- ── 5 · (#6) a yes for everyone after the payment was taken back ──
  v_total := v_total + 1;
  v_s := club_event_signup_place(v_org, v_ev, 'ATWO0005', v_contact, v_five, '[]'::jsonb, v_card);
  select * into v_m from club_event_payments where signup_id = v_s;
  v_pay := club_event_online_open(gen_random_uuid(), v_org, v_m.id, 'acct_fixture', 'x', null, 1.78, 3.5, 1.5, false, 'cs_fixture_a2_5');
  perform club_event_online_land(v_pay, now(), 'pi_fixture_a2_5', 'ch_fixture_a2_5', 'visa', '4242');
  select array_agg(id) into v_ids from club_event_signup_people where signup_id = v_s and coming;
  v_q := club_event_withdraw_ask(v_org, v_s, 0, v_ids);
  perform online_payment_reverse(v_pay, 'dp_fixture_a2_5', null, null);
  begin
    perform club_event_withdraw_answer(v_org, v_q, true, false, null, 'Fixture Owner');
    raise exception 'CLUB EVENT A2 FIXTURE FAIL 5a: a yes for everyone on a payment taken back';
  exception when sqlstate 'ES050' then null; end;
  if exists (select 1 from club_event_refunds where payment_id = v_m.id)
     or (select state from club_event_withdraw_requests where id = v_q) <> 'open' then
    raise exception 'CLUB EVENT A2 FIXTURE FAIL 5b: the refused yes left something behind';
  end if;
  perform club_event_withdraw_answer(v_org, v_q, false, false, null, 'Fixture Owner');
  if (select state from club_event_withdraw_requests where id = v_q) <> 'declined' then
    raise exception 'CLUB EVENT A2 FIXTURE FAIL 5c: the no did not close the request';
  end if;
  v_ok := v_ok + 1;

  -- ── 6 · (#6) a yes for everyone on a sign-up that is no longer coming ──
  v_total := v_total + 1;
  v_s := club_event_signup_place(v_org, v_ev, 'ATWO0006', v_contact, v_five, '[]'::jsonb, v_card);
  select * into v_m from club_event_payments where signup_id = v_s;
  v_pay := club_event_online_open(gen_random_uuid(), v_org, v_m.id, 'acct_fixture', 'x', null, 1.78, 3.5, 1.5, false, 'cs_fixture_a2_6');
  perform club_event_online_land(v_pay, now(), 'pi_fixture_a2_6', 'ch_fixture_a2_6', 'visa', '4242');
  select array_agg(id) into v_ids from club_event_signup_people where signup_id = v_s and coming;
  v_q := club_event_withdraw_ask(v_org, v_s, 0, v_ids);
  update club_event_signups set state = 'ended', ended_at = now() where id = v_s;   -- the fixture's shortcut for a sign-up gone off the list
  begin
    perform club_event_withdraw_answer(v_org, v_q, true, false, null, 'Fixture Owner');
    raise exception 'CLUB EVENT A2 FIXTURE FAIL 6: a yes for everyone on a sign-up no longer coming';
  exception when sqlstate 'ES050' then null; end;
  if exists (select 1 from club_event_refunds where payment_id = v_m.id) then
    raise exception 'CLUB EVENT A2 FIXTURE FAIL 6b: the refused yes opened a refund';
  end if;
  v_ok := v_ok + 1;

  -- ── 7 · (review 2026-12-05) an exempt family-paid sign-up: a part refund with the fee, then a lost dispute ──
  v_total := v_total + 1;
  insert into club_events (org_id, name, kind, starts_on, ends_on, start_time, location, shown_to, signups_on, price_kind, price_cents,
                           tax_class, hold_days)
  values (v_org, 'A2 exempt fixture', 'agm', v_today + 30, v_today + 30, '18:00', 'Hall', 'everyone', true, 'one', 2000, 'exempt', 7)
  returning id into v_ex;
  v_s := club_event_signup_place(v_org, v_ex, 'ATWO0007', v_contact, v_two, '[]'::jsonb,
    '{"taxRateBp": 1300, "taxName": "HST", "rail": "card", "feePayer": "family", "feeCents": 400, "expectCharge": 4400, "expectTotal": 4000, "expectTax": 0}'::jsonb);
  select * into v_m from club_event_payments where signup_id = v_s;
  v_pay := club_event_online_open(gen_random_uuid(), v_org, v_m.id, 'acct_fixture', 'x', null, 1.00, 3.5, 1.5, false, 'cs_fixture_a2_7');
  perform club_event_online_land(v_pay, now(), 'pi_fixture_a2_7', 'ch_fixture_a2_7', 'visa', '4242');
  update org_payment_accounts set fees_collector = 'stripe', stripe_account_id = 'acct_fixture' where org_id = v_org;
  get diagnostics v_n = row_count;
  if v_n = 0 then raise exception 'CLUB EVENT A2 FIXTURE FAIL 7: the club has no payouts row on dev to read as Stripe-owned'; end if;
  select id into v_k from club_event_signup_people where signup_id = v_s and first_name = 'Tobi';
  v_q := club_event_withdraw_ask(v_org, v_s, 0, array[v_k]);
  v_res := club_event_withdraw_answer(v_org, v_q, true, true, null, 'Fixture Owner');
  perform club_event_refund_answer((v_res->>'refundId')::uuid, 're_fixture_a2_7', 'succeeded', null, v_today);
  v_res := online_payment_reverse(v_pay, 'dp_fixture_a2_7', null, null);
  select coalesce(sum(e.amount), 0) into v_amt from accounting_entries e
   where e.status = 'posted' and (e.id = (v_res->>'feeEntryId')::uuid or e.id in (select r.cost_entry_id from club_event_refunds r where r.payment_id = v_m.id));
  if v_amt <> 4.00 or (select amount from accounting_entries where id = (v_res->>'feeEntryId')::uuid) <> 2.00 then
    raise exception 'CLUB EVENT A2 FIXTURE FAIL 7: the processing cost lines total % (the dispute line %), not 4.00 (2.00 + 2.00)', v_amt,
      (select amount from accounting_entries where id = (v_res->>'feeEntryId')::uuid);
  end if;
  v_ok := v_ok + 1;

  -- ── 8 · (review 2026-12-05) a withdrawal refund still pending when the dispute is lost, then it lands ──
  v_total := v_total + 1;
  v_s := club_event_signup_place(v_org, v_ev, 'ATWO0008', v_contact, v_five, '[]'::jsonb, v_card);
  select * into v_m from club_event_payments where signup_id = v_s;
  v_pay := club_event_online_open(gen_random_uuid(), v_org, v_m.id, 'acct_fixture', 'x', null, 1.78, 3.5, 1.5, false, 'cs_fixture_a2_8');
  perform club_event_online_land(v_pay, now(), 'pi_fixture_a2_8', 'ch_fixture_a2_8', 'visa', '4242');
  select id into v_k from club_event_signup_people where signup_id = v_s and first_name = 'Kemi';
  v_q := club_event_withdraw_ask(v_org, v_s, 0, array[v_k]);
  v_res := club_event_withdraw_answer(v_org, v_q, true, true, null, 'Fixture Owner');
  select * into v_r from club_event_refunds where id = (v_res->>'refundId')::uuid;
  if v_r.status <> 'pending' then raise exception 'CLUB EVENT A2 FIXTURE FAIL 8a: the refund is % not pending', v_r.status; end if;
  perform online_payment_reverse(v_pay, 'dp_fixture_a2_8', null, null);
  perform club_event_refund_answer(v_r.id, 're_fixture_a2_8', 'succeeded', null, v_today);
  select * into v_r from club_event_refunds where id = v_r.id;
  select coalesce(sum(case when entry_type = 'income' then amount else -amount end), 0) into v_amt
    from accounting_entries where source_module = 'club_event' and source_entity_id = v_m.id and status = 'posted'
     and category in ('event_tickets', 'gst_hst_collected');
  if v_amt <> 0 or v_r.status <> 'succeeded' or v_r.tickets_entry_id is not null or v_r.tax_entry_id is not null
     or not exists (select 1 from club_event_credit_notes n where n.refund_id = v_r.id) then
    raise exception 'CLUB EVENT A2 FIXTURE FAIL 8: after the late refund the money-in lines net %, the refund is % (lines %), its note %', v_amt,
      v_r.status, v_r.tickets_entry_id, exists (select 1 from club_event_credit_notes n where n.refund_id = v_r.id);
  end if;
  v_ok := v_ok + 1;

  raise exception 'CLUB EVENT A2 FIXTURE OK: %/%', v_ok, v_total;
end $fixture$;
