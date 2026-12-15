-- 647 · A hand refund dated in a closed fiscal year keeps its day and books on today; tournaments get a hand refund
--
-- Online payments, one standard, Stage 4 Session C (C3 + C4; owner rulings Ask 4 A and Ask 5 A, 2026-12-14). /accounting
-- review: docs/agents/accounting/ONLINE_PAYMENTS_STAGE4_SESSION_C_REVIEW.md (2026-12-14; M1 and M2 applied here).
--
--   accounting_entries.sent_on            NEW. The day a hand refund was really sent, when that day fell in a closed fiscal
--                                         year and the line went in on the day it was written (today). NULL on every other
--                                         line. Moves no figure: every figure, the closing balance and the bank check read
--                                         entry_date. The Ledger prints it as "Sent {day}".
--   club_book_lines_sent_on               NEW. Stamps sent_on on the lines a refund wrote that went on a later day than it was
--                                         sent (only a closed year moves a refund line later: a future day is refused first).
--   club_league_money                     RE-CREATED from mig 387, same signature (▶ 647). A refund line (and a price
--                                         correction's refund line) dated in a closed year goes on today with sent_on; the
--                                         house league record IS its line, so the registration reads coalesce(sent_on,
--                                         entry_date). Money in and undo still refuse a closed day (the TS does, first).
--   club_event_refund_done                RE-CREATED from mig 597, same signature (▶ 647). The refund keeps the day it was
--                                         sent (refunded_on); before, it took the book's day, so a closed-year refund lost
--                                         its real day. The lines keep club_sponsor_book_day and carry sent_on when moved.
--   club_event_team_refund_marked         RE-CREATED from mig 638, same signature (▶ 647). The same, and the team's own line
--                                         (the team's book, never under the club's fiscal lock) keeps the real day.
--   tournament_team_payment_refunds       NEW. A hand refund of a hand-typed team payment: amount, sent on, how, its book
--                                         line. Removed with its payment (a payment typed in by mistake), never edited.
--   tournament_team_payments_online_guard RE-CREATED from mig 382 (▶ 647, M1). A hand row's refunded_amount moves only inside
--                                         the hand-refund function (its own flag); any other change that leaves it alone
--                                         passes (before, every update of a refunded hand row would have been refused).
--   tournament_team_payment_hand_refund   NEW. Raises the payment's refunded_amount (status stays 'posted'; the paid sum
--                                         already nets it), never lowers the entry (the team owes its fee less what it kept),
--                                         and when the payment's receipt line is in the book and posted, writes one "Refunds"
--                                         line (category tournament_refund, source tournament_hand_refund) — on today with
--                                         sent_on when the day sent is in a closed year.
--   tournament_team_payment_change        RE-CREATED from mig 345 (▶ 647, M2a). Refuses an amount below what was refunded and
--                                         a day received after the earliest refund was sent (on every row of a shared transfer).
--   tournament_team_payment_remove        RE-CREATED from mig 345 (▶ 647, M2b). Voids the payment's refund lines and marks its
--                                         refunds removed in the same transaction.
--
-- Production: after 646 (and so after 631, 632, 634, 635, 637, 640), before the code that reads sent_on. Service role only.

-- ── 1. The day a refund was sent ────────────────────────────────────────────────────────────────
ALTER TABLE public.accounting_entries ADD COLUMN IF NOT EXISTS sent_on date;
ALTER TABLE public.accounting_entries DROP CONSTRAINT IF EXISTS accounting_entries_sent_on_chk;
-- NOT VALID, then VALIDATE: the scan runs without holding the table against writes (/review 2026-12-14).
ALTER TABLE public.accounting_entries ADD CONSTRAINT accounting_entries_sent_on_chk CHECK (sent_on IS NULL OR sent_on < entry_date) NOT VALID;
ALTER TABLE public.accounting_entries VALIDATE CONSTRAINT accounting_entries_sent_on_chk;
COMMENT ON COLUMN public.accounting_entries.sent_on IS
  'The day a hand refund was really sent, when that day fell in the club''s CLOSED fiscal year and the line went in dated the day it was written (mig 647; Online payments Stage 4, C3, owner ruling Ask 4 A). The refund''s record keeps this day; the book keeps entry_date. NULL on every other line. No figure reads it (the Statement, Months, Budget vs. Actual, the closing balance and the bank check read entry_date). Always earlier than entry_date.';

CREATE OR REPLACE FUNCTION public.club_book_lines_sent_on(p_entries uuid[], p_day date)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF p_day IS NULL OR p_entries IS NULL THEN RETURN; END IF;
  UPDATE accounting_entries SET sent_on = p_day
   WHERE id = ANY(p_entries) AND entry_date > p_day AND sent_on IS NULL;
END $$;
REVOKE ALL ON FUNCTION public.club_book_lines_sent_on(uuid[], date) FROM PUBLIC, anon, authenticated;

