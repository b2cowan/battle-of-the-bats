-- 651_people_saved_files_are_deleted_by_the_clock.sql
--
-- SCHEDULED AUTOMATION — written for the owner's word 2026-12-15 ("start Session 4": the retention sweep and its production
-- step, Board Ready Stage 3, build prompt Session 4 item 1). applied to dev 2026-12-15 on the owner's yes; production gets
-- it with the Stage 3 release.
-- Schedules the People file retention sweep (lib/club-people-retention-server.ts): every day the database calls
-- POST /api/platform-admin/people-retention on the app, the same way mig 643 calls the reminders (migration 183's
-- public.app_cron_http_tick(job, path); 502's one-use receipt).
--
-- What one run does: for every club that holds a saved People file (any plan), deletes the FILE when its club's file clock says
-- (30 days, 12 months or 36 months after the person's last role ended, whichever is later than the day the file was added;
-- never while the person has a live role; never for "Until I delete the files") or when it is the earlier copy of a renewal
-- 30 days on; writes the Audit log line first ('people_file_deleted', by the clock); then drains the removal queue (mig 639) so a
-- failed storage removal is retried daily. The dated record, the document and the person stay. One counts-only
-- platform_audit_log row ('people_retention_sweep').
--
-- Adds NO tables and NO columns: the check:migrations drift gate CANNOT detect production missing it (MANUAL_PROD_STEPS.json).
-- Until the deployed app carries the route the tick is a harmless 404 nobody reads. On production, create it only AFTER the
-- Stage 3 code is serving (and after migs 626, 639, 642). People stays off production until this has been read back.
--
-- At 09:53 GMT = 4:53 a.m. in Toronto in winter, 5:53 a.m. in summer (pg_cron runs in GMT): well before the club's day starts, so
-- a file is never deleted under someone working on it. A minute no other job uses.
-- cron.schedule(name, ...) upserts by (jobname, username), so re-applying is idempotent.

select cron.schedule(
  'people-retention-daily',
  '53 9 * * *',
  $job$ set statement_timeout = '60s'; select public.app_cron_http_tick('people_retention', '/api/platform-admin/people-retention'); $job$
);
