-- club-news-confirm-fixture.sql — Club Website Stage 4, Session 4C close (mig 588): a post remembers who confirmed that it names a player.
-- (Owner 2026-12-02; /legal's SHOULD in docs/agents/legal/CLUB_WEBSITE_STAGE4_NEWS_REVIEW.md, last section.)
--
-- DEV ONLY. Run:  node scripts/db-query.mjs --dev -f tests/sql/club-news-confirm-fixture.sql
-- ONE DO block that ENDS BY RAISING: 'CLUB NEWS CONFIRM FIXTURE OK: n/n' on success, '… FAIL …' at the first broken rule. Either
-- way the raise rolls back every row it wrote.
--
--   1. a post that is up can have both columns set, changed (the later confirm replaces the earlier) and cleared;
--   2. a person without a day is refused (CHECK news_posts_confirmed_has_when);
--   3. the rest of the row is still frozen (the club and the kind), and a post that went up still never becomes a draft again —
--      the new columns did not loosen 587's allow-list;
--   4. deleting the post takes the record with it. (The person's SET NULL when an account goes is the same FK shape as posted_by
--      and is not exercised here: the fixture does not delete accounts.)
do $fixture$
declare
  v_org uuid; v_user uuid; v_user2 uuid; v_post uuid; v_ok integer := 0; v_at timestamptz;
begin
  insert into organizations(name, slug, plan_id) values ('CHECK confirm', 'check-confirm-' || substr(md5(random()::text), 1, 10), 'club')
    returning id into v_org;
  select id into v_user from auth.users order by id limit 1;
  select id into v_user2 from auth.users where id <> v_user order by id limit 1;
  insert into news_posts (org_id, kind, state, headline, created_by) values (v_org, 'club', 'draft', 'Spring opener', v_user) returning id into v_post;
  update news_posts set state = 'on_site', posted_by = v_user, posted_at = now() where id = v_post;

  -- 1. set, replace, clear
  v_at := now();
  update news_posts set names_player_confirmed_by = v_user, names_player_confirmed_at = v_at where id = v_post;
  if (select names_player_confirmed_by from news_posts where id = v_post) is distinct from v_user then raise exception 'CLUB NEWS CONFIRM FIXTURE FAIL 1: not set'; end if;
  if v_user2 is not null then
    update news_posts set names_player_confirmed_by = v_user2, names_player_confirmed_at = v_at + interval '1 hour' where id = v_post;
    if (select names_player_confirmed_by from news_posts where id = v_post) is distinct from v_user2 then raise exception 'CLUB NEWS CONFIRM FIXTURE FAIL 1: the later confirm did not replace the earlier'; end if;
  end if;
  update news_posts set names_player_confirmed_by = null, names_player_confirmed_at = null where id = v_post;
  if (select names_player_confirmed_at from news_posts where id = v_post) is not null then raise exception 'CLUB NEWS CONFIRM FIXTURE FAIL 1: not cleared'; end if;
  v_ok := v_ok + 1;

  -- 2. a person needs a day
  begin
    update news_posts set names_player_confirmed_by = v_user where id = v_post;
    raise exception 'CLUB NEWS CONFIRM FIXTURE FAIL 2: a person without a day was accepted';
  exception when check_violation then null; end;
  v_ok := v_ok + 1;

  -- 3. the allow-list still holds everything else
  begin
    update news_posts set kind = 'win' where id = v_post;
    raise exception 'CLUB NEWS CONFIRM FIXTURE FAIL 3: the kind moved';
  exception when check_violation then null; end;
  begin
    update news_posts set state = 'draft' where id = v_post;
    raise exception 'CLUB NEWS CONFIRM FIXTURE FAIL 3: a post that is up became a draft';
  exception when check_violation then null; end;
  v_ok := v_ok + 1;

  -- 4. the record goes with the post
  update news_posts set names_player_confirmed_by = v_user, names_player_confirmed_at = now() where id = v_post;
  update news_posts set state = 'taken_down', taken_down_reason = 'club', taken_down_by = v_user, taken_down_at = now() where id = v_post;
  if news_post_delete(v_post) is distinct from 'deleted' then raise exception 'CLUB NEWS CONFIRM FIXTURE FAIL 4: delete'; end if;
  if exists (select 1 from news_posts where id = v_post) then raise exception 'CLUB NEWS CONFIRM FIXTURE FAIL 4: the post is still there'; end if;
  v_ok := v_ok + 1;

  raise exception 'CLUB NEWS CONFIRM FIXTURE OK: %/4', v_ok;
end
$fixture$;
