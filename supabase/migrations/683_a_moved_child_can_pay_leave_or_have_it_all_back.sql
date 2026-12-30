-- 683_a_moved_child_can_pay_leave_or_have_it_all_back.sql
--
-- Board Ready Stage 7 (camps and clinics): the four calls of walk §735 and the refund rule beside them (owner rulings 2026-12-30).
--
--   1 A free-only sign-up moved to a session with a price gets its money record at the move (668 made one only at the sign-up), so the
--     family can pay and the club can mark money received. The terms are the day of the move's; a priced move without them is refused
--     (ES001), as a priced sign-up is.
--   2 "Take off": an accepted child in a session that has started, with nothing received, comes off and its fee is no longer owed.
--     taken_off says so, here and on a Refund that takes an accepted child off, so nobody reads "declined" for a child who was in.
--   3 The move answers owesMore: the family will owe more than before it, so their email always goes.
--   4 A full refund is promised (full_back_at on the child's line) when the club moves a child whose money it holds, the family didn't
--     ask, and they will owe more. While it stands, taking the child off gives back everything held for them, the card fee included,
--     and a request to withdraw them can't be answered no. It ends when the family pays more for them, when a later move leaves nothing
--     more owed or was asked for, and when the session starts. Money the club received itself on the day of the move doesn't end it: nobody
--     can say which came first (owner 2026-12-30). A move the family asked for that ends it answers promiseEnded, so its email always goes. A request to withdraw made before it ends holds it, whatever comes after,
--     while there is money to give back. Everything given back at once takes the card fee with it, the child off or not.
--   · A request to withdraw is answered once every child on it is off ("done"), however many presses that took.
--   R Money given back after a move to a cheaper session is owed again if the child moves back up (again_cents on each refund share: the
--     part of it that was over the price), from the moment the refund starts. Money given back beyond that stays given.
--
-- ADDS three columns with defaults; no data written. DROPS the four-argument club_camp_move_child and makes it with six, the last two
-- with defaults, so code from before this still calls it. Functions replaced: club_camp_money, club_camp_signup_on_terms,
-- club_camp_move_child (668), club_camp_refund_from_stripe, club_camp_withdraw_ask and club_camp_withdraw_close (669), club_camp_refund_open (677),
-- club_camp_decide (666). ORDER on production: after 666, 668, 669, 677, 678 and 679, before any promote carrying this session's code.
-- Re-runnable (re-running any of those later puts its old function back: run this again after it). Each body is the one it replaces,
-- changes marked ▶ 683.

begin;
set local lock_timeout = '15s';

alter table public.club_camp_child_sessions add column if not exists taken_off boolean not null default false;
comment on column public.club_camp_child_sessions.taken_off is
  'Mig 683: a declined row whose child had been accepted: the club took them off (Take off, or a Refund that takes them off).';
alter table public.club_camp_record_lines add column if not exists full_back_at timestamptz;
comment on column public.club_camp_record_lines.full_back_at is
  'Mig 683: when the club moved this child, unasked, to a session the family owes more for: the family may leave with everything back. Whether it still stands is club_camp_full_back_lines, never this alone.';
alter table public.club_camp_refund_shares add column if not exists again_cents integer not null default 0;
comment on column public.club_camp_refund_shares.again_cents is
  'Mig 683: of amount_cents, what was over the session''s price (a move''s difference): owed again if the child moves back up.';
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'club_camp_refund_shares_again' and conrelid = 'public.club_camp_refund_shares'::regclass) then
    alter table public.club_camp_refund_shares add constraint club_camp_refund_shares_again check (again_cents between 0 and amount_cents);
  end if;
end $$;

-- ─── What each child's session holds and owes ───
-- back_owed: of the money given back, what is on the bill again: a cancel's refund, and a move's difference.
create or replace function public.club_camp_money(p_event uuid, p_signup uuid)
returns table(row_id uuid, signup_id uuid, child_id uuid, line_id uuid, state text, price_cents integer, deposit_cents integer,
  paid_cents integer, clearing_cents integer, opening_cents integer, back_cents integer, back_owed_cents integer,
  going_cents integer, held_cents integer, owed_cents integer)