-- ── 2. House league: a refund in a closed year goes on today ───────────────────────────────────
CREATE OR REPLACE FUNCTION public.club_league_money(
  p_org uuid, p_season uuid, p_registration uuid, p_action text,
  p_amount numeric, p_day date, p_method text, p_reason text, p_actor uuid, p_entry uuid DEFAULT NULL
) RETURNS TABLE (entry uuid, refusal text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_reg league_registrations%ROWTYPE; v_season league_seasons%ROWTYPE;
  v_fee numeric; v_got numeric; v_amt numeric; v_book uuid; v_id uuid; v_line accounting_entries%ROWTYPE;
  v_who text; v_reason text := nullif(btrim(coalesce(p_reason,'')), '');
  v_method text := nullif(btrim(coalesce(p_method,'')), '');
  v_price numeric := round(p_amount, 2);
  v_online boolean := coalesce(current_setting('flhq.online_payment_write', true), 'off') = 'on';
  -- ▶ 647: a refund dated in a closed fiscal year goes in the book on today and keeps the day it was sent (sent_on).
  v_closed date := club_books_closed_through(p_org);
  v_today date := (now() AT TIME ZONE 'America/Toronto')::date;
  v_line_day date; v_sent date;
BEGIN
  IF p_action NOT IN ('receive','refund','undo','price','receive_decided','reverse') THEN RAISE EXCEPTION 'Invalid money action'; END IF; -- ▶ 387
  SELECT * INTO v_reg FROM league_registrations r
   WHERE r.id = p_registration AND r.org_id = p_org AND r.season_id = p_season FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Registration not found'; END IF;
  SELECT * INTO v_season FROM league_seasons s WHERE s.id = p_season AND s.org_id = p_org;
  IF NOT FOUND THEN RAISE EXCEPTION 'Season not found'; END IF;
  v_fee := coalesce(v_reg.fee_amount, v_season.registration_fee, 0);
  v_got := league_reg_received(p_registration);
  v_who := v_reg.player_first_name || ' ' || v_reg.player_last_name;
  IF v_method IS NOT NULL AND char_length(v_method) > 100 THEN RAISE EXCEPTION 'A method is at most 100 characters'; END IF;
  IF v_reason IS NOT NULL AND char_length(v_reason) > 500 THEN RAISE EXCEPTION 'A reason is at most 500 characters'; END IF;
  -- A card or bank-debit payment or refund is Stripe's answer, written only by the online-payment functions (under their
  -- write flag). A person never types "Online, card" or "Online, bank debit" (the hand pickers don't offer them).
  IF v_method IN ('online_card', 'online_bank') AND NOT v_online THEN
    RETURN QUERY SELECT NULL::uuid, 'method'::text; RETURN;
  END IF;
  -- ▶ 387: the two Stripe-only actions are never a person's.
  IF p_action IN ('receive_decided', 'reverse') AND NOT v_online THEN RAISE EXCEPTION 'Only the online-payment functions record this.'; END IF;

  IF p_action IN ('receive', 'receive_decided') THEN
    -- 'receive_decided' (▶ 387): the registration ended while a bank debit for it cleared, and the desk answered then what
    -- happens to the money when it clears; it lands into the book so that answer can be carried out (sent back or kept).
    IF p_action = 'receive' AND v_reg.status IN ('declined','withdrawn') THEN RETURN QUERY SELECT NULL::uuid, 'ended'::text; RETURN; END IF;
    IF p_action = 'receive' AND v_reg.status <> 'active' THEN RETURN QUERY SELECT NULL::uuid, 'not_accepted'::text; RETURN; END IF;
    IF v_fee - v_got <= 0 THEN RETURN QUERY SELECT NULL::uuid, 'already_received'::text; RETURN; END IF;
    v_amt := coalesce(v_price, v_fee - v_got);
    IF v_amt <= 0 THEN RETURN QUERY SELECT NULL::uuid, 'amount'::text; RETURN; END IF;
    IF v_amt > v_fee - v_got THEN RETURN QUERY SELECT NULL::uuid, 'over'::text; RETURN; END IF;
    IF p_day IS NULL THEN RETURN QUERY SELECT NULL::uuid, 'date'::text; RETURN; END IF;
    v_book := club_league_season_ledger(p_org, p_season);
    INSERT INTO accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category,
      source_module, source_entity_id, created_by, payment_method, notes, created_at)
    VALUES (v_book, p_day, v_who || ' — registration fee', v_amt, 'income', 'posted', 'registration_fee',
      'league_registration', p_registration, p_actor, v_method, v_reason, clock_timestamp())
    RETURNING id INTO v_id;

  ELSIF p_action = 'reverse' THEN
    -- ▶ 387: the bank reversed a debit that had cleared. A returned line, out of the book beside the receipt (never by
    -- deleting it), in its own category so the Money page's Refunds (the club's own act) never shows it. Any status: an
    -- ended child's kept fee can be reversed too. The amount is what the bank took back, even past what is still received.
    v_amt := v_price;
    IF v_amt IS NULL OR v_amt <= 0 THEN RETURN QUERY SELECT NULL::uuid, 'amount'::text; RETURN; END IF;
    IF p_day IS NULL THEN RETURN QUERY SELECT NULL::uuid, 'date'::text; RETURN; END IF;
    v_book := club_league_season_ledger(p_org, p_season);
    INSERT INTO accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category,
      source_module, source_entity_id, created_by, payment_method, notes, created_at)
    VALUES (v_book, p_day, v_who || ' — returned by the bank', v_amt, 'expense', 'posted', 'registration_returned',
      'league_registration', p_registration, p_actor, v_method, v_reason, clock_timestamp())
    RETURNING id INTO v_id;

  ELSIF p_action = 'refund' THEN
    IF v_got <= 0 THEN RETURN QUERY SELECT NULL::uuid, 'nothing_received'::text; RETURN; END IF;
    v_amt := coalesce(v_price, v_got);
    IF v_amt <= 0 OR v_amt > v_got THEN RETURN QUERY SELECT NULL::uuid, 'amount'::text; RETURN; END IF;
    IF p_day IS NULL THEN RETURN QUERY SELECT NULL::uuid, 'date'::text; RETURN; END IF;
    v_book := club_league_season_ledger(p_org, p_season);
    -- ▶ 647
    IF v_closed IS NOT NULL AND p_day <= v_closed THEN v_line_day := v_today; v_sent := p_day; ELSE v_line_day := p_day; v_sent := NULL; END IF;
    INSERT INTO accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category,
      source_module, source_entity_id, created_by, payment_method, notes, created_at, sent_on)
    VALUES (v_book, v_line_day, v_who || ' — refund', v_amt, 'expense', 'posted', 'registration_refund',
      'league_registration', p_registration, p_actor, v_method, v_reason, clock_timestamp(), v_sent)
    RETURNING id INTO v_id;

  ELSIF p_action = 'undo' THEN
    -- A mistake fix on a live registration only: an ended one's money was answered (refunded or kept) when it ended.
    IF v_reg.status IN ('declined','withdrawn') THEN RETURN QUERY SELECT NULL::uuid, 'ended'::text; RETURN; END IF;
    SELECT * INTO v_line FROM accounting_entries e
     WHERE e.source_module = 'league_registration' AND e.source_entity_id = p_registration
       AND e.status = 'posted' AND e.entry_type = 'income'
     ORDER BY e.created_at DESC LIMIT 1 FOR UPDATE;
    IF NOT FOUND THEN RETURN QUERY SELECT NULL::uuid, 'nothing_received'::text; RETURN; END IF;
    -- The window named the payment it shows; a different latest one means a second press or a stale window.
    IF p_entry IS NOT NULL AND p_entry IS DISTINCT FROM v_line.id THEN RETURN QUERY SELECT NULL::uuid, 'changed'::text; RETURN; END IF;
    -- An online payment really arrived; it comes off only by a refund (drawings m4).
    IF EXISTS (SELECT 1 FROM online_payment_items i WHERE i.entry_id = v_line.id) THEN
      RETURN QUERY SELECT NULL::uuid, 'card'::text; RETURN;
    END IF;
    IF v_got - v_line.amount < 0 THEN RETURN QUERY SELECT NULL::uuid, 'refunded'::text; RETURN; END IF;
    PERFORM club_fee_void(v_line.id, p_actor, coalesce(v_reason, 'Marked received by mistake'));
    v_id := v_line.id;

  ELSE -- price
    IF v_reg.status IN ('declined','withdrawn') THEN RETURN QUERY SELECT NULL::uuid, 'ended'::text; RETURN; END IF;
    IF v_price IS NULL OR v_price < 0 THEN RETURN QUERY SELECT NULL::uuid, 'amount'::text; RETURN; END IF;
    IF v_price = v_fee THEN RETURN QUERY SELECT NULL::uuid, 'same'::text; RETURN; END IF;
    IF v_reason IS NULL THEN RETURN QUERY SELECT NULL::uuid, 'reason'::text; RETURN; END IF;
    IF v_got > v_price THEN
      -- Paid more than the new price: the difference goes back to the family, its own line out.
      IF p_day IS NULL THEN RETURN QUERY SELECT NULL::uuid, 'date'::text; RETURN; END IF;
      v_book := club_league_season_ledger(p_org, p_season);
      -- ▶ 647
      IF v_closed IS NOT NULL AND p_day <= v_closed THEN v_line_day := v_today; v_sent := p_day; ELSE v_line_day := p_day; v_sent := NULL; END IF;
      INSERT INTO accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category,
        source_module, source_entity_id, created_by, payment_method, notes, created_at, sent_on)
      VALUES (v_book, v_line_day, v_who || ' — refund', v_got - v_price, 'expense', 'posted', 'registration_refund',
        'league_registration', p_registration, p_actor, v_method, v_reason, clock_timestamp(), v_sent)
      RETURNING id INTO v_id;
    END IF;
    INSERT INTO league_registration_price_changes(org_id, season_id, registration_id, kind, old_amount, new_amount,
      reason, refund_entry_id, changed_by)
    VALUES (p_org, p_season, p_registration, 'corrected', v_fee, v_price, v_reason, v_id, p_actor);
    UPDATE league_registrations r SET fee_amount = v_price, updated_at = now() WHERE r.id = p_registration;
  END IF;

  PERFORM league_reg_money_sync(p_registration);
  RETURN QUERY SELECT v_id, NULL::text;
