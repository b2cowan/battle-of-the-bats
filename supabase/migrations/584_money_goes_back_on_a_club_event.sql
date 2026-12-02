-- 584 · Money goes back on a club event (Board Ready Stage 5 Part 4 Session 4A, 2026-12-01).
--
-- Plan of record: docs/projects/active/BOARD_READY_PLAN.md Stage 5, "Part 4 Session 1" rulings 1, 2, 6, 8 and 9, "Part 4
-- Session 4 opened" and "Part 4 Session 4A drawn … ALL 13 ASKS RULED" (rulings 4A-1 to 4A-13). Drawing
-- https://claude.ai/artifact/WaP46iNY1CMRSPVQMW1S81. Reviews: docs/agents/legal/BOARD_READY_STAGE5_P4_SESSION4A_REVIEW.md and
-- docs/agents/accounting/BOARD_READY_STAGE5_P4_SESSION4A_REVIEW.md.
--
-- The club's refunds of a paid event sign-up, beside FieldLogicHQ's late-payment one (mig 581):
--   · Cancel (club_event_paid_cancel): card and bank back the way they came, a recorded payment on Refund by hand, a debit still
--     clearing refunded once it clears, held sign-ups ended; Put it back (club_event_put_back).
--   · Refund and take off the list (club_event_refund_take_off): the names go once Stripe accepts or refuses (4A-6, 4A-12).
--   · Stripe's answer (club_event_refund_answer): a refund on its way is never moved by hand until Stripe says it failed (4A-1).
--   · Mark refunded (club_event_refund_marked): the club's by-hand refund, its books and credit note, who and when.
--   · A refund the club made in its own Stripe dashboard (club_event_refund_from_stripe), booked, never silent (4A-3).
--   · Payment taken back: the club may take it off (nothing to refund) or receive it again by hand (4A-9).
-- Books: visible expense lines dated the day the money left, the landing's own items (/accounting 4A §1). Credit notes: one per
-- refund of a taxable sign-up, {ref}-C{n}, the club's number (4A-2). Our fee is never returned on a club refund.
--
-- Errors: ES040 nothing to refund · ES041 not on Refund by hand · ES042 Stripe has a refund of it · ES043 already cancelled ·
-- ES044 not cancelled · ES045 a refund began (no undo).
-- Shared payment code live today: online_payment_dispute_apply is re-created with one lock (▶ 584); every other flow reads as before.

begin;

-- ─── 1 · The sign-up a club refund (or its cancel) ended ──────────────────────────────────────────────────────────────
-- 'ended' (mig 584): the event was cancelled and its money went back (Stripe accepted the refund, or the club marked it
-- refunded), a held sign-up the cancel ended, or a refund the club made in full in its own Stripe dashboard (ruling 4A-3).
-- Its names, contact and answers stay on the clean-up's clock; Put it back never reopens it (ruling 4A-8).

alter table public.club_event_signups drop constraint if exists club_event_signups_state_check;
alter table public.club_event_signups add constraint club_event_signups_state_check
  check (state in ('coming', 'not_coming', 'taken_off', 'released', 'ended'));
comment on column public.club_event_signups.state is
  'coming; not_coming (the family''s "Can''t come anymore"); taken_off (the club''s "Take off the list"); released (mig 578, ruling 7: a paid sign-up''s hold ran out unpaid); ended (mig 584: its money went back on a cancel or a full refund in Stripe, or the cancel ended its hold — names kept on the clean-up''s clock; Put it back never reopens it).';

-- ─── 2 · The money record: one reference per club, and paid again after it was taken back ──────────────────────────

-- A credit note is numbered {ref}-C{n} (/accounting 4A §3): the reference must name one record per club.
create unique index if not exists club_event_payments_org_ref_uniq on public.club_event_payments (org_id, ref);
-- Payment taken back (ruling 4A-9): the club may press Mark received when the family pays another way. The reversal stays.
alter table public.club_event_payments add column if not exists received_again_at timestamptz;
comment on column public.club_event_payments.received_again_at is
  'A payment taken back (reversed_at: a lost card dispute, a bank debit reversed after it cleared) that the club then marked received when the family paid another way (mig 584, ruling 4A-9): fresh tickets and tax lines, on its own mark. NULL otherwise.';

-- ─── 3 · The club's refunds join FieldLogicHQ's late-payment one ─────────────────────────────────────────────────────

alter table public.club_event_refunds alter column online_payment_id drop not null;
alter table public.club_event_refunds drop constraint if exists club_event_refunds_reason_check;
alter table public.club_event_refunds add constraint club_event_refunds_reason_check
  check (reason in ('late_payment', 'cancel', 'take_off', 'stripe_dashboard'));
alter table public.club_event_refunds drop constraint if exists club_event_refunds_status_check;
alter table public.club_event_refunds add constraint club_event_refunds_status_check
  check (status in ('waiting', 'pending', 'succeeded', 'failed', 'by_hand', 'void'));
alter table public.club_event_refunds add column if not exists rail text check (rail is null or rail in ('card', 'bank_debit'));
alter table public.club_event_refunds add column if not exists whole boolean not null default true;
alter table public.club_event_refunds add column if not exists fee_back_cents integer not null default 0 check (fee_back_cents >= 0);
alter table public.club_event_refunds add column if not exists tax_back_cents integer not null default 0 check (tax_back_cents >= 0);
alter table public.club_event_refunds add column if not exists tickets_entry_id uuid references public.accounting_entries(id) on delete set null;
alter table public.club_event_refunds add column if not exists fee_entry_id uuid references public.accounting_entries(id) on delete set null;
alter table public.club_event_refunds add column if not exists tax_entry_id uuid references public.accounting_entries(id) on delete set null;
alter table public.club_event_refunds add column if not exists started_by uuid references auth.users(id) on delete set null;
alter table public.club_event_refunds add column if not exists started_by_name text check (started_by_name is null or char_length(btrim(started_by_name)) between 1 and 120);
alter table public.club_event_refunds add column if not exists by_hand_method text check (by_hand_method is null or by_hand_method in ('etransfer', 'cash', 'cheque', 'other'));
alter table public.club_event_refunds add column if not exists marked_by uuid references auth.users(id) on delete set null;
alter table public.club_event_refunds add column if not exists marked_by_name text check (marked_by_name is null or char_length(btrim(marked_by_name)) between 1 and 120);
alter table public.club_event_refunds add column if not exists marked_at timestamptz;
alter table public.club_event_refunds add column if not exists by_hand_at timestamptz;
alter table public.club_event_refunds add column if not exists voided_at timestamptz;
alter table public.club_event_refunds add column if not exists emailed_at timestamptz;
-- The daily sweep's one nudge for a refund Stripe still hasn't finished a day on (ruling 4A-1; /legal h for our late one).
alter table public.club_event_refunds add column if not exists slow_told_at timestamptz;
alter table public.club_event_refunds drop constraint if exists club_event_refunds_shape;
alter table public.club_event_refunds add constraint club_event_refunds_shape check (
  -- FieldLogicHQ's own refund and a refund made in Stripe are always of an online payment; the club's recorded one never is.
  (reason not in ('late_payment', 'stripe_dashboard') or online_payment_id is not null)
  and ((rail is null) = (online_payment_id is null) or reason = 'late_payment')
  -- Only the late-payment refund returns our fee (ruling 13; /accounting 4A §8 MUST 5).
  and (reason = 'late_payment' or (fee_returned_cents is null and stripe_fee_refund_id is null and fee_return_error is null))
  and (reason = 'stripe_dashboard' or whole)
  and (status <> 'by_hand' or by_hand_at is not null)
  and (status <> 'void' or voided_at is not null)
  and ((by_hand_method is null) = (marked_at is null))
  and (marked_at is null or marked_by_name is not null)
  and (status <> 'waiting' or (reason = 'cancel' and rail = 'bank_debit')));
