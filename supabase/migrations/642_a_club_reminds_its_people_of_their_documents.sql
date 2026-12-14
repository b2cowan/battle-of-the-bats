-- 642 · Board Ready Stage 3, Session 3 — reminders, the "Email everyone who needs a document" window
--
-- Build prompt: docs/projects/active/BOARD_READY_STAGE3_PEOPLE_DOCUMENTS_BUILD_PROMPT.md Session 3 (items 1 and 2); rulings 10
-- and 12 of BOARD_READY_PLAN.md §5 Stage 3; /legal B5 (docs/agents/legal/BOARD_READY_STAGE3_PEOPLE_DOCUMENTS_REVIEW.md).
--
-- (1) club_helper_reminders: ONE ROW PER (DOCUMENT, MILESTONE) EMAILED. The two milestones (ruling 10) are 'soon' (the day the
--     club's Due soon window starts) and 'expiry' (the expiry day). The row is the claim, written BEFORE the email goes (the
--     unique pair refuses a second); a send that definitely failed takes its row back. Ids and a time only: never an address,
--     a name or the document's type. Goes with the document (ON DELETE CASCADE), so a renewal's new document starts clean
--     and a deleted person leaves nothing.
-- (2) club_helpers.first_mail_at: when the first People email (a reminder or the window's email) reached this person. Null
--     until then. The legal "added your address" line goes only on the first email to an address the club typed
--     (created_by set: Add a person, the import), and this column is how the sender knows it is the first.
-- (3) club_group_email_sends / _recipients take a third kind, 'people' ("Email everyone who needs a document", ruling 10):
--       · kind gains 'people';
--       · sender_role gains 'staff' and 'official': People is given to anyone by name (ruling 2), and the send records the
--         sender's seat;
--       · a recipient may be a person People keeps who has no account and no house-league row (a club-added helper): the new
--         helper_id column (club_helpers.id, not FK-checked, as league_coach_id is not: the record outlives a deleted person
--         until the nightly clock clears it); basis gains 'documents'; the source CHECK accepts helper_id.
-- (4) club_group_email_claim(): the recordset carries helper_id. Same signature, security and grants as mig 520.
--
-- Additive and idempotent. RLS on the new table, no policies (service-role only, as every People table, mig 626/639).

BEGIN;

-- (1) ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.club_helper_reminders (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id       uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  document_id  uuid NOT NULL REFERENCES public.club_helper_documents(id) ON DELETE CASCADE,
  milestone    text NOT NULL CHECK (milestone IN ('soon', 'expiry')),
  sent_at      timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT club_helper_reminders_once UNIQUE (document_id, milestone)
);
CREATE INDEX IF NOT EXISTS club_helper_reminders_org_idx ON public.club_helper_reminders (org_id);
ALTER TABLE public.club_helper_reminders ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.club_helper_reminders FROM anon, authenticated;
-- The server's own access (Supabase stops auto-granting a new table 2026-10-30): the sweep claims and gives back here.
GRANT SELECT, INSERT, UPDATE, DELETE ON public.club_helper_reminders TO service_role;

COMMENT ON TABLE public.club_helper_reminders IS 'One row per People document reminder emailed (Board Ready Stage 3 ruling 10): the claim, written before the send. Ids and a time only.';
COMMENT ON COLUMN public.club_helper_reminders.milestone IS '''soon'' = the day the club''s Due soon window starts; ''expiry'' = the expiry day. Each once per document.';
COMMENT ON COLUMN public.club_helper_reminders.sent_at IS 'When the reminder was claimed and sent.';

-- (2) ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
ALTER TABLE public.club_helpers ADD COLUMN IF NOT EXISTS first_mail_at timestamptz;
COMMENT ON COLUMN public.club_helpers.first_mail_at IS 'When the first People email (a reminder or "Email everyone who needs a document") reached this person; null until then. The "added your address" line goes only before it is set (/legal B5).';

-- (3) ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
ALTER TABLE public.club_group_email_sends DROP CONSTRAINT IF EXISTS club_group_email_sends_kind_check;
ALTER TABLE public.club_group_email_sends ADD CONSTRAINT club_group_email_sends_kind_check
  CHECK (kind IN ('coaches', 'board', 'people'));

ALTER TABLE public.club_group_email_sends DROP CONSTRAINT IF EXISTS club_group_email_sends_sender_role_check;
ALTER TABLE public.club_group_email_sends ADD CONSTRAINT club_group_email_sends_sender_role_check
  CHECK (sender_role IS NULL OR sender_role IN ('owner', 'admin', 'league_admin', 'league_registrar', 'treasurer', 'staff', 'official'));

ALTER TABLE public.club_group_email_recipients ADD COLUMN IF NOT EXISTS helper_id uuid;
COMMENT ON COLUMN public.club_group_email_recipients.helper_id IS 'The club_helpers row of a People recipient ("Email everyone who needs a document"). Not FK-checked.';

ALTER TABLE public.club_group_email_recipients DROP CONSTRAINT IF EXISTS club_group_email_recipients_basis_check;
ALTER TABLE public.club_group_email_recipients ADD CONSTRAINT club_group_email_recipients_basis_check
  CHECK (basis IN ('rep_staff', 'house_league', 'picked', 'board', 'documents'));

ALTER TABLE public.club_group_email_recipients DROP CONSTRAINT IF EXISTS club_group_email_recipients_source;
ALTER TABLE public.club_group_email_recipients ADD CONSTRAINT club_group_email_recipients_source
  CHECK (user_id IS NOT NULL OR league_coach_id IS NOT NULL OR helper_id IS NOT NULL);

COMMENT ON COLUMN public.club_group_email_sends.kind IS 'coaches | board | people (Board Ready Stage 3: "Email everyone who needs a document").';
COMMENT ON COLUMN public.club_group_email_sends.sender_role IS 'The sender''s seat at the send (owner, admin, league_admin, league_registrar, treasurer; staff or official for a People send by someone given People by name).';
COMMENT ON COLUMN public.club_group_email_recipients.basis IS 'Why they got it, from their own role (legal C8): rep_staff, house_league, picked, board; documents = a People send, whose reason line is the generic "because {sender} picked you" (/legal Stage 3 finding 4).';

-- (4) ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.club_group_email_claim(
  p_org uuid, p_actor uuid, p_kind text, p_group_kind text, p_group_key text, p_label text, p_params jsonb,
  p_reaches_rep boolean, p_reaches_house_league boolean, p_sender_name text, p_sender_role text, p_reply_to text,
  p_club_copy boolean, p_subject text, p_body text, p_recipients jsonb, p_left_out_count integer
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_last timestamptz;
  v_id   uuid;
BEGIN
  -- One press at a time per club and kind: two presses on the same group serialize here.
  PERFORM pg_advisory_xact_lock(hashtextextended('club_group_email:' || p_org::text || ':' || p_kind, 0));
  -- Just sent: the same group within the family send's 60 seconds. No daily allowance (coach ask 12, legal §2a.10).
  SELECT max(sent_at) INTO v_last FROM club_group_email_sends
   WHERE org_id = p_org AND kind = p_kind AND group_key = p_group_key;
  IF v_last IS NOT NULL AND v_last > now() - interval '60 seconds' THEN
    RETURN jsonb_build_object('ok', false, 'code', 'just_sent');
  END IF;
  -- Still going: a send of the same group that is 'sending' and was last touched under 15 minutes ago (mig 520).
  IF EXISTS (
    SELECT 1 FROM club_group_email_sends
     WHERE org_id = p_org AND kind = p_kind AND group_key = p_group_key AND status = 'sending'
       AND greatest(sent_at, coalesce(retried_at, sent_at)) > now() - interval '15 minutes'
  ) THEN
    RETURN jsonb_build_object('ok', false, 'code', 'just_sent');
  END IF;
  INSERT INTO club_group_email_sends (org_id, kind, group_kind, group_key, group_label, group_params, reaches_rep,
    reaches_house_league, sent_by, sender_name, sender_role, reply_to, club_copy, recipient_count, left_out_count)
  VALUES (p_org, p_kind, p_group_kind, p_group_key, p_label, coalesce(p_params, '{}'::jsonb), p_reaches_rep,
    p_reaches_house_league, p_actor, p_sender_name, p_sender_role, p_reply_to, CASE WHEN p_club_copy THEN 'asked' END,
    jsonb_array_length(coalesce(p_recipients, '[]'::jsonb)), p_left_out_count)
  RETURNING id INTO v_id;
  INSERT INTO club_group_email_bodies (send_id, org_id, subject, body) VALUES (v_id, p_org, p_subject, p_body);
  -- Who it goes to, recorded with the send. Never an address: the recordset names only the columns the table has.
  INSERT INTO club_group_email_recipients (id, send_id, org_id, user_id, league_coach_id, helper_id, name, line, basis, board_role, rep, house_league)
  SELECT r.id, v_id, p_org, r.user_id, r.league_coach_id, r.helper_id, r.name, r.line, r.basis, r.board_role, coalesce(r.rep, false), coalesce(r.house_league, false)
    FROM jsonb_to_recordset(coalesce(p_recipients, '[]'::jsonb))
      AS r(id uuid, user_id uuid, league_coach_id uuid, helper_id uuid, name text, line text, basis text, board_role text, rep boolean, house_league boolean);
  RETURN jsonb_build_object('ok', true, 'sendId', v_id);
END;
$$;

REVOKE ALL ON FUNCTION public.club_group_email_claim(uuid, uuid, text, text, text, text, jsonb, boolean, boolean, text, text, text, boolean, text, text, jsonb, integer) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.club_group_email_claim(uuid, uuid, text, text, text, text, jsonb, boolean, boolean, text, text, text, boolean, text, text, jsonb, integer) TO service_role;

COMMIT;

-- Verify (dev):
--   SELECT count(*) FROM information_schema.tables WHERE table_name = 'club_helper_reminders'; -- 1
--   SELECT count(*) FROM information_schema.columns WHERE table_name = 'club_helpers' AND column_name = 'first_mail_at'; -- 1
--   SELECT count(*) FROM information_schema.columns WHERE table_name = 'club_group_email_recipients' AND column_name = 'helper_id'; -- 1
--   SELECT pg_get_constraintdef(oid) FROM pg_constraint WHERE conname = 'club_group_email_sends_kind_check'; -- includes 'people'
--   SELECT pg_get_functiondef('public.club_group_email_claim(uuid, uuid, text, text, text, text, jsonb, boolean, boolean, text, text, text, boolean, text, text, jsonb, integer)'::regprocedure) LIKE '%helper_id%'; -- t
