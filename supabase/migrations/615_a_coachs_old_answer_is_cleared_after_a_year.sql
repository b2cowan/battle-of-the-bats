-- 615 · A coach's old trophy answer is cleared after a year (Club Website Stage 8, Session 8C-2, build item 4; 2026-12-08).
--
-- Plan of record: docs/projects/active/CLUB_WEBSITE_STAGE8_BUILD_PROMPT.md, Session 8C, build item 4. Rulings: walk §637 call 3
-- (2026-12-07) and "yes clear skipped answers too" (2026-12-07); owner 2026-12-08: "Nothing to report" is on the same clock.
-- /legal's SHOULD (docs/agents/legal/CLUB_WEBSITE_STAGE8_TROPHY_REVIEW.md, Redraw §1): a declined or never-actioned offer is
-- deleted on a clock. Shape settled by /db 2026-12-08.
--
-- WHAT IS CLEARED: a coach's answer to "How did you finish?" (club_trophy_reports.answer and finish_text) AND who sent it and when
-- (answered_by, answered_at), 12 months after
--   · it was sent (or, after the club's "Put it back", after the put-back: reopened_at), when the club never acted on it: the row is
--     open (closed_how IS NULL), any answer including 'none' ("Nothing to report");
--   · it was skipped: closed_how = 'dismissed', closed_at being the skip (a removed coach trophy moves 'added' → 'dismissed', so it
--     is covered from its removal).
-- NOT cleared: an answer the club added (closed_how 'added': its trophy is in the case, hidden or not, and its "From coach" line
-- reads answered_by; the CHECK club_trophy_reports_added_has_a_finish holds the finish). 'added_by_club' rows hold no answer (the
-- club adds itself only while the coach has not answered). A skipped tournament or house league result (club_trophy_offer_skips)
-- is not a person's answer and is not touched.
--
-- ⚖ EMPTIED, NEVER DELETED. The row keeps reminded_at (the ONE reminder) and the club's Remind stamp; deleting it would let the
--   coach be reminded again, and re-open the question while the team's season is still live.
-- ⚖ CLOSED AS 'cleared'. An emptied OPEN row would otherwise read as unanswered: back in the club's "Waiting on coaches" and back
--   on the coach's schedule as an open question. closed_how = 'cleared' takes it off every list: To approve and Skipped read only
--   rows with a real answer, Waiting reads only rows with no close, the coach's card shows nothing for a closed row with no answer
--   and no trophy, the reminder skips a closed row, and the coach's answer is refused on a closed row. closed_at = when it was
--   cleared, closed_by = NULL (nobody pressed anything). Who skipped it, and when, go with it.
-- ⚖ "PUT IT BACK" STARTS A FRESH 12 MONTHS (build prompt item 4). It clears the skip (closed_how/_by/_at back to NULL), which left
--   only answered_at as the clock, so an answer put back after a year would be cleared that night. reopened_at (NEW) is set by Put
--   it back (lib/club-trophy-reports.ts reopenDismissedReport); the open clock is the later of answered_at and reopened_at. A coach
--   changing the answer moves answered_at anyway. Cleared with the rest.
--
-- public.club_trophy_reports_clear_old() does it in ONE conditional UPDATE and returns how many rows it cleared. Pure SQL, no app
-- call, no file, no email, idempotent (a cleared row has no answer, so it never matches again). SECURITY DEFINER with a pinned
-- search_path; EXECUTE for service_role only (a by-hand run over the API). Its UPDATE has a WHERE (mig 602: no bare write in a
-- function the API can call; tests/unit/migration-bare-write-guard.test.ts).
--
-- ⚠ NOTHING HERE RUNS BY ITSELF. The nightly schedule is a SEPARATE migration (616), WATCHED AUTOMATION, made only on the owner's
--   word in the conversation and committed on its own (AGENCY_RULES). Until it exists nothing clears by the clock.
--
-- No table, no grant on a table, no RLS change. Re-runnable.
-- ---------------------------------------------------------------

BEGIN;

-- When the club last put a skipped answer back (the open clock restarts there).
ALTER TABLE public.club_trophy_reports ADD COLUMN IF NOT EXISTS reopened_at timestamptz;

-- 'cleared' joins the closes (mig 612's inline CHECK, named by Postgres).
ALTER TABLE public.club_trophy_reports DROP CONSTRAINT IF EXISTS club_trophy_reports_closed_how_check;
ALTER TABLE public.club_trophy_reports ADD CONSTRAINT club_trophy_reports_closed_how_check
  CHECK (closed_how IS NULL OR closed_how IN ('added', 'dismissed', 'added_by_club', 'cleared'));

-- A cleared row holds no answer, no sender and no close by a person.
ALTER TABLE public.club_trophy_reports DROP CONSTRAINT IF EXISTS club_trophy_reports_cleared_is_empty;
ALTER TABLE public.club_trophy_reports ADD CONSTRAINT club_trophy_reports_cleared_is_empty
  CHECK (closed_how IS DISTINCT FROM 'cleared' OR (answer IS NULL AND answered_by IS NULL AND closed_by IS NULL));

CREATE OR REPLACE FUNCTION public.club_trophy_reports_clear_old() RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_cleared integer;
BEGIN
  UPDATE public.club_trophy_reports r
     SET answer = NULL, finish_text = NULL, answered_by = NULL, answered_at = NULL, reopened_at = NULL,
         closed_how = 'cleared', closed_by = NULL, closed_at = now()
   WHERE r.answer IS NOT NULL
     AND ((r.closed_how IS NULL AND greatest(r.answered_at, r.reopened_at) < now() - interval '12 months')
       OR (r.closed_how = 'dismissed' AND r.closed_at < now() - interval '12 months'));
  GET DIAGNOSTICS v_cleared = ROW_COUNT;
  RETURN v_cleared;
END $$;
REVOKE ALL ON FUNCTION public.club_trophy_reports_clear_old() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.club_trophy_reports_clear_old() TO service_role;

COMMENT ON COLUMN public.club_trophy_reports.reopened_at IS
  'Mig 615: when the club last put this skipped answer back ("Put it back" in the Skipped view). The 12-month clock of an open answer runs from the later of answered_at and this. Cleared with the answer.';
COMMENT ON COLUMN public.club_trophy_reports.closed_how IS
  'added (the club added the answer as a trophy) / dismissed (the club skipped it) / added_by_club (the club added it itself) / cleared (mig 615: the answer and who sent it were emptied 12 months after it was sent with no action, or after the skip; closed_by NULL, closed_at = when). Closed = off the club''s lists, and the coach can no longer change it.';
COMMENT ON FUNCTION public.club_trophy_reports_clear_old() IS
  'Mig 615: empties a coach''s trophy answer and who sent it 12 months after it was sent (never acted on; reopened_at restarts it) or after the club skipped it, and closes the row as ''cleared''. Never deletes a row; never touches an added answer. Returns the count. Scheduled nightly by mig 616 (owner''s go 2026-12-08).';

COMMIT;
