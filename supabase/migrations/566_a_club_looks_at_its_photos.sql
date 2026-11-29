-- ---------------------------------------------------------------
-- Migration 566 — Club Website Stage 3, Session 3E: the club's side of the photo shelf, and our staff's take-down (Q6).
-- (Build prompt docs/projects/active/CLUB_WEBSITE_STAGE3_BUILD_PROMPT.md Session 3E; plan CLUB_WEBSITE_ENHANCEMENTS_PLAN.md §7
-- "Stage 3 Session 3E — 14 asks, RULED 2026-11-28"; drawings CLUB_WEBSITE_STAGE3E_DRAWINGS.html and the Stage 3 page's tabs 3, 6,
-- 7, 9, 10; /legal docs/agents/legal/CLUB_WEBSITE_STAGE3_PHOTO_DRAWING_REVIEW.md §12.) Builds on 559 and 563. Every photo surface
-- stays behind the photo switch (lib/club-photos-switch.ts), off on production until the new policy versions are in force.
--
-- WHAT CHANGES
--   photo_placements        taken_down_source gains 'answer': a No recorded for a player takes down every live placement of a
--                           photo that player is counted in, AS A STORED FACT (new column taken_down_answer_id names the No).
--                           ⚠ Why stored and not only computed: the rule (photo_may_show) already stops a photo the moment a
--                           counted answer is not Yes, but a later Yes would then put it back BY ITSELF, and the approved
--                           Privacy 2027-01-11 §9 says such a photo "never goes back on the website by itself" (the drawing:
--                           "It comes back only if you choose it again"). Taking the placement down makes that true for every
--                           writer, in the database, the moment the No lands. The 90-day clock starts with it (Q3).
--   photo_answers           AFTER INSERT trigger `photo_answers_no_takes_photos_down` (above). A No for a roster place, or for
--                           a tryout whose accepted roster place (same team and season, P3) is counted in a photo.
--   photos                  The sender's tick is required for a TEAM photo only. A club's own upload under no team carries the
--                           "nobody can be recognized" tick instead (MUST-FIX 5), and there is no sender to tick anything; the
--                           column was NOT NULL because, until now, only a coach could send. A team photo still needs it.
--   photo_staff_requests    NEW. Our staff's take-down (Q6, ruled Q6a–Q6f): a parent who wrote to US. Step one TELLS the club on
--                           its own Photos screen (no email: Privacy :427 "Nobody is emailed about photos … not the club"), and
--                           the 10 days count from then; step two takes the photo off after the 10th day; the urgent tick does
--                           both at once (Terms §11, "needed to protect children"). Keeps the club, the photo, the placement,
--                           the day the parent wrote, when the club was told and by whom (staff email), the reason (what was
--                           asked, never who or why — it is kept for good on the club's Story), the take-off and the put-back,
--                           and when the club settled it (kept or deleted the photo, so it leaves To look at). NEVER the
--                           parent's name or email (3E tab 4, "Not kept"). One request per placement.
--   photo_choose()          NEW, service role. The club's pick (W1): a waiting photo becomes Kept with its label, and for a team
--                           photo the WHOLE roster that season (call-ups included) is written as its subjects, with each player
--                           the club unticked marked unticked by the chooser, now. One transaction, so a pick never half-lands.
--   photo_place()           NEW, service role. Put a kept photo on its one place (a team photo on its team's page for its
--                           season; a no-team photo as the banner). F3: the slot's current photo goes back to Kept, its 12
--                           months counted from then; this photo's own placements that a coach or our staff left waiting on
--                           the club are settled with it. It refuses a photo with a counted player who isn't Yes ('held') and,
--                           for anyone but our staff's put-back, a photo we told the club about ('told'). Pass 1 calls it for
--                           "Choose it again" and Put it back; Pass 2 (3F) adds the first placing.
--   photo_staff_take_off()  NEW, service role. Step two (or the urgent tick): the placement taken down as 'platform', the 90-day
--                           clock (Q6f), the request marked — in one transaction.
--
-- RLS on, no policies, no grants to anon or authenticated (the house posture); service_role grants on the new table.
-- Re-runnable: IF NOT EXISTS, CREATE OR REPLACE, DROP … IF EXISTS before each constraint and trigger.
-- ---------------------------------------------------------------

BEGIN;

-- ── photo_placements: a No takes a photo down, and says which No ───────────────────────────────────────────────────
ALTER TABLE public.photo_placements
  ADD COLUMN IF NOT EXISTS taken_down_answer_id uuid REFERENCES public.photo_answers(id) ON DELETE SET NULL;

ALTER TABLE public.photo_placements DROP CONSTRAINT IF EXISTS photo_placements_taken_down_source_check;
ALTER TABLE public.photo_placements ADD CONSTRAINT photo_placements_taken_down_source_check
  CHECK (taken_down_source IS NULL OR taken_down_source IN ('club', 'platform', 'answer'));

ALTER TABLE public.photo_placements DROP CONSTRAINT IF EXISTS photo_placements_answer_shape;
ALTER TABLE public.photo_placements ADD CONSTRAINT photo_placements_answer_shape
  CHECK (taken_down_answer_id IS NULL OR taken_down_source = 'answer');

CREATE INDEX IF NOT EXISTS photo_placements_answer_idx ON public.photo_placements (taken_down_answer_id)
  WHERE taken_down_answer_id IS NOT NULL;

-- The guard as 559 wrote it, with taken_down_answer_id among the take-down's own columns (set once, with it; SET NULL allowed).
CREATE OR REPLACE FUNCTION public.photo_placements_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE p record;
  c_free constant text[] := ARRAY['chosen_by', 'taken_down_by', 'taken_down_at', 'taken_down_source', 'taken_down_answer_id',
    'taken_off_by', 'taken_off_at'];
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
    ELSE
      IF p.team_id IS NOT NULL OR p.no_one_recognizable_at IS NULL THEN
        RAISE EXCEPTION 'photo_placements: only a no-team photo may be the banner' USING ERRCODE = 'check_violation';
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
         OR NOT photo_kept_or_cleared(OLD.taken_down_answer_id, NEW.taken_down_answer_id)))
     OR (OLD.taken_down_at IS NULL AND NEW.taken_down_at IS NULL AND NEW.taken_down_answer_id IS NOT NULL)
     OR (OLD.taken_off_at IS NOT NULL AND (NEW.taken_off_at IS DISTINCT FROM OLD.taken_off_at
         OR NOT photo_kept_or_cleared(OLD.taken_off_by, NEW.taken_off_by))) THEN
    RAISE EXCEPTION 'photo_placements: a placement is only taken down or taken off, once' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.photo_placements_guard() FROM PUBLIC, anon, authenticated;

