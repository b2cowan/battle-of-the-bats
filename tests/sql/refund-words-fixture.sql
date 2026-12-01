-- refund-words-fixture.sql — refund wording per source (mig 580): the database's rules, proved on dev.
-- (Build prompt docs/projects/active/BOARD_READY_REFUND_WORDING_BUILD_PROMPT.md.)
--
-- DEV ONLY. Run:  node scripts/db-query.mjs --dev -f tests/sql/refund-words-fixture.sql
-- ONE DO block that ENDS BY RAISING: 'REFUND WORDS FIXTURE OK: n/n' on success, 'REFUND WORDS FIXTURE FAIL …' at the first
-- broken rule. Either way the raise rolls back every row it wrote.
--
--   1. a source's words are 1 to 300 characters and one row per source; an unknown source is refused;
--   2. an online payment keeps the words it opened with, and they can't be changed or removed (the guard);
--   3. a payment opened with no words (older code) can't be given any later (never backfilled);
--   4. the house-league open as older code calls it (no words) still resolves and keeps none; with words, keeps them;
--   5. a paid event sign-up that read the club policy while Club events have their own words is refused inside the lock (ES015);
--   6. the events' own words and the fixed line are kept;
--   7. where the code says events can't have their own words, the club policy applies and is kept;
--   8. older code (no words sent) is not compared, and keeps the club policy;
--   9. events' own words never open a paid sign-up without a club policy (ES013).
do $fixture$
declare
  v_org uuid; v_ev uuid; v_s uuid; v_m public.club_event_payments%rowtype; v_ok int := 0; v_total int := 0; v_detail text;
  v_team uuid; v_tour uuid; v_torg uuid; v_pay uuid; v_got text;
  v_reg uuid; v_season uuid; v_rorg uuid; v_owe numeric;
  v_today date := (now() at time zone 'America/Toronto')::date;
  v_people jsonb := '[{"firstName":"Ada","lastName":"O","child":false}]';
  v_contact jsonb := '{"name":"Pat Fixture","email":"pat.fixture@example.com"}';
