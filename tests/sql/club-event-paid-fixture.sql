-- club-event-paid-fixture.sql — Board Ready Stage 5 Part 4, Session 2 (mig 578): paid events' database rules, proved on dev.
-- (Build prompt docs/projects/active/BOARD_READY_STAGE5_P4_BUILD_PROMPT.md "Session 2".)
--
-- DEV ONLY. Run:  node scripts/db-query.mjs --dev -f tests/sql/club-event-paid-fixture.sql
-- ONE DO block that ENDS BY RAISING: 'CLUB EVENT PAID FIXTURE OK: n/n' on success, 'CLUB EVENT PAID FIXTURE FAIL …' at the first
-- broken rule. Either way the raise rolls back every row it wrote (the club's policy and registration included).
--
--   1. the six-argument place (older code, or the switch closed) refuses a priced event as CLOSED, never free;
--   2. a taxable event with no rate refuses (ES013); with no How families pay, too;
--   3. a paid sign-up holds: its record keeps the counts, prices, total, tax worked once inside the total, number, policy,
--      How families pay; held to the end of today plus the hold days;
--   4. spots count the held people; one more is full;
--   5. paid → free is refused while anyone with a price is coming (ES020); Delete is refused (ES021);
--   6. a held sign-up's person coming off lowers what's owed, the tax worked again on the new total;
--   7. Mark received: paid, two General-ledger lines under the club's new "Club events" heading (tickets net of tax; GST/HST
--      collected), naming the event, never a person; a received mark with who;
--   8. while paid: Cancel the event (ES022), Take off the list and Can't come anymore (ES030), and taking a person off (ES031)
--      are refused;
--   9. undo: the lines void (kept), an undone mark, held again;
--  10. a hold that runs out counts for nothing at once; the release flips sign-up and record to released and returns it once;
--  11. Mark received after the release puts it back while spots remain, and refuses when they don't (ES032);
--  12. the clean-up (the sign-up deleted) leaves the money record whole;
--  13. a $0.00 sign-up is free: no money record; a held sign-up ended by the family ends its record;
--  14. the policy's home mirrors the payouts row; the registration's day fills itself and goes with it.
--  16. a total the family didn't read is refused inside the lock (ES014; /review 2026-11-30 item 3);
--  17. Take off the list on a held sign-up forgets the money record's contact at once (/review item 1).
--  15. the clean-up keeps the payer of a record marked received, and forgets the contact of one never marked (/legal MUST-FIX 2).
do $fixture$
declare
  v_org uuid; v_ev uuid; v_s1 uuid; v_s2 uuid; v_s3 uuid; v_m public.club_event_payments%rowtype; v_n int; v_t int;
  v_word public.club_event_money_words%rowtype; v_code text; v_detail text; v_ok int := 0; v_total int := 0;
  v_today date := (now() at time zone 'America/Toronto')::date;
  v_paid jsonb := '{"taxRateBp": 1300, "taxName": "HST"}';
  v_people5 jsonb := '[{"firstName":"Ada","lastName":"O","child":false},{"firstName":"Bo","lastName":"O","child":false},{"firstName":"Cy","lastName":"O","child":true},{"firstName":"Di","lastName":"O","child":true},{"firstName":"Ed","lastName":"O","child":true}]';
  v_contact jsonb := '{"name":"Pat Fixture","email":"pat.fixture@example.com"}';
  v_had_words boolean;

