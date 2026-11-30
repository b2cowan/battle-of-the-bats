-- ---------------------------------------------------------------
-- 573_a_photo_that_comes_off_gets_its_full_time.sql — Club Website Stage 3, the Session 3F close (/review).
-- Owner rulings 2026-11-30: "1A · 2A · 3A · 4A" (4A is code only). Behind the photo switch (off on production).
--
-- WHY. The clear-out (571, lib/club-photos-sweep.ts) deletes a photo whose clear_after has passed and that is on no page. A
-- placed photo's clock is set when it is placed and nothing moves it while it shows, and mig 566 pulled it to
-- LEAST(clear_after, now() + 90 days) on a family's No or our staff's take-off. A photo on a page for over a year was therefore
-- deleted the SAME NIGHT as the No (after 10 or 11 months, early), though Privacy 2027-01-11 §9 gives 90 days. A club's or
-- coach's take-down set the new 12 months in a second statement of its own, which could fail or lose a race with the clear-out.
--
--   1. photo_placements_clock   NEW trigger: when a live placement stops being live, the photo's clock is set IN THE SAME
--                               STATEMENT. A family's No or our staff's take-off: 90 days from now (not "no later than").
--                               Anything else (the club, a coach, a replacement, a season ending): 12 months from now, never
--                               earlier than it already was. 566's own LEAST statements now agree with it and stay.
--   2. photo_placements         taken_down_source gains 'season' (3A): a team photo no page can show any more.
--   3. photo_team_pages_follow_the_season(team)  NEW. Takes down every live team-page placement of a season that has CLOSED
--                               (completed or archived), or any at all when the team is archived. Fired by triggers when a
--                               season changes status and when a team is archived; run once here for what is already stale. The
--                               photo is back in Photos; its 12 months start then (step 1). ⚠ NOT on a new season's INSERT: a
--                               roll inserts the new season first and deletes it again if it fails, closing the old one last,
--                               so a photo taken down on the insert would be lost by a roll that said nothing changed.
--   4. photo_place()            Redefined from 566, one refusal added: 'past' — a team photo whose season is not the team's
--                               WORKING one (the newest-created draft or active: lib/season-live.ts liveSeasonOf, which the
--                               public team page reads), or an archived team's, has no page to go on. Our staff's put-back
--                               meets it too. It holds the season row while it places, so a close can't slip between.
--   5. photo_answers_no_takes_photos_down()  Redefined from 566 (2A): a No the CLUB records also reaches the team-and-season
--                               photos that counted the same child through a roster place that has since been removed.
--   6. photo_record_written_no()  Redefined from 572 (2A): the written No for a child also takes down every live photo that
--                               counted them through a removed roster place, any team and season. Answers gain "took_down".
--   7. photo_subjects_follow_the_place  NEW trigger on rep_roster_players: a place re-pointed to another child (a split, a
--                               join) takes its photos' child with it, so a removed place is never named as someone else.
--
-- ⚠ One lock order stays "the photo, then its placements" inside the functions. A club's or coach's take-down updates the
--   placement first and the trigger then touches the photo: against a No, or a season closing, on the same photo in the same
--   instant, Postgres would abort one of the two (nothing half-written; pressing again works).
-- ⚠ A child whose ONLY roster place was removed still has no place to record an answer on, and the written No cannot find them.
--
-- Needs 559, 563, 566 and 572. Applied to dev only. Production: MANUAL_PROD_STEPS.json, after 572 and before the code.
-- Re-runnable.
-- ---------------------------------------------------------------

-- ── 2. a season ending is its own way off a page ───────────────────────────────────────────────────────────────────
ALTER TABLE public.photo_placements DROP CONSTRAINT IF EXISTS photo_placements_taken_down_source_check;
ALTER TABLE public.photo_placements ADD CONSTRAINT photo_placements_taken_down_source_check
  CHECK (taken_down_source IS NULL OR taken_down_source IN ('club', 'platform', 'answer', 'season'));

