-- 599 · A SPONSORSHIP DEAL CAN SHOW ON SEVERAL PLACES (Board Ready, "Sponsorship deals on several places", Session A;
-- plan docs/projects/active/SPONSOR_DEAL_SEVERAL_PLACES_PLAN.md, rulings 1–2 and asks P1–P6 ruled 2026-12-04, all A).
--
-- One price covers every place in a package (ruling 1) and a several-place deal uses ONE slot of How many (ruling 2), so
-- nothing here touches money. Five changes:
--   1 · club_sponsorship_packages.places: the package's places as an ordered list of kinds (P1), 1–10 long, at most one
--       'club', the same kind may repeat. Backfilled [place_kind]. place_kind stays, always = places[0] (a trigger keeps it
--       so, below), until every reader has moved; it drops in a later migration, not this one.
--   2 · club_sponsor_deal_places: a deal's places, one row each, in order (P2). Backfilled one row per deal from the deal's
--       own place_kind / target_id / target_name, which stay filled from position 0 until every reader has moved.
--       target_id has no foreign key, as the deal's never had: a deleted division, team, tournament or event leaves the
--       row, so the deal page can name the gone place (P4) and its target_name keeps how it read.
--   3 · club_sponsor_places: a deal may now put up several places. club_sponsor_places_one_per_deal (mig 526) is replaced
--       by one row per (deal, kind, target).
--   4 · The ledger description in club_sponsor_deal_pay (live: 531) and club_sponsor_card_land (live: 533) names the
--       deal's places by P6's short form ("U11", "The club and U11 division", "3 places"). A ONE-place deal reads exactly as
--       before: its target_name, nothing for the club. Each function is recreated from its live definition on dev
--       (pg_get_functiondef, 2026-12-04) with only that expression changed; the money guard's handling is untouched.
--   5 · Two TRANSITIONAL triggers, dropped with the old columns: staging runs older code against the dev database, and
--       production runs the old code between this migration and the promote. That code writes a package's place_kind and
--       a deal's one place only; the triggers keep the new list in step with what it wrote.
--
-- Apply AFTER 595 (the five kinds) and 531/533 (the two functions it recreates). Re-runnable.

BEGIN;

-- ── 1 · A package's places ───────────────────────────────────────────────────────────────────────────────────────────
ALTER TABLE public.club_sponsorship_packages ADD COLUMN IF NOT EXISTS places jsonb;
UPDATE public.club_sponsorship_packages SET places = jsonb_build_array(place_kind) WHERE places IS NULL;
ALTER TABLE public.club_sponsorship_packages ALTER COLUMN places SET NOT NULL;

