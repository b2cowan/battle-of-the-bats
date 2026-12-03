-- club-event-refund-fixture.sql — Board Ready Stage 5 Part 4, Session 4A (mig 584): money goes back on a club event.
-- (Build prompt docs/projects/active/BOARD_READY_STAGE5_P4_BUILD_PROMPT.md "Session 4"; rulings 4A-1 to 4A-13 in BOARD_READY_PLAN.md;
-- /accounting 4A §1 books table and §3 credit note.)
--
-- DEV ONLY. Run:  node scripts/db-query.mjs --dev -f tests/sql/club-event-refund-fixture.sql
-- ONE DO block that ENDS BY RAISING: 'CLUB EVENT REFUND FIXTURE OK: n/n' on success, 'CLUB EVENT REFUND FIXTURE FAIL …' at the
-- first broken rule. Either way the raise rolls back every row it wrote.
--
--   1. Refund and take off, card (family pays the fee, taxable): pending keeps nothing booked and the names until Stripe accepts;
--      accepted, the names go and the payer stays; succeeded, Refunded $110.62, Processing fee refunded $5.20, HST back $15.06 with
--      credit note {ref}-C1 — the book nets -$5.88 (the fee stays the club's); the note is $130.88 with $15.06; our fee untouched;
--   2. Refund and take off, recorded: the names go now and it waits on Refund by hand, nothing booked; Mark refunded books
--      $110.62 + $14.38 dated the day said, its credit note; the book nets $0; a second mark, or a day before it was paid, refused;
--   3. a refund Stripe made then failed: its lines voided, its note cancelled (number kept), Refund by hand;
--   4. Cancel: card (refund opened), recorded paid (Refund by hand, the sign-up stands), held (ended), clearing bank debit
--      (waiting, stands), still on the card page (left alone); the event reads cancelled; a card refund Stripe refused stands
--      again on Refund by hand; the waiting debit lands as paid and its club refund opens (never the late path);
--   5. the plain cancel (older code, staging) is still refused while a paid sign-up has no refund (ES022);
--   6. Put it back: a standing paid sign-up's Refund by hand is voided; an ended one stays ended;
--   7. a whole refund in Stripe's dashboard ends the sign-up with its note; a part one books tickets first, with its own note
--      since mig 589 (4B ruling 7);
--   8. Payment taken back: the club takes it off with nothing to refund; another is received again by hand (fresh lines), and its
--      undo puts it back to taken back;
--   9. Mark received's undo is refused once a refund began (ES045); Mark refunded refused while Stripe has one under way (ES042);
--   7b. the rest of a charge refunded in two dashboard parts books exactly the whole (tickets first, tax cumulative, the note 1046);
--   7c. a lost dispute on a charge the club already refunded in full writes nothing (no second reversal, no extra cost);
--  11. a refund that failed and was then marked by hand writes the exempt fee's cost line once (void on the failure);
--  10. no refund line names a person.
do $fixture$
declare
  v_org uuid; v_ev uuid; v_ev2 uuid; v_ev3 uuid; v_s6 uuid; v_pay6 uuid; v_n_before int; v_s uuid; v_s2 uuid; v_s3 uuid; v_s4 uuid; v_s5 uuid;
  v_m public.club_event_payments%rowtype; v_r public.club_event_refunds%rowtype; v_n public.club_event_credit_notes%rowtype;
  v_ok int := 0; v_total int := 0; v_amt numeric; v_res jsonb; v_pay uuid; v_pay4 uuid; v_ref text;
  v_today date := (now() at time zone 'America/Toronto')::date;
  v_two jsonb := '[{"firstName":"Ada","lastName":"Fixture","child":false},{"firstName":"Cy","lastName":"Fixture","child":true}]';
  v_people5 jsonb := '[{"firstName":"Ada","lastName":"O","child":false},{"firstName":"Bo","lastName":"O","child":false},{"firstName":"Cy","lastName":"O","child":true},{"firstName":"Di","lastName":"O","child":true},{"firstName":"Ed","lastName":"O","child":true}]';
  v_contact jsonb := '{"name":"Pat Fixture","email":"pat.fixture@example.com"}';
  v_paid jsonb := '{"taxRateBp": 1300, "taxName": "HST"}';
  v_card jsonb := '{"taxRateBp": 1300, "taxName": "HST", "rail": "card", "feePayer": "family", "feeCents": 588, "expectCharge": 13088, "expectTotal": 12500, "expectTax": 1438}';
begin
  select e.org_id into v_org from club_events e group by e.org_id order by count(*) desc limit 1;
  if v_org is null then raise exception 'CLUB EVENT REFUND FIXTURE FAIL: no club with events on dev'; end if;
  insert into club_refund_policies (org_id, policy) values (v_org, 'Full refund up to 14 days before.')
  on conflict (org_id) do update set policy = excluded.policy;
  insert into club_sponsorship_settings (org_id, gst_hst_registered, gst_hst_number, gst_hst_registered_from)
  values (v_org, true, '812345678RT0001', v_today - 1)
  on conflict (org_id) do update set gst_hst_registered = true, gst_hst_number = '812345678RT0001', gst_hst_registered_from = v_today - 1;
  insert into club_events (org_id, name, kind, starts_on, ends_on, all_day, start_time, location, shown_to, signups_on, signup_spots,
                           price_kind, price_adult_cents, price_child_cents, tax_class, hold_days, how_to_pay)
  values (v_org, 'Refund fixture banquet', 'banquet', v_today + 30, v_today + 30, false, '18:00', 'Fixture hall', 'everyone', true, 60,
          'adult_child', 4000, 1500, 'taxable', 7, 'E-transfer to the treasurer.')
  returning id into v_ev;

  -- ── 1 · Refund and take off, card ──
  v_total := v_total + 1;
  v_s := club_event_signup_place(v_org, v_ev, 'RFND0001', v_contact, v_people5, '[]'::jsonb, v_card);
  select * into v_m from club_event_payments where signup_id = v_s;
  v_pay := club_event_online_open(gen_random_uuid(), v_org, v_m.id, 'acct_fixture', 'Refund fixture banquet: 2 adults, 3 children',
    'pat.fixture@example.com', 1.78, 3.5, 1.5, false, 'cs_fixture_refund_1');
  perform club_event_online_land(v_pay, now(), 'pi_fixture_r1', 'ch_fixture_r1', 'visa', '4242');
  v_res := club_event_refund_take_off(v_org, v_s, null, 'Fixture Owner');
  select * into v_r from club_event_refunds where id = (v_res->>'refundId')::uuid;
  if v_r.status <> 'pending' or v_r.rail <> 'card' or v_r.amount_cents <> 13088 or v_r.reason <> 'take_off' or v_r.started_by_name <> 'Fixture Owner'
     or (select state from club_event_signups where id = v_s) <> 'coming'
     or exists (select 1 from accounting_entries where id in (v_r.tickets_entry_id, v_r.tax_entry_id)) then
    raise exception 'CLUB EVENT REFUND FIXTURE FAIL 1a: the press %', v_res;
  end if;
  if not (club_event_refund_take_off(v_org, v_s, null, 'Fixture Owner')->>'already')::boolean then
    raise exception 'CLUB EVENT REFUND FIXTURE FAIL 1b: a second press opened a second refund';
  end if;
  v_res := club_event_refund_answer(v_r.id, 're_fixture_1', 'pending', null, v_today);
  select * into v_m from club_event_payments where id = v_m.id;
  -- Mig 586 (ruling 3 of 2026-12-02): the names stay until the clean-up; the answers go now.
  if (select state from club_event_signups where id = v_s) <> 'taken_off'
     or not exists (select 1 from club_event_signup_people where signup_id = v_s)
     or (select submission_id from club_event_signups where id = v_s) is not null
     or v_m.contact_email is null then
    raise exception 'CLUB EVENT REFUND FIXTURE FAIL 1c: accepted, the answers go, the names and the payer stay';
  end if;
  v_res := club_event_refund_answer(v_r.id, 're_fixture_1', 'succeeded', null, v_today);
  select * into v_r from club_event_refunds where id = v_r.id;
  select * into v_n from club_event_credit_notes where refund_id = v_r.id;
  if v_r.status <> 'succeeded' or (select amount from accounting_entries where id = v_r.tickets_entry_id) <> 110.62
     or (select amount from accounting_entries where id = v_r.fee_entry_id) <> 5.20
     or (select amount from accounting_entries where id = v_r.tax_entry_id) <> 15.06
     or (select entry_type from accounting_entries where id = v_r.tickets_entry_id) <> 'expense'
     or (select description from accounting_entries where id = v_r.tax_entry_id) not like '%credit note ' || v_m.ref || '-C1'
     or v_r.fee_returned_cents is not null then
    raise exception 'CLUB EVENT REFUND FIXTURE FAIL 1d: the refund lines';
  end if;
  select coalesce(sum(case when entry_type = 'income' then amount else -amount end), 0) into v_amt
    from accounting_entries where source_module = 'club_event' and source_entity_id = v_m.id and status = 'posted';
  if v_amt <> -5.88 then raise exception 'CLUB EVENT REFUND FIXTURE FAIL 1e: after the refund the book nets %, not -5.88', v_amt; end if;
  if v_n.number <> v_m.ref || '-C1' or v_n.amount_cents <> 13088 or v_n.tax_cents <> 1506 or v_n.fee_cents <> 588 or v_n.fee_tax_cents <> 68
     or v_n.tax_number <> v_m.tax_number or v_n.payer_name <> 'Pat Fixture' or v_n.stands_paid_cents <> 0 or v_n.issued_on <> v_today
     or (select status from online_payments where id = v_pay) <> 'refunded' then
    raise exception 'CLUB EVENT REFUND FIXTURE FAIL 1f: the credit note % % % %', v_n.number, v_n.amount_cents, v_n.tax_cents, v_n.stands_paid_cents;
  end if;
  if not (club_event_refund_answer(v_r.id, 're_fixture_1', 'succeeded', null, v_today)->>'already')::boolean
     or (select count(*) from club_event_credit_notes where payment_id = v_m.id) <> 1 then
    raise exception 'CLUB EVENT REFUND FIXTURE FAIL 1g: a replay booked twice';
  end if;
  v_ok := v_ok + 1;

  -- ── 3 · Stripe made it, then it failed (the same refund) ──
  v_total := v_total + 1;
  v_res := club_event_refund_answer(v_r.id, 're_fixture_1', 'failed', 'expired_or_canceled_card', v_today);
  select * into v_r from club_event_refunds where id = v_r.id;
  if v_r.status <> 'by_hand' or not (v_res->>'undone')::boolean or v_r.failure_reason <> 'expired_or_canceled_card'
     or (select count(*) from accounting_entries where source_entity_id = v_m.id and status = 'void' and description like 'Refunded · %') <> 1
     or (select cancelled_at from club_event_credit_notes where refund_id = v_r.id) is null
     or (select status from online_payments where id = v_pay) <> 'paid' then
    raise exception 'CLUB EVENT REFUND FIXTURE FAIL 3a: a failed refund %', v_res;
  end if;
  select coalesce(sum(case when entry_type = 'income' then amount else -amount end), 0) into v_amt
    from accounting_entries where source_module = 'club_event' and source_entity_id = v_m.id and status = 'posted';
  if v_amt <> 125.00 then raise exception 'CLUB EVENT REFUND FIXTURE FAIL 3b: after the failure the book nets %, not 125.00', v_amt; end if;
  -- the club sends it another way; the second note is C2, the first's number never reused
  perform club_event_refund_marked(v_org, v_r.id, v_today, 'etransfer', null, 'Fixture Treasurer');
  if (select number from club_event_credit_notes where refund_id = v_r.id and cancelled_at is null) <> v_m.ref || '-C2'
     or (select count(*) from club_event_credit_notes where payment_id = v_m.id) <> 2
     or (select status from club_event_refunds where id = v_r.id) <> 'succeeded' then
    raise exception 'CLUB EVENT REFUND FIXTURE FAIL 3c: marked refunded after a failure, the next note C2';
  end if;
  v_ok := v_ok + 1;

  -- ── 2 · Refund and take off, recorded ──
  v_total := v_total + 1;
  v_s2 := club_event_signup_place(v_org, v_ev, 'RFND0002', v_contact, v_people5, '[]'::jsonb, v_paid);
  select * into v_m from club_event_payments where signup_id = v_s2;
  perform club_event_payment_received(v_org, v_m.id, v_today, 'etransfer', null, null, 'Fixture Treasurer');
  v_res := club_event_refund_take_off(v_org, v_s2, null, 'Fixture Owner');
  select * into v_r from club_event_refunds where id = (v_res->>'refundId')::uuid;
  if v_r.status <> 'by_hand' or v_r.rail is not null or v_r.online_payment_id is not null or v_r.amount_cents <> 12500
     or (select state from club_event_signups where id = v_s2) <> 'taken_off'
     or (select contact_email from club_event_payments where id = v_m.id) is null then
    raise exception 'CLUB EVENT REFUND FIXTURE FAIL 2a: recorded take-off %', v_res;
  end if;
  begin
    perform club_event_refund_marked(v_org, v_r.id, v_m.paid_on - 1, 'etransfer', null, 'Fixture Treasurer');
    raise exception 'CLUB EVENT REFUND FIXTURE FAIL 2b: refunded before it was paid';
  exception when sqlstate 'ES037' then null; end;
  v_res := club_event_refund_marked(v_org, v_r.id, v_today, 'etransfer', null, 'Fixture Treasurer');
  select * into v_r from club_event_refunds where id = v_r.id;
  if v_r.status <> 'succeeded' or v_r.by_hand_method <> 'etransfer' or v_r.marked_by_name <> 'Fixture Treasurer'
     or (select amount from accounting_entries where id = v_r.tickets_entry_id) <> 110.62
     or (select amount from accounting_entries where id = v_r.tax_entry_id) <> 14.38
     or (select number from club_event_credit_notes where refund_id = v_r.id) <> v_m.ref || '-C1' then
    raise exception 'CLUB EVENT REFUND FIXTURE FAIL 2c: Mark refunded %', v_res;
  end if;
  select coalesce(sum(case when entry_type = 'income' then amount else -amount end), 0) into v_amt
    from accounting_entries where source_module = 'club_event' and source_entity_id = v_m.id and status = 'posted';
  if v_amt <> 0 then raise exception 'CLUB EVENT REFUND FIXTURE FAIL 2d: a recorded refund nets %, not 0', v_amt; end if;
  begin
    perform club_event_refund_marked(v_org, v_r.id, v_today, 'cash', null, 'Fixture Treasurer');
    raise exception 'CLUB EVENT REFUND FIXTURE FAIL 2e: marked refunded twice';
  exception when sqlstate 'ES041' then v_ok := v_ok + 1; end;

  -- ── 9 · no undo once a refund began; no by-hand mark while Stripe has one under way ──
  v_total := v_total + 1;
  begin
    perform club_event_payment_undo(v_org, v_m.id, null, 'Fixture Treasurer');
    raise exception 'CLUB EVENT REFUND FIXTURE FAIL 9a: a refunded payment was undone';
  exception when sqlstate 'ES045' then v_ok := v_ok + 1; end;

  -- ── 4 · Cancel ──
  v_total := v_total + 1;
  insert into club_events (org_id, name, kind, starts_on, ends_on, all_day, start_time, location, shown_to, signups_on, signup_spots,
                           price_kind, price_adult_cents, price_child_cents, tax_class, hold_days, how_to_pay)
  values (v_org, 'Cancel fixture banquet', 'banquet', v_today + 30, v_today + 30, false, '18:00', 'Fixture hall', 'everyone', true, 60,
          'adult_child', 4000, 1500, 'taxable', 7, 'E-transfer to the treasurer.')
  returning id into v_ev2;
  -- card, paid
  v_s := club_event_signup_place(v_org, v_ev2, 'CNCL0001', v_contact, v_people5, '[]'::jsonb, v_card);
  select * into v_m from club_event_payments where signup_id = v_s;
  v_pay := club_event_online_open(gen_random_uuid(), v_org, v_m.id, 'acct_fixture', 'Cancel fixture banquet: 2 adults, 3 children',
    'pat.fixture@example.com', 1.78, 3.5, 1.5, false, 'cs_fixture_cancel_1');
  perform club_event_online_land(v_pay, now(), 'pi_fixture_c1', 'ch_fixture_c1', 'visa', '4242');
  -- recorded, paid
  v_s2 := club_event_signup_place(v_org, v_ev2, 'CNCL0002', v_contact, v_two, '[]'::jsonb, v_paid);
  perform club_event_payment_received(v_org, (select id from club_event_payments where signup_id = v_s2), v_today, 'cash', null, null, 'Fixture Treasurer');
  -- held, unpaid
  v_s3 := club_event_signup_place(v_org, v_ev2, 'CNCL0003', v_contact, v_two, '[]'::jsonb, v_paid);
  -- a bank debit clearing
  v_s4 := club_event_signup_place(v_org, v_ev2, 'CNCL0004', v_contact, '[{"firstName":"Fay","lastName":"O","child":false}]'::jsonb, '[]'::jsonb,
    '{"taxRateBp": 1300, "taxName": "HST", "rail": "bank_debit", "feePayer": "club", "feeCents": 200, "expectCharge": 4000}'::jsonb);
  v_pay4 := club_event_online_open(gen_random_uuid(), v_org, (select id from club_event_payments where signup_id = v_s4), 'acct_fixture',
    'Cancel fixture banquet: 1 adult', null, 1.20, 2.5, 1.0, false, 'cs_fixture_cancel_4');
  perform online_payment_clearing(v_pay4, 'pi_fixture_c4', '6789');
  perform club_event_online_clearing(v_pay4);
  -- still on Stripe's card page
  v_s5 := club_event_signup_place(v_org, v_ev2, 'CNCL0005', v_contact, '[{"firstName":"Gus","lastName":"O","child":false}]'::jsonb, '[]'::jsonb,
    '{"taxRateBp": 1300, "taxName": "HST", "rail": "card", "feePayer": "family", "feeCents": 170, "expectCharge": 4170, "expectTotal": 4000, "expectTax": 460}'::jsonb);
  -- 5 · the plain cancel is refused while paid ones have no refund
  begin
    update club_events set cancelled_at = now() where id = v_ev2;
    raise exception 'CLUB EVENT REFUND FIXTURE FAIL 5: a paid event cancelled with no refunds';
  exception when sqlstate 'ES022' then null; end;
  v_res := club_event_paid_cancel(v_org, v_ev2, null, 'Fixture Owner');
  if (select cancelled_at from club_events where id = v_ev2) is null or jsonb_array_length(v_res->'signups') <> 4
     or (select status from club_event_refunds where payment_id = (select id from club_event_payments where signup_id = v_s)) <> 'pending'
     or (select status from club_event_refunds where payment_id = (select id from club_event_payments where signup_id = v_s2)) <> 'by_hand'
     or (select status from club_event_refunds where payment_id = (select id from club_event_payments where signup_id = v_s4)) <> 'waiting'
     or (select state from club_event_signups where id = v_s3) <> 'ended'
     or (select state from club_event_payments where signup_id = v_s3) <> 'ended'
     or (select state from club_event_signups where id = v_s2) <> 'coming'
     or (select state from club_event_signups where id = v_s4) <> 'coming'
     or exists (select 1 from club_event_refunds where payment_id = (select id from club_event_payments where signup_id = v_s5)) then
    raise exception 'CLUB EVENT REFUND FIXTURE FAIL 4a: the cancel %', v_res;
  end if;
  -- the card refund refused at the press: Refund by hand, standing again
  select * into v_r from club_event_refunds where payment_id = (select id from club_event_payments where signup_id = v_s);
  perform club_event_refund_answer(v_r.id, null, 'pending', null, v_today);
  if (select state from club_event_signups where id = v_s) <> 'ended' then raise exception 'CLUB EVENT REFUND FIXTURE FAIL 4b: accepted, it ends'; end if;
  perform club_event_refund_answer(v_r.id, null, 'failed', 'declined', v_today);
  if (select status from club_event_refunds where id = v_r.id) <> 'by_hand' or (select state from club_event_signups where id = v_s) <> 'coming' then
    raise exception 'CLUB EVENT REFUND FIXTURE FAIL 4c: a refused cancel refund stands again on Refund by hand';
  end if;
  -- the waiting debit clears: it lands as paid and its club refund opens, never the late path
  v_res := club_event_online_land(v_pay4, now(), 'pi_fixture_c4', 'ch_fixture_c4', null, null);
  if (v_res->>'late')::boolean or (v_res->>'clubRefundId') is null
     or (select status from club_event_refunds where id = (v_res->>'clubRefundId')::uuid) <> 'pending'
     or exists (select 1 from club_event_refunds where online_payment_id = v_pay4 and reason = 'late_payment') then
    raise exception 'CLUB EVENT REFUND FIXTURE FAIL 4d: the waiting debit %', v_res;
  end if;
  v_ok := v_ok + 1;

  -- ── 6 · Put it back ──
  v_total := v_total + 1;
  v_res := club_event_put_back(v_org, v_ev2);
  if (select cancelled_at from club_events where id = v_ev2) is not null
     or (select status from club_event_refunds where payment_id = (select id from club_event_payments where signup_id = v_s2)) <> 'void'
     or (select status from club_event_refunds where payment_id = (select id from club_event_payments where signup_id = v_s)) <> 'void'
     or (select state from club_event_signups where id = v_s3) <> 'ended' then
    raise exception 'CLUB EVENT REFUND FIXTURE FAIL 6: put back %', v_res;
  end if;
  v_ok := v_ok + 1;

  -- ── 7 · Refunds made in the club's own Stripe dashboard ──
  v_total := v_total + 1;
  select * into v_m from club_event_payments where signup_id = v_s;   -- the card one, standing and paid again
  v_res := club_event_refund_from_stripe(v_pay, 're_dash_part', 4000, 'succeeded');
  select * into v_r from club_event_refunds where id = (v_res->>'refundId')::uuid;
  perform club_event_refund_answer(v_r.id, 're_dash_part', 'succeeded', null, v_today);
  select * into v_r from club_event_refunds where id = v_r.id;
  -- ▶ mig 589 (4B ruling 7): a part refund in Stripe has its credit note at once, from Stripe's amount; nobody comes off.
  if v_r.whole or v_r.reason <> 'stripe_dashboard'
     or (select amount_cents from club_event_credit_notes where refund_id = v_r.id and cancelled_at is null) is distinct from 4000
     or (select tax_cents from club_event_credit_notes where refund_id = v_r.id and cancelled_at is null) is distinct from 460
     or (select state from club_event_signups where id = v_s) <> 'coming'
     or (select amount from accounting_entries where id = v_r.tickets_entry_id) <> 35.40
     or (select amount from accounting_entries where id = v_r.tax_entry_id) <> 4.60
     or (select description from accounting_entries where id = v_r.tax_entry_id) not like '%credit note ' || v_m.ref || '-C%' then
    raise exception 'CLUB EVENT REFUND FIXTURE FAIL 7a: a part refund in Stripe % % %', v_r.whole,
      (select amount from accounting_entries where id = v_r.tickets_entry_id), (select amount from accounting_entries where id = v_r.tax_entry_id);
  end if;
  v_res := club_event_refund_from_stripe(v_pay, 're_dash_rest', 9088, 'succeeded');
  select * into v_r from club_event_refunds where id = (v_res->>'refundId')::uuid;
  perform club_event_refund_answer(v_r.id, 're_dash_rest', 'succeeded', null, v_today);
  if not (select whole from club_event_refunds where id = v_r.id) or (select state from club_event_signups where id = v_s) <> 'ended'
     or (club_event_refund_from_stripe(v_pay, 're_dash_more', 100, 'succeeded')->>'booked')::boolean is distinct from false then
    raise exception 'CLUB EVENT REFUND FIXTURE FAIL 7b: the rest refunded in Stripe ends the sign-up';
  end if;
  select * into v_r from club_event_refunds where stripe_refund_id = 're_dash_rest';
  select * into v_n from club_event_credit_notes where refund_id = v_r.id;
  select coalesce(sum(case when entry_type = 'income' then amount else -amount end), 0) into v_amt
    from accounting_entries where source_module = 'club_event' and source_entity_id = v_m.id and status = 'posted';
  if (select amount from accounting_entries where id = v_r.tickets_entry_id) <> 75.22
     or (select amount from accounting_entries where id = v_r.fee_entry_id) <> 5.20
     or (select amount from accounting_entries where id = v_r.tax_entry_id) <> 10.46
     or v_n.tax_cents <> 1046 or v_n.amount_cents <> 9088
     or (select tax_back_cents from club_event_refunds where stripe_refund_id = 're_dash_part') + v_r.tax_back_cents <> 1506
     or v_amt <> -5.88 then
    raise exception 'CLUB EVENT REFUND FIXTURE FAIL 7b2: the two dashboard parts book the whole: tickets %, fee %, tax %, note tax %, net %',
      (select amount from accounting_entries where id = v_r.tickets_entry_id), (select amount from accounting_entries where id = v_r.fee_entry_id),
      (select amount from accounting_entries where id = v_r.tax_entry_id), v_n.tax_cents, v_amt;
  end if;
  -- 7c · a lost dispute on a charge already refunded in full writes nothing (no second set of reversal lines, no cost)
  select count(*) into v_n_before from accounting_entries where source_module = 'club_event' and source_entity_id = v_m.id;
  perform online_payment_reverse(v_pay, 'dp_fixture_after_refund', null, null);
  select * into v_m from club_event_payments where id = v_m.id;
  if v_m.reversed_at is not null or (select count(*) from accounting_entries where source_module = 'club_event' and source_entity_id = v_m.id) <> v_n_before
     or exists (select 1 from accounting_entries where source_entity_id = v_m.id and (description like 'Dispute lost%')) then
    raise exception 'CLUB EVENT REFUND FIXTURE FAIL 7c: a dispute on an already refunded charge wrote lines again';
  end if;
  v_ok := v_ok + 1;

  -- ── 8 · Payment taken back ──
  v_total := v_total + 1;
  v_s := club_event_signup_place(v_org, v_ev2, 'TKBK0001', v_contact, v_people5, '[]'::jsonb, v_card);
  select * into v_m from club_event_payments where signup_id = v_s;
  v_pay := club_event_online_open(gen_random_uuid(), v_org, v_m.id, 'acct_fixture', 'Cancel fixture banquet: 2 adults, 3 children',
    'pat.fixture@example.com', 1.78, 3.5, 1.5, false, 'cs_fixture_takenback_1');
  perform club_event_online_land(v_pay, now(), 'pi_fixture_t1', 'ch_fixture_t1', 'visa', '4242');
  perform online_payment_reverse(v_pay, 'dp_fixture_refund_1', null, null);
  begin
    perform club_event_refund_take_off(v_org, v_s, null, 'Fixture Owner');
    raise exception 'CLUB EVENT REFUND FIXTURE FAIL 8a: a payment taken back was refunded';
  exception when sqlstate 'ES040' then null; end;
  v_res := club_event_payment_received(v_org, v_m.id, v_today, 'cash', null, null, 'Fixture Treasurer');
  select * into v_m from club_event_payments where id = v_m.id;
  if v_m.received_again_at is null or v_m.state <> 'paid' or v_m.paid_method <> 'card' then
    raise exception 'CLUB EVENT REFUND FIXTURE FAIL 8b: received again %', v_res;
  end if;
  select coalesce(sum(case when entry_type = 'income' then amount else -amount end), 0) into v_amt
    from accounting_entries where source_module = 'club_event' and source_entity_id = v_m.id and status = 'posted';
  if v_amt <> 119.12 then raise exception 'CLUB EVENT REFUND FIXTURE FAIL 8c: paid again by hand nets %, not 119.12', v_amt; end if;
  perform club_event_payment_undo(v_org, v_m.id, null, 'Fixture Treasurer');
  if (select received_again_at from club_event_payments where id = v_m.id) is not null then
    raise exception 'CLUB EVENT REFUND FIXTURE FAIL 8d: the undo';
  end if;
  if club_event_signup_end(v_org, v_s, 0, 'club') <> 'taken_off'
     or (select contact_email from club_event_payments where id = v_m.id) is null then
    raise exception 'CLUB EVENT REFUND FIXTURE FAIL 8e: taken off with nothing to refund';
  end if;
  v_ok := v_ok + 1;

  -- ── 11 · a failed refund marked by hand writes the exempt fee's cost line once ──
  v_total := v_total + 1;
  insert into club_events (org_id, name, kind, starts_on, ends_on, all_day, start_time, location, shown_to, signups_on, signup_spots,
                           price_kind, price_adult_cents, price_child_cents, tax_class, hold_days, how_to_pay)
  values (v_org, 'Exempt fixture banquet', 'banquet', v_today + 30, v_today + 30, false, '18:00', 'Fixture hall', 'everyone', true, 60,
          'adult_child', 4000, 1500, 'exempt', 7, 'E-transfer to the treasurer.')
  returning id into v_ev3;
  v_s6 := club_event_signup_place(v_org, v_ev3, 'EXMP0001', v_contact, v_people5, '[]'::jsonb,
    '{"taxRateBp": 1300, "taxName": "HST", "rail": "card", "feePayer": "family", "feeCents": 588, "expectCharge": 13088, "expectTotal": 12500, "expectTax": 0}'::jsonb);
  select * into v_m from club_event_payments where signup_id = v_s6;
  v_pay6 := club_event_online_open(gen_random_uuid(), v_org, v_m.id, 'acct_fixture', 'Exempt fixture banquet: 2 adults, 3 children',
    'pat.fixture@example.com', 1.78, 3.5, 1.5, false, 'cs_fixture_exempt_1');
  perform club_event_online_land(v_pay6, now(), 'pi_fixture_x1', 'ch_fixture_x1', 'visa', '4242');
  v_res := club_event_refund_take_off(v_org, v_s6, null, 'Fixture Owner');
  select * into v_r from club_event_refunds where id = (v_res->>'refundId')::uuid;
  perform club_event_refund_answer(v_r.id, 're_fixture_x1', 'succeeded', null, v_today);
  select coalesce(sum(case when entry_type = 'income' then amount else -amount end), 0) into v_amt
    from accounting_entries where source_module = 'club_event' and source_entity_id = v_m.id and status = 'posted';
  if v_amt <> -5.88 then raise exception 'CLUB EVENT REFUND FIXTURE FAIL 11a: the exempt refund nets %, not -5.88', v_amt; end if;
  perform club_event_refund_answer(v_r.id, 're_fixture_x1', 'failed', 'expired_or_canceled_card', v_today);
  select coalesce(sum(case when entry_type = 'income' then amount else -amount end), 0) into v_amt
    from accounting_entries where source_module = 'club_event' and source_entity_id = v_m.id and status = 'posted';
  if v_amt <> 125.00 or (select cost_entry_id from club_event_refunds where id = v_r.id) is not null then
    raise exception 'CLUB EVENT REFUND FIXTURE FAIL 11b: after the failure the exempt book nets %, not 125.00 (the cost line is voided)', v_amt;
  end if;
  perform club_event_refund_marked(v_org, v_r.id, v_today, 'etransfer', null, 'Fixture Treasurer');
  select coalesce(sum(case when entry_type = 'income' then amount else -amount end), 0) into v_amt
    from accounting_entries where source_module = 'club_event' and source_entity_id = v_m.id and status = 'posted';
  if v_amt <> -5.88 or (select count(*) from accounting_entries where source_entity_id = v_m.id and status = 'posted'
                          and description like 'Payment processing · refund%') <> 1 then
    raise exception 'CLUB EVENT REFUND FIXTURE FAIL 11c: marked by hand after a failure the cost line is written once, net %', v_amt;
  end if;
  v_ok := v_ok + 1;

  -- ── 10 · no refund line names a person ──
  v_total := v_total + 1;
  if exists (select 1 from accounting_entries e join club_event_payments m on m.id = e.source_entity_id
              where e.source_module = 'club_event' and m.event_id in (v_ev, v_ev2)
                and (e.description ilike '%Pat Fixture%' or e.description ilike '%Ada%' or e.description ilike '%Fixture Owner%'
                     or e.description ilike '%Fixture Treasurer%')) then
    raise exception 'CLUB EVENT REFUND FIXTURE FAIL 10: a line names a person';
  end if;
  v_ok := v_ok + 1;

  raise exception 'CLUB EVENT REFUND FIXTURE OK: %/%', v_ok, v_total;
end
$fixture$;
