-- club-event-taken-off-kept-fixture.sql — Board Ready Stage 5 Part 4 follow-up (mig 586): a sign-up the club took off the list keeps
-- its names until the clean-up; its answers go at once. (Build prompt docs/projects/active/EVENT_PAGE_LAYOUT_BUILD_PROMPT.md
-- Session 1; rulings 3 and 7 of "Part 4 follow-up: the event page, ruled 2026-12-02" in BOARD_READY_PLAN.md.)
--
-- DEV ONLY. Run:  node scripts/db-query.mjs --dev -f tests/sql/club-event-taken-off-kept-fixture.sql
-- ONE DO block that ENDS BY RAISING: 'TAKEN OFF KEPT FIXTURE OK: n/n' on success, 'TAKEN OFF KEPT FIXTURE FAIL …' at the first
-- broken rule. Either way the raise rolls back every row it wrote.
--
--   1. the plain Take off the list (free event): people and contact stay, the submission (answers) goes, who pressed it is kept,
--      its people no longer count as coming; a second press is refused (ES003);
--   2. the code before mig 586 (four named arguments) still takes a sign-up off, with no name;
--   3. the family's Can't come anymore is unchanged (not_coming, people off, answers gone, contact kept, no name);
--   4. Refund and take off, recorded payment (Refund by hand now): people and contact stay, the submission goes; Mark refunded
--      leaves them as they are;
--   5. a sign-up still coming can't lose its contact (the reshaped check), and a taken-off one can't keep half of it;
--   6. the clean-up removes the kept taken_off rows with every other sign-up of the event, people by cascade.
do $fixture$
declare
  v_org uuid; v_ev uuid; v_paid_ev uuid; v_s uuid; v_s2 uuid; v_s3 uuid; v_s4 uuid; v_sub uuid; v_res jsonb;
  v_m public.club_event_payments%rowtype; v_r public.club_event_refunds%rowtype; v_row public.club_event_signups%rowtype;
  v_ok int := 0; v_total int := 0;
  v_today date := (now() at time zone 'America/Toronto')::date;
  v_two jsonb := '[{"firstName":"Ada","lastName":"Kept","child":false},{"firstName":"Cy","lastName":"Kept","child":true}]';
  v_contact jsonb := '{"name":"Pat Kept","email":"pat.kept@example.com"}';