END $$;
REVOKE ALL ON FUNCTION public.club_league_money(uuid,uuid,uuid,text,numeric,date,text,text,uuid,uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.club_league_money(uuid,uuid,uuid,text,numeric,date,text,text,uuid,uuid) TO service_role;

-- ── 3. Events: the refund keeps its day ─────────────────────────────────────────────────────────
create or replace function public.club_event_refund_done(p_refund uuid, p_day date, p_method text)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_r public.club_event_refunds%rowtype; v_m public.club_event_payments%rowtype; v_l record;
  v_seq int; v_number text; v_note uuid; v_today date := (now() at time zone 'America/Toronto')::date;
  v_charge int; v_before int;
  v_event_day date; v_moved_from date;                                                                     -- ▶ 592
begin
  select * into v_r from club_event_refunds where id = p_refund;
  select * into v_m from club_event_payments where id = v_r.payment_id;
  v_charge := v_m.total_cents + case when v_m.fee_payer = 'family' and v_m.rail is not null and v_m.received_again_at is null then v_m.fee_cents else 0 end;
  -- ▶ 589: every refund of a Taxable sign-up gets its note — part, fee-only and $0.00-tax included (/accounting 4B MUST 4).
  if v_m.tax_class = 'taxable' then
    select coalesce(max(n.seq), 0) + 1 into v_seq from club_event_credit_notes n where n.payment_id = v_m.id;
    v_number := v_m.ref || '-C' || v_seq;
  end if;
  -- ▶ 597 (review 2026-12-05): a refund that lands after the payment was taken back (a lost dispute, a returned debit) books no lines; the
  -- loss already took the whole amount out of the books, so its lines would take this share out a second time.
  if v_m.reversed_at is not null and v_m.received_again_at is null then
    select null::uuid as tickets_entry, null::uuid as fee_entry, null::uuid as tax_entry, null::uuid as cost_entry into v_l;
  else
    select * into v_l from club_event_refund_lines(v_m, v_r, p_day, p_method,
      case when v_number is not null then 'credit note ' || v_number end);
  end if;
  -- ▶ 647: the refund keeps the day it was sent (never after today); its lines went on the book's day, and those moved out of a
  -- closed fiscal year carry the sent day.
  -- A cost line an earlier attempt already wrote (refund_lines returns it again) keeps its own day (/accounting S-C1).
  perform club_book_lines_sent_on(array[v_l.tickets_entry, v_l.fee_entry, v_l.tax_entry,
    case when v_l.cost_entry is distinct from v_r.cost_entry_id then v_l.cost_entry end], p_day);
  update club_event_refunds set status = 'succeeded', succeeded_at = now(), refunded_on = least(coalesce(p_day, v_today), v_today),
         tickets_entry_id = v_l.tickets_entry, fee_entry_id = v_l.fee_entry, tax_entry_id = v_l.tax_entry,
         cost_entry_id = coalesce(v_l.cost_entry, cost_entry_id), failure_reason = null
   where id = v_r.id;
  select coalesce(sum(r.amount_cents), 0) into v_before from club_event_refunds r
   where r.payment_id = v_m.id and r.status = 'succeeded' and r.reason <> 'late_payment' and r.id <> v_r.id;
  if v_number is not null then
    -- ▶ 592 (/accounting 4B SHOULD 3): after a move that changed the day, the note names the day the event is now held.
    v_event_day := v_m.event_starts_on;
    if v_m.moved_at is not null then
      select e.starts_on into v_event_day from club_events e where e.id = v_m.event_id;
      v_event_day := coalesce(v_event_day, v_m.event_starts_on);
      if v_event_day <> v_m.event_starts_on then v_moved_from := v_m.event_starts_on; end if;
    end if;
    insert into club_event_credit_notes(org_id, payment_id, refund_id, seq, number, issued_on, seller_name, tax_number, payer_name,
      ref, event_name, event_starts_on, event_moved_from, paid_on, amount_cents, tax_cents, fee_cents, fee_tax_cents, tax_name,
      tax_rate_bp, stands_paid_cents)
    values (v_m.org_id, v_m.id, v_r.id, v_seq, v_number, v_today, v_m.seller_name, v_m.tax_number, v_m.contact_name,
      v_m.ref, v_m.event_name, v_event_day, v_moved_from, v_m.paid_on, v_r.amount_cents, v_r.tax_back_cents, v_r.fee_back_cents,
      v_r.fee_tax_cents, v_m.tax_name, v_m.tax_rate_bp, greatest(v_charge - v_before - v_r.amount_cents, 0))
    returning id into v_note;
  end if;
  if v_r.online_payment_id is not null then
    perform set_config('flhq.online_payment_write', 'on', true);
    update online_payments set status = case when v_before + v_r.amount_cents >= v_charge then 'refunded' else 'partly_refunded' end,
           updated_at = now()
     where id = v_r.online_payment_id and status in ('paid', 'partly_refunded');
    perform set_config('flhq.online_payment_write', 'off', true);
  end if;
  perform club_event_receipt_reissue(v_m.id, v_r.id);                                                -- ▶ 589
  return v_note;
end $$;
revoke all on function public.club_event_refund_done(uuid, date, text) from public, anon, authenticated;

create or replace function public.club_event_team_refund_marked(p_org uuid, p_refund uuid, p_on date, p_method text, p_actor uuid, p_actor_name text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_r public.club_event_refunds%rowtype; v_m public.club_event_payments%rowtype; v_day date; v_how text; v_ledger uuid; v_cat uuid; v_item uuid;
  v_line text; v_tickets uuid; v_tax uuid; v_team uuid; v_left int; v_pay record; v_take int;
begin
  if p_actor_name is null or char_length(btrim(p_actor_name)) = 0 then raise exception 'club_event_team_refund_marked: who'; end if;
  select * into v_r from club_event_refunds where id = p_refund and org_id = p_org and reason = 'team_take_off';
  if not found then raise exception using errcode = 'ES041', message = 'club_event_refund_not_by_hand'; end if;
  select * into v_m from club_event_payments m where m.id = v_r.payment_id;
  if v_m.event_id is not null then perform 1 from club_events e where e.id = v_m.event_id for update; end if;
  if v_m.signup_id is not null then perform 1 from club_event_signups s where s.id = v_m.signup_id for update; end if;
  select * into v_m from club_event_payments m where m.id = v_r.payment_id for update;
  select * into v_r from club_event_refunds where id = p_refund for update;
  if v_r.status <> 'by_hand' then raise exception using errcode = 'ES041', message = 'club_event_refund_not_by_hand'; end if;
  if p_on is null or p_on > (now() at time zone 'America/Toronto')::date or p_method not in ('etransfer', 'cash', 'cheque', 'other') then
    raise exception using errcode = 'ES037', message = 'club_event_payment_refused';
  end if;
  v_day := club_sponsor_book_day(p_org, p_on);
  v_how := case p_method when 'etransfer' then 'E-transfer' when 'cash' then 'Cash' when 'cheque' then 'Cheque' else 'Other' end;
  v_ledger := club_general_ledger(p_org);
  select w.category_id, w.tickets_item_id into v_cat, v_item from club_event_money_word(p_org) w;
  v_line := club_event_line_name(v_m) || ', ' || left(v_m.team_name, 120);
  if v_r.tickets_cents - v_r.tickets_tax_cents > 0 then
    insert into accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category,
      source_module, source_entity_id, created_by, budget_category_id, budget_item_id, payment_method, notes)
    values (v_ledger, v_day, 'Refunded · ' || v_line, (v_r.tickets_cents - v_r.tickets_tax_cents) / 100.0, 'expense', 'posted',
      'event_tickets', 'club_event', v_m.id, p_actor, v_cat, v_item, v_how, 'Reference ' || v_m.ref)
    returning id into v_tickets;
  end if;
  if v_r.tickets_tax_cents > 0 then
    insert into accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category,
      source_module, source_entity_id, created_by, payment_method, notes)
    values (v_ledger, v_day, coalesce(v_m.tax_name, 'GST/HST') || ' back · ' || v_line, v_r.tickets_tax_cents / 100.0, 'expense',
      'posted', 'gst_hst_collected', 'club_event', v_m.id, p_actor, v_how, 'Reference ' || v_m.ref)
    returning id into v_tax;
  end if;
  if v_m.rep_team_id is not null then
    insert into accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category,
      source_module, source_entity_id, created_by, budget_category_id, budget_item_id, payment_method, notes)
    -- ▶ 647: the team's own book is the coaches', never under the club's fiscal lock: its line keeps the real day (/accounting S-C2).
    values (club_team_ledger(p_org, v_m.rep_team_id), p_on, 'Refunded · ' || club_event_line_name(v_m), v_r.amount_cents / 100.0,
      'income', 'posted', 'event_tickets', 'club_event_team_bill', v_m.id, p_actor, v_m.team_budget_category_id, v_m.team_budget_item_id,
      v_how, 'Reference ' || v_m.ref)
    returning id into v_team;
  end if;
  v_left := v_r.amount_cents;
  for v_pay in select p.id, p.amount_cents - p.back_cents as room from club_event_team_bill_pays p
                where p.payment_id = v_m.id and p.received_on is not null and p.amount_cents > p.back_cents
                order by p.received_on desc, p.created_at desc loop
    exit when v_left <= 0;
    v_take := least(v_left, v_pay.room);
    update club_event_team_bill_pays set back_cents = back_cents + v_take where id = v_pay.id;
    v_left := v_left - v_take;
  end loop;
  -- ▶ 647: the refund keeps the day it was sent; the club's lines moved out of a closed fiscal year carry it.
  perform club_book_lines_sent_on(array[v_tickets, v_tax], p_on);
  update club_event_refunds set status = 'succeeded', succeeded_at = now(), refunded_on = p_on, by_hand_method = p_method,
         marked_by = p_actor, marked_by_name = left(btrim(p_actor_name), 120), marked_at = now(),
         tickets_entry_id = v_tickets, tax_entry_id = v_tax, team_entry_id = v_team
   where id = v_r.id;
  perform club_event_team_bill_settle(v_m.id);
  return jsonb_build_object('refundId', v_r.id, 'creditNoteId', null);
