-- club-event-s5-gaps-fixture.sql — Board Ready Stage 5 Part 4 Session 5 (mig 594): three small gaps closed before paid events open.
-- (Build prompt docs/projects/active/BOARD_READY_STAGE5_P4_S5_BUILD_PROMPT.md section A.)
--
-- DEV ONLY. Run:  node scripts/db-query.mjs --dev -f tests/sql/club-event-s5-gaps-fixture.sql
-- ONE DO block that ENDS BY RAISING 'CLUB EVENT S5 GAPS FIXTURE OK: n/n' (or '… FAIL …' at the first broken rule); the raise rolls
-- back every row it wrote.
--
--   1. club_event_when_stamp() is the text lib/club-events.ts eventWhenStamp() builds (the day, last day, all-day flag, start, venue),
--      and the end time alone does not change it;
--   2. a sign-up that carries the stamp it read places; the same sign-up after a Move is refused (ES016) and holds nothing; one that
--      carries the new stamp places; one that carries no stamp (an older page) places as before;
--   3. a Move earlier ends a by-hand hold at the event's new closing moment, never before now; a Move later leaves it; a hold still
--      inside the new day is untouched;
--   3b. (owner 2026-12-03) the clamp is for by-hand holds only: a card hold keeps its own time; the move names the holds it cut;
--   4. a yes that carries the amount the club read answers only when the database's own quote under its locks is that amount (ES053
--      otherwise, and nothing opened); the older call with no amount still answers.
--   5. (gap 3, owner 2026-12-03) a held card or bank record is marked moved at a Move (a by-hand hold is not), takes the new day, is
--      left out of the move's told list, keeps its mark when it pays, files a moved-kind request with the fee share fixed in, and
--      the club may not say no.
do $fixture$
declare
  v_org uuid; v_venue uuid; v_ev uuid; v_s uuid; v_s2 uuid; v_s3 uuid; v_s4 uuid; v_s5 uuid; v_s6 uuid; v_s7 uuid; v_e public.club_events%rowtype;
  v_m public.club_event_payments%rowtype; v_pay uuid; v_q uuid; v_res jsonb; v_k uuid; v_x record; v_code text; v_stamp text; v_old text;
  v_before int; v_hold timestamptz; v_close timestamptz;
  v_ok int := 0; v_total int := 0;
  v_today date := (now() at time zone 'America/Toronto')::date;
  v_five jsonb := '[{"firstName":"Daniel","lastName":"O","child":false},{"firstName":"Ngozi","lastName":"O","child":false},{"firstName":"Ada","lastName":"O","child":true},{"firstName":"Tobi","lastName":"O","child":true},{"firstName":"Kemi","lastName":"O","child":true}]';
  v_two jsonb := '[{"firstName":"Priya","lastName":"S","child":false},{"firstName":"Maya","lastName":"S","child":true}]';
  v_contact jsonb := '{"name":"Daniel Fixture","email":"daniel.fixture@example.com"}';
  v_card jsonb := '{"taxRateBp": 1300, "taxName": "HST", "rail": "card", "feePayer": "family", "feeCents": 588, "expectCharge": 13088, "expectTotal": 12500, "expectTax": 1438}';
