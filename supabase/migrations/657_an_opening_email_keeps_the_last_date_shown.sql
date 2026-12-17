-- 657 · Club Website Stage 9, Session 9B — "Email me when it opens": each waiting address keeps the last date its page showed
--
-- Build prompt: docs/projects/active/CLUB_WEBSITE_STAGE9_BUILD_PROMPT.md (Session 9B, /legal MUST 9); the drawing's tab 4:
-- "If the admin clears the date, or the season is closed or deleted, the button leaves the page and the waiting addresses
-- are deleted 60 days after the last date shown, unsent." 9A's review found the schema could not say when that was: a
-- cleared Form opens leaves no stamp, and a deleted season leaves a NULL target (owner yes 2026-12-17: keep the date).
--
-- last_date_shown — the clock's date for a row that has not been sent:
--   kind 'season': the season's Form opens DAY (the club's wall clock; registration_open_at is stored as typed with a
--                  literal Z, so its UTC date IS the club's day). The unsent row goes 60 days after it.
--   kind 'tryout': the team's LAST tryout day (a non-cancelled session, in the club's zone). The unsent row goes once it
--                  has passed.
-- Written at the sign-up (the page showed it) and moved forward by the 5-minute job while the target still has a date
-- (a moved date moves the clock; a cleared date, a closed or deleted season, or a removed day leaves the last one). A
-- SENT row's clock is its sent_at (proof kept 3 years), so this column no longer matters once it went.
--
-- Backfill: rows already waiting on dev take their target's date now, else the day they signed up (nothing better is known).

BEGIN;

ALTER TABLE public.club_opening_email_signups ADD COLUMN IF NOT EXISTS last_date_shown date;

UPDATE public.club_opening_email_signups s
   SET last_date_shown = (ls.registration_open_at AT TIME ZONE 'UTC')::date
  FROM public.league_seasons ls
 WHERE s.last_date_shown IS NULL AND s.kind = 'season' AND ls.id = s.season_id AND ls.registration_open_at IS NOT NULL;

UPDATE public.club_opening_email_signups s
   SET last_date_shown = d.last_day
  FROM (
    SELECT program_year_id, max((starts_at AT TIME ZONE 'America/Toronto')::date) AS last_day
      FROM public.rep_tryout_sessions
     WHERE status <> 'cancelled'
     GROUP BY program_year_id
  ) d
 WHERE s.last_date_shown IS NULL AND s.kind = 'tryout' AND d.program_year_id = s.program_year_id;

UPDATE public.club_opening_email_signups
   SET last_date_shown = (created_at AT TIME ZONE 'America/Toronto')::date
 WHERE last_date_shown IS NULL;

ALTER TABLE public.club_opening_email_signups ALTER COLUMN last_date_shown SET NOT NULL;

-- The job's clock reads the unsent rows by this date.
CREATE INDEX IF NOT EXISTS club_opening_email_signups_unsent_clock
  ON public.club_opening_email_signups (last_date_shown) WHERE sent_at IS NULL;

COMMENT ON COLUMN public.club_opening_email_signups.last_date_shown IS
  'Stage 9B (mig 657): the last date the page showed for this target: the Form opens day (season; unsent goes 60 days after) or the last tryout day (tryout; unsent goes once it passed). Moved forward by the opening-emails job while the target still has a date; a cleared or deleted target keeps the last one.';

COMMIT;
