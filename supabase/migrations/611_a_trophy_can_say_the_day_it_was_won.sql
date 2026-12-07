-- 611 · A trophy can say the day it was won (owner 2026-12-07, after Session 8A).
--
-- Plan of record: docs/projects/active/CLUB_WEBSITE_STAGE8_BUILD_PROMPT.md ("The day it was won").
--
--   club_trophies.won_on: optional. The day it was won; for a tournament, its last day. So a team's own view can show its season
--   in the order it happened (8C's "By team"). `year` stays required and stays the season: many old banners carry only a year.
--   The date may fall a calendar year either side of `year` (a "2026" winter season can win in December 2025); further off is a
--   typo. "Not in the future" is the app's rule only: a CHECK must not read the clock.
--
-- Adds one nullable column and one CHECK. Grants and RLS are mig 609's (a column inherits them). Re-runnable.
-- ---------------------------------------------------------------

BEGIN;

ALTER TABLE public.club_trophies ADD COLUMN IF NOT EXISTS won_on date;

ALTER TABLE public.club_trophies DROP CONSTRAINT IF EXISTS club_trophies_won_on_near_year;
ALTER TABLE public.club_trophies ADD CONSTRAINT club_trophies_won_on_near_year
  CHECK (won_on IS NULL OR EXTRACT(YEAR FROM won_on) BETWEEN year - 1 AND year + 1);

COMMENT ON COLUMN public.club_trophies.won_on IS
  'Optional: the day it was won (a tournament''s last day). Within a calendar year either side of year, which stays the season. NULL = the club did not say; never filled in from the year.';

COMMIT;