-- One club refund per record at a time (4A refunds the whole sign-up; part refunds are 4B's Ask to withdraw).
create unique index if not exists club_event_refunds_club_uniq on public.club_event_refunds (payment_id)
  where reason in ('cancel', 'take_off') and status <> 'void';
create index if not exists club_event_refunds_open_idx on public.club_event_refunds (status, created_at)
  where status in ('waiting', 'pending', 'by_hand');
grant update (emailed_at, slow_told_at) on public.club_event_refunds to service_role;
comment on table public.club_event_refunds is
  'A refund of a club event payment. late_payment (mig 581): FieldLogicHQ''s own, of a payment that arrived after its spots were gone (our fee returned, ruling 13; no credit note). cancel / take_off (mig 584, Session 4A): the club''s, of the whole sign-up — card and bank back the way they came (pending → succeeded, or failed → by_hand), a recorded payment on Refund by hand from the start, a bank debit still clearing at a cancel waiting until it clears; our fee and Stripe''s are never returned. stripe_dashboard: a refund the club made in its own Stripe account, booked (whole: the sign-up ends; part: booked and flagged, finished in 4B). Every succeeded refund of a taxable sign-up has its credit note (club_event_credit_notes). Who started it and who marked it refunded are kept; no free text.';
comment on column public.club_event_refunds.status is
  'waiting (a bank debit still clearing when the club cancelled: refunded once it clears, ruling 4A-4) · pending (Stripe accepted it, not finished: "Refund on its way", ruling 4A-1) · succeeded (the money left: books, credit note) · failed (FieldLogicHQ''s late refund only) · by_hand (the club''s Refund by hand list: a recorded payment, a refund Stripe refused or failed) · void (put back before the money moved, or a waiting debit that never cleared).';

-- ─── 4 · The credit note (ruling 4A-2; /accounting 4A §3, SOR/91-44 s.3) ───────────────────────────────────────────────

create table if not exists public.club_event_credit_notes (
  id               uuid primary key default gen_random_uuid(),
  org_id           uuid not null references public.organizations(id) on delete cascade,
  payment_id       uuid not null references public.club_event_payments(id) on delete cascade,
  -- One live note per refund; a refund that failed after it was made keeps its cancelled note, and Mark refunded then issues
  -- the next number (/accounting 4A §2: "a new note on Mark refunded").
  refund_id        uuid not null references public.club_event_refunds(id) on delete cascade,
  seq              integer not null check (seq >= 1),
  number           text not null check (number ~ '^[A-Z0-9]{6,12}-C[0-9]{1,3}$'),
  issued_on        date not null,
  -- Everything from the frozen sign-up: the seller and ITS number (never ours), the payer kept on the record (ruling 1).
  seller_name      text not null,
  tax_number       text not null check (tax_number ~ '^[0-9]{9}RT[0-9]{4}$'),
  payer_name       text,
  ref              text not null,
  event_name       text not null,
  event_starts_on  date not null,
  paid_on          date,
  amount_cents     integer not null check (amount_cents > 0),
  tax_cents        integer not null check (tax_cents >= 0 and tax_cents <= amount_cents),
  fee_cents        integer not null default 0 check (fee_cents >= 0),
  fee_tax_cents    integer not null default 0 check (fee_tax_cents >= 0 and fee_tax_cents <= fee_cents),
  tax_name         text not null check (tax_name in ('GST', 'HST')),
  tax_rate_bp      integer not null check (tax_rate_bp between 1 and 3000),
  stands_paid_cents integer not null check (stands_paid_cents >= 0),
  -- A refund Stripe made and later failed: the note is cancelled, its number never reused (/accounting 4A §2).
  cancelled_at     timestamptz,
  emailed_at       timestamptz,
  created_at       timestamptz not null default now(),
  unique (payment_id, seq),
  unique (org_id, number)
);
create index if not exists club_event_credit_notes_org_idx on public.club_event_credit_notes (org_id, issued_on);
create unique index if not exists club_event_credit_notes_live_uniq on public.club_event_credit_notes (refund_id) where cancelled_at is null;
alter table public.club_event_credit_notes enable row level security;
revoke all on public.club_event_credit_notes from public, anon, authenticated, service_role;
-- no-service-role-grant: club_event_credit_notes — read-only to the server plus its email stamp; every write is a club_event_* function (mig 584)
grant select on public.club_event_credit_notes to service_role;
grant update (emailed_at) on public.club_event_credit_notes to service_role;
comment on table public.club_event_credit_notes is
  'A credit note for a refund of a taxable club event sign-up (mig 584; ruling 4A-2; /accounting 4A §3). Numbered {ref}-C{n} per record; issued the day the money left (or the club marked it refunded), never backdated; the club''s own name and GST/HST number. Carried whole in the refund email; 4B''s receipt page re-shows it. Kept with the payment record for as long as the organization exists (ruling 1); a deletion request does not remove it.';

-- ─── 5 · The books for money going back (/accounting 4A §1: visible expense lines, never a void or contra-income) ───────

-- The lines for a refund of p_amount cents of the record (whole = everything paid), dated p_day, filed as the landing filed them;
-- the credit note's number on the tax line (or "credit note owed" for a part refund in Stripe, finished in 4B). Returns the
-- ids and what was credited. Never names a person.
create or replace function public.club_event_refund_lines(
  p_m public.club_event_payments, p_r public.club_event_refunds, p_day date, p_method text, p_note text
) returns table(tickets_entry uuid, fee_entry uuid, tax_entry uuid, cost_entry uuid, fee_back integer, tax_back integer)
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_ledger uuid := club_general_ledger(p_m.org_id); v_cat uuid; v_item uuid; v_line text := club_event_line_name(p_m);
  v_day date := club_sponsor_book_day(p_m.org_id, p_day);
  v_charge int := p_m.total_cents + case when p_m.fee_payer = 'family' then p_m.fee_cents else 0 end;
  v_amt int;
  v_t_gross int; v_t_tax int; v_f_gross int; v_f_tax int; v_fee_income boolean; v_tax_line int;
  v_prior int; v_pt int; v_pf int;
begin
  -- What the club already refunded of this payment in its own Stripe dashboard is attributed first: this refund is the REST of
  -- the charge (tickets first on what is left), and tax is worked cumulatively so the parts sum exactly (/accounting 4A re-check 3).
  select coalesce(sum(r.amount_cents), 0) into v_prior from club_event_refunds r
   where r.payment_id = p_m.id and r.reason = 'stripe_dashboard' and r.status = 'succeeded' and r.id <> p_r.id;
  v_prior := least(v_prior, v_charge);
  v_amt := least(p_r.amount_cents, v_charge - v_prior);
  v_pt := least(v_prior, p_m.total_cents); v_pf := v_prior - v_pt;
  select w.category_id, w.tickets_item_id into v_cat, v_item from club_event_money_word(p_m.org_id) w;
  -- Tickets first, the family's fee line last (/accounting 4A §4, sponsorship's order); a whole refund is exactly both.
  v_t_gross := least(v_amt, p_m.total_cents - v_pt);
  v_t_tax := (case when v_pt + v_t_gross >= p_m.total_cents then p_m.tax_cents
                   when p_m.total_cents > 0 then round((v_pt + v_t_gross)::numeric * p_m.tax_cents / p_m.total_cents)::int else 0 end)
           - (case when v_pt = 0 then 0 when v_pt >= p_m.total_cents then p_m.tax_cents
                   when p_m.total_cents > 0 then round(v_pt::numeric * p_m.tax_cents / p_m.total_cents)::int else 0 end);
  v_f_gross := v_amt - v_t_gross;
  v_f_tax := case when v_f_gross = 0 then 0 else
               (case when v_pf + v_f_gross >= p_m.fee_cents then p_m.fee_tax_cents
                     when p_m.fee_cents > 0 then round((v_pf + v_f_gross)::numeric * p_m.fee_tax_cents / p_m.fee_cents)::int else 0 end)
             - (case when v_pf = 0 then 0 when v_pf >= p_m.fee_cents then p_m.fee_tax_cents
                     when p_m.fee_cents > 0 then round(v_pf::numeric * p_m.fee_tax_cents / p_m.fee_cents)::int else 0 end) end;
  -- The landing booked a family-paid fee as income only when it carried tax (fee_entry_id); otherwise the club booked what it
  -- kept, so the fee going back is the club's cost, once (/accounting 4A §1, row "Exempt").
  v_fee_income := p_m.fee_entry_id is not null;
  fee_back := v_f_gross; tax_back := v_t_tax + v_f_tax;
  if v_t_gross - v_t_tax > 0 then
    insert into accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category,
      source_module, source_entity_id, created_by, budget_category_id, budget_item_id, payment_method, notes)
    values (v_ledger, v_day, 'Refunded · ' || v_line, (v_t_gross - v_t_tax) / 100.0, 'expense', 'posted', 'event_tickets',
      'club_event', p_m.id, null, v_cat, v_item, p_method, 'Reference ' || p_m.ref)
    returning id into tickets_entry;
  end if;
  if v_f_gross > 0 and v_fee_income and v_f_gross - v_f_tax > 0 then
    insert into accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category,
      source_module, source_entity_id, created_by, budget_category_id, budget_item_id, payment_method, notes)
    values (v_ledger, v_day, 'Processing fee refunded · ' || v_line, (v_f_gross - v_f_tax) / 100.0, 'expense', 'posted',
      'event_tickets', 'club_event', p_m.id, null, v_cat, v_item, p_method, 'Reference ' || p_m.ref)
    returning id into fee_entry;
  elsif v_f_gross > 0 and not v_fee_income then
    -- the cost line is written once: a refund that failed and was marked by hand never writes it twice (/accounting 4A re-check 2)
    if p_r.cost_entry_id is not null and exists (select 1 from accounting_entries e where e.id = p_r.cost_entry_id and e.status = 'posted') then
      cost_entry := p_r.cost_entry_id;
    else
    cost_entry := club_event_cost_out(p_m.org_id, p_m.id, v_day, 'Payment processing · refund · ' || v_line, v_f_gross / 100.0, p_method);
    end if;
  end if;
  v_tax_line := v_t_tax + (case when v_fee_income then v_f_tax else 0 end);
  if v_tax_line > 0 then
    insert into accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category,
      source_module, source_entity_id, created_by, payment_method, notes)
    values (v_ledger, v_day, coalesce(p_m.tax_name, 'GST/HST') || ' back · ' || v_line || coalesce(' · ' || p_note, ''),
      v_tax_line / 100.0, 'expense', 'posted', 'gst_hst_collected',
      'club_event', p_m.id, null, p_method, 'Reference ' || p_m.ref)
    returning id into tax_entry;
  end if;
  return next;
end $$;
revoke all on function public.club_event_refund_lines(public.club_event_payments, public.club_event_refunds, date, text, text) from public, anon, authenticated;

-- The money a refund settles: books once, the credit note once (a taxable sign-up), the payment read refunded. p_day is the
-- day the money left (Stripe) or the day the club says it sent it (Mark refunded).
create or replace function public.club_event_refund_done(p_refund uuid, p_day date, p_method text)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_r public.club_event_refunds%rowtype; v_m public.club_event_payments%rowtype; v_l record;
  v_seq int; v_number text; v_note uuid; v_today date := (now() at time zone 'America/Toronto')::date;
  v_charge int; v_before int;
begin
  select * into v_r from club_event_refunds where id = p_refund;
  select * into v_m from club_event_payments where id = v_r.payment_id;
  v_charge := v_m.total_cents + case when v_m.fee_payer = 'family' then v_m.fee_cents else 0 end;
  if v_m.tax_class = 'taxable' and v_r.whole then
    select coalesce(max(n.seq), 0) + 1 into v_seq from club_event_credit_notes n where n.payment_id = v_m.id;
    v_number := v_m.ref || '-C' || v_seq;
  end if;
  select * into v_l from club_event_refund_lines(v_m, v_r, p_day, p_method,
    case when v_number is not null then 'credit note ' || v_number when v_m.tax_class = 'taxable' then 'credit note owed' end);
  update club_event_refunds set status = 'succeeded', succeeded_at = now(), refunded_on = club_sponsor_book_day(v_m.org_id, p_day),
         tickets_entry_id = v_l.tickets_entry, fee_entry_id = v_l.fee_entry, tax_entry_id = v_l.tax_entry,
         cost_entry_id = coalesce(v_l.cost_entry, cost_entry_id), fee_back_cents = v_l.fee_back, tax_back_cents = v_l.tax_back,
         failure_reason = null
   where id = v_r.id;
  if v_number is not null then
    select coalesce(sum(r.amount_cents), 0) into v_before from club_event_refunds r
     where r.payment_id = v_m.id and r.status = 'succeeded' and r.id <> v_r.id;
    insert into club_event_credit_notes(org_id, payment_id, refund_id, seq, number, issued_on, seller_name, tax_number, payer_name,
      ref, event_name, event_starts_on, paid_on, amount_cents, tax_cents, fee_cents, fee_tax_cents, tax_name, tax_rate_bp, stands_paid_cents)
    values (v_m.org_id, v_m.id, v_r.id, v_seq, v_number, v_today, v_m.seller_name, v_m.tax_number, v_m.contact_name,
      v_m.ref, v_m.event_name, v_m.event_starts_on, v_m.paid_on, v_r.amount_cents, v_l.tax_back, v_l.fee_back,
      case when v_l.fee_back = v_m.fee_cents then v_m.fee_tax_cents else 0 end, v_m.tax_name, v_m.tax_rate_bp,
      greatest(v_charge - v_before - v_r.amount_cents, 0))
    returning id into v_note;
  end if;
  if v_r.online_payment_id is not null then
    perform set_config('flhq.online_payment_write', 'on', true);
    update online_payments set status = case when v_r.whole then 'refunded' else 'partly_refunded' end, updated_at = now()
     where id = v_r.online_payment_id and status in ('paid', 'partly_refunded');
    perform set_config('flhq.online_payment_write', 'off', true);
  end if;
  return v_note;
end $$;
revoke all on function public.club_event_refund_done(uuid, date, text) from public, anon, authenticated;

-- A refund Stripe made and then failed (up to 30 days on): its lines voided and its note cancelled, number kept (mig 542's way;
-- /accounting 4A §2). A closed year gets visible "refund came back" lines instead of a void.
create or replace function public.club_event_refund_undone(p_refund uuid)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare v_r public.club_event_refunds%rowtype; v_m public.club_event_payments%rowtype; v_e record;
  v_today date := (now() at time zone 'America/Toronto')::date; v_closed date;
begin
  select * into v_r from club_event_refunds where id = p_refund;
  select * into v_m from club_event_payments where id = v_r.payment_id;
  v_closed := club_books_closed_through(v_m.org_id);
  for v_e in select * from accounting_entries e
              where e.id in (v_r.tickets_entry_id, v_r.fee_entry_id, v_r.tax_entry_id, v_r.cost_entry_id) and e.status = 'posted' loop
    if v_closed is not null and v_e.entry_date <= v_closed then
      insert into accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category,
        source_module, source_entity_id, created_by, budget_category_id, budget_item_id, payment_method, notes)
      values (v_e.ledger_id, v_today, 'Refund came back · ' || club_event_line_name(v_m), v_e.amount, 'income', 'posted', v_e.category,
        'club_event', v_m.id, null, v_e.budget_category_id, v_e.budget_item_id, v_e.payment_method, v_e.notes);
    else
      update accounting_entries set status = 'void', void_reason = 'The refund did not go through', voided_at = now()
       where id = v_e.id;
    end if;
  end loop;
  update club_event_credit_notes set cancelled_at = now() where refund_id = v_r.id and cancelled_at is null;
  if v_r.online_payment_id is not null then
    perform set_config('flhq.online_payment_write', 'on', true);
    update online_payments set status = 'paid', updated_at = now() where id = v_r.online_payment_id and status in ('refunded', 'partly_refunded');
    perform set_config('flhq.online_payment_write', 'off', true);
  end if;
end $$;
revoke all on function public.club_event_refund_undone(uuid) from public, anon, authenticated;

-- ─── 6 · Opening a club refund ───────────────────────────────────────────────────────────────────────────────────────

-- The whole of what the family paid, the processing-fee line included, with no tick (rulings 9, 4A-5). The record is locked by
-- the caller. Card and bank: pending until Stripe answers (the code makes it, our fee never returned); a recorded payment, a
-- payment received again by hand after it was taken back, and a bank debit paid more than 180 days ago (Stripe's window,
-- /accounting MUST 7): Refund by hand from the start; a debit still clearing at a cancel: waiting (ruling 4A-4).
create or replace function public.club_event_refund_open(
  p_m public.club_event_payments, p_reason text, p_actor uuid, p_actor_name text
) returns public.club_event_refunds language plpgsql security definer set search_path = public, pg_temp as $$
declare v_r public.club_event_refunds%rowtype; v_online boolean; v_status text; v_why text; v_prior int; v_amount int;
  v_today date := (now() at time zone 'America/Toronto')::date;