end $$;
revoke all on function public.club_event_team_refund_marked(uuid, uuid, date, text, uuid, text) from public, anon, authenticated;
grant execute on function public.club_event_team_refund_marked(uuid, uuid, date, text, uuid, text) to service_role;


-- ── 4. A tournament team's hand refund ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.tournament_team_payment_refunds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  tournament_id uuid NOT NULL REFERENCES public.tournaments(id) ON DELETE CASCADE,
  team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  payment_id uuid NOT NULL REFERENCES public.tournament_team_payments(id) ON DELETE CASCADE,
  amount numeric(12,2) NOT NULL CHECK (amount > 0 AND amount <= 1000000),
  sent_on date NOT NULL,
  method text NOT NULL CHECK (method IN ('etransfer', 'cash', 'cheque', 'card', 'other')),
  entry_id uuid REFERENCES public.accounting_entries(id),
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  removed_at timestamptz,
  removed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS tournament_team_payment_refunds_payment_idx ON public.tournament_team_payment_refunds(payment_id);
CREATE INDEX IF NOT EXISTS tournament_team_payment_refunds_team_idx ON public.tournament_team_payment_refunds(team_id);
CREATE INDEX IF NOT EXISTS tournament_team_payment_refunds_org_idx ON public.tournament_team_payment_refunds(org_id);
CREATE INDEX IF NOT EXISTS tournament_team_payment_refunds_entry_idx ON public.tournament_team_payment_refunds(entry_id) WHERE entry_id IS NOT NULL;
ALTER TABLE public.tournament_team_payment_refunds ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.tournament_team_payment_refunds FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tournament_team_payment_refunds TO service_role;
COMMENT ON TABLE public.tournament_team_payment_refunds IS
  'A hand refund of a tournament team''s hand-typed payment (mig 647; Online payments Stage 4, C4, owner ruling Ask 5 A). Written only by tournament_team_payment_hand_refund; marked removed (never deleted, never edited) when its payment is removed. Its amount is in the payment''s refunded_amount while live. sent_on is the real day; the book line (entry_id, when the receipt is in the book) is dated today when that day is in a closed fiscal year.';