-- ── A No takes the photos it holds down (Q3; "a club-recorded No … hides at once", and it never comes back by itself) ─
CREATE OR REPLACE FUNCTION public.photo_answers_no_takes_photos_down() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v_held uuid[]; v_down uuid[];
BEGIN
  -- The roster places this No speaks for: the place itself, or the place a tryout led to on the same team and season (P3).
  -- The photos they are counted in.
  WITH places AS (
    SELECT NEW.roster_player_id AS id WHERE NEW.roster_player_id IS NOT NULL
    UNION
    SELECT rp.id FROM rep_roster_players rp
      JOIN rep_tryout_registrations tr ON tr.id = rp.tryout_registration_id
                                       AND tr.team_id = rp.team_id AND tr.program_year_id = rp.program_year_id
     WHERE NEW.tryout_registration_id IS NOT NULL AND tr.id = NEW.tryout_registration_id
  )
  SELECT array_agg(DISTINCT s.photo_id) INTO v_held
    FROM photo_subjects s JOIN places ON places.id = s.roster_player_id
   WHERE s.unticked_at IS NULL AND s.org_id = NEW.org_id;
  IF v_held IS NULL THEN RETURN NULL; END IF;
  -- The one lock order (photo, then its placements), as photo_place and photo_staff_take_off take them (/db, 3E).
  PERFORM 1 FROM photos WHERE id = ANY (v_held) ORDER BY id FOR UPDATE;
  WITH down AS (
    UPDATE photo_placements pl
       SET taken_down_at = now(), taken_down_source = 'answer', taken_down_by = NEW.recorded_by_user_id,
           taken_down_answer_id = NEW.id
     WHERE pl.photo_id = ANY (v_held) AND pl.taken_down_at IS NULL AND pl.taken_off_at IS NULL
    RETURNING pl.photo_id
  )
  SELECT array_agg(DISTINCT photo_id) INTO v_down FROM down;
  -- Privacy 2027-01-11 §9: a photo taken off because a family said no is deleted 90 days after that no (the clear-out, 3F).
  -- Never later than a clock already running.
  IF v_down IS NOT NULL THEN
    UPDATE photos SET clear_after = LEAST(clear_after, now() + interval '90 days')
     WHERE id = ANY (v_down) AND state = 'kept';
  END IF;
  RETURN NULL; -- an AFTER trigger
