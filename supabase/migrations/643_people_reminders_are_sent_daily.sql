-- 643_people_reminders_are_sent_daily.sql
--
-- SCHEDULED AUTOMATION — the owner's word 2026-12-14 (Board Ready Stage 3, Session 3: the owner's prompt asks for "the
-- scheduled reminder sweep and its production step"; the dev apply confirmed the same conversation, "Yes, apply to dev").
-- Schedules the People document reminders (lib/club-people-reminders-server.ts): every day the database calls
-- POST /api/platform-admin/people-reminders on the app, the same way migrations 504, 548 and 571 call their jobs (migration
-- 183's public.app_cron_http_tick(job, path); 502's one-use receipt).
--
-- What one run does: for every club whose plan carries People, with Send reminders on and a contact email on its public site,
-- it emails each person helping now (their own switch on) once when a needed document's Due soon window starts and once on its
-- expiry day, each once per document (mig 642's claim). One counts-only platform_audit_log row ('people_reminders_sweep').
--
-- Adds NO tables and NO columns: the check:migrations drift gate CANNOT detect production missing it (MANUAL_PROD_STEPS.json).
-- Until the deployed app carries the route the tick is a harmless 404 nobody reads. On production, create it only AFTER the
-- Session 3 code is serving (and after mig 642). People stays off production until Stage 3 Session 4.
--
-- At 13:41 GMT = 8:41 a.m. in Toronto in winter, 9:41 a.m. in summer (pg_cron runs in GMT): a reminder reads in the morning, on
-- the same calendar day in Toronto as in GMT, so "expired today" names the right day. A minute no other job uses — the
-- five-minute jobs take every multiple of 5, two-step-resets-hourly takes :07, club-form-files-sweep takes :37.
-- cron.schedule(name, ...) upserts by (jobname, username), so re-applying is idempotent.

select cron.schedule(
  'people-reminders-daily',
  '41 13 * * *',
  $job$ set statement_timeout = '60s'; select public.app_cron_http_tick('people_reminders', '/api/platform-admin/people-reminders'); $job$
);