-- Mig 382's guard; a hand row's refunded_amount is the hand-refund function's alone (▶ 647, /accounting M1).
CREATE OR REPLACE FUNCTION public.tournament_team_payments_online_guard()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF coalesce(current_setting('flhq.online_payment_write', true), 'off') = 'on' THEN RETURN NEW; END IF;
  IF TG_OP = 'INSERT' THEN
    IF NEW.online_payment_id IS NOT NULL OR NEW.method IN ('online_card', 'online_bank') OR NEW.status = 'refunded'
       OR NEW.refunded_amount <> 0 THEN
      RAISE EXCEPTION 'An online payment is recorded by the payment itself.';
    END IF;
    RETURN NEW;
  END IF;
  IF OLD.online_payment_id IS NOT NULL THEN
    IF NEW.amount IS DISTINCT FROM OLD.amount OR NEW.paid_on IS DISTINCT FROM OLD.paid_on
       OR NEW.method IS DISTINCT FROM OLD.method OR NEW.team_id IS DISTINCT FROM OLD.team_id
       OR NEW.online_payment_id IS DISTINCT FROM OLD.online_payment_id OR NEW.entry_id IS DISTINCT FROM OLD.entry_id
       OR NEW.status IS DISTINCT FROM OLD.status
       OR NEW.refunded_amount IS DISTINCT FROM OLD.refunded_amount THEN
      RAISE EXCEPTION 'An online payment is changed by refunding it to the card.';
    END IF;
  ELSIF NEW.online_payment_id IS NOT NULL OR NEW.method IN ('online_card', 'online_bank') OR NEW.status = 'refunded' THEN
    RAISE EXCEPTION 'An online payment is recorded by the payment itself.';
  -- ▶ 647: a hand row's refunded total moves only by a hand refund.
  ELSIF NEW.refunded_amount IS DISTINCT FROM OLD.refunded_amount
        AND coalesce(current_setting('flhq.hand_refund_write', true), 'off') <> 'on' THEN
    RAISE EXCEPTION 'A hand payment is refunded with Refund….';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.tournament_team_payments_online_guard() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.tournament_team_payment_hand_refund(
  p_payment uuid, p_amount numeric, p_sent_on date, p_method text, p_actor uuid
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_pay public.tournament_team_payments%ROWTYPE; v_amt numeric(12,2) := round(p_amount, 2);
  v_today date := (now() AT TIME ZONE 'America/Toronto')::date; v_closed date; v_day date; v_sent date;
  v_receipt public.accounting_entries%ROWTYPE; v_cat uuid; v_item uuid; v_team text; v_refund uuid; v_entry uuid; v_refresh jsonb;
  v_teams uuid[]; v_cur public.tournament_team_payments%ROWTYPE;
BEGIN
  IF v_amt IS NULL OR v_amt <= 0 THEN RAISE EXCEPTION 'hand_refund_amount'; END IF;
  IF p_sent_on IS NULL THEN RAISE EXCEPTION 'hand_refund_date'; END IF;
  IF p_sent_on > v_today THEN RAISE EXCEPTION 'hand_refund_future'; END IF;
  IF p_method IS NULL OR p_method NOT IN ('etransfer', 'cash', 'cheque', 'card', 'other') THEN RAISE EXCEPTION 'Invalid payment method'; END IF;
  -- Lock order as the change function (/review 2026-12-14: a refund holding its payment row while it waited for the receipt
  -- line could deadlock a remove on another team sharing the transfer): every team on the transfer in id order, then the
  -- receipt line, then the payment row; the read repeats while another write moved the payment to a new line.
  LOOP
    SELECT * INTO v_pay FROM tournament_team_payments WHERE id = p_payment;
    IF NOT FOUND OR v_pay.status <> 'posted' THEN RAISE EXCEPTION 'That payment is no longer recorded.'; END IF;
    SELECT coalesce(array_agg(DISTINCT team_id), ARRAY[]::uuid[]) INTO v_teams
      FROM tournament_team_payments WHERE v_pay.entry_id IS NOT NULL AND entry_id = v_pay.entry_id AND status = 'posted';
    IF NOT (v_pay.team_id = ANY(v_teams)) THEN v_teams := v_teams || v_pay.team_id; END IF;
    PERFORM 1 FROM teams WHERE id = ANY(v_teams) ORDER BY id FOR UPDATE;
    IF v_pay.entry_id IS NOT NULL THEN PERFORM 1 FROM accounting_entries WHERE id = v_pay.entry_id FOR UPDATE; END IF;
    SELECT * INTO v_cur FROM tournament_team_payments WHERE id = p_payment FOR UPDATE;
    EXIT WHEN FOUND AND v_cur.status = 'posted' AND v_cur.entry_id IS NOT DISTINCT FROM v_pay.entry_id;
  END LOOP;
  v_pay := v_cur;
  -- A card or bank payment is refunded to the card or bank account, by Stripe (its own door).
  IF v_pay.online_payment_id IS NOT NULL THEN RAISE EXCEPTION 'An online payment is changed by refunding it to the card.'; END IF;
  IF v_pay.paid_on IS NOT NULL AND p_sent_on < v_pay.paid_on THEN RAISE EXCEPTION 'hand_refund_before: %', v_pay.paid_on; END IF;
  IF v_amt > v_pay.amount - v_pay.refunded_amount THEN RAISE EXCEPTION 'hand_refund_over: %', v_pay.amount - v_pay.refunded_amount; END IF;

  INSERT INTO tournament_team_payment_refunds(org_id, tournament_id, team_id, payment_id, amount, sent_on, method, created_by)
  VALUES (v_pay.org_id, v_pay.tournament_id, v_pay.team_id, v_pay.id, v_amt, p_sent_on, p_method, p_actor)
  RETURNING id INTO v_refund;

  -- The refund nets only income that was booked (/accounting): a line only when the receipt line is in the book AND posted.
  IF v_pay.entry_id IS NOT NULL THEN
    SELECT * INTO v_receipt FROM accounting_entries WHERE id = v_pay.entry_id FOR UPDATE;
    IF FOUND AND v_receipt.status = 'posted' THEN
      v_closed := club_books_closed_through(v_pay.org_id);
      IF v_closed IS NOT NULL AND p_sent_on <= v_closed THEN v_day := v_today; v_sent := p_sent_on; ELSE v_day := p_sent_on; END IF;
      SELECT w.category_id, w.item_id INTO v_cat, v_item FROM club_tournament_out_word(v_pay.tournament_id, 'Refunds') w;
      SELECT t.name INTO v_team FROM teams t WHERE t.id = v_pay.team_id;
      INSERT INTO accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category, source_module,
        source_entity_id, created_by, budget_category_id, budget_item_id, payment_method, sent_on)
      VALUES (v_receipt.ledger_id, v_day, left('Refunded · ' || coalesce(v_team, 'a team'), 500), v_amt, 'expense', 'posted',
        'tournament_refund', 'tournament_hand_refund', v_refund, p_actor, v_cat, v_item, p_method, v_sent)
      RETURNING id INTO v_entry;
      UPDATE tournament_team_payment_refunds SET entry_id = v_entry WHERE id = v_refund;
    END IF;
  END IF;

  PERFORM set_config('flhq.hand_refund_write', 'on', true);
  UPDATE tournament_team_payments SET refunded_amount = refunded_amount + v_amt, updated_at = now() WHERE id = v_pay.id;
  PERFORM set_config('flhq.hand_refund_write', 'off', true);
  v_refresh := team_payments_refresh(v_pay.team_id, p_actor, 'live', NULL);
  RETURN v_refresh || jsonb_build_object('refundId', v_refund, 'entryId', v_entry, 'bookedOn', v_day);