END $$;
REVOKE ALL ON FUNCTION public.photo_answers_no_takes_photos_down() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS photo_answers_no_takes_photos_down ON public.photo_answers;
CREATE TRIGGER photo_answers_no_takes_photos_down AFTER INSERT ON public.photo_answers
  FOR EACH ROW WHEN (NEW.answer = 'no') EXECUTE FUNCTION public.photo_answers_no_takes_photos_down();

-- ── photos: the sender's tick is a team photo's ────────────────────────────────────────────────────────────────────
ALTER TABLE public.photos ALTER COLUMN sender_tick_at DROP NOT NULL;
ALTER TABLE public.photos ALTER COLUMN sender_tick_version DROP NOT NULL;
ALTER TABLE public.photos DROP CONSTRAINT IF EXISTS photos_team_photo_has_sender_tick;
ALTER TABLE public.photos ADD CONSTRAINT photos_team_photo_has_sender_tick
  CHECK (team_id IS NULL OR (sender_tick_at IS NOT NULL AND sender_tick_version IS NOT NULL));
ALTER TABLE public.photos DROP CONSTRAINT IF EXISTS photos_sender_tick_together;
ALTER TABLE public.photos ADD CONSTRAINT photos_sender_tick_together
  CHECK ((sender_tick_at IS NULL) = (sender_tick_version IS NULL));

