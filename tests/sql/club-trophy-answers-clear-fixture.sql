-- Mig 615: a coach's old trophy answer is cleared after a year (Club Website Stage 8, Session 8C-2, build item 4). Runs on DEV only
-- and leaves nothing behind (ROLLBACK).
--   node scripts/apply-migration-api.mjs tests/sql/club-trophy-answers-clear-fixture.sql
-- Each DO block raises 'FAIL …' when a rule does not hold; a clean run prints nothing but success.
-- It makes eight outside tournaments on one of dev's rep seasons; they, the rows it writes, and anything the clean-up clears on dev
-- while it runs, are rolled back.
BEGIN;

CREATE TEMP TABLE t_season ON COMMIT DROP AS
SELECT y.id AS program_year_id, y.team_id, t.org_id FROM public.rep_program_years y JOIN public.rep_teams t ON t.id = y.team_id
 ORDER BY y.created_at LIMIT 1;

CREATE TEMP TABLE t_ev (id uuid, n integer) ON COMMIT DROP;
WITH made AS (
  INSERT INTO public.rep_team_events (program_year_id, team_id, org_id, event_type, name, starts_at)
  SELECT s.program_year_id, s.team_id, s.org_id, 'external_tournament', 'Fixture 615 tournament ' || g, now() - interval '3 years'
    FROM t_season s CROSS JOIN generate_series(1, 8) g
  RETURNING id, name
)
INSERT INTO t_ev SELECT id, split_part(name, ' ', 4)::integer FROM made;

DO $$ BEGIN
  IF (SELECT count(*) FROM t_ev) < 8 THEN RAISE EXCEPTION 'FAIL 0: dev needs one rep season to hang eight tournaments on'; END IF;
END $$;

-- A · open, sent 13 months ago: cleared.            B · open "Nothing to report", 13 months: cleared.
-- C · open, sent 11 months ago: kept.               D · open, sent 13 months ago, put back a month ago: kept (a fresh 12 months).
-- E · skipped 13 months ago (reminded once): cleared, the reminder kept.
-- F · sent two years ago, skipped a month ago: kept.  G · added two years ago (its trophy is in the case): kept.
-- H · never answered, only the reminder: untouched.
INSERT INTO public.club_trophy_reports (event_id, answer, finish_text, answered_by, answered_at, reminded_at, closed_how, closed_by, closed_at, reopened_at)
SELECT id,
  CASE n WHEN 1 THEN 'champions' WHEN 2 THEN 'none' WHEN 3 THEN 'second' WHEN 4 THEN 'other' WHEN 5 THEN 'third'
         WHEN 6 THEN 'champions' WHEN 7 THEN 'second' ELSE NULL END,
  CASE n WHEN 4 THEN 'Semi-finalists' ELSE NULL END,
  NULL,
  CASE n WHEN 1 THEN now() - interval '13 months' WHEN 2 THEN now() - interval '13 months' WHEN 3 THEN now() - interval '11 months'
         WHEN 4 THEN now() - interval '13 months' WHEN 5 THEN now() - interval '14 months' WHEN 6 THEN now() - interval '2 years'
         WHEN 7 THEN now() - interval '2 years' ELSE NULL END,
  CASE n WHEN 5 THEN now() - interval '14 months' WHEN 8 THEN now() - interval '2 years' ELSE NULL END,
  CASE n WHEN 5 THEN 'dismissed' WHEN 6 THEN 'dismissed' WHEN 7 THEN 'added' ELSE NULL END,
  NULL,
  CASE n WHEN 5 THEN now() - interval '13 months' WHEN 6 THEN now() - interval '1 month' WHEN 7 THEN now() - interval '2 years' ELSE NULL END,
  CASE n WHEN 4 THEN now() - interval '1 month' ELSE NULL END
FROM t_ev;

SELECT public.club_trophy_reports_clear_old();

DO $$
DECLARE r record;
BEGIN
  FOR r IN SELECT t.n, c.* FROM t_ev t JOIN public.club_trophy_reports c ON c.event_id = t.id ORDER BY t.n LOOP
    IF r.n IN (1, 2, 5) THEN
      IF r.answer IS NOT NULL OR r.finish_text IS NOT NULL OR r.answered_at IS NOT NULL OR r.answered_by IS NOT NULL
         OR r.closed_how IS DISTINCT FROM 'cleared' OR r.closed_by IS NOT NULL OR r.closed_at IS NULL THEN
        RAISE EXCEPTION 'FAIL 1: row % was not emptied and closed as cleared', r.n;
      END IF;
    ELSIF r.answer IS NULL AND r.n <> 8 THEN
      RAISE EXCEPTION 'FAIL 2: row % lost its answer', r.n;
    END IF;
    IF r.n = 5 AND r.reminded_at IS NULL THEN RAISE EXCEPTION 'FAIL 3: the cleared row lost its reminder stamp'; END IF;
    IF r.n = 4 AND r.reopened_at IS NULL THEN RAISE EXCEPTION 'FAIL 4: a put-back answer lost its fresh start'; END IF;
    IF r.n = 7 AND r.closed_how <> 'added' THEN RAISE EXCEPTION 'FAIL 5: an added answer was touched'; END IF;
    IF r.n = 8 AND (r.closed_how IS NOT NULL OR r.reminded_at IS NULL) THEN RAISE EXCEPTION 'FAIL 6: a never-answered row was touched'; END IF;
  END LOOP;
  IF (SELECT count(*) FROM t_ev t JOIN public.club_trophy_reports c ON c.event_id = t.id) <> 8 THEN
    RAISE EXCEPTION 'FAIL 7: a row was deleted (it must be emptied, never deleted)';
  END IF;
END $$;

-- Idempotent: a second run clears nothing more of these.
DO $$ BEGIN
  PERFORM public.club_trophy_reports_clear_old();
  IF (SELECT count(*) FROM t_ev t JOIN public.club_trophy_reports c ON c.event_id = t.id WHERE c.closed_how = 'cleared') <> 3 THEN
    RAISE EXCEPTION 'FAIL 8: a second run changed the count';
  END IF;
END $$;

-- A cleared row holds no answer and no person (CHECK club_trophy_reports_cleared_is_empty).
DO $$ BEGIN
  BEGIN
    UPDATE public.club_trophy_reports SET answer = 'champions', answered_at = now()
     WHERE event_id = (SELECT id FROM t_ev WHERE n = 1);
    RAISE EXCEPTION 'FAIL 9: a cleared row took an answer back';
  EXCEPTION WHEN check_violation THEN NULL; END;
END $$;

-- Only the server runs it.
DO $$ BEGIN
  IF has_function_privilege('anon', 'public.club_trophy_reports_clear_old()', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.club_trophy_reports_clear_old()', 'EXECUTE') THEN
    RAISE EXCEPTION 'FAIL 10: the clean-up is callable from a browser';
  END IF;
END $$;

ROLLBACK;
