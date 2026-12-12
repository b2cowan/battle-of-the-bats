-- 635 · Online payments, one standard, Stage 1 Session B2 (owner rulings 2026-12-12, items 2 and 8; /accounting Session B SHOULD 1).
--
-- A dispute LOST, then the event cancelled, then the dispute WON. At the cancel the payment read taken back, so Cancel ended the
-- sign-up with nothing to refund (club_event_paid_cancel's "taken_back" kind). The win puts the money back in the club's books,
-- and nothing refunded the family: the club kept a family's money for a sign-up it ended. club_event_dispute_won (634's body) now
-- opens a cancel refund for it, as Cancel would have: everything left (club_event_refund_open), when nothing else is refunding it.
--
--   · Which sign-ups: state 'ended' with ended_at at or after the loss (reversed_at, read before the win clears it). After a loss a
--     paid sign-up ends only through Cancel's taken_back branch: the club's own take-off makes it 'taken_off' (club_event_signup_end),
--     and a family can't end a paid one. A sign-up the club TOOK OFF after the loss gets no refund here: the code tells the events
--     group instead (lib/online-payment-landing.ts afterEventDispute, owner ruling item 2). A sign-up that ended before the loss
--     (a withdrawal of everyone, say) is left alone.
--   · Item 8 (ruled 2026-12-12, "refund anyway"): neither this case nor 634's reopen of a refund the loss voided asks that the event
--     is still cancelled. Putting an event back restores only the sign-ups still coming (club_event_put_back), so this one stays off
--     the list, and the club still holds its money.
--   · Lock order (/accounting Session B SHOULD 3): the sign-up before the record, as Cancel takes them (event → sign-up → record).
--   · Never a second refund (/accounting B2 SHOULD 1): a void cancel or take-off that carries Stripe's id is one Stripe made in the
--     loss's moment (lib/club-event-refund-server.ts tellVoidRefundMade keeps the id). Neither reopen runs then; the code tells the
--     events group to book that refund.
--
-- Not changed: what the win's lines put back, and the boolean answer (afterEventDispute ignores it). The code asks Stripe at once
-- (sendWaitingRefunds); the daily sweep is the net.
--
-- Check: node scripts/db-query.mjs --dev -f scripts/online-payments-stage1-dispute-check.sql (ends ..._PASSED, rolled back).

CREATE OR REPLACE FUNCTION public.club_event_dispute_won(p_online_payment uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare v_op public.online_payments%rowtype; v_m public.club_event_payments%rowtype; v_e record;
  v_today date := (now() at time zone 'America/Toronto')::date;
  v_reason text; v_left record; -- ▶ 634
  v_s public.club_event_signups%rowtype; -- ▶ 635
begin
  select * into v_op from online_payments where id = p_online_payment;
  if not found or v_op.flow <> 'event' or v_op.status = 'reversed' then return false; end if;
  -- ▶ 635: the sign-up before its record (Cancel's order), since a win can now open a cancel refund for a sign-up Cancel ended.
  select * into v_s from club_event_signups s
   where s.id = (select m.signup_id from club_event_payments m where m.id = v_op.club_event_payment_id) for update;
  select * into v_m from club_event_payments m where m.id = v_op.club_event_payment_id for update;
  if not found or v_m.reversed_at is null then return false; end if;
  for v_e in select * from accounting_entries e where e.id = any (v_m.reversal_entry_ids) loop
    insert into accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category,
      source_module, source_entity_id, created_by, budget_category_id, budget_item_id, payment_method, notes)
    values (v_e.ledger_id, v_today, 'Dispute won · ' || club_event_line_name(v_m), v_e.amount, 'income', 'posted', v_e.category,
      'club_event', v_m.id, null, v_e.budget_category_id, v_e.budget_item_id, v_e.payment_method, v_e.notes);
  end loop;
  -- ▶ 634: the refund the loss voided (same transaction as the reversal, so voided_at = reversed_at), newest first.
  select r.reason into v_reason from club_event_refunds r
   where r.payment_id = v_m.id and r.reason in ('cancel', 'take_off') and r.status = 'void' and r.voided_at >= v_m.reversed_at
     -- ▶ 635 (/accounting B2 SHOULD 1): never one Stripe made in the loss's moment (its id kept on the void row): reopening it would
     -- refund the family a second time.
     and r.stripe_refund_id is null
   order by r.voided_at desc, r.created_at desc limit 1;
  -- ▶ 635: none voided, but Cancel ended the sign-up after the loss with nothing to refund: refund it as Cancel would have.
  if v_reason is null and v_s.id is not null and v_s.state = 'ended' and v_s.ended_at >= v_m.reversed_at
     and not exists (select 1 from club_event_refunds x where x.payment_id = v_m.id and x.status = 'void'
                      and x.reason in ('cancel', 'take_off') and x.stripe_refund_id is not null) then
    v_reason := 'cancel';
  end if;
  update club_event_payments set reversed_at = null, reversal_entry_ids = null, updated_at = now() where id = v_m.id
  returning * into v_m;
  if v_reason is not null and v_m.state = 'paid'
     and not exists (select 1 from club_event_refunds r where r.payment_id = v_m.id and r.reason in ('cancel', 'take_off') and r.status <> 'void') then
    select * into v_left from club_event_refund_left(v_m);
    if v_left.tickets + v_left.fee > 0 then
      perform club_event_refund_open(v_m, v_reason, null, null);
    end if;
  end if;
  return true;
end $function$;

REVOKE ALL ON FUNCTION public.club_event_dispute_won(uuid) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.club_event_dispute_won(uuid) TO service_role;