begin
  select e.org_id into v_org from club_events e group by e.org_id order by count(*) desc limit 1;
  if v_org is null then raise exception 'REFUND WORDS FIXTURE FAIL: no club with events on dev'; end if;

  -- 1
  v_total := v_total + 1;
  delete from club_refund_source_words where org_id = v_org;
  begin
    insert into club_refund_source_words (org_id, source, words) values (v_org, 'event', '   ');
    raise exception 'REFUND WORDS FIXTURE FAIL 1a: blank words were kept';
  exception when check_violation then null; end;
  begin
    insert into club_refund_source_words (org_id, source, words) values (v_org, 'event', repeat('x', 301));
    raise exception 'REFUND WORDS FIXTURE FAIL 1b: 301 characters were kept';
  exception when check_violation then null; end;
  begin
    insert into club_refund_source_words (org_id, source, words) values (v_org, 'merch', 'No refunds.');
    raise exception 'REFUND WORDS FIXTURE FAIL 1c: an unknown source was kept';
  exception when check_violation then null; end;
  insert into club_refund_source_words (org_id, source, words) values (v_org, 'event', 'Tickets refunded until 7 days before.');
  begin
    insert into club_refund_source_words (org_id, source, words) values (v_org, 'event', 'Second row.');
    raise exception 'REFUND WORDS FIXTURE FAIL 1d: a second row for a source was kept';
  exception when unique_violation then v_ok := v_ok + 1; end;

  -- 2 and 3
  select t.id, t.tournament_id, tr.org_id into v_team, v_tour, v_torg
    from teams t join tournaments tr on tr.id = t.tournament_id
   where not exists (select 1 from online_payments p where p.team_id = t.id and p.status = 'open')
   limit 1;
  if v_team is null then raise exception 'REFUND WORDS FIXTURE FAIL: no tournament team on dev'; end if;
  v_total := v_total + 1;
  v_pay := gen_random_uuid();
  insert into online_payments (id, org_id, stripe_account_id, flow, tournament_id, team_id, scope, description, base_amount,
    fee_amount, application_fee_amount, total_amount, fee_payer, fee_pct, fee_flat, rail, livemode, stripe_checkout_session_id, refund_policy)
  values (v_pay, v_torg, 'acct_fixture', 'tournament_team', v_tour, v_team, 'full', 'Fixture', 10, 1, 0.5, 11, 'family', 3.5, 1.5,
    'card', false, 'cs_fixture_580_a', 'No refunds after the first game.');
  begin
    update online_payments set refund_policy = 'Different words.' where id = v_pay;
    raise exception 'REFUND WORDS FIXTURE FAIL 2a: the kept words were changed';
  exception when raise_exception then
    if sqlerrm like 'REFUND WORDS FIXTURE%' then raise; end if;
  end;
  begin
    update online_payments set refund_policy = null where id = v_pay;
    raise exception 'REFUND WORDS FIXTURE FAIL 2b: the kept words were removed';
  exception when raise_exception then
    if sqlerrm like 'REFUND WORDS FIXTURE%' then raise; end if;
  end;
  update online_payments set status = 'expired' where id = v_pay;
  select refund_policy into v_got from online_payments where id = v_pay;
  if v_got <> 'No refunds after the first game.' then raise exception 'REFUND WORDS FIXTURE FAIL 2c: %', v_got; end if;
  v_ok := v_ok + 1;

  v_total := v_total + 1;
  v_pay := gen_random_uuid();
  insert into online_payments (id, org_id, stripe_account_id, flow, tournament_id, team_id, scope, description, base_amount,
    fee_amount, application_fee_amount, total_amount, fee_payer, fee_pct, fee_flat, rail, livemode, stripe_checkout_session_id)
  values (v_pay, v_torg, 'acct_fixture', 'tournament_team', v_tour, v_team, 'full', 'Fixture', 10, 1, 0.5, 11, 'family', 3.5, 1.5,
    'card', false, 'cs_fixture_580_b');
  begin
    update online_payments set refund_policy = 'Backfilled words.' where id = v_pay;
    raise exception 'REFUND WORDS FIXTURE FAIL 3: words were added to a payment that kept none';
  exception when raise_exception then
    if sqlerrm like 'REFUND WORDS FIXTURE%' then raise; end if;
    v_ok := v_ok + 1;
  end;

  -- 4
  select r.id, r.season_id, r.org_id into v_reg, v_season, v_rorg
    from league_registrations r join league_seasons s on s.id = r.season_id
   where r.status = 'active' and coalesce(r.fee_amount, s.registration_fee, 0) - league_reg_received(r.id) >= 10
     and not exists (select 1 from online_payment_items i join online_payments p on p.id = i.online_payment_id and p.status in ('open', 'clearing')
                      where i.registration_id = r.id)
   limit 1;
  if v_reg is null then raise exception 'REFUND WORDS FIXTURE FAIL: no house-league child owing on dev'; end if;
  v_total := v_total + 1;
  v_pay := gen_random_uuid();
  perform online_payment_league_open(p_id => v_pay, p_org => v_rorg, p_stripe_account => 'acct_fixture', p_season => v_season,
    p_signup_key => 'FIXT580A', p_description => 'Fixture', p_payer_email => null, p_fee_amount => 1, p_application_fee => 0.5,
    p_fee_payer => 'family', p_fee_pct => 3.5, p_fee_flat => 1.5, p_livemode => false, p_session => 'cs_fixture_580_c',
    p_rail => 'card', p_items => jsonb_build_array(jsonb_build_object('registrationId', v_reg, 'description', 'Fixture', 'amount', 10, 'feeShare', 1)));
  if (select refund_policy from online_payments where id = v_pay) is not null then
    raise exception 'REFUND WORDS FIXTURE FAIL 4a: the old call kept words';
  end if;
  update online_payments set status = 'expired' where id = v_pay;
  v_pay := gen_random_uuid();
  perform online_payment_league_open(p_id => v_pay, p_org => v_rorg, p_stripe_account => 'acct_fixture', p_season => v_season,
    p_signup_key => 'FIXT580B', p_description => 'Fixture', p_payer_email => null, p_fee_amount => 1, p_application_fee => 0.5,
    p_fee_payer => 'family', p_fee_pct => 3.5, p_fee_flat => 1.5, p_livemode => false, p_session => 'cs_fixture_580_d',
    p_rail => 'card', p_items => jsonb_build_array(jsonb_build_object('registrationId', v_reg, 'description', 'Fixture', 'amount', 10, 'feeShare', 1)),
    p_refund_policy => 'Refunded until the first game, less $25.');
  select refund_policy into v_got from online_payments where id = v_pay;
  if v_got is distinct from 'Refunded until the first game, less $25.' then raise exception 'REFUND WORDS FIXTURE FAIL 4b: %', v_got; end if;
  v_ok := v_ok + 1;

  -- 5 to 9
  insert into club_refund_policies (org_id, policy) values (v_org, 'Full refund up to 14 days before.')
  on conflict (org_id) do update set policy = excluded.policy;
  update club_sponsorship_settings set gst_hst_registered = false, gst_hst_number = null where org_id = v_org;
  insert into club_events (org_id, name, kind, starts_on, ends_on, all_day, start_time, location, shown_to, signups_on, signup_spots,
                           price_kind, price_cents, tax_class, hold_days, how_to_pay)
  values (v_org, 'Fixture banquet', 'banquet', v_today + 30, v_today + 30, false, '18:00', 'Fixture hall', 'everyone', true, 20,
          'one', 4000, 'taxable', 7, 'E-transfer to the treasurer.')
  returning id into v_ev;

  v_total := v_total + 1;
  begin
    perform club_event_signup_place(v_org, v_ev, 'FIXT5801', v_contact, v_people, '[]'::jsonb,
      jsonb_build_object('useEventWords', true, 'expectPolicy', 'Full refund up to 14 days before.', 'expectTotal', 4000, 'expectTax', 0));
    raise exception 'REFUND WORDS FIXTURE FAIL 5: words the family did not read were accepted';
  exception when sqlstate 'ES015' then v_ok := v_ok + 1; end;
  if exists (select 1 from club_event_payments where event_id = v_ev) then raise exception 'REFUND WORDS FIXTURE FAIL 5: a record was left'; end if;

  v_total := v_total + 1;
  v_s := club_event_signup_place(v_org, v_ev, 'FIXT5802', v_contact, v_people, '[]'::jsonb,
    jsonb_build_object('useEventWords', true, 'expectPolicy', 'Tickets refunded until 7 days before.', 'expectTotal', 4000, 'expectTax', 0,
                       'fixedLine', 'If Fixture Club cancels or moves this event, it refunds what you paid.'));
  select * into v_m from club_event_payments where signup_id = v_s;
  if v_m.refund_policy <> 'Tickets refunded until 7 days before.'
     or v_m.refund_fixed_line is distinct from 'If Fixture Club cancels or moves this event, it refunds what you paid.' then
    raise exception 'REFUND WORDS FIXTURE FAIL 6: % / %', v_m.refund_policy, v_m.refund_fixed_line;
  end if;
  v_ok := v_ok + 1;

  v_total := v_total + 1;
  v_s := club_event_signup_place(v_org, v_ev, 'FIXT5803', v_contact, v_people, '[]'::jsonb,
    jsonb_build_object('useEventWords', false, 'expectPolicy', 'Full refund up to 14 days before.', 'expectTotal', 4000, 'expectTax', 0));
  if (select refund_policy from club_event_payments where signup_id = v_s) <> 'Full refund up to 14 days before.' then
    raise exception 'REFUND WORDS FIXTURE FAIL 7';
  end if;
  v_ok := v_ok + 1;

  v_total := v_total + 1;
  v_s := club_event_signup_place(v_org, v_ev, 'FIXT5804', v_contact, v_people, '[]'::jsonb, '{}'::jsonb);
  select * into v_m from club_event_payments where signup_id = v_s;
  if v_m.refund_policy <> 'Full refund up to 14 days before.' or v_m.refund_fixed_line is not null then
    raise exception 'REFUND WORDS FIXTURE FAIL 8: % / %', v_m.refund_policy, v_m.refund_fixed_line;
  end if;
  v_ok := v_ok + 1;

  v_total := v_total + 1;
  delete from club_refund_policies where org_id = v_org;
  begin
    perform club_event_signup_place(v_org, v_ev, 'FIXT5805', v_contact, v_people, '[]'::jsonb, jsonb_build_object('useEventWords', true));
    raise exception 'REFUND WORDS FIXTURE FAIL 9: events words opened a sign-up with no club policy';
  exception when sqlstate 'ES013' then get stacked diagnostics v_detail = pg_exception_detail;
    if v_detail <> 'policy' then raise exception 'REFUND WORDS FIXTURE FAIL 9: detail %', v_detail; end if;
    v_ok := v_ok + 1;
  end;

  if v_ok <> v_total then raise exception 'REFUND WORDS FIXTURE FAIL: %/% passed', v_ok, v_total; end if;
  raise exception 'REFUND WORDS FIXTURE OK: %/%', v_ok, v_total;
end $fixture$;
