-- 658 · Club Website Stage 9, Session 9B — "Email me when it opens" runs every five minutes
--
-- SCHEDULER AUTOMATION (AGENCY_RULES 2026-09-26): asked for and approved by the owner in the 9B session, 2026-12-17 ("Every
-- 5 minutes", one job for the sends and the clocks). Its own commit.
--
-- Schedules `opening-emails` ('*/5 * * * *') calling POST /api/platform-admin/opening-emails through app_cron_http_tick
-- (mig 183; one-use receipt, mig 502). Each run:
--   (1) sends the one email to every visitor waiting on a house league season whose Form opens has passed (a moved date is
--       read again on the next tick), and to any tryout row the club admin's Open sign-ups press could not reach;
--   (2) runs the clocks: unsent rows 60 days after the last Form opens date shown or once the last tryout day has passed,
--       sent rows (the proof of the yes) 3 years after the send.
-- Rows are claimed before the send, so a double fire never sends twice; a lost tick is harmless.
--
-- Adds no tables or columns, so the drift check can't see it: tracked in MANUAL_PROD_STEPS.json. Before the route is
-- serving, the tick is a harmless 404. cron.schedule upserts by job name, so re-applying is a no-op.

select cron.schedule(
  'opening-emails',
  '*/5 * * * *',
  $job$ set statement_timeout = '60s'; select public.app_cron_http_tick('opening_emails_tick', '/api/platform-admin/opening-emails'); $job$
);
