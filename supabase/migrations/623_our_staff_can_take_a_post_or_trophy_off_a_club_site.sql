-- 623_our_staff_can_take_a_post_or_trophy_off_a_club_site.sql
--
-- Club Website Stage 8 follow-ups, Phase D, Session 2 (T17, ruled A 2026-12-06; D1 and D2 ruled A 2026-12-08). Plan:
-- docs/projects/active/CLUB_WEBSITE_STAGE8_FOLLOW_UPS_PLAN.md. Follows our staff's photo step (mig 566) and Instagram step
-- (mig 601): tell the club, give it ten days, then take the item off; urgent does both at once; only our staff put it back.
--
-- Owner rulings 2026-12-09 (Session 2's asks):
--   Q1  The hold starts at TELL, as for photos. From the moment our staff tell the club until our staff put it back, the club
--       may edit, take down, hide or delete the item, but NOTHING brings it back on the site: not the club's Put it back, not
--       posting a reopened draft, not the win rule, not removing a trophy and adding it again, not "Also post it in News".
--   Q2  Our staff's Put it back returns an item WE took off to where it was. On an item we never took off (the club took it
--       down or hid it, or it was a draft) it only lifts the hold, and the club decides.
--
-- What this adds:
--   1. club_site_staff_requests: one record per request, for a News post or a trophy row. Which item, the dates, which staff
--      member, and staff's Why. NEVER the post's words, the parent's name or the child's name. Survives the item's deletion
--      (pointers go to null); a trophy keeps the ids that say which result it was, so a removed one is not added again.
--   2. news_posts: a new take-down reason, 'staff' (any kind of post). The hold is enforced on the table, so every path is
--      covered (the club's put back, a plain draft -> on_site Post, the win rule); news_post_put_back answers 'held' first, so
--      the win rule (run from a score change) never throws and a held skipped win is never deleted and re-offered.
--   3. club_trophies: hidden_by_staff (a row our staff hid needs no club reason). The hold refuses a put back, a story post
--      link, and an insert of the same product result while a request is open. Typed and imported rows with no game have no
--      identity, so retyping one cannot be stopped (build prompt, Not in this work: a repeat is a new request).
--   4. Three staff steps, each one transaction: club_site_staff_tell, club_site_staff_take_off, club_site_staff_put_back.
--
-- Lock order, everywhere: the item row, then the request row. The club's side never locks a request (its triggers only read).
-- The 'staff' reason and the staff marker are written only inside a staff step (app.club_site_staff_step), like
-- app.club_money_step (mig 328).
--
-- ⚠ Production: apply AFTER the trophy case's own migrations (609-616), 618 and 621, and BEFORE the code.

begin;

-- ── 1 · club_site_staff_requests ────────────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.club_site_staff_requests (
  id                                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id                            uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  item_kind                         text NOT NULL CHECK (item_kind IN ('news_post', 'trophy')),
  -- The item; null once the club deletes it (the record and its hold stay).
  news_post_id                      uuid REFERENCES public.news_posts(id) ON DELETE SET NULL,
  trophy_id                         uuid REFERENCES public.club_trophies(id) ON DELETE SET NULL,
  -- Which product result a trophy was, copied at tell (ids only, no foreign keys, so they outlive the row): a removed held
  -- trophy is refused when it is added again. Null for a typed or imported trophy with no game.
  trophy_source_event_id            uuid,
  trophy_source_division_id         uuid,
  trophy_rep_team_id                uuid,
  trophy_source_league_division_id  uuid,
  trophy_league_team_id             uuid,
  parent_wrote_on                   date NOT NULL,
  told_at                           timestamptz NOT NULL DEFAULT now(),
  told_by_email                     text NOT NULL CHECK (char_length(btrim(told_by_email)) BETWEEN 1 AND 320),
  told_reason                       text NOT NULL CHECK (char_length(btrim(told_reason)) BETWEEN 1 AND 1000),
  -- Staff ticked "This can't wait". An urgent tell on an item already off records the tick with no take-off.
  urgent                            boolean NOT NULL DEFAULT false,
  taken_off_at                      timestamptz,
  taken_off_by_email                text CHECK (taken_off_by_email IS NULL OR char_length(btrim(taken_off_by_email)) BETWEEN 1 AND 320),
  taken_off_reason                  text CHECK (taken_off_reason IS NULL OR char_length(btrim(taken_off_reason)) BETWEEN 1 AND 1000),
  -- Put back (an item we took off) or released (one we never took off): either way the hold ends here (Q2).
  put_back_at                       timestamptz,
  put_back_by_email                 text CHECK (put_back_by_email IS NULL OR char_length(btrim(put_back_by_email)) BETWEEN 1 AND 320),
  put_back_reason                   text CHECK (put_back_reason IS NULL OR char_length(btrim(put_back_reason)) BETWEEN 1 AND 1000),
  CONSTRAINT club_site_staff_requests_taken_off_shape CHECK (
    (taken_off_at IS NULL) = (taken_off_by_email IS NULL) AND (taken_off_at IS NULL) = (taken_off_reason IS NULL)),
  CONSTRAINT club_site_staff_requests_put_back_shape CHECK (
    (put_back_at IS NULL) = (put_back_by_email IS NULL) AND (put_back_at IS NULL) = (put_back_reason IS NULL)),
  CONSTRAINT club_site_staff_requests_pointer_fits_kind CHECK (
    (item_kind = 'news_post' OR news_post_id IS NULL) AND (item_kind = 'trophy' OR trophy_id IS NULL)),
  CONSTRAINT club_site_staff_requests_identity_is_a_trophys CHECK (
    item_kind = 'trophy' OR num_nonnulls(trophy_source_event_id, trophy_source_division_id, trophy_rep_team_id,
                                         trophy_source_league_division_id, trophy_league_team_id) = 0)
);
-- One open request per item: open = told, and not yet put back or released.
CREATE UNIQUE INDEX IF NOT EXISTS club_site_staff_requests_one_open_post
  ON public.club_site_staff_requests (news_post_id) WHERE put_back_at IS NULL AND news_post_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS club_site_staff_requests_one_open_trophy
  ON public.club_site_staff_requests (trophy_id) WHERE put_back_at IS NULL AND trophy_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS club_site_staff_requests_org_idx ON public.club_site_staff_requests (org_id, told_at);
-- The insert check on club_trophies reads a club's open trophy requests.
CREATE INDEX IF NOT EXISTS club_site_staff_requests_open_trophy_org_idx
  ON public.club_site_staff_requests (org_id) WHERE put_back_at IS NULL AND item_kind = 'trophy';
CREATE INDEX IF NOT EXISTS club_site_staff_requests_post_idx
  ON public.club_site_staff_requests (news_post_id) WHERE news_post_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS club_site_staff_requests_trophy_idx
  ON public.club_site_staff_requests (trophy_id) WHERE trophy_id IS NOT NULL;

-- A record: what was told is frozen; the take-off and the put back are each written once. A request starts told (with the
-- take-off in the same insert only when urgent); the item pointers may only go to null (the foreign keys' own SET NULL).
CREATE OR REPLACE FUNCTION public.club_site_staff_requests_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  c_off constant text[] := ARRAY['taken_off_at', 'taken_off_by_email', 'taken_off_reason'];
  c_back constant text[] := ARRAY['put_back_at', 'put_back_by_email', 'put_back_reason'];
  v_org uuid;
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF (NEW.item_kind = 'news_post') <> (NEW.news_post_id IS NOT NULL)
       OR (NEW.item_kind = 'trophy') <> (NEW.trophy_id IS NOT NULL) THEN
      RAISE EXCEPTION 'club_site_staff_requests: a request names one item of its kind' USING ERRCODE = 'check_violation';
    END IF;
    v_org := CASE WHEN NEW.item_kind = 'news_post' THEN (SELECT org_id FROM news_posts WHERE id = NEW.news_post_id)
                  ELSE (SELECT org_id FROM club_trophies WHERE id = NEW.trophy_id) END;
    IF v_org IS DISTINCT FROM NEW.org_id THEN
      RAISE EXCEPTION 'club_site_staff_requests: the item is not this club''s' USING ERRCODE = 'check_violation';
    END IF;
    IF NEW.put_back_at IS NOT NULL OR (NEW.taken_off_at IS NOT NULL AND NOT NEW.urgent) THEN
      RAISE EXCEPTION 'club_site_staff_requests: a request starts told (and taken off only when urgent)' USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
  END IF;
  IF (to_jsonb(NEW) - c_off - c_back - 'news_post_id' - 'trophy_id')
       IS DISTINCT FROM (to_jsonb(OLD) - c_off - c_back - 'news_post_id' - 'trophy_id')
     OR (NEW.news_post_id IS DISTINCT FROM OLD.news_post_id AND NEW.news_post_id IS NOT NULL)
     OR (NEW.trophy_id IS DISTINCT FROM OLD.trophy_id AND NEW.trophy_id IS NOT NULL)
     OR (OLD.taken_off_at IS NOT NULL AND (to_jsonb(NEW) -> 'taken_off_at', to_jsonb(NEW) -> 'taken_off_by_email',
         to_jsonb(NEW) -> 'taken_off_reason')
         IS DISTINCT FROM (to_jsonb(OLD) -> 'taken_off_at', to_jsonb(OLD) -> 'taken_off_by_email', to_jsonb(OLD) -> 'taken_off_reason'))
     OR (OLD.put_back_at IS NOT NULL AND (to_jsonb(NEW) -> 'put_back_at', to_jsonb(NEW) -> 'put_back_by_email',
         to_jsonb(NEW) -> 'put_back_reason')
         IS DISTINCT FROM (to_jsonb(OLD) -> 'put_back_at', to_jsonb(OLD) -> 'put_back_by_email', to_jsonb(OLD) -> 'put_back_reason'))
     -- Nothing is taken off after the hold has ended.
     OR (OLD.put_back_at IS NOT NULL AND OLD.taken_off_at IS NULL AND NEW.taken_off_at IS NOT NULL) THEN
    RAISE EXCEPTION 'club_site_staff_requests: a request is a record; each step is written once' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.club_site_staff_requests_guard() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS club_site_staff_requests_guard ON public.club_site_staff_requests;
CREATE TRIGGER club_site_staff_requests_guard BEFORE INSERT OR UPDATE ON public.club_site_staff_requests
  FOR EACH ROW EXECUTE FUNCTION public.club_site_staff_requests_guard();

ALTER TABLE public.club_site_staff_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.club_site_staff_requests FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.club_site_staff_requests TO service_role;

COMMENT ON TABLE public.club_site_staff_requests IS
  'Mig 623: our staff''s 10-day step for a News post or a trophy row that names a child (T17; D1, D2). Told, then taken off (after 10 days, or at once when urgent), then put back by staff only (or released, for an item we never took off). The hold starts at tell (owner 2026-12-09, Q1). Never the post''s words, the parent''s name or the child''s name: which item, the dates, staff''s email and Why.';
COMMENT ON COLUMN public.club_site_staff_requests.trophy_source_event_id IS
  'Mig 623: the trophy''s game (any source), copied at tell. With the division/team and league pairs, says which product result a removed held trophy was, so it is not added again while held.';
COMMENT ON COLUMN public.club_site_staff_requests.put_back_at IS
  'Mig 623: when the hold ended. With taken_off_at set, our staff put the item back where it was; with taken_off_at null, they released it and the club decides (owner 2026-12-09, Q2).';

-- Is this item held? An open request names it. The one answer the triggers and the put back share.
CREATE OR REPLACE FUNCTION public.club_site_post_held(p_post_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT EXISTS (SELECT 1 FROM club_site_staff_requests WHERE news_post_id = p_post_id AND put_back_at IS NULL);
$$;
REVOKE ALL ON FUNCTION public.club_site_post_held(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.club_site_post_held(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.club_site_trophy_held(p_trophy_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT EXISTS (SELECT 1 FROM club_site_staff_requests WHERE trophy_id = p_trophy_id AND put_back_at IS NULL);
$$;
REVOKE ALL ON FUNCTION public.club_site_trophy_held(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.club_site_trophy_held(uuid) TO service_role;

-- Inside one of our staff's steps (this transaction only).
CREATE OR REPLACE FUNCTION public.club_site_staff_step() RETURNS boolean
LANGUAGE sql STABLE SET search_path = public, pg_temp AS $$
  SELECT COALESCE(current_setting('app.club_site_staff_step', true), '') = 'on';
$$;
REVOKE ALL ON FUNCTION public.club_site_staff_step() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.club_site_staff_step() TO service_role;


-- ── 2 · news_posts: the 'staff' reason and the hold ─────────────────────────────────────────────────────────────────
ALTER TABLE public.news_posts DROP CONSTRAINT IF EXISTS news_posts_taken_down_reason_check;
ALTER TABLE public.news_posts ADD CONSTRAINT news_posts_taken_down_reason_check CHECK (
  taken_down_reason IS NULL OR taken_down_reason IN ('club', 'skipped', 'not_a_win', 'not_public', 'staff'));
ALTER TABLE public.news_posts DROP CONSTRAINT IF EXISTS news_posts_reason_fits_kind;
-- Skipped, not a win and not public are a win's alone; the club and our staff may take any post down.
ALTER TABLE public.news_posts ADD CONSTRAINT news_posts_reason_fits_kind CHECK (
  taken_down_reason IS NULL OR taken_down_reason IN ('club', 'staff')
  OR (kind = 'win' AND taken_down_reason IN ('skipped', 'not_a_win', 'not_public')));
-- Our staff are recorded on the request (by email), never as a user on the post.
ALTER TABLE public.news_posts DROP CONSTRAINT IF EXISTS news_posts_staff_down_names_nobody;
ALTER TABLE public.news_posts ADD CONSTRAINT news_posts_staff_down_names_nobody CHECK (
  taken_down_reason IS DISTINCT FROM 'staff' OR taken_down_by IS NULL);

-- A held post never goes up, however the row is written; the 'staff' reason is set and cleared only by a staff step.
CREATE OR REPLACE FUNCTION public.news_posts_staff_hold() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  IF NEW.state = 'on_site' AND OLD.state <> 'on_site' AND club_site_post_held(OLD.id) THEN
    RAISE EXCEPTION 'news_posts: FieldLogicHQ is holding this post; only FieldLogicHQ can put it back' USING ERRCODE = 'check_violation';
  END IF;
  IF (COALESCE(NEW.taken_down_reason, '') = 'staff') <> (COALESCE(OLD.taken_down_reason, '') = 'staff')
     AND NOT club_site_staff_step() THEN
    RAISE EXCEPTION 'news_posts: only FieldLogicHQ''s own step takes a post down for a parent, or puts it back' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.news_posts_staff_hold() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS news_posts_staff_hold ON public.news_posts;
CREATE TRIGGER news_posts_staff_hold BEFORE UPDATE ON public.news_posts
  FOR EACH ROW EXECUTE FUNCTION public.news_posts_staff_hold();

CREATE OR REPLACE FUNCTION public.news_posts_staff_hold_on_insert() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  IF NEW.taken_down_reason = 'staff' THEN
    RAISE EXCEPTION 'news_posts: a post is never written already taken down by FieldLogicHQ' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.news_posts_staff_hold_on_insert() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS news_posts_staff_hold_on_insert ON public.news_posts;
CREATE TRIGGER news_posts_staff_hold_on_insert BEFORE INSERT ON public.news_posts
  FOR EACH ROW EXECUTE FUNCTION public.news_posts_staff_hold_on_insert();

-- 585's take-down, now also our staff's ('staff', only inside a staff step; the trigger above enforces it too).
CREATE OR REPLACE FUNCTION public.news_post_take_down(p_post_id uuid, p_reason text, p_user_id uuid) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v_state text;
BEGIN
  IF p_reason IS NULL OR p_reason NOT IN ('club', 'not_a_win', 'not_public', 'staff') THEN
    RAISE EXCEPTION 'news_post_take_down: a post comes down by the club, by the win rule or by our staff' USING ERRCODE = 'check_violation';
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

-- 585's put back, answering 'held' FIRST: while our staff hold the post (an open request), or it is still down by our staff
-- outside a staff step. Before the skipped-win delete, so a held skipped win is never deleted and offered again; a quiet
-- answer, never an error, so the win rule (news_win_settle, run from a score change) never throws.
--   'put_back' | 'ready' (a skipped win) | 'not_a_win' | 'held' | 'gone'
CREATE OR REPLACE FUNCTION public.news_post_put_back(p_post_id uuid, p_user_id uuid) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v record; ph record;
BEGIN
  SELECT id, kind, state, taken_down_reason, taken_down_at, source_event_id INTO v FROM news_posts WHERE id = p_post_id FOR UPDATE;
  IF NOT FOUND OR v.state <> 'taken_down' THEN RETURN 'gone'; END IF;
  IF club_site_post_held(p_post_id) OR (v.taken_down_reason = 'staff' AND NOT club_site_staff_step()) THEN
    RETURN 'held';
  END IF;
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


-- ── 3 · club_trophies: the staff marker and the hold ────────────────────────────────────────────────────────────────
ALTER TABLE public.club_trophies ADD COLUMN IF NOT EXISTS hidden_by_staff boolean NOT NULL DEFAULT false;
COMMENT ON COLUMN public.club_trophies.hidden_by_staff IS
  'Mig 623: our staff took this trophy off the club''s site at a parent''s request (club_site_staff_requests). Hidden with no club reason; set and cleared only by a staff step. The club cannot put it back while the request is open.';

ALTER TABLE public.club_trophies DROP CONSTRAINT IF EXISTS club_trophies_hidden_has_why_and_when;
-- Hidden has a when; the club's reason unless our staff hid it; on the site has neither.
ALTER TABLE public.club_trophies ADD CONSTRAINT club_trophies_hidden_has_why_and_when CHECK (
  (state = 'hidden') = (hidden_at IS NOT NULL)
  AND (state = 'hidden' OR hidden_reason IS NULL)
  AND (state <> 'hidden' OR hidden_reason IS NOT NULL OR hidden_by_staff));
ALTER TABLE public.club_trophies DROP CONSTRAINT IF EXISTS club_trophies_staff_marker_only_when_hidden;
ALTER TABLE public.club_trophies ADD CONSTRAINT club_trophies_staff_marker_only_when_hidden CHECK (
  NOT hidden_by_staff OR state = 'hidden');

CREATE OR REPLACE FUNCTION public.club_trophies_staff_hold() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.hidden_by_staff THEN
      RAISE EXCEPTION 'club_trophies: a trophy is never written already taken off by FieldLogicHQ' USING ERRCODE = 'check_violation';
    END IF;
    -- The same product result as a trophy our staff hold (removed, then added again).
    IF EXISTS (SELECT 1 FROM club_site_staff_requests r
                WHERE r.org_id = NEW.org_id AND r.item_kind = 'trophy' AND r.put_back_at IS NULL
                  AND ((r.trophy_source_event_id IS NOT NULL AND r.trophy_source_event_id = NEW.source_event_id)
                    OR (r.trophy_source_division_id IS NOT NULL AND r.trophy_rep_team_id IS NOT NULL
                        AND r.trophy_source_division_id = NEW.source_division_id AND r.trophy_rep_team_id = NEW.rep_team_id)
                    OR (r.trophy_source_league_division_id IS NOT NULL AND r.trophy_league_team_id IS NOT NULL
                        AND r.trophy_source_league_division_id = NEW.source_league_division_id
                        AND r.trophy_league_team_id = NEW.league_team_id))) THEN
      RAISE EXCEPTION 'club_trophies: FieldLogicHQ is holding this trophy; only FieldLogicHQ can put it back' USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
  END IF;
  IF NEW.hidden_by_staff IS DISTINCT FROM OLD.hidden_by_staff AND NOT club_site_staff_step() THEN
    RAISE EXCEPTION 'club_trophies: only FieldLogicHQ''s own step takes a trophy off for a parent, or puts it back' USING ERRCODE = 'check_violation';
  END IF;
  IF club_site_trophy_held(OLD.id)
     AND ((OLD.state = 'hidden' AND NEW.state = 'on_site')
          OR (NEW.news_post_id IS DISTINCT FROM OLD.news_post_id AND NEW.news_post_id IS NOT NULL)) THEN
    RAISE EXCEPTION 'club_trophies: FieldLogicHQ is holding this trophy; only FieldLogicHQ can put it back' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.club_trophies_staff_hold() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS club_trophies_staff_hold ON public.club_trophies;
CREATE TRIGGER club_trophies_staff_hold BEFORE INSERT OR UPDATE ON public.club_trophies
  FOR EACH ROW EXECUTE FUNCTION public.club_trophies_staff_hold();


-- ── 4 · Our staff's three steps ─────────────────────────────────────────────────────────────────────────────────────
-- Tell the club (and, when urgent, take the item off in the same step if it is on the site).
--   'told' | 'taken_off' (urgent) | 'open' (already told) | 'gone'
CREATE OR REPLACE FUNCTION public.club_site_staff_tell(p_org_id uuid, p_kind text, p_item_id uuid, p_parent_wrote_on date,
                                                       p_email text, p_reason text, p_urgent boolean) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v_post record; v_trophy record; v_off boolean := false;
BEGIN
  IF p_kind = 'news_post' THEN
    -- The item first, then the request: the one lock order.
    SELECT id, state INTO v_post FROM news_posts WHERE id = p_item_id AND org_id = p_org_id FOR UPDATE;
    IF NOT FOUND THEN RETURN 'gone'; END IF;
    IF club_site_post_held(p_item_id) THEN RETURN 'open'; END IF;
    v_off := COALESCE(p_urgent, false) AND v_post.state = 'on_site';
    IF v_off THEN
      PERFORM set_config('app.club_site_staff_step', 'on', true);
      PERFORM news_post_take_down(p_item_id, 'staff', NULL);
      PERFORM set_config('app.club_site_staff_step', '', true);
    END IF;
    INSERT INTO club_site_staff_requests (org_id, item_kind, news_post_id, parent_wrote_on, told_by_email, told_reason, urgent,
                                          taken_off_at, taken_off_by_email, taken_off_reason)
    VALUES (p_org_id, 'news_post', p_item_id, p_parent_wrote_on, btrim(p_email), btrim(p_reason), COALESCE(p_urgent, false),
            CASE WHEN v_off THEN now() END, CASE WHEN v_off THEN btrim(p_email) END, CASE WHEN v_off THEN btrim(p_reason) END);
  ELSIF p_kind = 'trophy' THEN
    SELECT id, state, source_event_id, source_division_id, rep_team_id, source_league_division_id, league_team_id
      INTO v_trophy FROM club_trophies WHERE id = p_item_id AND org_id = p_org_id FOR UPDATE;
    IF NOT FOUND THEN RETURN 'gone'; END IF;
    IF club_site_trophy_held(p_item_id) THEN RETURN 'open'; END IF;
    v_off := COALESCE(p_urgent, false) AND v_trophy.state = 'on_site';
    IF v_off THEN
      PERFORM set_config('app.club_site_staff_step', 'on', true);
      UPDATE club_trophies SET state = 'hidden', hidden_by_staff = true, hidden_at = now(), hidden_reason = NULL, hidden_by = NULL
       WHERE id = p_item_id;
      PERFORM set_config('app.club_site_staff_step', '', true);
    END IF;
    INSERT INTO club_site_staff_requests (org_id, item_kind, trophy_id, trophy_source_event_id, trophy_source_division_id,
                                          trophy_rep_team_id, trophy_source_league_division_id, trophy_league_team_id,
                                          parent_wrote_on, told_by_email, told_reason, urgent,
                                          taken_off_at, taken_off_by_email, taken_off_reason)
    VALUES (p_org_id, 'trophy', p_item_id, v_trophy.source_event_id, v_trophy.source_division_id, v_trophy.rep_team_id,
            v_trophy.source_league_division_id, v_trophy.league_team_id,
            p_parent_wrote_on, btrim(p_email), btrim(p_reason), COALESCE(p_urgent, false),
            CASE WHEN v_off THEN now() END, CASE WHEN v_off THEN btrim(p_email) END, CASE WHEN v_off THEN btrim(p_reason) END);
  ELSE
    RAISE EXCEPTION 'club_site_staff_tell: a News post or a trophy' USING ERRCODE = 'check_violation';
  END IF;
  RETURN CASE WHEN v_off THEN 'taken_off' ELSE 'told' END;
END $$;
REVOKE ALL ON FUNCTION public.club_site_staff_tell(uuid, text, uuid, date, text, text, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.club_site_staff_tell(uuid, text, uuid, date, text, text, boolean) TO service_role;

-- Take it off, ten days after the club was told. The app counts the club's own days (lib/club-photo-staff-clock.ts); this
-- floor (ten whole days) is never stricter than that count, so the two never disagree.
--   'taken_off' | 'already_off' (the club acted, or deleted it: the hold stays) | 'too_soon' | 'gone'
CREATE OR REPLACE FUNCTION public.club_site_staff_take_off(p_request_id uuid, p_email text, p_reason text) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE r record; v_state text;
BEGIN
  SELECT id, item_kind, news_post_id, trophy_id INTO r FROM club_site_staff_requests WHERE id = p_request_id;
  IF NOT FOUND THEN RETURN 'gone'; END IF;
  -- The item, then the request; then read the request again under its lock.
  IF r.item_kind = 'news_post' AND r.news_post_id IS NOT NULL THEN
    SELECT state INTO v_state FROM news_posts WHERE id = r.news_post_id FOR UPDATE;
  ELSIF r.item_kind = 'trophy' AND r.trophy_id IS NOT NULL THEN
    SELECT state INTO v_state FROM club_trophies WHERE id = r.trophy_id FOR UPDATE;
  END IF;
  SELECT id, item_kind, news_post_id, trophy_id, told_at, taken_off_at, put_back_at INTO r
    FROM club_site_staff_requests WHERE id = p_request_id FOR UPDATE;
  IF r.put_back_at IS NOT NULL OR r.taken_off_at IS NOT NULL THEN RETURN 'gone'; END IF;
  IF now() < r.told_at + interval '10 days' THEN RETURN 'too_soon'; END IF;
  IF v_state IS DISTINCT FROM 'on_site' OR (r.news_post_id IS NULL AND r.trophy_id IS NULL) THEN RETURN 'already_off'; END IF;
  PERFORM set_config('app.club_site_staff_step', 'on', true);
  IF r.item_kind = 'news_post' THEN
    PERFORM news_post_take_down(r.news_post_id, 'staff', NULL);
  ELSE
    UPDATE club_trophies SET state = 'hidden', hidden_by_staff = true, hidden_at = now(), hidden_reason = NULL, hidden_by = NULL
     WHERE id = r.trophy_id;
  END IF;
  PERFORM set_config('app.club_site_staff_step', '', true);
  UPDATE club_site_staff_requests SET taken_off_at = now(), taken_off_by_email = btrim(p_email), taken_off_reason = btrim(p_reason)
   WHERE id = p_request_id;
  RETURN 'taken_off';
END $$;
REVOKE ALL ON FUNCTION public.club_site_staff_take_off(uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.club_site_staff_take_off(uuid, text, text) TO service_role;

-- End the hold (Q2). An item we took off goes back where it was: a post back up (a win that is no longer one stays down under
-- the win rule's own reason, so the rule lifts it when it is a win again), a trophy back on the site. An item we never took
-- off is only released: it stays where the club had it. An item the club deleted just closes.
--   'put_back' | 'not_a_win' | 'released' | 'gone'
CREATE OR REPLACE FUNCTION public.club_site_staff_put_back(p_request_id uuid, p_email text, p_reason text) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE r record; v_state text; v_reason text; v_event uuid; v_hidden_by_staff boolean; v_res text;
BEGIN
  SELECT id, item_kind, news_post_id, trophy_id INTO r FROM club_site_staff_requests WHERE id = p_request_id;
  IF NOT FOUND THEN RETURN 'gone'; END IF;
  IF r.item_kind = 'news_post' AND r.news_post_id IS NOT NULL THEN
    SELECT state, taken_down_reason, source_event_id INTO v_state, v_reason, v_event
      FROM news_posts WHERE id = r.news_post_id FOR UPDATE;
  ELSIF r.item_kind = 'trophy' AND r.trophy_id IS NOT NULL THEN
    SELECT hidden_by_staff INTO v_hidden_by_staff FROM club_trophies WHERE id = r.trophy_id FOR UPDATE;
  END IF;
  SELECT id, item_kind, news_post_id, trophy_id, taken_off_at, put_back_at INTO r
    FROM club_site_staff_requests WHERE id = p_request_id FOR UPDATE;
  IF r.put_back_at IS NOT NULL THEN RETURN 'gone'; END IF;
  -- Close the request first: the hold ends, so the post's own put back may run.
  UPDATE club_site_staff_requests SET put_back_at = now(), put_back_by_email = btrim(p_email), put_back_reason = btrim(p_reason)
   WHERE id = p_request_id;
  v_res := 'released';
  PERFORM set_config('app.club_site_staff_step', 'on', true);
  IF r.item_kind = 'news_post' AND r.news_post_id IS NOT NULL
     AND v_state IS NOT DISTINCT FROM 'taken_down' AND v_reason IS NOT DISTINCT FROM 'staff' THEN
    v_res := news_post_put_back(r.news_post_id, NULL);
    IF v_res = 'not_a_win' THEN
      UPDATE news_posts SET taken_down_reason = news_win_fails(v_event) WHERE id = r.news_post_id;
    END IF;
  ELSIF r.item_kind = 'trophy' AND r.trophy_id IS NOT NULL AND v_hidden_by_staff THEN
    UPDATE club_trophies SET state = 'on_site', hidden_by_staff = false, hidden_at = NULL, hidden_reason = NULL, hidden_by = NULL
     WHERE id = r.trophy_id;
    v_res := 'put_back';
  END IF;
  PERFORM set_config('app.club_site_staff_step', '', true);
  RETURN v_res;
END $$;
REVOKE ALL ON FUNCTION public.club_site_staff_put_back(uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.club_site_staff_put_back(uuid, text, text) TO service_role;

commit;
