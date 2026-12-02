-- club-news-fixture.sql — Club Website Stage 4, Session 4A (mig 585): club News in the database, proved on dev.
-- (Build prompt docs/projects/active/CLUB_WEBSITE_STAGE4_BUILD_PROMPT.md Session 4A step 5, the database half of the guard tests.)
--
-- DEV ONLY. Run:  node scripts/db-query.mjs --dev -f tests/sql/club-news-fixture.sql
-- ONE DO block that ENDS BY RAISING: 'CLUB NEWS FIXTURE OK: n/n' on success, 'CLUB NEWS FIXTURE FAIL …' at the first broken
-- rule. Either way the raise rolls back every row it wrote.
--
--   1. a draft's photo is never served; the same post on the site serves it;
--   2. trap 1: choosing a photo for the team page leaves its places in posts live;
--   3. trap 3: our staff's take-off takes the photo out of the team page AND every post at once;
--   4. a recorded No takes a post's photo down for good: putting the post back does not return it; the door says 'held';
--   5. N12: a blank answer does not refuse the add; the photo shows in the post only once the answer is Yes;
--   6. a win changed to a loss takes the post and its photos down ('not_a_win', 'post'); changed back, both return;
--   7. the schedule going private takes the win down ('not_public'); public again, it returns;
--   8. a scrimmage, a tournament copy, a cancelled game and scores that disagree are never a win;
--   9. the club's Take it down takes the photos down with the post; Put it back returns them, never one the club took down;
--  10. six photos at most ('full'), never twice ('already'); Tryouts open and Spots left hold no photo;
--  11. a post that went up never becomes a draft; its kind and fact are frozen; one fact makes one post;
--  12. a skipped win's Put it back returns it to Ready (the row goes); a club post's Delete is refused while our staff act on
--      a photo in it, and never deletes the photo;
--  13. a live post photo is reordered by its position; a team page place is not;
--  14. a post's fact belongs to the club (another club's game is refused).
--  15. a win post never goes up for a game that is not a win; a deleted game's post leaves its photos with 12 months (/db 585).
do $fixture$
declare
  v_org uuid; v_org2 uuid; v_team uuid; v_team2 uuid; y1 uuid; y2 uuid; c_a uuid; c_b uuid; c_c uuid; r_a uuid; r_b uuid; r_c uuid;
  v_user uuid; v_game uuid; v_game2 uuid; v_p uuid; v_q uuid; v_h uuid; v_n uuid; v_post uuid; v_post2 uuid; v_win uuid;
  v_pl uuid; v_tp uuid; v_req uuid; v_season uuid; v_div uuid; v_extra uuid; v_k integer; v_ok integer := 0; v_r text;
  W constant text := 'Photos that include {child}, for the {season}';
