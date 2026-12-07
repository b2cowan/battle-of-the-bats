-- 612 · A coach can say how the team finished; the club skips what it doesn't want (Club Website Stage 8, Session 8B, 2026-12-07).
--
-- Plan of record: docs/projects/active/CLUB_WEBSITE_ENHANCEMENTS_PLAN.md §7 "Stage 8 (Trophy case) … RULED 2026-12-06" (T8, T9, T12,
-- T14) and the build prompt docs/projects/active/CLUB_WEBSITE_STAGE8_BUILD_PROMPT.md, Session 8B. /legal:
-- docs/agents/legal/CLUB_WEBSITE_STAGE8_TROPHY_REVIEW.md "Redraw (2026-12-06)" §1 (coach offers), §2 (the reminder). Shape reviewed by
-- /db 2026-12-07 (two tables; org derived through the event; a conditional UPDATE as the race guard; a closed fact_seen shape).
--
--   1 · club_trophy_reports: a coach's answer about one outside tournament (a rep_team_events row of kind external_tournament),
--       and the one reminder's stamp. An answer is NOT a club_trophies row: an offer is in no count and no public read (MUST 12);
--       it becomes a trophy only when the club adds it. One row per tournament (the PK is the event). It carries NO org and NO team:
--       both are the event's (rep_team_events.org_id / team_id), so a team moving into a club (move_team_into_club re-keys the
--       event's org) takes its answers with it, and the team-move gate has nothing to classify. ⚠ A standalone team's events sit
--       under the coach's own workspace org: the CODE refuses a team that is not in a club (lib/club-trophy-reports.ts); the schema
--       cannot tell.
--       · answer: champions / second / third / other (the coach's words in finish_text, the 609 rule) / none ("Nothing to report",
--         /legal: the question is never pressure). Changeable until the club closes the row.
--       · reminded_at: the ONE automatic reminder (T9; owner 2026-12-07: a bell notice raised on read, no scheduled job). Stamped by a
--         conditional UPDATE … WHERE reminded_at IS NULL before the notice is sent, so two reads send one, and a failed send loses it
--         rather than doubling it.
--       · club_reminded_at/_by: the club's "Remind the coaches", at most one a day (the same conditional UPDATE).
--       · closed_how: added (the club added the answer: a club_trophies row with source coach_report and this source_event_id) /
--         dismissed (the club skipped it) / added_by_club (the club added it itself from Waiting on coaches). Closed = the coach can no
--         longer change it, and it leaves the club's lists.
--       · The coach's name is staff, shown on the club's side only (/legal Redraw §1); answered_by is never public.
--   2 · club_trophy_offer_skips: one of the product's own results the club skipped (T12), or a product trophy it later removed, so it
--       is not offered again. The offers themselves are worked out on read and stored only when added (club_trophies, with fact_seen).
--       Keyed on the tournament's division + tournament team, or the house league division + league team.
--   3 · club_trophies.fact_seen gets its closed shape (/db; 8A's /legal read: team, division and year, plus the standing read):
--       our_tournament {team_id, division_id, year, standing}; house_league {team_id, league_division_id, year, standing}. An offer
--       is added at 'champions' (a tournament) or 'first' / 'first_shared' (a house league); the changed notice's Update and Keep
--       re-read it, so it may later say 'second', 'third' (house league) or 'none' (no place now). No person, ever.
--   4 · One partial index on rep_team_events for "Waiting on coaches" (a club's outside tournaments, by the day they ended).
--
-- No column names a player, an MVP, a captain or a roster (guard test). RLS on, no policies, nothing to anon/authenticated; service_role
-- only. Re-runnable.
-- ---------------------------------------------------------------

BEGIN;

CREATE TABLE IF NOT EXISTS public.club_trophy_reports (
  event_id           uuid PRIMARY KEY REFERENCES public.rep_team_events(id) ON DELETE CASCADE,
  answer             text CHECK (answer IS NULL OR answer IN ('champions', 'second', 'third', 'other', 'none')),
  finish_text        text CHECK (finish_text IS NULL OR (char_length(btrim(finish_text)) BETWEEN 1 AND 40 AND finish_text = btrim(finish_text))),
  answered_by        uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  answered_at        timestamptz,
  reminded_at        timestamptz,
  club_reminded_at   timestamptz,
  club_reminded_by   uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  closed_how         text CHECK (closed_how IS NULL OR closed_how IN ('added', 'dismissed', 'added_by_club')),
  closed_by          uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  closed_at          timestamptz,
  created_at         timestamptz NOT NULL DEFAULT now(),
  -- The coach's own words only with another finish (a NULL answer must not pass: IS NOT DISTINCT FROM, /db).
  CONSTRAINT club_trophy_reports_finish_text_only_for_other CHECK ((answer IS NOT DISTINCT FROM 'other') = (finish_text IS NOT NULL)),
  CONSTRAINT club_trophy_reports_answer_has_when CHECK ((answer IS NULL) = (answered_at IS NULL)),
  CONSTRAINT club_trophy_reports_answered_by_has_when CHECK (answered_by IS NULL OR answered_at IS NOT NULL),
  CONSTRAINT club_trophy_reports_closed_has_when CHECK ((closed_how IS NULL) = (closed_at IS NULL)),
  CONSTRAINT club_trophy_reports_club_reminded_by_has_when CHECK (club_reminded_by IS NULL OR club_reminded_at IS NOT NULL),
  -- The club adds only a real finish ("Nothing to report" is never a trophy).
  CONSTRAINT club_trophy_reports_added_has_a_finish CHECK (closed_how IS DISTINCT FROM 'added' OR answer IN ('champions', 'second', 'third', 'other'))
);

CREATE INDEX IF NOT EXISTS club_trophy_reports_answered_by_idx ON public.club_trophy_reports (answered_by) WHERE answered_by IS NOT NULL;
CREATE INDEX IF NOT EXISTS club_trophy_reports_closed_by_idx ON public.club_trophy_reports (closed_by) WHERE closed_by IS NOT NULL;
CREATE INDEX IF NOT EXISTS club_trophy_reports_club_reminded_by_idx ON public.club_trophy_reports (club_reminded_by) WHERE club_reminded_by IS NOT NULL;

ALTER TABLE public.club_trophy_reports ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.club_trophy_reports FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.club_trophy_reports TO service_role;

CREATE TABLE IF NOT EXISTS public.club_trophy_offer_skips (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id               uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  source               text NOT NULL CHECK (source IN ('our_tournament', 'house_league')),
  division_id          uuid REFERENCES public.divisions(id) ON DELETE CASCADE,
  team_id              uuid REFERENCES public.teams(id) ON DELETE CASCADE,
  league_division_id   uuid REFERENCES public.league_divisions(id) ON DELETE CASCADE,
  league_team_id       uuid REFERENCES public.league_teams(id) ON DELETE CASCADE,
  skipped_by           uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  skipped_at           timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT club_trophy_offer_skips_ids_fit_source CHECK (
    (source = 'our_tournament' AND division_id IS NOT NULL AND team_id IS NOT NULL AND num_nonnulls(league_division_id, league_team_id) = 0)
    OR (source = 'house_league' AND league_division_id IS NOT NULL AND league_team_id IS NOT NULL AND num_nonnulls(division_id, team_id) = 0))
);

-- One skip per result and team. The division already implies the club, so it leads (/db).
CREATE UNIQUE INDEX IF NOT EXISTS club_trophy_offer_skips_one_per_tournament_team
  ON public.club_trophy_offer_skips (division_id, team_id) WHERE source = 'our_tournament';
CREATE UNIQUE INDEX IF NOT EXISTS club_trophy_offer_skips_one_per_league_team
  ON public.club_trophy_offer_skips (league_division_id, league_team_id) WHERE source = 'house_league';
CREATE INDEX IF NOT EXISTS club_trophy_offer_skips_org_idx ON public.club_trophy_offer_skips (org_id);
CREATE INDEX IF NOT EXISTS club_trophy_offer_skips_team_idx ON public.club_trophy_offer_skips (team_id) WHERE team_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS club_trophy_offer_skips_league_team_idx ON public.club_trophy_offer_skips (league_team_id) WHERE league_team_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS club_trophy_offer_skips_skipped_by_idx ON public.club_trophy_offer_skips (skipped_by) WHERE skipped_by IS NOT NULL;

ALTER TABLE public.club_trophy_offer_skips ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.club_trophy_offer_skips FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.club_trophy_offer_skips TO service_role;

-- What the product read, in a closed shape (no person; /db and /legal 2026-12-07).
ALTER TABLE public.club_trophies DROP CONSTRAINT IF EXISTS club_trophies_fact_seen_shape;
ALTER TABLE public.club_trophies ADD CONSTRAINT club_trophies_fact_seen_shape CHECK (
  fact_seen IS NULL
  OR (source = 'our_tournament'
      AND fact_seen ?& ARRAY['team_id', 'division_id', 'year', 'standing']
      AND (fact_seen - ARRAY['team_id', 'division_id', 'year', 'standing']) = '{}'::jsonb
      AND fact_seen->>'standing' IN ('champions', 'second', 'none'))
  OR (source = 'house_league'
      AND fact_seen ?& ARRAY['team_id', 'league_division_id', 'year', 'standing']
      AND (fact_seen - ARRAY['team_id', 'league_division_id', 'year', 'standing']) = '{}'::jsonb
      AND fact_seen->>'standing' IN ('first', 'first_shared', 'second', 'third', 'none')));

-- "Waiting on coaches": a club's outside tournaments by the day they ended. ends_at is optional (a one-day tournament), so "ended"
-- reads COALESCE(ends_at, starts_at) in the query and here alike.
CREATE INDEX IF NOT EXISTS rep_team_events_outside_tournament_end_idx
  ON public.rep_team_events (org_id, (COALESCE(ends_at, starts_at))) WHERE event_type = 'external_tournament';

COMMENT ON TABLE public.club_trophy_reports IS
  'Mig 612 (Club Website Stage 8B): a coach''s answer to "How did you finish?" about one outside tournament (rep_team_events, external_tournament), and the one reminder''s stamp. NOT a trophy: in no count and no public read until the club adds it. Org and team are the event''s (no copy). Service role only.';
COMMENT ON COLUMN public.club_trophy_reports.answer IS
  'champions / second / third / other (finish_text holds the coach''s words) / none ("Nothing to report"). NULL = not answered yet (a row can exist for the reminder''s stamp alone). Changeable until closed.';
COMMENT ON COLUMN public.club_trophy_reports.reminded_at IS
  'The ONE automatic reminder (T9): a bell notice raised when the team''s schedule is read two or more days after the end. Stamped once, before the notice is sent; never repeated.';
COMMENT ON COLUMN public.club_trophy_reports.club_reminded_at IS
  'The club''s latest "Remind the coaches" (at most one a day). Reaches only the team''s current staff; never names a late coach to anyone.';
COMMENT ON COLUMN public.club_trophy_reports.closed_how IS
  'added (the club added the answer as a trophy) / dismissed (the club skipped it) / added_by_club (the club added it itself). Closed = off the club''s lists, and the coach can no longer change it.';
COMMENT ON COLUMN public.club_trophy_reports.answered_by IS
  'The staff member who answered last. Club side only (/legal Redraw §1), never public, in a tally, a draft or an export.';
COMMENT ON TABLE public.club_trophy_offer_skips IS
  'Mig 612 (Club Website Stage 8B): one of the product''s own results (our tournament''s champion, a house league first place) the club skipped, or a product trophy it removed, so it is not offered again. Service role only.';
COMMENT ON COLUMN public.club_trophies.fact_seen IS
  'What the product read when the club added one of its own results, so the club''s screen can tell later that it changed (never moves the row). our_tournament: {team_id, division_id, year, standing: champions | second | none}; house_league: {team_id, league_division_id, year, standing: first | first_shared | second | third | none}. Added at champions / first / first_shared; Update and Keep on the changed notice re-read it. team_id is the tournament or league team, never a person.';

COMMIT;
