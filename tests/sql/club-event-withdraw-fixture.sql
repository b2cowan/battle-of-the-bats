-- club-event-withdraw-fixture.sql — Board Ready Stage 5 Part 4 Session 4B, Session 1 (mig 589): a family asks to withdraw; part
-- refunds; a credit note for every taxable refund; the receipt's versions. (Build prompt
-- docs/projects/active/BOARD_READY_STAGE5_P4_S4B_BUILD_PROMPT.md; /accounting 4B SHOULD 10's rows, figures copied from its review.)
--
-- DEV ONLY. Run:  node scripts/db-query.mjs --dev -f tests/sql/club-event-withdraw-fixture.sql
-- ONE DO block that ENDS BY RAISING 'CLUB EVENT WITHDRAW FIXTURE OK: n/n' (or '… FAIL …' at the first broken rule); the raise
-- rolls back every row it wrote.
--
-- The sign-up: 2 adults at $40.00 and 3 children at $15.00 = $125.00 incl $14.38 HST; the family's processing fee $5.88 incl
-- $0.68; charged $130.88 incl $15.06. Kemi is a child.
--   1. a withdrawal with the fee ticked: $15.71 incl $1.81 (1.73 + 0.08); the person off, their answers gone, the others' kept;
--      its note; the receipt's version 2 ($115.17; tickets $12.65, fee $5.17 incl $0.60);
--   2. everyone withdrawn, order A (Kemi with the fee, then a request naming the rest → Refund and take off): 14.38 / 0.68 in all;
--   3. everyone withdrawn, order B (four people with the fee, then Kemi alone → the whole request): 14.38 / 0.68 in all;
--   4. a take-off after a withdrawal with the fee NOT ticked: receipt v2 $115.88 (tickets $12.65, fee $0.68); the take-off
--      returns the fee in full;
--   5. a dashboard part refund, then a withdrawal: $50.00 incl $5.75, the receipt's dated row and tax rows 8.63 / 0.68; Kemi
--      $15.00 incl $1.73 on top; the take-off sends only what is left ($65.88);
--   6. a fee-only refund (tickets all refunded in Stripe): its note exists ($0.71 incl $0.08); then nothing left: Refund and take
--      off the list takes the family off with no money moving; never more than what is left through any door;
--   7. a recorded part refund (Priya: Maya off): Refund by hand $15.00, Mark refunded books 13.27 + 1.73, note -C1, receipt
--      1 adult $40.00 incl $4.60;
--   8. a bank-rail withdrawal goes back on the bank (pending, rail bank_debit);
--   9. Exempt: the refund settles with no credit note;
--  10. a no: the door stays closed for the person it named only (ES046), open for the others; one open request (ES047);
--      answered twice (ES048); a refund still on its way refuses a second yes (ES049); a withdrawal still going back refuses a
--      refund in Stripe's dashboard;
--  11. a cancel closes an open request and refunds everything left;
--  12. no receipt version or request carries a person's name;
--  13. (review 2026-12-02) Mark received is not undone once a withdrawal refund of the recorded payment has begun (ES045);
--  14. (review 2026-12-02) a yes for part of a sign-up whose payment was taken back since the ask is refused (ES050); the no
--      still closes the request.
do $fixture$
declare
  v_org uuid; v_ev uuid; v_ex uuid; v_s uuid; v_m public.club_event_payments%rowtype; v_r public.club_event_refunds%rowtype;
  v_n public.club_event_credit_notes%rowtype; v_q uuid; v_res jsonb; v_pay uuid; v_rc public.club_event_receipts%rowtype;
  v_ok int := 0; v_total int := 0; v_k uuid; v_ids uuid[]; v_tt int; v_ft int; v_form uuid; v_qn uuid; v_sub uuid; v_x record;
  v_today date := (now() at time zone 'America/Toronto')::date;
  v_five jsonb := '[{"firstName":"Daniel","lastName":"O","child":false},{"firstName":"Ngozi","lastName":"O","child":false},{"firstName":"Ada","lastName":"O","child":true},{"firstName":"Tobi","lastName":"O","child":true},{"firstName":"Kemi","lastName":"O","child":true}]';
  v_two jsonb := '[{"firstName":"Priya","lastName":"S","child":false},{"firstName":"Maya","lastName":"S","child":true}]';
  v_contact jsonb := '{"name":"Daniel Fixture","email":"daniel.fixture@example.com"}';
  v_card jsonb := '{"taxRateBp": 1300, "taxName": "HST", "rail": "card", "feePayer": "family", "feeCents": 588, "expectCharge": 13088, "expectTotal": 12500, "expectTax": 1438}';
  v_paid jsonb := '{"taxRateBp": 1300, "taxName": "HST"}';
  n int := 0;
