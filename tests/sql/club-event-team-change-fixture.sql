-- club-event-team-change-fixture.sql — Board Ready Stage 5 Part 5 Session 3 part 3 (mig 638): a team changes a billed list.
-- (Build prompt docs/projects/active/BOARD_READY_STAGE5_P5_BUILD_PROMPT.md "Session 3 part 3"; asks 76 to 81; /accounting S1 drawing
-- review S3: "a fixture proves bill tax minus the credit notes' tax always equals 13/113 of the current total".)
--
-- DEV ONLY. Run:  node scripts/db-query.mjs --dev -f tests/sql/club-event-team-change-fixture.sql
-- ONE DO block that ENDS BY RAISING 'TEAM CHANGE FIXTURE OK: n/n' (or '… FAIL …' at the first broken rule); the raise rolls back
-- every row it wrote. Figures are the drawing's: 14 adults × $40.00 + 12 children × $15.00 = $740.00 incl $85.13 HST.
--   A. nothing paid: a draft (2 adults added, 2 children unticked) bills nothing and the club sees nothing; Send the changes makes
--      version 2 ($820.00 incl $94.34) and one request; the yes gives credit note -C1 $30.00 incl $3.46 (not $3.45); bill tax less
--      notes' tax = T($790.00); We've sent it covers $790.00; Confirm received books $699.12 + $90.88; a second press writes nothing;
--      Undo puts the line back to sent; the confirm again.
--   B. paid, then a yes: credit note $30.00 incl $3.45; Refund by hand $30.00 incl $3.45; marking it given books $26.55 + $3.45 back
--      and one line IN of $30.00 on the team's book; the pay line carries $30.00 back.
--   C. sent, then 2 adults added: version 2 leaves $80.00 to send; the confirm covers the $740.00 sent ($654.87 + $85.13); the extra
--      is its own press and confirm ($70.79 + $9.21).
--   D. exempt: a yes reissues the bill as version 3, lower, with no tax and no credit note.
--   E. the club's Remove a name on a billed list lowers it with a note ($15.00 incl $1.72: T($740.00) − T($725.00), not the drawing's standalone $1.73, /accounting S3).
--   F. refusals: a moved price refuses an add (ES069); a crossed draft (ES072); a second head coach's first-send window (ES073); a
--      staff member who isn't a head coach saves a draft but can't send it (ES066); Take the request back keeps the names.
--   G. a yes while a sent payment waits: the confirm of the $740.00 puts $30.00 on Refund by hand then.
do $fixture$
declare
  v_org uuid := '54726fc1-a7a1-4b4d-8b28-8155e21f6c33';
  v_team uuid := '7e36423f-5cc2-4f2a-8088-17e14ad42b02';
  v_today date := (now() at time zone 'America/Toronto')::date;
  v_ev uuid; v_s public.club_event_signups%rowtype; v_m public.club_event_payments%rowtype; v_q public.club_event_team_requests%rowtype;
  v_n public.club_event_credit_notes%rowtype; v_r public.club_event_refunds%rowtype; v record; v_res jsonb; v_x int; v_y int;
  v_base jsonb; v_more jsonb; v_less jsonb; v_bill jsonb := '{"taxRateBp": 1300, "taxName": "HST", "expectSent": false}';
  v_ok int := 0; v_total int := 0; v_err text; v_p uuid; v_kid uuid;