language sql stable security definer set search_path = public, pg_temp as $$
  with rows as (
    select c.id, c.signup_id, c.child_id, c.state, coalesce(c.price_cents, 0) as price, c.deposit_cents as deposit, l.id as line,
           (e.cancelled_at is null and s.cancelled_at is null) as runs
      from club_camp_child_sessions c left join club_camp_record_lines l on l.child_session_id = c.id
      left join club_event_sessions s on s.id = c.session_id left join club_events e on e.id = c.event_id
     where c.event_id = p_event and (p_signup is null or c.signup_id = p_signup)),
  got as (
    select s.line_id, sum(s.amount_cents) filter (where p.state = 'paid') as paid,
           sum(s.amount_cents) filter (where p.state = 'clearing') as clearing,
           sum(s.amount_cents) filter (where p.state = 'open' and p.open_until > now()) as opening
      from rows r join club_camp_payment_shares s on s.line_id = r.line join club_camp_payments p on p.id = s.payment_id group by 1),
  gave as (
    select s.line_id, sum(s.amount_cents) filter (where t.status = 'succeeded') as back,
           -- ▶ 683: and a move's difference, from the moment its refund starts (held leaves it out from then too)
           sum(case when t.status = 'succeeded' and f.owed_again then s.amount_cents when t.status <> 'void' then s.again_cents else 0 end) as back_owed,
           sum(s.amount_cents) filter (where t.status in ('pending', 'waiting', 'by_hand')) as going
      from rows r join club_camp_refund_shares s on s.line_id = r.line
      join club_camp_refund_parts t on t.id = s.part_id join club_camp_refunds f on f.id = t.refund_id
      join club_camp_payments p on p.id = t.payment_id and p.state in ('paid', 'clearing') group by 1)
  select r.id, r.signup_id, r.child_id, r.line, r.state, r.price, r.deposit,
         coalesce(g.paid, 0)::int, coalesce(g.clearing, 0)::int, coalesce(g.opening, 0)::int,
         coalesce(b.back, 0)::int, coalesce(b.back_owed, 0)::int, coalesce(b.going, 0)::int,
         greatest(coalesce(g.paid, 0) + coalesce(g.clearing, 0) - coalesce(b.back, 0) - coalesce(b.going, 0), 0)::int,
         case when r.state in ('accepted', 'offered') and r.runs is not false
              then greatest(r.price - coalesce(g.paid, 0) - coalesce(g.clearing, 0) + coalesce(b.back_owed, 0), 0) else 0 end::int
    from rows r left join got g on g.line_id = r.line left join gave b on b.line_id = r.line
$$;
revoke all on function public.club_camp_money(uuid, uuid) from public, anon, authenticated;
grant execute on function public.club_camp_money(uuid, uuid) to service_role;

-- ─── The money record, made once ───
-- 668's insert, on its own: the sign-up makes it when a session has a price, and a move does when the child's first priced session comes
-- later. Nothing happens when the sign-up has one.
create or replace function public.club_camp_record_make(p_org uuid, p_signup uuid, p_terms jsonb)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if exists (select 1 from club_camp_records r where r.signup_id = p_signup) then return; end if;
  if p_terms is null or nullif(btrim(p_terms->>'refundPolicy'), '') is null then
    raise exception using errcode = 'ES001', message = 'club_event_signups_closed: a priced camp needs its terms';
  end if;
  insert into club_camp_records(org_id, event_id, signup_id, ref, camp_name, camp_kind, overnight, camp_starts_on, camp_ends_on,
    contact_name, contact_email, seller_name, seller_address, tax_class, tax_name, tax_rate_bp, tax_number, refund_policy, refund_fixed_line)
  select p_org, e.id, su.id, su.ref, left(e.name, 200), e.kind, e.overnight, e.starts_on, e.ends_on, su.contact_name, su.contact_email,
         left(p_terms->>'sellerName', 200), left(nullif(btrim(p_terms->>'sellerAddress'), ''), 400), p_terms->>'taxClass',
         p_terms->>'taxName', (p_terms->>'taxRateBp')::int, nullif(btrim(p_terms->>'taxNumber'), ''), btrim(p_terms->>'refundPolicy'),
         nullif(btrim(p_terms->>'refundFixedLine'), '')
    from club_camp_signups su join club_events e on e.id = su.event_id where su.id = p_signup;
  perform club_camp_money_word(p_org);
end $$;
revoke all on function public.club_camp_record_make(uuid, uuid, jsonb) from public, anon, authenticated;

create or replace function public.club_camp_signup_on_terms(
  p_org uuid, p_event uuid, p_ref text, p_contact jsonb, p_guardian jsonb, p_children jsonb, p_form jsonb, p_club jsonb, p_terms jsonb
)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare v_out jsonb; v_signup uuid;
begin
  v_out := club_camp_signup_place(p_org, p_event, p_ref, p_contact, p_guardian, p_children, p_form, p_club);
  v_signup := (v_out->>'signup')::uuid;
  if exists (select 1 from club_camp_child_sessions c where c.signup_id = v_signup and coalesce(c.price_cents, 0) > 0) then
    perform club_camp_record_make(p_org, v_signup, p_terms); -- ▶ 683
  end if;
  return v_out;