begin
  v_online := p_m.rail is not null and p_m.received_again_at is null;
  -- What a part refund the club made in Stripe already sent back is not sent again (/accounting after-build SHOULD 6).
  select coalesce(sum(r.amount_cents), 0) into v_prior from club_event_refunds r
   where r.payment_id = p_m.id and r.reason = 'stripe_dashboard' and r.status in ('pending', 'succeeded');
  v_amount := case when v_online then p_m.total_cents + case when p_m.fee_payer = 'family' then p_m.fee_cents else 0 end else p_m.total_cents end - v_prior;
  if v_amount <= 0 then raise exception using errcode = 'ES040', message = 'club_event_nothing_to_refund'; end if;
  if p_m.state = 'clearing' then v_status := 'waiting';
  elsif not v_online then v_status := 'by_hand';
  elsif p_m.rail = 'bank_debit' and p_m.paid_on < v_today - 180 then v_status := 'by_hand'; v_why := 'too_old';
  else v_status := 'pending'; end if;
  insert into club_event_refunds(org_id, payment_id, online_payment_id, reason, rail, amount_cents, status, livemode,
    started_by, started_by_name, by_hand_at, failure_reason)
  values (p_m.org_id, p_m.id, case when v_online then p_m.online_payment_id end, p_reason, case when v_online then p_m.rail end,
    v_amount,
    v_status, coalesce((select o.livemode from online_payments o where o.id = p_m.online_payment_id), false),
    p_actor, left(btrim(p_actor_name), 120), case when v_status = 'by_hand' then now() end, v_why)
  returning * into v_r;
  return v_r;
end $$;
revoke all on function public.club_event_refund_open(public.club_event_payments, text, uuid, text) from public, anon, authenticated;

-- Is this record's money still with the club (paid, not taken back — or paid again by hand after it was), and has no club
-- refund begun?
create or replace function public.club_event_refundable(p_m public.club_event_payments)
returns boolean language sql stable set search_path = public, pg_temp as $$
  select p_m.state = 'paid' and (p_m.reversed_at is null or p_m.received_again_at is not null)
     and not exists (select 1 from club_event_refunds r where r.payment_id = p_m.id and r.status <> 'void'
                      and (r.reason in ('cancel', 'take_off') or (r.reason = 'stripe_dashboard' and r.whole)))
     -- a PART refund made in Stripe leaves the rest to refund (club_event_refund_open sends only what is left)
$$;
revoke all on function public.club_event_refundable(public.club_event_payments) from public, anon, authenticated;

