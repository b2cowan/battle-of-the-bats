-- ---------------------------------------------------------------
-- 585_a_club_posts_its_news.sql — Club Website Stage 4, Session 4A: a club keeps its News, and its photos go into posts under
-- Stage 3's one photo rule. (Build prompt docs/projects/active/CLUB_WEBSITE_STAGE4_BUILD_PROMPT.md Session 4A; plan
-- CLUB_WEBSITE_ENHANCEMENTS_PLAN.md §6 Stage 4 and §7 "Stage 4 (News) — 24 asks N1–N24, RULED 2026-12-01"; drawing
-- CLUB_WEBSITE_STAGE4_DRAWINGS.html tab 11; /legal docs/agents/legal/CLUB_WEBSITE_STAGE4_NEWS_REVIEW.md.)
-- NOTHING ANYONE SEES: no screen reads these until Session 4B, and every photo surface is behind the photo switch.
--
-- WHAT CHANGES
--   news_settings        NEW. One row per club (a missing row is the defaults): Tryouts open posts itself (on), Spots left
--                        posts itself (on), every rep win posts itself (off), and the moment that last switch was turned on
--                        (wins_auto_on_at) — only a game on or after that day posts itself, so turning it on never floods
--                        the page with old wins (N6). Turning it off clears the moment; turning it on again starts a new one.
--   news_posts           NEW. One post: the club; kind (club | win | tryouts | spots); state (draft | on_site | taken_down)
--                        with taken_down_reason (club | skipped | not_a_win | not_public); a club post's headline (80) and
--                        details; a win's one optional line of the club's own (own_line); a club post's link to its own
--                        Instagram or Facebook post with the "our own post" tick (time + words' version, the 559 sender-tick
--                        pattern); exactly ONE source per automatic kind (the game, the team's season, the house league
--                        division) with a unique index per source (plain: NULLs never collide), so one fact makes one post; first_seen_at (the data
--                        keeps no opening date for tryouts or a division filling); who and when created, posted, last
--                        edited and taken down. ⚠ NEVER a stored "is a win", "is showable" or sentence: an automatic post's
--                        words are composed at read time from the fact (lib/club-news-words.ts), so a corrected score flows
--                        through by itself (/legal §4).
--                        A skipped win and an automatic post the club took down are `taken_down` with their reason; the
--                        reason is what keeps them from coming back by themselves (the build prompt's separate "hidden"
--                        state was folded into the reason, said out loud in the session).
--   photo_placements     Gains `news` as a third place: post_id (FK, cascade) and position (1–6). A news placement carries
--                        no team or season, so every team-and-season reader keeps ignoring it; one live row per post and
--                        photo; six live photos per post at most (N11); position is the one column that may change on a
--                        live news placement (a reorder is an update, not a take-down plus a new row, so it never moves
--                        the photo's clock or its record). taken_down_source gains 'post': the post itself came down.
--   photo_may_show       A news placement counts only while its post is on the site (a draft's photos are never served);
--                        team and no-team photos may both sit in a post.
--   THE FOUR TRAPS /db found in the drawing, fixed here:
--     1. photo_place()           (579) took down EVERY live placement of the photo being placed: now only its team page and
--                                banner places. Choosing a team photo no longer pulls it out of the club's posts.
--     2. photos_leave_their_places (559) takes down every place on a re-file under no team or a move out of kept: KEPT AS
--                                IT IS — it fails closed (a re-filed photo leaves its posts too; the club adds it again).
--     3. photo_staff_take_off()  (566) took one placement down per request: our staff's take-off now takes the photo out of
--                                EVERY place at once (team page, banner, every post).
--     4. The readers that keep one placement per photo are app code (lib/club-photos-club.ts, -staff.ts, -coach.ts),
--        changed in the same session.
--   news_win_fails(game)  THE DATA HALF OF THE WIN RULE: NULL when the game is a win a post may say, else why not
--                        ('not_a_win' | 'not_public'). A win: a decided `win` on a league or tournament game the coach
--                        played (never a scrimmage, never a game copied from a tournament, never cancelled), whose scores,
--                        when both are typed, agree; on a team whose schedule is set to "public link" and is not archived.
--                        The TS half (lib/club-news-rules.ts newsWinFails) is the same test; the club-level rules (billing,
--                        family layer, the photo switch) are read-time.
--   news_wins_follow_the_game / news_wins_follow_the_team  NEW triggers: a posted win that stops being one (the result,
--                        the scores, the scrimmage or tournament-copy marks, a cancel, the team's schedule visibility or
--                        archiving) is taken down in the database with its reason, and its photos come off with it (so a
--                        no-longer-true post never pins a photo); when it is a win again, the post comes back by itself
--                        with the photos the post's own take-down took off (never one a No, our staff or the club took).
--   news_photo_place / news_post_take_down / news_post_put_back / news_post_delete  The doors the app uses (Session 4B).
--
-- ⚠ One lock order: the post, then its photos (in id order), then their placements — as the No trigger, photo_place and
--   photo_staff_take_off take "the photo, then its placements". Nothing here locks a post after a photo.
-- ⚠ A draft's live news placements keep its photos from the nightly clear-out ("a photo on a page never clears" is read
--   by the clear-out as "any live placement"). Changing that changes the clear-out: an owner question, not done here.
--   news_posts_leave_their_photos  NEW BEFORE DELETE: however a post goes (the club's Delete, a deleted game, season or
--                        division), its live photo places come down first, so each photo gets its 12 months (/db read).
-- ⚠ Deleting a game deletes its win post and that post's photo places (cascade); a staff request pinned to one of those places
--   goes with it. The staff door pins a request to the team page or banner place whenever the photo has one, and the club's
--   Delete is refused while any request is pinned in the post.
-- /db read 2026-12-01 (before apply): apply after fixes; its four fixes are in (a win goes up only while it is one; the settle
--   holds the post; the delete trigger above; Delete refused on any pinned request; posted_by frozen once up).
--
-- RLS on, no policies, nothing to anon/authenticated; functions SECURITY DEFINER with a pinned search_path, revoked from
-- PUBLIC, anon and authenticated, granted to service_role. Needs 559, 566, 573, 576 and 579. Re-runnable.
-- ---------------------------------------------------------------

BEGIN;

-- ── news_settings ─────────────────────────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.news_settings (
  org_id            uuid PRIMARY KEY REFERENCES public.organizations(id) ON DELETE CASCADE,
  tryouts_on        boolean NOT NULL DEFAULT true,
  spots_on          boolean NOT NULL DEFAULT true,
  wins_auto_on      boolean NOT NULL DEFAULT false,
  wins_auto_on_at   timestamptz,
  updated_by        uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at        timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT news_settings_wins_on_has_its_day CHECK (wins_auto_on = (wins_auto_on_at IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS news_settings_updated_by_idx ON public.news_settings (updated_by) WHERE updated_by IS NOT NULL;

-- ── news_posts ────────────────────────────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.news_posts (
  id                      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id                  uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  kind                    text NOT NULL CHECK (kind IN ('club', 'win', 'tryouts', 'spots')),
  state                   text NOT NULL CHECK (state IN ('draft', 'on_site', 'taken_down')),
  taken_down_reason       text CHECK (taken_down_reason IS NULL OR taken_down_reason IN ('club', 'skipped', 'not_a_win', 'not_public')),
  headline                text CHECK (headline IS NULL OR (char_length(btrim(headline)) BETWEEN 1 AND 80 AND headline = btrim(headline))),
  details                 text CHECK (details IS NULL OR char_length(btrim(details)) BETWEEN 1 AND 4000),
  own_line                text CHECK (own_line IS NULL OR (char_length(btrim(own_line)) BETWEEN 1 AND 140 AND own_line = btrim(own_line))),
  -- The club's own Instagram or Facebook post (N14): https, the exact hosts, the query and fragment stripped on save. The
  -- app's check (lib/club-news-rules.ts cleanNewsLink) is the full rule; this is its backstop. Nothing ever fetches it.
  link_url                text CHECK (link_url IS NULL OR (char_length(link_url) <= 500
                            AND link_url ~ '^https://(www\.)?(instagram|facebook)\.com/[^?#[:space:]]+$')),
  link_own_post_at        timestamptz,
  link_own_post_version   text CHECK (link_own_post_version IS NULL OR char_length(btrim(link_own_post_version)) BETWEEN 1 AND 40),
  source_event_id         uuid REFERENCES public.rep_team_events(id) ON DELETE CASCADE,
  source_program_year_id  uuid REFERENCES public.rep_program_years(id) ON DELETE CASCADE,
  source_division_id      uuid REFERENCES public.league_divisions(id) ON DELETE CASCADE,
  first_seen_at           timestamptz NOT NULL DEFAULT now(),
  created_by              uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at              timestamptz NOT NULL DEFAULT now(),
  posted_by               uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  posted_at               timestamptz,
  edited_by               uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  edited_at               timestamptz,
  taken_down_by           uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  taken_down_at           timestamptz,
  -- One source per kind, exactly: a club post reads no fact; each automatic kind reads its own one.
  CONSTRAINT news_posts_source_fits_kind CHECK (
    (kind = 'club' AND num_nonnulls(source_event_id, source_program_year_id, source_division_id) = 0)
    OR (kind = 'win' AND source_event_id IS NOT NULL AND num_nonnulls(source_event_id, source_program_year_id, source_division_id) = 1)
    OR (kind = 'tryouts' AND source_program_year_id IS NOT NULL AND num_nonnulls(source_event_id, source_program_year_id, source_division_id) = 1)
    OR (kind = 'spots' AND source_division_id IS NOT NULL AND num_nonnulls(source_event_id, source_program_year_id, source_division_id) = 1)),
  -- Words: a club post has a headline; a win has only the club's own line (its headline is the site's, never stored); Tryouts
  -- open and Spots left carry no typed words at all (N9: never edited).
  CONSTRAINT news_posts_words_fit_kind CHECK (
    (kind = 'club' AND headline IS NOT NULL AND own_line IS NULL)
    OR (kind = 'win' AND headline IS NULL AND details IS NULL AND link_url IS NULL)
    OR (kind IN ('tryouts', 'spots') AND headline IS NULL AND details IS NULL AND own_line IS NULL AND link_url IS NULL)),
  CONSTRAINT news_posts_own_post_tick_with_link CHECK (
    (link_own_post_at IS NULL) = (link_own_post_version IS NULL) AND (link_own_post_at IS NULL OR link_url IS NOT NULL)),
  CONSTRAINT news_posts_draft_is_a_club_post CHECK (state <> 'draft' OR kind = 'club'),
  CONSTRAINT news_posts_down_has_why_and_when CHECK (
    (state = 'taken_down') = (taken_down_reason IS NOT NULL) AND (state = 'taken_down') = (taken_down_at IS NOT NULL)),
  -- Skipped, not a win and not public are a win's alone; anything may be taken down by the club.
  CONSTRAINT news_posts_reason_fits_kind CHECK (
    taken_down_reason IS NULL OR taken_down_reason = 'club'
    OR (kind = 'win' AND taken_down_reason IN ('skipped', 'not_a_win', 'not_public'))),
  CONSTRAINT news_posts_on_site_was_posted CHECK (state <> 'on_site' OR posted_at IS NOT NULL),
  CONSTRAINT news_posts_edited_has_when CHECK (edited_by IS NULL OR edited_at IS NOT NULL),
  CONSTRAINT news_posts_taken_down_by_has_when CHECK (taken_down_by IS NULL OR taken_down_at IS NOT NULL)
);
-- One fact, one post. Plain (not partial) unique indexes: NULLs never collide, so every other kind leaves the column empty, and
-- the read path's first-seen latch (INSERT … ON CONFLICT (source_…) DO NOTHING through the API) needs an index it can name
-- without a WHERE.
CREATE UNIQUE INDEX IF NOT EXISTS news_posts_one_per_game ON public.news_posts (source_event_id);
CREATE UNIQUE INDEX IF NOT EXISTS news_posts_one_per_tryout ON public.news_posts (source_program_year_id);
CREATE UNIQUE INDEX IF NOT EXISTS news_posts_one_per_division ON public.news_posts (source_division_id);
CREATE INDEX IF NOT EXISTS news_posts_org_idx ON public.news_posts (org_id, state, posted_at DESC);
CREATE INDEX IF NOT EXISTS news_posts_created_by_idx ON public.news_posts (created_by) WHERE created_by IS NOT NULL;
CREATE INDEX IF NOT EXISTS news_posts_posted_by_idx ON public.news_posts (posted_by) WHERE posted_by IS NOT NULL;
CREATE INDEX IF NOT EXISTS news_posts_edited_by_idx ON public.news_posts (edited_by) WHERE edited_by IS NOT NULL;
CREATE INDEX IF NOT EXISTS news_posts_taken_down_by_idx ON public.news_posts (taken_down_by) WHERE taken_down_by IS NOT NULL;

-- Insert: the fact a post reads is this club's; a win reads a game the coach plays (not a practice or an event).
CREATE OR REPLACE FUNCTION public.news_posts_hold_together() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v_org uuid; v_type text;
BEGIN
  IF NEW.source_event_id IS NOT NULL THEN
    SELECT org_id, event_type INTO v_org, v_type FROM rep_team_events WHERE id = NEW.source_event_id;
    IF v_org IS DISTINCT FROM NEW.org_id THEN
      RAISE EXCEPTION 'news_posts: the game is not this club''s' USING ERRCODE = 'check_violation';
    END IF;
    IF v_type NOT IN ('league_game', 'tournament_game') THEN
      RAISE EXCEPTION 'news_posts: a win is a game''s' USING ERRCODE = 'check_violation';
    END IF;
    -- A win goes up only while it IS one (/db 585 #1): the game is held first (game, then post — the order the game's own
    -- trigger takes), so a score changed between the read and this insert is seen here, never left as a stale posted win.
    IF NEW.state = 'on_site' THEN
      PERFORM 1 FROM rep_team_events WHERE id = NEW.source_event_id FOR SHARE;
      IF news_win_fails(NEW.source_event_id) IS NOT NULL THEN
        RAISE EXCEPTION 'news_posts: that game is not a win on a public schedule now' USING ERRCODE = 'check_violation';
      END IF;
    END IF;
  ELSIF NEW.source_program_year_id IS NOT NULL THEN
    IF (SELECT org_id FROM rep_program_years WHERE id = NEW.source_program_year_id) IS DISTINCT FROM NEW.org_id THEN
      RAISE EXCEPTION 'news_posts: the team''s season is not this club''s' USING ERRCODE = 'check_violation';
    END IF;
  ELSIF NEW.source_division_id IS NOT NULL THEN
    IF (SELECT s.org_id FROM league_divisions d JOIN league_seasons s ON s.id = d.season_id WHERE d.id = NEW.source_division_id)
       IS DISTINCT FROM NEW.org_id THEN
      RAISE EXCEPTION 'news_posts: the division is not this club''s' USING ERRCODE = 'check_violation';
    END IF;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.news_posts_hold_together() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS news_posts_hold_together ON public.news_posts;
CREATE TRIGGER news_posts_hold_together BEFORE INSERT ON public.news_posts
  FOR EACH ROW EXECUTE FUNCTION public.news_posts_hold_together();

-- Update (ALLOW-LIST, so a column added later is frozen by default): the club, the kind, the fact, the first-seen day and the
-- creation are frozen; a post never goes back to being a draft; the day it first went up never moves; a user's account
-- going to NULL (FK SET NULL is an UPDATE) is let through.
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
  IF OLD.state <> 'draft' AND NEW.state = 'draft' THEN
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
DROP TRIGGER IF EXISTS news_posts_allow_list ON public.news_posts;
CREATE TRIGGER news_posts_allow_list BEFORE UPDATE ON public.news_posts
  FOR EACH ROW EXECUTE FUNCTION public.news_posts_allow_list();

-- ── photo_placements gains `news` ─────────────────────────────────────────────────────────────────────────────────
ALTER TABLE public.photo_placements ADD COLUMN IF NOT EXISTS post_id uuid REFERENCES public.news_posts(id) ON DELETE CASCADE;
ALTER TABLE public.photo_placements ADD COLUMN IF NOT EXISTS position smallint;

ALTER TABLE public.photo_placements DROP CONSTRAINT IF EXISTS photo_placements_place_check;
ALTER TABLE public.photo_placements ADD CONSTRAINT photo_placements_place_check
  CHECK (place IN ('team_page', 'banner', 'news'));

-- A team page carries its team and season; the banner carries none; a post's place carries its post and its order and NO team
-- or season, so a reader of a team and season never sees it (the team-photo and banner unique indexes stay as they were).
ALTER TABLE public.photo_placements DROP CONSTRAINT IF EXISTS photo_placements_place_shape;
ALTER TABLE public.photo_placements ADD CONSTRAINT photo_placements_place_shape CHECK (
  (place = 'team_page' AND team_id IS NOT NULL AND program_year_id IS NOT NULL AND post_id IS NULL AND position IS NULL)
  OR (place = 'banner' AND team_id IS NULL AND program_year_id IS NULL AND post_id IS NULL AND position IS NULL)
  -- position IS NOT NULL is stated: a NULL inside BETWEEN makes the branch NULL, and a CHECK lets NULL through (/review 4A).
  OR (place = 'news' AND post_id IS NOT NULL AND position IS NOT NULL AND position BETWEEN 1 AND 6 AND team_id IS NULL AND program_year_id IS NULL));

-- 'post' (the post it was in came down) belongs to a news place alone (/review 4A).
ALTER TABLE public.photo_placements DROP CONSTRAINT IF EXISTS photo_placements_taken_down_source_check;
ALTER TABLE public.photo_placements ADD CONSTRAINT photo_placements_taken_down_source_check
  CHECK (taken_down_source IS NULL
         OR (taken_down_source IN ('club', 'platform', 'answer', 'season', 'replaced', 'post')
             AND (taken_down_source <> 'post' OR place = 'news')));

CREATE INDEX IF NOT EXISTS photo_placements_post_idx ON public.photo_placements (post_id, position) WHERE post_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS photo_placements_one_per_post ON public.photo_placements (post_id, photo_id)
  WHERE place = 'news' AND taken_down_at IS NULL AND taken_off_at IS NULL;

-- The placement guard: 576's body, plus the post's place on insert and its position on update.
CREATE OR REPLACE FUNCTION public.photo_placements_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE p record; v_post record;
  c_free constant text[] := ARRAY['chosen_by', 'taken_down_by', 'taken_down_at', 'taken_down_source', 'taken_down_answer_id',
    'taken_off_by', 'taken_off_at', 'position'];
BEGIN
  IF TG_OP = 'INSERT' THEN
    SELECT org_id, team_id, program_year_id, state, no_one_recognizable_at INTO p FROM photos WHERE id = NEW.photo_id;
    IF p.state IS DISTINCT FROM 'kept' THEN
      RAISE EXCEPTION 'photo_placements: only a kept photo is placed' USING ERRCODE = 'check_violation';
    END IF;
    NEW.org_id := p.org_id;
    IF NEW.place = 'team_page' THEN
      IF p.team_id IS NULL THEN
        RAISE EXCEPTION 'photo_placements: a team photo is filed under a team' USING ERRCODE = 'check_violation';
      END IF;
      NEW.team_id := p.team_id;
      NEW.program_year_id := p.program_year_id;
    ELSIF NEW.place = 'banner' THEN
      IF p.team_id IS NOT NULL OR p.no_one_recognizable_at IS NULL THEN
        RAISE EXCEPTION 'photo_placements: only a no-team photo may be the banner' USING ERRCODE = 'check_violation';
      END IF;
      NEW.team_id := NULL;
      NEW.program_year_id := NULL;
    ELSE
      -- 585: a post's place. The post is this club's, written by the club or a win (Tryouts open and Spots left hold no
      -- photo), and holds six live photos at most (N11; news_photo_place holds the post's row, so two adds wait in turn).
      SELECT org_id, kind INTO v_post FROM news_posts WHERE id = NEW.post_id;
      IF v_post.org_id IS DISTINCT FROM p.org_id THEN
        RAISE EXCEPTION 'photo_placements: the post is not this club''s' USING ERRCODE = 'check_violation';
      END IF;
      IF v_post.kind NOT IN ('club', 'win') THEN
        RAISE EXCEPTION 'photo_placements: only a club post or a win holds photos' USING ERRCODE = 'check_violation';
      END IF;
      IF (SELECT count(*) FROM photo_placements pl
           WHERE pl.post_id = NEW.post_id AND pl.place = 'news' AND pl.taken_down_at IS NULL AND pl.taken_off_at IS NULL) >= 6 THEN
        RAISE EXCEPTION 'photo_placements: a post holds six photos at most' USING ERRCODE = 'check_violation';
      END IF;
      NEW.team_id := NULL;
      NEW.program_year_id := NULL;
    END IF;
    IF NEW.taken_down_at IS NOT NULL OR NEW.taken_off_at IS NOT NULL OR NEW.taken_down_answer_id IS NOT NULL THEN
      RAISE EXCEPTION 'photo_placements: a placement starts live' USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
  END IF;
  IF (to_jsonb(NEW) - c_free) IS DISTINCT FROM (to_jsonb(OLD) - c_free)
     OR NOT photo_kept_or_cleared(OLD.chosen_by, NEW.chosen_by)
     OR (OLD.taken_down_at IS NOT NULL AND (NEW.taken_down_at IS DISTINCT FROM OLD.taken_down_at
         OR NEW.taken_down_source IS DISTINCT FROM OLD.taken_down_source
         OR NOT photo_kept_or_cleared(OLD.taken_down_by, NEW.taken_down_by)
         OR NOT (photo_kept_or_cleared(OLD.taken_down_answer_id, NEW.taken_down_answer_id)
                 -- 576: a removed place's No moved onto the child's record (photo_answers_follow_the_child's two settings)
                 OR COALESCE(OLD.taken_down_answer_id::text = NULLIF(current_setting('app.photo_no_from', true), '')
                             AND NEW.taken_down_answer_id::text = NULLIF(current_setting('app.photo_no_to', true), ''), false))))
     OR (OLD.taken_down_at IS NULL AND NEW.taken_down_at IS NULL AND NEW.taken_down_answer_id IS NOT NULL)
     OR (OLD.taken_off_at IS NOT NULL AND (NEW.taken_off_at IS DISTINCT FROM OLD.taken_off_at
         OR NOT photo_kept_or_cleared(OLD.taken_off_by, NEW.taken_off_by)))
     -- 585: only a live post place is reordered.
     OR (NEW.position IS DISTINCT FROM OLD.position
         AND (OLD.place <> 'news' OR OLD.taken_down_at IS NOT NULL OR OLD.taken_off_at IS NOT NULL)) THEN
    RAISE EXCEPTION 'photo_placements: a placement is only taken down or taken off, once' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.photo_placements_guard() FROM PUBLIC, anon, authenticated;

-- ── The one rule, the data half: a post's place counts while its post is on the site ──────────────────────────────
CREATE OR REPLACE FUNCTION public.photo_may_show(p_photo_id uuid, p_place text DEFAULT NULL) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT EXISTS (
    SELECT 1 FROM photos p
     WHERE p.id = p_photo_id
       AND p.state = 'kept'
       AND EXISTS (SELECT 1 FROM photo_placements pl
                    WHERE pl.photo_id = p.id AND pl.taken_down_at IS NULL AND pl.taken_off_at IS NULL
                      AND (p_place IS NULL OR pl.place = p_place)
                      -- A photo re-filed under no team never shows on the team page it left (and only no-team is a banner);
                      -- a post may hold either (585).
                      AND (pl.place = 'news' OR (pl.place = 'banner') = (p.team_id IS NULL))
                      -- 585: a draft's (or a taken-down post's) photos are never served.
                      AND (pl.place <> 'news'
                           OR EXISTS (SELECT 1 FROM news_posts np WHERE np.id = pl.post_id AND np.state = 'on_site')))
       AND ((p.team_id IS NULL AND p.no_one_recognizable_at IS NOT NULL)
            -- A team photo needs at least one COUNTED subject: one with nobody left ticked is not a no-team photo (it never
            -- had that tick), so it holds.
            OR (p.team_id IS NOT NULL AND EXISTS (SELECT 1 FROM photo_subjects s WHERE s.photo_id = p.id AND s.unticked_at IS NULL)))
       AND NOT EXISTS (SELECT 1 FROM photo_subjects s
                        WHERE s.photo_id = p.id AND s.unticked_at IS NULL
                          AND (s.roster_player_id IS NULL
                               OR photo_effective_answer(s.roster_player_id) IS DISTINCT FROM 'yes')))
$$;
REVOKE ALL ON FUNCTION public.photo_may_show(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.photo_may_show(uuid, text) TO service_role;

-- ── Trap 1. photo_place(): 579's body; the photo's own places it settles are its team page and banner only ────────
CREATE OR REPLACE FUNCTION public.photo_place(p_org_id uuid, p_photo_id uuid, p_user_id uuid, p_staff boolean DEFAULT false)
RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE p record; v_place text;
BEGIN
  SELECT id, team_id, program_year_id INTO p FROM photos WHERE id = p_photo_id AND org_id = p_org_id;
  IF NOT FOUND THEN RETURN 'gone'; END IF;
  v_place := CASE WHEN p.team_id IS NULL THEN 'banner' ELSE 'team_page' END;
  -- One holder per slot: two choices at once wait for each other here.
  PERFORM pg_advisory_xact_lock(hashtextextended('photo_place:' || p_org_id::text || ':' || v_place || ':'
    || COALESCE(p.team_id::text, '') || ':' || COALESCE(p.program_year_id::text, ''), 0));
  -- The season is held first (the closing trigger holds it before the photo too): a close waits for this placing, then sees it.
  IF p.program_year_id IS NOT NULL THEN
    PERFORM 1 FROM rep_program_years WHERE id = p.program_year_id FOR SHARE;
  END IF;
  -- The one lock order (photo, then its placements), for every photo this touches at once and in id order, as the No
  -- trigger takes them: this one, and the one showing in the slot (its clock moves below).
  PERFORM 1 FROM photos ph
   WHERE ph.id = p_photo_id
      OR ph.id IN (SELECT pl.photo_id FROM photo_placements pl
                    WHERE pl.org_id = p_org_id AND pl.taken_down_at IS NULL AND pl.taken_off_at IS NULL AND pl.place = v_place
                      AND (v_place = 'banner' OR (pl.team_id = p.team_id AND pl.program_year_id = p.program_year_id)))
   ORDER BY ph.id FOR UPDATE;
  SELECT id, team_id, program_year_id, state INTO p FROM photos WHERE id = p_photo_id AND org_id = p_org_id;
  IF NOT FOUND OR p.state <> 'kept' OR v_place <> (CASE WHEN p.team_id IS NULL THEN 'banner' ELSE 'team_page' END) THEN
    RETURN 'gone';
  END IF;
  IF NOT COALESCE(p_staff, false)
     AND EXISTS (SELECT 1 FROM photo_staff_requests r WHERE r.photo_id = p_photo_id AND r.put_back_at IS NULL) THEN
    RETURN 'told';
  END IF;
  IF p.team_id IS NOT NULL AND NOT photo_team_page_open(p.team_id, p.program_year_id) THEN
    RETURN 'past';
  END IF;
  -- The same test photo_may_show makes of a team photo's players (a No committed after this waits on the lock, then takes
  -- the new placement down).
  IF p.team_id IS NOT NULL
     AND (NOT EXISTS (SELECT 1 FROM photo_subjects s WHERE s.photo_id = p_photo_id AND s.unticked_at IS NULL)
          OR EXISTS (SELECT 1 FROM photo_subjects s
                      WHERE s.photo_id = p_photo_id AND s.unticked_at IS NULL
                        AND (s.roster_player_id IS NULL OR photo_effective_answer(s.roster_player_id) IS DISTINCT FROM 'yes'))) THEN
    RETURN 'held';
  END IF;
  -- The slot's photo now goes back to Kept, recorded as replaced (mig 579); this photo's own team-page and banner places
  -- still waiting on the club are settled with it, as the club's. ⚠ 585: never its places in posts (trap 1).
  WITH off AS (
    UPDATE photo_placements pl SET taken_down_at = now(), taken_down_by = p_user_id,
           taken_down_source = CASE WHEN pl.photo_id = p_photo_id THEN 'club' ELSE 'replaced' END
     WHERE pl.org_id = p_org_id AND pl.taken_down_at IS NULL AND pl.place IN ('team_page', 'banner')
       AND (pl.photo_id = p_photo_id
            OR (pl.taken_off_at IS NULL AND pl.place = v_place
                AND (v_place = 'banner' OR (pl.team_id = p.team_id AND pl.program_year_id = p.program_year_id))))
    RETURNING pl.photo_id
  )
  -- The replaced photo stopped showing now: its 12 months count from now ("sent or last shown, whichever is later").
  UPDATE photos SET clear_after = GREATEST(clear_after, now() + interval '12 months')
   WHERE id IN (SELECT photo_id FROM off) AND id <> p_photo_id AND state = 'kept';
  INSERT INTO photo_placements (photo_id, org_id, place, chosen_by) VALUES (p_photo_id, p_org_id, v_place, p_user_id);
  -- A photo on a page never clears; when it comes off, its clock is set then (photo_placements_clock).
  UPDATE photos SET clear_after = GREATEST(clear_after, now() + interval '12 months') WHERE id = p_photo_id;
  RETURN 'placed';
END $$;
REVOKE ALL ON FUNCTION public.photo_place(uuid, uuid, uuid, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.photo_place(uuid, uuid, uuid, boolean) TO service_role;

-- ── Trap 3. photo_staff_take_off(): 566's body; our staff take the photo out of every place at once ────────────────
CREATE OR REPLACE FUNCTION public.photo_staff_take_off(p_request_id uuid, p_user_id uuid, p_email text, p_reason text, p_urgent boolean)
RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE r record; v_n integer;
BEGIN
  SELECT id, photo_id, placement_id, taken_off_at INTO r FROM photo_staff_requests WHERE id = p_request_id FOR UPDATE;
  IF NOT FOUND OR r.taken_off_at IS NOT NULL THEN RETURN 'gone'; END IF;
  -- The one lock order: the photo, then its placements (/db, 3E).
  PERFORM 1 FROM photos WHERE id = r.photo_id FOR UPDATE;
  -- 585: every live place of the photo — its team page or banner and every post it is in — not only the one the request
  -- was pinned to.
  UPDATE photo_placements SET taken_down_at = now(), taken_down_source = 'platform', taken_down_by = p_user_id
   WHERE photo_id = r.photo_id AND taken_down_at IS NULL AND taken_off_at IS NULL;
  GET DIAGNOSTICS v_n = ROW_COUNT;
  IF v_n = 0 THEN RETURN 'already_off'; END IF;
  UPDATE photo_staff_requests
     SET taken_off_at = now(), taken_off_by_email = btrim(p_email), taken_off_reason = btrim(p_reason), urgent = COALESCE(p_urgent, false)
   WHERE id = p_request_id;
  -- Q6f: a photo our staff took off clears 90 days later, like a No.
  UPDATE photos SET clear_after = LEAST(clear_after, now() + interval '90 days') WHERE id = r.photo_id AND state = 'kept';
  RETURN 'taken_off';
END $$;
REVOKE ALL ON FUNCTION public.photo_staff_take_off(uuid, uuid, text, text, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.photo_staff_take_off(uuid, uuid, text, text, boolean) TO service_role;

-- ── The win rule, the data half ───────────────────────────────────────────────────────────────────────────────────
-- NULL when the game is a win a post may say; else 'not_a_win' or 'not_public'. Kept in step with lib/club-news-rules.ts
-- (newsWinFails), which the read path uses; tests/unit/club-news-guard.test.ts holds the two together.
CREATE OR REPLACE FUNCTION public.news_win_fails(p_event_id uuid) RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT CASE
    WHEN e.id IS NULL THEN 'not_a_win'
    WHEN e.result IS DISTINCT FROM 'win'
         OR e.status = 'cancelled'
         OR e.is_scrimmage IS TRUE
         OR e.source_tournament_game_id IS NOT NULL
         OR e.event_type NOT IN ('league_game', 'tournament_game')
         -- A typed score that says otherwise is not a win the site will repeat ("beat … 4–7" is never written).
         OR (e.team_score IS NOT NULL AND e.opponent_score IS NOT NULL AND e.team_score <= e.opponent_score) THEN 'not_a_win'
    WHEN t.schedule_visibility IS DISTINCT FROM 'public_link' OR t.is_archived IS TRUE THEN 'not_public'
    ELSE NULL END
    FROM (SELECT 1) one
    LEFT JOIN rep_team_events e ON e.id = p_event_id
    LEFT JOIN rep_teams t ON t.id = e.team_id
$$;
REVOKE ALL ON FUNCTION public.news_win_fails(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.news_win_fails(uuid) TO service_role;

-- ── The doors ─────────────────────────────────────────────────────────────────────────────────────────────────────
-- Put a kept photo into a post. 'placed', or:
--   'gone'      no such post or photo at this club, the post is down, the post holds no photos (Tryouts open, Spots left),
--               or the photo is not kept;
--   'already'   it is in this post now;
--   'told'      our staff told the club a parent asked for it to come down (only our own put-back passes, p_staff);
--   'held'      a counted player's answer is a recorded No, or a counted place was removed (the club unticks it first) —
--               N12: a BLANK answer is not a refusal, the photo joins the post later on a Yes; a No never rejoins by itself;
--   'full'      six photos already.
CREATE OR REPLACE FUNCTION public.news_photo_place(p_post_id uuid, p_photo_id uuid, p_user_id uuid, p_position integer,
  p_staff boolean DEFAULT false) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v_post record; p record;
BEGIN
  -- The one lock order: the post, then the photo, then its placements.
  SELECT id, org_id, kind, state INTO v_post FROM news_posts WHERE id = p_post_id FOR UPDATE;
  IF NOT FOUND OR v_post.kind NOT IN ('club', 'win') OR v_post.state = 'taken_down' THEN RETURN 'gone'; END IF;
  SELECT id, org_id, team_id, state INTO p FROM photos WHERE id = p_photo_id FOR UPDATE;
  IF NOT FOUND OR p.org_id IS DISTINCT FROM v_post.org_id OR p.state <> 'kept' THEN RETURN 'gone'; END IF;
  IF EXISTS (SELECT 1 FROM photo_placements pl WHERE pl.post_id = p_post_id AND pl.photo_id = p_photo_id
              AND pl.place = 'news' AND pl.taken_down_at IS NULL AND pl.taken_off_at IS NULL) THEN
    RETURN 'already';
  END IF;
  IF NOT COALESCE(p_staff, false)
     AND EXISTS (SELECT 1 FROM photo_staff_requests r WHERE r.photo_id = p_photo_id AND r.put_back_at IS NULL) THEN
    RETURN 'told';
  END IF;
  IF p.team_id IS NOT NULL
     AND (NOT EXISTS (SELECT 1 FROM photo_subjects s WHERE s.photo_id = p_photo_id AND s.unticked_at IS NULL)
          OR EXISTS (SELECT 1 FROM photo_subjects s
                      WHERE s.photo_id = p_photo_id AND s.unticked_at IS NULL
                        AND (s.roster_player_id IS NULL OR photo_effective_answer(s.roster_player_id) = 'no'))) THEN
    RETURN 'held';
  END IF;
  IF (SELECT count(*) FROM photo_placements pl WHERE pl.post_id = p_post_id AND pl.place = 'news'
        AND pl.taken_down_at IS NULL AND pl.taken_off_at IS NULL) >= 6 THEN
    RETURN 'full';
  END IF;
  -- chosen_at on the wall clock, not the transaction's start: a put-back re-adds a photo in the same transaction its old place
  -- came down in, and "the photo's latest place in this post" must never be a tie.
  INSERT INTO photo_placements (photo_id, org_id, place, post_id, position, chosen_by, chosen_at)
  VALUES (p_photo_id, v_post.org_id, 'news', p_post_id, LEAST(GREATEST(COALESCE(p_position, 6), 1), 6), p_user_id, clock_timestamp());
  -- A photo on a page never clears; when it comes off, its clock is set then (photo_placements_clock).
  UPDATE photos SET clear_after = GREATEST(clear_after, now() + interval '12 months') WHERE id = p_photo_id;
  RETURN 'placed';
END $$;
REVOKE ALL ON FUNCTION public.news_photo_place(uuid, uuid, uuid, integer, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.news_photo_place(uuid, uuid, uuid, integer, boolean) TO service_role;

-- Take a post that is up down: the club's Take it down (reason 'club'), or the win rule (p_user_id NULL, 'not_a_win' |
-- 'not_public'). Its photos come off with it as 'post' (12 months from now, photo_placements_clock), so a post that is down
-- never pins a photo. 'taken_down', or 'gone' when it is not up.
CREATE OR REPLACE FUNCTION public.news_post_take_down(p_post_id uuid, p_reason text, p_user_id uuid) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v_state text;
BEGIN
  IF p_reason IS NULL OR p_reason NOT IN ('club', 'not_a_win', 'not_public') THEN
    RAISE EXCEPTION 'news_post_take_down: a post comes down by the club or by the win rule' USING ERRCODE = 'check_violation';
  END IF;
  SELECT state INTO v_state FROM news_posts WHERE id = p_post_id FOR UPDATE;
  IF NOT FOUND OR v_state <> 'on_site' THEN RETURN 'gone'; END IF;
  PERFORM 1 FROM photos ph
   WHERE ph.id IN (SELECT pl.photo_id FROM photo_placements pl
                    WHERE pl.post_id = p_post_id AND pl.place = 'news' AND pl.taken_down_at IS NULL AND pl.taken_off_at IS NULL)
   ORDER BY ph.id FOR UPDATE;
  UPDATE news_posts SET state = 'taken_down', taken_down_reason = p_reason, taken_down_by = p_user_id, taken_down_at = now()
   WHERE id = p_post_id;
  UPDATE photo_placements SET taken_down_at = now(), taken_down_source = 'post', taken_down_by = p_user_id
   WHERE post_id = p_post_id AND place = 'news' AND taken_down_at IS NULL AND taken_off_at IS NULL;
  RETURN 'taken_down';
END $$;
REVOKE ALL ON FUNCTION public.news_post_take_down(uuid, text, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.news_post_take_down(uuid, text, uuid) TO service_role;

-- Put a post that is down back up: the club's Put it back, or a win that is a win again (p_user_id NULL). Its photos that came
-- off WITH it (taken_down_source 'post', the latest place each had in this post) go back through news_photo_place, so a
-- photo a No, our staff or the club took off since never returns by itself. A skipped win goes back to Ready to post: its
-- row is deleted, so the read path offers it again while it is under 14 days old (w13).
--   'put_back' | 'ready' (a skipped win) | 'not_a_win' (a win that still isn't one) | 'gone'
CREATE OR REPLACE FUNCTION public.news_post_put_back(p_post_id uuid, p_user_id uuid) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v record; ph record;
BEGIN
  SELECT id, kind, state, taken_down_reason, taken_down_at, source_event_id INTO v FROM news_posts WHERE id = p_post_id FOR UPDATE;
  IF NOT FOUND OR v.state <> 'taken_down' THEN RETURN 'gone'; END IF;
  IF v.taken_down_reason = 'skipped' THEN
    DELETE FROM news_posts WHERE id = p_post_id;
    RETURN 'ready';
  END IF;
  IF v.kind = 'win' AND news_win_fails(v.source_event_id) IS NOT NULL THEN RETURN 'not_a_win'; END IF;
  UPDATE news_posts SET state = 'on_site', taken_down_reason = NULL, taken_down_by = NULL, taken_down_at = NULL,
         posted_at = COALESCE(posted_at, now())
   WHERE id = p_post_id;
  FOR ph IN
    SELECT DISTINCT ON (pl.photo_id) pl.photo_id, pl.position, pl.taken_down_source
      FROM photo_placements pl
     WHERE pl.post_id = p_post_id AND pl.place = 'news'
     ORDER BY pl.photo_id, pl.chosen_at DESC, pl.taken_down_at DESC NULLS FIRST
  LOOP
    -- Only a photo that left WITH the post, and that nobody has taken off anywhere since (the club's take-down from its photo
    -- window, a coach's take-off, our staff, a No): what the club took off the site stays off.
    IF ph.taken_down_source = 'post'
       AND NOT EXISTS (SELECT 1 FROM photo_placements o
                        WHERE o.photo_id = ph.photo_id
                          AND ((o.taken_down_source IN ('club', 'platform', 'answer') AND o.taken_down_at > v.taken_down_at)
                               OR o.taken_off_at > v.taken_down_at)) THEN
      PERFORM news_photo_place(p_post_id, ph.photo_id, p_user_id, ph.position);
    END IF;
  END LOOP;
  RETURN 'put_back';
END $$;
REVOKE ALL ON FUNCTION public.news_post_put_back(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.news_post_put_back(uuid, uuid) TO service_role;

-- Delete a club's own post that is a draft or down (w19; it never deletes a photo). Refused ('told') while ANY request of our
-- staff is pinned to one of its places (/db 585 #4): photo_staff_requests is a record and cascades with its place, so a
-- post that holds one is never deleted by the club's hand. 'deleted' | 'told' | 'gone'.
CREATE OR REPLACE FUNCTION public.news_post_delete(p_post_id uuid) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v record;
BEGIN
  SELECT id, kind, state INTO v FROM news_posts WHERE id = p_post_id FOR UPDATE;
  IF NOT FOUND OR v.kind <> 'club' OR v.state = 'on_site' THEN RETURN 'gone'; END IF;
  IF EXISTS (SELECT 1 FROM photo_staff_requests r JOIN photo_placements pl ON pl.id = r.placement_id
              WHERE pl.post_id = p_post_id) THEN
    RETURN 'told';
  END IF;
  -- A draft's live places come down first, with each photo's clock (news_posts_leave_their_photos, BEFORE DELETE).
  DELETE FROM news_posts WHERE id = p_post_id;
  RETURN 'deleted';
END $$;
REVOKE ALL ON FUNCTION public.news_post_delete(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.news_post_delete(uuid) TO service_role;

-- ── A post that goes leaves its photos first ──────────────────────────────────────────────────────────────────────
-- However a post row goes (the club's Delete, a deleted game's cascade through its win, a deleted season or division), its
-- live photo places come down as 'post' BEFORE the cascade takes them, so each photo gets its 12 months from now
-- (photo_placements_clock fires on the UPDATE, never on a delete): the nightly clear-out never takes a photo the club had on
-- its site the moment it left (/db 585 #3). Photos are held first, in id order: the one lock order.
CREATE OR REPLACE FUNCTION public.news_posts_leave_their_photos() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  PERFORM 1 FROM photos ph
   WHERE ph.id IN (SELECT pl.photo_id FROM photo_placements pl
                    WHERE pl.post_id = OLD.id AND pl.taken_down_at IS NULL AND pl.taken_off_at IS NULL)
   ORDER BY ph.id FOR UPDATE;
  UPDATE photo_placements SET taken_down_at = now(), taken_down_source = 'post'
   WHERE post_id = OLD.id AND taken_down_at IS NULL AND taken_off_at IS NULL;
  RETURN OLD;
END $$;
REVOKE ALL ON FUNCTION public.news_posts_leave_their_photos() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS news_posts_leave_their_photos ON public.news_posts;
CREATE TRIGGER news_posts_leave_their_photos BEFORE DELETE ON public.news_posts
  FOR EACH ROW EXECUTE FUNCTION public.news_posts_leave_their_photos();

-- ── A win follows its game ────────────────────────────────────────────────────────────────────────────────────────
-- Settle one win post against the rule: up and no longer a win → down with why; down by the rule and a win again → back
-- up; down by the rule for another reason now → the why is kept true. A post the club took down or skipped is the club's.
CREATE OR REPLACE FUNCTION public.news_win_settle(p_post_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v record; v_fail text;
BEGIN
  -- Held (/db 585 #2): a club's Put it back racing a score change acts on the state as it is, never a stale one.
  SELECT id, state, taken_down_reason, source_event_id INTO v FROM news_posts WHERE id = p_post_id AND kind = 'win' FOR UPDATE;
  IF NOT FOUND THEN RETURN; END IF;
  v_fail := news_win_fails(v.source_event_id);
  IF v.state = 'on_site' AND v_fail IS NOT NULL THEN
    PERFORM news_post_take_down(p_post_id, v_fail, NULL);
  ELSIF v.state = 'taken_down' AND v.taken_down_reason IN ('not_a_win', 'not_public') THEN
    IF v_fail IS NULL THEN
      PERFORM news_post_put_back(p_post_id, NULL);
    ELSIF v_fail IS DISTINCT FROM v.taken_down_reason THEN
      UPDATE news_posts SET taken_down_reason = v_fail WHERE id = p_post_id;
    END IF;
  END IF;
END $$;
REVOKE ALL ON FUNCTION public.news_win_settle(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.news_win_settle(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.news_wins_follow_the_game() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v_id uuid;
BEGIN
  -- Most games have no post: this is one indexed read.
  FOR v_id IN SELECT id FROM news_posts WHERE source_event_id = NEW.id LOOP
    PERFORM news_win_settle(v_id);
  END LOOP;
  RETURN NULL; -- an AFTER trigger
END $$;
REVOKE ALL ON FUNCTION public.news_wins_follow_the_game() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS news_wins_follow_the_game ON public.rep_team_events;
CREATE TRIGGER news_wins_follow_the_game
  AFTER UPDATE OF result, team_score, opponent_score, is_scrimmage, source_tournament_game_id, status, event_type
  ON public.rep_team_events
  FOR EACH ROW WHEN (OLD.result IS DISTINCT FROM NEW.result
                     OR OLD.team_score IS DISTINCT FROM NEW.team_score
                     OR OLD.opponent_score IS DISTINCT FROM NEW.opponent_score
                     OR OLD.is_scrimmage IS DISTINCT FROM NEW.is_scrimmage
                     OR OLD.source_tournament_game_id IS DISTINCT FROM NEW.source_tournament_game_id
                     OR OLD.status IS DISTINCT FROM NEW.status
                     OR OLD.event_type IS DISTINCT FROM NEW.event_type)
  EXECUTE FUNCTION public.news_wins_follow_the_game();

CREATE OR REPLACE FUNCTION public.news_wins_follow_the_team() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v_id uuid;
BEGIN
  FOR v_id IN SELECT np.id FROM news_posts np JOIN rep_team_events e ON e.id = np.source_event_id
               WHERE np.kind = 'win' AND e.team_id = NEW.id LOOP
    PERFORM news_win_settle(v_id);
  END LOOP;
  RETURN NULL; -- an AFTER trigger
END $$;
REVOKE ALL ON FUNCTION public.news_wins_follow_the_team() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS news_wins_follow_the_team ON public.rep_teams;
CREATE TRIGGER news_wins_follow_the_team AFTER UPDATE OF schedule_visibility, is_archived ON public.rep_teams
  FOR EACH ROW WHEN (OLD.schedule_visibility IS DISTINCT FROM NEW.schedule_visibility
                     OR OLD.is_archived IS DISTINCT FROM NEW.is_archived)
  EXECUTE FUNCTION public.news_wins_follow_the_team();

-- ── Grants (the house posture) ────────────────────────────────────────────────────────────────────────────────────
ALTER TABLE public.news_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.news_posts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.news_settings, public.news_posts FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.news_settings, public.news_posts TO service_role;

COMMENT ON TABLE public.news_settings IS
  'A club''s News switches (Club Website Stage 4, mig 585; N6/N16): Tryouts open and Spots left post by themselves (on), every rep win posts by itself (off). wins_auto_on_at is when that switch was turned on: only a game on or after that day posts itself. A missing row is the defaults. Only owners and admins change it.';
COMMENT ON TABLE public.news_posts IS
  'One News post (Club Website Stage 4, mig 585): kind club|win|tryouts|spots; state draft|on_site|taken_down with taken_down_reason club|skipped|not_a_win|not_public. A club post''s headline/details/link; a win''s own_line; one source per automatic kind (unique). NEVER a stored sentence or "is a win": automatic words are composed at read time (lib/club-news-words.ts). Win posts follow their game (news_wins_follow_the_game/team). Photos are photo_placements with place = news.';
COMMENT ON COLUMN public.news_posts.first_seen_at IS
  'The day the site first saw the fact (Tryouts open, Spots left): the date such a post shows, because the data keeps no opening date. Latched by the read path with INSERT … ON CONFLICT DO NOTHING; never moved. A fact that ends and comes back in the same season keeps its first day.';
COMMENT ON COLUMN public.news_posts.taken_down_reason IS
  'club (the club''s Take it down), skipped (a win the club skipped: Put it back deletes the row so it is offered again while under 14 days old), not_a_win / not_public (the win rule took it down: it comes back by itself when the game is a win on a public schedule again).';
COMMENT ON COLUMN public.photo_placements.post_id IS
  'The post a news place belongs to (mig 585). A news place carries no team or season; position orders the post''s photos (1–6) and is the one column a live news place may change.';
COMMENT ON COLUMN public.photo_placements.taken_down_source IS
  'Who or what took it off: club, platform (our staff — every place at once since mig 585), answer (a recorded No), season (mig 573), replaced (mig 579) or post (mig 585: the post it was in came down; it returns with the post).';
COMMENT ON FUNCTION public.photo_may_show(uuid, text) IS
  'The data half of the one photo rule (mig 559; news since 585): kept, placed live (on p_place when given; a news place only while its post is on the site), and every counted subject''s effective answer is yes (blank = no, NULL subject holds); a team photo needs its subjects written. The other half is lib/club-photos.ts. Every photo surface calls both.';
COMMENT ON FUNCTION public.news_win_fails(uuid) IS
  'The data half of the win rule (mig 585): NULL when the game is a decided win (league or tournament game, not a scrimmage, not a tournament copy, not cancelled, typed scores agree) on a public-link, unarchived team; else not_a_win or not_public. lib/club-news-rules.ts newsWinFails is the same test.';

COMMIT;