-- The list's shape: an array of 1–10 strings, each one of the five kinds (kept in step with the three place-kind CHECKs
-- of mig 595), 'club' at most once. A CHECK may not hold a subquery, so the element test is an immutable function.
CREATE OR REPLACE FUNCTION public.club_sponsor_place_kinds_ok(p jsonb)
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT jsonb_typeof(p) = 'array'
     AND jsonb_array_length(p) BETWEEN 1 AND 10
     AND NOT EXISTS (
       SELECT 1 FROM jsonb_array_elements(p) e
       WHERE jsonb_typeof(e) <> 'string' OR (e #>> '{}') NOT IN ('club', 'division', 'team', 'tournament', 'event'))
     AND (SELECT count(*) FROM jsonb_array_elements_text(p) k WHERE k = 'club') <= 1
$$;
REVOKE ALL ON FUNCTION public.club_sponsor_place_kinds_ok(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.club_sponsor_place_kinds_ok(jsonb) TO service_role;

ALTER TABLE public.club_sponsorship_packages DROP CONSTRAINT IF EXISTS club_sponsorship_packages_places_check;
ALTER TABLE public.club_sponsorship_packages
  ADD CONSTRAINT club_sponsorship_packages_places_check CHECK (public.club_sponsor_place_kinds_ok(places));

-- TRANSITIONAL (5): an older writer sets place_kind only. A new row without places gets [place_kind]; an update that
-- changes place_kind and leaves places alone becomes [place_kind]. Then place_kind is always places[0].
CREATE OR REPLACE FUNCTION public.club_sponsorship_packages_places_kept()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.places IS NULL THEN NEW.places := jsonb_build_array(NEW.place_kind); END IF;
  ELSIF NEW.places IS NOT DISTINCT FROM OLD.places AND NEW.place_kind IS DISTINCT FROM OLD.place_kind THEN
    NEW.places := jsonb_build_array(NEW.place_kind);
  END IF;
  IF jsonb_typeof(NEW.places) = 'array' AND jsonb_array_length(NEW.places) > 0 THEN
    NEW.place_kind := NEW.places ->> 0;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.club_sponsorship_packages_places_kept() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS club_sponsorship_packages_places_kept ON public.club_sponsorship_packages;
CREATE TRIGGER club_sponsorship_packages_places_kept BEFORE INSERT OR UPDATE ON public.club_sponsorship_packages
  FOR EACH ROW EXECUTE FUNCTION public.club_sponsorship_packages_places_kept();

COMMENT ON COLUMN public.club_sponsorship_packages.places IS
  'Where a deal of this package shows (mig 599, ask P1): an ordered jsonb list of place kinds (club, division, team, tournament, event), 1–10 long, the same kind may repeat, club at most once. One price covers every place (ruling 1). Each deal picks which division, team, tournament or event. place_kind is kept = places[0] until it drops.';
COMMENT ON COLUMN public.club_sponsorship_packages.place_kind IS
  'The first of places (mig 599 keeps it so by trigger), kept for code older than mig 599; drops in a later migration. Read places.';

-- ── 2 · A deal's places ──────────────────────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.club_sponsor_deal_places (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id      uuid NOT NULL REFERENCES public.club_sponsor_deals(id) ON DELETE CASCADE,
  org_id       uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  position     smallint NOT NULL CHECK (position BETWEEN 0 AND 9),
  place_kind   text NOT NULL,
  target_id    uuid,
  target_name  text CHECK (target_name IS NULL OR char_length(target_name) BETWEEN 1 AND 200),
  created_at   timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT club_sponsor_deal_places_place_kind_check CHECK (place_kind IN ('club', 'division', 'team', 'tournament', 'event')),
  CONSTRAINT club_sponsor_deal_places_target CHECK ((place_kind = 'club') = (target_id IS NULL)),
  CONSTRAINT club_sponsor_deal_places_once UNIQUE NULLS NOT DISTINCT (deal_id, place_kind, target_id),
  CONSTRAINT club_sponsor_deal_places_order UNIQUE (deal_id, position)
);
-- deal_id is covered by both uniques (it leads them); org_id leads this one, which also answers "who holds this place".
CREATE INDEX IF NOT EXISTS club_sponsor_deal_places_target_idx ON public.club_sponsor_deal_places (org_id, place_kind, target_id);

ALTER TABLE public.club_sponsor_deal_places ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.club_sponsor_deal_places FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.club_sponsor_deal_places TO service_role;

INSERT INTO public.club_sponsor_deal_places (deal_id, org_id, position, place_kind, target_id, target_name)
SELECT d.id, d.org_id, 0, d.place_kind, d.target_id, d.target_name
  FROM public.club_sponsor_deals d
 WHERE NOT EXISTS (SELECT 1 FROM public.club_sponsor_deal_places p WHERE p.deal_id = d.id);

-- TRANSITIONAL (5): a deal written with ONE place (an older writer, or any one-place deal) mirrors it into position 0. A
-- deal holding several places is left alone: its list is written by the server, which keeps the deal's own columns = the
-- first place. Fires only when one of the three place columns is in the statement.
CREATE OR REPLACE FUNCTION public.club_sponsor_deal_places_from_deal()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF (SELECT count(*) FROM club_sponsor_deal_places WHERE deal_id = NEW.id) > 1 THEN RETURN NULL; END IF;
  DELETE FROM club_sponsor_deal_places WHERE deal_id = NEW.id AND position <> 0;
  INSERT INTO club_sponsor_deal_places (deal_id, org_id, position, place_kind, target_id, target_name)
  VALUES (NEW.id, NEW.org_id, 0, NEW.place_kind, NEW.target_id, NEW.target_name)
  ON CONFLICT (deal_id, position) DO UPDATE
    SET place_kind = EXCLUDED.place_kind, target_id = EXCLUDED.target_id, target_name = EXCLUDED.target_name;
  RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION public.club_sponsor_deal_places_from_deal() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS club_sponsor_deal_places_from_deal ON public.club_sponsor_deals;
CREATE TRIGGER club_sponsor_deal_places_from_deal
  AFTER INSERT OR UPDATE OF place_kind, target_id, target_name ON public.club_sponsor_deals
  FOR EACH ROW EXECUTE FUNCTION public.club_sponsor_deal_places_from_deal();

COMMENT ON TABLE public.club_sponsor_deal_places IS
  'A sponsorship deal''s places (mig 599, ask P2): one row per place, in order (position 0 first). place_kind one of the five; target_id the division, team, tournament or event (null only for the club), no foreign key: a deleted target leaves the row so the deal page can name it (P4); target_name the name as picked. One price and one How many slot cover them all (rulings 1–2). Service role only. The deal''s own place_kind/target_id/target_name stay = position 0 until they drop (a transitional trigger mirrors a one-place deal).';

-- ── 3 · The public places a deal puts up ─────────────────────────────────────────────────────────────────────────────
DROP INDEX IF EXISTS public.club_sponsor_places_one_per_deal;
CREATE UNIQUE INDEX IF NOT EXISTS club_sponsor_places_deal_once
  ON public.club_sponsor_places (deal_id, kind, target_id) NULLS NOT DISTINCT WHERE deal_id IS NOT NULL;

-- ── 4 · The ledger's words for a deal's places ───────────────────────────────────────────────────────────────────────
-- P6's short form (lib/club-sponsorships.ts `placesSaid`): one or two names, then "3 places". ONE place reads as it always
-- has: the name as picked, null for the club (so the description carries no suffix). Two: the club side's labels ("The
-- club", "U11 division"), the same two counted, a finished/ended/cancelled one second. A deal with no rows (written by an
-- older writer before the trigger, never expected) reads its own target_name, as before.
CREATE OR REPLACE FUNCTION public.club_sponsor_deal_places_said(p_deal uuid, p_fallback text)
RETURNS text LANGUAGE plpgsql STABLE SET search_path = public AS $$
DECLARE
  v_n     integer;
  v_names text[];
  v_a     text;
  v_b     text;
BEGIN
  SELECT count(*),
         array_agg(CASE place_kind
                     WHEN 'club' THEN 'The club'
                     WHEN 'division' THEN coalesce(nullif(target_name, '') || ' division', 'A division')
                     WHEN 'team' THEN coalesce(nullif(target_name, ''), 'A team')
                     WHEN 'event' THEN coalesce(nullif(target_name, ''), 'An event')
                     ELSE coalesce(nullif(target_name, ''), 'A tournament') END ORDER BY position)
    INTO v_n, v_names
    FROM club_sponsor_deal_places WHERE deal_id = p_deal;
  IF v_n = 0 THEN RETURN p_fallback; END IF;
  IF v_n = 1 THEN RETURN (SELECT nullif(target_name, '') FROM club_sponsor_deal_places WHERE deal_id = p_deal); END IF;
  IF v_n >= 3 OR v_names[1] = v_names[2] THEN RETURN v_n || ' places'; END IF;
  v_a := v_names[1];
  v_b := v_names[2];
  IF v_a ~ ', (finished|ended|cancelled)$' AND v_b !~ ', (finished|ended|cancelled)$' THEN
    RETURN v_b || ' and ' || v_a;
  END IF;
  RETURN v_a || ' and ' || v_b;
END $$;
REVOKE ALL ON FUNCTION public.club_sponsor_deal_places_said(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.club_sponsor_deal_places_said(uuid, text) TO service_role;
COMMENT ON FUNCTION public.club_sponsor_deal_places_said(uuid, text) IS
  'A deal''s places as the ledger names them (mig 599, P6): one place = its target_name (null for the club, as before); two = "A and B" (labels: The club, U11 division); the same two or three or more = "N places". p_fallback is returned when the deal has no place rows. Called by club_sponsor_deal_pay and club_sponsor_card_land.';

-- club_sponsor_deal_pay: the live definition (dev = prod, md5-compared 2026-12-04), the ledger description's places only.
CREATE OR REPLACE FUNCTION public.club_sponsor_deal_pay(p_org uuid, p_deal uuid, p_amount numeric, p_on date, p_method text, p_reference text, p_note text, p_actor uuid, p_actor_name text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  d          club_sponsor_deals%ROWTYPE;
  v_business text;
  v_number   text;
  v_paid     numeric;
  v_tax_paid numeric;
  v_owing    numeric;
  v_tax      numeric := 0;
  v_ledger   uuid;
  v_cat      uuid;
  v_how      text;
  v_income   uuid;
  v_taxline  uuid;
  v_id       uuid;
  v_state    text;
  c_item     constant uuid := '5b0d0528-0528-4c1b-8a50-7ea0507c0001';
BEGIN
  SELECT * INTO d FROM club_sponsor_deals WHERE id = p_deal AND org_id = p_org FOR UPDATE;
  IF NOT FOUND OR d.state <> 'invoiced' OR d.total IS NULL THEN
    RAISE EXCEPTION USING ERRCODE = 'SP002', MESSAGE = 'club_sponsor_deal_not_owing';
  END IF;
  IF p_amount IS NULL OR p_amount <= 0 OR p_amount <> round(p_amount, 2) OR p_on IS NULL
     OR p_method NOT IN ('etransfer', 'cash', 'cheque', 'card', 'other') THEN
    RAISE EXCEPTION USING ERRCODE = 'SP003', MESSAGE = 'club_sponsor_payment_refused';
  END IF;
  SELECT coalesce(sum(amount), 0), coalesce(sum(tax_part), 0) INTO v_paid, v_tax_paid
    FROM club_sponsor_deal_payments WHERE deal_id = p_deal AND voided_at IS NULL AND returned_at IS NULL;
  v_owing := d.total - v_paid;
  IF p_amount > v_owing THEN
    RAISE EXCEPTION USING ERRCODE = 'SP003', MESSAGE = 'club_sponsor_payment_over';
  END IF;
  -- The tax share: in proportion, the last payment taking what is left (so the lines land on the invoice exactly).
  IF coalesce(d.tax_amount, 0) > 0 THEN
    v_tax := CASE WHEN p_amount = v_owing THEN d.tax_amount - v_tax_paid
                  ELSE round(p_amount * d.tax_amount / d.total, 2) END;
    v_tax := greatest(0, least(v_tax, d.tax_amount - v_tax_paid, p_amount));
  END IF;

  SELECT coalesce(d.business_name, s.name) INTO v_business FROM club_sponsors s WHERE s.id = d.sponsor_id;
  v_number := d.invoice_year::text || '-' || lpad(d.invoice_seq::text, 3, '0');
  v_ledger := club_general_ledger(p_org);
  SELECT category_id INTO v_cat FROM budget_items WHERE id = c_item;
  v_how := club_sponsor_method_word(p_method, p_reference);

  PERFORM set_config('flhq.sponsor_deal_money', 'on', true);
  IF p_amount - v_tax > 0 THEN
    INSERT INTO accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category,
      source_module, source_entity_id, created_by, budget_category_id, budget_item_id, payment_method, notes)
    VALUES (v_ledger, p_on,
      left(coalesce(v_business, 'Sponsor') || ' · ' || d.package_name || coalesce(', ' || nullif(public.club_sponsor_deal_places_said(d.id, d.target_name), ''), ''), 200),
      p_amount - v_tax, 'income', 'posted', 'club_sponsorship', 'sponsorship_deal', p_deal, p_actor, v_cat, c_item,
      v_how, 'Invoice ' || v_number)
    RETURNING id INTO v_income;
  END IF;
  IF v_tax > 0 THEN
    INSERT INTO accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category,
      source_module, source_entity_id, created_by, payment_method, notes)
    VALUES (v_ledger, p_on, coalesce(d.tax_kind, 'GST/HST') || ' on invoice ' || v_number, v_tax, 'income', 'posted',
      'gst_hst_collected', 'sponsorship_deal', p_deal, p_actor, v_how, 'Invoice ' || v_number)
    RETURNING id INTO v_taxline;
  END IF;
  INSERT INTO club_sponsor_deal_payments(org_id, deal_id, amount, tax_part, received_on, method, reference, note,
    income_entry_id, tax_entry_id, recorded_by, recorded_by_name)
  VALUES (p_org, p_deal, p_amount, v_tax, p_on, p_method, nullif(btrim(p_reference), ''), nullif(btrim(p_note), ''),
    v_income, v_taxline, p_actor, left(btrim(p_actor_name), 120))
  RETURNING id INTO v_id;

  v_state := 'invoiced';
  IF p_amount = v_owing THEN
    UPDATE club_sponsor_deals SET state = 'paid', updated_at = now(),
      paid_on = (SELECT max(received_on) FROM club_sponsor_deal_payments WHERE deal_id = p_deal AND voided_at IS NULL AND returned_at IS NULL)
     WHERE id = p_deal;
    v_state := 'paid';
  END IF;
  PERFORM set_config('flhq.sponsor_deal_money', 'off', true);
  RETURN jsonb_build_object('payment_id', v_id, 'state', v_state);
END $function$;

-- club_sponsor_card_land: the live definition (dev = prod, md5-compared 2026-12-04), the ledger description's places only.
CREATE OR REPLACE FUNCTION public.club_sponsor_card_land(p_online_payment uuid, p_paid_at timestamp with time zone, p_payment_intent text, p_charge text, p_brand text, p_last4 text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_op       online_payments%ROWTYPE;
  d          club_sponsor_deals%ROWTYPE;
  v_plan     jsonb;
  v_day      date;
  v_year     integer;
  v_seq      integer;
  v_paid     numeric;
  v_tax_paid numeric;
  v_owing    numeric;
  v_amount   numeric;
  v_tax      numeric := 0;
  v_fee_in   numeric := 0;
  v_fee_tax  numeric := 0;
  v_business text;
  v_number   text;
  v_ledger   uuid;
  v_cat      uuid;
  v_income   uuid;
  v_taxline  uuid;
  v_feeline  uuid;
  v_cost     uuid;
  v_id       uuid;
  v_state    text := 'invoiced';
  v_receipt  bigint;
  c_item     constant uuid := '5b0d0528-0528-4c1b-8a50-7ea0507c0001';
BEGIN
  SELECT * INTO v_op FROM online_payments WHERE id = p_online_payment;
  IF NOT FOUND THEN RAISE EXCEPTION 'Online payment not found'; END IF;
  IF v_op.flow <> 'sponsorship' THEN RAISE EXCEPTION 'Not a sponsorship payment'; END IF;
  IF v_op.landed_at IS NOT NULL OR v_op.status IN ('partly_refunded', 'refunded') THEN
    RETURN jsonb_build_object('already', true, 'dealId', v_op.sponsor_deal_id);
  END IF;
  IF v_op.sponsor_deal_id IS NULL THEN RAISE EXCEPTION 'The sponsorship deal is gone.'; END IF;
  -- Lock order: the deal, then this payment.
  SELECT * INTO d FROM club_sponsor_deals WHERE id = v_op.sponsor_deal_id AND org_id = v_op.org_id FOR UPDATE;
  SELECT * INTO v_op FROM online_payments WHERE id = p_online_payment FOR UPDATE;
  IF v_op.landed_at IS NOT NULL OR v_op.status IN ('partly_refunded', 'refunded') THEN
    RETURN jsonb_build_object('already', true, 'dealId', v_op.sponsor_deal_id);
  END IF;
  IF d.state = 'withdrawn' THEN RAISE EXCEPTION 'The deal was withdrawn before the card payment arrived.'; END IF;

  v_day := club_sponsor_book_day(v_op.org_id, (p_paid_at AT TIME ZONE 'America/Toronto')::date);
  v_plan := v_op.sponsor_invoice;
  PERFORM set_config('flhq.sponsor_deal_money', 'on', true);

  IF v_plan IS NOT NULL THEN
    -- This payment issues the invoice (the business chose card before any invoice): at the figures its page showed.
    IF d.state NOT IN ('offered', 'form_received') THEN
      RAISE EXCEPTION 'The deal was invoiced another way while the card payment was open.';
    END IF;
    v_year := extract(year FROM v_day)::integer;
    v_seq := club_sponsor_invoice_next(v_op.org_id, v_year);
    IF v_op.fee_payer = 'family' THEN
      v_fee_in := v_op.fee_amount;
      v_fee_tax := coalesce(v_op.sponsor_fee_tax, 0);
    END IF;
    UPDATE club_sponsor_deals SET
      state = 'invoiced', pay_method = 'card', invoice_year = v_year, invoice_seq = v_seq, invoiced_at = now(),
      invoiced_on = v_day, due_on = v_day + coalesce((v_plan->>'dueDays')::integer, 0),
      amount = (v_plan->>'amount')::numeric,
      tax_kind = nullif(v_plan->>'taxKind', ''), tax_rate = nullif(v_plan->>'taxRate', '')::numeric,
      tax_amount = CASE WHEN nullif(v_plan->>'taxKind', '') IS NULL THEN NULL ELSE (v_plan->>'tax')::numeric + v_fee_tax END,
      card_fee = nullif(v_fee_in, 0), card_fee_tax = CASE WHEN v_fee_in > 0 THEN v_fee_tax END,
      total = v_op.total_amount, updated_at = now()
     WHERE id = d.id;
    SELECT * INTO d FROM club_sponsor_deals WHERE id = d.id;
    v_amount := v_op.total_amount;
  ELSE
    -- An invoice already issued: the card pays (part of) what is owing, at the invoice total; the club pays the fee.
    IF d.state <> 'invoiced' OR d.total IS NULL THEN RAISE EXCEPTION 'The deal has nothing owing on its invoice.'; END IF;
    v_amount := v_op.base_amount;
  END IF;

  SELECT coalesce(sum(amount), 0), coalesce(sum(tax_part), 0) INTO v_paid, v_tax_paid
    FROM club_sponsor_deal_payments WHERE deal_id = d.id AND voided_at IS NULL AND returned_at IS NULL;
  v_owing := d.total - v_paid;
  IF v_amount > v_owing THEN RAISE EXCEPTION 'The card paid % but only % is owing.', v_amount, v_owing; END IF;
  -- The tax share: mig 528's rule (in proportion; the payment that clears the invoice takes what is left).
  IF coalesce(d.tax_amount, 0) > 0 THEN
    v_tax := CASE WHEN v_amount = v_owing THEN d.tax_amount - v_tax_paid ELSE round(v_amount * d.tax_amount / d.total, 2) END;
    v_tax := greatest(0, least(v_tax, d.tax_amount - v_tax_paid, v_amount));
  END IF;

  SELECT coalesce(d.business_name, s.name) INTO v_business FROM club_sponsors s WHERE s.id = d.sponsor_id;
  v_number := d.invoice_year::text || '-' || lpad(d.invoice_seq::text, 3, '0');
  v_ledger := club_general_ledger(v_op.org_id);
  SELECT category_id INTO v_cat FROM budget_items WHERE id = c_item;

  IF v_amount - v_tax - v_fee_in > 0 THEN
    INSERT INTO accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category,
      source_module, source_entity_id, created_by, budget_category_id, budget_item_id, payment_method, notes)
    VALUES (v_ledger, v_day,
      left(coalesce(v_business, 'Sponsor') || ' · ' || d.package_name || coalesce(', ' || nullif(public.club_sponsor_deal_places_said(d.id, d.target_name), ''), ''), 200),
      v_amount - v_tax - v_fee_in, 'income', 'posted', 'club_sponsorship', 'sponsorship_deal', d.id, NULL, v_cat, c_item,
      'online_card', 'Invoice ' || v_number)
    RETURNING id INTO v_income;
  END IF;
  IF v_fee_in > 0 THEN
    INSERT INTO accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category,
      source_module, source_entity_id, created_by, budget_category_id, budget_item_id, payment_method, notes)
    VALUES (v_ledger, v_day, left('Processing fee charged to ' || coalesce(v_business, 'the sponsor'), 200), v_fee_in, 'income',
      'posted', 'club_sponsorship', 'sponsorship_deal', d.id, NULL, v_cat, c_item, 'online_card', 'Invoice ' || v_number)
    RETURNING id INTO v_feeline;
  END IF;
  IF v_tax > 0 THEN
    INSERT INTO accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category,
      source_module, source_entity_id, created_by, payment_method, notes)
    VALUES (v_ledger, v_day, coalesce(d.tax_kind, 'GST/HST') || ' on invoice ' || v_number, v_tax, 'income', 'posted',
      'gst_hst_collected', 'sponsorship_deal', d.id, NULL, 'online_card', 'Invoice ' || v_number)
    RETURNING id INTO v_taxline;
  END IF;
  IF v_op.fee_amount > 0 THEN
    v_cost := club_sponsor_cost_out(v_op.org_id, d.id, v_day, 'Card processing fee · invoice ' || v_number, v_op.fee_amount, 'online_card');
  END IF;

  INSERT INTO club_sponsor_deal_payments(org_id, deal_id, amount, tax_part, received_on, method, reference, note,
    income_entry_id, tax_entry_id, recorded_by, recorded_by_name, online_payment_id, card_brand, card_last4,
    fee_paid_by, fee_amount, fee_charged, fee_tax, fee_income_entry_id, fee_cost_entry_id)
  VALUES (v_op.org_id, d.id, v_amount, v_tax, v_day, 'card', NULL, NULL, v_income, v_taxline, NULL, 'Paid by card',
    v_op.id, coalesce(p_brand, v_op.card_brand), coalesce(p_last4, v_op.card_last4),
    CASE WHEN v_op.fee_payer = 'family' THEN 'sponsor' ELSE 'club' END, v_op.fee_amount, v_fee_in, v_fee_tax, v_feeline, v_cost)
  RETURNING id INTO v_id;

  IF v_amount = v_owing THEN
    UPDATE club_sponsor_deals SET state = 'paid', updated_at = now(),
      paid_on = (SELECT max(received_on) FROM club_sponsor_deal_payments WHERE deal_id = d.id AND voided_at IS NULL AND returned_at IS NULL)
     WHERE id = d.id;
    v_state := 'paid';
  END IF;
  PERFORM set_config('flhq.sponsor_deal_money', 'off', true);

  v_receipt := coalesce(v_op.receipt_no, nextval('online_payment_receipt_seq'));
  PERFORM set_config('flhq.online_payment_write', 'on', true);
  UPDATE online_payments SET status = 'paid', paid_at = p_paid_at, paid_on = v_day, landed_at = now(), land_error = NULL,
    stripe_payment_intent_id = coalesce(p_payment_intent, stripe_payment_intent_id),
    stripe_charge_id = coalesce(p_charge, stripe_charge_id), card_brand = coalesce(p_brand, card_brand),
    card_last4 = coalesce(p_last4, card_last4), receipt_no = v_receipt, processing_cost_entry_id = v_cost, updated_at = now()
  WHERE id = v_op.id;
  PERFORM set_config('flhq.online_payment_write', 'off', true);
  RETURN jsonb_build_object('already', false, 'dealId', d.id, 'paymentId', v_id, 'state', v_state, 'issued', v_plan IS NOT NULL);
END $function$;

COMMIT;