begin
  insert into club_refund_policies (org_id, policy) values (v_org, 'Full refund up to 14 days before.')
  on conflict (org_id) do update set policy = excluded.policy;
  insert into club_sponsorship_settings (org_id, gst_hst_registered, gst_hst_number, gst_hst_registered_from)
  values (v_org, true, '812345678RT0001', v_today - 1)
  on conflict (org_id) do update set gst_hst_registered = true, gst_hst_number = '812345678RT0001', gst_hst_registered_from = v_today - 1;
  -- 14 adults and 12 children by name; "more" adds 2 adults; "less" drops the last 2 children.
  select jsonb_agg(x order by o) into v_base from (
    select 1 o, jsonb_build_object('key', 'a:ad' || lpad(i::text, 6, '0'), 'first', 'Adult' || i, 'last', 'Fixture', 'child', false, 'source', 'added') x from generate_series(1, 14) i
    union all
    select 2, jsonb_build_object('key', 'a:ch' || lpad(i::text, 6, '0'), 'first', 'Child' || i, 'last', 'F', 'child', true, 'source', 'added') from generate_series(1, 12) i) z;
  v_more := v_base || '[{"key":"a:new001","first":"Grace","last":"Lee","child":false,"source":"added"},{"key":"a:new002","first":"Tom","last":"Park","child":false,"source":"added"}]'::jsonb;
  select jsonb_agg(e) into v_less from jsonb_array_elements(v_more) e where e->>'key' not in ('a:ch000011', 'a:ch000012');

  -- ══ A · nothing paid ══
  insert into club_events (org_id, name, kind, starts_on, ends_on, all_day, start_time, location, shown_to, signups_on, who_signs_up,
                           price_kind, price_adult_cents, price_child_cents, tax_class, how_to_pay)
  values (v_org, 'Team change fixture A', 'banquet', v_today + 30, v_today + 30, false, '18:00', 'Fixture hall', 'everyone', true, 'team',
          'adult_child', 4000, 1500, 'taxable', 'E-transfer to the treasurer.') returning id into v_ev;
  insert into club_event_listings (event_id, org_id, scope, rep_team_id) values (v_ev, v_org, 'rep', null);
  perform club_event_team_list_set(v_org, v_ev, v_team, 'Fixture team', 'send', v_base, '{}'::jsonb, null, 'Jordan Lee', true, v_bill);
  select * into v_m from club_event_payments where event_id = v_ev;
  v_total := v_total + 1;
  if v_m.total_cents <> 74000 or v_m.tax_cents <> 8513 or v_m.team_version <> 1
     or not exists (select 1 from club_event_team_bill_versions where payment_id = v_m.id and version = 1 and total_cents = 74000)
     or not (select team_priced from club_event_signups where event_id = v_ev) then
    raise exception 'TEAM CHANGE FIXTURE FAIL: A1 first send %/%/v%', v_m.total_cents, v_m.tax_cents, v_m.team_version;
  end if; v_ok := v_ok + 1;

  -- A draft by a staff member who isn't a head coach: 2 adults added, 2 children unticked. Nothing billed; the club reads nothing new.
  perform club_event_team_list_set(v_org, v_ev, v_team, 'Fixture team', 'save', v_less, '{}'::jsonb, null, 'Sam Ortiz', false, '{}'::jsonb);
  v_total := v_total + 1;
  select count(*) filter (where pending = 'add'), count(*) filter (where pending = 'off') into v_x, v_y
    from club_event_signup_people p join club_event_signups s on s.id = p.signup_id where s.event_id = v_ev;
  if v_x <> 2 or v_y <> 2 or (select total_cents from club_event_payments where id = v_m.id) <> 74000
     or club_event_people_coming(v_ev) <> 26 then
    raise exception 'TEAM CHANGE FIXTURE FAIL: A2 draft add=% off=% coming=%', v_x, v_y, club_event_people_coming(v_ev);
  end if; v_ok := v_ok + 1;

  -- F · a staff member who isn't a head coach can't send it.
  v_total := v_total + 1;
  begin
    perform club_event_team_list_set(v_org, v_ev, v_team, 'Fixture team', 'send', v_less, '{}'::jsonb, null, 'Sam Ortiz', false, '{"expectSent": true}'::jsonb);
    raise exception 'TEAM CHANGE FIXTURE FAIL: F staff sent';
  exception when sqlstate 'ES066' then v_ok := v_ok + 1; end;
  -- F · a second head coach's first-send window.
  v_total := v_total + 1;
  begin
    perform club_event_team_list_set(v_org, v_ev, v_team, 'Fixture team', 'send', v_less, '{}'::jsonb, null, 'Pat Moreau', true, v_bill);
    raise exception 'TEAM CHANGE FIXTURE FAIL: F just sent';
  exception when sqlstate 'ES073' then v_ok := v_ok + 1; end;
  -- F · a crossed draft.
  v_total := v_total + 1;
  begin
    perform club_event_team_list_set(v_org, v_ev, v_team, 'Fixture team', 'save', v_less, '{}'::jsonb, null, 'Jordan Lee', true,
      jsonb_build_object('expectDraft', (now() - interval '1 day')::text));
    raise exception 'TEAM CHANGE FIXTURE FAIL: F crossed';
  exception when sqlstate 'ES072' then v_ok := v_ok + 1; end;

  -- Send the changes: version 2 at $820.00 incl $94.34 (not $85.13 + $9.20), one request for the two children.
  perform club_event_team_list_set(v_org, v_ev, v_team, 'Fixture team', 'send', v_less, '{}'::jsonb, null, 'Jordan Lee', true,
    '{"expectSent": true, "expectTotal": 82000, "expectTax": 9434}'::jsonb);
  select * into v_m from club_event_payments where id = v_m.id;
  select * into v_q from club_event_team_requests where payment_id = v_m.id and state = 'open';
  v_total := v_total + 1;
  if v_m.total_cents <> 82000 or v_m.tax_cents <> 9434 or v_m.team_version <> 2 or v_m.adult_count <> 16 or v_m.child_count <> 12
     or v_q.id is null or (select count(*) from club_event_signup_people where request_id = v_q.id and coming) <> 2
     or exists (select 1 from club_event_signup_people p join club_event_signups s on s.id = p.signup_id where s.event_id = v_ev and p.pending is not null)
     or club_event_people_coming(v_ev) <> 28 then
    raise exception 'TEAM CHANGE FIXTURE FAIL: A3 version 2 %/% v% req %', v_m.total_cents, v_m.tax_cents, v_m.team_version, v_q.id;
  end if; v_ok := v_ok + 1;

  -- The yes: credit note -C1, $30.00 incl $3.46 (T(820) − T(790)); S3: bill tax less notes' tax = T(owed).
  v_res := club_event_team_request_answer(v_org, v_q.id, true, null, 'Riverdale treasurer', 3000);
  select * into v_n from club_event_credit_notes where payment_id = v_m.id order by seq desc limit 1;
  select * into v from club_event_team_bill_money(v_m.id);
  v_total := v_total + 1;
  if v_n.number <> v_m.ref || '-C1' or v_n.amount_cents <> 3000 or v_n.tax_cents <> 346 or v_n.team_version <> 2
     or v_n.team_off_children <> 2 or v_n.team_left_cents <> 79000 or v.owed <> 79000 or v_n.refund_id is not null
     or 9434 - 346 <> club_event_tax_inside(79000, 1300) or (v_res->>'refundId') is not null
     or club_event_people_coming(v_ev) <> 26 then
    raise exception 'TEAM CHANGE FIXTURE FAIL: A4 credit note % % % owed %', v_n.number, v_n.amount_cents, v_n.tax_cents, v.owed;
  end if; v_ok := v_ok + 1;

  -- We've sent it covers what is left ($790.00); a press for another amount writes nothing.
  v_total := v_total + 1;
  v_res := club_event_team_bill_sent(v_org, v_m.id, v_team, v_today, 'etransfer', '88213', null, 'Sam Ortiz', 80000);
  if (v_res->>'code') is distinct from 'moved' then raise exception 'TEAM CHANGE FIXTURE FAIL: A5 moved %', v_res; end if;
  v_res := club_event_team_bill_sent(v_org, v_m.id, v_team, v_today, 'etransfer', '88213', null, 'Sam Ortiz', 79000);
  select * into v from club_event_team_bill_money(v_m.id);
  if not (v_res->>'ok')::boolean or v.waiting <> 79000 or v.uncovered <> 0 then raise exception 'TEAM CHANGE FIXTURE FAIL: A5 sent %', v_res; end if;
  v_ok := v_ok + 1;

  -- Confirm received: $699.12 + $90.88; a second press (Coming due and Who's coming both offer it) writes nothing.
  v_res := club_event_team_bill_received(v_org, v_m.id, v_today, 'etransfer', '88213', null, 'Riverdale treasurer', 79000);
  v_total := v_total + 1;
  select * into v_m from club_event_payments where id = v_m.id;
  if v_m.state <> 'paid' or (select sum(amount) from accounting_entries where source_entity_id = v_m.id and source_module = 'club_event' and status = 'posted' and category = 'event_tickets') <> 699.12
     or (select sum(amount) from accounting_entries where source_entity_id = v_m.id and source_module = 'club_event' and status = 'posted' and category = 'gst_hst_collected') <> 90.88
     or (select sum(amount) from accounting_entries where source_entity_id = v_m.id and source_module = 'club_event_team_bill' and status = 'posted') <> 790 then
    raise exception 'TEAM CHANGE FIXTURE FAIL: A6 confirm state %', v_m.state;
  end if; v_ok := v_ok + 1;
  v_total := v_total + 1;
  begin
    perform club_event_team_bill_received(v_org, v_m.id, v_today, 'etransfer', null, null, 'Riverdale treasurer', 79000);
    raise exception 'TEAM CHANGE FIXTURE FAIL: A7 second press';
  exception when sqlstate 'ES035' then v_ok := v_ok + 1; end;
  -- Undo: the three lines void, the pay line back to sent; then the confirm again.
  perform club_event_payment_undo(v_org, v_m.id, null, 'Riverdale treasurer');
  select * into v from club_event_team_bill_money(v_m.id);
  v_total := v_total + 1;
  if (select state from club_event_payments where id = v_m.id) <> 'held' or v.waiting <> 79000 or v.paid <> 0
     or exists (select 1 from accounting_entries where source_entity_id = v_m.id and status = 'posted') then
    raise exception 'TEAM CHANGE FIXTURE FAIL: A8 undo';
  end if; v_ok := v_ok + 1;
  perform club_event_payment_received(v_org, v_m.id, v_today, 'cheque', null, null, 'Riverdale treasurer');
  v_total := v_total + 1;
  if (select state from club_event_payments where id = v_m.id) <> 'paid' then raise exception 'TEAM CHANGE FIXTURE FAIL: A9 again'; end if;
  v_ok := v_ok + 1;

  -- ══ B · paid, then a yes ══
  insert into club_events (org_id, name, kind, starts_on, ends_on, all_day, start_time, location, shown_to, signups_on, who_signs_up,
                           price_kind, price_adult_cents, price_child_cents, tax_class, how_to_pay)
  values (v_org, 'Team change fixture B', 'banquet', v_today + 30, v_today + 30, false, '18:00', 'Fixture hall', 'everyone', true, 'team',
          'adult_child', 4000, 1500, 'taxable', 'E-transfer to the treasurer.') returning id into v_ev;
  insert into club_event_listings (event_id, org_id, scope, rep_team_id) values (v_ev, v_org, 'rep', null);
  perform club_event_team_list_set(v_org, v_ev, v_team, 'Fixture team', 'send', v_base, '{}'::jsonb, null, 'Jordan Lee', true, v_bill);
  select * into v_m from club_event_payments where event_id = v_ev;
  perform club_event_team_bill_received(v_org, v_m.id, v_today, 'etransfer', null, null, 'Riverdale treasurer', 74000);
  select jsonb_agg(e) into v_less from jsonb_array_elements(v_base) e where e->>'key' not in ('a:ch000011', 'a:ch000012');
  perform club_event_team_list_set(v_org, v_ev, v_team, 'Fixture team', 'send', v_less, '{}'::jsonb, null, 'Jordan Lee', true, '{"expectSent": true}'::jsonb);
  select * into v_q from club_event_team_requests where payment_id = v_m.id and state = 'open';
  v_res := club_event_team_request_answer(v_org, v_q.id, true, null, 'Riverdale treasurer', 3000);
  select * into v_n from club_event_credit_notes where payment_id = v_m.id order by seq desc limit 1;
  select * into v_r from club_event_refunds where id = (v_res->>'refundId')::uuid;
  v_total := v_total + 1;
  if v_n.amount_cents <> 3000 or v_n.tax_cents <> 345 or v_r.amount_cents <> 3000 or v_r.tickets_tax_cents <> 345 or v_r.status <> 'by_hand'
     or 8513 - 345 <> club_event_tax_inside(71000, 1300) then
    raise exception 'TEAM CHANGE FIXTURE FAIL: B1 note %/% refund %/%', v_n.amount_cents, v_n.tax_cents, v_r.amount_cents, v_r.tickets_tax_cents;
  end if; v_ok := v_ok + 1;
  perform club_event_refund_marked(v_org, v_r.id, v_today, 'etransfer', null, 'Riverdale treasurer');
  v_total := v_total + 1;
  if (select sum(amount) from accounting_entries where source_entity_id = v_m.id and source_module = 'club_event' and status = 'posted' and entry_type = 'expense' and category = 'event_tickets') <> 26.55
     or (select sum(amount) from accounting_entries where source_entity_id = v_m.id and source_module = 'club_event' and status = 'posted' and entry_type = 'expense' and category = 'gst_hst_collected') <> 3.45
     or (select sum(amount) from accounting_entries where source_entity_id = v_m.id and source_module = 'club_event_team_bill' and status = 'posted' and entry_type = 'income') <> 30
     or (select sum(back_cents) from club_event_team_bill_pays where payment_id = v_m.id) <> 3000
     or (select status from club_event_refunds where id = v_r.id) <> 'succeeded'
     or (select count(*) from club_event_credit_notes where payment_id = v_m.id) <> 1 then
    raise exception 'TEAM CHANGE FIXTURE FAIL: B2 refund given';
  end if; v_ok := v_ok + 1;

  -- ══ C · sent, then 2 adults added ══
  insert into club_events (org_id, name, kind, starts_on, ends_on, all_day, start_time, location, shown_to, signups_on, who_signs_up,
                           price_kind, price_adult_cents, price_child_cents, tax_class, how_to_pay)
  values (v_org, 'Team change fixture C', 'banquet', v_today + 30, v_today + 30, false, '18:00', 'Fixture hall', 'everyone', true, 'team',
          'adult_child', 4000, 1500, 'taxable', 'E-transfer to the treasurer.') returning id into v_ev;
  insert into club_event_listings (event_id, org_id, scope, rep_team_id) values (v_ev, v_org, 'rep', null);
  perform club_event_team_list_set(v_org, v_ev, v_team, 'Fixture team', 'send', v_base, '{}'::jsonb, null, 'Jordan Lee', true, v_bill);
  select * into v_m from club_event_payments where event_id = v_ev;
  perform club_event_team_bill_sent(v_org, v_m.id, v_team, v_today, 'etransfer', null, null, 'Sam Ortiz', 74000);
  -- F · a price the club moved since the bill refuses an add.
  update club_events set price_adult_cents = 4500 where id = v_ev;
  v_total := v_total + 1;
  begin
    perform club_event_team_list_set(v_org, v_ev, v_team, 'Fixture team', 'send', v_more, '{}'::jsonb, null, 'Jordan Lee', true, '{"expectSent": true}'::jsonb);
    raise exception 'TEAM CHANGE FIXTURE FAIL: F price moved';
  exception when sqlstate 'ES069' then v_ok := v_ok + 1; end;
  update club_events set price_adult_cents = 4000 where id = v_ev;
  perform club_event_team_list_set(v_org, v_ev, v_team, 'Fixture team', 'send', v_more, '{}'::jsonb, null, 'Jordan Lee', true, '{"expectSent": true, "expectTotal": 82000, "expectTax": 9434}'::jsonb);
  select * into v from club_event_team_bill_money(v_m.id);
  v_total := v_total + 1;
  if v.total <> 82000 or v.waiting <> 74000 or v.uncovered <> 8000 then raise exception 'TEAM CHANGE FIXTURE FAIL: C1 % % %', v.total, v.waiting, v.uncovered; end if;
  v_ok := v_ok + 1;
  perform club_event_team_bill_received(v_org, v_m.id, v_today, 'etransfer', null, null, 'Riverdale treasurer', 74000);
  v_total := v_total + 1;
  if (select sum(amount) from accounting_entries where source_entity_id = v_m.id and source_module = 'club_event' and status = 'posted' and category = 'gst_hst_collected') <> 85.13
     or (select state from club_event_payments where id = v_m.id) <> 'held' then
    raise exception 'TEAM CHANGE FIXTURE FAIL: C2 first confirm';
  end if; v_ok := v_ok + 1;
  perform club_event_team_bill_sent(v_org, v_m.id, v_team, v_today, 'etransfer', null, null, 'Sam Ortiz', 8000);
  perform club_event_team_bill_received(v_org, v_m.id, v_today, 'etransfer', null, null, 'Riverdale treasurer', 8000);
  v_total := v_total + 1;
  if (select sum(amount) from accounting_entries where source_entity_id = v_m.id and source_module = 'club_event' and status = 'posted' and category = 'gst_hst_collected') <> 94.34
     or (select sum(amount) from accounting_entries where source_entity_id = v_m.id and source_module = 'club_event' and status = 'posted' and category = 'event_tickets') <> 725.66
     or (select count(*) from club_event_team_bill_pays where payment_id = v_m.id and received_on is not null) <> 2
     or (select state from club_event_payments where id = v_m.id) <> 'paid' then
    raise exception 'TEAM CHANGE FIXTURE FAIL: C3 second confirm';
  end if; v_ok := v_ok + 1;

  -- ══ D · exempt: a yes reissues the bill lower ══
  insert into club_events (org_id, name, kind, starts_on, ends_on, all_day, start_time, location, shown_to, signups_on, who_signs_up,
                           price_kind, price_adult_cents, price_child_cents, tax_class, how_to_pay)
  values (v_org, 'Team change fixture D', 'camp', v_today + 30, v_today + 30, false, '18:00', 'Fixture hall', 'everyone', true, 'team',
          'adult_child', 4000, 1500, 'exempt', 'E-transfer to the treasurer.') returning id into v_ev;
  insert into club_event_listings (event_id, org_id, scope, rep_team_id) values (v_ev, v_org, 'rep', null);
  perform club_event_team_list_set(v_org, v_ev, v_team, 'Fixture team', 'send', v_base, '{}'::jsonb, null, 'Jordan Lee', true, '{"expectSent": false}'::jsonb);
  select * into v_m from club_event_payments where event_id = v_ev;
  perform club_event_team_list_set(v_org, v_ev, v_team, 'Fixture team', 'send', v_more, '{}'::jsonb, null, 'Jordan Lee', true, '{"expectSent": true, "expectTotal": 82000, "expectTax": 0}'::jsonb);
  select jsonb_agg(e) into v_less from jsonb_array_elements(v_more) e where e->>'key' not in ('a:ch000011', 'a:ch000012');
  perform club_event_team_list_set(v_org, v_ev, v_team, 'Fixture team', 'send', v_less, '{}'::jsonb, null, 'Jordan Lee', true, '{"expectSent": true}'::jsonb);
  select * into v_q from club_event_team_requests where payment_id = v_m.id and state = 'open';
  perform club_event_team_request_answer(v_org, v_q.id, true, null, 'Riverdale treasurer', 3000);
  select * into v_m from club_event_payments where id = v_m.id;
  v_total := v_total + 1;
  if v_m.team_version <> 3 or v_m.total_cents <> 79000 or v_m.tax_cents <> 0 or v_m.child_count <> 10
     or exists (select 1 from club_event_credit_notes where payment_id = v_m.id)
     or not exists (select 1 from club_event_team_bill_versions where payment_id = v_m.id and version = 3 and change = 'lower' and off_children = 2) then
    raise exception 'TEAM CHANGE FIXTURE FAIL: D exempt v% %', v_m.team_version, v_m.total_cents;
  end if; v_ok := v_ok + 1;

  -- ══ E · Remove a name on a billed list, and F · Take the request back ══
  insert into club_events (org_id, name, kind, starts_on, ends_on, all_day, start_time, location, shown_to, signups_on, who_signs_up,
                           price_kind, price_adult_cents, price_child_cents, tax_class, how_to_pay)
  values (v_org, 'Team change fixture E', 'banquet', v_today + 30, v_today + 30, false, '18:00', 'Fixture hall', 'everyone', true, 'team',
          'adult_child', 4000, 1500, 'taxable', 'E-transfer to the treasurer.') returning id into v_ev;
  insert into club_event_listings (event_id, org_id, scope, rep_team_id) values (v_ev, v_org, 'rep', null);
  perform club_event_team_list_set(v_org, v_ev, v_team, 'Fixture team', 'send', v_base, '{}'::jsonb, null, 'Jordan Lee', true, v_bill);
  select * into v_m from club_event_payments where event_id = v_ev;
  select * into v_s from club_event_signups where id = v_m.signup_id;
  select id into v_kid from club_event_signup_people where signup_id = v_s.id and list_key = 'a:ch000001';
  v_res := club_event_team_person_off(v_org, v_ev, v_s.id, v_kid, null, 'Riverdale treasurer', 1500);
  select * into v_n from club_event_credit_notes where payment_id = v_m.id;
  v_total := v_total + 1;
  if not (v_res->>'ok')::boolean or v_n.amount_cents <> 1500 or v_n.tax_cents <> 172
     or (select taken_off_at from club_event_signup_people where id = v_kid) is null then
    raise exception 'TEAM CHANGE FIXTURE FAIL: E remove %', v_res;
  end if; v_ok := v_ok + 1;
  select jsonb_agg(e) into v_less from jsonb_array_elements(v_base) e where e->>'key' not in ('a:ch000011', 'a:ch000012', 'a:ch000001');
  perform club_event_team_list_set(v_org, v_ev, v_team, 'Fixture team', 'send', v_less, '{}'::jsonb, null, 'Jordan Lee', true, '{"expectSent": true}'::jsonb);
  v_res := club_event_team_request_take_back(v_org, v_ev, v_team);
  v_total := v_total + 1;
  if not (v_res->>'ok')::boolean or exists (select 1 from club_event_team_requests where signup_id = v_s.id and state = 'open')
     or club_event_people_coming(v_ev) <> 25 then
    raise exception 'TEAM CHANGE FIXTURE FAIL: F take back %', v_res;
  end if; v_ok := v_ok + 1;

  -- ══ G · a yes while a sent payment waits ══
  insert into club_events (org_id, name, kind, starts_on, ends_on, all_day, start_time, location, shown_to, signups_on, who_signs_up,
                           price_kind, price_adult_cents, price_child_cents, tax_class, how_to_pay)
  values (v_org, 'Team change fixture G', 'banquet', v_today + 30, v_today + 30, false, '18:00', 'Fixture hall', 'everyone', true, 'team',
          'adult_child', 4000, 1500, 'taxable', 'E-transfer to the treasurer.') returning id into v_ev;
  insert into club_event_listings (event_id, org_id, scope, rep_team_id) values (v_ev, v_org, 'rep', null);
  perform club_event_team_list_set(v_org, v_ev, v_team, 'Fixture team', 'send', v_base, '{}'::jsonb, null, 'Jordan Lee', true, v_bill);
  select * into v_m from club_event_payments where event_id = v_ev;
  perform club_event_team_bill_sent(v_org, v_m.id, v_team, v_today, 'etransfer', null, null, 'Sam Ortiz', 74000);
  select jsonb_agg(e) into v_less from jsonb_array_elements(v_base) e where e->>'key' not in ('a:ch000011', 'a:ch000012');
  perform club_event_team_list_set(v_org, v_ev, v_team, 'Fixture team', 'send', v_less, '{}'::jsonb, null, 'Jordan Lee', true, '{"expectSent": true}'::jsonb);
  select * into v_q from club_event_team_requests where payment_id = v_m.id and state = 'open';
  v_res := club_event_team_request_answer(v_org, v_q.id, true, null, 'Riverdale treasurer', 3000);
  select * into v from club_event_team_bill_money(v_m.id);
  v_total := v_total + 1;
  if (v_res->>'refundId') is not null or v.uncovered <> 0 or v.waiting <> 74000 then raise exception 'TEAM CHANGE FIXTURE FAIL: G1 %', v_res; end if;
  v_ok := v_ok + 1;
  v_res := club_event_team_bill_received(v_org, v_m.id, v_today, 'etransfer', null, null, 'Riverdale treasurer', 74000);
  select * into v_r from club_event_refunds where id = (v_res->>'refundId')::uuid;
  v_total := v_total + 1;
  if v_r.amount_cents <> 3000 or v_r.tickets_tax_cents <> 345 or (select state from club_event_payments where id = v_m.id) <> 'paid' then
    raise exception 'TEAM CHANGE FIXTURE FAIL: G2 refund at the confirm %', v_res;
  end if; v_ok := v_ok + 1;

  raise exception 'TEAM CHANGE FIXTURE OK: %/%', v_ok, v_total;
end $fixture$;