begin
  insert into organizations(name, slug, plan_id) values ('CHECK news', 'check-news-' || substr(md5(random()::text), 1, 10), 'club')
    returning id into v_org;
  insert into organizations(name, slug, plan_id) values ('CHECK news 2', 'check-news2-' || substr(md5(random()::text), 1, 10), 'club')
    returning id into v_org2;
  insert into rep_teams (org_id, name, slug, schedule_visibility) values (v_org, 'CHECK U13', 'check-u13-' || substr(md5(random()::text), 1, 6), 'public_link')
    returning id into v_team;
  insert into rep_teams (org_id, name, slug) values (v_org2, 'CHECK other', 'check-other-' || substr(md5(random()::text), 1, 6)) returning id into v_team2;
  insert into rep_program_years (team_id, org_id, name, year, status) values (v_team, v_org, '2027 Season', 2027, 'active') returning id into y1;
  insert into rep_program_years (team_id, org_id, name, year, status) values (v_team2, v_org2, '2027 Season', 2027, 'active') returning id into y2;
  insert into org_children (org_id, first_name) values (v_org, 'CHECK child A') returning id into c_a;
  insert into org_children (org_id, first_name) values (v_org, 'CHECK child B') returning id into c_b;
  insert into org_children (org_id, first_name) values (v_org, 'CHECK child C') returning id into c_c;
  select id into v_user from auth.users limit 1;
  insert into rep_roster_players (program_year_id, team_id, org_id, player_first_name, child_id) values (y1, v_team, v_org, 'A', c_a) returning id into r_a;
  insert into rep_roster_players (program_year_id, team_id, org_id, player_first_name, child_id) values (y1, v_team, v_org, 'B', c_b) returning id into r_b;
  insert into rep_roster_players (program_year_id, team_id, org_id, player_first_name, child_id) values (y1, v_team, v_org, 'C', c_c) returning id into r_c;
  insert into photo_answers (org_id, roster_player_id, answer, words_version, words_shown, recorded_by_kind, recorded_by_user_id, written_guardian_name, written_on)
    values (v_org, r_a, 'yes', '2026-11-27', W, 'club', v_user, 'G A', current_date),
           (v_org, r_b, 'yes', '2026-11-27', W, 'club', v_user, 'G B', current_date);

  -- Two kept team photos of A and B (all yes), one of C (blank), one no-team photo with the club's tick.
  v_p := gen_random_uuid(); v_q := gen_random_uuid(); v_h := gen_random_uuid(); v_n := gen_random_uuid();
  insert into photos (id, org_id, team_id, program_year_id, sender_tick_at, sender_tick_version, storage_path, width, height, state, decided_at)
    values (v_p, v_org, v_team, y1, now(), '2026-11-27', v_org || '/' || v_p || '.jpg', 1600, 1200, 'kept', now()),
           (v_q, v_org, v_team, y1, now(), '2026-11-27', v_org || '/' || v_q || '.jpg', 1600, 1200, 'kept', now()),
           (v_h, v_org, v_team, y1, now(), '2026-11-27', v_org || '/' || v_h || '.jpg', 1600, 1200, 'kept', now());
  insert into photos (id, org_id, sender_tick_at, sender_tick_version, no_one_recognizable_at, no_one_recognizable_by, no_one_recognizable_version,
      storage_path, width, height, state, decided_at)
    values (v_n, v_org, now(), '2026-11-27', now(), v_user, '2026-11-27', v_org || '/' || v_n || '.jpg', 1600, 1200, 'kept', now());
  insert into photo_subjects (photo_id, roster_player_id) values (v_p, r_a), (v_p, r_b), (v_q, r_a), (v_h, r_c);

  -- 1. a draft's photo is never served; the same post on the site serves it
  insert into news_posts (org_id, kind, state, headline, created_by) values (v_org, 'club', 'draft', 'Spring opener', v_user) returning id into v_post;
  if news_photo_place(v_post, v_p, v_user, 1) is distinct from 'placed' then raise exception 'CLUB NEWS FIXTURE FAIL 1: a kept all-yes photo was not added to a draft'; end if;
  if photo_may_show(v_p) or photo_may_show(v_p, 'news') then raise exception 'CLUB NEWS FIXTURE FAIL 1: a draft''s photo shows'; end if;
  update news_posts set state = 'on_site', posted_by = v_user, posted_at = now() where id = v_post;
  if not photo_may_show(v_p, 'news') then raise exception 'CLUB NEWS FIXTURE FAIL 1: a post''s photo does not show once the post is up'; end if;
  if photo_may_show(v_p, 'team_page') then raise exception 'CLUB NEWS FIXTURE FAIL 1: a post''s photo shows on a team page it is not on'; end if;
  -- (Two statements: a STABLE function in the same statement as the insert reads the snapshot from before it.)
  if news_photo_place(v_post, v_n, v_user, 2) is distinct from 'placed' then raise exception 'CLUB NEWS FIXTURE FAIL 1: a no-team photo was refused'; end if;
  if not photo_may_show(v_n, 'news') then raise exception 'CLUB NEWS FIXTURE FAIL 1: a no-team photo does not show in a post'; end if;
  v_ok := v_ok + 1;

  -- 2. trap 1: choosing the photo for its team page leaves its post place live
  if photo_place(v_org, v_p, v_user) is distinct from 'placed' then raise exception 'CLUB NEWS FIXTURE FAIL 2: the team page refused'; end if;
  if not exists (select 1 from photo_placements where photo_id = v_p and post_id = v_post and taken_down_at is null and taken_off_at is null) then
    raise exception 'CLUB NEWS FIXTURE FAIL 2: choosing a team photo took it out of its post';
  end if;
  -- and replacing it on the team page leaves its post place live too
  if photo_place(v_org, v_q, v_user) is distinct from 'placed' then raise exception 'CLUB NEWS FIXTURE FAIL 2: the second team photo refused'; end if;
  if not exists (select 1 from photo_placements where photo_id = v_p and post_id = v_post and taken_down_at is null and taken_off_at is null)
     or not exists (select 1 from photo_placements where photo_id = v_p and place = 'team_page' and taken_down_source = 'replaced') then
    raise exception 'CLUB NEWS FIXTURE FAIL 2: a replaced team photo left its post, or was not recorded as replaced';
  end if;
  v_ok := v_ok + 1;

  -- 3. trap 3: our staff's take-off clears the team page and every post at once
  insert into news_posts (org_id, kind, state, headline, posted_by, posted_at) values (v_org, 'club', 'on_site', 'Second post', v_user, now()) returning id into v_post2;
  if news_photo_place(v_post2, v_q, v_user, 1) is distinct from 'placed' then raise exception 'CLUB NEWS FIXTURE FAIL 3: setup'; end if;
  if news_photo_place(v_post, v_q, v_user, 3) is distinct from 'placed' then raise exception 'CLUB NEWS FIXTURE FAIL 3: setup 2'; end if;
  select id into v_tp from photo_placements where photo_id = v_q and place = 'team_page' and taken_down_at is null;
  insert into photo_staff_requests (org_id, photo_id, placement_id, parent_wrote_on, told_by_email, told_reason)
    values (v_org, v_q, v_tp, current_date, 'staff@example.invalid', 'CHECK') returning id into v_req;
  if news_photo_place(v_post2, v_q, v_user, 2) is distinct from 'already' then raise exception 'CLUB NEWS FIXTURE FAIL 3: a live post photo was added twice'; end if;
  if photo_staff_take_off(v_req, v_user, 'staff@example.invalid', 'CHECK', true) is distinct from 'taken_off' then
    raise exception 'CLUB NEWS FIXTURE FAIL 3: the take-off failed';
  end if;
  select count(*) into v_k from photo_placements where photo_id = v_q and taken_down_at is null and taken_off_at is null;
  if v_k <> 0 then raise exception 'CLUB NEWS FIXTURE FAIL 3: our staff''s take-off left % live place(s)', v_k; end if;
  if (select count(*) from photo_placements where photo_id = v_q and taken_down_source = 'platform') <> 3 then
    raise exception 'CLUB NEWS FIXTURE FAIL 3: the team page and both posts were not all taken down as ours';
  end if;
  if news_photo_place(v_post2, v_q, v_user, 1) is distinct from 'told' then raise exception 'CLUB NEWS FIXTURE FAIL 3: the club put back a photo our staff took off'; end if;
  if news_photo_place(v_post2, v_q, v_user, 1, true) is distinct from 'placed' then raise exception 'CLUB NEWS FIXTURE FAIL 3: our own put-back was refused'; end if;
  update photo_staff_requests set put_back_at = now(), put_back_by_email = 'staff@example.invalid', put_back_reason = 'CHECK' where id = v_req;
  v_ok := v_ok + 1;

  -- 4. a recorded No takes a post's photo down for good
  insert into photo_answers (org_id, roster_player_id, answer, words_version, words_shown, recorded_by_kind, recorded_by_user_id, written_guardian_name, written_on)
    values (v_org, r_b, 'no', '2026-11-27', W, 'club', v_user, 'G B', current_date);
  if exists (select 1 from photo_placements where photo_id = v_p and taken_down_at is null and taken_off_at is null) then
    raise exception 'CLUB NEWS FIXTURE FAIL 4: a No left a post photo live';
  end if;
  if not exists (select 1 from photo_placements where photo_id = v_p and post_id = v_post and taken_down_source = 'answer') then
    raise exception 'CLUB NEWS FIXTURE FAIL 4: the post photo was not taken down by the No';
  end if;
  if news_photo_place(v_post, v_p, v_user, 1) is distinct from 'held' then raise exception 'CLUB NEWS FIXTURE FAIL 4: a photo held by a No was added again'; end if;
  if news_post_take_down(v_post, 'club', v_user) is distinct from 'taken_down' then raise exception 'CLUB NEWS FIXTURE FAIL 4: take down'; end if;
  if news_post_put_back(v_post, v_user) is distinct from 'put_back' then raise exception 'CLUB NEWS FIXTURE FAIL 4: put back'; end if;
  if exists (select 1 from photo_placements where photo_id = v_p and post_id = v_post and taken_down_at is null) then
    raise exception 'CLUB NEWS FIXTURE FAIL 4: putting the post back returned a photo a No took down';
  end if;
  v_ok := v_ok + 1;

  -- 5. N12: a blank answer joins later
  if news_photo_place(v_post, v_h, v_user, 4) is distinct from 'placed' then raise exception 'CLUB NEWS FIXTURE FAIL 5: a blank-answer photo was refused'; end if;
  if photo_may_show(v_h, 'news') then raise exception 'CLUB NEWS FIXTURE FAIL 5: a blank-answer photo shows'; end if;
  insert into photo_answers (org_id, roster_player_id, answer, words_version, words_shown, recorded_by_kind, recorded_by_user_id, written_guardian_name, written_on)
    values (v_org, r_c, 'yes', '2026-11-27', W, 'club', v_user, 'G C', current_date);
  if not photo_may_show(v_h, 'news') then raise exception 'CLUB NEWS FIXTURE FAIL 5: the Yes did not let it join'; end if;
  v_ok := v_ok + 1;

  -- 6. a win changed to a loss comes down with its photos; changed back, both return
  insert into rep_team_events (program_year_id, team_id, org_id, event_type, name, starts_at, opponent, team_score, opponent_score, result)
    values (y1, v_team, v_org, 'league_game', 'vs Port', now() - interval '1 day', 'Port Ellery', 5, 3, 'win') returning id into v_game;
  if news_win_fails(v_game) is not null then raise exception 'CLUB NEWS FIXTURE FAIL 6: a win on a public schedule is not a win (%)', news_win_fails(v_game); end if;
  insert into news_posts (org_id, kind, state, source_event_id, own_line, posted_by, posted_at)
    values (v_org, 'win', 'on_site', v_game, 'What a game.', v_user, now()) returning id into v_win;
  if news_photo_place(v_win, v_h, v_user, 1) is distinct from 'placed' then raise exception 'CLUB NEWS FIXTURE FAIL 6: setup'; end if;
  update rep_team_events set team_score = 4, opponent_score = 7, result = 'loss' where id = v_game;
  if (select state || '/' || taken_down_reason from news_posts where id = v_win) is distinct from 'taken_down/not_a_win' then
    raise exception 'CLUB NEWS FIXTURE FAIL 6: a loss did not take the win down';
  end if;
  if exists (select 1 from photo_placements where post_id = v_win and taken_down_at is null)
     or not exists (select 1 from photo_placements where post_id = v_win and taken_down_source = 'post') then
    raise exception 'CLUB NEWS FIXTURE FAIL 6: the win''s photos did not come down with it';
  end if;
  if news_post_put_back(v_win, v_user) is distinct from 'not_a_win' then raise exception 'CLUB NEWS FIXTURE FAIL 6: a loss was put back up'; end if;
  update rep_team_events set team_score = 6, opponent_score = 2, result = 'win' where id = v_game;
  if (select state from news_posts where id = v_win) is distinct from 'on_site'
     or not exists (select 1 from photo_placements where post_id = v_win and photo_id = v_h and taken_down_at is null and taken_off_at is null) then
    raise exception 'CLUB NEWS FIXTURE FAIL 6: a win again did not come back with its photo';
  end if;
  v_ok := v_ok + 1;

  -- 7. the schedule going private takes it down; public again, it returns
  update rep_teams set schedule_visibility = 'families' where id = v_team;
  if (select taken_down_reason from news_posts where id = v_win) is distinct from 'not_public' then raise exception 'CLUB NEWS FIXTURE FAIL 7: a private schedule kept the win up'; end if;
  update rep_teams set schedule_visibility = 'public_link' where id = v_team;
  if (select state from news_posts where id = v_win) is distinct from 'on_site' then raise exception 'CLUB NEWS FIXTURE FAIL 7: a public schedule again did not bring it back'; end if;
  v_ok := v_ok + 1;

  -- 8. never a win: a scrimmage, a tournament copy, cancelled, disagreeing scores
  update rep_team_events set is_scrimmage = true where id = v_game;
  if news_win_fails(v_game) is distinct from 'not_a_win' or (select state from news_posts where id = v_win) <> 'taken_down' then
    raise exception 'CLUB NEWS FIXTURE FAIL 8: a scrimmage is a win';
  end if;
  update rep_team_events set is_scrimmage = false where id = v_game;
  update rep_team_events set status = 'cancelled' where id = v_game;
  if news_win_fails(v_game) is distinct from 'not_a_win' then raise exception 'CLUB NEWS FIXTURE FAIL 8: a cancelled game is a win'; end if;
  update rep_team_events set status = 'scheduled', team_score = 2, opponent_score = 6 where id = v_game;
  if news_win_fails(v_game) is distinct from 'not_a_win' then raise exception 'CLUB NEWS FIXTURE FAIL 8: a 2–6 "win" is a win'; end if;
  update rep_team_events set team_score = 6, opponent_score = 2 where id = v_game;
  if (select state from news_posts where id = v_win) is distinct from 'on_site' then raise exception 'CLUB NEWS FIXTURE FAIL 8: the win did not come back'; end if;
  insert into rep_team_events (program_year_id, team_id, org_id, event_type, name, starts_at, opponent, team_score, opponent_score, result, source_tournament_game_id)
    values (y1, v_team, v_org, 'tournament_game', 'copy', now(), 'X', 3, 1, 'win', gen_random_uuid()) returning id into v_game2;
  if news_win_fails(v_game2) is distinct from 'not_a_win' then raise exception 'CLUB NEWS FIXTURE FAIL 8: a tournament copy is a win'; end if;
  v_ok := v_ok + 1;

  -- 9. the club's Take it down takes the photos with the post; Put it back returns them, never one the club took down
  if news_photo_place(v_post2, v_n, v_user, 2) is distinct from 'placed' then raise exception 'CLUB NEWS FIXTURE FAIL 9: setup'; end if;
  if news_post_take_down(v_post2, 'club', v_user) is distinct from 'taken_down' then raise exception 'CLUB NEWS FIXTURE FAIL 9: take down'; end if;
  if exists (select 1 from photo_placements where post_id = v_post2 and taken_down_at is null and taken_off_at is null) then
    raise exception 'CLUB NEWS FIXTURE FAIL 9: a taken-down post kept a live photo';
  end if;
  -- The club then takes v_n down everywhere from its photo window (every live place, 'club'), after the post came down
  -- (clock_timestamp: inside one transaction now() never moves).
  update photo_placements set taken_down_at = clock_timestamp(), taken_down_source = 'club', taken_down_by = v_user
   where photo_id = v_n and taken_down_at is null and taken_off_at is null;
  if news_post_put_back(v_post2, v_user) is distinct from 'put_back' then raise exception 'CLUB NEWS FIXTURE FAIL 9: put back'; end if;
  if not exists (select 1 from photo_placements where post_id = v_post2 and photo_id = v_q and taken_down_at is null) then
    raise exception 'CLUB NEWS FIXTURE FAIL 9: put back did not return the post''s own photo';
  end if;
  if exists (select 1 from photo_placements where post_id = v_post2 and photo_id = v_n and taken_down_at is null) then
    raise exception 'CLUB NEWS FIXTURE FAIL 9: put back returned a photo its post had already lost';
  end if;
  v_ok := v_ok + 1;

  -- 10. six at most; Tryouts open and Spots left hold no photo
  for v_k in 1..6 loop
    v_extra := gen_random_uuid();
    insert into photos (id, org_id, sender_tick_at, sender_tick_version, no_one_recognizable_at, no_one_recognizable_by, no_one_recognizable_version,
        storage_path, width, height, state, decided_at)
      values (v_extra, v_org, now(), '2026-11-27', now(), v_user, '2026-11-27', v_org || '/' || v_extra || '.jpg', 800, 600, 'kept', now());
    v_r := news_photo_place(v_post2, v_extra, v_user, v_k);
  end loop;
  if v_r is distinct from 'full' then raise exception 'CLUB NEWS FIXTURE FAIL 10: a seventh photo went in (%)', v_r; end if;
  begin
    insert into photo_placements (photo_id, place, post_id, position, chosen_by) values (v_extra, 'news', v_post2, 6, v_user);
    raise exception 'CLUB NEWS FIXTURE FAIL 10: the guard let a seventh photo in';
  exception when check_violation then null; end;   -- check_violation ONLY: a unique_violation here would be a different guard firing
  insert into league_seasons (org_id, name, slug, status) values (v_org, 'CHECK HL', 'check-hl-' || substr(md5(random()::text), 1, 6), 'registration_open') returning id into v_season;
  insert into league_divisions (season_id, name, capacity) values (v_season, 'U11', 12) returning id into v_div;
  insert into news_posts (org_id, kind, state, source_division_id, posted_at) values (v_org, 'spots', 'on_site', v_div, now()) returning id into v_extra;
  if news_photo_place(v_extra, v_n, v_user, 1) is distinct from 'gone' then raise exception 'CLUB NEWS FIXTURE FAIL 10: a Spots left post took a photo'; end if;
  v_ok := v_ok + 1;

  -- 11. never a draft again; kind and fact frozen; one fact, one post
  begin
    update news_posts set state = 'draft' where id = v_post;
    raise exception 'CLUB NEWS FIXTURE FAIL 11: a posted post became a draft';
  exception when check_violation then null; end;
  begin
    update news_posts set source_division_id = null, kind = 'club', headline = 'x' where id = v_extra;
    raise exception 'CLUB NEWS FIXTURE FAIL 11: a post''s kind changed';
  exception when check_violation then null; end;
  begin
    insert into news_posts (org_id, kind, state, source_division_id, posted_at) values (v_org, 'spots', 'on_site', v_div, now());
    raise exception 'CLUB NEWS FIXTURE FAIL 11: one division made two posts';
  exception when unique_violation then null; end;
  begin
    insert into news_posts (org_id, kind, state, headline, link_url, posted_at) values (v_org, 'club', 'on_site', 'x', 'https://instagram.com/p/abc?igsh=1', now());
    raise exception 'CLUB NEWS FIXTURE FAIL 11: a link with a tracking part was kept';
  exception when check_violation then null; end;
  v_ok := v_ok + 1;

  -- 12. a skipped win goes back to Ready; a club post's Delete is refused while our staff act on a photo in it
  insert into news_posts (org_id, kind, state, source_event_id, taken_down_reason, taken_down_by, taken_down_at)
    values (v_org, 'win', 'taken_down', v_game2, 'skipped', v_user, now()) returning id into v_extra;
  if news_post_put_back(v_extra, v_user) is distinct from 'ready' then raise exception 'CLUB NEWS FIXTURE FAIL 12: a skipped win''s put-back'; end if;
  if exists (select 1 from news_posts where id = v_extra) then raise exception 'CLUB NEWS FIXTURE FAIL 12: a skipped win did not go back to Ready'; end if;
  select id into v_pl from photo_placements where post_id = v_post2 and photo_id = v_q and taken_down_at is null;
  -- A new request, pinned to the post's place.
  insert into photo_staff_requests (org_id, photo_id, placement_id, parent_wrote_on, told_by_email, told_reason)
    values (v_org, v_q, v_pl, current_date, 'staff@example.invalid', 'CHECK');
  if news_post_take_down(v_post2, 'club', v_user) is distinct from 'taken_down' then raise exception 'CLUB NEWS FIXTURE FAIL 12: take down'; end if;
  if news_post_delete(v_post2) is distinct from 'told' then raise exception 'CLUB NEWS FIXTURE FAIL 12: a post our staff act on was deleted'; end if;
  if news_post_delete(v_post) is distinct from 'gone' then raise exception 'CLUB NEWS FIXTURE FAIL 12: a post that is up was deleted'; end if;
  perform news_post_take_down(v_post, 'club', v_user);
  if news_post_delete(v_post) is distinct from 'deleted' then raise exception 'CLUB NEWS FIXTURE FAIL 12: a down post''s Delete failed'; end if;
  if exists (select 1 from news_posts where id = v_post) or not exists (select 1 from photos where id = v_h and state = 'kept') then
    raise exception 'CLUB NEWS FIXTURE FAIL 12: a down post''s Delete left the post, or took its photo';
  end if;
  v_ok := v_ok + 1;

  -- 13. a live post photo is reordered; a team page place is not
  select id into v_pl from photo_placements where post_id = v_win and photo_id = v_h and taken_down_at is null;
  update photo_placements set position = 3 where id = v_pl;
  if (select position from photo_placements where id = v_pl) is distinct from 3 then
    raise exception 'CLUB NEWS FIXTURE FAIL 13: the live post photo was not reordered (no place found, or the update was refused)';
  end if;
  -- /review 4A: a news place always has a position (a NULL inside BETWEEN passes a CHECK)
  begin
    update photo_placements set position = null where id = v_pl;
    raise exception 'CLUB NEWS FIXTURE FAIL 13: a news place lost its position';
  exception when check_violation then null; end;
  begin
    insert into photo_placements (photo_id, place, chosen_by) values (v_n, 'banner', v_user) returning id into v_tp;
    update photo_placements set position = 1 where id = v_tp;
    raise exception 'CLUB NEWS FIXTURE FAIL 13: a banner place took a position';
  exception when check_violation then null; end;
  -- /review 4A: 'post' is a news place's take-down reason alone
  begin
    insert into photo_placements (photo_id, place, chosen_by) values (v_n, 'banner', v_user) returning id into v_tp;
    update photo_placements set taken_down_at = now(), taken_down_source = 'post' where id = v_tp;
    raise exception 'CLUB NEWS FIXTURE FAIL 13: a banner place was taken down as a post';
  exception when check_violation then null; end;
  v_ok := v_ok + 1;

  -- 14. a post's fact belongs to the club
  insert into rep_team_events (program_year_id, team_id, org_id, event_type, name, starts_at, opponent, team_score, opponent_score, result)
    values (y2, v_team2, v_org2, 'league_game', 'other', now(), 'Y', 3, 1, 'win') returning id into v_game2;
  begin
    insert into news_posts (org_id, kind, state, source_event_id, posted_at) values (v_org, 'win', 'on_site', v_game2, now());
    raise exception 'CLUB NEWS FIXTURE FAIL 14: another club''s game made this club''s post';
  exception when check_violation then null; end;
  v_ok := v_ok + 1;

  -- 15. /db 585: a win post never goes up for a game that is not a win; a deleted game's post leaves its photos with 12 months
  insert into rep_team_events (program_year_id, team_id, org_id, event_type, name, starts_at, opponent, team_score, opponent_score, result)
    values (y1, v_team, v_org, 'league_game', 'lost', now(), 'Z', 2, 5, 'loss') returning id into v_game2;
  begin
    insert into news_posts (org_id, kind, state, source_event_id, posted_at) values (v_org, 'win', 'on_site', v_game2, now());
    raise exception 'CLUB NEWS FIXTURE FAIL 15: a loss went up as a win';
  exception when check_violation then null; end;
  -- /review 4A: nor does a plain UPDATE put a win back up for a game that is not one
  insert into news_posts (org_id, kind, state, source_event_id, taken_down_reason, taken_down_at)
    values (v_org, 'win', 'taken_down', v_game2, 'not_a_win', now()) returning id into v_extra;
  begin
    update news_posts set state = 'on_site', taken_down_reason = null, taken_down_at = null, posted_at = now() where id = v_extra;
    raise exception 'CLUB NEWS FIXTURE FAIL 15: a plain update put a loss back up as a win';
  exception when check_violation then null; end;
  update photos set clear_after = now() - interval '1 day' where id = v_h;
  delete from rep_team_events where id = v_game;
  if exists (select 1 from news_posts where id = v_win) then raise exception 'CLUB NEWS FIXTURE FAIL 15: a deleted game left its win post'; end if;
  if (select clear_after from photos where id = v_h) < now() + interval '11 months' then
    raise exception 'CLUB NEWS FIXTURE FAIL 15: a deleted game''s post photo lost its 12 months';
  end if;
  v_ok := v_ok + 1;

  raise exception 'CLUB NEWS FIXTURE OK: %/15', v_ok;
end
$fixture$;
