-- 610_a_goal_names_the_test_that_shows_it.sql
--
-- Coach Awards and Goals, Stage 1 (plan docs/projects/active/COACH_AWARDS_GOALS_PLAN.md §6 Stage 1, asks G1–G3 ruled
-- 2026-12-06; build prompt COACH_AWARDS_GOALS_STAGE1_BUILD_PROMPT.md). A goal can name the test or skill that shows it,
-- and a review keeps the result it showed. Shape settled with /db 2026-12-06, owner go 2026-12-07.
--
-- WHAT CHANGES:
--   rep_player_development_goals.shown_by_type_id (new, uuid, NULL) — the team's own test or skill this goal is shown by.
--     Composite FK (shown_by_type_id, team_id) → rep_team_measurable_types(id, team_id), so the database itself refuses a
--     definition from another team. ON DELETE SET NULL (shown_by_type_id) only — a definition can be DELETED only while
--     nothing is recorded against it (dictionary, rep_team_measurable_types gotcha 10), and then the goal simply stops
--     naming it; the column list keeps team_id (NOT NULL) out of the SET NULL. A RETIRED definition stays named.
--   rep_development_goal_reviews.shown_type_id / shown_type_name / shown_result / shown_on (new, all NULL together or all
--     set) — the result the review sheet showed, as a COPY in its own words ("79 km/h", "2 of 3 in range", a skill's
--     rating word) with the test's name and the result's date. Deliberately not ids into the result rows (those already
--     exist as evidence_measurable_ids and turn into "no longer on record" when a result is corrected or removed) and not
--     a number + unit (a range test's result is a count, not a value in the unit). shown_type_id is NOT a FK, for the
--     evidence lists' reason: a later delete must never rewrite a past review. Written only by the review POST, which
--     works the result out on the server from the goal's named test at the moment of saving; an edit never changes it.
-- No backfill, no data change. RLS unchanged: both tables' existing policies cover every column.

BEGIN;

ALTER TABLE public.rep_player_development_goals ADD COLUMN IF NOT EXISTS shown_by_type_id uuid;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'rep_player_development_goals_shown_by_type_fkey') THEN
    ALTER TABLE public.rep_player_development_goals
      ADD CONSTRAINT rep_player_development_goals_shown_by_type_fkey
      FOREIGN KEY (shown_by_type_id, team_id) REFERENCES public.rep_team_measurable_types(id, team_id)
      ON DELETE SET NULL (shown_by_type_id);
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS rep_player_development_goals_shown_by_idx
  ON public.rep_player_development_goals(shown_by_type_id) WHERE shown_by_type_id IS NOT NULL;
COMMENT ON COLUMN public.rep_player_development_goals.shown_by_type_id IS
  'The team''s own test or skill this goal is shown by (Coach Awards and Goals Stage 1, mig 610). Optional. A link shows and never grades: a result never changes the goal''s status. SET NULL when a definition with no records is deleted; a retired one stays named.';

ALTER TABLE public.rep_development_goal_reviews ADD COLUMN IF NOT EXISTS shown_type_id uuid;
ALTER TABLE public.rep_development_goal_reviews ADD COLUMN IF NOT EXISTS shown_type_name text;
ALTER TABLE public.rep_development_goal_reviews ADD COLUMN IF NOT EXISTS shown_result text;
ALTER TABLE public.rep_development_goal_reviews ADD COLUMN IF NOT EXISTS shown_on date;
-- Dropped and re-added, so a re-run lands the current rule. The two IS NOT NULLs are what make "all or none" true: a
-- length test on a NULL is NULL, and a CHECK accepts NULL.
ALTER TABLE public.rep_development_goal_reviews DROP CONSTRAINT IF EXISTS rep_development_goal_reviews_shown_check;
ALTER TABLE public.rep_development_goal_reviews
  ADD CONSTRAINT rep_development_goal_reviews_shown_check CHECK (
    (shown_type_id IS NULL AND shown_type_name IS NULL AND shown_result IS NULL AND shown_on IS NULL)
    OR (shown_type_id IS NOT NULL AND shown_on IS NOT NULL
        AND shown_type_name IS NOT NULL AND shown_result IS NOT NULL
        AND char_length(btrim(shown_type_name)) BETWEEN 1 AND 40
        AND char_length(btrim(shown_result)) BETWEEN 1 AND 80));
COMMENT ON COLUMN public.rep_development_goal_reviews.shown_type_id IS
  'The test or skill whose result this review showed (mig 610). Not a FK, like the evidence lists: a later delete never rewrites a past review. NULL with the other three shown_ columns when the review showed no result.';
COMMENT ON COLUMN public.rep_development_goal_reviews.shown_type_name IS
  'The test or skill''s name as the review showed it — a copy, so the line still reads if the definition is deleted.';
COMMENT ON COLUMN public.rep_development_goal_reviews.shown_result IS
  'The result the review showed, in its own words: a test''s headline ("79 km/h", "2 of 3 in range") or a skill''s rating word. A copy: correcting or removing a result later does not change it.';
COMMENT ON COLUMN public.rep_development_goal_reviews.shown_on IS
  'The date of the result the review showed (the result''s date, not the review''s).';

COMMIT;
