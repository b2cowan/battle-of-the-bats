-- club-site-staff-hold-fixture.sql — our staff take a News post or a trophy off a club's site, and nothing the club can press
-- brings it back (mig 623, its refusals marked by mig 624; Club Website Stage 8 follow-ups, Phase D, Session 2; owner rulings 2026-12-09 Q1 and Q2).
--
-- DEV ONLY. Run:  node scripts/db-query.mjs --dev -f tests/sql/club-site-staff-hold-fixture.sql
-- ONE DO block that ENDS BY RAISING: 'CLUB SITE STAFF HOLD FIXTURE OK: n/n' on success, '… FAIL …' at the first broken rule.
-- Either way the raise rolls back every row it wrote.
--
--   1. told: the post stays up; a second tell is 'open'; take off inside the ten days is 'too_soon';
--   2. the hold starts at tell (Q1): the club may take it down, reopen it as a draft and delete it, but its put back, a plain
--      update to on_site and posting the reopened draft are all refused; a deleted post's request survives, unlinked;
--   3. urgent: told and taken off in one step ('staff', nobody named); every club way back is refused, and the 'staff'
--      reason cannot be written or cleared outside a staff step; staff put back returns it to the site;
--   4. a held skipped win is never deleted and offered again; the win rule never throws on a held win and never lifts it;
--      a release (never taken off) lets the win rule bring it back (Q2);
--   5. a win we took off that is no longer a win stays down under the win rule's reason;
--   6. after ten days: take off; an item the club already took down is 'already_off' and stays held;
--   7. trophies: urgent take-off needs no club reason; put back, a story post and re-adding the same result are refused; a
--      typed row with no game cannot be stopped; release lets the club put back its own hidden row;
--   8. the record is a record (each step once, the club's own item, no take-off at insert unless urgent) and holds no words.
--   Every refusal in 2, 3 and 7 carries HINT 'club_site_hold' (mig 624): the club desks recognise the hold by it, not by the words.
--   A failure reads 'FAIL 9'; the OK line still counts the eight sections.
do $fixture$
declare
  v_org uuid; v_org2 uuid; v_team uuid; y1 uuid; v_user uuid; v_post uuid; v_post2 uuid; v_win uuid; v_skip uuid;
  v_game uuid; v_game2 uuid; v_game3 uuid; v_req uuid; v_tro uuid; v_tro2 uuid; v_res text; v_ok integer := 0;
  v_cols text[]; v_hint text;
begin
  insert into organizations(name, slug, plan_id) values ('CHECK staff hold', 'check-hold-' || substr(md5(random()::text), 1, 10), 'club')
    returning id into v_org;
  insert into organizations(name, slug, plan_id) values ('CHECK other club', 'check-hold2-' || substr(md5(random()::text), 1, 10), 'club')
    returning id into v_org2;
  insert into rep_teams (org_id, name, slug, schedule_visibility) values (v_org, 'CHECK U13', 'check-u13-' || substr(md5(random()::text), 1, 6), 'public_link')
    returning id into v_team;
  insert into rep_program_years (team_id, org_id, name, year, status) values (v_team, v_org, '2027 Season', 2027, 'active') returning id into y1;
  select id into v_user from auth.users limit 1;

  -- 1. told
  insert into news_posts (org_id, kind, state, headline, created_by, posted_by, posted_at)
    values (v_org, 'club', 'on_site', 'Great week', v_user, v_user, now() - interval '7 days') returning id into v_post;
  v_res := club_site_staff_tell(v_org, 'news_post', v_post, current_date, 'staff@example.test', 'A parent asked for a name to come off.', false);
  if v_res is distinct from 'told' then raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 1: tell %', v_res; end if;
  if (select state from news_posts where id = v_post) is distinct from 'on_site' then raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 1: told took it off'; end if;
  if club_site_staff_tell(v_org, 'news_post', v_post, current_date, 'staff@example.test', 'Again.', false) is distinct from 'open' then
    raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 1: a second tell was not open';
  end if;
  if club_site_staff_tell(v_org2, 'news_post', v_post, current_date, 'staff@example.test', 'Wrong club.', false) is distinct from 'gone' then
    raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 1: another club''s post was told';
  end if;
  select id into v_req from club_site_staff_requests where news_post_id = v_post;
  if club_site_staff_take_off(v_req, 'staff@example.test', 'Ten days.') is distinct from 'too_soon' then
    raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 1: took it off inside the ten days';
  end if;
  v_ok := v_ok + 1;

  -- 2. the hold starts at tell
  if news_post_take_down(v_post, 'club', v_user) is distinct from 'taken_down' then raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 2: the club could not take it down'; end if;
  if news_post_put_back(v_post, v_user) is distinct from 'held' then raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 2: the club put it back'; end if;
  begin
    update news_posts set state = 'on_site', taken_down_reason = null, taken_down_by = null, taken_down_at = null where id = v_post;
    raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 2: a plain update put it back';
  exception when check_violation then get stacked diagnostics v_hint = pg_exception_hint; if v_hint is distinct from 'club_site_hold' then raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 9: a hold refusal carries no marker (hint %)', v_hint; end if; end;
  if news_post_reopen(v_post, v_user) is distinct from 'draft' then raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 2: the club could not reopen it to edit'; end if;
  begin
    update news_posts set state = 'on_site' where id = v_post;
    raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 2: the reopened draft was posted';
  exception when check_violation then get stacked diagnostics v_hint = pg_exception_hint; if v_hint is distinct from 'club_site_hold' then raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 9: a hold refusal carries no marker (hint %)', v_hint; end if; end;
  if news_post_delete(v_post) is distinct from 'deleted' then raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 2: the club could not delete it'; end if;
  if not exists (select 1 from club_site_staff_requests where id = v_req and news_post_id is null and put_back_at is null) then
    raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 2: the request did not survive the delete';
  end if;
  if club_site_staff_put_back(v_req, 'staff@example.test', 'Closing.') is distinct from 'released' then
    raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 2: a deleted post''s request did not close';
  end if;
  v_ok := v_ok + 1;

  -- 3. urgent
  insert into news_posts (org_id, kind, state, headline, created_by, posted_by, posted_at)
    values (v_org, 'club', 'on_site', 'Season opener', v_user, v_user, now() - interval '3 days') returning id into v_post2;
  v_res := club_site_staff_tell(v_org, 'news_post', v_post2, current_date, 'staff@example.test', 'Safety.', true);
  if v_res is distinct from 'taken_off' then raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 3: urgent %', v_res; end if;
  if (select (state, taken_down_reason, taken_down_by) from news_posts where id = v_post2) is distinct from ('taken_down'::text, 'staff'::text, null::uuid) then
    raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 3: not down as staff, nobody named';
  end if;
  select id into v_req from club_site_staff_requests where news_post_id = v_post2;
  if (select (urgent, taken_off_at is not null) from club_site_staff_requests where id = v_req) is distinct from (true, true) then
    raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 3: the urgent record is not told and taken off';
  end if;
  if news_post_put_back(v_post2, v_user) is distinct from 'held' then raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 3: the club put it back'; end if;
  if news_post_reopen(v_post2, v_user) is distinct from 'gone' then raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 3: a staff take-down reopened as a draft'; end if;
  begin
    update news_posts set taken_down_reason = 'club' where id = v_post2;
    raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 3: the staff reason was rewritten outside a staff step';
  exception when check_violation then get stacked diagnostics v_hint = pg_exception_hint; if v_hint is distinct from 'club_site_hold' then raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 9: a hold refusal carries no marker (hint %)', v_hint; end if; end;
  if club_site_staff_put_back(v_req, 'staff@example.test', 'The name is out.') is distinct from 'put_back' then
    raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 3: staff could not put it back';
  end if;
  if (select (state, taken_down_reason) from news_posts where id = v_post2) is distinct from ('on_site'::text, null::text) then
    raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 3: not back on the site';
  end if;
  -- outside a staff step, 'staff' is refused on any post that is up
  begin
    perform news_post_take_down(v_post2, 'staff', null);
    raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 3: a post came down as staff outside a staff step';
  exception when check_violation then get stacked diagnostics v_hint = pg_exception_hint; if v_hint is distinct from 'club_site_hold' then raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 9: a hold refusal carries no marker (hint %)', v_hint; end if; end;
  v_ok := v_ok + 1;

  -- 4. wins
  insert into rep_team_events (program_year_id, team_id, org_id, event_type, name, starts_at, opponent, team_score, opponent_score, result)
    values (y1, v_team, v_org, 'league_game', 'vs Lakeside', now() - interval '3 days', 'Lakeside', 6, 2, 'win') returning id into v_game2;
  insert into news_posts (org_id, kind, state, taken_down_reason, source_event_id, created_by, taken_down_by, taken_down_at)
    values (v_org, 'win', 'taken_down', 'skipped', v_game2, v_user, v_user, now()) returning id into v_skip;
  if club_site_staff_tell(v_org, 'news_post', v_skip, current_date, 'staff@example.test', 'Skipped win.', false) is distinct from 'told' then
    raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 4: tell a skipped win';
  end if;
  if news_post_put_back(v_skip, v_user) is distinct from 'held' or not exists (select 1 from news_posts where id = v_skip) then
    raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 4: a held skipped win was deleted';
  end if;
  insert into rep_team_events (program_year_id, team_id, org_id, event_type, name, starts_at, opponent, team_score, opponent_score, result)
    values (y1, v_team, v_org, 'league_game', 'vs Cedar', now() - interval '2 days', 'Cedar Bluff', 5, 3, 'win') returning id into v_game;
  insert into news_posts (org_id, kind, state, source_event_id, posted_by, posted_at) values (v_org, 'win', 'on_site', v_game, v_user, now())
    returning id into v_win;
  perform club_site_staff_tell(v_org, 'news_post', v_win, current_date, 'staff@example.test', 'A win.', false);
  select id into v_req from club_site_staff_requests where news_post_id = v_win;
  -- a score change: the win rule takes the told win down, then a win again stays down (held); neither throws
  update rep_team_events set team_score = 1, opponent_score = 3, result = 'loss' where id = v_game;
  if (select (state, taken_down_reason) from news_posts where id = v_win) is distinct from ('taken_down'::text, 'not_a_win'::text) then
    raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 4: the win rule did not take the loss down';
  end if;
  update rep_team_events set team_score = 5, opponent_score = 3, result = 'win' where id = v_game;
  if (select state from news_posts where id = v_win) is distinct from 'taken_down' then
    raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 4: the win rule lifted a held win';
  end if;
  if club_site_staff_put_back(v_req, 'staff@example.test', 'Released.') is distinct from 'released' then
    raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 4: release';
  end if;
  update rep_team_events set team_score = 6 where id = v_game;
  if (select state from news_posts where id = v_win) is distinct from 'on_site' then
    raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 4: after release the win rule did not bring it back';
  end if;
  v_ok := v_ok + 1;

  -- 5. a win we took off that is a loss when we put it back
  perform club_site_staff_tell(v_org, 'news_post', v_win, current_date, 'staff@example.test', 'Safety.', true);
  select id into v_req from club_site_staff_requests where news_post_id = v_win and put_back_at is null;
  update rep_team_events set team_score = 1, opponent_score = 3, result = 'loss' where id = v_game;
  if (select taken_down_reason from news_posts where id = v_win) is distinct from 'staff' then
    raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 5: the win rule rewrote our reason';
  end if;
  v_res := club_site_staff_put_back(v_req, 'staff@example.test', 'Back.');
  if v_res is distinct from 'not_a_win'
     or (select (state, taken_down_reason) from news_posts where id = v_win) is distinct from ('taken_down'::text, 'not_a_win'::text) then
    raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 5: a loss was not left down under the win rule (%, %)', v_res,
      (select (state, taken_down_reason) from news_posts where id = v_win);
  end if;
  v_ok := v_ok + 1;

  -- 6. after ten days
  insert into news_posts (org_id, kind, state, headline, created_by, posted_by, posted_at)
    values (v_org, 'club', 'on_site', 'Old news', v_user, v_user, now() - interval '20 days') returning id into v_post;
  insert into club_site_staff_requests (org_id, item_kind, news_post_id, parent_wrote_on, told_at, told_by_email, told_reason)
    values (v_org, 'news_post', v_post, current_date - 12, now() - interval '11 days', 'staff@example.test', 'Asked.') returning id into v_req;
  if club_site_staff_take_off(v_req, 'staff@example.test', 'The club hasn''t acted in 10 days.') is distinct from 'taken_off' then
    raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 6: take off after ten days';
  end if;
  if club_site_staff_take_off(v_req, 'staff@example.test', 'Again.') is distinct from 'gone' then
    raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 6: took it off twice';
  end if;
  insert into news_posts (org_id, kind, state, headline, created_by, posted_by, posted_at)
    values (v_org, 'club', 'on_site', 'Acted', v_user, v_user, now() - interval '20 days') returning id into v_post2;
  insert into club_site_staff_requests (org_id, item_kind, news_post_id, parent_wrote_on, told_at, told_by_email, told_reason)
    values (v_org, 'news_post', v_post2, current_date - 12, now() - interval '11 days', 'staff@example.test', 'Asked.') returning id into v_req;
  perform news_post_take_down(v_post2, 'club', v_user);
  if club_site_staff_take_off(v_req, 'staff@example.test', 'Late.') is distinct from 'already_off'
     or news_post_put_back(v_post2, v_user) is distinct from 'held' then
    raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 6: already off, or no longer held';
  end if;
  v_ok := v_ok + 1;

  -- 7. trophies
  insert into rep_team_events (program_year_id, team_id, org_id, event_type, name, starts_at, opponent, team_score, opponent_score, result)
    values (y1, v_team, v_org, 'league_game', 'Spring Classic final', now() - interval '20 days', 'Oakville', 4, 1, 'win') returning id into v_game3;
  insert into club_trophies (org_id, year, team_name, event_name, event_level, finish, source, source_event_id, rep_team_id)
    values (v_org, 2026, 'CHECK U13', 'Spring Classic', 'tournament', 'champions', 'typed', v_game3, v_team) returning id into v_tro;
  if club_site_staff_tell(v_org, 'trophy', v_tro, current_date, 'staff@example.test', 'Safety.', true) is distinct from 'taken_off' then
    raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 7: urgent trophy';
  end if;
  if (select (state, hidden_by_staff, hidden_reason) from club_trophies where id = v_tro) is distinct from ('hidden'::text, true, null::text) then
    raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 7: not hidden by staff';
  end if;
  begin
    update club_trophies set state = 'on_site', hidden_at = null, hidden_reason = null where id = v_tro;
    raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 7: the club put a held trophy back';
  exception when check_violation then get stacked diagnostics v_hint = pg_exception_hint; if v_hint is distinct from 'club_site_hold' then raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 9: a hold refusal carries no marker (hint %)', v_hint; end if; end;
  insert into news_posts (org_id, kind, state, headline, created_by) values (v_org, 'club', 'draft', 'Champions!', v_user) returning id into v_post;
  begin
    update club_trophies set news_post_id = v_post where id = v_tro;
    raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 7: a held trophy got a story post';
  exception when check_violation then get stacked diagnostics v_hint = pg_exception_hint; if v_hint is distinct from 'club_site_hold' then raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 9: a hold refusal carries no marker (hint %)', v_hint; end if; end;
  select id into v_req from club_site_staff_requests where trophy_id = v_tro;
  delete from club_trophies where id = v_tro;
  if not exists (select 1 from club_site_staff_requests where id = v_req and trophy_id is null and trophy_source_event_id = v_game3) then
    raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 7: the request did not survive, or forgot which result';
  end if;
  begin
    insert into club_trophies (org_id, year, team_name, event_name, event_level, finish, source, source_event_id, rep_team_id)
      values (v_org, 2026, 'CHECK U13', 'Spring Classic', 'tournament', 'champions', 'coach_report', v_game3, v_team);
    raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 7: the removed held trophy was added again';
  exception when check_violation then get stacked diagnostics v_hint = pg_exception_hint; if v_hint is distinct from 'club_site_hold' then raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 9: a hold refusal carries no marker (hint %)', v_hint; end if; end;
  -- a typed row with no game has no identity: it cannot be stopped (a repeat is a new request)
  insert into club_trophies (org_id, year, team_name, event_name, event_level, finish, source)
    values (v_org, 2026, 'CHECK U13', 'Spring Classic', 'tournament', 'champions', 'typed') returning id into v_tro2;
  if club_site_staff_put_back(v_req, 'staff@example.test', 'Closing.') is distinct from 'released' then
    raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 7: a removed trophy''s request did not close';
  end if;
  insert into club_trophies (org_id, year, team_name, event_name, event_level, finish, source, source_event_id, rep_team_id)
    values (v_org, 2026, 'CHECK U13', 'Spring Classic', 'tournament', 'champions', 'coach_report', v_game3, v_team);
  -- told, the club hides it with its own reason, cannot put it back; a release lets it
  perform club_site_staff_tell(v_org, 'trophy', v_tro2, current_date, 'staff@example.test', 'Asked.', false);
  update club_trophies set state = 'hidden', hidden_reason = 'Checking a name', hidden_at = now(), hidden_by = v_user where id = v_tro2;
  begin
    update club_trophies set state = 'on_site', hidden_at = null, hidden_reason = null, hidden_by = null where id = v_tro2;
    raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 7: the club put back a trophy it hid while told';
  exception when check_violation then get stacked diagnostics v_hint = pg_exception_hint; if v_hint is distinct from 'club_site_hold' then raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 9: a hold refusal carries no marker (hint %)', v_hint; end if; end;
  select id into v_req from club_site_staff_requests where trophy_id = v_tro2 and put_back_at is null;
  -- One call per statement: Postgres may evaluate the two sides of an OR in either order.
  v_res := club_site_staff_put_back(v_req, 'staff@example.test', 'Name is out.');
  if v_res is distinct from 'released' or (select state from club_trophies where id = v_tro2) is distinct from 'hidden' then
    raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 7: a release moved the club''s own hidden trophy';
  end if;
  update club_trophies set state = 'on_site', hidden_at = null, hidden_reason = null, hidden_by = null where id = v_tro2;
  begin
    update club_trophies set state = 'hidden', hidden_at = now(), hidden_by_staff = true where id = v_tro2;
    raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 7: the staff marker was written outside a staff step';
  exception when check_violation then get stacked diagnostics v_hint = pg_exception_hint; if v_hint is distinct from 'club_site_hold' then raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 9: a hold refusal carries no marker (hint %)', v_hint; end if; end;
  v_ok := v_ok + 1;

  -- 8. a record, with no words
  select id into v_req from club_site_staff_requests where org_id = v_org order by told_at limit 1;
  begin
    update club_site_staff_requests set told_reason = 'Rewritten.' where id = v_req;
    raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 8: what was told moved';
  exception when check_violation then null; end;
  begin
    insert into club_site_staff_requests (org_id, item_kind, news_post_id, parent_wrote_on, told_by_email, told_reason,
                                          taken_off_at, taken_off_by_email, taken_off_reason)
      values (v_org, 'news_post', v_post, current_date, 'staff@example.test', 'x', now(), 'staff@example.test', 'x');
    raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 8: a take-off at insert without urgent';
  exception when check_violation then null; end;
  begin
    insert into club_site_staff_requests (org_id, item_kind, news_post_id, parent_wrote_on, told_by_email, told_reason)
      values (v_org2, 'news_post', v_post, current_date, 'staff@example.test', 'x');
    raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 8: another club''s post';
  exception when check_violation then null; end;
  select array_agg(column_name::text order by column_name::text collate "C") into v_cols from information_schema.columns
   where table_schema = 'public' and table_name = 'club_site_staff_requests';
  if v_cols is distinct from array['id', 'item_kind', 'news_post_id', 'org_id', 'parent_wrote_on', 'put_back_at', 'put_back_by_email',
       'put_back_reason', 'taken_off_at', 'taken_off_by_email', 'taken_off_reason', 'told_at', 'told_by_email', 'told_reason',
       'trophy_id', 'trophy_league_team_id', 'trophy_rep_team_id', 'trophy_source_division_id', 'trophy_source_event_id',
       'trophy_source_league_division_id', 'urgent']::text[] then
    raise exception 'CLUB SITE STAFF HOLD FIXTURE FAIL 8: the record''s columns changed: %', v_cols;
  end if;
  v_ok := v_ok + 1;

  raise exception 'CLUB SITE STAFF HOLD FIXTURE OK: %/8', v_ok;
end
$fixture$;
