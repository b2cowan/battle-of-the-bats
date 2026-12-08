-- 614 · A trophy the club added itself from "Waiting on coaches" keeps its tournament (owner 2026-12-07).
--
-- The gap: the coach's card could say only what the COACH had sent. "Add it yourself" saved a `typed` trophy that mig 609 forbade
-- from pointing at the tournament, so the coach read "How did you finish?" with no finish under it. The card now reads the finish
-- from the club's own trophy, found by source_event_id (lib/club-trophy-placings.ts).
--
--   · CHECK club_trophies_source_ids_fit_source: a `typed` row MAY now carry source_event_id (and still no tournament, division or
--     league division). `import` still carries no source id at all; the other three sources are unchanged. mig 609's
--     one-per-tournament unique index covers these rows too.
--
-- No backfill: a trophy added this way before this migration kept no link, and nothing on the row says which tournament it was.
-- No column, grant, policy or data change. Re-runnable.
-- ---------------------------------------------------------------

BEGIN;

ALTER TABLE public.club_trophies DROP CONSTRAINT IF EXISTS club_trophies_source_ids_fit_source;
ALTER TABLE public.club_trophies ADD CONSTRAINT club_trophies_source_ids_fit_source CHECK (
  (source = 'typed'
     AND num_nonnulls(source_tournament_id, source_division_id, source_league_division_id) = 0)
  OR (source = 'import'
     AND num_nonnulls(source_event_id, source_tournament_id, source_division_id, source_league_division_id) = 0)
  OR (source = 'coach_report'
     AND num_nonnulls(source_tournament_id, source_division_id, source_league_division_id) = 0)
  OR (source = 'our_tournament'
     AND num_nonnulls(source_event_id, source_league_division_id) = 0)
  OR (source = 'house_league'
     AND num_nonnulls(source_event_id, source_tournament_id, source_division_id) = 0));

COMMIT;
