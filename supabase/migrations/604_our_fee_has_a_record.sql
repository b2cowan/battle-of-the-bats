-- Our fee record (Club Stage 12; Board Ready ruling 12, with ruling 13's credit record). Plan: docs/projects/active/OUR_FEE_RECORD_PLAN.md;
-- /accounting review: docs/agents/accounting/OUR_FEE_RECORD_PLAN_REVIEW.md. DEV first, at the owner's go (2026-12-05).
--
-- One row for every online payment FieldLogicHQ takes an application fee on, written IN THE SAME TRANSACTION that stamps the payment
-- paid (a trigger on online_payments, so every landing, the late club-event branch, online_payment_land_failed and a future camp flow
-- are covered and none can forget): the fee in cents, the province or country the club's billing address named, the rate, the GST/HST
-- INSIDE the fee (R1: tax inside, fee x rate / (100 + rate), half-up, one rounding per fee) and the fee less that tax. A second table
-- holds one credit record each time we give a fee back (today only the late club-event payment's refund, ruling 13).
--
--   online_payment_fee_records          NEW. Plain ids, NO foreign keys (a club's deletion must not delete a six-year tax record).
--   online_payment_fee_credit_records   NEW. Written by a trigger on club_event_refunds when fee_returned_cents is first set.
--   online_payment_fee_rate()           NEW. The province's GST/HST rate on a day. HELD EQUAL to lib/gst-hst-rates.ts by
--                                       tests/unit/our-fee-record-guard.test.ts (which reads the VALUES list below). QC is left OUT
--                                       on purpose: Québec returns no rate and its fee is written needs_review (M6).
--   online_payment_fee_tax()            NEW. The tax inside a fee, half-up.
--   online_payment_fee_record_resolve() NEW. The only repair: fills resolved_* on a needs_review row once, never overwriting the
--                                       first record (M4).
--   online_payment_fee_records_missing() NEW. The safety count: paid live payments with a fee and no record. Must read 0.
--
-- Decisions (the plan): a debit that fails before it clears never lands, so it never gets a row and never a credit (Q1, ruled A);
-- a payment is never refused its landing for want of evidence (Q3): the row is written needs_review, tax 0, and the owner's report
-- blocks the return export while any stand unresolved (M4); a non-CAD payment is written needs_review (M6, US sales closed).
-- No application row is written for a payment with no fee (application_fee_amount = 0).

-- ─── 1 · The tax arithmetic and the rate ────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.online_payment_fee_tax(p_fee_cents integer, p_rate_percent integer)
RETURNS integer LANGUAGE sql IMMUTABLE SET search_path = public, pg_temp AS $$
  -- fee x rate / (100 + rate), rounded half up, in integers: floor((2 x fee x rate + (100 + rate)) / (2 x (100 + rate))).
  SELECT CASE WHEN p_fee_cents <= 0 OR p_rate_percent <= 0 THEN 0
    ELSE floor((2::bigint * p_fee_cents * p_rate_percent + (100 + p_rate_percent)) / (2::numeric * (100 + p_rate_percent)))::integer END;
$$;
COMMENT ON FUNCTION public.online_payment_fee_tax(integer, integer) IS
  'The GST/HST inside a fee that already includes it (R1): fee x rate / (100 + rate), half-up, one rounding per fee (mig 604).';

CREATE OR REPLACE FUNCTION public.online_payment_fee_rate(p_region text, p_day date)
RETURNS TABLE (kind text, rate integer) LANGUAGE sql IMMUTABLE SET search_path = public, pg_temp AS $$
  -- ⚠ Held equal to lib/gst-hst-rates.ts (the one table) by a unit test that reads this VALUES list. A rate change is a change to
  -- that file first, then here, in one commit. Québec (QC) is deliberately absent: QST on our fee is unanswered and the product
  -- does not sell there yet, so its fee is recorded needs_review, never at a guessed 5%.
  SELECT r.kind, CASE WHEN r.region = 'NS' AND p_day < DATE '2025-04-01' THEN 15 ELSE r.rate END
  FROM (VALUES
    ('ON','HST',13), ('NB','HST',15), ('NL','HST',15), ('PE','HST',15), ('NS','HST',14),
    ('AB','GST',5), ('BC','GST',5), ('MB','GST',5), ('SK','GST',5), ('NT','GST',5), ('NU','GST',5), ('YT','GST',5)
  ) AS r(region, kind, rate)
  WHERE r.region = upper(btrim(coalesce(p_region, '')));
$$;
REVOKE ALL ON FUNCTION public.online_payment_fee_tax(integer, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.online_payment_fee_rate(text, date) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.online_payment_fee_tax(integer, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.online_payment_fee_rate(text, date) TO service_role;

-- ─── 2 · The fee record ─────────────────────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.online_payment_fee_records (
  id                     uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at             timestamptz NOT NULL DEFAULT now(),
  -- Plain ids, NO foreign key: online_payments cascades with the club, and our record of a fee is kept six years.
  online_payment_id      uuid NOT NULL,
  org_id                 uuid NOT NULL,
  -- Who the fee was charged to, as it stood (/accounting F4): the club's name and its connected Stripe account, so a deleted club
  -- leaves a readable six-year record, not an id.
  org_name               text,
  stripe_account_id      text,
  source                 text NOT NULL CHECK (source IN ('tournament_team', 'league_signup', 'sponsorship', 'event', 'camp')),
  livemode               boolean NOT NULL,
  paid_at                timestamptz NOT NULL,
  -- The Toronto day of paid_at: the tax point and the return period. Never online_payments.paid_on (the club's book day).
  charge_day             date NOT NULL,
  -- M1: a bank debit's start (a copy of clearing_at), so a debit started in December and cleared in January can be seen.
  debit_started_at       timestamptz,
  currency               text NOT NULL,
  fee_cents              integer NOT NULL CHECK (fee_cents > 0),
  -- The club's evidence AS IT STOOD (a copy, not a link: billing_locations is the CURRENT address and deletes with the club).
  country                text CHECK (country IS NULL OR char_length(country) = 2),
  region_code            text,
  postal_code            text,
  evidence_confirmed_at  timestamptz,
  evidence_review        text,
  payout_country         text,
  card_country           text,
  tax_position           text NOT NULL CHECK (tax_position IN ('taxable_ca', 'zero_rated_us', 'needs_review')),
  tax_kind               text NOT NULL CHECK (tax_kind IN ('GST', 'HST', 'none')),
  rate_bps               integer NOT NULL CHECK (rate_bps >= 0),
  tax_cents              integer NOT NULL CHECK (tax_cents >= 0),
  net_cents              integer NOT NULL CHECK (net_cents >= 0),
  needs_review           boolean NOT NULL,
  review_reason          text CHECK (review_reason IS NULL OR review_reason IN
                           ('no_billing_location', 'quebec', 'unknown_region', 'not_cad', 'record_error')),
  how_recorded           text NOT NULL DEFAULT 'at_landing' CHECK (how_recorded IN ('at_landing', 'reconstructed')),
  stripe_charge_id       text,
  stripe_payment_intent_id text,
  -- M4: the repair never overwrites the first record. A needs_review row can be given one resolution, once.
  resolved_at            timestamptz,
  resolved_country       text,
  resolved_region        text,
  resolved_tax_kind      text CHECK (resolved_tax_kind IS NULL OR resolved_tax_kind IN ('GST', 'HST', 'none')),
  resolved_rate_bps      integer CHECK (resolved_rate_bps IS NULL OR resolved_rate_bps >= 0),
  resolved_tax_cents     integer CHECK (resolved_tax_cents IS NULL OR resolved_tax_cents >= 0),
  resolved_net_cents     integer CHECK (resolved_net_cents IS NULL OR resolved_net_cents >= 0),
  resolved_note          text CHECK (resolved_note IS NULL OR char_length(resolved_note) <= 300),
  CONSTRAINT online_payment_fee_records_sum CHECK (net_cents + tax_cents = fee_cents),
  CONSTRAINT online_payment_fee_records_review_shape CHECK (needs_review = (tax_position = 'needs_review')
    AND (needs_review = (review_reason IS NOT NULL))),
  CONSTRAINT online_payment_fee_records_review_taxless CHECK (NOT needs_review OR (tax_cents = 0 AND tax_kind = 'none' AND rate_bps = 0)),
  CONSTRAINT online_payment_fee_records_resolved_shape CHECK ((resolved_at IS NULL) = (resolved_tax_cents IS NULL)
    AND (resolved_at IS NOT NULL OR (resolved_country IS NULL AND resolved_region IS NULL AND resolved_tax_kind IS NULL
         AND resolved_rate_bps IS NULL AND resolved_net_cents IS NULL AND resolved_note IS NULL))
    AND (resolved_at IS NULL OR needs_review)
    AND (resolved_tax_cents IS NULL OR resolved_net_cents + resolved_tax_cents = fee_cents))
);
-- The resolution is all or none (review finding 1): re-stated so a database that already ran an earlier draft of this file matches.
ALTER TABLE public.online_payment_fee_records DROP CONSTRAINT IF EXISTS online_payment_fee_records_resolved_shape;
ALTER TABLE public.online_payment_fee_records ADD CONSTRAINT online_payment_fee_records_resolved_shape CHECK ((resolved_at IS NULL) = (resolved_tax_cents IS NULL)
  AND (resolved_at IS NOT NULL OR (resolved_country IS NULL AND resolved_region IS NULL AND resolved_tax_kind IS NULL
       AND resolved_rate_bps IS NULL AND resolved_net_cents IS NULL AND resolved_note IS NULL))
  AND (resolved_at IS NULL OR needs_review)
  AND (resolved_tax_cents IS NULL OR resolved_net_cents + resolved_tax_cents = fee_cents));
CREATE UNIQUE INDEX IF NOT EXISTS online_payment_fee_records_payment_uniq ON public.online_payment_fee_records (online_payment_id);
CREATE INDEX IF NOT EXISTS online_payment_fee_records_period_idx ON public.online_payment_fee_records (livemode, charge_day);
CREATE INDEX IF NOT EXISTS online_payment_fee_records_org_idx ON public.online_payment_fee_records (org_id, charge_day);
CREATE INDEX IF NOT EXISTS online_payment_fee_records_review_idx ON public.online_payment_fee_records (livemode) WHERE needs_review AND resolved_at IS NULL;
ALTER TABLE public.online_payment_fee_records ADD COLUMN IF NOT EXISTS org_name text;
ALTER TABLE public.online_payment_fee_records ADD COLUMN IF NOT EXISTS stripe_account_id text;
ALTER TABLE public.online_payment_fee_records ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.online_payment_fee_records FROM PUBLIC, anon, authenticated, service_role;
-- no-service-role-grant: online_payment_fee_records — written only by a SECURITY DEFINER trigger on online_payments and the resolve function; the server only reads it
GRANT SELECT ON public.online_payment_fee_records TO service_role;
COMMENT ON TABLE public.online_payment_fee_records IS
  'FieldLogicHQ''s own record of each application fee taken on an online payment (mig 604, Club Stage 12 ruling 12): the fee, the province or country used, the rate and the GST/HST inside it (R1), written in the transaction that stamps the payment paid. Plain ids, no foreign keys; a live row is kept six years and cannot be deleted.';

-- Immutable once written: only the one-time resolution of a needs_review row may change, and a live row cannot be deleted.
CREATE OR REPLACE FUNCTION public.online_payment_fee_records_guard()
RETURNS trigger LANGUAGE plpgsql SET search_path = public, pg_temp AS $$
DECLARE v_res text[] := ARRAY['resolved_at', 'resolved_country', 'resolved_region', 'resolved_tax_kind', 'resolved_rate_bps',
                              'resolved_tax_cents', 'resolved_net_cents', 'resolved_note'];
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.livemode THEN
      RAISE EXCEPTION 'A live fee record is kept for six years and cannot be deleted (%).', OLD.online_payment_id;
    END IF;
    RETURN OLD;
  END IF;
  IF (to_jsonb(NEW) - v_res) IS DISTINCT FROM (to_jsonb(OLD) - v_res) THEN
    RAISE EXCEPTION 'A fee record keeps what it recorded at the charge: only a needs-review row can be resolved, once (%).', OLD.online_payment_id;
  END IF;
  -- A resolution is made once and then never erased or changed (review finding 1); before it, the row must need review.
  IF OLD.resolved_at IS NOT NULL AND (to_jsonb(NEW) -> 'resolved_at') IS DISTINCT FROM (to_jsonb(OLD) -> 'resolved_at') THEN
    RAISE EXCEPTION 'A fee record is resolved once and the resolution is never erased (%).', OLD.online_payment_id;
  END IF;
  IF OLD.resolved_at IS NOT NULL AND (to_jsonb(NEW) - ARRAY['id']) IS DISTINCT FROM (to_jsonb(OLD) - ARRAY['id']) THEN
    RAISE EXCEPTION 'A resolved fee record cannot change (%).', OLD.online_payment_id;
  END IF;
  IF OLD.resolved_at IS NULL AND NEW.resolved_at IS NOT NULL AND NOT OLD.needs_review THEN
    RAISE EXCEPTION 'Only a fee record that needs review can be resolved (%).', OLD.online_payment_id;
  END IF;
  IF OLD.resolved_at IS NULL AND NEW.resolved_at IS NULL AND (to_jsonb(NEW) - ARRAY['id']) IS DISTINCT FROM (to_jsonb(OLD) - ARRAY['id']) THEN
    RAISE EXCEPTION 'A resolution is set whole, with its day (%).', OLD.online_payment_id;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.online_payment_fee_records_guard() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS online_payment_fee_records_guard ON public.online_payment_fee_records;
CREATE TRIGGER online_payment_fee_records_guard BEFORE UPDATE OR DELETE ON public.online_payment_fee_records
  FOR EACH ROW EXECUTE FUNCTION public.online_payment_fee_records_guard();

-- ─── 3 · The credit record ──────────────────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.online_payment_fee_credit_records (
  id                     uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at             timestamptz NOT NULL DEFAULT now(),
  fee_record_id          uuid NOT NULL,
  online_payment_id      uuid NOT NULL,
  org_id                 uuid NOT NULL,
  livemode               boolean NOT NULL,
  kind                   text NOT NULL CHECK (kind IN ('late_payment_refund')),
  -- The refund that made it (a club_event_refunds row), unique: one credit per refund, however often the trigger fires.
  source_refund_id       uuid NOT NULL,
  -- Its OWN date: the day Stripe made the refund, never backdated to the fee's day.
  credited_at            timestamptz NOT NULL,
  credited_day           date NOT NULL,
  fee_cents              integer NOT NULL CHECK (fee_cents > 0),
  tax_cents              integer NOT NULL CHECK (tax_cents >= 0),
  net_cents              integer NOT NULL CHECK (net_cents >= 0),
  rate_bps               integer NOT NULL CHECK (rate_bps >= 0),
  tax_kind               text NOT NULL CHECK (tax_kind IN ('GST', 'HST', 'none')),
  -- The credit-note fields (M2): who it was given to and the reference of the payment it adjusts.
  recipient_name         text,
  reference              text,
  stripe_refund_id       text,
  stripe_fee_refund_id   text,
  stripe_charge_id       text,
  stripe_payment_intent_id text,
  -- M2: when the club was told its fee came back (the notice or the fee statement). NULL = nothing told yet, so NO line-107
  -- adjustment is claimed for this credit.
  told_at                timestamptz,
  CONSTRAINT online_payment_fee_credit_records_sum CHECK (net_cents + tax_cents = fee_cents)
);
CREATE UNIQUE INDEX IF NOT EXISTS online_payment_fee_credit_records_refund_uniq ON public.online_payment_fee_credit_records (source_refund_id);
CREATE INDEX IF NOT EXISTS online_payment_fee_credit_records_fee_idx ON public.online_payment_fee_credit_records (fee_record_id);
CREATE INDEX IF NOT EXISTS online_payment_fee_credit_records_org_id_idx ON public.online_payment_fee_credit_records (org_id);
CREATE INDEX IF NOT EXISTS online_payment_fee_credit_records_period_idx ON public.online_payment_fee_credit_records (livemode, credited_day);
ALTER TABLE public.online_payment_fee_credit_records ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.online_payment_fee_credit_records FROM PUBLIC, anon, authenticated, service_role;
-- no-service-role-grant: online_payment_fee_credit_records — written only by a SECURITY DEFINER trigger on club_event_refunds; the server only reads it
GRANT SELECT ON public.online_payment_fee_credit_records TO service_role;
COMMENT ON TABLE public.online_payment_fee_credit_records IS
  'One row each time FieldLogicHQ gave an application fee back (mig 604, ruling 13: the late club-event payment''s refund), with its own date and the tax it reverses. Plain ids, no foreign keys; a live row is kept six years and cannot be deleted.';

CREATE OR REPLACE FUNCTION public.online_payment_fee_credit_records_guard()
RETURNS trigger LANGUAGE plpgsql SET search_path = public, pg_temp AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.livemode THEN
      RAISE EXCEPTION 'A live fee credit record is kept for six years and cannot be deleted (%).', OLD.online_payment_id;
    END IF;
    RETURN OLD;
  END IF;
  -- Only told_at moves, once.
  IF (to_jsonb(NEW) - 'told_at') IS DISTINCT FROM (to_jsonb(OLD) - 'told_at')
     OR (OLD.told_at IS NOT NULL AND NEW.told_at IS DISTINCT FROM OLD.told_at) THEN
    RAISE EXCEPTION 'A fee credit record keeps what it recorded; only the day the club was told is added, once (%).', OLD.online_payment_id;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.online_payment_fee_credit_records_guard() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS online_payment_fee_credit_records_guard ON public.online_payment_fee_credit_records;
CREATE TRIGGER online_payment_fee_credit_records_guard BEFORE UPDATE OR DELETE ON public.online_payment_fee_credit_records
  FOR EACH ROW EXECUTE FUNCTION public.online_payment_fee_credit_records_guard();

-- ─── 4 · The fee record is written with the paid stamp ─────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.online_payment_fee_record_write()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_fee integer; v_paid timestamptz; v_day date;
  v_loc record; v_payout text; v_rate record;
  v_pos text; v_kind text; v_bps integer := 0; v_tax integer := 0; v_reason text; v_name text;
BEGIN
  v_fee := round(coalesce(NEW.application_fee_amount, 0) * 100)::integer;
  IF v_fee <= 0 THEN RETURN NEW; END IF;          -- no fee, no record (a sponsor's club-paid payment etc. still has a fee: only a $0 one is skipped)
  v_paid := coalesce(NEW.paid_at, now());
  v_day := (v_paid AT TIME ZONE 'America/Toronto')::date;
  BEGIN
    SELECT country, region_code, postal_code, confirmed_at, review_reason, card_country INTO v_loc
      FROM billing_locations WHERE org_id = NEW.org_id;
    SELECT country INTO v_payout FROM org_payment_accounts WHERE org_id = NEW.org_id;
    SELECT name INTO v_name FROM organizations WHERE id = NEW.org_id;
    IF upper(coalesce(NEW.currency, '')) <> 'CAD' THEN
      v_pos := 'needs_review'; v_kind := 'none'; v_reason := 'not_cad';
    ELSIF v_loc.country IS NULL THEN
      v_pos := 'needs_review'; v_kind := 'none'; v_reason := 'no_billing_location';
    ELSIF v_loc.country = 'US' THEN
      v_pos := 'zero_rated_us'; v_kind := 'none';
    ELSIF upper(btrim(v_loc.region_code)) = 'QC' THEN
      v_pos := 'needs_review'; v_kind := 'none'; v_reason := 'quebec';
    ELSE
      SELECT * INTO v_rate FROM online_payment_fee_rate(v_loc.region_code, v_day);
      IF v_rate.kind IS NULL THEN
        v_pos := 'needs_review'; v_kind := 'none'; v_reason := 'unknown_region';
      ELSE
        v_pos := 'taxable_ca'; v_kind := v_rate.kind; v_bps := v_rate.rate * 100;
        v_tax := online_payment_fee_tax(v_fee, v_rate.rate);
      END IF;
    END IF;
    INSERT INTO online_payment_fee_records(online_payment_id, org_id, org_name, stripe_account_id, source, livemode, paid_at, charge_day, debit_started_at, currency,
      fee_cents, country, region_code, postal_code, evidence_confirmed_at, evidence_review, payout_country, card_country,
      tax_position, tax_kind, rate_bps, tax_cents, net_cents, needs_review, review_reason, stripe_charge_id, stripe_payment_intent_id)
    VALUES (NEW.id, NEW.org_id, v_name, NEW.stripe_account_id, NEW.flow, NEW.livemode, v_paid, v_day, NEW.clearing_at, lower(coalesce(NEW.currency, 'cad')),
      v_fee, v_loc.country, v_loc.region_code, v_loc.postal_code, v_loc.confirmed_at, v_loc.review_reason, v_payout, v_loc.card_country,
      v_pos, v_kind, v_bps, v_tax, v_fee - v_tax, v_pos = 'needs_review', v_reason, NEW.stripe_charge_id, NEW.stripe_payment_intent_id)
    ON CONFLICT (online_payment_id) DO NOTHING;
  EXCEPTION WHEN OTHERS THEN
    -- Q3: the money is already taken; a fault in our record must never strand the payment's landing. Try once more with the
    -- least that can be true, flagged; if even that fails the landing still completes and the safety count shows the gap.
    RAISE WARNING 'fee record for online payment % could not be written: %', NEW.id, SQLERRM;
    BEGIN
      INSERT INTO online_payment_fee_records(online_payment_id, org_id, stripe_account_id, source, livemode, paid_at, charge_day, currency, fee_cents,
        tax_position, tax_kind, rate_bps, tax_cents, net_cents, needs_review, review_reason, stripe_charge_id, stripe_payment_intent_id)
      VALUES (NEW.id, NEW.org_id, NEW.stripe_account_id, NEW.flow, NEW.livemode, v_paid, v_day, lower(coalesce(NEW.currency, 'cad')), v_fee,
        'needs_review', 'none', 0, 0, v_fee, true, 'record_error', NEW.stripe_charge_id, NEW.stripe_payment_intent_id)
      ON CONFLICT (online_payment_id) DO NOTHING;
    EXCEPTION WHEN OTHERS THEN
      RAISE WARNING 'fee record fallback for online payment % could not be written either: %', NEW.id, SQLERRM;
    END;
  END;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.online_payment_fee_record_write() FROM PUBLIC, anon, authenticated;

-- A payment becomes paid (every landing, the late branch, online_payment_land_failed, a refund undone): the record is written once.
DROP TRIGGER IF EXISTS online_payments_fee_record ON public.online_payments;
CREATE TRIGGER online_payments_fee_record AFTER UPDATE OF status ON public.online_payments
  FOR EACH ROW WHEN (NEW.status = 'paid' AND OLD.status IS DISTINCT FROM 'paid')
  EXECUTE FUNCTION public.online_payment_fee_record_write();
-- A row inserted already paid (a fixture or a seed, with the writer flag on) gets its record the same way.
DROP TRIGGER IF EXISTS online_payments_fee_record_insert ON public.online_payments;
CREATE TRIGGER online_payments_fee_record_insert AFTER INSERT ON public.online_payments
  FOR EACH ROW WHEN (NEW.status = 'paid')
  EXECUTE FUNCTION public.online_payment_fee_record_write();

-- ─── 5 · The credit record is written when the fee is first given back ──────────────────────────────────────────────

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
  v_when := coalesce(NEW.succeeded_at, now());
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
DROP TRIGGER IF EXISTS club_event_refunds_fee_credit ON public.club_event_refunds;
CREATE TRIGGER club_event_refunds_fee_credit AFTER UPDATE OF fee_returned_cents ON public.club_event_refunds
  FOR EACH ROW WHEN (OLD.fee_returned_cents IS NULL AND NEW.fee_returned_cents IS NOT NULL AND NEW.fee_returned_cents > 0)
  EXECUTE FUNCTION public.online_payment_fee_credit_write();

-- ─── 6 · The one repair, and the safety counts ──────────────────────────────────────────────────────────────────────

-- M4: gives a needs_review row its one resolution (the address on file NOW, said so in the note), never overwriting the first record.
CREATE OR REPLACE FUNCTION public.online_payment_fee_record_resolve(p_record uuid, p_country text, p_region text, p_note text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE r record; v_rate record; v_tax integer := 0; v_bps integer := 0; v_kind text := 'none'; v_country text := upper(btrim(coalesce(p_country, '')));
BEGIN
  SELECT * INTO r FROM online_payment_fee_records WHERE id = p_record FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'why', 'no such record'); END IF;
  IF NOT r.needs_review OR r.resolved_at IS NOT NULL THEN RETURN jsonb_build_object('ok', false, 'why', 'not open for resolution'); END IF;
  IF r.review_reason = 'not_cad' THEN RAISE EXCEPTION 'A fee in another currency needs a CAD valuation, not a province (review finding 4)'; END IF;
  IF v_country = 'CA' THEN
    IF upper(btrim(coalesce(p_region, ''))) = 'QC' THEN RAISE EXCEPTION 'Québec has no rate on file (QST on our fee is unanswered)'; END IF;
    SELECT * INTO v_rate FROM online_payment_fee_rate(p_region, r.charge_day);
    IF v_rate.kind IS NULL THEN RAISE EXCEPTION 'No GST/HST rate for province %', p_region; END IF;
    v_kind := v_rate.kind; v_bps := v_rate.rate * 100; v_tax := online_payment_fee_tax(r.fee_cents, v_rate.rate);
  ELSIF v_country <> 'US' THEN
    RAISE EXCEPTION 'Country must be CA or US';
  END IF;
  UPDATE online_payment_fee_records SET resolved_at = now(), resolved_country = v_country, resolved_region = upper(btrim(p_region)),
    resolved_tax_kind = v_kind, resolved_rate_bps = v_bps, resolved_tax_cents = v_tax, resolved_net_cents = r.fee_cents - v_tax,
    resolved_note = left(coalesce(p_note, ''), 300)
  WHERE id = p_record;
  RETURN jsonb_build_object('ok', true, 'tax_cents', v_tax, 'rate_bps', v_bps);
END $$;
REVOKE ALL ON FUNCTION public.online_payment_fee_record_resolve(uuid, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.online_payment_fee_record_resolve(uuid, text, text, text) TO service_role;

-- The safety count (/accounting ask 12 point 3): paid LIVE payments that took a fee and have no record. Must read 0.
CREATE OR REPLACE FUNCTION public.online_payment_fee_records_missing()
RETURNS TABLE (online_payment_id uuid, org_id uuid, flow text, status text, paid_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT op.id, op.org_id, op.flow, op.status, op.paid_at
  FROM online_payments op
  WHERE op.livemode AND op.paid_at IS NOT NULL AND op.application_fee_amount > 0
    AND op.status IN ('paid', 'partly_refunded', 'refunded', 'reversed')
    AND NOT EXISTS (SELECT 1 FROM online_payment_fee_records r WHERE r.online_payment_id = op.id)
  ORDER BY op.paid_at;
$$;
REVOKE ALL ON FUNCTION public.online_payment_fee_records_missing() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.online_payment_fee_records_missing() TO service_role;