end $$;
revoke all on function public.club_camp_signup_on_terms(uuid, uuid, text, jsonb, jsonb, jsonb, jsonb, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.club_camp_signup_on_terms(uuid, uuid, text, jsonb, jsonb, jsonb, jsonb, jsonb, jsonb) to service_role;

-- ─── A move's difference in a refund ───
-- Of each line's money in this refund, what was over its price before it: the first of the refund, the rest was given for good. A child
-- no longer in the session (their money landed after they left) has no price to keep it for, so all of it is owed again if they return.
create or replace function public.club_camp_refund_difference(p_refund uuid)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  update club_camp_refund_shares u set again_cents = x.again
    from (
      select s.part_id, s.line_id, least(s.amount_cents, greatest(o.over_cents - coalesce(sum(s.amount_cents) over (
               partition by s.line_id order by t.id rows between unbounded preceding and 1 preceding), 0), 0))::int as again
        from club_camp_refund_parts t join club_camp_refund_shares s on s.part_id = t.id
        join club_camp_refunds f on f.id = t.refund_id join club_camp_records r on r.id = f.record_id
        join lateral (
          select m.held_cents + (select coalesce(sum(y.amount_cents), 0) from club_camp_refund_shares y join club_camp_refund_parts z on z.id = y.part_id
                                  where z.refund_id = p_refund and z.status <> 'void' and y.line_id = s.line_id)
                 - case when m.state in ('accepted', 'offered') then m.price_cents else 0 end as over_cents
            from club_camp_money(r.event_id, r.signup_id) m where m.line_id = s.line_id) o on true
       where t.refund_id = p_refund and t.status <> 'void' and r.signup_id is not null) x
   where u.part_id = x.part_id and u.line_id = x.line_id and u.again_cents is distinct from x.again;
end $$;
revoke all on function public.club_camp_refund_difference(uuid) from public, anon, authenticated;

-- ─── The full refund a move promised, while it stands ───
create or replace function public.club_camp_full_back_lines(p_record uuid)
returns table(line_id uuid, row_id uuid)
language sql stable security definer set search_path = public, pg_temp as $$
  select l.id, c.id
    from club_camp_record_lines l join club_camp_child_sessions c on c.id = l.child_session_id
    join club_event_sessions s on s.id = c.session_id join club_events e on e.id = c.event_id
   where l.record_id = p_record and l.full_back_at is not null and l.closed_at is null and c.state = 'accepted'
     and s.cancelled_at is null and e.cancelled_at is null -- a cancel gives everything back by itself
     and exists (select 1 from club_camp_held_by_payment(p_record, array[l.id])) -- a debit that bounced leaves nothing to give back
     -- Asked to withdraw in time: held, whatever they pay or however long the club takes (club_camp_withdraw_ask clears one already over).
     and (exists (select 1 from club_camp_withdraw_requests w where w.record_id = p_record and w.state = 'open' and l.id = any(w.line_ids))
          or (now() < club_camp_session_starts_at(s)
              -- Paid more for this child since: they took the new session. A cheque the club had before the move and records after it is not that,
              -- nor one dated the day of the move.
              and not exists (select 1 from club_camp_payment_shares x join club_camp_payments p on p.id = x.payment_id
                               where x.line_id = l.id and p.state in ('paid', 'clearing') and p.created_at > l.full_back_at
                                 and (p.method in ('card', 'bank_debit') or p.paid_on > (l.full_back_at at time zone 'America/Toronto')::date))))
$$;
revoke all on function public.club_camp_full_back_lines(uuid) from public, anon, authenticated;
grant execute on function public.club_camp_full_back_lines(uuid) to service_role;

create or replace function public.club_camp_withdraw_ask(p_org uuid, p_signup uuid, p_version integer, p_rows uuid[])
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare v_r public.club_camp_records%rowtype; v_lines uuid[]; v_id uuid; v_n int;
begin
  select * into v_r from club_camp_records r where r.signup_id = p_signup and r.org_id = p_org;
  if found then v_r := club_camp_record_lock(v_r.id); end if;
  if v_r.id is null or not exists (select 1 from club_camp_signups s where s.id = p_signup and s.link_version = p_version) then
    raise exception using errcode = 'ES003', message = 'club_event_signup_gone';
  end if;
  select array_agg(m.line_id), count(*)::int into v_lines, v_n
    from club_camp_money(v_r.event_id, p_signup) m join club_camp_child_sessions c on c.id = m.row_id join club_event_sessions s on s.id = c.session_id
   where m.row_id = any(p_rows) and m.held_cents > 0 and c.state = 'accepted' and now() < club_camp_session_starts_at(s);
  if v_n = 0 or v_n <> cardinality(p_rows) then raise exception using errcode = 'ES092', message = 'club_camp_wrong_state', detail = 'not_askable'; end if;
  -- ▶ 683: an open request holds the promise as it stands today, so one already over (they paid more) is not brought back by asking
  update club_camp_record_lines l set full_back_at = null
   where l.id = any(v_lines) and l.full_back_at is not null and not exists (select 1 from club_camp_full_back_lines(v_r.id) x where x.line_id = l.id);
  update club_camp_withdraw_requests set line_ids = (select array_agg(distinct x) from unnest(line_ids || v_lines) x), club_told_at = null
   where record_id = v_r.id and state = 'open' returning id into v_id;
  if v_id is null then
    insert into club_camp_withdraw_requests(org_id, record_id, line_ids) values (p_org, v_r.id, v_lines) returning id into v_id;
  end if;
  return v_id;
end $$;
revoke all on function public.club_camp_withdraw_ask(uuid, uuid, integer, uuid[]) from public, anon, authenticated;
grant execute on function public.club_camp_withdraw_ask(uuid, uuid, integer, uuid[]) to service_role;

-- ─── A request to withdraw is answered once every child on it is off, or comes off in this press (p_lines) ───
create or replace function public.club_camp_requests_settle(p_record uuid, p_lines uuid[], p_actor uuid, p_actor_name text)
returns void language sql security definer set search_path = public, pg_temp as $$
  update club_camp_withdraw_requests w set state = 'done', answered_at = now(), answered_by = p_actor, answered_by_name = left(nullif(btrim(coalesce(p_actor_name, '')), ''), 120)
   where w.record_id = p_record and w.state = 'open'
     and not exists (select 1 from club_camp_record_lines l join club_camp_child_sessions c on c.id = l.child_session_id
                      where l.id = any(w.line_ids) and l.id <> all(p_lines) and c.state in ('review', 'accepted', 'waitlist', 'offered'))
$$;
revoke all on function public.club_camp_requests_settle(uuid, uuid[], uuid, text) from public, anon, authenticated;

-- ─── Refund ───
create or replace function public.club_camp_refund_open(p_org uuid, p_record uuid, p_lines uuid[], p_amount integer, p_reason text,
  p_off boolean, p_request uuid, p_actor uuid, p_actor_name text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_r public.club_camp_records%rowtype; v_f public.club_camp_refunds%rowtype; v_held int; v_left int; v_pay record; v_take int; v_id uuid;
  v_parts uuid[] := '{}'; v_c record; v_offered uuid[] := '{}'; v_more uuid[]; v_fee boolean := p_reason = 'cancel'; v_n int;
  v_full uuid[] := '{}'; v_set uuid[]; v_pass int; -- ▶ 683
begin
  if p_reason not in ('withdraw', 'take_off', 'part', 'cancel') then raise exception 'club_camp_refund_open: unknown reason'; end if;
  select * into v_r from club_camp_records where id = p_record and org_id = p_org;
  if not found then raise exception using errcode = 'ES003', message = 'club_event_signup_gone'; end if;
  v_r := club_camp_record_lock(p_record);
  update club_camp_payments set state = 'expired', updated_at = now() where record_id = p_record and state = 'open' and open_until <= now();
  if exists (select 1 from club_camp_payments p where p.record_id = p_record and p.state = 'open') then
    raise exception using errcode = 'ES098', message = 'club_camp_page_open';
  end if;
  select count(*)::int into v_n from club_camp_record_lines l where l.record_id = p_record and l.id = any(p_lines);
  if v_n <> cardinality(p_lines) or v_n = 0 then raise exception using errcode = 'ES003', message = 'club_event_signup_gone'; end if;
  perform club_camp_lines_refresh(p_record);
  select coalesce(sum(h.room_cents), 0)::int into v_held from club_camp_held_by_payment(p_record, p_lines) h;
  if p_amount is not null and (p_amount < 0 or p_amount > v_held or (p_amount = 0 and not p_off)) then
    raise exception using errcode = 'ES097', message = 'club_camp_refund_too_much', detail = v_held::text;
  end if;
  -- ▶ 683: a child the club moved, unasked, to a dearer session leaves with everything held for them. Everything at once, the child
  -- staying in, takes their card fee too: nothing would be left to carry it when they come off.
  if p_reason <> 'cancel' and (p_off or coalesce(p_amount, v_held) = v_held) then
    select coalesce(array_agg(x.line_id), '{}'::uuid[]) into v_full from club_camp_full_back_lines(p_record) x where x.line_id = any(p_lines);
    if p_amount < (select coalesce(sum(h.room_cents), 0) from club_camp_held_by_payment(p_record, v_full) h) then
      raise exception using errcode = 'ES092', message = 'club_camp_wrong_state', detail = 'full_back';
    end if;
  end if;
  v_left := coalesce(p_amount, v_held);
  if v_left > 0 then
    insert into club_camp_refunds(org_id, record_id, request_id, reason, amount_cents, owed_again, by_user, by_name)
    values (p_org, p_record, p_request, p_reason, v_left, p_reason = 'cancel', p_actor, left(nullif(btrim(coalesce(p_actor_name, '')), ''), 120)) returning * into v_f;
    -- ▶ 683: the promised children first and whole, their card fee with them, so what they get back is never split with the others
    for v_pass in 1..2 loop
      v_set := case when v_pass = 1 then v_full else array(select x from unnest(p_lines) x where x <> all(v_full)) end;
      continue when cardinality(v_set) = 0;
      for v_pay in select p.id, sum(h.room_cents)::int as room from club_camp_held_by_payment(p_record, v_set) h join club_camp_payments p on p.id = h.payment_id
                    group by p.id, p.state, p.paid_on, p.created_at order by (p.state = 'clearing') desc, p.paid_on desc nulls first, p.created_at desc loop
        exit when v_left <= 0;
        v_take := least(v_left, v_pay.room);
        v_id := club_camp_refund_part_make(v_f, v_pay.id, v_set, v_take, v_fee or v_pass = 1, null);
        v_parts := v_parts || v_id;
        v_left := v_left - v_take;
      end loop;
    end loop;
    if not p_off and p_reason <> 'cancel' then perform club_camp_refund_difference(v_f.id); end if; -- ▶ 683
    update club_camp_refunds set fee_cents = (select coalesce(sum(t.fee_cents), 0) from club_camp_refund_parts t where t.refund_id = v_f.id) where id = v_f.id;
  end if;
  if p_off then
    perform set_config('flhq.camp_child_off', 'on', true); -- what they still hold after this is the club's to keep
    update club_camp_record_lines set closed_at = now() where id = any(p_lines);
    for v_c in select c.id, c.child_id, c.session_id, c.state, c.waitlist_position from club_camp_child_sessions c join club_camp_record_lines l on l.child_session_id = c.id
                where l.id = any(p_lines) and c.state in ('review', 'accepted', 'waitlist', 'offered') order by c.id for update of c loop
      update club_camp_child_sessions
         set state = case when p_reason = 'withdraw' then 'withdrawn' else 'declined' end, waitlist_position = null, offer_until = null, ended_at = now(),
             ended_by = case when p_reason = 'withdraw' then 'family' else 'club' end, decided_at = now(), decided_by = p_actor, updated_at = now(),
             taken_off = p_reason <> 'withdraw' and v_c.state = 'accepted' -- ▶ 683
       where id = v_c.id;
      if v_c.state = 'waitlist' then perform club_camp_waitlist_close_gap(v_c.session_id, v_c.waitlist_position); end if;
      if v_c.state in ('review', 'accepted', 'offered') then
        v_more := club_camp_spot_freed(v_c.session_id, v_c.state = 'offered');
        v_offered := v_offered || v_more;
      end if;
      if p_reason = 'withdraw' then perform club_camp_child_clear_if_out(v_c.child_id); end if;
    end loop;
    perform set_config('flhq.camp_child_off', 'off', true);
  end if;
  if p_request is not null then
    update club_camp_withdraw_requests set state = 'done', answered_at = now(), answered_by = p_actor, answered_by_name = left(btrim(coalesce(p_actor_name, '')), 120)
     where id = p_request and record_id = p_record and state = 'open'
       -- ▶ 683: a yes covers every child still in
       and not exists (select 1 from club_camp_record_lines l join club_camp_child_sessions c on c.id = l.child_session_id
                        where l.id = any(line_ids) and l.id <> all(p_lines) and c.state in ('review', 'accepted', 'waitlist', 'offered'));
    -- The family took it back (or another press answered it) while this one ran: nothing of this refund stands.
    if not found then raise exception using errcode = 'ES092', message = 'club_camp_wrong_state', detail = 'answered'; end if;
  elsif p_off or p_reason = 'cancel' then
    perform club_camp_requests_settle(p_record, p_lines, p_actor, p_actor_name); -- 677's rule, ▶ 683: the ones already off count too
  end if;
  return jsonb_build_object('refundId', v_f.id, 'offered', to_jsonb(v_offered), 'parts',
    (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'status', t.status) order by t.created_at, t.id), '[]'::jsonb) from club_camp_refund_parts t where t.id = any(v_parts)));
