-- 656 · Club Website Stage 9, Session 9A — "Email me when it opens": the sign-up record and the club's stop list
--
-- Build prompt: docs/projects/active/CLUB_WEBSITE_STAGE9_BUILD_PROMPT.md (Session 9A); rulings in the plan's §7 "Stage 9
-- (Share kit) … RULED 2026-12-16" — q4 (the admin sees a count only), q10 (a parent's own "Take my address off"); /legal's
-- MUSTs 3–11 in the build prompt.
--
-- (1) club_opening_email_signups — ONE ROW PER (page target, address). A visitor on a club's public house league season
--     page (its Form opens still ahead) or on a club team's tryout page (tryout days set, sign-ups off) typed an address and
--     pressed "Email me". The row is the proof of that yes (MUST 4): the address (lower-case, trimmed), the time, the
--     exact words shown and their version, the club, the page, and the season or program year by id. NO IP address, no
--     name, no child, no device: nothing here can say who the visitor was beyond the address they typed.
--     claimed_at / sent_at belong to Session 9B: a row is claimed (atomically, `claimed_at IS NULL` in the UPDATE) before
--     its one email goes, so a retry, a second tick or a re-opened switch never sends twice (MUST 6).
--     The target id is SET NULL when its season or program year is deleted: a sent row is proof kept 3 years after the send
--     and must outlive it (the words shown still name the season or team); an unsent row whose target is gone is deleted by
--     9B's clock. One row per (target, address): a repeat sign-up is a no-op (the partial unique indexes below).
-- (2) club_opening_email_stops — ONE ROW PER (club, address) this list must never email again (MUSTs 8, 10): an unsubscribe
--     from the email (9B), the club's "Remove an address", or the parent's own "Take my address off". Insert-only for the
--     server (a stop can't be cleared, as with club_sponsor_offer_stops, mig 526); it outlives the proof rows and goes only
--     with the club.
-- Both are server-only: RLS on, no policies, nothing for anon or authenticated. No route lists them: the admin reads a count.

BEGIN;

CREATE TABLE IF NOT EXISTS public.club_opening_email_signups (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id           uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  kind             text NOT NULL CHECK (kind IN ('season', 'tryout')),
  season_id        uuid REFERENCES public.league_seasons(id) ON DELETE SET NULL,
  program_year_id  uuid REFERENCES public.rep_program_years(id) ON DELETE SET NULL,
  email            text NOT NULL CHECK (email = lower(btrim(email)) AND char_length(email) BETWEEN 3 AND 254 AND position('@' IN email) > 1),
  words_version    text NOT NULL CHECK (char_length(btrim(words_version)) BETWEEN 1 AND 40),
  words_shown      text NOT NULL CHECK (char_length(btrim(words_shown)) BETWEEN 1 AND 2000),
  page             text NOT NULL CHECK (char_length(page) BETWEEN 1 AND 300 AND left(page, 1) = '/'),
  created_at       timestamptz NOT NULL DEFAULT now(),
  claimed_at       timestamptz,
  sent_at          timestamptz,
  -- A season sign-up never names a program year, and a tryout sign-up never names a season (either may be NULL once its
  -- target is deleted).
  CONSTRAINT club_opening_email_signups_target CHECK (
    (kind = 'season' AND program_year_id IS NULL) OR (kind = 'tryout' AND season_id IS NULL)
  ),
  -- Sent means it was claimed first (MUST 6).
  CONSTRAINT club_opening_email_signups_sent_claimed CHECK (sent_at IS NULL OR claimed_at IS NOT NULL)
);

-- One row per (target, address): a repeat is a no-op, and the visitor still gets the same answer (MUST 5).
CREATE UNIQUE INDEX IF NOT EXISTS club_opening_email_signups_season_email
  ON public.club_opening_email_signups (season_id, email) WHERE season_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS club_opening_email_signups_year_email
  ON public.club_opening_email_signups (program_year_id, email) WHERE program_year_id IS NOT NULL;
-- The take-off and Remove an address find an address's rows across the club.
CREATE INDEX IF NOT EXISTS club_opening_email_signups_org_email
  ON public.club_opening_email_signups (org_id, email);

CREATE TABLE IF NOT EXISTS public.club_opening_email_stops (
  org_id      uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  email       text NOT NULL CHECK (email = lower(btrim(email)) AND char_length(email) BETWEEN 3 AND 254 AND position('@' IN email) > 1),
  source      text NOT NULL CHECK (source IN ('unsubscribe', 'club', 'visitor')),
  stopped_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (org_id, email)
);

ALTER TABLE public.club_opening_email_signups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.club_opening_email_stops   ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.club_opening_email_signups, public.club_opening_email_stops FROM anon, authenticated;
-- The server's own access (Supabase stopped auto-granting a new table 2026-10-30). The sign-ups: written at the sign-up,
-- claimed and stamped at the send (9B), deleted by the take-off, Remove an address and the clocks (9B).
GRANT SELECT, INSERT, UPDATE, DELETE ON public.club_opening_email_signups TO service_role;
-- no-service-role-grant: club_opening_email_stops — granted SELECT and INSERT only, a stop can't be cleared (MUST 8)
REVOKE UPDATE, DELETE ON public.club_opening_email_stops FROM service_role;
GRANT SELECT, INSERT ON public.club_opening_email_stops TO service_role;

COMMENT ON TABLE public.club_opening_email_signups IS
  'Club Website Stage 9 (mig 656): a visitor''s yes to ONE email from the club when a house league season''s registration or a club team''s tryout sign-ups open. Proof of consent: address, time, words shown, page, target. No IP. Server-only; the admin sees a count, never a list.';
COMMENT ON TABLE public.club_opening_email_stops IS
  'Club Website Stage 9 (mig 656): addresses the club''s "Email me when it opens" list must never email again (unsubscribe, the club''s Remove an address, the visitor''s Take my address off). Insert-only; outlives the sign-up rows; goes with the club.';

COMMIT;
