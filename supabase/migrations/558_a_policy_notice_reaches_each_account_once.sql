-- ---------------------------------------------------------------
-- Migration 558 — Club Website Stage 3, Session 3A2: the policy notice (Privacy §13: "we will tell account holders by email
-- before it takes effect"). Build prompt docs/projects/active/CLUB_WEBSITE_STAGE3_BUILD_PROMPT.md, Session 3A2 item 3;
-- owner rulings 2026-11-27 ("3A2 is A"; a missed send = move the date later; dev apply "yes, apply to dev").
--
-- WHAT CHANGES
--   policy_notice_sends   NEW. One row per account per notice: the notice (its key is the date the new versions take
--                         effect, e.g. 'policies:2027-01-11', so a version moved later is a NEW notice and everyone is told
--                         the new date), the documents it named, the account, when the send was claimed and when it went.
--                         Unique on (notice, account): a second press of "Send the notice" sends only to accounts with no
--                         row, and a press that stopped part way picks up where it left off. A claim whose send failed is
--                         deleted (given back); a claim left by a cut-off request (sent_at still null) is taken again after
--                         ten minutes, under the same once-only key at the mail service.
--   policy_notice_audience()  NEW, service role only. The account holders, a page at a time (keyset on the account id):
--                         every account with a CONFIRMED email, not deleted, not anonymous, not banned; not platform staff
--                         (any platform_users row, or an address the caller excludes: the bootstrap staff list); and not an
--                         account whose every active club is a test club (is_test_organization) or a preview (is_preview,
--                         Track P) — fixtures and demos. An account in no club at all is an account holder and is included.
--                         Each row carries this notice's claimed_at / sent_at for that account, so the server counts and
--                         resumes without a second read. Families without an account are not account holders: their
--                         consent is the photo question itself.
--
-- Nothing records the email's words or subject (they are code, `lib/policy-notice-words.ts`); the address is read from
-- auth.users at send time, never stored here. The row goes with its account (ON DELETE CASCADE). RLS on, no policies,
-- nothing to anon/authenticated. Re-runnable.
-- ---------------------------------------------------------------

BEGIN;

CREATE TABLE IF NOT EXISTS public.policy_notice_sends (
  notice_key    text NOT NULL CHECK (notice_key ~ '^policies:\d{4}-\d{2}-\d{2}$'),
  effective_on  date NOT NULL,
  documents     text[] NOT NULL CHECK (
    cardinality(documents) >= 1 AND documents <@ ARRAY['terms', 'privacy', 'data-terms']::text[]),
  user_id       uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  claimed_at    timestamptz NOT NULL DEFAULT now(),
  sent_at       timestamptz,
  PRIMARY KEY (notice_key, user_id),
  -- The key names the date it announces.
  -- (No "sent after claim" CHECK: claimed_at is the database's clock and sent_at the server's, which may differ by a moment.)
  CONSTRAINT policy_notice_sends_key_is_its_date CHECK (notice_key = 'policies:' || to_char(effective_on, 'YYYY-MM-DD'))
);

ALTER TABLE public.policy_notice_sends ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.policy_notice_sends FROM PUBLIC;
REVOKE ALL ON public.policy_notice_sends FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.policy_notice_sends TO service_role;

COMMENT ON TABLE public.policy_notice_sends IS
  'The policy notice email (Privacy §13), one row per account per notice (mig 558, Club Website Stage 3 Session 3A2). notice_key = ''policies:'' || effective_on: a version moved later is a new notice. A row is a claim (claimed_at) until the email goes (sent_at); a failed send deletes its claim, a claim older than ten minutes with no sent_at is taken again. Server-only (service role). Written only by "Send the notice" in platform admin.';
COMMENT ON COLUMN public.policy_notice_sends.documents IS
  'The documents the email named: those whose next upcoming version takes effect on effective_on (terms, privacy, data-terms).';
COMMENT ON COLUMN public.policy_notice_sends.sent_at IS
  'When the mail service took the email. NULL = claimed, not yet confirmed sent (a cut-off request); taken again after ten minutes.';

-- ── The account holders, a page at a time ───────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.policy_notice_audience(
  p_notice_key text,
  p_exclude_emails text[],
  p_after uuid,
  p_limit integer
)
RETURNS TABLE (
  user_id uuid,
  email text,
  claimed_at timestamptz,
  sent_at timestamptz
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_lim integer := least(greatest(coalesce(p_limit, 500), 1), 1000);
BEGIN
  RETURN QUERY
  SELECT u.id, lower(u.email::text), s.claimed_at, s.sent_at
  FROM auth.users u
  LEFT JOIN public.policy_notice_sends s ON s.notice_key = p_notice_key AND s.user_id = u.id
  WHERE u.email IS NOT NULL
    AND u.email_confirmed_at IS NOT NULL
    AND u.deleted_at IS NULL
    AND NOT coalesce(u.is_anonymous, false)
    AND NOT (u.banned_until IS NOT NULL AND u.banned_until > now())
    AND NOT (lower(u.email::text) = ANY (coalesce(p_exclude_emails, '{}'::text[])))
    AND NOT EXISTS (SELECT 1 FROM public.platform_users pu WHERE lower(pu.email) = lower(u.email::text))
    -- Fixtures, demos and previews: an account whose every active club is a test club or a preview. An account in no club,
    -- or in at least one real club, is included.
    AND NOT (
      EXISTS (SELECT 1 FROM public.organization_members m WHERE m.user_id = u.id AND m.status = 'active')
      AND NOT EXISTS (
        SELECT 1
        FROM public.organization_members m
        JOIN public.organizations o ON o.id = m.organization_id
        WHERE m.user_id = u.id AND m.status = 'active'
          AND NOT coalesce(o.is_test_organization, false)
          AND NOT coalesce(o.is_preview, false)
      )
    )
    AND (p_after IS NULL OR u.id > p_after)
  ORDER BY u.id
  LIMIT v_lim;
END;
$$;

REVOKE ALL ON FUNCTION public.policy_notice_audience(text, text[], uuid, integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.policy_notice_audience(text, text[], uuid, integer) FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.policy_notice_audience(text, text[], uuid, integer) TO service_role;

COMMENT ON FUNCTION public.policy_notice_audience(text, text[], uuid, integer) IS
  'The policy notice''s account holders (mig 558): confirmed, live, not staff (platform_users or p_exclude_emails), not an account whose every active club is a test club or a preview; keyset-paged by id after p_after (max 1000); each with this notice''s claimed_at / sent_at. Service role only.';

COMMIT;
