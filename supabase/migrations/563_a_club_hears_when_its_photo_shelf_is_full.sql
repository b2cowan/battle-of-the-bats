-- ---------------------------------------------------------------
-- Migration 563 — Club Website Stage 3, Session 3D: a club hears when its photo shelf was full as a coach sent.
-- (Build prompt docs/projects/active/CLUB_WEBSITE_STAGE3_BUILD_PROMPT.md Session 3D item 4; ruling S4 in the plan's §7
-- "Stage 3 (photos) — 25 asks, RULED 2026-11-27"; drawing CLUB_WEBSITE_STAGE3_DRAWINGS.html tab 10 "storage full" and tab 6's
-- callout. Owner 2026-11-27, 3D call 2: "yes, all seven as recommended".) NOTHING ANYONE SEES YET: the club's callout is
-- Session 3E's ("Coaches tried to send 6 photos while your photo storage was full. Clear some under On the site so they can
-- send again."); 3D only writes the record, and every photo surface is behind the photo switch.
--
-- WHAT CHANGES
--   photo_send_refusals   NEW, APPEND-ONLY. One row per refused send: the club, the team (SET NULL), the coach's account
--                         (SET NULL), how many photos were still waiting to go when the shelf was full (1–20, the send
--                         window's cap), when. S4: full REFUSES new photos and never removes one, so the coach's picks stay on
--                         the phone and the club is told here instead of the coach having to chase it. No photo, no file
--                         name, no player: a count and a time. The writer clamps the count to 1–20, is best-effort (a failed
--                         write never turns the coach's refusal into an error) and writes ONE row per coach and team in ten
--                         minutes, so a coach tapping Send again on the same picks is not counted twice.
--                         seen_at / seen_by: set once, when the club has read the callout (Session 3E decides when), so the
--                         callout can stop showing without a later migration re-making the append-only trigger (/db, 3D).
--                         Retention: the clear-out (Session 3F) owns pruning old rows; created_at has its own index for it.
--
-- ROLLBACK: DROP TABLE public.photo_send_refusals; (nothing else reads it until 3E).
-- ---------------------------------------------------------------
BEGIN;

CREATE TABLE IF NOT EXISTS public.photo_send_refusals (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id        uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  team_id       uuid REFERENCES public.rep_teams(id) ON DELETE SET NULL,
  user_id       uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  photo_count   integer NOT NULL CHECK (photo_count BETWEEN 1 AND 20),
  created_at    timestamptz NOT NULL DEFAULT now(),
  seen_at       timestamptz,
  seen_by       uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  CONSTRAINT photo_send_refusals_seen_shape CHECK (seen_by IS NULL OR seen_at IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS photo_send_refusals_org_idx ON public.photo_send_refusals (org_id, created_at);
CREATE INDEX IF NOT EXISTS photo_send_refusals_team_idx ON public.photo_send_refusals (team_id) WHERE team_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS photo_send_refusals_user_idx ON public.photo_send_refusals (user_id) WHERE user_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS photo_send_refusals_seen_by_idx ON public.photo_send_refusals (seen_by) WHERE seen_by IS NOT NULL;
CREATE INDEX IF NOT EXISTS photo_send_refusals_created_idx ON public.photo_send_refusals (created_at);

-- Append-only (an allow-list, the 559 pattern: a later column is frozen by default): a team or an account may go to NULL
-- (FK SET NULL is an UPDATE), and the club's read is marked once (seen_at from NULL; seen_by only alongside it, or to NULL).
CREATE OR REPLACE FUNCTION public.photo_send_refusals_append_only() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  IF (to_jsonb(NEW) - ARRAY['team_id', 'user_id', 'seen_at', 'seen_by'])
       IS DISTINCT FROM (to_jsonb(OLD) - ARRAY['team_id', 'user_id', 'seen_at', 'seen_by'])
     OR NOT photo_kept_or_cleared(OLD.team_id, NEW.team_id)
     OR NOT photo_kept_or_cleared(OLD.user_id, NEW.user_id)
     OR (OLD.seen_at IS NOT NULL AND (NEW.seen_at IS DISTINCT FROM OLD.seen_at OR NOT photo_kept_or_cleared(OLD.seen_by, NEW.seen_by)))
     OR (OLD.seen_at IS NULL AND NEW.seen_at IS NULL AND NEW.seen_by IS NOT NULL) THEN
    RAISE EXCEPTION 'photo_send_refusals: a refusal is a record; it is never changed' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.photo_send_refusals_append_only() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS photo_send_refusals_append_only ON public.photo_send_refusals;
CREATE TRIGGER photo_send_refusals_append_only BEFORE UPDATE ON public.photo_send_refusals
  FOR EACH ROW EXECUTE FUNCTION public.photo_send_refusals_append_only();

-- A team on the row is the club's own.
CREATE OR REPLACE FUNCTION public.photo_send_refusals_team_in_club() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  IF NEW.team_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM rep_teams WHERE id = NEW.team_id AND org_id = NEW.org_id) THEN
    RAISE EXCEPTION 'photo_send_refusals: the team is not this club''s' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.photo_send_refusals_team_in_club() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS photo_send_refusals_team_in_club ON public.photo_send_refusals;
CREATE TRIGGER photo_send_refusals_team_in_club BEFORE INSERT ON public.photo_send_refusals
  FOR EACH ROW EXECUTE FUNCTION public.photo_send_refusals_team_in_club();

-- ── Grants (the house posture) ────────────────────────────────────────────────────────────────────
ALTER TABLE public.photo_send_refusals ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.photo_send_refusals FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.photo_send_refusals TO service_role;

COMMENT ON TABLE public.photo_send_refusals IS
  'A coach''s send refused because the club''s photo shelf was full (2,000 photos, S4; Club Website Stage 3, mig 563): the club, the team and the account (SET NULL), how many photos were still to go (1-20), when; seen_at/seen_by once the club has read the callout. Append-only otherwise. One row per coach and team per ten minutes (the writer). The club''s Photos page reads it (Session 3E) so the coach need not chase it; the clear-out (3F) prunes old rows. Holds no photo, file name or player.';

COMMIT;