begin
  select e.org_id into v_org from club_events e group by e.org_id order by count(*) desc limit 1;
  if v_org is null then raise exception 'TAKEN OFF KEPT FIXTURE FAIL: no club with events on dev'; end if;
  insert into club_events (org_id, name, kind, starts_on, ends_on, start_time, location, shown_to, signups_on)
  values (v_org, 'Kept fixture social', 'other', v_today + 20, v_today + 20, '18:00', 'Hall', 'everyone', true) returning id into v_ev;

  -- ── 1 · the plain take-off keeps the names, drops the answers, records who ──
  v_total := v_total + 1;
  v_s := club_event_signup_place(v_org, v_ev, 'KEPT0001', v_contact, v_two, '[]'::jsonb);
  select submission_id into v_sub from club_event_signups where id = v_s;
  if v_sub is null then raise exception 'TAKEN OFF KEPT FIXTURE FAIL 1: the sign-up had no submission to delete'; end if;
  if club_event_signup_end(v_org, v_s, null, 'club', 'Fixture Owner') <> 'taken_off' then
    raise exception 'TAKEN OFF KEPT FIXTURE FAIL 1a: not taken off';
  end if;
  select * into v_row from club_event_signups where id = v_s;
  if v_row.state <> 'taken_off' or v_row.contact_name <> 'Pat Kept' or v_row.contact_email <> 'pat.kept@example.com'
     or v_row.ended_at is null or v_row.taken_off_by_name <> 'Fixture Owner' or v_row.submission_id is not null
     or (select count(*) from club_event_signup_people where signup_id = v_s) <> 2
     or exists (select 1 from club_form_submissions where id = v_sub)
     or club_event_people_coming(v_ev) <> 0 then
    raise exception 'TAKEN OFF KEPT FIXTURE FAIL 1b: the names, the answers or the count';
  end if;
  begin
    perform club_event_signup_end(v_org, v_s, null, 'club', 'Fixture Owner');
    raise exception 'TAKEN OFF KEPT FIXTURE FAIL 1c: taken off twice';
  exception when sqlstate 'ES003' then null; end;
  v_ok := v_ok + 1;

  -- ── 2 · the four-argument call (the code before mig 586) ──
  v_total := v_total + 1;
  v_s2 := club_event_signup_place(v_org, v_ev, 'KEPT0002', v_contact, v_two, '[]'::jsonb);
  if club_event_signup_end(v_org, v_s2, null, 'club') <> 'taken_off'
     or (select taken_off_by_name from club_event_signups where id = v_s2) is not null
     or (select contact_email from club_event_signups where id = v_s2) is null then
    raise exception 'TAKEN OFF KEPT FIXTURE FAIL 2: the older call';
  end if;
  v_ok := v_ok + 1;

  -- ── 3 · Can't come anymore is unchanged ──
  v_total := v_total + 1;
  v_s3 := club_event_signup_place(v_org, v_ev, 'KEPT0003', v_contact, v_two, '[]'::jsonb);
  select submission_id into v_sub from club_event_signups where id = v_s3;
  if club_event_signup_end(v_org, v_s3, 0, 'family') <> 'not_coming' then raise exception 'TAKEN OFF KEPT FIXTURE FAIL 3a'; end if;
  select * into v_row from club_event_signups where id = v_s3;
  if v_row.state <> 'not_coming' or v_row.contact_email is null or v_row.taken_off_by_name is not null
     or exists (select 1 from club_event_signup_people where signup_id = v_s3 and coming)
     or exists (select 1 from club_form_submissions where id = v_sub) then
    raise exception 'TAKEN OFF KEPT FIXTURE FAIL 3b: the family''s own end changed';
  end if;
  v_ok := v_ok + 1;

  -- ── 4 · Refund and take off, a recorded payment ──
  v_total := v_total + 1;
  insert into club_refund_policies (org_id, policy) values (v_org, 'Full refund up to 14 days before.')
  on conflict (org_id) do update set policy = excluded.policy;
  insert into club_events (org_id, name, kind, starts_on, ends_on, all_day, start_time, location, shown_to, signups_on, signup_spots,
                           price_kind, price_adult_cents, price_child_cents, tax_class, hold_days, how_to_pay)
  values (v_org, 'Kept fixture banquet', 'banquet', v_today + 30, v_today + 30, false, '18:00', 'Fixture hall', 'everyone', true, 60,
          'adult_child', 4000, 1500, 'exempt', 7, 'E-transfer to the treasurer.')
  returning id into v_paid_ev;
  v_s4 := club_event_signup_place(v_org, v_paid_ev, 'KEPT0004', v_contact, v_two, '[]'::jsonb, '{}'::jsonb);
  select submission_id into v_sub from club_event_signups where id = v_s4;
  select * into v_m from club_event_payments where signup_id = v_s4;
  perform club_event_payment_received(v_org, v_m.id, v_today, 'etransfer', null, null, 'Fixture Treasurer');
  v_res := club_event_refund_take_off(v_org, v_s4, null, 'Fixture Owner');
  select * into v_r from club_event_refunds where id = (v_res->>'refundId')::uuid;
  select * into v_row from club_event_signups where id = v_s4;
  if v_r.status <> 'by_hand' or v_row.state <> 'taken_off' or v_row.contact_email <> 'pat.kept@example.com'
     or (select count(*) from club_event_signup_people where signup_id = v_s4) <> 2
     or exists (select 1 from club_form_submissions where id = v_sub) then
    raise exception 'TAKEN OFF KEPT FIXTURE FAIL 4a: refund and take off %', v_res;
  end if;
  perform club_event_refund_marked(v_org, v_r.id, v_today, 'etransfer', null, 'Fixture Treasurer');
  if (select contact_email from club_event_signups where id = v_s4) is null
     or (select count(*) from club_event_signup_people where signup_id = v_s4) <> 2 then
    raise exception 'TAKEN OFF KEPT FIXTURE FAIL 4b: Mark refunded removed the names';
  end if;
  v_ok := v_ok + 1;

  -- ── 5 · the reshaped check ──
  v_total := v_total + 1;
  begin
    update club_event_signups set contact_name = null, contact_email = null where id = v_s3;
    raise exception 'TAKEN OFF KEPT FIXTURE FAIL 5a: a not_coming sign-up lost its contact';
  exception when check_violation then null; end;
  begin
    update club_event_signups set contact_name = null where id = v_s;
    raise exception 'TAKEN OFF KEPT FIXTURE FAIL 5b: a taken_off sign-up kept half its contact';
  exception when check_violation then null; end;
  update club_event_signups set contact_name = null, contact_email = null where id = v_s2; -- one taken off before mig 586
  v_ok := v_ok + 1;

  -- ── 6 · the clean-up removes the kept rows ──
  v_total := v_total + 1;
  update club_events set starts_on = v_today - 100, ends_on = v_today - 100 where id in (v_ev, v_paid_ev);
  perform club_event_signup_sweep();
  if exists (select 1 from club_event_signups where event_id in (v_ev, v_paid_ev))
     or exists (select 1 from club_event_signup_people where signup_id in (v_s, v_s2, v_s3, v_s4)) then
    raise exception 'TAKEN OFF KEPT FIXTURE FAIL 6: a kept sign-up outlived the clean-up';
  end if;
  v_ok := v_ok + 1;

  raise exception 'TAKEN OFF KEPT FIXTURE OK: %/%', v_ok, v_total;
end
$fixture$;