-- ── 1. the clock moves with the placement ──────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.photo_placements_clock() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  -- A club's Delete takes a live photo off with 'club': its row (the sender reads "Removed by the club") keeps 12 months too.
  UPDATE photos
     SET clear_after = CASE WHEN NEW.taken_down_source IN ('answer', 'platform')
                            THEN now() + interval '90 days'
                            ELSE GREATEST(clear_after, now() + interval '12 months') END
   WHERE id = NEW.photo_id;
  RETURN NULL; -- an AFTER trigger
END $$;
REVOKE ALL ON FUNCTION public.photo_placements_clock() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS photo_placements_clock ON public.photo_placements;
CREATE TRIGGER photo_placements_clock AFTER UPDATE ON public.photo_placements
  FOR EACH ROW WHEN (OLD.taken_down_at IS NULL AND OLD.taken_off_at IS NULL
                     AND (NEW.taken_down_at IS NOT NULL OR NEW.taken_off_at IS NOT NULL))
  EXECUTE FUNCTION public.photo_placements_clock();

-- ── 3. a team page shows the working season only; a closed season or an archived team gives its photo back ───────────
-- Can this team's page show this season's photo? The team is not archived and the season is its newest-created open one.
CREATE OR REPLACE FUNCTION public.photo_team_page_open(p_team_id uuid, p_program_year_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT COALESCE((
    SELECT p_program_year_id = (SELECT y.id FROM rep_program_years y
                                 WHERE y.team_id = t.id AND y.status IN ('draft', 'active')
                                 ORDER BY y.created_at DESC LIMIT 1)
      FROM rep_teams t WHERE t.id = p_team_id AND COALESCE(t.is_archived, false) = false), false)
$$;
REVOKE ALL ON FUNCTION public.photo_team_page_open(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.photo_team_page_open(uuid, uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.photo_team_pages_follow_the_season(p_team_id uuid) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v_photos uuid[]; n integer;
BEGIN
  SELECT array_agg(pl.photo_id) INTO v_photos FROM photo_placements pl
    JOIN rep_program_years y ON y.id = pl.program_year_id
    JOIN rep_teams t ON t.id = pl.team_id
   WHERE pl.team_id = p_team_id AND pl.place = 'team_page' AND pl.taken_down_at IS NULL AND pl.taken_off_at IS NULL
     AND (t.is_archived IS TRUE OR y.status NOT IN ('draft', 'active'));
  -- Most teams have no photo on a page: a season change then costs this one read.
  IF v_photos IS NULL THEN RETURN 0; END IF;
  PERFORM 1 FROM photos WHERE id = ANY (v_photos) ORDER BY id FOR UPDATE;
  UPDATE photo_placements SET taken_down_at = now(), taken_down_source = 'season'
   WHERE team_id = p_team_id AND photo_id = ANY (v_photos) AND taken_down_at IS NULL AND taken_off_at IS NULL;
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END $$;
REVOKE ALL ON FUNCTION public.photo_team_pages_follow_the_season(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.photo_team_pages_follow_the_season(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.photo_season_changed() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  IF TG_TABLE_NAME = 'rep_teams' THEN
    PERFORM photo_team_pages_follow_the_season(NEW.id);
  ELSE
    PERFORM photo_team_pages_follow_the_season(NEW.team_id);
  END IF;
  RETURN NULL; -- an AFTER trigger
END $$;
REVOKE ALL ON FUNCTION public.photo_season_changed() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS photo_season_changed ON public.rep_program_years;
CREATE TRIGGER photo_season_changed AFTER UPDATE OF status ON public.rep_program_years
  FOR EACH ROW WHEN (NEW.status IS DISTINCT FROM OLD.status) EXECUTE FUNCTION public.photo_season_changed();
DROP TRIGGER IF EXISTS photo_team_archived ON public.rep_teams;
CREATE TRIGGER photo_team_archived AFTER UPDATE OF is_archived ON public.rep_teams
  FOR EACH ROW WHEN (NEW.is_archived IS TRUE AND OLD.is_archived IS DISTINCT FROM TRUE)
  EXECUTE FUNCTION public.photo_season_changed();

-- What is already stale.
SELECT public.photo_team_pages_follow_the_season(team_id)
  FROM (SELECT DISTINCT team_id FROM public.photo_placements
         WHERE place = 'team_page' AND taken_down_at IS NULL AND taken_off_at IS NULL) AS live;

-- ── 4. photo_place(): 566's body, plus the 'past' refusal ──────────────────────────────────────────────────────────
-- 'placed', 'gone', 'told', 'held' as 566 wrote them; 'past' = a team photo whose season no page shows.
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
  -- A photo on a page never clears; when it comes off, its clock is set then (photo_placements_clock).
  UPDATE photos SET clear_after = GREATEST(clear_after, now() + interval '12 months') WHERE id = p_photo_id;
  RETURN 'placed';
END $$;
REVOKE ALL ON FUNCTION public.photo_place(uuid, uuid, uuid, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.photo_place(uuid, uuid, uuid, boolean) TO service_role;

-- ── 5. a No the club records reaches a removed place of the same team and season ───────────────────────────────────
CREATE OR REPLACE FUNCTION public.photo_answers_no_takes_photos_down() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v_held uuid[];
BEGIN
  -- The roster places this No speaks for: the place itself, or the place a tryout led to on the same team and season (P3).
  -- The photos they are counted in, and (a club's No) the photos of that team and season that counted the same child through a
  -- place since removed.
  WITH places AS (
    SELECT NEW.roster_player_id AS id WHERE NEW.roster_player_id IS NOT NULL
    UNION
    SELECT rp.id FROM rep_roster_players rp
      JOIN rep_tryout_registrations tr ON tr.id = rp.tryout_registration_id
                                       AND tr.team_id = rp.team_id AND tr.program_year_id = rp.program_year_id
     WHERE NEW.tryout_registration_id IS NOT NULL AND tr.id = NEW.tryout_registration_id
  ), counted AS (
    SELECT s.photo_id FROM photo_subjects s JOIN places ON places.id = s.roster_player_id
     WHERE s.unticked_at IS NULL AND s.org_id = NEW.org_id
    UNION
    SELECT s.photo_id FROM places
      JOIN rep_roster_players rp ON rp.id = places.id
      JOIN photo_subjects s ON s.child_id = rp.child_id AND s.roster_player_id IS NULL
      JOIN photos ph ON ph.id = s.photo_id AND ph.team_id = rp.team_id AND ph.program_year_id = rp.program_year_id
     WHERE NEW.recorded_by_kind = 'club' AND s.unticked_at IS NULL AND s.org_id = NEW.org_id
  )
  SELECT array_agg(DISTINCT photo_id) INTO v_held FROM counted;
  IF v_held IS NULL THEN RETURN NULL; END IF;
  -- The one lock order (photo, then its placements), as photo_place and photo_staff_take_off take them (/db, 3E).
  PERFORM 1 FROM photos WHERE id = ANY (v_held) ORDER BY id FOR UPDATE;
  -- The 90 days from this No are set with the placement (photo_placements_clock).
  UPDATE photo_placements pl
     SET taken_down_at = now(), taken_down_source = 'answer', taken_down_by = NEW.recorded_by_user_id,
         taken_down_answer_id = NEW.id
   WHERE pl.photo_id = ANY (v_held) AND pl.taken_down_at IS NULL AND pl.taken_off_at IS NULL;
  RETURN NULL; -- an AFTER trigger
END $$;
REVOKE ALL ON FUNCTION public.photo_answers_no_takes_photos_down() FROM PUBLIC, anon, authenticated;

-- ── 6. the written No for a child also reaches their removed places ────────────────────────────────────────────────
-- Answers {"places": n, "answer_ids": [...], "took_down": photos this call took off a page}, or NULL when the child has no rep
-- roster place with this club.
CREATE OR REPLACE FUNCTION public.photo_record_written_no(
  p_org_id uuid, p_child_id uuid, p_user_id uuid, p_guardian_name text, p_guardian_email text, p_written_on date,
  p_words_version text, p_words_shown text
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v_places uuid[]; v_ids uuid[] := '{}'; v_id uuid; v_place uuid; v_removed uuid[]; v_photos uuid[]; v_no uuid; v_down integer;
BEGIN
  SELECT array_agg(rp.id ORDER BY rp.id) INTO v_places FROM rep_roster_players rp
   WHERE rp.org_id = p_org_id AND rp.child_id = p_child_id;
  IF v_places IS NULL THEN RETURN NULL; END IF;
  -- Photos that counted this child through a roster place since removed: no place answers for them.
  SELECT array_agg(DISTINCT s.photo_id) INTO v_removed FROM photo_subjects s
   WHERE s.org_id = p_org_id AND s.child_id = p_child_id AND s.roster_player_id IS NULL AND s.unticked_at IS NULL;
  -- Lock every photo this No reaches, in id order, before the trigger locks them one insert at a time.
  SELECT array_agg(id) INTO v_photos FROM (
    SELECT id FROM photos WHERE id IN (
      SELECT s.photo_id FROM photo_subjects s WHERE s.org_id = p_org_id AND s.roster_player_id = ANY (v_places)
      UNION SELECT unnest(v_removed)
    ) ORDER BY id FOR UPDATE
  ) AS locked;
  FOREACH v_place IN ARRAY v_places LOOP
    CONTINUE WHEN photo_effective_answer(v_place) = 'no';
    INSERT INTO photo_answers (org_id, roster_player_id, answer, words_version, words_shown, recorded_by_kind,
                               recorded_by_user_id, written_guardian_name, written_on, guardian_email)
    VALUES (p_org_id, v_place, 'no', p_words_version, p_words_shown, 'club', p_user_id, p_guardian_name, p_written_on,
            NULLIF(btrim(COALESCE(p_guardian_email, '')), ''))
    RETURNING id INTO v_id;
    v_ids := v_ids || v_id;
  END LOOP;
  IF v_removed IS NOT NULL THEN
    -- The No these take-downs name: one written now, else the child's latest on file (every place is No by this point).
    SELECT a.id INTO v_no FROM photo_answers a
     WHERE a.org_id = p_org_id AND a.answer = 'no'
       AND (a.roster_player_id = ANY (v_places)
            OR a.tryout_registration_id IN (SELECT tryout_registration_id FROM rep_roster_players WHERE id = ANY (v_places)))
     ORDER BY (a.id = ANY (v_ids)) DESC, a.seq DESC LIMIT 1;
    UPDATE photo_placements
       SET taken_down_at = now(), taken_down_source = 'answer', taken_down_by = p_user_id, taken_down_answer_id = v_no
     WHERE photo_id = ANY (v_removed) AND org_id = p_org_id AND taken_down_at IS NULL AND taken_off_at IS NULL;
  END IF;
  -- Everything this call took down carries this transaction's time.
  SELECT count(DISTINCT photo_id) INTO v_down FROM photo_placements
   WHERE org_id = p_org_id AND photo_id = ANY (v_photos) AND taken_down_source = 'answer' AND taken_down_at = now();
  RETURN jsonb_build_object('places', array_length(v_places, 1), 'answer_ids', to_jsonb(v_ids), 'took_down', v_down);
END $$;
REVOKE ALL ON FUNCTION public.photo_record_written_no(uuid, uuid, uuid, text, text, date, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.photo_record_written_no(uuid, uuid, uuid, text, text, date, text, text) TO service_role;

-- ── 7. a re-pointed roster place takes its photos' child with it ───────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.photo_subjects_follow_the_place() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  UPDATE photo_subjects SET child_id = NEW.child_id
   WHERE roster_player_id = NEW.id AND child_id IS DISTINCT FROM NEW.child_id;
  RETURN NULL; -- an AFTER trigger
END $$;
REVOKE ALL ON FUNCTION public.photo_subjects_follow_the_place() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS photo_subjects_follow_the_place ON public.rep_roster_players;
CREATE TRIGGER photo_subjects_follow_the_place AFTER UPDATE OF child_id ON public.rep_roster_players
  FOR EACH ROW WHEN (NEW.child_id IS DISTINCT FROM OLD.child_id)
  EXECUTE FUNCTION public.photo_subjects_follow_the_place();

COMMENT ON COLUMN public.photo_placements.taken_down_source IS
  'Who took it off: club, platform (our staff), answer (a recorded No) or season (mig 573: the season ended or the team was archived, so no page shows it).';