end $$;
revoke all on function public.club_camp_refund_open(uuid, uuid, uuid[], integer, text, boolean, uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.club_camp_refund_open(uuid, uuid, uuid[], integer, text, boolean, uuid, uuid, text) to service_role;

-- A refund made in the club's own Stripe counts a move's difference the same way.
create or replace function public.club_camp_refund_from_stripe(p_online_payment uuid, p_stripe_refund text, p_total integer)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare v_id uuid; v_p public.club_camp_payments%rowtype; v_f public.club_camp_refunds%rowtype; v_lines uuid[]; v_room int; v_froom int; v_take int;
begin
  select id into v_id from club_camp_refund_parts where stripe_refund_id = p_stripe_refund;
  if v_id is not null then return v_id; end if;
  select p.* into v_p from club_camp_payments p where p.online_payment_id = p_online_payment;
  if not found then return null; end if;
  perform club_camp_record_lock(v_p.record_id);
  select id into v_id from club_camp_refund_parts where stripe_refund_id = p_stripe_refund;
  if v_id is not null then return v_id; end if;
  -- One of ours whose answer was lost: the same amount, asked and never settled.
  select t.id into v_id from club_camp_refund_parts t where t.payment_id = v_p.id and t.status = 'pending' and t.stripe_refund_id is null and t.amount_cents + t.fee_cents = p_total limit 1;
  if v_id is not null then update club_camp_refund_parts set stripe_refund_id = p_stripe_refund where id = v_id; return v_id; end if;
  select array_agg(s.line_id) into v_lines from club_camp_payment_shares s where s.payment_id = v_p.id;
  select coalesce(sum(h.room_cents), 0)::int, coalesce(sum(greatest(h.fee_room_cents, 0)), 0)::int into v_room, v_froom
    from club_camp_held_by_payment(v_p.record_id, v_lines) h where h.payment_id = v_p.id;
  v_take := least(p_total, v_room);
  if v_take <= 0 then return null; end if;
  insert into club_camp_refunds(org_id, record_id, reason, amount_cents, fee_cents) values (v_p.org_id, v_p.record_id, 'stripe_dashboard', v_take, least(p_total - v_take, v_froom))
  returning * into v_f;
  v_id := club_camp_refund_part_make(v_f, v_p.id, v_lines, v_take, false, least(p_total - v_take, v_froom));
  update club_camp_refund_parts set stripe_refund_id = p_stripe_refund, status = 'pending' where id = v_id;
  perform club_camp_refund_difference(v_f.id); -- ▶ 683
  return v_id;
end $$;
revoke all on function public.club_camp_refund_from_stripe(uuid, text, integer) from public, anon, authenticated;
grant execute on function public.club_camp_refund_from_stripe(uuid, text, integer) to service_role;

-- ─── The answer to a request to withdraw ───
create or replace function public.club_camp_withdraw_close(p_org uuid, p_request uuid, p_drop boolean, p_note text, p_actor uuid, p_actor_name text)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare v_id uuid;
begin
  -- ▶ 683: a move under way finishes first, so its promise is seen
  perform club_camp_record_lock(q.record_id) from club_camp_withdraw_requests q where q.id = p_request and q.org_id = p_org;
  -- ▶ 683: never a "no" to a child promised a full refund (they come off first, then the rest can be answered)
  if not p_drop and exists (select 1 from club_camp_withdraw_requests q cross join lateral club_camp_full_back_lines(q.record_id) x
                             where q.id = p_request and q.org_id = p_org and q.state = 'open' and x.line_id = any(q.line_ids)) then
    raise exception using errcode = 'ES092', message = 'club_camp_wrong_state', detail = 'full_back';
  end if;
  update club_camp_withdraw_requests set state = case when p_drop then 'dropped' else 'declined' end, answered_at = now(), answered_by = p_actor,
         answered_by_name = left(nullif(btrim(coalesce(p_actor_name, '')), ''), 120), answer_note = left(nullif(btrim(coalesce(p_note, '')), ''), 500)
   where id = p_request and org_id = p_org and state = 'open' returning record_id into v_id;
  if v_id is null then raise exception using errcode = 'ES092', message = 'club_camp_wrong_state', detail = 'answered'; end if;
  return v_id;
end $$;
revoke all on function public.club_camp_withdraw_close(uuid, uuid, boolean, text, uuid, text) from public, anon, authenticated;
grant execute on function public.club_camp_withdraw_close(uuid, uuid, boolean, text, uuid, text) to service_role;

-- ─── The club's presses ───
create or replace function public.club_camp_decide(p_org uuid, p_row uuid, p_act text, p_user uuid)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_r public.club_camp_child_sessions%rowtype;
  v_s public.club_event_sessions%rowtype;
  v_e public.club_events%rowtype;
  v_offered uuid[] := '{}'; v_first uuid; v_held boolean;
begin
  if p_act not in ('approve', 'decline', 'waitlist', 'offer', 'more_time', 'take_back', 'take_off') then
    raise exception 'club_camp_decide: unknown act';
  end if;
  select * into v_e from club_events e
   where e.id = (select event_id from club_camp_child_sessions where id = p_row and org_id = p_org) for update;
  select * into v_r from club_camp_child_sessions where id = p_row and org_id = p_org for update;
  if not found then raise exception using errcode = 'ES092', message = 'club_camp_row_gone', detail = 'gone'; end if;
  select * into v_s from club_event_sessions where id = v_r.session_id;
  v_held := v_r.state in ('review', 'accepted', 'offered');

  if p_act = 'approve' then
    if v_r.state <> 'review' then raise exception using errcode = 'ES092', message = 'club_camp_wrong_state', detail = v_r.state; end if;
    update club_camp_child_sessions set state = 'accepted', decided_at = now(), decided_by = p_user, updated_at = now() where id = p_row;
    return jsonb_build_object('state', 'accepted', 'offered', '[]'::jsonb);
  end if;

  if p_act = 'decline' then
    if v_r.state not in ('review', 'accepted', 'waitlist', 'offered') then
      raise exception using errcode = 'ES092', message = 'club_camp_wrong_state', detail = v_r.state;
    end if;
    update club_camp_child_sessions
       set state = 'declined', waitlist_position = null, offer_until = null, decided_at = now(), decided_by = p_user,
           ended_at = now(), ended_by = 'club', updated_at = now()
     where id = p_row;
    if v_r.state = 'waitlist' then perform club_camp_waitlist_close_gap(v_r.session_id, v_r.waitlist_position); end if;
    if v_held then v_offered := club_camp_spot_freed(v_r.session_id, false); end if;
    perform club_camp_requests_settle(l.record_id, array[l.id], p_user, null) from club_camp_record_lines l where l.child_session_id = p_row; -- ▶ 683
    return jsonb_build_object('state', 'declined', 'offered', to_jsonb(v_offered));
  end if;

  -- ▶ 683: an accepted child in a session that has started, who still owes for it and paid nothing (the money guard refuses one who did,
  -- ES096). No spot is offered on: the session is under way.
  if p_act = 'take_off' then
    if v_r.state <> 'accepted' or v_s.cancelled_at is not null or v_e.cancelled_at is not null or now() < club_camp_session_starts_at(v_s)
       or coalesce(v_r.price_cents, 0) <= 0 then
      raise exception using errcode = 'ES092', message = 'club_camp_wrong_state', detail = v_r.state;
    end if;
    update club_camp_child_sessions
       set state = 'declined', taken_off = true, decided_at = now(), decided_by = p_user, ended_at = now(), ended_by = 'club', updated_at = now()
     where id = p_row;
    perform club_camp_requests_settle(l.record_id, array[l.id], p_user, null) from club_camp_record_lines l where l.child_session_id = p_row;
    return jsonb_build_object('state', 'declined', 'offered', '[]'::jsonb);
  end if;

  if p_act = 'waitlist' then
    -- With the switch on and nobody else waiting, the freed spot would be offered straight back to the same child.
    if v_r.state not in ('review', 'accepted')
       or (v_e.camp_auto_accept and not exists (select 1 from club_camp_child_sessions w
                                                 where w.session_id = v_r.session_id and w.state = 'waitlist')) then
      raise exception using errcode = 'ES092', message = 'club_camp_wrong_state', detail = v_r.state;
    end if;
    update club_camp_child_sessions
       set state = 'waitlist', waitlist_position = club_camp_waitlist_next(v_r.session_id), waitlist_since = now(),
           decided_at = now(), decided_by = p_user, updated_at = now()
     where id = p_row;
    v_offered := club_camp_spot_freed(v_r.session_id, false);
    return jsonb_build_object('state', 'waitlist', 'offered', to_jsonb(v_offered));
  end if;

  if p_act = 'offer' then
    if v_r.state <> 'waitlist' then raise exception using errcode = 'ES092', message = 'club_camp_wrong_state', detail = v_r.state; end if;
    if v_r.waitlist_position <> 1 then raise exception using errcode = 'ES094', message = 'club_camp_first_in_line'; end if;
    if v_s.cancelled_at is not null or now() >= club_camp_session_starts_at(v_s)
       or club_camp_session_held(v_s.id) >= v_s.spots then
      raise exception using errcode = 'ES093', message = 'club_camp_no_spot', detail = v_s.id::text;
    end if;
    v_offered := club_camp_offer_locked(v_s.id, true);
    return jsonb_build_object('state', 'offered', 'offered', to_jsonb(v_offered));
  end if;

  if p_act = 'more_time' then
    if v_r.state <> 'offered' then raise exception using errcode = 'ES092', message = 'club_camp_wrong_state', detail = v_r.state; end if;
    update club_camp_child_sessions
       set offer_until = greatest(offer_until, least(
             -- offer_until is the midnight AFTER its last day, so the last day is the day a second before it.
             ((((offer_until - interval '1 second') at time zone 'America/Toronto')::date + v_e.camp_offer_days + 1)::timestamp
               at time zone 'America/Toronto'),
             club_camp_session_starts_at(v_s))),
           updated_at = now()
     where id = p_row;
    return jsonb_build_object('state', 'offered', 'offered', '[]'::jsonb);
  end if;

  -- take_back: the offer ends by the club's hand and the next child is offered (the drawing's "it goes to the next child").
  if v_r.state <> 'offered' then raise exception using errcode = 'ES092', message = 'club_camp_wrong_state', detail = v_r.state; end if;
  update club_camp_child_sessions
     set state = 'lapsed', offer_until = null, decided_at = now(), decided_by = p_user, ended_at = now(), ended_by = 'club',
         updated_at = now()
   where id = p_row;
  v_offered := club_camp_spot_freed(v_r.session_id, true);
  return jsonb_build_object('state', 'lapsed', 'offered', to_jsonb(v_offered));
