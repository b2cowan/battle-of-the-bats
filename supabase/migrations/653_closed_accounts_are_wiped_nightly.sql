-- 653_closed_accounts_are_wiped_nightly.sql
--
-- SCHEDULER AUTOMATION, its own commit (owner's go required in conversation, AGENCY_RULES 2026-09-26). Close my account,
-- Stage 6 (plan §8, docs/projects/active/CLOSE_MY_ACCOUNT_PLAN.md): once a night the database calls
-- POST /api/platform-admin/account-closures-nightly on the app, the same way migration 504 calls the invitation sweep,
-- through migration 502's receipt-carrying tick.
--
-- What it does each night (lib/account-closures-nightly.ts, lib/account-close.ts `wipeClosure`): every closure still
-- `closed` whose 14 days and one grace hour are past, oldest first, at most 25 a night: the day-14 email (13b) once, then the
-- person's sign-in and contact details go (kept as a club's name where records name them, else the account is deleted), a
-- paid coach team no other staff carries on is deleted with its plan ended (S6-3), and the closure gets its dated line.
-- Idempotent.
--
-- Adds NO tables and NO columns: **the check:migrations drift gate CANNOT detect prod missing this migration**; it is
-- tracked in MANUAL_PROD_STEPS.json. ORDER, load-bearing: mig 502 and 652 first, then the code serving on production, THEN
-- this (before the route exists the tick is a harmless 404). cron.schedule(name, ...) upserts by (jobname, username), so
-- re-applying is idempotent.
--
-- At 09:37 UTC (early morning across Canada), clear of the daily jobs (08:05 to 09:25, 09:53) and the five-minute jobs.

select cron.schedule(
  'account-closures-nightly',
  '37 9 * * *',
  $job$ set statement_timeout = '60s'; select public.app_cron_http_tick('account_closures_tick', '/api/platform-admin/account-closures-nightly'); $job$
);
