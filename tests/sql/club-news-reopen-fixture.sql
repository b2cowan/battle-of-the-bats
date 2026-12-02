-- club-news-reopen-fixture.sql — Club Website Stage 4, Session 4C (mig 587): a club post the club took down reopens as a draft.
-- (Owner 2026-12-02, Q-C; plan CLUB_WEBSITE_ENHANCEMENTS_PLAN.md §7 "the two questions from Session 4B's close".)
--
-- DEV ONLY. Run:  node scripts/db-query.mjs --dev -f tests/sql/club-news-reopen-fixture.sql
-- ONE DO block that ENDS BY RAISING: 'CLUB NEWS REOPEN FIXTURE OK: n/n' on success, '… FAIL …' at the first broken rule. Either
-- way the raise rolls back every row it wrote.
--
--   1. the club's take-down, then Edit it: the post is a draft, its photo back in it but NOT served (a draft's photos never are);
--   2. posting the draft again keeps the day it first went up (a new day is refused), and the photo shows again;
--   3. only a club post the club took down reopens: one that is up, a win the club took down, a skipped win: 'gone';
--      a plain update of any of them to draft is still refused by the table.
do $fixture$
declare
  v_org uuid; v_team uuid; y1 uuid; c_a uuid; r_a uuid; v_user uuid; v_p uuid; v_post uuid; v_win uuid; v_skip uuid;
  v_game uuid; v_game2 uuid; v_first timestamptz; v_ok integer := 0;
  W constant text := 'Photos that include {child}, for the {season}';
