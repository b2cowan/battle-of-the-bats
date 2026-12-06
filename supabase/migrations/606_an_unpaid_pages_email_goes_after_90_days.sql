-- ---------------------------------------------------------------
-- Migration 606 — the email address a club event's payment page was opened with is deleted 90 days later when nobody paid.
--
-- WHY: Board Ready Stage 5 Part 4 (paid events), Session 3 card review SHOULD 5 and the policy round's owner call (the
-- owner ruled "build it first" 2026-12-06). When a family opens a club event's payment page, `club_event_online_open`
-- (mig 581) writes the contact's email onto the `online_payments` row as `payer_email`. If the family never pays, the hold
-- release (mig 581 §11) deletes the sign-up and clears the names and the contact on `club_event_payments`, but NOTHING
-- cleared `online_payments.payer_email`: a stranger's address stayed for ever from a page they abandoned. This is the clean-up.
--
-- WHAT CHANGES: ONE new function, `club_event_unpaid_email_sweep()`, which empties `payer_email` on an event payment that
-- never took money, 90 days after the page was opened. Nothing else changes: no table, column, constraint or grant.
--
-- WHAT COUNTS AS "NOBODY PAID" (every one must hold, so a record that may ever have held money is never touched):
--   · flow is 'event' (a tournament, league or sponsor payment keeps its payer: receipts and disputes read it);
--   · status is 'open' or 'expired' (never clearing, paid, returned, partly_refunded, refunded or reversed);
--   · paid_at is null and stripe_payment_intent_id is null (no payment was ever started against it).
-- The 90 days run from created_at, the day the page was opened. The row itself stays (Stripe ids, amounts, the frozen
-- description): only the address goes. A late payment on an expired page does not need the stored address: `landEvent`
-- (lib/online-payment-landing.ts) hands the late refund the address typed on Stripe's own page
-- (`session.customer_details.email`), and the payment sets its intent on landing, so the row stops matching this clean-up.
-- (The `.is('payer_email', null)` backfill in that file belongs to `landSponsorship`, the sponsor flow, not to events.)
--
-- SAFEUPDATE: the API's database login refuses a bare UPDATE (SQLSTATE 21000, mig 602); this one has a WHERE. The guard
-- trigger `online_payments_guard` compares money, status and link columns only, so it lets `payer_email` change (the landing
-- already writes it). Runs in the six-hourly `club-form-files-sweep` job as its own step, so a failure elsewhere never keeps
-- an address past its day. At most 1,000 rows a run; the next run takes the rest. Idempotent.
--
-- A function creation check:migrations cannot see: MANUAL_PROD_STEPS.json. Re-runnable.
-- ---------------------------------------------------------------

BEGIN;

CREATE OR REPLACE FUNCTION public.club_event_unpaid_email_sweep()
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
DECLARE v_n integer;
BEGIN
  UPDATE online_payments o
     SET payer_email = NULL, updated_at = now()
   WHERE o.payer_email IS NOT NULL
     AND o.id IN (
       SELECT p.id FROM online_payments p
        WHERE p.flow = 'event'
          AND p.payer_email IS NOT NULL
          AND p.status IN ('open', 'expired')
          AND p.paid_at IS NULL
          AND p.stripe_payment_intent_id IS NULL
          AND p.created_at <= now() - interval '90 days'
        ORDER BY p.created_at
        LIMIT 1000);
  GET DIAGNOSTICS v_n = ROW_COUNT;
  RETURN v_n;
END $$;
REVOKE ALL ON FUNCTION public.club_event_unpaid_email_sweep() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.club_event_unpaid_email_sweep() TO service_role;

COMMIT;

NOTIFY pgrst, 'reload schema';