END $$;
REVOKE ALL ON FUNCTION public.tournament_team_payment_hand_refund(uuid, numeric, date, text, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.tournament_team_payment_hand_refund(uuid, numeric, date, text, uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.tournament_team_payment_change(
  p_payment uuid, p_amount numeric, p_paid_on date, p_method text, p_actor uuid
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_pay public.tournament_team_payments%ROWTYPE; v_old public.accounting_entries%ROWTYPE; v_new uuid; v_ids uuid[]; v_sum numeric;
  v_teams uuid[]; v_refresh jsonb; v_amt numeric(12,2) := round(p_amount, 2); r record;
  v_today date := (now() AT TIME ZONE 'America/Toronto')::date;
  v_first_refund date; -- ▶ 647
BEGIN
  IF v_amt IS NULL OR v_amt <= 0 OR v_amt > 1000000 THEN RAISE EXCEPTION 'Enter an amount above $0.'; END IF;
  IF p_paid_on IS NULL THEN RAISE EXCEPTION 'Choose the date the payment arrived.'; END IF;
  IF p_paid_on > v_today THEN RAISE EXCEPTION 'A payment can’t be dated in the future.'; END IF;
  IF p_method IS NOT NULL AND p_method NOT IN ('etransfer', 'cash', 'cheque', 'card', 'other') THEN RAISE EXCEPTION 'Invalid payment method'; END IF;
  -- Hold everything the change touches, then check it is still the same line: every team on the transfer (id order), then the
  -- ledger line. Another change may have replaced the line while this one waited, so the read repeats until it is stable.
  LOOP
    SELECT * INTO v_pay FROM tournament_team_payments WHERE id = p_payment;
    IF NOT FOUND OR v_pay.status <> 'posted' THEN RAISE EXCEPTION 'That payment is no longer recorded.'; END IF;
    SELECT coalesce(array_agg(DISTINCT team_id), ARRAY[]::uuid[]) INTO v_teams
      FROM tournament_team_payments WHERE v_pay.entry_id IS NOT NULL AND entry_id = v_pay.entry_id AND status = 'posted';
    IF NOT (v_pay.team_id = ANY(v_teams)) THEN v_teams := v_teams || v_pay.team_id; END IF;
    PERFORM 1 FROM teams WHERE id = ANY(v_teams) ORDER BY id FOR UPDATE;
    IF v_pay.entry_id IS NOT NULL THEN SELECT * INTO v_old FROM accounting_entries WHERE id = v_pay.entry_id FOR UPDATE; END IF;
    PERFORM 1 FROM tournament_team_payments WHERE id = p_payment AND status = 'posted' AND entry_id IS NOT DISTINCT FROM v_pay.entry_id;
    EXIT WHEN FOUND;
  END LOOP;
  -- ▶ 647: a payment refunded by hand never goes below what went back (the screen says it in words first). Read after the
  -- team locks, which a hand refund also takes, so a refund that landed while this change waited is counted (/review).
  IF v_amt < (SELECT refunded_amount FROM tournament_team_payments WHERE id = p_payment) THEN
    RAISE EXCEPTION 'hand_refund_below: %', (SELECT refunded_amount FROM tournament_team_payments WHERE id = p_payment);
  END IF;
  -- ▶ 647 (/accounting M2a): never received after a refund of it (or of a row sharing its transfer, which moves with it) was sent.
  SELECT min(rf.sent_on) INTO v_first_refund FROM tournament_team_payment_refunds rf JOIN tournament_team_payments tp ON tp.id = rf.payment_id
   WHERE rf.removed_at IS NULL AND (tp.id = p_payment OR (v_pay.entry_id IS NOT NULL AND tp.entry_id = v_pay.entry_id AND tp.status = 'posted'));
  IF v_first_refund IS NOT NULL AND p_paid_on > v_first_refund THEN RAISE EXCEPTION 'hand_refund_after: %', v_first_refund; END IF;
  UPDATE tournament_team_payments SET amount = v_amt, paid_on = p_paid_on, method = p_method, updated_at = now() WHERE id = p_payment;
  IF v_pay.entry_id IS NOT NULL AND v_old.status = 'posted' THEN
    -- A line is never edited in place: it is voided and a corrected one posted, so the book keeps both. One transfer has one
    -- date and one way it arrived, so the other teams' rows on it move with it.
    UPDATE tournament_team_payments SET paid_on = p_paid_on, method = p_method, updated_at = now()
    WHERE entry_id = v_pay.entry_id AND status = 'posted' AND id <> p_payment;
    SELECT array_agg(id ORDER BY ordinal), coalesce(sum(amount), 0) INTO v_ids, v_sum
      FROM tournament_team_payments WHERE entry_id = v_pay.entry_id AND status = 'posted';
    PERFORM club_fee_void(v_old.id, p_actor, 'Payment corrected');
    v_new := club_fee_post(v_old.ledger_id, 'tournament_fee_receipt', v_ids[1], p_paid_on, tournament_payment_words(v_ids), v_sum,
      p_actor, v_old.budget_category_id, v_old.budget_item_id);
    UPDATE accounting_entries SET payment_method = p_method, notes = v_old.notes WHERE id = v_new;
    UPDATE tournament_team_payments SET entry_id = v_new WHERE id = ANY(v_ids);
  END IF;
  v_refresh := team_payments_refresh(v_pay.team_id, p_actor, 'live', p_paid_on);
  -- The other teams on a shared transfer: their payment date moved, so their collected day may have too.
  FOR r IN SELECT t AS team_id FROM unnest(v_teams) t WHERE t <> v_pay.team_id LOOP
    PERFORM team_payments_refresh(r.team_id, p_actor, 'live', p_paid_on);
  END LOOP;
  RETURN v_refresh || jsonb_build_object('paymentId', p_payment);
END $$;

CREATE OR REPLACE FUNCTION public.tournament_team_payment_remove(p_payment uuid, p_actor uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_pay public.tournament_team_payments%ROWTYPE; v_old public.accounting_entries%ROWTYPE; v_new uuid; v_ids uuid[]; v_sum numeric;
  v_refresh jsonb; r record; -- ▶ 647
BEGIN
  -- Hold the team, then the ledger line, and check the payment still points at that line (another change may have replaced it
  -- while this one waited): the read repeats until it is stable.
  LOOP
    SELECT * INTO v_pay FROM tournament_team_payments WHERE id = p_payment;
    IF NOT FOUND THEN RAISE EXCEPTION 'That payment is no longer recorded.'; END IF;
    PERFORM 1 FROM teams WHERE id = v_pay.team_id FOR UPDATE;
    IF v_pay.entry_id IS NOT NULL THEN SELECT * INTO v_old FROM accounting_entries WHERE id = v_pay.entry_id FOR UPDATE; END IF;
    PERFORM 1 FROM tournament_team_payments WHERE id = p_payment AND entry_id IS NOT DISTINCT FROM v_pay.entry_id;
    EXIT WHEN FOUND;
  END LOOP;
  IF v_pay.status <> 'posted' THEN
    RETURN jsonb_build_object('removed', false, 'becameUnpaid', false);
  END IF;
  UPDATE tournament_team_payments SET status = 'removed', removed_at = now(), removed_by = p_actor, updated_at = now() WHERE id = p_payment;
  -- ▶ 647: a payment typed in by mistake takes its hand refunds off with it: each refund's line is voided (it stays in the book,
  -- marked void, with who and when) and the refund is marked removed. A line in a closed year refuses, as the payment's own does.
  FOR r IN SELECT * FROM tournament_team_payment_refunds WHERE payment_id = p_payment AND removed_at IS NULL FOR UPDATE LOOP
    IF r.entry_id IS NOT NULL THEN PERFORM club_fee_void(r.entry_id, p_actor, 'Payment removed'); END IF;
    UPDATE tournament_team_payment_refunds SET removed_at = now(), removed_by = p_actor WHERE id = r.id;
  END LOOP;
  IF v_pay.entry_id IS NOT NULL AND v_old.status = 'posted' THEN
    PERFORM club_fee_void(v_old.id, p_actor, 'Payment removed');
    SELECT array_agg(id ORDER BY ordinal), coalesce(sum(amount), 0) INTO v_ids, v_sum
      FROM tournament_team_payments WHERE entry_id = v_pay.entry_id AND status = 'posted';
    -- A transfer that covered other teams keeps their share as one corrected line.
    IF v_ids IS NOT NULL AND v_sum > 0 THEN
      v_new := club_fee_post(v_old.ledger_id, 'tournament_fee_receipt', v_ids[1], v_old.entry_date, tournament_payment_words(v_ids), v_sum,
        p_actor, v_old.budget_category_id, v_old.budget_item_id);
      UPDATE accounting_entries SET payment_method = v_old.payment_method, notes = v_old.notes WHERE id = v_new;
      UPDATE tournament_team_payments SET entry_id = v_new WHERE id = ANY(v_ids);
    END IF;
  END IF;
  v_refresh := team_payments_refresh(v_pay.team_id, p_actor, 'live', NULL);
  RETURN v_refresh || jsonb_build_object('removed', true, 'paymentId', p_payment);
END $$;
