-- 588 · A post remembers who confirmed that it names a player (Club Website Stage 4, Session 4C close, 2026-12-02).
--
-- Plan of record: docs/projects/active/CLUB_WEBSITE_ENHANCEMENTS_PLAN.md §7 (the name ruling of 2026-12-02: a post whose words name
-- a rostered player is asked once, never refused) and /legal's SHOULD in docs/agents/legal/CLUB_WEBSITE_STAGE4_NEWS_REVIEW.md
-- (last section): record WHO pressed "Post it anyway" and WHEN, so the club can see who made the call. Build prompt, Session 4C item 9.
--
--   1 · Two columns on news_posts: names_player_confirmed_by (a person; set to null if that account is ever deleted, like
--       posted_by) and names_player_confirmed_at. The LATEST confirm replaces the earlier one. Nothing here ever holds the player's
--       name (it is already in the post's own words, and deleted with the post). Never public: no public reader selects these.
--   2 · news_posts_allow_list (587's body) lets both columns change after the row exists; every other rule in it is unchanged.
--
-- The app sets them only on a save that PASSED a real roster hit with the club's "Post it anyway" (lib/club-news-desk.ts); a guard
-- test holds that. The database holds only the shape: a person without a day is refused.

begin;

ALTER TABLE public.news_posts
  ADD COLUMN IF NOT EXISTS names_player_confirmed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS names_player_confirmed_at timestamptz;

ALTER TABLE public.news_posts DROP CONSTRAINT IF EXISTS news_posts_confirmed_has_when;
ALTER TABLE public.news_posts
  ADD CONSTRAINT news_posts_confirmed_has_when CHECK (names_player_confirmed_by IS NULL OR names_player_confirmed_at IS NOT NULL);

CREATE INDEX IF NOT EXISTS news_posts_names_player_confirmed_by_idx
  ON public.news_posts (names_player_confirmed_by) WHERE names_player_confirmed_by IS NOT NULL;

CREATE OR REPLACE FUNCTION public.news_posts_allow_list() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  c_free constant text[] := ARRAY['state', 'taken_down_reason', 'headline', 'details', 'own_line', 'link_url',
    'link_own_post_at', 'link_own_post_version', 'posted_by', 'posted_at', 'edited_by', 'edited_at', 'taken_down_by',
    'taken_down_at', 'created_by', 'names_player_confirmed_by', 'names_player_confirmed_at'];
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

COMMENT ON COLUMN public.news_posts.names_player_confirmed_by IS
  'Mig 588: who pressed "Post it anyway" on the latest save that named a rostered player (null if never, or if that account is gone). Never the player''s name. Never public.';
COMMENT ON COLUMN public.news_posts.names_player_confirmed_at IS
  'Mig 588: when names_player_confirmed_by confirmed. The latest confirm replaces the earlier one.';

commit;
