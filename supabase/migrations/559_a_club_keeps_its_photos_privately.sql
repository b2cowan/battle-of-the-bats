-- ---------------------------------------------------------------
-- Migration 559 — Club Website Stage 3, Session 3B: a club keeps its photos privately, and one rule says when one may show.
-- (Build prompt docs/projects/active/CLUB_WEBSITE_STAGE3_BUILD_PROMPT.md Session 3B; plan CLUB_WEBSITE_ENHANCEMENTS_PLAN.md §6
-- Stage 3 and §7 "Stage 3 (photos) — 25 asks, RULED 2026-11-27"; drawing CLUB_WEBSITE_STAGE3_DRAWINGS.html tab 11; /legal
-- docs/agents/legal/CLUB_WEBSITE_STAGE3_PHOTO_DRAWING_REVIEW.md.) NOTHING ANYONE SEES: no screen reads these until 3C, and every
-- photo surface is behind the photo switch (lib/club-photos-switch.ts), off until the new policy versions are in force (Q1).
--
-- WHAT CHANGES
--   photo_answers           NEW, APPEND-ONLY. A family's (or the club's recorded, written) Yes or No to the photo question, for
--                           exactly ONE subject: a house league sign-up, a tryout application or a rep roster place (the
--                           continuity-link pattern, num_nonnulls = 1). Carries the words' version and the exact sentence shown,
--                           who recorded it (family | club, with the club user), the guardian's name and the date for a
--                           written answer, the guardian email. The CURRENT answer is the subject's latest row (by `seq`); a
--                           change or a withdrawal is a NEW row — an UPDATE is refused by a trigger. ⚠ Never keyed to the
--                           child's family record (org_children_join deletes an absorbed child and its cascades) and NOT
--                           family_consents (its scope and basis checks, yes-only rows, no version, no recorder).
--                           A roster place's row is club-recorded only (R1/R3: the club records a written answer or change).
--   photos                  NEW. One sent picture: the club; team + season together or neither (a no-team photo carries the
--                           club's "nobody can be recognized" tick, MUST-FIX 5); an optional rep game and an optional
--                           tournament registration (SET NULL) with a name-free event label and date kept on the photo; the
--                           sender and their staff membership (SET NULL); the sender's tick (time + words' version); the
--                           private storage path; the state (waiting | kept | passed | removed — "On the site", "Held",
--                           "Taken off" are worked out from placements and answers, never stored); the label (W3); who
--                           decided it and when; who removed it and when (the coach's "Removed by the club on Nov 30" chip
--                           reads the kept row; the FILE goes); clear_after (the 12-month clock — see its comment).
--                           Season: the game's season when a game is given (the insert trigger takes it from the game),
--                           else the team's working year at send (the app passes it); frozen after insert.
--   photo_subjects          NEW. Who is in a photo: a roster place, written at the pick for the whole team (call-ups
--                           included). The roster place is SET NULL on delete and a NULL subject KEEPS HOLDING the photo back
--                           until the club unticks it — a removed player can never release a photo. Every untick keeps who
--                           and when; an untick is final (a re-tick is a new row).
--   photo_placements        NEW. Where a photo shows: the team page (team + season copied from the photo) or the banner (a
--                           no-team photo only, F2). Who chose it and when; taken down (who, when, and whether by the club or
--                           by our staff — Q6); taken off by a coach (who, when). Partial unique indexes: one live team photo
--                           per team and season (F3), one live banner per club. The placement IS the banner pointer, so
--                           deleting the photo leaves the home with no banner.
--   photo_storage_removals  NEW. The queue of storage paths to delete, filled by triggers when a photo row is deleted (a
--                           cascade never orphans a file) or moves to `removed` (the form-files pattern, mig 518).
--   club-photos             NEW PRIVATE BUCKET (mig 513's shape). Path {org_id}/{photo_id}.jpg. No storage policies: only the
--                           server touches it, and NOTHING hands out a signed link to it (Q2: a link made before a No would
--                           still open after it) — the photo route streams the bytes after the rule passes.
--   photo_effective_answer(roster place)  The roster place's answer: its latest row, else (P3, R1) the latest answer on the
--                           tryout it came from, but only when that tryout was for this same team and season. NULL = blank.
--   photo_may_show(photo, place)  THE DATA HALF OF THE ONE RULE: kept, placed (on that place, when given), not taken down, not
--                           taken off by a coach, and every counted subject's effective answer is Yes (a blank counts as No; a
--                           NULL subject holds). A team photo with no subjects written yet never shows. The other half (the
--                           club's contact email, the plan, the switch, not a test or preview club) is lib/club-photos.ts.
--                           Computed at read time; there is no stored "showable" flag anywhere.
--
-- The "News and Photos" member capability (owner and admin by default) is lib/roles.ts's `news_photos`: members' capability
-- overrides are a jsonb map, so it needs no schema change.
-- RLS on, no policies, nothing to anon/authenticated; functions are SECURITY DEFINER with a pinned search_path and are
-- revoked from PUBLIC, anon and authenticated (service role only). Re-runnable.
-- ---------------------------------------------------------------

BEGIN;

-- ── photo_answers ─────────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.photo_answers (
  id                      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- Orders a subject's rows: several rows written in one transaction share now(), so created_at alone can't say which is latest.
  seq                     bigint GENERATED ALWAYS AS IDENTITY,
  org_id                  uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  league_registration_id  uuid REFERENCES public.league_registrations(id) ON DELETE CASCADE,
  tryout_registration_id  uuid REFERENCES public.rep_tryout_registrations(id) ON DELETE CASCADE,
  roster_player_id        uuid REFERENCES public.rep_roster_players(id) ON DELETE CASCADE,
  answer                  text NOT NULL CHECK (answer IN ('yes', 'no')),
  words_version           text NOT NULL CHECK (char_length(btrim(words_version)) BETWEEN 1 AND 40),
  words_shown             text NOT NULL CHECK (char_length(btrim(words_shown)) BETWEEN 1 AND 4000),
  recorded_by_kind        text NOT NULL CHECK (recorded_by_kind IN ('family', 'club')),
  recorded_by_user_id     uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  written_guardian_name   text CHECK (written_guardian_name IS NULL OR char_length(btrim(written_guardian_name)) BETWEEN 1 AND 200),
  written_on              date,
  guardian_email          text CHECK (guardian_email IS NULL OR char_length(guardian_email) <= 320),
  created_at              timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT photo_answers_one_subject CHECK (
    num_nonnulls(league_registration_id, tryout_registration_id, roster_player_id) = 1),
  -- A club record is always a WRITTEN answer or change: the guardian's name and the date they wrote (R1, M4).
  CONSTRAINT photo_answers_club_record_is_written CHECK (
    recorded_by_kind = 'family' OR (written_guardian_name IS NOT NULL AND written_on IS NOT NULL)),
  -- A rep roster place gets an answer only when the club records one (R1, R3); a family answers on a form.
  CONSTRAINT photo_answers_roster_place_is_club_recorded CHECK (
    roster_player_id IS NULL OR recorded_by_kind = 'club')
);
CREATE INDEX IF NOT EXISTS photo_answers_org_idx ON public.photo_answers (org_id);
CREATE INDEX IF NOT EXISTS photo_answers_league_idx ON public.photo_answers (league_registration_id, seq DESC)
  WHERE league_registration_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS photo_answers_tryout_idx ON public.photo_answers (tryout_registration_id, seq DESC)
  WHERE tryout_registration_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS photo_answers_roster_idx ON public.photo_answers (roster_player_id, seq DESC)
  WHERE roster_player_id IS NOT NULL;

-- Append-only: a change is a new row. Deletes still run (a subject's or the club's deletion cascades). The ONE update let
-- through is the recorder's account going (FK SET NULL is an UPDATE): deleting a user must never fail on an answer they recorded.
CREATE OR REPLACE FUNCTION public.photo_answers_append_only() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  IF NEW.recorded_by_user_id IS NULL AND OLD.recorded_by_user_id IS NOT NULL
     AND (to_jsonb(NEW) - 'recorded_by_user_id') = (to_jsonb(OLD) - 'recorded_by_user_id') THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'photo_answers is append-only: record a change as a new row' USING ERRCODE = 'check_violation';
END $$;
REVOKE ALL ON FUNCTION public.photo_answers_append_only() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS photo_answers_append_only ON public.photo_answers;
CREATE TRIGGER photo_answers_append_only BEFORE UPDATE ON public.photo_answers
  FOR EACH ROW EXECUTE FUNCTION public.photo_answers_append_only();

-- The subject belongs to the answer's club.
CREATE OR REPLACE FUNCTION public.photo_answers_subject_in_club() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v_org uuid;
BEGIN
  IF NEW.league_registration_id IS NOT NULL THEN
    SELECT s.org_id INTO v_org FROM league_registrations r JOIN league_seasons s ON s.id = r.season_id
      WHERE r.id = NEW.league_registration_id;
  ELSIF NEW.tryout_registration_id IS NOT NULL THEN
    SELECT org_id INTO v_org FROM rep_tryout_registrations WHERE id = NEW.tryout_registration_id;
  ELSE
    SELECT org_id INTO v_org FROM rep_roster_players WHERE id = NEW.roster_player_id;
  END IF;
  IF v_org IS DISTINCT FROM NEW.org_id THEN
    RAISE EXCEPTION 'photo_answers: the subject is not this club''s' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.photo_answers_subject_in_club() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS photo_answers_subject_in_club ON public.photo_answers;
CREATE TRIGGER photo_answers_subject_in_club BEFORE INSERT ON public.photo_answers
  FOR EACH ROW EXECUTE FUNCTION public.photo_answers_subject_in_club();

-- ── photos ────────────────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.photos (
  id                            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id                        uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  team_id                       uuid REFERENCES public.rep_teams(id) ON DELETE CASCADE,
  program_year_id               uuid REFERENCES public.rep_program_years(id) ON DELETE CASCADE,
  rep_team_event_id             uuid REFERENCES public.rep_team_events(id) ON DELETE SET NULL,
  tournament_registration_id    uuid REFERENCES public.rep_team_tournament_registrations(id) ON DELETE SET NULL,
  -- Name-free: "Whitecliff game", "Fall Classic", "No game". Kept on the photo so it outlives the game or the entry.
  event_label                   text CHECK (event_label IS NULL OR char_length(btrim(event_label)) BETWEEN 1 AND 120),
  event_on                      date,
  sent_by_user_id               uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  sent_by_staff_membership_id   uuid REFERENCES public.rep_team_staff_memberships(id) ON DELETE SET NULL,
  sender_tick_at                timestamptz NOT NULL,
  sender_tick_version           text NOT NULL CHECK (char_length(btrim(sender_tick_version)) BETWEEN 1 AND 40),
  -- The club's "Nobody in these photos can be recognized: no player, no other child, no adult." (MUST-FIX 5).
  no_one_recognizable_at        timestamptz,
  no_one_recognizable_by        uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  no_one_recognizable_version   text CHECK (no_one_recognizable_version IS NULL OR char_length(btrim(no_one_recognizable_version)) BETWEEN 1 AND 40),
  storage_path                  text NOT NULL UNIQUE CHECK (storage_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.jpg$'),
  width                         integer NOT NULL CHECK (width > 0),
  height                        integer NOT NULL CHECK (height > 0),
  state                         text NOT NULL DEFAULT 'waiting' CHECK (state IN ('waiting', 'kept', 'passed', 'removed')),
  label                         text CHECK (label IS NULL OR label IN ('team_photo', 'win', 'tournament_trip', 'club_event')),
  decided_by                    uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  decided_at                    timestamptz,
  removed_by                    uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  removed_at                    timestamptz,
  clear_after                   timestamptz NOT NULL DEFAULT (now() + interval '12 months'),
  created_at                    timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT photos_team_and_season_together CHECK ((team_id IS NULL) = (program_year_id IS NULL)),
  CONSTRAINT photos_no_team_is_unrecognizable CHECK (
    team_id IS NOT NULL OR (no_one_recognizable_at IS NOT NULL AND no_one_recognizable_version IS NOT NULL)),
  -- A game, a trip and a team staff place belong to a team; a no-team photo carries none (its sender is the club's user).
  CONSTRAINT photos_game_and_trip_need_a_team CHECK (
    team_id IS NOT NULL OR (rep_team_event_id IS NULL AND tournament_registration_id IS NULL AND sent_by_staff_membership_id IS NULL)),
  CONSTRAINT photos_decided_has_when CHECK (state IN ('waiting', 'removed') OR decided_at IS NOT NULL),
  CONSTRAINT photos_removed_has_when CHECK ((state = 'removed') = (removed_at IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS photos_org_state_idx ON public.photos (org_id, state, created_at);
CREATE INDEX IF NOT EXISTS photos_team_season_idx ON public.photos (team_id, program_year_id) WHERE team_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS photos_event_idx ON public.photos (rep_team_event_id) WHERE rep_team_event_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS photos_trip_idx ON public.photos (tournament_registration_id) WHERE tournament_registration_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS photos_staff_idx ON public.photos (sent_by_staff_membership_id) WHERE sent_by_staff_membership_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS photos_season_idx ON public.photos (program_year_id) WHERE program_year_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS photos_clear_idx ON public.photos (clear_after) WHERE state <> 'removed';

-- Insert: the team, season, game, trip and sender's staff place all belong together and to the club; a game gives the season.
CREATE OR REPLACE FUNCTION public.photos_hold_together() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v_org uuid; v_team uuid; v_year uuid;
BEGIN
  IF NEW.storage_path IS DISTINCT FROM (NEW.org_id::text || '/' || NEW.id::text || '.jpg') THEN
    RAISE EXCEPTION 'photos: the storage path is {org_id}/{photo_id}.jpg' USING ERRCODE = 'check_violation';
  END IF;
  IF NEW.team_id IS NOT NULL THEN
    SELECT org_id INTO v_org FROM rep_teams WHERE id = NEW.team_id;
    IF v_org IS DISTINCT FROM NEW.org_id THEN
      RAISE EXCEPTION 'photos: the team is not this club''s' USING ERRCODE = 'check_violation';
    END IF;
    IF NEW.rep_team_event_id IS NOT NULL THEN
      SELECT team_id, program_year_id INTO v_team, v_year FROM rep_team_events WHERE id = NEW.rep_team_event_id;
      IF v_team IS DISTINCT FROM NEW.team_id THEN
        RAISE EXCEPTION 'photos: the game is not this team''s' USING ERRCODE = 'check_violation';
      END IF;
      NEW.program_year_id := v_year; -- the game's season, whatever the sender passed
    END IF;
    SELECT team_id INTO v_team FROM rep_program_years WHERE id = NEW.program_year_id;
    IF v_team IS DISTINCT FROM NEW.team_id THEN
      RAISE EXCEPTION 'photos: the season is not this team''s' USING ERRCODE = 'check_violation';
    END IF;
    IF NEW.tournament_registration_id IS NOT NULL THEN
      SELECT rep_team_id INTO v_team FROM rep_team_tournament_registrations WHERE id = NEW.tournament_registration_id;
      IF v_team IS DISTINCT FROM NEW.team_id THEN
        RAISE EXCEPTION 'photos: the tournament entry is not this team''s' USING ERRCODE = 'check_violation';
      END IF;
    END IF;
    IF NEW.sent_by_staff_membership_id IS NOT NULL THEN
      SELECT team_id INTO v_team FROM rep_team_staff_memberships WHERE id = NEW.sent_by_staff_membership_id;
      IF v_team IS DISTINCT FROM NEW.team_id THEN
        RAISE EXCEPTION 'photos: the sender is not on this team''s staff' USING ERRCODE = 'check_violation';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.photos_hold_together() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS photos_hold_together ON public.photos;
CREATE TRIGGER photos_hold_together BEFORE INSERT ON public.photos
  FOR EACH ROW EXECUTE FUNCTION public.photos_hold_together();

-- Update: what was sent is frozen. The club may re-file a photo under no team (team and season both to NULL, with its tick);
-- it may never move one to another team or season. The links to a game, a trip or a staff place may only go to NULL.
CREATE OR REPLACE FUNCTION public.photos_frozen_at_send() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  IF NEW.org_id IS DISTINCT FROM OLD.org_id OR NEW.storage_path IS DISTINCT FROM OLD.storage_path
     OR NEW.created_at IS DISTINCT FROM OLD.created_at
     OR NEW.sender_tick_at IS DISTINCT FROM OLD.sender_tick_at OR NEW.sender_tick_version IS DISTINCT FROM OLD.sender_tick_version
     OR NEW.width IS DISTINCT FROM OLD.width OR NEW.height IS DISTINCT FROM OLD.height
     OR (NEW.team_id IS NOT NULL AND NEW.team_id IS DISTINCT FROM OLD.team_id)
     OR (NEW.program_year_id IS NOT NULL AND NEW.program_year_id IS DISTINCT FROM OLD.program_year_id)
     OR (NEW.rep_team_event_id IS NOT NULL AND NEW.rep_team_event_id IS DISTINCT FROM OLD.rep_team_event_id)
     OR (NEW.tournament_registration_id IS NOT NULL AND NEW.tournament_registration_id IS DISTINCT FROM OLD.tournament_registration_id)
     OR (NEW.sent_by_staff_membership_id IS NOT NULL AND NEW.sent_by_staff_membership_id IS DISTINCT FROM OLD.sent_by_staff_membership_id) THEN
    RAISE EXCEPTION 'photos: what was sent is frozen' USING ERRCODE = 'check_violation';
  END IF;
  -- Removed is the end: the file is gone.
  IF OLD.state = 'removed' AND NEW.state <> 'removed' THEN
    RAISE EXCEPTION 'photos: a removed photo stays removed' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.photos_frozen_at_send() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS photos_frozen_at_send ON public.photos;
CREATE TRIGGER photos_frozen_at_send BEFORE UPDATE ON public.photos
  FOR EACH ROW EXECUTE FUNCTION public.photos_frozen_at_send();

-- ── photo_subjects ────────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.photo_subjects (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  photo_id          uuid NOT NULL REFERENCES public.photos(id) ON DELETE CASCADE,
  org_id            uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  -- SET NULL: a NULL subject keeps holding the photo back until the club unticks it.
  roster_player_id  uuid REFERENCES public.rep_roster_players(id) ON DELETE SET NULL,
  added_by          uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  added_at          timestamptz NOT NULL DEFAULT now(),
  unticked_by       uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  unticked_at       timestamptz,
  CONSTRAINT photo_subjects_untick_has_when CHECK (unticked_by IS NULL OR unticked_at IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS photo_subjects_photo_idx ON public.photo_subjects (photo_id);
CREATE INDEX IF NOT EXISTS photo_subjects_org_idx ON public.photo_subjects (org_id);
CREATE INDEX IF NOT EXISTS photo_subjects_roster_idx ON public.photo_subjects (roster_player_id) WHERE roster_player_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS photo_subjects_one_counted_per_player ON public.photo_subjects (photo_id, roster_player_id)
  WHERE roster_player_id IS NOT NULL AND unticked_at IS NULL;

CREATE OR REPLACE FUNCTION public.photo_subjects_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v_org uuid; v_team uuid; v_year uuid; r_team uuid; r_year uuid;
BEGIN
  IF TG_OP = 'INSERT' THEN
    SELECT org_id, team_id, program_year_id INTO v_org, v_team, v_year FROM photos WHERE id = NEW.photo_id;
    IF v_team IS NULL THEN
      RAISE EXCEPTION 'photo_subjects: a no-team photo has nobody in it' USING ERRCODE = 'check_violation';
    END IF;
    NEW.org_id := v_org;
    IF NEW.roster_player_id IS NULL THEN
      RAISE EXCEPTION 'photo_subjects: a subject is a roster place' USING ERRCODE = 'check_violation';
    END IF;
    SELECT team_id, program_year_id INTO r_team, r_year FROM rep_roster_players WHERE id = NEW.roster_player_id;
    IF r_team IS DISTINCT FROM v_team OR r_year IS DISTINCT FROM v_year THEN
      RAISE EXCEPTION 'photo_subjects: the player is not on this photo''s team that season' USING ERRCODE = 'check_violation';
    END IF;
    IF NEW.unticked_at IS NOT NULL THEN
      RAISE EXCEPTION 'photo_subjects: a subject is written ticked' USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
  END IF;
  -- UPDATE: the only changes are the roster place going to NULL (its deletion), a user going to NULL (their account's
  -- deletion — FK SET NULL is an UPDATE), and one untick.
  IF NEW.photo_id IS DISTINCT FROM OLD.photo_id OR NEW.org_id IS DISTINCT FROM OLD.org_id
     OR (NEW.added_by IS NOT NULL AND NEW.added_by IS DISTINCT FROM OLD.added_by) OR NEW.added_at IS DISTINCT FROM OLD.added_at
     OR (NEW.roster_player_id IS NOT NULL AND NEW.roster_player_id IS DISTINCT FROM OLD.roster_player_id)
     OR (OLD.unticked_at IS NOT NULL AND (NEW.unticked_at IS DISTINCT FROM OLD.unticked_at
         OR (NEW.unticked_by IS NOT NULL AND NEW.unticked_by IS DISTINCT FROM OLD.unticked_by))) THEN
    RAISE EXCEPTION 'photo_subjects: only an untick may change a subject, once' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.photo_subjects_guard() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS photo_subjects_guard ON public.photo_subjects;
CREATE TRIGGER photo_subjects_guard BEFORE INSERT OR UPDATE ON public.photo_subjects
  FOR EACH ROW EXECUTE FUNCTION public.photo_subjects_guard();

-- ── photo_placements ──────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.photo_placements (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  photo_id            uuid NOT NULL REFERENCES public.photos(id) ON DELETE CASCADE,
  org_id              uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  place               text NOT NULL CHECK (place IN ('team_page', 'banner')),
  team_id             uuid REFERENCES public.rep_teams(id) ON DELETE CASCADE,
  program_year_id     uuid REFERENCES public.rep_program_years(id) ON DELETE CASCADE,
  chosen_by           uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  chosen_at           timestamptz NOT NULL DEFAULT now(),
  taken_down_by       uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  taken_down_at       timestamptz,
  -- 'club' (an owner, admin or News and Photos holder) or 'platform' (our staff, after 10 days unanswered — Q6).
  taken_down_source   text CHECK (taken_down_source IS NULL OR taken_down_source IN ('club', 'platform')),
  taken_off_by        uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  taken_off_at        timestamptz,
  CONSTRAINT photo_placements_place_shape CHECK (
    (place = 'team_page' AND team_id IS NOT NULL AND program_year_id IS NOT NULL)
    OR (place = 'banner' AND team_id IS NULL AND program_year_id IS NULL)),
  CONSTRAINT photo_placements_taken_down_shape CHECK ((taken_down_at IS NULL) = (taken_down_source IS NULL)),
  CONSTRAINT photo_placements_taken_off_shape CHECK (taken_off_by IS NULL OR taken_off_at IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS photo_placements_photo_idx ON public.photo_placements (photo_id);
CREATE INDEX IF NOT EXISTS photo_placements_org_idx ON public.photo_placements (org_id);
CREATE INDEX IF NOT EXISTS photo_placements_team_season_idx ON public.photo_placements (team_id, program_year_id) WHERE team_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS photo_placements_one_team_photo ON public.photo_placements (team_id, program_year_id)
  WHERE place = 'team_page' AND taken_down_at IS NULL AND taken_off_at IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS photo_placements_one_banner ON public.photo_placements (org_id)
  WHERE place = 'banner' AND taken_down_at IS NULL AND taken_off_at IS NULL;

CREATE OR REPLACE FUNCTION public.photo_placements_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE p record;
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
      -- F2: only a photo filed under no team, with nobody recognizable, may be the banner.
      IF p.team_id IS NOT NULL OR p.no_one_recognizable_at IS NULL THEN
        RAISE EXCEPTION 'photo_placements: only a no-team photo may be the banner' USING ERRCODE = 'check_violation';
      END IF;
      NEW.team_id := NULL;
      NEW.program_year_id := NULL;
    END IF;
    IF NEW.taken_down_at IS NOT NULL OR NEW.taken_off_at IS NOT NULL THEN
      RAISE EXCEPTION 'photo_placements: a placement starts live' USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
  END IF;
  -- UPDATE: a placement is never moved or put back; it is taken down or taken off once (putting back is a new placement).
  -- A user going to NULL (their account's deletion — FK SET NULL is an UPDATE) is let through.
  IF NEW.photo_id IS DISTINCT FROM OLD.photo_id OR NEW.org_id IS DISTINCT FROM OLD.org_id OR NEW.place IS DISTINCT FROM OLD.place
     OR NEW.team_id IS DISTINCT FROM OLD.team_id OR NEW.program_year_id IS DISTINCT FROM OLD.program_year_id
     OR (NEW.chosen_by IS NOT NULL AND NEW.chosen_by IS DISTINCT FROM OLD.chosen_by) OR NEW.chosen_at IS DISTINCT FROM OLD.chosen_at
     OR (OLD.taken_down_at IS NOT NULL AND (NEW.taken_down_at IS DISTINCT FROM OLD.taken_down_at
         OR (NEW.taken_down_by IS NOT NULL AND NEW.taken_down_by IS DISTINCT FROM OLD.taken_down_by)
         OR NEW.taken_down_source IS DISTINCT FROM OLD.taken_down_source))
     OR (OLD.taken_off_at IS NOT NULL AND (NEW.taken_off_at IS DISTINCT FROM OLD.taken_off_at
         OR (NEW.taken_off_by IS NOT NULL AND NEW.taken_off_by IS DISTINCT FROM OLD.taken_off_by))) THEN
    RAISE EXCEPTION 'photo_placements: a placement is only taken down or taken off, once' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.photo_placements_guard() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS photo_placements_guard ON public.photo_placements;
CREATE TRIGGER photo_placements_guard BEFORE INSERT OR UPDATE ON public.photo_placements
  FOR EACH ROW EXECUTE FUNCTION public.photo_placements_guard();

-- ── photo_storage_removals (the form-files pattern, mig 518) ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.photo_storage_removals (
  path        text PRIMARY KEY,
  org_id      uuid NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS photo_storage_removals_created_idx ON public.photo_storage_removals (created_at);

CREATE OR REPLACE FUNCTION public.photo_row_gone() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    INSERT INTO photo_storage_removals (path, org_id) VALUES (OLD.storage_path, OLD.org_id) ON CONFLICT (path) DO NOTHING;
    RETURN OLD;
  END IF;
  IF NEW.state = 'removed' AND OLD.state <> 'removed' THEN
    INSERT INTO photo_storage_removals (path, org_id) VALUES (NEW.storage_path, NEW.org_id) ON CONFLICT (path) DO NOTHING;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.photo_row_gone() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS photo_row_gone ON public.photos;
CREATE TRIGGER photo_row_gone AFTER DELETE OR UPDATE OF state ON public.photos
  FOR EACH ROW EXECUTE FUNCTION public.photo_row_gone();

-- ── The private bucket (mig 513's shape) ──────────────────────────────────────────────────────────
-- Every picture is re-saved as one large web-size JPEG without location data (lib/org-image-resave.ts) before upload.
-- No storage policies: the server reads and writes it with the service role. NOTHING signs a link to it (Q2).
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('club-photos', 'club-photos', false, 8388608, ARRAY['image/jpeg'])
ON CONFLICT (id) DO NOTHING;

-- ── The one rule, the data half ───────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.photo_effective_answer(p_roster_player_id uuid) RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT coalesce(
    (SELECT a.answer FROM photo_answers a
      WHERE a.roster_player_id = p_roster_player_id
      ORDER BY a.seq DESC LIMIT 1),
    -- P3/R1: the tryout's answer counts only on the roster place of the SAME team and season it was asked for.
    (SELECT a.answer FROM rep_roster_players rp
       JOIN rep_tryout_registrations tr ON tr.id = rp.tryout_registration_id
                                        AND tr.team_id = rp.team_id AND tr.program_year_id = rp.program_year_id
       JOIN photo_answers a ON a.tryout_registration_id = tr.id
      WHERE rp.id = p_roster_player_id
      ORDER BY a.seq DESC LIMIT 1))
$$;
REVOKE ALL ON FUNCTION public.photo_effective_answer(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.photo_effective_answer(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.photo_may_show(p_photo_id uuid, p_place text DEFAULT NULL) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT EXISTS (
    SELECT 1 FROM photos p
     WHERE p.id = p_photo_id
       AND p.state = 'kept'
       AND EXISTS (SELECT 1 FROM photo_placements pl
                    WHERE pl.photo_id = p.id AND pl.taken_down_at IS NULL AND pl.taken_off_at IS NULL
                      AND (p_place IS NULL OR pl.place = p_place)
                      -- A photo re-filed under no team never shows on the team page it left (and only no-team is a banner).
                      AND (pl.place = 'banner') = (p.team_id IS NULL))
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

-- ── Grants (the house posture) ────────────────────────────────────────────────────────────────────
ALTER TABLE public.photo_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.photo_subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.photo_placements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.photo_storage_removals ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.photo_answers, public.photos, public.photo_subjects, public.photo_placements, public.photo_storage_removals
  FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.photo_answers, public.photos, public.photo_subjects, public.photo_placements,
  public.photo_storage_removals TO service_role;

COMMENT ON TABLE public.photo_answers IS
  'Append-only Yes/No to the photo question (Club Website Stage 3, mig 559) for exactly one subject: a league sign-up, a tryout application or a rep roster place. The current answer is the subject''s highest seq. A change is a new row (UPDATE refused). Roster-place rows are club-recorded written answers (R1/R3). Never keyed to org_children; not family_consents. Server-only; no coach route reads it.';
COMMENT ON COLUMN public.photo_answers.words_shown IS
  'The exact question sentence the family saw (or the club copied, "Copy the question"), with the club, child and season filled in. Its fixed template and version live in lib/club-photo-words.ts.';
COMMENT ON TABLE public.photos IS
  'A picture sent to the club (Club Website Stage 3, mig 559): team + season or neither (no-team = the club''s nobody-recognizable tick), optional game / tournament entry (SET NULL) with a name-free label + date, the sender and their staff place, the sender''s tick, the private path {org}/{id}.jpg in club-photos, state waiting|kept|passed|removed, label, decided_*, removed_* (the row stays as the coach''s "Removed" record; the file is queued for deletion). Shown only through photo_may_show + lib/club-photos.ts.';
COMMENT ON COLUMN public.photos.clear_after IS
  'The 12-month clock: 12 months after the photo was sent or last shown, whichever is later (the app moves it when the photo stops showing). A photo on a page never clears. A photo held by a No clears 90 days after that No (the latest No among its counted subjects, read from photo_answers.created_at) unless it is chosen again — the clear-out (Session 3F) works that out from the answers; it is not stored twice.';
COMMENT ON COLUMN public.photos.state IS
  'waiting (sent, the club has not looked) | kept (chosen or kept for later) | passed (the club did not use it) | removed (deleted by the club or cleared by the clock; the file is gone). On the site / Held / Taken off are computed from photo_placements and photo_may_show, never stored.';
COMMENT ON TABLE public.photo_subjects IS
  'Who is in a photo: a roster place of the photo''s team and season, written at the pick. roster_player_id SET NULL on delete and a NULL counted subject HOLDS the photo until the club unticks it. One untick per row, kept with who and when.';
COMMENT ON TABLE public.photo_placements IS
  'Where a kept photo shows: team_page (team + season copied from the photo; one live per team and season) or banner (a no-team photo; one live per club). Taken down by the club or our staff (taken_down_source) or taken off by a coach, once each; putting a photo back is a new row.';
COMMENT ON TABLE public.photo_storage_removals IS
  'Queue of club-photos storage paths to delete, filled by photo_row_gone() on a photo row''s delete or move to removed. Drained by the clear-out (Session 3F).';
COMMENT ON FUNCTION public.photo_may_show(uuid, text) IS
  'The data half of the one photo rule (mig 559): kept, placed live (on p_place when given), and every counted subject''s effective answer is yes (blank = no, NULL subject holds); a team photo needs its subjects written. The other half is lib/club-photos.ts. Every photo surface calls both.';
COMMENT ON FUNCTION public.photo_effective_answer(uuid) IS
  'A roster place''s photo answer: its latest club-recorded row, else the latest answer on its source tryout when that tryout was for the same team and season (P3/R1). NULL = blank (counts as no). Read at query time, never copied.';

COMMIT;
