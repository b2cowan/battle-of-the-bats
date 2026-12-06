-- ---------------------------------------------------------------
-- Migration 602 — the sign-up form's retention clock failed on every production run (2026-11-23 to 2026-12-05).
--
-- WHAT WENT WRONG: mig 518/519's club_form_retention_sweep() clears its scratch list with a bare
-- `DELETE FROM club_form_retention_due;`. The API reaches the database as the `authenticator` role, which preloads the
-- `safeupdate` library (session_preload_libraries = supautils, safeupdate, the same on dev and production); safeupdate
-- refuses any DELETE or UPDATE without a WHERE, SQLSTATE 21000 (cardinality_violation). Every six-hourly run died on that
-- first write ("the retention clock failed: 21000" in the production logs; 49 audit rows read "retention failed").
-- It never showed on dev because every dev test reached the function over the Management API (no safeupdate), and the
-- sweep route has never run on dev (0 audit rows).
--
-- WHAT CHANGES: club_form_retention_sweep() — mig 519's body, unchanged, except the one DELETE now has `WHERE true`.
-- Same signature, same grants, nothing else.
--
-- RULE THIS TEACHES: a function the app calls over the API (supabase.rpc) may not hold a bare DELETE or UPDATE.
-- tests/unit/migration-bare-write-guard.test.ts holds every migration from this one on to it.
--
-- A function replacement check:migrations cannot see: MANUAL_PROD_STEPS.json. Re-runnable.
-- ---------------------------------------------------------------

BEGIN;

CREATE OR REPLACE FUNCTION public.club_form_retention_sweep()
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
DECLARE v_removed integer;
BEGIN
  CREATE TEMP TABLE IF NOT EXISTS club_form_retention_due (form_id uuid PRIMARY KEY) ON COMMIT DROP;
  -- `WHERE true`: the API's database login refuses a DELETE with no WHERE (safeupdate, SQLSTATE 21000).
  DELETE FROM club_form_retention_due WHERE true;
  INSERT INTO club_form_retention_due (form_id)
  SELECT f.id FROM club_forms f
    JOIN league_seasons s ON f.owner_table = 'league_seasons' AND s.id = f.owner_id
   WHERE (s.finished_at IS NOT NULL AND s.finished_at <= now() - interval '90 days')
      -- Never marked finished: 120 days after its last day. A season reopened after its finish is not "never finished"
      -- (owner call 2, mig 519): it waits for its next finish.
      OR (s.finished_at IS NULL AND s.reopened_at IS NULL AND league_season_last_day(s) < current_date - 120);

  -- A health answer, or any file answer: emptied and stamped. The record says only "Removed {date}" / "File removed {date}";
  -- the file's stored object goes through the removal list.
  WITH gone AS (
    UPDATE club_form_answers a
       SET value_text = NULL, value_choice_ids = NULL, value_bool = NULL, value_date = NULL, removed_at = now()
      FROM club_form_retention_due d, club_form_questions q
     WHERE a.form_id = d.form_id AND q.id = a.question_id AND a.removed_at IS NULL
       AND (q.health OR q.question_type = 'file')
    RETURNING 1
  )
  SELECT count(*) INTO v_removed FROM gone;

  -- The family's own name for the file goes too: only "File removed {date}" is left (/legal Part 3 F1).
  UPDATE club_form_files fl SET status = 'removed', removed_at = now(), file_name = 'removed'
    FROM club_form_retention_due d
   WHERE fl.form_id = d.form_id AND fl.status <> 'removed';

  DELETE FROM club_form_answer_clears c USING club_form_retention_due d WHERE c.form_id = d.form_id;

  RETURN v_removed;
END $$;
REVOKE ALL ON FUNCTION public.club_form_retention_sweep() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.club_form_retention_sweep() TO service_role;

COMMIT;
