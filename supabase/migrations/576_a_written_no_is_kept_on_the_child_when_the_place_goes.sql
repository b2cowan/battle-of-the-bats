-- ---------------------------------------------------------------
-- 576_a_written_no_is_kept_on_the_child_when_the_place_goes.sql — Club Website Stage 3, item 4h: a written No for a child no
-- roster lists. (Build prompt docs/projects/active/CLUB_WEBSITE_STAGE3_BUILD_PROMPT.md "Session 4h"; drawing
-- docs/projects/active/CLUB_WEBSITE_STAGE3_4H_DRAWINGS.html tabs 3–5, https://claude.ai/artifact/Tuc1gkNZJuk2rtTmEJuEub; owner
-- ruled 2026-11-30 N1–N4 and L1 all A, "i agree with your recommendations"; plan §7.) Behind the photo switch (off on production).
--
-- WHY. Every step of the written No started from a rep roster place, so a child whose only place was removed while a photo still
-- counted them could not have one recorded (Privacy 2027-01-11 §5 says an owner or admin can), and a club-recorded No on a
-- call-up's place was DELETED with the place when the coach removed the call-up (photo_answers.roster_player_id cascades), after
-- which the untick warning said "no answer on file" about a child whose family had said No.
--
-- WHAT CHANGES
--   photo_answers.child_id     NEW, a fourth subject: FK → org_children ON DELETE CASCADE (N4: deleted with the child's record).
--                              photo_answers_one_subject is now one of FOUR. A child row is club-recorded, written (559's check)
--                              and only ever 'no' (photo_answers_child_is_a_club_no). It covers only the photos whose subject
--                              has that child and NO roster place (N2); photo_effective_answer never reads it, so it is never a
--                              season's answer and a new team place starts blank.
--   photo_answers_append_only()  Redefined: one more update let through, org_children_join's move of an absorbed child's rows
--                              (the two transaction-local settings 572 introduced).
--   photo_answers_subject_in_club()  Redefined from 559: a child row's child is the club's.
--   photo_answers_no_takes_photos_down()  Redefined from 573: a child row takes down every live placement of a photo still
--                              counting that child through a removed place.
--   photo_answers_follow_the_child  NEW BEFORE DELETE trigger on rep_roster_players (N3): when the place's own latest answer is a
--                              club No and the child is counted in a photo through that place, the No is copied onto a child
--                              row (name, email, date, words, who, when) before the cascade, and the placements the place's No
--                              took down name the copy. A place from the same team-and-season's tryout copies nothing: its
--                              answers live on the tryout (559). Nothing changes for the coach; the Remove never refuses.
--   photo_placements_guard()   Redefined from 566: taken_down_answer_id may also move from a place's No to its copy, under the
--                              trigger's own two transaction-local settings, and nowhere else.
--   photo_record_written_no()  Redefined from 573: no early return without places; the photos still counting the child through a
--                              removed place are taken down naming the CHILD row (written now, or the child's latest on file).
--                              Same lock order as 573. Answers "places" as a number (0 for a child with none) and "child_no".
--   photo_child_nos_tidy(org)  NEW (N4): deletes a child row once no photo that isn't deleted still has a subject with that child
--                              and no place. The nightly clear-out (all clubs) and the club's photo Delete call it.
--   org_children_join()        Re-created from 572's body, plus one step: the absorbed child's photo_answers rows follow the kept
--                              child (tests/unit/family-availability-session4.test.ts: every table with a child FK is moved).
--
-- ⚠ Lock order. Every take-down of a LIVE placement still locks "the photo, then its placements", photos in id order (the copy's
--   insert fires the take-down trigger, which does). The copy's re-naming touches only placements already taken down, without
--   their photo: no clock trigger fires on them and photo_place / take-offs never update a taken-down row, so it needs no photo
--   lock (/review 4h). Rare aborts that pressing again settles (nothing half-written): a coach's Remove against a No on the same
--   photo, and a coach's Remove against an org_children_join of the same child (the copy's foreign-key check waits on the join's
--   child lock while the join waits on the place).
-- Not copied: a place deleted with its team, season, child or club (its photos go in the same statement); a Yes; a place with
--   no child record.
--
-- Needs 559, 563, 566, 572 and 573. Applied to dev only. Production: MANUAL_PROD_STEPS.json, after 573. Re-runnable.
-- ---------------------------------------------------------------

BEGIN;

-- ── 1. the fourth subject ─────────────────────────────────────────────────────────────────────────────────────────────
ALTER TABLE public.photo_answers
  ADD COLUMN IF NOT EXISTS child_id uuid REFERENCES public.org_children(id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS photo_answers_child_idx ON public.photo_answers (child_id, seq DESC) WHERE child_id IS NOT NULL;
ALTER TABLE public.photo_answers DROP CONSTRAINT IF EXISTS photo_answers_one_subject;
ALTER TABLE public.photo_answers ADD CONSTRAINT photo_answers_one_subject CHECK (
  num_nonnulls(league_registration_id, tryout_registration_id, roster_player_id, child_id) = 1);
ALTER TABLE public.photo_answers DROP CONSTRAINT IF EXISTS photo_answers_child_is_a_club_no;
ALTER TABLE public.photo_answers ADD CONSTRAINT photo_answers_child_is_a_club_no CHECK (
  child_id IS NULL OR (recorded_by_kind = 'club' AND answer = 'no'));
COMMENT ON COLUMN public.photo_answers.child_id IS
  'A club-recorded written No kept on the child (mig 576, item 4h N2/N3): recorded for a child whose roster place was removed, or copied from a place''s No when the coach removed the place. Covers only photos whose subject has this child and no roster place; never a season''s answer (photo_effective_answer does not read it). Deleted with the last photo it covers (photo_child_nos_tidy), the child or the club.';

-- ── 2. append-only, plus the join's move ─────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.photo_answers_append_only() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  IF (to_jsonb(NEW) - ARRAY['recorded_by_user_id', 'child_id']) = (to_jsonb(OLD) - ARRAY['recorded_by_user_id', 'child_id'])
     AND photo_kept_or_cleared(OLD.recorded_by_user_id, NEW.recorded_by_user_id)
     -- A child row moves only by org_children_join (its two transaction-local settings); COALESCEd so an unset setting is a no.
     AND (NEW.child_id IS NOT DISTINCT FROM OLD.child_id
          OR COALESCE(OLD.child_id::text = NULLIF(current_setting('app.child_join_absorb', true), '')
                      AND NEW.child_id::text = NULLIF(current_setting('app.child_join_keep', true), ''), false)) THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'photo_answers is append-only: record a change as a new row' USING ERRCODE = 'check_violation';
END $$;
REVOKE ALL ON FUNCTION public.photo_answers_append_only() FROM PUBLIC, anon, authenticated;

-- ── 3. the subject belongs to the answer's club: 559's body, plus the child ─────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.photo_answers_subject_in_club() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v_org uuid; v_tryout uuid;
BEGIN
  IF NEW.roster_player_id IS NOT NULL THEN
    IF NEW.recorded_by_kind <> 'club' THEN
      RAISE EXCEPTION 'photo_answers: a roster place gets an answer only when the club records one' USING ERRCODE = 'check_violation';
    END IF;
    SELECT tr.id INTO v_tryout FROM rep_roster_players rp
      JOIN rep_tryout_registrations tr ON tr.id = rp.tryout_registration_id
                                       AND tr.team_id = rp.team_id AND tr.program_year_id = rp.program_year_id
     WHERE rp.id = NEW.roster_player_id;
    IF v_tryout IS NOT NULL THEN
      NEW.tryout_registration_id := v_tryout;
      NEW.roster_player_id := NULL;
    END IF;
  END IF;
  IF NEW.league_registration_id IS NOT NULL THEN
    SELECT s.org_id INTO v_org FROM league_registrations r JOIN league_seasons s ON s.id = r.season_id
      WHERE r.id = NEW.league_registration_id;
  ELSIF NEW.tryout_registration_id IS NOT NULL THEN
    SELECT org_id INTO v_org FROM rep_tryout_registrations WHERE id = NEW.tryout_registration_id;
  ELSIF NEW.roster_player_id IS NOT NULL THEN
    SELECT org_id INTO v_org FROM rep_roster_players WHERE id = NEW.roster_player_id;
  ELSE
    SELECT org_id INTO v_org FROM org_children WHERE id = NEW.child_id;
  END IF;
  IF v_org IS DISTINCT FROM NEW.org_id THEN
    RAISE EXCEPTION 'photo_answers: the subject is not this club''s' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.photo_answers_subject_in_club() FROM PUBLIC, anon, authenticated;

-- ── 4. a No takes its photos down: 573's body, plus a child row's photos ────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.photo_answers_no_takes_photos_down() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v_held uuid[];
BEGIN
  -- The roster places this No speaks for: the place itself, or the place a tryout led to on the same team and season (P3).
  -- The photos they are counted in; (a club's No) the photos of that team and season that counted the same child through a
  -- place since removed; and (a child row, 576) every photo still counting the child through a removed place.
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
    UNION
    SELECT s.photo_id FROM photo_subjects s
     WHERE NEW.child_id IS NOT NULL AND s.child_id = NEW.child_id AND s.roster_player_id IS NULL
       AND s.unticked_at IS NULL AND s.org_id = NEW.org_id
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

-- ── 5. the placement guard: 566's body, plus the copy's re-naming ───────────────────────────────────────────────────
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
         OR NOT (photo_kept_or_cleared(OLD.taken_down_answer_id, NEW.taken_down_answer_id)
                 -- 576: a removed place's No moved onto the child's record (photo_answers_follow_the_child's two settings)
                 OR COALESCE(OLD.taken_down_answer_id::text = NULLIF(current_setting('app.photo_no_from', true), '')
                             AND NEW.taken_down_answer_id::text = NULLIF(current_setting('app.photo_no_to', true), ''), false))))
     OR (OLD.taken_down_at IS NULL AND NEW.taken_down_at IS NULL AND NEW.taken_down_answer_id IS NOT NULL)
     OR (OLD.taken_off_at IS NOT NULL AND (NEW.taken_off_at IS DISTINCT FROM OLD.taken_off_at
         OR NOT photo_kept_or_cleared(OLD.taken_off_by, NEW.taken_off_by))) THEN
    RAISE EXCEPTION 'photo_placements: a placement is only taken down or taken off, once' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.photo_placements_guard() FROM PUBLIC, anon, authenticated;

-- ── 6. a removed place's No moves onto the child (N3) ───────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.photo_answers_follow_the_child() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE a record; v_copy uuid; v_old uuid;
BEGIN
  IF OLD.child_id IS NULL THEN RETURN OLD; END IF;
  -- A place from this team-and-season's tryout keeps its answers on the tryout (559): nothing goes with it.
  IF OLD.tryout_registration_id IS NOT NULL AND EXISTS (
       SELECT 1 FROM rep_tryout_registrations tr
        WHERE tr.id = OLD.tryout_registration_id AND tr.team_id = OLD.team_id AND tr.program_year_id = OLD.program_year_id) THEN
    RETURN OLD;
  END IF;
  -- Only while a photo (not deleted) still counts the child through this place.
  IF NOT EXISTS (SELECT 1 FROM photo_subjects s JOIN photos ph ON ph.id = s.photo_id AND ph.state <> 'removed'
                  WHERE s.roster_player_id = OLD.id AND s.unticked_at IS NULL) THEN
    RETURN OLD;
  END IF;
  -- The place's answer now: its latest own row. A Yes is not kept (the removed subject holds the photo whatever it was).
  SELECT * INTO a FROM photo_answers WHERE roster_player_id = OLD.id ORDER BY seq DESC LIMIT 1;
  IF NOT FOUND OR a.answer <> 'no' THEN RETURN OLD; END IF;
  -- A club, child, team or season being deleted takes its photos with it (their cascades run after this one): nothing is
  -- copied into a record that is going, or onto a child whose photos go in the same statement (/review 4h: else the
  -- guardian's name and email would wait for the nightly tidy with nothing to cover).
  IF NOT EXISTS (SELECT 1 FROM organizations WHERE id = OLD.org_id)
     OR NOT EXISTS (SELECT 1 FROM org_children WHERE id = OLD.child_id AND org_id = OLD.org_id)
     OR NOT EXISTS (SELECT 1 FROM rep_teams WHERE id = OLD.team_id)
     OR NOT EXISTS (SELECT 1 FROM rep_program_years WHERE id = OLD.program_year_id) THEN
    RETURN OLD;
  END IF;
  INSERT INTO photo_answers (org_id, child_id, answer, words_version, words_shown, recorded_by_kind, recorded_by_user_id,
                             written_guardian_name, written_on, guardian_email, created_at)
  VALUES (a.org_id, OLD.child_id, 'no', a.words_version, a.words_shown, 'club',
          (SELECT u.id FROM auth.users u WHERE u.id = a.recorded_by_user_id), -- an account mid-deletion is not pointed at
          a.written_guardian_name, a.written_on, a.guardian_email, a.created_at)
  RETURNING id INTO v_copy;
  -- Every photo one of the place's Nos took down names the copy (else the cascade would leave them nameless). These
  -- placements are already taken down: no clock trigger fires and no photo lock is needed for them.
  FOR v_old IN SELECT id FROM photo_answers WHERE roster_player_id = OLD.id LOOP
    PERFORM set_config('app.photo_no_from', v_old::text, true), set_config('app.photo_no_to', v_copy::text, true);
    UPDATE photo_placements SET taken_down_answer_id = v_copy WHERE taken_down_answer_id = v_old;
  END LOOP;
  PERFORM set_config('app.photo_no_from', '', true), set_config('app.photo_no_to', '', true);
  RETURN OLD;
END $$;
REVOKE ALL ON FUNCTION public.photo_answers_follow_the_child() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS photo_answers_follow_the_child ON public.rep_roster_players;
CREATE TRIGGER photo_answers_follow_the_child BEFORE DELETE ON public.rep_roster_players
  FOR EACH ROW EXECUTE FUNCTION public.photo_answers_follow_the_child();

-- ── 7. the written No for a child, with or without a place ──────────────────────────────────────────────────────────
-- Answers {"places": n, "answer_ids": [...], "took_down": photos this call took off a page, "child_no": the child row or null},
-- or NULL when the child is not this club's, or has no rep roster place and no photo counting them through a removed one.
CREATE OR REPLACE FUNCTION public.photo_record_written_no(
  p_org_id uuid, p_child_id uuid, p_user_id uuid, p_guardian_name text, p_guardian_email text, p_written_on date,
  p_words_version text, p_words_shown text
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v_places uuid[]; v_ids uuid[] := '{}'; v_id uuid; v_place uuid; v_removed uuid[]; v_photos uuid[]; v_no uuid;
  v_down integer;
BEGIN
  PERFORM 1 FROM org_children WHERE id = p_child_id AND org_id = p_org_id;
  IF NOT FOUND THEN RETURN NULL; END IF;
  SELECT array_agg(rp.id ORDER BY rp.id) INTO v_places FROM rep_roster_players rp
   WHERE rp.org_id = p_org_id AND rp.child_id = p_child_id;
  -- Photos (not deleted) still counting this child through a roster place since removed: no place answers for them.
  SELECT array_agg(DISTINCT s.photo_id) INTO v_removed FROM photo_subjects s
    JOIN photos ph ON ph.id = s.photo_id AND ph.state <> 'removed'
   WHERE s.org_id = p_org_id AND s.child_id = p_child_id AND s.roster_player_id IS NULL AND s.unticked_at IS NULL;
  IF v_places IS NULL AND v_removed IS NULL THEN RETURN NULL; END IF;
  -- Lock every photo this No reaches, in id order, before the trigger locks them one insert at a time.
  SELECT array_agg(id) INTO v_photos FROM (
    SELECT id FROM photos WHERE id IN (
      SELECT s.photo_id FROM photo_subjects s WHERE s.org_id = p_org_id AND s.roster_player_id = ANY (COALESCE(v_places, '{}'))
      UNION SELECT unnest(COALESCE(v_removed, '{}'))
    ) ORDER BY id FOR UPDATE
  ) AS locked;
  IF v_places IS NOT NULL THEN
    FOREACH v_place IN ARRAY v_places LOOP
      CONTINUE WHEN photo_effective_answer(v_place) = 'no';
      INSERT INTO photo_answers (org_id, roster_player_id, answer, words_version, words_shown, recorded_by_kind,
                                 recorded_by_user_id, written_guardian_name, written_on, guardian_email)
      VALUES (p_org_id, v_place, 'no', p_words_version, p_words_shown, 'club', p_user_id, p_guardian_name, p_written_on,
              NULLIF(btrim(COALESCE(p_guardian_email, '')), ''))
      RETURNING id INTO v_id;
      v_ids := v_ids || v_id;
    END LOOP;
  END IF;
  IF v_removed IS NOT NULL THEN
    -- The No on the child's own record (N2): one already on file stands, else this one is written there and its trigger takes
    -- the photos down. A photo put up since an earlier one (a later Yes season, then that place removed) comes down naming it.
    -- KEY SHARE: the nightly tidy can't delete the row between this read and the take-down that names it (/review 4h).
    SELECT a.id INTO v_no FROM photo_answers a WHERE a.org_id = p_org_id AND a.child_id = p_child_id
     ORDER BY a.seq DESC LIMIT 1 FOR KEY SHARE;
    IF v_no IS NULL THEN
      INSERT INTO photo_answers (org_id, child_id, answer, words_version, words_shown, recorded_by_kind,
                                 recorded_by_user_id, written_guardian_name, written_on, guardian_email)
      VALUES (p_org_id, p_child_id, 'no', p_words_version, p_words_shown, 'club', p_user_id, p_guardian_name, p_written_on,
              NULLIF(btrim(COALESCE(p_guardian_email, '')), ''))
      RETURNING id INTO v_no;
      v_ids := v_ids || v_no;
    ELSE
      UPDATE photo_placements
         SET taken_down_at = now(), taken_down_source = 'answer', taken_down_by = p_user_id, taken_down_answer_id = v_no
       WHERE photo_id = ANY (v_removed) AND org_id = p_org_id AND taken_down_at IS NULL AND taken_off_at IS NULL;
    END IF;
  END IF;
  -- Everything this call took down carries this transaction's time.
  SELECT count(DISTINCT photo_id) INTO v_down FROM photo_placements
   WHERE org_id = p_org_id AND photo_id = ANY (COALESCE(v_photos, '{}')) AND taken_down_source = 'answer' AND taken_down_at = now();
  RETURN jsonb_build_object('places', COALESCE(array_length(v_places, 1), 0), 'answer_ids', to_jsonb(v_ids),
                            'took_down', v_down, 'child_no', v_no);
END $$;
REVOKE ALL ON FUNCTION public.photo_record_written_no(uuid, uuid, uuid, text, text, date, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.photo_record_written_no(uuid, uuid, uuid, text, text, date, text, text) TO service_role;

-- ── 8. a No kept on the child goes with the last photo it covers (N4) ───────────────────────────────────────────────
-- p_org_id NULL = every club (the nightly clear-out). Answers how many child rows went.
CREATE OR REPLACE FUNCTION public.photo_child_nos_tidy(p_org_id uuid DEFAULT NULL) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE n integer;
BEGIN
  -- A photo the club deleted keeps its row (state 'removed', the sender's record) but is deleted: it covers nothing.
  DELETE FROM photo_answers a
   WHERE a.child_id IS NOT NULL AND (p_org_id IS NULL OR a.org_id = p_org_id)
     AND NOT EXISTS (SELECT 1 FROM photo_subjects s JOIN photos ph ON ph.id = s.photo_id AND ph.state <> 'removed'
                      WHERE s.org_id = a.org_id AND s.child_id = a.child_id AND s.roster_player_id IS NULL);
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END $$;
REVOKE ALL ON FUNCTION public.photo_child_nos_tidy(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.photo_child_nos_tidy(uuid) TO service_role;

-- ── 9. org_children_join(): re-created from mig 572, the absorbed child's photo answers follow the kept child too ─────
create or replace function public.org_children_join(p_keep uuid, p_absorb uuid, p_keep_identity boolean default false)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_keep_year   int;
  v_absorb_year int;
  k record;
  a record;
begin
  if p_keep is null or p_absorb is null or p_keep = p_absorb then return; end if;
  perform 1 from public.org_children where id in (p_keep, p_absorb) order by id for update;
  if (select count(*) from public.org_children where id in (p_keep, p_absorb)) < 2 then return; end if;
  if (select org_id from public.org_children where id = p_keep)
     is distinct from (select org_id from public.org_children where id = p_absorb) then
    raise exception 'org_child_other_org: two children of different organizations cannot be joined' using errcode = '23514';
  end if;
  select max(y.year) into v_keep_year
    from public.rep_roster_players r join public.rep_program_years y on y.id = r.program_year_id where r.child_id = p_keep;
  select max(y.year) into v_absorb_year
    from public.rep_roster_players r join public.rep_program_years y on y.id = r.program_year_id where r.child_id = p_absorb;
  select medical_notes, emergency_contact_name, emergency_contact_phone, date_of_birth into k from public.org_children where id = p_keep;
  select medical_notes, emergency_contact_name, emergency_contact_phone, date_of_birth into a from public.org_children where id = p_absorb;

  update public.rep_roster_players       set child_id = p_keep where child_id = p_absorb;
  update public.rep_tryout_registrations set child_id = p_keep where child_id = p_absorb;
  update public.league_registrations     set child_id = p_keep where child_id = p_absorb;

  -- (445, re-keyed by 453) The parent links ride with the entries. Two live links for one address (one from each child) would
  -- collide with the live-unique rule, and the person is the same: the more connected one stays (verified over waiting over
  -- invited over requested; on a tie the kept child's), the other is ended ('merged'). Then every remaining link of the absorbed
  -- child becomes the kept child's. (The two-guardian cap still applies: a join that would give one child a third live guardian
  -- raises guardian_cap_reached and nothing moves.)
  update public.family_links l
     set status = 'revoked', revoked_at = now(), ended_by = 'merged', calendar_token_hash = null, updated_at = now()
   where l.child_id in (p_keep, p_absorb)
     and l.status not in ('declined', 'revoked')
     and exists (
       select 1 from public.family_links o
        where o.id <> l.id
          and o.child_id in (p_keep, p_absorb) and o.child_id <> l.child_id
          and o.invited_email = l.invited_email and o.role = l.role
          and o.status not in ('declined', 'revoked')
          and (
            (case o.status when 'verified' then 3 when 'pending_approval' then 2 when 'invited' then 1 else 0 end)
              > (case l.status when 'verified' then 3 when 'pending_approval' then 2 when 'invited' then 1 else 0 end)
            or (
              (case o.status when 'verified' then 3 when 'pending_approval' then 2 when 'invited' then 1 else 0 end)
                = (case l.status when 'verified' then 3 when 'pending_approval' then 2 when 'invited' then 1 else 0 end)
              and o.child_id = p_keep
            )
          )
     );
  update public.family_links set child_id = p_keep where child_id = p_absorb;
  -- (453) A rep coach's open invitation names the child too: it follows, rather than cascading away with the absorbed record.
  update public.family_invitations set child_id = p_keep where child_id = p_absorb;
  insert into public.child_match_rejections (child_a_id, child_b_id, door, rejected_by, rejected_at)
  select least(p_keep, x.other), greatest(p_keep, x.other), x.door, x.rejected_by, x.rejected_at
    from (
      select case when r.child_a_id = p_absorb then r.child_b_id else r.child_a_id end as other,
             r.door, r.rejected_by, r.rejected_at
        from public.child_match_rejections r
       where p_absorb in (r.child_a_id, r.child_b_id)
    ) x
   where x.other <> p_keep
  on conflict (child_a_id, child_b_id) do nothing;

  if coalesce(v_absorb_year, -1) > coalesce(v_keep_year, -1) then
    update public.org_children
       set medical_notes           = coalesce(a.medical_notes, k.medical_notes),
           emergency_contact_name  = coalesce(a.emergency_contact_name, k.emergency_contact_name),
           emergency_contact_phone = coalesce(a.emergency_contact_phone, k.emergency_contact_phone),
           date_of_birth           = coalesce(k.date_of_birth, a.date_of_birth), -- (review) a keeper with none takes the other's
           updated_at = now()
     where id = p_keep;
  else
    update public.org_children
       set medical_notes           = coalesce(k.medical_notes, a.medical_notes),
           emergency_contact_name  = coalesce(k.emergency_contact_name, a.emergency_contact_name),
           emergency_contact_phone = coalesce(k.emergency_contact_phone, a.emergency_contact_phone),
           date_of_birth           = coalesce(k.date_of_birth, a.date_of_birth), -- (review) a keeper with none takes the other's
           updated_at = now()
     where id = p_keep;
  end if;
  update public.rep_roster_players r
     set medical_notes = c.medical_notes,
         emergency_contact_name = c.emergency_contact_name,
         emergency_contact_phone = c.emergency_contact_phone
    from public.org_children c, public.rep_program_years y
   where c.id = p_keep
     and r.child_id = p_keep
     and y.id = r.program_year_id
     and y.status in ('draft', 'active')
     and (nullif(btrim(r.medical_notes), ''), nullif(btrim(r.emergency_contact_name), ''),
          nullif(btrim(r.emergency_contact_phone), ''))
         is distinct from (c.medical_notes, c.emergency_contact_name, c.emergency_contact_phone);
  -- 572: a photo keeps who it counted after its roster place is gone (3F-2 C3); the absorbed child's subjects follow the
  -- kept child. The two settings let photo_subjects_guard allow exactly this move (they end with the transaction).
  perform set_config('app.child_join_absorb', p_absorb::text, true), set_config('app.child_join_keep', p_keep::text, true);
  update public.photo_subjects set child_id = p_keep where child_id = p_absorb;
  -- 576: a No kept on the absorbed child's record (item 4h) follows too; photo_answers_append_only reads the same two settings.
  update public.photo_answers set child_id = p_keep where child_id = p_absorb;
  delete from public.org_children where id = p_absorb;
  -- (445) The Children queue keeps the record the reviewer chose, name and birth date included.
  if not p_keep_identity then
    perform public.org_child_rename_from_entries(p_keep);
  end if;
end;
$$;

revoke all on function public.org_children_join(uuid, uuid, boolean) from public, anon, authenticated;
grant execute on function public.org_children_join(uuid, uuid, boolean) to service_role;

COMMIT;
