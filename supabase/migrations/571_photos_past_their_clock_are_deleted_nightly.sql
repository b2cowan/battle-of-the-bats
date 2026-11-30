-- 571_photos_past_their_clock_are_deleted_nightly.sql
--
-- WATCHED AUTOMATION — the owner's word 2026-11-30 (Club Website Stage 3, "Session 3F schedule": pasting that prompt is the
-- owner asking for this change; the time confirmed in the same conversation, "4:13 a.m. (Recommended)"; AGENCY_RULES: shared
-- automation changes only on the owner's word in the conversation; its own commit). Schedules the club photo clear-out
-- (Session 3F, committed 15db723c0): every night the database calls POST /api/platform-admin/club-photos-sweep on the app, the
-- same way migrations 504, 516 and 548 call their jobs (migration 183's public.app_cron_http_tick(job, path); 502's one-use
-- receipt).
--
-- What one run does (lib/club-photos-sweep.ts, four parts, each on its own so one failing never keeps another past its day):
--   1. a photo past its clock (photos.clear_after: 12 months after it was sent or last shown, whichever is later; 90 days
--      after a family's No or our staff's take-off) and on no page is deleted, which queues its stored file;
--   2. a "photo shelf was full" refusal (photo_send_refusals) is deleted 90 days after it was made;
--   3. every file on the removal queue (photo_storage_removals) is removed from the private club-photos bucket;
--   4. a bucket file older than 24 hours with no photo row is removed.
-- It writes one counts-only platform_audit_log row ('club_photos_sweep'): never a path, a photo, a name or a club. Idempotent.
-- It runs whether or not the photo switch is on: retention is about what is stored. Until this schedule exists NOTHING
-- clears by the clock, so the upcoming Privacy Policy's retention sentences (12 months; 90 days after a No) wait for it, and
-- the photo switch is not turned on before it exists (build prompt, Release order step 5).
--
-- Adds NO tables and NO columns: the check:migrations drift gate CANNOT detect production missing it (MANUAL_PROD_STEPS.json).
-- Until the deployed app carries the route the tick is a harmless 404 nobody reads. On production, create it only AFTER the
-- Session 3F code is serving (and after mig 566, which the photo tables' last shape needs).
--
-- At 09:13 GMT = 4:13 a.m. in Toronto in winter, 5:13 a.m. in summer (pg_cron runs in GMT): between bank-check-drafts-sweep
-- (08:55 GMT) and invitation-sweep-nightly (09:25 GMT), on a minute no other job uses — the five-minute jobs take every
-- multiple of 5, two-step-resets-hourly takes :07, club-form-files-sweep takes :37.
-- cron.schedule(name, ...) upserts by (jobname, username), so re-applying is idempotent.

select cron.schedule(
  'club-photos-sweep',
  '13 9 * * *',
  $job$ set statement_timeout = '60s'; select public.app_cron_http_tick('club_photos_sweep', '/api/platform-admin/club-photos-sweep'); $job$
);
