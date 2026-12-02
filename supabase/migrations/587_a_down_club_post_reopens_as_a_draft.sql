-- 587 · A club post the club took down can be edited again: it reopens as a draft (Club Website Stage 4, Session 4C, 2026-12-02).
--
-- Plan of record: docs/projects/active/CLUB_WEBSITE_ENHANCEMENTS_PLAN.md §7, "Stage 4 — the two questions from Session 4B's
-- close, RULED 2026-12-02" (Q-C: "a down club post reopens as a draft"; owner yes to this database change the same day).
--
-- 585 made "a post that went up never becomes a draft again" a rule of the table (news_posts_allow_list), and a post that comes
-- down parks its photos (their news placements taken down with taken_down_source 'post'). So the ruling needs two things:
--
--   1 · news_posts_allow_list lets ONE way back to a draft: a CLUB post the CLUB took down (taken_down_reason 'club'). Every other
--       way stays refused — a win, a skipped win, an automatic post, a post the win rule took down (N9: an automatic post is never
--       edited; a win keeps Put it back only). The day it first went up and who put it up never move (585's rule stands), so
--       posting the draft again keeps its first day.
--   2 · news_post_reopen(post, user) does it in one step, under the post's lock: the post becomes a draft and the photos that
--       came off WITH it go back into it (the same test as news_post_put_back: never one a No, our staff, a coach or the club took
--       off anywhere since). A draft's photos are never served (photo_may_show counts a news place only while its post is
--       on_site), so nothing reappears in public until the club presses Post.
--   'draft' | 'gone' (not a club post the club took down).

begin;

-- ─── 1 · The one way back to a draft ───────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.news_posts_allow_list() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  c_free constant text[] := ARRAY['state', 'taken_down_reason', 'headline', 'details', 'own_line', 'link_url',
    'link_own_post_at', 'link_own_post_version', 'posted_by', 'posted_at', 'edited_by', 'edited_at', 'taken_down_by',
    'taken_down_at', 'created_by'];
BEGIN
  IF (to_jsonb(NEW) - c_free) IS DISTINCT FROM (to_jsonb(OLD) - c_free)
     OR NOT photo_kept_or_cleared(OLD.created_by, NEW.created_by) THEN
    RAISE EXCEPTION 'news_posts: the club, kind and fact of a post are frozen' USING ERRCODE = 'check_violation';
  END IF;
  -- 587: a club post the club took down may reopen as a draft (owner 2026-12-02, Q-C); nothing else becomes a draft again.
  IF OLD.state <> 'draft' AND NEW.state = 'draft'
     AND NOT (OLD.kind = 'club' AND OLD.state = 'taken_down' AND OLD.taken_down_reason = 'club') THEN
    RAISE EXCEPTION 'news_posts: a post that went up never becomes a draft again' USING ERRCODE = 'check_violation';
  END IF;
  -- A win goes UP only while it is one, however the row is written (the insert checks it; news_post_put_back and the settle
  -- check it first, so this binds a plain UPDATE too: a loss never goes back up as "beat …"; /review 4A).
  IF NEW.kind = 'win' AND NEW.state = 'on_site' AND OLD.state <> 'on_site' AND news_win_fails(NEW.source_event_id) IS NOT NULL THEN
    RAISE EXCEPTION 'news_posts: that game is not a win on a public schedule now' USING ERRCODE = 'check_violation';
  END IF;
  IF OLD.posted_at IS NOT NULL AND (NEW.posted_at IS DISTINCT FROM OLD.posted_at
                                    OR NOT photo_kept_or_cleared(OLD.posted_by, NEW.posted_by)) THEN
    RAISE EXCEPTION 'news_posts: who put a post up, and the day, never move' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.news_posts_allow_list() FROM PUBLIC, anon, authenticated;

-- ─── 2 · Reopen: a draft again, with the photos that came off with it ─────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.news_post_reopen(p_post_id uuid, p_user_id uuid) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v record; ph record;
BEGIN
  SELECT id, kind, state, taken_down_reason, taken_down_at INTO v FROM news_posts WHERE id = p_post_id FOR UPDATE;
  IF NOT FOUND OR v.kind <> 'club' OR v.state <> 'taken_down' OR v.taken_down_reason IS DISTINCT FROM 'club' THEN
    RETURN 'gone';
  END IF;
  UPDATE news_posts SET state = 'draft', taken_down_reason = NULL, taken_down_by = NULL, taken_down_at = NULL,
         edited_by = p_user_id, edited_at = now()
   WHERE id = p_post_id;
  FOR ph IN
    SELECT DISTINCT ON (pl.photo_id) pl.photo_id, pl.position, pl.taken_down_source
      FROM photo_placements pl
     WHERE pl.post_id = p_post_id AND pl.place = 'news'
     ORDER BY pl.photo_id, pl.chosen_at DESC, pl.taken_down_at DESC NULLS FIRST
  LOOP
    -- news_post_put_back's test: only a photo that left WITH the post, and that nobody has taken off anywhere since.
    IF ph.taken_down_source = 'post'
       AND NOT EXISTS (SELECT 1 FROM photo_placements o
                        WHERE o.photo_id = ph.photo_id
                          AND ((o.taken_down_source IN ('club', 'platform', 'answer') AND o.taken_down_at > v.taken_down_at)
                               OR o.taken_off_at > v.taken_down_at)) THEN
      PERFORM news_photo_place(p_post_id, ph.photo_id, p_user_id, ph.position);
    END IF;
  END LOOP;
  RETURN 'draft';
END $$;
REVOKE ALL ON FUNCTION public.news_post_reopen(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.news_post_reopen(uuid, uuid) TO service_role;

COMMENT ON FUNCTION public.news_post_reopen(uuid, uuid) IS
  'Mig 587 (owner 2026-12-02, Q-C): a club post the club took down reopens as a draft, with the photos that came off with it (never one taken off anywhere since). Its first day up and who put it up never move. ''draft'' | ''gone''.';

commit;
