-- club-photos-fixture.sql — Club Website Stage 3, Session 3B (mig 559): the data half of the one photo rule, proved on dev.
-- (Build prompt docs/projects/active/CLUB_WEBSITE_STAGE3_BUILD_PROMPT.md §3B step 6, the database half of the guard tests.)
--
-- DEV ONLY. Run:  node scripts/db-query.mjs --dev -f tests/sql/club-photos-fixture.sql
-- ONE DO block that ENDS BY RAISING: 'CLUB PHOTOS FIXTURE OK: n/n' on success, 'CLUB PHOTOS FIXTURE FAIL …' at the first broken
-- rule. Either way the raise rolls back every row it wrote.
--
--   1. a team photo whose players all said yes shows (a tryout answer for the same team and season counts, P3/R1);
--   2. a blank counts as No; the club's untick of a player who isn't in it releases the photo, and keeps who and when;
--   3. a withdrawal hides at once; a later club-recorded Yes on the roster place beats the tryout's answer;
--   4. a new season starts with no answers: a tryout answer from another season does not carry to this season's roster place;
--   5. a removed roster place keeps holding until the club unticks it;
--   6. a coach's take-off and the club's take-down each hide it;
--   7. photo_answers is append-only;
--   8. a team photo can't be the banner; a no-team photo with the tick can, and shows;
--   9. one live team photo per team and season;
--  10. an unkept photo can't be placed;
--  11. a game gives the photo its season, whatever the sender passed;
--  12. a removed or deleted photo queues its file for deletion; a removed photo stays removed;
--  13. a person's account going (every user FK is SET NULL, which is an UPDATE) passes every guard trigger;
--  14. deleting the team takes its photos, subjects and placements, and queues every file; a full-shelf refusal stays,
--      its team gone to NULL (mig 563, Session 3D);
--  15. a full-shelf refusal (mig 563) is a record: its count never changes, it is marked seen once, a foreign team is refused.
--  12b. a photo that is passed leaves its place at once, so the team's one-photo slot frees for the next choice;
--  12c. a photo re-filed under no team leaves its team page and its players are unticked, by the club user who ticked;
--  12d. a team photo with nobody left ticked holds;
--  12e. undoing and redoing a tryout acceptance never loses a recorded No (the record lives on the tryout).
--  16. the club's pick (mig 566 photo_choose, W1): the whole roster is counted, the unticked player keeps who and when, once only;
--  17. our staff's take-down (mig 566, Q6): a request starts open, the urgent take-off is the platform's, 90 days, once only.
--  18. a written No for a child (mig 572, 4b): every team and season, a player who has LEFT included; the photo on a page comes
--      down; a photo not on a page keeps its 12 months; a second No skips the places already No.
--  19. a photo remembers who it counted (mig 572, 4c/C3): child_id filled, kept when the place is deleted, never swapped; the
--      untick after the pick unticks only this photo's counted subjects, refuses a photo our staff told the club about.
--  20. the clock moves with the placement (mig 573): a photo long on a page gets a full 90 days from a No or our staff, and a
--      full 12 months from a club's take-down or a coach's take-off;
--  21. a team page shows the working season only (573, 3A): a season closing or an archived team sends the photo back to
--      Photos with 12 months; a new season that is deleted again (a failed roll) takes nothing; the door answers 'past';
--  22. a No the club records reaches a removed roster place (573, 2A): the written No for a child, and a No on a re-added
--      place of the same team and season;
--  23. a re-pointed roster place takes its photos' child with it (573).
--  24. a written No for a child whose only roster place was removed (mig 576, 4h N1/N2): recorded on the child, the photo comes
--      down naming it; a Yes on the removed place is not kept; a child in no photo has nothing to record; a second No adds nothing.
--  25. a removed call-up’s No moves onto the child (576, N3): copied with who, when and the writing; the photo's take-down
--      names the copy; the photo still holds.
--  26. a No kept on the child never answers a new season, and is only ever the club's No (576, N2).
--  27. a child join carries the No kept on the absorbed child (576).
--  28. a No kept on the child goes with the last photo it covers (576, N4).
--  29. a team photo or banner another takes the place of is recorded as replaced (mig 579); choosing itself again stays
--      the club's.
do $fixture$
declare
  v_org uuid; v_team uuid; y1 uuid; y2 uuid; v_child uuid; c_b uuid; c_c uuid; c_d uuid; v_user uuid;
  t_a uuid; t_a_old uuid; r_a uuid; r_b uuid; r_c uuid; r_d uuid;
  v_p uuid; v_p2 uuid; v_p3 uuid; v_p4 uuid; r_a2 uuid; v_banner uuid; v_game uuid; v_pl uuid; v_s uuid;
  v_n integer; v_ok integer := 0; v_year uuid; v_w uuid; v_req uuid; v_d uuid;
  v_t2 uuid; s1 uuid; s2 uuid; c_e uuid; c_f uuid; c_g uuid; e1 uuid; e2 uuid; f1 uuid; g1 uuid; q1 uuid; q2 uuid; q3 uuid;
  v_j jsonb; v_pl2 uuid; v_sg uuid; v_sf uuid;
  v_t3 uuid; s3 uuid; s4 uuid; c_h uuid; c_i uuid; h1 uuid; i1 uuid; i2 uuid; z1 uuid; z2 uuid; z3 uuid; z4 uuid; z5 uuid;
  c_m uuid; c_n uuid; c_x uuid; m1 uuid; m2 uuid; n1 uuid; z6 uuid; z7 uuid; a_m uuid; v_kept uuid;
  v_t4 uuid; s5 uuid; c_r uuid; r1 uuid; w1 uuid; w2 uuid; w3 uuid; w4 uuid;
  W constant text := 'Photos that include {child}, for the {season}';
