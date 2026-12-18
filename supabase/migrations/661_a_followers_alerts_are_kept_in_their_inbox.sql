-- 661 · One app Release 1, Session 2 — a follower's alerts are kept in their Inbox
--
-- Build prompt: docs/projects/active/ONE_APP_R1_BUILD_PROMPT.md (Session 2). Owner rulings 2026-12-18: saved for a signed-in
-- follower whether or not phone alerts are on (the account's Scores / News switches still apply); kept 90 days. /legal:
-- docs/agents/legal/ONE_APP_R1_FOLLOWER_INBOX_REVIEW.md (MUSTs 1 to 7).
--
-- (1) follower_alerts — ONE ROW PER (person, alert). Written by lib/follower-inbox.ts beside every follower alert
--     lib/fan-notify.ts sends (score, schedule change, playoffs set, champions, announcement), with the same gates, for
--     SIGNED-IN followers only (a legacy anonymous subscription has no account and gets no row). It holds only what the
--     alert already says: title, body, link, the club and tournament it came from, the game for a score, the announcement
--     for an announcement. No team roster, no player field, no device.
--     ⚠ ITS OWN TABLE, NOT `notifications`, ON PURPOSE: a follower's alert must never appear in a portal bell or its
--     count, even for someone who also runs that club. Every portal bell reads `notifications` by club; this table is read
--     only by the Inbox (app/api/notifications, scope=all), so no bell can list it by forgetting a filter.
--     ONE ROW PER GAME for scores: group_key 'score:<game id>'; a newer score REPLACES it (created_at moves, read_at
--     clears), so a game counts once on the badge. Every other kind is one row per send ('<kind>:<uuid>').
--     Deleted with: the account (lib/account-close-plan.ts delete-at-wipe, and the auth.users cascade), the club and the
--     tournament (cascade), the game (cascade), the announcement (cascade on a hard delete; the club's soft delete removes
--     the copies in app/api/admin/communications), and 90 days after created_at (public.follower_alerts_sweep, scheduled
--     by mig 662).
-- (2) RLS: the reader's own rows, SELECT only, for the Inbox badge's live count (Realtime authorizes postgres_changes
--     against the SELECT policy, the notifications pattern of migs 187 and 310). Every write is the server's.
-- (3) follower_alerts_sweep() — the 90-day clock. Scheduled separately (mig 662, watched automation, its own commit).

BEGIN;

CREATE TABLE IF NOT EXISTS public.follower_alerts (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  org_id           uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  tournament_id    uuid NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
  kind             text NOT NULL CHECK (kind IN ('score', 'schedule_change', 'playoffs', 'champions', 'announcement')),
  game_id          uuid REFERENCES public.games(id) ON DELETE CASCADE,
  announcement_id  uuid REFERENCES public.announcements(id) ON DELETE CASCADE,
  group_key        text NOT NULL CHECK (char_length(group_key) BETWEEN 1 AND 120),
  title            text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 300),
  body             text CHECK (body IS NULL OR char_length(body) <= 2000),
  link             text CHECK (link IS NULL OR (char_length(link) BETWEEN 1 AND 500 AND left(link, 1) = '/')),
  created_at       timestamptz NOT NULL DEFAULT now(),
  read_at          timestamptz,
  -- One row per game for a score; one per send otherwise (the key carries a fresh uuid).
  CONSTRAINT follower_alerts_user_group UNIQUE (user_id, group_key),
  CONSTRAINT follower_alerts_score_names_game CHECK (kind <> 'score' OR game_id IS NOT NULL),
  CONSTRAINT follower_alerts_announcement_names_it CHECK (kind <> 'announcement' OR announcement_id IS NOT NULL)
);

-- The Inbox's page (newest first, before a cursor) and its unread count.
CREATE INDEX IF NOT EXISTS follower_alerts_user_created ON public.follower_alerts (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS follower_alerts_user_unread ON public.follower_alerts (user_id) WHERE read_at IS NULL;
-- The clock, and the foreign keys' own deletes.
CREATE INDEX IF NOT EXISTS follower_alerts_created ON public.follower_alerts (created_at);
CREATE INDEX IF NOT EXISTS follower_alerts_org ON public.follower_alerts (org_id);
CREATE INDEX IF NOT EXISTS follower_alerts_tournament ON public.follower_alerts (tournament_id);
CREATE INDEX IF NOT EXISTS follower_alerts_game ON public.follower_alerts (game_id) WHERE game_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS follower_alerts_announcement ON public.follower_alerts (announcement_id) WHERE announcement_id IS NOT NULL;

ALTER TABLE public.follower_alerts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.follower_alerts FROM anon, authenticated;
DROP POLICY IF EXISTS "own follower alerts select" ON public.follower_alerts;
CREATE POLICY "own follower alerts select" ON public.follower_alerts
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
GRANT SELECT ON public.follower_alerts TO authenticated;
-- Two-step sign-in (mig 463): a signed-in session that has not passed its second step reads nothing here either.
DROP POLICY IF EXISTS two_step_passed ON public.follower_alerts;
CREATE POLICY two_step_passed ON public.follower_alerts AS RESTRICTIVE FOR ALL TO authenticated
  USING ((SELECT public.session_passed_two_step())) WITH CHECK ((SELECT public.session_passed_two_step()));
-- The server's own access (Supabase stopped auto-granting a new table 2026-10-30): written beside each alert, replaced by
-- a newer score, marked read, deleted by the reader, the announcement's delete and the clock.
GRANT SELECT, INSERT, UPDATE, DELETE ON public.follower_alerts TO service_role;

COMMENT ON TABLE public.follower_alerts IS
  'One app R1 Session 2 (mig 661): a signed-in follower''s copy of each follower alert (score, schedule change, playoffs, champions, announcement), listed in their Inbox. Never read by a portal bell. One row per game for scores (group_key). Kept 90 days (follower_alerts_sweep, mig 662).';

-- The live badge: the Inbox re-reads its count when a row is written or a newer score replaces one.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'follower_alerts'
  ) THEN
    EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.follower_alerts';
  END IF;
END $$;

-- (3) The 90-day clock (Privacy §4 and §9 words; legal MUST 5). Invoker's rights; the nightly job runs as the owner.
CREATE OR REPLACE FUNCTION public.follower_alerts_sweep() RETURNS integer
LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  v_n integer;
BEGIN
  DELETE FROM follower_alerts WHERE created_at < now() - interval '90 days';
  GET DIAGNOSTICS v_n = ROW_COUNT;
  RETURN v_n;
END;
$$;

REVOKE ALL ON FUNCTION public.follower_alerts_sweep() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.follower_alerts_sweep() TO service_role;

COMMIT;