begin
  insert into organizations(name, slug, plan_id) values ('CHECK reopen', 'check-reopen-' || substr(md5(random()::text), 1, 10), 'club')
    returning id into v_org;
  insert into rep_teams (org_id, name, slug, schedule_visibility) values (v_org, 'CHECK U13', 'check-u13-' || substr(md5(random()::text), 1, 6), 'public_link')
    returning id into v_team;
  insert into rep_program_years (team_id, org_id, name, year, status) values (v_team, v_org, '2027 Season', 2027, 'active') returning id into y1;
  insert into org_children (org_id, first_name) values (v_org, 'CHECK child A') returning id into c_a;
  select id into v_user from auth.users limit 1;
  insert into rep_roster_players (program_year_id, team_id, org_id, player_first_name, child_id) values (y1, v_team, v_org, 'A', c_a) returning id into r_a;
  insert into photo_answers (org_id, roster_player_id, answer, words_version, words_shown, recorded_by_kind, recorded_by_user_id, written_guardian_name, written_on)
    values (v_org, r_a, 'yes', '2026-11-27', W, 'club', v_user, 'G A', current_date);
  v_p := gen_random_uuid();
  insert into photos (id, org_id, team_id, program_year_id, sender_tick_at, sender_tick_version, storage_path, width, height, state, decided_at)
    values (v_p, v_org, v_team, y1, now(), '2026-11-27', v_org || '/' || v_p || '.jpg', 1600, 1200, 'kept', now());
  insert into photo_subjects (photo_id, roster_player_id) values (v_p, r_a);

  -- A club post with the photo, up a week ago.
  insert into news_posts (org_id, kind, state, headline, created_by) values (v_org, 'club', 'draft', 'Spring opener', v_user) returning id into v_post;
  if news_photo_place(v_post, v_p, v_user, 1) is distinct from 'placed' then raise exception 'CLUB NEWS REOPEN FIXTURE FAIL setup: photo'; end if;
  v_first := now() - interval '7 days';
  update news_posts set state = 'on_site', posted_by = v_user, posted_at = v_first where id = v_post;

  -- 1. take it down, then Edit it
  if news_post_take_down(v_post, 'club', v_user) is distinct from 'taken_down' then raise exception 'CLUB NEWS REOPEN FIXTURE FAIL 1: take down'; end if;
  if news_post_reopen(v_post, v_user) is distinct from 'draft' then raise exception 'CLUB NEWS REOPEN FIXTURE FAIL 1: reopen refused'; end if;
  if (select state from news_posts where id = v_post) is distinct from 'draft' then raise exception 'CLUB NEWS REOPEN FIXTURE FAIL 1: not a draft'; end if;
  if (select taken_down_at from news_posts where id = v_post) is not null then raise exception 'CLUB NEWS REOPEN FIXTURE FAIL 1: still marked down'; end if;
  if not exists (select 1 from photo_placements where post_id = v_post and photo_id = v_p and place = 'news' and taken_down_at is null and taken_off_at is null) then
    raise exception 'CLUB NEWS REOPEN FIXTURE FAIL 1: the photo that came off with the post did not come back into the draft';
  end if;
  if photo_may_show(v_p, 'news') then raise exception 'CLUB NEWS REOPEN FIXTURE FAIL 1: a reopened draft''s photo shows'; end if;
  v_ok := v_ok + 1;

  -- 2. post it again: the first day stays; a new day is refused
  begin
    update news_posts set state = 'on_site', posted_at = now() where id = v_post;
    raise exception 'CLUB NEWS REOPEN FIXTURE FAIL 2: posting again moved the first day';
  exception when check_violation then null; end;
  update news_posts set state = 'on_site' where id = v_post;
  if (select posted_at from news_posts where id = v_post) is distinct from v_first then raise exception 'CLUB NEWS REOPEN FIXTURE FAIL 2: the first day moved'; end if;
  if not photo_may_show(v_p, 'news') then raise exception 'CLUB NEWS REOPEN FIXTURE FAIL 2: the photo does not show once posted again'; end if;
  v_ok := v_ok + 1;

  -- 3. nothing else reopens
  if news_post_reopen(v_post, v_user) is distinct from 'gone' then raise exception 'CLUB NEWS REOPEN FIXTURE FAIL 3: a post that is up reopened'; end if;
  insert into rep_team_events (program_year_id, team_id, org_id, event_type, name, starts_at, opponent, team_score, opponent_score, result)
    values (y1, v_team, v_org, 'league_game', 'vs Cedar', now() - interval '2 days', 'Cedar Bluff', 5, 3, 'win') returning id into v_game;
  insert into news_posts (org_id, kind, state, source_event_id, posted_by, posted_at) values (v_org, 'win', 'on_site', v_game, v_user, now()) returning id into v_win;
  if news_post_take_down(v_win, 'club', v_user) is distinct from 'taken_down' then raise exception 'CLUB NEWS REOPEN FIXTURE FAIL 3: win take down'; end if;
  if news_post_reopen(v_win, v_user) is distinct from 'gone' then raise exception 'CLUB NEWS REOPEN FIXTURE FAIL 3: a win reopened as a draft'; end if;
  insert into rep_team_events (program_year_id, team_id, org_id, event_type, name, starts_at, opponent, team_score, opponent_score, result)
    values (y1, v_team, v_org, 'league_game', 'vs Lakeside', now() - interval '3 days', 'Lakeside', 6, 2, 'win') returning id into v_game2;
  insert into news_posts (org_id, kind, state, taken_down_reason, source_event_id, created_by, taken_down_by, taken_down_at)
    values (v_org, 'win', 'taken_down', 'skipped', v_game2, v_user, v_user, now()) returning id into v_skip;
  if news_post_reopen(v_skip, v_user) is distinct from 'gone' then raise exception 'CLUB NEWS REOPEN FIXTURE FAIL 3: a skipped win reopened'; end if;
  begin
    update news_posts set state = 'draft', taken_down_reason = null, taken_down_at = null, taken_down_by = null where id = v_win;
    raise exception 'CLUB NEWS REOPEN FIXTURE FAIL 3: a plain update made a win a draft';
  exception when check_violation then null; end;
  begin
    update news_posts set state = 'draft' where id = v_post;
    raise exception 'CLUB NEWS REOPEN FIXTURE FAIL 3: a post that is up became a draft';
  exception when check_violation then null; end;
  v_ok := v_ok + 1;

  raise exception 'CLUB NEWS REOPEN FIXTURE OK: %/3', v_ok;
end
$fixture$;
