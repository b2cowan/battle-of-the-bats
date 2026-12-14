-- 646 · A tournament refund is marked as one, and a tournament payment's fee goes only where that payment's money went
--
-- Online payments, one standard, Stage 4 Session A (A1 + A2's marker). /accounting review:
-- docs/agents/accounting/ONLINE_PAYMENTS_STAGE4_SESSION_A_REVIEW.md (2026-12-14, no MUST).
--
--   online_payment_in_tournament_book   NEW. THE test for whether a tournament payment's cost or fee-back belongs in the
--                                       tournament's book (L5): a payment that LANDED belongs there only when its receipt
--                                       line is there (a payment taken while the book was off stays out of it after the club
--                                       adds Accounting); one that NEVER landed belongs there while the book is kept now.
--                                       (The build prompt's "637's test" — receipt OR book on now — would still let a
--                                       landed-while-off payment post, which is L5 itself; /accounting answer 3.)
--   online_payment_post_out             RE-CREATED from mig 382, same signature. The line written for the word "Refunds"
--                                       is stamped category 'tournament_refund', for "Returned by the bank"
--                                       'tournament_returned', so the figures can net a tournament refund against its
--                                       income (A4: every refund lowers Collected; lib/club-money-figures.ts isFeeRefund)
--                                       without guessing from a word's name. Every other line keeps category NULL.
--   online_payment_refund_land          RE-CREATED from mig 637, same signature. (a) the family-paid fee-back line asks the
--                                       new test instead of `receipt OR book on now`; (b) S1, ruled (a) 2026-12-12: a
--                                       payment that never landed and whose fee the CLUB paid books one "Payment
--                                       processing" line for fee_amount on the refund day, where the book is kept. Every
--                                       other line is 637's.
--   online_payment_cost_out             RE-CREATED from mig 581, same signature. The tournament arm asks the new test
--                                       instead of tournament_fee_book_on alone (L5). The other arms are 581's.
--   backfill                            Open-year "Refunds" / "Returned by the bank" lines get their category. A line in a
--                                       closed fiscal year can't be relabelled (accounting_entries_fiscal_lock, mig 318) and
--                                       is left as it closed; on 2026-12-14 production held no such line and dev none in a
--                                       closed year.
--
-- Production: after 631, 632, 634, 635, 637 and 640, in order (637 re-created refund_land first). Service role only.

-- ── 1. The one test ──────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.online_payment_in_tournament_book(p_op uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce((SELECT CASE
    WHEN op.tournament_id IS NULL THEN false
    -- Landed: online_payment_land stamps landed_at and writes the team-payment row together. Either one says so (a row that
    -- went with a removed team must not make a landed payment read as never landed). Its receipt line is the book's answer.
    WHEN op.landed_at IS NOT NULL OR EXISTS (SELECT 1 FROM tournament_team_payments p WHERE p.online_payment_id = op.id)
      THEN EXISTS (SELECT 1 FROM tournament_team_payments p WHERE p.online_payment_id = op.id AND p.entry_id IS NOT NULL)
    -- Never landed: nothing of it is in any book, so the book as it is kept now decides (mig 637's rule).
    ELSE tournament_fee_book_on(op.tournament_id)
  END
  FROM online_payments op WHERE op.id = p_op), false)  -- no such payment: never in a book
$$;
REVOKE ALL ON FUNCTION public.online_payment_in_tournament_book(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.online_payment_in_tournament_book(uuid) TO service_role;

-- ── 2. A tournament refund line says it is one ──────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.online_payment_post_out(
  p_tournament uuid, p_word text, p_day date, p_description text, p_amount numeric, p_source_id uuid, p_actor uuid,
  p_method text DEFAULT 'online_card'
) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_cat uuid; v_item uuid; v_book uuid; v_id uuid;
BEGIN
  IF p_amount IS NULL OR p_amount <= 0 OR p_day IS NULL THEN RAISE EXCEPTION 'A money-out line needs a positive amount and day'; END IF;
  IF p_method NOT IN ('online_card', 'online_bank') THEN RAISE EXCEPTION 'An online money-out line is card or bank debit'; END IF;
  SELECT w.category_id, w.item_id INTO v_cat, v_item FROM club_tournament_out_word(p_tournament, p_word) w;
  v_book := club_tournament_ledger(p_tournament);
  INSERT INTO accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category, source_module,
    source_entity_id, created_by, budget_category_id, budget_item_id, payment_method)
  VALUES(v_book, p_day, left(p_description, 500), round(p_amount, 2), 'expense', 'posted',
    CASE p_word WHEN 'Refunds' THEN 'tournament_refund' WHEN 'Returned by the bank' THEN 'tournament_returned' END, -- ▶ 646
    'online_payment', p_source_id, p_actor, v_cat, v_item, p_method)
  RETURNING id INTO v_id;
  RETURN v_id;
END $$;
REVOKE ALL ON FUNCTION public.online_payment_post_out(uuid, text, date, text, numeric, uuid, uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.online_payment_post_out(uuid, text, date, text, numeric, uuid, uuid, text) TO service_role;

-- ── 3. The refund: the fee follows its payment, and S1 ──────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.online_payment_refund_land(p_refund uuid, p_stripe_refund text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_r public.online_payment_refunds%ROWTYPE; v_op public.online_payments%ROWTYPE;
  v_today date := (now() AT TIME ZONE 'America/Toronto')::date; v_refund_entry uuid; v_cost uuid; v_refresh jsonb;
  v_receipt uuid; v_how text; v_method text; v_landed boolean; v_in_book boolean;
BEGIN
  SELECT * INTO v_r FROM online_payment_refunds WHERE id = p_refund;
  IF NOT FOUND THEN RAISE EXCEPTION 'Refund not found'; END IF;
  IF v_r.part_refund THEN RAISE EXCEPTION 'A part refund books through online_payment_team_refund_book.'; END IF; -- ▶ 382
  IF v_r.status = 'succeeded' THEN RETURN jsonb_build_object('already', true); END IF;
  SELECT * INTO v_op FROM online_payments WHERE id = v_r.online_payment_id;

  -- Lock order: tournament → team → payment → refund. The tournament is locked whenever there is one (not only when the
  -- book is on now): the refund's lines follow the receipt, and posting them takes the tournament row.
  IF v_op.tournament_id IS NOT NULL THEN
    PERFORM 1 FROM tournaments WHERE id = v_op.tournament_id FOR UPDATE;
  END IF;
  IF v_op.team_id IS NOT NULL THEN PERFORM 1 FROM teams WHERE id = v_op.team_id FOR UPDATE; END IF;
  SELECT * INTO v_op FROM online_payments WHERE id = v_r.online_payment_id FOR UPDATE;
  SELECT * INTO v_r FROM online_payment_refunds WHERE id = p_refund FOR UPDATE;
  IF v_r.status = 'succeeded' THEN RETURN jsonb_build_object('already', true); END IF;
  v_method := CASE WHEN v_op.rail = 'bank_debit' THEN 'online_bank' ELSE 'online_card' END; -- ▶ 382

  SELECT entry_id INTO v_receipt FROM tournament_team_payments WHERE online_payment_id = v_op.id AND status = 'posted';
  -- ▶ 646: read before the team-payment row is marked refunded (the test reads the receipt line, not the row's status).
  v_landed := v_op.landed_at IS NOT NULL OR EXISTS (SELECT 1 FROM tournament_team_payments WHERE online_payment_id = v_op.id);
  v_in_book := online_payment_in_tournament_book(v_op.id);
  -- No Stripe refund behind it = the club refunded another way after a refund to the card was returned.
  v_how := CASE WHEN coalesce(p_stripe_refund, v_r.stripe_refund_id) IS NULL THEN 'Refunded another way · '
                WHEN v_op.rail = 'bank_debit' THEN 'Refunded to bank account · ' ELSE 'Refunded to card · ' END; -- ▶ 382
  PERFORM set_config('flhq.online_payment_write', 'on', true);
  UPDATE tournament_team_payments SET status = 'refunded', updated_at = now()
    WHERE online_payment_id = v_op.id AND status = 'posted';
  IF v_receipt IS NOT NULL AND v_op.tournament_id IS NOT NULL THEN
    v_refund_entry := online_payment_post_out(v_op.tournament_id, 'Refunds', v_today,
      v_how || v_op.description, v_r.amount - v_r.fee_refunded, v_r.id, v_r.created_by, v_method);
  END IF;
  IF v_r.fee_refunded > 0 AND v_in_book THEN
    -- The fee the team paid goes back out of the club's balance (S0-6), booked where this payment's money is (▶ 646, L5).
    v_cost := online_payment_post_out(v_op.tournament_id, 'Payment processing', v_today,
      'Processing fee refunded · ' || v_op.description, v_r.fee_refunded, v_r.id, v_r.created_by, v_method);
  ELSIF v_op.fee_payer = 'club' AND v_op.fee_amount > 0 AND NOT v_landed AND v_in_book THEN
    -- ▶ 646, S1: never recorded, so the landing's "Payment processing" line was never written, and the club's balance paid the
    -- fee and gets none of it back (S0-6). One line for that loss, on the refund day.
    v_cost := online_payment_post_out(v_op.tournament_id, 'Payment processing', v_today,
      'Payment processing · ' || v_op.description, v_op.fee_amount, v_r.id, v_r.created_by, v_method);
  END IF;
  UPDATE online_payment_refunds SET status = 'succeeded', succeeded_at = now(),
    stripe_refund_id = coalesce(p_stripe_refund, stripe_refund_id), refund_entry_id = v_refund_entry,
    processing_cost_entry_id = v_cost, failure_reason = NULL, updated_at = now()
  WHERE id = v_r.id;
  UPDATE online_payments SET status = 'refunded', updated_at = now() WHERE id = v_op.id;
  IF v_op.team_id IS NOT NULL THEN
    v_refresh := team_payments_refresh(v_op.team_id, v_r.created_by, 'live', NULL);
  END IF;
  PERFORM set_config('flhq.online_payment_write', 'off', true);
  RETURN coalesce(v_refresh, '{}'::jsonb) || jsonb_build_object('already', false, 'refundEntryId', v_refund_entry);
END $$;
REVOKE ALL ON FUNCTION public.online_payment_refund_land(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.online_payment_refund_land(uuid, text) TO service_role;

-- ── 4. A Stripe cost follows its payment (L5) ───────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.online_payment_cost_out(p_op uuid, p_day date, p_description text, p_amount numeric)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_op public.online_payments%ROWTYPE; v_method text; v_day date := p_day;
  v_today date := (now() AT TIME ZONE 'America/Toronto')::date; v_closed date;
BEGIN
  SELECT * INTO v_op FROM online_payments WHERE id = p_op;
  IF NOT FOUND THEN RAISE EXCEPTION 'Online payment not found'; END IF;
  v_closed := club_books_closed_through(v_op.org_id);
  IF v_day IS NULL OR v_day > v_today THEN v_day := v_today; END IF;
  IF v_closed IS NOT NULL AND v_day <= v_closed THEN v_day := v_today; END IF;
  v_method := CASE WHEN v_op.rail = 'bank_debit' THEN 'online_bank' ELSE 'online_card' END;
  IF v_op.flow = 'league_signup' THEN
    RETURN online_payment_league_post_out(v_op.season_id, 'Payment processing', v_day, p_description, p_amount, v_op.id, NULL, v_method);
  END IF;
  IF v_op.flow = 'sponsorship' THEN                                                     -- ▶ 530
    RETURN club_sponsor_cost_out(v_op.org_id, v_op.sponsor_deal_id, v_day, p_description, p_amount, v_method);
  END IF;
  IF v_op.flow = 'event' THEN                                                           -- ▶ 581
    RETURN club_event_cost_out(v_op.org_id, v_op.club_event_payment_id, v_day, p_description, p_amount, v_method);
  END IF;
  IF v_op.tournament_id IS NULL THEN RETURN NULL; END IF;
  -- ▶ 646 (L5): never a Stripe cost in a book that holds none of this payment's money, even after the club adds Accounting.
  IF NOT online_payment_in_tournament_book(v_op.id) THEN RETURN NULL; END IF;
  RETURN online_payment_post_out(v_op.tournament_id, 'Payment processing', v_day, p_description, p_amount, v_op.id, NULL, v_method);
END $$;
REVOKE ALL ON FUNCTION public.online_payment_cost_out(uuid, date, text, numeric) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.online_payment_cost_out(uuid, date, text, numeric) TO service_role;

-- ── 5. Backfill: open-year tournament refund lines get their marker ─────────────────────────────
UPDATE accounting_entries e
   SET category = CASE lower(i.name) WHEN 'refunds' THEN 'tournament_refund' ELSE 'tournament_returned' END
  FROM accounting_ledgers l, budget_items i
 WHERE l.id = e.ledger_id AND l.entity_type = 'tournament'
   AND i.id = e.budget_item_id AND lower(i.name) IN ('refunds', 'returned by the bank')
   AND e.source_module = 'online_payment' AND e.entry_type = 'expense' AND e.category IS NULL
   AND (club_books_closed_through(l.org_id) IS NULL OR e.entry_date > club_books_closed_through(l.org_id));
