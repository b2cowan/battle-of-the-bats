-- 630 · A past season keeps the team name it was played under (Club Website Stage 8 follow-ups, Session 5, 2026-12-11).
--
-- Plan of record: docs/projects/active/CLUB_WEBSITE_STAGE8_FOLLOW_UPS_PLAN.md, Phase C, rulings C1 to C3 (owner 2026-12-08,
-- all A). Build prompt Session 5. Standing ruling beside it: 2026-11-20 C1, "records keep the name they were made with".
--
-- BEFORE: a rep team has ONE name (rep_teams.name). A rename overwrote it, so every past season, child record and News win read
-- the new name. Standalone closed seasons only kept a "{old name} {year}" label by accident.
--
-- NOW: each season may hold the team name it was played under.
--   rep_program_years.team_name   NULL = "read the team's current name" (what every season does today); text = the name it
--                                 was played under. Never the season's own label (that is `name`, "2026 Season").
--
-- ONE routine renames a team, and both rename paths (the club's PATCH and the coach portal's rename_team_workspace) call it, so
-- the stamping can never be skipped by a path that forgets:
--   rename_rep_team(p_team, p_name, p_running_keeps_old, p_fix_past) → the old name
--     • a CLOSED season (completed / archived) reading the old name is STAMPED with it, so the rename never reaches it (C1);
--     • p_fix_past (the "Also change past seasons that show {old name}" box): instead, a closed season STAMPED with exactly the
--       old name is cleared (it reads the new name again); a closed season stamped with ANY OTHER name is never touched, and one
--       that reads the current name already follows it. The box touches only seasons that read the name being replaced;
--     • a LIVE season (draft / active) takes the running-season choice: p_running_keeps_old stamps the old name (only on a season
--       that has none), otherwise it is cleared and reads the new name. The choice is always asked, so it is always explicit.
--   The same name again changes nothing. The slug is never touched. Trophies and tournament entries are other tables and keep
--   the name they were entered with.
--
-- rename_team_workspace (mig 517) gains the same two choices (defaulted, so a two-argument call still means "new name for the
-- running season, closed seasons keep theirs") and calls rename_rep_team for the name. Its "{old} {year}" season LABEL follows
-- the rename only when the running season takes the new name: a season that keeps the old name keeps its label too.
--
-- NO BACKFILL: the club change log holds 0 renames on dev and 0 on production (counts, 2026-12-08), and a coach-portal rename
-- left no record, so there is nothing to recover. A closed season with no stamp reads the current name, as before.
--
-- SERVICE ROLE ONLY. Functions are invisible to check:migrations: MANUAL_PROD_STEPS.json. Apply BEFORE the Session 5 code.

BEGIN;

ALTER TABLE public.rep_program_years ADD COLUMN IF NOT EXISTS team_name text;

ALTER TABLE public.rep_program_years DROP CONSTRAINT IF EXISTS rep_program_years_team_name_len;
ALTER TABLE public.rep_program_years
  ADD CONSTRAINT rep_program_years_team_name_len
  CHECK (team_name IS NULL OR char_length(team_name) BETWEEN 1 AND 100);

CREATE OR REPLACE FUNCTION public.rename_rep_team(
  p_team uuid,
  p_name text,
  p_running_keeps_old boolean DEFAULT false,
  p_fix_past boolean DEFAULT false
)
RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
DECLARE
  v_name text := btrim(coalesce(p_name, ''));
  v_old text;
BEGIN
  IF v_name = '' OR char_length(v_name) > 100 THEN
    RAISE EXCEPTION 'rename_rep_team: name must be 1 to 100 characters';
  END IF;

  SELECT t.name INTO v_old FROM rep_teams t WHERE t.id = p_team FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'rename_rep_team: no such team';
  END IF;

  IF v_name = v_old THEN
    RETURN v_old;
  END IF;

  IF p_fix_past THEN
    -- A closed season stamped with exactly the replaced name reads the new one again. Any other stamp stays.
    UPDATE rep_program_years
       SET team_name = NULL, updated_at = now()
     WHERE team_id = p_team AND status IN ('completed', 'archived') AND team_name = v_old;
  ELSE
    -- A closed season that reads the current name keeps it by being stamped.
    UPDATE rep_program_years
       SET team_name = v_old, updated_at = now()
     WHERE team_id = p_team AND status IN ('completed', 'archived') AND team_name IS NULL;
  END IF;

  IF p_running_keeps_old THEN
    UPDATE rep_program_years
       SET team_name = v_old, updated_at = now()
     WHERE team_id = p_team AND status NOT IN ('completed', 'archived') AND team_name IS NULL;
  ELSE
    UPDATE rep_program_years
       SET team_name = NULL, updated_at = now()
     WHERE team_id = p_team AND status NOT IN ('completed', 'archived') AND team_name IS NOT NULL;
  END IF;

  UPDATE rep_teams SET name = v_name, updated_at = now() WHERE id = p_team;
  RETURN v_old;
END;
$$;

REVOKE ALL ON FUNCTION public.rename_rep_team(uuid, text, boolean, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rename_rep_team(uuid, text, boolean, boolean) TO service_role;

-- The coach portal's rename: same body as 517, with the two choices and the one routine for the name. DROP first: a second
-- signature next to the old one would make a two-argument call ambiguous.
DROP FUNCTION IF EXISTS public.rename_team_workspace(uuid, text);

CREATE OR REPLACE FUNCTION public.rename_team_workspace(
  p_team uuid,
  p_name text,
  p_running_keeps_old boolean DEFAULT false,
  p_fix_past boolean DEFAULT false
)
RETURNS TABLE (team_name text, workspace_name text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
DECLARE
  v_name text := btrim(coalesce(p_name, ''));
  v_old text;
  v_org uuid;
  v_ws team_workspaces%ROWTYPE;
BEGIN
  IF v_name = '' OR char_length(v_name) > 40 THEN
    RAISE EXCEPTION 'rename_team_workspace: name must be 1 to 40 characters';
  END IF;

  SELECT t.name, t.org_id INTO v_old, v_org FROM rep_teams t WHERE t.id = p_team FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'rename_team_workspace: no such team';
  END IF;

  SELECT w.* INTO v_ws FROM team_workspaces w WHERE w.workspace_org_id = v_org AND w.rep_team_id = p_team;
  IF NOT FOUND OR NOT EXISTS (
    SELECT 1 FROM organizations o
     WHERE o.id = v_org
       AND (o.account_kind = 'team_workspace' OR o.plan_id = 'team')
       AND coalesce(o.team_workspace_status, '') NOT IN ('org_owned', 'archived')
  ) THEN
    RAISE EXCEPTION 'rename_team_workspace: not a running Premium workspace''s team';
  END IF;

  PERFORM rename_rep_team(p_team, v_name, p_running_keeps_old, p_fix_past);
  UPDATE organizations SET name = v_name || ' Coaches Portal' WHERE id = v_org;

  IF v_ws.basic_coach_team_id IS NOT NULL THEN
    UPDATE basic_coach_teams
       SET name = v_name, normalized_name = lower(v_name), updated_at = now()
     WHERE id = v_ws.basic_coach_team_id;
  END IF;

  UPDATE chat_rooms
     SET name = v_name || ' staff'
   WHERE org_id = v_org AND surface = 'coach_peer' AND ref_sub_id = p_team AND name = v_old || ' staff';

  UPDATE assistant_invite_tokens
     SET team_name = v_name
   WHERE team_id = p_team AND status IN ('pending', 'pending_approval');

  -- The season LABEL "{old} {year}" follows only a running season that takes the new name.
  IF NOT p_running_keeps_old THEN
    UPDATE rep_program_years
       SET name = v_name || ' ' || year, updated_at = now()
     WHERE team_id = p_team AND status NOT IN ('completed', 'archived') AND name = v_old || ' ' || year;
  END IF;

  RETURN QUERY SELECT v_name, v_name || ' Coaches Portal';
END;
$$;

REVOKE ALL ON FUNCTION public.rename_team_workspace(uuid, text, boolean, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rename_team_workspace(uuid, text, boolean, boolean) TO service_role;

COMMIT;