begin
  select e.org_id into v_org from club_events e group by e.org_id order by count(*) desc limit 1;
  if v_org is null then raise exception 'CLUB EVENT WITHDRAW FIXTURE FAIL: no club with events on dev'; end if;
  insert into club_refund_policies (org_id, policy) values (v_org, 'Full refund up to 14 days before.')
  on conflict (org_id) do update set policy = excluded.policy;
  insert into club_sponsorship_settings (org_id, gst_hst_registered, gst_hst_number, gst_hst_registered_from)
  values (v_org, true, '812345678RT0001', v_today - 1)
  on conflict (org_id) do update set gst_hst_registered = true, gst_hst_number = '812345678RT0001', gst_hst_registered_from = v_today - 1;
  insert into club_events (org_id, name, kind, starts_on, ends_on, all_day, start_time, location, shown_to, signups_on, signup_spots,
                           price_kind, price_adult_cents, price_child_cents, tax_class, hold_days, how_to_pay)
  values (v_org, 'Withdraw fixture banquet', 'banquet', v_today + 30, v_today + 30, false, '18:00', 'Fixture hall', 'everyone', true, 80,
          'adult_child', 4000, 1500, 'taxable', 7, 'E-transfer to the treasurer.')
  returning id into v_ev;

  -- ── 1 · a withdrawal with the fee ticked ──
  v_total := v_total + 1;
  v_s := club_event_signup_place(v_org, v_ev, 'WDRW0001', v_contact, v_five, '[]'::jsonb, v_card);
  select * into v_m from club_event_payments where signup_id = v_s;
  v_pay := club_event_online_open(gen_random_uuid(), v_org, v_m.id, 'acct_fixture', 'x', 'daniel.fixture@example.com', 1.78, 3.5, 1.5, false, 'cs_fixture_wd_1');
  perform club_event_online_land(v_pay, now(), 'pi_fixture_wd1', 'ch_fixture_wd1', 'visa', '4242');
  -- an answer about Kemi and one about Daniel (the per-person answers the yes must sort)
  select f.id into v_form from club_forms f where f.org_id = v_org limit 1;
  if v_form is not null then
    select q.id into v_qn from club_form_questions q where q.form_id = v_form limit 1;
  end if;
  select id into v_k from club_event_signup_people where signup_id = v_s and first_name = 'Kemi';
  if v_qn is not null then
    insert into club_form_submissions (org_id, form_id, ref, guardian_email) values (v_org, v_form, 'WDRW0001', 'daniel.fixture@example.com') returning id into v_sub;
    update club_event_signups set submission_id = v_sub where id = v_s;
    insert into club_form_answers (org_id, form_id, question_id, submission_id, subject_table, subject_id, value_text)
    select v_org, v_form, v_qn, v_sub, 'club_event_signup_people', p.id, 'fixture answer'
      from club_event_signup_people p where p.signup_id = v_s and p.first_name in ('Kemi', 'Daniel');
  end if;
  v_q := club_event_withdraw_ask(v_org, v_s, 0, array[v_k]);
  select * into v_x from club_event_withdraw_quote(v_q, true);
  if v_x.tickets <> 1500 or v_x.tickets_tax <> 173 or v_x.fee <> 71 or v_x.fee_tax <> 8 or v_x.fee_share <> 71 or v_x.already <> 0 then
    raise exception 'CLUB EVENT WITHDRAW FIXTURE FAIL 1a: the quote % % % %', v_x.tickets, v_x.tickets_tax, v_x.fee, v_x.fee_tax;
  end if;
  v_res := club_event_withdraw_answer(v_org, v_q, true, true, null, 'Fixture Owner');
  select * into v_r from club_event_refunds where id = (v_res->>'refundId')::uuid;
  if v_r.reason <> 'withdraw' or v_r.whole or v_r.status <> 'pending' or v_r.amount_cents <> 1571 or v_r.tax_back_cents <> 181
     or (select coming from club_event_signup_people where id = v_k) or (select withdrawn_at from club_event_signup_people where id = v_k) is null
     or (select state from club_event_signups where id = v_s) <> 'coming'
     or (v_qn is not null and (exists (select 1 from club_form_answers where subject_id = v_k)
         or not exists (select 1 from club_form_answers a join club_event_signup_people p on p.id = a.subject_id where p.signup_id = v_s and p.first_name = 'Daniel'))) then
    raise exception 'CLUB EVENT WITHDRAW FIXTURE FAIL 1b: the yes %', v_res;
  end if;
  perform club_event_refund_answer(v_r.id, 're_fixture_wd1', 'succeeded', null, v_today);
  select * into v_n from club_event_credit_notes where refund_id = v_r.id;
  select * into v_rc from club_event_receipts where payment_id = v_m.id order by version desc limit 1;
  if v_n.number <> v_m.ref || '-C1' or v_n.amount_cents <> 1571 or v_n.tax_cents <> 181 or v_n.fee_cents <> 71 or v_n.fee_tax_cents <> 8
     or v_n.stands_paid_cents <> 11517
     or v_rc.version <> 2 or v_rc.total_cents <> 11517 or (v_rc.body->>'children')::int <> 2 or (v_rc.body->>'adults')::int <> 2
     or (v_rc.body->>'ticketsTaxCents')::int <> 1265 or (v_rc.body->>'feeCents')::int <> 517 or (v_rc.body->>'feeTaxCents')::int <> 60
     or (select status from online_payments where id = v_pay) <> 'partly_refunded'
     or (select state from club_event_withdraw_requests where id = v_q) <> 'approved' then
    raise exception 'CLUB EVENT WITHDRAW FIXTURE FAIL 1c: the note % % and receipt % %', v_n.amount_cents, v_n.tax_cents, v_rc.total_cents, v_rc.body;
  end if;
  v_ok := v_ok + 1;

  -- ── 2 · order A: the rest by a request that names everyone still on the sign-up ──
  v_total := v_total + 1;
  select array_agg(id) into v_ids from club_event_signup_people where signup_id = v_s and coming;
  v_q := club_event_withdraw_ask(v_org, v_s, 0, v_ids);
  if not (select everyone from club_event_withdraw_requests where id = v_q) then raise exception 'CLUB EVENT WITHDRAW FIXTURE FAIL 2a: everyone'; end if;
  v_res := club_event_withdraw_answer(v_org, v_q, true, false, null, 'Fixture Owner');
  select * into v_r from club_event_refunds where id = (v_res->>'refundId')::uuid;
  perform club_event_refund_answer(v_r.id, 're_fixture_wd2', 'succeeded', null, v_today);
  select * into v_r from club_event_refunds where id = v_r.id;
  select sum(tickets_tax_cents), sum(fee_tax_cents) into v_tt, v_ft from club_event_refunds where payment_id = v_m.id and status = 'succeeded';
  if v_r.reason <> 'take_off' or v_r.amount_cents <> 11517 or v_r.fee_back_cents <> 517 or v_tt <> 1438 or v_ft <> 68
     or (select state from club_event_signups where id = v_s) <> 'taken_off'
     or not exists (select 1 from club_event_signup_people where signup_id = v_s and first_name = 'Daniel')
     or (select fee_ticked from club_event_withdraw_requests where id = v_q) is not true
     or (select total_cents from club_event_receipts where payment_id = v_m.id order by version desc limit 1) <> 0
     or (select status from online_payments where id = v_pay) <> 'refunded' then
    raise exception 'CLUB EVENT WITHDRAW FIXTURE FAIL 2b: order A ends % %, refund % %', v_tt, v_ft, v_r.reason, v_r.amount_cents;
  end if;
  v_ok := v_ok + 1;

  -- ── 3 · order B: four with the fee, then Kemi alone (the whole request) ──
  v_total := v_total + 1;
  v_s := club_event_signup_place(v_org, v_ev, 'WDRW0003', v_contact, v_five, '[]'::jsonb, v_card);
  select * into v_m from club_event_payments where signup_id = v_s;
  v_pay := club_event_online_open(gen_random_uuid(), v_org, v_m.id, 'acct_fixture', 'x', null, 1.78, 3.5, 1.5, false, 'cs_fixture_wd_3');
  perform club_event_online_land(v_pay, now(), 'pi_fixture_wd3', 'ch_fixture_wd3', 'visa', '4242');
  select array_agg(id) into v_ids from club_event_signup_people where signup_id = v_s and first_name <> 'Kemi';
  v_q := club_event_withdraw_ask(v_org, v_s, 0, v_ids);
  v_res := club_event_withdraw_answer(v_org, v_q, true, true, null, 'Fixture Owner');
  perform club_event_refund_answer((v_res->>'refundId')::uuid, 're_fixture_wd3a', 'succeeded', null, v_today);
  select * into v_r from club_event_refunds where id = (v_res->>'refundId')::uuid;
  -- 11000 of 12500: fee share round(588 x 110/125) = 517 (517.44), its tax round(517 x 68/588) = 60
  if v_r.tickets_cents <> 11000 or v_r.fee_back_cents <> 517 or v_r.fee_tax_cents <> 60 or v_r.tickets_tax_cents <> 1265 then
    raise exception 'CLUB EVENT WITHDRAW FIXTURE FAIL 3a: four people % % % %', v_r.tickets_cents, v_r.fee_back_cents, v_r.tickets_tax_cents, v_r.fee_tax_cents;
  end if;
  select array_agg(id) into v_ids from club_event_signup_people where signup_id = v_s and coming;
  v_q := club_event_withdraw_ask(v_org, v_s, 0, v_ids);
  v_res := club_event_withdraw_answer(v_org, v_q, true, false, null, 'Fixture Owner');
  perform club_event_refund_answer((v_res->>'refundId')::uuid, 're_fixture_wd3b', 'succeeded', null, v_today);
  select sum(tickets_tax_cents), sum(fee_tax_cents), sum(fee_back_cents) into v_tt, v_ft, n from club_event_refunds where payment_id = v_m.id and status = 'succeeded';
  if v_tt <> 1438 or v_ft <> 68 or n <> 588
     or (select count(*) from club_event_credit_notes where payment_id = v_m.id and cancelled_at is null) <> 2 then
    raise exception 'CLUB EVENT WITHDRAW FIXTURE FAIL 3b: order B ends % % fee %', v_tt, v_ft, n;
  end if;
  v_ok := v_ok + 1;

  -- ── 4 · a take-off after a withdrawal with the fee not ticked ──
  v_total := v_total + 1;
  v_s := club_event_signup_place(v_org, v_ev, 'WDRW0004', v_contact, v_five, '[]'::jsonb, v_card);
  select * into v_m from club_event_payments where signup_id = v_s;
  v_pay := club_event_online_open(gen_random_uuid(), v_org, v_m.id, 'acct_fixture', 'x', null, 1.78, 3.5, 1.5, false, 'cs_fixture_wd_4');
  perform club_event_online_land(v_pay, now(), 'pi_fixture_wd4', 'ch_fixture_wd4', 'visa', '4242');
  select id into v_k from club_event_signup_people where signup_id = v_s and first_name = 'Kemi';
  v_q := club_event_withdraw_ask(v_org, v_s, 0, array[v_k]);
  v_res := club_event_withdraw_answer(v_org, v_q, true, false, null, 'Fixture Owner');
  perform club_event_refund_answer((v_res->>'refundId')::uuid, 're_fixture_wd4a', 'succeeded', null, v_today);
  select * into v_rc from club_event_receipts where payment_id = v_m.id order by version desc limit 1;
  if (v_res->>'amountCents')::int <> 1500 or v_rc.total_cents <> 11588 or (v_rc.body->>'ticketsTaxCents')::int <> 1265
     or (v_rc.body->>'feeTaxCents')::int <> 68 or (v_rc.body->>'feeCents')::int <> 588
     or (select fee_ticked from club_event_withdraw_requests where id = v_q) then
    raise exception 'CLUB EVENT WITHDRAW FIXTURE FAIL 4a: Kemi without the fee %', v_rc.body;
  end if;
  v_res := club_event_refund_take_off(v_org, v_s, null, 'Fixture Owner');
  select * into v_r from club_event_refunds where id = (v_res->>'refundId')::uuid;
  if v_r.amount_cents <> 11588 or v_r.fee_back_cents <> 588 or v_r.fee_tax_cents <> 68 or v_r.tickets_tax_cents <> 1265 then
    raise exception 'CLUB EVENT WITHDRAW FIXTURE FAIL 4b: the take-off after % % %', v_r.amount_cents, v_r.fee_back_cents, v_r.tickets_tax_cents;
  end if;
  perform club_event_refund_answer(v_r.id, 're_fixture_wd4b', 'succeeded', null, v_today);
  v_ok := v_ok + 1;

  -- ── 5 · a dashboard part refund, then a withdrawal ──
  v_total := v_total + 1;
  v_s := club_event_signup_place(v_org, v_ev, 'WDRW0005', v_contact, v_five, '[]'::jsonb, v_card);
  select * into v_m from club_event_payments where signup_id = v_s;
  v_pay := club_event_online_open(gen_random_uuid(), v_org, v_m.id, 'acct_fixture', 'x', null, 1.78, 3.5, 1.5, false, 'cs_fixture_wd_5');
  perform club_event_online_land(v_pay, now(), 'pi_fixture_wd5', 'ch_fixture_wd5', 'visa', '4242');
  v_res := club_event_refund_from_stripe(v_pay, 're_fixture_wd5_dash', 5000, 'succeeded');
  perform club_event_refund_answer((v_res->>'refundId')::uuid, 're_fixture_wd5_dash', 'succeeded', null, v_today);
  select * into v_r from club_event_refunds where id = (v_res->>'refundId')::uuid;
  select * into v_rc from club_event_receipts where payment_id = v_m.id order by version desc limit 1;
  if v_r.whole or v_r.tax_back_cents <> 575
     or (select tax_cents from club_event_credit_notes where refund_id = v_r.id) <> 575
     or (select stands_paid_cents from club_event_credit_notes where refund_id = v_r.id) <> 8088
     or v_rc.total_cents <> 8088 or (v_rc.body->>'ticketsTaxCents')::int <> 863 or (v_rc.body->>'feeTaxCents')::int <> 68
     or (v_rc.body->>'children')::int <> 3 or jsonb_array_length(v_rc.body->'rows') <> 1
     or (v_rc.body->'rows'->0->>'taxCents')::int <> 575 or (v_rc.body->'rows'->0->>'noteSeq')::int <> 1 then
    raise exception 'CLUB EVENT WITHDRAW FIXTURE FAIL 5a: the dashboard part %', v_rc.body;
  end if;
  select id into v_k from club_event_signup_people where signup_id = v_s and first_name = 'Kemi';
  v_q := club_event_withdraw_ask(v_org, v_s, 0, array[v_k]);
  select * into v_x from club_event_withdraw_quote(v_q, false);
  if v_x.already <> 5000 or v_x.tickets <> 1500 or v_x.tickets_tax <> 173 then
    raise exception 'CLUB EVENT WITHDRAW FIXTURE FAIL 5b: the quote after Stripe % % %', v_x.already, v_x.tickets, v_x.tickets_tax;
  end if;
  v_res := club_event_withdraw_answer(v_org, v_q, true, false, null, 'Fixture Owner');
  -- a withdrawal still going back refuses a refund in Stripe's dashboard (the money would go twice)
  if (club_event_refund_from_stripe(v_pay, 're_fixture_wd5_dash2', 100, 'succeeded')->>'why') <> 'already_refunding' then
    raise exception 'CLUB EVENT WITHDRAW FIXTURE FAIL 5c: a dashboard refund booked while a withdrawal was going back';
  end if;
  perform club_event_refund_answer((v_res->>'refundId')::uuid, 're_fixture_wd5_kemi', 'succeeded', null, v_today);
  v_res := club_event_refund_take_off(v_org, v_s, null, 'Fixture Owner');
  if (select amount_cents from club_event_refunds where id = (v_res->>'refundId')::uuid) <> 6588 then
    raise exception 'CLUB EVENT WITHDRAW FIXTURE FAIL 5d: the take-off sends only what is left (%)', (select amount_cents from club_event_refunds where id = (v_res->>'refundId')::uuid);
  end if;
  v_ok := v_ok + 1;

  -- ── 6 · a fee-only refund; then nothing left ──
  v_total := v_total + 1;
  v_s := club_event_signup_place(v_org, v_ev, 'WDRW0006', v_contact, v_five, '[]'::jsonb, v_card);
  select * into v_m from club_event_payments where signup_id = v_s;
  v_pay := club_event_online_open(gen_random_uuid(), v_org, v_m.id, 'acct_fixture', 'x', null, 1.78, 3.5, 1.5, false, 'cs_fixture_wd_6');
  perform club_event_online_land(v_pay, now(), 'pi_fixture_wd6', 'ch_fixture_wd6', 'visa', '4242');
  v_res := club_event_refund_from_stripe(v_pay, 're_fixture_wd6_dash', 13017, 'succeeded');   -- all but 71 cents of the fee
  perform club_event_refund_answer((v_res->>'refundId')::uuid, 're_fixture_wd6_dash', 'succeeded', null, v_today);
  select id into v_k from club_event_signup_people where signup_id = v_s and first_name = 'Kemi';
  v_q := club_event_withdraw_ask(v_org, v_s, 0, array[v_k]);
  select * into v_x from club_event_withdraw_quote(v_q, true);
  if v_x.tickets <> 0 or v_x.fee <> 71 then
    raise exception 'CLUB EVENT WITHDRAW FIXTURE FAIL 6a: never more than what is left: tickets %, fee %', v_x.tickets, v_x.fee;
  end if;
  v_res := club_event_withdraw_answer(v_org, v_q, true, true, null, 'Fixture Owner');
  perform club_event_refund_answer((v_res->>'refundId')::uuid, 're_fixture_wd6_fee', 'succeeded', null, v_today);
  select * into v_n from club_event_credit_notes where refund_id = (v_res->>'refundId')::uuid;
  if v_n.amount_cents <> 71 or v_n.tax_cents <> 8 or v_n.fee_cents <> 71 or v_n.stands_paid_cents <> 0 then
    raise exception 'CLUB EVENT WITHDRAW FIXTURE FAIL 6b: the fee-only note % %', v_n.amount_cents, v_n.tax_cents;
  end if;
  v_res := club_event_refund_take_off(v_org, v_s, null, 'Fixture Owner');
  if v_res->>'status' <> 'nothing' or (v_res->>'refundId') is not null
     or (select state from club_event_signups where id = v_s) <> 'taken_off'
     or (select count(*) from club_event_refunds where payment_id = v_m.id) <> 2 then
    raise exception 'CLUB EVENT WITHDRAW FIXTURE FAIL 6c: a take-off with nothing left %', v_res;
  end if;
  v_ok := v_ok + 1;

  -- ── 7 · a recorded part refund (Priya; Maya off) ──
  v_total := v_total + 1;
  v_s := club_event_signup_place(v_org, v_ev, 'WDRW0007', '{"name":"Priya Fixture","email":"priya.fixture@example.com"}', v_two, '[]'::jsonb, v_paid);
  select * into v_m from club_event_payments where signup_id = v_s;
  perform club_event_payment_received(v_org, v_m.id, v_today, 'etransfer', null, null, 'Fixture Treasurer');
  select id into v_k from club_event_signup_people where signup_id = v_s and first_name = 'Maya';
  v_q := club_event_withdraw_ask(v_org, v_s, 0, array[v_k]);
  v_res := club_event_withdraw_answer(v_org, v_q, true, true, null, 'Fixture Owner');
  select * into v_r from club_event_refunds where id = (v_res->>'refundId')::uuid;
  if v_r.status <> 'by_hand' or v_r.amount_cents <> 1500 or v_r.fee_back_cents <> 0 or v_r.tickets_tax_cents <> 173
     or exists (select 1 from club_event_receipts where payment_id = v_m.id) then
    raise exception 'CLUB EVENT WITHDRAW FIXTURE FAIL 7a: Refund by hand for the part % %', v_r.status, v_r.amount_cents;
  end if;
  perform club_event_refund_marked(v_org, v_r.id, v_today, 'etransfer', null, 'Fixture Treasurer');
  select * into v_r from club_event_refunds where id = v_r.id;
  select * into v_rc from club_event_receipts where payment_id = v_m.id order by version desc limit 1;
  if (select amount from accounting_entries where id = v_r.tickets_entry_id) <> 13.27
     or (select amount from accounting_entries where id = v_r.tax_entry_id) <> 1.73
     or (select number from club_event_credit_notes where refund_id = v_r.id) <> v_m.ref || '-C1'
     or v_rc.total_cents <> 4000 or (v_rc.body->>'ticketsTaxCents')::int <> 460 or (v_rc.body->>'adults')::int <> 1
     or (v_rc.body->>'children')::int <> 0 or (v_rc.body->>'feeCents')::int <> 0
     or (select state from club_event_signups where id = v_s) <> 'coming' then
    raise exception 'CLUB EVENT WITHDRAW FIXTURE FAIL 7b: Mark refunded on the part %', v_rc.body;
  end if;
  v_ok := v_ok + 1;

  -- ── 8 · a bank-rail withdrawal ──
  v_total := v_total + 1;
  v_s := club_event_signup_place(v_org, v_ev, 'WDRW0008', v_contact, v_five, '[]'::jsonb,
    '{"taxRateBp": 1300, "taxName": "HST", "rail": "bank_debit", "feePayer": "family", "feeCents": 588, "expectCharge": 13088, "expectTotal": 12500, "expectTax": 1438}'::jsonb);
  select * into v_m from club_event_payments where signup_id = v_s;
  v_pay := club_event_online_open(gen_random_uuid(), v_org, v_m.id, 'acct_fixture', 'x', null, 1.20, 2.5, 1.0, false, 'cs_fixture_wd_8');
  perform online_payment_clearing(v_pay, 'pi_fixture_wd8', '6789');
  perform club_event_online_clearing(v_pay);
  select id into v_k from club_event_signup_people where signup_id = v_s and first_name = 'Kemi';
  begin
    perform club_event_withdraw_ask(v_org, v_s, 0, array[v_k]);
    raise exception 'CLUB EVENT WITHDRAW FIXTURE FAIL 8a: a debit still clearing has no door';
  exception when sqlstate 'ES046' then null; end;
  perform club_event_online_land(v_pay, now(), 'pi_fixture_wd8', 'ch_fixture_wd8', null, null);
  v_q := club_event_withdraw_ask(v_org, v_s, 0, array[v_k]);
  v_res := club_event_withdraw_answer(v_org, v_q, true, false, null, 'Fixture Owner');
  if v_res->>'status' <> 'pending' or v_res->>'rail' <> 'bank_debit' or (v_res->>'amountCents')::int <> 1500 then
    raise exception 'CLUB EVENT WITHDRAW FIXTURE FAIL 8b: back on the bank %', v_res;
  end if;
  v_ok := v_ok + 1;

  -- ── 9 · Exempt: no credit note ──
  v_total := v_total + 1;
  insert into club_events (org_id, name, kind, starts_on, ends_on, all_day, start_time, location, shown_to, signups_on, signup_spots,
                           price_kind, price_adult_cents, price_child_cents, tax_class, hold_days, how_to_pay)
  values (v_org, 'Withdraw fixture exempt', 'banquet', v_today + 30, v_today + 30, false, '18:00', 'Fixture hall', 'everyone', true, 40,
          'adult_child', 4000, 1500, 'exempt', 7, 'E-transfer to the treasurer.')
  returning id into v_ex;
  v_s := club_event_signup_place(v_org, v_ex, 'WDRW0009', v_contact, v_five, '[]'::jsonb, '{"taxRateBp": 1300, "taxName": "HST", "rail": "card", "feePayer": "family", "feeCents": 588, "expectCharge": 13088, "expectTotal": 12500, "expectTax": 0}'::jsonb);
  select * into v_m from club_event_payments where signup_id = v_s;
  v_pay := club_event_online_open(gen_random_uuid(), v_org, v_m.id, 'acct_fixture', 'x', null, 1.78, 3.5, 1.5, false, 'cs_fixture_wd_9');
  perform club_event_online_land(v_pay, now(), 'pi_fixture_wd9', 'ch_fixture_wd9', 'visa', '4242');
  select id into v_k from club_event_signup_people where signup_id = v_s and first_name = 'Kemi';
  v_q := club_event_withdraw_ask(v_org, v_s, 0, array[v_k]);
  v_res := club_event_withdraw_answer(v_org, v_q, true, true, null, 'Fixture Owner');
  perform club_event_refund_answer((v_res->>'refundId')::uuid, 're_fixture_wd9', 'succeeded', null, v_today);
  if exists (select 1 from club_event_credit_notes where payment_id = v_m.id)
     or (select tax_back_cents from club_event_refunds where id = (v_res->>'refundId')::uuid) <> 0
     or (select (body->>'ticketsTaxCents')::int from club_event_receipts where payment_id = v_m.id order by version desc limit 1) <> 0 then
    raise exception 'CLUB EVENT WITHDRAW FIXTURE FAIL 9: an exempt refund wrote a note or tax';
  end if;
  v_ok := v_ok + 1;

  -- ── 13 · no undo of Mark received under a withdrawal's refund ──
  v_total := v_total + 1;
  v_s := club_event_signup_place(v_org, v_ev, 'WDRW0013', '{"name":"Priya Fixture","email":"priya.fixture@example.com"}', v_two, '[]'::jsonb, v_paid);
  select * into v_m from club_event_payments where signup_id = v_s;
  perform club_event_payment_received(v_org, v_m.id, v_today, 'etransfer', null, null, 'Fixture Treasurer');
  select id into v_k from club_event_signup_people where signup_id = v_s and first_name = 'Maya';
  v_q := club_event_withdraw_ask(v_org, v_s, 0, array[v_k]);
  perform club_event_withdraw_answer(v_org, v_q, true, false, null, 'Fixture Owner');   -- Refund by hand, not yet marked
  begin
    perform club_event_payment_undo(v_org, v_m.id, null, 'Fixture Treasurer');
    raise exception 'CLUB EVENT WITHDRAW FIXTURE FAIL 13: Mark received undone under a withdrawal refund';
  exception when sqlstate 'ES045' then null; end;
  if (select state from club_event_payments where id = v_m.id) <> 'paid' then
    raise exception 'CLUB EVENT WITHDRAW FIXTURE FAIL 13: the payment left paid';
  end if;
  v_ok := v_ok + 1;

  -- ── 14 · a yes after the payment was taken back ──
  v_total := v_total + 1;
  v_s := club_event_signup_place(v_org, v_ev, 'WDRW0014', v_contact, v_five, '[]'::jsonb, v_card);
  select * into v_m from club_event_payments where signup_id = v_s;
  v_pay := club_event_online_open(gen_random_uuid(), v_org, v_m.id, 'acct_fixture', 'x', null, 1.78, 3.5, 1.5, false, 'cs_fixture_wd_14');
  perform club_event_online_land(v_pay, now(), 'pi_fixture_wd14', 'ch_fixture_wd14', 'visa', '4242');
  select id into v_k from club_event_signup_people where signup_id = v_s and first_name = 'Kemi';
  v_q := club_event_withdraw_ask(v_org, v_s, 0, array[v_k]);
  perform online_payment_reverse(v_pay, 'dp_fixture_wd_14', null, null);   -- the bank takes the debit back after the ask
  begin
    perform club_event_withdraw_answer(v_org, v_q, true, false, null, 'Fixture Owner');
    raise exception 'CLUB EVENT WITHDRAW FIXTURE FAIL 14a: a yes on a payment taken back';
  exception when sqlstate 'ES050' then null; end;
  if exists (select 1 from club_event_refunds where payment_id = v_m.id)
     or not (select coming from club_event_signup_people where id = v_k)
     or (select state from club_event_withdraw_requests where id = v_q) <> 'open' then
    raise exception 'CLUB EVENT WITHDRAW FIXTURE FAIL 14b: the refused yes left something behind';
  end if;
  v_res := club_event_withdraw_answer(v_org, v_q, false, false, null, 'Fixture Owner');
  if (select state from club_event_withdraw_requests where id = v_q) <> 'declined' then
    raise exception 'CLUB EVENT WITHDRAW FIXTURE FAIL 14c: the no did not close the request';
  end if;
  v_ok := v_ok + 1;

  -- ── 10 · a no, and the guards ──
  v_total := v_total + 1;
  v_s := club_event_signup_place(v_org, v_ev, 'WDRW0010', v_contact, v_five, '[]'::jsonb, v_card);
  select * into v_m from club_event_payments where signup_id = v_s;
  v_pay := club_event_online_open(gen_random_uuid(), v_org, v_m.id, 'acct_fixture', 'x', null, 1.78, 3.5, 1.5, false, 'cs_fixture_wd_10');
  perform club_event_online_land(v_pay, now(), 'pi_fixture_wd10', 'ch_fixture_wd10', 'visa', '4242');
  select id into v_k from club_event_signup_people where signup_id = v_s and first_name = 'Kemi';
  v_q := club_event_withdraw_ask(v_org, v_s, 0, array[v_k]);
  begin
    perform club_event_withdraw_ask(v_org, v_s, 0, array[(select id from club_event_signup_people where signup_id = v_s and first_name = 'Ada')]);
    raise exception 'CLUB EVENT WITHDRAW FIXTURE FAIL 10a: two open requests';
  exception when sqlstate 'ES047' then null; end;
  v_res := club_event_withdraw_answer(v_org, v_q, false, false, null, 'Fixture Owner');
  if v_res->>'answer' <> 'no' or (select state from club_event_withdraw_requests where id = v_q) <> 'declined'
     or not (select coming from club_event_signup_people where id = v_k)
     or exists (select 1 from club_event_refunds where payment_id = v_m.id) then
    raise exception 'CLUB EVENT WITHDRAW FIXTURE FAIL 10b: the no %', v_res;
  end if;
  begin
    perform club_event_withdraw_answer(v_org, v_q, true, false, null, 'Fixture Owner');
    raise exception 'CLUB EVENT WITHDRAW FIXTURE FAIL 10c: answered twice';
  exception when sqlstate 'ES048' then null; end;
  begin
    perform club_event_withdraw_ask(v_org, v_s, 0, array[v_k]);
    raise exception 'CLUB EVENT WITHDRAW FIXTURE FAIL 10d: asked again for a person the club said no for';
  exception when sqlstate 'ES046' then null; end;
  v_q := club_event_withdraw_ask(v_org, v_s, 0, array[(select id from club_event_signup_people where signup_id = v_s and first_name = 'Ada')]);
  v_res := club_event_withdraw_answer(v_org, v_q, true, false, null, 'Fixture Owner');   -- pending at Stripe
  v_q := club_event_withdraw_ask(v_org, v_s, 0, array[(select id from club_event_signup_people where signup_id = v_s and first_name = 'Tobi')]);
  begin
    perform club_event_withdraw_answer(v_org, v_q, true, false, null, 'Fixture Owner');
    raise exception 'CLUB EVENT WITHDRAW FIXTURE FAIL 10e: a second yes while a refund is on its way';
  exception when sqlstate 'ES049' then null; end;
  v_ok := v_ok + 1;

  -- ── 11 · a cancel closes the open request and refunds everything left ──
  v_total := v_total + 1;
  v_res := club_event_paid_cancel(v_org, v_ev, null, 'Fixture Owner');
  if (select state from club_event_withdraw_requests where id = v_q) <> 'closed'
     or (select closed_by from club_event_withdraw_requests where id = v_q) <> 'cancel'
     or (select amount_cents from club_event_refunds where payment_id = v_m.id and reason = 'cancel') <> 13088 - 1500 then
    raise exception 'CLUB EVENT WITHDRAW FIXTURE FAIL 11: the cancel %', (select amount_cents from club_event_refunds where payment_id = v_m.id and reason = 'cancel');
  end if;
  v_ok := v_ok + 1;

  -- ── 12 · counts only ──
  v_total := v_total + 1;
  if exists (select 1 from club_event_receipts r join club_event_payments m on m.id = r.payment_id
              -- mig 592: the body's `event` carries the venue's words (a place, never a person), here "Fixture hall"
              where m.event_id in (v_ev, v_ex) and ((r.body - 'event')::text ~* '(Daniel|Kemi|Ngozi|Maya|Priya|Fixture)')) then
    raise exception 'CLUB EVENT WITHDRAW FIXTURE FAIL 12: a receipt version names a person';
  end if;
  v_ok := v_ok + 1;

  raise exception 'CLUB EVENT WITHDRAW FIXTURE OK: %/%', v_ok, v_total;
end $fixture$;
