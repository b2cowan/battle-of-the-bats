-- club-event-move-fixture.sql — Board Ready Stage 5 Part 4 Session 4B, Session 2 (mig 592): a paid event moves only through Move
-- this event. (Build prompt docs/projects/active/BOARD_READY_STAGE5_P4_S4B_BUILD_PROMPT.md Session 2; /legal 4B M1, M2, M5, S6,
-- S7, S8, S9; /accounting 4B SHOULD 3.)
--
-- DEV ONLY. Run:  node scripts/db-query.mjs --dev -f tests/sql/club-event-move-fixture.sql
-- ONE DO block that ENDS BY RAISING 'CLUB EVENT MOVE FIXTURE OK: n/n' (or '… FAIL …' at the first broken rule); the raise rolls
-- back every row it wrote.
--
--   1. every door refuses a new day, start time, several days, all day or venue while priced sign-ups stand (ES051): the event
--      window's update, the API's, a Venue library rename's carry (the copied words) — and the end time stays free, stamped;
--   2. a free event (nobody priced) changes as today, silently;
--   3. Move this event refuses: nothing changed, a past day, a venue not the club's, nobody priced standing, a cancelled event,
--      an event that has started (ES052);
--   4. a move: the event changes, one move row, the paid and clearing payments stamped (a held one not), and the told list —
--      paid · held · taken_back — with the card-page family left out;
--   5. a request open at the move turns into the moved kind and can't be refused (/legal M2.2);
--   6. refuse, move, ask again: the door is back for the person refused before the move, and there is no Say no (M2.3);
--   7. the moved request's quote carries the fee share whatever the tick; its yes writes a credit note on the NEW day "(moved
--      from …)" and a receipt version carrying the new day (SHOULD 3);
--   8. a family that pays after the move asks the ordinary kind (owner 2026-12-03);
--   8b. a family held at the move takes the new day on its record; receipt and notes name one day (/accounting re-check);
--   9. the 7-day reminder claims an after-move request once, never an ordinary one (/legal S7);
--   9b. a moved request whose payment was taken back since closes with a no (the club has nothing left to refund);
--  10. no move row, receipt version or request carries a person's name;
--  11. the clean-up (tab 7): a withdrawn person's name stays until the sign-up's clean-up, then goes with it;
--  12. a deletion request never removes the payer's name from a record with a credit note (the sweep keeps the payer, the note
--      and the receipt versions).
do $fixture$
declare
  v_org uuid; v_venue uuid; v_venue2 uuid; v_ev uuid; v_free uuid; v_s uuid; v_s2 uuid; v_s3 uuid; v_s4 uuid; v_s5 uuid; v_s6 uuid;
  v_m public.club_event_payments%rowtype; v_m2 public.club_event_payments%rowtype; v_r public.club_event_refunds%rowtype;
  v_n public.club_event_credit_notes%rowtype; v_rc public.club_event_receipts%rowtype; v_q uuid; v_q2 uuid; v_res jsonb; v_pay uuid;
  v_ok int := 0; v_total int := 0; v_k uuid; v_d uuid; v_x record; v_code text; v_msg text; v_kinds text; v_day date;
  v_today date := (now() at time zone 'America/Toronto')::date;
  v_five jsonb := '[{"firstName":"Daniel","lastName":"O","child":false},{"firstName":"Ngozi","lastName":"O","child":false},{"firstName":"Ada","lastName":"O","child":true},{"firstName":"Tobi","lastName":"O","child":true},{"firstName":"Kemi","lastName":"O","child":true}]';
  v_two jsonb := '[{"firstName":"Priya","lastName":"S","child":false},{"firstName":"Maya","lastName":"S","child":true}]';
  v_contact jsonb := '{"name":"Daniel Fixture","email":"daniel.fixture@example.com"}';
  v_card jsonb := '{"taxRateBp": 1300, "taxName": "HST", "rail": "card", "feePayer": "family", "feeCents": 588, "expectCharge": 13088, "expectTotal": 12500, "expectTax": 1438}';
  v_paid jsonb := '{"taxRateBp": 1300, "taxName": "HST"}';
