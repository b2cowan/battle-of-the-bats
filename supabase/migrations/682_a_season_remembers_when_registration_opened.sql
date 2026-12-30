-- 682_a_season_remembers_when_registration_opened.sql
--
-- Club seats Stage 4, Session 4C (build prompt docs/projects/active/CLUB_SEATS_STAGE4_BUILD_PROMPT.md; owner ruling 10 of 2026-12-23;
-- legal MUST 12 in docs/agents/legal/CLUB_SEATS_STAGE4_HANDOFFS_REVIEW.md). While registration is open the season's Overview shows
-- "Tell families it's open", whose email row is ticked by an every-family email sent AFTER registration opened. Nothing stored that
-- moment: registration_open_at is the form's planned date (typed, editable, and often earlier or later than the press).
--
-- WHAT CHANGES
--   league_seasons.registration_opened_at (NEW, timestamptz, nullable): when registration last opened. Set to now() by the season
--   route when a season that was not open becomes open (Open registration, Reopen registration, or a new close date on a season whose
--   close date had passed). Never cleared, never typed. A real moment. It names nobody.
--
-- ADDITIVE ONLY. Seasons opened before this keep NULL, and the card reads their planned open date instead.
-- ORDER: before any deploy carrying Session 4C (opening registration writes the column).
BEGIN;

ALTER TABLE public.league_seasons ADD COLUMN IF NOT EXISTS registration_opened_at timestamptz;

COMMENT ON COLUMN public.league_seasons.registration_opened_at IS
  'When registration last opened (the press, not the planned date). Mig 682. NULL on seasons opened before it.';

COMMIT;
