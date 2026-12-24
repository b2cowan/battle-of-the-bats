-- ---------------------------------------------------------------
-- 674 · A club has a time zone (owner 2026-12-23, Club website loose ends ask 1; plan CLUB_TIME_ZONE_PLAN.md Stage 1)
--
-- One new column on the club: `organizations.time_zone`, one of seven Canadian zones, default `America/Toronto`. Every club
-- that exists today (and every team-workspace and preview club) keeps Eastern, so NOTHING changes for anyone until a later
-- stage switches the choice on. The column does nothing by itself: no screen, function or email reads it yet.
--
-- The list is a CHECK, not a lookup table: adding a zone later is one new migration line, and a value outside the list can
-- never be stored. Saskatchewan has its own entry (America/Regina: no daylight saving); Newfoundland is the half-hour zone.
-- No grant is needed: `anon` and `authenticated` hold no read on `organizations` (the server reads it).
-- No data is written. Re-runnable.
-- ---------------------------------------------------------------

BEGIN;
SET LOCAL lock_timeout = '15s';

ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS time_zone text NOT NULL DEFAULT 'America/Toronto';

ALTER TABLE public.organizations DROP CONSTRAINT IF EXISTS organizations_time_zone_check;
ALTER TABLE public.organizations
  ADD CONSTRAINT organizations_time_zone_check
  CHECK (time_zone IN (
    'America/St_Johns', 'America/Halifax', 'America/Toronto', 'America/Winnipeg',
    'America/Regina', 'America/Edmonton', 'America/Vancouver'
  ));

COMMENT ON COLUMN public.organizations.time_zone IS
  'The club''s clock (mig 674, 2026-12-23): one of seven Canadian zones, default America/Toronto. Read through orgTimeZone() in lib/timezone.ts, never directly. Not read by any screen until the time-zone plan''s later stages; the choice appears in Settings last.';

COMMIT;