begin
  select e.org_id into v_org from club_events e
   where exists (select 1 from org_venues v where v.org_id = e.org_id and v.is_active)
   group by e.org_id order by count(*) desc limit 1;
  if v_org is null then raise exception 'CLUB EVENT MOVE FIXTURE FAIL: no club with events and a venue on dev'; end if;
  select v.id into v_venue from org_venues v where v.org_id = v_org and v.is_active order by v.name limit 1;
  select v.id into v_venue2 from org_venues v where v.org_id = v_org and v.is_active and v.id <> v_venue order by v.name limit 1;
  v_venue2 := coalesce(v_venue2, v_venue);
  insert into club_refund_policies (org_id, policy) values (v_org, 'Full refund up to 14 days before.')
  on conflict (org_id) do update set policy = excluded.policy;
  insert into club_sponsorship_settings (org_id, gst_hst_registered, gst_hst_number, gst_hst_registered_from)
  values (v_org, true, '812345678RT0001', v_today - 1)
  on conflict (org_id) do update set gst_hst_registered = true, gst_hst_number = '812345678RT0001', gst_hst_registered_from = v_today - 1;
  insert into club_events (org_id, name, kind, starts_on, ends_on, all_day, start_time, end_time, org_venue_id, location, shown_to,
                           signups_on, signup_spots, price_kind, price_adult_cents, price_child_cents, tax_class, hold_days, how_to_pay)
  select v_org, 'Move fixture banquet', 'banquet', v_today + 30, v_today + 30, false, '18:00', '22:00', v.id, v.name, 'everyone', true, 80,
         'adult_child', 4000, 1500, 'taxable', 7, 'E-transfer to the treasurer.'
    from org_venues v where v.id = v_venue
  returning id into v_ev;
  -- paid by card (Daniel's five), recorded and paid (Priya), held unpaid, recorded then taken back, a family still on the card page
  v_s := club_event_signup_place(v_org, v_ev, 'MOVE0001', v_contact, v_five, '[]'::jsonb, v_card);
  select * into v_m from club_event_payments where signup_id = v_s;
  v_pay := club_event_online_open(gen_random_uuid(), v_org, v_m.id, 'acct_fixture', 'x', 'daniel.fixture@example.com', 1.78, 3.5, 1.5, false, 'cs_fixture_mv_1');
  perform club_event_online_land(v_pay, now(), 'pi_fixture_mv1', 'ch_fixture_mv1', 'visa', '4242');
  v_s2 := club_event_signup_place(v_org, v_ev, 'MOVE0002', '{"name":"Priya Fixture","email":"priya.fixture@example.com"}', v_two, '[]'::jsonb, v_paid);
  perform club_event_payment_received(v_org, (select id from club_event_payments where signup_id = v_s2), v_today, 'etransfer', null, null, 'Fixture Treasurer');
  -- today's line (mig 648): an empty or old "cancels or moves" line on a by-hand hold is promised at the move, so it would ask as the
  -- moved kind after paying; check 8 is about a family that pays after the move under today's line.
  v_s3 := club_event_signup_place(v_org, v_ev, 'MOVE0003', '{"name":"Held Fixture","email":"held.fixture@example.com"}', v_two, '[]'::jsonb,
    v_paid || '{"fixedLine": "If the club cancels this event, it refunds what you paid. If the club moves it, the club decides under the refund policy above."}'::jsonb);
  v_s4 := club_event_signup_place(v_org, v_ev, 'MOVE0004', '{"name":"Back Fixture","email":"back.fixture@example.com"}', v_two, '[]'::jsonb, v_paid);
  perform club_event_payment_received(v_org, (select id from club_event_payments where signup_id = v_s4), v_today, 'etransfer', null, null, 'Fixture Treasurer');
  update club_event_payments set reversed_at = now() where signup_id = v_s4;   -- a payment taken back (the fixture's shortcut)
  v_s5 := club_event_signup_place(v_org, v_ev, 'MOVE0005', '{"name":"Page Fixture","email":"page.fixture@example.com"}', v_five, '[]'::jsonb, v_card);

  -- ── 1 · every other door refuses; the end time stays free ──
  v_total := v_total + 1;
  foreach v_msg in array array['day', 'start', 'several', 'allday', 'venue', 'words'] loop
    v_code := null;
    begin
      case v_msg
        when 'day' then update club_events set starts_on = v_today + 31, ends_on = v_today + 31 where id = v_ev;
        when 'start' then update club_events set start_time = '19:00' where id = v_ev;
        when 'several' then update club_events set ends_on = v_today + 31 where id = v_ev;
        when 'allday' then update club_events set all_day = true, start_time = null, end_time = null where id = v_ev;
        when 'venue' then update club_events set org_venue_id = null where id = v_ev;
        -- a Venue library rename carries the new words into upcoming events (lib/venue-library-server.ts carryWordsForward)
        else update club_events set location = 'Renamed hall', location_address = '1 New St' where org_venue_id = v_venue and id = v_ev;
      end case;
    exception when others then v_code := sqlstate;
    end;
    if v_code is distinct from 'ES051' then raise exception 'CLUB EVENT MOVE FIXTURE FAIL 1a: % went through (%)', v_msg, v_code; end if;
  end loop;
  update club_events set end_time = '23:00' where id = v_ev;
  if (select end_time_changed_at from club_events where id = v_ev) is null
     or (select starts_on from club_events where id = v_ev) <> v_today + 30 then
    raise exception 'CLUB EVENT MOVE FIXTURE FAIL 1b: the end time';
  end if;
  v_ok := v_ok + 1;

  -- ── 2 · a free event changes as today ──
  v_total := v_total + 1;
  insert into club_events (org_id, name, kind, starts_on, ends_on, all_day, start_time, org_venue_id, location, shown_to, signups_on, signup_spots)
  select v_org, 'Move fixture social', 'other', v_today + 20, v_today + 20, false, '18:00', v.id, v.name, 'everyone', true, 40
    from org_venues v where v.id = v_venue returning id into v_free;
  perform club_event_signup_place(v_org, v_free, 'MOVE0010', v_contact, v_two, '[]'::jsonb, null);
  update club_events set starts_on = v_today + 21, ends_on = v_today + 21, start_time = '19:00' where id = v_free;
  if (select starts_on from club_events where id = v_free) <> v_today + 21 then raise exception 'CLUB EVENT MOVE FIXTURE FAIL 2'; end if;
  v_ok := v_ok + 1;

  -- ── 3 · Move this event refuses ──
  v_total := v_total + 1;
  foreach v_msg in array array['nothing', 'day_past', 'venue_gone', 'no_one'] loop
    v_code := null;
    begin
      case v_msg
        when 'nothing' then perform club_event_move(v_org, v_ev, v_today + 30, null, false, '18:00', '21:00', v_venue, null, 'Fixture Owner');
        when 'day_past' then perform club_event_move(v_org, v_ev, v_today - 1, null, false, '18:00', '22:00', v_venue, null, 'Fixture Owner');
        when 'venue_gone' then perform club_event_move(v_org, v_ev, v_today + 31, null, false, '18:00', '22:00', gen_random_uuid(), null, 'Fixture Owner');
        else perform club_event_move(v_org, v_free, v_today + 22, null, false, '18:00', null, v_venue, null, 'Fixture Owner');
      end case;
    exception when others then v_code := sqlstate; get stacked diagnostics v_kinds = message_text;
    end;
    if v_code is distinct from 'ES052' or v_kinds <> v_msg then raise exception 'CLUB EVENT MOVE FIXTURE FAIL 3: % gave % %', v_msg, v_code, v_kinds; end if;
  end loop;
  -- started: an event that began at 00:01 today
  insert into club_events (org_id, name, kind, starts_on, ends_on, all_day, start_time, org_venue_id, location, shown_to)
  select v_org, 'Move fixture breakfast', 'other', v_today, v_today, false, '00:01', v.id, v.name, 'staff' from org_venues v where v.id = v_venue
  returning id into v_d;
  begin
    perform club_event_move(v_org, v_d, v_today + 1, null, false, '08:00', null, v_venue, null, 'Fixture Owner');
    v_code := null;
  exception when others then v_code := sqlstate; get stacked diagnostics v_kinds = message_text;
  end;
  if v_code is distinct from 'ES052' or v_kinds <> 'started' then raise exception 'CLUB EVENT MOVE FIXTURE FAIL 3b: started % %', v_code, v_kinds; end if;
  v_ok := v_ok + 1;

  -- a request open at the move (Daniel asks for Kemi) and a no before it (Priya's Maya)
  select id into v_k from club_event_signup_people where signup_id = v_s and first_name = 'Kemi';
  v_q := club_event_withdraw_ask(v_org, v_s, 0, array[v_k]);
  select id into v_d from club_event_signup_people where signup_id = v_s2 and first_name = 'Maya';
  v_q2 := club_event_withdraw_ask(v_org, v_s2, 0, array[v_d]);
  perform club_event_withdraw_answer(v_org, v_q2, false, false, null, 'Fixture Owner');
  begin
    perform club_event_withdraw_ask(v_org, v_s2, 0, array[v_d]); v_code := null;
  exception when others then v_code := sqlstate;
  end;
  if v_code is distinct from 'ES046' then raise exception 'CLUB EVENT MOVE FIXTURE FAIL pre: a no did not close the door (%)', v_code; end if;

  -- one transaction shares one clock: put the payments made before the move an hour back, so paid_at can be told from the move's moment
  update club_event_payments set paid_at = now() - interval '1 hour' where signup_id in (v_s, v_s2, v_s4);

  -- ── 4 · the move ──
  v_total := v_total + 1;
  v_day := v_today + 37;
  v_res := club_event_move(v_org, v_ev, v_day, null, false, '18:30', '22:30', v_venue2, null, 'Fixture Owner');
  select string_agg(s->>'kind', ',' order by s->>'kind') into v_kinds from jsonb_array_elements(v_res->'signups') s;
  if (select starts_on from club_events where id = v_ev) <> v_day or (select start_time from club_events where id = v_ev) <> '18:30'
     or (select org_venue_id from club_events where id = v_ev) <> v_venue2
     or (select count(*) from club_event_moves where event_id = v_ev) <> 1
     or (select from_starts_on from club_event_moves where event_id = v_ev) <> v_today + 30
     or (select moved_at from club_event_payments where signup_id = v_s) is null
     or (select moved_at from club_event_payments where signup_id = v_s2) is null
     or (select moved_at from club_event_payments where signup_id = v_s3) is not null
     or v_kinds <> 'held,paid,paid,taken_back'
     or (v_res->'signups')::text like '%' || v_s5::text || '%' then
    raise exception 'CLUB EVENT MOVE FIXTURE FAIL 4: the move %', v_res;
  end if;
  v_ok := v_ok + 1;

  -- ── 5 · the open request is the moved kind now; no Say no ──
  v_total := v_total + 1;
  begin
    perform club_event_withdraw_answer(v_org, v_q, false, false, null, 'Fixture Owner'); v_code := null;
  exception when others then v_code := sqlstate;
  end;
  if (select kind from club_event_withdraw_requests where id = v_q) <> 'moved' or v_code is distinct from 'ES046' then
    raise exception 'CLUB EVENT MOVE FIXTURE FAIL 5: % %', (select kind from club_event_withdraw_requests where id = v_q), v_code;
  end if;
  v_ok := v_ok + 1;

  -- ── 6 · refuse, move, ask again: the door is back, no Say no ──
  v_total := v_total + 1;
  v_q2 := club_event_withdraw_ask(v_org, v_s2, 0, array[v_d]);
  begin
    perform club_event_withdraw_answer(v_org, v_q2, false, false, null, 'Fixture Owner'); v_code := null;
  exception when others then v_code := sqlstate;
  end;
  if (select kind from club_event_withdraw_requests where id = v_q2) <> 'moved' or v_code is distinct from 'ES046' then
    raise exception 'CLUB EVENT MOVE FIXTURE FAIL 6: % %', (select kind from club_event_withdraw_requests where id = v_q2), v_code;
  end if;
  v_ok := v_ok + 1;

  -- ── 7 · the fee share always; the note on the new day, moved from the old ──
  v_total := v_total + 1;
  select * into v_x from club_event_withdraw_quote(v_q, false);
  if v_x.tickets <> 1500 or v_x.fee <> 71 or v_x.fee_tax <> 8 then
    raise exception 'CLUB EVENT MOVE FIXTURE FAIL 7a: the quote % % %', v_x.tickets, v_x.fee, v_x.fee_tax;
  end if;
  v_res := club_event_withdraw_answer(v_org, v_q, true, false, null, 'Fixture Owner');
  select * into v_r from club_event_refunds where id = (v_res->>'refundId')::uuid;
  perform club_event_refund_answer(v_r.id, 're_fixture_mv1', 'succeeded', null, v_today);
  select * into v_n from club_event_credit_notes where refund_id = v_r.id;
  select * into v_rc from club_event_receipts where payment_id = v_m.id order by version desc limit 1;
  if v_r.amount_cents <> 1571 or v_n.event_starts_on <> v_day or v_n.event_moved_from <> v_today + 30
     or (v_rc.body->'event'->>'day')::date <> v_day or (v_rc.body->'event'->>'movedFrom')::date <> v_today + 30
     or (select event_starts_on from club_event_payments where id = v_m.id) <> v_today + 30 then
    raise exception 'CLUB EVENT MOVE FIXTURE FAIL 7b: note % % receipt %', v_n.event_starts_on, v_n.event_moved_from, v_rc.body->'event';
  end if;
  v_ok := v_ok + 1;

  -- ── 8 · paid after the move: the ordinary kind ──
  v_total := v_total + 1;
  perform club_event_payment_received(v_org, (select id from club_event_payments where signup_id = v_s3), v_today, 'etransfer', null, null, 'Fixture Treasurer');
  select id into v_d from club_event_signup_people where signup_id = v_s3 and first_name = 'Maya';
  v_q2 := club_event_withdraw_ask(v_org, v_s3, 0, array[v_d]);
  if (select kind from club_event_withdraw_requests where id = v_q2) <> 'ordinary' then
    raise exception 'CLUB EVENT MOVE FIXTURE FAIL 8: a payment after the move asked the moved kind';
  end if;
  v_ok := v_ok + 1;

  -- ── 8b · a family HELD at the move took the new day on its record, and its receipt names one day (/accounting Session 2 re-check) ──
  v_total := v_total + 1;
  select * into v_m2 from club_event_payments where signup_id = v_s3;
  if v_m2.event_starts_on <> v_day or v_m2.moved_at is not null or v_m2.paid_at is null or v_m2.paid_at < (select moved_at from club_event_moves where event_id = v_ev)
     or (club_event_receipt_body(v_m2, false)->'event'->>'day')::date <> v_day
     or (club_event_receipt_body(v_m2, false)->'event'->>'movedFrom') is not null
     or (select paid_at from club_event_payments where signup_id = v_s) >= (select moved_at from club_event_moves where event_id = v_ev)
     or (select event_starts_on from club_event_payments where signup_id = v_s) <> v_today + 30 then
    raise exception 'CLUB EVENT MOVE FIXTURE FAIL 8b: held-then-paid day % moved_at % paid_at %', v_m2.event_starts_on, v_m2.moved_at, v_m2.paid_at;
  end if;
  v_ok := v_ok + 1;

  -- ── 9 · the reminder: once, after-move requests only ──
  v_total := v_total + 1;
  select id into v_q from club_event_withdraw_requests where payment_id = (select id from club_event_payments where signup_id = v_s2) and state = 'open';
  update club_event_withdraw_requests set asked_at = now() - interval '8 days' where id in (v_q, v_q2);
  update club_event_payments set moved_at = now() - interval '8 days' where signup_id = v_s2;
  select count(*) into v_code from club_event_withdraw_reminders_due(now()) d where d.request_id in (v_q, v_q2);
  if v_code::int <> 1
     or (select reminded_at from club_event_withdraw_requests where id = v_q) is null
     or (select reminded_at from club_event_withdraw_requests where id = v_q2) is not null
     or (select count(*) from club_event_withdraw_reminders_due(now()) d where d.request_id in (v_q, v_q2)) <> 0 then
    raise exception 'CLUB EVENT MOVE FIXTURE FAIL 9: the reminder (claimed %; q % kind % state %)', v_code, v_q,
      (select kind from club_event_withdraw_requests where id = v_q), (select state from club_event_withdraw_requests where id = v_q);
  end if;
  v_ok := v_ok + 1;

  -- ── 9b · a moved request whose payment was taken back since can be closed with a no (review 2026-12-03) ──
  v_total := v_total + 1;
  update club_event_payments set reversed_at = now() where signup_id = v_s2;   -- a returned debit / lost dispute (the fixture's shortcut)
  perform club_event_withdraw_answer(v_org, v_q, false, false, null, 'Fixture Owner');
  if (select state from club_event_withdraw_requests where id = v_q) <> 'declined' then
    raise exception 'CLUB EVENT MOVE FIXTURE FAIL 9b: a moved request with its payment gone could not be closed';
  end if;
  v_ok := v_ok + 1;

  -- ── 11 · the clean-up (tab 7; Part 4 ruling 1; /legal 4B S4): a withdrawn person's name rides the sign-up's clock ──
  v_total := v_total + 1;
  if (select first_name from club_event_signup_people where id = v_k) is distinct from 'Kemi'
     or (select withdrawn_at from club_event_signup_people where id = v_k) is null then
    raise exception 'CLUB EVENT MOVE FIXTURE FAIL 11a: the withdrawn person left before the clean-up';
  end if;
  perform set_config('flhq.club_event_move', 'on', true);   -- the clock run forward (the guard passes it as a move)
  update club_events set starts_on = v_today - 100, ends_on = v_today - 100 where id = v_ev;
  perform set_config('flhq.club_event_move', 'off', true);
  perform club_event_signup_sweep();
  if exists (select 1 from club_event_signup_people where id = v_k) then
    raise exception 'CLUB EVENT MOVE FIXTURE FAIL 11b: the withdrawn person outlived the sign-up''s clean-up';
  end if;
  v_ok := v_ok + 1;

  -- ── 12 · a deletion request never removes the payer's name from a record with a credit note (the clean-up's sweep) ──
  v_total := v_total + 1;
  if (select contact_name from club_event_payments where id = v_m.id) is null
     or (select payer_name from club_event_credit_notes where id = v_n.id) is null
     or (select count(*) from club_event_receipts where payment_id = v_m.id) = 0 then
    raise exception 'CLUB EVENT MOVE FIXTURE FAIL 12: the payer left a record that has a credit note';
  end if;
  v_ok := v_ok + 1;

  -- ── 10 · counts only ──
  v_total := v_total + 1;
  if exists (select 1 from club_event_moves mv where mv.event_id = v_ev and row_to_json(mv)::text ~* '(Daniel|Kemi|Ngozi|Maya|Priya)')
     or exists (select 1 from club_event_receipts r join club_event_payments m on m.id = r.payment_id
                 where m.event_id = v_ev and (r.body - 'event')::text ~* '(Daniel|Kemi|Ngozi|Maya|Priya|Fixture)') then
    raise exception 'CLUB EVENT MOVE FIXTURE FAIL 10: a name';
  end if;
  v_ok := v_ok + 1;

  raise exception 'CLUB EVENT MOVE FIXTURE OK: %/%', v_ok, v_total;
end $fixture$;
