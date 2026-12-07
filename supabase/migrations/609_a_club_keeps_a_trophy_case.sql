-- 609 · A club keeps a trophy case (Club Website Stage 8, Session 8A, 2026-12-06).
--
-- Plan of record: docs/projects/active/CLUB_WEBSITE_ENHANCEMENTS_PLAN.md §7 "Stage 8 (Trophy case) … RULED 2026-12-06" (T2–T4,
-- T13, T16, T20) and the build prompt docs/projects/active/CLUB_WEBSITE_STAGE8_BUILD_PROMPT.md, Session 8A. /legal:
-- docs/agents/legal/CLUB_WEBSITE_STAGE8_TROPHY_REVIEW.md (MUSTs 1, 2, 12, 13, 14, 15, 18; the Redraw drops every photo MUST).
--
--   1 · club_trophies: one row per placing a club keeps. A SAVED COPY, never worked out on a visit: the team's name, age group and
--       level are stored as text AS THEY WERE THAT YEAR (a rep team's rename overwrites rep_teams.name on every past season — that
--       is why the copy exists). rep_team_id / league_team_id are references only, SET NULL, never read for the name.
--   2 · Importance is a finish × an event level (T2). The six levels are fixed, in this order (T3); a club cannot add one.
--       A finish is champions / second / third, or another finish in the club's words (finish_text, required only then; T4).
--   3 · source says where a row came from. 8A writes only 'typed'. The 8B sources ('coach_report', 'our_tournament',
--       'house_league', 'import') and their source ids and fact_seen are here now so 8B needs no second migration on this table.
--       Every source id is SET NULL: the copy outlives its source. A source id fits only its own source. fact_seen (what the
--       product read when the club approved it) is required for the two product sources, so a changed source can be told later.
--       A coach's answer is NOT a row here: an offer is in no count and no public read (/legal MUST 12), so 8B keeps it in its own
--       table. This one holds only what an admin confirmed: confirmed_at is never null.
--   4 · No column names a player, an MVP, a captain or a roster (guard test). When the club's own words were flagged by the name
--       check and the admin saved anyway, who and when are kept (the mig 588 pattern); never the player's name. Never public.
--   5 · state on_site | hidden. Hidden carries the club's reason, who and when. A delete is a plain delete (nothing hangs off a row).
--   6 · The club, the source and the day a row was made never move (trigger). created_by is deliberately NOT frozen, so deleting an
--       account can still set it to null.
--
-- RLS on, no policies, nothing to anon/authenticated; granted to service_role only. The trigger function is SECURITY DEFINER with a
-- pinned search_path, revoked from PUBLIC, anon and authenticated. No public reader in this migration's session (8C adds one).
-- Re-runnable.
-- ---------------------------------------------------------------

BEGIN;

