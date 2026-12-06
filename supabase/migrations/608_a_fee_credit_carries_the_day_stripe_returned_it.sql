-- ---------------------------------------------------------------
-- Migration 608 — a fee credit carries the day Stripe returned our fee, not the day of the refund.
--
-- WHY: Board Ready Stage 5 Part 4 Session 6 ("Record a fee returned by hand"), /accounting review
-- docs/agents/accounting/BOARD_READY_STAGE5_P4_S6_FEE_BY_HAND_REVIEW.md, MUST M-A (owner 2026-12-06: "use the recommended
-- migration"). Mig 604's trigger dates the credit record `coalesce(NEW.succeeded_at, now())`: the day the late refund
-- succeeded. On the automatic path that is the same moment our fee came back. On the owner's by-hand door it is not: the
-- fee is returned in Stripe's dashboard days or weeks AFTER the refund, so the record would say it came back on the
-- refund's day, which can fall in an earlier month or a filed year (ETA s.232: the adjustment belongs to the period the
-- credit was given; a note lands by its own date and never moves a filed period, GST_HST_RETURN_LINES.md §10).
--
-- WHAT CHANGES (three things, nothing else):
--   1. ONE new nullable column, club_event_refunds.fee_returned_at: the moment Stripe says our application fee came back
--      (the fee-refund's own created time, read from Stripe by the app; NEVER our clock for a figure Stripe showed).
--   2. The server may UPDATE that column (the one place the app writes it is the same update that sets fee_returned_cents).
--   3. online_payment_fee_credit_write() (mig 604's body, one line changed) dates the credit
--      `coalesce(NEW.fee_returned_at, NEW.succeeded_at, now())`. A row with no fee_returned_at (every credit written before
--      this migration, and any read where Stripe gave no time) keeps the refund's day exactly as before.
-- NO BACKFILL: existing credit records are immutable and keep their date; a refund row with no fee_returned_at falls back to
-- the old rule. The trigger itself (AFTER UPDATE OF fee_returned_cents) is unchanged: the app sets both columns in ONE update.
--
-- SAFE TO APPLY EARLY: a nullable column and a function that behaves as before when the column is empty. Apply BEFORE the
-- promote that carries the code (the code's update names the column; without it the update is refused and a late refund's
-- credit is not written, which the owner's page lists). Independent of 607.
-- ---------------------------------------------------------------

ALTER TABLE public.club_event_refunds ADD COLUMN IF NOT EXISTS fee_returned_at timestamptz;
COMMENT ON COLUMN public.club_event_refunds.fee_returned_at IS
  'The moment Stripe says our application fee came back on this refund (its fee-refund created time). Dates the fee credit record (mig 608); NULL = the refund''s own day.';

-- The server writes it with the figure (mig 581 gave the server these columns only).
GRANT UPDATE (fee_returned_at) ON public.club_event_refunds TO service_role;

CREATE OR REPLACE FUNCTION public.online_payment_fee_credit_write()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  r record; v_prior_fee integer; v_prior_tax integer; v_cum integer; v_this integer; v_eff_tax integer; v_eff_bps integer; v_eff_kind text;
  v_tax integer; v_when timestamptz; v_org_name text; v_ref text;
BEGIN
  SELECT * INTO r FROM online_payment_fee_records WHERE online_payment_id = NEW.online_payment_id FOR UPDATE;  -- two credits for one fee never read the same prior
  IF NOT FOUND THEN
    RAISE WARNING 'fee given back on online payment % but it has no fee record (a payment from before mig 604)', NEW.online_payment_id;
    RETURN NEW;
  END IF;
  SELECT coalesce(sum(fee_cents), 0), coalesce(sum(tax_cents), 0) INTO v_prior_fee, v_prior_tax
    FROM online_payment_fee_credit_records WHERE fee_record_id = r.id;
  v_cum := least(v_prior_fee + NEW.fee_returned_cents, r.fee_cents);
  v_this := v_cum - v_prior_fee;
  IF v_this <= 0 THEN RETURN NEW; END IF;
  v_eff_tax := coalesce(r.resolved_tax_cents, r.tax_cents);
  v_eff_bps := coalesce(r.resolved_rate_bps, r.rate_bps);
  v_eff_kind := coalesce(r.resolved_tax_kind, r.tax_kind);
  -- Cumulative: tax on everything returned so far at the STORED rate, minus tax already credited; the last credit takes what is left.
  v_tax := CASE WHEN v_cum >= r.fee_cents THEN v_eff_tax ELSE online_payment_fee_tax(v_cum, v_eff_bps / 100) END;
  v_tax := greatest(0, least(v_tax, v_eff_tax) - v_prior_tax);
  v_when := coalesce(NEW.fee_returned_at, NEW.succeeded_at, now());
  SELECT name INTO v_org_name FROM organizations WHERE id = r.org_id;
  SELECT 'R' || receipt_no::text INTO v_ref FROM online_payments WHERE id = r.online_payment_id AND receipt_no IS NOT NULL;
  INSERT INTO online_payment_fee_credit_records(fee_record_id, online_payment_id, org_id, livemode, kind, source_refund_id, credited_at,
    credited_day, fee_cents, tax_cents, net_cents, rate_bps, tax_kind, recipient_name, reference, stripe_refund_id, stripe_fee_refund_id,
    stripe_charge_id, stripe_payment_intent_id)
  VALUES (r.id, r.online_payment_id, r.org_id, r.livemode, 'late_payment_refund', NEW.id, v_when,
    (v_when AT TIME ZONE 'America/Toronto')::date, v_this, v_tax, v_this - v_tax, v_eff_bps, v_eff_kind, v_org_name,
    coalesce(v_ref, r.online_payment_id::text), NEW.stripe_refund_id, NEW.stripe_fee_refund_id, r.stripe_charge_id, r.stripe_payment_intent_id)
  ON CONFLICT (source_refund_id) DO NOTHING;
  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- Never undo the refund bookkeeping for want of our own record; the owner's report lists a refund with no credit.
  RAISE WARNING 'fee credit record for refund % could not be written: %', NEW.id, SQLERRM;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.online_payment_fee_credit_write() FROM PUBLIC, anon, authenticated;
