-- camp-answers-fixture.sql — Board Ready Stage 7, Camps answers Session 2 (mig 684): a family changes its answers, and a whole sign-up
-- is declined.
--
-- DEV ONLY. Run:  node scripts/db-query.mjs --dev -f tests/sql/camp-answers-fixture.sql
-- ONE DO block that ENDS BY RAISING: 'CAMP ANSWERS FIXTURE OK: n/13' on success, 'CAMP ANSWERS FIXTURE FAIL …' at the first broken
-- rule. Either way the raise rolls back every row it wrote.
--
--   1 after sign-ups close and before the camp ends, one child's answer changes and no other answer or child is touched
--   2 a file is replaced (the old one marked removed, its path returned), and a file already used is refused
--   3 an emptied answer leaves only its date; answered again, one answer stands
--   4 a question asked once, and the guardian's phone (a null phone changes nothing)
--   5 refused: an old link, another club, a question asked the other way, a cancelled camp, the day after the camp, a child out of
--     every session, a child whose answers are gone
--   6 a changed answer goes at the clean-up with its dates, the sign-up's own included
--   7 the whole sign-up: every child that can end ends and the one holding money stays; the freed spot is not offered to a brother
--     or sister in the same press, and goes to the next family
--   8 rows other than the ones the window named refuse the whole press, and nobody changes
--   9 a session under way: a priced child comes off (taken off), and with no price they stay
--  10 a cancelled camp's sign-up is not declined
--  11 the functions are the service role's alone
--  12 with the switch off, an offer the press ends goes to nobody by itself: the spot is the club's to offer (Decline's rule)
--  13 a child given everything back, still in a session under way, owes nothing and stays (Take off's rule)
do $fixture$
declare
  v_org uuid; v_other uuid; v_venue uuid; v_ev uuid; v_form uuid; v_ok integer := 0; v_today date := (now() at time zone 'America/Toronto')::date;
  v_a uuid := gen_random_uuid(); v_b uuid := gen_random_uuid(); v_free uuid := gen_random_uuid();
  v_health uuid; v_shirt uuid; v_upload uuid; v_once uuid; v_f1 uuid; v_f2 uuid;
  v_res jsonb; v_su uuid; v_sub uuid; v_c1 uuid; v_c2 uuid; v_su2 uuid; v_c3 uuid; v_c4 uuid; v_c5 uuid; v_su3 uuid; v_path text; v_n integer;
  v_rows uuid[]; v_paid uuid; v_code text; v_detail text; v_case integer; v_terms jsonb; v_su4 uuid; v_r3 uuid;
begin
  insert into organizations(name, slug, plan_id) values ('CHECK camp answers', 'check-camp-ans-' || substr(md5(random()::text), 1, 10), 'club') returning id into v_org;
  insert into organizations(name, slug, plan_id) values ('CHECK camp answers other', 'check-camp-ans-o-' || substr(md5(random()::text), 1, 10), 'club') returning id into v_other;
  insert into org_venues(org_id, name) values (v_org, 'CHECK Lions Park') returning id into v_venue;
  v_res := club_event_add_camp(v_org,
    jsonb_build_object('name', 'CHECK Answers camp', 'kind', 'camp', 'starts_on', v_today, 'ends_on', v_today, 'all_day', false, 'start_time', '08:00',
      'end_time', '09:00', 'org_venue_id', v_venue, 'location', 'CHECK Lions Park', 'shown_to', 'everyone', 'tax_class', 'exempt'),
    jsonb_build_array(
      jsonb_build_object('id', v_a, 'name', 'Week 1', 'mode', 'dates', 'days', jsonb_build_array(v_today + 10), 'start', '09:00', 'end', '15:00', 'spots', 3, 'price', 20000, 'earlyPrice', null),
      jsonb_build_object('id', v_b, 'name', 'Week 2', 'mode', 'dates', 'days', jsonb_build_array(v_today + 17), 'start', '09:00', 'end', '15:00', 'spots', 9, 'price', 20000, 'earlyPrice', null),
      jsonb_build_object('id', v_free, 'name', 'Free day', 'mode', 'dates', 'days', jsonb_build_array(v_today + 20), 'start', '09:00', 'end', '15:00', 'spots', 9, 'price', null, 'earlyPrice', null)));
  if not (v_res->>'ok')::boolean then raise exception 'CAMP ANSWERS FIXTURE FAIL 0: the camp was refused (%)', v_res; end if;
  v_ev := (v_res->'event'->>'id')::uuid;
  update club_events set signups_on = true, camp_offer_days = 2 where id = v_ev;
  v_form := club_form_for_event(v_org, v_ev);
  insert into club_form_questions(org_id, form_id, question_type, label, asked, health) values (v_org, v_form, 'long_answer', 'Allergies', 'per_subject', true) returning id into v_health;
  insert into club_form_questions(org_id, form_id, question_type, label, asked) values (v_org, v_form, 'short_answer', 'Shirt', 'per_subject') returning id into v_shirt;
  insert into club_form_questions(org_id, form_id, question_type, label, asked) values (v_org, v_form, 'file', 'Card', 'per_subject') returning id into v_upload;
  insert into club_form_questions(org_id, form_id, question_type, label, asked) values (v_org, v_form, 'short_answer', 'How did you hear', 'once') returning id into v_once;
  insert into club_form_files(org_id, form_id, question_id, path, file_name, size_bytes, content_type) values (v_org, v_form, v_upload, 'check/' || gen_random_uuid(), 'a.pdf', 10, 'application/pdf') returning id into v_f1;
  insert into club_form_files(org_id, form_id, question_id, path, file_name, size_bytes, content_type) values (v_org, v_form, v_upload, 'check/' || gen_random_uuid(), 'b.pdf', 10, 'application/pdf') returning id into v_f2;
  v_terms := jsonb_build_object('sellerName', 'CHECK', 'taxClass', 'exempt', 'refundPolicy', 'CHECK policy');

  v_res := club_camp_signup_on_terms(v_org, v_ev, 'CK-1001', jsonb_build_object('name', 'CHECK Family', 'email', 'check@example.test', 'phone', '905-555-0100'),
    jsonb_build_object('words', 'w', 'version', 'v'),
    jsonb_build_array(jsonb_build_object('firstName', 'One', 'lastName', 'Check', 'birthYear', 2015, 'sessions', jsonb_build_array(v_a)),
                      jsonb_build_object('firstName', 'Two', 'lastName', 'Check', 'birthYear', 2016, 'sessions', jsonb_build_array(v_a, v_b))),
    jsonb_build_object('answers', jsonb_build_array(
      jsonb_build_object('questionId', v_health, 'child', 1, 'text', 'Peanuts'), jsonb_build_object('questionId', v_shirt, 'child', 1, 'text', 'Small'),
      jsonb_build_object('questionId', v_upload, 'child', 1, 'fileId', v_f1), jsonb_build_object('questionId', v_shirt, 'child', 2, 'text', 'Medium'),
      jsonb_build_object('questionId', v_once, 'text', 'A friend')), 'ticks', '[]'::jsonb), null, v_terms);
  v_su := (v_res->>'signup')::uuid; v_c1 := (v_res->'children'->0->>'id')::uuid; v_c2 := (v_res->'children'->1->>'id')::uuid;
  select submission_id into v_sub from club_camp_signups where id = v_su;

  -- 1 (sign-ups closed yesterday)
  update club_events set signup_closes_on = v_today - 1 where id = v_ev;
  perform club_camp_family_answers(v_org, v_su, 0, v_c1, jsonb_build_array(jsonb_build_object('questionId', v_shirt, 'text', 'Large')), null);
  if (select value_text from club_form_answers where question_id = v_shirt and subject_id = v_c1) <> 'Large'
     or (select value_text from club_form_answers where question_id = v_shirt and subject_id = v_c2) <> 'Medium'
     or (select value_text from club_form_answers where question_id = v_health and subject_id = v_c1) <> 'Peanuts'
     or (select guardian_phone from club_camp_signups where id = v_su) <> '905-555-0100'
     or (select count(*) from club_form_answers where submission_id = v_sub) <> 5 then
    raise exception 'CAMP ANSWERS FIXTURE FAIL 1: an edit after sign-ups closed changed the wrong thing'; end if;
  v_ok := v_ok + 1;

  -- 2
  select r.removed_path into v_path from club_camp_family_answers(v_org, v_su, 0, v_c1, jsonb_build_array(jsonb_build_object('questionId', v_upload, 'fileId', v_f2)), null) r;
  if v_path is distinct from (select path from club_form_files where id = v_f1)
     or (select status from club_form_files where id = v_f1) <> 'removed' or (select file_name from club_form_files where id = v_f1) <> 'removed'
     or (select status from club_form_files where id = v_f2) <> 'attached' or (select subject_id from club_form_files where id = v_f2) <> v_c1
     or (select file_id from club_form_answers where question_id = v_upload and subject_id = v_c1) <> v_f2 then
    raise exception 'CAMP ANSWERS FIXTURE FAIL 2: the file was not replaced (%)', v_path; end if;
  begin
    perform club_camp_family_answers(v_org, v_su, 0, v_c2, jsonb_build_array(jsonb_build_object('questionId', v_upload, 'fileId', v_f2)), null);
    raise exception 'CAMP ANSWERS FIXTURE FAIL 2: one child took another child''s file';
  exception when sqlstate 'CF003' then null;
  end;
  v_ok := v_ok + 1;

  -- 3
  perform club_camp_family_answers(v_org, v_su, 0, v_c1, jsonb_build_array(jsonb_build_object('questionId', v_health, 'clear', true)), null);
  perform club_camp_family_answers(v_org, v_su, 0, v_c1, jsonb_build_array(jsonb_build_object('questionId', v_shirt, 'clear', true)), null);
  if exists (select 1 from club_form_answers where question_id in (v_health, v_shirt) and subject_id = v_c1)
     or (select count(*) from club_form_answer_clears where subject_id = v_c1) <> 2 then
    raise exception 'CAMP ANSWERS FIXTURE FAIL 3: an emptied answer did not leave its date alone'; end if;
  perform club_camp_family_answers(v_org, v_su, 0, v_c1, jsonb_build_array(jsonb_build_object('questionId', v_health, 'text', 'Bees')), null);
  perform club_camp_family_answers(v_org, v_su, 0, v_c1, jsonb_build_array(jsonb_build_object('questionId', v_health, 'clear', true)), null);
  perform club_camp_family_answers(v_org, v_su, 0, v_c1, jsonb_build_array(jsonb_build_object('questionId', v_health, 'text', 'Wasps')), null);
  if (select count(*) from club_form_answers where question_id = v_health and subject_id = v_c1) <> 1
     or (select count(*) from club_form_answer_clears where question_id = v_health and subject_id = v_c1) <> 1 then
    raise exception 'CAMP ANSWERS FIXTURE FAIL 3: answered, emptied and answered again left more than one'; end if;
  v_ok := v_ok + 1;

  -- 4
  perform club_camp_family_answers(v_org, v_su, 0, null, jsonb_build_array(jsonb_build_object('questionId', v_once, 'text', 'A poster')), null);
  if (select guardian_phone_changed_at from club_camp_signups where id = v_su) is not null then
    raise exception 'CAMP ANSWERS FIXTURE FAIL 4: a null phone was taken for a change'; end if;
  perform club_camp_family_answers(v_org, v_su, 0, null, null, ' 905-555-0199 ');
  if (select value_text from club_form_answers where question_id = v_once and submission_id = v_sub and subject_id is null) <> 'A poster'
     or (select guardian_phone from club_camp_signups where id = v_su) <> '905-555-0199'
     or (select guardian_phone_changed_at from club_camp_signups where id = v_su) is null then
    raise exception 'CAMP ANSWERS FIXTURE FAIL 4: the sign-up''s own answer or the phone did not change'; end if;
  update club_form_answers set updated_at = '2020-01-01' where question_id = v_once and submission_id = v_sub;
  perform club_camp_family_answers(v_org, v_su, 0, null, jsonb_build_array(jsonb_build_object('questionId', v_once, 'text', 'A poster')), null);
  if (select updated_at from club_form_answers where question_id = v_once and submission_id = v_sub) <> '2020-01-01' then
    raise exception 'CAMP ANSWERS FIXTURE FAIL 4: the same answer again reads as changed'; end if;
  perform club_camp_family_answers(v_org, v_su, 0, null, jsonb_build_array(jsonb_build_object('questionId', v_once, 'text', 'A banner')), null);
  if (select updated_at from club_form_answers where question_id = v_once and submission_id = v_sub) = '2020-01-01' then
    raise exception 'CAMP ANSWERS FIXTURE FAIL 4: a new answer does not read as changed'; end if;
  perform club_camp_family_answers(v_org, v_su, 0, null, jsonb_build_array(jsonb_build_object('questionId', v_once, 'clear', true)), null);
  if (select count(*) from club_form_answer_clears where submission_id = v_sub and subject_id is null) <> 1 then
    raise exception 'CAMP ANSWERS FIXTURE FAIL 4: the sign-up''s own emptied answer left no date'; end if;
  v_ok := v_ok + 1;

  -- 5 (each in its own block, so what it set is undone)
  for v_case in 1 .. 7 loop
    v_code := null; v_detail := null;
    begin
      if v_case = 4 then update club_events set cancelled_at = now() where id = v_ev;
      elsif v_case = 5 then update club_events set starts_on = v_today - 3, ends_on = v_today - 1, signup_closes_on = null where id = v_ev;
      elsif v_case = 6 then update club_camp_child_sessions set state = 'declined', ended_at = now(), ended_by = 'club' where child_id = v_c1;
      elsif v_case = 7 then update club_camp_children set answers_cleared_at = now() where id = v_c1;
      end if;
      perform club_camp_family_answers(case v_case when 2 then v_other else v_org end, v_su, case v_case when 1 then 1 else 0 end, v_c1,
        jsonb_build_array(jsonb_build_object('questionId', case v_case when 3 then v_once else v_shirt end, 'text', 'X')), null);
      raise exception 'CAMP ANSWERS FIXTURE FAIL 5.%: it was saved', v_case;
    exception when sqlstate 'ES003' or sqlstate 'ES092' or sqlstate 'CF001' then
      get stacked diagnostics v_code = returned_sqlstate, v_detail = pg_exception_detail;
    end;
    if v_code || ' ' || coalesce(v_detail, '') <> (array['ES003 ', 'ES003 ', 'CF001 ', 'ES092 cancelled', 'ES092 ended', 'ES092 gone', 'ES092 cleared'])[v_case] then
      raise exception 'CAMP ANSWERS FIXTURE FAIL 5.%: refused as % %', v_case, v_code, v_detail; end if;
  end loop;
  v_ok := v_ok + 1;

  -- 6 (undone after)
  begin
    perform club_camp_family_answers(v_org, v_su, 0, v_c1, jsonb_build_array(jsonb_build_object('questionId', v_shirt, 'clear', true)), null);
    perform club_camp_signup_clear_answers(v_su);
    select (select count(*) from club_form_answers where submission_id = v_sub) + (select count(*) from club_form_answer_clears where submission_id = v_sub)
         + (select count(*) from club_form_files where submission_id = v_sub) + (select count(guardian_phone) from club_camp_signups where id = v_su) into v_n;
    if v_n <> 0 then raise exception 'CAMP ANSWERS FIXTURE FAIL 6: the clean-up left % behind', v_n; end if;
    raise exception using errcode = 'P0099', message = 'undo';
  exception when sqlstate 'P0099' then null;
  end;
  begin
    update club_camp_child_sessions set state = 'withdrawn', waitlist_position = null, ended_at = now(), ended_by = 'family' where signup_id = v_su;
    perform club_camp_child_clear_if_out(v_c1);
    perform club_camp_child_clear_if_out(v_c2);
    select (select count(*) from club_form_answers where submission_id = v_sub) + (select count(*) from club_form_answer_clears where submission_id = v_sub) into v_n;
    if v_n <> 0 then raise exception 'CAMP ANSWERS FIXTURE FAIL 6: the last child out left % behind', v_n; end if;
    raise exception using errcode = 'P0099', message = 'undo';
  exception when sqlstate 'P0099' then null;
  end;
  v_ok := v_ok + 1;

  -- 7: Week 1 has 3 spots. The first family's two children hold two; a second family's three: one holds the last, two wait in line; a
  --    third family waits behind them. The second family's child in Week 2 has paid.
  update club_events set signup_closes_on = null where id = v_ev;
  v_res := club_camp_signup_on_terms(v_org, v_ev, 'CK-1002', jsonb_build_object('name', 'CHECK Second', 'email', 'check2@example.test', 'phone', '905-555-0101'),
    jsonb_build_object('words', 'w', 'version', 'v'),
    jsonb_build_array(jsonb_build_object('firstName', 'Three', 'lastName', 'Check', 'birthYear', 2015, 'sessions', jsonb_build_array(v_a)),
                      jsonb_build_object('firstName', 'Four', 'lastName', 'Check', 'birthYear', 2015, 'sessions', jsonb_build_array(v_a, v_b)),
                      jsonb_build_object('firstName', 'Five', 'lastName', 'Check', 'birthYear', 2015, 'sessions', jsonb_build_array(v_a))), '{}'::jsonb, null, v_terms);
  v_su2 := (v_res->>'signup')::uuid; v_c3 := (v_res->'children'->0->>'id')::uuid; v_c4 := (v_res->'children'->1->>'id')::uuid; v_c5 := (v_res->'children'->2->>'id')::uuid;
  v_res := club_camp_signup_on_terms(v_org, v_ev, 'CK-1003', jsonb_build_object('name', 'CHECK Third', 'email', 'check3@example.test', 'phone', '905-555-0101'),
    jsonb_build_object('words', 'w', 'version', 'v'),
    jsonb_build_array(jsonb_build_object('firstName', 'Six', 'lastName', 'Check', 'birthYear', 2015, 'sessions', jsonb_build_array(v_a))), '{}'::jsonb, null, v_terms);
  v_su3 := (v_res->>'signup')::uuid;
  if (select array_agg(waitlist_position order by waitlist_position) from club_camp_child_sessions where session_id = v_a and state = 'waitlist') <> array[1, 2, 3] then
    raise exception 'CAMP ANSWERS FIXTURE FAIL 7: the line was not set up'; end if;
  select id into v_paid from club_camp_child_sessions where child_id = v_c4 and session_id = v_b;
  perform club_camp_decide(v_org, v_paid, 'approve', null);
  perform club_camp_payment_received(v_org, v_su2, 5000, v_today, 'cash', null, null, 'CHECK');
  update club_events set camp_auto_accept = true where id = v_ev;
  v_rows := array(select id from club_camp_child_sessions where signup_id = v_su2 and id <> v_paid);

  -- 8 (first, on the same sign-up: one row short, one row too many)
  for v_case in 1 .. 2 loop
    begin
      perform club_camp_decline_signup(v_org, v_ev, v_su2, null, case v_case when 1 then v_rows[1:2] else v_rows || v_paid end);
      raise exception 'CAMP ANSWERS FIXTURE FAIL 8.%: a press that named other rows went through', v_case;
    exception when sqlstate 'ES092' then null;
    end;
  end loop;
  if exists (select 1 from club_camp_child_sessions where signup_id = v_su2 and state = 'declined') then
    raise exception 'CAMP ANSWERS FIXTURE FAIL 8: a refused press declined somebody'; end if;
  v_ok := v_ok + 1;

  v_res := club_camp_decline_signup(v_org, v_ev, v_su2, null, v_rows);
  if jsonb_array_length(v_res->'ended') <> 3 or (v_res->>'fee')::boolean
     or (select count(*) from club_camp_child_sessions where signup_id = v_su2 and state = 'declined' and ended_by = 'club' and offered_at is null and waitlist_position is null) <> 3
     or (select state from club_camp_child_sessions where id = v_paid) <> 'accepted' then
    raise exception 'CAMP ANSWERS FIXTURE FAIL 7: the wrong children ended (%)', v_res; end if;
  if jsonb_array_length(v_res->'offered') <> 1
     or (select id from club_camp_child_sessions where signup_id = v_su3) <> (v_res->'offered'->>0)::uuid
     or (select state from club_camp_child_sessions where signup_id = v_su3) <> 'offered' then
    raise exception 'CAMP ANSWERS FIXTURE FAIL 7: the freed spot did not go to the next family (%)', v_res; end if;
  v_ok := v_ok + 1;

  -- 12: a fourth family joins the line behind the offer; the switch is off when the club declines the family holding it.
  update club_events set camp_auto_accept = false where id = v_ev;
  v_res := club_camp_signup_on_terms(v_org, v_ev, 'CK-1004', jsonb_build_object('name', 'CHECK Fourth', 'email', 'check4@example.test', 'phone', '905-555-0101'),
    jsonb_build_object('words', 'w', 'version', 'v'),
    jsonb_build_array(jsonb_build_object('firstName', 'Seven', 'lastName', 'Check', 'birthYear', 2015, 'sessions', jsonb_build_array(v_a))), '{}'::jsonb, null, v_terms);
  v_su4 := (v_res->>'signup')::uuid;
  if (select state from club_camp_child_sessions where signup_id = v_su4) <> 'waitlist' then raise exception 'CAMP ANSWERS FIXTURE FAIL 12: the line was not set up'; end if;
  v_res := club_camp_decline_signup(v_org, v_ev, v_su3, null, array(select id from club_camp_child_sessions where signup_id = v_su3));
  if jsonb_array_length(v_res->'ended') <> 1 or jsonb_array_length(v_res->'offered') <> 0
     or (select state from club_camp_child_sessions where signup_id = v_su4) <> 'waitlist' then
    raise exception 'CAMP ANSWERS FIXTURE FAIL 12: the club''s spot was offered by itself (%)', v_res; end if;
  v_ok := v_ok + 1;

  -- 9: the first family's sign-up, both children accepted in Week 1, which is now under way; the second also in Week 2; a free session too.
  update club_camp_child_sessions set state = 'accepted', decided_at = now() where signup_id = v_su;
  insert into club_camp_child_sessions(org_id, event_id, session_id, signup_id, child_id, state, signed_up_on, decided_at)
    values (v_org, v_ev, v_free, v_su, v_c1, 'accepted', v_today, now());
  update club_event_sessions set days = array[v_today - 1, v_today + 1] where id in (v_a, v_free);
  v_rows := array(select id from club_camp_child_sessions where signup_id = v_su and session_id <> v_free);
  v_res := club_camp_decline_signup(v_org, v_ev, v_su, null, v_rows);
  if jsonb_array_length(v_res->'ended') <> 3 or not (v_res->>'fee')::boolean
     or (select count(*) from club_camp_child_sessions where signup_id = v_su and session_id = v_a and state = 'declined' and taken_off) <> 2
     or (select count(*) from club_camp_child_sessions where signup_id = v_su and session_id = v_b and state = 'declined' and not taken_off) <> 1
     or (select state from club_camp_child_sessions where signup_id = v_su and session_id = v_free) <> 'accepted' then
    raise exception 'CAMP ANSWERS FIXTURE FAIL 9: a session under way was not read right (%)', v_res; end if;
  v_ok := v_ok + 1;

  -- 13: the second family's paid child gets all of it back and stays in Week 2, which is now under way; a brother or sister is added.
  perform club_camp_payment_received(v_org, v_su2, 15000, v_today, 'cash', null, null, 'CHECK');
  perform club_camp_refund_open(v_org, r.id, array(select l.id from club_camp_record_lines l where l.child_session_id = v_paid), 20000, 'part', false, null, null, 'CHECK')
     from club_camp_records r where r.signup_id = v_su2;
  if (select m.held_cents + m.owed_cents from club_camp_money(v_ev, v_su2) m where m.row_id = v_paid) <> 0 then
    raise exception 'CAMP ANSWERS FIXTURE FAIL 13: the money was not all given back'; end if;
  update club_event_sessions set days = array[v_today - 1, v_today + 1] where id = v_b;
  insert into club_camp_child_sessions(org_id, event_id, session_id, signup_id, child_id, state, signed_up_on)
    values (v_org, v_ev, v_free, v_su2, v_c3, 'review', v_today) returning id into v_r3;
  v_res := club_camp_decline_signup(v_org, v_ev, v_su2, null, array[v_r3]);
  if v_res->'ended' <> jsonb_build_array(v_r3) or (v_res->>'fee')::boolean or (select state from club_camp_child_sessions where id = v_paid) <> 'accepted' then
    raise exception 'CAMP ANSWERS FIXTURE FAIL 13: a child who owes nothing was taken off (%)', v_res; end if;
  v_ok := v_ok + 1;

  -- 10
  begin
    update club_events set cancelled_at = now() where id = v_ev;
    perform club_camp_decline_signup(v_org, v_ev, v_su4, null, array(select id from club_camp_child_sessions where signup_id = v_su4));
    raise exception 'CAMP ANSWERS FIXTURE FAIL 10: a cancelled camp''s sign-up was declined';
  exception when sqlstate 'ES092' then null;
  end;
  v_ok := v_ok + 1;

  -- 11
  foreach v_code in array array['public.club_camp_family_answers(uuid, uuid, integer, uuid, jsonb, text)', 'public.club_camp_decline_signup(uuid, uuid, uuid, uuid, uuid[])'] loop
    if has_function_privilege('authenticated', v_code, 'execute') or has_function_privilege('anon', v_code, 'execute')
       or not has_function_privilege('service_role', v_code, 'execute') then
      raise exception 'CAMP ANSWERS FIXTURE FAIL 11: % is not the service role''s alone', v_code; end if;
  end loop;
  v_ok := v_ok + 1;

  raise exception 'CAMP ANSWERS FIXTURE OK: %/13', v_ok;
end;
$fixture$;