begin
  select e.org_id into v_org from club_events e group by e.org_id order by count(*) desc limit 1;
  if v_org is null then raise exception 'CLUB EVENT PAID FIXTURE FAIL: no club with events on dev'; end if;
  v_had_words := exists (select 1 from club_event_money_words w where w.org_id = v_org);

  insert into club_refund_policies (org_id, policy) values (v_org, 'Full refund up to 14 days before.')
  on conflict (org_id) do update set policy = excluded.policy;
  insert into club_sponsorship_settings (org_id, gst_hst_registered, gst_hst_number, gst_hst_registered_from)
  values (v_org, true, '812345678RT0001', v_today - 1)
  on conflict (org_id) do update set gst_hst_registered = true, gst_hst_number = '812345678RT0001', gst_hst_registered_from = v_today - 1;

  insert into club_events (org_id, name, kind, starts_on, ends_on, all_day, start_time, location, shown_to, signups_on, signup_spots,
                           price_kind, price_adult_cents, price_child_cents, tax_class, hold_days, how_to_pay)
  values (v_org, 'Fixture banquet', 'banquet', v_today + 30, v_today + 30, false, '18:00', 'Fixture hall', 'everyone', true, 5,
          'adult_child', 4000, 1500, 'taxable', 7, 'E-transfer to the treasurer.')
  returning id into v_ev;

  -- 1
  v_total := v_total + 1;
  begin
    perform club_event_signup_place(v_org, v_ev, 'FIXT0001', v_contact, v_people5, '[]'::jsonb);
    raise exception 'CLUB EVENT PAID FIXTURE FAIL 1: the six-argument place took a priced sign-up';
  exception when sqlstate 'ES001' then v_ok := v_ok + 1; end;

  -- 0 · a FREE event signs up through the six-argument form exactly as before (mig 569), with no money record.
  v_total := v_total + 1;
  declare v_free uuid; v_fs uuid;
  begin
    insert into club_events (org_id, name, kind, starts_on, ends_on, start_time, location, shown_to, signups_on)
    values (v_org, 'Free fixture', 'other', v_today + 20, v_today + 20, '18:00', 'Hall', 'everyone', true) returning id into v_free;
    v_fs := club_event_signup_place(v_org, v_free, 'FREE0001', v_contact, '[{"firstName":"A","lastName":"B","child":false}]'::jsonb, '[]'::jsonb);
    if club_event_people_coming(v_free) <> 1 or exists (select 1 from club_event_payments where signup_id = v_fs) then
      raise exception 'CLUB EVENT PAID FIXTURE FAIL 0: the free sign-up changed';
    end if;
    perform club_event_signup_end(v_org, v_fs, 0, 'family');
    delete from club_events where id = v_free;
    v_ok := v_ok + 1;
  end;

  -- 2
  v_total := v_total + 1;
  begin
    perform club_event_signup_place(v_org, v_ev, 'FIXT0001', v_contact, v_people5, '[]'::jsonb, '{}'::jsonb);
    raise exception 'CLUB EVENT PAID FIXTURE FAIL 2a: a taxable sign-up with no rate was taken';
  exception when sqlstate 'ES013' then get stacked diagnostics v_detail = pg_exception_detail;
    if v_detail <> 'tax' then raise exception 'CLUB EVENT PAID FIXTURE FAIL 2a: detail %', v_detail; end if;
  end;
  update club_events set how_to_pay = null where id = v_ev;
  begin
    perform club_event_signup_place(v_org, v_ev, 'FIXT0001', v_contact, v_people5, '[]'::jsonb, v_paid);
    raise exception 'CLUB EVENT PAID FIXTURE FAIL 2b: a sign-up with no How families pay was taken';
  exception when sqlstate 'ES013' then v_ok := v_ok + 1; end;
  update club_events set how_to_pay = 'E-transfer to the treasurer.' where id = v_ev;

  -- 3
  v_total := v_total + 1;
  v_s1 := club_event_signup_place(v_org, v_ev, 'FIXT0001', v_contact, v_people5, '[]'::jsonb, v_paid);
  select * into v_m from club_event_payments where signup_id = v_s1;
  if v_m.id is null or v_m.state <> 'held' or v_m.adult_count <> 2 or v_m.child_count <> 3 or v_m.total_cents <> 12500
     or v_m.tax_cents <> 1438 or v_m.tax_class <> 'taxable' or v_m.tax_name <> 'HST' or v_m.tax_number <> '812345678RT0001'
     or v_m.refund_policy <> 'Full refund up to 14 days before.' or v_m.how_to_pay <> 'E-transfer to the treasurer.'
     or v_m.held_until <> ((v_today + 8)::timestamp at time zone 'America/Toronto') or v_m.contact_name <> 'Pat Fixture' then
    raise exception 'CLUB EVENT PAID FIXTURE FAIL 3: the record %', row_to_json(v_m);
  end if;
  v_ok := v_ok + 1;

  -- 4
  v_total := v_total + 1;
  if club_event_people_coming(v_ev) <> 5 then raise exception 'CLUB EVENT PAID FIXTURE FAIL 4: held people not counted'; end if;
  begin
    perform club_event_signup_place(v_org, v_ev, 'FIXT0002', v_contact, '[{"firstName":"Fy","lastName":"O","child":false}]'::jsonb, '[]'::jsonb, v_paid);
    raise exception 'CLUB EVENT PAID FIXTURE FAIL 4: a sixth person was taken';
  exception when sqlstate 'ES002' then v_ok := v_ok + 1; end;

  -- 5
  v_total := v_total + 1;
  begin
    update club_events set price_kind = 'free' where id = v_ev;
    raise exception 'CLUB EVENT PAID FIXTURE FAIL 5a: paid to free was allowed';
  exception when sqlstate 'ES020' then get stacked diagnostics v_detail = pg_exception_detail;
    if v_detail <> '5' then raise exception 'CLUB EVENT PAID FIXTURE FAIL 5a: detail %', v_detail; end if;
  end;
  begin
    delete from club_events where id = v_ev;
    raise exception 'CLUB EVENT PAID FIXTURE FAIL 5b: delete was allowed';
  exception when sqlstate 'ES021' then v_ok := v_ok + 1; end;

  -- 6
  v_total := v_total + 1;
  perform club_event_signup_change(v_org, v_s1, 0, array[1, 2, 3, 4], '[]'::jsonb);
  select * into v_m from club_event_payments where signup_id = v_s1;
  if v_m.child_count <> 2 or v_m.total_cents <> 11000 or v_m.tax_cents <> 1265 or v_m.state <> 'held' then
    raise exception 'CLUB EVENT PAID FIXTURE FAIL 6: %', row_to_json(v_m);
  end if;
  v_ok := v_ok + 1;

  -- 7
  v_total := v_total + 1;
  perform club_event_payment_received(v_org, v_m.id, v_today, 'etransfer', 'abc', null, 'Fixture Treasurer');
  select * into v_m from club_event_payments where id = v_m.id;
  select * into v_word from club_event_money_words where org_id = v_org;
  select count(*) into v_n from accounting_entries a
   where a.source_module = 'club_event' and a.source_entity_id = v_m.id and a.status = 'posted'
     and ((a.category = 'event_tickets' and a.amount = 97.35 and a.budget_item_id = v_word.tickets_item_id)
       or (a.category = 'gst_hst_collected' and a.amount = 12.65 and a.description like 'HST on Fixture banquet, %'))
     and a.description not like '%Pat%' and a.payment_method = 'E-transfer abc';
  if v_m.state <> 'paid' or v_m.paid_method <> 'etransfer' or v_n <> 2 or v_word.org_id is null
     or not exists (select 1 from budget_categories c where c.id = v_word.category_id and c.name = 'Club events')
     or not exists (select 1 from club_event_payment_marks k where k.payment_id = v_m.id and k.act = 'received' and k.by_name = 'Fixture Treasurer') then
    raise exception 'CLUB EVENT PAID FIXTURE FAIL 7: state %, lines %, word %', v_m.state, v_n, v_word.org_id;
  end if;
  v_ok := v_ok + 1;

  -- 8
  v_total := v_total + 1;
  begin
    update club_events set cancelled_at = now() where id = v_ev;
    raise exception 'CLUB EVENT PAID FIXTURE FAIL 8a: cancel was allowed with a paid sign-up';
  exception when sqlstate 'ES022' then null; end;
  begin
    perform club_event_signup_end(v_org, v_s1, null, 'club');
    raise exception 'CLUB EVENT PAID FIXTURE FAIL 8b: a paid sign-up was taken off';
  exception when sqlstate 'ES030' then null; end;
  begin
    perform club_event_signup_end(v_org, v_s1, 0, 'family');
    raise exception 'CLUB EVENT PAID FIXTURE FAIL 8c: a paid sign-up ended by the family';
  exception when sqlstate 'ES030' then null; end;
  begin
    perform club_event_signup_change(v_org, v_s1, 0, array[1, 2, 3], '[]'::jsonb);
    raise exception 'CLUB EVENT PAID FIXTURE FAIL 8d: a paid sign-up lost a person';
  exception when sqlstate 'ES031' then null; end;
  perform club_event_signup_change(v_org, v_s1, 0, array[1, 2, 3, 4], '[]'::jsonb);
  v_ok := v_ok + 1;

  -- 9
  v_total := v_total + 1;
  perform club_event_payment_undo(v_org, v_m.id, null, 'Fixture Treasurer');
  select * into v_m from club_event_payments where id = v_m.id;
  select count(*) into v_n from accounting_entries a where a.source_entity_id = v_m.id and a.status = 'void' and a.void_reason = 'Marked received by mistake';
  if v_m.state <> 'held' or v_m.paid_on is not null or v_n <> 2
     or (select count(*) from club_event_payment_marks k where k.payment_id = v_m.id) <> 2 then
    raise exception 'CLUB EVENT PAID FIXTURE FAIL 9: state %, void lines %', v_m.state, v_n;
  end if;
  v_ok := v_ok + 1;

  -- 10
  v_total := v_total + 1;
  update club_event_payments set held_until = now() - interval '1 second' where id = v_m.id;
  if club_event_people_coming(v_ev) <> 0 then raise exception 'CLUB EVENT PAID FIXTURE FAIL 10a: a run-out hold still counts'; end if;
  select count(*) into v_n from club_event_holds_release() r where r.payment_id = v_m.id and not r.cancelled;
  select count(*) into v_t from club_event_holds_release() r where r.payment_id = v_m.id;
  if v_n <> 1 or v_t <> 0
     or (select state from club_event_signups where id = v_s1) <> 'released'
     or (select state from club_event_payments where id = v_m.id) <> 'released' then
    raise exception 'CLUB EVENT PAID FIXTURE FAIL 10b: released %, again %', v_n, v_t;
  end if;
  v_ok := v_ok + 1;

  -- 11
  v_total := v_total + 1;
  v_s2 := club_event_signup_place(v_org, v_ev, 'FIXT0003', v_contact,
    '[{"firstName":"Gi","lastName":"O","child":false},{"firstName":"Ha","lastName":"O","child":false}]'::jsonb, '[]'::jsonb, v_paid);
  begin
    perform club_event_payment_received(v_org, v_m.id, v_today, 'cash', null, null, 'Fixture Treasurer');
    raise exception 'CLUB EVENT PAID FIXTURE FAIL 11a: put back with no room';
  exception when sqlstate 'ES032' then get stacked diagnostics v_detail = pg_exception_detail;
    if v_detail <> '3' then raise exception 'CLUB EVENT PAID FIXTURE FAIL 11a: detail %', v_detail; end if;
  end;
  update club_events set signup_spots = 10 where id = v_ev;
  perform club_event_payment_received(v_org, v_m.id, v_today, 'cash', null, null, 'Fixture Treasurer');
  if (select state from club_event_signups where id = v_s1) <> 'coming' or (select state from club_event_payments where id = v_m.id) <> 'paid'
     or club_event_people_coming(v_ev) <> 6 then
    raise exception 'CLUB EVENT PAID FIXTURE FAIL 11b: not put back';
  end if;
  v_ok := v_ok + 1;

  -- 12
  v_total := v_total + 1;
  delete from club_event_signups where id = v_s1;
  select * into v_m from club_event_payments where id = v_m.id;
  if v_m.id is null or v_m.signup_id is not null or v_m.contact_email <> 'pat.fixture@example.com' or v_m.state <> 'paid' then
    raise exception 'CLUB EVENT PAID FIXTURE FAIL 12: the record did not survive its sign-up';
  end if;
  v_ok := v_ok + 1;

  -- 13
  v_total := v_total + 1;
  perform club_event_signup_end(v_org, v_s2, 0, 'family');
  if (select state || '/' || ended_by from club_event_payments where signup_id = v_s2) <> 'ended/family' then
    raise exception 'CLUB EVENT PAID FIXTURE FAIL 13a: the family''s end did not end the hold';
  end if;
  update club_events set price_child_cents = 0 where id = v_ev;
  v_s3 := club_event_signup_place(v_org, v_ev, 'FIXT0004', v_contact, '[{"firstName":"Io","lastName":"O","child":true}]'::jsonb, '[]'::jsonb, v_paid);
  if exists (select 1 from club_event_payments where signup_id = v_s3) then
    raise exception 'CLUB EVENT PAID FIXTURE FAIL 13b: a $0.00 sign-up has a money record';
  end if;
  v_ok := v_ok + 1;

  -- 14
  v_total := v_total + 1;
  if exists (select 1 from org_payment_accounts a where a.org_id = v_org)
     and (select refund_policy from org_payment_accounts a where a.org_id = v_org) <> 'Full refund up to 14 days before.' then
    raise exception 'CLUB EVENT PAID FIXTURE FAIL 14a: the payouts row did not follow the policy';
  end if;
  update club_sponsorship_settings set gst_hst_registered = false, gst_hst_number = null where org_id = v_org;
  if (select gst_hst_registered_from from club_sponsorship_settings where org_id = v_org) is not null then
    raise exception 'CLUB EVENT PAID FIXTURE FAIL 14b: the day stayed after unregistering';
  end if;
  update club_sponsorship_settings set gst_hst_registered = true, gst_hst_number = '812345678RT0001' where org_id = v_org;
  if (select gst_hst_registered_from from club_sponsorship_settings where org_id = v_org) <> v_today then
    raise exception 'CLUB EVENT PAID FIXTURE FAIL 14c: the day did not fill itself';
  end if;
  v_ok := v_ok + 1;

  -- 16
  v_total := v_total + 1;
  begin
    perform club_event_signup_place(v_org, v_ev, 'FIXT0005', v_contact, '[{"firstName":"Jo","lastName":"O","child":false}]'::jsonb, '[]'::jsonb,
      v_paid || '{"expectTotal": 3900, "expectTax": 449}'::jsonb);
    raise exception 'CLUB EVENT PAID FIXTURE FAIL 16: a total the family didn''t read was held';
  exception when sqlstate 'ES014' then v_ok := v_ok + 1; end;

  -- 17
  v_total := v_total + 1;
  v_s3 := club_event_signup_place(v_org, v_ev, 'FIXT0006', v_contact, '[{"firstName":"Ka","lastName":"O","child":false}]'::jsonb, '[]'::jsonb,
    v_paid || '{"expectTotal": 4000, "expectTax": 460}'::jsonb);
  perform club_event_signup_end(v_org, v_s3, null, 'club');
  if (select contact_email from club_event_payments where ref = 'FIXT0006' and event_id = v_ev) is not null then
    raise exception 'CLUB EVENT PAID FIXTURE FAIL 17: Take off the list left the unpaid record''s contact';
  end if;
  v_ok := v_ok + 1;

  -- 15
  v_total := v_total + 1;
  update club_events set ends_on = v_today - 91, starts_on = v_today - 91, signup_closes_on = null where id = v_ev;
  perform club_event_signup_sweep();
  if (select contact_email from club_event_payments where id = v_m.id) is distinct from 'pat.fixture@example.com' then
    raise exception 'CLUB EVENT PAID FIXTURE FAIL 15a: the payer of a received record was forgotten';
  end if;
  if exists (select 1 from club_event_payments where event_id = v_ev and state = 'ended' and contact_email is not null) then
    raise exception 'CLUB EVENT PAID FIXTURE FAIL 15b: an unpaid record kept its contact past the clean-up';
  end if;
  v_ok := v_ok + 1;

  raise exception 'CLUB EVENT PAID FIXTURE OK: %/%', v_ok, v_total;
end $fixture$;
