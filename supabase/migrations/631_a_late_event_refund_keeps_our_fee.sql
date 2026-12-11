-- 631 · A late event payment's refund keeps our fee, and the club's cost line carries it
--
-- Online payments, one standard, Stage 0 (owner ruling S0-6, 2026-12-11; plan ONLINE_PAYMENTS_DEEP_DIVE_PLAN.md §1.0):
-- the club's balance carries all of a returned fee and FieldLogicHQ keeps its part on every path, the late event payment
-- included. Until now the late refund asked Stripe to return our application fee (ruling 13, mig 581), so the club's one
-- cost line was Stripe's fee alone. The server no longer asks for it back, so the club's balance carries the whole
-- processing fee: Stripe's part and ours. This makes the club's one line that whole fee, named like every other
-- processing line ("Payment processing ...").
--
--   club_event_late_refund_settle   RE-CREATED with a sixth argument, p_our_kept_cents (default 0): the part of our
--                                   application fee that did not come back. The cost line is p_stripe_kept_cents +
--                                   p_our_kept_cents. stripe_kept_cents keeps Stripe's part only (its meaning is unchanged).
--                                   The 5-argument form is DROPPED first, so a call by name resolves to one function.
--
-- A refund made before this change returned our fee; the server reads what Stripe returned and passes only what it kept,
-- so such a refund still books Stripe's part alone. Service role only, as before. No table change.

drop function if exists public.club_event_late_refund_settle(uuid, text, text, text, integer);

create or replace function public.club_event_late_refund_settle(
  p_refund uuid, p_stripe_refund text, p_status text, p_reason text, p_stripe_kept_cents integer, p_our_kept_cents integer default 0
) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare v_r public.club_event_refunds%rowtype; v_m public.club_event_payments%rowtype; v_cost uuid;
  v_today date := (now() at time zone 'America/Toronto')::date;
  v_line integer := coalesce(p_stripe_kept_cents, 0) + greatest(coalesce(p_our_kept_cents, 0), 0); -- ▶ 631
begin
  if p_status not in ('pending', 'succeeded', 'failed') then raise exception 'Unknown refund status'; end if;
  select * into v_r from club_event_refunds where id = p_refund;
  if not found then raise exception 'Refund not found'; end if;
  perform 1 from club_event_payments m where m.id = v_r.payment_id for update;
  perform 1 from online_payments o where o.id = v_r.online_payment_id for update;
  select * into v_r from club_event_refunds where id = p_refund for update;
  if v_r.status = 'succeeded' then return jsonb_build_object('already', true, 'status', 'succeeded'); end if;
  select * into v_m from club_event_payments m where m.id = v_r.payment_id;
  if p_status = 'succeeded' then
    if v_line > 0 then -- ▶ 631: the whole fee the club's balance carries, Stripe's part and ours
      v_cost := online_payment_cost_out(v_r.online_payment_id, v_today, 'Payment processing on a payment that arrived late · ' || club_event_line_name(v_m),
        v_line / 100.0);
    end if;
    update club_event_refunds set status = 'succeeded', stripe_refund_id = coalesce(p_stripe_refund, stripe_refund_id),
      stripe_kept_cents = p_stripe_kept_cents, cost_entry_id = v_cost, refunded_on = v_today, succeeded_at = now(),
      failure_reason = null where id = p_refund;
    perform set_config('flhq.online_payment_write', 'on', true);
    update online_payments set status = 'refunded', updated_at = now() where id = v_r.online_payment_id;
    perform set_config('flhq.online_payment_write', 'off', true);
  elsif p_status = 'pending' then
    update club_event_refunds set stripe_refund_id = coalesce(p_stripe_refund, stripe_refund_id), status = 'pending' where id = p_refund;
  else
    update club_event_refunds set status = 'failed', failed_at = now(), stripe_refund_id = coalesce(p_stripe_refund, stripe_refund_id),
      failure_reason = left(coalesce(p_reason, 'Stripe refused the refund'), 300) where id = p_refund;
  end if;
  return jsonb_build_object('already', false, 'status', p_status);
end $$;
revoke all on function public.club_event_late_refund_settle(uuid, text, text, text, integer, integer) from public, anon, authenticated;
grant execute on function public.club_event_late_refund_settle(uuid, text, text, text, integer, integer) to service_role;