begin
  select e.org_id into v_org from club_events e
   where exists (select 1 from org_venues v where v.org_id = e.org_id and v.is_active)
   group by e.org_id order by count(*) desc limit 1;
  if v_org is null then raise exception 'CLUB EVENT S5 GAPS FIXTURE FAIL: no club with events and a venue on dev'; end if;
  select v.id into v_venue from org_venues v where v.org_id = v_org and v.is_active order by v.name limit 1;
  insert into club_refund_policies (org_id, policy) values (v_org, 'Full refund up to 14 days before.')
  on conflict (org_id) do update set policy = excluded.policy;
  insert into club_sponsorship_settings (org_id, gst_hst_registered, gst_hst_number, gst_hst_registered_from)
  values (v_org, true, '812345678RT0001', v_today - 1)
  on conflict (org_id) do update set gst_hst_registered = true, gst_hst_number = '812345678RT0001', gst_hst_registered_from = v_today - 1;
  insert into club_events (org_id, name, kind, starts_on, ends_on, all_day, start_time, end_time, org_venue_id, location, shown_to,
                           signups_on, signup_spots, price_kind, price_adult_cents, price_child_cents, tax_class, hold_days, how_to_pay)
  select v_org, 'S5 gaps fixture banquet', 'banquet', v_today + 30, v_today + 30, false, '18:00', '22:00', v.id, v.name, 'everyone', true, 80,
         'adult_child', 4000, 1500, 'taxable', 7, 'E-transfer to the treasurer.'
    from org_venues v where v.id = v_venue
  returning id into v_ev;

  -- ── 1 · the stamp is the text the code builds ──
  v_total := v_total + 1;
  select * into v_e from club_events where id = v_ev;
  v_stamp := club_event_when_stamp(v_e);
  if v_stamp is distinct from (v_today + 30)::text || '|' || (v_today + 30)::text || '|false|18:00|' || v_venue::text then
    raise exception 'CLUB EVENT S5 GAPS FIXTURE FAIL 1a: the stamp reads %', v_stamp;
  end if;
  update club_events set end_time = '23:00' where id = v_ev;
  select * into v_e from club_events where id = v_ev;
  if club_event_when_stamp(v_e) is distinct from v_stamp then raise exception 'CLUB EVENT S5 GAPS FIXTURE FAIL 1b: the end time changed the stamp'; end if;
  v_ok := v_ok + 1;

  -- ── 2 · a stale page is refused inside the lock, and holds nothing ──
  v_total := v_total + 1;
  v_s := club_event_signup_place(v_org, v_ev, 'S5GP0001', v_contact, v_two, '[]'::jsonb,
           jsonb_build_object('taxRateBp', 1300, 'taxName', 'HST', 'expectWhen', v_stamp));
  v_s2 := club_event_signup_place(v_org, v_ev, 'S5GP0002', '{"name":"Priya Fixture","email":"priya.fixture@example.com"}', v_two, '[]'::jsonb,
           jsonb_build_object('taxRateBp', 1300, 'taxName', 'HST'));   -- an older page: no stamp, places as before
  -- a card sign-up paid before the move (the move needs anyone priced to stand; this one lands paid)
  v_s3 := club_event_signup_place(v_org, v_ev, 'S5GP0003', v_contact, v_five, '[]'::jsonb, v_card || jsonb_build_object('expectWhen', v_stamp));
  select * into v_m from club_event_payments where signup_id = v_s3;
  v_pay := club_event_online_open(gen_random_uuid(), v_org, v_m.id, 'acct_fixture', 'x', 'daniel.fixture@example.com', 1.78, 3.5, 1.5, false, 'cs_fixture_s5_1');
  perform club_event_online_land(v_pay, now(), 'pi_fixture_s5_1', 'ch_fixture_s5_1', 'visa', '4242');
  v_old := v_stamp;
  perform club_event_move(v_org, v_ev, v_today + 31, null, false, '18:00', '22:00', v_venue, null, 'Fixture Owner');
  select * into v_e from club_events where id = v_ev;
  v_stamp := club_event_when_stamp(v_e);
  if v_stamp = v_old then raise exception 'CLUB EVENT S5 GAPS FIXTURE FAIL 2a: a move left the stamp alone'; end if;
  select count(*) into v_before from club_event_signups where event_id = v_ev;
  v_code := null;
  begin
    perform club_event_signup_place(v_org, v_ev, 'S5GP0004', v_contact, v_two, '[]'::jsonb,
              jsonb_build_object('taxRateBp', 1300, 'taxName', 'HST', 'expectWhen', v_old));
  exception when others then v_code := sqlstate;
  end;
  if v_code is distinct from 'ES016' or (select count(*) from club_event_signups where event_id = v_ev) <> v_before then
    raise exception 'CLUB EVENT S5 GAPS FIXTURE FAIL 2b: the stale page gave % (sign-ups % -> %)', v_code, v_before, (select count(*) from club_event_signups where event_id = v_ev);
  end if;
  v_code := null;
  begin
    perform club_event_signup_place(v_org, v_ev, 'S5GP0005', v_contact, v_five, '[]'::jsonb, v_card || jsonb_build_object('expectWhen', v_old));
  exception when others then v_code := sqlstate;
  end;
  if v_code is distinct from 'ES016' then raise exception 'CLUB EVENT S5 GAPS FIXTURE FAIL 2c: a stale card press gave %', v_code; end if;
  v_s4 := club_event_signup_place(v_org, v_ev, 'S5GP0006', '{"name":"New Fixture","email":"new.fixture@example.com"}', v_two, '[]'::jsonb,
            jsonb_build_object('taxRateBp', 1300, 'taxName', 'HST', 'expectWhen', v_stamp));
  v_s5 := club_event_signup_place(v_org, v_ev, 'S5GP0007', '{"name":"Old Page","email":"old.fixture@example.com"}', v_two, '[]'::jsonb,
            jsonb_build_object('taxRateBp', 1300, 'taxName', 'HST'));
  if v_s4 is null or v_s5 is null then raise exception 'CLUB EVENT S5 GAPS FIXTURE FAIL 2d'; end if;
  v_ok := v_ok + 1;

  -- ── 3 · a Move earlier ends a hold at the new closing moment; later leaves it ──
  v_total := v_total + 1;
  select held_until into v_hold from club_event_payments where signup_id = v_s;     -- placed before the first move: a 7-day hold
  if v_hold <= now() + interval '5 days' then raise exception 'CLUB EVENT S5 GAPS FIXTURE FAIL 3a: the hold is only %', v_hold; end if;
  -- move later: no hold changes
  perform club_event_move(v_org, v_ev, v_today + 40, null, false, '18:00', '22:00', v_venue, null, 'Fixture Owner');
  if (select held_until from club_event_payments where signup_id = v_s) <> v_hold then
    raise exception 'CLUB EVENT S5 GAPS FIXTURE FAIL 3b: a later move changed a hold';
  end if;
  -- move earlier than the hold: tomorrow evening
  perform club_event_move(v_org, v_ev, v_today + 1, null, false, '18:00', '22:00', v_venue, null, 'Fixture Owner');
  select * into v_e from club_events where id = v_ev;
  v_close := club_event_signups_close_at(v_e);
  select held_until into v_hold from club_event_payments where signup_id = v_s;
  if v_hold <> least(v_hold, v_close) or v_hold > v_close or v_hold < now() - interval '1 second' then
    raise exception 'CLUB EVENT S5 GAPS FIXTURE FAIL 3c: the hold % outlasts the new close %', v_hold, v_close;
  end if;
  if v_hold <> v_close then raise exception 'CLUB EVENT S5 GAPS FIXTURE FAIL 3d: the hold % is not the new close %', v_hold, v_close; end if;
  v_ok := v_ok + 1;

  -- ── 4 · the answer checks the amount the club read, under its locks ──
  v_total := v_total + 1;
  select id into v_k from club_event_signup_people where signup_id = v_s3 and first_name = 'Kemi';
  v_q := club_event_withdraw_ask(v_org, v_s3, 0, array[v_k]);
  select * into v_x from club_event_withdraw_quote(v_q, true);
  v_code := null;
  begin
    perform club_event_withdraw_answer(v_org, v_q, true, true, null, 'Fixture Owner', v_x.tickets + v_x.fee + 1);
  exception when others then v_code := sqlstate;
  end;
  if v_code is distinct from 'ES053' then raise exception 'CLUB EVENT S5 GAPS FIXTURE FAIL 4a: a different amount gave %', v_code; end if;
  if exists (select 1 from club_event_refunds where payment_id = (select id from club_event_payments where signup_id = v_s3))
     or (select state from club_event_withdraw_requests where id = v_q) <> 'open' then
    raise exception 'CLUB EVENT S5 GAPS FIXTURE FAIL 4b: a refused answer opened something';
  end if;
  v_res := club_event_withdraw_answer(v_org, v_q, true, true, null, 'Fixture Owner', v_x.tickets + v_x.fee);
  if v_res->>'answer' <> 'yes' or (v_res->>'amountCents')::int <> v_x.tickets + v_x.fee then
    raise exception 'CLUB EVENT S5 GAPS FIXTURE FAIL 4c: the right amount did not answer: %', v_res;
  end if;
  v_ok := v_ok + 1;

  -- ── 5 · a family still on Stripe's page at a Move (gap 3, owner 2026-12-03) ──
  v_total := v_total + 1;
  perform club_event_move(v_org, v_ev, v_today + 10, null, false, '18:00', '22:00', v_venue, null, 'Fixture Owner');   -- later, so a hold can outrun the next move
  select * into v_e from club_events where id = v_ev;
  v_stamp := club_event_when_stamp(v_e);
  v_s6 := club_event_signup_place(v_org, v_ev, 'S5GP0008', v_contact, v_five, '[]'::jsonb, v_card || jsonb_build_object('expectWhen', v_stamp));  -- card, held, Stripe's page open
  v_s7 := club_event_signup_place(v_org, v_ev, 'S5GP0009', '{"name":"Hand Fixture","email":"hand.fixture@example.com"}', v_two, '[]'::jsonb,
            jsonb_build_object('taxRateBp', 1300, 'taxName', 'HST', 'expectWhen', v_stamp));                                                 -- by hand, held
  -- Stretch the card hold well past the coming close, so ONLY the `rail is null` test keeps the move from cutting it (a 36-minute hold
  -- is always shorter than a close days away, which would make check 5d pass whatever the clamp read).
  update club_event_payments set held_until = now() + interval '20 days' where signup_id = v_s6;
  select held_until into v_hold from club_event_payments where signup_id = v_s6;
  select held_until into v_close from club_event_payments where signup_id = v_s7;
  v_res := club_event_move(v_org, v_ev, v_today + 3, null, false, '18:00', '22:00', v_venue, null, 'Fixture Owner');
  select * into v_e from club_events where id = v_ev;
  -- 5a: the held card record is marked moved; the held by-hand record is not
  if (select moved_at from club_event_payments where signup_id = v_s6) is null then raise exception 'CLUB EVENT S5 GAPS FIXTURE FAIL 5a: a held card record was not marked moved'; end if;
  if (select moved_at from club_event_payments where signup_id = v_s7) is not null then raise exception 'CLUB EVENT S5 GAPS FIXTURE FAIL 5b: a held by-hand record was marked moved'; end if;
  -- 5c: both held records take the new day
  if exists (select 1 from club_event_payments where signup_id in (v_s6, v_s7) and event_starts_on <> v_today + 3) then
    raise exception 'CLUB EVENT S5 GAPS FIXTURE FAIL 5c: a held record kept the old day';
  end if;
  -- 5d: the card hold keeps its own time; the by-hand hold is cut to the new close and the move says so
  if (select held_until from club_event_payments where signup_id = v_s6) <> v_hold then raise exception 'CLUB EVENT S5 GAPS FIXTURE FAIL 5d: the card hold was cut'; end if;
  if (select held_until from club_event_payments where signup_id = v_s7) <> club_event_signups_close_at(v_e)
     or (select held_until from club_event_payments where signup_id = v_s7) >= v_close then
    raise exception 'CLUB EVENT S5 GAPS FIXTURE FAIL 5e: the by-hand hold was not cut to the new close';
  end if;
  if not exists (select 1 from jsonb_array_elements(v_res->'signups') x where x->>'signupId' = v_s7::text and x->>'cutTo' is not null)
     or exists (select 1 from jsonb_array_elements(v_res->'signups') x where x->>'signupId' = v_s6::text) then
    raise exception 'CLUB EVENT S5 GAPS FIXTURE FAIL 5f: the move result is wrong: %', v_res;
  end if;
  -- 5g: the family pays after the move; the mark stays, its request is the moved kind, and the club may not say no
  select * into v_m from club_event_payments where signup_id = v_s6;
  v_pay := club_event_online_open(gen_random_uuid(), v_org, v_m.id, 'acct_fixture', 'x', 'daniel.fixture@example.com', 1.78, 3.5, 1.5, false, 'cs_fixture_s5_2');
  perform club_event_online_land(v_pay, now(), 'pi_fixture_s5_2', 'ch_fixture_s5_2', 'visa', '4242');
  select * into v_m from club_event_payments where signup_id = v_s6;
  if v_m.state <> 'paid' or v_m.moved_at is null or v_m.paid_at is null then
    raise exception 'CLUB EVENT S5 GAPS FIXTURE FAIL 5g: landed as % moved_at % paid_at %', v_m.state, v_m.moved_at, v_m.paid_at;
  end if;
  select id into v_k from club_event_signup_people where signup_id = v_s6 and first_name = 'Ada';
  v_q := club_event_withdraw_ask(v_org, v_s6, 0, array[v_k]);
  if (select kind from club_event_withdraw_requests where id = v_q) <> 'moved' then raise exception 'CLUB EVENT S5 GAPS FIXTURE FAIL 5h: the request is not the moved kind'; end if;
  select * into v_x from club_event_withdraw_quote(v_q, false);
  if v_x.fee <> v_x.fee_share or v_x.fee_share <= 0 then raise exception 'CLUB EVENT S5 GAPS FIXTURE FAIL 5i: the fee share is not fixed in: %', v_x; end if;
  v_code := null;
  begin
    perform club_event_withdraw_answer(v_org, v_q, false, false, null, 'Fixture Owner');
  exception when others then v_code := sqlstate;
  end;
  if v_code is distinct from 'ES046' then raise exception 'CLUB EVENT S5 GAPS FIXTURE FAIL 5j: Say no gave %', v_code; end if;
  -- 5k: the older call, with no amount, still answers a yes (the quote is then worked once, after the locks)
  v_res := club_event_withdraw_answer(v_org, v_q, true, false, null, 'Fixture Owner');
  if v_res->>'answer' <> 'yes' or (v_res->>'amountCents')::int <> v_x.tickets + v_x.fee then
    raise exception 'CLUB EVENT S5 GAPS FIXTURE FAIL 5k: a yes with no amount gave %', v_res;
  end if;
  v_ok := v_ok + 1;

  raise exception 'CLUB EVENT S5 GAPS FIXTURE OK: %/%', v_ok, v_total;
end $fixture$;
