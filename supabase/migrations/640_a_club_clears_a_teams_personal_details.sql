-- 640 · A club clears a tournament team's personal details (Online payments, one standard, Stage 3 Session B2, ruling P2,
--        2026-12-13).
--
-- Plan of record: docs/projects/active/ONLINE_PAYMENTS_DEEP_DIVE_PLAN.md (search "P2"), ruled drawing
-- docs/projects/active/ONLINE_PAYMENTS_STAGE1_P2_DRAWING.html (eight asks ruled 2026-12-12 as recommended). /legal:
-- docs/agents/legal/ONLINE_PAYMENTS_STAGE3_SESSION_B2_CLEAR_DETAILS_REVIEW.md. Owner calls at the build (2026-12-13): the door
-- is on every team that can't be deleted (money on it, or its tournament finished); the closed-year lock lets ONLY the payer's
-- name on a ledger line be cleared; a queued reminder that can't be cancelled stops the clear (the route, before this runs).
--
-- A team with money on its record can never be deleted (Stage 0), so its coach's and players' details would stay for good.
-- Owners and admins (not limited to some tournaments) clear them; amounts, receipts and the books stay.
--
--   1 · teams gains who cleared it and when (the record reads "Cleared Dec 13, 2026 by Priya Nair."), the shape of
--       checked_in_by_user_id / checked_in_by_name. contact_cleared_at set = the team has been cleared (the door is gone).
--   2 · accounting_entries_fiscal_lock (mig 318) lets a line in a closed fiscal year lose its payer's name (payee_payer to
--       NULL) and nothing else: no amount, date, account or word moves. Setting a name there is still refused. Only the
--       clear below may do it: it sets the transaction-local flag flhq.team_details_clear around its one ledger update.
--   3 · tournament_team_clear_details(team, by, by_name): the database half, in ONE transaction. Clears the coach's name
--       (on the team and on the ledger lines where the landing wrote it as who paid: lib/online-payment-landing.ts
--       stampPayerOnLines), the team's and the coach's email, every registration answer's value and file link (the
--       questions stay), the event roster's players and its submitted/confirmed dates, and the payer's email on each online
--       payment. Leaves the team name, staff notes and check-in notes, card brand and last four, amounts and receipts.
--       The route does the rest OUTSIDE (they can't run in a transaction): stops the pay link and closes open pay pages,
--       cancels queued reminders, deletes the stored files, writes the activity log line first.
--
-- service_role only. Re-runnable.
-- ---------------------------------------------------------------

BEGIN;

-- ── 1 · Who cleared it, and when ────────────────────────────────────────────────────────────────
ALTER TABLE public.teams
  ADD COLUMN IF NOT EXISTS contact_cleared_at      timestamptz,
  ADD COLUMN IF NOT EXISTS contact_cleared_by      uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS contact_cleared_by_name text CHECK (contact_cleared_by_name IS NULL OR char_length(contact_cleared_by_name) <= 200);

COMMENT ON COLUMN public.teams.contact_cleared_at IS
  'When staff cleared this team''s personal details (mig 640, P2). Set = cleared; the record reads "Cleared" where each value was.';
COMMENT ON COLUMN public.teams.contact_cleared_by IS 'The staff member who cleared the details (mig 640).';
COMMENT ON COLUMN public.teams.contact_cleared_by_name IS 'Their name at the time, for the record''s one line (mig 640).';

-- ── 2 · A closed year's line may lose its payer's name, and nothing else ───────────────────────
CREATE OR REPLACE FUNCTION public.accounting_entries_fiscal_lock()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_old_org    uuid;
  v_new_org    uuid;
  v_through    date;
  v_old_locked boolean := false;
  v_new_locked boolean := false;
  -- A relabel moves no money: a payee merge and a budget word merge reach every year.
  c_labels     text[] := ARRAY['payee_id', 'budget_category_id', 'budget_item_id', 'linked_entry_id', 'updated_at'];
BEGIN
  IF TG_OP IN ('UPDATE', 'DELETE') THEN
    SELECT l.org_id INTO v_old_org FROM accounting_ledgers l
     WHERE l.id = OLD.ledger_id AND l.entity_type IN ('org', 'tournament', 'league_season');
    IF v_old_org IS NOT NULL THEN
      -- Shared with every other writer, exclusive to a close or a reopen: a close waits for writes in
      -- flight, and a write waits for a close, then reads it.
      PERFORM pg_advisory_xact_lock_shared(hashtextextended('club_books:' || v_old_org::text, 0));
      v_through := club_books_closed_through(v_old_org);
      v_old_locked := v_through IS NOT NULL AND OLD.entry_date <= v_through;
    END IF;
  END IF;

  IF TG_OP = 'DELETE' THEN
    -- A club or a book being removed takes its lines with it; nothing else removes a closed year's line.
    IF v_old_locked AND EXISTS (SELECT 1 FROM organizations WHERE id = v_old_org) THEN
      RAISE EXCEPTION 'year_closed: a line dated % is in a closed fiscal year', OLD.entry_date;
    END IF;
    RETURN OLD;
  END IF;

  SELECT l.org_id INTO v_new_org FROM accounting_ledgers l
   WHERE l.id = NEW.ledger_id AND l.entity_type IN ('org', 'tournament', 'league_season');
  IF v_new_org IS NOT NULL THEN
    IF v_new_org IS DISTINCT FROM v_old_org THEN
      PERFORM pg_advisory_xact_lock_shared(hashtextextended('club_books:' || v_new_org::text, 0));
    END IF;
    v_through := club_books_closed_through(v_new_org);
    v_new_locked := v_through IS NOT NULL AND NEW.entry_date <= v_through;
  END IF;

  IF NOT v_old_locked AND NOT v_new_locked THEN RETURN NEW; END IF;

  IF TG_OP = 'INSERT' THEN
    RAISE EXCEPTION 'year_closed: a line dated % is in a closed fiscal year', NEW.entry_date;
  END IF;

  -- A relabel (a payee or word merge).
  IF (to_jsonb(NEW) - c_labels) = (to_jsonb(OLD) - c_labels) THEN
    RETURN NEW;
  END IF;

  -- ▶ 640: a person's details cleared (P2): the payer's name leaves the line, and nothing else changes. Only while
  -- tournament_team_clear_details runs (it sets this transaction-local flag around its one ledger update, owner 2026-12-13):
  -- no other writer may blank a closed year's payer.
  IF NEW.payee_payer IS NULL AND OLD.payee_payer IS NOT NULL
     AND coalesce(current_setting('flhq.team_details_clear', true), '') <> ''
     AND (to_jsonb(NEW) - (c_labels || ARRAY['payee_payer'])) = (to_jsonb(OLD) - (c_labels || ARRAY['payee_payer'])) THEN
    RETURN NEW;
  END IF;

  -- A pending line from a closed year clears into an open one: it counted nowhere in the closed year.
  IF OLD.status = 'pending' AND NEW.status = 'posted' AND v_old_locked AND NOT v_new_locked
     AND (to_jsonb(NEW) - (c_labels || ARRAY['status', 'entry_date', 'written_on']))
       = (to_jsonb(OLD) - (c_labels || ARRAY['status', 'entry_date', 'written_on'])) THEN
    NEW.written_on := coalesce(OLD.written_on, OLD.entry_date);
    RETURN NEW;
  END IF;

  RAISE EXCEPTION 'year_closed: a line dated % is in a closed fiscal year',
    CASE WHEN v_old_locked THEN OLD.entry_date ELSE NEW.entry_date END;
END;
$$;

-- ── 3 · The database half of the clear, in one transaction ─────────────────────────────────────
-- Errors: TC001 no such team · TC002 already cleared. Returns what it cleared, as counts (never a value).
CREATE OR REPLACE FUNCTION public.tournament_team_clear_details(p_team_id uuid, p_by uuid, p_by_name text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_team    public.teams%ROWTYPE;
  v_coach   text;
  v_lines   integer := 0;
  v_answers integer := 0;
  v_roster  integer := 0;
  v_payers  integer := 0;
BEGIN
  SELECT * INTO v_team FROM public.teams WHERE id = p_team_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'TC001: that team couldn''t be found'; END IF;
  IF v_team.contact_cleared_at IS NOT NULL THEN RAISE EXCEPTION 'TC002: this team''s details are already cleared'; END IF;

  -- Who paid, as a typed name, on this team's ledger lines (never a linked payee: that is the club's own contact book):
  --   · every line an ONLINE payment of this team landed on: the landing writes the coach's name there as it stood that day
  --     (lib/online-payment-landing.ts stampPayerOnLines), so a coach renamed since still leaves (/review B2, owner
  --     2026-12-13);
  --   · a line recorded by hand whose payer is the coach's current name. Any other name typed by hand stays.
  -- Names compare trimmed of every kind of space (JS trim() strips tabs and no-break spaces; btrim() only spaces), case aside.
  v_coach := nullif(regexp_replace(coalesce(v_team.coach, ''), '^[\s\u00a0\u2000-\u200b\u3000\ufeff]+|[\s\u00a0\u2000-\u200b\u3000\ufeff]+$', '', 'g'), '');
  PERFORM set_config('flhq.team_details_clear', p_team_id::text, true);
  UPDATE public.accounting_entries e SET payee_payer = NULL
   WHERE e.payee_payer IS NOT NULL
     AND e.payee_id IS NULL
     AND (e.id IN (SELECT p.entry_id FROM public.tournament_team_payments p
                    WHERE p.team_id = p_team_id AND p.entry_id IS NOT NULL AND p.online_payment_id IS NOT NULL)
          OR (v_coach IS NOT NULL
              AND e.id IN (SELECT p.entry_id FROM public.tournament_team_payments p WHERE p.team_id = p_team_id AND p.entry_id IS NOT NULL)
              AND lower(regexp_replace(e.payee_payer, '^[\s\u00a0\u2000-\u200b\u3000\ufeff]+|[\s\u00a0\u2000-\u200b\u3000\ufeff]+$', '', 'g'))
                  = lower(left(v_coach, 200))));
  GET DIAGNOSTICS v_lines = ROW_COUNT;
  PERFORM set_config('flhq.team_details_clear', '', true);

  -- Every answer's value and file link; the question (its label) stays, so the record reads "Cleared" under it.
  UPDATE public.tournament_registration_field_answers
     SET value_text = NULL, value_json = NULL, file_url = NULL
   WHERE registration_id = p_team_id
     AND (value_text IS NOT NULL OR value_json IS NOT NULL OR file_url IS NOT NULL);
  GET DIAGNOSTICS v_answers = ROW_COUNT;

  DELETE FROM public.tournament_roster_players WHERE team_id = p_team_id;
  GET DIAGNOSTICS v_roster = ROW_COUNT;

  -- payer_email is outside online_payments_guard's compared columns (mig 581), as mig 606 relies on.
  UPDATE public.online_payments SET payer_email = NULL, updated_at = now()
   WHERE team_id = p_team_id AND payer_email IS NOT NULL;
  GET DIAGNOSTICS v_payers = ROW_COUNT;

  -- email '' (never NULL) is how every other writer empties it (lib/team-update-allowlist.ts); coach and coach_email NULL.
  UPDATE public.teams
     SET coach = NULL, email = '', coach_email = NULL,
         roster_submitted_at = NULL, roster_confirmed_at = NULL,
         contact_cleared_at = now(), contact_cleared_by = p_by,
         contact_cleared_by_name = nullif(left(btrim(coalesce(p_by_name, '')), 200), '')
   WHERE id = p_team_id;

  RETURN jsonb_build_object('ledgerLines', v_lines, 'answers', v_answers, 'players', v_roster, 'payments', v_payers);
END;
$$;

REVOKE ALL ON FUNCTION public.tournament_team_clear_details(uuid, uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.tournament_team_clear_details(uuid, uuid, text) TO service_role;

COMMIT;
