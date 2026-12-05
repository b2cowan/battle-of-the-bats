-- 603 · AN ISSUED SPONSORSHIP INVOICE KEEPS THE PLACES IT WAS ISSUED WITH (Board Ready, "Sponsorship deals on several places",
-- owner call 1 on walk §626, answered 2026-12-05 from /accounting's addendum of 2026-12-04; plan
-- docs/projects/active/SPONSOR_DEAL_SEVERAL_PLACES_PLAN.md).
--
-- The invoice PDF is drawn from the deal every time it is downloaded, so adding or taking off a place on an invoiced deal
-- changed the paper under the same invoice number, with nothing on it to say so. The owner ruled the paper keeps the places it
-- was issued with. Changing the places moves no money (one price covers every place), so this is a records change only.
--
-- WHAT CHANGES
--   · club_sponsor_deals.invoice_places (jsonb, nullable): the deal's places AS THE INVOICE WAS ISSUED, [{ kind, targetId,
--     targetName }, …] in order. NULL = the paper follows the deal's places (never changed since the invoice, or not invoiced).
--     It is written LAZILY, at the first change of an invoiced deal's places: until then the deal's own places ARE the
--     issued places, so no backfill is needed and no invoice-issuing function is touched.
--   · club_sponsor_deal_places_set (mig 600): before it replaces the places, an invoiced deal with no frozen list copies the
--     places it has now into invoice_places. Everything else in the function is mig 600's, unchanged.
--   · A revised invoice (club_sponsor_deal_revise, mig 533) is a new paper: the app clears invoice_places when it revises, so
--     the revised copy lists the deal's places as they are then (lib/club-sponsorship-deals-server.ts reviseDealInvoice).
--
-- Nothing else reads or writes the column. The money guard (mig 528) never looked at a place column. Re-runnable.

BEGIN;

ALTER TABLE public.club_sponsor_deals ADD COLUMN IF NOT EXISTS invoice_places jsonb;

ALTER TABLE public.club_sponsor_deals DROP CONSTRAINT IF EXISTS club_sponsor_deals_invoice_places_shape;
ALTER TABLE public.club_sponsor_deals ADD CONSTRAINT club_sponsor_deals_invoice_places_shape CHECK (
  invoice_places IS NULL OR (jsonb_typeof(invoice_places) = 'array' AND jsonb_array_length(invoice_places) BETWEEN 1 AND 10 AND invoice_seq IS NOT NULL));

COMMENT ON COLUMN public.club_sponsor_deals.invoice_places IS
  'The deal''s places as its invoice was issued, [{kind, targetId, targetName}] in order (mig 603), copied the first time an invoiced deal''s places change. NULL = the invoice follows the deal''s places. Cleared when the invoice is revised. The invoice PDF and receipt read this first.';

-- Change this deal (mig 600's function, unchanged but for the copy before the places are replaced).
CREATE OR REPLACE FUNCTION public.club_sponsor_deal_places_set(p_org uuid, p_deal uuid, p_places jsonb, p_ends_on date)
RETURNS boolean LANGUAGE plpgsql SET search_path = public AS $$
DECLARE v_first jsonb := CASE WHEN jsonb_typeof(p_places) = 'array' THEN p_places -> 0 END;
BEGIN
  IF v_first IS NULL THEN RAISE EXCEPTION USING ERRCODE = '22023', MESSAGE = 'club_sponsor_deal_places_shape'; END IF;
  -- An invoiced deal keeps, once, the places its invoice was issued with (before this first change they ARE the deal's places).
  UPDATE club_sponsor_deals d
     SET invoice_places = (
       SELECT jsonb_agg(jsonb_build_object('kind', p.place_kind, 'targetId', p.target_id, 'targetName', p.target_name) ORDER BY p.position)
         FROM club_sponsor_deal_places p WHERE p.deal_id = d.id)
   WHERE d.org_id = p_org AND d.id = p_deal AND d.state <> 'withdrawn' AND d.invoice_seq IS NOT NULL AND d.invoice_places IS NULL;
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

COMMENT ON FUNCTION public.club_sponsor_deal_places_set(uuid, uuid, jsonb, date) IS
  'Change a sponsorship deal''s places and last day in one transaction, any state but withdrawn (mig 600). Never touches money. An invoiced deal first keeps the places its invoice was issued with in invoice_places (mig 603). Service role only.';

NOTIFY pgrst, 'reload schema';

COMMIT;
