-- 600 · A DEAL'S PLACES ARE WRITTEN IN ONE STEP (Board Ready, "Sponsorship deals on several places", Session B; plan
-- docs/projects/active/SPONSOR_DEAL_SEVERAL_PLACES_PLAN.md, asks P1–P6 ruled 2026-12-04, all A).
--
-- Mig 599 gave a deal its places (club_sponsor_deal_places). Offer a deal and Change this deal now write a deal with
-- several places, and the deal and its places must land together: a deal with half its places would offer the business
-- less than the club picked. The browser's database client can't hold a transaction across statements, so two functions
-- do it, each one transaction:
--   · club_sponsor_deal_offer      — a new deal (Offer a deal, Offer again) and its places, in order. Returns its id.
--   · club_sponsor_deal_places_set — a deal's places and its last day (Change this deal), at any state but withdrawn, as
--                                     changing the one place was (ask 1). Returns false when no such deal is open to change.
-- Both keep the deal's own place_kind / target_id / target_name = the first place, as mig 599 requires until they drop.
-- Nothing here touches money: one price covers every place (ruling 1), and the money guard (mig 528) never looked at a
-- place column.
--
-- The places argument: [{ "kind": "club" | "division" | "team" | "tournament" | "event", "targetId": uuid | null,
-- "targetName": text | null }, …], 1–10 long, in order. Every other rule is the table's own (mig 599): the kind, a club place
-- with no target and every other with one, a place once per deal, the name's length.
--
-- Apply AFTER 599. Re-runnable.

BEGIN;

-- The shared half: replace a deal's places with the list, in order. Only the two functions below call it.
CREATE OR REPLACE FUNCTION public.club_sponsor_deal_places_put(p_org uuid, p_deal uuid, p_places jsonb)
RETURNS void LANGUAGE plpgsql SET search_path = public AS $$
DECLARE v_n int := CASE WHEN jsonb_typeof(p_places) = 'array' THEN jsonb_array_length(p_places) ELSE 0 END;
BEGIN
  IF v_n NOT BETWEEN 1 AND 10 THEN
    RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'club_sponsor_deal_places_shape';
  END IF;
  -- The deal is this club's, or nothing is written (its callers already ask; this holds it for any later one).
  PERFORM 1 FROM club_sponsor_deals WHERE id = p_deal AND org_id = p_org;
  IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'club_sponsor_deal_places_not_this_club'; END IF;
  DELETE FROM club_sponsor_deal_places WHERE deal_id = p_deal;
  INSERT INTO club_sponsor_deal_places (deal_id, org_id, position, place_kind, target_id, target_name)
  SELECT p_deal, p_org, (e.ord - 1)::smallint, e.v ->> 'kind', nullif(e.v ->> 'targetId', '')::uuid, nullif(e.v ->> 'targetName', '')
    FROM jsonb_array_elements(p_places) WITH ORDINALITY AS e(v, ord);
END $$;
REVOKE ALL ON FUNCTION public.club_sponsor_deal_places_put(uuid, uuid, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.club_sponsor_deal_places_put(uuid, uuid, jsonb) TO service_role;

-- Offer a deal: the deal as offered and its places. The routes have checked the business, the package and every place
-- (the club's own, live) before they call it.
CREATE OR REPLACE FUNCTION public.club_sponsor_deal_offer(
  p_org uuid, p_sponsor uuid, p_package uuid, p_package_name text, p_package_items jsonb, p_logo_on_site boolean,
  p_places jsonb, p_ends_on date, p_amount numeric, p_charge_tax boolean, p_offered_on date, p_offered_by uuid,
  p_offered_by_name text, p_offered_to text)
RETURNS uuid LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  v_first jsonb := CASE WHEN jsonb_typeof(p_places) = 'array' THEN p_places -> 0 END;
  v_id uuid;
BEGIN
  IF v_first IS NULL THEN RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'club_sponsor_deal_places_shape'; END IF;
  INSERT INTO club_sponsor_deals (
    org_id, sponsor_id, package_id, package_name, package_items, logo_on_site, place_kind, target_id, target_name, ends_on,
    amount, charge_tax, offered_on, offered_by, offered_by_name, offered_to)
  VALUES (
    p_org, p_sponsor, p_package, p_package_name, p_package_items, p_logo_on_site, v_first ->> 'kind',
    nullif(v_first ->> 'targetId', '')::uuid, nullif(v_first ->> 'targetName', ''), p_ends_on,
    p_amount, p_charge_tax, p_offered_on, p_offered_by, p_offered_by_name, p_offered_to)
  RETURNING id INTO v_id;
  PERFORM club_sponsor_deal_places_put(p_org, v_id, p_places);
  RETURN v_id;
END $$;
REVOKE ALL ON FUNCTION public.club_sponsor_deal_offer(uuid, uuid, uuid, text, jsonb, boolean, jsonb, date, numeric, boolean, date, uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.club_sponsor_deal_offer(uuid, uuid, uuid, text, jsonb, boolean, jsonb, date, numeric, boolean, date, uuid, text, text) TO service_role;

-- Change this deal: its places and its last day, at any state but withdrawn. The amount is never touched here.
CREATE OR REPLACE FUNCTION public.club_sponsor_deal_places_set(p_org uuid, p_deal uuid, p_places jsonb, p_ends_on date)
RETURNS boolean LANGUAGE plpgsql SET search_path = public AS $$
DECLARE v_first jsonb := CASE WHEN jsonb_typeof(p_places) = 'array' THEN p_places -> 0 END;
BEGIN
  IF v_first IS NULL THEN RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'club_sponsor_deal_places_shape'; END IF;
  UPDATE club_sponsor_deals
     SET place_kind = v_first ->> 'kind', target_id = nullif(v_first ->> 'targetId', '')::uuid,
         target_name = nullif(v_first ->> 'targetName', ''), ends_on = p_ends_on, updated_at = now()
   WHERE org_id = p_org AND id = p_deal AND state <> 'withdrawn';
  IF NOT FOUND THEN RETURN false; END IF;
  PERFORM club_sponsor_deal_places_put(p_org, p_deal, p_places);
  RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.club_sponsor_deal_places_set(uuid, uuid, jsonb, date) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.club_sponsor_deal_places_set(uuid, uuid, jsonb, date) TO service_role;

COMMENT ON FUNCTION public.club_sponsor_deal_offer(uuid, uuid, uuid, text, jsonb, boolean, jsonb, date, numeric, boolean, date, uuid, text, text) IS
  'Offer a sponsorship deal and its places in one transaction (mig 600, Sponsorship deals on several places Session B). p_places: [{kind, targetId, targetName}], 1–10, in order; the deal''s own place columns = the first. Service role only.';
COMMENT ON FUNCTION public.club_sponsor_deal_places_set(uuid, uuid, jsonb, date) IS
  'Change a sponsorship deal''s places and last day in one transaction, any state but withdrawn (mig 600). Never touches money. Service role only.';

-- The API layer learns the three functions at once (as 592, 594, 597): the first offer after the apply finds them.
NOTIFY pgrst, 'reload schema';

COMMIT;
