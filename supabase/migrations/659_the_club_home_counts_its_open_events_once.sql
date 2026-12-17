-- 659 · Lighter page loads Stage 3 — the club home counts the people coming on all its open events in ONE read
--
-- Plan: docs/projects/active/PAGE_LOAD_COST_PLAN.md §4 Stage 3 (owner go 2026-12-17). The public club home's "Open now"
-- builds a sign-up box per event, and each box called club_event_people_coming once: 41 calls for one page open on the
-- 2026-12-17 probe. This takes the page's event ids together and answers each with THE SAME count — it wraps
-- club_event_people_coming (mig 569, re-created by mig 578), never re-implements it, so the SQL fixtures that pin that
-- count (tests/sql/club-event-*) pin this too. Still counted live at the request (ruling 5, "spots computed live").
--
-- Adds a function only (no table or column), so the drift check cannot see it: listed in MANUAL_PROD_STEPS.json.
-- ORDER: before the code that calls it is served on production (until then the club home's Open now reads no events:
-- the read is caught, lib/club-home-data.ts).

BEGIN;

create or replace function public.club_event_people_coming_many(p_events uuid[])
returns table (event_id uuid, coming integer)
language sql stable security definer set search_path = public, pg_temp as $$
  select e.id, public.club_event_people_coming(e.id)
    from (select distinct unnest(p_events) as id) e
   where e.id is not null
$$;

revoke all on function public.club_event_people_coming_many(uuid[]) from public, anon, authenticated;
grant execute on function public.club_event_people_coming_many(uuid[]) to service_role;

COMMIT;
