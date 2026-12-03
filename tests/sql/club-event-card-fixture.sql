-- club-event-card-fixture.sql — Board Ready Stage 5 Part 4, Session 3 (mig 581): paid at the press, by card or bank debit.
-- (Build prompt docs/projects/active/BOARD_READY_STAGE5_P4_BUILD_PROMPT.md "Session 3"; /accounting 2026-12-01 Q1–Q6.)
--
-- DEV ONLY. Run:  node scripts/db-query.mjs --dev -f tests/sql/club-event-card-fixture.sql
-- ONE DO block that ENDS BY RAISING: 'CLUB EVENT CARD FIXTURE OK: n/n' on success, 'CLUB EVENT CARD FIXTURE FAIL …' at the first
-- broken rule. Either way the raise rolls back every row it wrote.
--
--   1. a card press holds 36 minutes, needs no How families pay, and freezes the fee and the fee's tax inside it ($125.00 of
--      tickets with $14.38 HST, a $5.88 family-paid card fee carrying $0.68: $15.06 on $130.88, worked once);
--   2. a button that read another charge is refused inside the lock (ES014);
--   3. the page opens on the record's own figures and words; a second page on the same record is refused;
--   4. in time it lands: paid; Event tickets $110.62, the fee $5.20, GST/HST collected $15.06, Payment processing $5.88 — the
--      bank's $125.00; the heading has its Payment processing item;
--   5. Mark received is refused on an online sign-up (ES038); Can't come anymore and taking a person off are refused;
--   6. a lost dispute takes it back by visible expense lines ($115.82 and $15.06), and a win puts them back;
--   7. a payment that lands after its hold ran out is LATE: no lines, no sign-up, a refund in full opened; its settle books
--      Stripe's kept fee as the club's one Payment processing line and reads the payment refunded;
--   8. a bank debit clears: its spots stay held past the page's time; Cancel is refused while it clears; a failed one releases
--      it and stamps its release email as sent (its own email goes instead);
--   9. leaving the page makes no sign-up: people, answers and contact go; the record keeps the counts;
--  10. the release ends an online hold whose time ran out with no sign-up and never returns it for an email;
--  11. an Exempt event with the family paying the fee books the tickets alone (no fee lines, no cost: 501 (f)'s rule);
--  12. the clean-up keeps a card payer's contact;
--  13. an event payment that names no record is refused (shape and guard).
do $fixture$
declare
  v_org uuid; v_ev uuid; v_ex uuid; v_s uuid; v_m public.club_event_payments%rowtype; v_op public.online_payments%rowtype;
  v_ok int := 0; v_total int := 0; v_n int; v_amt numeric; v_res jsonb; v_txt text; v_pay uuid; v_r uuid;
  v_today date := (now() at time zone 'America/Toronto')::date;
  v_people5 jsonb := '[{"firstName":"Ada","lastName":"O","child":false},{"firstName":"Bo","lastName":"O","child":false},{"firstName":"Cy","lastName":"O","child":true},{"firstName":"Di","lastName":"O","child":true},{"firstName":"Ed","lastName":"O","child":true}]';
  v_one jsonb := '[{"firstName":"Fay","lastName":"O","child":false}]';
  v_contact jsonb := '{"name":"Pat Fixture","email":"pat.fixture@example.com"}';
  v_card jsonb := '{"taxRateBp": 1300, "taxName": "HST", "rail": "card", "feePayer": "family", "feeCents": 588, "expectCharge": 13088, "expectTotal": 12500, "expectTax": 1438}';
begin
  select e.org_id into v_org from club_events e group by e.org_id order by count(*) desc limit 1;
  if v_org is null then raise exception 'CLUB EVENT CARD FIXTURE FAIL: no club with events on dev'; end if;
  insert into club_refund_policies (org_id, policy) values (v_org, 'Full refund up to 14 days before.')
  on conflict (org_id) do update set policy = excluded.policy;
  insert into club_sponsorship_settings (org_id, gst_hst_registered, gst_hst_number, gst_hst_registered_from)
  values (v_org, true, '812345678RT0001', v_today - 1)
  on conflict (org_id) do update set gst_hst_registered = true, gst_hst_number = '812345678RT0001', gst_hst_registered_from = v_today - 1;
  insert into club_events (org_id, name, kind, starts_on, ends_on, all_day, start_time, location, shown_to, signups_on, signup_spots,
                           price_kind, price_adult_cents, price_child_cents, tax_class, hold_days)
  values (v_org, 'Card fixture banquet', 'banquet', v_today + 30, v_today + 30, false, '18:00', 'Fixture hall', 'everyone', true, 20,
          'adult_child', 4000, 1500, 'taxable', 7)
  returning id into v_ev;

  -- 1
  v_total := v_total + 1;
  v_s := club_event_signup_place(v_org, v_ev, 'CARD0001', v_contact, v_people5, '[]'::jsonb, v_card);
  select * into v_m from club_event_payments where signup_id = v_s;
  if v_m.rail <> 'card' or v_m.fee_payer <> 'family' or v_m.fee_cents <> 588 or v_m.fee_tax_cents <> 68 or v_m.tax_cents <> 1438
     or v_m.total_cents <> 12500 or v_m.how_to_pay is not null or v_m.state <> 'held'
     or v_m.held_until < now() + interval '35 minutes' or v_m.held_until > now() + interval '37 minutes' then
    raise exception 'CLUB EVENT CARD FIXTURE FAIL 1: % % % % % %', v_m.rail, v_m.fee_cents, v_m.fee_tax_cents, v_m.tax_cents, v_m.how_to_pay, v_m.held_until;
  end if;
  v_ok := v_ok + 1;

  -- 2
  v_total := v_total + 1;
  begin
    perform club_event_signup_place(v_org, v_ev, 'CARD0002', v_contact, v_one, '[]'::jsonb,
      '{"taxRateBp": 1300, "taxName": "HST", "rail": "card", "feePayer": "family", "feeCents": 290, "expectCharge": 4000}'::jsonb);
    raise exception 'CLUB EVENT CARD FIXTURE FAIL 2: a charge the family did not read was held';
  exception when sqlstate 'ES014' then v_ok := v_ok + 1; end;

  -- 3
  v_total := v_total + 1;
  v_pay := club_event_online_open(gen_random_uuid(), v_org, v_m.id, 'acct_fixture', 'Card fixture banquet: 2 adults, 3 children',
    'pat.fixture@example.com', 1.78, 3.5, 1.5, false, 'cs_fixture_card_1');
  select * into v_op from online_payments where id = v_pay;
  if v_op.flow <> 'event' or v_op.base_amount <> 125 or v_op.fee_amount <> 5.88 or v_op.total_amount <> 130.88
     or v_op.refund_policy <> v_m.refund_policy or v_op.club_event_payment_id <> v_m.id or v_op.rail <> 'card' then
    raise exception 'CLUB EVENT CARD FIXTURE FAIL 3a: the page row % % %', v_op.base_amount, v_op.total_amount, v_op.refund_policy;
  end if;
  begin
    perform club_event_online_open(gen_random_uuid(), v_org, v_m.id, 'acct_fixture', 'x', null, 1.78, 3.5, 1.5, false, 'cs_fixture_card_1b');
    raise exception 'CLUB EVENT CARD FIXTURE FAIL 3b: a second page opened on one record';
  exception when sqlstate 'ES039' then v_ok := v_ok + 1; end;

  -- 4
  v_total := v_total + 1;
  v_res := club_event_online_land(v_pay, now(), 'pi_fixture_1', 'ch_fixture_1', 'visa', '4242');
  select * into v_m from club_event_payments where id = v_m.id;
  select * into v_op from online_payments where id = v_pay;
  if (v_res->>'late')::boolean or v_m.state <> 'paid' or v_m.paid_method <> 'card' or v_op.landed_at is null or v_op.receipt_no is null then
    raise exception 'CLUB EVENT CARD FIXTURE FAIL 4a: %', v_res;
  end if;
  if (select amount from accounting_entries where id = v_m.tickets_entry_id) <> 110.62
     or (select amount from accounting_entries where id = v_m.fee_entry_id) <> 5.20
     or (select amount from accounting_entries where id = v_m.tax_entry_id) <> 15.06
     or (select amount from accounting_entries where id = v_m.cost_entry_id) <> 5.88
     or (select entry_type from accounting_entries where id = v_m.cost_entry_id) <> 'expense'
     or v_op.processing_cost_entry_id is distinct from v_m.cost_entry_id then
    raise exception 'CLUB EVENT CARD FIXTURE FAIL 4b: the lines';
  end if;
  select coalesce(sum(case when entry_type = 'income' then amount else -amount end), 0) into v_amt
    from accounting_entries where source_module = 'club_event' and source_entity_id = v_m.id and status = 'posted';
  if v_amt <> 125.00 then raise exception 'CLUB EVENT CARD FIXTURE FAIL 4c: the book nets %, not the bank''s 125.00', v_amt; end if;
  if (select processing_item_id from club_event_money_words where org_id = v_org) is null
     or (select budget_item_id from accounting_entries where id = v_m.cost_entry_id) <> (select processing_item_id from club_event_money_words where org_id = v_org)
     or exists (select 1 from accounting_entries where source_entity_id = v_m.id and description ilike '%Pat%') then
    raise exception 'CLUB EVENT CARD FIXTURE FAIL 4d: the heading''s Payment processing item, or a line names a person';
  end if;
  if not (club_event_online_land(v_pay, now(), 'pi_fixture_1', 'ch_fixture_1', 'visa', '4242')->>'already')::boolean then
    raise exception 'CLUB EVENT CARD FIXTURE FAIL 4e: a replay landed twice';
  end if;
  v_ok := v_ok + 1;

  -- 5
  v_total := v_total + 1;
  begin
    perform club_event_payment_received(v_org, v_m.id, v_today, 'cash', null, null, 'Fixture');
    raise exception 'CLUB EVENT CARD FIXTURE FAIL 5a: Mark received booked a card payment twice';
  exception when sqlstate 'ES038' then null; end;
  begin
    perform club_event_signup_end(v_org, v_s, 0, 'family');
    raise exception 'CLUB EVENT CARD FIXTURE FAIL 5b: a card-paid sign-up ended';
  exception when sqlstate 'ES030' then null; end;
  begin
    perform club_event_signup_change(v_org, v_s, 0, array[1, 2, 3, 4], '[]'::jsonb);
    raise exception 'CLUB EVENT CARD FIXTURE FAIL 5c: a person came off a card-paid sign-up';
  exception when sqlstate 'ES031' then v_ok := v_ok + 1; end;

  -- 6
  v_total := v_total + 1;
  v_res := online_payment_reverse(v_pay, 'dp_fixture_card_1', null, null);
  select * into v_m from club_event_payments where id = v_m.id;
  if v_m.reversed_at is null or array_length(v_m.reversal_entry_ids, 1) <> 2
     or (select amount from accounting_entries where id = v_m.reversal_entry_ids[1]) <> 115.82
     or (select amount from accounting_entries where id = v_m.reversal_entry_ids[2]) <> 15.06
     or (v_res->>'taken')::numeric <> 130.88 then
    raise exception 'CLUB EVENT CARD FIXTURE FAIL 6a: the reversal %', v_res;
  end if;
  select coalesce(sum(case when entry_type = 'income' then amount else -amount end), 0) into v_amt
    from accounting_entries where source_module = 'club_event' and source_entity_id = v_m.id and status = 'posted';
  if v_amt <> -5.88 then raise exception 'CLUB EVENT CARD FIXTURE FAIL 6b: after the loss the book nets %, not -5.88', v_amt; end if;
  perform set_config('flhq.online_payment_write', 'on', true);
  perform set_config('flhq.dispute_won', 'on', true); -- the sticky "reversed" lifts on this path only (mig 391)
  update online_payments set status = 'paid' where id = v_pay; -- what dispute_apply's won branch does
  perform set_config('flhq.dispute_won', 'off', true);
  perform set_config('flhq.online_payment_write', 'off', true);
  if not club_event_dispute_won(v_pay) or club_event_dispute_won(v_pay) then
    raise exception 'CLUB EVENT CARD FIXTURE FAIL 6c: the win did not put the lines back once';
  end if;
  select coalesce(sum(case when entry_type = 'income' then amount else -amount end), 0) into v_amt
    from accounting_entries where source_module = 'club_event' and source_entity_id = v_m.id and status = 'posted';
  if v_amt <> 125.00 then raise exception 'CLUB EVENT CARD FIXTURE FAIL 6d: after the win the book nets %', v_amt; end if;
  v_ok := v_ok + 1;

  -- 7
  v_total := v_total + 1;
  v_s := club_event_signup_place(v_org, v_ev, 'CARD0007', v_contact, v_one, '[]'::jsonb,
    '{"taxRateBp": 1300, "taxName": "HST", "rail": "card", "feePayer": "family", "feeCents": 290, "expectCharge": 4290}'::jsonb);
  select * into v_m from club_event_payments where signup_id = v_s;
  v_pay := club_event_online_open(gen_random_uuid(), v_org, v_m.id, 'acct_fixture', 'Card fixture banquet: 1 adult', null, 1.02, 3.5, 1.5, false, 'cs_fixture_card_7');
  update club_event_payments set held_until = now() - interval '1 minute' where id = v_m.id;
  v_res := club_event_online_land(v_pay, now(), 'pi_fixture_7', 'ch_fixture_7', 'visa', '4242');
  select * into v_m from club_event_payments where id = v_m.id;
  select * into v_op from online_payments where id = v_pay;
  if not (v_res->>'late')::boolean or v_m.state <> 'ended' or v_m.ended_by <> 'unpaid' or v_m.contact_email is not null
     or exists (select 1 from club_event_signups where id = v_s) or v_op.landed_at is not null
     or v_op.land_error not like 'late_payment%'
     or exists (select 1 from accounting_entries where source_entity_id = v_m.id) then
    raise exception 'CLUB EVENT CARD FIXTURE FAIL 7a: %', v_res;
  end if;
  v_r := (v_res->>'refundId')::uuid;
  if (select amount_cents from club_event_refunds where id = v_r) <> 4290 then raise exception 'CLUB EVENT CARD FIXTURE FAIL 7b: not in full'; end if;
  if not (club_event_online_land(v_pay, now(), 'pi_fixture_7', 'ch_fixture_7', 'visa', '4242')->>'already')::boolean then
    raise exception 'CLUB EVENT CARD FIXTURE FAIL 7c: a replay opened a second refund';
  end if;
  perform club_event_late_refund_settle(v_r, 're_fixture_7', 'succeeded', null, 154);
  select * into v_op from online_payments where id = v_pay;
  if v_op.status <> 'refunded' or (select amount from accounting_entries e join club_event_refunds r on r.cost_entry_id = e.id where r.id = v_r) <> 1.54
     or (select budget_item_id from accounting_entries e join club_event_refunds r on r.cost_entry_id = e.id where r.id = v_r)
        <> (select processing_item_id from club_event_money_words where org_id = v_org) then
    raise exception 'CLUB EVENT CARD FIXTURE FAIL 7d: the settle';
  end if;
  v_ok := v_ok + 1;

  -- 8
  v_total := v_total + 1;
  v_s := club_event_signup_place(v_org, v_ev, 'BANK0008', v_contact, v_one, '[]'::jsonb,
    '{"taxRateBp": 1300, "taxName": "HST", "rail": "bank_debit", "feePayer": "club", "feeCents": 200, "expectCharge": 4000}'::jsonb);
  select * into v_m from club_event_payments where signup_id = v_s;
  if v_m.fee_tax_cents <> 0 then raise exception 'CLUB EVENT CARD FIXTURE FAIL 8a: a club-paid fee carried tax'; end if;
  v_pay := club_event_online_open(gen_random_uuid(), v_org, v_m.id, 'acct_fixture', 'Card fixture banquet: 1 adult', null, 1.20, 2.5, 1.0, false, 'cs_fixture_bank_8');
  perform online_payment_clearing(v_pay, 'pi_fixture_8', '6789');
  if club_event_online_clearing(v_pay) <> 'clearing' or club_event_online_clearing(v_pay) <> 'already' then
    raise exception 'CLUB EVENT CARD FIXTURE FAIL 8b: clearing';
  end if;
  update club_event_payments set held_until = now() - interval '1 hour' where id = v_m.id;
  v_n := club_event_people_coming(v_ev);
  if v_n <> 6 then raise exception 'CLUB EVENT CARD FIXTURE FAIL 8c: a clearing debit''s spots are not held (% coming)', v_n; end if;
  if exists (select 1 from club_event_holds_release() h where h.payment_id = v_m.id)
     or (select state from club_event_payments where id = v_m.id) <> 'clearing' then
    raise exception 'CLUB EVENT CARD FIXTURE FAIL 8d: the release touched a clearing debit';
  end if;
  begin
    update club_events set cancelled_at = now() where id = v_ev;
    raise exception 'CLUB EVENT CARD FIXTURE FAIL 8e: cancelled while a debit clears';
  exception when sqlstate 'ES022' then null; end;
  perform online_payment_returned(v_pay, 'insufficient_funds', 'insufficient_funds');
  if not club_event_online_returned(v_pay) then raise exception 'CLUB EVENT CARD FIXTURE FAIL 8f: the return'; end if;
  select * into v_m from club_event_payments where id = v_m.id;
  if v_m.state <> 'released' or v_m.release_emailed_at is null or (select state from club_event_signups where id = v_s) <> 'released' then
    raise exception 'CLUB EVENT CARD FIXTURE FAIL 8g: a failed debit''s record';
  end if;
  v_ok := v_ok + 1;

  -- 9
  v_total := v_total + 1;
  v_s := club_event_signup_place(v_org, v_ev, 'LEFT0009', v_contact, v_one, '[]'::jsonb,
    '{"taxRateBp": 1300, "taxName": "HST", "rail": "card", "feePayer": "family", "feeCents": 290, "expectCharge": 4290}'::jsonb);
  select * into v_m from club_event_payments where signup_id = v_s;
  if not club_event_online_unpaid(v_org, v_m.id) then raise exception 'CLUB EVENT CARD FIXTURE FAIL 9a: leaving'; end if;
  select * into v_m from club_event_payments where id = v_m.id;
  if exists (select 1 from club_event_signups where id = v_s) or v_m.contact_email is not null or v_m.state <> 'ended'
     or v_m.adult_count <> 1 then
    raise exception 'CLUB EVENT CARD FIXTURE FAIL 9b: a sign-up was kept for a family that left';
  end if;
  v_ok := v_ok + 1;

  -- 10
  v_total := v_total + 1;
  v_s := club_event_signup_place(v_org, v_ev, 'RUNS0010', v_contact, v_one, '[]'::jsonb,
    '{"taxRateBp": 1300, "taxName": "HST", "rail": "card", "feePayer": "family", "feeCents": 290, "expectCharge": 4290}'::jsonb);
  select * into v_m from club_event_payments where signup_id = v_s;
  update club_event_payments set held_until = now() - interval '1 minute' where id = v_m.id;
  if exists (select 1 from club_event_holds_release() h where h.payment_id = v_m.id) then
    raise exception 'CLUB EVENT CARD FIXTURE FAIL 10a: an abandoned card page was returned for an email';
  end if;
  if exists (select 1 from club_event_signups where id = v_s) or (select ended_by from club_event_payments where id = v_m.id) <> 'unpaid' then
    raise exception 'CLUB EVENT CARD FIXTURE FAIL 10b: an abandoned card page kept its sign-up';
  end if;
  v_ok := v_ok + 1;

  -- 11
  v_total := v_total + 1;
  insert into club_events (org_id, name, kind, starts_on, ends_on, start_time, location, shown_to, signups_on,
                           price_kind, price_cents, tax_class, hold_days)
  values (v_org, 'Exempt fixture', 'agm', v_today + 30, v_today + 30, '18:00', 'Hall', 'everyone', true, 'one', 2000, 'exempt', 7)
  returning id into v_ex;
  v_s := club_event_signup_place(v_org, v_ex, 'EXMT0011', v_contact, v_one, '[]'::jsonb,
    '{"taxRateBp": 1300, "taxName": "HST", "rail": "card", "feePayer": "family", "feeCents": 220, "expectCharge": 2220, "expectTotal": 2000, "expectTax": 0}'::jsonb);
  select * into v_m from club_event_payments where signup_id = v_s;
  v_pay := club_event_online_open(gen_random_uuid(), v_org, v_m.id, 'acct_fixture', 'Exempt fixture: 1 person', null, 0.76, 3.5, 1.5, false, 'cs_fixture_card_11');
  perform club_event_online_land(v_pay, now(), 'pi_fixture_11', 'ch_fixture_11', 'visa', '4242');
  select * into v_m from club_event_payments where id = v_m.id;
  if v_m.fee_tax_cents <> 0 or v_m.fee_entry_id is not null or v_m.tax_entry_id is not null or v_m.cost_entry_id is not null
     or (select amount from accounting_entries where id = v_m.tickets_entry_id) <> 20.00
     or (select processing_cost_entry_id from online_payments where id = v_pay) is not null then
    raise exception 'CLUB EVENT CARD FIXTURE FAIL 11: the exempt family-paid lines';
  end if;
  v_ok := v_ok + 1;

  -- 12
  v_total := v_total + 1;
  -- the clock run forward (mig 592's guard refuses a day change while priced sign-ups stand; the fixture passes as a move)
  perform set_config('flhq.club_event_move', 'on', true);
  update club_events set starts_on = v_today - 100, ends_on = v_today - 100 where id = v_ex;
  perform set_config('flhq.club_event_move', 'off', true);
  perform club_event_signup_sweep();
  if (select contact_email from club_event_payments where id = v_m.id) is null then
    raise exception 'CLUB EVENT CARD FIXTURE FAIL 12: the clean-up forgot a card payer';
  end if;
  v_ok := v_ok + 1;

  -- 13
  v_total := v_total + 1;
  begin
    insert into online_payments (id, org_id, stripe_account_id, flow, scope, description, base_amount, fee_amount,
      application_fee_amount, total_amount, fee_payer, fee_pct, fee_flat, rail, livemode, stripe_checkout_session_id)
    values (gen_random_uuid(), v_org, 'acct_fixture', 'event', 'full', 'x', 10, 1, 0.5, 11, 'family', 3.5, 1.5, 'card', false, 'cs_fixture_13');
    raise exception 'CLUB EVENT CARD FIXTURE FAIL 13: an event payment named no record';
  exception when check_violation or raise_exception then
    get stacked diagnostics v_txt = message_text;
    if v_txt like 'CLUB EVENT CARD FIXTURE FAIL%' then raise; end if;
    v_ok := v_ok + 1;
  end;

  -- 14 · a slow webhook (/review 2026-12-01 finding 2): paid while the hold stood, landed after it ran out, spots still fit — paid.
  v_total := v_total + 1;
  v_s := club_event_signup_place(v_org, v_ev, 'SLOW0014', v_contact, v_one, '[]'::jsonb,
    '{"taxRateBp": 1300, "taxName": "HST", "rail": "card", "feePayer": "family", "feeCents": 290, "expectCharge": 4290}'::jsonb);
  select * into v_m from club_event_payments where signup_id = v_s;
  v_pay := club_event_online_open(gen_random_uuid(), v_org, v_m.id, 'acct_fixture', 'Card fixture banquet: 1 adult', null, 1.02, 3.5, 1.5, false, 'cs_fixture_card_14');
  update club_event_payments set held_until = now() - interval '2 minutes' where id = v_m.id;
  if exists (select 1 from club_event_holds_release() h where h.payment_id = v_m.id) or not exists (select 1 from club_event_signups where id = v_s) then
    raise exception 'CLUB EVENT CARD FIXTURE FAIL 14a: the release ended a hold whose page Stripe had not closed';
  end if;
  v_res := club_event_online_land(v_pay, now() - interval '5 minutes', 'pi_fixture_14', 'ch_fixture_14', 'visa', '4242');
  if (v_res->>'late')::boolean or (select state from club_event_payments where id = v_m.id) <> 'paid' then
    raise exception 'CLUB EVENT CARD FIXTURE FAIL 14b: a payment made in time was refunded for a slow webhook: %', v_res;
  end if;
  v_ok := v_ok + 1;

  -- 15 · a payment the database could not record is refunded in full, its hold ended (/review finding 1).
  v_total := v_total + 1;
  v_s := club_event_signup_place(v_org, v_ev, 'UNRC0015', v_contact, v_one, '[]'::jsonb,
    '{"taxRateBp": 1300, "taxName": "HST", "rail": "card", "feePayer": "family", "feeCents": 290, "expectCharge": 4290}'::jsonb);
  select * into v_m from club_event_payments where signup_id = v_s;
  v_pay := club_event_online_open(gen_random_uuid(), v_org, v_m.id, 'acct_fixture', 'Card fixture banquet: 1 adult', null, 1.02, 3.5, 1.5, false, 'cs_fixture_card_15');
  perform online_payment_land_failed(v_pay, now(), 'pi_fixture_15', 'ch_fixture_15', 'visa', '4242', 'Stripe took 1.00 CAD');
  v_r := club_event_online_refund_unrecorded(v_pay);
  if v_r is null or club_event_online_refund_unrecorded(v_pay) <> v_r or (select amount_cents from club_event_refunds where id = v_r) <> 4290
     or exists (select 1 from club_event_signups where id = v_s) or (select state from club_event_payments where id = v_m.id) <> 'ended' then
    raise exception 'CLUB EVENT CARD FIXTURE FAIL 15: an unrecorded payment';
  end if;
  v_ok := v_ok + 1;

  raise exception 'CLUB EVENT CARD FIXTURE OK: %/%', v_ok, v_total;
end $fixture$;
