-- ---------------------------------------------------------------
-- 579_a_replaced_photo_says_it_was_replaced.sql — Club Website Stage 3, walk §601 call 1 (ruled 1A 2026-11-30).
-- Behind the photo switch (off on production).
--
-- WHY. photo_place() records the photo it moves out of a slot as taken down by the 'club', so that photo's window read
-- "the club took it down", with a line about social media posts, as if someone had pulled it for a reason. It was replaced.
--
--   1. photo_placements   taken_down_source gains 'replaced': another photo took this one's place.
--   2. photo_place()      Redefined from 573, one change: ANOTHER photo's placement moved out of the slot is 'replaced';
--                         the placed photo's own placements still waiting on the club stay 'club'.
--
-- The clock is unchanged: photo_placements_clock gives 'replaced' the 12 months it gives any take-down that isn't a
-- family's No or our staff's. Rows already written as 'club' are left as they are (no photo exists on production).
--
-- Needs 559, 566 and 573. Applied to dev only. Production: MANUAL_PROD_STEPS.json, after 573 and before the code.
-- Re-runnable.
-- ---------------------------------------------------------------

-- ── 1. replaced is its own way off a page ──────────────────────────────────────────────────────────────────────────
ALTER TABLE public.photo_placements DROP CONSTRAINT IF EXISTS photo_placements_taken_down_source_check;
ALTER TABLE public.photo_placements ADD CONSTRAINT photo_placements_taken_down_source_check
  CHECK (taken_down_source IS NULL OR taken_down_source IN ('club', 'platform', 'answer', 'season', 'replaced'));

-- ── 2. photo_place(): 573's body, the moved-out photo recorded as replaced ─────────────────────────────────────────
-- 'placed', 'gone', 'told', 'held', 'past', as 573 wrote them.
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
  -- The slot's photo now goes back to Kept, recorded as replaced (mig 579); this photo's own placements still waiting on
  -- the club are settled with it, as the club's.
  WITH off AS (
    UPDATE photo_placements pl SET taken_down_at = now(), taken_down_by = p_user_id,
           taken_down_source = CASE WHEN pl.photo_id = p_photo_id THEN 'club' ELSE 'replaced' END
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

COMMENT ON COLUMN public.photo_placements.taken_down_source IS
  'Who or what took it off: club, platform (our staff), answer (a recorded No), season (mig 573: the season ended or the team was archived, so no page shows it) or replaced (mig 579: another photo took its place).';
