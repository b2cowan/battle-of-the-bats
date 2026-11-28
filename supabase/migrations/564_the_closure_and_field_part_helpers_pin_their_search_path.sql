-- ---------------------------------------------------------------
-- Migration 564 — the closure and field-part helpers pin their search_path (/dba Finding #57's follow-up,
-- owner 2026-11-28: "yes, apply to dev and commit")
--
-- WHY: Supabase's security advisor, WARN function_search_path_mutable, new on production in the 2026-11-27 morning
-- report: place_name_in_typed and place_closure_match (mig 539), section_range and section_mask_legal (mig 541).
-- Low: none is SECURITY DEFINER and none reads a table. The two closure helpers are service_role only; the two part
-- helpers stay callable by every role on purpose (541 §8: the exclusion constraint needs them).
--
-- WHAT CHANGES: ALTER FUNCTION … SET search_path = public, pg_temp on the four (554's value). Bodies, grants, owners
-- and signatures untouched. place_closure_match calls place_name_in_typed unqualified, which resolves in public.
--
-- ⚠ THE COST, which Finding #57 asked to have checked: a SQL function with a SET clause is no longer inlined, so each
-- call is a real call. Callers: the exclusion constraint club_schedule_slots_family_place_overlap (section_range, in
-- its index expression); the part triggers and the practice, game and send functions of 546–561 (section_mask_legal);
-- the closure press, its readers and the change recorder (the two place helpers). Measured on dev before applying;
-- the figures are in DB_ARCHITECTURE_REVIEW.md.
--
-- ⚠ ORDER: AFTER 539 and 541, on every database (both are on production). CREATE OR REPLACE FUNCTION resets a
-- function's settings, so re-running 539 or 541, or any later replacement of one of the four without the SET clause,
-- undoes this. INVISIBLE to the drift check: declared in MANUAL_PROD_STEPS.json with a proconfig check. Safe to run
-- twice. Prod: with the next promote; the code needs nothing from it, in either order.
-- ---------------------------------------------------------------

BEGIN;

ALTER FUNCTION public.place_name_in_typed(text, text) SET search_path = public, pg_temp;
ALTER FUNCTION public.place_closure_match(text, uuid, uuid, text, uuid, uuid, text) SET search_path = public, pg_temp;
ALTER FUNCTION public.section_range(smallint) SET search_path = public, pg_temp;
ALTER FUNCTION public.section_mask_legal(smallint, smallint) SET search_path = public, pg_temp;

COMMIT;