CREATE TABLE IF NOT EXISTS public.club_trophies (
  id                          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id                      uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  year                        integer NOT NULL CHECK (year BETWEEN 1900 AND 2100),
  -- The team as it was that year: copied text, never read back from a team.
  team_name                   text NOT NULL CHECK (char_length(btrim(team_name)) BETWEEN 1 AND 100 AND team_name = btrim(team_name)),
  age_group                   text CHECK (age_group IS NULL OR (char_length(btrim(age_group)) BETWEEN 1 AND 40 AND age_group = btrim(age_group))),
  team_level                  text CHECK (team_level IS NULL OR (char_length(btrim(team_level)) BETWEEN 1 AND 60 AND team_level = btrim(team_level))),
  rep_team_id                 uuid REFERENCES public.rep_teams(id) ON DELETE SET NULL,
  league_team_id              uuid REFERENCES public.league_teams(id) ON DELETE SET NULL,
  -- The event, in the club's words, and the level the club picked for it.
  event_name                  text NOT NULL CHECK (char_length(btrim(event_name)) BETWEEN 1 AND 120 AND event_name = btrim(event_name)),
  event_level                 text NOT NULL CHECK (event_level IN ('national', 'regional', 'provincial', 'league', 'tournament', 'house_league')),
  where_text                  text CHECK (where_text IS NULL OR (char_length(btrim(where_text)) BETWEEN 1 AND 120 AND where_text = btrim(where_text))),
  finish                      text NOT NULL CHECK (finish IN ('champions', 'second', 'third', 'other')),
  finish_text                 text CHECK (finish_text IS NULL OR (char_length(btrim(finish_text)) BETWEEN 1 AND 40 AND finish_text = btrim(finish_text))),
  news_post_id                uuid REFERENCES public.news_posts(id) ON DELETE SET NULL,
  -- Where it came from (8A writes 'typed' only).
  source                      text NOT NULL CHECK (source IN ('typed', 'coach_report', 'our_tournament', 'house_league', 'import')),
  source_event_id             uuid REFERENCES public.rep_team_events(id) ON DELETE SET NULL,
  source_tournament_id        uuid REFERENCES public.tournaments(id) ON DELETE SET NULL,
  source_division_id          uuid REFERENCES public.divisions(id) ON DELETE SET NULL,
  source_league_division_id   uuid REFERENCES public.league_divisions(id) ON DELETE SET NULL,
  fact_seen                   jsonb CHECK (fact_seen IS NULL OR jsonb_typeof(fact_seen) = 'object'),
  -- On the site, or hidden by the club with its reason.
  state                       text NOT NULL DEFAULT 'on_site' CHECK (state IN ('on_site', 'hidden')),
  hidden_reason               text CHECK (hidden_reason IS NULL OR (char_length(btrim(hidden_reason)) BETWEEN 1 AND 200 AND hidden_reason = btrim(hidden_reason))),
  hidden_by                   uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  hidden_at                   timestamptz,
  -- Who, and when. Admin-side only, never public (MUST 13).
  created_by                  uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at                  timestamptz NOT NULL DEFAULT now(),
  confirmed_by                uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  confirmed_at                timestamptz NOT NULL DEFAULT now(),
  edited_by                   uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  edited_at                   timestamptz,
  names_player_confirmed_by   uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  names_player_confirmed_at   timestamptz,
  -- The club's words are needed only for another finish (T4).
  CONSTRAINT club_trophies_finish_text_only_for_other CHECK ((finish = 'other') = (finish_text IS NOT NULL)),
  -- A source id fits only its own source; typed and imported rows read no fact.
  CONSTRAINT club_trophies_source_ids_fit_source CHECK (
    (source IN ('typed', 'import')
       AND num_nonnulls(source_event_id, source_tournament_id, source_division_id, source_league_division_id) = 0)
    OR (source = 'coach_report'
       AND num_nonnulls(source_tournament_id, source_division_id, source_league_division_id) = 0)
    OR (source = 'our_tournament'
       AND num_nonnulls(source_event_id, source_league_division_id) = 0)
    OR (source = 'house_league'
       AND num_nonnulls(source_event_id, source_tournament_id, source_division_id) = 0)),
  -- What the product read is kept for its own results, and only for them.
  CONSTRAINT club_trophies_fact_seen_fits_source CHECK (
    (source IN ('our_tournament', 'house_league')) = (fact_seen IS NOT NULL)),
  CONSTRAINT club_trophies_hidden_has_why_and_when CHECK (
    (state = 'hidden') = (hidden_reason IS NOT NULL) AND (state = 'hidden') = (hidden_at IS NOT NULL)),
  CONSTRAINT club_trophies_hidden_by_has_when CHECK (hidden_by IS NULL OR hidden_at IS NOT NULL),
  CONSTRAINT club_trophies_edited_has_when CHECK (edited_by IS NULL OR edited_at IS NOT NULL),
  CONSTRAINT club_trophies_confirmed_has_when CHECK (names_player_confirmed_by IS NULL OR names_player_confirmed_at IS NOT NULL)
);

-- The club's list: by season, newest first.
CREATE INDEX IF NOT EXISTS club_trophies_org_year_idx ON public.club_trophies (org_id, year DESC);
-- One placing per fact and team (8B): the same report or result is never added twice. NULLs never collide.
CREATE UNIQUE INDEX IF NOT EXISTS club_trophies_one_per_team_event
  ON public.club_trophies (source_event_id) WHERE source_event_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS club_trophies_one_per_tournament_team
  ON public.club_trophies (source_division_id, rep_team_id) WHERE source_division_id IS NOT NULL AND rep_team_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS club_trophies_one_per_league_team
  ON public.club_trophies (source_league_division_id, league_team_id) WHERE source_league_division_id IS NOT NULL AND league_team_id IS NOT NULL;
