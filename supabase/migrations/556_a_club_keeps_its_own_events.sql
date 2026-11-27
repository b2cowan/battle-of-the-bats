-- ---------------------------------------------------------------
-- Migration 556 — Board Ready Stage 5, Part 1: a club keeps its own events (a banquet, an AGM, anything else).
-- (Build prompt docs/projects/active/BOARD_READY_STAGE5_P1_BUILD_PROMPT.md Session 2; plan BOARD_READY_PLAN.md §5 Stage 5,
-- round 1 asks 1, 2, 3, 9, 19 ruled 2026-11-24 and Part 1 Session 1 asks 1–14 ruled 2026-11-27.)
--
-- WHAT CHANGES
--   club_events   NEW. One row per club event: name, kind, first and last day (the last day is its OWN stored fact: the
--                 /legal retention clock for later parts runs from it), All day or a start time with an optional end (club
--                 zone, nothing past midnight — ask 9), the venue from the venue library with a copy of its words (the rep
--                 booking shape: the link goes to null if the venue ever goes, the words stay), who it is shown to
--                 (Everyone · Club staff; "Our families" and "Only people with the link" join with later parts), and a
--                 few lines about it. The kind CHECK names all six ruled kinds; Part 1 offers Banquet, AGM and Other only
--                 (ask 6) and each other kind joins with the part that builds it.
--   platform_plan_module_entitlements  CHECK WIDENED: module_events joins the published module matrix (as 525 did for
--                 module_sponsorships), so a publish of the catalog doesn't fail on the new key.
--
-- Deletion: the row goes with its org (ON DELETE CASCADE) and the venue link is SET NULL, so a club's deletion, which removes
-- venue facilities before the org row, is never blocked by an event. Events writes nothing to the Audit log (ask 14).
-- RLS on, no policies, nothing to anon/authenticated: every read and write goes through the server (service role), as the
-- club sponsorship tables. Re-runnable.
-- ---------------------------------------------------------------

BEGIN;

CREATE TABLE IF NOT EXISTS public.club_events (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id            uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name              text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 100),
  kind              text NOT NULL CHECK (kind IN ('banquet', 'agm', 'other', 'champs_day', 'clinic', 'camp')),
  starts_on         date NOT NULL,
  ends_on           date NOT NULL,
  all_day           boolean NOT NULL DEFAULT false,
  start_time        time,
  end_time          time,
  org_venue_id      uuid REFERENCES public.org_venues(id) ON DELETE SET NULL,
  location          text NOT NULL CHECK (char_length(btrim(location)) BETWEEN 1 AND 200),
  location_address  text CHECK (location_address IS NULL OR char_length(location_address) <= 300),
  shown_to          text NOT NULL DEFAULT 'everyone' CHECK (shown_to IN ('everyone', 'staff')),
  about             text CHECK (about IS NULL OR char_length(btrim(about)) BETWEEN 1 AND 2000),
  created_by        uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  -- Several days run forward; one day has the same first and last day.
  CONSTRAINT club_events_days_run_forward CHECK (ends_on >= starts_on),
  -- All day carries no times; otherwise a start is required, and an end, when given, is after it (ask 9).
  CONSTRAINT club_events_time_shape CHECK (
    (all_day AND start_time IS NULL AND end_time IS NULL)
    OR (NOT all_day AND start_time IS NOT NULL AND (end_time IS NULL OR end_time > start_time)))
);
CREATE INDEX IF NOT EXISTS club_events_org_days_idx ON public.club_events (org_id, starts_on, ends_on);
CREATE INDEX IF NOT EXISTS club_events_venue_idx ON public.club_events (org_venue_id) WHERE org_venue_id IS NOT NULL;

-- ── The platform's published module matrix may name the new module ───────────────────────────────
ALTER TABLE public.platform_plan_module_entitlements DROP CONSTRAINT IF EXISTS platform_plan_module_entitlements_module_check;
ALTER TABLE public.platform_plan_module_entitlements ADD CONSTRAINT platform_plan_module_entitlements_module_check
  CHECK (module_key IN ('module_tournaments', 'module_communications', 'module_members', 'module_public_site',
    'module_house_league', 'module_accounting', 'module_rep_teams', 'module_families', 'module_sponsorships',
    'module_events'));

-- ── Grants ────────────────────────────────────────────────────────────────────────────────────────
ALTER TABLE public.club_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.club_events FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.club_events TO service_role;

COMMENT ON TABLE public.club_events IS
  'A club''s own event (Board Ready Stage 5, mig 556): name, kind, starts_on..ends_on (ends_on is its own fact: later retention runs from it), all_day or start_time with an optional end_time (club zone, never past midnight), the venue library venue (SET NULL if it goes) with its words copied into location / location_address, shown_to everyone|staff, about. Server-only (service role). Nothing public reads it in Part 1.';
COMMENT ON COLUMN public.club_events.ends_on IS
  'The event''s last day (inclusive, club zone). Equals starts_on for a one-day event. An event is past the day after it. Kept as its own fact for the /legal retention clock (BOARD_READY_STAGE5_7_EVENTS_CAMPS_REVIEW.md).';
COMMENT ON COLUMN public.club_events.shown_to IS
  'Who the event is shown to (round 1 ask 3, ask 19 words "Shown to"): everyone = the public site and the calendar (from Part 3 on), staff = the calendar only, never any public page, feed, sitemap, share image or public data.';
COMMENT ON COLUMN public.club_events.location IS
  'The venue''s name as it was when chosen, carried forward on a library rename for an upcoming event (venue-library-server carryWordsForward).';

COMMIT;