-- The sign-up a club refund ends, at the moment the money goes (ruling 4A-1/6): taken off (names deleted now, ruling 8 and
-- 4A-6/12) or, on a cancel or a whole refund in Stripe, ended (names on the clean-up's clock). The payer stays on the record.
create or replace function public.club_event_refund_ends_signup(p_r public.club_event_refunds)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare v_s public.club_event_signups%rowtype; v_m public.club_event_payments%rowtype;
begin
  select * into v_m from club_event_payments where id = p_r.payment_id;
  if v_m.signup_id is null then return; end if;
  select * into v_s from club_event_signups where id = v_m.signup_id;
  if not found then return; end if;
  if p_r.reason = 'take_off' then
    if v_s.state = 'taken_off' then return; end if;
    delete from club_event_signup_people where signup_id = v_s.id;
    if v_s.submission_id is not null then delete from club_form_submissions where id = v_s.submission_id; end if;
    update club_event_signups set state = 'taken_off', contact_name = null, contact_email = null,
           ended_at = coalesce(ended_at, now()), updated_at = now() where id = v_s.id;
  elsif p_r.whole and v_s.state = 'coming' then
    update club_event_signups set state = 'ended', ended_at = now(), updated_at = now() where id = v_s.id;
  end if;
end $$;
revoke all on function public.club_event_refund_ends_signup(public.club_event_refunds) from public, anon, authenticated;

-- ─── 7 · Refund and take off the list (ruling 8; 4A rulings 5, 6, 12) ─────────────────────────────────────────────────
-- A paid sign-up: card and bank go back the way they came (pending; the code asks Stripe, then club_event_refund_answer ends the
-- sign-up when Stripe accepts OR refuses: ruling 4A-12); a recorded payment goes on Refund by hand and the sign-up comes off
-- now. A debit still clearing can't be refunded yet (ES030). Errors: ES003 gone, ES030 clearing, ES040 nothing to refund.
create or replace function public.club_event_refund_take_off(p_org uuid, p_signup uuid, p_actor uuid, p_actor_name text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare v_s public.club_event_signups%rowtype; v_m public.club_event_payments%rowtype; v_r public.club_event_refunds%rowtype;
begin
  if p_actor_name is null or char_length(btrim(p_actor_name)) = 0 then raise exception 'club_event_refund_take_off: who'; end if;
  perform 1 from club_events e where e.id = (select s.event_id from club_event_signups s where s.id = p_signup and s.org_id = p_org) for update;
  select * into v_s from club_event_signups s where s.id = p_signup and s.org_id = p_org for update;
  if not found or v_s.state = 'taken_off' then raise exception using errcode = 'ES003', message = 'club_event_signup_gone'; end if;
  select * into v_m from club_event_payments m where m.signup_id = p_signup for update;
  if not found then raise exception using errcode = 'ES040', message = 'club_event_nothing_to_refund'; end if;
  if v_m.state = 'clearing' then raise exception using errcode = 'ES030', message = 'club_event_paid_signup_stays'; end if;
  -- A refund already begun on this sign-up (a cancel's, or a press that crashed before Stripe answered) is answered, not doubled.
  select * into v_r from club_event_refunds r where r.payment_id = v_m.id and r.reason in ('cancel', 'take_off') and r.status <> 'void';
  if found then
    return jsonb_build_object('refundId', v_r.id, 'status', v_r.status, 'rail', v_r.rail, 'already', true);
  end if;
  if not club_event_refundable(v_m) then raise exception using errcode = 'ES040', message = 'club_event_nothing_to_refund'; end if;
  v_r := club_event_refund_open(v_m, 'take_off', p_actor, p_actor_name);
  if v_r.status = 'by_hand' then perform club_event_refund_ends_signup(v_r); end if;
  return jsonb_build_object('refundId', v_r.id, 'status', v_r.status, 'rail', v_r.rail, 'already', false);
end $$;
revoke all on function public.club_event_refund_take_off(uuid, uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.club_event_refund_take_off(uuid, uuid, uuid, text) to service_role;

-- ─── 8 · Stripe's answer on a club refund (the press, its webhook events, the daily sweep) ─────────────────────────────
-- p_status: pending (accepted, not finished) · succeeded · failed (refused at the press, or failed later). Idempotent.
--   · accepted (pending or succeeded): a take-off's names go; a cancel's sign-up ends (ruling 4A-1/6).
--   · succeeded: the books and the credit note, once (club_event_refund_done).
--   · failed: Refund by hand, with the reason (ruling 4A-1, 4A-12); a take-off's names go even so; a cancel's sign-up stands
--     again (it is the club's to return); one that had succeeded has its lines voided and its note cancelled.
-- Returns what changed, for the code's emails: {status, from, ended, creditNoteId, undone}.
create or replace function public.club_event_refund_answer(p_refund uuid, p_stripe_refund text, p_status text, p_reason text, p_day date)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare v_r public.club_event_refunds%rowtype; v_m public.club_event_payments%rowtype; v_from text; v_note uuid;
  v_undone boolean := false; v_ended boolean := false; v_s public.club_event_signups%rowtype; v_cancelled boolean;
begin
  if p_status not in ('pending', 'succeeded', 'failed') then raise exception 'Unknown refund status'; end if;
  select * into v_r from club_event_refunds where id = p_refund;
  if not found or v_r.reason not in ('cancel', 'take_off', 'stripe_dashboard') then raise exception 'Not a club refund'; end if;
  select * into v_m from club_event_payments m where m.id = v_r.payment_id;
  -- Lock order: event → sign-up → record → payment → refund.
  if v_m.event_id is not null then
    select e.cancelled_at is not null into v_cancelled from club_events e where e.id = v_m.event_id for update;
  end if;
  if v_m.signup_id is not null then select * into v_s from club_event_signups s where s.id = v_m.signup_id for update; end if;
  select * into v_m from club_event_payments m where m.id = v_r.payment_id for update;
  if v_r.online_payment_id is not null then perform 1 from online_payments o where o.id = v_r.online_payment_id for update; end if;
  select * into v_r from club_event_refunds where id = p_refund for update;
  v_from := v_r.status;
  if v_r.status in ('void', 'waiting') then return jsonb_build_object('status', v_r.status, 'from', v_from, 'already', true); end if;
  -- A Stripe id already ours is never replaced by another.
  if v_r.stripe_refund_id is not null and p_stripe_refund is not null and v_r.stripe_refund_id <> p_stripe_refund then
    return jsonb_build_object('status', v_r.status, 'from', v_from, 'already', true, 'otherRefund', true);
  end if;
  update club_event_refunds set stripe_refund_id = coalesce(stripe_refund_id, p_stripe_refund) where id = v_r.id;

  if p_status = 'failed' then
    if v_r.status = 'by_hand' then return jsonb_build_object('status', 'by_hand', 'from', v_from, 'already', true); end if;
    if v_r.status = 'succeeded' then
      if v_r.marked_at is not null then return jsonb_build_object('status', 'succeeded', 'from', v_from, 'already', true); end if;
      perform club_event_refund_undone(v_r.id);
      v_undone := true;
    end if;
    -- A refund the club made in Stripe that failed returned nothing and was never the club's to send by hand: it is void, and a
    -- sign-up it had ended stands again (/review 2026-12-01: as by_hand it blocked Refund and take off, ES040).
    if v_r.reason = 'stripe_dashboard' then
      update club_event_refunds set status = 'void', voided_at = now(), failed_at = now(), succeeded_at = null, refunded_on = null,
             tickets_entry_id = null, fee_entry_id = null, tax_entry_id = null, cost_entry_id = null,
             failure_reason = left(coalesce(nullif(btrim(p_reason), ''), 'declined'), 300)
       where id = v_r.id;
      if v_r.whole and v_s.id is not null and v_s.state = 'ended' then
        update club_event_signups set state = 'coming', ended_at = null, updated_at = now() where id = v_s.id;
      end if;
      return jsonb_build_object('status', 'void', 'from', v_from, 'undone', v_undone, 'already', false);
    end if;
    update club_event_refunds set status = 'by_hand', by_hand_at = now(), failed_at = now(), succeeded_at = null, refunded_on = null,
           tickets_entry_id = null, fee_entry_id = null, tax_entry_id = null, cost_entry_id = null,
           failure_reason = left(coalesce(nullif(btrim(p_reason), ''), 'declined'), 300)
     where id = v_r.id;
    if v_r.reason = 'take_off' then
      perform club_event_refund_ends_signup(v_r);
    elsif v_r.reason = 'cancel' and v_s.id is not null and v_s.state = 'ended' and coalesce(v_cancelled, false) then
      update club_event_signups set state = 'coming', ended_at = null, updated_at = now() where id = v_s.id;
    end if;
    return jsonb_build_object('status', 'by_hand', 'from', v_from, 'undone', v_undone, 'already', false);
  end if;

  if v_r.status = 'by_hand' then
    -- Stripe made it after all (a late event on a refund already moved): the money went once; never a second set of books.
    if v_r.marked_at is not null then return jsonb_build_object('status', 'succeeded', 'from', v_from, 'already', true, 'twice', true); end if;
    update club_event_refunds set status = 'pending', by_hand_at = null where id = v_r.id;
  end if;
  if v_r.status <> 'succeeded' then
    perform club_event_refund_ends_signup(v_r);
    v_ended := true;
  end if;
  if p_status = 'succeeded' and v_r.status <> 'succeeded' then
    v_note := club_event_refund_done(v_r.id, coalesce(p_day, (now() at time zone 'America/Toronto')::date),
      case when v_r.rail = 'bank_debit' then 'online_bank' else 'online_card' end);
  end if;
  return jsonb_build_object('status', p_status, 'from', v_from, 'ended', v_ended, 'creditNoteId', v_note, 'already', v_r.status = 'succeeded');
end $$;
revoke all on function public.club_event_refund_answer(uuid, text, text, text, date) from public, anon, authenticated;
grant execute on function public.club_event_refund_answer(uuid, text, text, text, date) to service_role;

-- ─── 9 · Mark refunded (ruling 9; 4A rulings 1, 7) ─────────────────────────────────────────────────────────────────────
-- A Refund by hand row: the club says the day and how it sent the money; the books reversal and the credit note are written
-- (dated the day it says, the note issued today); who and when are kept; no free text; no family email (ruling 4A-7).
-- Refused while Stripe has a refund of this payment under way or done (/accounting MUST 4). Errors: ES041 not on the list,
-- ES037 the day or how refused, ES042 Stripe has a refund of it.
create or replace function public.club_event_refund_marked(p_org uuid, p_refund uuid, p_on date, p_method text, p_actor uuid, p_actor_name text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare v_r public.club_event_refunds%rowtype; v_m public.club_event_payments%rowtype; v_note uuid; v_how text;
begin
  if p_actor_name is null or char_length(btrim(p_actor_name)) = 0 then raise exception 'club_event_refund_marked: who'; end if;
  select * into v_r from club_event_refunds where id = p_refund and org_id = p_org;
  if not found then raise exception using errcode = 'ES041', message = 'club_event_refund_not_by_hand'; end if;
  select * into v_m from club_event_payments m where m.id = v_r.payment_id;
  if v_m.event_id is not null then perform 1 from club_events e where e.id = v_m.event_id for update; end if;
  if v_m.signup_id is not null then perform 1 from club_event_signups s where s.id = v_m.signup_id for update; end if;
  select * into v_m from club_event_payments m where m.id = v_r.payment_id for update;
  if v_r.online_payment_id is not null then perform 1 from online_payments o where o.id = v_r.online_payment_id for update; end if;
  select * into v_r from club_event_refunds where id = p_refund for update;
  if v_r.status <> 'by_hand' then raise exception using errcode = 'ES041', message = 'club_event_refund_not_by_hand'; end if;
  if p_on is null or p_on > (now() at time zone 'America/Toronto')::date or p_on < v_m.paid_on
     or p_method not in ('etransfer', 'cash', 'cheque', 'other') then
    raise exception using errcode = 'ES037', message = 'club_event_payment_refused';
  end if;
  if exists (select 1 from club_event_refunds r where r.payment_id = v_m.id and r.id <> v_r.id and r.status in ('pending', 'succeeded')) then
    raise exception using errcode = 'ES042', message = 'club_event_refund_in_stripe';
  end if;
  v_how := case p_method when 'etransfer' then 'E-transfer' when 'cash' then 'Cash' when 'cheque' then 'Cheque' else 'Other' end;
  update club_event_refunds set by_hand_method = p_method, marked_by = p_actor, marked_by_name = left(btrim(p_actor_name), 120),
         marked_at = now() where id = v_r.id;
  v_note := club_event_refund_done(v_r.id, p_on, v_how);
  select * into v_r from club_event_refunds where id = p_refund;
  perform club_event_refund_ends_signup(v_r);
  return jsonb_build_object('refundId', v_r.id, 'creditNoteId', v_note);
end $$;
revoke all on function public.club_event_refund_marked(uuid, uuid, date, text, uuid, text) from public, anon, authenticated;
grant execute on function public.club_event_refund_marked(uuid, uuid, date, text, uuid, text) to service_role;

-- ─── 10 · Cancel a paid event, and put it back (ruling 9; 4A rulings 1, 4, 8) ─────────────────────────────────────────
-- One press: every sign-up still coming is answered by its money. Paid by card or bank: a refund opened (the code asks Stripe;
-- the sign-up ends when Stripe accepts). Paid to the club: Refund by hand (the sign-up stands until marked refunded). A bank
-- debit still clearing: waiting (refunded once it clears). Held, unpaid: the hold ends and the sign-up with it. A payment taken
-- back: the sign-up ends, nothing to refund. A family still on Stripe's page is left to its landing (late: refunded by us).
-- Then the event reads cancelled (the money guard lets it, every paid one having its refund). Returns each sign-up's outcome
-- for the code's refunds and emails. Errors: ES043 already cancelled.
create or replace function public.club_event_paid_cancel(p_org uuid, p_event uuid, p_actor uuid, p_actor_name text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare v_event public.club_events%rowtype; v_s record; v_m public.club_event_payments%rowtype; v_r public.club_event_refunds%rowtype;
  v_out jsonb := '[]'::jsonb; v_kind text;
begin
  if p_actor_name is null or char_length(btrim(p_actor_name)) = 0 then raise exception 'club_event_paid_cancel: who'; end if;
  select * into v_event from club_events e where e.id = p_event and e.org_id = p_org for update;
  if not found then raise exception using errcode = 'ES003', message = 'club_event_gone'; end if;
  if v_event.cancelled_at is not null then raise exception using errcode = 'ES043', message = 'club_event_already_cancelled'; end if;
  for v_s in select s.id, s.state from club_event_signups s where s.event_id = p_event and s.state = 'coming' order by s.created_at, s.id for update loop
    select * into v_m from club_event_payments m where m.signup_id = v_s.id for update;
    if not found then continue; end if;
    v_kind := null; v_r := null;
    if v_m.state = 'held' and v_m.rail is not null then
      continue; -- still on Stripe's page: its landing answers (a late payment, refunded in full)
    elsif v_m.state = 'held' then
      update club_event_payments set state = 'ended', ended_at = now(), ended_by = 'club', updated_at = now() where id = v_m.id;
      update club_event_signups set state = 'ended', ended_at = now(), updated_at = now() where id = v_s.id;
      v_kind := 'held';
    elsif v_m.state = 'paid' and v_m.reversed_at is not null and v_m.received_again_at is null then
      update club_event_signups set state = 'ended', ended_at = now(), updated_at = now() where id = v_s.id;
      v_kind := 'taken_back';
    elsif v_m.state in ('paid', 'clearing') then
      select * into v_r from club_event_refunds r where r.payment_id = v_m.id and r.reason in ('cancel', 'take_off') and r.status <> 'void';
      if not found then v_r := club_event_refund_open(v_m, 'cancel', p_actor, p_actor_name); end if;
      v_kind := case v_r.status when 'waiting' then 'clearing' when 'by_hand' then 'by_hand' else 'online' end;
    else
      continue;
    end if;
    v_out := v_out || jsonb_build_array(jsonb_build_object('signupId', v_s.id, 'paymentId', v_m.id, 'kind', v_kind,
      'refundId', v_r.id, 'status', v_r.status, 'rail', v_r.rail, 'amountCents', coalesce(v_r.amount_cents, 0)));
  end loop;
  update club_events set cancelled_at = now(), updated_at = now() where id = p_event;
  return jsonb_build_object('signups', v_out);
end $$;
revoke all on function public.club_event_paid_cancel(uuid, uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.club_event_paid_cancel(uuid, uuid, uuid, text) to service_role;

-- Put it back: sign-ups reopen; a sign-up whose money went back (or whose hold the cancel ended) stays ended with no email
-- (ruling 9, 4A-8); a standing paid one keeps its money — its Refund by hand row, or its waiting debit's, is voided — and is
-- told no refund is coming. Returns the standing sign-ups for the code's emails. Errors: ES044 not cancelled.
create or replace function public.club_event_put_back(p_org uuid, p_event uuid)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare v_event public.club_events%rowtype; v_out jsonb := '[]'::jsonb; v_s record;
begin
  select * into v_event from club_events e where e.id = p_event and e.org_id = p_org for update;
  if not found then raise exception using errcode = 'ES003', message = 'club_event_gone'; end if;
  if v_event.cancelled_at is null then raise exception using errcode = 'ES044', message = 'club_event_not_cancelled'; end if;
  for v_s in select s.id, m.id as payment_id, m.state as money
               from club_event_signups s left join club_event_payments m on m.signup_id = s.id
              where s.event_id = p_event and s.state = 'coming' order by s.created_at, s.id for update of s loop
    update club_event_refunds r set status = 'void', voided_at = now()
     where r.payment_id = v_s.payment_id and r.reason = 'cancel'
       -- ▶ /legal S1, /review: a refund Stripe was never asked (the sweep would ask after the event is back on) is void too.
       and (r.status in ('by_hand', 'waiting') or (r.status = 'pending' and r.stripe_refund_id is null));
    v_out := v_out || jsonb_build_array(jsonb_build_object('signupId', v_s.id, 'paid', v_s.money in ('paid', 'clearing')));
  end loop;
  update club_events set cancelled_at = null, updated_at = now() where id = p_event;
  return jsonb_build_object('signups', v_out);
end $$;
revoke all on function public.club_event_put_back(uuid, uuid) from public, anon, authenticated;
grant execute on function public.club_event_put_back(uuid, uuid) to service_role;

-- ─── 11 · A refund the club makes in its own Stripe dashboard (ruling 4A-3; /accounting 4A §4) ─────────────────────────
-- Booked, never silent. The whole charge (what is left of it): the sign-up ends and its spots go back, with its credit note; a
-- part: booked tickets first and flagged (its credit note and who came off are 4B's Ask to withdraw). Nothing is booked on a
-- payment taken back, one the club is already refunding here, or our own late refund's: answered for the club's notice.
-- Returns {refundId, whole, booked} or {booked: false, why}.
create or replace function public.club_event_refund_from_stripe(p_online_payment uuid, p_stripe_refund text, p_amount_cents integer, p_status text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare v_op public.online_payments%rowtype; v_m public.club_event_payments%rowtype; v_r public.club_event_refunds%rowtype;
  v_charge int; v_left int;
begin
  if p_status not in ('pending', 'succeeded', 'failed') then raise exception 'Unknown refund status'; end if;
  select * into v_r from club_event_refunds where stripe_refund_id = p_stripe_refund;
  if found then return jsonb_build_object('refundId', v_r.id, 'whole', v_r.whole, 'known', true); end if;
  select * into v_op from online_payments where id = p_online_payment;
  if not found or v_op.flow <> 'event' then raise exception 'Not a club event payment'; end if;
  select * into v_m from club_event_payments m where m.id = v_op.club_event_payment_id;
  if v_m.event_id is not null then perform 1 from club_events e where e.id = v_m.event_id for update; end if;
  if v_m.signup_id is not null then perform 1 from club_event_signups s where s.id = v_m.signup_id for update; end if;
  select * into v_m from club_event_payments m where m.id = v_op.club_event_payment_id for update;
  perform 1 from online_payments o where o.id = v_op.id for update;
  select * into v_r from club_event_refunds where stripe_refund_id = p_stripe_refund;
  if found then return jsonb_build_object('refundId', v_r.id, 'whole', v_r.whole, 'known', true); end if;
  if p_status = 'failed' then return jsonb_build_object('booked', false, 'why', 'failed'); end if;
  if v_m.state <> 'paid' or v_op.landed_at is null then return jsonb_build_object('booked', false, 'why', 'not_paid'); end if;
  if v_m.reversed_at is not null then return jsonb_build_object('booked', false, 'why', 'taken_back'); end if;
  if exists (select 1 from club_event_refunds r where r.payment_id = v_m.id and r.status <> 'void' and r.reason in ('cancel', 'take_off', 'late_payment')) then
    return jsonb_build_object('booked', false, 'why', 'already_refunding');
  end if;
  v_charge := v_m.total_cents + case when v_m.fee_payer = 'family' then v_m.fee_cents else 0 end;
  select v_charge - coalesce(sum(r.amount_cents), 0) into v_left from club_event_refunds r
   where r.payment_id = v_m.id and r.reason = 'stripe_dashboard' and r.status in ('pending', 'succeeded');
  if p_amount_cents is null or p_amount_cents <= 0 or p_amount_cents > v_left then
    return jsonb_build_object('booked', false, 'why', 'more_than_paid');
  end if;
  insert into club_event_refunds(org_id, payment_id, online_payment_id, reason, rail, amount_cents, status, livemode, stripe_refund_id, whole)
  values (v_m.org_id, v_m.id, v_op.id, 'stripe_dashboard', v_op.rail, p_amount_cents, 'pending', v_op.livemode, p_stripe_refund,
    p_amount_cents = v_left)
  returning * into v_r;
  return jsonb_build_object('refundId', v_r.id, 'whole', v_r.whole, 'known', false);
end $$;
revoke all on function public.club_event_refund_from_stripe(uuid, text, integer, text) from public, anon, authenticated;
grant execute on function public.club_event_refund_from_stripe(uuid, text, integer, text) to service_role;

-- ─── 12 · The shipped steps, with 4A (each an exact copy of its last migration; changes marked ▶ 584) ────────────────

-- Mig 581's money guard: a cancel goes through once every paid sign-up still coming has its refund begun.
create or replace function public.club_events_money_guard()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
declare v_n int;
begin
  if tg_op = 'DELETE' then
    if not exists (select 1 from organizations o where o.id = old.org_id) then return old; end if;
    if exists (select 1 from club_event_payments m where m.event_id = old.id
                and (m.state in ('held', 'clearing', 'paid')
                     or exists (select 1 from club_event_payment_marks k where k.payment_id = m.id)
                     -- money that moved online, even if refunded since (a page that only closed moved none)
                     or exists (select 1 from online_payments o where o.id = m.online_payment_id and o.status not in ('expired', 'returned')))) then
      raise exception using errcode = 'ES021', message = 'club_event_money_has_moved';
    end if;
    update club_event_payments m set contact_name = null, contact_email = null, updated_at = now()
     where m.event_id = old.id and m.contact_email is not null
       and not exists (select 1 from club_event_payment_marks k where k.payment_id = m.id and k.act = 'received');
    return old;
  end if;
  if old.price_kind <> 'free' and new.price_kind = 'free' then
    select count(*)::int into v_n
      from club_event_signup_people p
      join club_event_signups s on s.id = p.signup_id and s.state = 'coming'
      join club_event_payments m on m.signup_id = s.id and m.state in ('held', 'clearing', 'paid')
     where p.event_id = new.id and p.coming;
    if v_n > 0 then raise exception using errcode = 'ES020', message = 'club_event_priced_people_coming', detail = v_n::text; end if;
  end if;
  if old.cancelled_at is null and new.cancelled_at is not null then
    select count(*)::int into v_n
      from club_event_payments m join club_event_signups s on s.id = m.signup_id and s.state = 'coming'
     where m.event_id = new.id and m.state in ('paid', 'clearing')
       and (m.reversed_at is null or m.received_again_at is not null)                              -- ▶ 584
       and not exists (select 1 from club_event_refunds r where r.payment_id = m.id and r.status <> 'void'
                        and r.reason in ('cancel', 'take_off'));                                    -- ▶ 584
    if v_n > 0 then raise exception using errcode = 'ES022', message = 'club_event_paid_signups', detail = v_n::text; end if;
  end if;
  return new;
end $$;
revoke all on function public.club_events_money_guard() from public, anon, authenticated;

-- Mig 581's end of a sign-up.
create or replace function public.club_event_signup_end(p_org uuid, p_signup uuid, p_version integer, p_by text)
returns text language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_s public.club_event_signups%rowtype;
  v_event public.club_events%rowtype;
  v_m public.club_event_payments%rowtype;
begin
  if p_by not in ('family', 'club') then raise exception 'club_event_signup_end: by family or club'; end if;
  select * into v_event from club_events e
   where e.id = (select s.event_id from club_event_signups s where s.id = p_signup and s.org_id = p_org) for update;
  select * into v_s from club_event_signups s where s.id = p_signup and s.org_id = p_org for update;
  if not found or (p_by = 'family' and (v_s.link_version <> p_version or v_s.state <> 'coming'))
     or (p_by = 'club' and v_s.state = 'taken_off') then
    raise exception using errcode = 'ES003', message = 'club_event_signup_gone';
  end if;
  select * into v_m from club_event_payments m where m.signup_id = p_signup for update;
  if found and v_m.state in ('paid', 'clearing') -- ▶ 581
     -- ▶ 584: a payment taken back is the club's to take off, nothing to refund (ruling 4A-9); never the family's.
     and not (p_by = 'club' and v_m.state = 'paid' and v_m.reversed_at is not null and v_m.received_again_at is null) then
    raise exception using errcode = 'ES030', message = 'club_event_paid_signup_stays';
  end if;
  if found and v_m.state = 'held' then
    update club_event_payments set state = 'ended', ended_at = now(), ended_by = p_by, updated_at = now() where id = v_m.id;
  end if;
  if p_by = 'family' then
    if now() >= club_event_family_until(v_event) then
      raise exception using errcode = 'ES004', message = 'club_event_started';
    end if;
    update club_event_signup_people set coming = false, updated_at = now() where signup_id = p_signup and coming;
    if v_s.submission_id is not null then
      delete from club_form_submissions where id = v_s.submission_id;
    end if;
    update club_event_signups set state = 'not_coming', ended_at = now(), updated_at = now() where id = p_signup;
    return 'not_coming';
  end if;
  delete from club_event_signup_people where signup_id = p_signup;
  if v_s.submission_id is not null then
    delete from club_form_submissions where id = v_s.submission_id;
  end if;
  update club_event_payments m set contact_name = null, contact_email = null, updated_at = now()
   where m.signup_id = p_signup and m.contact_email is not null
     and not exists (select 1 from club_event_payment_marks k where k.payment_id = m.id and k.act = 'received')
     and m.state <> 'paid'; -- ▶ 584: the payer stays on any paid record (ruling 1), a card or bank one too
  update club_event_signups
     set state = 'taken_off', contact_name = null, contact_email = null, ended_at = coalesce(ended_at, now()), updated_at = now()
   where id = p_signup;
  return 'taken_off';
end $$;
revoke all on function public.club_event_signup_end(uuid, uuid, integer, text) from public, anon, authenticated;
grant execute on function public.club_event_signup_end(uuid, uuid, integer, text) to service_role;

-- Mig 581's Mark received.
create or replace function public.club_event_payment_received(
  p_org uuid, p_payment uuid, p_on date, p_method text, p_reference text, p_actor uuid, p_actor_name text
) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_m public.club_event_payments%rowtype;
  v_event public.club_events%rowtype;
  v_s public.club_event_signups%rowtype;
  v_want int; v_left int;
  v_ledger uuid; v_cat uuid; v_item uuid; v_line text; v_how text;
  v_income uuid; v_taxline uuid; v_again boolean; -- ▶ 584
begin
  select * into v_m from club_event_payments m where m.id = p_payment and m.org_id = p_org;
  if not found or v_m.event_id is null or v_m.signup_id is null then
    raise exception using errcode = 'ES033', message = 'club_event_signup_ended';
  end if;
  -- ▶ 584: an online payment is Stripe's (ES038), unless it was taken back and the family paid the club another way.
  if v_m.rail is not null and not (v_m.state = 'paid' and v_m.reversed_at is not null and v_m.received_again_at is null) then
    raise exception using errcode = 'ES038', message = 'club_event_paid_online';
  end if;
  select * into v_event from club_events e where e.id = v_m.event_id for update;
  select * into v_s from club_event_signups s where s.id = v_m.signup_id for update;
  select * into v_m from club_event_payments m where m.id = p_payment for update;
  if not found or v_m.event_id is null or v_m.signup_id is null or v_event.id is null or v_s.id is null then
    raise exception using errcode = 'ES033', message = 'club_event_signup_ended';
  end if;
  v_again := v_m.rail is not null and v_m.state = 'paid' and v_m.reversed_at is not null and v_m.received_again_at is null; -- ▶ 584
  if v_m.rail is not null and not v_again then raise exception using errcode = 'ES038', message = 'club_event_paid_online'; end if;
  if v_m.state = 'paid' and not v_again then raise exception using errcode = 'ES035', message = 'club_event_already_received'; end if;
  if v_m.state = 'ended' or v_s.state not in ('coming', 'released') then
    raise exception using errcode = 'ES033', message = 'club_event_signup_ended';
  end if;
  if v_event.cancelled_at is not null then raise exception using errcode = 'ES034', message = 'club_event_cancelled'; end if;
  if p_on is null or p_on > (now() at time zone 'America/Toronto')::date
     or p_method not in ('etransfer', 'cash', 'cheque', 'other') then
    raise exception using errcode = 'ES037', message = 'club_event_payment_refused';
  end if;

  if not v_again and (v_m.state = 'released' or v_m.held_until <= now()) then -- ▶ 584: a taken-back sign-up still holds its spots
    select count(*)::int into v_want from club_event_signup_people p where p.signup_id = v_s.id and p.coming;
    if v_event.signup_spots is not null then
      v_left := v_event.signup_spots - club_event_people_coming(v_event.id);
      if v_want > v_left then
        raise exception using errcode = 'ES032', message = 'club_event_no_spots', detail = greatest(v_left, 0)::text;
      end if;
    end if;
    update club_event_signups set state = 'coming', ended_at = null, updated_at = now() where id = v_s.id;
  end if;

  select w.category_id, w.tickets_item_id into v_cat, v_item from club_event_money_word(p_org) w;
  v_ledger := club_general_ledger(p_org);
  v_line := club_event_line_name(v_m);
  v_how := case p_method when 'etransfer' then 'E-transfer' when 'cash' then 'Cash' when 'cheque' then 'Cheque' else 'Other' end
           || coalesce(' ' || nullif(btrim(p_reference), ''), '');
  if v_m.total_cents - v_m.tax_cents > 0 then
    insert into accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category,
      source_module, source_entity_id, created_by, budget_category_id, budget_item_id, payment_method, notes)
    values (v_ledger, p_on, v_line, (v_m.total_cents - v_m.tax_cents) / 100.0, 'income', 'posted', 'event_tickets',
      'club_event', v_m.id, p_actor, v_cat, v_item, v_how, 'Reference ' || v_m.ref)
    returning id into v_income;
  end if;
  if v_m.tax_cents > 0 then
    insert into accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category,
      source_module, source_entity_id, created_by, payment_method, notes)
    values (v_ledger, p_on, coalesce(v_m.tax_name, 'GST/HST') || ' on ' || v_line, v_m.tax_cents / 100.0, 'income', 'posted',
      'gst_hst_collected', 'club_event', v_m.id, p_actor, v_how, 'Reference ' || v_m.ref)
    returning id into v_taxline;
  end if;
  insert into club_event_payment_marks(org_id, payment_id, act, received_on, method, reference, amount_cents,
    income_entry_id, tax_entry_id, by_user, by_name)
  values (p_org, v_m.id, 'received', p_on, p_method, nullif(btrim(p_reference), ''), v_m.total_cents,
    v_income, v_taxline, p_actor, left(btrim(p_actor_name), 120));
  if v_again then -- ▶ 584: paid again by hand; the reversal stays, the online payment's own day and rail stay
    update club_event_payments set received_again_at = now(), updated_at = now() where id = v_m.id;
  else
    update club_event_payments set state = 'paid', paid_on = p_on, paid_method = p_method, updated_at = now() where id = v_m.id;
  end if;
  return jsonb_build_object('payment_id', v_m.id, 'state', 'paid');
end $$;
revoke all on function public.club_event_payment_received(uuid, uuid, date, text, text, uuid, text) from public, anon, authenticated;
grant execute on function public.club_event_payment_received(uuid, uuid, date, text, text, uuid, text) to service_role;

-- Mig 578's undo of a mistaken Mark received.
create or replace function public.club_event_payment_undo(p_org uuid, p_payment uuid, p_actor uuid, p_actor_name text)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_m public.club_event_payments%rowtype;
  v_mark public.club_event_payment_marks%rowtype;
begin
  select * into v_m from club_event_payments m where m.id = p_payment and m.org_id = p_org;
  if not found then raise exception using errcode = 'ES036', message = 'club_event_not_received'; end if;
  if v_m.event_id is not null then perform 1 from club_events e where e.id = v_m.event_id for update; end if;
  if v_m.signup_id is not null then perform 1 from club_event_signups s where s.id = v_m.signup_id for update; end if;
  select * into v_m from club_event_payments m where m.id = p_payment for update;
  if v_m.state <> 'paid' then raise exception using errcode = 'ES036', message = 'club_event_not_received'; end if;
  -- ▶ 584: an online payment is undone only as its received-again mark; and never once the club began refunding it.
  if v_m.rail is not null and v_m.received_again_at is null then raise exception using errcode = 'ES036', message = 'club_event_not_received'; end if;
  if exists (select 1 from club_event_refunds r where r.payment_id = v_m.id and r.status <> 'void' and r.reason in ('cancel', 'take_off')) then
    raise exception using errcode = 'ES045', message = 'club_event_refund_begun';
  end if;
  select * into v_mark from club_event_payment_marks k
   where k.payment_id = p_payment and k.act = 'received'
     and not exists (select 1 from club_event_payment_marks u where u.undoes_mark_id = k.id)
   order by k.at desc limit 1;
  update accounting_entries set status = 'void', void_reason = 'Marked received by mistake', voided_by = p_actor,
         voided_at = now(), updated_at = now()
   where id in (v_mark.income_entry_id, v_mark.tax_entry_id) and status <> 'void';
  insert into club_event_payment_marks(org_id, payment_id, act, undoes_mark_id, by_user, by_name)
  values (p_org, p_payment, 'undone', v_mark.id, p_actor, left(btrim(p_actor_name), 120));
  if v_m.rail is not null then -- ▶ 584: back to "taken back"
    update club_event_payments set received_again_at = null, updated_at = now() where id = p_payment;
    return jsonb_build_object('payment_id', p_payment, 'state', 'paid');
  end if;
  update club_event_payments set state = 'held', paid_on = null, paid_method = null, release_emailed_at = null, updated_at = now() where id = p_payment;
  return jsonb_build_object('payment_id', p_payment, 'state', 'held');
end $$;
revoke all on function public.club_event_payment_undo(uuid, uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.club_event_payment_undo(uuid, uuid, uuid, text) to service_role;

-- Mig 581's landing.
create or replace function public.club_event_online_land(
  p_online_payment uuid, p_paid_at timestamptz, p_payment_intent text, p_charge text, p_brand text, p_last4 text
) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_op public.online_payments%rowtype; v_m public.club_event_payments%rowtype; v_event public.club_events%rowtype;
  v_s public.club_event_signups%rowtype; v_day date; v_ledger uuid; v_cat uuid; v_item uuid; v_line text; v_method text;
  v_charge int; v_tickets uuid; v_feeline uuid; v_taxline uuid; v_cost uuid; v_receipt bigint; v_late text; v_refund uuid; v_sub uuid; v_wait uuid; -- ▶ 584
begin
  select * into v_op from online_payments where id = p_online_payment;
  if not found or v_op.flow <> 'event' then raise exception 'Not a club event payment'; end if;
  if v_op.landed_at is not null then return jsonb_build_object('already', true, 'paymentId', v_op.club_event_payment_id); end if;
  select * into v_m from club_event_payments m where m.id = v_op.club_event_payment_id;
  -- Lock order: event → sign-up → record → payment.
  if v_m.event_id is not null then select * into v_event from club_events e where e.id = v_m.event_id for update; end if;
  if v_m.signup_id is not null then select * into v_s from club_event_signups s where s.id = v_m.signup_id for update; end if;
  select * into v_m from club_event_payments m where m.id = v_op.club_event_payment_id for update;
  select * into v_op from online_payments where id = p_online_payment for update;
  if v_op.landed_at is not null then return jsonb_build_object('already', true, 'paymentId', v_m.id); end if;
  select r.id into v_refund from club_event_refunds r where r.online_payment_id = v_op.id and r.reason = 'late_payment';
  if v_refund is not null then return jsonb_build_object('already', true, 'late', true, 'refundId', v_refund, 'paymentId', v_m.id); end if;

  v_charge := round(v_op.total_amount * 100)::int;
  -- ▶ 584: the club's cancel is waiting on this debit (ruling 4A-4): it lands, then the club's refund is made (our fee kept).
  select r.id into v_wait from club_event_refunds r where r.payment_id = v_m.id and r.reason = 'cancel' and r.status = 'waiting';
  v_late := case
    when v_event.id is null or v_s.id is null then 'gone'
    when v_event.cancelled_at is not null and v_wait is null then 'cancelled' -- ▶ 584
    when v_m.state = 'clearing' then null
    when v_m.state = 'held' and v_s.state = 'coming' and club_event_online_in_time(v_m, v_event, p_paid_at) then null
    else 'released' end;

  if v_late is not null then
    perform set_config('flhq.online_payment_write', 'on', true);
    update online_payments set status = 'paid', paid_at = coalesce(paid_at, p_paid_at),
      paid_on = coalesce(paid_on, (p_paid_at at time zone 'America/Toronto')::date),
      stripe_payment_intent_id = coalesce(p_payment_intent, stripe_payment_intent_id),
      stripe_charge_id = coalesce(p_charge, stripe_charge_id), card_brand = coalesce(p_brand, card_brand),
      card_last4 = coalesce(p_last4, card_last4), land_error = 'late_payment: ' || v_late,
      -- A paid row carries its number (online_payments_paid_chk), as online_payment_land_failed gives one; it never lands.
      receipt_no = coalesce(receipt_no, nextval('online_payment_receipt_seq')), updated_at = now()
    where id = v_op.id;
    perform set_config('flhq.online_payment_write', 'off', true);
    if v_m.state in ('held', 'clearing') then
      update club_event_payments set state = 'ended', ended_at = now(), ended_by = 'unpaid', contact_name = null, contact_email = null,
             updated_at = now() where id = v_m.id;
      if v_s.id is not null then
        v_sub := v_s.submission_id;
        delete from club_event_signups where id = v_s.id;
        if v_sub is not null then delete from club_form_submissions where id = v_sub; end if;
      end if;
    end if;
    insert into club_event_refunds(org_id, payment_id, online_payment_id, reason, amount_cents, livemode)
    values (v_op.org_id, v_m.id, v_op.id, 'late_payment', v_charge, v_op.livemode)
    returning id into v_refund;
    return jsonb_build_object('already', false, 'late', true, 'why', v_late, 'refundId', v_refund, 'paymentId', v_m.id);
  end if;

  v_day := club_sponsor_book_day(v_op.org_id, (p_paid_at at time zone 'America/Toronto')::date);
  v_ledger := club_general_ledger(v_op.org_id);
  select w.category_id, w.tickets_item_id into v_cat, v_item from club_event_money_word(v_op.org_id) w;
  v_line := club_event_line_name(v_m);
  v_method := case when v_op.rail = 'bank_debit' then 'online_bank' else 'online_card' end;
  -- The passed-on fee is income only when it carries the club's tax (/accounting Q2: "fee lines appear only when they carry
  -- tax or the club bears the cost"); otherwise the club books what it keeps, as house league does.
  if v_m.total_cents - v_m.tax_cents > 0 then
    insert into accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category,
      source_module, source_entity_id, created_by, budget_category_id, budget_item_id, payment_method, notes)
    values (v_ledger, v_day, v_line, (v_m.total_cents - v_m.tax_cents) / 100.0, 'income', 'posted', 'event_tickets',
      'club_event', v_m.id, null, v_cat, v_item, v_method, 'Reference ' || v_m.ref)
    returning id into v_tickets;
  end if;
  if v_m.fee_tax_cents > 0 and v_m.fee_cents - v_m.fee_tax_cents > 0 then
    insert into accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category,
      source_module, source_entity_id, created_by, budget_category_id, budget_item_id, payment_method, notes)
    values (v_ledger, v_day, 'Processing fee charged · ' || v_line, (v_m.fee_cents - v_m.fee_tax_cents) / 100.0, 'income', 'posted',
      'event_tickets', 'club_event', v_m.id, null, v_cat, v_item, v_method, 'Reference ' || v_m.ref)
    returning id into v_feeline;
  end if;
  if v_m.tax_cents + v_m.fee_tax_cents > 0 then
    insert into accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category,
      source_module, source_entity_id, created_by, payment_method, notes)
    values (v_ledger, v_day, coalesce(v_m.tax_name, 'GST/HST') || ' on ' || v_line, (v_m.tax_cents + v_m.fee_tax_cents) / 100.0,
      'income', 'posted', 'gst_hst_collected', 'club_event', v_m.id, null, v_method, 'Reference ' || v_m.ref)
    returning id into v_taxline;
  end if;
  if v_m.fee_cents > 0 and (v_m.fee_payer = 'club' or v_m.fee_tax_cents > 0) then
    v_cost := club_event_cost_out(v_op.org_id, v_m.id, v_day, 'Payment processing · ' || v_line, v_m.fee_cents / 100.0, v_method);
  end if;

  update club_event_payments set state = 'paid', paid_on = v_day, paid_method = v_op.rail,
         tickets_entry_id = v_tickets, fee_entry_id = v_feeline, tax_entry_id = v_taxline, cost_entry_id = v_cost,
         updated_at = now() where id = v_m.id;
  v_receipt := coalesce(v_op.receipt_no, nextval('online_payment_receipt_seq'));
  perform set_config('flhq.online_payment_write', 'on', true);
  update online_payments set status = 'paid', paid_at = p_paid_at, paid_on = v_day, landed_at = now(), land_error = null,
    stripe_payment_intent_id = coalesce(p_payment_intent, stripe_payment_intent_id),
    stripe_charge_id = coalesce(p_charge, stripe_charge_id), card_brand = coalesce(p_brand, card_brand),
    card_last4 = coalesce(p_last4, card_last4), receipt_no = v_receipt, processing_cost_entry_id = v_cost, updated_at = now()
  where id = v_op.id;
  perform set_config('flhq.online_payment_write', 'off', true);
  if v_wait is not null then -- ▶ 584: now the code makes it
    update club_event_refunds set status = 'pending' where id = v_wait and status = 'waiting';
  end if;
  return jsonb_build_object('already', false, 'late', false, 'paymentId', v_m.id, 'clubRefundId', v_wait);
end $$;
revoke all on function public.club_event_online_land(uuid, timestamptz, text, text, text, text) from public, anon, authenticated;
grant execute on function public.club_event_online_land(uuid, timestamptz, text, text, text, text) to service_role;

-- Mig 581's debit returned before it settled.
create or replace function public.club_event_online_returned(p_online_payment uuid)
returns boolean language plpgsql security definer set search_path = public, pg_temp as $$
declare v_op public.online_payments%rowtype; v_m public.club_event_payments%rowtype;
begin
  select * into v_op from online_payments where id = p_online_payment;
  if not found or v_op.flow <> 'event' then raise exception 'Not a club event payment'; end if;
  select * into v_m from club_event_payments m where m.id = v_op.club_event_payment_id;
  if v_m.event_id is not null then perform 1 from club_events e where e.id = v_m.event_id for update; end if;
  if v_m.signup_id is not null then perform 1 from club_event_signups s where s.id = v_m.signup_id for update; end if;
  select * into v_m from club_event_payments m where m.id = v_op.club_event_payment_id for update;
  if v_m.state not in ('held', 'clearing') then return false; end if;
  update club_event_refunds set status = 'void', voided_at = now() where payment_id = v_m.id and status = 'waiting'; -- ▶ 584
  update club_event_signups s set state = 'released', ended_at = now(), updated_at = now() where s.id = v_m.signup_id and s.state = 'coming';
  update club_event_payments set state = 'released', released_at = now(), release_emailed_at = now(), updated_at = now() where id = v_m.id;
  return true;
end $$;
revoke all on function public.club_event_online_returned(uuid) from public, anon, authenticated;
grant execute on function public.club_event_online_returned(uuid) to service_role;

-- Mig 581's reversal (shared payment code live today: only the event arm changes).
CREATE OR REPLACE FUNCTION public.online_payment_reverse(p_online_payment uuid, p_dispute text, p_reason text, p_detail text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_op public.online_payments%ROWTYPE; v_today date := (now() AT TIME ZONE 'America/Toronto')::date;
  v_it public.online_payment_items%ROWTYPE; v_row public.tournament_team_payments%ROWTYPE;
  v_entry uuid; v_refusal text; v_children jsonb := '[]'::jsonb; v_refresh jsonb; v_left numeric(12,2);
  v_card boolean; v_method text; v_taken numeric(12,2) := 0;
  v_fee_left numeric(12,2); v_fee_entry uuid; -- ▶ 501
  v_m public.club_event_payments%ROWTYPE; v_in numeric(12,2); v_tax numeric(12,2); v_taxline uuid; v_cat uuid; v_item uuid; v_ledger uuid; -- ▶ 581
BEGIN
  IF p_reason IS NOT NULL AND p_reason NOT IN ('insufficient_funds', 'account_closed', 'invalid_account', 'not_authorized') THEN
    RAISE EXCEPTION 'Invalid return reason';
  END IF;
  SELECT * INTO v_op FROM online_payments WHERE id = p_online_payment;
  IF NOT FOUND THEN RAISE EXCEPTION 'Online payment not found'; END IF;
  v_card := v_op.rail = 'card'; -- ▶ 390
  IF v_card AND p_dispute IS NULL THEN RAISE EXCEPTION 'A card payment is reversed only by a lost dispute.'; END IF;
  v_method := CASE WHEN v_card THEN 'online_card' ELSE 'online_bank' END;
  -- ▶ 388: once per dispute, whatever the payment reads now.
  IF v_op.status = 'reversed' OR (p_dispute IS NOT NULL AND EXISTS (SELECT 1 FROM online_payments o WHERE o.stripe_dispute_id = p_dispute)) THEN
    RETURN jsonb_build_object('already', true);
  END IF;
  IF v_op.landed_at IS NULL OR v_op.status NOT IN ('paid', 'partly_refunded', 'refunded') THEN
    RAISE EXCEPTION 'This payment never landed, so there is nothing to reverse.';
  END IF;

  -- Lock order: tournament → team (or season → registrations, or the event record) → payment.
  IF v_op.tournament_id IS NOT NULL THEN PERFORM 1 FROM tournaments WHERE id = v_op.tournament_id FOR NO KEY UPDATE; END IF; -- ▶ 391
  IF v_op.team_id IS NOT NULL THEN PERFORM 1 FROM teams WHERE id = v_op.team_id FOR UPDATE; END IF;
  IF v_op.season_id IS NOT NULL THEN
    PERFORM 1 FROM league_seasons s WHERE s.id = v_op.season_id FOR NO KEY UPDATE;
    PERFORM 1 FROM league_registrations r
     WHERE r.id IN (SELECT i.registration_id FROM online_payment_items i WHERE i.online_payment_id = v_op.id)
     ORDER BY r.id FOR UPDATE;
  END IF;
  IF v_op.club_event_payment_id IS NOT NULL THEN -- ▶ 581
    SELECT * INTO v_m FROM club_event_payments m WHERE m.id = v_op.club_event_payment_id FOR UPDATE;
  END IF;
  SELECT * INTO v_op FROM online_payments WHERE id = p_online_payment FOR UPDATE;
  IF v_op.status = 'reversed' THEN RETURN jsonb_build_object('already', true); END IF;

  PERFORM set_config('flhq.online_payment_write', 'on', true);
  IF v_op.flow = 'league_signup' THEN
    FOR v_it IN SELECT * FROM online_payment_items i WHERE i.online_payment_id = v_op.id AND i.entry_id IS NOT NULL
                 AND i.registration_id IS NOT NULL ORDER BY i.created_at, i.id LOOP
      SELECT v_it.amount - coalesce(sum(r.amount - r.fee_refunded), 0) INTO v_left
        FROM online_payment_refunds r
       WHERE r.online_payment_item_id = v_it.id AND (r.booked_at IS NOT NULL OR r.status = 'succeeded');
      IF v_left > 0 THEN
        SELECT m.entry, m.refusal INTO v_entry, v_refusal
          FROM club_league_money(v_op.org_id, v_op.season_id, v_it.registration_id, 'reverse', v_left, v_today,
                                 v_method, NULL, NULL) m;
        IF v_refusal IS NOT NULL THEN RAISE EXCEPTION 'The returned line was refused (%).', v_refusal; END IF;
        v_children := v_children || jsonb_build_array(jsonb_build_object('registrationId', v_it.registration_id,
          'amount', v_left, 'entryId', v_entry, 'description', v_it.description));
        v_taken := v_taken + v_left;
      END IF;
    END LOOP;
  ELSIF v_op.flow = 'event' THEN                                                        -- ▶ 581
    IF v_m.id IS NOT NULL AND v_m.state = 'paid' AND v_m.reversed_at IS NULL
       -- ▶ 584: not a payment the club already refunded in full (its refund's lines took the money back once)
       AND NOT EXISTS (SELECT 1 FROM club_event_refunds r WHERE r.payment_id = v_m.id AND r.status = 'succeeded' AND r.whole
                         AND r.reason IN ('cancel', 'take_off', 'stripe_dashboard')) THEN
      SELECT coalesce(sum(e.amount), 0) INTO v_in FROM accounting_entries e
       WHERE e.id IN (v_m.tickets_entry_id, v_m.fee_entry_id) AND e.status = 'posted';
      SELECT coalesce(sum(e.amount), 0) INTO v_tax FROM accounting_entries e WHERE e.id = v_m.tax_entry_id AND e.status = 'posted';
      v_ledger := club_general_ledger(v_m.org_id);
      SELECT w.category_id, w.tickets_item_id INTO v_cat, v_item FROM club_event_money_word(v_m.org_id) w;
      IF v_in > 0 THEN
        INSERT INTO accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category,
          source_module, source_entity_id, created_by, budget_category_id, budget_item_id, payment_method, notes)
        VALUES (v_ledger, v_today, (CASE WHEN v_card THEN 'Dispute lost · ' ELSE 'Returned by the bank · ' END) || club_event_line_name(v_m),
          v_in, 'expense', 'posted', 'event_tickets', 'club_event', v_m.id, NULL, v_cat, v_item, v_method, 'Reference ' || v_m.ref)
        RETURNING id INTO v_entry;
      END IF;
      IF v_tax > 0 THEN
        INSERT INTO accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category,
          source_module, source_entity_id, created_by, payment_method, notes)
        VALUES (v_ledger, v_today, coalesce(v_m.tax_name, 'GST/HST') || ' back · ' || club_event_line_name(v_m), v_tax, 'expense',
          'posted', 'gst_hst_collected', 'club_event', v_m.id, NULL, v_method, 'Reference ' || v_m.ref)
        RETURNING id INTO v_taxline;
      END IF;
      UPDATE club_event_payments SET reversed_at = now(), reversal_entry_ids = array_remove(ARRAY[v_entry, v_taxline], NULL),
             updated_at = now() WHERE id = v_m.id;
      v_taken := v_in + v_tax;
    END IF;
  ELSE
    SELECT * INTO v_row FROM tournament_team_payments WHERE online_payment_id = v_op.id FOR UPDATE;
    IF FOUND AND v_row.status IN ('posted', 'refunded') THEN
      v_left := CASE WHEN v_row.status = 'refunded' THEN 0 ELSE v_row.amount - v_row.refunded_amount END;
      UPDATE tournament_team_payments SET status = 'reversed', updated_at = now() WHERE id = v_row.id;
      IF v_left > 0 AND v_row.entry_id IS NOT NULL AND v_op.tournament_id IS NOT NULL THEN
        v_entry := online_payment_post_out(v_op.tournament_id, 'Returned by the bank', v_today,
          CASE WHEN v_card THEN 'Dispute lost · receipt ' || v_op.receipt_no                       -- ▶ 390
               ELSE 'Returned by the bank · ' || v_op.description END, v_left, v_op.id, NULL, v_method);
      END IF;
      v_taken := greatest(v_left, 0);
    END IF;
    IF v_op.team_id IS NOT NULL THEN v_refresh := team_payments_refresh(v_op.team_id, NULL, 'live', NULL); END IF;
  END IF;
  -- ▶ 501 (f): the family's fee went back with the payment; Stripe and we keep our parts, so it is the club's cost.
  IF v_taken > 0 AND v_op.fee_payer = 'family' AND v_op.fee_amount > 0 AND v_op.processing_cost_entry_id IS NULL
     AND v_op.reversal_fee_entry_id IS NULL AND online_payment_stripe_owned(v_op.stripe_account_id) THEN
    SELECT v_op.fee_amount - coalesce(sum(r.fee_refunded), 0) INTO v_fee_left
      FROM online_payment_refunds r
     WHERE r.online_payment_id = v_op.id AND (r.booked_at IS NOT NULL OR r.status = 'succeeded');
    IF v_fee_left > 0 THEN
      v_fee_entry := online_payment_cost_out(v_op.id, v_today, 'Payment processing · ' || v_op.description, v_fee_left);
    END IF;
  END IF;
  UPDATE online_payments SET status = 'reversed', reversed_at = now(), stripe_dispute_id = p_dispute,
    return_reason = p_reason, return_detail = left(nullif(btrim(coalesce(p_detail, '')), ''), 200),
    reversal_fee_entry_id = coalesce(v_fee_entry, reversal_fee_entry_id), -- ▶ 501
    updated_at = now()
  WHERE id = v_op.id;
  PERFORM set_config('flhq.online_payment_write', 'off', true);
  RETURN coalesce(v_refresh, '{}'::jsonb) || jsonb_build_object('already', false, 'flow', v_op.flow,
    'children', v_children, 'teamId', v_op.team_id, 'entryId', v_entry, 'taken', v_taken,
    'feeEntryId', v_fee_entry); -- ▶ 501
END $$;
REVOKE ALL ON FUNCTION public.online_payment_reverse(uuid, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.online_payment_reverse(uuid, text, text, text) TO service_role;

-- Mig 534's dispute (shared payment code live today: every other flow reads exactly as before).
CREATE OR REPLACE FUNCTION public.online_payment_dispute_apply(
  p_online_payment uuid, p_dispute text, p_status text, p_reason text, p_amount numeric, p_held numeric,
  p_due_by timestamptz, p_answered boolean, p_stripe_fee numeric, p_fee_paid_from text, p_livemode boolean,
  p_opened_at timestamptz
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_op public.online_payments%ROWTYPE; v_d public.online_payment_disputes%ROWTYPE; v_prev text; v_created boolean := false;
  v_rev jsonb; v_lost_now boolean := false; v_won_back boolean := false; v_today date := (now() AT TIME ZONE 'America/Toronto')::date;
  v_child jsonb; v_entry uuid; v_refusal text; v_back jsonb := '[]'::jsonb; v_refused jsonb := '[]'::jsonb;
  v_row public.tournament_team_payments%ROWTYPE; v_amt numeric(12,2); v_put numeric(12,2); v_closed timestamptz;
  v_stale boolean := false; v_fee numeric; v_paid numeric; v_over numeric(12,2) := 0; v_owed numeric; v_refunded numeric(12,2);
  v_reg public.league_registrations%ROWTYPE; v_lost_entry uuid;
BEGIN
  IF p_status NOT IN ('warning_needs_response', 'warning_under_review', 'warning_closed', 'needs_response', 'under_review',
                      'won', 'lost', 'prevented') THEN RAISE EXCEPTION 'Unknown dispute status'; END IF;
  IF p_fee_paid_from IS NOT NULL AND p_fee_paid_from NOT IN ('club', 'platform') THEN RAISE EXCEPTION 'Unknown fee payer'; END IF;
  SELECT * INTO v_op FROM online_payments WHERE id = p_online_payment;
  IF NOT FOUND THEN RAISE EXCEPTION 'Online payment not found'; END IF;
  IF p_livemode IS DISTINCT FROM v_op.livemode THEN RAISE EXCEPTION 'The dispute and the payment are in different modes.'; END IF;

  -- Lock order, as every money writer takes it: tournament (its book) → team (or season → registrations by id) → the
  -- payment → the dispute last. ▶ 391: the tournament row is held FOR NO KEY UPDATE, which a payment row's foreign key
  -- (FOR KEY SHARE) never waits on, so a landing or Mark paid holding the team on a club whose book is off cannot deadlock
  -- with this; the book's own word (club_tournament_fee_word, FOR UPDATE) still comes first when the book is on.
  IF v_op.tournament_id IS NOT NULL THEN
    IF tournament_fee_book_on(v_op.tournament_id) THEN PERFORM 1 FROM club_tournament_fee_word(v_op.tournament_id); END IF;
    PERFORM 1 FROM tournaments WHERE id = v_op.tournament_id FOR NO KEY UPDATE;
  END IF;
  IF v_op.team_id IS NOT NULL THEN PERFORM 1 FROM teams WHERE id = v_op.team_id FOR UPDATE; END IF;
  IF v_op.season_id IS NOT NULL THEN
    PERFORM 1 FROM league_seasons s WHERE s.id = v_op.season_id FOR NO KEY UPDATE;
    PERFORM 1 FROM league_registrations r
     WHERE r.id IN (SELECT i.registration_id FROM online_payment_items i WHERE i.online_payment_id = v_op.id)
     ORDER BY r.id FOR UPDATE;
  END IF;
  -- ▶ 532: a sponsorship's deal comes before its payment (every sponsor money writer takes them in that order).
  IF v_op.sponsor_deal_id IS NOT NULL THEN PERFORM 1 FROM club_sponsor_deals WHERE id = v_op.sponsor_deal_id FOR UPDATE; END IF;
  -- ▶ 584: a club event's record before its payment, the order every event money writer takes (mig 581's land, cost and
  -- reversal); a lost dispute racing the Stripe-fee booking no longer deadlocks.
  IF v_op.club_event_payment_id IS NOT NULL THEN PERFORM 1 FROM club_event_payments m WHERE m.id = v_op.club_event_payment_id FOR UPDATE; END IF;
  SELECT * INTO v_op FROM online_payments WHERE id = p_online_payment FOR UPDATE;

  v_closed := CASE WHEN p_status IN ('won', 'lost', 'warning_closed', 'prevented') THEN now() END;
  INSERT INTO online_payment_disputes(org_id, online_payment_id, stripe_dispute_id, status, reason, amount, held, due_by,
    answered, answered_at, stripe_fee, fee_paid_from, livemode, opened_at, closed_at)
  VALUES (v_op.org_id, v_op.id, p_dispute, p_status, left(p_reason, 60), p_amount, greatest(coalesce(p_held, 0), 0),
    p_due_by, coalesce(p_answered, false), CASE WHEN p_answered THEN now() END, p_stripe_fee, p_fee_paid_from,
    coalesce(p_livemode, false), coalesce(p_opened_at, now()), v_closed)
  ON CONFLICT (stripe_dispute_id) DO NOTHING
  RETURNING * INTO v_d;
  v_created := FOUND;
  IF NOT v_created THEN
    SELECT * INTO v_d FROM online_payment_disputes WHERE stripe_dispute_id = p_dispute FOR UPDATE;
    IF v_d.online_payment_id <> v_op.id THEN RAISE EXCEPTION 'This dispute belongs to another payment.'; END IF;
    v_prev := v_d.status;
    -- ▶ 391: a stale read changes nothing (review). Won is final; a lost dispute moves only to won (Stripe's late win); a
    -- closed inquiry or a prevented dispute stays closed; any decided one ignores an open read. A stale read touches only
    -- `read_at`, so the held amount, the due date and the reason never slide back either.
    v_stale := (v_prev = 'won' AND p_status <> 'won')
            OR (v_prev = 'lost' AND p_status NOT IN ('lost', 'won'))
            OR (v_prev IN ('warning_closed', 'prevented') AND p_status <> v_prev)
            -- ▶ 396: an open read behind the stored open status (a slow `needs_response` after `under_review`). Stripe moves
            -- an open dispute forward only: inquiry asked → answered → escalated to a chargeback → answered.
            OR coalesce(array_position(ARRAY['warning_needs_response', 'warning_under_review', 'needs_response', 'under_review'], p_status)
                < array_position(ARRAY['warning_needs_response', 'warning_under_review', 'needs_response', 'under_review'], v_prev), false);
    IF v_stale THEN
      UPDATE online_payment_disputes SET read_at = now() WHERE id = v_d.id RETURNING * INTO v_d;
    ELSE
      UPDATE online_payment_disputes SET status = p_status, reason = coalesce(left(p_reason, 60), reason), amount = p_amount,
        held = greatest(coalesce(p_held, held), 0), due_by = coalesce(p_due_by, due_by),
        answered = answered OR coalesce(p_answered, false),
        answered_at = CASE WHEN answered_at IS NULL AND coalesce(p_answered, false) THEN now() ELSE answered_at END,
        stripe_fee = coalesce(p_stripe_fee, stripe_fee), fee_paid_from = coalesce(p_fee_paid_from, fee_paid_from),
        closed_at = CASE WHEN v_closed IS NULL THEN NULL ELSE coalesce(closed_at, v_closed) END,
        read_at = now(), updated_at = now()
      WHERE id = v_d.id RETURNING * INTO v_d;
    END IF;
  END IF;

  -- A card dispute lost: the money is out of the book, once. (A bank debit's loss is 12c's, at `created`.) A payment that
  -- never landed in a record has no line to take back; the caller holds an unlanded one for Stripe to redeliver. Known,
  -- not built (reviews 2026-10-27, as 12c's /review ruled for a reversed debit): the line is what is STILL received from
  -- the payment — a payment refunded first, a family-paid processing fee and a dispute for part of a payment are not
  -- booked past it; the dispute row keeps Stripe's own amount.
  IF v_op.rail = 'card' AND v_d.status = 'lost' AND v_d.lost_booked_at IS NULL AND v_op.landed_at IS NOT NULL THEN
    -- ▶ 391: the cardholder's raw reason never reaches return_detail (a screen may print it; "fraud" never is).
    -- ▶ 532: a sponsorship's loss is its own books (no credit note; the deal owes again).
    v_rev := CASE WHEN v_op.flow = 'sponsorship' THEN club_sponsor_card_dispute_lost(v_op.id, p_amount)
      ELSE online_payment_reverse(v_op.id, p_dispute, NULL, NULL) END;
    IF NOT coalesce((v_rev ->> 'already')::boolean, false) THEN
      UPDATE online_payment_disputes SET lost_booked_at = now(),
        taken_back = jsonb_build_object('amount', v_rev -> 'taken', 'entryId', v_rev -> 'entryId', 'children', v_rev -> 'children'),
        updated_at = now()
      WHERE id = v_d.id RETURNING * INTO v_d;
      v_lost_now := true;
    END IF;
  END IF;

  -- ▶ 391: won after it was lost goes back to plain paid (words §1.2): the SAME payment is restored — the team's row
  -- posted again, each child received again — and the book gets a "Dispute won" line beside the "Dispute lost" one
  -- (nothing deleted). What the team or child paid again another way meanwhile is extra, flagged for the refund door.
  IF v_op.rail = 'card' AND v_d.status = 'won' AND v_d.lost_booked_at IS NOT NULL AND v_d.won_back_at IS NULL THEN
    PERFORM set_config('flhq.online_payment_write', 'on', true);
    PERFORM set_config('flhq.dispute_won', 'on', true);
    v_lost_entry := nullif(v_d.taken_back ->> 'entryId', '')::uuid;
    IF v_op.flow = 'sponsorship' THEN
      -- ▶ 532: two lines beside the loss, the deal Paid again when the money covers the invoice.
      v_rev := club_sponsor_card_dispute_won(v_op.id);
      v_back := coalesce(v_rev -> 'back', '[]'::jsonb);
    ELSIF v_op.flow = 'league_signup' THEN
      FOR v_child IN SELECT * FROM jsonb_array_elements(coalesce(v_d.taken_back -> 'children', '[]'::jsonb)) LOOP
        v_amt := (v_child ->> 'amount')::numeric;
        SELECT * INTO v_reg FROM league_registrations WHERE id = (v_child ->> 'registrationId')::uuid;
        -- What the child still owes now; the put-back is at most that, and the rest is extra (paid again another way).
        v_owed := greatest(coalesce(v_reg.fee_amount, (SELECT s.registration_fee FROM league_seasons s WHERE s.id = v_reg.season_id), 0)
                           - league_reg_received(v_reg.id), 0);
        v_put := least(v_amt, v_owed);
        v_entry := NULL; v_refusal := NULL;
        IF v_put > 0 THEN
          SELECT m.entry, m.refusal INTO v_entry, v_refusal
            FROM club_league_money(v_op.org_id, v_op.season_id, v_reg.id, 'receive_decided', v_put, v_today, 'online_card', NULL, NULL) m;
          IF v_refusal IS NOT NULL THEN v_put := 0; END IF;
        END IF;
        IF v_put > 0 THEN
          v_back := v_back || jsonb_build_array(jsonb_build_object('registrationId', v_reg.id, 'amount', v_put, 'entryId', v_entry));
        END IF;
        IF v_amt - v_put > 0 THEN
          v_refused := v_refused || jsonb_build_array(jsonb_build_object('registrationId', v_reg.id, 'amount', v_amt - v_put,
            'refusal', coalesce(v_refusal, 'already_received')));
        END IF;
      END LOOP;
    ELSE
      SELECT * INTO v_row FROM tournament_team_payments WHERE online_payment_id = v_op.id FOR UPDATE;
      v_amt := coalesce((v_d.taken_back ->> 'amount')::numeric, 0);
      IF FOUND AND v_row.status = 'reversed' AND v_amt > 0 AND v_op.team_id IS NOT NULL THEN
        SELECT f.total INTO v_fee FROM tournament_team_fee(v_op.team_id) f;
        IF v_fee IS NOT NULL THEN
          SELECT coalesce(sum(amount - refunded_amount), 0) INTO v_paid FROM tournament_team_payments
           WHERE team_id = v_op.team_id AND status = 'posted';
          v_owed := greatest(v_fee - v_paid, 0);
          v_over := greatest(v_amt - v_owed, 0);
        END IF;
        UPDATE tournament_team_payments SET status = CASE WHEN refunded_amount >= amount THEN 'refunded' ELSE 'posted' END,
          updated_at = now() WHERE id = v_row.id;
        -- The won line copies the lost line's book and filing, as income: the two sit side by side.
        IF v_lost_entry IS NOT NULL THEN
          INSERT INTO accounting_entries(ledger_id, entry_date, description, amount, entry_type, status, category, source_module,
            source_entity_id, created_by, budget_category_id, budget_item_id, payment_method)
          SELECT e.ledger_id, v_today, 'Dispute won · receipt ' || v_op.receipt_no, v_amt, 'income', 'posted', e.category,
            'online_payment', v_op.id, NULL, e.budget_category_id, e.budget_item_id, 'online_card'
          FROM accounting_entries e WHERE e.id = v_lost_entry
          RETURNING id INTO v_entry;
        END IF;
        PERFORM team_payments_refresh(v_op.team_id, NULL, 'live', NULL);
        IF v_over > 0 THEN
          -- A new extra needs its own answer: any earlier "Keep it" note was about the earlier extra.
          UPDATE online_payments SET over_amount = v_over, over_whole = v_owed = 0, over_kept_at = NULL, over_kept_reason = NULL,
            over_kept_by = NULL, updated_at = now() WHERE id = v_op.id;
        END IF;
        v_back := jsonb_build_array(jsonb_build_object('teamPaymentId', v_row.id, 'amount', v_amt, 'entryId', v_entry, 'over', v_over));
      END IF;
    END IF;
    -- The payment reads as its refunds say again (the sticky "reversed" lifts for this path only).
    IF v_op.flow <> 'sponsorship' THEN   -- ▶ 532: a sponsorship's payment state follows its own refunds, untouched here
      SELECT coalesce(sum(r.amount - r.fee_refunded), 0) INTO v_refunded FROM online_payment_refunds r
       WHERE r.online_payment_id = v_op.id AND (r.booked_at IS NOT NULL OR r.status = 'succeeded');
      UPDATE online_payments SET status = CASE WHEN v_refunded >= v_op.base_amount THEN 'refunded'
        WHEN v_refunded > 0 THEN 'partly_refunded' ELSE 'paid' END, updated_at = now()
      WHERE id = v_op.id;
    END IF;
    PERFORM set_config('flhq.dispute_won', 'off', true);
    PERFORM set_config('flhq.online_payment_write', 'off', true);
    UPDATE online_payment_disputes SET won_back_at = now(),
      won_back = jsonb_build_object('back', v_back, 'refused', v_refused,
        'extra', CASE WHEN v_op.flow = 'sponsorship' THEN coalesce((v_rev ->> 'extra')::numeric, 0) ELSE 0 END), updated_at = now()
    WHERE id = v_d.id RETURNING * INTO v_d;
    v_won_back := true;
  END IF;

  RETURN jsonb_build_object('disputeId', v_d.id, 'created', v_created, 'from', v_prev, 'status', v_d.status,
    'stale', v_stale, 'lostNow', v_lost_now, 'wonBack', v_won_back, 'refused', v_refused, 'over', v_over,
    'teamId', v_op.team_id, 'flow', v_op.flow);
END $$;
REVOKE ALL ON FUNCTION public.online_payment_dispute_apply(uuid, text, text, text, numeric, numeric, timestamptz, boolean, numeric, text, boolean, timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.online_payment_dispute_apply(uuid, text, text, text, numeric, numeric, timestamptz, boolean, numeric, text, boolean, timestamptz) TO service_role;

commit;