-- References: a team, a post or a source going away nulls the copy's pointer.
CREATE INDEX IF NOT EXISTS club_trophies_rep_team_idx ON public.club_trophies (rep_team_id) WHERE rep_team_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS club_trophies_league_team_idx ON public.club_trophies (league_team_id) WHERE league_team_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS club_trophies_news_post_idx ON public.club_trophies (news_post_id) WHERE news_post_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS club_trophies_source_tournament_idx ON public.club_trophies (source_tournament_id) WHERE source_tournament_id IS NOT NULL;
-- The two uniques above also need a team, so they cannot serve a division's delete once that team's pointer is gone: own ones.
CREATE INDEX IF NOT EXISTS club_trophies_source_division_idx ON public.club_trophies (source_division_id) WHERE source_division_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS club_trophies_source_league_division_idx
  ON public.club_trophies (source_league_division_id) WHERE source_league_division_id IS NOT NULL;
-- People: an account deleted sets these to null.
CREATE INDEX IF NOT EXISTS club_trophies_created_by_idx ON public.club_trophies (created_by) WHERE created_by IS NOT NULL;
CREATE INDEX IF NOT EXISTS club_trophies_confirmed_by_idx ON public.club_trophies (confirmed_by) WHERE confirmed_by IS NOT NULL;
CREATE INDEX IF NOT EXISTS club_trophies_edited_by_idx ON public.club_trophies (edited_by) WHERE edited_by IS NOT NULL;
CREATE INDEX IF NOT EXISTS club_trophies_hidden_by_idx ON public.club_trophies (hidden_by) WHERE hidden_by IS NOT NULL;
CREATE INDEX IF NOT EXISTS club_trophies_names_player_confirmed_by_idx
  ON public.club_trophies (names_player_confirmed_by) WHERE names_player_confirmed_by IS NOT NULL;

-- The club, the source and the day a row was made never move.
CREATE OR REPLACE FUNCTION public.club_trophies_frozen() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  IF NEW.org_id IS DISTINCT FROM OLD.org_id OR NEW.source IS DISTINCT FROM OLD.source
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'club_trophies: the club, the source and the day a trophy was made never move' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.club_trophies_frozen() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS club_trophies_frozen ON public.club_trophies;
CREATE TRIGGER club_trophies_frozen BEFORE UPDATE ON public.club_trophies
  FOR EACH ROW EXECUTE FUNCTION public.club_trophies_frozen();

ALTER TABLE public.club_trophies ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.club_trophies FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.club_trophies TO service_role;

COMMENT ON TABLE public.club_trophies IS
  'Mig 609 (Club Website Stage 8): a club''s trophy case. One placing per row, a SAVED COPY (team name, age group and level as they were that year). Only what an admin confirmed; an offer or a coach''s report is never a row here. Service role only.';
COMMENT ON COLUMN public.club_trophies.team_name IS
  'The team''s name as saved that year. Never read back from rep_teams/league_teams (a rename overwrites those on every past season).';
COMMENT ON COLUMN public.club_trophies.event_level IS
  'T3: national, regional, provincial, league, tournament, house_league, in that order. Fixed; a club cannot add one.';
COMMENT ON COLUMN public.club_trophies.finish_text IS
  'T4: another finish in the club''s words ("Semi-finalist"). Required exactly when finish = ''other''.';
COMMENT ON COLUMN public.club_trophies.source IS
  'Where the row came from. 8A writes ''typed''; 8B adds coach_report, our_tournament, house_league and import.';
COMMENT ON COLUMN public.club_trophies.fact_seen IS
  'What the product read when the club approved one of its own results (our_tournament, house_league), so the club''s screen can tell later that it changed. Never moves the row by itself.';
COMMENT ON COLUMN public.club_trophies.names_player_confirmed_by IS
  'Who pressed "Save anyway" on the latest save whose words matched a rostered player (the mig 588 pattern). Never the player''s name. Never public.';
COMMENT ON COLUMN public.club_trophies.names_player_confirmed_at IS
  'When names_player_confirmed_by confirmed. The latest confirm replaces the earlier one.';

COMMIT;