begin
  insert into organizations(name, slug, plan_id) values ('CHECK photos', 'check-photos-' || substr(md5(random()::text), 1, 10), 'club')
    returning id into v_org;
  insert into rep_teams (org_id, name, slug) values (v_org, 'CHECK U13', 'check-u13-' || substr(md5(random()::text), 1, 6)) returning id into v_team;
  insert into rep_program_years (team_id, org_id, name, year, status) values (v_team, v_org, '2026 Season', 2026, 'completed') returning id into y1;
  insert into rep_program_years (team_id, org_id, name, year, status) values (v_team, v_org, '2027 Season', 2027, 'active') returning id into y2;
  insert into org_children (org_id, first_name) values (v_org, 'CHECK child A') returning id into v_child;
  insert into org_children (org_id, first_name) values (v_org, 'CHECK child B') returning id into c_b;
  insert into org_children (org_id, first_name) values (v_org, 'CHECK child C') returning id into c_c;
  insert into org_children (org_id, first_name) values (v_org, 'CHECK child D') returning id into c_d;
  select id into v_user from auth.users limit 1;

  -- Player A tried out for THIS team and season (y2); player A's older tryout was last season (y1).
  insert into rep_tryout_registrations (program_year_id, team_id, org_id, player_first_name, player_last_name, guardian_first_name,
    guardian_last_name, guardian_email, child_id)
    values (y2, v_team, v_org, 'A', 'Player', 'G', 'A', 'a@example.invalid', v_child) returning id into t_a;
  insert into rep_tryout_registrations (program_year_id, team_id, org_id, player_first_name, player_last_name, guardian_first_name,
    guardian_last_name, guardian_email, child_id)
    values (y1, v_team, v_org, 'A', 'Player', 'G', 'A', 'a@example.invalid', v_child) returning id into t_a_old;
  insert into rep_roster_players (program_year_id, team_id, org_id, player_first_name, child_id, tryout_registration_id)
    values (y2, v_team, v_org, 'A', v_child, t_a) returning id into r_a;
  insert into rep_roster_players (program_year_id, team_id, org_id, player_first_name, child_id)
    values (y2, v_team, v_org, 'B', c_b) returning id into r_b;
  insert into rep_roster_players (program_year_id, team_id, org_id, player_first_name, child_id)
    values (y2, v_team, v_org, 'C', c_c) returning id into r_c;
  -- D: this season's roster place that came from LAST season's tryout (4).
  insert into rep_roster_players (program_year_id, team_id, org_id, player_first_name, child_id, tryout_registration_id)
    values (y2, v_team, v_org, 'D', c_d, t_a_old) returning id into r_d;

  insert into photo_answers (org_id, tryout_registration_id, answer, words_version, words_shown, recorded_by_kind, guardian_email)
    values (v_org, t_a, 'yes', '2026-11-27', W, 'family', 'a@example.invalid');
  insert into photo_answers (org_id, roster_player_id, answer, words_version, words_shown, recorded_by_kind, recorded_by_user_id,
    written_guardian_name, written_on)
    values (v_org, r_b, 'yes', '2026-11-27', W, 'club', v_user, 'G B', current_date);

  v_p := gen_random_uuid();
  insert into photos (id, org_id, team_id, program_year_id, sender_tick_at, sender_tick_version, storage_path, width, height, state, decided_at)
    values (v_p, v_org, v_team, y2, now(), '2026-11-27', v_org || '/' || v_p || '.jpg', 1600, 1200, 'kept', now());
  insert into photo_subjects (photo_id, roster_player_id) values (v_p, r_a), (v_p, r_b);

  -- 1. not placed yet → no; placed with all yes → yes
  if photo_may_show(v_p) then raise exception 'CLUB PHOTOS FIXTURE FAIL 1: an unplaced photo shows'; end if;
  insert into photo_placements (photo_id, place, chosen_by) values (v_p, 'team_page', v_user) returning id into v_pl;
  if not photo_may_show(v_p, 'team_page') then raise exception 'CLUB PHOTOS FIXTURE FAIL 1: an all-yes team photo does not show'; end if;
  if photo_may_show(v_p, 'banner') then raise exception 'CLUB PHOTOS FIXTURE FAIL 1: shows on a place it is not on'; end if;
  if photo_effective_answer(r_a) is distinct from 'yes' then raise exception 'CLUB PHOTOS FIXTURE FAIL 1: the tryout answer did not count'; end if;
  v_ok := v_ok + 1;

  -- 2. blank counts as no; the untick releases it and keeps who and when
  insert into photo_subjects (photo_id, roster_player_id) values (v_p, r_c) returning id into v_s;
  if photo_may_show(v_p) then raise exception 'CLUB PHOTOS FIXTURE FAIL 2: a blank answer did not hold'; end if;
  update photo_subjects set unticked_at = now(), unticked_by = v_user where id = v_s;
  if not photo_may_show(v_p) then raise exception 'CLUB PHOTOS FIXTURE FAIL 2: the untick did not release'; end if;
  if not exists (select 1 from photo_subjects where id = v_s and unticked_at is not null and unticked_by is not distinct from v_user) then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 2: the untick did not keep who and when';
  end if;
  begin
    update photo_subjects set unticked_at = null, unticked_by = null where id = v_s;
    raise exception 'CLUB PHOTOS FIXTURE FAIL 2: an untick was undone';
  exception when check_violation then null; end;
  v_ok := v_ok + 1;

  -- 3. a withdrawal hides at once AND takes the photo down (mig 566: it never comes back by itself); a club-recorded yes on
  --    the roster place then beats the tryout's no, but the photo shows again only once the club chooses it again
  insert into photo_answers (org_id, tryout_registration_id, answer, words_version, words_shown, recorded_by_kind, guardian_email)
    values (v_org, t_a, 'no', '2026-11-27', W, 'family', 'a@example.invalid');
  if photo_may_show(v_p) then raise exception 'CLUB PHOTOS FIXTURE FAIL 3: a withdrawal did not hide'; end if;
  if not exists (select 1 from photo_placements where id = v_pl and taken_down_source = 'answer' and taken_down_answer_id is not null) then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 3: a No did not take the photo down as a record (mig 566)';
  end if;
  if (select clear_after from photos where id = v_p) > now() + interval '91 days' then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 3: a No did not start the 90-day clock';
  end if;
  if photo_place(v_org, v_p, v_user) is distinct from 'held' then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 3: chosen again while the No stands';
  end if;
  if exists (select 1 from photo_placements where photo_id = v_p and taken_down_at is null and taken_off_at is null)
     or (select clear_after from photos where id = v_p) > now() + interval '91 days' then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 3: a refused choose left a placement or moved the 90-day clock';
  end if;
  insert into photo_answers (org_id, roster_player_id, answer, words_version, words_shown, recorded_by_kind, recorded_by_user_id,
    written_guardian_name, written_on)
    values (v_org, r_a, 'yes', '2026-11-27', W, 'club', v_user, 'G A', current_date);
  if photo_effective_answer(r_a) is distinct from 'yes' then raise exception 'CLUB PHOTOS FIXTURE FAIL 3: the recorded change did not count'; end if;
  if photo_may_show(v_p) then raise exception 'CLUB PHOTOS FIXTURE FAIL 3: a Yes brought a photo back by itself'; end if;
  if photo_place(v_org, v_p, v_user) is distinct from 'placed' then raise exception 'CLUB PHOTOS FIXTURE FAIL 3: choosing it again failed'; end if;
  if not photo_may_show(v_p) then raise exception 'CLUB PHOTOS FIXTURE FAIL 3: chosen again with every Yes, it does not show'; end if;
  insert into photo_answers (org_id, roster_player_id, answer, words_version, words_shown, recorded_by_kind, recorded_by_user_id,
    written_guardian_name, written_on)
    values (v_org, r_a, 'no', '2026-11-27', W, 'club', v_user, 'G A', current_date);
  if photo_may_show(v_p) then raise exception 'CLUB PHOTOS FIXTURE FAIL 3: a recorded No did not hide at once'; end if;
  insert into photo_answers (org_id, roster_player_id, answer, words_version, words_shown, recorded_by_kind, recorded_by_user_id,
    written_guardian_name, written_on)
    values (v_org, r_a, 'yes', '2026-11-27', W, 'club', v_user, 'G A', current_date);
  begin
    insert into photo_answers (org_id, roster_player_id, answer, words_version, words_shown, recorded_by_kind)
      values (v_org, r_a, 'yes', '2026-11-27', W, 'family');
    raise exception 'CLUB PHOTOS FIXTURE FAIL 3: a family answered on a roster place';
  exception when check_violation then null; end;
  -- The later steps read a live placement: choose it again (every answer is Yes once more), and follow the new placement.
  if photo_place(v_org, v_p, v_user) is distinct from 'placed' then raise exception 'CLUB PHOTOS FIXTURE FAIL 3: choosing it again failed'; end if;
  select id into v_pl from photo_placements where photo_id = v_p and taken_down_at is null and taken_off_at is null;
  v_ok := v_ok + 1;

  -- 4. a new season starts with no answers
  insert into photo_answers (org_id, tryout_registration_id, answer, words_version, words_shown, recorded_by_kind)
    values (v_org, t_a_old, 'yes', '2026-11-27', W, 'family');
  if photo_effective_answer(r_d) is not null then raise exception 'CLUB PHOTOS FIXTURE FAIL 4: last season''s tryout answer carried over'; end if;
  insert into photo_subjects (photo_id, roster_player_id) values (v_p, r_d) returning id into v_s;
  if photo_may_show(v_p) then raise exception 'CLUB PHOTOS FIXTURE FAIL 4: a player with last season''s answer released the photo'; end if;
  update photo_subjects set unticked_at = now(), unticked_by = v_user where id = v_s;
  v_ok := v_ok + 1;

  -- 5. a removed roster place keeps holding
  delete from rep_roster_players where id = r_b;
  select count(*) into v_n from photo_subjects where photo_id = v_p and roster_player_id is null and unticked_at is null;
  if v_n <> 1 then raise exception 'CLUB PHOTOS FIXTURE FAIL 5: the removed player''s subject is gone (%)', v_n; end if;
  if photo_may_show(v_p) then raise exception 'CLUB PHOTOS FIXTURE FAIL 5: a removed player released the photo'; end if;
  update photo_subjects set unticked_at = now(), unticked_by = v_user where photo_id = v_p and roster_player_id is null;
  if not photo_may_show(v_p) then raise exception 'CLUB PHOTOS FIXTURE FAIL 5: the club''s untick did not release'; end if;
  v_ok := v_ok + 1;

  -- 6. taken off by a coach hides; taken down by the club hides
  update photo_placements set taken_off_at = now(), taken_off_by = v_user where id = v_pl;
  if photo_may_show(v_p) then raise exception 'CLUB PHOTOS FIXTURE FAIL 6: a coach''s take-off did not hide'; end if;
  insert into photo_placements (photo_id, place, chosen_by) values (v_p, 'team_page', v_user) returning id into v_pl;
  if not photo_may_show(v_p) then raise exception 'CLUB PHOTOS FIXTURE FAIL 6: putting it back (a new placement) did not show'; end if;
  update photo_placements set taken_down_at = now(), taken_down_by = v_user, taken_down_source = 'club' where id = v_pl;
  if photo_may_show(v_p) then raise exception 'CLUB PHOTOS FIXTURE FAIL 6: a take-down did not hide'; end if;
  v_ok := v_ok + 1;

  -- 7. append-only
  begin
    update photo_answers set answer = 'yes' where tryout_registration_id = t_a;
    raise exception 'CLUB PHOTOS FIXTURE FAIL 7: an answer was updated in place';
  exception when check_violation then null; end;
  v_ok := v_ok + 1;

  -- 8. the banner: never a team photo; a no-team photo with the tick shows
  begin
    insert into photo_placements (photo_id, place) values (v_p, 'banner');
    raise exception 'CLUB PHOTOS FIXTURE FAIL 8: a team photo became the banner';
  exception when check_violation then null; end;
  begin
    v_banner := gen_random_uuid();
    insert into photos (id, org_id, sender_tick_at, sender_tick_version, storage_path, width, height)
      values (v_banner, v_org, now(), '2026-11-27', v_org || '/' || v_banner || '.jpg', 2400, 800);
    raise exception 'CLUB PHOTOS FIXTURE FAIL 8: a no-team photo went in without the tick';
  exception when check_violation then null; end;
  v_banner := gen_random_uuid();
  insert into photos (id, org_id, sender_tick_at, sender_tick_version, no_one_recognizable_at, no_one_recognizable_by,
    no_one_recognizable_version, storage_path, width, height, state, decided_at)
    values (v_banner, v_org, now(), '2026-11-27', now(), v_user, '2026-11-27', v_org || '/' || v_banner || '.jpg', 2400, 800, 'kept', now());
  insert into photo_placements (photo_id, place) values (v_banner, 'banner');
  if not photo_may_show(v_banner, 'banner') then raise exception 'CLUB PHOTOS FIXTURE FAIL 8: the no-team banner does not show'; end if;
  begin
    insert into photo_subjects (photo_id, roster_player_id) values (v_banner, r_a);
    raise exception 'CLUB PHOTOS FIXTURE FAIL 8: a no-team photo got a player';
  exception when check_violation then null; end;
  v_ok := v_ok + 1;

  -- 9. one live team photo per team and season
  v_p2 := gen_random_uuid();
  insert into photos (id, org_id, team_id, program_year_id, sender_tick_at, sender_tick_version, storage_path, width, height, state, decided_at)
    values (v_p2, v_org, v_team, y2, now(), '2026-11-27', v_org || '/' || v_p2 || '.jpg', 1600, 1200, 'kept', now());
  insert into photo_subjects (photo_id, roster_player_id) values (v_p2, r_a);
  insert into photo_placements (photo_id, place) values (v_p2, 'team_page');
  begin
    insert into photo_placements (photo_id, place) values (v_p, 'team_page');
    raise exception 'CLUB PHOTOS FIXTURE FAIL 9: two live team photos for one team and season';
  exception when unique_violation then null; end;
  v_ok := v_ok + 1;

  -- 10. an unkept photo can't be placed
  update photos set state = 'passed', decided_at = now() where id = v_p;
  begin
    insert into photo_placements (photo_id, place) values (v_p, 'team_page');
    raise exception 'CLUB PHOTOS FIXTURE FAIL 10: a passed photo was placed';
  exception when check_violation then null; end;
  v_ok := v_ok + 1;

  -- 11. a game gives the season
  insert into rep_team_events (program_year_id, team_id, org_id, event_type, name, starts_at)
    values (y1, v_team, v_org, 'league_game', 'CHECK game', now()) returning id into v_game;
  v_s := gen_random_uuid();
  insert into photos (id, org_id, team_id, program_year_id, rep_team_event_id, sender_tick_at, sender_tick_version, storage_path, width, height)
    values (v_s, v_org, v_team, y2, v_game, now(), '2026-11-27', v_org || '/' || v_s || '.jpg', 1600, 1200);
  select program_year_id into v_year from photos where id = v_s;
  if v_year is distinct from y1 then raise exception 'CLUB PHOTOS FIXTURE FAIL 11: the game did not give the season'; end if;
  -- what was sent is frozen by an ALLOW-list: a column nobody named (the event's words) can't change, nor can the season move
  begin
    update photos set event_label = 'Another game' where id = v_s;
    raise exception 'CLUB PHOTOS FIXTURE FAIL 11: a sent photo''s event words changed';
  exception when check_violation then null; end;
  begin
    update photos set program_year_id = y2 where id = v_s;
    raise exception 'CLUB PHOTOS FIXTURE FAIL 11: a photo moved to another season';
  exception when check_violation then null; end;
  v_ok := v_ok + 1;

  -- 12. removal queues the file; a removed photo stays removed; a delete queues too
  update photos set state = 'removed', removed_at = now(), removed_by = v_user where id = v_p;
  select count(*) into v_n from photo_storage_removals where path = v_org || '/' || v_p || '.jpg';
  if v_n <> 1 then raise exception 'CLUB PHOTOS FIXTURE FAIL 12: removal did not queue the file'; end if;
  begin
    update photos set state = 'kept', removed_at = null where id = v_p;
    raise exception 'CLUB PHOTOS FIXTURE FAIL 12: a removed photo came back';
  exception when check_violation then null; end;
  delete from photos where id = v_s;
  select count(*) into v_n from photo_storage_removals where path = v_org || '/' || v_s || '.jpg';
  if v_n <> 1 then raise exception 'CLUB PHOTOS FIXTURE FAIL 12: a delete did not queue the file'; end if;
  v_ok := v_ok + 1;

  -- 12b. passing a placed photo takes it down by itself and frees the slot
  update photos set state = 'passed', decided_at = now(), decided_by = v_user where id = v_p2;
  if exists (select 1 from photo_placements where photo_id = v_p2 and taken_down_at is null and taken_off_at is null) then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 12b: a passed photo kept its place';
  end if;
  v_p3 := gen_random_uuid();
  insert into photos (id, org_id, team_id, program_year_id, sender_tick_at, sender_tick_version, storage_path, width, height, state, decided_at)
    values (v_p3, v_org, v_team, y2, now(), '2026-11-27', v_org || '/' || v_p3 || '.jpg', 1600, 1200, 'kept', now());
  insert into photo_subjects (photo_id, roster_player_id) values (v_p3, r_a);
  insert into photo_placements (photo_id, place) values (v_p3, 'team_page'); -- the freed slot
  v_ok := v_ok + 1;

  -- 12c. re-filing under no team: off the team page, players unticked by the club user who ticked
  update photos set team_id = null, program_year_id = null, no_one_recognizable_at = now(), no_one_recognizable_by = v_user,
    no_one_recognizable_version = '2026-11-27' where id = v_p3;
  if exists (select 1 from photo_placements where photo_id = v_p3 and taken_down_at is null and taken_off_at is null) then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 12c: a re-filed photo stayed on its team page';
  end if;
  if exists (select 1 from photo_subjects where photo_id = v_p3 and (unticked_at is null or unticked_by is distinct from v_user)) then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 12c: a re-filed photo kept a ticked player';
  end if;
  v_ok := v_ok + 1;

  -- 12d. nobody left ticked holds
  v_p4 := gen_random_uuid();
  insert into photos (id, org_id, team_id, program_year_id, sender_tick_at, sender_tick_version, storage_path, width, height, state, decided_at)
    values (v_p4, v_org, v_team, y2, now(), '2026-11-27', v_org || '/' || v_p4 || '.jpg', 1600, 1200, 'kept', now());
  insert into photo_subjects (photo_id, roster_player_id) values (v_p4, r_a) returning id into v_s;
  insert into photo_placements (photo_id, place) values (v_p4, 'team_page');
  if not photo_may_show(v_p4) then raise exception 'CLUB PHOTOS FIXTURE FAIL 12d: the all-yes photo does not show'; end if;
  update photo_subjects set unticked_at = now(), unticked_by = v_user where id = v_s;
  if photo_may_show(v_p4) then raise exception 'CLUB PHOTOS FIXTURE FAIL 12d: a team photo with nobody ticked shows'; end if;
  v_ok := v_ok + 1;

  -- 12e. a recorded No survives an undone and redone acceptance
  insert into photo_answers (org_id, roster_player_id, answer, words_version, words_shown, recorded_by_kind, recorded_by_user_id,
    written_guardian_name, written_on)
    values (v_org, r_a, 'no', '2026-11-27', W, 'club', v_user, 'G A', current_date);
  if exists (select 1 from photo_answers where roster_player_id = r_a) then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 12e: a tryout-sourced place kept a row of its own';
  end if;
  delete from rep_roster_players where id = r_a;
  insert into rep_roster_players (program_year_id, team_id, org_id, player_first_name, child_id, tryout_registration_id)
    values (y2, v_team, v_org, 'A', v_child, t_a) returning id into r_a2;
  if photo_effective_answer(r_a2) is distinct from 'no' then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 12e: the re-accepted place reads %, not the recorded No', photo_effective_answer(r_a2);
  end if;
  v_ok := v_ok + 1;

  -- 15. a full-shelf refusal is a record (mig 563): seen once, never re-counted, never another club's team
  insert into photo_send_refusals (org_id, team_id, user_id, photo_count) values (v_org, v_team, v_user, 6);
  begin
    update photo_send_refusals set photo_count = 18 where org_id = v_org;
    raise exception 'CLUB PHOTOS FIXTURE FAIL 15: a refusal''s count changed';
  exception when check_violation then null; end;
  update photo_send_refusals set seen_at = now(), seen_by = v_user where org_id = v_org;
  begin
    update photo_send_refusals set seen_at = now() + interval '1 day' where org_id = v_org;
    raise exception 'CLUB PHOTOS FIXTURE FAIL 15: a refusal was marked seen twice';
  exception when check_violation then null; end;
  begin
    insert into photo_send_refusals (org_id, team_id, photo_count)
      select o.id, v_team, 1 from organizations o where o.id <> v_org limit 1;
    raise exception 'CLUB PHOTOS FIXTURE FAIL 15: another club''s refusal named this team';
  exception when check_violation then null; end;
  v_ok := v_ok + 1;

  -- 16. the club's pick
  v_w := gen_random_uuid();
  insert into photos (id, org_id, team_id, program_year_id, sender_tick_at, sender_tick_version, storage_path, width, height)
    values (v_w, v_org, v_team, y2, now(), '2026-11-27', v_org || '/' || v_w || '.jpg', 1600, 1200);
  if photo_choose(v_org, v_w, v_user, 'win', array[r_c]) is distinct from 'chosen' then raise exception 'CLUB PHOTOS FIXTURE FAIL 16: the pick failed'; end if;
  if (select count(*) from photo_subjects where photo_id = v_w) <>
     (select count(*) from rep_roster_players where team_id = v_team and program_year_id = y2 and status in ('active', 'callup')) then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 16: the whole roster was not counted';
  end if;
  if not exists (select 1 from photo_subjects where photo_id = v_w and roster_player_id = r_c and unticked_at is not null and unticked_by is not distinct from v_user) then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 16: the untick did not keep who and when';
  end if;
  if (select state || ':' || label from photos where id = v_w) <> 'kept:win' then raise exception 'CLUB PHOTOS FIXTURE FAIL 16: not kept with its label'; end if;
  if photo_choose(v_org, v_w, v_user, null, null) is distinct from 'gone' then raise exception 'CLUB PHOTOS FIXTURE FAIL 16: chosen twice'; end if;
  v_ok := v_ok + 1;

  -- 17. a held photo is never placed; a replaced photo's clock restarts; our staff's take-down (the urgent path)
  if photo_place(v_org, v_w, v_user) is distinct from 'held' then raise exception 'CLUB PHOTOS FIXTURE FAIL 17: placed with a counted No or blank'; end if;
  insert into photo_answers (org_id, roster_player_id, answer, words_version, words_shown, recorded_by_kind, recorded_by_user_id,
    written_guardian_name, written_on)
    values (v_org, r_a2, 'yes', '2026-11-27', W, 'club', v_user, 'G A', current_date),
           (v_org, r_d, 'yes', '2026-11-27', W, 'club', v_user, 'G D', current_date);
  v_d := gen_random_uuid();
  insert into photos (id, org_id, team_id, program_year_id, sender_tick_at, sender_tick_version, storage_path, width, height, state, decided_at)
    values (v_d, v_org, v_team, y2, now(), '2026-11-27', v_org || '/' || v_d || '.jpg', 1600, 1200, 'kept', now());
  insert into photo_subjects (photo_id, roster_player_id) values (v_d, r_d);
  if photo_place(v_org, v_d, v_user) is distinct from 'placed' then raise exception 'CLUB PHOTOS FIXTURE FAIL 17: could not place the older photo'; end if;
  update photos set clear_after = now() - interval '1 day' where id = v_d;
  if photo_place(v_org, v_w, v_user) is distinct from 'placed' then raise exception 'CLUB PHOTOS FIXTURE FAIL 17: could not place the test photo'; end if;
  if (select clear_after from photos where id = v_d) < now() + interval '11 months' then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 17: the replaced photo''s 12 months did not restart';
  end if;
  select id into v_pl from photo_placements where photo_id = v_w and taken_down_at is null and taken_off_at is null;
  if v_pl is null then raise exception 'CLUB PHOTOS FIXTURE FAIL 17: no live placement to test'; end if;
  begin
    insert into photo_staff_requests (org_id, photo_id, placement_id, parent_wrote_on, told_by_email, told_reason, taken_off_at, taken_off_by_email, taken_off_reason)
      values (v_org, v_w, v_pl, current_date, 'staff@example.invalid', 'A parent asked', now(), 'staff@example.invalid', 'x');
    raise exception 'CLUB PHOTOS FIXTURE FAIL 17: a request started taken off';
  exception when check_violation then null; end;
  insert into photo_staff_requests (org_id, photo_id, placement_id, parent_wrote_on, told_by_email, told_reason)
    values (v_org, v_w, v_pl, current_date, 'staff@example.invalid', 'A parent asked for the team photo to come down') returning id into v_req;
  if photo_place(v_org, v_w, v_user) is distinct from 'told' then raise exception 'CLUB PHOTOS FIXTURE FAIL 17: the club re-placed a photo we told it about'; end if;
  if photo_staff_take_off(v_req, v_user, 'staff@example.invalid', 'It could not wait', true) is distinct from 'taken_off' then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 17: the take-off failed';
  end if;
  if not exists (select 1 from photo_placements where id = v_pl and taken_down_source = 'platform') then raise exception 'CLUB PHOTOS FIXTURE FAIL 17: not the platform''s take-down'; end if;
  if photo_may_show(v_w) then raise exception 'CLUB PHOTOS FIXTURE FAIL 17: still showing'; end if;
  if (select clear_after from photos where id = v_w) > now() + interval '91 days' then raise exception 'CLUB PHOTOS FIXTURE FAIL 17: no 90-day clock (Q6f)'; end if;
  if not (select urgent from photo_staff_requests where id = v_req) then raise exception 'CLUB PHOTOS FIXTURE FAIL 17: urgent not kept'; end if;
  if photo_staff_take_off(v_req, v_user, 'staff@example.invalid', 'again', false) is distinct from 'gone' then raise exception 'CLUB PHOTOS FIXTURE FAIL 17: taken off twice'; end if;
  update photo_staff_requests set club_settled_at = now(), club_settled_by = v_user where id = v_req;
  begin
    update photo_staff_requests set club_settled_at = now() + interval '1 hour' where id = v_req;
    raise exception 'CLUB PHOTOS FIXTURE FAIL 17: the club settled it twice';
  exception when check_violation then null; end;
  if photo_place(v_org, v_w, v_user) is distinct from 'told' then raise exception 'CLUB PHOTOS FIXTURE FAIL 17: the club put back what our staff took off'; end if;
  if photo_place(v_org, v_w, v_user, true) is distinct from 'placed' then raise exception 'CLUB PHOTOS FIXTURE FAIL 17: our put-back failed'; end if;
  update photo_staff_requests set put_back_at = now(), put_back_by_email = 'staff@example.invalid', put_back_reason = 'A mistake' where id = v_req;
  if photo_place(v_org, v_w, v_user) is distinct from 'placed' then raise exception 'CLUB PHOTOS FIXTURE FAIL 17: after our put-back the club is not free'; end if;
  v_ok := v_ok + 1;

  -- 18. a written No for a child reaches every team and season (mig 572, 4b)
  insert into rep_teams (org_id, name, slug) values (v_org, 'CHECK U11', 'check-u11-' || substr(md5(random()::text), 1, 6)) returning id into v_t2;
  insert into rep_program_years (team_id, org_id, name, year, status) values (v_t2, v_org, '2026 Season', 2026, 'completed') returning id into s1;
  insert into rep_program_years (team_id, org_id, name, year, status) values (v_t2, v_org, '2027 Season', 2027, 'active') returning id into s2;
  insert into org_children (org_id, first_name) values (v_org, 'CHECK child E') returning id into c_e;
  insert into org_children (org_id, first_name) values (v_org, 'CHECK child F') returning id into c_f;
  insert into org_children (org_id, first_name) values (v_org, 'CHECK child G') returning id into c_g;
  insert into rep_roster_players (program_year_id, team_id, org_id, player_first_name, child_id)
    values (s1, v_t2, v_org, 'E', c_e) returning id into e1;
  insert into rep_roster_players (program_year_id, team_id, org_id, player_first_name, child_id, status)
    values (s2, v_t2, v_org, 'E', c_e, 'inactive') returning id into e2;
  insert into photo_answers (org_id, roster_player_id, answer, words_version, words_shown, recorded_by_kind, recorded_by_user_id,
    written_guardian_name, written_on) values (v_org, e2, 'yes', '2026-11-27', W, 'club', v_user, 'G E', current_date);
  q1 := gen_random_uuid(); q2 := gen_random_uuid();
  insert into photos (id, org_id, team_id, program_year_id, sender_tick_at, sender_tick_version, storage_path, width, height, state, decided_at)
    values (q1, v_org, v_t2, s1, now(), '2026-11-27', v_org || '/' || q1 || '.jpg', 1600, 1200, 'kept', now()),
           (q2, v_org, v_t2, s2, now(), '2026-11-27', v_org || '/' || q2 || '.jpg', 1600, 1200, 'kept', now());
  insert into photo_subjects (photo_id, roster_player_id) values (q1, e1), (q2, e2);
  insert into photo_placements (photo_id, place, chosen_by) values (q2, 'team_page', v_user) returning id into v_pl2;
  if not photo_may_show(q2) then raise exception 'CLUB PHOTOS FIXTURE FAIL 18: the all-yes photo of a player who left does not show'; end if;
  v_j := photo_record_written_no(v_org, c_e, v_user, 'G E', null, current_date, 'written-no 2026-11-30', 'I have it in writing.');
  if v_j is null or jsonb_array_length(v_j -> 'answer_ids') <> 2 then raise exception 'CLUB PHOTOS FIXTURE FAIL 18: not every place got the No (%)', v_j; end if;
  if photo_effective_answer(e1) is distinct from 'no' or photo_effective_answer(e2) is distinct from 'no' then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 18: a place does not read No';
  end if;
  if not exists (select 1 from photo_placements where id = v_pl2 and taken_down_source = 'answer') or photo_may_show(q2) then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 18: the photo on a page of a player who left did not come down';
  end if;
  if (select clear_after from photos where id = q1) < now() + interval '300 days' then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 18: a photo not on a page lost its 12 months (B4)';
  end if;
  if not exists (select 1 from photo_answers where roster_player_id = e1 and words_version = 'written-no 2026-11-30' and written_guardian_name = 'G E') then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 18: the written No did not keep its words and who wrote';
  end if;
  v_j := photo_record_written_no(v_org, c_e, v_user, 'G E', null, current_date, 'written-no 2026-11-30', 'I have it in writing.');
  if jsonb_array_length(v_j -> 'answer_ids') <> 0 then raise exception 'CLUB PHOTOS FIXTURE FAIL 18: a second No was written over a No'; end if;
  if photo_record_written_no(v_org, gen_random_uuid(), v_user, 'G', null, current_date, 'v', 'w') is not null then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 18: a child with no place answered';
  end if;
  v_ok := v_ok + 1;

  -- 19. a photo remembers who it counted; the untick after the pick (mig 572, 4c)
  insert into rep_roster_players (program_year_id, team_id, org_id, player_first_name, child_id)
    values (s2, v_t2, v_org, 'F', c_f) returning id into f1;
  insert into rep_roster_players (program_year_id, team_id, org_id, player_first_name, child_id, status)
    values (s2, v_t2, v_org, 'G', c_g, 'callup') returning id into g1;
  q3 := gen_random_uuid();
  insert into photos (id, org_id, team_id, program_year_id, sender_tick_at, sender_tick_version, storage_path, width, height, state, decided_at)
    values (q3, v_org, v_t2, s2, now(), '2026-11-27', v_org || '/' || q3 || '.jpg', 1600, 1200, 'kept', now());
  insert into photo_subjects (photo_id, roster_player_id, child_id) values (q3, f1, c_g) returning id into v_sf;
  insert into photo_subjects (photo_id, roster_player_id) values (q3, g1) returning id into v_sg;
  if (select child_id from photo_subjects where id = v_sf) is distinct from c_f then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 19: a subject took the child the writer passed, not its place''s';
  end if;
  begin
    update photo_subjects set child_id = c_e where id = v_sf;
    raise exception 'CLUB PHOTOS FIXTURE FAIL 19: a subject''s child was swapped';
  exception when check_violation then null; end;
  delete from rep_roster_players where id = g1;
  if (select child_id from photo_subjects where id = v_sg) is distinct from c_g or (select roster_player_id from photo_subjects where id = v_sg) is not null then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 19: the deleted place''s subject forgot its child';
  end if;
  if photo_place(v_org, q3, v_user) is distinct from 'held' then raise exception 'CLUB PHOTOS FIXTURE FAIL 19: a deleted place stopped holding'; end if;
  if photo_untick(v_org, q3, array[v_sg, v_sf, (select id from photo_subjects where photo_id = q1 limit 1)], v_user) <> 2 then raise exception 'CLUB PHOTOS FIXTURE FAIL 19: the untick reached another photo or missed one'; end if;
  if photo_untick(v_org, q3, array[v_sg], v_user) <> 0 then raise exception 'CLUB PHOTOS FIXTURE FAIL 19: unticked twice'; end if;
  if (select unticked_by from photo_subjects where id = v_sg) is distinct from v_user then raise exception 'CLUB PHOTOS FIXTURE FAIL 19: the untick lost who'; end if;
  if photo_untick(gen_random_uuid(), q3, array[v_sg], v_user) <> -1 then raise exception 'CLUB PHOTOS FIXTURE FAIL 19: another club unticked'; end if;
  insert into photo_staff_requests (org_id, photo_id, placement_id, parent_wrote_on, told_by_email, told_reason)
    values (v_org, q2, v_pl2, current_date, 'staff@example.invalid', 'A parent asked for the team photo to come down');
  if photo_untick(v_org, q2, (select array_agg(id) from photo_subjects where photo_id = q2), v_user) <> -2 then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 19: an untick was taken on a photo our staff told the club about';
  end if;
  if exists (select 1 from photo_subjects where photo_id = q2 and unticked_at is not null) then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 19: the refused untick was written';
  end if;
  -- A join of two records of one child carries the photo's count to the kept child (the place is already gone).
  perform org_children_join(c_e, c_g);
  if (select child_id from photo_subjects where id = v_sg) is distinct from c_e then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 19: a child join left the photo naming the absorbed child';
  end if;
  -- A deleted child leaves nothing behind on a photo (/legal 3F-2): its subject goes nameless and still holds.
  insert into org_children (org_id, first_name) values (v_org, 'CHECK child H') returning id into c_g;
  insert into rep_roster_players (program_year_id, team_id, org_id, player_first_name, child_id, status)
    values (s2, v_t2, v_org, 'H', c_g, 'callup') returning id into g1;
  insert into photo_subjects (photo_id, roster_player_id) values (q3, g1) returning id into v_sg;
  delete from rep_roster_players where id = g1;
  delete from org_children where id = c_g;
  if (select child_id from photo_subjects where id = v_sg) is not null then raise exception 'CLUB PHOTOS FIXTURE FAIL 19: a deleted child stayed on a photo'; end if;
  if photo_place(v_org, q3, v_user) is distinct from 'held' then raise exception 'CLUB PHOTOS FIXTURE FAIL 19: a nameless subject stopped holding'; end if;
  v_ok := v_ok + 1;

  -- 20. the clock moves with the placement (mig 573)
  insert into rep_teams (org_id, name, slug) values (v_org, 'CHECK U9', 'check-u9-' || substr(md5(random()::text), 1, 6)) returning id into v_t3;
  insert into rep_program_years (team_id, org_id, name, year, status) values (v_t3, v_org, '2027 Season', 2027, 'active') returning id into s3;
  insert into org_children (org_id, first_name) values (v_org, 'CHECK child I') returning id into c_h;
  insert into rep_roster_players (program_year_id, team_id, org_id, player_first_name, child_id)
    values (s3, v_t3, v_org, 'I', c_h) returning id into h1;
  insert into photo_answers (org_id, roster_player_id, answer, words_version, words_shown, recorded_by_kind, recorded_by_user_id,
    written_guardian_name, written_on) values (v_org, h1, 'yes', '2026-11-27', W, 'club', v_user, 'G I', current_date);
  z1 := gen_random_uuid(); z2 := gen_random_uuid();
  insert into photos (id, org_id, team_id, program_year_id, sender_tick_at, sender_tick_version, storage_path, width, height, state, decided_at)
    values (z1, v_org, v_t3, s3, now(), '2026-11-27', v_org || '/' || z1 || '.jpg', 1600, 1200, 'kept', now());
  insert into photo_subjects (photo_id, roster_player_id) values (z1, h1);
  insert into photos (id, org_id, sender_tick_at, sender_tick_version, no_one_recognizable_at, no_one_recognizable_by,
    no_one_recognizable_version, storage_path, width, height, state, decided_at)
    values (z2, v_org, now(), '2026-11-27', now(), v_user, '2026-11-27', v_org || '/' || z2 || '.jpg', 2400, 800, 'kept', now());
  -- a club's take-down of a photo long on its page
  if photo_place(v_org, z2, v_user) is distinct from 'placed' then raise exception 'CLUB PHOTOS FIXTURE FAIL 20: the banner did not place'; end if;
  update photos set clear_after = now() - interval '1 day' where id = z2;
  update photo_placements set taken_down_at = now(), taken_down_source = 'club' where photo_id = z2 and taken_down_at is null;
  if (select clear_after from photos where id = z2) < now() + interval '360 days' then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 20: a club take-down did not restart the 12 months';
  end if;
  -- a coach's take-off
  if photo_place(v_org, z1, v_user) is distinct from 'placed' then raise exception 'CLUB PHOTOS FIXTURE FAIL 20: the team photo did not place'; end if;
  update photos set clear_after = now() - interval '1 day' where id = z1;
  update photo_placements set taken_off_at = now(), taken_off_by = v_user where photo_id = z1 and taken_down_at is null and taken_off_at is null;
  if (select clear_after from photos where id = z1) < now() + interval '360 days' then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 20: a coach''s take-off did not restart the 12 months';
  end if;
  -- our staff's take-off
  if photo_place(v_org, z1, v_user) is distinct from 'placed' then raise exception 'CLUB PHOTOS FIXTURE FAIL 20: the club could not choose it again'; end if;
  select id into v_pl from photo_placements where photo_id = z1 and taken_down_at is null and taken_off_at is null;
  update photos set clear_after = now() - interval '1 day' where id = z1;
  insert into photo_staff_requests (org_id, photo_id, placement_id, parent_wrote_on, told_by_email, told_reason)
    values (v_org, z1, v_pl, current_date, 'staff@example.invalid', 'A parent asked') returning id into v_req;
  perform photo_staff_take_off(v_req, v_user, 'staff@example.invalid', 'It could not wait', true);
  if (select clear_after from photos where id = z1) not between now() + interval '89 days' and now() + interval '91 days' then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 20: our take-off of a photo long on its page did not give 90 days (%)', (select clear_after from photos where id = z1);
  end if;
  -- a family's No
  if photo_place(v_org, z1, v_user, true) is distinct from 'placed' then raise exception 'CLUB PHOTOS FIXTURE FAIL 20: our put-back failed'; end if;
  update photos set clear_after = now() - interval '1 day' where id = z1;
  insert into photo_answers (org_id, roster_player_id, answer, words_version, words_shown, recorded_by_kind, recorded_by_user_id,
    written_guardian_name, written_on) values (v_org, h1, 'no', '2026-11-27', W, 'club', v_user, 'G I', current_date);
  if (select clear_after from photos where id = z1) not between now() + interval '89 days' and now() + interval '91 days' then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 20: a No on a photo long on its page did not give 90 days (%)', (select clear_after from photos where id = z1);
  end if;
  v_ok := v_ok + 1;

  -- 21. a team page shows the working season only
  insert into photo_answers (org_id, roster_player_id, answer, words_version, words_shown, recorded_by_kind, recorded_by_user_id,
    written_guardian_name, written_on) values (v_org, h1, 'yes', '2026-11-27', W, 'club', v_user, 'G I', current_date);
  z3 := gen_random_uuid();
  insert into photos (id, org_id, team_id, program_year_id, sender_tick_at, sender_tick_version, storage_path, width, height, state, decided_at)
    values (z3, v_org, v_t3, s3, now(), '2026-11-27', v_org || '/' || z3 || '.jpg', 1600, 1200, 'kept', now());
  insert into photo_subjects (photo_id, roster_player_id) values (z3, h1);
  if photo_place(v_org, z3, v_user) is distinct from 'placed' then raise exception 'CLUB PHOTOS FIXTURE FAIL 21: did not place'; end if;
  update photos set clear_after = now() - interval '1 day' where id = z3;
  -- (a later created_at: both seasons would otherwise carry this transaction's one time)
  insert into rep_program_years (team_id, org_id, name, year, status, created_at)
    values (v_t3, v_org, '2028 Season', 2028, 'draft', now() + interval '1 minute') returning id into s4;
  if not exists (select 1 from photo_placements where photo_id = z3 and taken_down_at is null) then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 21: a new season''s insert took the photo down before the old one closed';
  end if;
  if photo_place(v_org, z3, v_user) is distinct from 'past' then raise exception 'CLUB PHOTOS FIXTURE FAIL 21: a season no page shows took a placing'; end if;
  delete from rep_program_years where id = s4; -- a roll that failed: nothing was lost
  if not exists (select 1 from photo_placements where photo_id = z3 and taken_down_at is null) then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 21: a failed roll lost the photo';
  end if;
  update rep_program_years set status = 'completed' where id = s3;
  if not exists (select 1 from photo_placements where photo_id = z3 and taken_down_source = 'season') then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 21: closing the season left the photo on its page';
  end if;
  if (select clear_after from photos where id = z3) < now() + interval '360 days' then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 21: the 12 months did not start when the season ended';
  end if;
  if photo_place(v_org, z3, v_user) is distinct from 'past' then raise exception 'CLUB PHOTOS FIXTURE FAIL 21: a past season''s photo was placed'; end if;
  update rep_program_years set status = 'active' where id = s3;
  if photo_place(v_org, z3, v_user) is distinct from 'placed' then raise exception 'CLUB PHOTOS FIXTURE FAIL 21: a reopened season did not take its photo'; end if;
  update rep_teams set is_archived = true where id = v_t3;
  if exists (select 1 from photo_placements where photo_id = z3 and taken_down_at is null) then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 21: an archived team kept a photo on its page';
  end if;
  if photo_place(v_org, z3, v_user) is distinct from 'past' then raise exception 'CLUB PHOTOS FIXTURE FAIL 21: an archived team''s photo was placed'; end if;
  update rep_teams set is_archived = false where id = v_t3;
  v_ok := v_ok + 1;

  -- 22. a No the club records reaches a removed roster place (2A)
  insert into org_children (org_id, first_name) values (v_org, 'CHECK child J') returning id into c_i;
  insert into rep_roster_players (program_year_id, team_id, org_id, player_first_name, child_id, status)
    values (s3, v_t3, v_org, 'J', c_i, 'callup') returning id into i1;
  insert into photo_answers (org_id, roster_player_id, answer, words_version, words_shown, recorded_by_kind, recorded_by_user_id,
    written_guardian_name, written_on) values (v_org, i1, 'yes', '2026-11-27', W, 'club', v_user, 'G J', current_date);
  z4 := gen_random_uuid(); z5 := gen_random_uuid();
  insert into photos (id, org_id, team_id, program_year_id, sender_tick_at, sender_tick_version, storage_path, width, height, state, decided_at)
    values (z4, v_org, v_t3, s3, now(), '2026-11-27', v_org || '/' || z4 || '.jpg', 1600, 1200, 'kept', now());
  insert into photo_subjects (photo_id, roster_player_id) values (z4, i1);
  if photo_place(v_org, z4, v_user) is distinct from 'placed' then raise exception 'CLUB PHOTOS FIXTURE FAIL 22: did not place'; end if;
  delete from rep_roster_players where id = i1;
  insert into rep_roster_players (program_year_id, team_id, org_id, player_first_name, child_id)
    values (s3, v_t3, v_org, 'J', c_i) returning id into i2;
  insert into photo_answers (org_id, roster_player_id, answer, words_version, words_shown, recorded_by_kind, recorded_by_user_id,
    written_guardian_name, written_on) values (v_org, i2, 'no', '2026-11-27', W, 'club', v_user, 'G J', current_date);
  if not exists (select 1 from photo_placements where photo_id = z4 and taken_down_source = 'answer') then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 22: a No on the re-added place left the photo of the removed one on its page';
  end if;
  -- The written No for a child, reaching a removed place of ANOTHER team (their only answerable place is elsewhere).
  insert into rep_roster_players (program_year_id, team_id, org_id, player_first_name, child_id, status)
    values (s2, v_t2, v_org, 'J', c_i, 'callup') returning id into i1;
  insert into photo_answers (org_id, roster_player_id, answer, words_version, words_shown, recorded_by_kind, recorded_by_user_id,
    written_guardian_name, written_on) values (v_org, i1, 'yes', '2026-11-27', W, 'club', v_user, 'G J', current_date);
  insert into photos (id, org_id, team_id, program_year_id, sender_tick_at, sender_tick_version, storage_path, width, height, state, decided_at)
    values (z5, v_org, v_t2, s2, now(), '2026-11-27', v_org || '/' || z5 || '.jpg', 1600, 1200, 'kept', now());
  insert into photo_subjects (photo_id, roster_player_id) values (z5, i1);
  update photo_placements set taken_down_at = now() - interval '1 hour', taken_down_source = 'club'
    where team_id = v_t2 and program_year_id = s2 and taken_down_at is null and taken_off_at is null;
  if photo_place(v_org, z5, v_user) is distinct from 'placed' then raise exception 'CLUB PHOTOS FIXTURE FAIL 22: the second photo did not place'; end if;
  delete from rep_roster_players where id = i1;
  v_j := photo_record_written_no(v_org, c_i, v_user, 'G J', null, current_date, 'written-no 2026-11-30', 'I have it in writing.');
  if not exists (select 1 from photo_placements where photo_id = z5 and taken_down_source = 'answer' and taken_down_answer_id is not null) then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 22: the written No left a removed place''s photo on its page';
  end if;
  -- Every place was already No (no place row written); the removed places' photos came down naming the No written on the
  -- child's own record (576), and were counted.
  if jsonb_array_length(v_j -> 'answer_ids') <> 1 or v_j ->> 'child_no' is null or (v_j ->> 'took_down')::int < 1 then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 22: the take-down was not counted (%)', v_j;
  end if;
  v_ok := v_ok + 1;

  -- 23. a re-pointed roster place takes its photos' child with it
  update rep_roster_players set child_id = c_h where id = h1; -- unchanged: nothing moves
  update rep_roster_players set child_id = c_b where id = h1;
  if exists (select 1 from photo_subjects where roster_player_id = h1 and child_id is distinct from c_b) then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 23: a re-pointed place left its photos naming the old child';
  end if;
  v_ok := v_ok + 1;

  -- 24. a written No for a child whose only roster place was removed (4h N1/N2)
  update photo_placements set taken_down_at = now() - interval '1 hour', taken_down_source = 'club'
    where team_id = v_t3 and program_year_id = s3 and taken_down_at is null and taken_off_at is null;
  insert into org_children (org_id, first_name) values (v_org, 'CHECK child N') returning id into c_n;
  insert into rep_roster_players (program_year_id, team_id, org_id, player_first_name, child_id, status)
    values (s3, v_t3, v_org, 'N', c_n, 'callup') returning id into n1;
  insert into photo_answers (org_id, roster_player_id, answer, words_version, words_shown, recorded_by_kind, recorded_by_user_id,
    written_guardian_name, written_on) values (v_org, n1, 'yes', '2026-11-27', W, 'club', v_user, 'G N', current_date);
  z6 := gen_random_uuid();
  insert into photos (id, org_id, team_id, program_year_id, sender_tick_at, sender_tick_version, storage_path, width, height, state, decided_at)
    values (z6, v_org, v_t3, s3, now(), '2026-11-27', v_org || '/' || z6 || '.jpg', 1600, 1200, 'kept', now());
  insert into photo_subjects (photo_id, roster_player_id) values (z6, n1);
  if photo_place(v_org, z6, v_user) is distinct from 'placed' then raise exception 'CLUB PHOTOS FIXTURE FAIL 24: did not place'; end if;
  delete from rep_roster_players where id = n1;
  if exists (select 1 from photo_answers where child_id = c_n) then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 24: a Yes on a removed place was kept on the child';
  end if;
  if photo_may_show(z6) then raise exception 'CLUB PHOTOS FIXTURE FAIL 24: a removed subject stopped holding'; end if;
  v_j := photo_record_written_no(v_org, c_n, v_user, 'G N', 'n@example.invalid', current_date, 'written-no 2026-11-30', 'I have it in writing.');
  if v_j is null or (v_j ->> 'places')::int <> 0 or v_j ->> 'child_no' is null or (v_j ->> 'took_down')::int <> 1 then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 24: a child with no place could not have a written No (%)', v_j;
  end if;
  if not exists (select 1 from photo_answers where id = (v_j ->> 'child_no')::uuid and child_id = c_n and answer = 'no'
                   and recorded_by_kind = 'club' and written_guardian_name = 'G N' and guardian_email = 'n@example.invalid') then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 24: the No was not kept on the child with the writing';
  end if;
  if not exists (select 1 from photo_placements where photo_id = z6 and taken_down_source = 'answer'
                   and taken_down_answer_id = (v_j ->> 'child_no')::uuid) then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 24: the photo did not come down naming the No on the child';
  end if;
  if (select clear_after from photos where id = z6) not between now() + interval '89 days' and now() + interval '91 days' then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 24: the photo did not get its 90 days';
  end if;
  v_kept := (v_j ->> 'child_no')::uuid;
  v_j := photo_record_written_no(v_org, c_n, v_user, 'G N', null, current_date, 'written-no 2026-11-30', 'I have it in writing.');
  if jsonb_array_length(v_j -> 'answer_ids') <> 0 or (v_j ->> 'child_no')::uuid is distinct from v_kept then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 24: a second No wrote another (%)', v_j;
  end if;
  insert into org_children (org_id, first_name) values (v_org, 'CHECK child X') returning id into c_x;
  if photo_record_written_no(v_org, c_x, v_user, 'G X', null, current_date, 'written-no 2026-11-30', 'x') is not null then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 24: a child in no photo and on no roster had a No recorded';
  end if;
  v_ok := v_ok + 1;

  -- 25. a removed call-up's No moves onto the child (N3)
  insert into org_children (org_id, first_name) values (v_org, 'CHECK child M') returning id into c_m;
  insert into rep_roster_players (program_year_id, team_id, org_id, player_first_name, child_id, status)
    values (s3, v_t3, v_org, 'M', c_m, 'callup') returning id into m1;
  insert into photo_answers (org_id, roster_player_id, answer, words_version, words_shown, recorded_by_kind, recorded_by_user_id,
    written_guardian_name, written_on) values (v_org, m1, 'yes', '2026-11-27', W, 'club', v_user, 'G M', current_date);
  z7 := gen_random_uuid();
  insert into photos (id, org_id, team_id, program_year_id, sender_tick_at, sender_tick_version, storage_path, width, height, state, decided_at)
    values (z7, v_org, v_t3, s3, now(), '2026-11-27', v_org || '/' || z7 || '.jpg', 1600, 1200, 'kept', now());
  insert into photo_subjects (photo_id, roster_player_id) values (z7, m1);
  if photo_place(v_org, z7, v_user) is distinct from 'placed' then raise exception 'CLUB PHOTOS FIXTURE FAIL 25: did not place'; end if;
  insert into photo_answers (org_id, roster_player_id, answer, words_version, words_shown, recorded_by_kind, recorded_by_user_id,
    written_guardian_name, written_on, guardian_email)
    values (v_org, m1, 'no', '2026-11-27', W, 'club', v_user, 'G M', current_date - 3, 'm@example.invalid') returning id into a_m;
  delete from rep_roster_players where id = m1;
  if not exists (select 1 from photo_answers k
                  where k.child_id = c_m and k.answer = 'no' and k.recorded_by_kind = 'club'
                    and k.written_guardian_name = 'G M' and k.written_on = current_date - 3
                    and k.guardian_email = 'm@example.invalid' and k.words_shown = W
                    and k.recorded_by_user_id is not distinct from v_user) then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 25: the No went with the call-up';
  end if;
  if exists (select 1 from photo_answers where id = a_m) then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 25: the place''s own No outlived the place';
  end if;
  if not exists (select 1 from photo_placements pl join photo_answers k on k.id = pl.taken_down_answer_id
                  where pl.photo_id = z7 and k.child_id = c_m) then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 25: the take-down no longer names the No';
  end if;
  if photo_may_show(z7) then raise exception 'CLUB PHOTOS FIXTURE FAIL 25: the photo stopped holding'; end if;
  begin
    update photo_placements set taken_down_answer_id = v_kept where photo_id = z7 and taken_down_answer_id is not null;
    raise exception 'CLUB PHOTOS FIXTURE FAIL 25: a take-down was re-pointed outside the copy';
  exception when check_violation then null; end;
  v_ok := v_ok + 1;

  -- 26. a No kept on the child never answers a new season, and is only ever the club's No (N2)
  insert into rep_roster_players (program_year_id, team_id, org_id, player_first_name, child_id)
    values (s2, v_t2, v_org, 'M', c_m) returning id into m2;
  if photo_effective_answer(m2) is not null then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 26: a No kept on the child answered a new season';
  end if;
  begin
    insert into photo_answers (org_id, child_id, answer, words_version, words_shown, recorded_by_kind, recorded_by_user_id,
      written_guardian_name, written_on) values (v_org, c_m, 'yes', '2026-11-27', W, 'club', v_user, 'G M', current_date);
    raise exception 'CLUB PHOTOS FIXTURE FAIL 26: a Yes was kept on a child';
  exception when check_violation then null; end;
  begin
    insert into photo_answers (org_id, child_id, answer, words_version, words_shown, recorded_by_kind)
      values (v_org, c_m, 'no', '2026-11-27', W, 'family');
    raise exception 'CLUB PHOTOS FIXTURE FAIL 26: a family answered on a child';
  exception when check_violation then null; end;
  begin
    update photo_answers set child_id = c_x where child_id = c_m;
    raise exception 'CLUB PHOTOS FIXTURE FAIL 26: a No kept on the child moved outside a join';
  exception when check_violation then null; end;
  v_ok := v_ok + 1;

  -- 27. a child join carries the No kept on the absorbed child
  perform org_children_join(c_x, c_n);
  if exists (select 1 from photo_answers where child_id = c_n)
     or not exists (select 1 from photo_answers where id = v_kept and child_id = c_x) then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 27: the join lost the No kept on the absorbed child';
  end if;
  v_ok := v_ok + 1;

  -- 28. a No kept on the child goes with the last photo it covers (N4)
  perform photo_child_nos_tidy(v_org);
  if not exists (select 1 from photo_answers where child_id = c_m) or not exists (select 1 from photo_answers where id = v_kept) then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 28: a No was deleted while a photo it covers is kept';
  end if;
  update photos set state = 'removed', removed_at = now(), removed_by = v_user where id = z7;
  perform photo_child_nos_tidy(v_org);
  if exists (select 1 from photo_answers where child_id = c_m) then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 28: the No outlived the last photo it covers';
  end if;
  if not exists (select 1 from photo_answers where id = v_kept) then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 28: another child''s No went too';
  end if;
  delete from photos where id = z6;
  perform photo_child_nos_tidy(null);
  if exists (select 1 from photo_answers where id = v_kept) then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 28: the clear-out''s pass left a No with no photo';
  end if;
  -- A place deleted WITH its team copies nothing: the team's photos go in the same statement (/review 4h).
  insert into rep_roster_players (program_year_id, team_id, org_id, player_first_name, child_id, status)
    values (s3, v_t3, v_org, 'M', c_m, 'callup') returning id into m1;
  z7 := gen_random_uuid();
  insert into photos (id, org_id, team_id, program_year_id, sender_tick_at, sender_tick_version, storage_path, width, height, state, decided_at)
    values (z7, v_org, v_t3, s3, now(), '2026-11-27', v_org || '/' || z7 || '.jpg', 1600, 1200, 'kept', now());
  insert into photo_subjects (photo_id, roster_player_id) values (z7, m1);
  insert into photo_answers (org_id, roster_player_id, answer, words_version, words_shown, recorded_by_kind, recorded_by_user_id,
    written_guardian_name, written_on) values (v_org, m1, 'no', '2026-11-27', W, 'club', v_user, 'G M', current_date);
  delete from rep_teams where id = v_t3;
  if exists (select 1 from photo_answers where child_id = c_m) then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 28: a team''s deletion copied a No onto the child';
  end if;
  v_ok := v_ok + 1;

  -- 29. a team photo or banner another one takes the place of is recorded as replaced (mig 579); a photo choosing
  --     itself again settles its own waiting placement as the club's
  insert into rep_teams (org_id, name, slug) values (v_org, 'CHECK U10', 'check-u10-' || substr(md5(random()::text), 1, 6)) returning id into v_t4;
  insert into rep_program_years (team_id, org_id, name, year, status) values (v_t4, v_org, '2027 Season', 2027, 'active') returning id into s5;
  insert into org_children (org_id, first_name) values (v_org, 'CHECK child R') returning id into c_r;
  insert into rep_roster_players (program_year_id, team_id, org_id, player_first_name, child_id)
    values (s5, v_t4, v_org, 'R', c_r) returning id into r1;
  insert into photo_answers (org_id, roster_player_id, answer, words_version, words_shown, recorded_by_kind, recorded_by_user_id,
    written_guardian_name, written_on) values (v_org, r1, 'yes', '2026-11-27', W, 'club', v_user, 'G R', current_date);
  w1 := gen_random_uuid(); w2 := gen_random_uuid();
  insert into photos (id, org_id, team_id, program_year_id, sender_tick_at, sender_tick_version, storage_path, width, height, state, decided_at)
    values (w1, v_org, v_t4, s5, now(), '2026-11-27', v_org || '/' || w1 || '.jpg', 1600, 1200, 'kept', now()),
           (w2, v_org, v_t4, s5, now(), '2026-11-27', v_org || '/' || w2 || '.jpg', 1600, 1200, 'kept', now());
  insert into photo_subjects (photo_id, roster_player_id) values (w1, r1), (w2, r1);
  if photo_place(v_org, w1, v_user) is distinct from 'placed' then raise exception 'CLUB PHOTOS FIXTURE FAIL 29: the first did not place'; end if;
  update photos set clear_after = now() - interval '1 day' where id = w1;
  if photo_place(v_org, w2, v_user) is distinct from 'placed' then raise exception 'CLUB PHOTOS FIXTURE FAIL 29: the second did not place'; end if;
  if not exists (select 1 from photo_placements where photo_id = w1 and taken_down_source = 'replaced' and taken_down_by = v_user) then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 29: the moved-out photo was not recorded as replaced';
  end if;
  if (select clear_after from photos where id = w1) < now() + interval '360 days' then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 29: a replaced photo did not get its 12 months';
  end if;
  update photo_placements set taken_off_at = now(), taken_off_by = v_user where photo_id = w2 and taken_down_at is null and taken_off_at is null;
  if photo_place(v_org, w2, v_user) is distinct from 'placed' then raise exception 'CLUB PHOTOS FIXTURE FAIL 29: it could not be chosen again'; end if;
  if not exists (select 1 from photo_placements where photo_id = w2 and taken_off_at is not null and taken_down_source = 'club') then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 29: a photo''s own waiting placement was recorded as replaced';
  end if;
  w3 := gen_random_uuid(); w4 := gen_random_uuid();
  insert into photos (id, org_id, sender_tick_at, sender_tick_version, no_one_recognizable_at, no_one_recognizable_by,
    no_one_recognizable_version, storage_path, width, height, state, decided_at)
    values (w3, v_org, now(), '2026-11-27', now(), v_user, '2026-11-27', v_org || '/' || w3 || '.jpg', 2400, 800, 'kept', now()),
           (w4, v_org, now(), '2026-11-27', now(), v_user, '2026-11-27', v_org || '/' || w4 || '.jpg', 2400, 800, 'kept', now());
  if photo_place(v_org, w3, v_user) is distinct from 'placed' or photo_place(v_org, w4, v_user) is distinct from 'placed' then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 29: a banner did not place';
  end if;
  if not exists (select 1 from photo_placements where photo_id = w3 and place = 'banner' and taken_down_source = 'replaced') then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 29: the moved-out banner was not recorded as replaced';
  end if;
  v_ok := v_ok + 1;

  -- 13. an account's deletion: the FK SET NULL updates (simulated column by column) pass every guard
  update photo_answers set recorded_by_user_id = null where org_id = v_org and recorded_by_user_id is not null;
  update photo_subjects set added_by = null where org_id = v_org;
  update photo_subjects set unticked_by = null where org_id = v_org and unticked_by is not null;
  update photo_placements set chosen_by = null where org_id = v_org;
  update photo_placements set taken_down_by = null where org_id = v_org and taken_down_by is not null;
  update photo_placements set taken_off_by = null where org_id = v_org and taken_off_by is not null;
  update photos set decided_by = null, removed_by = null, no_one_recognizable_by = null, sent_by_user_id = null where org_id = v_org;
  update photo_send_refusals set user_id = null where org_id = v_org;
  update photo_send_refusals set seen_by = null where org_id = v_org;
  update photo_staff_requests set club_settled_by = null where org_id = v_org;
  update photo_placements set taken_down_answer_id = null where org_id = v_org and taken_down_answer_id is not null;
  begin
    update photo_answers set answer = 'yes', recorded_by_user_id = null where tryout_registration_id = t_a;
    raise exception 'CLUB PHOTOS FIXTURE FAIL 13: an answer changed alongside the account going';
  exception when check_violation then null; end;
  v_ok := v_ok + 1;

  -- 14. deleting the team takes its photos and queues every file
  delete from photo_storage_removals where org_id = v_org;
  select count(*) into v_n from photos where team_id = v_team;
  delete from rep_teams where id = v_team;
  if exists (select 1 from photos where team_id = v_team) or exists (select 1 from photo_placements where team_id = v_team) then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 14: the team''s photos outlived it';
  end if;
  if (select count(*) from photo_storage_removals where org_id = v_org) <> v_n then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 14: % photos went, % files queued', v_n, (select count(*) from photo_storage_removals where org_id = v_org);
  end if;
  if not exists (select 1 from photo_send_refusals where org_id = v_org and team_id is null) then
    raise exception 'CLUB PHOTOS FIXTURE FAIL 14: the full-shelf refusal went with the team';
  end if;
  v_ok := v_ok + 1;

  raise exception 'CLUB PHOTOS FIXTURE OK: %/33', v_ok;
end
$fixture$;
