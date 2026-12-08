-- 616_a_coachs_old_answer_is_cleared_nightly.sql
--
-- WATCHED AUTOMATION (owner's go 2026-12-08, Club Website Stage 8 Session 8C-2, build item 4: "Go: write 616"). Schedules the
-- nightly run of the trophy-answer clock. Committed on its own (AGENCY_RULES: shared automation changes in its own commit).
--
-- What it does each night: public.club_trophy_reports_clear_old() (mig 615) empties a coach's answer to "How did you finish?",
-- and who sent it, 12 months after it was sent when the club never acted on it ("Put it back" restarts the 12 months), or 12
-- months after the club skipped it, and closes the row as 'cleared'. It never deletes a row and never touches an answer whose
-- trophy is in the case. Pure SQL inside the database (no app call, no email, no file), idempotent (a cleared row has no answer
-- and never matches again), and it touches only club_trophy_reports. The question began 2026-12-07, so the first run that
-- clears anything on production is in December 2027.
--
-- Adds NO tables and NO columns: **the check:migrations drift gate CANNOT detect prod missing this migration**; it is tracked in
-- MANUAL_PROD_STEPS.json. ⚠ ORDER ON PRODUCTION: after mig 615 (the function it calls). The pattern is mig 493's.
--
-- 09:19 GMT = 5:19 a.m. in Toronto in summer, 4:19 a.m. in winter (a free minute: the photo sweep is 9:13, invitations 9:25).
-- cron.schedule(name, ...) upserts by (jobname, username), so re-applying is idempotent.

select cron.schedule(
  'trophy-answers-clear-nightly',
  '19 9 * * *',
  $job$ set statement_timeout = '60s'; select public.club_trophy_reports_clear_old(); $job$
);