-- ── photo_staff_requests (Q6) ──────────────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.photo_staff_requests (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id              uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  photo_id            uuid NOT NULL REFERENCES public.photos(id) ON DELETE CASCADE,
  placement_id        uuid NOT NULL UNIQUE REFERENCES public.photo_placements(id) ON DELETE CASCADE,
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
  club_settled_at     timestamptz,
  club_settled_by     uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  CONSTRAINT photo_staff_requests_taken_off_shape CHECK (
    (taken_off_at IS NULL) = (taken_off_by_email IS NULL) AND (taken_off_at IS NULL) = (taken_off_reason IS NULL)),
  CONSTRAINT photo_staff_requests_put_back_shape CHECK (
    (put_back_at IS NULL) = (put_back_by_email IS NULL) AND (put_back_at IS NULL) = (put_back_reason IS NULL)
    AND (put_back_at IS NULL OR taken_off_at IS NOT NULL)),
  CONSTRAINT photo_staff_requests_urgent_is_taken_off CHECK (NOT urgent OR taken_off_at IS NOT NULL),
  CONSTRAINT photo_staff_requests_settled_shape CHECK (club_settled_by IS NULL OR club_settled_at IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS photo_staff_requests_org_idx ON public.photo_staff_requests (org_id, told_at);
CREATE INDEX IF NOT EXISTS photo_staff_requests_photo_idx ON public.photo_staff_requests (photo_id);
CREATE INDEX IF NOT EXISTS photo_staff_requests_settled_by_idx ON public.photo_staff_requests (club_settled_by)
  WHERE club_settled_by IS NOT NULL;

-- A record: what was told is frozen; the take-off, the put-back and the club's settling are each written once.
CREATE OR REPLACE FUNCTION public.photo_staff_requests_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  c_off constant text[] := ARRAY['taken_off_at', 'taken_off_by_email', 'taken_off_reason', 'urgent'];
  c_back constant text[] := ARRAY['put_back_at', 'put_back_by_email', 'put_back_reason'];
  c_settled constant text[] := ARRAY['club_settled_at', 'club_settled_by'];
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF (SELECT org_id FROM photo_placements WHERE id = NEW.placement_id AND photo_id = NEW.photo_id) IS DISTINCT FROM NEW.org_id THEN
      RAISE EXCEPTION 'photo_staff_requests: the placement is not this club''s photo' USING ERRCODE = 'check_violation';
    END IF;
    -- A request starts as step one only: the take-off, the put-back and the club's settling come later, each once.
    IF NEW.urgent OR NEW.taken_off_at IS NOT NULL OR NEW.put_back_at IS NOT NULL OR NEW.club_settled_at IS NOT NULL THEN
      RAISE EXCEPTION 'photo_staff_requests: a request starts open' USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
  END IF;
  IF (to_jsonb(NEW) - c_off - c_back - c_settled) IS DISTINCT FROM (to_jsonb(OLD) - c_off - c_back - c_settled)
     OR (OLD.taken_off_at IS NOT NULL AND (to_jsonb(NEW) -> 'taken_off_at', to_jsonb(NEW) -> 'taken_off_by_email',
         to_jsonb(NEW) -> 'taken_off_reason', to_jsonb(NEW) -> 'urgent')
         IS DISTINCT FROM (to_jsonb(OLD) -> 'taken_off_at', to_jsonb(OLD) -> 'taken_off_by_email',
         to_jsonb(OLD) -> 'taken_off_reason', to_jsonb(OLD) -> 'urgent'))
     OR (OLD.taken_off_at IS NULL AND NEW.urgent AND NOT OLD.urgent AND NEW.taken_off_at IS NULL)
     OR (OLD.put_back_at IS NOT NULL AND (to_jsonb(NEW) -> 'put_back_at', to_jsonb(NEW) -> 'put_back_by_email',
         to_jsonb(NEW) -> 'put_back_reason')
         IS DISTINCT FROM (to_jsonb(OLD) -> 'put_back_at', to_jsonb(OLD) -> 'put_back_by_email', to_jsonb(OLD) -> 'put_back_reason'))
     OR (OLD.club_settled_at IS NOT NULL AND (NEW.club_settled_at IS DISTINCT FROM OLD.club_settled_at
         OR NOT photo_kept_or_cleared(OLD.club_settled_by, NEW.club_settled_by))) THEN
    RAISE EXCEPTION 'photo_staff_requests: a request is a record; each step is written once' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.photo_staff_requests_guard() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS photo_staff_requests_guard ON public.photo_staff_requests;
CREATE TRIGGER photo_staff_requests_guard BEFORE INSERT OR UPDATE ON public.photo_staff_requests
  FOR EACH ROW EXECUTE FUNCTION public.photo_staff_requests_guard();

-- ── photo_choose(): the club's pick (W1) ───────────────────────────────────────────────────────────────────────────
-- 'chosen', or 'gone' when the photo is not this club's or no longer waiting (another tab chose or passed it first).
CREATE OR REPLACE FUNCTION public.photo_choose(p_org_id uuid, p_photo_id uuid, p_user_id uuid, p_label text, p_unticked uuid[])
RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE p record;
BEGIN
  SELECT id, team_id, program_year_id, state INTO p FROM photos WHERE id = p_photo_id AND org_id = p_org_id FOR UPDATE;
  IF NOT FOUND OR p.state <> 'waiting' THEN RETURN 'gone'; END IF;
  UPDATE photos SET state = 'kept', label = p_label, decided_by = p_user_id, decided_at = now() WHERE id = p_photo_id;
  IF p.team_id IS NOT NULL THEN
    -- The whole team that season counts, call-ups included (W1); an inactive place is no longer on the team.
    INSERT INTO photo_subjects (photo_id, org_id, roster_player_id, added_by)
    SELECT p_photo_id, p_org_id, rp.id, p_user_id FROM rep_roster_players rp
     WHERE rp.team_id = p.team_id AND rp.program_year_id = p.program_year_id AND rp.status IN ('active', 'callup')
       AND NOT EXISTS (SELECT 1 FROM photo_subjects s WHERE s.photo_id = p_photo_id AND s.roster_player_id = rp.id AND s.unticked_at IS NULL);
    -- Every untick keeps who and when.
    UPDATE photo_subjects SET unticked_at = now(), unticked_by = p_user_id
     WHERE photo_id = p_photo_id AND unticked_at IS NULL AND roster_player_id = ANY (COALESCE(p_unticked, '{}'::uuid[]));
  END IF;
  RETURN 'chosen';
END $$;
REVOKE ALL ON FUNCTION public.photo_choose(uuid, uuid, uuid, text, uuid[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.photo_choose(uuid, uuid, uuid, text, uuid[]) TO service_role;

-- ── photo_place(): put a kept photo on its one place (F3) ──────────────────────────────────────────────────────────
-- The ONE door onto a page, for the club's Choose it again, our staff's put-back and 3F's first placing. It answers:
--   'placed'
--   'gone'  the photo is not this club's or not kept
--   'told'  our staff told the club a parent asked for it to come down: it never goes back by the club's hand (owner
--           2026-11-28). Only our own put-back (p_staff) passes, and once put back the club is free again.
--   'held'  a counted player's answer is not Yes. A held photo is never placed (/review 3E): placed, it would show BY ITSELF
--           on a later Yes (Privacy 2027-01-11 §9: "it never goes back on the website by itself"), would lose its 90-day
--           clock with the No still standing, and would push the photo that is showing off the page. Staff are held too.
DROP FUNCTION IF EXISTS public.photo_place(uuid, uuid, uuid);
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
  -- The same test photo_may_show makes of a team photo's players (a No committed after this waits on the lock, then takes
  -- the new placement down).
  IF p.team_id IS NOT NULL
     AND (NOT EXISTS (SELECT 1 FROM photo_subjects s WHERE s.photo_id = p_photo_id AND s.unticked_at IS NULL)
          OR EXISTS (SELECT 1 FROM photo_subjects s
                      WHERE s.photo_id = p_photo_id AND s.unticked_at IS NULL
                        AND (s.roster_player_id IS NULL OR photo_effective_answer(s.roster_player_id) IS DISTINCT FROM 'yes'))) THEN
    RETURN 'held';
  END IF;
  -- The slot's photo now goes back to Kept; this photo's own placements still waiting on the club are settled with it.
  WITH off AS (
    UPDATE photo_placements pl SET taken_down_at = now(), taken_down_source = 'club', taken_down_by = p_user_id
     WHERE pl.org_id = p_org_id AND pl.taken_down_at IS NULL
       AND (pl.photo_id = p_photo_id
            OR (pl.taken_off_at IS NULL AND pl.place = v_place
                AND (v_place = 'banner' OR (pl.team_id = p.team_id AND pl.program_year_id = p.program_year_id))))
    RETURNING pl.photo_id
  )
  -- The replaced photo stopped showing now: its 12 months count from now ("sent or last shown, whichever is later").
  UPDATE photos SET clear_after = GREATEST(clear_after, now() + interval '12 months')
   WHERE id IN (SELECT photo_id FROM off) AND id <> p_photo_id AND state = 'kept';
  INSERT INTO photo_placements (photo_id, org_id, place, chosen_by) VALUES (p_photo_id, p_org_id, v_place, p_user_id);
  -- A photo on a page never clears; when it comes off, 12 months count from then (the take-down moves it again).
  UPDATE photos SET clear_after = GREATEST(clear_after, now() + interval '12 months') WHERE id = p_photo_id;
  RETURN 'placed';
END $$;
REVOKE ALL ON FUNCTION public.photo_place(uuid, uuid, uuid, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.photo_place(uuid, uuid, uuid, boolean) TO service_role;

-- ── photo_staff_take_off(): step two, or the urgent tick (Q6b, Q6c, Q6f) ───────────────────────────────────────────
-- 'taken_off', 'already_off' (the club took it down, or it is no longer live), or 'gone' (no such open request).
CREATE OR REPLACE FUNCTION public.photo_staff_take_off(p_request_id uuid, p_user_id uuid, p_email text, p_reason text, p_urgent boolean)
RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE r record; v_n integer;
BEGIN
  SELECT id, photo_id, placement_id, taken_off_at INTO r FROM photo_staff_requests WHERE id = p_request_id FOR UPDATE;
  IF NOT FOUND OR r.taken_off_at IS NOT NULL THEN RETURN 'gone'; END IF;
  -- The one lock order: the photo, then its placement (/db, 3E).
  PERFORM 1 FROM photos WHERE id = r.photo_id FOR UPDATE;
  UPDATE photo_placements SET taken_down_at = now(), taken_down_source = 'platform', taken_down_by = p_user_id
   WHERE id = r.placement_id AND taken_down_at IS NULL AND taken_off_at IS NULL;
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

ALTER TABLE public.photo_staff_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.photo_staff_requests FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.photo_staff_requests TO service_role;

COMMENT ON TABLE public.photo_staff_requests IS
  'Our staff''s take-down of a club photo (Q6, Club Website Stage 3, mig 566): a parent wrote to FieldLogicHQ. Step one tells the club on its Photos screen (never by email) and starts 10 days; step two (after the 10th day) or the urgent tick takes the placement down as ''platform''. Keeps the club, photo, placement, the day the parent wrote, who in our staff and when, the reasons (what was asked, never who or why), the put-back, and when the club settled it. Never the parent''s name or email. One request per placement.';
COMMENT ON COLUMN public.photos.clear_after IS
  'When the clear-out (Session 3F) may delete the photo: 12 months after it was sent or last shown, whichever is later (moved on when it stops showing; a photo on a page never clears). A recorded No that takes it down, and our staff''s take-off, bring it forward to 90 days from then (mig 566, never later than it was).';
COMMENT ON TABLE public.photo_placements IS
  'Where a kept photo shows: team_page (team + season copied from the photo; one live per team and season) or banner (a no-team photo; one live per club). Made only through photo_place. Taken down by the club, our staff or a recorded No (taken_down_source), or taken off by a coach, once each; putting a photo back is a new row.';
COMMENT ON COLUMN public.photo_placements.taken_down_answer_id IS
  'The No that took this placement down (taken_down_source = ''answer'', mig 566), so the club''s callout can name the player and the date. SET NULL if the answer''s subject is deleted.';

COMMIT;
