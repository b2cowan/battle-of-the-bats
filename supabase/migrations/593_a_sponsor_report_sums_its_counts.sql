-- 593 · A SPONSOR REPORT SUMS ITS COUNTS (Club Website Enhancements Stage 5, Session 5C; plan §7 "Stage 5 asks S1–S18,
-- RULED 2026-12-03"; drawing tabs 6, 7 and 11; owner yes 2026-12-03 "go ahead").
--
-- The Report tab and the sponsor's one page read a fiscal year's counts as ONE database sum (carried from 5B's /review:
-- paging every row of a busy club's year took dozens of reads and could read a row twice while notes were arriving). A
-- read only: it writes nothing, and it hands back nothing about a visitor, because the tally holds nothing about one.
--
--   · One row per sponsor and page (surface and target) with a count in the days asked: its page opens and its clicks
--     (S2: the report shows those two; "seen" is kept, never read here), and the first and last day it was counted.
--   · `shared` — opens belong to the PAGE (mig 591's fan-out): true when, on some day of the range, another sponsor was
--     also credited that page's opens. The report says so on the row and never adds opens across sponsors.
--   · A `target_id` whose division or tournament has since been deleted comes back as it is (the tally has no foreign key
--     to it); the report names it as a page since removed rather than dropping clicks a sponsor earned.
--   · Function only: no table, no column, no data change. SECURITY INVOKER: the caller is the server (service_role), which
--     already reads the tally (mig 591's grant); nobody else may call it.

create or replace function public.club_sponsor_count_totals(p_org uuid, p_first date, p_last date)
returns table (
  sponsor_id uuid, surface text, target_id uuid, opens bigint, clicks bigint, first_day date, last_day date, shared boolean
)
language sql stable security invoker set search_path = public, pg_temp as $$
  -- `openers`: how many sponsors were credited this page's opens that day (one row per sponsor: the tally's unique key). A
  -- window, not a join, so a busy club's year is one pass (/db 2026-12-03; PARTITION BY treats the null target of home
  -- and About as one page).
  with c as (
    select x.sponsor_id, x.surface, x.target_id, x.day, x.kind, x.n,
      count(*) filter (where x.kind = 'open') over (partition by x.surface, x.target_id, x.day) as openers
    from club_sponsor_counts x
    where x.org_id = p_org and x.day between p_first and p_last and x.kind in ('open', 'click') and x.n > 0
  )
  select c.sponsor_id, c.surface, c.target_id,
    coalesce(sum(c.n) filter (where c.kind = 'open'), 0)::bigint,
    coalesce(sum(c.n) filter (where c.kind = 'click'), 0)::bigint,
    min(c.day), max(c.day),
    coalesce(bool_or(c.kind = 'open' and c.openers > 1), false)
  from c
  group by c.sponsor_id, c.surface, c.target_id
$$;
revoke all on function public.club_sponsor_count_totals(uuid, date, date) from public, anon, authenticated;
grant execute on function public.club_sponsor_count_totals(uuid, date, date) to service_role;
comment on function public.club_sponsor_count_totals(uuid, date, date) is
  'The sponsor report''s one sum (Club Website Stage 5, mig 593): per sponsor and page (surface, target), its page opens and clicks between two days inclusive, the first and last day counted, and whether another sponsor shared that page''s opens on any of those days. Reads club_sponsor_counts only; nothing about a visitor exists to return. Called by the server with the service role.';
