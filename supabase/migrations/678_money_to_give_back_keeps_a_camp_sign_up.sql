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
--                                         clean-up asks it (677's club_camp_sweep) keeps the sign-up and the row Refund is on. And
--                                         while a cancelled camp or session still holds a family's money, should its automatic
--                                         refund never open (/review 2026-12-24).
--   club_camp_keep(...)                   NEW. "Nothing back" (owner ruling 2026-12-24): the club keeps what it holds for a child who left.
--                                         Checked and closed under the record's lock, so a refund or a second press at the same
--                                         moment is refused (ES092) and the family is told one thing once.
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
            or exists (select 1 from club_camp_signups s cross join lateral club_camp_give_back(s.event_id, s.id) g where s.id = p_signup)
            or exists (select 1 from club_camp_signups s cross join lateral club_camp_money(s.event_id, s.id) m
                         join club_camp_record_lines l on l.id = m.line_id and l.closed_at is null
                         join club_camp_child_sessions c on c.id = m.row_id join club_event_sessions x on x.id = c.session_id
                         join club_events e on e.id = s.event_id
                        where s.id = p_signup and m.held_cents > 0 and (e.cancelled_at is not null or x.cancelled_at is not null))));
$$;
revoke all on function public.club_camp_owes_back(uuid) from public, anon, authenticated;
grant execute on function public.club_camp_owes_back(uuid) to service_role;

-- p_held is what the window showed. Nothing moves: the lines close, as a take-off with nothing back closes them (669).
create or replace function public.club_camp_keep(p_org uuid, p_record uuid, p_lines uuid[], p_held integer, p_actor uuid, p_actor_name text)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare v_r public.club_camp_records%rowtype; v_n int; v_held int; v_clearing int;
begin
  select * into v_r from club_camp_records where id = p_record and org_id = p_org;
  if not found then raise exception using errcode = 'ES003', message = 'club_event_signup_gone'; end if;
  v_r := club_camp_record_lock(p_record);
  update club_camp_payments set state = 'expired', updated_at = now() where record_id = p_record and state = 'open' and open_until <= now();
  if exists (select 1 from club_camp_payments p where p.record_id = p_record and p.state = 'open') then
    raise exception using errcode = 'ES098', message = 'club_camp_page_open';
  end if;
  select count(*)::int, coalesce(sum(g.cents), 0)::int, coalesce(sum(m.clearing_cents), 0)::int into v_n, v_held, v_clearing
    from club_camp_give_back(v_r.event_id, v_r.signup_id) g join club_camp_money(v_r.event_id, v_r.signup_id) m on m.row_id = g.row_id
   where m.line_id = any(p_lines) and m.state in ('declined', 'withdrawn', 'lapsed');
  if v_n = 0 or v_n <> cardinality(p_lines) or v_held is distinct from p_held or v_clearing > 0 then
    raise exception using errcode = 'ES092', message = 'club_camp_wrong_state', detail = 'keep';
  end if;
  update club_camp_record_lines set closed_at = now() where id = any(p_lines) and record_id = p_record;
  update club_camp_withdraw_requests set state = 'done', answered_at = now(), answered_by = p_actor, answered_by_name = left(nullif(btrim(coalesce(p_actor_name, '')), ''), 120)
   where record_id = p_record and state = 'open' and line_ids <@ p_lines;
end $$;
revoke all on function public.club_camp_keep(uuid, uuid, uuid[], integer, uuid, text) from public, anon, authenticated;
grant execute on function public.club_camp_keep(uuid, uuid, uuid[], integer, uuid, text) to service_role;

commit;