end $$;
revoke all on function public.club_camp_decide(uuid, uuid, text, uuid) from public, anon, authenticated;
grant execute on function public.club_camp_decide(uuid, uuid, text, uuid) to service_role;

-- ─── Move to another session ───
-- p_terms: what club_camp_signup_on_terms takes, for a sign-up with no money record yet. p_asked: the family asked for this move.
drop function if exists public.club_camp_move_child(uuid, uuid, uuid, uuid);
CREATE OR REPLACE FUNCTION public.club_camp_move_child(p_org uuid, p_row uuid, p_session uuid, p_user uuid,
  p_terms jsonb default null, p_asked boolean default false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_r public.club_camp_child_sessions%rowtype;
  v_s public.club_event_sessions%rowtype;
  v_e public.club_events%rowtype;
  v_state text; v_wpos int; v_early boolean; v_price int; v_offered uuid[] := '{}';
  v_line uuid; v_held int := 0; v_opening int := 0; v_new uuid; v_rec uuid; -- ▶ 668
  v_before int := 0; v_after int := 0; v_stands boolean := false; v_more boolean; v_full boolean := false; -- ▶ 683
begin
  select * into v_e from club_events e
   where e.id = (select event_id from club_camp_child_sessions where id = p_row and org_id = p_org) for update;
  select * into v_r from club_camp_child_sessions where id = p_row and org_id = p_org for update;
  if not found or v_r.state in ('declined', 'withdrawn', 'lapsed') then
    raise exception using errcode = 'ES092', message = 'club_camp_wrong_state', detail = coalesce(v_r.state, 'gone');
  end if;
  select * into v_s from club_event_sessions s where s.id = p_session and s.event_id = v_r.event_id;
  if not found or v_s.cancelled_at is not null then
    raise exception using errcode = 'ES091', message = 'club_camp_session_closed', detail = p_session::text;
  end if;
  -- ▶ 668: a child who has paid keeps their money with them, so they only move where there is a spot (never into a line), and
  -- never while a family is on the pay page.
  select m.line_id, m.held_cents, m.opening_cents, case when m.state = 'accepted' then m.owed_cents else 0 end into v_line, v_held, v_opening, v_before -- ▶ 683: v_before
    from club_camp_money(v_r.event_id, v_r.signup_id) m where m.row_id = p_row;
  v_stands := exists (select 1 from club_camp_records r cross join lateral club_camp_full_back_lines(r.id) x where r.signup_id = v_r.signup_id and x.row_id = p_row); -- ▶ 683
  if coalesce(v_opening, 0) > 0 or (coalesce(v_held, 0) > 0 and (club_camp_session_held(p_session) >= v_s.spots
       or exists (select 1 from club_camp_child_sessions w where w.session_id = p_session and w.state = 'waitlist'))) then
    raise exception using errcode = 'ES096', message = 'club_camp_child_has_paid', detail = case when coalesce(v_opening, 0) > 0 then 'open' else 'full' end;
  end if;
  -- An ended row there (declined, withdrawn, lapsed) is not "already in it": the move takes its place.
  delete from club_camp_child_sessions
   where child_id = v_r.child_id and session_id = p_session and state in ('declined', 'withdrawn', 'lapsed');
  if exists (select 1 from club_camp_child_sessions where child_id = v_r.child_id and session_id = p_session) then
    raise exception using errcode = 'ES095', message = 'club_camp_already_in_session', detail = p_session::text;
  end if;

  delete from club_camp_child_sessions where id = p_row;
  if v_r.state = 'waitlist' then perform club_camp_waitlist_close_gap(v_r.session_id, v_r.waitlist_position); end if;

  if exists (select 1 from club_camp_child_sessions w where w.session_id = p_session and w.state = 'waitlist')
     or club_camp_session_held(p_session) >= v_s.spots then
    v_state := 'waitlist'; v_wpos := club_camp_waitlist_next(p_session);
  else
    -- The club's own move: the child keeps an accepted state, or waits for review as before.
    v_state := case when v_r.state in ('accepted', 'offered') or v_e.camp_auto_accept then 'accepted' else 'review' end;
    v_wpos := null;
  end if;
  v_early := v_s.early_price_cents is not null and v_e.early_bird_until is not null and v_r.signed_up_on <= v_e.early_bird_until;
  v_price := case when v_early then v_s.early_price_cents else v_s.price_cents end;
  insert into club_camp_child_sessions (org_id, event_id, session_id, signup_id, child_id, state, waitlist_position,
                                        waitlist_since, price_cents, early_bird, signed_up_on, decided_at, decided_by)
  values (p_org, v_r.event_id, p_session, v_r.signup_id, v_r.child_id, v_state, v_wpos, case when v_wpos is not null then now() end,
          v_price, v_early, v_r.signed_up_on, now(), p_user)
  returning id into v_new;
  -- ▶ 683: the sign-up's first priced session: its money record, on today's terms (ES001 without them)
  if coalesce(v_price, 0) > 0 then perform club_camp_record_make(p_org, v_r.signup_id, p_terms); end if;
  if v_line is not null then -- ▶ 668: the money line follows the child, and their receipt names the new session
    update club_camp_record_lines set child_session_id = v_new where id = v_line returning record_id into v_rec;
    perform club_camp_lines_refresh(v_rec);
    perform club_camp_receipt_issue(v_rec, v_r.child_id);
  end if;
  -- ▶ 683: will they owe more than before, and are they promised everything back if they'd rather leave?
  select case when m.state = 'accepted' then m.owed_cents else 0 end into v_after from club_camp_money(v_r.event_id, v_r.signup_id) m where m.row_id = v_new;
  v_more := v_after > v_before;
  if v_line is not null then
    v_full := not p_asked and v_held > 0 and v_after > 0 and (v_more or v_stands);
    update club_camp_record_lines set full_back_at = case when not v_full then null when v_more then now() else full_back_at end where id = v_line;
  end if;
  if v_r.state in ('review', 'accepted', 'offered') then v_offered := club_camp_spot_freed(v_r.session_id, false); end if;
  return jsonb_build_object('state', v_state, 'position', v_wpos, 'offered', to_jsonb(v_offered), 'row', v_new, 'owesMore', v_more, 'fullBack', v_full,
    'promiseEnded', p_asked and v_stands); -- ▶ 683: the last four
end $function$;
revoke all on function public.club_camp_move_child(uuid, uuid, uuid, uuid, jsonb, boolean) from public, anon, authenticated;
grant execute on function public.club_camp_move_child(uuid, uuid, uuid, uuid, jsonb, boolean) to service_role;

commit;

notify pgrst, 'reload schema';
