-- 627 · A club dismisses the trophy case's line about a finished tournament (Club Website Stage 8 follow-ups, Session 4, 2026-12-09).
--
-- Plan of record: docs/projects/active/CLUB_WEBSITE_STAGE8_FOLLOW_UPS_PLAN.md, ruling B1 (owner 2026-12-08). Build prompt Session 4.
--
-- The trophy case shows one quiet line for each finished tournament the club hosted whose champions are public (last 365 days):
-- "{Tournament} has finished. If one of your rep teams won, link the winning registration to that team. ..." with "Open its teams"
-- and "Dismiss". Dismiss clears it for the WHOLE club, for good. Nothing lists dismissals and nothing undoes one.
--
-- Why its own table (/db 2026-12-09): club_trophy_offer_skips (mig 612) keys on a division AND a tournament team (its CHECK
-- ids_fit_source), and its rows feed the Skipped view's "Put it back"; a line is neither. A column on `tournaments` would put the
-- trophy case's own state on a broad table a copied tournament could carry along.
--
-- Holds no person: nothing shows who dismissed, so there is nothing to blank when an account is erased.
-- Service role only (RLS on, no policies). Read by lib/club-trophy-offers.ts (the line), written by lib/club-trophies-desk.ts (Dismiss),
-- both through /api/admin/trophy-case.
BEGIN;

CREATE TABLE IF NOT EXISTS public.club_trophy_line_dismissals (
  tournament_id  uuid PRIMARY KEY REFERENCES public.tournaments(id) ON DELETE CASCADE,
  org_id         uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  dismissed_at   timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS club_trophy_line_dismissals_org_idx ON public.club_trophy_line_dismissals (org_id);

-- The club is the tournament's own host: a dismissal can never sit on another club's tournament, whatever wrote it.
CREATE OR REPLACE FUNCTION public.club_trophy_line_dismissal_host_guard()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM tournaments WHERE id = NEW.tournament_id AND org_id = NEW.org_id) THEN
    RAISE EXCEPTION 'A trophy case line belongs to the club that hosted the tournament';
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS club_trophy_line_dismissal_host_guard ON public.club_trophy_line_dismissals;
CREATE TRIGGER club_trophy_line_dismissal_host_guard
  BEFORE INSERT OR UPDATE ON public.club_trophy_line_dismissals
  FOR EACH ROW EXECUTE FUNCTION public.club_trophy_line_dismissal_host_guard();

ALTER TABLE public.club_trophy_line_dismissals ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.club_trophy_line_dismissals FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.club_trophy_line_dismissals TO service_role;
REVOKE ALL ON FUNCTION public.club_trophy_line_dismissal_host_guard() FROM PUBLIC, anon, authenticated;

COMMENT ON TABLE public.club_trophy_line_dismissals IS
  'Mig 627 (Club Website Stage 8 follow-ups, ruling B1): the club dismissed the trophy case''s line about this finished tournament. One per tournament, for the whole club, no undo. Holds no person. Service role only.';

COMMIT;
