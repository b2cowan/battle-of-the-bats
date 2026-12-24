-- 678_money_to_give_back_keeps_a_camp_sign_up.sql
--
-- Board Ready Stage 7 (camps and clinics), Session 6 step 1, owner ruling 2026-12-24: money a club still has to give back, with no
-- refund started, counts on "Finished camps" and keeps the sign-up from the clean-up until it is refunded. Before this only a refund
-- already started, or an open request to withdraw, did either.
--
--   club_camp_give_back(event, signup)    NEW. Each child-and-session holding money the club has to give back: more than its price
--                                         for a child still in (moved to a cheaper or free session), everything held for a child no
--                                         longer in (a payment that landed after they left). A line the club closed (669: taken off
--                                         with an answer) is settled. The same rule as campToGiveBack in lib/club-camp-money.ts.
--   club_camp_give_back_by_camp(org)      NEW. How many sign-ups that is, camp by camp: the card's count.
--   club_camp_owes_back(signup)           RE-DEFINED from 671: also true while there is money to give back, so every place the
--                                         clean-up asks it (677's club_camp_sweep) keeps the sign-up and the row Refund is on.
--
-- Functions only: no table, no data write, invisible to the drift check (MANUAL_PROD_STEPS.json). ORDER on production: after 668, 669,
-- 671 and 677, before any promote carrying the Session 6 camps code. Re-runnable (re-running 671 after this puts the old
-- club_camp_owes_back back: run this again after it).

begin;
set local lock_timeout = '15s';

create or replace function public.club_camp_give_back(p_event uuid, p_signup uuid)
returns table(row_id uuid, signup_id uuid, cents integer)
language sql stable security definer set search_path = public, pg_temp as $$
  select m.row_id, m.signup_id, b.cents
    from club_camp_money(p_event, p_signup) m
    join club_camp_record_lines l on l.id = m.line_id
   cross join lateral (select case when m.state in ('accepted', 'offered') then m.held_cents - m.price_cents else m.held_cents end as cents) b
   where l.closed_at is null and b.cents > 0
$$;
revoke all on function public.club_camp_give_back(uuid, uuid) from public, anon, authenticated;
grant execute on function public.club_camp_give_back(uuid, uuid) to service_role;

create or replace function public.club_camp_give_back_by_camp(p_org uuid)
returns table(id uuid, ends_on date, cancelled_at timestamptz, signups integer)
language sql stable security definer set search_path = public, pg_temp as $$
  select e.id, e.ends_on, e.cancelled_at, count(distinct g.signup_id)::int
    from club_events e cross join lateral club_camp_give_back(e.id, null) g
   where e.org_id = p_org and e.kind in ('camp', 'clinic')
     and exists (select 1 from club_camp_records r where r.event_id = e.id and r.signup_id is not null)
   group by e.id, e.ends_on, e.cancelled_at
$$;
revoke all on function public.club_camp_give_back_by_camp(uuid) from public, anon, authenticated;
grant execute on function public.club_camp_give_back_by_camp(uuid) to service_role;

-- 671's body with the last arm added (▶ 678).
create or replace function public.club_camp_owes_back(p_signup uuid)
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists (
    select 1 from club_camp_records r
     where r.signup_id = p_signup
       and (exists (select 1 from club_camp_refunds f join club_camp_refund_parts p on p.refund_id = f.id
                     where f.record_id = r.id and p.status in ('pending', 'waiting', 'by_hand'))
            or exists (select 1 from club_camp_withdraw_requests w where w.record_id = r.id and w.state = 'open')
            or exists (select 1 from club_camp_signups s cross join lateral club_camp_give_back(s.event_id, s.id) g where s.id = p_signup)));
$$;
revoke all on function public.club_camp_owes_back(uuid) from public, anon, authenticated;
grant execute on function public.club_camp_owes_back(uuid) to service_role;

commit;
