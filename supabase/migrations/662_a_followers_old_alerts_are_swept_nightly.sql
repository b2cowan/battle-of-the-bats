-- 662_a_followers_old_alerts_are_swept_nightly.sql
--
-- WATCHED AUTOMATION — needs the owner's yes in the conversation and its own commit (AGENCY_RULES 2026-09-26). Schedules
-- the nightly run of mig 661's public.follower_alerts_sweep().
--
-- What it does each night: deletes every follower alert (follower_alerts) more than 90 days after it arrived (a newer score
-- for the same game restarts the 90 days). Owner ruling 2026-12-18 (One app R1 Session 2: "90 days"); /legal MUST 5. Pure
-- SQL inside the database (no app call, no email), idempotent, and it touches only follower_alerts. The Inbox also never
-- lists a row past 90 days; this job is what removes one for a person who never opens it again.
--
-- Adds NO tables and NO columns: **the check:migrations drift gate CANNOT detect prod missing this migration**; it is
-- tracked in MANUAL_PROD_STEPS.json. ⚠ ORDER ON PRODUCTION: after mig 661. The pattern is mig 523's.
--
-- 08:47 GMT = 4:47 a.m. in Toronto in summer, 3:47 a.m. in winter, clear of the other daily jobs. cron.schedule(name, ...)
-- upserts by (jobname, username), so re-applying is idempotent.

select cron.schedule(
  'follower-alerts-sweep',
  '47 8 * * *',
  $job$ set statement_timeout = '30s'; select public.follower_alerts_sweep(); $job$
);
