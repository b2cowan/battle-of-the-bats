-- 601 · A club's own Instagram post shown in place, behind a tap (Club Website Stage 4 add-on, 2026-12-04).
--
-- Plan of record: docs/projects/active/CLUB_WEBSITE_ENHANCEMENTS_PLAN.md, ladder item "Stage 4 add-on — a club's own Instagram
-- post shown in place" (calls 1–9 and the two spike rulings); build prompt CLUB_WEBSITE_INSTAGRAM_EMBED_BUILD_PROMPT.md item 2;
-- /legal: docs/agents/legal/CLUB_WEBSITE_INSTAGRAM_EMBED_REVIEW.md (MUST 8, 12, 14).
--
--   1 · news_posts gains the add window's SECOND box ("Nobody in this post has said no to photos on our website."): its date and
--       its words version, both or neither, and only with an Instagram post's link (in the tidied form the app saves). The page
--       offers "Show this Instagram post" only when BOTH boxes' records are present (MUST 12, decided by the app at render).
--       news_posts_allow_list (588's body) lets both columns change after the row exists; every other rule in it is unchanged.
--   2 · news_instagram_staff_requests, NEW: our staff's 10-day step for an Instagram post a club shows (owner call 9), the shape
--       of photo_staff_requests (mig 566): step one TELLS the club, step two (after 10 days, or at once when urgent) SWITCHES
--       OFF that post's Instagram box on the club's site, and only staff switch it back on (MUST 14, sticky). Keyed by the club
--       and the Instagram post's CODE, not only the news post, so deleting the post and pasting the same link again stays off
--       (MUST 14's SHOULD). The parent's name and email are never stored. Nothing of Meta's is stored; the code is the club's own
--       link's last part. Service role only (RLS on, no policy), like photo_staff_requests.

begin;

-- ── 1 · news_posts: the second box ──────────────────────────────────────────────────────────────────────────────────
ALTER TABLE public.news_posts
  ADD COLUMN IF NOT EXISTS link_nobody_said_no_at timestamptz,
  ADD COLUMN IF NOT EXISTS link_nobody_said_no_version text
    CHECK (link_nobody_said_no_version IS NULL OR char_length(btrim(link_nobody_said_no_version)) BETWEEN 1 AND 40);

ALTER TABLE public.news_posts DROP CONSTRAINT IF EXISTS news_posts_nobody_said_no_with_instagram;
ALTER TABLE public.news_posts
  ADD CONSTRAINT news_posts_nobody_said_no_with_instagram CHECK (
    (link_nobody_said_no_at IS NULL) = (link_nobody_said_no_version IS NULL)
    AND (link_nobody_said_no_at IS NULL OR link_url ~ '^https://www\.instagram\.com/(p|reel)/[A-Za-z0-9_-]+/$'));

CREATE OR REPLACE FUNCTION public.news_posts_allow_list() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  c_free constant text[] := ARRAY['state', 'taken_down_reason', 'headline', 'details', 'own_line', 'link_url',
    'link_own_post_at', 'link_own_post_version', 'posted_by', 'posted_at', 'edited_by', 'edited_at', 'taken_down_by',
    'taken_down_at', 'created_by', 'names_player_confirmed_by', 'names_player_confirmed_at',
    'link_nobody_said_no_at', 'link_nobody_said_no_version'];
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

COMMENT ON COLUMN public.news_posts.link_nobody_said_no_at IS
  'Mig 601: when the club ticked the add window''s second box ("Nobody in this post has said no to photos on our website.") for this Instagram link. Kept while the same link stays ticked under the same words; null when unticked or not an Instagram link.';
COMMENT ON COLUMN public.news_posts.link_nobody_said_no_version IS
  'Mig 601: the words version the club ticked (lib/club-news-words.ts NEWS_INSTAGRAM_VERSION). The page offers the Instagram box only when it is the current one.';

-- ── 2 · news_instagram_staff_requests ───────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.news_instagram_staff_requests (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id              uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  instagram_code      text NOT NULL CHECK (instagram_code ~ '^[A-Za-z0-9_-]{1,64}$'),
  -- The news post the parent's request was about; null once the club deletes it (the switch-off still holds: it is keyed by code).
  news_post_id        uuid REFERENCES public.news_posts(id) ON DELETE SET NULL,
  parent_wrote_on     date NOT NULL,
  told_at             timestamptz NOT NULL DEFAULT now(),
  told_by_email       text NOT NULL CHECK (char_length(btrim(told_by_email)) BETWEEN 1 AND 320),
  told_reason         text NOT NULL CHECK (char_length(btrim(told_reason)) BETWEEN 1 AND 1000),
  urgent              boolean NOT NULL DEFAULT false,
  taken_off_at        timestamptz,
  taken_off_by_email  text CHECK (taken_off_by_email IS NULL OR char_length(btrim(taken_off_by_email)) BETWEEN 1 AND 320),
  taken_off_reason    text CHECK (taken_off_reason IS NULL OR char_length(btrim(taken_off_reason)) BETWEEN 1 AND 1000),
  put_back_at         timestamptz,
  put_back_by_email   text CHECK (put_back_by_email IS NULL OR char_length(btrim(put_back_by_email)) BETWEEN 1 AND 320),
  put_back_reason     text CHECK (put_back_reason IS NULL OR char_length(btrim(put_back_reason)) BETWEEN 1 AND 1000),
  CONSTRAINT news_instagram_staff_requests_taken_off_shape CHECK (
    (taken_off_at IS NULL) = (taken_off_by_email IS NULL) AND (taken_off_at IS NULL) = (taken_off_reason IS NULL)),
  CONSTRAINT news_instagram_staff_requests_put_back_shape CHECK (
    (put_back_at IS NULL) = (put_back_by_email IS NULL) AND (put_back_at IS NULL) = (put_back_reason IS NULL)
    AND (put_back_at IS NULL OR taken_off_at IS NOT NULL)),
  CONSTRAINT news_instagram_staff_requests_urgent_is_taken_off CHECK (NOT urgent OR taken_off_at IS NOT NULL)
);
-- One open request per club and Instagram post: an open one is told, or switched off and not yet switched back on.
CREATE UNIQUE INDEX IF NOT EXISTS news_instagram_staff_requests_one_open
  ON public.news_instagram_staff_requests (org_id, instagram_code) WHERE put_back_at IS NULL;
CREATE INDEX IF NOT EXISTS news_instagram_staff_requests_org_idx ON public.news_instagram_staff_requests (org_id, told_at);
CREATE INDEX IF NOT EXISTS news_instagram_staff_requests_post_idx ON public.news_instagram_staff_requests (news_post_id)
  WHERE news_post_id IS NOT NULL;

-- A record: what was told is frozen; the switch-off and the switch-on are each written once. An urgent request is told and
-- switched off in ONE insert (no half-done state to clean up); any other starts open. The news post may only go to null (the
-- club deleted it; the foreign key's own SET NULL).
CREATE OR REPLACE FUNCTION public.news_instagram_staff_requests_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  c_off constant text[] := ARRAY['taken_off_at', 'taken_off_by_email', 'taken_off_reason', 'urgent'];
  c_back constant text[] := ARRAY['put_back_at', 'put_back_by_email', 'put_back_reason'];
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.news_post_id IS NOT NULL
       AND (SELECT org_id FROM news_posts WHERE id = NEW.news_post_id) IS DISTINCT FROM NEW.org_id THEN
      RAISE EXCEPTION 'news_instagram_staff_requests: the news post is not this club''s' USING ERRCODE = 'check_violation';
    END IF;
    IF NEW.put_back_at IS NOT NULL OR (NEW.taken_off_at IS NOT NULL AND NOT NEW.urgent) THEN
      RAISE EXCEPTION 'news_instagram_staff_requests: a request starts told (or told and switched off, when urgent)' USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
  END IF;
  IF (to_jsonb(NEW) - c_off - c_back - 'news_post_id') IS DISTINCT FROM (to_jsonb(OLD) - c_off - c_back - 'news_post_id')
     OR (NEW.news_post_id IS DISTINCT FROM OLD.news_post_id AND NEW.news_post_id IS NOT NULL)
     OR (NEW.urgent AND NOT OLD.urgent)
     OR (OLD.taken_off_at IS NOT NULL AND (to_jsonb(NEW) -> 'taken_off_at', to_jsonb(NEW) -> 'taken_off_by_email',
         to_jsonb(NEW) -> 'taken_off_reason', to_jsonb(NEW) -> 'urgent')
         IS DISTINCT FROM (to_jsonb(OLD) -> 'taken_off_at', to_jsonb(OLD) -> 'taken_off_by_email',
         to_jsonb(OLD) -> 'taken_off_reason', to_jsonb(OLD) -> 'urgent'))
     OR (OLD.put_back_at IS NOT NULL AND (to_jsonb(NEW) -> 'put_back_at', to_jsonb(NEW) -> 'put_back_by_email',
         to_jsonb(NEW) -> 'put_back_reason')
         IS DISTINCT FROM (to_jsonb(OLD) -> 'put_back_at', to_jsonb(OLD) -> 'put_back_by_email', to_jsonb(OLD) -> 'put_back_reason')) THEN
    RAISE EXCEPTION 'news_instagram_staff_requests: a request is a record; each step is written once' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.news_instagram_staff_requests_guard() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS news_instagram_staff_requests_guard ON public.news_instagram_staff_requests;
CREATE TRIGGER news_instagram_staff_requests_guard BEFORE INSERT OR UPDATE ON public.news_instagram_staff_requests
  FOR EACH ROW EXECUTE FUNCTION public.news_instagram_staff_requests_guard();

ALTER TABLE public.news_instagram_staff_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.news_instagram_staff_requests FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.news_instagram_staff_requests TO service_role;

COMMENT ON TABLE public.news_instagram_staff_requests IS
  'Mig 601: our staff''s 10-day step for an Instagram post a club shows on a news post (owner call 9; /legal MUST 14). Told, then switched off (after 10 days, or at once when urgent), then switched back on by staff only. Keyed by club + Instagram code: a switch-off holds for any news post of that club carrying that post. Never the parent''s name or email; nothing of Meta''s.';

commit;
