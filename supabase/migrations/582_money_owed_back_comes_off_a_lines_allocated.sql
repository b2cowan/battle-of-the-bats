-- 582: money the club owes back, or has paid back, comes off a budget line's Allocated.
--
-- Club schedules Stage 5, /review R5 (owner 2026-12-01: "A" — the line's own figure drops, not only what a Send may
-- do). A team that had paid for schedule time it no longer has (a coach's give or trade, a hand-back with money, a
-- Send the changes) is owed it back. A credit already lowered the line; the owed money did not, so a line read billed
-- over its total after a paid-up team's give and every later bill from it was refused.
--
-- ONE definition, twice: lib/club-money-figures.ts `lineAllocated` is the same rule. The requests counted are the ones
-- only the club's own schedule steps raise (a hand-back's, or a send's — a trade is a send), filed on the line:
--   accepted  the club owes it           approved  the club recorded paying it (counted, or recording the payment
--                                                  would push the line back over)
-- Not counted: `pending` (an ask nobody has answered), `credited` (the whole amount came off the bill, so the credits
-- above already say it), `denied`, `reversed`, and any request with neither link.
--
-- The three steps that read this are unchanged: club_allocation_create (574), club_budget_line_save and
-- club_fiscal_first_month_apply (318). CREATE OR REPLACE keeps the function's grants.

create or replace function public.club_line_allocated(p_line uuid)
returns numeric
language sql
stable
set search_path = public
as $$
  select coalesce((select sum(s.amount)
                     from rep_allocation_splits s
                     join rep_cost_allocations a on a.id = s.allocation_id
                    where a.source_budget_line_id = p_line), 0)
       - coalesce((select sum(c.amount)
                     from rep_allocation_credits c
                     join rep_cost_allocations a on a.id = c.allocation_id
                    where a.source_budget_line_id = p_line), 0)
       - coalesce((select sum(r.amount)
                     from rep_team_payment_requests r
                    where r.budget_line_id = p_line
                      and r.status in ('accepted', 'approved')
                      and num_nonnulls(r.club_hand_back_id, r.club_schedule_send_id) > 0), 0);
$$;
